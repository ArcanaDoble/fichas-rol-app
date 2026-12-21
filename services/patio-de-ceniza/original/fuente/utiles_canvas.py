"""Material de la Forja y plantillas de escenario de la mesa dirigida."""

import base64
import binascii
import hashlib
import io
import json
import math
import secrets
from functools import lru_cache
from pathlib import Path

from PIL import Image
from cartografia_mesa import (MAX_SIDE, TableError, checked_cell, effective_fog, extent, get_scene, image_signature,
                              integer, numeric, require, set_pieces, tree_form, visible_actor)


ART = Path(__file__).resolve().parents[1] / "arte" / "utiles"
KINDS = {"rect", "circle", "hazard", "smoke", "tar", "stairs", "water", "wall", "caltrops", "mist", "void"}
MAX_TILE_REQUEST = 192 * 1024
PIGMENTS = {"ochre", "rust", "moss", "chalk"}
FACINGS = {"n", "e", "s", "w"}
SURFACE = {"strength": 0, "ambient": 0, "stroke": "solid", "pigment": "chalk", "thickness": 1}


@lru_cache(maxsize=1)
def catalogo():
    rows = json.loads((ART / "forja.json").read_text(encoding="utf-8"))
    return {row["key"]: row for row in rows}


@lru_cache(maxsize=1)
def arbolario():
    records = json.loads((ART / "arboles.json").read_text(encoding="utf-8"))
    return {record["key"]: record for record in records}


@lru_cache(maxsize=1)
def _ilustraciones():
    return frozenset(row["art"] for rows in (catalogo(), arbolario()) for row in rows.values() if row.get("art"))


def archivo_arte(nombre):
    if not isinstance(nombre, str) or nombre not in _ilustraciones():
        return None
    path = ART / nombre
    return path if path.is_file() else None


def preparar(room):
    state = room.setdefault("utiles", {})
    state.setdefault("areas", [])
    state.setdefault("items", [])
    state.setdefault("surface", dict(SURFACE))
    return state


def _casilla(scene, raw):
    require(isinstance(raw, dict), "Elige una losa del mapa.")
    return checked_cell(scene, raw.get("x"), raw.get("y"))


def _presente(room, key):
    return next((actor for actor in room["actors"] if actor["id"] == key), None)


def _visible(item, seat, gm, fog):
    if gm:
        return True
    if item.get("bearer") is not None:
        return item["bearer"] == seat
    return not item["hidden"] and (item["x"], item["y"]) not in fog


def _dentro(px, py, contour):
    inside = False
    ax, ay = contour[-1]
    for bx, by in contour:
        if (ay > py) != (by > py) and px < (bx - ax) * (py - ay) / (by - ay) + ax:
            inside = not inside
        ax, ay = bx, by
    return inside


@lru_cache(maxsize=512)
def _huella(model, x, y, width, height, angle, ratio):
    record = arbolario()[model]
    iw = min(width, height / record["ratio"])
    ih = iw * record["ratio"]
    radius = min(iw, ih) * ratio / 2
    reach = math.hypot(iw, ih) * .5
    sin, cos = math.sin(math.radians(angle)), math.cos(math.radians(angle))
    canopy, trunk = set(), set()
    for cy in range(math.ceil(y - reach), math.floor(y + reach) + 1):
        for cx in range(math.ceil(x - reach), math.floor(x + reach) + 1):
            dx, dy = cx - x, cy - y
            u, v = (dx * cos + dy * sin) / iw + .5, (-dx * sin + dy * cos) / ih + .5
            if 0 <= u <= 1 and 0 <= v <= 1 and _dentro(u, v, record["canopy"]):
                canopy.add((cx, cy))
            if dx * dx + dy * dy <= radius * radius:
                trunk.add((cx, cy))
    # Cada árbol tiene al menos un apoyo en la cartografía discreta.
    foot = (math.floor(x + .5), math.floor(y + .5))
    trunk.add(foot)
    return frozenset(canopy | trunk), frozenset(trunk)


def _partes(tree):
    if not tree.get("arbol"):
        cell = frozenset({(tree["x"], tree["y"])})
        return cell, cell
    return _huella(tree["arbol"], tree["x"] + tree["dx"], tree["y"] + tree["dy"],
                   tree["width"], tree["height"], tree["angle"], tree["trunk"])


