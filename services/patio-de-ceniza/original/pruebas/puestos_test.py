import json
import secrets
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"fuente"))
import bestiario_mesa
from cartografia_mesa import TableError
from presencia_mesa import Gestures
from servidor_direccion import Tables


class PuestosTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.library=bestiario_mesa.cached()
        self.file=Path(self.tmp.name)/"sala.sqlite3"
        self.tables=Tables(self.file,self.library)
        room=self.tables.create()
        self.room,self.master=room["id"],room["key"]
        self.bran=self.read(self.master)["invitation"]

    def read(self,key):
        return self.tables.visit(self.room,key)

    def play(self,credential,op,**fields):
        event=dict(fields,op=op,event=secrets.token_hex(12),rev=self.read(credential)["rev"])
        return self.tables.visit(self.room,credential,event)

    def seat(self,i,x,y,name):
        seat="puesto"+str(i)
        return self.play(self.master,"puesto.abrir",seat=seat,x=x,y=y,name=name)["invitations"][seat]

    def test_dos_lados_de_una_nube_y_vuelta_sin_cambiar_el_puesto(self):
        other = self.seat(2, 4, 2, "Gala")
        self.play(self.master, "scene", published=True, vision=True, radius=8)
        self.play(self.master, "prop", kind="light", x=5, y=2, radius=4)
        cells = [[2, 1], [2, 2]]

        def pieces(key):
            return {a["id"] for a in self.read(key)["table"]["actors"]}

        all_pieces = pieces(self.master)
        self.assertEqual(len(all_pieces), 3)
        for kind in ("smoke", "mist"):
            with self.subTest(kind=kind):
                self.play(self.master, "util.area", kind=kind, cells=cells)
                self.assertEqual(pieces(self.bran), {"bran"})
                self.assertEqual(pieces(other), all_pieces - {"bran"})
                self.assertEqual(pieces(self.master), all_pieces)
                for key in (self.bran, other):
                    view = self.read(key)["table"]
                    self.assertTrue(view["scene"]["fog"])
                    self.assertEqual(view["utiles"]["areas"][0]["kind"], kind)
                self.assertEqual(self.read(self.bran)["table"]["scene"]["props"], [])
                self.assertEqual(len(self.read(other)["table"]["scene"]["props"]), 1)
                erased = self.play(self.master, "util.areaGoma", cells=cells)
                self.assertEqual(pieces(self.bran), all_pieces)
                self.assertEqual(pieces(other), all_pieces)
                self.play(self.master, "util.areaDeshacer", key=erased["table"]["utiles"]["undoArea"])
                self.assertEqual(pieces(self.bran), {"bran"})
                self.play(self.master, "util.areaGoma", cells=cells)

    def test_entrar_y_salir_del_humo_sin_delatar_la_peana_del_otro_lado(self):
        other = self.seat(2, 4, 2, "Gala")
        self.play(self.master, "scene", published=True, vision=True, radius=8)
        cells = [[2, 2], [3, 2], [4, 2]]
        self.play(self.master, "util.area", kind="smoke", cells=cells)
        self.play(self.master, "prop", kind="chest", x=2, y=2)

        def pieces(key):
            return {a["id"] for a in self.read(key)["table"]["actors"]}

        # Se puede pisar el borde visible de la nube sin descubrir el cofre.
        outside = self.read(self.bran)["table"]
        self.assertEqual(outside["utiles"]["areas"][0]["cells"], [[2, 2]])
        self.assertEqual(outside["scene"]["props"], [])
        self.assertNotIn("bran", pieces(other))
        self.play(self.bran, "move", actor="bran", x=2, y=2)
        self.assertEqual(pieces(self.bran), {"bran", "puesto2"})
        self.assertEqual(pieces(other), {"bran", "puesto2"})
        self.assertEqual(len(self.read(self.bran)["table"]["scene"]["props"]), 1)
        # Se puede volver a la losa de fuera aunque su contenido quede oculto.
        self.play(self.bran, "move", actor="bran", x=1, y=2)
        self.assertNotIn("puesto2", pieces(self.bran))
        self.play(self.master, "move", actor="puesto2", x=2, y=2, relocate=True)
        self.assertNotIn("puesto2", pieces(self.bran))
        self.assertNotIn("bran", pieces(other))

    def test_cuatro_puestos_propietarios_de_manos_y_control(self):
        keys=[self.bran,self.seat(2,0,0,"Gala"),self.seat(3,4,0,"Teo"),self.seat(4,5,3,"Ena")]
        for key,seat in zip(keys,["bran","puesto2","puesto3","puesto4"]):
            data=self.read(key)
            self.assertNotIn("invitation",data)
            self.assertNotIn("invitations",data)
            self.assertEqual(data["table"]["seat"],seat)
            visible=data["table"]["actors"]
            self.assertTrue(all("source" not in a for a in visible if a["id"]!=seat))
            self.assertIn("source",next(a for a in visible if a["id"]==seat))
        game=self.play(self.master,"rog.open")
        self.assertEqual(len(game["table"]["roguelite"]["pending"]),4)
        for i,key in enumerate(keys):
            seat="bran" if not i else f"puesto{i+1}"
            self.play(key,"puesto.tirada" if i else "pool",actor=seat,faces=[8-i,5,3])
        self.assertEqual(self.read(self.master)["table"]["roguelite"]["playerHands"]["puesto2"][0]["value"], 7)
        for key in keys:
            self.assertNotIn("playerHands", self.read(key)["table"]["roguelite"])
        self.assertEqual(self.read(keys[2])["table"]["pool"][0]["value"],6)
        enemy=next(a for a in self.read(self.master)["table"]["actors"] if a["kind"]=="enemy")
        with self.assertRaises(TableError): self.play(keys[2],"assign",actor="puesto2",index=0,target=enemy["id"])
        self.play(self.master,"control",actor="puesto3",enabled=False)
        with self.assertRaises(TableError): self.play(keys[2],"free",actor="puesto3",sides=6)
        self.play(self.master,"control",actor="puesto3",enabled=True)
        self.play(keys[2],"free",actor="puesto3",sides=6,faces=[4])
        self.tables=Tables(self.file,self.library)
        self.assertEqual(self.read(keys[3])["table"]["pool"][0]["value"],5)

    def test_punado_mixto_conserva_propiedad_y_rechaza_un_agarre_obsoleto(self):
        second = self.seat(2, 0, 0, "Ena")
        pose = dict(x=1, y=1, z=.18, q=[0, 0, 0, 1])
        def cast(key, actor, dice, cast_key, placed=True):
            return self.play(key, "handful", actor=actor, round=1, placed=placed,
                             castKey=cast_key, dice=dice)["table"]

        sample = dict(specimen="accion/d6", value=5, pose=pose)
        first = cast(second, "puesto2", [sample, sample], "apoyar")
        a, b = [d["rollId"] for d in first["pool"][-2:]]
        self.assertNotEqual(a, b)
        existing = dict(roll=a, value=5, previousCast="apoyar", previousPose=pose, pose=pose)
        for key, seat, entries in [(self.bran, "bran", [sample, existing]),
                                   (second, "puesto2", [existing, existing])]:
            before = self.read(self.master)
            with self.assertRaises(TableError):
                cast(key, seat, entries, "conflicto")
            self.assertEqual(self.read(self.master), before)
        final = cast(second, "puesto2", [dict(existing, value=2), sample], "lanzar", placed=False)
        self.assertEqual([(d["rollId"], d["value"]) for d in final["pool"][-3:-1]], [(a, 2), (b, 5)])
        before = self.read(self.master)
        with self.assertRaises(TableError):
            cast(second, "puesto2", [sample, existing], "tarde")
        self.assertEqual(self.read(self.master), before)

    def test_alforjas_privadas_sin_aviso_para_otro_asiento(self):
        second=self.seat(2,0,0,"Ena")
        origin=self.read(self.master)["table"]["utiles"]["catalog"][0]["key"]
        before=self.read(self.bran)
        self.play(self.master,"util.crear",key=origin,bearer="puesto2")
        self.assertIsNone(self.tables.visit(self.room,self.bran,since=str(before["rev"])))
        art=self.read(second)["table"]["utiles"]["items"][0]
        self.assertEqual(art["key"],origin)
        with self.assertRaises(TableError):
            self.play(self.bran,"util.mover",id=art["id"],x=0,y=1)
        new_key=self.play(self.master,"puesto.renovar",seat="puesto2")["invitations"]["puesto2"]
        with self.assertRaises(PermissionError): self.read(second)
        self.assertEqual(self.read(new_key)["table"]["utiles"]["items"][0]["id"],art["id"])

    def test_una_senal_y_un_gesto_del_master_no_dependen_de_la_vista_de_bran(self):
        second = self.seat(2, 4, 2, "Gala")
        self.play(self.master, "scene", published=True, vision=True, radius=8)
        self.play(self.master, "util.area", kind="smoke", cells=[[2, 1], [2, 2]])
        motions = Gestures()
        def watch(key, action=None):
            return self.tables.motion(self.room, key, motions, action)
        self.assertTrue(watch(self.master, {"kind":"ping", "x":4, "y":1})["visible"])
        self.assertIsNone(watch(self.bran)["ping"])
        self.assertEqual(watch(second)["ping"]["x"], 4)
        enemy = next(a["id"] for a in self.read(second)["table"]["actors"] if a["kind"] == "enemy")
        watch(self.master, {"kind":"pawn", "actor":enemy, "poses":[{"x":4, "y":1, "z":.42}]})
        self.assertFalse(watch(self.bran)["motions"])
        self.assertEqual(watch(second)["motion"]["actor"], enemy)
        # Abrir la vista no reproduce un gesto que se hizo a escondidas.
        self.play(self.master, "scene", vision=False)
        self.assertFalse(watch(self.bran)["motions"])
        self.assertIsNone(watch(self.bran)["ping"])

    def test_vision_individual_y_dos_peanas_levantadas(self):
        second=self.seat(2,5,3,"Alba")
        third=self.seat(3,0,0,"Dara")
        self.play(self.master,"scene",vision=True,radius=1)
        self.assertNotIn("bran",[a["id"] for a in self.read(second)["table"]["actors"]])
        gestures=Gestures()
        for key,actor,x,y in ((second,"puesto2",5,3),(third,"puesto3",0,0)):
            self.tables.motion(self.room,key,gestures,{"kind":"pawn","actor":actor,"poses":[{"x":x,"y":y,"z":.42}]})
        self.assertEqual({m["actor"] for m in self.tables.motion(self.room,self.master,gestures,None)["motions"]},{"puesto2","puesto3"})
        self.assertFalse(self.tables.motion(self.room,self.bran,gestures,None)["motions"])
        self.play(self.master,"scene",published=False)
        waiting=self.read(second)["table"]
        self.assertFalse(waiting["scene"]["published"])
        self.assertNotIn("utiles",waiting)
        self.assertNotIn("Dara",json.dumps(waiting))
        with self.assertRaises(TableError):self.play(second,"puesto.tirada",actor="puesto2",faces=[1,1,1])

    def test_puerta_visible_a_distancia_llave_y_luz_al_otro_lado(self):
        second = self.seat(2, 5, 2, "Gala")
        self.play(self.master, "scene", published=True, vision=True, radius=2)
        for i in range(4):
            self.play(self.master, "edge", x=4, y=i, axis="v", kind="door" if i==2 else "wall")
        key = {"x":4, "y":2, "axis":"v"}
        self.play(self.master, "prop", kind="light", x=3, y=2, radius=4)
        def actors():
            return {a["id"] for a in self.read(self.bran)["table"]["actors"]}
        self.assertNotIn("puesto2", actors())
        self.play(self.bran, "door", **key, open=True)
        self.assertIn("puesto2", actors())
        self.play(second, "door", **key, open=True)
        self.assertIn("puesto2", actors())
        self.play(second, "door", **key, open=False)
        self.assertNotIn("puesto2", actors())
        self.play(self.master, "door", **key, locked=True)
        for who in (self.bran,second):
            for change in (dict(open=True),dict(locked=False)):
                with self.assertRaises(TableError):
                    self.play(who, "door", **key, **change)
            with self.assertRaises(TableError):
                self.play(who, "edge", **key, kind="toggle")
        self.play(self.master, "door", **key, locked=False)
        self.play(self.master, "fog", mode="hide", cells=[[3,2],[4,2]])
        with self.assertRaises(TableError):
            self.play(self.bran, "door", **key, open=True)
        self.play(self.master, "door", **key, open=True)
        self.play(self.master, "scene", published=False)
        with self.assertRaises(TableError):
            self.play(second, "door", **key, open=False)

    def test_una_preparacion_anterior_no_asigna_el_puesto_a_otra_persona(self):
        saved=self.play(self.master,"scenario",action="save",name="Antes de Alba")["table"]["library"][0]["id"]
        second=self.seat(2,0,0,"Alba")
        self.play(self.master,"scenario",action="open",id=saved)
        self.play(self.master,"scene",published=True)
        self.assertFalse(self.read(second)["table"]["scene"]["published"])
        self.assertEqual(self.read(second)["table"]["actors"],[])
        self.assertTrue(self.read(self.bran)["table"]["scene"]["published"])

    def test_viajar_conserva_grupo_heridas_talentos_bolsa_y_oro(self):
        first=self.play(self.master,"scenario",action="save",name="Umbral del patio")["table"]["library"][0]["id"]
        second=self.seat(2,0,0,"Alba")
        catalog=self.read(self.master)["table"]["utiles"]["catalog"]
        self.play(self.master,"util.crear",key=catalog[0]["key"],bearer="puesto2")
        self.play(self.master,"util.crear",key=catalog[1]["key"],x=4,y=2)
        self.play(self.master,"rog.prepareTalent",actor="bran",slot=2,talent="Supervivencia")
        self.play(self.master,"health",actor="puesto2",delta=-3)
        self.play(self.master,"rog.open")
        self.play(self.bran,"pool",actor="bran",faces=[6,3,1])
        self.play(second,"puesto.tirada",actor="puesto2",faces=[6,3,1])
        with self.assertRaises(TableError):self.play(self.master,"scenario",action="travel",id=first)
        enemy=next(a for a in self.read(self.master)["table"]["actors"] if a["kind"]=="enemy")
        self.play(self.master,"health",actor=enemy["id"],delta=-enemy["hp"])
        previous=self.play(self.master,"rog.finish")["table"]
        arrival=self.play(self.master,"scenario",action="travel",id=first)["table"]
        self.assertFalse(arrival["scene"]["published"])
        self.assertEqual(arrival["roguelite"]["encounter"],1)
        self.assertEqual(arrival["roguelite"]["gold"],previous["roguelite"]["gold"])
        self.assertEqual(arrival["roguelite"]["talents"][2]["name"],"Supervivencia")
        self.assertEqual([t["bearer"] for t in arrival["utiles"]["items"]],["puesto2"])
        self.assertTrue(any(a["kind"]=="enemy" and a["hp"]>0 for a in arrival["actors"]))
        self.assertFalse(self.read(second)["table"]["scene"]["published"])
        self.play(self.master,"scene",published=True)
        t=self.read(second)["table"]
        self.assertEqual(next(a for a in t["actors"] if a["id"]=="puesto2")["hp"],5)
        self.assertTrue(all(not d["value"] for d in t["pool"]))
        self.assertEqual(self.play(self.master,"rog.open")["table"]["roguelite"]["encounter"],2)

    def test_el_atlas_conserva_el_grimorio_y_la_preparacion_de_bran(self):
        second=self.seat(2,0,0,"Alba")
        self.play(self.master,"magia.preparar",actor="puesto2")
        self.play(self.master,"magia.libro",actor="puesto2",level=5,focus="wand",slots=["barrier"]*3)
        self.play(self.bran,"rog.prepareTalent",actor="bran",slot=2,talent="Supervivencia")
        key=self.play(self.master,"scenario",action="save",name="Cripta")["table"]["library"][0]["id"]
        self.play(self.master,"magia.libro",actor="puesto2",level=1,focus="staff",slots=["mist"]*3)
        mesa=self.play(self.master,"scenario",action="open",id=key)["table"]
        self.assertEqual(mesa["roguelite"]["talents"][2],{"name":"Supervivencia","spent":False})
        self.play(self.master,"scene",published=True)
        mage=self.read(second)["table"]["magia"]["magos"]["puesto2"]
        self.assertEqual((mage["level"],mage["focus"],mage["slots"],mage["used"]),(5,"wand",["barrier"]*3,[False]*3))

    def test_el_puesto_ataca_con_el_alcance_real_de_su_catalizador(self):
        second=self.seat(2,0,1,"Alba")
        rival=next(a["id"] for a in self.read(second)["table"]["actors"] if a["kind"]=="enemy")
        self.play(self.master,"magia.preparar",actor="puesto2")
        self.play(self.master,"turn",actor="puesto2")
        self.play(second,"puesto.tirada",actor="puesto2",faces=[4,3,2])
        self.play(second,"assign",actor="puesto2",index=0,target=rival)
        self.play(self.master,"magia.libro",actor="puesto2",focus="wand")
        with self.assertRaises(TableError):
            self.play(second,"attack",actor="puesto2",target=rival,item=0,faces=[2])
        self.play(self.master,"magia.libro",actor="puesto2",focus="staff")
        result=self.play(second,"attack",actor="puesto2",target=rival,item=0,faces=[2])["table"]
        self.assertIsNone(result["attack"])
        self.assertEqual(result["log"][-1]["impact"],{"from":"puesto2","to":rival,"blocks":1})
        die=result["rolls"][-1]
        self.assertEqual((die["label"],die["actor"],die["value"]),("Bastón arcano","puesto2",2))

    def test_cada_puesto_puede_sacar_y_descartar_varios_dados_del_mismo_grado(self):
        second=self.seat(2,0,0,"Alba")
        pose={"x":3,"y":6,"z":.29,"q":[0,0,0,1],"chest":{"u":.32,"v":.8}}
        cmd=dict(actor="puesto2",specimen="critico/d4",value=4,target="ready",pose=pose)
        ids=[self.play(second,"lend",**cmd)["table"]["pool"][-1]["rollId"] for _ in range(2)]
        self.assertNotEqual(*ids)
        hand=self.play(second,"puesto.tirada",actor="puesto2",faces=[2,2,2])["table"]["pool"]
        self.assertEqual(len(hand),5)
        self.play(self.master,"round")
        for key in (self.master,second,self.bran):
            extras=[r for r in self.read(key)["table"]["rolls"] if r["id"] in ids]
            self.assertEqual(len(extras),2)
            self.assertTrue(all(d["pose"]["chest"]==pose["chest"] for d in extras))
        with self.assertRaises(TableError):
            self.play(self.bran,"recall",actor="puesto2",roll=ids[0])
        self.play(second,"recall",actor="puesto2",roll=ids[0])
        table=self.read(self.master)["table"]
        self.assertIn(ids[0],table["discarded"])
        self.assertEqual([r["id"] for r in table["rolls"] if r["id"] in ids],[ids[1]])

    def test_una_reserva_privada_sobrevive_a_tiradas_libres_de_otro_puesto(self):
        second=self.seat(2,0,0,"Alba")
        t=self.play(second,"puesto.tirada",actor="puesto2",faces=[4,3,2])["table"]
        ids={d["rollId"] for d in t["pool"]}
        self.play(second,"assign",actor="puesto2",index=1,target="reserve")
        for i in range(39):
            self.play(self.bran,"free",actor="bran",sides=6,faces=[i%6+1])
        t=self.read(second)["table"]
        self.assertTrue(ids <= {r["id"] for r in t["rolls"]})
        self.assertEqual(t["pool"][1]["use"],"reserve")
