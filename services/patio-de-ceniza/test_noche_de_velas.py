"""La noche de velas: la luz, su precio y lo que impide. Sin navegador ni red.

~/.venvs/noma/bin/python3 -m unittest services/patio-de-ceniza/test_noche_de_velas.py
"""

import json
import random
import secrets
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "original" / "fuente"))

import noche_de_velas as noche  # noqa: E402
import servidor_direccion as servidor  # noqa: E402
from cartografia_mesa import TableError  # noqa: E402


class Noche(unittest.TestCase):
    combate = "velas"

    def setUp(self):
        self.carpeta = tempfile.TemporaryDirectory()
        self.addCleanup(self.carpeta.cleanup)
        self.salas = servidor.Tables(str(Path(self.carpeta.name) / "ensayo.sqlite3"),
                                     servidor.bestiary.cached())
        random.seed(7)
        sala = self.salas.create(cantera=self.combate)
        self.id, self.llave = sala["id"], sala["key"]
        self.dato = self.salas.visit(self.id, self.llave)

    def manda(self, op, **campos):
        orden = dict(op=op, event=secrets.token_hex(8), rev=self.dato["rev"], **campos)
        if op.startswith("cantera."):
            orden["serie"] = self.mesa["cantera"]["serie"]
        self.dato = self.salas.visit(self.id, self.llave, orden)
        return self.vela

    def arregla(self, cambio):
        """Prepara una situación concreta en el archivo temporal de esta prueba."""
        with closing(self.salas.connection()) as db, db:
            sala = json.loads(db.execute("SELECT state FROM salas WHERE id=?", (self.id,)).fetchone()[0])
            cambio(sala)
            noche.anotar(sala)
            db.execute("UPDATE salas SET state=? WHERE id=?", (json.dumps(sala), self.id))
        self.dato = self.salas.visit(self.id, self.llave)

    def sala(self):
        with closing(self.salas.connection()) as db:
            return json.loads(db.execute("SELECT state FROM salas WHERE id=?", (self.id,)).fetchone()[0])

    @property
    def mesa(self):
        return self.dato["table"]

    @property
    def vela(self):
        return self.mesa["cantera"]["velas"]

    @property
    def bran(self):
        return self.mesa["actors"][0]

    def pasos(self):
        w = self.mesa["roguelite"]["walk"]
        return w["base"] + w["bonus"] - w["spent"]

    def niega(self, texto, op, **campos):
        antes = self.vela
        with self.assertRaisesRegex(TableError, texto):
            self.manda(op, **campos)
        self.assertEqual(self.salas.visit(self.id, self.llave)["table"]["cantera"]["velas"], antes)


class Luz(Noche):
    def test_bran_entra_con_el_farol_en_la_mano(self):
        self.assertEqual((self.vela["sitio"], self.vela["antorcha"]["arde"], self.bran["cd"]), ("bran", False, 7))
        self.assertEqual({tuple(p) for p in self.vela["vistas"]}, {(x, y) for x in (0, 1) for y in range(5)})

    def test_a_oscuras_solo_se_ve_lo_que_se_toca(self):
        self.assertEqual(self.mesa["cantera"]["fase"], "umbral")
        self.manda("vela.llevar", a="mesa")
        self.assertEqual({tuple(p) for p in self.vela["vistas"]}, {(x, y) for x in (0, 1) for y in (1, 2, 3)})
        self.assertEqual(len(self.vela["velados"]), 2)

    def test_la_puerta_cerrada_corta_la_luz_y_abierta_la_deja_pasar(self):
        self.assertTrue(all(x < 2 for x, _ in self.vela["vistas"]))
        v = self.manda("vela.puerta")
        self.assertIn([2, 2], v["vistas"])
        # El muro sigue haciendo sombra a ambos lados del hueco.
        self.assertNotIn([2, 0], v["vistas"])
        self.assertNotIn([2, 4], v["vistas"])
        # Más allá del farol de Bran sólo asoma el del lancero.
        lejos = [p for p in v["vistas"] if noche.math.dist((1, 2), p) > noche.FAROL]
        self.assertTrue(lejos and all(noche.math.dist((5, 4), p) <= 2.5 for p in lejos))
        self.assertEqual([p["luz"] for p in v["portes"]], ["farol"])

    def test_lo_visto_se_recuerda_y_no_se_anda_a_ciegas(self):
        v = self.manda("vela.llevar", a="mesa")
        self.assertIn([1, 0], v["recuerdo"])
        self.assertNotIn([1, 0], v["vistas"])


