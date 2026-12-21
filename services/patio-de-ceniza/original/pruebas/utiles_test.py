import copy
import base64
import io
from pathlib import Path
import sys
import unittest
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "fuente"))
from cartografia_mesa import TableError, check_travel, effective_fog, fits_terrain, get_scene, project_scene
from encuentro_dirigido import new_table
from utiles_canvas import aplicar, arbolario, arboles_opacos, arboles_solidos, archivo_arte, cabe, catalogo, preparar, proyectar, recoger_al_mover


class EstucheDelMapa(unittest.TestCase):
    def setUp(self):
        self.room = new_table([])
        second = copy.deepcopy(self.room["actors"][0])
        second.update(id="puesto2", x=4, y=1, name="Segunda peana")
        self.room["actors"].append(second)
        self.key = next(row["key"] for row in catalogo().values() if row["name"] == "Antídoto")

    def op(self, operation, gm=True, seat="bran", **fields):
        return aplicar(self.room, {"op": "util." + operation, **fields}, gm, seat)

    def paint(self, **changes):
        data = {"kind": "rect", "from": {"x": 1, "y": 0}, "to": {"x": 3, "y": 2}}
        self.op("area", **{**data, **changes})
        return preparar(self.room)["areas"][-1]

    def test_forge_is_the_existing_catalog_and_art_is_whitelisted(self):
        self.assertEqual({r["category"] for r in catalogo().values()}, {"weapons", "armor", "accessories", "objects", "abilities"})
        for art in {r["art"] for r in catalogo().values() if r.get("art")}:
            self.assertTrue(archivo_arte(art).is_file())
        self.assertIsNone(archivo_arte("../forja.json"))
        self.assertIsNone(archivo_arte("inexistente.webp"))
        with self.assertRaises(TableError):
            self.op("crear", False, key=self.key, x=0, y=0)

    def test_private_locations_never_reveal_identity_and_transfer_keeps_one_instance(self):
        self.op("crear", key=self.key, bearer="puesto2")
        item = proyectar(self.room, True)["items"][0]
        self.assertNotIn("catalog", proyectar(self.room, False))
        self.assertEqual(proyectar(self.room, False)["items"], [])
        self.assertEqual(proyectar(self.room, False, "puesto2")["items"][0]["card"]["name"], "Antídoto")
        with self.assertRaises(TableError):
            self.op("mover", False, id=item["id"], bearer="bran")
        self.op("mover", False, "puesto2", id=item["id"], bearer="bran")
        self.assertEqual([i["id"] for i in proyectar(self.room, False)["items"]], [item["id"]])
        self.assertFalse(proyectar(self.room, False, "puesto2")["items"])
        self.op("mover", False, id=item["id"], x=0, y=1, dx=.1, dy=-.2)
        ground = proyectar(self.room, False, "puesto2")["items"][0]
        self.assertEqual((ground["id"], ground["dx"], ground["dy"]), (item["id"], .1, -.2))
        self.op("mover", False, "puesto2", id=item["id"], bearer="puesto2")
        self.assertEqual(len(preparar(self.room)["items"]), 1)
        with self.assertRaises(TableError):
            self.op("retirar", False, "puesto2", id=item["id"])

    def test_fog_and_secret_filter_items_and_partial_stencils(self):
        get_scene(self.room)["fog"] = [[2,1], [3,2]]
        self.op("crear", key=self.key, x=2, y=1)
        self.op("crear", key=self.key, x=1, y=1, hidden=True)
        self.paint()
        self.paint(kind="stairs", hidden=True)
        player = proyectar(self.room, False)
        self.assertFalse(player["items"])
        self.assertEqual(len(player["areas"]),1)
        area = player["areas"][0]
        self.assertNotIn("from",area)
        self.assertNotIn("id",area)
        self.assertNotIn([2,1],area["cells"])
        self.assertNotIn([3,2],area["cells"])
        self.assertIn([1,1],area["cells"])
        self.assertEqual(len(proyectar(self.room,True)["areas"]),2)
        get_scene(self.room)["published"] = False
        self.assertEqual(proyectar(self.room, False), {"areas":[],"items":[]})
        with self.assertRaises(TableError):
            self.op("mover",False,id="irrelevant",x=0,y=0)

    def test_reposition_shape_remove_and_guard_resize(self):
        area=self.paint(kind="circle", **{"from":{"x":0,"y":0},"to":{"x":5,"y":3}})
        self.assertNotIn([0,0],area["cells"])
        self.assertIn([2,1],area["cells"])
        self.assertFalse(cabe(self.room,4,3))
        self.paint(id=area["id"], **{"from":{"x":0,"y":0},"to":{"x":1,"y":1}})
        self.assertTrue(cabe(self.room,4,3))
        self.assertEqual(len(preparar(self.room)["areas"]),1)
        with self.assertRaises(TableError):
            self.paint(id=area["id"], **{"to":{"x":1,"y":9}})
        self.assertEqual(area["to"],[1,1])
        with self.assertRaises(TableError):
            self.op("areaRetirar",False,id=area["id"])
        self.op("areaRetirar",id=area["id"])
        self.assertFalse(proyectar(self.room, True)["areas"])

    def test_shift_moves_exact_footprint_and_rejects_out_of_bounds(self):
        marked=self.paint(kind="hazard",name="Next attack",cells=[[2,2],[2,3],[3,3]])
        zone=marked["id"]
        self.op("area",id=zone,shift=[-1,-1])
        self.assertEqual(marked["cells"],[[1,1],[1,2],[2,2]])
        self.assertEqual((marked["from"],marked["to"],marked["name"]),([1,1],[2,2],"Next attack"))
        original=copy.deepcopy(marked)
        for shift in [[-2,0],[0,99],[False,1],[0.2,0]]:
            with self.assertRaises(TableError):
                self.op("area",id=zone,shift=shift)
        with self.assertRaises(TableError):
            self.op("area",False,id=zone,shift=[1,0])
        self.assertEqual(marked,original)

    def test_smoke_respects_each_observer_and_hidden_smoke_does_not_telegraph(self):
        get_scene(self.room).update(vision=True,radius=12)
        self.room["actors"][0].update(x=0,y=1)
        self.paint(kind="smoke", **{"from":{"x":2,"y":0},"to":{"x":2,"y":3}})
        self.assertIn((4,1),effective_fog(self.room,"bran"))
        self.assertNotIn((4,1),effective_fog(self.room,"puesto2"))
        secret=preparar(self.room)["areas"][0]
        self.paint(id=secret["id"],kind="smoke",hidden=True, **{"from":{"x":2,"y":0},"to":{"x":2,"y":3}})
        self.assertNotIn((4,1),effective_fog(self.room,"bran"))

    def test_large_pawn_collects_visible_tiles_once(self):
        self.room["actors"][0].update(size=2,x=1,y=1)
        get_scene(self.room)["fog"]=[[1,1]]
        for x,y,hidden in [(2,2,False),(1,1,False),(1,2,True),(5,1,False)]:
            self.op("crear", key=self.key,x=x,y=y,hidden=hidden)
        recoger_al_mover(self.room,"bran")
        recoger_al_mover(self.room,"bran")
        owned=[p for p in preparar(self.room)["items"] if p.get("bearer")]
        self.assertEqual(len(owned),1)
        self.assertNotIn("x",owned[0])
        self.assertFalse(cabe(self.room,5,4))
        self.assertTrue(cabe(self.room,6,4))

    def test_surface_data_validated_without_affecting_sight_or_rules(self):
        spec={"strength":60,"ambient":30,"thickness":2,"pigment":"rust","stroke":"dash"}
        self.op("apariencia",**spec)
        self.assertEqual(proyectar(self.room,False)["surface"],spec)
        with self.assertRaises(TableError):
            self.op("apariencia",False,**spec)
        with self.assertRaises(TableError):
            self.op("apariencia",**{**spec,"ambient":500})
        self.assertEqual(proyectar(self.room,True)["surface"],spec)
        self.assertFalse(get_scene(self.room)["vision"])

    def test_original_tree_catalog_contours_sight_and_large_bases(self):
        self.assertEqual(len(arbolario()),15)
        self.assertTrue(all(archivo_arte(r["art"]).is_file() and len(r["canopy"])>10 for r in arbolario().values()))
        scene=get_scene(self.room);scene.update(cols=8,rows=7,vision=True,radius=12)
        outside,inside=self.room["actors"]
        outside.update(x=0,y=2);inside.update(x=2,y=2)
        spec={"model":"fa-01-arbol-verde-a1","x":3,"y":3,"width":6,"height":5}
        self.op("arbol",**spec)
        tree=scene["props"][0]
        self.assertIn((5,4),arboles_opacos(scene,outside))
        self.assertNotIn((5,4),arboles_opacos(scene,inside))
        self.assertNotIn((6,2),effective_fog(self.room,"puesto2"))
        self.assertIn((6,2),effective_fog(self.room,"bran"))
        self.assertEqual(proyectar(self.room,False,"puesto2")["under"],[tree["id"]])
        self.assertEqual(proyectar(self.room,False,"bran")["under"],[])
        self.assertEqual(arboles_solidos(scene),{(3,3)})
        fits_terrain(scene,{(2,2),(2,3)})
        with self.assertRaises(TableError):fits_terrain(scene,{(2,2),(2,3),(3,2),(3,3)})
        with self.assertRaises(TableError):check_travel(scene,{**outside,"x":0,"y":3},7,3)
        self.assertFalse(cabe(self.room,4,4))
        self.op("arbol",id=tree["id"],angle=90,**spec)
        self.assertNotIn((5,4),arboles_opacos(scene,outside))
        self.assertIn((5,2),arboles_opacos(scene,outside))
        self.op("arbol",id=tree["id"],vision="trunk",**spec)
        self.assertNotIn((6,2),effective_fog(self.room,"bran"))
        self.assertIn((3,3),arboles_opacos(scene,outside))

    def test_huella_de_luz_cambia_con_el_puesto_sin_descubrir_la_copa_ni_las_peanas(self):
        scene = get_scene(self.room)
        scene.update(cols=8, rows=7, vision=False)
        outside, inside = self.room["actors"]
        outside.update(x=0, y=2)
        inside.update(x=2, y=2)
        spec = dict(model="fa-01-arbol-verde-a1", x=3, y=3, width=6, height=5)
        self.op("arbol", **spec)
        tree = scene["props"][0]

        def shade(seat):
            return {tuple(c) for c in proyectar(self.room, seat is None, seat)["shade"]}

        self.assertIn((5, 4), shade(None))
        self.assertIn((5, 4), shade("bran"))
        self.assertEqual(shade("puesto2"), {(3, 3)})
        scene["fog"] = [[5, 4], [3, 3]]
        self.assertFalse(shade("bran") & {(5, 4), (3, 3)})
        self.assertIn((5, 4), shade(None))
        scene["fog"] = []
        self.op("arbol", id=tree["id"], vision="trunk", **spec)
        self.assertEqual(shade("bran"), {(3, 3)})
        inside.update(x=6, y=2, size=2, blocksVision=True)
        self.assertEqual(shade("bran"), {(3, 3), (6, 2), (6, 3), (7, 2), (7, 3)})
        self.assertEqual(shade("puesto2"), {(3, 3)})
        inside["hidden"] = True
        self.assertEqual(shade("bran"), {(3, 3)})
        scene["props"][0]["hidden"] = True
        self.assertFalse(shade("bran"))

    def test_herbario_undo_keeps_art_and_rechecks_blocking(self):
        from cartografia_mesa import undo_scenery
        scene=get_scene(self.room)
        self.op("arbol",model="fa-10-pino-azulado",x=5,y=2,width=2,height=2,trunk=.21,vision="trunk")
        tree=scene["props"][0]
        self.op("arbolRetirar",id=tree["id"])
        self.assertFalse(scene["props"])
        undo_scenery(self.room,scene)
        self.assertEqual(scene["props"],[tree])
        self.op("arbolRetirar",id=tree["id"])
        self.room["actors"][0].update(x=5,y=2)
        with self.assertRaises(TableError):
            undo_scenery(self.room,scene)
        self.assertFalse(scene["props"])

    def test_hidden_tree_does_not_disclose_occupancy_and_replant_is_atomic(self):
        scene=get_scene(self.room)
        tool={"model":"fa-02-arbol-verde-a2","x":4,"y":1,"hidden":True,"width":4,"height":3,"snap":False,"dx":.23,"dy":-.24}
        self.op("arbol",**tool)
        tree=scene["props"][0];saved=copy.deepcopy(tree)
        self.assertEqual((tree["dx"],tree["dy"]),(.23,-.24))
        self.assertFalse(arboles_solidos(scene))
        self.assertIn((4,1),arboles_solidos(scene,True))
        self.assertFalse(proyectar(self.room,False,"puesto2")["under"])
        self.assertFalse(project_scene(self.room,False,set())["props"])
        with self.assertRaises(TableError):self.op("arbol",id=tree["id"],**{**tool,"hidden":False})
        self.assertEqual(scene["props"],[saved])
        with self.assertRaises(TableError):self.op("arbolRetirar",False,id=tree["id"])
        self.op("arbolRetirar",id=tree["id"])
        self.assertFalse(scene["props"])

    def test_visible_foliage_with_the_trunk_in_fog_exposes_only_visible_tile_pixels(self):
        scene=get_scene(self.room);scene.update(cols=7,rows=6)
        self.op("arbol",model="fa-01-arbol-verde-a1",x=3,y=3,width=5,height=5)
        scene["fog"]=[[x,y] for x in range(7) for y in range(6) if (x,y)!=(1,3)]
        tree=scene["props"][0]
        self.assertEqual(project_scene(self.room,False,effective_fog(self.room,"bran"))["props"],[])
        pieces=proyectar(self.room,False)["branches"]
        self.assertEqual([(p["x"],p["y"]) for p in pieces],[(1,3)])
        cropped=pieces[0]
        self.assertEqual(set(cropped),{"x","y","key","image","under"})
        with Image.open(io.BytesIO(base64.b64decode(cropped["image"].split(",",1)[1]))) as image:
            self.assertEqual(image.size,(72,72))
        tree["hidden"]=True
        self.assertEqual(proyectar(self.room,False)["branches"],[])


if __name__ == "__main__":
    unittest.main()

