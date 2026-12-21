"""Zonas de suelo nativas. La ultima zona pintada gana en cada losa."""
import secrets

MAX_SIDE = 26  # Las letras grabadas en la mesa van de A a Z.
MATERIALS = {"stone", "wood", "soil", "water", "rock"}


def top_tiles(scene):
    return {tuple(cell): zone for zone in scene.get("terrainZones", []) for cell in zone["cells"]}


def blockers(scene):
    return {cell for cell, zone in top_tiles(scene).items() if zone["material"] == "rock"}


def visible_zones(scene, fog):
    # No enviar nombres, contornos tapados ni capas inferiores al puesto jugador.
    groups = {}
    for cell, zone in top_tiles(scene).items():
        if cell not in fog:
            groups.setdefault(zone["material"], []).append(list(cell))
    return [{"material": material, "cells": cells} for material, cells in sorted(groups.items())]


def edit_terrain(room, scene, cmd):
    from cartografia_mesa import checked_cell, extent, integer, require
    action = cmd.get("action")
    zones = scene["terrainZones"]
    if action == "create":
        require(len(zones) < 64, "El mapa admite hasta 64 zonas.")
        zone = {"id": secrets.token_hex(8), "name": "Zona", "material": "stone", "cells": []}
    else:
        zone = next((z for z in zones if z["id"] == cmd.get("zone")), None)
        require(zone is not None, "Esa zona ya no existe.")
    require(action in ("create", "edit", "paint", "erase", "move", "raise", "remove"), "Accion de terreno no valida.")
    candidate = {**zone}
    if action in ("create", "edit"):
        name = cmd.get("name", zone["name"])
        material = cmd.get("material", zone["material"])
        require(isinstance(name, str) and 0 < len(name.strip()) <= 60, "Escribe un nombre de hasta 60 caracteres.")
        require(isinstance(material, str) and material in MATERIALS, "Selecciona un material de la mesa.")
        candidate.update(name=name.strip(), material=material)
    cells = {tuple(c) for c in zone["cells"]}
    if action in ("create", "paint", "erase"):
        raw = cmd.get("cells")
        require(isinstance(raw, list) and 0 < len(raw) <= MAX_SIDE ** 2, "Marca las losas de la zona.")
        incoming = set()
        for cell in raw:
            require(isinstance(cell, list) and len(cell) == 2, "Hay una losa fuera del tablero.")
            incoming.add(checked_cell(scene, *cell))
        cells = cells - incoming if action == "erase" else cells | incoming
        require(cells, "No puedes borrar la ultima losa: usa Retirar zona.")
    if action == "move":
        dx, dy = (integer(cmd.get(key), -23, 23) for key in ("dx", "dy"))
        cells = {checked_cell(scene, x + dx, y + dy) for x, y in cells}
    candidate["cells"] = [list(c) for c in sorted(cells)]
    result = [candidate if z is zone else z for z in zones]
    if action == "create":
        result.append(candidate)
    elif action == "remove":
        result = [z for z in zones if z is not zone]
    elif action == "raise":
        result = [z for z in zones if z is not zone] + [candidate]
    blocked = blockers({**scene, "terrainZones": result})
    require(not any(blocked.intersection(extent(actor)) for actor in room["actors"]),
            "Mueve las peanas antes de colocar roca maciza en sus losas.")
    scene["terrainZones"] = result