def arboles_opacos(scene, actor):
    result = set()
    observer = extent(actor) if actor else set()
    for tree in scene["props"]:
        if tree["kind"] == "tree" and not tree.get("hidden"):
            canopy, trunk = _partes(tree)
            under = not canopy.isdisjoint(observer)
            result.update(trunk if tree.get("vision") == "trunk" or under else canopy)
    return result


def sombras(room, scene, observer, *, fog=None):
    """Apoyos que cortan los rayos desde este puesto. Nunca enviar la silueta oculta."""
    cells = arboles_opacos(scene, observer)
    for actor in room["actors"]:
        if not actor.get("blocksVision") or actor["hidden"]:
            continue
        if observer and actor["id"] == observer["id"]:
            continue
        if fog is None or visible_actor(actor, fog):
            cells.update(extent(actor))
    if fog is not None:
        cells.difference_update(fog)
    return {(x, y) for x, y in cells if 0 <= x < scene["cols"] and 0 <= y < scene["rows"]}


def arboles_solidos(scene, ver_secretos=False):
    result = set()
    for tree in scene["props"]:
        if tree["kind"] == "tree" and (ver_secretos or not tree.get("hidden")):
            result.update(_partes(tree)[1])
    return result


@lru_cache(maxsize=16)
def _hojas(model):
    with Image.open(ART / arbolario()[model]["art"]) as image:
        return image.convert("RGBA")


@lru_cache(maxsize=768)
def _recorte(model, dx, dy, width, height, angle):
    image = _hojas(model)
    ratio = arbolario()[model]["ratio"]
    iw = min(width, height / ratio)
    ih = iw * ratio
    cos, sin = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    # Transforma sólo la losa descubierta, incluido el giro del mismo arte.
    size = 72
    kx, ky = image.width / iw, image.height / ih
    x0, y0 = dx - .5, dy - .5
    geometry = (kx*cos/size, kx*sin/size, image.width/2+kx*(cos*x0+sin*y0),
                -ky*sin/size, ky*cos/size, image.height/2+ky*(-sin*x0+cos*y0))
    tile = image.transform((size,size),Image.Transform.AFFINE,geometry,Image.Resampling.BILINEAR)
    if tile.getchannel("A").getextrema()[1] < 6:
        return None
    stream = io.BytesIO()
    tile.save(stream,"WEBP",quality=82,method=2)
    data = stream.getvalue()
    return hashlib.sha256(data).hexdigest()[:16], "data:image/webp;base64,"+base64.b64encode(data).decode("ascii")


def _ramas_visibles(scene, fog, feet):
    views = []
    for tree in scene["props"]:
        if not tree.get("arbol") or tree.get("hidden") or (tree["x"],tree["y"]) not in fog:
            continue
        tx, ty = tree["x"]+tree["dx"], tree["y"]+tree["dy"]
        width, height, angle = tree["width"], tree["height"], tree["angle"]
        reach = math.hypot(width, height)/2 + .5
        below = not _partes(tree)[0].isdisjoint(feet)
        for y in range(max(0,math.ceil(ty-reach)), min(scene["rows"],math.floor(ty+reach)+1)):
            for x in range(max(0,math.ceil(tx-reach)), min(scene["cols"],math.floor(tx+reach)+1)):
                if (x, y) in fog:
                    continue
                crop = _recorte(tree["arbol"], round(x-tx,5),round(y-ty,5),width,height,angle)
                if crop:
                    views.append({"x":x,"y":y,"key":crop[0],"image":crop[1],"under":below})
    return views


