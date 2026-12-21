"""Pruebas del frasco sobre la peana de Bran con dos puestos reales."""
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "fuente"))
from bestiario_mesa import cached
from encuentro_dirigido import TableError
from servidor_direccion import Tables


class Redoma(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.tables = Tables(Path(folder.name) / "mesas.sqlite3", cached())
        sala = self.tables.create(bran=True, dados_rojos=True, empieza_bran=True)
        self.room, self.gm = sala["id"], sala["key"]
        self.player = self.tables.visit(self.room, self.gm)["invitation"]
        self.number = 0

    def get(self, key=None):
        return self.tables.visit(self.room, key or self.player)["table"]

    def do(self, op, participant=None, **fields):
        self.number += 1
        key = participant or self.player
        state = self.tables.visit(self.room, key)
        t = state["table"]
        cmd = {"event": f"ensayo-{self.number:05}", "rev": state["rev"], "op": op, "actor": "bran"}
        if op in ("rog.potion", "rog.heal"):
            cmd.update(round=t["round"], potionRev=t["roguelite"].get("potionRev", 0))
        return self.tables.visit(self.room, key, {**cmd, **fields})["table"]

    def place(self):
        return self.do("rog.potion", action="place", slot="inv0")

    def pay(self, index=2):
        return self.do("rog.potion", action="pay", payment=self.get()["pool"][index]["rollId"], index=index)

    def throw(self, face):
        p = self.get()["roguelite"].get("potion", {})
        return self.do("rog.heal", result=p.get("result"), faces=[face])

    def take_back(self):
        return self.do("rog.potion", action="return", slot="inv0")

    def recover(self):
        die = self.get()["pool"][2]
        return self.do("tray", roll=die["rollId"], target="reserve", fromUse="spent")

    def check_hp(self, value):
        for key in (self.gm, self.player):
            t = self.get(key)
            self.assertEqual(t["actors"][0]["hp"], value)
            stones = t["material"]["stones"]
            self.assertEqual(sum(m["slot"] == "life" for m in stones.values()), value)

    def test_practica_de_cura_muestra_cada_cara_sin_sumar_tiradas(self):
        sala = self.tables.create(bran=True, dados_rojos=True, curacion=True)
        self.room, self.gm = sala["id"], sala["key"]
        self.player = self.tables.visit(self.room, self.gm)["invitation"]
        self.check_hp(4)
        self.assertEqual(self.get()["active"], "bran")
        self.place()
        self.pay()
        for value in (1, 4, 3, 2):
            self.throw(value)
            self.check_hp(4 + value)
        self.take_back()
        self.check_hp(4)

    def test_acercar_el_frasco_y_pagar_no_cura_hasta_que_el_jugador_lance(self):
        self.do("health", self.gm, delta=-3)
        p = self.place()["roguelite"]["potion"]
        self.assertTrue(p["placed"])
        self.assertFalse(p["paid"])
        with self.assertRaises(TableError):
            self.throw(3)
        t = self.pay()
        self.assertEqual(t["pool"][2]["use"], "spent")
        self.assertIsNone(t["roguelite"]["potion"]["result"])
        self.check_hp(5)
        t = self.throw(2)
        self.check_hp(7)
        self.assertEqual(t["material"]["gear"]["potion"]["slot"], "absent")
        self.assertEqual(t["roguelite"]["potion"], self.get(self.gm)["roguelite"]["potion"])
        self.assertEqual(t["rolls"][-1]["finish"], "amber")

    def test_pago_previo_exige_mover_el_frasco_y_permite_recuperar_el_dado(self):
        self.do("health", self.gm, delta=-2)
        self.assertFalse(self.pay()["roguelite"]["potion"]["placed"])
        with self.assertRaises(TableError):
            self.throw(4)
        self.assertNotIn("potion", self.recover()["roguelite"])
        self.pay()
        self.place()
        p = self.recover()["roguelite"]["potion"]
        self.assertTrue(p["placed"])
        self.assertIsNone(p["paid"])
        with self.assertRaises(TableError):
            self.throw(4)
        self.pay(1)
        self.throw(1)
        self.check_hp(7)

    def test_repetir_sustituye_la_cura_limitada_y_retira_el_d4_anterior(self):
        self.do("health", self.gm, delta=-2)
        self.place()
        self.pay()
        t = self.throw(4)
        self.assertEqual(t["roguelite"]["potion"]["gain"], 2)
        self.check_hp(8)
        old = t["roguelite"]["potion"]["result"]
        t = self.throw(1)
        self.assertNotIn(old, [r["id"] for r in t["rolls"]])
        self.assertEqual(t["pool"][2]["use"], "spent")
        self.check_hp(7)
        t = self.throw(3)
        self.check_hp(8)
        self.recover()
        self.check_hp(8)
        t = self.take_back()
        self.assertNotIn("potion", t["roguelite"])
        self.assertEqual(t["pool"][2]["use"], "reserve")
        self.assertEqual(t["material"]["gear"]["potion"]["slot"], "inv0")
        self.check_hp(6)

    def test_devolver_el_frasco_no_gasta_ni_devuelve_otros_dados(self):
        self.do("health", self.gm, delta=-3)
        self.place()
        self.pay()
        t = self.take_back()
        self.assertEqual(t["pool"][2]["use"], "spent")
        self.check_hp(5)
        self.recover()
        self.place()
        self.pay()
        self.throw(1)
        t = self.take_back()
        self.assertEqual(t["pool"][2]["use"], "spent")
        self.check_hp(5)
        self.recover()
        self.check_hp(5)

    def test_un_ajuste_posterior_de_vida_se_respeta(self):
        self.do("health", self.gm, delta=-4)
        self.place()
        self.pay()
        self.throw(2)
        self.do("health", self.gm, delta=-1)
        self.assertTrue(self.get()["roguelite"]["potion"]["adjusted"])
        with self.assertRaises(TableError):
            self.throw(3)
        self.take_back()
        self.check_hp(5)

    def test_solo_bran_y_el_master_gestionan_su_frasco(self):
        self.do("puesto.abrir", self.gm, seat="puesto2", name="Alba", x=0, y=3)
        guest = self.tables.visit(self.room, self.gm)["invitations"]["puesto2"]
        self.do("health", self.gm, delta=-3)
        self.place()
        r = self.pay()["roguelite"]
        other = self.get(guest)["roguelite"]
        self.assertNotIn("potion", other)
        self.assertNotIn("potionRev", other)
        with self.assertRaises(TableError):
            self.do("rog.potion", guest, action="return", potionRev=r["potionRev"])
        with self.assertRaises(TableError):
            self.do("rog.heal", guest, faces=[4], potionRev=r["potionRev"])
        self.check_hp(5)
        self.throw(2)
        self.check_hp(7)
        self.do("rog.potion", self.gm, action="return")
        self.check_hp(5)

    def test_un_frasco_en_la_peana_no_se_duplica_en_equipo(self):
        self.do("health", self.gm, delta=-2)
        with self.assertRaises(TableError):
            self.do("rog.potion", action="place", slot="inv0", potionRev=False)
        self.place()
        for key in (self.gm, self.player):
            with self.assertRaises(TableError):
                self.do("gear", key, key="potion", slot="absent")
        self.assertTrue(self.get()["roguelite"]["potion"]["placed"])
        self.take_back()
        self.check_hp(6)

    def test_gestos_tardios_y_costes_incorrectos_no_duplican_la_cura(self):
        with self.assertRaises(TableError):
            self.place()
        self.do("health", self.gm, delta=-2)
        self.place()
        with self.assertRaises(TableError):
            self.do("rog.potion", action="pay", index=2, payment="otro")
        t = self.pay()
        with self.assertRaises(TableError):
            self.pay(1)
        with self.assertRaises(TableError):
            self.do("rog.potion", action="return", slot="inv1")
        with self.assertRaises(TableError):
            self.throw(5)
        self.throw(1)
        with self.assertRaises(TableError):
            self.do("rog.heal", self.gm, potionRev=t["roguelite"]["potionRev"], faces=[4])
        self.check_hp(7)

    def test_al_ceder_solo_se_guarda_el_frasco_sin_consumir(self):
        self.do("health", self.gm, delta=-2)
        self.place()
        self.pay()
        t = self.do("pass")
        self.assertNotIn("potion", t["roguelite"])
        self.assertEqual(t["material"]["gear"]["potion"]["slot"], "inv0")
        self.check_hp(6)
        with self.assertRaises(TableError):
            self.place()

    def test_al_ceder_desaparece_el_frasco_vacio_sin_revertir_la_cura(self):
        self.do("health", self.gm, delta=-2)
        self.place()
        self.pay()
        self.throw(2)
        t = self.do("pass")
        self.assertNotIn("potion", t["roguelite"])
        self.assertEqual(t["material"]["gear"]["potion"]["slot"], "absent")
        self.check_hp(8)
