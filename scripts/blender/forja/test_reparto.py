"""Ensayo de repartos con la misma proyección y las transacciones de Velada."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import secrets
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "services/patio-de-ceniza/original/fuente"))
from servidor_direccion import Tables, bestiary
from cartografia_mesa import TableError
from ensayo_botin import CURACION

VENDA = "910af5c28052e0"
PAPEL = "48cd5d94a6b61d"


class Reparto(unittest.TestCase):
    def setUp(self):
        carpeta = tempfile.TemporaryDirectory()
        self.addCleanup(carpeta.cleanup)
        self.salas = Tables(Path(carpeta.name) / "ensayo.sqlite3", bestiary.cached())
        m = self.salas.create(botin=True)
        self.sala, self.master = m["id"], m["key"]
        self.bran = self.leer()["invitation"]

    def leer(self, puesto=None):
        return self.salas.visit(self.sala, puesto or self.master)

    def gesto(self, puesto, **datos):
        base = dict(rev=self.leer(puesto)["rev"], event=secrets.token_urlsafe(16))
        return self.salas.visit(self.sala, puesto, {**base, **datos})

    def operar(self, accion, **datos):
        return self.gesto(self.master, op="botin.gesto", accion=accion, **datos)

    def mover(self, de, a, pieza=CURACION, **datos):
        return self.operar("mover", de=de, a=a, pieza=pieza, **datos)

    def en_la_mesa(self):
        self.mover(None, 0)
        self.operar("tapa", abierto=True)
        self.mover(0, 3)
        return self.leer(self.bran)["table"]["utiles"]["items"][0]["id"]

    def recoger(self, pieza):
        return self.gesto(self.bran, op="util.mover", id=pieza, bearer="bran")["table"]

    def test_sin_ensayo(self):
        normal = self.salas.create()
        t = self.salas.visit(normal["id"], normal["key"])
        self.assertNotIn("gaveta", t["table"])
        self.assertNotIn("ensayoBotin", t["table"])
        self.assertNotEqual(t["table"]["material"]["gear"]["potion"]["slot"], "absent")
        with self.assertRaises(TableError):
            self.salas.visit(normal["id"], normal["key"], dict(
                op="botin.gesto", accion="tapa", abierto=True, rev=t["rev"], event="aislamiento"))

    def test_reserva_sin_huella_publica(self):
        antes = self.leer(self.bran)
        self.mover(None, 1)
        self.mover(None, 2, VENDA)
        t = self.mover(1, 2)["table"]
        self.assertEqual(t["gaveta"]["aros"], [None, VENDA, CURACION])
        self.assertEqual(antes, self.leer(self.bran))
        self.assertIsNone(self.salas.visit(self.sala, self.bran, since=str(antes["rev"])))
        self.operar("tapa", abierto=True)
        publica = self.leer(self.bran)
        self.assertGreater(publica["rev"], antes["rev"])
        self.assertNotIn("gaveta", publica["table"])
        self.assertNotIn("stock", publica["table"]["scene"]["props"][0])
        self.operar("deshacer")
        self.assertEqual(publica, self.leer(self.bran))
        self.mover(2, None)
        self.assertEqual(publica, self.leer(self.bran))

    def test_tres_huecos_independientes(self):
        self.mover(None, 0)
        self.mover(None, 1)
        self.mover(None, 2, PAPEL)
        with self.assertRaises(TableError):
            self.mover(None, 0, VENDA)
        with self.assertRaises(TableError):
            self.mover(0, 3)
        self.operar("tapa", abierto=True)
        self.mover(1, 5)
        self.mover(2, 4)
        self.mover(4, 5)
        self.mover(4, 1)
        self.mover(5, 2)
        self.assertEqual(self.leer()["table"]["gaveta"]["aros"], [CURACION, CURACION, PAPEL])
        self.mover(0, 3)
        self.mover(1, 4)
        self.mover(2, 5)
        objetos = self.leer(self.bran)["table"]["utiles"]["items"]
        self.assertEqual(len({o["id"] for o in objetos}), 3)
        self.assertEqual([(o["key"], o["x"]) for o in objetos], [(CURACION, 4), (CURACION, 5), (PAPEL, 6)])
        self.mover(5, None)
        self.operar("deshacer")
        self.assertEqual(objetos, self.leer(self.bran)["table"]["utiles"]["items"])

    def test_permisos_y_destinos(self):
        for datos in [dict(accion="mover", de=None, a=0, pieza=CURACION),
                      dict(accion="deshacer"), dict(accion="tapa", abierto=True)]:
            with self.assertRaises(TableError):
                self.gesto(self.bran, op="botin.gesto", **datos)
        for de, a in [(None, False), (None, 3), (0, 7), (0, 0), (1, -1), (2, None)]:
            with self.assertRaises(TableError):
                self.mover(de, a)
        with self.assertRaises(TableError):
            self.gesto(self.bran, op="gear", actor="bran", key="potion", slot="inv0")
        with self.assertRaises(TableError):
            self.mover(None, 0, "pieza-inexistente")
        self.assertEqual(self.leer()["table"]["gaveta"]["aros"], [None]*3)

    def test_reintento_y_puesto_desactualizado(self):
        inicio = self.leer()["rev"]
        uno = self.mover(None, 0, event="mismo-gesto", rev=inicio)
        dos = self.mover(None, 0, event="mismo-gesto", rev=inicio)
        self.assertEqual(uno, dos)
        self.assertEqual(dos["table"]["gaveta"]["deshacer"], 1)
        with self.assertRaises(InterruptedError):
            self.mover(None, 2, rev=inicio)

    def test_recogida_sin_copia(self):
        frasco = self.en_la_mesa()
        t = self.recoger(frasco)
        self.assertEqual(t["material"]["gear"]["potion"], {"slot": "inv0", "itemId": frasco})
        self.assertEqual(t["utiles"]["items"], [])
        self.assertEqual(t["actors"][0]["hp"], 4)
        self.assertEqual(len(t["pool"]), 3)
        self.assertEqual(self.leer()["table"]["gaveta"]["deshacer"], 0)
        with self.assertRaises(TableError):
            self.operar("deshacer")
        with self.assertRaises(TableError):
            self.recoger(frasco)
        self.mover(None, 1)
        self.mover(1, 3)
        antes = self.leer(self.bran)
        with self.assertRaises(TableError):
            self.recoger(antes["table"]["utiles"]["items"][0]["id"])
        self.assertEqual(antes, self.leer(self.bran))

    def test_por_otra_loseta(self):
        frasco = self.en_la_mesa()
        t = self.gesto(self.bran, op="util.mover", id=frasco, x=4, y=4)["table"]
        objeto = t["utiles"]["items"][0]
        self.assertEqual((objeto["x"], objeto["y"], objeto["id"]), (4, 4, frasco))
        t = self.recoger(frasco)
        self.assertEqual(t["material"]["gear"]["potion"]["itemId"], frasco)
        self.assertEqual(t["utiles"]["items"], [])

    def test_pisar_loseta(self):
        frasco = self.en_la_mesa()
        self.gesto(self.master, op="move", actor="bran", x=4, y=2, relocate=True)
        t = self.leer(self.bran)["table"]
        self.assertEqual(t["material"]["gear"]["potion"].get("itemId"), frasco)
        self.assertEqual(t["utiles"]["items"], [])

    def test_dos_puestos_una_pieza(self):
        frasco = self.en_la_mesa()
        actor = dict(rev=self.leer(self.bran)["rev"], op="util.mover", id=frasco, bearer="bran")
        director = dict(rev=self.leer()["rev"], op="botin.gesto", accion="mover", de=3, a=1)

        def obtener(puesto, orden):
            try:
                self.gesto(puesto, **orden)
                return True
            except InterruptedError:
                return False

        with ThreadPoolExecutor(max_workers=2) as grupo:
            manos = [grupo.submit(obtener, self.master, director), grupo.submit(obtener, self.bran, actor)]
            self.assertEqual(sum(m.result() for m in manos), 1)
        t = self.leer()["table"]
        self.assertEqual(t["gaveta"]["aros"].count(CURACION)
                         + int(t["material"]["gear"]["potion"].get("itemId") == frasco), 1)
        self.assertEqual(t["utiles"]["items"], [])


if __name__ == "__main__":
    unittest.main()
