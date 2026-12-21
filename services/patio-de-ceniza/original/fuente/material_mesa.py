"""Piezas de la ficha física de Bran. Identidad y encajes del prototipo de equipo."""

import re
import secrets

from cartografia_mesa import checked_pose, get_scene, integer, numeric, pose_cell, require


INITIAL = {
    "axe": "h00",
    "axe2": "absent",
    "shield": "h01",
    "greatsword": "h10",
    "armor": "body",
    "glove": "acc0",
    "potion": "inv0",
    "bandage": "inv1",
    "scroll": "inv2",
}
HANDS = {"h00", "h01", "h10", "h11"}
WEAPONS = {"axe": (6, 1, "Hacha de mano"), "axe2": (6, 1, "Hacha de mano"), "greatsword": (8, 2, "Mandoble")}
SEATS = {
    **{key: HANDS for key in (*WEAPONS, "shield")},
    "armor": {"body"},
    "glove": {"acc0", "acc1"},
    **{key: {"inv0", "inv1", "inv2"} for key in ("potion", "bandage", "scroll")},
}
SOCKETS = {"axe/0": 6, "axe2/0": 6, "greatsword/0": 8, "greatsword/1": 8, "potion/0": 4}


def prepare_material(room):
    hero = next(a for a in room["actors"] if a["id"] == "bran")
    material = room.setdefault(
        "material",
        {"gear": {key: {"slot": slot} for key, slot in INITIAL.items()}, "loadout": 0, "stones": {}},
    )
    stones = material["stones"]
    for i in range(hero["maxHp"]):
        stones.setdefault(str(i), {"slot": "life", "lifeIndex": i} if i < hero["hp"] else {"slot": "cup"})
    for k in list(stones):
        if int(k) >= hero["maxHp"]:
            del stones[k]
    live = [s for s in stones.values() if s["slot"] == "life"]
    occupied = set()
    misplaced = []
    for stone in live:
        seat = stone.get("lifeIndex")
        if type(seat) is int and 0 <= seat < hero["maxHp"] and seat not in occupied:
            occupied.add(seat)
        else:
            misplaced.append(stone)
    available = set(range(hero["maxHp"])) - occupied
    for stone in misplaced:
        seat = min(available)
        stone["lifeIndex"] = seat
        available.remove(seat)
    if len(live) > hero["hp"]:
        for s in reversed(live[hero["hp"] :]):
            s.clear()
            s["slot"] = "cup"
    elif len(live) < hero["hp"]:
        spare = sorted((s for s in stones.values() if s["slot"] != "life"), key=lambda s: s["slot"] != "cup")
        for s, seat in zip(spare[: hero["hp"] - len(live)], sorted(available)):
            s.clear()
            s.update(slot="life", lifeIndex=seat)
    return material


def piece_pose(raw, scene):
    if isinstance(raw, dict) and "q" in raw:
        return checked_pose(raw, scene)
    require(isinstance(raw, dict), "Indica dónde dejas la pieza.")
    return {
        "x": numeric(raw.get("x"), -64, scene["cols"] + 64),
        "y": numeric(raw.get("y"), -64, scene["rows"] + 64),
        "angle": numeric(raw.get("angle", 0), -10000, 10000),
    }


def covered(placement, fog):
    pose = placement.get("pose")
    return placement["slot"] is None and pose is not None and pose_cell(pose) in fog


def visible_material(room, fog):
    material = prepare_material(room)
    if not fog:
        return material
    result = {"loadout": material["loadout"]}
    for collection in ("gear", "stones"):
        result[collection] = {
            key: {"slot": None, "concealed": True} if covered(piece, fog) else piece
            for key, piece in material[collection].items()
        }
    return result


def treasure(room):
    return room.setdefault("loot", {"gold": 0, "coins": []})


def visible_treasure(room, fog, shared_only=False):
    loot = treasure(room)
    return {
        "gold": loot["gold"],
        "coins": [{"id": c["id"], "pose": c["pose"]} for c in loot["coins"]
                  if (not shared_only or c.get("shared")) and pose_cell(c["pose"]) not in fog],
    }


