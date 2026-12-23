"""Durante el agarre sólo se transmite la postura. Las caras y los destinos se guardan en la sala."""
import math
import re
import threading
import time

from coleccion_mesa import PIEDRAS
from cartografia_mesa import checked_cell, checked_pose, effective_fog, get_scene, numeric, require, visible_actor, punto_de_vista
from encuentro_dirigido import public_roll


def checked_felt(command, state, stage):
    require(command.get("actor") == "bran" and command.get("stage") == stage
            and type(command.get("round")) is int and command["round"] == state["round"],
            "La reserva de esta ronda ya no está en la mesa.")
    key = command.get("key")
    require(isinstance(key, str) and re.fullmatch(r"[a-zA-Z0-9-]{1,48}", key), "Suelta desconocida.")
    dice, samples = command.get("dice"), command.get("frames")
    require(isinstance(dice, list) and 1 <= len(dice) <= 32 and isinstance(samples, list)
            and 1 <= len(samples) <= 16 and len(samples)*len(dice) <= 72, "Movimiento de reserva demasiado extenso.")
    seen = set()
    for entry in dice:
        require(isinstance(entry, list) and len(entry) == 2, "Dado desconocido.")
        i, roll = entry
        require(type(i) is int and 0 <= i < len(state["felt_rolls"]) and i not in seen
                and roll == state["felt_rolls"][i], "El dado ya no pertenece a la reserva.")
        seen.add(i)
    first, dropped = command.get("first"), command.get("dropped")
    require(type(first) is int and 0 <= first < 2**31 and type(dropped) is int and dropped in seen,
            "Secuencia de reserva desconocida.")
    w, h = (numeric(command.get(k), .001, 100) for k in ("w", "h"))
    for frame in samples:
        require(isinstance(frame, list) and len(frame) == len(dice), "Faltan dados en el paño.")
        for p in frame:
            require(isinstance(p, list) and len(p) == 7, "Postura desconocida.")
            numeric(p[0], -1, w+1)
            numeric(p[1], -1, h+1)
            numeric(p[2], -.1, 16)
            require(.95 < sum(numeric(n, -1.001, 1.001)**2 for n in p[3:]) < 1.05, "Giro desconocido.")
    return dict(kind="felt", actor="bran", key=key, stage=stage, round=state["round"], w=w, h=h,
                first=first, dropped=dropped, dice=dice, frames=samples, done=command.get("done") is True)


