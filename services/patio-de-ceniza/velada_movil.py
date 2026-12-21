"""Muestra de Velada en la red local. Una mesa nueva por ejecución."""

import argparse
import gzip
import ipaddress
import json
import re
import secrets
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit

HOME = Path(__file__).resolve().parent
sys.path.insert(0, str(HOME / "original" / "fuente"))
import servidor_direccion as patio


ART = json.loads((HOME / "relieve" / "texturas.json").read_text(encoding="utf-8-sig"))
CHEST_URL = "/velada/cofre-tallado.bin"
CHEST_FILE = HOME / "relieve" / "cofre-tallado.bin"
STUDY = HOME / "relieve" / "estudio"
MODELS = {CHEST_URL: CHEST_FILE, **{
    f"/velada/estudio/{name}": STUDY / name
    for name in ART["estudio"] if name.endswith(".bin")
}}
MATERIALS = {
    **{f"/velada/estudio/{name}": STUDY / name for name in ART["estudio"] if name.endswith(".webp")},
    **{f"/velada/texturas/{name}.webp": HOME / "relieve" / f"{name}.webp" for name in ART["minerales"]},
    **{f"/velada/laminas/{name}": patio.ART / name for name in ART["laminas"]},
}


def local_address():
    # La elección de ruta de un socket UDP no envía ningún datagrama.
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        sock.connect(("192.0.2.1", 80))
        return sock.getsockname()[0]


def local_network(address):
    ip = ipaddress.IPv4Address(address)
    if not any(ip in ipaddress.ip_network(block) for block in (
        "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"
    )):
        raise ValueError("Elige la IPv4 privada del equipo en la wifi de casa con --ip.")
    return ipaddress.ip_network(f"{ip}/24", strict=False)


def wants_gzip(header):
    """Un valor explícito para gzip prevalece sobre el comodín."""
    fallback = False
    for token in header.lower().split(","):
        name, *params = token.split(";")
        name = name.strip()
        if name not in ("gzip", "*"):
            continue
        weight = 1.0
        for param in params:
            key, _, value = param.partition("=")
            if key.strip() == "q":
                try:
                    weight = float(value)
                except ValueError:
                    weight = 0.0
        if name == "gzip":
            return 0 < weight <= 1
        fallback = 0 < weight <= 1
    return fallback


def page():
    # Usar exactamente la integración del puesto de sobremesa, con sus
    # comprobaciones de montaje. El servidor de salas sigue siendo el del Patio.
    script = ("process.stdout.write(require('./relieve/pagina.cjs')"
              ".directedRelief('./original/Mesa dirigida.html',{external:true}))")
    return subprocess.check_output(["node", "-e", script], cwd=HOME)


def refresh(server):
    """Tras una edición, la misma dirección vuelve a abrir la misma prueba."""
    with server.page_lock:
        files = [HOME / "original" / "Mesa dirigida.html", *(HOME / "relieve").iterdir()]
        revision = tuple((path.name, path.stat().st_mtime_ns) for path in files if path.is_file())
        if revision != server.revision:
            data = page()
            server.page = data
            server.compressed = gzip.compress(data, compresslevel=4, mtime=0)
            server.revision = revision


class Entry:
    """Un único canje. Las peticiones de previsualización no consumen el código."""
    def __init__(self, room, *, bran=False):
        self.lock = threading.Lock()
        self.bran = bran
        self.pin = f"{secrets.randbelow(10**8):08d}"
        self.room = room
        self.cutoff = time.monotonic() + 15 * 60
        self.attempts = 0

    def redeem(self, value):
        with self.lock:
            if self.room is None or time.monotonic() >= self.cutoff or self.attempts >= 10:
                return 410, None
            self.attempts += 1
            if not secrets.compare_digest(self.pin.encode(), value.encode()):
                return 403, None
            data, self.room = self.room, None
            query = "?ficha=bran&duelo=1&detalle=1&movil=1&guia=furia" if self.bran else ""
            return 303, "/velada/" + query + "#" + urlencode({"s": data["id"], "k": data["key"]})


