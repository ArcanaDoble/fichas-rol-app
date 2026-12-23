"""Puente 2D → 3D con el tráfico HTTP real y una base efímera."""

import base64
import io
import json
from PIL import Image
from pathlib import Path
import sys
import tempfile
import threading
import unittest
from contextlib import closing
from http.server import ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "fuente"))
from bestiario_mesa import cached
from servidor_direccion import Handler, Tables


class CanvasCopy(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.server.address_lan = "127.0.0.1"
        self.server.tables = Tables(Path(folder.name) / "salas.sqlite3", cached())
        self.origin = f"http://127.0.0.1:{self.server.server_port}"
        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.rev = 0

    def send(self, path, body=None, key=None):
        headers = {"Content-Type": "application/json"}
        if key:
            headers["Authorization"] = f"Bearer {key}"
        request = Request(self.origin + path, json.dumps(body).encode() if body is not None else None, headers)
        with urlopen(request, timeout=8) as response:
            return json.load(response)

    def new(self, **overrides):
        image = (ROOT / "arte" / "escena" / "bosque-llano.webp").read_bytes()
        draft = dict(name="Prueba: Umbral", cols=7, rows=5, vision=True,
                     background="data:image/webp;base64," + base64.b64encode(image).decode(),
                     edges=[dict(x=2, y=y, axis="v", kind="door" if y == 2 else "wall", open=False) for y in range(5)])
        draft.update(overrides)
        return self.send("/api/salas", {"op": "import-noma", "map": draft})

    def action(self, url, credential, op, **fields):
        state = self.send(url, key=credential)
        self.rev += 1
        return self.send(url, dict(op=op, rev=state["rev"], event=f"import-test-{self.rev:04}", **fields), credential)

    def test_import_private_then_published_and_door_blocks_move(self):
        old = self.send("/api/salas", {})
        room = self.new()
        self.assertTrue(room["imported"])
        self.assertNotEqual(room["id"], old["id"])
        url = "/api/salas/" + room["id"]
        gm = room["key"]
        private = self.send(url, key=gm)
        player = private["invitation"]
        scene = private["table"]["scene"]
        self.assertEqual((scene["cols"], scene["rows"], len(scene["edges"])), (7, 5, 5))
        self.assertEqual(scene["backgroundFit"], "stretch")
        self.assertFalse(scene["published"])
        self.assertEqual([a["id"] for a in private["table"]["actors"]], ["bran"])
        unseen = self.send(url, key=player)["table"]
        self.assertIsNone(unseen["scene"]["background"])
        self.assertEqual(unseen["actors"], [])
        self.action(url, gm, "scene", published=True)
        player_scene = self.send(url, key=player)["table"]["scene"]
        self.assertIn([3, 2], player_scene["fog"])
        self.assertNotEqual(player_scene["background"], scene["background"])
        with self.assertRaises(HTTPError) as error:
            self.action(url, player, "move", x=2, y=2)
        self.assertEqual(error.exception.code, 422)
        self.action(url, gm, "edge", x=2, y=2, axis="v", kind="toggle")
        self.action(url, player, "move", x=2, y=2)
        self.assertEqual(self.send(url, key=gm)["table"]["actors"][0]["x"], 2)
        unchanged = self.send("/api/salas/" + old["id"], key=old["key"])["table"]["scene"]
        self.assertEqual(unchanged["cols"], 6)
        self.assertEqual(unchanged["edges"], [])

    def test_layer_art_is_separate_and_private_even_after_publishing(self):
        image = io.BytesIO()
        Image.new("RGBA", (40, 62), (240, 20, 200, 190)).save(image, "WEBP")
        art = "data:image/webp;base64," + base64.b64encode(image.getvalue()).decode()
        token = dict(kind="token", x=1.5, y=2, w=3, h=2, rotation=12, circle=False,
                     contain=True, life=.25, art=art, name="Boss de ensayo")
        zone = dict(kind="zone", x=2, y=1, w=4, h=.5, rotation=0, circle=False,
                    color="#d04444", opacity=.4, name="Zona roja")
        room = self.new(background=None, pieces=[token, zone])
        self.assertEqual(room["pieces"], 2)
        url = "/api/salas/" + room["id"]
        gm = room["key"]
        state = self.send(url + "?lamina=ref", key=gm)
        player = state["invitation"]
        pieces = state["table"]["scene"]["nomaPieces"]
        self.assertEqual([p["kind"] for p in pieces], ["token", "zone"])
        self.assertEqual((pieces[0]["x"], pieces[0]["w"], pieces[0]["life"]), (1.5, 3, .25))
        self.assertIsNone(state["table"]["scene"]["background"])
        self.assertNotIn("nomaPieces", self.send(url, key=player)["table"]["scene"])
        self.action(url, gm, "scene", published=True)
        self.assertNotIn("nomaPieces", self.send(url + "?lamina=ref", key=player)["table"]["scene"])
        image_url = self.origin + url + "/mapa?v=" + pieces[0]["art"]
        with urlopen(Request(image_url, headers={"Authorization": "Bearer " + gm})) as response:
            with Image.open(io.BytesIO(response.read())) as actual:
                self.assertEqual(actual.size, (40, 62))
                self.assertEqual(actual.convert("RGBA").getpixel((5, 5))[3], 190)
        with self.assertRaises(HTTPError) as error:
            urlopen(Request(image_url, headers={"Authorization": "Bearer " + player}))
        self.assertEqual(error.exception.code, 404)

    def test_native_actor_and_editable_wall_stay_independent(self):
        image = io.BytesIO()
        Image.new("RGBA", (60, 30), (200, 30, 20, 200)).save(image, "WEBP")
        art = "data:image/webp;base64," + base64.b64encode(image.getvalue()).decode()
        creature = dict(kind="actor", x=1, y=8, w=3, h=3, rotation=0, circle=True,
                        contain=False, art=art, name="Caligula", hp=5, maxHp=8, cd=4, steps=3)
        wall = dict(kind="obstacle", x=0, y=13, w=6, h=3, rotation=0,
                    circle=False, contain=True, art=art, name="Muro de carne")
        room = self.new(cols=6, rows=16, background=None, vision=False, edges=[], pieces=[creature, wall])
        path = "/api/salas/" + room["id"]
        gm = room["key"]
        initial = self.send(path, key=gm)
        boss = next(a for a in initial["table"]["actors"] if a["name"] == "Caligula")
        piece = initial["table"]["scene"]["nomaPieces"][0]
        self.assertEqual((boss["size"], boss["hp"], boss["maxHp"]), (3, 5, 8))
        self.assertFalse(boss["participating"])
        self.assertTrue(boss["hidden"])
        self.action(path, gm, "move", actor=boss["id"], x=2, y=8)
        self.action(path, gm, "noma-piece", piece=piece["id"], y=12, w=5, rotation=12)
        with self.assertRaises(HTTPError):
            self.action(path, gm, "noma-piece", piece=piece["id"], x=3)
        after = self.send(path, key=gm)["table"]
        self.assertEqual(next(a for a in after["actors"] if a["id"] == boss["id"])["x"], 2)
        wall_after = after["scene"]["nomaPieces"][0]
        self.assertEqual((wall_after["y"], wall_after["w"], wall_after["rotation"]), (12, 5, 12))
        self.assertEqual(piece["id"], wall_after["id"])
        self.assertEqual(piece["art"], wall_after["art"])
        self.action(path, gm, "scene", published=True)
        player = initial["invitation"]
        view = self.send(path, key=player)["table"]
        self.assertEqual([a["id"] for a in view["actors"]], ["bran"])
        self.assertNotIn("nomaPieces", view["scene"])
        with self.assertRaises(HTTPError):
            self.action(path, player, "noma-piece", piece=piece["id"], y=11)

    def test_authored_terrain_blocks_travel_and_filters_hidden_tiles(self):
        room = self.new(cols=8, rows=6, vision=False, background=None, edges=[])
        url = "/api/salas/" + room["id"]
        gm = room["key"]
        initial = self.send(url, key=gm)
        player = initial["invitation"]
        bran = initial["table"]["actors"][0]
        self.assertEqual(initial["table"]["scene"].get("terrainZones"), [])
        with self.assertRaises(HTTPError):
            self.action(url, gm, "terrain-zone", action="create", name="Sobre Bran",
                        material="rock", cells=[[bran["x"], bran["y"]]])
        self.action(url, gm, "terrain-zone", action="create", name="Bloque",
                    material="rock", cells=[[bran["x"]+1, bran["y"]]])
        with self.assertRaises(HTTPError):
            self.action(url, gm, "move", actor="bran", x=bran["x"]+1, y=bran["y"])
        self.action(url, gm, "terrain-zone", action="create", name="Agua secreta",
                    material="water", cells=[[5, 2], [6, 2]])
        water = self.send(url, key=gm)["table"]["scene"]["terrainZones"][1]
        self.action(url, gm, "terrain-zone", action="move", zone=water["id"], dx=0, dy=1)
        self.action(url, gm, "fog", mode="hide", cells=[[6, 3]])
        self.action(url, gm, "scene", published=True)
        client = self.send(url, key=player)["table"]["scene"]["terrainZones"]
        visible_water = next(z for z in client if z["material"] == "water")
        self.assertEqual(visible_water, {"material": "water", "cells": [[5, 3]]})
        with self.assertRaises(HTTPError):
            self.action(url, player, "terrain-zone", action="remove", zone=water["id"])
        self.action(url, gm, "terrain-zone", action="erase", zone=water["id"], cells=[[5, 3]])
        self.assertEqual(self.send(url, key=gm)["table"]["scene"]["terrainZones"][1]["cells"], [[6, 3]])

    def test_encounter_runs_on_imported_map_and_travel_keeps_the_party(self):
        room = self.new()
        url = "/api/salas/" + room["id"]
        gm = room["key"]
        first = self.action(url, gm, "scenario", action="save", name="Umbral importado")["table"]["library"][0]["id"]
        self.action(url, gm, "scene", cols=8, rows=6)
        library = self.action(url, gm, "scenario", action="save", name="Sala siguiente")["table"]["library"]
        second = next(s["id"] for s in library if s["name"] == "Sala siguiente")
        self.action(url, gm, "scenario", action="open", id=first)
        self.action(url, gm, "scene", published=True)
        player = self.send(url, key=gm)["invitation"]
        guest = self.action(url, gm, "puesto.abrir", seat="puesto2", name="Alba", x=0, y=3)["invitations"]["puesto2"]
        duende = next(a["id"] for a in self.server.tables.catalog["enemies"] if a["name"].casefold() == "duende")
        enemy = self.action(url, gm, "spawn", source=duende, x=1, y=1, size=1)["chosen"]
        table = self.send(url, key=gm)["table"]
        hp = next(a["hp"] for a in table["actors"] if a["id"] == enemy)
        self.action(url, gm, "health", actor=enemy, delta=1-hp)
        self.action(url, gm, "health", actor="bran", delta=-2)
        item = table["utiles"]["catalog"][0]["key"]
        self.action(url, gm, "util.crear", key=item, bearer="puesto2")
        self.action(url, gm, "rog.open")
        self.action(url, player, "pool", actor="bran", faces=[8, 4, 3])
        self.action(url, guest, "puesto.tirada", actor="puesto2", faces=[1, 1, 1])
        self.action(url, gm, "turn", actor="bran")
        self.action(url, player, "assign", actor="bran", index=0, target=enemy)
        strike = self.action(url, player, "attack", actor="bran", target=enemy, gear="axe", faces=[5])["table"]
        if strike["attack"]:
            self.action(url, gm, "resolve", actor=enemy)
        cleared = self.action(url, gm, "rog.finish")["table"]
        arrived = self.action(url, gm, "scenario", action="travel", id=second)["table"]
        self.assertEqual((arrived["scene"]["cols"], arrived["scene"]["rows"]), (8, 6))
        self.assertEqual(next(a["hp"] for a in arrived["actors"] if a["id"] == "bran"), 6)
        self.assertEqual(arrived["roguelite"]["gold"], cleared["roguelite"]["gold"])
        self.assertEqual([x["id"] for x in arrived["utiles"]["items"] if x["bearer"] == "puesto2"],
                         [x["id"] for x in cleared["utiles"]["items"] if x["bearer"] == "puesto2"])
        self.assertFalse(self.send(url, key=guest)["table"]["scene"]["published"])
        self.action(url, gm, "scene", published=True)
        self.assertEqual(self.send(url, key=guest)["table"]["seat"], "puesto2")

    def test_bad_map_never_creates_a_room(self):
        with self.assertRaises(HTTPError) as error:
            self.new(cols=100)
        self.assertEqual(error.exception.code, 422)
        with closing(self.server.tables.connection()) as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM salas").fetchone()[0], 0)


if __name__ == "__main__":
    unittest.main()
