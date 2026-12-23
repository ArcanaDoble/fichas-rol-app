"""Comprobar la muestra móvil sin abrir la red local ni usar el archivo de partidas."""

import gzip
import ipaddress
import re
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from unittest.mock import Mock, patch
from urllib.parse import parse_qs, urlsplit

import velada_movil as mobile


ROOM = {"id": "ensayo", "key": "prueba +/?"}


class Canje(unittest.TestCase):
    def test_tutorial_bran_de_un_solo_uso(self):
        entry = mobile.Entry(ROOM, bran=True)
        status, url = entry.redeem(entry.pin)
        self.assertEqual(status, 303)
        parts = urlsplit(url)
        self.assertEqual(parts.path, "/velada/")
        self.assertEqual(parse_qs(parts.query), {
            "ficha": ["bran"], "duelo": ["1"], "detalle": ["1"],
            "movil": ["1"], "guia": ["furia"]})
        self.assertEqual(parse_qs(parts.fragment), {"s": ["ensayo"], "k": [ROOM["key"]]})
        self.assertEqual(entry.redeem(entry.pin), (410, None))

    def test_solo_canjes_privados(self):
        self.assertIn(ipaddress.ip_address("192.168.3.8"), mobile.local_network("192.168.3.12"))
        self.assertNotIn(ipaddress.ip_address("192.168.4.8"), mobile.local_network("192.168.3.12"))
        for address in ("127.0.0.1", "0.0.0.0", "172.32.0.1", "192.0.2.1", "::1"):
            with self.subTest(address=address), self.assertRaises(ValueError):
                mobile.local_network(address)

    def test_caduca_sin_consumirse(self):
        with patch.object(mobile.time, "monotonic", return_value=2000) as now:
            entry = mobile.Entry(ROOM)
            now.return_value += 900
            self.assertEqual(entry.redeem(entry.pin), (410, None))
            self.assertEqual(entry.attempts, 0)

    def test_diez_intentos_y_ceros_iniciales(self):
        with patch.object(mobile.secrets, "randbelow", return_value=43):
            entry = mobile.Entry(ROOM)
        self.assertEqual(entry.pin, "00000043")
        for value in ("43", "00000042", "?", "", "٠٠٠٠٠٠٤٣") * 2:
            self.assertEqual(entry.redeem(value), (403, None))
        self.assertEqual(entry.redeem(entry.pin), (410, None))

    def test_un_mismo_codigo_en_dos_pestanas(self):
        entry = mobile.Entry(ROOM)
        with ThreadPoolExecutor(max_workers=2) as workers:
            results = list(workers.map(entry.redeem, (entry.pin, entry.pin)))
        self.assertEqual(sorted(status for status, _ in results), [303, 410])
        self.assertIsNone(entry.room)


