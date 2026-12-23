import tempfile
import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "fuente"))
from bestiario_mesa import cached
from encuentro_dirigido import TableError
from servidor_direccion import Tables

SITIO = {"position": {"x": .5, "y": .5}}


class Coleccion(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.archivo = Path(folder.name) / "mesas.sqlite3"
        self.tables = Tables(self.archivo, cached())
        sala = self.tables.create()
        self.room, self.gm = sala["id"], sala["key"]
        self.player = self.get(self.gm)["invitation"]
        self.number = 0

    def get(self, key):
        return self.tables.visit(self.room, key)

    def do(self, key, op, **fields):
        self.number += 1
        return self.tables.visit(self.room, key, {"event": f"coleccion-{self.number:05}", "rev": self.get(key)["rev"], "op": op, **fields})

    def sacar(self, key, specimen, value=1):
        self.do(key, "lend", actor="bran", specimen=specimen, value=value, **SITIO)
        return self.get(key)["table"]["pool"][-1]

    def test_cada_puesto_ve_lo_suyo_y_el_master_todo(self):
        mine = self.get(self.player)["table"]["coleccion"]
        self.assertEqual(set(mine), {"mios"})
        self.assertIn("hielo/d8", mine["mios"])
        self.assertNotIn("rayo/d20", mine["mios"])
        self.assertTrue(self.get(self.gm)["table"]["coleccion"]["todas"])

    def test_el_jugador_saca_sus_dados_una_vez_y_al_desecharlos_vuelven(self):
        die = self.sacar(self.player, "hielo/d8", 8)
        self.assertEqual((die["finish"], die["bankKey"], die["value"]), ("hielo", "hielo/d8", 8))
        self.assertNotIn("prestado", die)
        with self.assertRaisesRegex(TableError, "ya está fuera"):
            self.sacar(self.player, "hielo/d8")
        with self.assertRaisesRegex(TableError, "no está en tu colección"):
            self.sacar(self.player, "rayo/d20")
        self.do(self.player, "recall", actor="bran", roll=die["rollId"])
        self.assertIn("hielo/d8", self.get(self.player)["table"]["coleccion"]["mios"])
        self.sacar(self.player, "hielo/d8")

    def test_el_mensaje_no_puede_hacerse_pasar_por_el_master(self):
        with self.assertRaises(TableError):
            self.do(self.player, "lend", actor="bran", specimen="rayo/d4", value=1, prestado=True, **SITIO)
        self.do(self.player, "lend", actor="bran", specimen="hielo/d4", value=1, prestado=True, **SITIO)
        self.assertNotIn("prestado", self.get(self.player)["table"]["pool"][-1])
        with self.assertRaises(TableError):
            self.do(self.player, "regalar", actor="bran", specimen="rayo/d4")

    def test_el_master_dispone_de_todos_y_no_gasta_los_del_jugador(self):
        for piedra in ("hielo", "fuego", "rayo", "veneno"):
            for caras in (4, 6, 8, 10, 12, 20):
                die = self.sacar(self.gm, f"{piedra}/d{caras}", caras)
                self.assertEqual((die["finish"], die["prestado"]), (piedra, True))
                self.do(self.gm, "recall", actor="bran", roll=die["rollId"])
        self.sacar(self.gm, "hielo/d8")
        self.sacar(self.player, "hielo/d8")

    def test_un_punado_no_duplica_un_dado_unico(self):
        pose = {"x": 1, "y": 1, "z": .2, "q": [0, 0, 0, 1]}
        dice = [{"specimen": "hielo/d6", "value": 5, "pose": pose}, {"specimen": "hielo/d6", "value": 5, "pose": {**pose, "x": 2}}]
        with self.assertRaisesRegex(TableError, "ya está fuera"):
            self.do(self.player, "handful", actor="bran", dice=dice, placed=True, round=1, castKey="a")
        dice[1]["specimen"] = "hielo/d8"
        self.do(self.player, "handful", actor="bran", dice=dice, placed=True, round=1, castKey="b")
        self.assertEqual([d["finish"] for d in self.get(self.player)["table"]["pool"][-2:]], ["hielo", "hielo"])

    def test_regalar_se_guarda_en_la_sala(self):
        self.do(self.gm, "regalar", actor="bran", specimen="rayo/d20")
        self.do(self.gm, "regalar", actor="bran", specimen="rayo/d20")
        self.assertEqual(self.get(self.player)["table"]["coleccion"]["mios"].count("rayo/d20"), 1)
        self.assertEqual(self.get(self.player)["table"]["note"], "Bran ya guarda ese dado.")
        otra = Tables(self.archivo, cached())
        self.assertIn("rayo/d20", otra.visit(self.room, self.player)["table"]["coleccion"]["mios"])
        for malo in ("accion/d8", "hielo/d7", "hielo", None):
            with self.assertRaises(TableError):
                self.do(self.gm, "regalar", actor="bran", specimen=malo)


if __name__ == "__main__":
    unittest.main()