class Mobile(patio.Handler):
    timeout = 15

    def allowed(self):
        return (ipaddress.ip_address(self.client_address[0]) in self.server.network
                and self.headers.get("Host") == self.server.host)

    def cover(self, status=200, error=""):
        html = self.server.cover.replace("{{notice}}", error)
        self.raw(status, html.encode(), "text/html; charset=utf-8", frame_deny=True)

    def end_headers(self):
        if urlsplit(getattr(self, "path", "")).path == CHEST_URL:
            self.send_header("Vary", "Accept-Encoding")
        super().end_headers()

    def do_GET(self):
        if not self.allowed():
            return self.raw(403)
        path = urlsplit(self.path).path
        if path == "/":
            return self.cover()
        if path == "/favicon.ico":
            return self.raw(204)
        if path in ("/velada/", "/velada", "/velada/Jugador.html"):
            refresh(self.server)
            packed = wants_gzip(self.headers.get("Accept-Encoding", ""))
            return self.raw(200, self.server.compressed if packed else self.server.page,
                            "text/html; charset=utf-8", encoding="gzip" if packed else None,
                            frame_deny=True)
        if path in MODELS:
            try:
                data = MODELS[path].read_bytes()
            except FileNotFoundError:
                return self.raw(404)
            packed = wants_gzip(self.headers.get("Accept-Encoding", ""))
            if packed:
                data = gzip.compress(data, compresslevel=4, mtime=0)
            cache = "private, max-age=86400" if "v" in parse_qs(urlsplit(self.path).query) else "no-store"
            return self.raw(200, data, "application/octet-stream", cache,
                            encoding="gzip" if packed else None)
        if path in MATERIALS:
            return self.raw(200, MATERIALS[path].read_bytes(), "image/webp", "private, max-age=86400")
        if path in ("/velada/nogal-de-mesa.webp", "/velada/pano-del-estuche.webp"):
            return self.raw(200, (patio.ART / path.split("/")[-1]).read_bytes(),
                            "image/webp", "private, max-age=3600")
        if path.startswith(("/api/salas/", "/arte/", "/retratos/", "/utiles/forja/")) or path == "/Guia.html":
            return super().do_GET()
        self.raw(404)

    def reject_form(self, status):
        # El navegador puede enviar el cuerpo después de las cabeceras.
        # En Windows cerrar con esos bytes pendientes puede perder el 403.
        # Responder primero y descartar solo un formulario corto, sin canjearlo.
        self.close_connection = True
        self.raw(status)
        length = self.headers.get("Content-Length", "")
        if not (0 < len(length) <= 2 and length.isascii() and length.isdigit()):
            return
        try:
            self.connection.settimeout(.25)
            self.rfile.read(int(length))
        except OSError:
            pass

    def do_POST(self):
        if not self.allowed():
            return self.reject_form(403)
        path = urlsplit(self.path).path
        repeat = re.fullmatch(r"/api/salas/([\w-]+)/otra-defensa", path)
        if repeat and self.server.entry.bran:
            if self.headers.get("Origin") != "http://" + self.server.host:
                return self.reject_form(403)
            if self.headers.get("Content-Length", "0") != "0":
                return self.reject_form(400)
            auth = self.headers.get("Authorization", "")
            if not auth.startswith("Bearer ") or not auth[7:]:
                return self.raw(403)
            key = auth[7:]
            try:
                data = self.server.tables.visit(repeat[1], key)
            except PermissionError:
                return self.raw(403)
            if data.get("role") != "master":
                return self.raw(403)
            inicio = urlsplit(self.path).query
            if inicio == "inicio=cura":
                return self.answer(201, self.server.tables.create(bran=True, dados_rojos=True, curacion=True))
            ataque = inicio == "inicio=ataque"
            return self.answer(201, self.server.tables.create(bran=True, dados_rojos=True, empieza_bran=ataque))
        if path.startswith("/api/salas/"):
            return super().do_POST()
        if path != "/entrar" or self.headers.get("Origin") != "http://" + self.server.host:
            return self.reject_form(403)
        length = self.headers.get("Content-Length", "")
        if not length.isascii() or not length.isdigit() or len(length) > 2 or int(length) > 40:
            return self.reject_form(400)
        fields = parse_qs(self.rfile.read(int(length)).decode("utf-8", "replace"))
        status, location = self.server.entry.redeem(fields.get("pin", [""])[0])
        if status == 403:
            return self.cover(status, "Código incorrecto. Comprueba los ocho dígitos del PC.")
        if status == 410:
            return self.cover(status, "El código ha caducado o ya se usó. Vuelve a tu pestaña de juego.")
        self.send_response(303)
        self.send_header("Location", location)
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", "0")
        self.end_headers()
        print("El navegador ha canjeado el código.", flush=True)


def prepare(server, folder, *, bran=False):
    # Los datos de la partida real y sus retratos quedan fuera de esta prueba.
    original = patio.bestiary.DEST
    patio.bestiary.DEST = folder / "bestiario"
    shutil.copytree(original, patio.bestiary.DEST)
    server.address_lan = server.server_address[0]
    server.host = f"{server.address_lan}:{server.server_port}"
    server.tables = patio.Tables(folder / "muestra.sqlite3", patio.bestiary.cached())
    server.gestures = patio.Gestures()
    server.page_lock = threading.Lock()
    server.revision = None
    refresh(server)
    server.cover = (HOME / "relieve" / "acceso.html").read_text(encoding="utf-8")
    room = server.tables.create(bran=True, dados_rojos=True, empieza_bran=True) if bran else server.tables.create()
    server.entry = Entry(room, bran=bran)
    if bran:
        server.cover = server.cover.replace("<h1>Patio de Ceniza</h1>", "<h1>El duelo de Bran</h1>")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ip", help="IPv4 del PC en la red del teléfono")
    parser.add_argument("--puerto", type=int, default=43219)
    parser.add_argument("--bran", action="store_true", help="Prueba de la ficha y defensa de Bran")
    parser.add_argument("--horas", type=int, help="Duración máxima de la sala de prueba")
    args = parser.parse_args()
    try:
        address = args.ip or local_address()
        network = local_network(address)
        with tempfile.TemporaryDirectory(prefix="velada-") as tmp:
            with patio.ServidorMesa((address, args.puerto), Mobile) as server:
                server.network = network
                prepare(server, Path(tmp), bran=args.bran)
                print(f"Velada en el móvil    http://{server.host}/")
                print(f"Código de un solo uso    {server.entry.pin}", flush=True)
                print("Conecta en los próximos 15 minutos. Ctrl+C cierra la mesa y descarta la prueba.", flush=True)
                server.timeout = 1
                end = time.monotonic() + 3600 * args.horas if args.horas else None
                while not end or time.monotonic() < end:
                    if server.entry.room and time.monotonic() >= server.entry.cutoff:
                        print("El código caducó sin canjearse. Reinicia la prueba para obtener otro.")
                        break
                    server.handle_request()
    except KeyboardInterrupt:
        pass
    except (OSError, ValueError, OverflowError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
