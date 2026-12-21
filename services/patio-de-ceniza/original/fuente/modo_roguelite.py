"""Recorrido de Roguelite del Patio. Reglamento v0.2.42, §§ 2–5, 7 y 9.3."""
import unicodedata

import pocion_mesa
from cartografia_mesa import checked_cell, duelists, effective_fog, extent, gap, get_scene, integer, require, visible_actor
from material_mesa import captured_dice, prepare_material, treasure


TALENTOS = ("Fuerza", "Atletismo", "Intimidación", "Supervivencia")
ETAPAS_COMBATE = ("iniciativa", "turnos")


def preparar(room):
    return room.setdefault("roguelite", {
        "phase": "mesa", "encounter": 0, "initiative": {}, "acted": [],
        "walk": {}, "undo": {}, "fury": 0, "earned": 0, "exposed": False, "prime": None,
        "strength": None, "talents": [{"name": t, "spent": False} for t in TALENTOS[:3]],
        "lastAward": 0, "lastRest": 0, "status": "La expedición está preparada.",
    })


def piece(room, key):
    actor = next((a for a in room["actors"] if a["id"] == key), None)
    require(actor, "La pieza ya no está en la mesa.")
    return actor


def party(room):
    return [a for a in room["actors"] if a["kind"] == "hero"]


def owner(room, key, gm, seat):
    actor = piece(room, key)
    require(gm or (get_scene(room)["published"] and key == seat and "player" in actor.get("controlledBy", [])),
            "Esta pieza pertenece a otro puesto.")
    return actor


def pool(room, key):
    return room["pool"] if key == "bran" else room.get("playerPools", {}).get(key, [])


def standing(actor):
    return actor["hp"] > 0 and actor.get("participating", True) and not actor.get("hidden", False)


def read_order(room):
    s = preparar(room)
    blocks = []
    enemy_groups = {}
    for i, actor in enumerate(room["actors"]):
        ident = actor["id"]
        score = s["initiative"].get(ident)
        if not standing(actor) or score is None:
            continue
        if actor["kind"] == "hero":
            blocks.append({"score": score, "players": True, "members": [ident], "rank": i})
        else:
            template = actor["source"]
            profile = (template.get("id", ident), score)
            if template.get("independentInitiative") or template.get("category") in ("jefe", "boss"):
                profile = (ident, score)
            if profile not in enemy_groups:
                enemy_groups[profile] = {"score": score, "players": False, "members": [], "rank": i}
                blocks.append(enemy_groups[profile])
            enemy_groups[profile]["members"].append(ident)
    # El maestro §4.1 concede el empate al aventurero. En empates enemigos decide el máster.
    blocks.sort(key=lambda group: (-group["score"], not group["players"], group["rank"]))
    combined = []
    for group in blocks:
        if group["players"] and combined and combined[-1]["players"]:
            combined[-1]["members"].extend(group["members"])
        else:
            combined.append(dict(group))
    return combined


def choices(room):
    s = preparar(room)
    books = read_order(room)
    for i, group in enumerate(books):
        ids = [x for x in group["members"] if x not in s["acted"]]
        if ids:
            # Dentro de un empate entre perfiles enemigos se elige el bloque al activarlo.
            if not group["players"] and not any(x in s["acted"] for x in group["members"]):
                for later in books[i + 1:]:
                    if later["players"] or later["score"] != group["score"]:
                        break
                    progress = [x for x in later["members"] if x in s["acted"]]
                    if progress and len(progress) < len(later["members"]):
                        return [x for x in later["members"] if x not in progress]
                    ids.extend(x for x in later["members"] if x not in s["acted"])
            return ids
    return []


def set_walk(room):
    s = preparar(room)
    if "furyBoard" in s:
        faces = room.get("cantera", {}).get("dados", [1, 1, 1])
        s.update(furyBoard=[None if n else "spent" for n in faces], fury=sum(bool(n) for n in faces))
        s.pop("furyResult", None)
    s.update(walk={a["id"]: {"base": max(0, a.get("steps", 2)), "bonus": 0, "spent": 0}
                   for a in room["actors"] if standing(a)}, undo={}, acted=[], committedTurn=False, strength=None,
             earned=0, exposed=False, prime=None, mainSpent=[])


def record_initiative(room):
    s = preparar(room)
    ready = True
    for a in room["actors"]:
        if not standing(a):
            continue
        key = a["id"]
        s["walk"].setdefault(key, {"base": max(0,a.get("steps",2)), "bonus": 0, "spent": 0})
        if a["kind"] != "hero":
            s["initiative"].setdefault(key, a.get("initiative", 7))
            continue
        dice = [d for d in pool(room, key) if not d.get("bankKey")]
        if not dice or not all(d["value"] for d in dice):
            ready = False
        elif key not in s["initiative"]:
            base = 2 if key == "bran" else a.get("initiative", 0)
            s["initiative"][key] = base + max(d["value"] for d in dice)
    if ready:
        s["phase"] = "turnos"
        options = choices(room)
        room["active"] = options[0] if options else None
    else:
        room["active"] = None