def proyectar(room, gm, seat="bran"):
    if not gm and not get_scene(room)["published"]:
        return {"items": [], "areas": []}
    state = preparar(room)
    fog = set() if gm else effective_fog(room, seat)
    items = []
    for item in state["items"]:
        if _visible(item, seat, gm, fog):
            rec = {**item, "card": catalogo()[item["key"]]}
            if not gm:
                rec.pop("hidden", None)
            items.append(rec)
    scene = get_scene(room)
    observers = [a for a in room["actors"] if gm or a["id"] == seat]
    feet = {c for a in observers for c in extent(a)}
    observer = observers[0] if not gm and observers else None
    shade = [list(c) for c in sorted(sombras(room, scene, observer, fog=None if gm else fog))]
    below = [p["id"] for p in scene["props"] if p.get("arbol") and
             (gm or not p.get("hidden") and (p["x"], p["y"]) not in fog) and not _partes(p)[0].isdisjoint(feet)]
    if gm:
        trees = [{k: t[k] for k in ("key", "name", "art", "ratio")} for t in arbolario().values()]
        undo = state.get("undoArea")
        return {"items": items, "areas": state["areas"], "surface": state["surface"], "under": below, "shade": shade,
                **({"undoArea": undo["key"]} if undo else {}),
                "catalog": list(catalogo().values()), "trees": trees}
    areas = []
    floor = effective_fog(room, seat, surface=True) if scene["vision"] else fog
    for area in state["areas"]:
        if area["hidden"]:
            continue
        cover = floor if area["kind"] in ("smoke", "mist") else fog
        cells = [c for c in area["cells"] if tuple(c) not in cover]
        if cells:
            rec = {"kind": area["kind"], "cells": cells, "pigment": area["pigment"], "facing": area["facing"]}
            if area.get("texture"):
                rec["texture"] = area["texture"]
            if len(cells) == len(area["cells"]):
                rec["name"] = area.get("name", "")
            areas.append(rec)
    branches = _ramas_visibles(scene,fog,feet) if fog else []
    return {"items": items, "areas": areas, "surface": state["surface"], "under": below,
            "branches": branches, "shade": shade}


def _cells(kind, start, end):
    x1, x2 = sorted((start[0], end[0]))
    y1, y2 = sorted((start[1], end[1]))
    result = []
    for y in range(y1, y2 + 1):
        for x in range(x1, x2 + 1):
            if kind == "circle":
                dx = (2 * x - x1 - x2) / (x2 - x1 + 1)
                dy = (2 * y - y1 - y2) / (y2 - y1 + 1)
                if dx * dx + dy * dy > 1:
                    continue
            result.append([x, y])
    return result


def _tile_texture(value):
    """Una muestra repetible de una loseta. Reimprimirla descarta los metadatos del archivo."""
    header = "data:image/webp;base64,"
    require(isinstance(value, str) and value.startswith(header) and len(value) <= MAX_TILE_REQUEST,
            "La textura debe ser una muestra WebP pequeña.")
    try:
        data = base64.b64decode(value[len(header):], validate=True)
        with Image.open(io.BytesIO(data), formats=["WEBP"]) as img:
            require(1 <= img.width == img.height <= 512 and not img.is_animated,
                    "La textura debe ser cuadrada, de una sola imagen y de hasta 512 píxeles.")
            out = io.BytesIO()
            img.convert("RGBA").save(out, "WEBP", quality=86, method=4)
    except TableError:
        raise
    except (ValueError, binascii.Error, OSError, Image.DecompressionBombError) as exc:
        raise TableError("No se ha podido leer la textura de la losa.") from exc
    result = header + base64.b64encode(out.getvalue()).decode("ascii")
    require(len(result) <= MAX_TILE_REQUEST, "Elige una muestra más ligera.")
    return result


def _trazo(scene, raw):
    require(isinstance(raw, list) and 0 < len(raw) <= MAX_SIDE ** 2, "Pinta al menos una losa.")
    def one(cell):
        require(isinstance(cell, list) and len(cell) == 2, "Revisa las losas de la zona.")
        return checked_cell(scene, *cell)
    return {one(c) for c in raw}


def _nuevos_muros(previous, updated, actors):
    from cartografia_mesa import painted_walls
    added = painted_walls(updated) - painted_walls(previous)
    require(not added or all(added.isdisjoint(extent(actor)) for actor in actors),
            "Mueve primero las peanas que quedarían dentro del muro.")


def _suelo_libre(zone, actors):
    if zone["kind"] == "void" and not zone["hidden"]:
        cut = {tuple(c) for c in zone["cells"]}
        require(all(cut.isdisjoint(extent(actor)) for actor in actors),
                "Mueve primero las peanas que descansan sobre esas losas.")


