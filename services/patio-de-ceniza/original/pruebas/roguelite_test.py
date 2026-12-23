"""Circuitos jugables del expediente Roguelite, con el mismo protocolo de la mesa."""
import copy
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "fuente"))
import modo_roguelite as mode
from cartografia_mesa import TableError
from encuentro_dirigido import apply, new_actor, new_table, projection
from material_mesa import prepare_material, treasure


CAT = json.loads((ROOT / "arte/bestiario/catalogo.json").read_text(encoding="utf-8"))["enemies"]


class Roguelite(unittest.TestCase):
    def setUp(self):
        self.room = new_table(CAT)
        self.enemy = self.room["actors"][1]["id"]
        self.bran = self.room["actors"][0]
        self.do("rog.open")

    def do(self, op, gm=True, seat="bran", **fields):
        c = {"op": op, **fields}
        # El almacén de la mesa entrega el estado comprometido solo al confirmar.
        original = copy.deepcopy(self.room)
        try:
            if op.startswith("rog."):
                return mode.aplicar(self.room, c, gm, seat)
            snap = mode.antes(self.room, c, gm, seat)
            if not snap.get("handled"):
                apply(self.room, c, gm, CAT, seat)
            mode.despues(self.room, c, gm, seat, snap)
        except (TableError, ValueError):
            self.room = original
            self.bran = self.room["actors"][0]
            raise

    def roll(self, faces=(6, 5, 2)):
        self.do("pool", False, actor="bran", faces=list(faces))

    def round(self):
        for _ in range(len(self.room["actors"])):
            self.do("pass", actor=self.room["active"])

    def rules(self, gm=True, seat="bran"):
        return mode.proyectar(self.room, gm, seat)

    def hit_on_bran(self, cell=(2, 2), duel=False):
        self.roll((8, 6, 4))
        if cell:
            self.do("move", False, actor="bran", x=cell[0], y=cell[1], duel=duel)
        for index in range(3):
            self.do("assign", False, actor="bran", index=index, target="reserve")
        self.do("pass", False, actor="bran")
        self.do("attack", actor=self.enemy, target="bran", item=0, faces=[1])
        self.assertEqual(4, self.room["attack"]["pressure"])
        return self.room["attack"]["rolls"][0]

    def test_excedente_dos_reservas_un_solo_contraataque_y_un_solo_dueno(self):
        anchor = self.hit_on_bran()
        guest = new_actor(copy.deepcopy(self.bran["source"]), 0, 3, 1, False, hero=True)
        guest.update(id="puesto2", name="Cora", participating=False)
        self.room["actors"].append(guest)
        self.do("assign", False, actor="bran", index=0, target="bran")
        event = dict(actor="bran", anchor=anchor, amount=4, action="counter", target=self.enemy)
        self.assertEqual(4, self.rules(False)["strike"]["surplus"])
        with self.assertRaises(TableError):
            self.do("resolve", False, actor="bran")
        with self.assertRaises(TableError):
            self.do("rog.react", False, seat="puesto2", **event)
        self.do("assign", False, actor="bran", index=1, target="bran")
        with self.assertRaises(TableError):
            self.do("rog.react", False, **event)
        event["amount"] = 10
        self.assertEqual(10, self.rules(False)["strike"]["surplus"])
        expected = [{"id": self.room["pool"][i]["rollId"], "value": v} for i, v in enumerate([4, 6])]
        for master in (True, False):
            self.assertEqual(expected, projection(self.room, master)["attack"]["reactionDice"])
        self.assertNotIn("reactionDice", projection(self.room, False, "puesto2")["attack"])
        with self.assertRaises(TableError):
            self.do("rog.react", False, **{**event,"anchor":"golpe-anterior"})
        self.room["attack"]["private"] = True
        self.assertIsNone(self.rules(False)["strike"])
        self.assertIsNone(projection(self.room, False)["attack"])
        with self.assertRaises(TableError):
            self.do("rog.react", False, **event)
        self.room["attack"]["private"] = False
        nrolls = len(self.room["rolls"])
        self.do("rog.react", False, **event)
        self.assertIsNone(self.room["attack"])
        self.assertEqual(3, self.room["actors"][1]["hp"])  # 10 / CD 4 = 2 bloques.
        self.assertEqual(8, self.bran["hp"])
        self.assertEqual(["spent", "spent", "reserve"], [d["use"] for d in self.room["pool"]])
        self.assertEqual(nrolls, len(self.room["rolls"]))
        self.assertIn("devuelve 10", self.room["log"][-1]["text"])
        with self.assertRaises(TableError):
            self.do("rog.react", False, **event)
        self.assertEqual(3, self.room["actors"][1]["hp"])

    def test_la_defensa_conserva_solo_el_dado_que_supera_la_presion(self):
        anchor = self.hit_on_bran()
        self.do("assign", False, actor="bran", index=2, target="bran")
        self.assertNotIn("reactionDice", projection(self.room, False)["attack"])
        before = copy.deepcopy(self.room)
        for i in [0, 1]:
            self.room = copy.deepcopy(before)
            self.do("assign", False, actor="bran", index=i, target="bran")
            rejoined = projection(json.loads(json.dumps(self.room)), False)
            d = rejoined["pool"][i]
            self.assertEqual("spent", d["use"])
            self.assertEqual([{"id": d["rollId"], "value": d["value"]}], rejoined["attack"]["reactionDice"])
            self.assertEqual(d["value"], before["pool"][i]["value"])
            self.do("rog.react", False, actor="bran", anchor=anchor, amount=d["value"],
                    action="step", x=self.bran["x"], y=self.bran["y"])
            self.assertIsNone(projection(self.room, False)["attack"])

    def test_excedente_reposiciona_sin_pasos_y_sale_del_duelo(self):
        enemy = self.room["actors"][1]
        anchor = self.hit_on_bran((enemy["x"], enemy["y"]), duel=True)
        self.assertEqual(self.enemy, self.bran["duel"])
        self.do("assign", False, actor="bran", index=1, target="bran")
        event = dict(actor="bran", anchor=anchor, amount=2, action="step")
        before = dict(self.rules()["walk"])
        with self.assertRaises(TableError):
            self.do("rog.react", False, **event, x=0, y=3)
        self.do("rog.react", False, **event, x=2, y=1)
        self.assertEqual((2,1),(self.bran["x"],self.bran["y"]))
        self.assertFalse(self.bran.get("duel"))
        self.assertFalse(self.room["actors"][1].get("duel"))
        self.assertEqual(before, self.rules()["walk"])
        self.assertEqual(self.enemy, self.room["active"])
        self.assertIsNone(self.room["attack"])

    def test_excedente_toque_fuera_de_alcance_y_empate(self):
        anchor = self.hit_on_bran(cell=None)
        self.do("assign", False, actor="bran", index=2, target="bran")
        self.assertEqual(0, self.rules(False)["strike"]["surplus"])
        with self.assertRaises(TableError):
            self.do("rog.react", False, actor="bran", anchor=anchor, amount=0, action="step",x=1,y=2)
        self.do("assign", False, actor="bran", index=0, target="bran")
        with self.assertRaises(TableError):
            self.do("rog.react", False, actor="bran", anchor=anchor, amount=8, action="counter",target=self.enemy)
        self.do("rog.react", False, actor="bran", anchor=anchor, amount=8, action="step",x=1,y=2)
        self.assertIsNone(self.room["attack"])
        self.assertEqual(5,self.room["actors"][1]["hp"])

    def test_excedente_defensor_enemigo_responde_el_master(self):
        self.roll((8,2,1))
        self.do("move", False, actor="bran", x=2, y=2)
        self.do("assign", False, actor="bran", index=2, target=self.enemy)
        self.do("attack",False, actor="bran", target=self.enemy, gear="axe", faces=[1])
        self.do("guard", actor=self.enemy, sides=12, faces=[self.bran["cd"]+2])
        event = dict(actor=self.enemy, anchor=self.room["attack"]["rolls"][0], amount=self.bran["cd"], action="counter",target="bran")
        with self.assertRaises(TableError):
            self.do("rog.react", False, **event)
        self.do("rog.react", **event)
        self.assertEqual(7,self.bran["hp"])
        self.assertEqual(1,self.rules()["fury"])
        self.assertEqual([self.enemy],mode.preparar(self.room)["mainSpent"])
        self.assertIsNone(self.room["attack"])

    def test_empate_anula_sin_pieza_y_conserva_las_demas_reservas(self):
        self.hit_on_bran()
        self.do("assign", False, actor="bran", index=2, target="bran")
        self.assertEqual(0,self.rules(False)["strike"]["surplus"])
        self.do("resolve",False,actor="bran")
        self.assertIsNone(self.room["attack"])
        self.assertEqual(8,self.bran["hp"])
        self.assertEqual(["reserve","reserve","spent"],[d["use"] for d in self.room["pool"]])

    def test_order_and_pool_survive_tie_and_group(self):
        goblin = self.room["actors"][1]
        self.do("spawn", source=goblin["source"]["id"], x=4, y=1, hidden=False)
        self.roll((6, 5, 2))
        self.assertEqual("bran", self.room["active"])  # 6+2 = la iniciativa fija 8 del Duende.
        self.assertEqual([1, 2], [len(block) for block in self.rules()["order"]])
        self.assertEqual(["ready"]*3, [d["use"] for d in self.room["pool"]])
        self.do("pass", False)
        later = self.room["actors"][-1]["id"]
        self.do("turn", actor=later)
        self.do("pass", actor=later)
        self.assertEqual(self.enemy, self.room["active"])
        with self.assertRaises(TableError):
            self.do("turn", actor=later)
        self.do("pass", actor=self.enemy)
        self.assertEqual("iniciativa", self.rules()["phase"])
        self.roll((1, 1, 1))
        self.assertEqual("bran", self.room["active"])  # nueva reserva; orden inicial conservado
        self.assertEqual(2, self.room["round"])
        with self.assertRaises(TableError):
            self.do("pool", faces=[1,1,1])

    def test_move_sprint_undo_and_finite_dice(self):
        self.roll()
        self.do("move", False, actor="bran", x=1, y=0)
        with self.assertRaises(TableError):
            self.do("move", False, actor="bran", x=0, y=0)
        self.do("rog.sprint", False, actor="bran", index=2)
        self.do("move", False, actor="bran", x=0, y=0)
        self.assertEqual(3, self.rules()["walk"]["spent"])
        self.do("undoMove", actor="bran")
        self.assertEqual(2, self.rules()["walk"]["spent"])
        self.assertEqual("spent", self.room["pool"][2]["use"])
        with self.assertRaises(TableError):
            self.do("rog.sprint", False, actor="bran", index=2)
        self.do("rog.talent", False, actor="bran", slot=1)
        self.assertEqual(4, self.rules()["walk"]["bonus"])
        with self.assertRaises(TableError):
            self.do("rog.talent", False, actor="bran", slot=1)

    def test_fury_expose_before_defense_and_spend_on_extra_die(self):
        self.roll()
        self.do("pass", False)
        self.do("attack", actor=self.enemy, target="bran", item=0, faces=[3])
        anchor = self.room["attack"]["rolls"][0]
        self.do("rog.expose", False, actor="bran", anchor=anchor, faces=[6])
        self.assertEqual(self.enemy, self.room["rolls"][-1]["actor"])
        with self.assertRaises(TableError):
            self.do("rog.expose", False, actor="bran", anchor=anchor, faces=[6])
        self.do("resolve", False)
        self.assertEqual(2, self.rules()["fury"])
        with self.assertRaises(TableError):
            self.do("attack", actor=self.enemy, target="bran", item=0, faces=[2])
        self.do("pass", actor=self.enemy)
        self.roll((8,3,2))
        self.do("move", False, actor="bran", x=2,y=2)
        self.do("assign", False, actor="bran", index=0,target=self.enemy)
        self.do("rog.prime", False, actor="bran", amount=1, target=self.enemy)
        self.do("attack", False, actor="bran", gear="axe",target=self.enemy,faces=[6])
        anchor = self.room["attack"]["rolls"][0]
        self.assertEqual(["fury","critical"], [p["type"] for p in self.rules()["strike"]["extras"]])
        with self.assertRaises(TableError):
            self.do("resolve")
        self.do("rog.extra", False, actor="bran", anchor=anchor, faces=[1])
        self.do("rog.extra", False, actor="bran", anchor=anchor, faces=[6])
        self.do("rog.extra", False, actor="bran", anchor=anchor, faces=[3])
        with self.assertRaises(TableError):
            self.do("rog.extra", False, actor="bran", anchor=anchor, faces=[3])
        self.assertEqual(24, self.room["attack"]["pressure"])
        self.do("resolve")
        self.assertEqual(2, self.rules()["fury"])

    def test_master_manual_sheet_spends_neither_steps_nor_fury(self):
        self.roll()
        with self.assertRaises(TableError):
            self.do("move", False, actor="bran", x=4, y=2, fichaManual=True)
        self.do("move", actor="bran", x=4, y=2, fichaManual=True)
        self.assertEqual((4, 2), (self.bran["x"], self.bran["y"]))
        self.assertEqual(0, self.rules()["walk"]["spent"])
        self.do("edge", x=5, y=2, axis="v", kind="wall")
        with self.assertRaises(TableError):
            self.do("move", actor="bran", x=5, y=2, fichaManual=True)
        self.do("assign", False, actor="bran", index=0, target=self.enemy)
        s = mode.preparar(self.room)
        s["fury"] = 1
        s["prime"] = {"amount": 1, "target": self.enemy}
        self.do("attack", actor="bran", target=self.enemy, gear="axe", faces=[6], fichaManual=True)
        self.assertFalse(self.rules()["strike"]["extras"])
        self.do("resolve", actor=self.enemy, fichaManual=True)
        self.assertEqual(1, self.rules()["fury"])

    def test_funda_cobra_solo_el_dado_agarrado(self):
        self.roll()
        roll = self.room["pool"][1]["rollId"]
        with self.assertRaises(TableError):
            self.do("loadout", False, actor="bran", loadout=1, die=1, roll="tirada-anterior")
        self.assertEqual(0, prepare_material(self.room)["loadout"])
        self.do("loadout", False, actor="bran", loadout=1, die=1, roll=roll)
        self.assertEqual(1, prepare_material(self.room)["loadout"])
        self.assertEqual(["ready", "spent", "ready"], [p["use"] for p in self.room["pool"]])
        with self.assertRaises(TableError):
            self.do("loadout", False, actor="bran", loadout=0, die=1, roll=roll)
        self.assertEqual(1, prepare_material(self.room)["loadout"])

    def test_strength_keeps_three_physical_dice_and_no_fake_pressure(self):
        self.roll()
        with self.assertRaises(TableError):
            self.do("loadout", actor="bran", loadout=1)
        self.do("loadout", actor="bran", loadout=1, die=2)
        self.do("move", False, actor="bran",x=2,y=2)
        self.do("assign", False, actor="bran",index=0,target=self.enemy)
        self.do("rog.talent", False, actor="bran",slot=0,target=self.enemy)
        self.assertEqual(self.enemy,self.rules()["strength"])
        self.do("attack", False, actor="bran", gear="greatsword", target=self.enemy,faces=[3,2])
        self.assertEqual(11,self.room["attack"]["pressure"])
        self.assertEqual(3,len(self.room["pool"]))
        self.assertEqual(["spent","ready","spent"],[d["use"] for d in self.room["pool"]])
        self.assertTrue(self.rules()["talents"][0]["spent"])

    def test_gold_and_uses_cannot_be_duplicated(self):
        self.roll()
        self.do("rog.talent", False, actor="bran", slot=1)
        self.bran["hp"] = 3
        with self.assertRaises(TableError):
            self.do("rog.finish", False)
        self.do("rog.finish")
        self.assertEqual(2,treasure(self.room)["gold"])
        with self.assertRaises(TableError):
            self.do("rog.finish")
        self.do("rog.camp")
        self.assertEqual(4,self.bran["hp"])
        with self.assertRaises(TableError):
            self.do("rog.rest")
        treasure(self.room)["gold"] += 1
        self.do("rog.rest")
        self.assertEqual(0,treasure(self.room)["gold"])
        self.assertEqual(self.bran["maxHp"],self.bran["hp"])
        self.assertFalse(self.rules()["talents"][1]["spent"])
        with self.assertRaises(TableError):
            self.do("rog.rest")

    def test_potion_resolves_real_d4_and_spends_only_one_copy(self):
        self.roll()
        self.bran["hp"] = 3
        self.bran["status"] = ["Envenenado"]
        with self.assertRaises(TableError):
            self.do("rog.heal",False,actor="bran",index=2,faces=[3])
        self.bran["status"] = []
        self.do("rog.heal",False,actor="bran",index=2,faces=[3])
        self.assertEqual(6,self.bran["hp"])
        self.assertEqual("Poción de curación",self.room["rolls"][-1]["label"])
        self.assertEqual("absent",prepare_material(self.room)["gear"]["potion"]["slot"])
        with self.assertRaises(TableError):
            self.do("rog.heal",False,actor="bran",index=1,faces=[4])
        self.assertEqual("ready",self.room["pool"][1]["use"])

    def test_extra_seat_pays_own_die_and_cannot_take_bran(self):
        profile = copy.deepcopy(self.bran["source"])
        a=new_actor(profile,1,3,1,False,hero=True)
        a.update(id="puesto2",name="Cora",initiative=5,actionSides=[6,6,6])
        self.room["actors"].append(a)
        group=[{"sides":6,"value":0,"use":"ready","target":None} for _ in range(3)]
        self.room["playerPools"]={"puesto2":group}
        self.roll()
        self.assertEqual(["puesto2"],self.rules()["pending"])
        for d,v in zip(group,[5,4,2]):d["value"]=v
        mode.despues(self.room,{"op":"puesto.tirada"},False,"puesto2",{})
        self.assertEqual("puesto2",self.room["active"])
        self.assertEqual([2,1], [len(block) for block in self.rules()["order"]])
        self.assertNotIn("talents",self.rules(False,"puesto2"))
        with self.assertRaises(TableError):
            self.do("rog.talent",False,seat="puesto2",actor="bran",slot=1)
        self.do("rog.sprint",False,seat="puesto2",actor="puesto2",index=1)
        self.assertEqual(4,self.rules(False,"puesto2")["walk"]["bonus"])
        self.assertEqual("ready",self.room["pool"][1]["use"])

    def test_secret_enemy_and_hidden_attack_do_not_leave_names_or_ids(self):
        self.roll()
        self.do("visibility",actor=self.enemy)
        self.assertNotIn(self.enemy,json.dumps(self.rules(False)))
        self.room["scene"]["published"]=False
        self.assertEqual({},self.rules(False))

    def test_levantar_gasta_el_dado_y_todos_caidos_termina_la_run(self):
        extra=new_actor(copy.deepcopy(self.bran["source"]),1,3,1,False,hero=True)
        extra.update(id="puesto2",name="Cora",hp=0)
        self.room["actors"].append(extra)
        self.roll()
        self.do("rog.aid",False,actor="bran",target="puesto2",index=2)
        self.assertEqual(1,extra["hp"])
        self.assertEqual("spent",self.room["pool"][2]["use"])
        self.do("health",actor="puesto2",delta=-1)
        self.do("health",actor="bran",delta=-9)
        self.assertEqual("derrota",self.rules()["phase"])
        with self.assertRaises(TableError):
            self.do("rog.finish")

    def test_barrera_protege_del_critico_no_de_la_presion(self):
        from hechizos_mesa import preparar as magic
        self.roll()
        self.do("loadout", actor="bran", loadout=1, die=2)
        self.do("move", False, actor="bran",x=2,y=2)
        self.do("assign", False, actor="bran",index=0,target=self.enemy)
        self.do("assign", False, actor="bran",index=1,target=self.enemy)
        magic(self.room)["barreras"][self.enemy]={"protecciones":["critico"]}
        self.do("attack", False, actor="bran", gear="greatsword",target=self.enemy,faces=[8,3])
        self.assertEqual([],self.rules()["strike"]["extras"])
        self.assertEqual(22,self.room["attack"]["pressure"])

    def test_talents_are_copies_and_intimidation_is_not_a_kill(self):
        r=new_table(CAT)
        for slot in range(3):
            mode.aplicar(r,{"op":"rog.prepareTalent","slot":slot,"talent":"Intimidación"},False)
        self.assertEqual(["Intimidación"]*3,[t["name"] for t in mode.preparar(r)["talents"]])
        self.roll()
        self.do("rog.talent",False,actor="bran",slot=2,target=self.enemy)
        self.assertEqual(["bran"],[a["id"] for a in self.room["actors"]])
        self.assertEqual(0,treasure(self.room)["gold"])

if __name__=="__main__":
    unittest.main()

