"""Importa una copia acotada del mapa 2D; no abre ni modifica expediciones."""

import base64
import binascii
import io
import re
import secrets

from PIL import Image, UnidentifiedImageError

from cartografia_mesa import MAX_SIDE, checked_edge, edge_key, integer, image_data, new_scene, numeric, require, uploaded_background


MAX_EDGES = 2 * MAX_SIDE * (MAX_SIDE + 1)


def import_art(data):
    prefix = "data:image/webp;base64,"
    require(isinstance(data, str) and data.startswith(prefix) and len(data) <= 1_000_000,
            "Ilustracion de ficha no valida.")
    try:
        with Image.open(io.BytesIO(base64.b64decode(data[len(prefix):], validate=True))) as im:
            if im.format != "WEBP" or max(im.size) > 960:
                raise ValueError()
            return image_data(im.convert("RGBA"))
    except (ValueError, binascii.Error, OSError, Image.DecompressionBombError, UnidentifiedImageError):
        require(False, "No se pudo leer una ilustracion de ficha.")


def import_pieces(raw, scene):
    require(isinstance(raw, list) and len(raw) <= 64, "Demasiadas capas del Canvas.")
    pieces = []
    for entry in raw:
        require(isinstance(entry, dict) and entry.get("kind") in ("zone", "token", "actor", "obstacle"), "Capa de NOMA no valida.")
        kind = entry["kind"]
        name = entry.get("name")
        require(isinstance(name, str) and len(name) <= 70 and type(entry.get("circle")) is bool,
                "Capa de NOMA no valida.")
        piece = dict(id=secrets.token_hex(8), kind=kind, name=name, circle=entry["circle"],
                     x=numeric(entry.get("x"), -48, scene["cols"]), y=numeric(entry.get("y"), -48, scene["rows"]),
                     w=numeric(entry.get("w"), .00001, 48), h=numeric(entry.get("h"), .00001, 48),
                     rotation=numeric(entry.get("rotation"), -360, 360))
        if kind == "zone":
            color = entry.get("color")
            require(isinstance(color, str) and re.fullmatch(r"#[a-fA-F0-9]{6}", color), "Color de zona no valido.")
            piece.update(color=color, opacity=numeric(entry.get("opacity"), 0, 1))
        else:
            life = entry.get("life")
            require(type(entry.get("contain")) is bool, "Encuadre no valido.")
            piece.update(art=import_art(entry.get("art")), contain=entry["contain"],
                         life=numeric(life, 0, 1) if life is not None else None)
        if kind == "actor":
            for key, default, low in (("maxHp", 1, 1), ("hp", 1, 0), ("cd", 4, 1), ("steps", 0, 0),
                                      ("initiative", 0, 0), ("offense", 0, 0)):
                piece[key] = integer(entry.get(key, default), low, 99)
            require(piece["hp"] <= piece["maxHp"], "La Vida actual supera el maximo.")
        pieces.append(piece)
    return pieces


def import_canvas(room, draft):
    require(isinstance(draft, dict), "No se recibió un mapa válido de NOMA.")
    name = draft.get("name")
    require(isinstance(name, str) and 0 < len(name.strip()) <= 70, "Escribe un nombre de escenario válido.")
    require(type(draft.get("vision")) is bool, "Revisa la visibilidad del mapa.")
    scene = new_scene()
    scene.update(name=name.strip(), instance=secrets.token_hex(8), published=False,
                 cols=integer(draft.get("cols"), 2, MAX_SIDE), rows=integer(draft.get("rows"), 2, MAX_SIDE),
                 vision=draft["vision"])
    raw_edges = draft.get("edges")
    require(isinstance(raw_edges, list) and len(raw_edges) <= MAX_EDGES, "Revisa los muros del escenario.")
    edges = {}
    for raw in raw_edges:
        require(isinstance(raw, dict), "Revisa los muros del escenario.")
        x, y, axis = checked_edge(scene, raw.get("x"), raw.get("y"), raw.get("axis"))
        kind, opened = raw.get("kind"), raw.get("open")
        require(kind in ("wall", "door") and type(opened) is bool and (kind == "door" or not opened),
                "Esta copia solo admite muros y puertas normales.")
        edge = dict(x=x, y=y, axis=axis, kind=kind, open=opened)
        slot = edge_key(edge)
        require(slot not in edges or edges[slot] == edge, "Hay un muro y una puerta superpuestos.")
        edges[slot] = edge
    scene["edges"] = list(edges.values())
    imported = import_pieces(draft.get("pieces", []), scene)
    scene["nomaPieces"] = [p for p in imported if p["kind"] != "actor"]
    art = uploaded_background(draft.get("background"))
    if art:
        # En NOMA 2D el fondo ocupa el rectángulo completo, no un recorte centrado.
        scene.update(background=art, backgroundFit="stretch")
    bran = room["actors"][0]
    bran.update(x=min(bran["x"], scene["cols"] - 1), y=min(bran["y"], scene["rows"] - 1))
    room.update(scene=scene, actors=[bran], counters={}, note="Copia privada de NOMA. Revisa las losas antes de mostrar la escena.")
    from encuentro_dirigido import fits, new_actor
    for p in imported:
        if p["kind"] != "actor":
            continue
        x, y, size = int(p["x"]), int(p["y"]), p["w"]
        require(size == p["h"] and x == p["x"] and y == p["y"],
                "Las criaturas necesitan una huella cuadrada alineada con las losas.")
        fits(room, None, x, y, size, True)
        template = dict(id=p["id"], name=p["name"][:44] or "Criatura", art="",
                        stats={n: {"current": p[k], "max": p[k]} for k,n in
                               (("hp","vida"), ("cd","cd"), ("steps","movimiento"),
                                ("initiative","iniciativa"), ("offense","ofensiva"))},
                        equipment=[], abilities=[], threat="")
        template["stats"]["vida"]["max"] = p["maxHp"]
        actor = new_actor(template, x, y, size, True)
        actor.update(art=p["art"], participating=False)
        room["actors"].append(actor)