def _area(scene, areas, cmd, actors=()):
    key = cmd.get("id")
    area = None
    if key is not None:
        area = next((a for a in areas if a["id"] == key), None)
        require(area is not None, "La plantilla ya se ha retirado.")
    if cmd["op"] == "util.areaRetirar":
        require(area is not None, "Elige la plantilla que vas a retirar.")
        areas.remove(area)
        return
    require(area is not None or len(areas) < 64, "Retira una plantilla antes de añadir otra.")
    kind = cmd.get("kind", area.get("kind") if area else None)
    hidden = cmd.get("hidden", area.get("hidden", False) if area else False)
    pigment = cmd.get("pigment", area.get("pigment", "ochre") if area else "ochre")
    facing = cmd.get("facing", area.get("facing", "n") if area else "n")
    name = cmd.get("name", area.get("name", "") if area else "")
    require(isinstance(kind, str) and kind in KINDS, "Elige un tipo de zona.")
    require(type(hidden) is bool and isinstance(pigment, str) and pigment in PIGMENTS, "Revisa la tinta y la visibilidad.")
    require(isinstance(facing, str) and facing in FACINGS, "Elige la dirección de la escalera.")
    require(isinstance(name, str) and len(name.strip()) <= 60, "Usa un nombre de hasta 60 caracteres.")
    if "shift" in cmd:
        shift = cmd["shift"]
        require(area is not None and "cells" not in cmd and isinstance(shift,list)
                and len(shift) == 2 and all(type(v) is int for v in shift), "Indica como mover la zona.")
        dx,dy = shift
        cells = [list(checked_cell(scene,x+dx,y+dy)) for x,y in area["cells"]]
        start,end = ([x+dx,y+dy] for x,y in (area["from"], area["to"]))
    elif "cells" in cmd:
        incoming = _trazo(scene, cmd["cells"])
        operation = cmd.get("paint", "replace")
        require(operation in ("replace", "add", "erase"), "Elige cómo editar las losas.")
        before = {tuple(c) for c in area["cells"]} if area else set()
        painted = before | incoming if operation == "add" else before - incoming if operation == "erase" else incoming
        require(painted, "No puedes quitar la última losa con el pincel. Usa Retirar zona.")
        cells = [list(c) for c in sorted(painted)]
        start = (min(x for x,y in painted), min(y for x,y in painted))
        end = (max(x for x,y in painted), max(y for x,y in painted))
    elif "from" in cmd or "to" in cmd:
        start, end = _casilla(scene, cmd.get("from")), _casilla(scene, cmd.get("to"))
        cells = _cells("circle" if cmd.get("shape") == "circle" else kind, start, end)
    else:
        require(area is not None, "Marca una zona sobre el tablero.")
        start, end, cells = area["from"], area["to"], area["cells"]
    values = {"kind": kind, "from": list(start), "to": list(end), "facing": facing,
              "pigment": pigment, "hidden": hidden, "cells": cells, "name": name.strip()}
    _suelo_libre(values, actors)
    texture = area.get("texture") if area and kind == "rect" else None
    if "texture" in cmd and cmd["texture"] is not None:
        require(kind == "rect", "La textura se aplica a una zona de suelo.")
        ref = cmd["texture"]
        if isinstance(ref, str) and len(ref) < 80:
            texture = next((z["texture"] for z in areas
                            if z.get("texture") and image_signature(z["texture"]) == ref), None)
            require(texture is not None, "Vuelve a elegir la textura de la zona.")
        else:
            texture = _tile_texture(ref)
    elif "texture" in cmd:
        texture = None
    if texture:
        total = len(texture) + sum(len(z.get("texture", "")) for z in areas if z is not area)
        require(total <= 2 * 1024 * 1024, "Quita alguna textura de este escenario antes de añadir más.")
        values["texture"] = texture
    if area is None:
        areas.append({"id": secrets.token_hex(8), **values})
    else:
        area.pop("texture", None)
        area.update(values)


def _publicar_areas(areas, updated, actors):
    _nuevos_muros(areas, updated, actors)
    # El lienzo 2D conserva referencias a cada zona durante un arrastre.
    by_id = {z["id"]: z for z in areas}
    for z in updated:
        original = by_id.get(z["id"])
        if original is not None and original != z:
            original.clear()
            original.update(z)
    areas[:] = [by_id.get(z["id"], z) for z in updated]