def change_treasure(room, cmd, gm, fog, *, shared_only=False):
    action = cmd.get("action")
    source = treasure(room)
    scene = get_scene(room)
    require(action in ("place", "withdraw", "move", "pocket"), "Elige una moneda o el fondo común.")
    require(cmd.get("kind", "oro") == "oro", "Elige una moneda de oro.")
    if shared_only:
        require(action == "pocket", "Solo puedes recoger oro entregado por el máster.")
    if action in ("place", "withdraw"):
        if action == "place":
            require(gm, "El máster coloca el botín del encuentro.")
        else:
            require(source["gold"] > 0, "El fondo común está vacío.")
        pose = checked_pose(cmd.get("pose"), scene)
        if action == "place":
            x, y = pose_cell(pose)
            require(
                0 <= x < scene["cols"] and 0 <= y < scene["rows"],
                "Deja la moneda dentro del mapa.",
            )
        key = cmd.get("id", secrets.token_hex(8))
        require(
            isinstance(key, str)
            and re.fullmatch(r"[A-Za-z0-9_-]{8,80}", key)
            and not any(c["id"] == key for c in source["coins"]),
            "La moneda necesita una identidad libre.",
        )
        if action == "withdraw":
            source["gold"] -= 1
        # La entrega directa del máster tiene el mismo destino que la del
        # cofre. Una moneda sacada de la bolsa conserva su control anterior.
        source["coins"].append({"id": key, "pose": pose, "shared": action == "place"})
    else:
        coin = next(
            (
                c
                for c in source["coins"]
                if c["id"] == cmd.get("id") and (not shared_only or c.get("shared"))
                and (gm or pose_cell(c["pose"]) not in fog)
            ),
            None,
        )
        require(coin, "La moneda no está a la vista en esta mesa.")
        if action == "move":
            coin["pose"] = checked_pose(cmd.get("pose"), scene)
        else:
            source["coins"].remove(coin)
            source["gold"] += 1


def equipment_defense(material):
    gear = material["gear"]
    return (6 if gear["armor"]["slot"] == "body" else 5) + int(
        gear["shield"]["slot"] in {"h" + str(material["loadout"]) + "0", "h" + str(material["loadout"]) + "1"}
    )


def change_material(room, actor, cmd):
    require(actor["id"] == "bran", "Esas piezas pertenecen a la ficha de Bran.")
    material = prepare_material(room)
    scene = get_scene(room)
    op = cmd["op"]
    if op == "loadout":
        material["loadout"] = integer(cmd.get("loadout"), 0, 1)
        actor["cd"] = equipment_defense(material)
    elif op == "gear":
        key, slot = cmd.get("key"), cmd.get("slot")
        require(isinstance(key, str) and key in INITIAL and "slot" in cmd, "Elige una tablilla de Bran.")
        if slot in ("table", None):
            material["gear"][key] = {"slot": None, "pose": piece_pose(cmd.get("pose"), scene)}
        else:
            require(
                isinstance(slot, str) and (slot in SEATS[key] or slot == "absent"),
                "La tablilla no encaja en ese hueco.",
            )
            if slot != "absent":
                for other, placement in material["gear"].items():
                    other_slot = placement["slot"]
                    if other == key or other_slot not in SEATS[other]:
                        continue
                    shares_hands = (
                        (key == "greatsword" or other == "greatsword")
                        and slot in HANDS
                        and other_slot in HANDS
                        and slot[:2] == other_slot[:2]
                    )
                    require(other_slot != slot and not shares_hands, "Ese hueco está ocupado.")
            material["gear"][key] = {"slot": slot}
        if key in ("shield", "armor"):
            actor["cd"] = equipment_defense(material)
    elif op == "stone":
        index = integer(cmd.get("index"), 0, actor["maxHp"] - 1)
        cur = material["stones"][str(index)]
        dest = cmd.get("slot")
        require(
            "slot" in cmd and dest in ("life", "cup", None, "table"),
            "Deja la loseta en la ficha, el cazo o la mesa.",
        )
        if dest == "life":
            others = {
                s["lifeIndex"]
                for k, s in material["stones"].items()
                if k != str(index) and s["slot"] == "life"
            }
            avail = sorted(set(range(actor["maxHp"])) - others)
            seat = integer(cmd.get("lifeIndex", cur.get("lifeIndex", avail[0])), 0, actor["maxHp"] - 1)
            require(seat not in others, "Ese hueco de vida está ocupado.")
            placement = {"slot": "life", "lifeIndex": seat}
        elif dest == "cup":
            placement = {"slot": "cup"}
        else:
            placement = {"slot": None, "pose": piece_pose(cmd.get("pose"), scene)}
        material["stones"][str(index)] = placement
        actor["hp"] = sum(s["slot"] == "life" for s in material["stones"].values())