def new_dice(room):
    ids = set()
    for actor in party(room):
        hand = pool(room, actor["id"])
        for d in hand:
            if d.get("bankKey"):
                continue
            ids.add(d.pop("rollId", None))
            d.update(value=0, use="ready", target=None)
            d.pop("position", None)
    room["rolls"] = [d for d in room["rolls"] if d["id"] not in ids]


def next_round(room):
    s = preparar(room)
    room["round"] += 1
    new_dice(room)
    s["phase"] = "iniciativa"
    set_walk(room)
    record_initiative(room)
    s["status"] = f"Ronda {room['round']}. Cada puesto lanza su reserva."


def end_turn(room):
    s = preparar(room)
    current = room["active"]
    require(not room.get("attack"), "Termina el golpe antes de entregar el turno.")
    require(current in choices(room), "Espera a que las reservas estén en la mesa.")
    s["acted"].append(current)
    for d in pool(room, current):
        if d["use"] == "aim":
            d.update(use="ready", target=None)
    s.update(strength=None, prime=None, committedTurn=False)
    if "furyBoard" in s and current == "bran":
        s["furyBoard"] = ["spent" if v == "spent" else None for v in s["furyBoard"]]
    select = choices(room)
    if select:
        room["active"] = select[0]
    else:
        next_round(room)


def holder(room, cmd, gm, seat):
    key = cmd.get("actor", seat)
    a = owner(room, key, gm, seat)
    require(a["kind"] == "hero" and standing(a), "El aventurero tiene que estar en pie.")
    return a


def available_die(room, actor, index):
    wallet = pool(room, actor["id"])
    die = wallet[integer(index, 0, len(wallet) - 1, "Elige un dado de acción de tu tirada.")]
    require(die["value"] and die["use"] in ("ready", "reserve"), "Ese dado ya está comprometido o gastado.")
    return die


def own_turn(room, actor):
    s = preparar(room)
    require(s["phase"] == "turnos" and room["active"] == actor["id"] and not room["attack"],
            "Espera al turno de esta ficha y termina el golpe pendiente.")


def consume(die):
    die.update(use="spent", target=None)


def ids_visible(room, gm):
    if gm:
        return {a["id"] for a in room["actors"]}
    if not get_scene(room)["published"]:
        return set()
    fog = effective_fog(room)
    return {a["id"] for a in room["actors"] if visible_actor(a, fog)}


def project_strike(room, gm):
    from encuentro_dirigido import player_sees_strike
    hit = room.get("attack")
    if not hit or not (gm or player_sees_strike(room, hit)):
        return None
    surplus = max(0, hit["guard"] - hit["pressure"])
    return {"origin": hit["from"], "target": hit["to"], "anchor": hit["rolls"][0],
            "extras": list(hit.get("rogExtra", [])), "guard": hit["guard"], "surplus": surplus,
            "exposed": hit.get("exposed", False)}


def proyectar(room, gm, seat="bran"):
    s = preparar(room)
    ids = ids_visible(room, gm)
    if not ids and not gm:
        return {}
    if not gm and not any(a["id"] == seat and a["kind"] == "hero" for a in room["actors"]):
        return {}
    actor = "bran" if gm else seat
    if gm and room.get("active") and piece(room, room["active"])["kind"] == "hero":
        actor = room["active"]
    mine = s.get("walk", {}).get(actor, {})
    rows = [[{"id": i, "score": s["initiative"][i], "acted": i in s["acted"]}
             for i in g["members"] if i in ids] for g in read_order(room)]
    strike = project_strike(room, gm)
    result = {"phase": s["phase"], "encounter": s["encounter"], "order": [g for g in rows if g],
              "pending": [a["id"] for a in party(room) if a["id"] in ids and standing(a) and s["phase"] == "iniciativa"
                          and not all(d["value"] for d in pool(room, a["id"]))],
              "choices": [i for i in choices(room) if i in ids] if s["phase"] == "turnos" else [],
              "seat": actor, "walk": mine, "dice": [{"sides": d["sides"], "value": d["value"], "use": d["use"],
                                                    "rollId": d.get("rollId")} for d in pool(room, actor)],
              "status": s["status"], "gold": treasure(room)["gold"],
              "restCost": 3 * len(party(room)), "rested": s["lastRest"] == s["encounter"] and s["phase"] == "campamento",
              "lastAward": s["lastAward"], "strike": strike, "strength": None}
    if s["phase"] == "iniciativa":
        result["hands"] = {a["id"]: [{k: d.get(k) for k in ("sides", "value", "rollId", "use")}
                                     for d in pool(room, a["id"]) if not d.get("bankKey")]
                           for a in party(room) if a["id"] in ids and (gm or a["id"] == seat)}
    if gm:
        # El atril puede arbitrar también una defensa fuera del turno de un invitado.
        result["playerHands"] = {
            a["id"]: [{k: d.get(k) for k in ("sides", "value", "rollId", "use", "target", "bankKey")}
                      for d in pool(room, a["id"])]
            for a in party(room) if a["id"] != "bran"
        }
    if (gm or actor == "bran") and "bran" in ids:
        result.update(pocion_mesa.visible(room, gm, ids))
        stake = s.get("prime")
        strength = s.get("strength")
        result.update(fury=s["fury"], earned=s["earned"], exposed=s["exposed"],
                      talents=[dict(t) for t in s["talents"]], talentPool=list(TALENTOS),
                      prime=stake if stake and stake["target"] in ids else None,
                      strength=strength["target"] if strength and strength["target"] in ids else None)
        if "furyBoard" in s:
            result["furyBoard"] = [v if v == "spent" or v in ids else None for v in s["furyBoard"]]
            last = s.get("furyResult")
            if last and last["target"] in ids and (gm or not last["private"]):
                result["furyResult"] = last
    return result


