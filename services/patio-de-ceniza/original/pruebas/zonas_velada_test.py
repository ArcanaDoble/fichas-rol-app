import base64
import copy
import io
from pathlib import Path
import sys
import unittest

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "fuente"))
from cartografia_mesa import TableError, check_travel, effective_fog, get_scene, image_signature
from encuentro_dirigido import fits, new_table
from hechizos_mesa import vision_humo
from servidor_direccion import map_reference
from utiles_canvas import aplicar, preparar, proyectar


def swatch(w=64, h=64):
    buf = io.BytesIO()
    Image.new("RGB", (w, h), "#723410").save(buf, "WEBP")
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


class SueloDeVelada(unittest.TestCase):
    def setUp(self):
        self.room = new_table([])
        self.areas = preparar(self.room)["areas"]
        self.bran = self.room["actors"][0]
        self.scene = get_scene(self.room)

    def add(self, gm=True, **fields):
        aplicar(self.room, {"op": "util.area", **fields}, gm)

    def test_muro_fisico_por_capas_y_rechazo_sin_mutar_la_partida(self):
        self.bran.update(x=0, y=0)
        self.scene.update(vision=True, radius=8)
        self.add(kind="wall", cells=[[1, 0]])
        self.assertIn((2, 0), effective_fog(self.room))
        self.assertNotIn((1, 0), effective_fog(self.room))
        with self.assertRaises(TableError):
            check_travel(self.scene, self.bran, 2, 0, room=self.room)
        with self.assertRaises(TableError):
            fits(self.room, "bran", 1, 0, 1, False)
        before = copy.deepcopy(self.areas)
        with self.assertRaises(TableError):
            self.add(kind="wall", cells=[[0, 0]])
        self.assertEqual(self.areas, before)
        self.add(kind="water", cells=[[1, 0]])
        self.assertNotIn((2, 0), effective_fog(self.room))
        check_travel(self.scene, self.bran, 2, 0, room=self.room)
        self.bran["x"] = 1
        with self.assertRaises(TableError):
            aplicar(self.room, {"op":"util.areaGoma", "cells":[[1, 0]]}, True)
        self.assertEqual(len(self.areas), 2)
        self.assertEqual(self.areas[1]["kind"], "water")

    def test_un_muro_corta_la_luz_aunque_no_intercepte_al_observador(self):
        self.bran.update(x=3, y=0)
        self.scene.update(vision=True, radius=1, props=[dict(kind="light", x=1, y=2, radius=4)])
        self.assertNotIn((3, 2), effective_fog(self.room))
        self.add(kind="wall", cells=[[2, 2]], hidden=True)
        self.assertNotIn((3, 2), effective_fog(self.room))
        self.add(id=self.areas[0]["id"], hidden=False)
        self.assertIn((3, 2), effective_fog(self.room))

    def test_islas_de_una_misma_plantilla_y_union_por_un_borde(self):
        self.scene.update(vision=True, radius=8)
        self.bran.update(x=0, y=0)
        self.add(kind="smoke", cells=[[0, 0], [1, 0], [2, 1], [3, 1]])
        self.assertFalse(vision_humo(self.room, self.bran, (3, 1)))
        self.assertIn((3, 1), effective_fog(self.room))
        self.add(kind="mist", cells=[[2, 0]])
        self.assertTrue(vision_humo(self.room, self.bran, (3, 1)))
        self.assertNotIn((3, 1), effective_fog(self.room))
        self.scene["edges"] = [dict(kind="wall", x=1, y=0, axis="v")]
        self.assertIn((3, 1), effective_fog(self.room))
        self.scene["edges"] = []
        self.scene["fog"] = [[2, 0], [3, 1]]
        self.assertIn((3, 1), effective_fog(self.room))
        self.assertNotIn([2, 0], [p for z in proyectar(self.room, False)["areas"] for p in z["cells"]])

    def test_peana_grande_ve_desde_cada_lado_del_humo_sin_ver_a_traves(self):
        self.scene.update(vision=True, radius=8)
        self.bran.update(x=0, y=0, size=2)
        self.add(kind="smoke", cells=[[x, 1] for x in range(6)])
        visible = effective_fog(self.room)
        for cell in ((5, 0), (5, 1)):
            self.assertNotIn(cell, visible)
            self.assertTrue(vision_humo(self.room, self.bran, cell))
        self.assertIn((0, 2), visible)
        self.assertFalse(vision_humo(self.room, self.bran, (0, 2)))
        self.assertFalse(vision_humo(self.room, (0, 2), self.bran))

    def test_hueco_no_sostiene_ninguna_parte_de_la_base_ni_corta_la_vision(self):
        self.scene["vision"] = True
        before = effective_fog(self.room)
        self.add(kind="void", cells=[[4, 0]])
        self.assertEqual(effective_fog(self.room), before)
        for x, size in [(4, .5), (4, 1), (3, 2)]:
            with self.assertRaises(TableError):
                fits(self.room, "bran", x, 0, size, False)
        fits(self.room, "bran", 3, 0, 1, False)
        aplicar(self.room, {"op": "util.areaRetirar", "id": self.areas[0]["id"]}, True)
        fits(self.room, "bran", 4, 0, 1, False)

    def test_un_hueco_no_puede_abrirse_bajo_una_peana(self):
        cell = [self.bran["x"], self.bran["y"]]
        with self.assertRaises(TableError):
            self.add(kind="void", cells=[cell])
        self.add(kind="rect", cells=[cell])
        with self.assertRaises(TableError):
            self.add(id=self.areas[0]["id"], kind="void")
        self.assertEqual(self.areas[0]["kind"], "rect")

    def test_una_textura_viaja_por_referencia_solo_si_hay_superficie_visible(self):
        self.add(kind="rect", cells=[[0, 0], [1, 0]], texture=swatch(), name="Cocina")
        area = self.areas[0]
        data = area["texture"]
        self.scene["fog"] = [[0, 0]]
        view = proyectar(self.room, False)
        rec = view["areas"][0]
        self.assertEqual(rec["texture"], data)
        self.assertNotIn("name", rec)
        self.assertEqual(rec["cells"], [[1, 0]])
        for gm in (True, False):
            table = map_reference({"scene": {"background": None}, "utiles": proyectar(self.room, gm)})
            self.assertEqual(table["utiles"]["areas"][0]["texture"], image_signature(data))
            self.assertEqual(area["texture"], data)
        self.scene["fog"].append([1, 0])
        self.assertEqual(proyectar(self.room, False)["areas"], [])
        self.scene["fog"] = []
        self.add(id=area["id"], hidden=True)
        self.assertEqual(proyectar(self.room, False)["areas"], [])
        self.add(id=area["id"], paint="add", cells=[[2, 0]])
        self.assertEqual(area["texture"], data)
        self.add(id=area["id"], kind="water")
        self.assertNotIn("texture", area)

    def test_una_muestra_invalida_no_altera_la_zona(self):
        self.add(kind="rect", cells=[[0, 0]])
        area = self.areas[0]
        for data in ("https://example.invalid", {}, swatch(9, 8), swatch(513, 513),
                     "data:image/webp;base64,AAAA", "data:image/webp;base64,***"):
            with self.assertRaises(TableError):
                self.add(id=area["id"], texture=data)
        with self.assertRaises(TableError):
            self.add(False, id=area["id"], texture=swatch())
        self.assertNotIn("texture", area)

    def test_goma_recorta_solo_lo_superior_y_deshace_en_el_mismo_orden(self):
        self.add(kind="rect", cells=[[0, 0], [1, 0], [2, 0]], texture=swatch())
        self.add(kind="smoke", cells=[[0, 0]])
        self.add(kind="stairs", cells=[[3, 0]], facing="s")
        prior = copy.deepcopy(self.areas)
        old = proyectar(self.room, True)["undoArea"]
        stroke = {"op": "util.areaGoma", "cells": [[0, 0], [0, 0], [2, 0], [3, 0]]}
        with self.assertRaises(TableError):
            aplicar(self.room, stroke, False)
        aplicar(self.room, stroke, True)
        self.assertEqual(len(self.areas), 1)
        self.assertEqual(self.areas[0]["cells"], [[0, 0], [1, 0]])
        self.assertNotIn("undoArea", proyectar(self.room, False))
        undo = {"op": "util.areaDeshacer", "key": proyectar(self.room, True)["undoArea"]}
        with self.assertRaises(TableError):
            aplicar(self.room, {**undo, "key": old}, True)
        with self.assertRaises(TableError):
            aplicar(self.room, undo, False)
        aplicar(self.room, undo, True)
        self.assertEqual(self.areas, prior)
        with self.assertRaises(TableError):
            aplicar(self.room, undo, True)

    def test_recuperar_un_hueco_no_suprime_el_apoyo_de_una_peana(self):
        self.add(kind="void", cells=[[4, 0]])
        aplicar(self.room, {"op": "util.areaGoma", "cells": [[4, 0]]}, True)
        self.bran.update(x=4, y=0)
        with self.assertRaises(TableError):
            aplicar(self.room, {"op": "util.areaDeshacer", "key": proyectar(self.room, True)["undoArea"]}, True)
        self.assertEqual(self.areas, [])

    def test_reutilizar_una_textura_local_exige_que_siga_en_la_escena(self):
        self.add(kind="rect", cells=[[2, 2]], texture=swatch())
        ref = image_signature(self.areas[0]["texture"])
        self.add(kind="rect", cells=[[3, 3]], texture=ref)
        self.assertEqual(self.areas[0]["texture"], self.areas[1]["texture"])
        aplicar(self.room, {"op": "util.areaGoma", "cells": [[2, 2], [3, 3]]}, True)
        with self.assertRaises(TableError):
            self.add(kind="rect", cells=[[3, 3]], texture=ref)
        self.assertEqual(self.areas, [])


if __name__ == "__main__":
    unittest.main()
