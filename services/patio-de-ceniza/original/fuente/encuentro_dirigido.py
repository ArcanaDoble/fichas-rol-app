"""Reglas de la mesa arbitrada. Cada criatura conserva su plantilla al entrar."""
import copy
import math
import re
import secrets

import coleccion_mesa
from bestiario_mesa import boss_inlay
from cartografia_mesa import (SCENE_OPS, TableError, blocked_edges, check_travel, checked_cell, checked_pose, duelists, edit_scene, effective_fog,
                              extent, fits_terrain, get_scene, integer, new_scene, pose_cell, project_scene, require, use_door, visible_actor, wall_cells)
from material_mesa import (captured_dice, checked_cast_key, checked_die_pose, change_material, change_treasure, covered, mounting, prepare_material,
                           visible_material, visible_treasure, weapon_dice)


COLS, ROWS = 6, 4
SIZES = (.5, 1, 2, 3, 4)
SIDES = (4, 6, 8, 10, 12, 20)
BRAN = {"id": "bran", "name": "Bran", "art": "/arte/bran.webp",
        "stats": {k: {"current": n, "max": n} for k, n in
                  (("vida", 8), ("cd", 7), ("movimiento", 2), ("iniciativa", 0), ("ofensiva", 0))},
        "equipment": [{"name": "Hacha de mano", "damage": "1d6 Físico", "range": "Cercano", "description": "", "traits": ""}],
        "abilities": [], "threat": ""}


def title(name):
    return name[:1].upper() + name[1:]


def stat(template, key, attr="current"):
    value = template.get("stats", {}).get(key, {})
    return int(value.get(attr, 0)) if isinstance(value, dict) else 0


def new_actor(template, x, y, size, hidden, number=1, hero=False):
    name = title(template["name"]) + (f" {number}" if number > 1 else "")
    return {"id": "bran" if hero else secrets.token_hex(8), "name": name, "art": template["art"],
            "kind": "hero" if hero else "enemy", "x": x, "y": y, "size": size, "hidden": hidden,
            "hp": stat(template, "vida"), "maxHp": stat(template, "vida", "max"), "cd": stat(template, "cd"),
            "steps": stat(template, "movimiento"), "initiative": stat(template, "iniciativa"),
            "offense": stat(template, "ofensiva"), "source": copy.deepcopy(template), "participating": True,
            "controlledBy": ["player"] if hero else []}


def reserve_position(cmd):
    point = cmd.get("position")
    if point is None:
        return None
    require(isinstance(point, dict) and all(type(point.get(k)) in (int, float) and 0 <= point[k] <= 1
                                             for k in ("x", "y")), "Deja el dado dentro del paño.")
    return {k: round(point[k], 4) for k in ("x", "y")}


def tray_location(x, y):
    require(all(type(v) in (int, float) and 0 <= v <= 1 for v in (x, y)),
            "Suelta el dado dentro de Gastados.")
    return {"trayX": round(x, 3), "trayY": round(y, 3)}


def store_loose_die(room, roll, cmd, gm, owner):
    require(gm or roll["actor"] == owner, "Ese dado pertenece a otra ficha.")
    require(not room["attack"] and all(d.get("rollId") != roll["id"] for d in action_dice(room)),
            "Ese dado todavía está comprometido.")
    x = cmd["trayX"]
    if x is None:
        require("pose" in cmd, "Deja el dado sobre la mesa.")
        roll.pop("trayX", None)
        roll.pop("trayY", None)
    else:
        roll.update(mounted=None, **tray_location(x, cmd.get("trayY", .5)))


def hero_pool():
    return [{"sides": s, "value": 0, "use": "ready", "target": None} for s in (8, 6, 4)]


def base_size(template):
    return {"ogro": 1, "trol": 1, "troll": 1, "cíclope": 2, "ciclope": 2}.get(template["name"].casefold().strip(), .5)


def new_table(catalog):
    room = {"actors": [new_actor(BRAN, 1, 2, .5, False, hero=True)], "round": 1, "active": "bran", "bases": True,
            "counters": {}, "pool": hero_pool(), "rolls": [], "attack": None, "note": "El Patio está dispuesto.",
            "scene": new_scene(), "log": []}
    duende = next((m for m in catalog if m["name"].casefold() == "duende"), None)
    if duende:
        room["actors"].append(new_actor(duende, 3, 1, base_size(duende), False))
        room["counters"][duende["id"]] = 1
    return room


def restore_action_dice(room):
    """Las primeras salas guardaban los tres resultados y sus piezas, sin el vínculo entre ambos."""
    bound = {d.get("rollId") for d in room["pool"]}
    for index, action in enumerate(room["pool"]):
        if not action.get("value") or action.get("rollId"):
            continue
        match = next(
            (
                r
                for r in reversed(room["rolls"])
                if r["actor"] == "bran"
                and r["label"] == "Acción"
                and r["sides"] == action["sides"]
                and r["value"] == action["value"]
                and r["id"] not in bound
            ),
            None,
        )
        if match is None:
            # Si el antiguo límite de historial ya expulsó la pieza, los dos puestos
            # reconstruyen la misma identidad aun antes de la siguiente escritura.
            match = {
                "id": f"accion-r{room['round']}-{index}",
                "actor": "bran",
                "name": "Bran",
                "label": "Acción",
                "sides": action["sides"],
                "value": action["value"],
                "critical": False,
                "hidden": False,
                "mounted": None,
            }
            room["rolls"].append(match)
        action["rollId"] = match["id"]
        bound.add(match["id"])


def find(room, key, gm=True):
    fog = () if gm else effective_fog(room)
    a = next((a for a in room["actors"] if a["id"] == key and (gm or visible_actor(a, fog))), None)
    require(a, "Esa ficha no está disponible en tu mesa.")
    return a


