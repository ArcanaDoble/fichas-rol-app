import base64
import io
import json
import sys
import tempfile
import threading
import unittest
from contextlib import closing
from concurrent.futures import ThreadPoolExecutor
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "fuente"))
from bestiario_mesa import cached
from encuentro_dirigido import TableError
from servidor_direccion import Handler, Tables


class Mesa(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.catalog = cached()
        self.tables = Tables(Path(folder.name) / "salas.sqlite3", self.catalog)
        room = self.tables.create()
        self.room, self.gm = room["id"], room["key"]
        self.player = self.get(self.gm)["invitation"]
        self.enemy = self.get(self.gm)["table"]["actors"][1]["id"]
        self.serial = 0

    def get(self, key):
        return self.tables.visit(self.room, key)

    def do(self, credential, op, **fields):
        self.serial += 1
        return self.tables.visit(
            self.room,
            credential,
            dict(op=op, event=f"accion-{self.serial:06d}", rev=self.get(credential)["rev"], **fields),
        )

    def table(self, key):
        return self.get(key)["table"]

    def test_gesto_de_pieza_libre_conserva_identidad_y_deshace_en_un_paso(self):
        self.do(self.gm, "prop", kind="chest", x=1, y=0, snap=False, dx=.3, dy=-.15)
        self.do(self.gm, "prop", kind="light", style="cold", x=2, y=2, dx=.25)
        self.do(self.gm, "prop", kind="tree", x=4, y=2)
        before = self.table(self.gm)["scene"]["props"]
        chest, focus, tree = before
        gesture = dict(source=chest, x=2, y=2, dx=-.34, dy=.22, snap=False, scale=1.5, angle=45)
        with self.assertRaises(TableError):
            self.do(self.player, "scene-piece", **gesture)
        for invalid in [dict(x=4), dict(scale=2.1), dict(dx=.6), dict(angle=390), dict(snap="no")]:
            with self.assertRaises(TableError):
                self.do(self.gm, "scene-piece", **{**gesture, **invalid})
        self.assertEqual(self.table(self.gm)["scene"]["props"], before)
        self.do(self.gm, "scene-piece", kind="tree", hidden=True, **gesture)
        moved = self.table(self.player)["scene"]["props"]
        self.assertEqual(moved, [dict(chest, x=2, y=2, dx=-.34, dy=.22, scale=1.5, angle=45), focus, tree])
        with self.assertRaises(TableError):
            self.do(self.gm, "scene-piece", source=chest, remove=True)
        self.do(self.gm, "scene-undo")
        self.assertEqual(self.table(self.gm)["scene"]["props"], before)
        self.do(self.gm, "scene-piece", source=chest, snap=True, x=1, y=1)
        snapped = self.table(self.gm)["scene"]["props"][0]
        self.assertEqual((snapped["dx"], snapped["dy"]), (0, 0))
        self.do(self.gm, "scene-piece", source=snapped, remove=True)
        self.assertEqual(self.table(self.gm)["scene"]["props"], [focus, tree])
        self.do(self.gm, "scene-undo")
        self.assertEqual(self.table(self.gm)["scene"]["props"], [snapped, focus, tree])

    def test_el_master_acciona_la_tapa_sin_repartir_ni_mover_el_cofre(self):
        self.do(self.gm, "prop", kind="chest", x=1, y=0, snap=False, dx=.3, dy=-.15)
        self.do(self.gm, "prop", kind="tree", x=3, y=2)
        props = lambda key: self.table(key)["scene"]["props"]
        chest, tree = props(self.gm)
        loot = self.table(self.gm)["loot"]
        for key, source, value in [(self.player, chest, True), (self.gm, tree, True),
                                   (self.gm, chest, "sí"), (self.gm, chest, 1)]:
            with self.assertRaises(TableError):
                self.do(key, "scene-piece", source=source, open=value)
        self.do(self.gm, "scene-piece", source=chest, open=True, x=2, y=2, gold=55)
        raised = dict(chest, open=True)
        self.assertEqual(props(self.player), [raised, tree])
        self.assertEqual(self.table(self.gm)["loot"], loot)
        with self.assertRaises(TableError):
            self.do(self.player, "scene-piece", source=raised, open=False)
        with self.assertRaises(TableError):
            self.do(self.gm, "scene-piece", source=chest, open=False)
        self.do(self.gm, "scene-undo")
        self.assertEqual(props(self.gm), [chest, tree])
        self.do(self.gm, "scene-piece", source=chest, open=True)
        self.do(self.gm, "scene-piece", source=raised, x=4, y=0, snap=True)
        moved = props(self.gm)[0]
        self.assertTrue(moved["open"])
        self.do(self.gm, "fog", mode="hide", cells=[[4, 0]])
        self.assertEqual(props(self.player), [tree])
        self.do(self.gm, "scene-piece", source=moved, open=False)
        self.assertEqual(props(self.player), [tree])
        self.do(self.gm, "fog", mode="show", cells=[[4, 0]])
        self.assertEqual(props(self.player), [dict(moved, open=False), tree])
        self.assertEqual(self.table(self.gm)["loot"], loot)

    def chest(self, key, action, **args):
        scene = self.table(self.gm)["scene"]
        source = next(p for p in scene["props"] if p["kind"] == "chest")
        return self.do(self.gm, "chest", instance=scene["instance"], source=source,
                       key=key, action=action, **args)["table"]

    def test_reserva_solo_para_el_master_incluso_al_abrir_y_al_guardar_la_sala(self):
        self.do(self.gm, "prop", kind="chest", x=1, y=0)
        guest = self.do(self.gm, "puesto.abrir", seat="puesto2", name="Alba", x=0, y=3)["invitations"]["puesto2"]
        initial = [self.get(k) for k in (self.player, guest)]
        potion = "044025fe6c3955"
        self.chest("oro", "stock", delta=7)
        self.chest(potion, "stock", delta=2)
        stored = {"oro": 7, potion: 2}
        self.assertEqual(self.table(self.gm)["scene"]["reserves"], {"1,0": stored})
        # Ni siquiera varía la revisión pública al tocar una reserva.
        self.assertEqual(initial, [self.get(k) for k in (self.player, guest)])
        chest = initial[0]["table"]["scene"]["props"][0]
        for key in (self.player, guest):
            for action in ("stock", "take", "put"):
                with self.assertRaises(TableError):
                    self.do(key, "chest", instance="patio-inicial", source=chest, action=action,
                            key="oro", delta=1, x=2, y=0)
        with self.assertRaises(TableError):
            self.chest(potion, "take", x=2, y=0)
        with self.assertRaises(TableError):
            self.do(self.gm, "prop", kind="tree", x=1, y=0)
        self.do(self.gm, "scene-piece", source=chest, open=True)
        for k in (guest, self.player):
            self.assertNotIn("reserves", self.table(k)["scene"])
            self.assertNotIn(potion, json.dumps(self.get(k)))
        visible = self.get(guest)
        self.chest("oro", "stock", delta=-1)
        self.assertEqual(visible, self.get(guest))
        self.do(self.gm, "scene-undo")
        self.assertEqual(self.get(guest), visible)
        self.do(self.gm, "scene-piece", source=dict(chest, open=True), x=2, y=2, snap=True)
        self.assertEqual(self.table(self.gm)["scene"]["reserves"], {"2,2": stored})
        saved = self.do(self.gm, "scenario", action="save", name="Cofre B1")["table"]["library"][0]
        self.do(self.gm, "prop", kind="erase", x=2, y=2)
        self.assertNotIn("reserves", self.table(self.gm)["scene"])
        self.do(self.gm, "scene-undo")
        self.assertEqual(self.table(self.gm)["scene"]["reserves"], {"2,2": stored})
        self.chest("oro", "take", x=3, y=0)
        restored = self.do(self.gm, "scenario", action="open", id=saved["id"])["table"]
        self.assertEqual(restored["scene"]["reserves"], {"2,2": stored})
        self.assertEqual(restored["loot"]["coins"], [])
        self.assertNotIn(potion, json.dumps(self.get(self.player)))

    def test_el_paso_se_prepara_en_una_sala_nueva_y_respeta_cada_linea_de_vision(self):
        original = self.get(self.gm)
        demo = self.tables.create(paso=True)
        room, gm = demo["id"], demo["key"]
        private = self.tables.visit(room, gm)
        guest = private["invitation"]
        self.assertNotEqual(room, self.room)
        self.assertEqual(private["rev"], 1)
        table = private["table"]
        self.assertEqual(table["scene"]["name"], "El paso del Fresno")
        self.assertEqual(table["scene"]["reserves"]["5,1"]["oro"], 6)
        self.assertNotIn("undoArea", table["utiles"])
        self.assertFalse(table["scene"].get("undo"))
        start = self.tables.visit(room, guest)
        self.assertEqual(len(start["table"]["actors"]), 1)
        self.assertNotIn("reserves", start["table"]["scene"])
        door = next(e for e in start["table"]["scene"]["edges"] if e["kind"] == "door")
        self.assertFalse(door["open"])
        opened = self.tables.visit(room, guest, dict(op="door", axis="h", x=3, y=2, open=True,
                                                  rev=start["rev"], event="paso-puerta"))
        self.assertEqual(len(opened["table"]["actors"]), 2)
        self.assertFalse(any(p["kind"] == "chest" for p in opened["table"]["scene"]["props"]))
        window = self.tables.visit(room, guest, dict(op="move", actor="bran", x=5, y=3,
                                                  rev=opened["rev"], event="paso-ventana"))
        self.assertTrue(any(p["kind"] == "chest" for p in window["table"]["scene"]["props"]))
        self.assertNotIn("reserves", window["table"]["scene"])
        self.assertEqual(self.get(self.gm), original)

    def test_cuatro_puestos_solo_conocen_el_cofre_y_el_oro_si_los_ven(self):
        self.assertNotIn("practiceSeats", self.table(self.gm))
        practice = self.tables.create(grupo=True)
        self.room, self.gm = practice["id"], practice["key"]
        private = self.get(self.gm)
        self.assertIs(private["table"]["practiceSeats"], True)
        keys = [private["invitation"], *(private["invitations"][seat]
                                         for seat in ("puesto2", "puesto3", "puesto4"))]
        self.assertEqual(len(set(keys)), 4)

        before = [self.get(key) for key in keys]
        self.chest("910af5c28052e0", "stock", delta=1)
        self.assertEqual([self.get(key) for key in keys], before)
        source = next(p for p in self.table(self.gm)["scene"]["props"] if p["kind"] == "chest")
        self.do(self.gm, "scene-piece", source=source, open=True)
        self.chest("oro", "take", amount=5, x=5, y=2)
        # Desde D5 se ve F3. F4, junto a la ventana, también alcanza F2.
        # E2 está al otro lado del muro y A2 dentro de la niebla.
        for key, lid, gold in zip(keys, (False, True, True, False), (5, 5, 0, 0)):
            guest = self.get(key)
            table = guest["table"]
            with self.subTest(puesto=table["seat"]):
                self.assertNotIn("invitations", guest)
                self.assertNotIn("practiceSeats", table)
                self.assertNotIn("reserves", table["scene"])
                self.assertFalse(any("stock" in p for p in table["scene"]["props"]))
                self.assertEqual(any(p["kind"] == "chest" and p["open"]
                                     for p in table["scene"]["props"]), lid)
                self.assertEqual(len(table["loot"]["coins"]), gold)
                self.assertEqual(self.get(key), guest)
        self.assertEqual([a["id"] for a in self.table(keys[-1])["actors"]], ["puesto4"])

    def test_solo_recoger_oro_entregado_visible_para_el_propio_puesto(self):
        practice = self.tables.create(paso=True)
        self.room, self.gm = practice["id"], practice["key"]
        keys = [self.get(self.gm)["invitation"]]
        for seat, name, x, y in (("puesto2", "Gala", 5, 3), ("puesto3", "Teo", 4, 1)):
            keys.append(self.do(self.gm, "puesto.abrir", seat=seat, name=name,
                                x=x, y=y)["invitations"][seat])
        bran, gala, teo = keys
        chest = next(p for p in self.table(self.gm)["scene"]["props"] if p["kind"] == "chest")
        self.do(self.gm, "scene-piece", source=chest, open=True)
        first = self.chest("oro", "take", x=5, y=2)["loot"]["coins"][0]
        key, pose = first["id"], first["pose"]
        self.assertEqual(self.table(gala)["loot"]["coins"], [first])
        self.assertEqual(self.table(teo)["loot"]["coins"], [])
        with self.assertRaises(TableError):
            self.do(teo, "loot", action="pocket", id=key)
        with self.assertRaises(TableError):
            self.do(gala, "loot", actor="bran", action="pocket", id=key)
        for action in ("move", "place", "withdraw"):
            with self.assertRaises(TableError):
                self.do(gala, "loot", action=action, id=key, pose=pose)
        self.do(self.gm, "fog", mode="hide", cells=[[5, 2]])
        with self.assertRaises(TableError):
            self.do(gala, "loot", action="pocket", id=key)
        self.do(self.gm, "fog", mode="show", cells=[[5, 2]])
        self.do(gala, "loot", action="pocket", id=key)
        for k in (self.gm, bran, gala, teo):
            self.assertEqual(self.table(k)["loot"], {"gold": 1, "coins": []})
        # El fondo se consulta en todo puesto. Las extracciones siguen
        # perteneciendo a quienes controlan la bolsa, incluso en la misma losa.
        with self.assertRaises(TableError):
            self.do(gala, "loot", action="withdraw", id="oro-prueba-1", pose=pose)
        self.do(bran, "loot", action="withdraw", id="oro-prueba-1", pose=pose)
        self.assertEqual(self.table(gala)["loot"], {"gold": 0, "coins": []})
        with self.assertRaises(TableError):
            self.do(gala, "loot", action="pocket", id="oro-prueba-1")
        # También es pública una entrega directa desde el libro del máster.
        self.do(self.gm, "loot", action="place", id="oro-entrega-1", pose=pose)
        self.assertEqual([c["id"] for c in self.table(gala)["loot"]["coins"]], ["oro-entrega-1"])
        self.do(gala, "loot", action="pocket", id="oro-entrega-1")
        self.assertEqual(self.table(gala)["loot"], {"gold": 1, "coins": []})

    def test_dos_puestos_que_tocan_la_misma_moneda_solo_suman_una(self):
        guest = self.do(self.gm, "puesto.abrir", seat="puesto2", name="Gala",
                        x=0, y=3)["invitations"]["puesto2"]
        source = self.do(self.gm, "prop", kind="chest", x=1, y=0)["table"]["scene"]["props"][0]
        self.do(self.gm, "scene-piece", source=source, open=True)
        self.chest("oro", "stock", delta=1)
        coin = self.chest("oro", "take", x=2, y=0)["loot"]["coins"][0]
        barrier = threading.Barrier(2)

        def claim(key):
            state = self.get(key)
            cmd = dict(op="loot", event="moneda-al-mismo-tiempo", action="pocket",
                       id=coin["id"], rev=state["rev"])
            barrier.wait(timeout=5)
            try:
                self.tables.visit(self.room, key, cmd)
            except InterruptedError:
                return False
            # La retransmisión del mismo evento tampoco duplica el importe.
            self.tables.visit(self.room, key, cmd)
            return True

        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sum(pool.map(claim, (self.player, guest))), 1)
        for key in (self.gm, self.player, guest):
            self.assertEqual(self.table(key)["loot"], {"gold": 1, "coins": []})
        with self.assertRaises(TableError):
            self.do(self.gm, "scene-undo")

    def test_sacar_botin_bajo_una_peana_deja_la_reserva_intacta(self):
        source = self.do(self.gm, "prop", kind="chest", x=1, y=0)["table"]["scene"]["props"][0]
        self.do(self.gm, "scene-piece", source=source, open=True)
        potion = "044025fe6c3955"
        for key in ["oro", potion]:
            self.chest(key, "stock", delta=1)
        before = self.get(self.player)
        for actor in self.table(self.gm)["actors"]:
            for key in ["oro", potion]:
                with self.assertRaisesRegex(TableError, "ficha"):
                    self.chest(key, "take", x=actor["x"], y=actor["y"])
        self.assertEqual(self.get(self.player), before)
        self.assertEqual(self.table(self.gm)["scene"]["reserves"], {"1,0": {"oro": 1, potion: 1}})

    def test_botin_de_oro_es_una_moneda_real_y_no_se_duplica_al_deshacer(self):
        guest = self.do(self.gm, "puesto.abrir", seat="puesto2", name="Alba", x=0, y=3)["invitations"]["puesto2"]
        chest = self.do(self.gm, "prop", kind="chest", x=1, y=0)["table"]["scene"]["props"][0]
        self.do(self.gm, "scene-piece", source=chest, open=True)
        self.chest("oro", "stock", delta=2)
        for fields in [dict(x=9, y=1), dict(x=1, y=0), dict(x=3, y=1, dx=.9)]:
            with self.assertRaises(TableError):
                self.chest("oro", "take", **fields)
        self.assertEqual(self.table(self.gm)["scene"]["reserves"], {"1,0": {"oro": 2}})
        result = self.chest("oro", "take", x=2, y=0)
        coin = result["loot"]["coins"][0]
        self.assertEqual(result["loot"], {"gold": 0, "coins": [coin]})
        self.assertEqual(self.table(guest)["loot"], result["loot"])
        self.chest("oro", "put", id=coin["id"])
        self.assertEqual(self.table(guest)["loot"]["coins"], [])
        self.do(self.gm, "scene-undo")
        self.assertEqual(self.table(self.gm)["loot"], result["loot"])
        self.do(self.gm, "fog", mode="hide", cells=[[2, 0]])
        self.assertEqual(self.table(guest)["loot"]["coins"], [])
        self.do(self.gm, "fog", mode="show", cells=[[2, 0]])
        self.do(self.player, "loot", action="pocket", id=coin["id"])
        self.chest("oro", "take", x=2, y=0)
        last = self.table(self.gm)["loot"]["coins"][0]
        self.assertNotEqual(last["id"], coin["id"])
        self.do(self.player, "loot", action="pocket", id=last["id"])
        with self.assertRaises(TableError):
            self.do(self.gm, "scene-undo")
        with self.assertRaises(TableError):
            self.chest("oro", "take", x=2, y=0)
        self.assertEqual(self.table(self.gm)["loot"], {"gold": 2, "coins": []})
        self.assertNotIn("reserves", self.table(self.gm)["scene"])

    def test_monedas_en_la_misma_losa_mantienen_distancia_y_limite(self):
        source = self.do(self.gm, "prop", kind="chest", x=1, y=0)["table"]["scene"]["props"][0]
        self.do(self.gm, "scene-piece", source=source, open=True)
        self.chest("oro", "stock", delta=12)
        for _ in range(5):
            self.chest("oro", "take", x=2, y=0)
        result = self.chest("oro", "take", x=2, y=0, amount=4)
        poses = [p["pose"] for p in result["loot"]["coins"]]
        self.assertEqual(len(poses), 9)
        for i, p in enumerate(poses):
            self.assertLessEqual(max(abs(p["x"] - 2), abs(p["y"])), .33)
            for other in poses[:i]:
                self.assertGreaterEqual((p["x"] - other["x"])**2 + (p["y"] - other["y"])**2, .31**2)
        with self.assertRaises(TableError):
            self.chest("oro", "take", x=2, y=0)
        self.assertEqual(self.table(self.gm)["scene"]["reserves"], {"1,0": {"oro": 3}})
        self.do(self.gm, "scene-undo")
        self.assertEqual(self.table(self.gm)["scene"]["reserves"], {"1,0": {"oro": 7}})
        self.assertEqual(len(self.table(self.gm)["loot"]["coins"]), 5)
        with self.assertRaises(TableError):
            self.chest("oro", "take", x=2, y=0, amount=5)
        self.assertEqual(self.table(self.gm)["scene"]["reserves"], {"1,0": {"oro": 7}})
        self.assertEqual(len(self.table(self.gm)["loot"]["coins"]), 5)

    def test_punado_requiere_cantidad_valida_y_desde_que_se_recoge_una_moneda_no_se_duplica(self):
        source = self.do(self.gm, "prop", kind="chest", x=1, y=0)["table"]["scene"]["props"][0]
        self.do(self.gm, "scene-piece", source=source, open=True)
        self.chest("oro", "stock", delta=6)
        self.chest("48cd5d94a6b61d", "stock", delta=3)
        for amount in (True, 1.5, 0, -1, 10, 7):
            with self.assertRaises(TableError):
                self.chest("oro", "take", x=2, y=0, amount=amount)
        with self.assertRaises(TableError):
            self.chest("48cd5d94a6b61d", "take", x=2, y=0, amount=2)
        self.chest("oro", "take", x=2, y=0, amount=5)
        public = self.table(self.player)
        coins = public["loot"]["coins"]
        self.assertEqual(len(coins), 5)
        self.assertTrue(all(set(c) == {"id", "pose"} for c in coins))
        self.assertNotIn("reserves", public["scene"])
        self.do(self.player, "loot", action="pocket", id=coins[-1]["id"])
        with self.assertRaises(TableError):
            self.do(self.gm, "scene-undo")
        remaining = self.table(self.gm)
        self.assertEqual(remaining["loot"], {"gold": 1, "coins": coins[:-1]})
        self.assertEqual(remaining["scene"]["reserves"]["1,0"]["oro"], 1)

    def test_hallazgo_de_la_forja_solo_se_publica_al_sacarlo(self):
        guest = self.do(self.gm, "puesto.abrir", seat="puesto2", name="Alba", x=0, y=3)["invitations"]["puesto2"]
        chest = self.do(self.gm, "prop", kind="chest", x=1, y=0)["table"]["scene"]["props"][0]
        self.do(self.gm, "scene-piece", source=chest, open=True)
        scroll = "48cd5d94a6b61d"
        for key, delta in [(False, 1), ("inexistente", 1), ("oro", 0), ("oro", True), ("oro", -1)]:
            with self.assertRaises(TableError):
                self.chest(key, "stock", delta=delta)
        self.chest(scroll, "stock", delta=2)
        self.chest("oro", "stock", delta=7)
        self.do(self.gm, "fog", mode="hide", cells=[[2, 0]])
        before = self.get(guest)
        self.chest(scroll, "take", x=2, y=0)
        self.assertEqual(before, self.get(guest))
        self.do(self.gm, "scene-undo")
        self.assertEqual(self.table(self.gm)["utiles"]["items"], [])
        self.do(self.gm, "fog", mode="show", cells=[[2, 0]])
        card = self.chest(scroll, "take", x=2, y=0)["utiles"]["items"][0]
        self.assertEqual(self.table(guest)["utiles"]["items"][0]["card"]["name"], "Pergamino")
        self.chest(scroll, "put", id=card["id"])
        self.assertEqual(self.table(self.player)["utiles"]["items"], [])
        self.assertEqual(self.table(self.gm)["scene"]["reserves"]["1,0"][scroll], 2)
        next_item = self.chest(scroll, "take", x=3, y=0)["utiles"]["items"][0]
        self.do(guest, "util.mover", id=next_item["id"], bearer="puesto2")
        with self.assertRaises(TableError):
            self.chest(scroll, "put", id=next_item["id"])
        with self.assertRaises(TableError):
            self.do(self.gm, "scene-undo")
        self.assertEqual(self.table(self.player)["utiles"]["items"], [])
        self.assertEqual(self.table(guest)["utiles"]["items"][0]["bearer"], "puesto2")
        self.assertEqual(self.table(self.gm)["scene"]["reserves"], {"1,0": {scroll: 1, "oro": 7}})

    def test_recolocar_puerta_conserva_cerrojo_y_no_sustituye_una_ventana(self):
        self.do(self.gm, "edge", kind="door", axis="h", x=0, y=1, style="wicket")
        self.do(self.gm, "edge", kind="wall", axis="v", x=2, y=1, style="window")
        self.do(self.gm, "door", axis="h", x=0, y=1, locked=True)
        before = self.table(self.gm)["scene"]["edges"]
        door = next(t for t in before if t["kind"] == "door")
        with self.assertRaises(TableError):
            self.do(self.gm, "scene-piece", source=door, axis="v", x=2, y=1)
        self.do(self.gm, "scene-piece", source=door, axis="v", x=3, y=2, locked=False)
        self.assertIn(dict(door, axis="v", x=3, y=2), self.table(self.gm)["scene"]["edges"])
        with self.assertRaises(TableError):
            self.do(self.player, "door", axis="v", x=3, y=2, open=True)
        self.do(self.gm, "scene-undo")
        self.assertEqual(self.table(self.gm)["scene"]["edges"], before)

    def test_mover_arbol_del_herbario_mantiene_su_apoyo_su_copa_y_su_modelo(self):
        self.do(self.gm, "util.arbol", model="fa-04-arbol-verde-b3", x=0, y=0)
        tree = self.table(self.gm)["scene"]["props"][0]
        pawn = self.table(self.gm)["actors"][0]
        with self.assertRaises(TableError):
            self.do(self.gm, "scene-piece", source=tree, x=pawn["x"], y=pawn["y"])
        self.do(self.gm, "scene-piece", source=tree, x=3, y=3, snap=False, dx=.46, dy=-.21,
                width=1.5, height=1.5, angle=30, vision="trunk", model="otra-especie")
        self.assertEqual(self.table(self.gm)["scene"]["props"], [
            dict(tree, x=3, y=3, snap=False, dx=.46, dy=-.21, width=1.5, height=1.5,
                 angle=30, vision="trunk", form=0)])
        self.do(self.gm, "scene-undo")
        self.assertEqual(self.table(self.gm)["scene"]["props"], [tree])

    def test_fog_live_and_historical_privacy(self):
        self.do(self.player, "pool", faces=[2,3,4])
        self.do(self.gm, "ability", actor=self.enemy, index=0)
        self.do(self.gm, "free", actor=self.enemy, sides=6, faces=[5])
        self.do(self.gm, "turn", actor=self.enemy)
        self.do(self.gm, "attack", actor=self.enemy, target="bran", item=0, faces=[2])
        state = self.do(self.gm, "fog", mode="hide", cells=[[3, 1]])["table"]
        self.assertIsNotNone(state["attack"])
        public = self.get(self.player)
        self.assertNotIn(self.enemy, json.dumps(public))
        self.assertIsNone(public["table"]["attack"])
        self.assertIsNone(public["table"]["active"])
        self.assertEqual([r["actor"] for r in public["table"]["rolls"]], ["bran"] * 3)
        self.assertNotIn("Bola de fuego", json.dumps(public))
        self.do(self.gm, "free", actor=self.enemy, sides=20, faces=[17])
        self.do(self.gm, "ability", actor=self.enemy, index=0)
        self.assertEqual(public, self.get(self.player))
        with self.assertRaises(TableError):
            self.do(self.player, "resolve")
        self.do(self.gm, "cancel")
        self.do(self.gm, "prop", kind="hazard", x=3, y=1, hidden=True)
        self.do(self.gm, "fog", mode="show", cells=[[3, 1]])
        view = self.table(self.player)
        self.assertIn(self.enemy, [a["id"] for a in view["actors"]])
        self.assertNotIn(17, [r["value"] for r in view["rolls"]])
        self.assertEqual(view["scene"]["props"], [])
        self.do(self.gm, "scene", published=False, name="Habitación secreta", cols=11)
        closed = self.get(self.player)
        self.assertNotIn("Habitaci", json.dumps(closed))
        self.assertFalse(closed["table"]["scene"]["published"])
        self.assertIsNone(closed["table"]["round"])
        self.assertIsNone(closed["table"]["material"])
        self.assertEqual(closed["table"]["actors"], [])
        self.do(self.gm, "free", actor=self.enemy, sides=20, faces=[19])
        self.assertEqual(closed, self.get(self.player))
        with self.assertRaises(TableError):
            self.do(self.player, "free", sides=6)
        self.do(self.gm, "scene", published=True)
        self.assertNotIn(19, [r["value"] for r in self.table(self.player)["rolls"]])

    def test_light_doors_footprints_and_duel(self):
        self.do(self.gm, "scene", cols=12, rows=8, vision=True, radius=1)
        self.do(self.gm, "move", actor=self.enemy, x=4, y=2, relocate=True)
        self.assertNotIn(self.enemy, json.dumps(self.table(self.player)))
        self.do(self.gm, "prop", kind="light", x=4, y=2, radius=2)
        self.assertIn(self.enemy, json.dumps(self.table(self.player)))
        self.do(self.gm, "edge", kind="door", axis="v", x=3, y=2)
        self.assertNotIn(self.enemy, json.dumps(self.table(self.player)))
        self.do(self.gm, "edge", kind="toggle", axis="v", x=3, y=2)
        self.assertIn(self.enemy, json.dumps(self.table(self.player)))
        self.do(self.player, "move", x=3, y=2)
        self.do(self.player, "move", x=4, y=2, duel=True)
        actors = self.table(self.player)["actors"]
        self.assertEqual((actors[0]["duel"], actors[1]["duel"]), (self.enemy, "bran"))
        self.assertEqual((actors[0]["size"], actors[1]["size"]), (.5, .5))
        self.assertEqual((actors[0]["duelos"], actors[1]["duelos"]), ([self.enemy], ["bran"]))
        self.do(self.player, "move", x=3, y=2)
        self.assertNotIn("duel", self.table(self.player)["actors"][1])
        self.do(self.gm, "edge", kind="toggle", axis="v", x=3, y=2)
        with self.assertRaises(TableError):
            self.do(self.player, "move", x=2, y=2)
        self.do(self.gm, "move", x=2, y=2, relocate=True)
        monster = self.catalog["enemies"][0]["id"]
        giant = self.do(self.gm, "spawn", source=monster, x=6, y=3, size=4, participating=False)["chosen"]
        with self.assertRaises(TableError):
            self.do(self.gm, "turn", actor=giant)
        self.do(self.gm, "participate", actor=giant, enabled=True)
        self.do(self.gm, "turn", actor=giant)
        with self.assertRaises(TableError):
            self.do(self.gm, "move", actor=giant, x=4, y=2, duel=True)
        with self.assertRaises(TableError):
            self.do(self.gm, "scene", cols=8)
        self.do(self.gm, "edge", x=9, y=3, axis="v", kind="wall")
        with self.assertRaises(TableError):
            self.do(self.gm, "move", actor=giant, x=7, y=3, relocate=True)
        self.do(self.gm, "spawn", source=monster, x=11, y=0, size=0.5)

    def test_mapa_hasta_z26_comparte_columnas_nuevas_y_cubre_toda_la_superficie(self):
        self.do(self.gm, "scene", cols=26, rows=26)
        self.do(self.gm, "move", actor=self.enemy, x=25, y=25, relocate=True)
        self.do(self.gm, "line", kind="wall", ax=24.1, ay=.7, bx=25.85, by=.7)
        self.assertIn(self.enemy, json.dumps(self.table(self.player)))
        self.assertEqual(self.table(self.player)["scene"]["lines"][0]["bx"], 25.85)
        with self.assertRaises(TableError):
            self.do(self.gm, "scene", cols=27)
        with self.assertRaises(TableError):
            self.do(self.gm, "scene", rows=25)
        self.do(self.gm, "fog", mode="hide", cells=[[x,y] for x in range(26) for y in range(26)])
        self.assertNotIn(self.enemy, json.dumps(self.table(self.player)))

    def test_plano_vano_sin_rejilla_misma_luz_y_colision(self):
        self.do(self.gm, "scene", vision=True, radius=1)
        self.do(self.gm, "move", actor=self.enemy, x=4, y=2, relocate=True)
        self.do(self.gm, "prop", kind="light", x=1, y=2, dx=.3, dy=.2, style="cold", radius=4)
        self.assertIn(self.enemy, json.dumps(self.table(self.player)))
        wall = dict(kind="wall", ax=2.2, ay=.25, bx=2.7, by=3.75)
        self.do(self.gm, "line", **wall)
        self.assertNotIn(self.enemy, json.dumps(self.table(self.player)))
        original = self.table(self.gm)["scene"]["lines"][0]
        opening = dict(cut=original["id"], ax=2.45, ay=2, bx=2.65, by=3.4)
        with self.assertRaises(TableError):
            self.do(self.player, "line", kind="wall", style="window", **opening)
        self.do(self.gm, "line", kind="wall", style="window", **opening)
        self.assertEqual(len(self.table(self.gm)["scene"]["lines"]), 3)
        self.assertIn(self.enemy, json.dumps(self.table(self.player)))
        with self.assertRaises(TableError):
            self.do(self.player, "move", x=3, y=2)
        self.do(self.gm, "scene-undo")
        self.assertEqual(self.table(self.gm)["scene"]["lines"], [original])
        self.do(self.gm, "line", kind="door", style="wicket", **opening)
        door = next(p for p in self.table(self.player)["scene"]["lines"] if p["kind"] == "door")
        self.assertNotIn(self.enemy, json.dumps(self.table(self.player)))
        self.do(self.player, "door", line=door["id"], open=True)
        self.assertIn(self.enemy, json.dumps(self.table(self.player)))
        self.do(self.player, "move", x=3, y=2)
        self.do(self.gm, "door", line=door["id"], locked=True)
        with self.assertRaises(TableError):
            self.do(self.player, "door", line=door["id"], open=True)
        with self.assertRaises(TableError):
            self.do(self.player, "door", line=door["id"], locked=False)
        with self.assertRaises(TableError):
            self.do(self.gm, "scene-undo")

    def test_plano_mueve_el_vano_con_ambas_jambas_sin_romper_cerradura(self):
        lines = lambda: self.table(self.gm)["scene"]["lines"]
        self.do(self.gm, "line", kind="wall", ax=.1, ay=.7, bx=5.8, by=.7)
        self.do(self.gm, "line", cut=lines()[0]["id"], kind="door", style="wicket",
                ax=1.2, ay=.7, bx=2.2, by=.7)
        door = next(l for l in lines() if l["kind"] == "door")
        self.do(self.gm, "door", line=door["id"], locked=True)
        before = lines()
        slide = dict(kind="door", style="wicket", id=door["id"], linked=True,
                     ax=2.75, ay=.7, bx=3.75, by=.7)
        with self.assertRaises(TableError):
            self.do(self.player, "line", **slide)
        self.do(self.gm, "line", **slide)
        after = sorted(lines(), key=lambda l: l["ax"])
        self.assertEqual([(l["ax"], l["bx"]) for l in after], [(.1, 2.75), (2.75, 3.75), (3.75, 5.8)])
        self.assertTrue(after[1]["locked"])
        self.do(self.gm, "scene-undo")
        self.assertEqual(lines(), before)

    def test_plano_mueve_esquina_entera_y_rechaza_nudos_imposibles(self):
        lines = lambda: self.table(self.gm)["scene"]["lines"]
        self.do(self.gm, "line", kind="wall", ax=.3, ay=.3, bx=2.3, by=.3)
        self.do(self.gm, "line", kind="wall", ax=2.3, ay=.3, bx=2.3, by=3.7)
        self.do(self.gm, "line", kind="wall", ax=5.7, ay=.3, bx=2.3, by=.3)
        before = lines()
        adjust = dict(kind="wall", id=before[0]["id"], linked=True, ax=.3, ay=.3)
        for x, y in ((2.3, 3.69), (2.3, 3.7), (5.71, .3)):
            with self.assertRaises(TableError):
                self.do(self.gm, "line", **adjust, bx=x, by=y)
            self.assertEqual(lines(), before)
        self.do(self.gm, "line", **adjust, bx=2.4, by=.7)
        for piece in lines():
            self.assertIn((2.4, .7), [(piece["ax"], piece["ay"]), (piece["bx"], piece["by"])])
        self.do(self.gm, "scene-undo")
        self.assertEqual(lines(), before)

    def test_plano_recorta_trazos_sin_descubrir_posiciones_y_pomos(self):
        self.do(self.gm, "line", kind="wall", ax=.2, ay=1.2, bx=5.8, by=1.45)
        self.do(self.gm, "line", kind="door", style="wicket", ax=3.15, ay=.6, bx=3.95, by=1.1)
        self.do(self.gm, "fog", mode="hide", cells=[[x,y] for x in range(2, 5) for y in range(2)])
        door = self.table(self.gm)["scene"]["lines"][-1]
        guest = self.table(self.player)
        self.assertNotIn(door["id"], json.dumps(guest))
        lines = guest["scene"]["lines"]
        self.assertEqual([(p["ax"], p["bx"]) for p in lines], [(.2, 2), (5, 5.8)])
        self.assertTrue(all("id" not in p for p in lines))
        with self.assertRaises(TableError):
            self.do(self.player, "door", line=door["id"], open=True)
        self.do(self.gm, "fog", mode="show", all=True)
        self.do(self.player, "door", line=door["id"], open=True)
        self.assertTrue(self.table(self.gm)["scene"]["lines"][-1]["open"])
        self.do(self.player, "door", line=door["id"], open=True)
        self.assertTrue(self.table(self.gm)["scene"]["lines"][-1]["open"])

    def test_plano_no_encierra_peanas_ni_corta_los_limites(self):
        for invalid in (
            dict(ax=1.5, ay=2, bx=1.5, by=3),
            dict(ax=-.1, ay=2, bx=2, by=3),
            dict(ax=True, ay=2, bx=2, by=3),
            dict(ax=1, ay=2, bx=1.01, by=2),
        ):
            with self.assertRaises(TableError):
                self.do(self.gm, "line", kind="wall", **invalid)
        self.do(self.gm, "line", kind="wall", ax=4.2, ay=.4, bx=5.7, by=.4)
        with self.assertRaises(TableError):
            self.do(self.gm, "scene", cols=5)
        wall = self.table(self.gm)["scene"]["lines"][0]
        self.do(self.gm, "line", kind="wall", id=wall["id"], ax=4.2, ay=.4, bx=4.9, by=.4)
        self.do(self.gm, "line", kind="erase", id=wall["id"])
        self.assertEqual(self.table(self.gm)["scene"]["lines"], [])
        self.do(self.gm, "scene-undo")
        self.assertEqual(self.table(self.gm)["scene"]["lines"][0]["bx"], 4.9)

    def test_huecos_luz_paso_y_cerrojo(self):
        self.do(self.gm, "scene", vision=True, radius=1)
        self.do(self.gm, "move", actor=self.enemy, x=4, y=2, relocate=True)
        self.do(self.gm, "prop", kind="light", x=2, y=2, radius=4)
        edge = dict(axis="v", x=3, y=2)
        for kind, style, passes in [
            ("wall", "stone", False), ("wall", "window", True),
            ("wall", "fence", True), ("door", "wicket", False), ("door", "grate", True),
        ]:
            self.do(self.gm, "edge", **edge, kind=kind, style=style)
            self.assertEqual(self.enemy in json.dumps(self.table(self.player)), passes, style)
            with self.assertRaises(TableError):
                self.do(self.player, "move", x=3, y=2)
            if kind == "wall":
                with self.assertRaises(TableError):
                    self.do(self.player, "door", **edge, open=True)
        self.do(self.gm, "door", **edge, locked=True)
        with self.assertRaises(TableError):
            self.do(self.player, "door", **edge, open=True)
        self.do(self.gm, "door", **edge, locked=False)
        self.do(self.player, "door", **edge, open=True)
        self.do(self.player, "move", x=3, y=2)
        with self.assertRaises(TableError):
            self.do(self.gm, "edge", **edge, kind="door", style="window")

    def test_umbral_con_peana_grande_deja_la_puerta_abierta_y_permite_cerrar_desde_lejos(self):
        self.do(self.gm, "scene", cols=12, rows=8, vision=False)
        monster = self.catalog["enemies"][0]["id"]
        large = self.do(self.gm, "spawn", source=monster, x=6, y=4, size=2)["chosen"]
        for axis, x, y in (("v", 9, 4), ("h", 8, 5)):
            edge = dict(axis=axis, x=x, y=y)
            self.do(self.gm, "edge", **edge, kind="door", style="wicket")
            self.do(self.player, "door", **edge, open=True)
            self.do(self.gm, "move", actor=large, x=8, y=4, relocate=True)
            for key, op, fields in [
                (self.player, "door", {"open": False}), (self.gm, "door", {"locked": True}),
                (self.gm, "edge", {"kind": "toggle"}), (self.gm, "edge", {"kind": "door"}),
            ]:
                with self.assertRaisesRegex(TableError, "umbral"):
                    self.do(key, op, **edge, **fields)
            self.assertTrue(self.table(self.player)["scene"]["edges"][0]["open"])
            self.do(self.gm, "move", actor=large, x=6, y=4, relocate=True)
            self.do(self.player, "door", **edge, open=False)
            self.assertFalse(self.table(self.gm)["scene"]["edges"][0]["open"])
            self.do(self.gm, "edge", **edge, kind="erase")

    def test_trazo_conserva_huecos_y_deshace_un_gesto_del_master(self):
        edge = dict(axis="h", x=2, y=1)
        self.do(self.gm, "edge", **edge, kind="door", style="wicket")
        self.do(self.gm, "door", **edge, locked=True)
        self.do(self.gm, "edge", kind="wall", axis="h", x=5, y=1, end=0)
        walls = self.table(self.gm)["scene"]["edges"]
        self.assertEqual(len(walls), 6)
        self.assertTrue(next(e for e in walls if e["x"] == 2)["locked"])
        self.assertNotIn("lastScenery", json.dumps(self.table(self.player)))
        with self.assertRaises(TableError):
            self.do(self.player, "scene-undo")
        self.do(self.gm, "scene-undo")
        self.assertEqual(len(self.table(self.gm)["scene"]["edges"]), 1)
        self.do(self.gm, "edge", kind="wall", axis="v", x=2, y=0, end=2)
        self.do(self.gm, "door", **edge, locked=False)
        with self.assertRaises(TableError):
            self.do(self.gm, "scene-undo")
        with self.assertRaises(TableError):
            self.do(self.gm, "edge", kind="wall", axis="v", x=2, y=0, end=4)

    def test_foco_sobre_ilustracion_con_desplazamiento_sin_sustituir_el_decorado(self):
        self.do(self.gm, "scene", vision=True, radius=1)
        self.do(self.gm, "move", actor=self.enemy, x=4, y=2, relocate=True)
        self.do(self.gm, "prop", kind="chest", x=2, y=2)
        self.do(self.gm, "prop", kind="light", style="focus", x=2, y=2, radius=2, dx=-.41)
        self.assertNotIn(self.enemy, json.dumps(self.table(self.player)))
        self.do(self.gm, "prop", kind="light", style="cold", x=2, y=2, radius=2, dx=.41)
        self.assertIn(self.enemy, json.dumps(self.table(self.player)))
        props = self.table(self.player)["scene"]["props"]
        self.assertEqual([p["kind"] for p in props], ["chest", "light"])
        self.assertEqual(props[-1]["dx"], .41)
        with self.assertRaises(TableError):
            self.do(self.gm, "prop", kind="light", style="cold", x=2, y=2, dx=1)
        with self.assertRaises(TableError):
            self.do(self.player, "prop", kind="light", style="torch", x=3, y=2)
        self.do(self.gm, "prop", kind="erase", layer="light", x=2, y=2)
        self.assertEqual([p["kind"] for p in self.table(self.gm)["scene"]["props"]], ["chest"])
        self.assertNotIn(self.enemy, json.dumps(self.table(self.player)))
        self.do(self.gm, "scene-undo")
        self.assertIn(self.enemy, json.dumps(self.table(self.player)))
        self.do(self.gm, "fog", mode="hide", cells=[[2, 2]])
        self.assertEqual(self.table(self.player)["scene"]["props"], [])

    def test_only_visible_pixels_and_permissioned_edits(self):
        src = Image.new("RGB", (600, 400), "#bf330d")
        ImageDraw.Draw(src).rectangle((300, 0, 599, 399), fill="#351bb9")
        buf = io.BytesIO()
        src.save(buf, "PNG")
        art = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
        self.do(self.gm, "background", data=art)
        self.do(self.gm, "fog", mode="hide", cells=[[x, y] for y in range(4) for x in range(3, 6)])

        def pixels(key):
            raw = base64.b64decode(self.table(key)["scene"]["background"].split(",")[1])
            return Image.open(io.BytesIO(raw)).convert("RGB")

        gm, player = pixels(self.gm), pixels(self.player)
        self.assertGreater(gm.getpixel((550, 150))[2], 150)
        self.assertLess(max(player.getpixel((550, 150))), 55)
        self.assertGreater(player.getpixel((50, 150))[0], 150)
        self.do(self.gm, "fog", mode="hide", all=True)
        self.assertIsNone(self.table(self.player)["scene"]["background"])
        with self.assertRaises(TableError):
            self.do(self.gm, "background", data="data:image/png;base64,Zm9v")
        for op, fields in (
            ("scene", dict(cols=10)),
            ("fog", dict(mode="show", all=True)),
            ("background", dict(data=None)),
            ("edge", dict(x=1, y=1, axis="h", kind="door")),
            ("prop", dict(x=1, y=1, kind="light")),
        ):
            with self.assertRaises(TableError):
                self.do(self.player, op, **fields)
        self.do(self.gm, "control", enabled=False)
        self.assertEqual(self.table(self.player)["actors"][0]["controlledBy"], [])
        with self.assertRaises(TableError):
            self.do(self.player, "stone", index=0, slot="cup")
        with self.assertRaises(TableError):
            self.do(self.player, "free", sides=6)
        self.do(self.gm, "control", enabled=True)
        self.do(self.player, "free", sides=6)
        cmd = dict(op="invite", rotate=True, event="invitacion-nueva", rev=self.get(self.gm)["rev"])
        first = self.tables.visit(self.room, self.gm, cmd)["invitation"]
        self.assertEqual(first, self.tables.visit(self.room, self.gm, cmd)["invitation"])
        self.assertNotEqual(first, self.player)
        with self.assertRaises(PermissionError):
            self.get(self.player)
        self.assertEqual(self.get(first)["role"], "player")

    def test_board_fit_and_fog_share_the_same_tiles(self):
        src = Image.new("RGB", (480, 160), "#274cd5")
        ImageDraw.Draw(src).rectangle((0, 0, 159, 159), fill="#e8402c")
        buf = io.BytesIO()
        src.save(buf, "PNG")
        data = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
        self.do(self.gm, "background", data=data)
        self.do(self.gm, "scene", cols=6, rows=6)

        def image(key):
            art = self.table(key)["scene"]["background"]
            return Image.open(io.BytesIO(base64.b64decode(art.split(",")[1]))).convert("RGBA")

        gm = image(self.gm)
        self.assertEqual(gm.size, (480, 480))
        self.assertEqual(gm.getpixel((20, 20))[3], 0)
        self.assertGreater(gm.getpixel((20, 220))[0], 165)
        self.do(self.gm, "fog", mode="hide", cells=[[0, 2]])
        player = image(self.player)
        self.assertLess(max(player.getpixel((20, 220))[:3]), 55)
        self.assertGreater(player.getpixel((100, 220))[0], 165)
        self.do(self.gm, "scene", backgroundFit="cover")
        self.assertGreater(image(self.gm).getpixel((20, 20))[2], 165)
        self.assertLess(max(image(self.player).getpixel((20, 220))[:3]), 55)
        self.do(self.gm, "scene", cols=12, rows=4)
        self.assertGreater(image(self.gm).getpixel((20, 20))[0], 165)
        with self.assertRaises(TableError):
            self.do(self.player, "background", preset="bosque-llano")
        self.do(self.gm, "background", preset="bosque-llano")
        self.assertEqual(self.table(self.gm)["scene"]["backgroundFit"], "contain")

    def test_native_map_masks_the_original_at_each_fit(self):
        source = Image.new("RGB", (3600, 1200), "#274cd5")
        ImageDraw.Draw(source).rectangle((0, 0, 1199, 1199), fill="#e8402c")
        encoded = io.BytesIO()
        source.save(encoded, "PNG")
        self.do(self.gm, "background", data="data:image/png;base64," + base64.b64encode(encoded.getvalue()).decode())
        self.do(self.gm, "scene", cols=6, rows=6)
        self.do(self.gm, "fog", mode="hide", cells=[[0, 2]])

        def image(key):
            scene = self.tables.visit(self.room, key, native_map=True)["table"]["scene"]
            return Image.open(io.BytesIO(base64.b64decode(scene["background"].split(",")[1]))).convert("RGB")

        player = image(self.player)
        self.assertEqual(player.size, (3600, 1200))
        self.assertLess(max(player.getpixel((200, 300))), 55)
        self.assertGreater(player.getpixel((800, 300))[0], 165)
        self.do(self.gm, "scene", backgroundFit="cover")
        player = image(self.player)
        self.assertEqual(player.size, (1200, 1200))
        self.assertLess(max(player.getpixel((100, 500))), 55)
        self.assertGreater(player.getpixel((100, 100))[2], 165)
        self.assertEqual(image(self.gm).size, source.size)

    def test_upgrade_preserves_existing_actors_and_hidden_abilities(self):
        with closing(self.tables.connection()) as db, db:
            row = db.execute("SELECT state FROM salas WHERE id=?", (self.room,)).fetchone()
            state = json.loads(row[0])
            for field in ("scene", "material", "log"):
                state.pop(field, None)
            for actor in state["actors"]:
                actor.pop("controlledBy", None)
                actor.pop("participating", None)
            state["actors"][0]["hp"] = 5
            state["actors"][1]["hidden"] = True
            state["note"] = "Duende usa una habilidad secreta."
            db.execute("UPDATE salas SET state=? WHERE id=?", (json.dumps(state), self.room))
        view = self.table(self.player)
        self.assertNotIn("secreta", view["note"])
        self.assertEqual(view["actors"][0]["hp"], 5)
        self.assertEqual(sum(s["slot"] == "life" for s in view["material"]["stones"].values()), 5)
        self.assertEqual((view["cols"], view["rows"]), (6, 4))
        self.assertEqual(self.do(self.player, "pool", faces=[2, 3, 1])["table"]["pool"][2]["value"], 1)

    def test_old_rolled_pool_picks_up_existing_pieces_and_rebuilds_only_the_missing_one(self):
        self.do(self.player, "pool", faces=[4, 3, 2])
        with closing(self.tables.connection()) as db, db:
            raw = db.execute("SELECT state FROM salas WHERE id=?", (self.room,)).fetchone()[0]
            room = json.loads(raw)
            existing = [die.pop("rollId") for die in room["pool"]]
            room["rolls"].pop()
            db.execute("UPDATE salas SET state=? WHERE id=?", (json.dumps(room), self.room))
        public = self.table(self.player)
        ids = [d["rollId"] for d in public["pool"]]
        self.assertEqual(ids[:2], existing[:2])
        self.assertNotEqual(ids[2], existing[2])
        self.assertEqual(public["pool"], self.table(self.gm)["pool"])
        self.do(self.player, "putdie", roll=ids[2], x=1.5, y=0.4)
        restored = next(r for r in self.table(self.gm)["rolls"] if r["id"] == ids[2])
        self.assertEqual((restored["value"], restored["x"]), (2, 1.5))

    def test_physical_pool_seats_weapon_attack_and_retry(self):
        def pose(x, y):
            return {"x": x, "y": y, "z": 0.13, "q": [0, 0, 0, 1]}

        for fields in (
            dict(faces=[9, 2, 3]),
            dict(faces=[1, True, 1]),
            dict(faces=[2, 3, 1], poses=[pose(1, 2)]),
            dict(faces=[2, 3, 1], poses=[pose(1, 2), pose(2, 1), dict(pose(1, 1), q=[0, 0, 0, 0])]),
        ):
            with self.assertRaises(TableError):
                self.do(self.player, "pool", **fields)
        poses = [pose(1, 1), pose(2, 2), pose(3, 2)]
        result = self.do(self.player, "pool", faces=[7, 5, 3], poses=poses, castKey="pool-5784")["table"]
        self.assertEqual(result["pool"], self.table(self.gm)["pool"])
        for i, die in enumerate(result["pool"]):
            physical = next(r for r in result["rolls"] if r["id"] == die["rollId"])
            self.assertEqual(
                (physical["value"], physical["castKey"], physical["pose"]),
                (die["value"], "pool-5784", poses[i]),
            )
        self.do(self.player, "assign", index=0, target=self.enemy, pose=pose(3.1, 1))
        with self.assertRaises(TableError):
            self.do(self.player, "attack", gear="axe", target=self.enemy, faces=[2], sockets=["axe/0"])
        self.do(self.player, "move", x=2, y=2)
        self.do(self.player, "loadout", loadout=1)
        with self.assertRaises(TableError):
            self.do(self.player, "attack", gear="greatsword", target=self.enemy, faces=[8, 4])
        with self.assertRaises(TableError):
            self.do(self.player, "attack", gear="axe", target=self.enemy, faces=[6])
        self.do(self.player, "assign", index=1, target=self.enemy)
        strike = self.do(
            self.player,
            "attack",
            gear="greatsword",
            target=self.enemy,
            faces=[8, 4],
            poses=poses[:2],
            sockets=["greatsword/0", "greatsword/1"],
            castKey="mandoble-5784",
        )["table"]["attack"]
        self.assertEqual((strike["base"], strike["pressure"]), (12, 24))
        public = self.table(self.gm)
        rolls = [r for r in public["rolls"] if r.get("castKey") == "mandoble-5784"]
        self.assertEqual([r["socket"] for r in rolls], ["greatsword/0", "greatsword/1"])
        self.assertTrue(all(r["mounted"] is None for r in rolls))
        with self.assertRaises(TableError):
            self.do(self.player, "guard", sides=4, faces=[4])
        self.assertIsNone(self.do(self.gm, "guard", sides=4, faces=[2], poses=poses[:1])["table"]["attack"])
        die = rolls[1]
        self.do(self.player, "putdie", roll=die["id"], pose=pose(3.3, 4.2), socket="greatsword/1")
        final = next(r for r in self.table(self.gm)["rolls"] if r["id"] == die["id"])
        self.assertEqual(
            (final["value"], final["mounted"], final["pose"]), (4, "greatsword/1", pose(3.3, 4.2))
        )
        self.do(self.player, "putdie", roll=die["id"], pose=pose(4, 1), socket=None)
        with self.assertRaises(TableError):
            self.do(self.player, "putdie", roll=die["id"], socket="axe/0")
        with self.assertRaises(TableError):
            self.do(self.gm, "free", actor=self.enemy, sides=6, faces=[3], sockets=["axe/0"])
        old_pool = {d["rollId"] for d in result["pool"]}
        new = self.do(self.gm, "round")["table"]
        self.assertFalse(old_pool & {d["id"] for d in new["rolls"]})

    def test_gear_and_life_keep_their_identity(self):
        def actual():
            state = self.table(self.player)
            stones = state["material"]["stones"]
            self.assertEqual(state["actors"][0]["hp"], sum(s["slot"] == "life" for s in stones.values()))
            return state, stones

        self.do(self.player, "stone", index=0, slot=None, pose={"x": 2, "y": 1, "angle": 0.12})
        state, stones = actual()
        self.assertEqual((state["actors"][0]["hp"], stones["0"]["pose"]["angle"]), (7, 0.12))
        self.do(self.player, "stone", index=1, slot="cup")
        self.do(self.player, "stone", index=0, slot="life", lifeIndex=1)
        with self.assertRaises(TableError):
            self.do(self.player, "stone", index=1, slot="life", lifeIndex=1)
        self.do(self.gm, "health", delta=-2)
        state, stones = actual()
        self.assertEqual(state["actors"][0]["hp"], 5)
        self.do(self.gm, "health", delta=3)
        state, stones = actual()
        self.assertEqual(state["actors"][0]["hp"], 8)
        self.assertEqual({s["lifeIndex"] for s in stones.values()}, set(range(8)))
        self.do(self.player, "gear", key="shield", slot=None, pose={"x": 3, "y": 0.5, "angle": 1})
        self.assertEqual(self.table(self.gm)["actors"][0]["cd"], 6)
        self.do(self.player, "gear", key="axe2", slot="h01")
        with self.assertRaises(TableError):
            self.do(self.player, "gear", key="shield", slot="h11")
        self.do(self.player, "gear", key="axe2", slot="absent")
        self.do(self.player, "gear", key="shield", slot="h01")
        self.assertEqual(self.table(self.gm)["actors"][0]["cd"], 7)
        with self.assertRaises(TableError):
            self.do(self.player, "gear", key="potion", slot="body")

    def test_private_library_restores_the_saved_scene_and_not_previous_pieces(self):
        self.do(self.gm, "scene", cols=8, rows=7)
        self.do(self.gm, "prop", kind="chest", x=6, y=6, hidden=True)
        self.do(self.gm, "fog", mode="hide", cells=[[3, 1]])
        self.do(self.gm, "stone", index=0, slot="cup")
        self.do(self.gm, "gear", key="potion", slot=None, pose={"x": 6, "y": 6, "angle": 0.8})
        self.do(self.gm, "health", actor=self.enemy, delta=-2)
        before = self.get(self.player)
        saved = self.do(self.gm, "scenario", action="save", name="El tesoro hundido")["table"]["library"][0]
        self.assertEqual(set(saved), {"id", "name", "cols", "rows", "enemies"})
        self.assertEqual((saved["rows"], saved["enemies"]), (7, 1))
        self.assertEqual(self.get(self.player), before)
        with self.assertRaises(TableError):
            self.do(self.player, "scenario", action="open", id=saved["id"])
        other = self.tables.create()
        with self.assertRaises(TableError):
            self.tables.visit(
                other["id"],
                other["key"],
                dict(op="scenario", action="open", id=saved["id"], event="otra-sala-01", rev=1),
            )
        self.do(self.gm, "gear", key="potion", slot="inv0")
        self.do(self.gm, "stone", index=0, slot="life")
        self.do(self.gm, "fog", mode="show", all=True)
        self.do(self.gm, "move", actor=self.enemy, x=5, y=2)
        self.do(self.gm, "health", actor=self.enemy, delta=2)
        self.do(self.gm, "pool", faces=[7, 4, 2])
        self.do(self.gm, "free", actor=self.enemy, sides=8, faces=[8])
        self.do(self.gm, "attack", actor=self.enemy, target="bran", item=0, faces=[3])
        self.do(self.gm, "control", enabled=False)
        live = self.table(self.gm)
        restored = self.do(self.gm, "scenario", action="open", id=saved["id"])["table"]
        self.assertNotEqual(live["scene"]["instance"], restored["scene"]["instance"])
        self.assertEqual(self.get(self.gm)["invitation"], self.player)
        self.assertEqual(restored["scene"]["name"], "El tesoro hundido")
        self.assertFalse(restored["scene"]["published"])
        self.assertEqual(restored["scene"]["props"], [{"x": 6, "y": 6, "kind": "chest", "hidden": True}])
        self.assertEqual(restored["scene"]["fog"], [[3, 1]])
        self.assertEqual((restored["actors"][1]["x"], restored["actors"][1]["hp"]), (3, 3))
        self.assertEqual(restored["material"]["gear"]["potion"]["pose"]["angle"], 0.8)
        self.assertEqual((restored["actors"][0]["hp"], restored["actors"][0]["controlledBy"]), (7, []))
        self.assertFalse(restored["actors"][1]["canUndoMove"])
        self.assertEqual(
            (restored["rolls"], restored["log"], restored["round"], restored["attack"]), ([], [], 1, None)
        )
        self.assertTrue(all(d["value"] == 0 and d["use"] == "ready" for d in restored["pool"]))
        private = self.table(self.player)
        for key in ("library", "El tesoro hundido", saved["id"], self.enemy):
            self.assertNotIn(key, json.dumps(private))
        self.do(self.gm, "scenario", action="save", name="Otra versión", id=saved["id"])
        self.assertEqual(len(self.table(self.gm)["library"]), 1)

    def test_master_can_undo_one_actor_and_restore_a_duel(self):
        self.do(self.gm, "move", actor=self.enemy, x=2, y=2)
        self.do(self.player, "move", x=2, y=2, duel=True)
        self.do(self.player, "move", x=1, y=1)
        self.assertNotIn("duel", self.table(self.player)["actors"][0])
        self.assertNotIn("canUndoMove", self.table(self.player)["actors"][0])
        with self.assertRaises(TableError):
            self.do(self.player, "undoMove", actor="bran")
        bran, duende = self.do(self.gm, "undoMove", actor="bran")["table"]["actors"]
        self.assertEqual((bran["x"], bran["y"], bran["duel"]), (2, 2, self.enemy))
        self.assertTrue(duende["canUndoMove"])
        self.assertFalse(bran["canUndoMove"])
        self.do(self.gm, "undoMove", actor=self.enemy)
        self.assertNotIn("duel", self.table(self.player)["actors"][0])
        with self.assertRaises(TableError):
            self.do(self.gm, "undoMove", actor="bran")

    def test_collision_updates_only_visible_loose_dice_and_preserves_faces(self):
        def p(x):
            return {"x": x, "y": 1, "z": 0.12, "q": [0, 0, 0, 1]}

        self.do(self.player, "pool", faces=[2, 3, 1])
        pool = self.table(self.player)["pool"]
        self.do(self.player, "assign", index=1, target="reserve")
        self.do(self.gm, "fog", mode="hide", cells=[[3, 1]])
        secret = self.do(self.gm, "free", actor=self.enemy, sides=6, faces=[5], poses=[p(3)])["table"][
            "rolls"
        ][-1]["id"]
        self.do(
            self.player,
            "free",
            sides=4,
            faces=[2],
            poses=[p(2)],
            contacts=[
                {"roll": pool[0]["rollId"], "pose": p(2.5)},
                {"roll": pool[1]["rollId"], "pose": p(2.5)},
                {"roll": secret, "pose": p(2.5)},
            ],
        )
        final = {r["id"]: r for r in self.table(self.gm)["rolls"]}
        self.assertEqual((final[pool[0]["rollId"]]["pose"], final[pool[0]["rollId"]]["value"]), (p(2.5), 2))
        self.assertNotIn("pose", final[pool[1]["rollId"]])
        self.assertEqual(final[secret]["pose"], p(3))

    def test_hidden_equipment_and_hidden_attack_face_are_filtered_at_source(self):
        pose = {"x": 4, "y": 3, "z": 0.15, "q": [0, 0, 0, 1]}
        self.do(self.gm, "fog", mode="hide", cells=[[4, 3]])
        self.do(self.gm, "gear", key="axe", slot=None, pose=pose)
        self.do(self.gm, "stone", index=0, slot=None, pose=pose)
        public = self.table(self.player)
        self.assertEqual(public["material"]["gear"]["axe"], {"slot": None, "concealed": True})
        self.assertEqual(public["material"]["stones"]["0"], {"slot": None, "concealed": True})
        with self.assertRaises(TableError):
            self.do(self.player, "gear", key="axe", slot="h00")
        master = self.do(self.gm, "attack", actor=self.enemy, target="bran", item=0, faces=[4], poses=[pose])["table"]
        self.assertIsNone(master["attack"])
        self.assertEqual(master["log"][-1]["impact"]["from"], self.enemy)
        public = self.table(self.player)
        self.assertIsNone(public["attack"])
        self.assertEqual(public["rolls"], [])
        self.assertNotIn("Estilete", public["note"])
        self.assertFalse(any("Estilete" in e["text"] or "impact" in e for e in public["log"]))
        self.do(self.gm, "fog", mode="show", all=True)
        self.assertIsNone(self.table(self.player)["attack"])
        self.assertEqual(self.table(self.player)["material"]["gear"]["axe"]["pose"], pose)
        self.assertFalse(any("impact" in e for e in self.table(self.player)["log"]))

    def test_coin_identity_pocket_and_shared_purse_survive_a_saved_layout(self):
        def p(x, y):
            return {"x": x, "y": y, "z": 0.08, "q": [0, 0, 0, 1]}

        self.do(self.gm, "fog", mode="hide", cells=[[4, 3]])
        before = self.get(self.player)
        token = "moneda-secreta-091"
        key = "moneda-visible-163"
        self.do(self.gm, "loot", action="place", id=token, pose=p(4, 3))
        self.assertEqual(before, self.get(self.player))
        with self.assertRaises(TableError):
            self.do(self.player, "loot", action="pocket", id=token)
        with self.assertRaises(TableError):
            self.do(self.player, "loot", action="place", pose=p(1, 1))
        self.do(self.gm, "loot", action="place", id=key, pose=p(1, 1))
        with self.assertRaises(TableError):
            self.do(self.gm, "loot", action="place", id=key, pose=p(2, 1))
        moved = self.do(self.player, "loot", action="move", id=key, pose=p(2.4, 2.2))["table"]["loot"]
        self.assertEqual(moved, {"gold": 0, "coins": [{"id": key, "pose": p(2.4, 2.2)}]})
        collect = dict(
            op="loot", action="pocket", id=key, event="unica-moneda-010", rev=self.get(self.player)["rev"]
        )
        self.tables.visit(self.room, self.player, collect)
        self.tables.visit(self.room, self.player, collect)
        self.assertEqual(self.table(self.player)["loot"], {"gold": 1, "coins": []})
        self.assertEqual(self.table(self.gm)["loot"]["gold"], 1)
        with self.assertRaises(TableError):
            self.do(self.gm, "loot", action="pocket", id=key)
        snapshot = self.do(self.gm, "scenario", action="save", name="Botín de prueba")["table"]["library"][0][
            "id"
        ]
        self.do(self.player, "loot", action="withdraw", id=key, pose=p(1.1, 1))
        self.assertEqual(self.table(self.gm)["loot"]["gold"], 0)
        with self.assertRaises(TableError):
            self.do(self.player, "loot", action="withdraw", pose=p(0, 0))
        self.do(self.gm, "control", enabled=False)
        with self.assertRaises(TableError):
            self.do(self.player, "loot", action="pocket", id=key)
        self.do(self.gm, "scenario", action="open", id=snapshot)
        self.assertEqual(self.table(self.player)["loot"], {"gold": 0, "coins": []})
        self.assertEqual(self.table(self.gm)["loot"], {"gold": 1, "coins": [{"id": token, "pose": p(4, 3)}]})
        self.do(self.gm, "scene", published=True)
        self.assertEqual(self.table(self.player)["loot"], {"gold": 1, "coins": []})

    def test_background_upload_through_both_http_seats(self):
        with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
            server.tables = self.tables
            server.address_lan = "127.0.0.1"
            worker = threading.Thread(
                target=server.serve_forever, kwargs={"poll_interval": 0.01}, daemon=True
            )
            worker.start()
            try:
                endpoint = f"http://127.0.0.1:{server.server_port}/api/salas/{self.room}"

                def request(key, fields=None, suffix=""):
                    body = json.dumps(fields).encode() if fields is not None else None
                    req = Request(
                        endpoint + suffix,
                        data=body,
                        headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"},
                    )
                    with urlopen(req, timeout=5) as response:
                        return json.load(response)

                buf = io.BytesIO()
                Image.effect_noise((220, 180), 40).save(buf, "PNG")
                cmd = dict(
                    op="background",
                    event="gran-fondo-HTTP",
                    rev=1,
                    data="data:image/png;base64," + base64.b64encode(buf.getvalue()).decode(),
                )
                self.assertGreater(len(json.dumps(cmd)), 8192)
                self.assertTrue(
                    request(self.gm, cmd)["table"]["scene"]["background"].startswith(
                        "data:image/webp;base64,"
                    )
                )
                with self.assertRaises(HTTPError) as denied:
                    request(self.player, cmd)
                self.assertEqual(denied.exception.code, 403)
                self.assertEqual(
                    request(self.player)["table"]["scene"]["background"],
                    self.table(self.gm)["scene"]["background"],
                )
                def reference(key):
                    return request(key, suffix="?lamina=ref")["table"]["scene"]["background"]

                def bitmap(key, ref):
                    req = Request(endpoint + "/mapa?v=" + ref, headers={"Authorization": "Bearer " + key})
                    with urlopen(req, timeout=5) as response:
                        return Image.open(io.BytesIO(response.read())).convert("RGB")

                original = reference(self.gm)
                self.assertEqual(bitmap(self.gm, original).size, (220, 180))
                self.do(self.gm, "fog", mode="hide", cells=[[0, 0]])
                masked = reference(self.player)
                self.assertNotEqual(masked, original)
                self.assertEqual(bitmap(self.player, masked).size, (220, 180))
                with self.assertRaises(HTTPError) as private:
                    bitmap(self.player, original)
                self.assertEqual(private.exception.code, 404)
                self.do(self.gm, "fog", mode="hide", all=True)
                self.assertIsNone(reference(self.player))
                with self.assertRaises(HTTPError) as stale:
                    bitmap(self.player, masked)
                self.assertEqual(stale.exception.code, 404)
            finally:
                server.shutdown()
                worker.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