def antes(room, cmd, gm, seat="bran"):
    """El mapa y las tiradas siguen perteneciendo al motor físico compartido."""
    s = preparar(room)
    op = cmd.get("op")
    if s["phase"] not in ETAPAS_COMBATE:
        return {}
    key = cmd.get("actor", seat)
    if op == "gear" and cmd.get("key") == "potion" and s.get("potion"):
        require(False, "Recupera primero el frasco o el dado de Acción.")
    if op in ("pass", "turn", "round"):
        require(s["phase"] == "turnos", "Falta lanzar la reserva de algún aventurero.")
        require(not room["attack"], "Termina el golpe antes de mover el turno.")
        if op == "pass":
            require(gm or seat == room["active"], "Le toca a otra ficha.")
            owner(room, room["active"], gm, seat)
            end_turn(room)
        elif op == "turn":
            require(gm, "El turno lo arbitra el máster.")
            require(key in choices(room) and (key == room["active"] or not s.get("committedTurn")),
                    "Elige una pieza pendiente del bloque actual antes de actuar.")
            room["active"] = key
        else:
            require(gm and not choices(room), "Quedan piezas por activar. Entrégales el turno.")
            next_round(room)
        return {"handled": True}
    if op in ("spawn", "participate", "remove", "visibility", "health", "stone", "puesto.tirada", "pool", "actionDie"):
        return {}
    hit = room.get("attack")
    if op in ("resolve", "guard") or (op == "assign" and hit):
        require(not hit or not hit.get("rogExtra"), "Lanza primero los dados que faltan del golpe.")
    if op == "move" and not (gm and (cmd.get("relocate") is True or cmd.get("fichaManual") is True)):
        a = piece(room, key)
        require(s["phase"] == "turnos" and key == room["active"], "Espera a la posición de esta peana.")
        x, y = checked_cell(get_scene(room), cmd.get("x"), cmd.get("y"))
        walk = s["walk"][key]
        cost = max(abs(a["x"] - x), abs(a["y"] - y))
        require(cost <= walk["base"] + walk["bonus"] - walk["spent"],
                "Se han agotado los pasos. Pon un dado de acción en el estribo de Sprint.")
        return {"walk": cost, "key": key}
    if op == "undoMove":
        return {"undoWalk": key}
    if op == "attack":
        a = piece(room, key)
        require(s["phase"] == "turnos" and room["active"] == key, "Espera al turno del atacante.")
        if a["kind"] == "enemy":
            require(key not in s["mainSpent"], "Esta criatura ya utilizó su acción principal.")
        if not cmd.get("gear") and duelists(room, a):
            items = a["source"].get("equipment", [])
            index = cmd.get("item")
            if type(index) is int and 0 <= index < len(items):
                require(not blocked_in_duel(items[index]), "En Duelo, usa un arma de Toque o Cercano.")
        used_strength = False
        if (not (gm and cmd.get("fichaManual") is True) and
                key == "bran" and cmd.get("gear") == "greatsword" and (s.get("strength") or {}).get("target") == cmd.get("target")):
            real = [d for d in room["pool"] if d.get("use") == "aim" and d.get("target") == cmd["target"]]
            require(real, "Pon al menos un dado de acción de Bran sobre el objetivo.")
            if len(real) == 1:
                room["pool"].append({"sides": 4, "use": "aim", "target": cmd["target"], "value": 0, "talentCost": True})
                used_strength = True
        return {"attack": key, "strength": used_strength}
    if op == "guard" and hit and piece(room, hit["to"])["kind"] == "enemy":
        require(hit["to"] not in s["mainSpent"], "Esta criatura ya gastó su acción principal.")
        return {"enemyGuard": hit["to"]}
    if op == "resolve" and hit:
        require(hit["guard"] <= hit["pressure"],
                "Mueve el excedente al atacante para contraatacar, a una losa para reposicionarte o sobre tu peana para quedarte.")
        target = piece(room, hit["to"])
        return {"hit": dict(hit), "hp": target["hp"]}
    if op == "loadout":
        a = piece(room, key)
        if prepare_material(room)["loadout"] != cmd.get("loadout"):
            own_turn(room, a)
            i = cmd.get("die")
            require(type(i) is int, "Elige el dado de acción que quieres gastar al cambiar de conjunto.")
            die = available_die(room, a, i)
            if "roll" in cmd:
                require(die.get("rollId") == cmd["roll"], "El dado de la funda ha cambiado.")
            return {"loadoutDie": i}
    return {}


