"""Barrido real con dos ejemplares del Duende del catálogo y el protocolo de la mesa."""
import copy
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "fuente"))
from cartografia_mesa import TableError, get_scene
from encuentro_dirigido import new_actor, new_table
from material_mesa import prepare_material
from sistemas_mesa import command, view

CAT = json.loads((ROOT / "arte/bestiario/catalogo.json").read_text(encoding="utf-8"))["enemies"]


def pose(x, y):
    return {"x": x, "y": y, "z": .19, "q": [0, 0, 0, 1]}


class Barrido(unittest.TestCase):
    def setUp(self):
        self.room = new_table(CAT)
        mella = self.room["actors"][1]
        mella.update(x=1,y=1,name="Mella",hp=12,maxHp=12,cd=4)
        bronce = new_actor(mella["source"],2,2,.5,False,2)
        bronce.update(name="Bronce",hp=12,maxHp=12,cd=2)
        self.room["actors"].append(bronce)
        self.m, self.b = mella["id"], bronce["id"]
        prepare_material(self.room)["loadout"] = 1
        self.do("rog.open", gm=True)
        self.do("pool", faces=[5,3,2], poses=[pose(0,2),pose(0,3),pose(1,3)])
        while self.room["active"] != "bran":
            self.do("pass",gm=True,actor=self.room["active"])
        self.do("assign", index=0,target=self.m)
        self.do("assign", index=1,target=self.b)

    def do(self, op, gm=False, seat="bran", **fields):
        state=copy.deepcopy(self.room)
        command(None,"ensayo",state,{"op":op,"actor":seat,**fields},gm,seat,CAT)
        self.room=state

    def attack(self, values=(8,3)):
        self.do("attack",gear="greatsword",target=self.m,faces=list(values),sockets=["greatsword/0","greatsword/1"],poses=[pose(3,2),pose(3,3)])

    def extra(self, value):
        self.do("rog.extra",anchor=self.state()["id"],faces=[value],poses=[pose(4,3)])

    def state(self, gm=False):
        return view(self.room,gm)["barrido"]

    def ids(self, source):
        return [d["id"] for d in self.state()["dice"] if d["source"]==source]

    def place(self, k, target, **fields):
        self.do("barrido.colocar",anchor=self.state()["id"],roll=k,target=target,**fields)

    def test_cadena_roja_encadena_los_golpes_y_suma_una_sola_furia(self):
        self.room["actors"][1]["hp"] = 3
        self.attack()
        w1,w2=self.ids("arma")
        with self.assertRaises(TableError): self.place(w1,self.b)
        self.extra(8)
        self.extra(2)
        c1,c2=self.ids("critico")
        self.assertEqual([w1,c1],[d["origin"] for d in self.state()["dice"] if d["source"]=="critico"])
        self.place(w1,self.m)
        self.place(c1,self.m)
        self.place(c1,self.b)
        self.place(c2,self.b)
        self.place(w2,self.b)
        self.assertEqual("defensa",self.state()["phase"])
        self.assertEqual(13,self.room["attack"]["pressure"])
        self.assertTrue(view(self.room,True)["attack"]["autoGuard"])
        self.assertNotIn("autoGuard",view(self.room,False)["attack"])
        self.assertEqual(12,self.room["actors"][2]["hp"])
        self.do("guard",gm=True,actor=self.m,sides=4,faces=[4],anchor=w1)
        self.assertEqual(1,self.room["actors"][1]["hp"])
        self.assertEqual(4,self.room["actors"][2]["hp"])
        self.assertIsNone(self.state())
        self.assertEqual(1,self.room["roguelite"]["fury"])

    def test_una_peana_vacia_no_cierra_y_una_cara_nunca_se_gasta_dos_veces(self):
        self.room["actors"][1]["hp"] = 2
        self.attack((4,3))
        w1,w2=self.ids("arma")
        a1,a2=self.ids("accion")
        self.place(a1,self.m)
        self.place(a2,self.m)
        self.place(w1,self.m)
        self.place(w2,self.m)
        self.assertEqual("reparto",self.state()["phase"])
        self.place(w1,None,pose=pose(4,2))
        self.place(w1,self.b)
        self.assertEqual(11,self.room["attack"]["pressure"])
        self.do("guard",gm=True,actor=self.m,sides=4,faces=[1])
        self.assertEqual([0,10],[a["hp"] for a in self.room["actors"][1:]])
        self.assertIsNone(self.room["attack"])
        self.assertEqual([w1],self.room["log"][-1]["dice"])

    def test_excedente_en_primera_peana_y_retirada(self):
        for a in self.room["actors"][1:]:
            a["source"]["name"] = "Guardia del Patio"
        self.attack((2,3))
        a1,a2=self.ids("accion")
        w1,w2=self.ids("arma")
        self.place(a1,self.b)
        self.place(w1,self.m)
        self.place(w2,self.b)
        self.do("guard",gm=True,actor=self.m,sides=4,faces=[4])
        with self.assertRaises(TableError):self.do("resolve",gm=True,actor=self.m)
        self.do("rog.react",gm=True,actor=self.m,action="step",anchor=w1,amount=2,x=1,y=1)
        self.assertEqual(self.b,self.room["attack"]["to"])
        self.do("cancel",gm=True)
        self.assertIsNone(self.state())

    def test_solo_el_titular_y_secreto_por_puesto(self):
        self.attack((3,4))
        d=self.ids("arma")[0]
        with self.assertRaises(TableError):self.place(d,self.b,seat="puesto2")
        with self.assertRaises(TableError):self.place(d,"inventada")
        with self.assertRaises(TableError):self.do("guard",gm=True,actor=self.m,sides=4,faces=[4])
        with self.assertRaises(TableError):self.do("putdie",gm=True,roll=d,socket="greatsword/1")
        get_scene(self.room)["fog"]=[[2,2]]
        self.assertIsNone(self.state())
        parcial=view(self.room,False)
        self.assertIsNone(parcial["attack"])
        self.assertIsNone(parcial["roguelite"]["strike"])
        parcial=view(self.room,False)
        self.assertIsNone(parcial["attack"])
        self.assertIsNone(parcial["roguelite"]["strike"])
        self.assertIsNotNone(self.state(True))
        self.do("cancel",gm=True)
        self.assertIsNone(self.state(True))

    def test_legalidad_al_declarar_y_mandoble_concentrado(self):
        self.room["actors"][2]["size"] = 1
        with self.assertRaisesRegex(TableError, "Duelo"):self.attack()
        self.room["actors"][2]["size"] = .5
        self.room["actors"][0]["duel"]=self.m
        with self.assertRaises(TableError):self.attack()
        self.assertTrue(all(d["use"]=="aim" for d in self.room["pool"][:2]))
        self.room["actors"][0].pop("duel")
        self.room["actors"][2]["x"]=4
        with self.assertRaises(TableError):self.attack()
        self.do("assign",index=1,target=self.m)
        self.attack((3,3))
        self.assertIsNone(self.state())
        self.assertIsNone(self.room["attack"])
        self.assertEqual(9,self.room["actors"][1]["hp"])


if __name__ == "__main__":
    unittest.main()