class Portes(Noche):
    """Llevar luz, emitirla y ver sin ella son tres cosas distintas."""

    def rivales(self, arquero, lancero, abierta=True, **vela):
        def coloca(sala):
            sala["cantera"]["velas"].update(abierta=abierta, **vela)
            next(e for e in sala["scene"]["edges"] if e["kind"] == "door")["open"] = abierta
            for a, (x, y) in zip(sala["actors"][1:], (arquero, lancero)):
                a.update(x=x, y=y)
        self.arregla(coloca)

    def test_el_farol_llega_a_su_distancia(self):
        self.rivales((7, 0), (7, 4))
        self.arregla(lambda sala: sala["actors"][2].update(hp=0))  # Sin el farol del lancero.
        self.assertTrue(self.vela["luz"])
        self.assertTrue(all(noche.math.dist((1, 2), p) <= noche.FAROL for p in self.vela["luz"]))

    def test_el_farol_del_lancero_lo_delata(self):
        self.rivales((7, 2), (5, 2), sitio="mesa")
        lancero, arquero = self.mesa["actors"][2]["id"], self.mesa["actors"][1]["id"]
        self.assertEqual(self.vela["velados"], [arquero][:len(self.vela["velados"])])
        self.assertIn([5, 2], self.vela["luz"])
        lleva = {p["id"]: p for p in self.vela["portes"]}
        self.assertEqual(lleva[lancero]["luz"], "farol")
        # Cuando cae, su luz se apaga con él.
        self.arregla(lambda sala: sala["actors"][2].update(hp=0))
        self.assertEqual(self.vela["luz"], [])

    def test_tras_el_muro_no_se_sabe_quien_trae_luz(self):
        self.rivales((7, 1), (3, 2), abierta=False)
        self.assertEqual(self.vela["portes"], [])
        self.assertTrue(all(x < 2 for x, _ in self.vela["vistas"]))

    def test_de_quien_no_se_ve_no_llega_ninguna_pista(self):
        self.rivales((5, 2), (7, 4), sitio="bran")
        self.assertNotIn("ojos", self.vela)
        self.assertIn(self.mesa["actors"][1]["id"], self.vela["velados"])
        self.assertNotIn([5, 2], self.vela["vistas"])

    def test_una_sala_de_la_primera_noche_sigue_abierta(self):
        self.arregla(lambda sala: sala["cantera"]["velas"].update(luz="antorcha", sitio="mesa"))
        self.arregla(lambda sala: sala["cantera"]["velas"].pop("antorcha"))
        self.assertEqual(self.manda("vela.llevar", a="bran")["sitio"], "bran")
        self.assertEqual(self.vela["antorcha"], dict(arde=False, quedan=3, alcance=5.0))