def fill_extras(hit, dice, crit):
    if crit:
        hit["rogExtra"].extend({"type": "critical", "sides": d["sides"], "from": d["id"]}
                               for d in dice if d["value"] == d["sides"])


def reconcile(room):
    s = preparar(room)
    if not any(a["hp"] for a in party(room)):
        s.update(phase="derrota", strength=None, prime=None, status="La expedición ha caído.")
        room["active"] = None
    elif s["phase"] == "iniciativa":
        record_initiative(room)
    elif s["phase"] == "turnos" and room["active"] not in choices(room):
        options = choices(room)
        if options:
            room["active"] = options[0]
            s["committedTurn"] = False
        elif any(standing(a) for a in party(room)):
            next_round(room)
        else:
            s["phase"] = "derrota"
            room["active"] = None


def despues(room, cmd, gm, seat="bran", previo=None):
    s = preparar(room)
    prev = previo or {}
    op = cmd.get("op")
    manual = gm and cmd.get("fichaManual") is True
    if prev.get("handled") or s["phase"] not in ETAPAS_COMBATE:
        return
    if "walk" in prev and prev["walk"]:
        key = prev["key"]
        s["undo"][key] = prev["walk"]
        s["walk"][key]["spent"] += prev["walk"]
        s["committedTurn"] = True
    elif "undoWalk" in prev:
        key = prev["undoWalk"]
        if key in s["undo"] and key in s["walk"]:
            s["walk"][key]["spent"] = max(0, s["walk"][key]["spent"] - s["undo"].pop(key))
    elif op == "move":
        s["undo"].pop(cmd.get("actor", seat), None)
    elif "loadoutDie" in prev:
        consume(room["pool"][prev["loadoutDie"]])
        s["committedTurn"] = True
    elif prev.get("attack"):
        hit = room["attack"]
        s["committedTurn"] = True
        weapon_id = cmd.get("gear") if cmd.get("gear") else str(cmd.get("item", ""))
        if weapon_id:
            s.setdefault("lastWeapon", {})[prev["attack"]] = weapon_id
        if prev["attack"] == "bran":
            if prev.get("strength"):
                room["pool"][:] = [d for d in room["pool"] if not d.get("talentCost")]
                s["talents"][s["strength"]["slot"]]["spent"] = True
            s["strength"] = None
            dice = [d for d in room["rolls"] if d["id"] in hit["rolls"]]
            primed = s.get("prime")
            amount = primed["amount"] if not manual and primed and primed["target"] == hit["to"] else 0
            slots = []
            origenes = {}
            if "furyBoard" in s:
                # Sólo se recogen las piezas que se dejaron sobre los blancos declarados.
                targets = prev.get("destinosFuria", (hit["to"],))
                slots = [i for i, t in enumerate(s["furyBoard"]) if t in targets]
                origenes = {i: s["furyBoard"][i] for i in slots}
                amount = len(slots)
                for i in slots:
                    s["furyBoard"][i] = "spent"
                s.pop("furyResult", None)
            s["fury"] -= amount
            s["prime"] = None
            hit["furySpent"] = amount
            hit["rogExtra"] = [{"type": "fury", "sides": dice[0]["sides"]} for _ in range(amount)]
            for entry, slot in zip(hit["rogExtra"], slots):
                entry["slot"] = slot
                if room.get("cantera"):
                    ruby = room["cantera"]["dados"]
                    entry["sides"], ruby[slot] = ruby[slot], 0
                    if origenes[slot] != hit["to"]:
                        entry["sobre"] = origenes[slot]
            bran = piece(room, "bran")
            duel = bool(duelists(room, bran))
            from hechizos_mesa import neutraliza
            inherit = amount and not room.get("cantera")
            hit["rogCritical"] = bool(inherit or (cmd.get("gear") == "greatsword" and not duel)) and not neutraliza(room, hit["to"], "critico")
            hit["rogMax"] = any(d["value"] == d["sides"] for d in dice)
            fill_extras(hit, dice, hit["rogCritical"])
        elif piece(room, hit["from"])["kind"] == "enemy":
            s["mainSpent"].append(hit["from"])
    elif prev.get("enemyGuard"):
        s["mainSpent"].append(prev["enemyGuard"])
    elif "hit" in prev and not manual:
        hit = prev["hit"]
        if room.get("cantera"):
            from ensayo_furia import anotar_golpe
            anotar_golpe(room, hit, prev["hp"] - piece(room, hit["to"])["hp"])
        took = hit["to"] == "bran" and piece(room, "bran")["hp"] < prev["hp"]
        gained = int(took) + int(hit.get("exposed", False)) + int(hit["from"] == "bran" and hit.get("rogMax", False))
        if "furyBoard" in s and hit["from"] == "bran":
            # Mostrar el valor real del dado por separado del daño por CD.
            by_id = {d["id"]: d for d in room["rolls"]}
            s["furyResult"] = {
                "anchor": hit["rolls"][0], "target": hit["to"], "private": hit["private"],
                "base": hit["base"], "pressure": hit["pressure"], "guard": hit["guard"],
                "lost": prev["hp"] - piece(room, hit["to"])["hp"],
                "dice": [{"value": by_id[key]["value"], "type": by_id[key]["label"]}
                         for key in hit["rolls"] if key in by_id],
            }
        amount = 0 if "furyBoard" in s else min(3 - s["fury"], 2 - s["earned"], gained)
        s["fury"] += amount
        s["earned"] += amount
    elif op == "assign" and cmd.get("target") not in ("ready", "reserve"):
        s["committedTurn"] = True
    reconcile(room)


