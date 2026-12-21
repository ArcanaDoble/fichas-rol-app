"""Cartografía del Patio. La proyección pública se calcula antes de salir del servidor."""

import base64
import binascii
import hashlib
import io
import math
import secrets
from contextlib import contextmanager
from contextvars import ContextVar
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps, UnidentifiedImageError

from terreno_mesa import MAX_SIDE, blockers as terrain_blockers, edit_terrain, visible_zones
import trazos_mesa as ink

MAP_SIDE = 5376
MAP_BYTES = 12 * 1024 * 1024
FOREST = "atlas:bosque-llano"
OLD_FOREST_HASH = "fc85868dbad39a0e86289c5380a54426fb97162377ddf4d458c4442e6d4e5a9b"


@lru_cache(maxsize=8)
def image_signature(data):
    return hashlib.sha256(data.encode("ascii")).hexdigest()


class TableError(ValueError):
    pass


def require(ok, message):
    if not ok:
        raise TableError(message)


def integer(value, low, high, message="El valor está fuera de los límites de la mesa."):
    require(type(value) is int and low <= value <= high, message)
    return value


def numeric(value, low, high):
    require(
        type(value) in (int, float) and math.isfinite(value) and low <= value <= high,
        "La posición de la pieza no es válida.",
    )
    return round(value, 5)


def new_scene():
    return {
        "name": "Patio de Ceniza",
        "instance": "patio-inicial",
        "cols": 6,
        "rows": 4,
        "published": True,
        "vision": False,
        "radius": 5,
        "background": None,
        "fog": [],
        "edges": [],
        "lines": [],
        "props": [],
        "terrainZones": [],
    }


def get_scene(room):
    if "scene" not in room:
        room["scene"] = new_scene()
    else:
        for field, default in new_scene().items():
            room["scene"].setdefault(field, default)
    # Las primeras salas y preparaciones guardaron la copia de 1600 px dentro de la escena.
    art = room["scene"]["background"]
    if art and len(art) == 951503 and image_signature(art) == OLD_FOREST_HASH:
        room["scene"]["background"] = FOREST
    return room["scene"]


def checked_cell(scene, x, y):
    return (integer(x, 0, scene["cols"] - 1), integer(y, 0, scene["rows"] - 1))


def pose_cell(pose):
    """El centro de la primera losa del mundo físico es (0, 0)."""
    return math.floor(pose["x"] + 0.5), math.floor(pose["y"] + 0.5)


def checked_edge(scene, x, y, axis):
    require(axis in ("h", "v"), "Elige un canto de la losa.")
    return (integer(x, 0, scene["cols"] - (axis == "h")), integer(y, 0, scene["rows"] - (axis == "v")), axis)


def edge_key(edge):
    return edge["x"], edge["y"], edge["axis"]


def extent(a):
    n = max(1, int(a.get("size", 1)))
    return {(x, y) for x in range(a["x"], a["x"] + n) for y in range(a["y"], a["y"] + n)}


def gap(a, b):
    """Distancia en pasos hasta la losa más próxima de una base cuadrada."""
    i, j = max(1, int(a["size"])) - 1, max(1, int(b["size"])) - 1
    return max(0, *(max(b[k] - a[k] - i, a[k] - b[k] - j) for k in ("x", "y")))


def large_contact(a, b, edges):
    """§6.1. El Toque sólo cruza una junta practicable, nunca una puerta cerrada."""
    if (a["size"] >= 1) == (b["size"] >= 1) or gap(a, b) != 1:
        return False
    if not edges:
        return True
    return any(max(abs(x - u), abs(y - v)) == 1 and clear_line((x, y), (u, v), edges, ())
               for x, y in extent(a) for u, v in extent(b))


def duelists(room, actor, edges=None):
    """El vínculo guardado es sólo de casilla compartida. Una base Grande
    puede tener varios rivales y perderlos al moverse, caer o cerrar una puerta."""
    if not actor.get("hp") or actor.get("hidden"):
        return []
    if edges is None:
        edges = blocked_edges(get_scene(room), travel=True)
    return [b["id"] for b in room["actors"]
            if b["kind"] != actor["kind"] and not b["hidden"] and b["hp"]
            and (b["id"] == actor.get("duel") or large_contact(actor, b, edges))]


EDGE_FINISH = {"wall": ("stone", "window", "fence"), "door": ("gate", "wicket", "grate")}
SEE_THROUGH = ("window", "fence", "grate")


def blocked_edges(scene, *, travel=False):
    """Los huecos dejan pasar los rayos. Sólo una hoja abierta deja pasar la peana."""
    return frozenset(
        key(e) for group, key in (("edges", edge_key), ("lines", ink.segment))
        for e in scene.get(group, ())
        if (e["kind"] == "wall" or not e["open"]) and (travel or e.get("style") not in SEE_THROUGH)
    )


def crossed(x, y, dx, dy, edges):
    if dx:
        vx = x + (dx > 0)
        if (vx, y, "v") in edges or dy and (vx, y + dy, "v") in edges:
            return True
    if dy:
        hy = y + (dy > 0)
        if (x, hy, "h") in edges or dx and (x + dx, hy, "h") in edges:
            return True
    return False


