"""Barrido del Mandoble. Las adjudicaciones conservan el ID y la cara de cada cuerpo."""
import math

from cartografia_mesa import checked_pose, duelists, effective_fog, get_scene, pose_cell, require
from encuentro_dirigido import find, player_sees_strike, public_roll
from modo_roguelite import counter_weapons, ids_visible


def _dados(room):
    return {d["id"]: d for d in room["rolls"]}


def _puede_ver(room, estado, gm):
    if gm:
        return True
    ids = ids_visible(room, False)
    if not {estado["actor"], *estado["targets"]} <= ids or not player_sees_strike(room, room["attack"]):
        return False
    fog = effective_fog(room)
    dados = _dados(room)
    return all(k in dados and public_roll(dados[k], ids, fog) for k in estado["dice"])


def proyectar(room, gm, seat="bran"):
    estado = room.get("_barrido")
    if not estado or not room.get("attack") or not _puede_ver(room, estado, gm):
        return None
    dados = _dados(room)
    return {"id": estado["id"], "actor": estado["actor"], "targets": list(estado["targets"]),
            "phase": estado["phase"], "current": room["attack"]["to"] if estado["phase"] == "defensa" else None,
            "canPlace": (gm or seat == estado["actor"]) and estado["phase"] == "reparto",
            "dice": [{"id": k, "target": v["target"], "source": v["source"], "origin": v.get("origin"),
                      "value": dados[k]["value"], "sides": dados[k]["sides"]} for k, v in estado["dice"].items()]}


def antes(room, cmd, gm, seat="bran"):
    op = cmd.get("op")
    estado = room.get("_barrido")
    if estado and room.get("attack"):
        hit = room["attack"]
        if estado["phase"] != "defensa":
            require(op not in ("guard", "resolve", "rog.react", "assign"),
                    "Deja un resultado junto a cada rival antes de defender el Barrido.")
        if op == "putdie" and isinstance(cmd.get("roll"), str) and cmd["roll"] in estado["dice"]:
            require(False, "Lleva ese dado a una de las peanas declaradas.")
        if op == "free" and set(cmd.get("sockets") or []) & {"greatsword/0", "greatsword/1"}:
            require(False, "Los dados del Mandoble siguen en juego.")
        if op in ("remove", "move", "visibility", "participate", "size", "health") and cmd.get("actor") in estado["targets"] + [estado["actor"]]:
            require(False, "Termina el Barrido o retíralo antes de cambiar esas peanas.")
        if op == "rog.extra":
            return {"n": len(hit["rolls"]), "extra": dict(hit["rogExtra"][0]) if hit.get("rogExtra") else {}}
        return None
    if op != "attack" or cmd.get("gear") != "greatsword" or cmd.get("actor", seat) != "bran":
        return None
    pagos = [d for d in room["pool"] if d["use"] == "aim" and not d.get("talentCost")]
    destinos = list(dict.fromkeys(d["target"] for d in pagos))
    if len(destinos) <= 1:
        return None
    require(not room["attack"] and (gm or seat == "bran"), "El Mandoble pertenece a Bran.")
    require(len(destinos) == 2 and cmd.get("target") in destinos, "Declara como máximo dos rivales del Barrido.")
    require(all(d.get("rollId") and d.get("value", 0) > 0 for d in pagos), "Vuelve a echar los dados de acción.")
    actor = find(room, "bran", gm)
    require(not duelists(room, actor), "En Duelo, el Mandoble pierde Barrido. Coloca los dados sobre un solo rival.")
    for destino in destinos:
        rival = find(room, destino, gm)
        require(rival["kind"] == "enemy" and rival["hp"] > 0 and not rival["hidden"] and rival.get("participating", True),
                "Elige dos rivales revelados y en pie.")
        require(any(arma["id"] == "greatsword" for arma in counter_weapons(room,actor,rival)),
                "Cada rival del Barrido debe estar al alcance y a la vista del Mandoble empuñado.")
    # El resolvedor compartido gasta y suma estos mismos DA una sola vez.
    previo = {"declarados": [cmd["target"], next(t for t in destinos if t != cmd["target"])],
              "pagos": {d["rollId"]: d["target"] for d in pagos}}
    for d in pagos:
        d["target"] = cmd["target"]
    return previo


def _prox_defensa(room, estado, i):
    objetivo = estado["targets"][i]
    dados = _dados(room)
    piezas = [k for k, d in estado["dice"].items() if d["target"] == objetivo]
    base = sum(dados[k]["value"] for k in piezas if estado["dice"][k]["source"] == "accion")
    # Conservar un ancla real incluso cuando a esta peana sólo se le da un DA.
    armas = [k for k in piezas if estado["dice"][k]["source"] != "accion"]
    room["attack"] = {**estado["golpe"], "to": objetivo, "base": base, "rolls": armas or piezas,
                      "pressure": sum(dados[k]["value"] for k in piezas), "guard": 0, "enemyGuard": False,
                      "rogExtra": [], "rogMax": i == 0 and estado["golpe"].get("rogMax", False)}
    estado.update(phase="defensa", index=i)