def fits(room, actor, x, y, size, hidden, duel=False):
    require(type(size) in (int, float) and size in SIZES, "Elige una peana entre media casilla y cuatro.")
    width = max(1, int(size))
    scene = get_scene(room)
    integer(x, 0, scene["cols"] - width)
    integer(y, 0, scene["rows"] - width)
    cells = extent({"x": x, "y": y, "size": size})
    fits_terrain(scene, cells)
    require(cells.isdisjoint(wall_cells(room)), "Un muro ocupa la losa.")
    # Un hueco deja ver la otra orilla. Sólo impide apoyar allí la peana.
    for zone in room.get("utiles", {}).get("areas", []):
        if zone.get("kind") == "void" and not zone.get("hidden"):
            require(cells.isdisjoint(map(tuple, zone["cells"])), "La peana necesita losas libres.")
    own = next((a for a in room["actors"] if a["id"] == actor), None)
    companion = None
    for other in room["actors"]:
        if other["id"] == actor or hidden != other["hidden"]:
            continue
        n = max(1, int(other["size"]))
        if (
            duel
            and companion is None
            and own
            and own["hp"]
            and other["hp"]
            and own["kind"] != other["kind"]
            and size == other["size"] == .5
            and x == other["x"]
            and y == other["y"]
        ):
            companion = other
            continue
        if not (x + width <= other["x"] or other["x"] + n <= x or y + width <= other["y"] or other["y"] + n <= y):
            require(not duel or (size < 1 and other["size"] < 1),
                    "Una base Grande ocupa toda su huella. Para el Duelo, acércate a una losa contigua.")
            raise TableError("La peana necesita casillas libres.")
    return companion


def dice_for(item):
    entries = re.findall(r"(\d*)\s*[dD](4|6|8|10|12|20)\b", item.get("damage", ""))
    return [int(s) for count, s in entries for _ in range(min(12, int(count or 1)))][:12]


def action_dice(room):
    yield from room["pool"]
    for other in room.get("playerPools", {}).values():
        yield from other


def make_roll(room, actor, sides, label, critical=False, capture=(None, None, None, None), private=False):
    value, pose, socket, cast = capture
    fog = effective_fog(room)
    behind_fog = pose and pose_cell(pose) in fog
    roll = {
        "id": secrets.token_hex(6),
        "actor": actor["id"],
        "name": actor["name"],
        "sides": sides,
        "value": value if value is not None else 1 + secrets.randbelow(sides),
        "label": label,
        "critical": critical,
        "hidden": bool(
            private or not get_scene(room)["published"] or behind_fog or not visible_actor(actor, fog)
        ),
        "mounted": None,
    }
    if pose:
        roll["pose"] = pose
    if cast:
        roll["castKey"] = cast
    if socket:
        roll["socket"] = socket
        room["rolls"] = [r for r in room["rolls"] if r.get("socket") != socket]
    active_ids = {d.get("rollId") for d in action_dice(room)}
    active_ids.update(r["id"] for r in room["rolls"] if "trayX" in r or r.get("pose", {}).get("sheet"))
    active_ids.update(room.get("_barrido", {}).get("dice", {}))
    if room["attack"]:
        active_ids.update(room["attack"]["rolls"] + room["attack"].get("guardRolls", []))
    same = [
        r
        for r in room["rolls"]
        if r["hidden"] == roll["hidden"] and not r.get("socket") and r["id"] not in active_ids
    ]
    if len(same) >= 36:
        room["rolls"].remove(same[0])
    room["rolls"].append(roll)
    return roll


def lend_die(room, a, pool, cmd, scene):
    key = cmd.get("specimen")
    match = re.fullmatch(r"(accion|arma|critico|mesa)/d([1-9][0-9]?)", key) if isinstance(key, str) else None
    match = match or coleccion_mesa.clave(key)
    require(a["kind"] == "hero" and match and int(match[2]) in SIDES, "Elige un dado del estuche para tu puesto.")
    sides = int(match[2])
    value = integer(cmd.get("value"), 1, sides)
    target = cmd.get("target", "reserve")
    require(target in ("spent", "reserve", "ready"), "Elige un lugar de la ficha.")
    pose = None
    if target == "spent":
        location = tray_location(cmd.get("x"), cmd.get("y", .5))
    elif target == "ready":
        pose = checked_die_pose(cmd.get("pose"), scene)
        location = {}
    else:
        point = reserve_position(cmd)
        require(point is not None, "Deja el dado sobre la reserva.")
        location = {"position": point}
    finish = {"arma": "steel", "critico": "critical", **{k: k for k in coleccion_mesa.PIEDRAS}}.get(match[1]) or {
        4: "rust", 6: "ivory", 8: "jade", 10: "amber", 12: "lapis", 20: "obsidian"
    }[sides]
    roll = make_roll(room, a, sides, "Reserva personal", capture=(value, pose, None, checked_cast_key(cmd)))
    roll.update(finish=finish, bankKey=key)
    pool.append(dict(sides=sides, value=value, use=target, target=None, rollId=roll["id"],
                     bankKey=key, finish=finish, placement=cmd.get("event"),
                     **({"prestado": True} if cmd.get("prestado") is True else {}), **location))


def play_handful(room, actor, pool, cmd, scene, gm):
    entries = cmd.get("dice")
    require(isinstance(entries, list) and 2 <= len(entries) <= 12, "Elige entre dos y doce dados.")
    cast = checked_cast_key(cmd)
    require(cast and type(cmd.get("placed")) is bool and cmd.get("round") == room["round"],
            "La ronda de este puñado ha cambiado.")
    fog = effective_fog(room)
    visible = {a["id"] for a in room["actors"] if visible_actor(a, fog)}
    rolls = {r["id"]: r for r in room["rolls"]}
    pooled = {d.get("rollId"): d for d in action_dice(room)}
    for entry in entries:
        require(isinstance(entry, dict), "Falta un dado del puñado.")
        if "roll" not in entry:
            lend_die(room, actor, pool, {**entry, "target": "ready", "event": cmd.get("event"), "castKey": cast}, scene)
            continue
        key = entry["roll"]
        roll = rolls.pop(key, None) if isinstance(key, str) else None
        die = pooled.get(key) if roll else None
        require(roll and (gm or roll["actor"] == actor["id"] and public_roll(roll, visible, fog)),
                "Ese dado ya no está disponible.")
        require(not room["attack"] and not roll.get("mounted") and "trayX" not in roll
                and (not die or die["use"] == "ready" and not die.get("talentCost"))
                and key not in room.get("_barrido", {}).get("dice", {}),
                "Ese dado está comprometido en otra acción.")
        require(roll.get("castKey") == entry.get("previousCast") and roll.get("pose") == entry.get("previousPose"),
                "Otro puesto ha movido ese dado.")
        value = integer(entry.get("value"), 1, roll["sides"])
        require(not cmd["placed"] or value == roll["value"], "Al apoyar el dado conserva su cara.")
        pose = checked_die_pose(entry.get("pose"), scene)
        roll.update(value=value, pose=pose, x=pose["x"]+.5, y=pose["y"]+.5, castKey=cast)
        if die:
            die["value"] = value