def mounting(socket):
    require(isinstance(socket, str) and socket in SOCKETS, "Ese encaje no pertenece a una tablilla de Bran.")
    return SOCKETS[socket]


def weapon_dice(room, key):
    require(isinstance(key, str) and key in WEAPONS, "Elige un arma de las manos de Bran.")
    material = prepare_material(room)
    require(
        material["gear"][key]["slot"]
        in {"h" + str(material["loadout"]) + "0", "h" + str(material["loadout"]) + "1"},
        "El arma tiene que estar en las manos de Bran.",
    )
    sides, count, name = WEAPONS[key]
    return [sides] * count, name


def checked_die_pose(raw, scene):
    pose = checked_pose(raw, scene)
    if "chest" in raw:
        anchor = raw["chest"]
        require(isinstance(anchor, dict) and "sheet" not in raw, "Indica el apoyo dentro del estuche.")
        pose["chest"] = {k: numeric(anchor.get(k), 0, 1) for k in ("u", "v")}
    if "sheet" in raw:
        anchor = raw["sheet"]
        require(isinstance(anchor, dict), "Indica el apoyo del dado en la ficha.")
        height = numeric(anchor.get("height"), -1, 12)
        support = anchor.get("edge", anchor)
        require(isinstance(support, dict), "Indica el apoyo del dado en la ficha.")
        key = support.get("key")
        require(isinstance(key, str) and (key in INITIAL or key in ("frame", "drawer")
                or re.fullmatch(r"vida[0-9]{1,2}", key)), "Ese apoyo no pertenece a la ficha.")
        # La carta sostiene la base del dado aunque su centro rebase el canto.
        bounds = (0, 1) if key in ("frame", "drawer") else (-.75, 1.75)
        pose["sheet"] = {"key": key, "u": numeric(support.get("u"), *bounds),
                         "v": numeric(support.get("v"), *bounds), "height": height}
    return pose


def checked_cast_key(cmd):
    cast = cmd.get("castKey")
    require(cast is None or isinstance(cast, str) and re.fullmatch(r"[a-zA-Z0-9_-]{1,80}", cast),
            "Identificador de tirada no válido.")
    return cast


def captured_dice(room, cmd, sides):
    """La postura de mesa nunca sustituye ni altera un valor ya acordado."""
    n = len(sides)
    values = cmd.get("faces")
    if values is None:
        require("poses" not in cmd, "Falta la cara de los dados.")
        values = [None] * n
    else:
        require(
            isinstance(values, list) and len(values) == n, "La tirada no tiene el número de dados del arma."
        )
        values = [
            integer(10 if s == 10 and v == 0 and type(v) is int else v, 1, s) for v, s in zip(values, sides)
        ]
    poses = cmd.get("poses")
    if poses is None:
        poses = [None] * n
    else:
        require(isinstance(poses, list) and len(poses) == n, "Cada dado necesita su propia posición.")
        poses = [checked_die_pose(p, get_scene(room)) for p in poses]
    sockets = cmd.get("sockets")
    if sockets is None:
        sockets = [None] * n
    else:
        require(isinstance(sockets, list) and len(sockets) == n, "Comprueba los encajes de los dados.")
        used = set()
        for socket, s in zip(sockets, sides):
            if socket is None:
                continue
            require(mounting(socket) == s and socket not in used, "El dado no corresponde a ese encaje.")
            used.add(socket)
            if cmd.get("gear"):
                require(socket.split("/")[0] == cmd["gear"], "Ese dado pertenece a otra tablilla.")
    return list(zip(values, poses, sockets, [checked_cast_key(cmd)] * n))