def despues(room, cmd, gm, seat="bran", previo=None):
    op, hit = cmd.get("op"), room.get("attack")
    if previo and "declarados" in previo and hit:
        dados = {k: {"target": t, "source": "accion"} for k, t in previo["pagos"].items()}
        dados.update({k: {"target": None, "source": "arma"} for k in hit["rolls"]})
        room["_barrido"] = {"id": hit["rolls"][0], "actor": hit["from"], "targets": previo["declarados"],
                            "phase": "tirada" if hit.get("rogExtra") else "reparto", "dice": dados}
        return
    estado = room.get("_barrido")
    if not estado:
        return
    if op == "rog.extra" and hit and previo and "n" in previo:
        extra = previo["extra"]
        for k in hit["rolls"][previo["n"]:]:
            estado["dice"][k] = {"target": None, "source": "critico" if extra.get("type") == "critical" else "furia",
                                 "origin": extra.get("from")}
        estado["phase"] = "tirada" if hit.get("rogExtra") else "reparto"
    elif not hit:
        if op in ("resolve", "rog.react") and estado["phase"] == "defensa" and estado["index"] + 1 < len(estado["targets"]):
            _prox_defensa(room, estado, estado["index"] + 1)
        else:
            room.pop("_barrido", None)


def _arrimar(room, estado, dado, rival):
    """Buscar un apoyo libre en la corona, sin hundir la pieza en niebla u otra peana."""
    centro = (max(1, int(rival["size"])) - 1) / 2
    x, y = rival["x"] + centro, rival["y"] + centro
    mapa = get_scene(room)
    fog = effective_fog(room)
    dados = _dados(room)
    rivales = [a for a in room["actors"] if a.get("hp") and not a.get("hidden")]
    poses = [dados[k].get("pose") for k in estado["dice"] if k != dado["id"]]
    radio = max(.54, rival["size"] * .5 + .16)
    puestos = []
    for j in range(16):
        angulo = math.pi * (.5 + j/8)
        px = max(-.26, min(mapa["cols"]-.74, x + radio*math.cos(angulo)))
        py = max(-.26, min(mapa["rows"]-.74, y + radio*math.sin(angulo)))
        if pose_cell({"x":px, "y":py}) in fog:
            continue
        hueco = min([math.hypot(px-p["x"], py-p["y"])-.47 for p in poses if p] +
                    [math.hypot(px-a["x"]-(max(1,int(a["size"]))-1)/2, py-a["y"]-(max(1,int(a["size"]))-1)/2)
                     - .43*a["size"] for a in rivales] + [1])
        puestos.append((min(hueco,.22),-j,px,py))
    _, _, px, py = max(puestos) if puestos else (0,0,x,y)
    return round(px,4), round(py,4)


def aplicar(room, cmd, gm, seat="bran"):
    estado = room.get("_barrido")
    require(cmd.get("op") == "barrido.colocar" and estado and room.get("attack")
            and estado["id"] == cmd.get("anchor") and _puede_ver(room,estado,gm), "Ese Barrido ya no está en tu mesa.")
    require(gm or seat == estado["actor"], "Los dados de este ataque pertenecen a Bran.")
    require(estado["phase"] == "reparto", "Lanza primero los dados pendientes del ataque.")
    k = cmd.get("roll")
    require(isinstance(k,str) and k in estado["dice"], "Ese dado pertenece a otra tirada.")
    destino = cmd.get("target")
    require(destino is None or destino in estado["targets"], "Suelta el dado junto a uno de los dos rivales declarados.")
    dado = _dados(room)[k]
    # El gesto nunca cambia la cara física que dio origen al resultado.
    pose = dict(dado.get("pose") or {})
    if "pose" in cmd:
        gesto = checked_pose(cmd["pose"], get_scene(room))
        if not pose:
            pose = gesto.copy()
        if destino is None:
            require(pose_cell(gesto) not in effective_fog(room) or gm, "Deja el dado a la vista de los jugadores.")
            require(0 <= pose_cell(gesto)[0] < get_scene(room)["cols"] and 0 <= pose_cell(gesto)[1] < get_scene(room)["rows"],
                    "Elige una losa del mapa.")
            pose.update(x=gesto["x"], y=gesto["y"])
    require(pose, "Este dado necesita su posición física sobre la mesa.")
    if destino:
        rival = find(room, destino, gm)
        pose["x"], pose["y"] = _arrimar(room,estado,dado,rival)
    dado["pose"] = pose
    estado["dice"][k]["target"] = destino
    if all(v["target"] for v in estado["dice"].values()) and set(v["target"] for v in estado["dice"].values()) == set(estado["targets"]):
        estado["golpe"] = dict(room["attack"])
        _prox_defensa(room, estado, 0)