def release_marks(room, target=None):
    for die in action_dice(room):
        if die["use"] == "aim" and (not target or die["target"] == target):
            die.update(use="ready", target=None)


def next_round(room):
    room["round"] += 1
    loans = [d for d in room["pool"] if d.get("bankKey")]
    old = {d.get("rollId") for d in room["pool"] if not d.get("bankKey")}
    for pool in room.get("playerPools", {}).values():
        for die in pool:
            if die.get("bankKey"):
                continue
            old.add(die.pop("rollId",None))
            die.update(value=0,use="ready",target=None)
    room["rolls"] = [r for r in room["rolls"] if r["id"] not in old]
    room["pool"] = hero_pool() + loans
    room["active"] = next(
        (a["id"] for a in room["actors"] if a["hp"] and not a["hidden"] and a.get("participating", True)),
        None,
    )
    room["note"] = f"Comienza la ronda {room['round']}."


def public_roll(d, ids, fog):
    if d["hidden"] or d["actor"] not in ids:
        return False
    p = d.get("pose")
    if p:
        return pose_cell(p) not in fog
    return "x" not in d or (math.floor(d["x"]), math.floor(d["y"])) not in fog


def visible_strike(strike, ids, private_rolls):
    return (
        not strike.get("private")
        and {strike["from"], strike["to"]} <= ids
        and not private_rolls.intersection(strike["rolls"] + strike.get("guardRolls", []))
    )


def player_sees_strike(room, strike):
    fog = effective_fog(room)
    ids = {a["id"] for a in room["actors"] if visible_actor(a, fog)}
    private = {r["id"] for r in room["rolls"] if not public_roll(r, ids, fog)}
    return visible_strike(strike, ids, private)


def apply_contacts(room, cmd, gm):
    contacts = cmd.get("contacts", [])
    require(
        isinstance(contacts, list) and len(contacts) <= 12, "Una tirada admite hasta doce contactos físicos."
    )
    if not contacts:
        return
    scene = get_scene(room)
    fog = () if gm else effective_fog(room)
    ids = {a["id"] for a in room["actors"] if gm or visible_actor(a, fog)}
    fixed = {d.get("rollId") for d in action_dice(room) if d["use"] != "ready"}
    fixed.update(room.get("_barrido", {}).get("dice", {}))
    loose = {
        d["id"]: d
        for d in room["rolls"]
        if not d.get("mounted") and d["id"] not in fixed and (gm or public_roll(d, ids, fog))
    }
    seen = set()
    for contact in contacts:
        require(
            isinstance(contact, dict) and isinstance(contact.get("roll"), str),
            "Indica el dado que ha recibido el golpe.",
        )
        key = contact["roll"]
        require(key not in seen, "Cada dado del choque necesita una sola posición final.")
        seen.add(key)
        pose = checked_die_pose(contact.get("pose"), scene)
        if key in loose:
            loose[key].update(pose=pose, x=pose["x"] + 0.5, y=pose["y"] + 0.5)