def talent_use(room, cmd, gm, seat):
    s = preparar(room)
    a = holder(room, cmd, gm, seat)
    require(a["id"] == "bran", "Estas tallas pertenecen a Bran.")
    own_turn(room, a)
    slot = integer(cmd.get("slot"), 0, 2)
    token = s["talents"][slot]
    require(not token["spent"], "Esta copia se recupera en un descanso completo.")
    name = token["name"]
    if name == "Fuerza":
        target = piece(room, cmd.get("target"))
        require(target["id"] in ids_visible(room, gm) and target["kind"] == "enemy" and standing(target),
                "Coloca Fuerza junto a un objetivo visible.")
        material = prepare_material(room)
        require(material["gear"]["greatsword"]["slot"] in
                (f"h{material['loadout']}0", f"h{material['loadout']}1"), "Empuña primero el mandoble.")
        require(any(d["use"] == "aim" and d["target"] == target["id"] for d in room["pool"]),
                "Pon primero un dado de acción sobre el rival.")
        s["strength"] = {"target": target["id"], "slot": slot}
        return
    if name == "Atletismo":
        s["walk"]["bran"]["bonus"] += a["steps"]
    elif name == "Intimidación":
        target = piece(room, cmd.get("target"))
        require(target["id"] in ids_visible(room, gm) and target["kind"] == "enemy" and standing(target),
                "Elige una criatura revelada y en pie.")
        profile = target.get("source", {})
        category = str(profile.get("category") or profile.get("categoria") or "").casefold()
        # El catálogo del Patio conserva cuatro plantillas. Sólo el duende está
        # documentado como normal; la rareza del arte no es categoría de combate.
        require(category in ("normal", "esbirro", "menor", "minion") or (not category and profile.get("id") == "roguelite-enemy-BdcLbqhD3-"),
                "Intimidación necesita una criatura de categoría inferior a Élite.")
        for other in room["actors"]:
            if other.get("duel") == target["id"]:
                other.pop("duel")
        from encuentro_dirigido import release_marks
        release_marks(room, target["id"])
        room["actors"].remove(target)
        room.get("lastMoves", {}).pop(target["id"], None)
    else:
        cell = checked_cell(get_scene(room), cmd.get("x"), cmd.get("y"))
        require(gm or cell not in effective_fog(room), "La losa debe estar a la vista.")
        prop = next((p for p in get_scene(room)["props"] if (p["x"], p["y"]) == cell and p["kind"] == "hazard"
                     and not p.get("hidden")), None)
        require(prop, "Pon Supervivencia sobre una trampa revelada.")
        get_scene(room)["props"].remove(prop)
    token["spent"] = True
    s["committedTurn"] = True


def plain(value):
    return "".join(c for c in unicodedata.normalize("NFD", str(value or "").casefold()) if not unicodedata.combining(c))


BANDS = {"toque": 0, "cercano": 1, "intermedio": 2, "lejano": 3, "extremo": 999}


def blocked_in_duel(item):
    return "a distancia" in plain(item.get("traits")) or BANDS.get(plain(item.get("range")), 0) >= 2


