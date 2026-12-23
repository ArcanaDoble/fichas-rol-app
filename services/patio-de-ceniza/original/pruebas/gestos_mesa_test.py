import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"fuente"))
from cartografia_mesa import TableError, new_scene
from presencia_mesa import Gestures


class GestosEntrePuestos(unittest.TestCase):
    def setUp(self):
        self.g=Gestures()
        self.bran={"id":"bran","x":1,"y":1,"size":1,"hidden":False,"controlledBy":["player"]}
        self.trol={"id":"trol","x":2,"y":2,"size":1,"hidden":False}
        self.state={"scene":new_scene(),"actors":[self.bran,self.trol]}
        self.pose={"x":2,"y":2,"z":.3,"q":[0,0,0,1],"sides":8,"finish":"steel","size":.25}

    def see(self,master,command=None):
        return self.g.exchange("sala",self.state,master,command)

    def test_punado_del_master_preserva_el_secreto_de_cada_dado(self):
        self.state["rolls_by_id"]={"secreto":{"actor":"trol","hidden":True}}
        self.see(True,{"actor":"bran","kind":"dice","cast":"grupo",
                       "poses":[dict(self.pose,id="secreto"),dict(self.pose,id="visible")]})
        observed=self.see(False)["motion"]
        self.assertEqual(observed["cast"],"grupo")
        self.assertEqual([p["id"] for p in observed["poses"]],["visible"])

    def test_dados_ocultos_no_reaparecen_al_revelar_la_peana(self):
        self.trol["hidden"]=True
        self.see(True,{"actor":"trol","kind":"dice","poses":[self.pose]})
        self.trol["hidden"]=False
        self.assertIsNone(self.see(False)["motion"])
        sound={"kind":"dice","substrate":"dice","energy":.8,"x":2,"y":2,"id":51}
        self.see(True,{"actor":"trol","kind":"dice","poses":[self.pose,dict(self.pose,x=3)],"sounds":[sound,dict(sound,x=3,id=52)]})
        self.state["scene"]["fog"]=[[3,2]]
        self.assertEqual(len(self.see(False)["motion"]["poses"]),1)
        self.assertEqual([h["id"] for h in self.see(False)["motion"]["sounds"]],[51])
        self.state["scene"]["published"]=False
        self.assertIsNone(self.see(False)["motion"])

    def test_permiso_expiracion_y_cambio_de_escenario(self):
        pawn={"actor":"bran","kind":"pawn","poses":[{"x":1,"y":1,"z":.4}]}
        with self.assertRaises(TableError): self.see(False,dict(pawn,actor="trol"))
        with patch("presencia_mesa.time.monotonic",return_value=100):
            self.see(False,pawn)
            self.assertEqual(self.see(True)["motion"]["poses"][0]["z"],.4)
        with patch("presencia_mesa.time.monotonic",return_value=102):
            self.assertIsNone(self.see(True)["motion"])
        self.see(False,pawn)
        self.state["scene"]["instance"]="otra"
        self.assertIsNone(self.see(True)["motion"])
        self.bran["controlledBy"]=[]
        with self.assertRaises(TableError): self.see(False,pawn)

    def test_caida_en_defensa_llega_a_ambos_puestos_y_caduca(self):
        self.state.update(round=1, felt_rolls=[None,"r6","r4"])
        frame=[[1,1,.6,0,0,0,1],[1,1,.12,0,0,0,1]]
        contact=[[1,1,.29,0,0,0,1],[1.09,1,.12,0,0,0,1]]
        packet=dict(kind="felt",actor="bran",stage=self.state["scene"].get("instance",""),round=1,
                    key="suelta",dropped=1,dice=[[1,"r6"],[2,"r4"]],w=3,h=2,first=0,frames=[frame,contact])
        with patch("presencia_mesa.time.monotonic",return_value=100):
            for gm in (False,True):
                self.see(gm,packet)
                response=self.see(not gm)
                self.assertEqual(response["felt"]["frames"],[frame,contact])
                self.assertEqual(response["motions"],[])
                self.assertIsNone(self.g.exchange("sala",self.state,False,seat="trol")["felt"])
                self.see(gm,{"kind":"release"})
                self.assertIsNone(self.see(not gm)["felt"])
            self.see(True,packet)
            self.state["felt_rolls"][1]="otro"
            self.assertIsNone(self.see(False)["felt"])
            with self.assertRaises(TableError): self.see(False,packet)
            self.state["felt_rolls"][1]="r6"
            for fields in [dict(first=-1),dict(round=0),dict(dropped=0),dict(dice=[[1,"r6"],[1,"r6"]]),
                           dict(frames=[[[1,1,.3,0,0,0,0],frame[1]]])]:
                with self.assertRaises(TableError): self.see(False,{**packet,**fields})
            self.state["scene"]["published"]=False
            self.assertIsNone(self.see(False)["felt"])
            self.see(True,packet)
            self.state["scene"]["published"]=True
            self.assertIsNone(self.see(False)["felt"])
            self.see(True,packet)
        with patch("presencia_mesa.time.monotonic",return_value=102):
            self.assertIsNone(self.see(False)["felt"])

    def test_un_puesto_ve_el_oro_entregado_pero_no_puede_arrastrarlo(self):
        self.state["actors"].append(dict(self.bran,id="puesto2",x=0,y=0))
        coin = {"id":"moneda","pose":self.pose}
        self.state["loot"]={"coins":[coin]}
        gesture={"actor":"bran","kind":"coin","poses":[dict(self.pose,id="moneda")]}
        self.see(True,gesture)
        self.assertIsNone(self.g.exchange("sala",self.state,False,seat="puesto2")["motion"])
        coin["shared"]=True
        self.see(True,gesture)
        self.assertEqual(self.g.exchange("sala",self.state,False,seat="puesto2")["motion"]["kind"],"coin")
        with self.assertRaises(TableError):
            self.g.exchange("sala",self.state,False,dict(gesture,actor="puesto2"),seat="puesto2")

    def test_la_senal_y_la_moneda_respetan_la_niebla(self):
        self.state["scene"]["fog"]=[[2,2]]
        self.assertFalse(self.see(True,{"kind":"ping","x":2,"y":2})["visible"])
        self.assertIsNone(self.see(False)["ping"])
        self.see(True,{"kind":"ping","x":0,"y":2})
        self.assertEqual(self.see(False)["ping"]["x"],0)
        self.state["loot"]={"coins":[{"id":"moneda","pose":self.pose}]}
        c={"actor":"bran","kind":"coin","poses":[dict(self.pose,id="moneda",x=0)]}
        with self.assertRaises(TableError): self.see(False,c)
        self.see(True,c)
        self.assertIsNone(self.see(False)["motion"])
        self.state["scene"]["fog"]=[]
        self.see(False,c)
        self.assertEqual(self.see(True)["motion"]["poses"][0]["id"],"moneda")
        self.state["loot"]["coins"]=[]
        self.assertIsNone(self.see(True)["motion"])