def projection(room, gm, seat="bran", native_map=False):
    scene = get_scene(room)
    if not gm and (not scene["published"] or not any(a["id"] == seat for a in room["actors"])):
        waiting = {**new_scene(), "published": False, "name": "Mesa en preparación"}
        return {
            "actors": [],
            "round": None,
            "active": None,
            "pool": [],
            "rolls": [],
            "attack": None,
            "note": "El máster está preparando el escenario.",
            "cols": waiting["cols"],
            "rows": waiting["rows"],
            "scene": waiting,
            "material": None,
            "loot": {"gold": 0, "coins": []},
            "log": [],
        }
    restore_action_dice(room)
    for a in room["actors"]:
        a.setdefault("participating", True)
        a.setdefault("controlledBy", ["player"] if a["id"] == "bran" else [])
    fog = () if gm else effective_fog(room)
    visible = [a for a in room["actors"] if gm or visible_actor(a, fog)]
    ids = {a["id"] for a in visible}
    publicly_known = ("id", "name", "art", "kind", "x", "y", "size")
    actors = []
    edges = blocked_edges(get_scene(room), travel=True)
    for a in visible:
        if gm or a["id"] == seat:
            actors.append(dict(a, defeated=a["hp"] <= 0))
        else:
            actors.append({**{k: a[k] for k in publicly_known}, "defeated": a["hp"] <= 0})
        # El paisaje es visible en el canto sólo si la propia ficha es visible.
        # El puesto ajeno no recibe la plantilla, el rol ni la cifra de vida.
        if a["kind"] == "enemy" and a.get("boss", boss_inlay(a.get("source") or {})):
            actors[-1]["boss"] = True
        actors[-1]["duelos"] = [key for key in duelists(room, a, edges) if key in ids]
        if gm:
            actors[-1]["canUndoMove"] = a["id"] in room.get("lastMoves", {})
        else:
            if a.get("duel") in ids:
                actors[-1]["duel"] = a["duel"]
            else:
                actors[-1].pop("duel", None)
    sheet_loans = {d["rollId"] for d in room["pool"] if d.get("bankKey") and d["use"] in ("reserve", "spent")}
    rolls = [r for r in room["rolls"] if gm or public_roll(r, ids, fog) or seat == "bran" and r["id"] in sheet_loans]
    private_rolls = {r["id"] for r in room["rolls"]} - {r["id"] for r in rolls}
    pool = [
        {**d, "target": None, "use": "ready"} if d.get("target") and d["target"] not in ids else d
        for d in (room["pool"] if gm or seat == "bran" else room.get("playerPools", {}).get(seat, []))
    ]
    strike = room["attack"]
    if not gm and strike and not visible_strike(strike, ids, private_rolls):
        strike = None
    elif strike and "reactionDice" in strike and not (gm or seat == strike["to"]):
        # Los demás puestos ven la defensa total, no la identidad de dados de otra ficha.
        strike = {key: value for key, value in strike.items() if key != "reactionDice"}
    log = [
        {k: e[k] for k in ("id", "round", "text", "impact") if k in e}
        for e in room.get("log", [])
        if gm or e["public"] and set(e["actors"]) <= ids and not private_rolls.intersection(e.get("dice", []))
    ]
    note = room["note"]
    if not gm:
        if "noteActors" in room:
            safe = (
                room.get("notePublic", True)
                and set(room["noteActors"]) <= ids
                and not private_rolls.intersection(room.get("noteDice", []))
            )
        else:
            # Salas antiguas tenían texto libre sin referencias a sus peanas.
            named = {a["id"] for a in room["actors"] if a["name"].casefold() in note.casefold()}
            generic = note == "El Patio está dispuesto." or re.fullmatch(r"Comienza la ronda \d+\.", note)
            safe = bool(generic or named and named <= ids)
        if not safe:
            last = room.get("publicNote", {})
            safe_last = set(last.get("actors", [])) <= ids and not private_rolls.intersection(
                last.get("dice", [])
            )
            note = last.get("text", "El Patio está dispuesto.") if safe_last else "El Patio está dispuesto."
    return {
        "actors": actors,
        "round": room["round"],
        "active": room["active"] if room["active"] in ids else None,
        "pool": pool,
        "rolls": rolls,
        "discarded": [r["id"] for r in room.get("discarded", []) if gm or public_roll(r, ids, fog)],
        "attack": strike,
        "note": note,
        "cols": scene["cols"],
        "rows": scene["rows"],
        "scene": project_scene(room, gm, fog, native_map),
        "material": visible_material(room, fog) if gm or seat == "bran" else None,
        "loot": visible_treasure(room, fog, shared_only=not gm and seat != "bran"),
        "log": log[-40:],
        "coleccion": coleccion_mesa.proyectar(room, gm, seat),
    }