def _editar_zonas(scene, state, cmd, actors):
    """Un trazo es una sola revisión. La goma levanta sólo la capa superior de cada casilla."""
    # La goma puede descubrir un muro bajo una peana. Validar en una copia
    # antes de publicar para que un trazo rechazado no cambie las capas.
    zones = [dict(z) for z in state["areas"]]
    op = cmd["op"]
    if op == "util.areaDeshacer":
        undo = state.get("undoArea")
        require(undo and undo["key"] == cmd.get("key"), "Ese trazo ya no es el último.")
        previous = [z for z in zones if z["id"] not in undo["changed"]]
        for i, old in undo["before"]:
            for corner in (old["from"], old["to"]):
                checked_cell(scene, *corner)
            _suelo_libre(old, actors)
            previous.insert(i, old)
        _publicar_areas(state["areas"], previous, actors)
        state.pop("undoArea")
        return
    before = state["areas"]
    if op == "util.areaGoma":
        pending = _trazo(scene, cmd.get("cells"))
        target = cmd.get("id")
        for z in reversed(zones):
            if target is not None and z["id"] != target:
                continue
            cut = {tuple(c) for c in z["cells"]} & pending
            if not cut:
                continue
            pending -= cut
            if len(cut) == len(z["cells"]):
                zones.remove(z)
            else:
                _area(scene, zones, {"op": "util.area", "id": z["id"], "paint": "erase",
                                     "cells": [list(c) for c in cut]}, actors)
            if not pending or target is not None:
                break
    else:
        _area(scene, zones, cmd, actors)
    # Guardar sólo las piezas tocadas y su orden. Ninguna imagen retirada sale en la proyección.
    after = {z["id"]: z for z in zones}
    old = [(i, dict(z)) for i, z in enumerate(before) if after.get(z["id"]) != z]
    added = set(after) - {z["id"] for z in before}
    if old or added:
        _publicar_areas(before, zones, actors)
        state["undoArea"] = {"key": secrets.token_hex(8), "before": old,
                             "changed": [z["id"] for _, z in old] + list(added)}


def _donde(room, cmd, gm, seat, fog, before):
    target = cmd.get("bearer")
    if target is not None:
        actor = _presente(room, target)
        require(actor is not None and (gm or visible_actor(actor, fog)), "Elige una peana visible.")
        if not gm:
            require(target == seat or before == seat, "Sólo puedes recoger para tu propia peana.")
        return {"bearer": target, "hidden": False}
    x, y = _casilla(get_scene(room), cmd)
    require(gm or (x, y) not in fog, "Esa losa está cubierta.")
    hidden = cmd.get("hidden", False)
    require(type(hidden) is bool and (not hidden or gm), "Sólo el máster puede dejar material en secreto.")
    return {"x": x, "y": y, "hidden": hidden,
            "dx": numeric(cmd.get("dx", 0), -.43, .43), "dy": numeric(cmd.get("dy", 0), -.43, .43)}


def _arbol(room, cmd):
    scene = get_scene(room)
    key = cmd.get("id")
    old = next((p for p in scene["props"] if p.get("arbol") and p["id"] == key), None)
    require(key is None or old is not None, "Ese árbol ya se ha retirado.")
    if cmd["op"] == "util.arbolRetirar":
        require(old is not None, "Elige el árbol que vas a levantar.")
        set_pieces(room, scene, "props", [p for p in scene["props"] if p is not old])
        return
    model, vision = cmd.get("model"), cmd.get("vision", "canopy")
    require(isinstance(model, str) and model in arbolario(), "Elige un árbol del muestrario.")
    require(vision in ("trunk", "canopy"), "Elige copa o tronco para la visión.")
    x, y = _casilla(scene, cmd)
    hidden, snap = cmd.get("hidden", False), cmd.get("snap", True)
    require(type(hidden) is bool and type(snap) is bool, "Revisa la visibilidad y el encaje.")
    record = arbolario()[model]
    name = cmd.get("name", record["name"])
    require(isinstance(name, str) and 0 < len(name.strip()) <= 65, "Escribe un nombre breve para el árbol.")
    tree = {"kind": "tree", "id": key or secrets.token_hex(8), "arbol": model, "name": name.strip(),
            "art": record["art"], "ratio": record["ratio"], "x": x, "y": y, "vision": vision, "snap": snap,
            "dx": 0 if snap else numeric(cmd.get("dx", 0), -.49, .49),
            "dy": 0 if snap else numeric(cmd.get("dy", 0), -.49, .49),
            "width": numeric(cmd.get("width", 2), .25, 12), "height": numeric(cmd.get("height", 2), .25, 12),
            "angle": numeric(cmd.get("angle", 0), -360, 360), "trunk": numeric(cmd.get("trunk", .35), .1, 1),
            "hidden": hidden}
    require(all(p is old or p.get("style") in ("focus", "cold") or (p["x"], p["y"]) != (x, y) for p in scene["props"]),
            "El apoyo de esa losa ya tiene una pieza de escenario.")
    require(old or len(scene["props"]) < 220, "Levanta otra pieza de escenario antes de plantar.")
    trunk = _partes(tree)[1]
    require(hidden or all(a.get("hidden") or extent(a).isdisjoint(trunk) for a in room["actors"]),
            "El tronco necesita una losa libre. La copa sí puede pasar sobre una peana.")
    if old:
        tree["form"] = tree_form(old)
        trees = [tree if p is old else p for p in scene["props"]]
    else:
        trees = [*scene["props"], tree]
    set_pieces(room, scene, "props", trees)


