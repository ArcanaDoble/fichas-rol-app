"""Reserva privada de los cofres del escenario. Sacar una pieza la pone en juego."""

import math
import secrets

from cartografia_mesa import (checked_cell, extent, integer, numeric, pose_cell, require, set_pieces,
                              visible_piece, wall_cells)
from material_mesa import treasure
from utiles_canvas import catalogo, preparar


def _find_chest(scene, cmd):
    source = cmd.get("source")
    require(cmd.get("instance") == scene["instance"] and isinstance(source, dict),
            "Elige un cofre de esta escena.")
    index = next((i for i, p in enumerate(scene["props"])
                  if p["kind"] == "chest" and not p.get("hidden") and visible_piece(p) == source), None)
    require(index is not None, "El cofre ha cambiado. Vuelve a elegirlo.")
    return index


# Posiciones numeradas por filas, como los puntos de un dado. La moneda
# tiene radio físico 0,145. No apilar cuerpos dormidos uno dentro de otro.
_PIPS = ("", "4", "26", "246", "0268", "02468", "023568", "0234568", "01235678", "012345678")
_GAPS = "408261735"


def _gold_positions(room, x, y, dx, dy, amount):
    busy = [c["pose"] for c in treasure(room)["coins"]
            if abs(c["pose"]["x"] - x) < 1 and abs(c["pose"]["y"] - y) < 1]
    candidates = []
    if amount == 1:
        # Conservar la precisión de la mano al soltar una moneda suelta.
        candidates.append((dx, dy))
    for i in dict.fromkeys(_PIPS[amount] + _GAPS):
        row, col = divmod(int(i), 3)
        candidates.append(((col - 1) * .32, (row - 1) * .32))
    result = []
    for u, v in candidates:
        px, py = round(x + u, 5), round(y + v, 5)
        if any((p["x"] - px)**2 + (p["y"] - py)**2 < .31**2 for p in busy):
            continue
        # Una ligera diferencia de giro permite leer los relieves en grupo.
        half = ((len(busy) * 7) % 13) * .043
        pose = {"x": px, "y": py, "z": .017, "q": [0, 0, math.sin(half), math.cos(half)]}
        busy.append(pose)
        result.append({"id": secrets.token_hex(8), "shared": True, "pose": pose})
        if len(result) == amount:
            return result
    require(False, "No cabe el oro en esa losa. Prueba en otra.")


def _target(room, scene, chest, cmd, key, amount):
    # El objeto termina en el tablero. La bolsa, la procedencia y la
    # cantidad que queda dentro de la caja no viajan con el objeto.
    x, y = checked_cell(scene, cmd.get("x"), cmd.get("y"))
    require((x, y) != (chest["x"], chest["y"]), "Elige una losa fuera del cofre.")
    require(not any(not a.get("defeated") and (x, y) in extent(a) for a in room["actors"]),
            "Hay una ficha en esa losa.")
    holes = {tuple(c) for z in room.get("utiles", {}).get("areas", ())
             if z["kind"] == "void" and not z.get("hidden") for c in z["cells"]}
    require((x, y) not in holes | wall_cells(room), "La pieza necesita una losa de apoyo.")
    require(not any((p["x"], p["y"]) == (x, y) and not p.get("hidden")
                    and p.get("style") not in ("focus", "cold") for p in scene["props"]),
            "Hay otra pieza en esa losa.")
    limit = .33 if key == "oro" else .18
    dx = numeric(cmd.get("dx", 0), -limit, limit)
    dy = numeric(cmd.get("dy", 0), -limit, limit)
    if key == "oro":
        return _gold_positions(room, x, y, dx, dy, amount)
    return [dict(id=secrets.token_hex(8), key=key, x=x, y=y, dx=dx, dy=dy,
                 hidden=False, carved=True)]


def _container(room, key):
    return treasure(room)["coins"] if key == "oro" else preparar(room)["items"]


def _loose(entries, key, identifier):
    piece = next((p for p in entries if p["id"] == identifier), None)
    require(piece and not piece.get("bearer") and not piece.get("hidden")
            and piece.get("key", "oro") == key, "La pieza ya no está sobre la mesa.")
    return piece


def tend_chest(room, scene, cmd):
    """Solo el máster. Cambiar cantidades es privado incluso con la tapa abierta."""
    i = _find_chest(scene, cmd)
    chest = scene["props"][i]
    key = cmd.get("key")
    require(isinstance(key, str) and (key == "oro" or key in catalogo()),
            "Elige una moneda o un objeto de la Forja.")
    stock = dict(chest.get("stock", {}))
    count = stock.get(key, 0)
    action = cmd.get("action")
    handoff = None
    if action == "stock":
        delta = integer(cmd.get("delta"), -9999, 9999)
        require(delta != 0, "Indica cuántas piezas quieres añadir o quitar.")
    else:
        require(chest.get("open") and action in ("take", "put"), "Abre primero el cofre.")
        entries = _container(room, key)
        if action == "take":
            amount = integer(cmd.get("amount", 1), 1, 9 if key == "oro" else 1)
            require(count >= amount, "No hay suficientes piezas en el cofre.")
            require(key == "oro" or len(entries) < 250, "Retira material antes de sacar otra pieza.")
            pieces = _target(room, scene, chest, cmd, key, amount)
            delta = -amount
        else:
            piece = _loose(entries, key, cmd.get("id"))
            if key == "oro":
                checked_cell(scene, *pose_cell(piece["pose"]))
            pieces = [piece]
            delta = 1
        handoff = {"action": action, "key": key, "pieces": [dict(p) for p in pieces]}
    total = integer(count + delta, 0, 9999, "La reserva por pieza admite entre 0 y 9999.")
    if total:
        stock[key] = total
    else:
        del stock[key]
    props = list(scene["props"])
    props[i] = dict(visible_piece(chest))
    if stock:
        props[i]["stock"] = stock
    set_pieces(room, scene, "props", props)
    if handoff:
        if action == "take":
            entries.extend(pieces)
        else:
            entries.remove(piece)
        room["lastScenery"]["handoff"] = handoff


def undo_handoff(room, handoff):
    """Nunca resucitar un hallazgo ya recogido, gastado o movido por otro puesto."""
    key = handoff["key"]
    # Las salas guardadas antes de poder separar monedas usaban «piece».
    pieces = handoff.get("pieces") or [handoff["piece"]]
    entries = _container(room, key)
    if handoff["action"] == "take":
        require(all(p in entries for p in pieces), "Una pieza ya ha cambiado de manos o de sitio.")
        for piece in pieces:
            entries.remove(piece)
    else:
        piece = pieces[0]
        require(not any(p["id"] == piece["id"] for p in entries),
                "La pieza ya se encuentra en la mesa.")
        require(key == "oro" or len(entries) < 250, "Retira material antes de devolver esta pieza.")
        entries.append(piece)
