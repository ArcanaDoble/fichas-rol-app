"""Furia de nivel 1. Se controla la cara física, no se sustituye el árbitro."""
import copy
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "fuente"))
import ensayo_furia
import sistemas_mesa
from cartografia_mesa import TableError, duelists, gap
from encuentro_dirigido import fits, new_table

CAT = json.loads((ROOT / "arte/bestiario/catalogo.json").read_text(encoding="utf-8"))["enemies"]


class Cantera(unittest.TestCase):
    def abrir(self, combate="goblins"):
        self.room = new_table(CAT)
        ensayo_furia.preparar(None, "", self.room, CAT, combate)
        self.bran = self.room["actors"][0]
        self.rival = self.room["actors"][1]
        self.c = self.room["cantera"]
        self.s = self.room["roguelite"]

    def hacer(self, op, **args):
        args.setdefault("serie", self.c["serie"])
        sistemas_mesa.command(None, "", self.room, dict(op=op, **args), True, "bran", CAT)

    def ilegal(self, op, **args):
        room = copy.deepcopy(self.room)
        with self.assertRaises(TableError):
            sistemas_mesa.command(None, "", room, dict(op=op, **args), True, "bran", CAT)

    def fase(self):
        return ensayo_furia.fase(self.room)

    def avanzar(self):
        for _ in range(10):
            if self.fase() != "avance":
                return self.fase()
            self.hacer("cantera.avanzar")
        self.fail("La IA no ha cedido ni declarado un ataque.")

    def enemigo(self, dados, exponer=None):
        self.avanzar()
        if exponer is not None:
            self.hacer("cantera.riesgo", exponer=exponer)
        self.assertEqual(self.fase(), "tirada")
        self.hacer("attack", actor=self.room["active"], target="bran", item=0, faces=dados)
        self.assertEqual(self.fase(), "defensa")

    def aceptar(self, recoger=True):
        self.hacer("resolve", actor="bran", anchor=self.room["attack"]["rolls"][0])
        if recoger and self.fase() == "herida":
            self.hacer("cantera.perdida", anchor=self.c["ultimo"]["id"])

    def marcar(self, i, objetivo):
        self.hacer("assign", index=i, actor="bran", target=objetivo)

    def rojo(self, i, objetivo):
        self.hacer("rog.placeFury", actor="bran", slot=i, target=objetivo,
                   **{"round": self.room["round"], "from": self.s["furyBoard"][i]})

    def hacha(self, objetivo, cara):
        self.hacer("attack", actor="bran", gear="axe", sockets=["axe/0"], target=objetivo, faces=[cara])

    def extra(self, n):
        hit = self.room["attack"]
        self.hacer("rog.extra", actor="bran", anchor=hit["rolls"][0], rolled=len(hit["rolls"]), faces=[n])

    def test_sala_independiente_y_perfiles(self):
        antes = copy.deepcopy(CAT)
        self.abrir()
        self.assertEqual(self.c["dados"], [0, 0, 0])
        self.assertEqual(self.s["furyBoard"], ["spent"] * 3)
        self.assertEqual([d["value"] for d in self.room["pool"]], [5, 4, 1])
        self.assertEqual(self.avanzar(), "riesgo")
        self.assertEqual(self.c["intencion"]["arma"], "Arco corto")
        self.assertNotEqual(self.rival["art"], self.room["actors"][2]["art"])
        self.assertNotIn("cantera", sistemas_mesa.view(self.room, False))
        self.abrir("ogro")
        self.assertEqual(self.fase(), "bran")
        self.assertEqual((self.rival["hp"], self.rival["cd"], self.rival["offense"]), (10, 7, 4))
        self.assertEqual(antes, CAT)
        with self.assertRaises(TableError):
            self.abrir("inexistente")
        base = new_table(CAT)
        self.assertNotIn("cantera", sistemas_mesa.view(base, True))

    def test_antes_de_tirar_una_vez_por_ronda_y_se_conserva_si_bloqueas(self):
        self.abrir()
        self.avanzar()
        self.ilegal("attack", actor=self.rival["id"], target="bran", item=0, faces=[1])
        self.ilegal("pass", actor="bran")
        self.enemigo([1, 4], True)
        self.assertEqual(self.room["attack"]["pressure"], 8)
        self.ilegal("cantera.riesgo", serie=self.c["serie"], exponer=False)
        self.marcar(1, "bran")
        self.aceptar()
        self.assertEqual(self.bran["hp"], 8)
        self.assertEqual(self.c["dados"], [4, 0, 0])
        self.assertEqual(self.avanzar(), "tirada")
        self.assertFalse(self.c["intencion"]["exponer"])
        self.enemigo([1])
        self.aceptar()
        self.assertEqual(self.avanzar(), "bran")
        self.assertEqual(self.room["actors"][2]["x"], 3)
        self.hacer("pass")
        self.assertEqual(self.avanzar(), "riesgo")
        self.assertEqual(self.room["round"], 2)
        self.assertEqual(self.c["dados"], [4, 0, 0])
        self.assertFalse(self.s["exposed"])
        self.assertTrue(all(d["value"] and d["use"] == "reserve" for d in self.room["pool"]))

    def test_renunciar_al_arquero_reserva_la_eleccion_para_el_lancero(self):
        self.abrir()
        self.enemigo([8], False)
        self.aceptar()
        self.assertFalse(self.s["exposed"])
        self.assertEqual(self.avanzar(), "riesgo")
        self.enemigo([5, 4], True)
        self.aceptar()
        self.avanzar()
        self.assertEqual(self.bran["hp"], 6)
        self.assertEqual(self.c["dados"], [4, 4, 4])
        self.assertEqual(self.s["fury"], 3)

    def test_recoger_dos_corazones_no_aplica_el_golpe_dos_veces(self):
        self.abrir("ogro")
        self.hacer("pass")
        self.enemigo([8, 8], False)
        self.aceptar(recoger=False)
        self.assertEqual(self.fase(), "herida")
        self.assertEqual(self.c["corazones"], [6, 7])
        self.assertEqual(self.bran["hp"], 6)
        self.ilegal("cantera.avanzar", serie=self.c["serie"])
        self.ilegal("cantera.perdida", serie=self.c["serie"], anchor="otro")
        anchor = self.c["ultimo"]["id"]
        self.hacer("cantera.perdida", anchor=anchor)
        self.ilegal("cantera.perdida", serie=self.c["serie"], anchor=anchor)
        self.assertEqual((self.c["dados"], self.bran["hp"]), ([4, 4, 0], 6))
        self.assertEqual(self.avanzar(), "bran")

    def test_retirar_defensa_fuera_de_orden_recalcula_la_replica(self):
        self.abrir()
        self.enemigo([1], False)
        hit = self.room["attack"]
        anchor = hit["rolls"][0]
        self.marcar(1, "bran")
        self.marcar(0, "bran")
        self.assertEqual(hit["reactionDice"][0]["value"], 5)
        self.assertEqual(ensayo_furia.vista(self.room)["defensas"], [1, 0])
        self.hacer("cantera.retirar", index=1, anchor=anchor)
        self.assertEqual((hit["guard"], hit["reactionDice"][0]["value"]), (5, 1))
        self.assertEqual(self.room["pool"][1]["use"], "reserve")
        self.ilegal("cantera.retirar", index=1, anchor=anchor, serie=self.c["serie"])
        self.hacer("cantera.retirar", index=0, anchor=anchor)
        self.assertEqual(hit["guard"], 0)
        self.assertNotIn("reactionDice", hit)
        self.assertEqual(self.fase(), "defensa")

    def test_furia_suelta_no_se_gasta_y_se_puede_recuperar(self):
        self.abrir("ogro")
        self.c["dados"] = [8, 0, 0]
        self.s.update(furyBoard=[None, "spent", "spent"], fury=1)
        self.rojo(0, self.rival["id"])
        args = {"actor": "bran", "from": self.rival["id"], "round": self.room["round"], "slot": 0}
        self.ilegal("rog.placeFury", **args, losa={"x": -10, "y": 2})
        self.hacer("rog.placeFury", **args, losa={"x": .65, "y": .7})
        self.assertIsNone(self.s["furyBoard"][0])
        self.marcar(0, self.rival["id"])
        self.hacha(self.rival["id"], 2)
        self.assertEqual(self.c["sueltas"][0], {"x": .65, "y": .7})
        self.assertEqual(self.c["dados"][0], 8)
        self.assertEqual(self.fase(), "bran")
        self.rojo(0, self.rival["id"])
        self.assertIsNone(self.c["sueltas"][0])

    def test_excedente_se_resuelve_tambien_sin_perder_vida(self):
        self.abrir()
        self.enemigo([1, 1], True)
        self.marcar(0, "bran")
        self.marcar(2, "bran")
        self.assertEqual(self.fase(), "replica")
        self.ilegal("resolve", actor="bran")
        self.hacer("rog.react", actor="bran", anchor=self.room["attack"]["rolls"][0],
                   amount=1, action="step", x=1, y=2)
        self.assertEqual(self.bran["x"], 1)
        self.assertEqual(self.c["dados"], [4, 0, 0])
        self.assertEqual(self.bran["hp"], 8)
        self.assertEqual(self.c["ultimo"]["coberturas"], [5, 1])
        self.assertEqual(self.c["ultimo"]["replica"], dict(valor=1, casilla=[1, 2]))

    def test_fusion_al_hueco_elegido_y_critico_solo_del_dado_rojo(self):
        self.abrir("ogro")
        ogro = self.rival["id"]
        self.hacer("pass")
        self.enemigo([8, 8, 4], True)
        self.aceptar()
        self.assertEqual(self.fase(), "fusion")
        self.assertEqual((self.c["pendientes"], self.bran["hp"], self.s["fury"]), (1, 5, 3))
        self.ilegal("pass")
        revision = self.c["serie"]
        self.hacer("cantera.fusion", slot=1)
        self.ilegal("cantera.fusion", slot=1, serie=revision)
        self.assertEqual(self.avanzar(), "bran")
        self.assertEqual(self.c["dados"], [4, 8, 4])
        self.rojo(1, ogro)
        self.rojo(1, None)
        self.assertEqual(self.c["dados"], [4, 8, 4])
        self.rojo(1, ogro)
        self.marcar(1, ogro)
        self.hacha(ogro, 6)
        self.assertEqual(self.room["attack"]["rogExtra"], [dict(type="fury", sides=8, slot=1)])
        self.assertFalse(self.room["attack"]["rogCritical"])
        self.extra(8)
        self.extra(8)
        self.extra(1)
        self.assertEqual(self.fase(), "bran")
        self.assertEqual(self.c["dados"], [4, 0, 4])
        self.assertEqual(self.s["fury"], 2)
        self.assertEqual([d["value"] for d in self.c["ultimo"]["tirada"]], [6, 8, 8, 1])
        self.assertEqual(self.c["ultimo"]["furia"], 17)
        self.hacer("cantera.recoger")
        self.assertTrue(any(r.get("mounted") == "axe/0" for r in self.room["rolls"]))
        self.marcar(0, ogro)
        self.hacha(ogro, 6)
        self.assertEqual(self.c["dados"], [4, 0, 4])
        self.assertEqual(self.fase(), "bran")

    def test_fusiones_consecutivas_maximo_y_desborde(self):
        self.abrir("ogro")
        self.c["dados"] = [4, 12, 12]
        self.s.update(furyBoard=[None]*3, fury=3)
        self.hacer("pass")
        self.enemigo([8, 8, 4], True)
        self.aceptar()
        self.assertEqual(self.c["pendientes"], 2)
        self.ilegal("cantera.fusion", slot=1, serie=self.c["serie"])
        serial = self.c["serie"]
        self.hacer("cantera.fusion", slot=0)
        self.ilegal("cantera.fusion", slot=0, serie=serial)
        self.assertEqual(self.c["pendientes"], 1)
        self.hacer("cantera.fusion", slot=0)
        self.assertEqual(self.c["dados"], [12, 12, 12])
        self.assertEqual(self.avanzar(), "bran")
        self.hacer("pass")
        self.enemigo([1, 1, 1], True)
        self.aceptar()
        self.assertEqual(self.c["pendientes"], 0)
        self.assertEqual(self.avanzar(), "bran")

    def test_la_ia_camina_y_respeta_turno_y_casillas(self):
        self.abrir("ogro")
        self.ilegal("move", actor=self.rival["id"], x=4, y=0, relocate=True)
        self.ilegal("move", actor="bran", x=5, y=1, fichaManual=True, relocate=True)
        self.ilegal("move", actor="bran", x=0, y=0)
        self.hacer("move", actor="bran", x=0, y=3)
        self.hacer("pass")
        self.assertEqual(self.avanzar(), "riesgo")
        self.assertEqual(self.s["walk"][self.rival["id"]]["spent"], 2)
        self.assertNotEqual((self.rival["x"], self.rival["y"]), (0, 3))
        self.ilegal("move", actor="bran", x=0, y=2)

    def test_base_del_ogro_se_respeta_y_la_junta_cuenta_como_toque(self):
        self.abrir("ogro")
        ogro = self.rival["id"]
        self.assertEqual((self.bran["size"], self.rival["size"]), (.5, 1))
        self.assertEqual(duelists(self.room, self.rival), ["bran"])
        self.assertEqual(duelists(self.room, self.bran), [ogro])
        self.assertNotIn("duel", self.bran)
        self.ilegal("move", actor="bran", x=3, y=1, duel=True)
        celdas = {(d["x"], d["y"]): d["duelos"] for d in ensayo_furia.vista(self.room)["destinos"]}
        self.assertNotIn((3, 1), celdas)
        self.assertEqual(celdas[3, 2], [ogro])
        self.assertEqual(celdas[1, 2], [])
        self.hacer("move", actor="bran", x=1, y=2)
        self.assertFalse(duelists(self.room, self.bran))
        self.hacer("undoMove", actor="bran")
        self.assertEqual(duelists(self.room, self.bran), [ogro])
        self.rival["source"]["equipment"] = [dict(name="Colmillo", range="Toque", damage="2d8",
                                                   hands=2, traits="Dos manos, Sangrado")]
        armas = ensayo_furia.reglas.counter_weapons(self.room, self.rival, self.bran)
        self.assertIn("sangrado", armas[0]["traits"])

    def test_restaurar_sala_antigua_conserva_posiciones_y_tallas_explicitas(self):
        self.abrir("ogro")
        self.room.pop("bases")
        self.bran["size"] = 1
        self.rival["hp"] = 3
        self.bran["hp"] = 5
        antes = [(a["id"], a["x"], a["y"], a["hp"]) for a in self.room["actors"]]
        sistemas_mesa.prepare(self.room)
        self.assertEqual((self.bran["size"], self.rival["size"]), (.5, 1))
        self.assertEqual(antes, [(a["id"], a["x"], a["y"], a["hp"]) for a in self.room["actors"]])
        # Si el máster cambia la talla a mano no se vuelve a inferir.
        self.bran["size"] = 1
        sistemas_mesa.prepare(self.room)
        self.assertEqual(self.bran["size"], 1)

        # Un duelo iniciado en una única casilla se respeta al recargar.
        self.room.pop("bases")
        self.bran.update(x=self.rival["x"], y=self.rival["y"], duel=self.rival["id"])
        self.rival["duel"] = self.bran["id"]
        sistemas_mesa.prepare(self.room)
        self.assertEqual((self.bran["size"], self.rival["size"]), (.5, .5))
        self.assertEqual(duelists(self.room, self.rival), ["bran"])

    def test_todo_el_contorno_de_cada_grande_sin_entrar_en_su_base(self):
        mesa = new_table(CAT)
        mesa["scene"].update(cols=8, rows=8)
        chico, grande = mesa["actors"]
        for ancho in (1, 2, 3, 4):
            grande.update(x=2, y=2, size=ancho)
            interior = range(2, 2 + ancho)
            exterior = range(1, 3 + ancho)
            for x in range(8):
                for y in range(8):
                    with self.subTest(ancho=ancho, x=x, y=y):
                        if x in interior and y in interior:
                            with self.assertRaises(TableError):
                                fits(mesa, chico["id"], x, y, .5, False, duel=True)
                            continue
                        chico.update(x=x, y=y)
                        contacto = x in exterior and y in exterior
                        self.assertEqual(bool(duelists(mesa, chico)), contacto)
                        self.assertEqual(bool(duelists(mesa, grande)), contacto)

    def test_varios_contactos_de_base_grande_y_ninguno_a_traves_de_puertas(self):
        self.abrir("ogro")
        self.rival.update(size=2, x=1, y=1)
        self.bran.update(x=3, y=3)
        otro = dict(self.bran, id="puesto2", x=0, y=1)
        self.room["actors"].append(otro)
        self.assertEqual(gap(self.bran, self.rival), 1)
        self.assertEqual(duelists(self.room, self.rival), ["bran", "puesto2"])
        puerta = dict(kind="door", axis="v", x=1, y=1, open=False)
        self.room["scene"]["edges"].append(puerta)
        self.assertEqual(duelists(self.room, self.rival), ["bran"])
        puerta["open"] = True
        self.assertEqual(duelists(self.room, otro), [self.rival["id"]])
        self.bran.update(x=5)
        self.assertEqual(duelists(self.room, self.rival), ["puesto2"])
        self.rival.update(hidden=True)
        self.assertEqual(duelists(self.room, otro), [])
        self.rival.update(hidden=False, hp=0)
        self.assertEqual(duelists(self.room, otro), [])

    def test_mandoble_en_duelo_no_explota_pero_furia_si(self):
        self.abrir("ogro")
        ogro = self.rival["id"]
        self.c["dados"] = [4, 0, 0]
        self.s.update(furyBoard=[None, "spent", "spent"], fury=1)
        self.hacer("loadout", actor="bran", loadout=1, die=2)
        self.marcar(0, ogro)
        self.rojo(0, ogro)
        arma = dict(actor="bran", gear="greatsword", target=ogro,
                    sockets=["greatsword/0", "greatsword/1"], faces=[8, 8])
        self.ilegal("attack", **arma)
        self.marcar(1, ogro)
        self.hacer("attack", **arma)
        self.assertEqual(self.room["attack"]["rogExtra"], [dict(type="fury", sides=4, slot=0)])
        self.extra(4)
        self.extra(2)
        self.assertEqual(self.fase(), "bran")
        self.assertEqual([d["value"] for d in self.c["ultimo"]["tirada"]], [8, 8, 4, 2])

    def test_remate_del_ogro_seis_dados_del_atacante_una_defensa(self):
        self.abrir("ogro")
        ogro = self.rival["id"]
        self.rival["hp"] = 3
        self.c["dados"] = [8, 4, 4]
        self.s.update(furyBoard=[None]*3, fury=3)
        self.hacer("loadout", actor="bran", loadout=1, die=2)
        for i in range(2):
            self.marcar(i, ogro)
        for i in range(3):
            self.rojo(i, ogro)
        self.hacer("attack", actor="bran", gear="greatsword", target=ogro,
                   sockets=["greatsword/0", "greatsword/1"], faces=[5, 2])
        for cara in (8, 3, 3, 7):
            self.assertNotIn("autoGuard", sistemas_mesa.view(self.room, True)["attack"])
            self.extra(cara)
        self.assertTrue(sistemas_mesa.view(self.room, True)["attack"]["autoGuard"])
        self.hacer("guard", actor=ogro, anchor=self.room["attack"]["rolls"][0], sides=4, faces=[4])
        g, = self.c["golpes"]
        self.assertEqual((g["base"], g["furia"], g["presion"], g["defensa"]), (9, 21, 37, 4))
        self.assertEqual(g["acciones"], [5, 4])
        self.assertEqual(g["base"] + sum(d["value"] for d in g["tirada"]), g["presion"])
        self.assertTrue(g["tirada"][-1]["roja"])
        self.assertEqual(g["tirada"][-1]["label"], "Crítico")
        self.assertEqual(g["perdida"], 3)
        self.assertEqual(g["vida"], 0)
        self.assertFalse(self.c["corazones"])
        self.assertEqual(self.fase(), "victoria")

    def pocion(self, action, **args):
        self.hacer("rog.heal" if action=="roll" else "rog.potion", actor="bran", action=action,
                   round=self.room["round"], potionRev=self.s.get("potionRev", 0), **args)

    def beber(self):
        self.abrir("ogro")
        self.hacer("pass")
        self.enemigo([8, 8], False)
        self.aceptar()
        self.assertEqual(self.bran["hp"], 6)
        self.assertEqual(self.avanzar(), "bran")
        self.pocion("place", slot="inv0")
        self.pocion("pay", index=2, payment=self.room["pool"][2]["rollId"])
        self.ilegal("cantera.descartar", anchor=None)
        self.pocion("roll", result=None, faces=[1])
        return self.s["potion"]["result"]

    def test_descarte_conserva_tirada_y_cura_hasta_rectificar(self):
        tiro = self.beber()
        self.ilegal("cantera.descartar", anchor="otro")
        self.hacer("cantera.descartar", anchor=tiro)
        self.ilegal("cantera.descartar", anchor=tiro)
        self.assertEqual(self.c["descarte"]["valor"], 1)
        self.assertEqual(self.bran["hp"], 7)
        self.pocion("roll", result=tiro, faces=[4])
        self.assertIsNone(self.c["descarte"])
        self.assertEqual(self.bran["hp"], 8)
        self.hacer("cantera.descartar", anchor=self.s["potion"]["result"])
        self.pocion("return", slot="inv0")
        self.assertIsNone(self.c["descarte"])
        self.assertEqual(self.bran["hp"], 6)
        self.assertEqual(self.room["pool"][2]["use"], "spent")

    def test_pasar_recoge_solo_un_frasco_usado_aunque_desaparezca_la_tirada(self):
        tiro = self.beber()
        self.hacer("pass")
        self.avanzar()
        self.assertEqual(self.c["descarte"]["id"], tiro)
        self.assertNotIn("potion", self.s)
        self.assertFalse(any(r["id"] == tiro for r in self.room["rolls"]))
        self.assertEqual(self.bran["hp"], 7)

    def test_defensa_automatica_y_victoria(self):
        self.abrir("ogro")
        self.rival["hp"] = 1
        self.marcar(0, self.rival["id"])
        self.hacha(self.rival["id"], 6)
        self.assertTrue(sistemas_mesa.view(self.room, True)["attack"]["autoGuard"])
        self.hacer("guard", actor=self.rival["id"], anchor=self.room["attack"]["rolls"][0], sides=4, faces=[4])
        self.assertEqual(self.fase(), "victoria")
        self.ilegal("pass")
        self.ilegal("cantera.avanzar", serie=self.c["serie"])

    def test_barrido_respeta_los_dados_de_ambos_blancos(self):
        self.abrir()
        self.enemigo([8, 1], True)
        self.aceptar()
        self.enemigo([1])
        self.aceptar()
        self.assertEqual(self.avanzar(), "bran")
        # Pasar por D2 permite rodear al lancero y atacar desde E2.
        self.hacer("move", actor="bran", x=3, y=1)
        self.hacer("move", actor="bran", x=4, y=1)
        self.hacer("loadout", actor="bran", loadout=1, die=2)
        self.assertEqual(self.bran["cd"], 6)
        uno, dos = [a["id"] for a in self.room["actors"][1:]]
        for i, rival in enumerate((uno, dos)):
            self.marcar(i, rival)
            self.rojo(i, rival)
        def pose(x):
            return {"x": x, "y": 2, "z": .19, "q": [0, 0, 0, 1]}
        self.hacer("attack", actor="bran", gear="greatsword", target=uno, faces=[1, 2],
                   sockets=["greatsword/0", "greatsword/1"], poses=[pose(2), pose(3)])
        self.assertEqual(self.room["attack"]["furySpent"], 2)
        self.assertEqual(self.room["attack"]["rogExtra"][1]["sobre"], dos)
        for i in range(2):
            hit = self.room["attack"]
            self.hacer("rog.extra", actor="bran", anchor=hit["rolls"][0],
                       rolled=len(hit["rolls"]), faces=[2], poses=[pose(i)])
        reparto = self.room["_barrido"]
        self.assertEqual(reparto["phase"], "reparto")
        libres = [k for k, d in reparto["dice"].items() if d["target"] is None]
        self.assertEqual(len(libres), 4)
        for k, rival in zip(libres, [uno, dos, uno, dos]):
            self.hacer("barrido.colocar", actor="bran", anchor=reparto["id"], roll=k, target=rival)
        self.assertEqual(self.fase(), "bran")
        self.assertEqual([a["hp"] for a in self.room["actors"][1:]], [3, 3])
        self.assertEqual(self.c["gastados"], 2)
        self.assertEqual([t["furia"] for t in self.c["ultimo"]["barrido"]], [2, 2])
        for g in self.c["golpes"][-2:]:
            self.assertEqual(g["base"], sum(g["acciones"]))
            self.assertEqual(g["base"] + sum(d["value"] for d in g["tirada"]), g["presion"])
        self.assertEqual(self.c["dados"], [0, 0, 0])
        self.assertNotIn("_barrido", self.room)

    def test_derrota_con_mano_vacia_y_sin_fusion_obligatoria(self):
        self.abrir("ogro")
        for _ in range(4):
            self.hacer("pass")
            self.enemigo([8, 8, 4], True)
            self.aceptar()
            if self.fase() == "derrota":
                break
            while self.fase() == "fusion":
                self.hacer("cantera.fusion", slot=self.c["dados"].index(min(self.c["dados"])))
            self.avanzar()
        self.assertEqual(self.fase(), "derrota")
        self.assertEqual(self.bran["hp"], 0)
        self.ilegal("pass")


if __name__ == "__main__":
    unittest.main()