class Antesala(Noche):
    """Antes de abrir no hay turnos. Al abrir, el primero es de Bran."""

    def test_bran_anda_libre_con_la_puerta_cerrada(self):
        losas = {(d["x"], d["y"]) for d in self.mesa["cantera"]["destinos"]}
        self.assertEqual(losas, {(x, y) for x in (0, 1) for y in range(5)} - {(1, 2)})
        for x, y in ((0, 4), (1, 0), (0, 2)):
            self.manda("move", actor="bran", x=x, y=y)
            self.assertEqual((self.bran["x"], self.bran["y"]), (x, y))
        self.assertEqual(self.mesa["cantera"]["fase"], "umbral")
        self.assertEqual(self.mesa["roguelite"]["walk"]["bran"]["spent"] if "bran" in self.mesa["roguelite"]["walk"]
                         else self.mesa["roguelite"]["walk"]["spent"], 0)

    def test_no_se_cruza_la_puerta_cerrada(self):
        self.niega("puerta está cerrada", "move", actor="bran", x=2, y=2)
        self.niega("Aquí sólo está Bran", "move", actor=self.mesa["actors"][1]["id"], x=0, y=0)
        self.manda("vela.llevar", a="losa", x=0, y=2)
        self.niega("Ahí está tu farol", "move", actor="bran", x=0, y=2)

    def test_abre_desde_cualquier_losa_y_juega_primero(self):
        self.manda("move", actor="bran", x=0, y=4)
        self.assertTrue(self.manda("vela.puerta")["abierta"])
        self.assertEqual((self.bran["x"], self.bran["y"]), (1, 2))
        self.assertEqual(self.mesa["cantera"]["fase"], "bran")
        self.assertIn((2, 2), {(d["x"], d["y"]) for d in self.mesa["cantera"]["destinos"]})
        self.manda("move", actor="bran", x=3, y=2)
        self.assertEqual(self.pasos(), 0)
        # Al ceder, los goblins contestan.
        self.manda("pass", actor="bran")
        self.assertIn(self.mesa["cantera"]["fase"], ("avance", "riesgo"))


class Cruces(Noche):
    def test_recoger_los_dados_no_estorba_a_quien_juega(self):
        self.manda("vela.puerta")
        tarde = self.mesa["cantera"]["serie"]
        self.manda("move", actor="bran", x=2, y=2)
        orden = dict(op="cantera.recoger", event="tarde-000001", rev=self.dato["rev"], serie=tarde)
        self.dato = self.salas.visit(self.id, self.llave, orden)
        self.assertEqual((self.bran["x"], self.bran["y"], self.pasos()), (2, 2, 1))
        with self.assertRaisesRegex(TableError, "ha cambiado"):
            self.salas.visit(self.id, self.llave, dict(orden, op="cantera.riesgo", event="otra-000001", rev=self.dato["rev"]))


class Precio(Noche):
    def test_la_luz_no_toca_el_escudo_ni_las_manos(self):
        self.assertEqual(self.bran["cd"], 7)
        self.assertEqual((self.manda("vela.llevar", a="losa", x=0, y=2)["sitio"], self.bran["cd"]), ([0, 2], 7))
        self.manda("vela.antorcha", arde=True)
        self.assertEqual(self.bran["cd"], 7)

    def ronda(self, n):
        self.arregla(lambda sala: sala.update(round=n))
        return self.vela["antorcha"]

    def test_la_antorcha_llega_mas_lejos_y_se_consume(self):
        self.arregla(lambda sala: (sala["cantera"]["velas"].update(abierta=True), sala["actors"][0].update(x=2, y=2),
                                   sala.update(active="bran"), sala["roguelite"]["initiative"].update(bran=99),
                                   [e.update(open=True) for e in sala["scene"]["edges"] if e["kind"] == "door"]))
        con_farol = len(self.vela["luz"])
        v = self.manda("vela.antorcha", arde=True)
        self.assertGreater(len(v["luz"]), con_farol)
        self.assertEqual([self.ronda(n)["alcance"] for n in (1, 2, 3)], [5.0, 4.0, 3.0])
        self.assertEqual(self.ronda(4), dict(arde=False, quedan=0, alcance=3.0))
        self.assertEqual(self.vela["suceso"], "consumida")
        self.niega("se ha consumido", "vela.antorcha", arde=True)
        self.assertTrue(self.vela["luz"], "el farol vuelve a alumbrar")

    def test_apagarla_guarda_lo_que_le_queda(self):
        self.manda("vela.antorcha", arde=True)
        self.ronda(2)
        self.assertEqual(self.manda("vela.antorcha", arde=False)["antorcha"]["quedan"], 2)
        self.assertEqual(self.ronda(7)["quedan"], 2)
        self.assertEqual(self.manda("vela.antorcha", arde=True)["antorcha"]["alcance"], 4.0)

    def test_un_brasero_la_deja_entera(self):
        self.arregla(lambda sala: (sala["actors"][0].update(x=3, y=1), sala["cantera"]["velas"].update(
            braseros=[True, False], antorcha=dict(arde=False, gastado=3, desde=0))))
        self.assertEqual((self.vela["antorcha"]["quedan"], self.vela["suceso"]), (3, "renace"))

    def test_farol_en_el_suelo_y_antorcha_en_la_mano(self):
        self.manda("vela.llevar", a="losa", x=0, y=2)
        self.manda("vela.antorcha", arde=True)
        self.assertEqual({r for _, r in noche.llamas(self.sala())} & {3.0, 5.0}, {3.0, 5.0})

    def test_no_cambia_de_manos_a_distancia(self):
        self.niega("junto a Bran", "vela.llevar", a="losa", x=5, y=2)
        self.niega("la pisaría", "vela.llevar", a="losa", x=1, y=2)
        self.niega("Acerca a Bran al brasero", "vela.llevar", a="brasero", i=0)

    def test_reencender_cuesta_un_paso(self):
        def apaga(sala):
            sala["cantera"]["velas"].update(sitio="mesa", apagada=True)
        self.arregla(apaga)
        antes = self.pasos()
        self.assertFalse(self.manda("vela.llevar", a="bran")["apagada"])
        self.assertEqual(self.pasos(), antes - 1)
        self.manda("vela.llevar", a="losa", x=0, y=2)
        self.assertEqual(self.pasos(), antes - 1)

    def test_un_brasero_arde_toda_la_noche(self):
        def cerca(sala):
            sala["actors"][0].update(x=3, y=1)
        self.arregla(cerca)
        v = self.manda("vela.llevar", a="brasero", i=0)
        self.assertEqual((v["sitio"], v["braseros"][0]["vivo"]), ("bran", True))
        self.niega("ya arde", "vela.llevar", a="brasero", i=0)
        v = self.manda("vela.llevar", a="mesa")
        self.assertIn([3, 0], v["luz"])


