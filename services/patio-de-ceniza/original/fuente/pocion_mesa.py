"""La redoma de Bran. El frasco, el coste y el d4 son tres piezas distintas."""
from cartografia_mesa import effective_fog, require
from material_mesa import SEATS, captured_dice, prepare_material


def visible(room, gm, ids):
    """Sólo se llama para el máster o el dueño de la ficha visible."""
    from encuentro_dirigido import public_roll
    s = room["roguelite"]
    result = {"potionRev": s.get("potionRev", 0)}
    p = s.get("potion")
    if p:
        shot = next((r for r in room["rolls"] if r["id"] == p["result"]), None)
        seen = shot and (gm or public_roll(shot, ids, effective_fog(room)))
        result["potion"] = {
            "slot": p["slot"], "placed": p["placed"], "paid": p["paid"],
            "used": bool(p["result"]), "result": p["result"] if seen else None,
            "gain": p.get("gain", 0), "adjusted": bool(p.get("adjusted")),
        }
    return result


def update(s, pending=None):
    # La revisión propia evita que una entrega que llega tarde (o el
    # reintento de un segundo puesto) opere sobre una redoma ya devuelta.
    s["potionRev"] = s.get("potionRev", 0) + 1
    if pending:
        s["potion"] = pending
    else:
        s.pop("potion", None)


def sync(room):
    """Respeta la recolocación de los dados y los ajustes de Vida de la mesa."""
    s = room["roguelite"]
    p = s.get("potion")
    if not p:
        return
    spent = next((d for d in room["pool"] if p["paid"] and
                  d.get("rollId") == p["paid"] and d["use"] == "spent"), None)
    if s["phase"] != "turnos" or room["active"] != "bran" or room["round"] != p["round"]:
        # Cerrar el turno no bebe la poción que se dejó a medias.
        if not p["result"] and spent:
            spent.update(use="reserve", target=None)
            for k in ("trayX", "trayY", "feltRest"):
                spent.pop(k, None)
        update(s)
    elif p["result"]:
        actor = next(a for a in room["actors"] if a["id"] == "bran")
        if not p.get("adjusted") and actor["hp"] != p["after"]:
            p["adjusted"] = True
            update(s, p)
    elif p["paid"] and not spent:
        p["paid"] = None
        update(s, p if p["placed"] else None)


def play(room, actor, cmd, gm, ids, available_die):
    """El estado lo confirma la sala. El cliente sólo aporta el gesto y la tirada."""
    from encuentro_dirigido import make_roll, public_roll
    s = room["roguelite"]
    require(actor["id"] == "bran" and "bran" in ids, "La poción pertenece a Bran.")
    require(type(cmd.get("round")) is int and cmd["round"] == room["round"] and
            type(cmd.get("potionRev")) is int and cmd["potionRev"] == s.get("potionRev", 0),
            "La poción ya ha cambiado de sitio.")
    action = "roll" if cmd["op"] == "rog.heal" else cmd.get("action")
    require(cmd["op"] == "rog.heal" or action in ("place", "pay", "return"), "Elige el gesto del frasco.")
    gear = prepare_material(room)["gear"]
    slot = gear["potion"]["slot"]
    p = s.get("potion")
    if action == "return":
        require(p and p["placed"], "La poción ya está en su sitio.")
        dest = cmd.get("slot", p["slot"])
        require(isinstance(dest, str) and dest in SEATS["potion"], "Devuelve el frasco al cinturón.")
        require(not any(k != "potion" and g["slot"] == dest for k, g in gear.items()),
                "Elige un hueco libre del cinturón.")
        if p["result"]:
            # Rectificar no deshace curas, heridas ni movimientos posteriores.
            if not p.get("adjusted") and actor["hp"] == p["after"]:
                actor["hp"] -= p["gain"]
            room["rolls"] = [r for r in room["rolls"] if r["id"] != p["result"]]
        gear["potion"] = {"slot": dest}
        update(s)
        return
    require("envenenado" not in (str(x).casefold() for x in actor.get("status", [])),
            "Envenenado impide recibir curación.")
    if not p or not p["result"]:
        require(slot in SEATS["potion"], "Falta el frasco del cinturón.")
        require(actor["hp"] < actor["maxHp"], "Vida completa.")
        if not p:
            p = {"slot": slot, "placed": False, "paid": None, "result": None, "round": room["round"]}
    if action == "place":
        require(not p["placed"] and cmd.get("slot") == slot, "Ese frasco se ha movido.")
        p["placed"] = True
    elif action == "pay":
        require(not p["paid"], "La poción ya está pagada.")
        die = available_die(room, actor, cmd.get("index"))
        require(not die.get("bankKey") and die.get("rollId") and die["rollId"] == cmd.get("payment"),
                "Usa un dado de Acción de esta tirada.")
        p["paid"] = die["rollId"]
        die.update(use="spent", target=None)
    else:
        require(p["placed"] and p["paid"], "Lleva la poción a Bran y paga un dado de Acción.")
        require(cmd.get("result") == p["result"], "Ese d4 ya se ha vuelto a lanzar.")
        prior = actor["hp"]
        if p["result"]:
            require(not p.get("adjusted") and actor["hp"] == p["after"],
                    "Vida ajustada. Devuelve el frasco al cinturón.")
            shot = next((r for r in room["rolls"] if r["id"] == p["result"]), None)
            require(shot and (gm or public_roll(shot, ids, effective_fog(room))), "Recupera el d4 de la mesa.")
            prior -= p["gain"]
        else:
            require(any(d.get("rollId") == p["paid"] and d["use"] == "spent" for d in room["pool"]),
                    "Vuelve a pagar con un dado de Acción.")
        capture, = captured_dice(room, cmd, [4])
        require(capture[0] is not None and not capture[2], "Lanza el d4 de curación.")
        room["rolls"] = [r for r in room["rolls"] if r["id"] != p["result"] and r.get("socket") != "potion/0"]
        rolled = make_roll(room, actor, 4, "Poción de curación", capture=capture)
        rolled["finish"] = "amber"
        actor["hp"] = min(actor["maxHp"], prior + rolled["value"])
        p.update(result=rolled["id"], gain=actor["hp"] - prior, after=actor["hp"])
        gear["potion"] = {"slot": "absent"}
        s["committedTurn"] = True
    update(s, p)
