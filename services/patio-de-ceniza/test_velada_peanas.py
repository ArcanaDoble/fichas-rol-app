"""El grabado es un rasgo visible del rival, independiente de su tamaño."""

import secrets
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "original" / "fuente"))

import servidor_direccion as servidor
from bestiario_mesa import boss_inlay
from cartografia_mesa import TableError


class CantoDeJefe(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.tables = servidor.Tables(Path(folder.name) / "peanas.sqlite3", servidor.bestiary.cached())
        new = self.tables.create()
        self.room, self.gm = new["id"], new["key"]
        self.player = self.tables.visit(self.room, self.gm)["invitation"]
        self.ogre = next(a for a in self.tables.catalog["enemies"] if a["name"].casefold() == "ogro")

    def send(self, key, op, **args):
        rev = self.tables.visit(self.room, key)["rev"]
        return self.tables.visit(self.room, key, dict(event=secrets.token_hex(8), rev=rev, op=op, **args))

    def actors(self, key):
        return {a["id"]: a for a in self.tables.visit(self.room, key)["table"]["actors"]}

    def test_jefe_revelado_sin_estadisticas(self):
        chief = self.send(self.gm, "spawn", x=0, y=0, source=self.ogre["id"],
                          size=1, hidden=True, boss=True)["chosen"]
        self.assertNotIn(chief, self.actors(self.player))
        self.send(self.gm, "visibility", actor=chief)
        visible = self.actors(self.player)[chief]
        self.assertTrue(visible["boss"])
        self.assertFalse({"source", "hp", "maxHp", "category", "role"} & set(visible))
        self.assertNotIn("boss", self.actors(self.gm)[chief]["source"])
        self.send(self.gm, "health", actor=chief, delta=-1)
        self.assertEqual(self.actors(self.player)[chief], visible)
        self.send(self.gm, "visibility", actor=chief)
        self.assertNotIn(chief, self.actors(self.player))

    def test_el_tamano_no_confiere_el_distintivo(self):
        large = self.send(self.gm, "spawn", x=4, y=0, size=2, source=self.ogre["id"])["chosen"]
        self.assertNotIn("boss", self.actors(self.player)[large])
        with self.assertRaises(TableError):
            self.send(self.player, "spawn", x=0, y=0, size=1, source=self.ogre["id"], boss=True)
        with self.assertRaises(TableError):
            self.send(self.gm, "spawn", x=0, y=0, size=1, source=self.ogre["id"], boss="no")

    def test_distintivo_de_plantilla_y_eleccion_del_master(self):
        for source in [{"category": "boss"}, {"categoria": "Jefe"}, {"role": " JEFE "}, {"boss": True}]:
            self.assertTrue(boss_inlay(source))
        self.assertFalse(boss_inlay(dict(name="Jefe", category="elite", independentInitiative=True)))
        self.ogre["role"] = "Jefe"
        chief = self.send(self.gm, "spawn", x=0, y=0, size=1, source=self.ogre["id"])["chosen"]
        normal = self.send(self.gm, "spawn", x=4, y=0, size=1, source=self.ogre["id"], boss=False)["chosen"]
        self.assertTrue(self.actors(self.player)[chief]["boss"])
        self.assertNotIn("boss", self.actors(self.player)[normal])