class Gestures:
    def __init__(self):
        self.frames = {}
        self.pings = {}
        self.lock = threading.Lock()

    def exchange(self, room_id, state, gm, command=None, seat="bran"):
        with punto_de_vista(state,seat):
            return self._exchange(room_id,state,gm,command,seat)

    @staticmethod
    def audience(state, actor=None, cell=None):
        """Congela el permiso de cada puesto al señalar o levantar una pieza."""
        allowed = {}
        if not get_scene(state)["published"]:
            return allowed
        for observer in state["actors"]:
            seat = observer["id"]
            if seat not in ("bran", "puesto2", "puesto3", "puesto4"):
                continue
            with punto_de_vista(state, seat):
                fog = effective_fog(state)
                if cell not in fog and (actor is None or visible_actor(actor, fog)):
                    allowed[seat] = fog
        return allowed

    def _exchange(self, room_id, state, gm, command,seat):
        now = time.monotonic()
        scene = get_scene(state)
        fog = effective_fog(state)
        public = {a["id"] for a in state["actors"] if scene["published"] and visible_actor(a, fog)}
        stage=scene.get("instance","")
        sender="master" if gm else seat
        if not gm and not any(a["id"]==seat for a in state["actors"]):
            return {"motion":None,"ping":None}
        with self.lock:
            for key in [k for k, entry in self.frames.items() if entry[0] < now-.95]:
                del self.frames[key]
            for key in [k for k, entry in self.pings.items() if entry[0] < now-2]:
                del self.pings[key]
            if command is not None:
                if command.get("kind") == "ping":
                    require(gm,"El máster puede señalar la losa al grupo.")
                    x,y=checked_cell(scene,command.get("x"),command.get("y"))
                    seats = self.audience(state, cell=(x,y))
                    if seats:
                        self.pings[room_id]=now,stage,{"id":str(time.monotonic_ns()),"x":x,"y":y},seats
                    return {"visible":bool(seats)}
                elif command.get("kind") == "release":
                    self.frames.pop((room_id, sender), None)
                elif command.get("kind") == "felt":
                    bran = next((a for a in state["actors"] if a["id"] == "bran"), None)
                    require(bran and (gm or seat == "bran" and seat in public and "player" in bran.get("controlledBy", [])),
                            "La reserva pertenece al puesto de Bran.")
                    self.frames[(room_id,sender)] = now, checked_felt(command,state,stage), {"bran": fog} if "bran" in public else {}, stage
                else:
                    actor = next((a for a in state["actors"] if a["id"] == command.get("actor")), None)
                    require(actor and (gm or actor["id"] == seat and seat in public and "player" in actor.get("controlledBy", ["player"])), "Esa pieza no está en tus manos.")
                    kind, poses = command.get("kind"), command.get("poses")
                    require(kind in ("dice","pawn","coin") and isinstance(poses,list) and 1 <= len(poses) <= (12 if kind=="dice" else 1), "Gesto desconocido.")
                    coin_cell = None
                    clean = []
                    for p in poses:
                        require(isinstance(p,dict), "Postura desconocida.")
                        result = checked_pose({**p,"q":[0,0,0,1]} if kind=="pawn" else p, scene)
                        if kind=="coin":
                            require(gm or seat=="bran", "Solo se puede recoger la moneda para el fondo común.")
                            coin=next((c for c in state.get("loot",{}).get("coins",[]) if c["id"]==p.get("id")),None)
                            require(coin,"La moneda ya no está en la mesa.")
                            pos=coin["pose"]
                            coin_cell = (math.floor(pos["x"]+.5),math.floor(pos["y"]+.5))
                            require(gm or coin_cell not in fog,"La moneda está cubierta.")
                            result["id"]=coin["id"]
                        if kind == "dice":
                            if "chest" in p:
                                anchor = p["chest"]
                                require(isinstance(anchor, dict), "Indica el apoyo dentro del estuche.")
                                result["chest"] = {k: numeric(anchor.get(k), 0, 1) for k in ("u", "v")}
                            require(type(p.get("sides")) is int and p["sides"] in (4,6,8,10,12,20), "Dado desconocido.")
                            require(p.get("finish") in ("ivory","jade","steel","rust","critical","amber","lapis","obsidian",*PIEDRAS), "Acabado desconocido.")
                            result.update(sides=p["sides"],finish=p["finish"],size=numeric(p.get("size"),.02,2))
                            if type(p.get("index")) is int and 0<=p["index"]<3:
                                result["index"]=p["index"]
                            for field in ("socket","id"):
                                if isinstance(p.get(field),str) and re.fullmatch(r"[A-Za-z0-9_/-]{1,44}",p[field]):
                                    result[field]=p[field]
                        clean.append(result)
                    gesture={"kind":kind,"actor":actor["id"],"poses":clean}
                    if kind=="dice" and "cast" in command:
                        cast=command["cast"]
                        require(isinstance(cast,str) and re.fullmatch(r"[a-zA-Z0-9_-]{1,80}",cast),"Tirada desconocida.")
                        gesture["cast"]=cast
                    if kind=="dice" and "sounds" in command:
                        sounds=command["sounds"]
                        require(isinstance(sounds,list) and len(sounds)<=6,"Demasiados contactos.")
                        hits=[]
                        for h in sounds:
                            materials=("dice","felt","stone","wood")
                            require(isinstance(h,dict) and h.get("kind") in materials+("rub",) and h.get("substrate") in materials,"Contacto desconocido.")
                            require(type(h.get("id")) is int and 0<=h["id"]<2**53,"Contacto desconocido.")
                            hits.append({"id":h["id"],"kind":h["kind"],"substrate":h["substrate"],"energy":numeric(h.get("energy"),0,3),
                                         "x":numeric(h.get("x"),-64,scene["cols"]+64),"y":numeric(h.get("y"),-64,scene["rows"]+64)})
                        gesture["sounds"]=hits
                    self.frames[(room_id,sender)] = now, gesture, self.audience(state,actor,coin_cell), stage
            mark=self.pings.get(room_id)
            ping=mark[2] if mark and mark[1]==stage and not gm and seat in mark[3] and scene["published"] and (mark[2]["x"],mark[2]["y"]) not in fog else None
            others=[]
            felt=None
            for (r,s),(when,gesture,shared,instance) in self.frames.items():
                if r!=room_id or s==sender or stage!=instance or not gm and (seat not in shared or gesture["actor"] not in public):
                    continue
                def uncovered(p):
                    cell = (math.floor(p["x"]+.5),math.floor(p["y"]+.5))
                    return cell not in fog and cell not in shared[seat]
                if gesture["kind"]=="felt":
                    if (gm or seat=="bran") and gesture["round"]==state.get("round") and all(
                            i < len(state["felt_rolls"]) and state["felt_rolls"][i]==roll for i,roll in gesture["dice"]):
                        felt={**gesture,"sender":s}
                    continue
                if gesture["kind"]=="coin":
                    coin=next((c for c in state.get("loot",{}).get("coins",[]) if c["id"]==gesture["poses"][0]["id"]),None)
                    if not coin or (not gm and (not uncovered(coin["pose"])
                                                or (seat!="bran" and not coin.get("shared")))):
                        continue
                data={**gesture,"sender":s}
                if not gm:
                    def visible_piece(p):
                        roll=state.get("rolls_by_id",{}).get(p.get("id")) if gesture["kind"]=="dice" else None
                        return uncovered(p) and (not roll or public_roll(roll,public,fog))
                    data.update(poses=[p for p in gesture["poses"] if visible_piece(p)],
                                sounds=[h for h in gesture.get("sounds",[]) if uncovered(h)])
                if data["poses"]:
                    others.append((when,data))
            motions=[m for _,m in sorted(others,key=lambda pair:pair[0],reverse=True)]
            return {"motion":motions[0] if motions else None,"motions":motions,"ping":ping,"felt":felt}