def aplicar(room, cmd, gm, seat="bran"):
    state = preparar(room)
    scene = get_scene(room)
    require(gm or scene["published"], "El escenario está en preparación.")
    op = cmd.get("op")
    if op in ("util.arbol", "util.arbolRetirar"):
        require(gm, "Los árboles los prepara el máster.")
        _arbol(room, cmd)
        return
    if op == "util.apariencia":
        require(gm, "El acabado del mapa lo prepara el máster.")
        stroke, pigment = cmd.get("stroke"), cmd.get("pigment")
        require(isinstance(stroke, str) and stroke in ("solid", "dash", "dot"), "Elige un trazo.")
        require(isinstance(pigment, str) and pigment in PIGMENTS, "Elige el color de las juntas.")
        state["surface"] = {
            "stroke": stroke, "pigment": pigment, "ambient": integer(cmd.get("ambient"), 0, 75),
            "strength": integer(cmd.get("strength"), 0, 100), "thickness": integer(cmd.get("thickness"), 1, 5),
        }
        return
    if op in ("util.area", "util.areaRetirar", "util.areaGoma", "util.areaDeshacer"):
        require(gm, "La escenografía la prepara el máster.")
        _editar_zonas(scene, state, cmd, room["actors"])
        return
    items = state["items"]
    fog = set() if gm else effective_fog(room, seat)
    if op == "util.crear":
        require(gm, "La Forja la prepara el máster.")
        key = cmd.get("key")
        require(isinstance(key, str) and key in catalogo(), "Elige una pieza de la Forja.")
        require(len(items) < 250, "Retira material antes de crear otra pieza.")
        place = _donde(room, cmd, gm, seat, fog, None)
        items.append({"id": secrets.token_hex(8), "key": key, **place})
        return
    require(op in ("util.mover", "util.retirar"), "Ese gesto no pertenece al estuche.")
    item = next((i for i in items if i["id"] == cmd.get("id")), None)
    require(item is not None and _visible(item, seat, gm, fog), "La pieza ya no está disponible.")
    if op == "util.retirar":
        require(gm, "Sólo el máster puede retirar esta pieza.")
        items.remove(item)
        return
    place = _donde(room, cmd, gm, seat, fog, item.get("bearer"))
    for key in ("bearer", "x", "y", "hidden", "dx", "dy"):
        item.pop(key, None)
    item.update(place)


def cabe(room, cols, rows):
    state = room.get("utiles") or {}
    scene = get_scene(room)
    for tree in scene["props"]:
        if tree.get("arbol") and any(
            0 <= x < scene["cols"] and 0 <= y < scene["rows"] and (x >= cols or y >= rows)
            for x, y in _partes(tree)[0]
        ):
            return False
    return all(
        x < cols and y < rows
        for a in state.get("areas", []) for x, y in (a["from"], a["to"])
    ) and all(
        i.get("bearer") is not None or i["x"] < cols and i["y"] < rows
        for i in state.get("items", [])
    )


def recoger_al_mover(room, actor_id):
    actor = _presente(room, actor_id)
    if not actor or actor.get("hidden"):
        return
    feet = extent(actor)
    if actor.get("kind") == "hero":
        feet = feet - effective_fog(room, actor_id)
    for item in room.get("utiles", {}).get("items", []):
        if item.get("bearer") is None and not item["hidden"] and (item["x"], item["y"]) in feet:
            item.pop("x")
            item.pop("y")
            item.pop("dx", None)
            item.pop("dy", None)
            item["bearer"] = actor_id

