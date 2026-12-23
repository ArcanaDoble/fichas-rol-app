"""La colección de dados. Cada puesto guarda los suyos y el máster dispone de todos.

Una piedra sólo cambia el color del dado: no concede ninguna regla. El maestro
0.2.42 (8.1 y 5.2) descarta los dados elementales con efecto propio.
"""
import re

from cartografia_mesa import require

PIEDRAS = ("hielo", "fuego", "rayo", "veneno")
CARAS = (4, 6, 8, 10, 12, 20)
# Muestra de una mesa recién abierta, para que haya algo que probar.
MUESTRA = {"bran": ("hielo/d4", "hielo/d6", "hielo/d8", "fuego/d6")}


def clave(key):
    match = re.fullmatch(r"([a-z]+)/d([1-9][0-9]?)", key) if isinstance(key, str) else None
    return match if match and match[1] in PIEDRAS and int(match[2]) in CARAS else None


def guardados(room, actor):
    return room.setdefault("coleccion", {k: list(v) for k, v in MUESTRA.items()}).setdefault(actor, [])


def permiso(room, actor, pool, cmd, gm):
    """Un jugador saca de su estuche sólo lo que guarda, y cada dado una vez."""
    entries = cmd.get("dice") if cmd.get("op") == "handful" else [cmd]
    if not isinstance(entries, list):
        return
    keys = [e.get("specimen") for e in entries if isinstance(e, dict) and "roll" not in e and clave(e.get("specimen"))]
    if gm or not keys:
        return
    mine = guardados(room, actor["id"])
    out = {d["bankKey"] for d in pool if d.get("bankKey") and not d.get("prestado")}
    require(all(k in mine for k in keys), "Ese dado no está en tu colección.")
    require(len(set(keys)) == len(keys) and not out.intersection(keys), "Ese dado ya está fuera de tu estuche.")


def regalar(room, actor, cmd):
    match = clave(cmd.get("specimen"))
    require(match and actor["kind"] == "hero", "Lleva un dado de la colección al retrato de un jugador.")
    mine = guardados(room, actor["id"])
    if match[0] in mine:
        room["note"] = f"{actor['name']} ya guarda ese dado."
        return
    mine.append(match[0])
    room["note"] = f"{actor['name']} guarda un d{match[2]} de {match[1]}."


def proyectar(room, gm, seat):
    if gm:
        guardados(room, "bran")
        return {"todas": True, "puestos": room["coleccion"]}
    return {"mios": guardados(room, seat)}