def counter_weapons(room, defender, attacker):
    from cartografia_mesa import blocked_edges, clear_line
    from encuentro_dirigido import dice_for
    from hechizos_mesa import vision_humo
    from utiles_canvas import arboles_opacos
    distance = gap(defender, attacker)
    rivals = duelists(room, defender)
    touch = distance == 0 or attacker["id"] in rivals
    statuses = [plain(s) for s in defender.get("status", [])]
    blind = defender.get("cegado") or "cegado" in statuses
    if (blind and distance > 0) or not vision_humo(room, defender, attacker):
        return []
    scene = get_scene(room)
    from cartografia_mesa import wall_cells
    walls, solid = blocked_edges(scene), arboles_opacos(scene, defender) | wall_cells(room)
    for a in room["actors"]:
        if a["id"] not in (defender["id"], attacker["id"]) and a.get("blocksVision") and not a.get("hidden"):
            solid.update(extent(a))
    if not any(clear_line(p, q, walls, solid) for p in extent(defender) for q in extent(attacker)):
        return []
    if defender["id"] == "bran":
        material = prepare_material(room)
        hands = {f"h{material['loadout']}0", f"h{material['loadout']}1"}
        arms = [(key, {"name":"Mandoble" if key == "greatsword" else "Hacha de mano",
                      "range":"Cercano" if key == "greatsword" else "Toque", "hands":2 if key == "greatsword" else 1})
                for key in ("axe", "axe2", "greatsword") if material["gear"][key].get("slot") in hands]
    else:
        arms = [(str(i), item) for i, item in enumerate(defender["source"].get("equipment", [])) if dice_for(item)]
    legal = []
    for key, item in arms:
        band = BANDS.get(plain(item.get("range")), 0)
        traits = plain(item.get("traits"))
        if rivals and blocked_in_duel(item):
            continue
        if not touch and distance > band:
            if band != 0 or distance != 1 or item.get("hands") in (2, "2") or "dos manos" in traits:
                continue
        loses_traits = (band == 0 and not touch) or (rivals and band == 1 and "duelista" not in traits)
        legal.append({"id":key, "name":item["name"], "traits": "" if loses_traits else traits})
    return legal


