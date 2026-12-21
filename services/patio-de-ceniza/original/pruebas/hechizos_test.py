"""Ensayo del Mago, humo y estados en dos puestos. Todas las salas se crean en memoria."""
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"fuente"))

from bestiario_mesa import cached
from cartografia_mesa import TableError
from encuentro_dirigido import new_actor,new_table
from hechizos_mesa import aplicar, avanzar, bono_cd, neutraliza, preparar_mago, proyectar, vision_humo
import modo_roguelite as rog


class Grimorio(unittest.TestCase):
    def setUp(self):
        self.room=new_table(cached()["enemies"])
        actor=new_actor(self.room["actors"][0]["source"],0,1,1,False,hero=True)
        actor.update(id="puesto2",name="Mago",hp=5,maxHp=5,cd=5,initiative=3)
        self.room["actors"].append(actor)
        self.mage=actor
        self.room["playerPools"]={"puesto2":[{"sides":s,"value":4,"target":None,"use":"ready"} for s in [6,6,4]]}
        self.profile=preparar_mago(self.room,"puesto2")

    def start(self,guard="critico"):
        rog.preparar(self.room).update(phase="turnos",encounter=1)
        self.room["active"]="puesto2"
        avanzar(self.room,1)
        self.go("tunica",guard=guard)

    def go(self,op,gm=False,seat="puesto2",**f):
        aplicar(self.room,{"op":"magia."+op,"actor":"puesto2",**f},gm,seat)

    def cast(self,spell="mist",slot=0,index=0,**f):
        self.go("lanzar",spell=spell,slot=slot,index=index,round=self.room["round"],encounter=1,**f)

    def test_mana_ronda_fin_y_copias(self):
        self.go("libro",gm=True,level=5,focus="staff",slots=["barrier","mist","mist"])
        self.start()
        self.assertEqual(self.profile["mana"],2)
        self.cast(slot=1,power=True,conserve=True,x=0,y=0)
        self.assertEqual(self.profile["mana"],0)
        self.assertEqual(self.profile["used"],[False,False,False])
        self.assertTrue(self.profile["conserved"])
        self.assertEqual(len(proyectar(self.room,True)["nieblas"][0]["cells"]),9)
        with self.assertRaises(TableError):
            self.cast(slot=2,index=1,conserve=True,x=0,y=0)
        for _ in range(5):
            self.room["round"]+=1
            avanzar(self.room,self.room["round"]-1)
            avanzar(self.room,self.room["round"])
        self.assertEqual(self.profile["mana"],3)
        self.assertEqual(len(self.room["magia"]["nieblas"]),1)
        rog.preparar(self.room)["phase"]="botin";avanzar(self.room,6)
        self.assertEqual(self.profile["mana"],0)
        self.assertEqual(self.room["magia"]["nieblas"],[])
        self.assertEqual(self.profile["used"],[False,False,False])

    def test_barrera_resonancia_y_adaptacion(self):
        self.go("libro",gm=True,focus="wand")
        self.start("empuje")
        self.cast("barrier",1,target="puesto2",power=True)
        self.assertTrue(neutraliza(self.room,"puesto2","critico"))
        self.assertTrue(neutraliza(self.room,"puesto2","conmocion"))
        self.assertEqual(bono_cd(self.room,"puesto2"),1)
        self.assertEqual(self.mage["cd"],5)
        self.assertEqual(self.profile["mana"],0)
        self.assertEqual(self.profile["used"],[False,True,False])

    def test_adaptacion_sin_duplicar_y_sin_cobro_invalido(self):
        self.start("conmocion")
        with self.assertRaises(TableError):
            self.cast("barrier",1,target="puesto2",power=True)
        with self.assertRaises(TableError):
            self.cast("barrier",1,target="bran",power=True)
        self.assertEqual(self.profile["mana"],1)
        self.assertEqual(self.room["playerPools"]["puesto2"][0]["use"],"ready")
        self.cast("barrier",1,target="bran")
        self.assertEqual(bono_cd(self.room,"bran"),1)
        self.assertEqual(self.profile["mana"],1)
        self.assertFalse(neutraliza(self.room,"bran","critico"))
        self.profile["slots"][2]="barrier"
        with self.assertRaises(TableError):
            self.cast("barrier",2,1,target="bran")

    def test_solo_el_propietario_ni_siquiera_tab_dueno_de_bran(self):
        self.assertFalse(proyectar(self.room,False,"bran")["disponible"])
        self.assertTrue(proyectar(self.room,False,"puesto2")["disponible"])
        self.assertNotIn("puesto2",proyectar(self.room,False,"bran")["magos"])
        with self.assertRaises(TableError):
            self.go("libro",seat="bran")
        with self.assertRaises(TableError):
            preparar_mago(self.room,"bran")
        self.room["scene"]["published"]=False
        self.assertFalse(proyectar(self.room,False,"puesto2")["disponible"])

    def test_los_limites_vision_duelo_y_compromisos(self):
        self.start()
        for x,y in ((5,2),(3,2)):
            with self.assertRaises(TableError):
                self.cast(x=x,y=y)
        self.room["scene"]["edges"]=[dict(axis="v",x=1,y=i,kind="wall",open=False) for i in range(4)]
        with self.assertRaises(TableError):
            self.cast(x=1,y=1)
        self.room["scene"]["edges"]=[]
        self.room["scene"]["fog"]=[[1,2]]
        with self.assertRaises(TableError):
            self.cast(x=1,y=1)
        self.room["scene"]["fog"]=[]
        self.mage["duel"]=self.room["actors"][1]["id"]
        with self.assertRaises(TableError):
            self.cast(x=1,y=1)
        self.mage.pop("duel")
        self.room["playerPools"]["puesto2"][0]["use"]="reserve"
        with self.assertRaises(TableError):
            self.cast(x=1,y=1)
        self.cast(index=1,x=1,y=1)
        self.assertEqual(self.room["playerPools"]["puesto2"][1]["use"],"spent")
        self.assertEqual(self.profile["used"],[True,False,False])
        with self.assertRaises(TableError):
            self.cast(index=2,x=1,y=1)

    def test_nube_contigua_visible_y_peana_parcial(self):
        self.room["magia"]["nieblas"]=[dict(id="a",x=1,y=1,n=2),dict(id="b",x=3,y=1,n=2)]
        self.assertTrue(vision_humo(self.room,(1,1),(4,2)))
        self.assertFalse(vision_humo(self.room,(0,1),(4,1)))
        self.assertFalse(vision_humo(self.room,(0,1),(5,1)))
        self.assertTrue(vision_humo(self.room,(0,0),(5,0)))
        self.assertTrue(vision_humo(self.room,(0,0),{"x":1,"y":0,"size":2}))
        self.room["scene"]["fog"]=[[1,1],[2,1],[1,2],[2,2]]
        self.assertEqual(len(proyectar(self.room,False,"puesto2")["nieblas"]),1)

    def test_cara_y_vida_no_cambian_en_conjuros_sin_dano(self):
        self.start();hp=[a["hp"] for a in self.room["actors"]]
        self.cast(x=0,y=0)
        self.assertEqual([a["hp"] for a in self.room["actors"]],hp)
        self.assertEqual(self.room["playerPools"]["puesto2"][0]["value"],4)
        with self.assertRaises(TableError):
            self.go("tunica",guard="empuje")


if __name__=="__main__":
    unittest.main()