class Rivales(Noche):
    def test_un_goblin_pisa_el_farol_del_suelo(self):
        def acecha(sala):
            sala["actors"][0].update(x=3, y=2)
            sala["actors"][1].update(x=7, y=0)
            sala["actors"][2].update(x=5, y=3)
            sala["cantera"]["velas"].update(sitio=[4, 2], abierta=True)
        self.arregla(acecha)
        sala = self.sala()
        lancero = sala["actors"][2]
        ordenes = []

        def ejecutar(orden):
            ordenes.append(orden)
            lancero.update(x=orden["x"], y=orden["y"])
        noche.turno(sala, lancero, ejecutar)
        self.assertEqual(ordenes, [dict(op="move", actor=lancero["id"], x=4, y=2)])
        v = sala["cantera"]["velas"]
        self.assertEqual((v["sitio"], v["apagada"], v["suceso"]), ("mesa", True, "pisada"))

    def test_la_taracea_no_cruza_el_muro(self):
        def cruza(sala):
            sala["cantera"]["velas"]["abierta"] = True
            next(e for e in sala["scene"]["edges"] if e["kind"] == "door")["open"] = True
            sala["actors"][0].update(x=3, y=0)
        self.arregla(cruza)
        camino = [tuple(p) for p in self.vela["camino"]]
        self.assertEqual((camino[0], camino[-1]), ((1, 2), (3, 0)))
        self.assertIn((2, 2), camino)
        self.assertTrue(all(max(abs(a[0] - b[0]), abs(a[1] - b[1])) == 1 for a, b in zip(camino, camino[1:])))


class OtrasMesas(Noche):
    combate = "goblins"

    def test_el_combate_de_siempre_no_sabe_de_velas(self):
        self.assertNotIn("velas", self.mesa["cantera"])
        self.assertEqual(self.bran["cd"], 7)
        orden = dict(op="vela.llevar", a="bran", event="e", rev=self.dato["rev"], serie=self.mesa["cantera"]["serie"])
        with self.assertRaises(TableError):
            self.salas.visit(self.id, self.llave, orden)


if __name__ == "__main__":
    unittest.main()