def react(room, cmd, gm, seat):
    from cartografia_mesa import check_travel
    from encuentro_dirigido import apply, fits, player_sees_strike
    from hechizos_mesa import bono_cd, neutraliza
    hit = room.get("attack")
    require(preparar(room)["phase"] == "turnos" and hit and not hit.get("rogExtra")
            and (gm or player_sees_strike(room, hit)), "Ese excedente ya no está en tu mesa.")
    defender = owner(room, hit["to"], gm, seat)
    attacker = piece(room, hit["from"])
    require(cmd.get("actor") == defender["id"] and (gm or defender["kind"] == "hero"),
            "El excedente pertenece a quien acaba de defender.")
    surplus = hit["guard"] - hit["pressure"]
    require(surplus > 0 and cmd.get("anchor") == hit["rolls"][0] and type(cmd.get("amount")) is int
            and cmd["amount"] == surplus and defender["hp"] and attacker["hp"], "El golpe o el valor de la defensa ha cambiado.")
    action = cmd.get("action")
    require(action in ("counter", "step"), "Lleva el excedente al atacante o a una losa.")
    if action == "counter":
        require(cmd.get("target") == attacker["id"], "El contraataque sólo alcanza a quien declaró ese golpe.")
        options = counter_weapons(room, defender, attacker)
        if cmd.get("weapon") is None:
            previous_weapon = preparar(room).get("lastWeapon", {}).get(defender["id"])
            weapon = next((w for w in options if w["id"] == previous_weapon), next(iter(options), None))
        else:
            weapon = next((w for w in options if w["id"] == cmd["weapon"]), None)
        require(weapon, "Ningún arma empuñada alcanza legalmente al atacante. Lleva el excedente a una losa.")
    else:
        scene = get_scene(room)
        x, y = checked_cell(scene, cmd.get("x"), cmd.get("y"))
        require(max(abs(defender["x"]-x), abs(defender["y"]-y)) <= surplus, "La losa queda fuera del excedente.")
        require(gm or (x,y) not in effective_fog(room), "Elige una losa visible.")
        moving = (x,y) != (defender["x"],defender["y"])
        if moving:
            fits(room, defender["id"], x, y, defender["size"], defender["hidden"])
            check_travel(scene, defender, x, y, [a for a in room["actors"] if a["id"] != defender.get("duel")], room=room)
    # Validación y consumo del último golpe comparten la transacción del servidor.
    previous = {"hit": dict(hit), "hp": defender["hp"]}
    apply(room, {"op":"resolve", "actor":defender["id"]}, gm, [], seat)
    if action == "counter":
        piercing = any(tag in weapon["traits"] for tag in ("perforante","perforacion","penetrante"))
        armor = max(1, attacker["cd"] + bono_cd(room, attacker["id"]) - int(piercing and not neutraliza(room, attacker["id"], "perforante")))
        loss = min(attacker["hp"], surplus // armor)
        attacker["hp"] -= loss
        s = preparar(room)
        s.setdefault("lastWeapon", {})[defender["id"]] = weapon["id"]
        if "furyBoard" not in s and attacker["id"] == "bran" and loss and s["earned"] < 2 and s["fury"] < 3:
            s["fury"] += 1
            s["earned"] += 1
        if attacker["hp"] == 0:
            from encuentro_dirigido import release_marks
            if attacker.get("duel"):
                piece(room, attacker.pop("duel")).pop("duel", None)
            release_marks(room, attacker["id"])
        text = f"{defender['name']} devuelve {surplus} con {weapon['name']}. {attacker['name']} pierde {loss} de vida."
        if room.get("cantera"):
            previous["hit"]["replica"] = dict(valor=surplus, perdida=loss, cd=armor)
    else:
        if moving:
            if defender.get("duel"):
                piece(room, defender.pop("duel")).pop("duel", None)
            defender.update(x=x,y=y)
            room.get("lastMoves", {}).pop(defender["id"], None)
            preparar(room)["undo"].pop(defender["id"], None)
            from utiles_canvas import recoger_al_mover
            recoger_al_mover(room, defender["id"])
        text = f"{defender['name']} emplea {surplus} de excedente y "+("se reposiciona." if moving else "mantiene la posición.")
        if room.get("cantera"):
            previous["hit"]["replica"] = dict(valor=surplus, casilla=[x, y] if moving else None)
    # La misma entrada del golpe contiene la consecuencia sólo para sus destinatarios.
    event = room["log"][-1]
    event["text"] = room["note"] = text
    if event["public"]:
        room["publicNote"] = {"text":text, "actors":event["actors"], "dice":event["dice"]}
    despues(room, {"op":"resolve"}, gm, seat, previous)


def aplicar(room, cmd, gm, seat="bran"):
    from encuentro_dirigido import make_roll, player_sees_strike
    s = preparar(room)
    op = cmd.get("op")
    if op == "rog.react":
        return react(room, cmd, gm, seat)
    if op in ("rog.open", "rog.finish", "rog.camp", "rog.rest"):
        require(gm, "El máster mueve la marca de expedición.")
        require(not room["attack"], "Termina el golpe antes de mover la marca de expedición.")
        if op == "rog.open":
            require(s["phase"] in ("mesa", "botin", "campamento"), "El encuentro ya está abierto.")
            require(any(standing(a) for a in party(room)), "La expedición necesita una ficha de jugador en pie.")
            if s["encounter"]:
                new_dice(room)
                room["round"] = 1
                for a in party(room):
                    if a["id"] in s.get("fallen", []):
                        a["hp"] = max(a["hp"], (a["maxHp"] + 1) // 2)
                s["fallen"] = []
            s.update(phase="iniciativa", initiative={}, fury=0, encounter=s["encounter"] + 1,
                     status="Cada aventurero lanza sus dados de acción.")
            set_walk(room)
            record_initiative(room)
        elif op == "rog.finish":
            require(s["phase"] in ETAPAS_COMBATE, "Esta sala ya entregó su recompensa.")
            require(any(a["hp"] for a in party(room)), "Toda la expedición cayó en la sala.")
            reward = 2 * len(party(room))
            treasure(room)["gold"] += reward
            s.update(phase="botin", lastAward=reward, fallen=[a["id"] for a in party(room) if not a["hp"]],
                     status=f"Sala superada. {reward} de oro al fondo común.",
                     fury=0, strength=None, prime=None)
        elif op == "rog.camp":
            require(s["phase"] == "botin", "El campamento se alcanza tras superar una sala.")
            for a in party(room):
                a["hp"] = min(a["maxHp"], a["hp"] + 1)
            s.update(phase="campamento", status="En el campamento cada aventurero recupera una vida.")
        else:
            require(s["phase"] == "campamento" and s["lastRest"] != s["encounter"], "Ya se ha descansado aquí.")
            cost = 3 * len(party(room))
            require(treasure(room)["gold"] >= cost, f"El descanso del grupo cuesta {cost} de oro.")
            treasure(room)["gold"] -= cost
            for a in party(room):
                a["hp"] = a["maxHp"]
            for token in s["talents"]:
                token["spent"] = False
            s.update(lastRest=s["encounter"], status="El grupo ha recuperado la vida y sus tres talentos.")
        return
    a = holder(room, cmd, gm, seat)
    if op == "rog.prepareTalent":
        require(a["id"] == "bran" and s["phase"] == "mesa" and not s["encounter"],
                "Las tres copias se eligen al preparar la expedición.")
        slot = integer(cmd.get("slot"), 0, 2)
        name = cmd.get("talent")
        require(name in TALENTOS, "Elige un Talento de la reserva del Bárbaro.")
        s["talents"][slot] = {"name": name, "spent": False}
    elif op == "rog.sprint":
        own_turn(room, a)
        d = available_die(room, a, cmd.get("index"))
        s["walk"][a["id"]]["bonus"] += d["value"]
        consume(d)
        s["committedTurn"] = True
    elif op == "rog.talent":
        talent_use(room, cmd, gm, seat)
        reconcile(room)
    elif op == "rog.potion" or (op == "rog.heal" and "potionRev" in cmd):
        own_turn(room, a)
        pocion_mesa.play(room, a, cmd, gm, ids_visible(room, gm), available_die)
    elif op in ("rog.aid", "rog.heal"):
        own_turn(room, a)
        die = available_die(room, a, cmd.get("index"))
        if op == "rog.aid":
            target = piece(room, cmd.get("target"))
            require(target["id"] in ids_visible(room, gm) and target["kind"] == "hero" and target["hp"] == 0,
                    "Pon el dado junto al aliado caído.")
            distance = min(max(abs(x-u), abs(y-v)) for x, y in extent(a) for u, v in extent(target))
            require(distance <= 1, "Acerca primero tu peana a la del compañero.")
            target["hp"] = 1
        else:
            require(a["id"] == "bran", "La poción pertenece a la bolsa de Bran.")
            require(not s.get("potion"), "Termina primero el gesto del frasco.")
            material = prepare_material(room)
            bottle = material["gear"]["potion"]
            require(bottle.get("slot") in ("inv0", "inv1", "inv2"), "Coloca una poción de curación en el inventario.")
            statuses = [str(x).casefold() for x in a.get("status", [])]
            require("envenenado" not in statuses, "Envenenado impide recibir curación.")
            capture = captured_dice(room, cmd, [4])[0]
            require(capture[0] is not None and not capture[2], "Lanza el d4 de curación.")
            rolled = make_roll(room, a, 4, "Poción de curación", capture=capture)
            a["hp"] = min(a["maxHp"], a["hp"] + rolled["value"])
            material["gear"]["potion"] = {"slot": "absent"}
            room["rolls"] = [r for r in room["rolls"] if r.get("socket") != "potion/0"]
        consume(die)
        s["committedTurn"] = True
    elif op == "rog.placeFury":
        own_turn(room, a)
        require(a["id"] == "bran" and "furyBoard" in s, "Esa mesa no usa los dados rojos de prueba.")
        slot = integer(cmd.get("slot"), 0, len(s["furyBoard"]) - 1)
        require(cmd.get("round") == room["round"], "Ese dado pertenecía a otra ronda.")
        old = s["furyBoard"][slot]
        require(old != "spent", "Ese dado ya se ha gastado.")
        visible = ids_visible(room, gm)
        require((old if old in visible else None) == cmd.get("from"), "El dado ya no está allí.")
        target = cmd.get("target")
        if target is not None:
            require(isinstance(target, str) and target in visible, "Suelta el dado sobre un enemigo visible.")
            enemy = piece(room, target)
            require(enemy["kind"] == "enemy" and standing(enemy), "Suelta el dado sobre un enemigo en pie.")
        s["furyBoard"][slot] = target
        s.pop("furyResult", None)
    elif op == "rog.prime":
        require("furyBoard" not in s, "Lleva físicamente un dado rojo al rival.")
        own_turn(room, a)
        require(a["id"] == "bran", "La Furia pertenece a Bran.")
        amount = integer(cmd.get("amount"), 0, s["fury"], "La apuesta supera la Furia disponible.")
        if amount:
            target = cmd.get("target")
            require(target in ids_visible(room, gm) and any(d["use"] == "aim" and d["target"] == target for d in room["pool"]),
                    "Marca al rival con un dado de acción antes de comprometer Furia.")
            s["prime"] = {"amount": amount, "target": target}
        else:
            s["prime"] = None
    elif op in ("rog.expose", "rog.extra"):
        hit = room["attack"]
        require(s["phase"] == "turnos" and a["id"] == "bran" and hit and (gm or player_sees_strike(room, hit)),
                "Esa tirada necesita un ataque visible.")
        require(cmd.get("anchor") == hit["rolls"][0], "Esta tirada pertenecía a otro golpe.")
        if op == "rog.expose":
            require("furyBoard" not in s, "Los dados rojos ya están en la ficha.")
            require(hit["to"] == "bran" and not s["exposed"] and not hit["guard"], "Expón a Bran antes de defender y una vez por ronda.")
            side, label, crit = 6, "Exponerse", False
        else:
            require(hit["from"] == "bran" and hit.get("rogExtra"), "Este ataque ya tiene todos sus dados.")
            require(cmd.get("rolled", len(hit["rolls"])) == len(hit["rolls"]), "Este dado ya salió para este golpe.")
            pending = hit["rogExtra"][0]
            side, crit = pending["sides"], pending["type"] == "critical"
            label = "Crítico" if crit else "Furia"
        capture = captured_dice(room, cmd, [side])[0]
        require(capture[0] is not None and not capture[2], "Lanza el dado de esta acción sobre el paño.")
        roller = piece(room, hit["from"])
        d = make_roll(room, roller, side, label, crit, capture, private=hit["private"])
        hit["rolls"].append(d["id"])
        hit["pressure"] += d["value"]
        hit["private"] = bool(hit["private"] or d["hidden"])
        if op == "rog.expose":
            s["exposed"] = hit["exposed"] = True
        else:
            hit["rogExtra"].pop(0)
            # Al repetirse un máximo del dado rojo, su valor sigue contando
            # como Furia en el desglose. Un crítico del mandoble va aparte.
            if room.get("cantera") and (not crit or pending.get("from") in hit.get("deFuria", ())):
                hit.setdefault("deFuria", []).append(d["id"])
                d["finish"] = "critical"
            if not crit and d["value"] == side:
                hit["rogMax"] = True
            # En la cantera la Furia explota por sí sola. Sólo los dados de
            # arma con Crítico pudieron iniciar su propia cadena arriba.
            fill_extras(hit, [d], hit["rogCritical"] or bool(room.get("cantera")))
    else:
        require(False, "Esta pieza no pertenece al reglamento de Roguelite.")