class Navegador(unittest.TestCase):
    def setUp(self):
        server = self.server = ThreadingHTTPServer(("127.0.0.1", 0), mobile.Mobile)
        self.addCleanup(server.server_close)
        server.host = f"127.0.0.1:{server.server_port}"
        server.network = ipaddress.ip_network("127.0.0.0/8")
        server.entry = mobile.Entry(ROOM)
        server.page_lock = threading.Lock()
        server.revision = None
        server.cover = (mobile.HOME / "relieve" / "acceso.html").read_text(encoding="utf-8")
        thread = threading.Thread(target=server.serve_forever, args=(.03,), daemon=True)
        thread.start()
        self.addCleanup(thread.join, 2)
        self.addCleanup(server.shutdown)

    def request(self, path, body=None, **headers):
        with closing(HTTPConnection("127.0.0.1", self.server.server_port, timeout=15)) as conn:
            if body is not None:
                headers.setdefault("Origin", "http://" + self.server.host)
            conn.request("GET" if body is None else "POST", path, body, headers)
            reply = conn.getresponse()
            return reply.status, reply.headers, reply.read()

    def test_cambiar_de_leccion_exige_el_puesto_del_ensayo_y_la_misma_mesa(self):
        self.server.entry = mobile.Entry(ROOM, bran=True)
        tables = self.server.tables = Mock()
        path = "/api/salas/ensayo/otra-defensa"
        self.assertEqual(self.request(path, "")[0], 403)
        self.assertEqual(self.request(path, "", Authorization="clave")[0], 403)
        auth = {"Authorization": "Bearer clave"}
        self.assertEqual(self.request(path, "", Origin="null", **auth)[0], 403)
        self.assertEqual(self.request(path, "{}", **auth)[0], 400)
        tables.visit.assert_not_called()
        tables.visit.side_effect = PermissionError()
        self.assertEqual(self.request(path, "", **auth)[0], 403)
        tables.visit.side_effect = None
        tables.visit.return_value = {"role": "player"}
        self.assertEqual(self.request(path, "", **auth)[0], 403)
        tables.create.assert_not_called()
        tables.visit.return_value = {"role": "master"}
        tables.create.return_value = {"id": "otra", "key": "prueba"}
        status, headers, body = self.request(path, "", **auth)
        self.assertEqual(status, 201)
        self.assertIn(b"otra", body)
        self.assertEqual(headers["Cache-Control"], "no-store")
        tables.visit.assert_called_with("ensayo", "clave")
        tables.create.assert_called_once_with(bran=True, dados_rojos=True, empieza_bran=False)
        tables.create.reset_mock()
        self.assertEqual(self.request(path + "?inicio=cura", "", **auth)[0], 201)
        tables.create.assert_called_once_with(bran=True, dados_rojos=True, curacion=True)

    def test_sin_pin_en_el_enlace_ni_en_las_previsualizaciones(self):
        entry = self.server.entry
        for _ in range(2):
            status, _, body = self.request("/")
            self.assertEqual(status, 200)
            self.assertNotIn(entry.pin.encode(), body)
            self.assertNotIn(ROOM["key"].encode(), body)
        self.assertEqual(entry.attempts, 0)
        self.assertEqual(self.request("/entrar", "pin=bad")[0], 403)
        form = "pin=" + entry.pin
        status, headers, _ = self.request("/entrar", form)
        self.assertEqual(status, 303)
        target = urlsplit(headers["Location"])
        self.assertEqual((target.path, target.query), ("/velada/", ""))
        self.assertEqual(parse_qs(target.fragment), {"s": ["ensayo"], "k": [ROOM["key"]]})
        self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertEqual(self.request("/entrar", form)[0], 410)

    def test_formulario_admite_solo_su_propio_origen(self):
        entry = self.server.entry
        data = "pin=" + entry.pin
        self.assertEqual(self.request("/", Host="ejemplo.invalid")[0], 403)
        self.assertEqual(self.request("/entrar", data, Origin="null")[0], 403)
        self.assertEqual(self.request("/entrar", "pin=" + "0" * 41)[0], 400)
        self.assertEqual(self.request("/api/salas", "{}")[0], 403)
        self.assertEqual(self.request("/entrar")[0], 404)
        self.assertEqual(entry.attempts, 0)

    def test_formulario_rechazado_con_cuerpo_en_otro_envio(self):
        # Esperar a que el servidor rechace las cabeceras antes de enviar
        # el cuerpo. Un cierre prematuro provoca WinError 10053 en el cliente.
        replied = threading.Event()
        respond = mobile.Mobile.raw

        def notified(handler, status, *args, **kwargs):
            respond(handler, status, *args, **kwargs)
            replied.set()

        with patch.object(mobile.Mobile, "raw", notified):
            with closing(HTTPConnection("127.0.0.1", self.server.server_port, timeout=3)) as conn:
                body = b"pin=prueba"
                conn.putrequest("POST", "/entrar")
                conn.putheader("Origin", "null")
                conn.putheader("Content-Length", str(len(body)))
                conn.endheaders()
                self.assertTrue(replied.wait(2))
                conn.send(body)
                reply = conn.getresponse()
                self.assertEqual(reply.status, 403)
                self.assertEqual(reply.read(), b"")
        self.assertEqual(self.server.entry.attempts, 0)

    def test_entrega_del_mismo_montaje_y_compresion_negociada(self):
        with patch.object(mobile, "page", wraps=mobile.page) as render:
            status, headers, original = self.request("/velada/", **{"Accept-Encoding": "gzip;q=0, *"})
            self.assertEqual(status, 200)
            self.assertIsNone(headers.get("Content-Encoding"))
            self.assertIn(b"mesa-en-volumen", original)
            status, headers, packed = self.request("/velada/Jugador.html", **{"Accept-Encoding": "GZip, br"})
            self.assertEqual(status, 200)
            self.assertEqual(headers["Content-Encoding"], "gzip")
            self.assertEqual(headers["Vary"], "Accept-Encoding")
            self.assertEqual(gzip.decompress(packed), original)
            self.assertEqual(render.call_count, 1)

    def test_cofre_de_mesa_con_revision_y_sin_archivos_de_taller(self):
        status, _, page = self.request("/velada/Jugador.html")
        self.assertEqual(status, 200)
        routes = re.findall(rb"/velada/cofre-tallado\.bin\?v=[0-9.\-]+", page)
        self.assertEqual(len(routes), 1)
        path = routes[0].decode()
        status, headers, raw = self.request(path)
        self.assertEqual(status, 200)
        self.assertEqual(headers["Content-Type"], "application/octet-stream")
        self.assertEqual(headers["Vary"], "Accept-Encoding")
        self.assertIn("private", headers["Cache-Control"])
        self.assertEqual(raw, mobile.CHEST_FILE.read_bytes())
        status, headers, data = self.request(path, **{"Accept-Encoding": "gzip"})
        self.assertEqual(status, 200)
        self.assertEqual(headers["Content-Encoding"], "gzip")
        self.assertEqual(gzip.decompress(data), raw)
        self.assertLess(len(data), len(raw))
        self.assertEqual(self.request("/velada/cofre-b1.bin")[0], 404)
        self.assertEqual(self.request("/velada/Cofre.blend")[0], 404)

    def test_tallas_del_cinturon_y_del_fresno_comprimidas_y_versionadas(self):
        status, _, page = self.request("/velada/Jugador.html")
        self.assertEqual(status, 200)
        paths = re.findall(rb'/velada/estudio/[\w-]+\.bin\?v=[0-9.\-]+', page)
        expected = {"vendaje", "pergamino", "talentos", "brasero", "luces", "pocion", "fresno", "peanas",
                    "peanas-ligeras", "monedas", "monedas-ligeras",
                    "bestiario", "bestiario-ligero",
                    "cantera-ruinas", "cantera-roca", "cantera-hielo", "cantera-lava"}
        self.assertEqual({urlsplit(p.decode()).path for p in paths},
                         {f"/velada/estudio/{name}.bin" for name in expected})
        for path in paths:
            url = path.decode()
            status, headers, body = self.request(url, **{"Accept-Encoding": "gzip"})
            self.assertEqual(status, 200)
            self.assertEqual(headers["Content-Type"], "application/octet-stream")
            self.assertEqual(headers["Content-Encoding"], "gzip")
            self.assertIn("private", headers["Cache-Control"])
            self.assertEqual(gzip.decompress(body), mobile.MODELS[urlsplit(url).path].read_bytes())
        for filename in ("talentos.blend", "cinto.png", "ensayo.bin", "../pagina.cjs"):
            self.assertEqual(self.request("/velada/estudio/" + filename)[0], 404)

    def test_solo_texturas_de_la_lista_y_siempre_versionadas(self):
        status, _, page = self.request("/velada/")
        self.assertEqual(status, 200)
        paths = re.findall(rb'/velada/(?:texturas|laminas|estudio)/[\w/.-]+\.webp\?v=[0-9.\-]+', page)
        self.assertTrue(any(p.startswith(b'/velada/estudio/cinto.webp?v=') for p in paths))
        self.assertTrue(any(p.startswith(b'/velada/estudio/sierra.webp?v=') for p in paths))
        self.assertEqual({urlsplit(p.decode()).path for p in paths}, set(mobile.MATERIALS))
        for key in paths:
            url = key.decode()
            status, headers, body = self.request(url)
            self.assertEqual(status, 200)
            self.assertEqual(headers["Content-Type"], "image/webp")
            self.assertIn("private", headers["Cache-Control"])
            self.assertEqual(body, mobile.MATERIALS[urlsplit(url).path].read_bytes())
        for key in ("texturas/pagina.cjs", "laminas/../start.py", "laminas/bosque-llano.webp"):
            self.assertEqual(self.request("/velada/" + key)[0], 404)


if __name__ == "__main__":
    unittest.main()