def clear_line(start, end, edges, opaque, offset=(0, 0), tip=(0, 0)):
    """Cruces desde una peana o un foco desplazado dentro de la losa."""
    x, y = start
    ex, ey = end
    traces = ink.strokes(frozenset(edges))
    if traces and ink.intersects(x + .5 + offset[0], y + .5 + offset[1],
                                 ex + .5 + tip[0], ey + .5 + tip[1], traces):
        return False
    nx, ny = abs(ex - x), abs(ey - y)
    sx, sy = (1 if ex > x else -1), (1 if ey > y else -1)
    ox, oy = offset[0] * sx, offset[1] * sy
    width, height = nx + tip[0] * sx - ox, ny + tip[1] * sy - oy
    ix = iy = 0
    while ix < nx or iy < ny:
        vx, vy = (0.5 + ix - ox) * height, (0.5 + iy - oy) * width
        dx = sx if ix < nx and (iy == ny or vx <= vy + 1e-10) else 0
        dy = sy if iy < ny and (ix == nx or vy <= vx + 1e-10) else 0
        if crossed(x, y, dx, dy, edges):
            return False
        x += dx
        y += dy
        ix += bool(dx)
        iy += bool(dy)
        if (x, y) != end and (x, y) in opaque:
            return False
    return True


vision_seat = ContextVar("puesto_de_vision", default="bran")
vision_room = ContextVar("sala_de_vision", default=None)


@contextmanager
def punto_de_vista(room,seat):
    seat_token=vision_seat.set(seat)
    room_token=vision_room.set(room)
    try:
        yield
    finally:
        vision_room.reset(room_token)
        vision_seat.reset(seat_token)


def painted_walls(areas):
    """Gana la superficie superior visible, excepto los huecos sin apoyo."""
    walls, holes = set(), set()
    for zone in areas:
        if zone.get("hidden"):
            continue
        kind = zone["kind"]
        if kind == "wall":
            walls.update(map(tuple, zone["cells"]))
        elif kind == "void":
            holes.update(map(tuple, zone["cells"]))
        elif kind in ("water", "stairs", "hazard") or kind == "rect" and zone.get("texture"):
            walls.difference_update(map(tuple, zone["cells"]))
    return walls - holes


def wall_cells(room):
    return painted_walls(room.get("utiles", {}).get("areas", ()))


def smoke_cells(room):
    """La conectividad pertenece a las losas, incluso si se pintaron por separado."""
    cells = {tuple(c) for area in room.get("utiles", {}).get("areas", [])
             if area["kind"] in ("smoke", "mist") and not area.get("hidden") for c in area["cells"]}
    for cloud in room.get("magia", {}).get("nieblas", []):
        cells.update((cloud["x"] + dx, cloud["y"] + dy)
                     for dx in range(cloud["n"]) for dy in range(cloud["n"]))
    return frozenset(cells)


@lru_cache(maxsize=64)
def smoke_groups(cells):
    """Dos islas que sólo se tocan por una esquina conservan interiores distintos."""
    groups = {}
    for start in cells:
        if start in groups:
            continue
        groups[start] = start
        stack = [start]
        while stack:
            x, y = stack.pop()
            for other in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if other in cells and other not in groups:
                    groups[other] = start
                    stack.append(other)
    return groups


def same_air(start, end, groups):
    if start in groups or end in groups:
        return groups.get(start) == groups.get(end)
    return not groups or clear_line(start, end, (), groups)


def effective_fog(room, seat=None, *, surface=False):
    """El frente de la nube se puede pisar sin descubrir nada de su contenido."""
    scene = get_scene(room)
    concealed = {tuple(cell) for cell in scene["fog"]}
    if not scene["vision"]:
        return concealed
    seat = seat or vision_seat.get()
    hero = next((a for a in room["actors"] if a["id"] == seat), None)
    if not hero:
        return {(x, y) for x in range(scene["cols"]) for y in range(scene["rows"])}
    from utiles_canvas import sombras
    masonry = wall_cells(room)
    opaque = sombras(room, scene, hero) | terrain_blockers(scene) | masonry
    lights = frozenset(
        (p["x"], p["y"], p.get("radius", 3), p.get("dx", 0), p.get("dy", 0))
        for p in scene["props"]
        if p["kind"] == "light" and not p.get("hidden") and (p["x"], p["y"]) not in masonry
    )
    hidden, front = obscured(
        scene["cols"],
        scene["rows"],
        scene["radius"],
        frozenset(extent(hero)),
        frozenset(blocked_edges(scene)),
        frozenset(opaque),
        lights,
        smoke_cells(room),
    )
    return concealed | (hidden - front if surface else hidden)


@lru_cache(maxsize=64)
def obscured(cols, rows, sight, origins, walls, opaque, lights, clouds):
    # La luz y los ojos comparten los cantos. Una nube sigue siendo visible
    # desde fuera, pero la primera losa tampoco deja ver figuras ni alijos.
    groups = smoke_groups(clouds)
    solid = opaque | clouds

    def reaches(src, dest, offset=(0, 0)):
        if src in groups:
            return groups.get(dest) == groups[src] and clear_line(src, dest, walls, opaque, offset)
        return clear_line(src, dest, walls, solid, offset)

    lit = set()
    for lx, ly, radius, dx, dy in lights:
        light = (lx, ly)
        origin = lx + dx, ly + dy
        for x in range(max(0, lx - radius), min(cols, lx + radius + 1)):
            for y in range(max(0, ly - radius), min(rows, ly + radius + 1)):
                if (x, y) not in lit and math.dist(origin, (x, y)) <= radius and reaches(light, (x, y), (dx, dy)):
                    lit.add((x, y))

    hidden, front = set(), set()
    for x in range(cols):
        for y in range(rows):
            dest = (x, y)
            edge = False
            for src in origins:
                if dest not in lit and math.dist(src, dest) > sight:
                    continue
                if reaches(src, dest):
                    if src in groups or dest not in groups:
                        break
                    edge = True
                elif (src in groups and dest not in groups
                      and max(abs(src[0]-x), abs(src[1]-y)) == 1
                      and clear_line(src, dest, walls, opaque)):
                    # Al salir se distingue el suelo contiguo. Probar todos los
                    # apoyos de una peana grande antes de darlo por cubierto.
                    edge = True
            else:
                hidden.add(dest)
                if edge:
                    front.add(dest)
    return frozenset(hidden), frozenset(front)