def _apply(room, cmd, gm, catalog, owner="bran"):
    op = cmd.get("op")
    gm_only = {
        "spawn",
        "visibility",
        "remove",
        "health",
        "edit",
        "turn",
        "round",
        "cancel",
        "ability",
        "control",
        "participate",
        "invite",
        "undoMove",
    } | SCENE_OPS
    require(gm or op not in gm_only, "Esta acción corresponde al máster.")
    scene = get_scene(room)
    restore_action_dice(room)
    if not gm:
        require(
            scene["published"] and "player" in find(room, owner).get("controlledBy", []),
            "El máster tiene el control de esta mesa.",
        )
    if op == "door":
        return use_door(room, cmd, gm, owner)
    if op in SCENE_OPS:
        return edit_scene(room, cmd)
    if op == "invite":
        require(cmd.get("rotate") is True, "Confirma que quieres emitir otra invitación.")
        return
    if op == "spawn":
        source = next((m for m in catalog if m["id"] == cmd.get("source")), None)
        require(source, "Elige una criatura del bestiario.")
        require(len(room["actors"]) < 64, "La mesa ya tiene 64 fichas.")
        x, y, size, hidden = cmd.get("x"), cmd.get("y"), cmd.get("size", base_size(source)), cmd.get("hidden") is True
        fits(room, None, x, y, size, hidden)
        n = room["counters"].get(source["id"], 0) + 1
        a = new_actor(source, x, y, size, hidden, n)
        if "boss" in cmd:
            require(type(cmd["boss"]) is bool, "Indica si el enemigo lleva el grabado de jefe.")
            a["boss"] = cmd["boss"]
        a["participating"] = cmd.get("participating", True)
        require(type(a["participating"]) is bool, "Indica si participa en combate.")
        room["counters"][source["id"]] = n
        room["actors"].append(a)
        return a["id"]
    if op == "round":
        require(not room["attack"], "Resuelve el golpe antes de avanzar la ronda.")
        next_round(room)
        return
    a = find(room, cmd.get("actor", owner), gm)
    require(gm or a["id"] == owner, "Esa ficha corresponde a otro puesto.")
    pool = room["pool"] if a["id"] == "bran" else room.get("playerPools", {}).get(a["id"], [])
    if op in ("lend", "handful"):
        # Quién presta lo decide el servidor, no el mensaje.
        coleccion_mesa.permiso(room, a, pool, cmd, gm)
        cmd = {**cmd, "prestado": gm, **({"dice": [{**e, "prestado": gm} if isinstance(e, dict) else e for e in cmd["dice"]]}
                                         if isinstance(cmd.get("dice"), list) else {})}
    if op == "regalar":
        require(gm, "Esta acción corresponde al máster.")
        return coleccion_mesa.regalar(room, a, cmd)
    if op == "loot":
        return change_treasure(room, cmd, gm, () if gm else effective_fog(room, owner),
                               shared_only=not gm and owner != "bran")
    if op in ("gear", "stone", "loadout"):
        if not gm and op in ("gear", "stone"):
            material = prepare_material(room)
            piece = (
                material["gear"].get(str(cmd.get("key")))
                if op == "gear"
                else material["stones"].get(str(cmd.get("index")))
            )
            require(not piece or not covered(piece, effective_fog(room)), "Esa pieza no está a la vista.")
        return change_material(room, a, cmd)
    if op == "control":
        enabled = cmd.get("enabled")
        require(a["kind"] == "hero" and type(enabled) is bool, "Elige un puesto de jugador.")
        a["controlledBy"] = ["player"] if enabled else []
    elif op == "participate":
        enabled = cmd.get("enabled")
        require(type(enabled) is bool, "Indica si participa en la ronda.")
        require(
            not room["attack"] or enabled or a["id"] not in (room["attack"]["from"], room["attack"]["to"]),
            "Termina el golpe de esta ficha.",
        )
        a["participating"] = enabled
        if not enabled and room["active"] == a["id"]:
            room["active"] = next(
                (
                    t["id"]
                    for t in room["actors"]
                    if t["hp"] and t.get("participating", True) and not t["hidden"]
                ),
                None,
            )
    elif op in ("move", "undoMove"):
        require(
            gm or (a["hp"] > 0 and room["active"] == a["id"] and not room["attack"]),
            "Espera al turno de tu ficha.",
        )
        history = room.setdefault("lastMoves", {})
        previous = {"x": a["x"], "y": a["y"], "duel": a.get("duel")}
        if op == "undoMove":
            require(a["id"] in history, "Esta peana no tiene un desplazamiento que deshacer.")
            destination = history[a["id"]]
            allow_duel = bool(destination.get("duel"))
        else:
            destination = cmd
            allow_duel = cmd.get("duel") is True
        x, y = checked_cell(scene, destination.get("x"), destination.get("y"))
        if not gm:
            fog = effective_fog(room, surface=True)
            require(any(p not in fog for p in extent(dict(a, x=x, y=y))), "Esa losa está cubierta.")
        companion = fits(room, a["id"], x, y, a["size"], a["hidden"], duel=allow_duel)
        if op == "undoMove" and companion:
            require(
                companion["id"] == destination["duel"],
                "Otra peana ocupa ya la losa a la que intentas volver.",
            )
        if op != "undoMove" and (not gm or cmd.get("relocate") is not True):
            check_travel(
                scene, a, x, y, (t for t in room["actors"] if t is not companion and t["id"] != a.get("duel")),
                room=room,
            )
        if a.get("duel"):
            former = find(room, a["duel"])
            former.pop("duel", None)
            a.pop("duel", None)
        if companion:
            companion["duel"] = a["id"]
            a["duel"] = companion["id"]
        a.update(x=x, y=y)
        if op == "undoMove":
            del history[a["id"]]
        elif previous != {"x": x, "y": y, "duel": a.get("duel")}:
            history[a["id"]] = previous
    elif op == "visibility":
        require(a["kind"] != "hero", "Bran pertenece a la mesa del jugador.")
        require(
            not room["attack"] or a["id"] not in (room["attack"]["from"], room["attack"]["to"]),
            "Termina el golpe de esta ficha.",
        )
        fits(room, a["id"], a["x"], a["y"], a["size"], not a["hidden"], duel=bool(a.get("duel")))
        a["hidden"] = not a["hidden"]
        if a["hidden"]:
            if a.get("duel"):
                find(room, a.pop("duel")).pop("duel", None)
            release_marks(room, a["id"])
            if room["active"] == a["id"]:
                room["active"] = "bran"
    elif op == "remove":
        require(a["kind"] == "enemy", "Bran pertenece a la mesa del jugador.")
        require(
            not room["attack"] or a["id"] not in (room["attack"]["from"], room["attack"]["to"]),
            "Termina el golpe de esta ficha.",
        )
        if a.get("duel"):
            find(room, a["duel"]).pop("duel", None)
        room["actors"].remove(a)
        room.get("lastMoves", {}).pop(a["id"], None)
        release_marks(room, a["id"])
        if room["active"] == a["id"]:
            room["active"] = "bran"
    elif op == "health":
        a["hp"] = max(0, min(a["maxHp"], a["hp"] + integer(cmd.get("delta"), -99, 99)))
    elif op == "edit":
        name = cmd.get("name")
        require(
            isinstance(name, str) and 0 < len(name.strip()) <= 44, "Escribe un nombre de hasta 44 caracteres."
        )
        size = cmd.get("size")
        fits(room, a["id"], a["x"], a["y"], size, a["hidden"], duel=bool(a.get("duel")))
        values = {
            k: integer(cmd.get(k), 1 if k in ("maxHp", "cd") else 0, 99)
            for k in ("maxHp", "cd", "steps", "offense", "initiative")
        }
        if "blocksVision" in cmd:
            require(type(cmd["blocksVision"]) is bool, "Indica si la peana corta la visión.")
            a["blocksVision"] = cmd["blocksVision"]
        a.update(values, name=name.strip(), size=size)
        a["hp"] = min(a["hp"], a["maxHp"])
    elif op in ("turn", "pass"):
        require(not room["attack"], "Resuelve el golpe antes de ceder el turno.")
        order = [
            t["id"]
            for t in room["actors"]
            if not t["hidden"] and t["hp"] > 0 and t.get("participating", True)
        ]
        if op == "turn":
            require(a["id"] in order, "Revela o recupera la ficha antes de darle el turno.")
            room["active"] = a["id"]
        else:
            require(gm or room["active"] == owner, "Ahora actúa otra ficha.")
            if room["active"] not in order:
                room["active"] = order[0] if order else None
            elif order.index(room["active"]) == len(order) - 1:
                next_round(room)
            else:
                room["active"] = order[order.index(room["active"]) + 1]
        release_marks(room)
    elif op == "recall":
        roll = next((r for r in room["rolls"] if r["id"] == cmd.get("roll") and r["actor"] == a["id"]), None)
        require(roll and not room["attack"], "Ese dado ya no está disponible para descartar.")
        loan = next((d for d in pool if d.get("bankKey") and d.get("rollId") == roll["id"]), None)
        free = roll["label"] in ("Tirada libre", "Crítico") and not roll.get("socket") and not roll.get("mounted")
        require(loan or free, "Ese dado pertenece a la ficha o al equipo.")
        require(gm or not roll["hidden"] or loan, "Ese dado no está a la vista.")
        if loan:
            pool.remove(loan)
        room["rolls"].remove(roll)
        room["discarded"] = (room.get("discarded", []) + [roll])[-24:]
    elif op == "lend":
        lend_die(room, a, pool, cmd, scene)
    elif op == "handful":
        play_handful(room, a, pool, cmd, scene, gm)
    elif op == "actionDie":
        die = pool[integer(cmd.get("index"), 0, len(pool)-1)]
        require(a["kind"] == "hero" and not die.get("talentCost") and not room["attack"],
                "Termina el golpe antes de volver a lanzar ese dado.")
        require(cmd.get("round") == room["round"] and cmd.get("roll") == die.get("rollId")
                and cmd.get("fromUse") == die["use"], "Ese dado ha cambiado de sitio o de ronda.")
        cap, = captured_dice(room, cmd, [die["sides"]])
        require(not cap[2], "El dado pertenece a la ficha.")
        label = "Acción" if a["id"] == "bran" and not die.get("bankKey") else "Reserva personal"
        old = die.get("rollId")
        rolled = make_roll(room, a, die["sides"], label, capture=cap)
        if old:
            room["rolls"] = [r for r in room["rolls"] if r["id"] != old]
        if die.get("finish"):
            rolled["finish"] = die["finish"]
        if die.get("bankKey"):
            rolled["bankKey"] = die["bankKey"]
        for key in ("trayX", "trayY", "feltRest", "position", "placement"):
            die.pop(key, None)
        die.update(value=rolled["value"], rollId=rolled["id"], use="ready", target=None)
        room["note"] = f"{a['name']} · d{die['sides']} · {die['value']}."
    elif op == "pool":
        hand = [d for d in room["pool"] if not d.get("bankKey")]
        require(
            a["id"] == "bran" and a["hp"] and all(not d["value"] for d in hand),
            "Bran ya tiene su tirada de esta ronda.",
        )
        captures = captured_dice(room, cmd, [d["sides"] for d in hand])
        require(not any(c[2] for c in captures), "Los dados de acción pertenecen a la ficha de clase.")
        for d, cap in zip(hand, captures):
            die = make_roll(room, a, d["sides"], "Acción", capture=cap)
            for key in ("position", "placement", "feltRest"):
                d.pop(key, None)
            d.update(value=die["value"], rollId=die["id"])
        room["note"] = "Bran ha lanzado sus tres dados de acción."
    elif op == "feltrest":
        changes = cmd.get("changes")
        require(a["id"] == "bran" and isinstance(changes, list) and 0 < len(changes) <= 32,
                "Elige los dados que se han asentado en la reserva.")
        by_roll = {d.get("rollId"): d for d in pool if d["use"] == "reserve"}
        for change in changes:
            require(isinstance(change, dict), "Dado de reserva desconocido.")
            if "index" in change:
                index = integer(change["index"], 0, 2)
                die = pool[index] if index < len(pool) else None
                if (change.get("round") != room["round"] or not die or die.get("value")
                        or die.get("rollId") or die.get("bankKey") or die["use"] != "ready"):
                    continue
            else:
                require(isinstance(change.get("roll"), str), "Dado de reserva desconocido.")
                die = by_roll.get(change["roll"])
            if not die or change.get("placement") != die.get("placement") or change.get("previous") != die.get("feltRest"):
                continue
            rest = change.get("rest")
            point = reserve_position({"position": rest})
            require(point and all(type(rest.get(k)) in (int, float) and lo <= rest[k] <= hi
                                  for k, lo, hi in (("yaw", -6.29, 6.29), ("lift", 0, 2))),
                    "La pose del dado queda fuera de la reserva.")
            die["feltRest"] = dict(point, yaw=round(rest["yaw"], 4), lift=round(rest["lift"], 4))
            if rest.get("space") == "cloth":
                die["feltRest"]["space"] = "cloth"
                if "w" in rest or "h" in rest:
                    require(all(type(rest.get(k)) in (int, float) and 0 < rest[k] <= 100 for k in ("w", "h")),
                            "Las medidas del paño no son válidas.")
                    die["feltRest"].update(w=round(rest["w"], 4), h=round(rest["h"], 4))
    elif op == "tray":
        require(a["kind"] == "hero" and not room["attack"], "Termina el golpe antes de ajustar la bandeja.")
        die = next((d for d in pool if d.get("rollId") == cmd.get("roll") and d.get("value")), None)
        require(die and die.get("rollId") and not die.get("talentCost"), "Ese dado ya no pertenece a la ronda.")
        target = cmd.get("target")
        require(die["use"] == cmd.get("fromUse"), "El dado ha cambiado de sitio.")
        if target == "spent":
            die.update(use="spent", target=None, **tray_location(cmd.get("x"), cmd.get("y", .5)))
        else:
            require(target in ("ready", "reserve") and die["use"] == "spent", "Coge el dado de Gastados.")
            if target == "ready":
                roll = next(r for r in room["rolls"] if r["id"] == die["rollId"])
                roll["pose"] = checked_die_pose(cmd.get("pose"), scene)
            die.update(use=target, target=None, position=reserve_position(cmd) if target == "reserve" else None,
                       placement=cmd.get("event"))
            die.pop("feltRest", None)
            die.pop("trayX", None)
            die.pop("trayY", None)
    elif op == "assign":
        die = pool[integer(cmd.get("index"), 0, len(pool)-1)]
        if "roll" in cmd and cmd["roll"] is None and cmd.get("target") == "reserve":
            require(a["id"] == "bran" and cmd.get("round") == room["round"] and not die["value"]
                    and not die.get("rollId") and not die.get("bankKey") and die["use"] == "ready"
                    and not room["attack"], "Ese dado ya no está pendiente de jugar.")
            point = reserve_position(cmd)
            require(point is not None, "Deja el dado dentro del paño.")
            die.update(position=point, placement=cmd.get("event"))
            die.pop("feltRest", None)
            return
        require(
            a["kind"] == "hero" and die["value"] and die["use"] != "spent", "Ese dado ya no está disponible."
        )
        if "roll" in cmd:
            require(die.get("rollId") == cmd["roll"], "Ese dado ya no pertenece a la ronda.")
        destination = cmd.get("target")
        strike = room["attack"]
        if "pose" in cmd:
            pose = checked_die_pose(cmd["pose"], scene)
            phys = next((r for r in room["rolls"] if r["id"] == die.get("rollId")), None)
            if phys:
                phys["pose"] = pose
        if strike:
            if not gm:
                require(player_sees_strike(room, strike), "No hay un golpe visible sobre tu ficha.")
            require(strike["to"] == a["id"] and destination == a["id"], "Pon el dado de defensa sobre tu peana.")
            die.update(use="spent", target=None)
            strike["guard"] += die["value"]
            # La tirada original queda intacta. Sólo el golpe recuerda qué caras
            # conservar para reaccionar, incluso al entrar de nuevo en la mesa.
            if room.get("roguelite") and die.get("rollId"):
                left = min(die["value"], strike["guard"] - strike["pressure"])
                if left > 0:
                    strike.setdefault("reactionDice", []).append({"id": die["rollId"], "value": left})
        elif destination in ("reserve", "ready"):
            die.pop("feltRest", None)
            die["placement"] = cmd.get("event")
            die.update(use=destination, target=None, position=reserve_position(cmd) if destination == "reserve" else None)
        else:
            target = find(room, destination, gm)
            require(
                room["active"] == a["id"] and target["kind"] == "enemy" and target["hp"] and a["hp"],
                "Espera al turno de Bran y elige un rival en pie.",
            )
            die.update(use="aim", target=target["id"])
    elif op == "ability":
        require(not a["hidden"] and a["hp"] > 0, "Revela la ficha antes de anunciar su habilidad.")
        abilities = a["source"].get("abilities") or []
        ability = abilities[integer(cmd.get("index"), 0, len(abilities) - 1)]
        room["note"] = f"{a['name']} usa {ability['name']}."
    elif op == "putdie":
        fog = () if gm else effective_fog(room)
        ids = {t["id"] for t in room["actors"] if gm or visible_actor(t, fog)}
        die = next(
            (d for d in room["rolls"] if d["id"] == cmd.get("roll") and (gm or public_roll(d, ids, fog))),
            None,
        )
        require(die, "Ese dado ya no está en el Patio.")
        if "trayX" in cmd:
            store_loose_die(room, die, cmd, gm, owner)
        if "pose" in cmd:
            pose = checked_die_pose(cmd["pose"], scene)
            die.update(pose=pose, x=pose["x"] + 0.5, y=pose["y"] + 0.5)
        elif "x" in cmd or "y" in cmd:
            x, y = cmd.get("x"), cmd.get("y")
            require(
                type(x) in (int, float)
                and type(y) in (int, float)
                and 0 <= x < scene["cols"]
                and 0 <= y < scene["rows"],
                "Deja el dado en el mapa.",
            )
            die.update(x=round(x, 3), y=round(y, 3))
            if die.get("pose"):
                die["pose"].update(x=x - 0.5, y=y - 0.5)
        if "socket" in cmd:
            seat = cmd["socket"]
            if seat is not None:
                require(
                    die["actor"] == "bran" and mounting(seat) == die["sides"],
                    "Ese dado no encaja en la tablilla.",
                )
                require(
                    not any(r["id"] != die["id"] and r.get("mounted") == seat for r in room["rolls"]),
                    "Ese encaje ya tiene un dado.",
                )
            die["mounted"] = seat
    elif op == "free":
        sides = cmd.get("sides")
        require(type(sides) is int and sides in SIDES, "Ese dado no pertenece al estuche.")
        crit = cmd.get("critical") is True
        require(not crit or sides in (4, 6, 8), "Elige un d4, d6 o d8 de Crítico.")
        caps = captured_dice(room, cmd, [sides])
        require(not any(cap[2] for cap in caps) or a["id"] == "bran", "Esos encajes pertenecen a Bran.")
        placed = cmd.get("placed", False)
        require(
            type(placed) is bool and (not placed or not crit and caps[0][2] and caps[0][0] is not None),
            "Para sacar una pieza del equipo indica su dado y la cara que ya mostraba.",
        )
        if placed:
            key = caps[0][2].split("/")[0]
            piece = prepare_material(room)["gear"][key]
            require(
                cmd.get("gear") == key
                and piece["slot"] != "absent"
                and (gm or not covered(piece, effective_fog(room))),
                "Indica la tablilla de la que sacas el dado.",
            )
        label = "Dado de equipo" if placed else "Crítico" if crit else "Tirada libre"
        rolled = make_roll(room, a, sides, label, crit, caps[0])
        if "trayX" in cmd:
            store_loose_die(room, rolled, cmd, gm, owner)
    elif op == "attack":
        require(
            not room["attack"] and a["hp"] and not a["hidden"],
            "El golpe necesita una ficha revelada y en pie, y la mesa libre.",
        )
        target = find(room, cmd.get("target"), gm)
        require(not target["hidden"], "Revela la ficha antes de atacarla.")
        require(target["id"] != a["id"] and target["hp"], "Elige otra ficha en pie.")
        from hechizos_mesa import vision_humo
        require(vision_humo(room,a,target),"El objetivo queda al otro lado de la Niebla arcana.")
        require(gm or (room["active"] == a["id"] and target["kind"] == "enemy"), "Espera al turno de Bran.")
        if a["id"] == "bran" and cmd.get("gear"):
            sides, name = weapon_dice(room, cmd["gear"])
            if not gm:
                gap = min(max(abs(x - u), abs(y - v)) for x, y in extent(a) for u, v in extent(target))
                require(gap <= 1, "El rival está fuera del alcance de tu arma.")
        else:
            gear = a["source"].get("equipment", []) + a["source"].get("abilities", [])
            item = gear[integer(cmd.get("item"), 0, len(gear) - 1)]
            sides, name = dice_for(item), item["name"]
        require(sides, "Esta regla se arbitra con una tirada libre.")
        captures = captured_dice(room, cmd, sides)
        require(not any(cap[2] for cap in captures) or a["id"] == "bran", "Esos encajes pertenecen a Bran.")
        base = a["offense"]
        if a["kind"] == "hero":
            marked = [d for d in pool if d["use"] == "aim" and d["target"] == target["id"]]
            cost = 2 if cmd.get("gear") == "greatsword" else 1
            require(len(marked) >= cost, "Pon los dados de acción necesarios de Bran sobre el rival.")
            base = sum(d["value"] for d in marked)
            for d in marked:
                d.update(use="spent", target=None)
        fog = effective_fog(room)
        private = not visible_actor(a, fog) or not visible_actor(target, fog)
        dice = [make_roll(room, a, s, name, capture=cap, private=private) for s, cap in zip(sides, captures)]
        private = private or any(d["hidden"] for d in dice)
        room["attack"] = {
            "from": a["id"],
            "to": target["id"],
            "weapon": name,
            "base": base,
            "rollingSeat": "master" if gm else owner,
            "private": private,
            "rolls": [r["id"] for r in dice],
            "pressure": base + sum(r["value"] for r in dice),
            "guard": 0,
            "enemyGuard": False,
        }
        if room.get("cantera") and a["kind"] == "hero":
            # La suma se paga una sola vez. El cuaderno conserva las caras
            # aun después de recoger los dados y renovar la mano.
            room["attack"]["acciones"] = [d["value"] for d in marked if not d.get("talentCost")]
        room["note"] = f"{a['name']} ataca a {target['name']} con {name}."
    elif op in ("guard", "resolve", "cancel"):
        strike = room["attack"]
        require(strike, "Ahora mismo no hay ningún golpe pendiente.")
        target = find(room, strike["to"], gm)
        if "anchor" in cmd:
            require(cmd["anchor"] == strike["rolls"][0] and cmd.get("actor") == target["id"],
                    "Esa respuesta pertenecía a otro golpe.")
        if not gm:
            require(player_sees_strike(room, strike), "No hay un golpe público pendiente.")
        require(gm or target["id"] == owner, "La defensa corresponde al dueño de la ficha.")
        if op == "guard":
            require(
                gm and target["kind"] == "enemy" and not strike["enemyGuard"],
                "Esa defensa ya se ha usado o corresponde al jugador.",
            )
            sides = cmd.get("sides")
            require(type(sides) is int and sides in SIDES, "Elige el dado de defensa.")
            capture = captured_dice(room, cmd, [sides])[0]
            require(not capture[2], "Usa un dado de defensa del enemigo.")
            guard = make_roll(
                room, target, sides, "Defensa", capture=capture, private=strike.get("private", False)
            )
            strike["guard"] += guard["value"]
            strike["guardRolls"] = [guard["id"]]
            strike["private"] = strike.get("private", False) or guard["hidden"]
            strike["enemyGuard"] = True
        elif op == "resolve":
            from hechizos_mesa import bono_cd
            divisor = max(1, target["cd"]+bono_cd(room,target["id"]))
            net = max(0, strike["pressure"] - strike["guard"])
            damage = min(target["hp"], net // divisor)
            target["hp"] -= damage
            room["note"] = (
                f"{target['name']} pierde {damage} de vida."
                if damage
                else f"{target['name']} encaja el golpe sin perder vida."
            )
            room["attack"] = None
        else:
            room.update(attack=None, note="El máster retira el golpe pendiente.")
    else:
        raise TableError("Esa acción no está disponible.")


def apply(room, cmd, gm, catalog, seat="bran"):
    """Una sola operación confirmada, con referencias para poder ocultar sus consecuencias."""
    op = cmd.get("op")
    previous_strike = room["attack"]
    previous_note = room["note"]
    chosen = _apply(room, cmd, gm, catalog, seat)
    if "contacts" in cmd:
        require(op in ("pool", "actionDie", "free", "attack", "guard"), "Los contactos físicos pertenecen a una tirada.")
        apply_contacts(room, cmd, gm)
    scene = get_scene(room)
    involved = [cmd.get("actor", seat)]
    combat = room["attack"] or previous_strike
    if combat and op in ("attack", "guard", "resolve", "cancel", "assign"):
        involved = [combat["from"], combat["to"]]
    elif op == "assign" and cmd.get("target") not in ("reserve", "ready", "bran"):
        involved.append(cmd["target"])
    elif op == "spawn":
        involved = [chosen]
    elif op == "pass":
        involved = [room["active"]] if room["active"] else []
    elif op == "round":
        involved = []
    actors = {a["id"]: a for a in room["actors"]}
    name = actors[involved[0]]["name"] if involved and involved[0] in actors else ""
    message = None
    if op in ("ability", "attack", "cancel", "resolve", "round", "pool", "actionDie") or room["note"] != previous_note:
        message = room["note"]
    elif op in ("turn", "pass") and name:
        message = f"Actúa {name}."
    elif op == "spawn":
        message = f"{name} entra en el patio."
    elif op in ("free", "guard") and not cmd.get("placed"):
        die = room["rolls"][-1]
        message = f"{die['name']} · {die['label']} · d{die['sides']}: {die['value']}."
    if message is None:
        return chosen
    fog = effective_fog(room)
    visible = {a["id"] for a in actors.values() if visible_actor(a, fog)}
    public = scene["published"] and set(involved) <= visible
    if combat and op in ("attack", "guard", "resolve", "cancel", "assign"):
        public = public and player_sees_strike(room, combat)
    if op in ("free", "guard", "actionDie"):
        public = public and public_roll(room["rolls"][-1], visible, fog)
    dice_ids = []
    if op in ("free", "guard", "actionDie"):
        dice_ids = [room["rolls"][-1]["id"]]
    elif combat and op in ("attack", "resolve", "cancel"):
        dice_ids = combat["rolls"] + combat.get("guardRolls", [])
    event = {
        "id": secrets.token_hex(6),
        "round": room["round"],
        "text": message,
        "actors": involved,
        "dice": dice_ids,
        "public": public,
    }
    log = room.setdefault("log", [])
    matching = [record for record in log if record["public"] == public]
    if len(matching) >= 80:
        log.remove(matching[0])
    log.append(event)
    if message == room["note"]:
        room["noteActors"] = involved
        room["noteDice"] = dice_ids
        room["notePublic"] = public
        if public:
            room["publicNote"] = {"text": message, "actors": involved, "dice": dice_ids}
    return chosen
