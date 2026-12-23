import concurrent.futures
import tempfile
import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "fuente"))
from bestiario_mesa import cached
from encuentro_dirigido import TableError
from servidor_direccion import Tables


class Direccion(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.catalog = cached()
        self.tables = Tables(Path(folder.name) / "mesas.sqlite3", self.catalog)
        sala = self.tables.create()
        self.room, self.gm = sala["id"], sala["key"]
        self.player = self.get(self.gm)["invitation"]
        self.duende = self.get(self.gm)["table"]["actors"][1]["id"]
        self.number = 0

    def get(self, key):
        return self.tables.visit(self.room, key)

    def do(self, key, op, **fields):
        self.number += 1
        return self.tables.visit(self.room, key, {"event": f"prueba-{self.number:05}", "rev": self.get(key)["rev"], "op": op, **fields})

    def ensayo_bran(self):
        practice = self.tables.create(bran=True)
        self.room, self.gm = practice["id"], practice["key"]
        self.player = self.get(self.gm)["invitation"]
        table = self.get(self.player)["table"]
        self.duende = table["attack"]["from"]
        self.assertEqual(self.duende, table["active"])
        self.assertEqual(table["attack"]["pressure"], 8)
        self.assertEqual([d["value"] for d in table["pool"]], [6, 4, 2])
        self.assertNotIn("branPractice", table)
        return table

    def ensayo_rojo(self, empieza=True):
        practice = self.tables.create(bran=True, dados_rojos=True, empieza_bran=empieza)
        self.room, self.gm = practice["id"], practice["key"]
        self.player = self.get(self.gm)["invitation"]
        t = self.get(self.player)["table"]
        self.duende = next(a["id"] for a in t["actors"] if a["kind"] == "enemy")
        self.assertEqual(t["roguelite"]["furyBoard"], [None]*3)
        self.assertEqual(t["roguelite"]["fury"], 3)
        self.assertEqual(t["active"], "bran" if empieza else self.duende)
        return t

    def rojo(self, index, rival, origen=None, ronda=1, key=None):
        return self.do(key or self.player, "rog.placeFury", actor="bran", slot=index,
                       target=rival, round=ronda, **{"from": origen})["table"]

    def test_bran_furia_desde_la_ficha_antes_de_marcar_sin_perder_vida(self):
        original = self.room, self.gm, self.get(self.gm)
        self.ensayo_rojo()
        self.rojo(2, self.duende)
        t = self.rojo(0, self.duende)
        self.assertEqual(t["roguelite"]["furyBoard"], [self.duende, None, self.duende])
        self.assertEqual(t["actors"][0]["hp"], 8)
        self.assertEqual(self.get(self.gm)["table"]["roguelite"]["furyBoard"], t["roguelite"]["furyBoard"])
        self.do(self.player, "assign", actor="bran", index=1, target=self.duende)
        t = self.do(self.player, "attack", actor="bran", gear="axe", target=self.duende, faces=[2])["table"]
        self.assertEqual(t["roguelite"]["strike"]["extras"],
                         [{"type": "fury", "sides": 6, "slot": i} for i in (0, 2)])
        self.assertEqual(t["roguelite"]["furyBoard"], ["spent", None, "spent"])
        self.assertEqual(t["roguelite"]["fury"], 1)
        with self.assertRaises(TableError):
            self.rojo(1, self.duende)
        for cara in (3, 5):
            hit = t["attack"]
            t = self.do(self.player, "rog.extra", actor="bran", anchor=hit["rolls"][0],
                        rolled=len(hit["rolls"]), faces=[cara])["table"]
        total = t["roguelite"]["furyResult"]
        self.assertEqual((total["base"], total["pressure"], total["lost"]), (4, 14, 3))
        self.assertEqual([d["value"] for d in total["dice"] if d["type"] == "Furia"], [3, 5])
        self.assertEqual(total, self.get(self.gm)["table"]["roguelite"]["furyResult"])
        with self.assertRaises(TableError):
            self.rojo(2, self.duende)
        self.assertEqual(self.tables.visit(original[0], original[1]), original[2])

    def test_bran_recoger_rojos_de_la_peana_y_no_duplicarlos_entre_puestos(self):
        self.ensayo_rojo()
        self.rojo(1, self.duende)
        with self.assertRaises(TableError):
            self.rojo(1, self.duende, key=self.gm)
        t = self.rojo(1, None, self.duende, key=self.gm)
        self.assertEqual(t["roguelite"]["furyBoard"], [None]*3)
        with self.assertRaises(TableError):
            self.rojo(1, None, self.duende)
        for slot, destino, ronda in ((0, "bran", 1), (-1, self.duende, 1),
                                     (1, self.duende, 2), (3, self.duende, 1)):
            with self.assertRaises(TableError):
                self.rojo(slot, destino, ronda=ronda)
        with self.assertRaises(TableError):
            self.do(self.player, "rog.prime", actor="bran", target=self.duende, amount=1)
        self.rojo(2, self.duende)
        t = self.do(self.player, "pass", actor="bran")["table"]
        self.assertEqual(t["roguelite"]["furyBoard"], [None]*3)
        t = self.do(self.gm, "pass", actor=self.duende)["table"]
        self.assertEqual(t["round"], 2)
        self.assertEqual(t["roguelite"]["fury"], 3)

    def test_bran_rojos_no_se_ganan_ni_se_gastan_al_defender(self):
        self.ensayo_rojo(empieza=False)
        with self.assertRaises(TableError):
            self.rojo(0, self.duende)
        with self.assertRaises(TableError):
            self.do(self.player, "rog.expose", actor="bran", faces=[1])
        t = self.do(self.player, "resolve", actor="bran")["table"]
        self.assertEqual(t["actors"][0]["hp"], 7)
        self.assertEqual((t["roguelite"]["fury"], t["roguelite"]["earned"]), (3, 0))
        self.assertEqual(t["roguelite"]["furyBoard"], [None]*3)

    def test_bran_rojos_solo_sobre_rivales_visibles_y_del_golpe(self):
        self.ensayo_rojo()
        source = next(c for c in self.catalog["enemies"] if c["name"].casefold() == "duende")
        otro = self.do(self.gm, "spawn", source=source["id"], hidden=True, x=5, y=3, size=1)["chosen"]
        with self.assertRaises(TableError):
            self.rojo(0, otro)
        self.do(self.gm, "visibility", actor=otro)
        self.rojo(0, otro)
        self.rojo(2, self.duende)
        for i in (1, 2):
            self.do(self.player, "assign", actor="bran", index=i, target=self.duende)
        t = self.do(self.player, "attack", actor="bran", gear="axe", target=self.duende, faces=[3])["table"]
        self.assertEqual(t["attack"]["base"], 6)
        self.assertEqual(t["roguelite"]["furyBoard"], [otro, None, "spent"])
        self.assertEqual(t["roguelite"]["strike"]["extras"], [{"slot":2, "sides":6, "type":"fury"}])

    def test_bran_una_herida_se_convierte_en_un_dado_del_arma(self):
        original = self.room, self.gm, self.get(self.gm)
        self.ensayo_bran()
        t = self.do(self.player, "resolve", actor="bran")["table"]
        self.assertEqual(t["active"], "bran")
        self.assertEqual((t["actors"][0]["hp"], t["roguelite"]["fury"]), (7, 1))
        self.assertEqual([d["use"] for d in t["pool"]], ["reserve"] * 3)
        self.do(self.player, "assign", actor="bran", index=1, target=self.duende)
        self.do(self.player, "rog.prime", actor="bran", target=self.duende, amount=1)
        t = self.do(self.player, "attack", actor="bran", gear="axe",
                    target=self.duende, faces=[2])["table"]
        self.assertEqual(t["roguelite"]["strike"]["extras"], [{"type":"fury", "sides":6}])
        self.assertEqual(t["roguelite"]["fury"], 0)
        self.assertEqual(self.tables.visit(original[0], original[1]), original[2])

    def test_bran_defender_con_dos_y_cambiar_de_conjunto(self):
        self.ensayo_bran()
        self.do(self.player, "assign", actor="bran", index=2, target="bran")
        t = self.do(self.player, "resolve", actor="bran")["table"]
        self.assertEqual(t["active"], "bran")
        self.assertEqual((t["actors"][0]["hp"], t["roguelite"]["fury"]), (8, 0))
        self.assertEqual([d["use"] for d in t["pool"]], ["reserve", "reserve", "spent"])
        t = self.do(self.player, "loadout", actor="bran", loadout=1, die=1)["table"]
        self.assertEqual(t["material"]["loadout"], 1)
        self.assertEqual([d["use"] for d in t["pool"]], ["reserve", "spent", "spent"])

    def test_bran_puede_reaccionar_antes_del_paso_automatico(self):
        for action in ({"action":"step", "x":1, "y":3}, {"action":"counter"}):
            with self.subTest(action=action):
                self.ensayo_bran()
                for i in [0,1]:
                    t = self.do(self.player, "assign", actor="bran", index=i, target="bran")["table"]
                strike = t["roguelite"]["strike"]
                self.assertEqual(t["active"], self.duende)
                self.assertEqual(strike["surplus"], 2)
                with self.assertRaises(TableError):
                    self.do(self.player, "resolve", actor="bran")
                t = self.do(self.player, "rog.react", actor="bran", anchor=strike["anchor"],
                            target=self.duende, amount=2, **action)["table"]
                self.assertEqual(t["active"], "bran")
                self.assertIsNone(t["attack"])
                self.assertEqual(t["actors"][0]["hp"], 8)

    def test_bran_talento_y_pocion_consumen_piezas_distintas(self):
        self.ensayo_bran()
        self.do(self.player, "resolve", actor="bran")
        t = self.do(self.player, "rog.talent", actor="bran", slot=1)["table"]
        self.assertEqual(t["roguelite"]["walk"]["bonus"], 2)
        self.assertTrue(t["roguelite"]["talents"][1]["spent"])
        t = self.do(self.player, "rog.heal", actor="bran", index=2, faces=[1])["table"]
        self.assertEqual(t["actors"][0]["hp"], 8)
        self.assertEqual(t["pool"][2]["use"], "spent")
        self.assertEqual(t["roguelite"]["fury"], 1)

    def test_bran_exponerse_respeta_el_limite_por_ronda(self):
        golpe = self.ensayo_bran()["roguelite"]["strike"]
        args = dict(actor="bran", anchor=golpe["anchor"], faces=[6])
        t = self.do(self.player, "rog.expose", **args)["table"]
        self.assertEqual(t["attack"]["pressure"], 14)
        with self.assertRaises(TableError):
            self.do(self.player, "rog.expose", **args)
        t = self.do(self.player, "resolve", actor="bran")["table"]
        self.assertEqual((t["active"], t["roguelite"]["fury"]), ("bran", 2))

    def test_real_templates_are_independent_and_secrets_private(self):
        source = next(c for c in self.catalog["enemies"] if c["name"].casefold() == "duende")
        before = self.get(self.player)
        new = self.do(self.gm, "spawn", source=source["id"], hidden=True, x=5, y=3, size=1)["chosen"]
        self.do(self.gm, "health", actor=new, delta=-2)
        self.do(self.gm, "free", actor=new, sides=8, critical=True)
        self.assertEqual(before, self.get(self.player))
        with self.assertRaises(PermissionError):
            self.tables.visit(self.room, self.player, catalogue=True)
        with self.assertRaises(PermissionError):
            self.get("otro")
        with self.assertRaises(TableError):
            self.do(self.player, "move", actor=new, x=0, y=1)
        self.do(self.gm, "visibility", actor=new)
        public = self.get(self.player)["table"]
        self.assertEqual(len(public["actors"]), 3)
        self.assertNotIn("source", public["actors"][-1])
        self.assertNotIn("hp", public["actors"][-1])
        self.assertEqual(public["rolls"], [])
        enemies = self.get(self.gm)["table"]["actors"][1:]
        self.assertEqual([m["hp"] for m in enemies], [5, 3])
        self.assertEqual(enemies[0]["source"]["equipment"][0]["name"], "Estilete")
        self.do(self.gm, "ability", actor=new, index=0)
        self.assertIn("Bola de fuego", self.get(self.player)["table"]["note"])

    def test_both_seats_attack_defend_and_move_dice(self):
        pool = self.do(self.player, "pool", faces=[6,5,3])["table"]["pool"]
        self.do(self.player, "assign", index=0, target="reserve")
        self.do(self.gm, "turn", actor=self.duende)
        hit = self.do(self.gm, "attack", actor=self.duende, target="bran", item=0)["table"]["attack"]
        self.assertEqual(hit["base"], 3)
        self.assertIn(hit["pressure"], (4, 5, 6, 7))
        self.do(self.player, "assign", index=0, target="bran")
        result = self.do(self.player, "resolve")["table"]
        self.assertIsNone(result["attack"])
        self.assertEqual(result["actors"][0]["hp"], 8 - max(0, hit["pressure"] - pool[0]["value"]) // 7)
        self.do(self.gm, "turn", actor="bran")
        self.do(self.player, "assign", index=1, target=self.duende)
        result = self.do(self.player, "attack", item=0, target=self.duende, faces=[3])["table"]
        self.assertIsNone(result["attack"])
        impact = {"from": "bran", "to": self.duende, "blocks": 2}
        self.assertEqual(result["log"][-1]["impact"], impact)
        self.assertEqual(self.get(self.gm)["table"]["log"][-1]["impact"], impact)
        roll = self.get(self.player)["table"]["rolls"][-1]
        moved = self.do(self.player, "putdie", roll=roll["id"], x=1.9, y=.9)["table"]["rolls"][-1]
        self.assertEqual((roll["name"], roll["value"]), (moved["name"], moved["value"]))
        self.assertEqual(moved["x"], 1.9)
        self.assertTrue(all(d["value"] == 0 for d in self.do(self.gm, "round")["table"]["pool"]))

    def test_settled_positions_follow_the_roll_and_ignore_a_late_collision(self):
        self.do(self.player, "pool", faces=[6, 5, 3])
        point = {"x": .5, "y": .5}
        die = self.do(self.player, "assign", index=1, target="reserve", position=point)["table"]["pool"][1]
        rest = dict(x=.61, y=.48, yaw=.34, lift=0)
        change = dict(roll=die["rollId"], placement=die["placement"], previous=None, rest=rest)
        table = self.do(self.player, "feltrest", changes=[change])["table"]
        self.assertEqual(table["pool"][1]["feltRest"], rest)
        self.assertEqual(self.get(self.gm)["table"]["pool"][1]["value"], 5)
        self.do(self.gm, "assign", index=1, target="reserve", position=point)
        table = self.do(self.player, "feltrest", changes=[change])["table"]
        self.assertNotIn("feltRest", table["pool"][1])
        current = dict(change, placement=table["pool"][1]["placement"])
        with self.assertRaises(TableError):
            self.do(self.player, "feltrest", changes=[dict(current, rest=dict(rest, x=1.4))])
        self.do(self.gm, "tray", roll=die["rollId"], target="spent", fromUse="reserve", x=.5)
        table = self.do(self.player, "feltrest", changes=[current])["table"]
        self.assertEqual(table["pool"][1]["use"], "spent")
        self.assertNotIn("feltRest", table["pool"][1])

    def test_fresh_die_can_move_without_rolling_or_reusing_an_old_placement(self):
        fresh = dict(index=1, roll=None, target="reserve", round=1, position={"x": .18, "y": .7})
        table = self.do(self.player, "assign", **fresh)["table"]
        die = table["pool"][1]
        self.assertEqual((die["value"], die["use"], table["rolls"]), (0, "ready", []))
        rest = dict(space="cloth", w=2.14, h=1.33, x=.09, y=.88, yaw=.17, lift=0)
        change = dict(index=1, round=1, previous=None, placement=die["placement"], rest=rest)
        with self.assertRaises(TableError):
            self.do(self.player, "feltrest", changes=[dict(change, rest=dict(rest, h=0))])
        self.do(self.player, "feltrest", changes=[change])
        self.assertEqual(self.get(self.gm)["table"]["pool"][1]["feltRest"], rest)
        self.do(self.gm, "assign", **fresh)
        self.assertNotIn("feltRest", self.do(self.player, "feltrest", changes=[change])["table"]["pool"][1])
        self.do(self.player, "pool", faces=[6, 5, 3])
        self.assertNotIn("position", self.get(self.player)["table"]["pool"][1])
        with self.assertRaises(TableError):
            self.do(self.player, "assign", **fresh)
        self.do(self.gm, "round")
        self.assertNotIn("feltRest", self.do(self.player, "feltrest", changes=[dict(change, placement=None)])["table"]["pool"][1])
        with self.assertRaises(TableError):
            self.do(self.player, "assign", **fresh)

    def test_seis_grados_de_cada_cajon_se_prestan_y_vuelven(self):
        for family in ("accion", "arma", "critico", "mesa"):
            for sides in (4, 6, 8, 10, 12, 20):
                specimen = f"{family}/d{sides}"
                with self.subTest(specimen=specimen):
                    self.do(self.gm, "lend", actor="bran", specimen=specimen, value=sides, position={"x": .5, "y": .5})
                    die = self.get(self.player)["table"]["pool"][-1]
                    self.assertEqual((die["bankKey"], die["sides"], die["value"]), (specimen, sides, sides))
                    if family in ("arma", "critico"):
                        self.assertEqual(die["finish"], {"arma": "steel", "critico": "critical"}[family])
                    self.do(self.gm, "recall", actor="bran", roll=die["rollId"])
                    self.assertEqual(len(self.get(self.player)["table"]["pool"]), 3)
        for key in ("critico/d14", "accion/d100", "mesa/d04", "otra/d20"):
            with self.assertRaises(TableError):
                self.do(self.gm, "lend", actor="bran", specimen=key, value=1, position={"x": .5, "y": .5})

    def test_borrowed_die_shares_the_felt_with_a_full_hand(self):
        point = {"x": .29, "y": .81}
        grant = dict(actor="bran", specimen="accion/d6", value=5, position=point)
        first = self.do(self.player, "lend", **grant)["table"]["pool"][-1]
        second = self.do(self.gm, "lend", **grant)["table"]["pool"][-1]
        self.assertNotEqual(first["rollId"], second["rollId"])
        self.do(self.player, "recall", roll=first["rollId"])
        pool = self.do(self.player, "pool", faces=[6, 3, 2])["table"]["pool"]
        extra = pool[3]
        for i in range(3):
            self.do(self.player, "assign", index=i, target="reserve", position={"x": .1+i*.3, "y": .35})
        resting = self.get(self.gm)["table"]["pool"]
        self.assertEqual([d["use"] for d in resting], ["reserve"]*4)
        self.assertEqual(sum(d["value"] for d in resting), 16)
        self.assertEqual(resting[3]["position"], point)
        self.do(self.gm, "tray", roll=extra["rollId"], fromUse="reserve", target="spent", x=.12)
        other_point = {"x": .72, "y": .59}
        self.do(self.gm, "tray", roll=extra["rollId"], fromUse="spent", target="reserve", position=other_point)
        self.do(self.gm, "round")
        retained = self.get(self.player)["table"]["pool"][3]
        self.assertEqual((retained["position"], retained["value"]), (other_point, 5))
        self.do(self.gm, "recall", roll=extra["rollId"])
        self.assertEqual(len(self.get(self.player)["table"]["pool"]), 3)

    def test_each_action_die_can_be_rolled_again_independently(self):
        first = dict(actor="bran", index=1, round=1, fromUse="ready", faces=[2])
        room = self.do(self.player, "actionDie", **first)["table"]
        self.assertEqual([d["value"] for d in room["pool"]], [0, 2, 0])
        old = room["pool"][1]["rollId"]
        with self.assertRaises(TableError):
            self.do(self.gm, "actionDie", **first)
        room = self.do(self.gm, "actionDie", **{**first, "roll": old, "faces": [6]})["table"]
        self.assertEqual([d["value"] for d in room["pool"]], [0, 6, 0])
        self.assertFalse(any(r["id"] == old for r in room["rolls"]))
        self.assertEqual(len(room["rolls"]), 1)

    def test_spent_tray_preserves_the_roll_and_rejects_stale_drops(self):
        die = self.do(self.gm, "pool", faces=[6, 3, 2])["table"]["pool"][0]
        roll = die["rollId"]
        drop = dict(actor="bran", roll=roll, target="spent", fromUse=die["use"], x=.28)
        with self.assertRaises(TableError):
            self.do(self.player, "tray", **{**drop, "actor": self.duende})
        with self.assertRaises(TableError):
            self.do(self.gm, "tray", **{**drop, "x": 3})
        paid = self.do(self.gm, "tray", **drop)["table"]["pool"][0]
        self.assertEqual((paid["use"], paid["trayX"], paid["value"]), ("spent", .28, die["value"]))
        with self.assertRaises(TableError):
            self.do(self.gm, "tray", **drop)
        moved = self.do(self.gm, "tray", **{**drop, "fromUse": "spent", "x": .8, "y": .24})["table"]["pool"][0]
        self.assertEqual((moved["trayX"], moved["trayY"]), (.8, .24))
        returned = self.do(self.gm, "tray", roll=roll, fromUse="spent", target="reserve")["table"]["pool"][0]
        self.assertEqual((returned["use"], returned["rollId"], returned["value"]), ("reserve", roll, die["value"]))
        self.assertNotIn("trayX", returned)
        self.assertNotIn("trayY", returned)
        self.do(self.player, "tray", **{**drop, "fromUse": "reserve"})
        pose = {"x": 1.5, "y": .5, "z": .25, "q": [0, 0, 0, 1]}
        released = self.do(self.player, "tray", roll=roll, fromUse="spent", target="ready", pose=pose)["table"]
        self.assertEqual(next(r for r in released["rolls"] if r["id"] == roll)["pose"], pose)
        self.assertEqual(released["pool"][0]["value"], die["value"])
        self.do(self.gm, "round")
        self.do(self.gm, "pool", faces=[5, 2, 1])
        with self.assertRaises(TableError):
            self.do(self.gm, "tray", **drop)

    def test_borrowed_bonus_die_keeps_its_card_and_face_across_seats(self):
        anchor = {"key": "armor", "u": .25, "v": .7, "height": .24}
        pose = {"x": 2, "y": 6, "z": .35, "q": [0, 0, 0, 1], "sheet": anchor}
        self.do(self.gm, "lend", actor="bran", specimen="arma/d6", value=4, target="ready", pose=pose)
        table = self.get(self.player)["table"]
        loan = table["pool"][-1]
        self.assertEqual((loan["use"], loan["value"]), ("ready", 4))
        roll = loan["rollId"]
        self.assertEqual(next(r["pose"] for r in table["rolls"] if r["id"] == roll), pose)
        with self.assertRaises(TableError):
            self.do(self.player, "putdie", roll=roll, pose=dict(pose, sheet=dict(anchor, u=2)))
        edge = dict(pose, sheet=dict(anchor, key="shield", u=1.12))
        packet = dict(pose, sheet=dict(anchor, key="frame", edge={"key": "shield", "u": 1.12, "v": .7}))
        self.do(self.player, "putdie", roll=roll, pose=packet)
        self.assertEqual(next(r["pose"] for r in self.get(self.gm)["table"]["rolls"] if r["id"] == roll), edge)
        self.do(self.player, "tray", roll=roll, fromUse="ready", target="spent", x=.1, y=.8)
        board = {k: v for k, v in pose.items() if k != "sheet"}
        board["y"] = 1
        self.do(self.player, "tray", roll=roll, fromUse="spent", target="ready", pose=board)
        updated = next(r for r in self.get(self.gm)["table"]["rolls"] if r["id"] == roll)
        self.assertEqual((updated["value"], updated["pose"]), (4, board))

    def test_retry_concurrency_and_large_bases(self):
        rev = self.get(self.gm)["rev"]
        cmd = dict(event="una-sola-accion", op="health", actor=self.duende, delta=-1, rev=rev)
        with concurrent.futures.ThreadPoolExecutor(max_workers=2) as workers:
            states = list(workers.map(lambda _: self.tables.visit(self.room, self.gm, cmd), (1, 2)))
        self.assertTrue(all(s["table"]["actors"][1]["hp"] == 4 for s in states))
        with self.assertRaises(InterruptedError):
            self.tables.visit(self.room, self.gm, {**cmd, "event": "otra-accion"})
        source = self.catalog["enemies"][0]["id"]
        with self.assertRaises(TableError):
            self.do(self.gm, "spawn", source=source, hidden=False, x=4, y=3, size=4)
        self.do(self.gm, "spawn", source=source, hidden=True, x=0, y=0, size=4)
        self.assertEqual(len(self.get(self.player)["table"]["actors"]), 2)
        with self.assertRaises(TableError):
            self.do(self.player, "health", delta=3)

    def test_last_defense_die_resolves_without_a_confirmation(self):
        self.do(self.gm, "rog.open")
        self.do(self.player, "pool", faces=[1, 1, 1])
        while self.get(self.gm)["table"]["active"] != self.duende:
            self.do(self.gm, "pass")
        result = self.do(self.gm, "attack", actor=self.duende, target="bran", item=0, faces=[4])
        self.assertIsNotNone(result["table"]["attack"])
        for index in range(2):
            result = self.do(self.player, "assign", index=index, target="bran")
            self.assertEqual(result["table"]["attack"]["guard"], index + 1)
        result = self.do(self.player, "assign", index=2, target="bran")["table"]
        self.assertIsNone(result["attack"])
        self.assertEqual(result["actors"][0]["hp"], 8)
        self.assertTrue(all(d["use"] == "spent" for d in result["pool"]))


if __name__ == "__main__":
    unittest.main()