def visible_actor(actor, fog):
    if actor["hidden"]:
        return False
    seat=vision_seat.get()
    if actor["id"]==seat:
        return True
    if extent(actor).issubset(fog):
        return False
    room=vision_room.get()
    if room and room.get("magia",{}).get("nieblas"):
        from hechizos_mesa import vision_humo
        origin=next((a for a in room["actors"] if a["id"]==seat),None)
        return bool(origin and vision_humo(room,origin,actor))
    return True


def check_travel(scene, actor, x, y, pieces=(), *, room=None):
    edges = blocked_edges(scene, travel=True)
    from utiles_canvas import arboles_solidos
    solids=arboles_solidos(scene) | terrain_blockers(scene)
    if room is not None:
        solids |= wall_cells(room)
    for other in pieces:
        if other["id"] != actor["id"] and other["hidden"] == actor["hidden"]:
            solids.update(extent(other))
    if not edges and not solids:
        return
    dx, dy = x - actor["x"], y - actor["y"]
    require(
        all(clear_line((a, b), (a + dx, b + dy), edges, solids) for a, b in extent(actor)),
        "Otra peana, un obstáculo o un canto cerrado corta el paso.",
    )


def fits_terrain(scene, cells):
    from utiles_canvas import arboles_solidos
    require(not cells.intersection(arboles_solidos(scene) | terrain_blockers(scene)), "La peana necesita losas libres.")
    walls = blocked_edges(scene, travel=True)
    require(not ink.under_foot(cells, ink.strokes(walls)), "La pared cruza el centro de la peana.")
    require(
        all(
            ((x + 1, y) not in cells or (x + 1, y, "v") not in walls)
            and ((x, y + 1) not in cells or (x, y + 1, "h") not in walls)
            for x, y in cells
        ),
        "Una peana grande no puede quedar a ambos lados de un muro o de una puerta cerrada.",
    )


def checked_pose(raw, scene):
    require(isinstance(raw, dict), "Falta la posición física de la pieza.")
    quat = raw.get("q")
    require(isinstance(quat, list) and len(quat) == 4, "La orientación de la pieza no es válida.")
    quat = [numeric(v, -1.001, 1.001) for v in quat]
    mag = math.sqrt(sum(v * v for v in quat))
    require(0.95 < mag < 1.05, "La orientación de la pieza no es válida.")
    # La ficha de clase y sus cajones reposan también fuera de las casillas.
    return {
        "x": numeric(raw.get("x"), -64, scene["cols"] + 64),
        "y": numeric(raw.get("y"), -64, scene["rows"] + 64),
        "z": numeric(raw.get("z"), -2, 16),
        "q": [round(v / mag, 6) for v in quat],
    }


def image_data(image):
    stream = io.BytesIO()
    if image.mode == "RGB" and image.width * image.height > 2_500_000:
        image.save(stream, "JPEG", quality=93, subsampling=0)
        mime = "jpeg"
    else:
        image.save(stream, "WEBP", quality=90, method=4)
        mime = "webp"
    return f"data:image/{mime};base64," + base64.b64encode(stream.getvalue()).decode("ascii")


def uploaded_background(data):
    if data is None:
        return None
    allowed = {"data:image/" + suffix + ";base64" for suffix in ("png", "jpeg", "webp")}
    require(isinstance(data, str) and len(data) <= 4 * ((MAP_BYTES + 2) // 3) + 32, "Usa un mapa comprimido de hasta 12 MB.")
    prefix, sep, encoded = data.partition(",")
    require(sep and prefix in allowed, "Selecciona un fondo PNG, JPEG o WebP.")
    try:
        binary = base64.b64decode(encoded, validate=True)
        require(len(binary) <= MAP_BYTES, "Usa un mapa comprimido de hasta 12 MB.")
        with Image.open(io.BytesIO(binary)) as source:
            require(
                source.format in ("PNG", "JPEG", "WEBP") and source.width * source.height <= 32_000_000,
                "El fondo admite imágenes de hasta 32 megapíxeles.",
            )
            source.thumbnail((MAP_SIDE, MAP_SIDE), Image.Resampling.LANCZOS)
            return image_data(ImageOps.exif_transpose(source).convert("RGB"))
    except (binascii.Error, UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError) as exc:
        if isinstance(exc, TableError):
            raise
        raise TableError("No se pudo leer esta imagen.") from None


@lru_cache(maxsize=8)
def board_background(data, cols, rows, fit):
    """Prepara la lámina en el plano de las losas, antes de cámara y niebla."""
    if data == FOREST:
        data = forest_map()
    if not data or fit == "stretch":
        return data
    with Image.open(io.BytesIO(base64.b64decode(data.split(",", 1)[1]))) as source:
        if source.width * rows == source.height * cols:
            return data
        # Un píxel por unidad en los dos ejes, incluso en los tableros más estrechos.
        # Compatibilidad con los clientes que reciben el fondo ya encajado en el JSON.
        pitch = min(max(source.size), 1600) / max(cols, rows)
        size = (max(1, round(cols * pitch)), max(1, round(rows * pitch)))
        if fit == "cover":
            return image_data(ImageOps.fit(source, size, Image.Resampling.LANCZOS))
        scale = min(size[0] / source.width, size[1] / source.height)
        illustration = source.resize(
            (max(1, round(source.width * scale)), max(1, round(source.height * scale))),
            Image.Resampling.LANCZOS,
        )
        sheet = Image.new("RGBA", size)
        sheet.paste(illustration, ((size[0]-illustration.width)//2, (size[1]-illustration.height)//2))
        return image_data(sheet)


@lru_cache(maxsize=1)
def forest_map():
    path = Path(__file__).resolve().parents[1] / "arte" / "escena" / "bosque-llano.webp"
    return "data:image/webp;base64," + base64.b64encode(path.read_bytes()).decode("ascii")


@lru_cache(maxsize=8)
def masked_background(data, cols, rows, fog):
    if not fog or not data:
        return data
    if len(fog) == cols * rows:
        return None
    binary = base64.b64decode(data.split(",", 1)[1])
    with Image.open(io.BytesIO(binary)) as source:
        image = source.convert("RGBA" if "A" in source.getbands() else "RGB")
    draw = ImageDraw.Draw(image)
    for x, y in fog:
        draw.rectangle(
            (
                math.floor(x * image.width / cols),
                math.floor(y * image.height / rows),
                math.ceil((x + 1) * image.width / cols) - 1,
                math.ceil((y + 1) * image.height / rows) - 1,
            ),
            fill="#18221e",
        )
    return image_data(image)


@lru_cache(maxsize=6)
def native_background(data, cols, rows, fit, fog):
    """Conserva los píxeles de la fuente y cubre la niebla antes de entregar la lámina."""
    if not data or len(fog) == cols * rows:
        return None
    if data == FOREST:
        data = forest_map()
    if not fog and fit != "cover":
        return data
    with Image.open(io.BytesIO(base64.b64decode(data.split(",", 1)[1]))) as source:
        w, h = source.size
        if fit == "cover" and w * rows != h * cols:
            crop_w, crop_h = max(1, min(w, round(h*cols/rows))), max(1, min(h, round(w*rows/cols)))
            x, y = (w-crop_w)//2, (h-crop_h)//2
            image = source.crop((x, y, x+crop_w, y+crop_h)).convert("RGB")
            w, h = image.size
        elif not fog:
            return data
        else:
            image = source.convert("RGB")
    # En «Mapa entero» la piedra que queda al lado de la lámina también ocupa casillas.
    sx, sy = w / cols, h / rows
    if fit == "contain":
        sx = sy = max(sx, sy)
    ox, oy = (w-cols*sx)/2, (h-rows*sy)/2
    draw = ImageDraw.Draw(image)
    for x, y in fog:
        draw.rectangle((math.floor(ox+x*sx), math.floor(oy+y*sy),
                        math.ceil(ox+(x+1)*sx)-1, math.ceil(oy+(y+1)*sy)-1), fill="#18221e")
    return image_data(image)


def edge_sides(edge):
    x, y, axis = edge_key(edge)
    return (x, y), (x - (axis == "v"), y - (axis == "h"))


def seen_edge(scene, edge, fog):
    return any(0 <= cx < scene["cols"] and 0 <= cy < scene["rows"] and (cx, cy) not in fog
               for cx, cy in edge_sides(edge))


def seen_handle(room, seat, piece, fog):
    """Un pomo que cae justo detrás del centro tapado se ve por su cara próxima.

    Se prueba hasta el pomo sin atravesar la puerta. La cobertura pintada
    a mano y las nubes se respetan incluso si se reconoce el canto vecino.
    """
    scene = get_scene(room)
    hx, hy = ink.at(piece, .5)
    if not ink.visible_point(scene, (hx, hy), {tuple(c) for c in scene["fog"]}):
        return False
    if not scene["vision"]:
        return ink.visible_point(scene, (hx, hy), fog)
    actor = next((a for a in room["actors"] if a["id"] == seat), None)
    if not actor:
        return False
    from utiles_canvas import sombras
    opaque = sombras(room, scene, actor) | terrain_blockers(scene) | wall_cells(room)
    walls = blocked_edges(scene)
    clouds = smoke_cells(room)
    groups = smoke_groups(clouds)
    for origin in extent(actor):
        sx, sy = origin[0] + .5, origin[1] + .5
        dx, dy = hx - sx, hy - sy
        distance = math.hypot(dx, dy)
        if distance < 1e-6:
            return True
        # La hoja cerrada puede esconder el centro de SU losa, hasta media
        # diagonal. Nunca mostrar otra parte de esa losa ni atravesar otra hoja.
        tx, ty = hx - dx * 1e-4 / distance, hy - dy * 1e-4 / distance
        cell = (math.floor(tx), math.floor(ty))
        if cell in fog and not any(
            ink.visible_point(scene, (hx - dx * f / distance, hy - dy * f / distance), fog)
            for f in (.18, .36, .54, .71) if f <= distance
        ):
            continue
        if cell in opaque or groups.get(origin) != groups.get(cell):
            continue
        solid = opaque if origin in groups else opaque | clouds
        if clear_line(origin, cell, walls, solid, tip=(tx - cell[0] - .5, ty - cell[1] - .5)):
            return True
    return False


def exposed_lines(room, scene, fog):
    lines = []
    for piece in scene["lines"]:
        handle = piece["kind"] == "door" and seen_handle(room, vision_seat.get(), piece, fog)
        for left, right in ink.windows(scene, piece, fog):
            fragment = ink.part(piece, left, right)
            if handle and left <= .5 <= right:
                hx, hy = ink.at(piece, .5)
                lines.append({**piece, **fragment, "hx": hx, "hy": hy})
                handle = False
            elif not piece["open"]:
                # Incluso una puerta parcialmente tapada no revela el estado de
                # su cerradura, su identificador ni el resto de la habitación.
                style = "window" if piece["style"] in SEE_THROUGH else "ink"
                lines.append({**fragment, "style": style, "kind": "wall", "open": False})
        if handle:
            hx, hy = ink.at(piece, .5)
            lines.append({k: piece[k] for k in ("id", "open", "locked", "style", "kind") if k in piece}
                         | {"hx": hx, "hy": hy, "handleOnly": True})
    return lines


def check_threshold(room, door):
    """Una peana contigua deja cerrar la hoja. Una que pisa ambos lados ocupa el vano."""
    if "axis" not in door:
        check_line_support(room, door)
        return
    sides = set(edge_sides(door))
    require(not any(sides <= extent(a) for a in room["actors"] if a.get("size", 1) > 1),
            "El umbral debe quedar libre antes de cerrar.")


def use_door(room, cmd, gm, seat):
    """Un único pomo por puerta, sin conceder al jugador edición de la escena."""
    scene = get_scene(room)
    if "line" in cmd:
        door = next((e for e in scene["lines"] if e["id"] == cmd["line"] and e["kind"] == "door"), None)
        require(door is not None and (gm or seen_handle(room, seat, door, effective_fog(room, seat))),
                "No hay una puerta a la vista en ese trazo.")
    else:
        key = checked_edge(scene, cmd.get("x"), cmd.get("y"), cmd.get("axis"))
        door = next((e for e in scene["edges"] if edge_key(e) == key and e["kind"] == "door"), None)
        require(door is not None and (gm or seen_edge(scene, door, effective_fog(room, seat))),
                "No hay una puerta a la vista en ese canto.")
    if "locked" in cmd:
        require(gm and type(cmd["locked"]) is bool and "open" not in cmd,
                "La llave de la puerta pertenece al máster.")
        if cmd["locked"]:
            if door["open"]:
                check_threshold(room, door)
            door["locked"] = True
            door["open"] = False
        else:
            door.pop("locked", None)
        return
    require(type(cmd.get("open")) is bool, "Indica si quieres abrir o cerrar la puerta.")
    require(gm or not door.get("locked"), "La puerta está cerrada con llave.")
    if cmd["open"]:
        door.pop("locked", None)
    elif door["open"]:
        check_threshold(room, door)
    # Dos pulsaciones de distintos puestos con la misma intención deben
    # abrir la hoja una sola vez, incluso al reintentar tras una revisión.
    door["open"] = cmd["open"]


def visible_piece(piece):
    """La identidad manipulable de una pieza nunca lleva la reserva privada."""
    if "stock" not in piece:
        return piece
    return {k: v for k, v in piece.items() if k != "stock"}


def project_scene(room, gm, fog, native_map=False):
    scene = get_scene(room)
    floor = effective_fog(room, surface=True) if not gm and scene["vision"] else fog
    data, cols, rows = scene["background"], scene["cols"], scene["rows"]
    fit = scene.get("backgroundFit", "stretch")
    if native_map:
        background = native_background(data, cols, rows, "stretch" if gm else fit, tuple(sorted(floor)))
    else:
        background = masked_background(board_background(data, cols, rows, fit), cols, rows, tuple(sorted(floor)))
    props = scene["props"]
    scene = {**scene, "background": background, "props": [visible_piece(p) for p in props]}
    if native_map:
        scene["backgroundNative"] = True
    if gm:
        reserves = {f'{p["x"]},{p["y"]}': p["stock"] for p in props if p.get("stock")}
        if reserves:
            scene["reserves"] = reserves
        if scene.get("nomaPieces"):
            scene["nomaPieces"] = [{**p, "id": scene_piece_id(scene, p, index)}
                                   for index, p in enumerate(scene["nomaPieces"])]
        return scene

    scene["terrainZones"] = visible_zones(scene, fog)
    scene.pop("nomaPieces", None)  # La copia visual no hereda permisos ni vision de NOMA.

    return {
        **scene,
        "fog": [list(p) for p in sorted(floor)],
        "veiled": [list(p) for p in sorted(set(fog).difference(floor))],
        "edges": [e for e in scene["edges"] if seen_edge(scene, e, fog)],
        "lines": exposed_lines(room, scene, fog),
        "props": [p for p in scene["props"] if (p["x"], p["y"]) not in fog and not p.get("hidden")],
    }


SCENE_OPS = {"scene", "fog", "edge", "line", "prop", "background", "noma-piece", "terrain-zone",
             "scene-undo", "scene-piece", "chest"}


def set_pieces(room, scene, slot, pieces):
    """Un trazo entero se deshace en un gesto. El historial nunca sale de la sala."""
    if pieces == scene.get(slot, []):
        return
    room["lastScenery"] = {
        "scene": scene["instance"], "span": [scene["cols"], scene["rows"]],
        "slot": slot, "before": scene.get(slot, []),
        "after": [dict(p) for p in pieces],
    }
    scene[slot] = pieces


def undo_scenery(room, scene):
    last = room.get("lastScenery")
    require(last and last["scene"] == scene["instance"]
            and last["span"] == [scene["cols"], scene["rows"]]
            and last["after"] == scene.get(last["slot"]),
            "La escena ha cambiado desde ese trazo.")
    candidate = {**scene, last["slot"]: last["before"]}
    for actor in room.get("actors", ()):
        occupied = extent(actor)
        try:
            fits_terrain(scene, occupied)
        except TableError:
            continue
        fits_terrain(candidate, occupied)
    if "handoff" in last:
        from cofres_mesa import undo_handoff
        undo_handoff(room, last["handoff"])
    scene[last["slot"]] = last["before"]
    room.pop("lastScenery", None)


def install_edges(room, scene, cmd):
    x, y, axis = checked_edge(scene, cmd.get("x"), cmd.get("y"), cmd.get("axis"))
    kind, style = cmd.get("kind"), cmd.get("style")
    require(kind in ("wall", "door", "erase", "toggle"), "Elige muro, puerta o borrador.")
    if style is not None:
        require(style in EDGE_FINISH.get(kind, ()), "Ese acabado no corresponde a la pieza.")
    edges = {edge_key(e): e for e in scene["edges"]}
    along = axis == "h"
    first = x if along else y
    last = integer(cmd.get("end", first), 0, (scene["cols"] if along else scene["rows"]) - 1)
    require(first == last or kind in ("wall", "erase"), "Coloca las puertas de una en una.")
    for i in range(min(first, last), max(first, last) + 1):
        u, v = (i, y) if along else (x, i)
        key = u, v, axis
        old = edges.get(key)
        if kind == "toggle":
            require(old and old["kind"] == "door", "Ese canto no tiene puerta.")
            if old["open"]:
                check_threshold(room, old)
            door = dict(old, open=not old["open"])
            door.pop("locked", None)
            edges[key] = door
        elif kind == "erase":
            edges.pop(key, None)
        elif first != last and old:
            # Conservar ventanas y puertas al prolongar un muro.
            continue
        else:
            item = {"x": u, "y": v, "axis": axis, "kind": kind, "open": False}
            if kind == "door":
                check_threshold(room, item)
            if style:
                item["style"] = style
            edges[key] = item
    set_pieces(room, scene, "edges", list(edges.values()))


def check_line_support(room, piece):
    line = (ink.segment(piece),)
    require(not any(ink.under_foot(extent(actor), line) for actor in room.get("actors", ())),
            "La pared cruzaría el centro de una peana.")


def install_line(room, scene, cmd):
    """Un trazo, un movimiento de extremo o la apertura de un vano son un solo gesto."""
    pieces = list(scene["lines"])
    edited = next((p for p in pieces if p["id"] == cmd.get("id")), None)
    if "id" in cmd:
        require(edited is not None, "Ese trazo ya no está en el plano.")
        pieces.remove(edited)
    kind, style = cmd.get("kind"), cmd.get("style", "ink")
    if kind == "erase":
        require(edited is not None, "Elige un trazo para retirarlo.")
        return set_pieces(room, scene, "lines", pieces)
    require(kind == "wall" and style in ("ink", "window", "fence")
            or kind == "door" and style in ("wicket", "grate"), "Elige una pieza del plano.")
    piece = {p: numeric(cmd.get(p), 0, scene["cols"] if p[1] == "x" else scene["rows"])
             for p in ("ax", "ay", "bx", "by")}
    piece.update(id=edited["id"] if edited else secrets.token_urlsafe(9), kind=kind, style=style, open=False)
    if edited and kind == "door" and edited["kind"] == kind:
        piece["open"] = edited["open"]
        if edited.get("locked"):
            piece["locked"] = True
    if "cut" in cmd:
        base = next((p for p in pieces if p["id"] == cmd["cut"]), None)
        require(base and not edited and base["style"] == "ink" and style != "ink",
                "Coloca el hueco sobre una pared del plano.")
        lo, hi = sorted(ink.projection(base, ink.at(piece, t)) for t in (0, 1))
        require(-1e-4 <= lo < hi <= 1.0001 and all(
            math.dist(ink.at(piece, t), ink.at(base, ink.projection(base, ink.at(piece, t)))) < .002
            for t in (0, 1)), "Alinea los extremos del hueco con la pared.")
        length = math.dist(ink.at(base, 0), ink.at(base, 1))
        if lo * length < .055:
            lo = 0
        if (1 - hi) * length < .055:
            hi = 1
        pieces.remove(base)
        for a, b in ((0, lo), (hi, 1)):
            if a < b:
                pieces.append({**base, **ink.part(base, a, b), "id": secrets.token_urlsafe(9)})
        piece.update(ink.part(base, lo, hi))
    if cmd.get("linked") is True:
        require(edited and (edited["kind"], edited["style"]) == (kind, style),
                "Ajusta el nudo desde un trazo del plano.")
        pieces = list(ink.relink(pieces, edited, piece))
    require(len(pieces) < 256, "El plano ya contiene 256 trazos.")
    pieces.append(piece)
    old = {l["id"]: l for l in scene["lines"]}
    moved = [l for l in pieces if old.get(l["id"]) != l]
    for line in moved:
        require(math.dist(ink.at(line, 0), ink.at(line, 1)) >= .05, "Alarga un poco el trazo.")
        if not line["open"]:
            check_line_support(room, line)
    # Comprobar todas las longitudes antes de proyectar sobre un vecino.
    for line in moved:
        require(not any(ink.overlaps(line, other) for other in pieces if other is not line),
                "Ese tramo ya está ocupado en el plano.")
    set_pieces(room, scene, "lines", pieces)


def scene_piece_id(scene, piece, index):
    return piece.get("id") or hashlib.sha256(f"{scene['instance']}:{index}".encode()).hexdigest()[:16]


def move_scene_piece(scene, cmd):
    slot = next((p for index, p in enumerate(scene.get("nomaPieces", []))
                 if scene_piece_id(scene, p, index) == cmd.get("piece")), None)
    require(slot is not None, "Esa pieza ya no esta en el tablero.")
    name = cmd.get("name", slot["name"])
    require(isinstance(name, str) and len(name.strip()) <= 70, "Escribe un nombre de hasta 70 caracteres.")
    w = numeric(cmd.get("w", slot["w"]), .1, scene["cols"])
    h = numeric(cmd.get("h", slot["h"]), .1, scene["rows"])
    x = numeric(cmd.get("x", slot["x"]), 0, max(0, scene["cols"] - w))
    y = numeric(cmd.get("y", slot["y"]), 0, max(0, scene["rows"] - h))
    rotation = numeric(cmd.get("rotation", slot["rotation"]), -360, 360)
    # Store every component separately; artwork and role cannot be changed by this action.
    slot.update(name=name.strip(), x=x, y=y, w=w, h=h, rotation=rotation)


def spot_only(piece):
    return piece.get("style") in ("focus", "cold")


def pose_prop(piece, cmd):
    """Conservar el apoyo lógico en una losa, aunque el modelo se coloque a pulso."""
    focus = spot_only(piece)
    if focus or "snap" in cmd or "dx" in cmd or "dy" in cmd:
        snap = cmd.get("snap", piece.get("snap", not focus))
        require(type(snap) is bool, "Revisa el encaje de la pieza.")
        if "snap" in cmd:
            piece["snap"] = snap
        for axis in ("dx", "dy"):
            piece[axis] = 0 if snap else numeric(cmd.get(axis, piece.get(axis, 0)), -.49, .49)
    if not focus:
        if "scale" in cmd:
            piece["scale"] = numeric(cmd["scale"], .5, 2)
        if "angle" in cmd:
            piece["angle"] = numeric(cmd["angle"], -360, 360)
    if piece["kind"] == "light" and "radius" in cmd:
        piece["radius"] = integer(cmd["radius"], 1, 12)


def rearrange_piece(room, scene, cmd):
    """Recoger y apoyar la misma pieza constituye un único cambio reversible."""
    source = cmd.get("source")
    require(isinstance(source, dict), "Toca primero la pieza que quieras mover.")
    slot = "edges" if "axis" in source else "props"
    pieces = list(scene[slot])
    index = next((i for i, p in enumerate(pieces) if visible_piece(p) == source), None)
    require(index is not None, "La pieza ha cambiado desde que la levantaste.")
    old = pieces[index]
    require(not old.get("hidden") and old.get("kind") != "hazard", "Usa el libro del máster para editar esa pieza.")
    if "open" in cmd:
        # La tapa se mueve en su bisagra. No se recoloca el cofre ni se
        # reparten pertenencias al cambiar la pose que ven los puestos.
        require(old["kind"] == "chest" and isinstance(cmd["open"], bool)
                and not cmd.get("remove"), "Elige abrir o cerrar un cofre de la escena.")
        if cmd["open"] == old.get("open", False):
            return
        pieces[index] = dict(old, open=cmd["open"])
    elif cmd.get("remove") is True:
        pieces.pop(index)
    elif slot == "edges":
        x, y, axis = checked_edge(scene, cmd.get("x"), cmd.get("y"), cmd.get("axis"))
        require(not any(p is not old and edge_key(p) == (x, y, axis) for p in pieces),
                "La junta ya tiene una pieza.")
        placed = dict(old, x=x, y=y, axis=axis)
        if not placed.get("open"):
            check_threshold(room, placed)
        pieces[index] = placed
    elif old.get("arbol"):
        # La copa, el tronco y la visión se validan también en el editor del libro.
        from utiles_canvas import _arbol
        fields = {k: cmd[k] for k in ("x", "y", "dx", "dy", "snap", "width", "height", "angle", "vision")
                  if k in cmd}
        return _arbol(room, {**old, **fields, "model": old["arbol"], "op": "util.arbol"})
    else:
        x, y = checked_cell(scene, cmd.get("x"), cmd.get("y"))
        for p in pieces:
            if p is old or (p["x"], p["y"]) != (x, y):
                continue
            require(spot_only(old) != spot_only(p) and not (old["kind"] == p["kind"] == "light"),
                    "Ya hay otra pieza en esa losa.")
        placed = dict(old, x=x, y=y)
        if old["kind"] == "tree":
            # La forma de la copa se sorteaba a partir de la primera ubicación.
            placed.setdefault("form", tree_form(old))
            placed.setdefault("angle", math.degrees(old["x"] * 1.39 + old["y"] * 2.13) % 360)
        pose_prop(placed, cmd)
        pieces[index] = placed
    set_pieces(room, scene, slot, pieces)


def tree_form(tree):
    x, y = tree["x"], tree["y"]
    return tree.get("form", (3 * x + 7 * y + (x ^ y)) % 3)


def edit_scene(room, cmd):
    scene = get_scene(room)
    op = cmd["op"]
    if op == "scene-undo":
        return undo_scenery(room, scene)
    if op == "scene-piece":
        return rearrange_piece(room, scene, cmd)
    if op == "chest":
        from cofres_mesa import tend_chest
        return tend_chest(room, scene, cmd)
    if op == "terrain-zone":
        return edit_terrain(room, scene, cmd)
    if op == "noma-piece":
        return move_scene_piece(scene, cmd)
    if op == "scene":
        cols = integer(cmd.get("cols", scene["cols"]), 2, MAX_SIDE)
        rows = integer(cmd.get("rows", scene["rows"]), 2, MAX_SIDE)
        name = cmd.get("name", scene["name"])
        require(
            isinstance(name, str) and 0 < len(name.strip()) <= 70, "Escribe un nombre de hasta 70 caracteres."
        )
        published, vision = cmd.get("published", scene["published"]), cmd.get("vision", scene["vision"])
        require(type(published) is bool and type(vision) is bool, "Revisa la visibilidad del mapa.")
        radius = integer(cmd.get("radius", scene["radius"]), 1, 32)
        require(all(0 <= x < cols and 0 <= y < rows for z in scene["terrainZones"] for x, y in z["cells"]),
                "Mueve o recorta las zonas de suelo antes de reducir el tablero.")
        if "backgroundFit" in cmd:
            require(scene["background"], "Coloca primero una ilustración en el tablero.")
            require(cmd["backgroundFit"] in ("contain", "cover"), "Elige cómo encajar la ilustración.")
        require(
            all(x < cols and y < rows for a in room["actors"] for x, y in extent(a)),
            "Mueve las peanas que quedarían fuera antes de acortar el mapa.",
        )
        require(
            all(p["x"] < cols and p["y"] < rows for p in scene["props"]),
            "Retira las piezas de escenario que quedarían fuera.",
        )
        require(all(max(l["ax"], l["bx"]) <= cols and max(l["ay"], l["by"]) <= rows
                    for l in scene["lines"]), "Retira los trazos del plano que quedarían fuera.")
        require(
            all(
                e["x"] < cols + (e["axis"] == "v") and e["y"] < rows + (e["axis"] == "h")
                for e in scene["edges"]
            ),
            "Retira los muros que quedarían fuera.",
        )
        scene.update(
            cols=cols,
            rows=rows,
            name=name.strip(),
            published=published,
            vision=vision,
            radius=radius,
            fog=[p for p in scene["fog"] if p[0] < cols and p[1] < rows],
        )
        if "backgroundFit" in cmd:
            scene["backgroundFit"] = cmd["backgroundFit"]
    elif op == "fog":
        mode = cmd.get("mode")
        require(mode in ("hide", "show"), "Elige cubrir o descubrir.")
        if cmd.get("all") is True:
            changed = {(x, y) for x in range(scene["cols"]) for y in range(scene["rows"])}
        else:
            raw = cmd.get("cells")
            require(isinstance(raw, list) and 0 < len(raw) <= MAX_SIDE ** 2, "Indica las losas afectadas.")
            require(all(isinstance(p, list) and len(p) == 2 for p in raw), "Indica losas válidas.")
            changed = {checked_cell(scene, *p) for p in raw}
        fog = {tuple(p) for p in scene["fog"]}
        scene["fog"] = [list(p) for p in sorted(fog | changed if mode == "hide" else fog - changed)]
    elif op == "edge":
        install_edges(room, scene, cmd)
    elif op == "line":
        install_line(room, scene, cmd)
    elif op == "prop":
        x, y = checked_cell(scene, cmd.get("x"), cmd.get("y"))
        kind = cmd.get("kind")
        require(kind in ("light", "tree", "chest", "hazard", "erase"), "Elige una pieza de escenario válida.")
        style = cmd.get("style")
        require(style is None or (kind == "light" and style in ("focus", "cold", "torch", "bulb")),
                "Elige un tipo de luz del estuche.")
        only_light = kind == "erase" and cmd.get("layer") == "light"
        def replace(p):
            if (p["x"], p["y"]) != (x, y):
                return False
            if only_light or style in ("focus", "cold"):
                return p["kind"] == "light"
            if p.get("style") in ("focus", "cold") and kind != "light":
                return False
            return True
        props = [p for p in scene["props"] if not replace(p)]
        if kind != "erase":
            require(not any(p.get("stock") and replace(p) for p in scene["props"]),
                    "Mueve el cofre o vacía su reserva antes de cubrirlo.")
        if kind == "erase" and not only_light and len(props) == len(scene["props"]):
            props = [p for p in props if (p["x"], p["y"]) != (x, y)]
        if kind != "erase":
            prop = {"x": x, "y": y, "kind": kind, "hidden": cmd.get("hidden") is True}
            if kind == "light":
                prop["radius"] = integer(cmd.get("radius", 3), 1, 12)
                if style is not None:
                    prop["style"] = style
            if kind != "hazard":
                pose_prop(prop, cmd)
            props.append(prop)
        set_pieces(room, scene, "props", props)
    elif op == "background":
        if "preset" in cmd:
            require(cmd["preset"] == "bosque-llano", "Ese mapa no está en el atlas.")
            scene["background"] = FOREST
        else:
            require("data" in cmd, "Selecciona una ilustración de fondo.")
            scene["background"] = uploaded_background(cmd["data"])
        if scene["background"]:
            scene["backgroundFit"] = "contain"
        else:
            scene.pop("backgroundFit", None)
