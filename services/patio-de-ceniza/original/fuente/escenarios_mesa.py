"""Preparaciones privadas de una sala. La lista se puede abrir sin cargar sus mapas."""

import copy
import json
import secrets

import hechizos_mesa
import modo_roguelite
from cartografia_mesa import TableError, extent, get_scene, require
from encuentro_dirigido import fits, hero_pool
from material_mesa import prepare_material, treasure


SCENARIO_TABLE = """
CREATE TABLE IF NOT EXISTS escenarios(
    sala TEXT NOT NULL, id TEXT NOT NULL, nombre TEXT NOT NULL, alias TEXT NOT NULL,
    columnas INTEGER NOT NULL, filas INTEGER NOT NULL, enemigos INTEGER NOT NULL, contenido TEXT NOT NULL,
    PRIMARY KEY(sala,id), UNIQUE(sala,alias)
);
"""


def library(db, room_id):
    rows = db.execute(
        "SELECT id,nombre,columnas,filas,enemigos FROM escenarios WHERE sala=? ORDER BY alias", (room_id,)
    )
    return [
        dict(id=key, name=name, cols=cols, rows=rows, enemies=enemies)
        for key, name, cols, rows, enemies in rows
    ]


def carry_party(room,former):
    """Coloca al mismo grupo en las entradas preparadas del nuevo escenario."""
    entrances={a["id"]:(a["x"],a["y"]) for a in room["actors"] if a["kind"]=="hero"}
    room["actors"]=[a for a in room["actors"] if a["kind"]!="hero"]
    scene=room["scene"]
    occupied=set().union(*(extent(a) for a in room["actors"]))
    for source in former["actors"]:
        if source["kind"]!="hero":
            continue
        hero=copy.deepcopy(source)
        x,y=entrances.get(hero["id"],entrances["bran"])
        cells=sorted(((c,r) for r in range(scene["rows"]) for c in range(scene["cols"])),
                     key=lambda v:(abs(v[0]-x)+abs(v[1]-y),v[1],v[0]))
        for c,r in cells:
            dest=extent({**hero,"x":c,"y":r})
            if occupied.intersection(dest):
                continue
            try:
                fits(room,None,c,r,hero["size"],False)
            except TableError:
                continue
            hero.update(x=c,y=r,hidden=False)
            hero.pop("duel",None)
            room["actors"].append(hero)
            occupied.update(dest)
            break
        else:
            raise TableError("Deja una zona de entrada donde quepan todas las peanas del grupo.")
    heroes={a["id"] for a in room["actors"] if a["kind"]=="hero"}
    gear=copy.deepcopy(prepare_material(former))
    for piece in gear["gear"].values():
        if piece["slot"] in (None,"table"):
            piece.clear();piece["slot"]="absent"
    for stone in gear["stones"].values():
        if stone["slot"] in (None,"table"):
            stone.clear();stone["slot"]="cup"
    room["material"]=gear
    room["loot"]["gold"]=treasure(former)["gold"]
    from utiles_canvas import preparar as prepare_tools
    items=prepare_tools(room)["items"]
    carried=[i for i in prepare_tools(former)["items"] if i.get("bearer") in heroes]
    carried_ids={i["id"] for i in carried}
    items[:]=[i for i in items if i.get("bearer") not in entrances and i["id"] not in carried_ids]+carried
    room["playerPools"]=copy.deepcopy(former.get("playerPools",{}))
    for pool in room["playerPools"].values():
        for die in pool:
            die.pop("rollId",None)
            die.update(value=0,use="ready",target=None)
    room["magia"]=hechizos_mesa.preparar(former)
    exp=room["roguelite"]=former["roguelite"]
    exp.update(phase="mesa",initiative={},walk={},acted=[],undo={},prime=None,strength=None,exposed=False,
               status="El grupo ha llegado. Abre el encuentro cuando esté dispuesto.")
    room["active"]=next((a["id"] for a in room["actors"] if a["kind"]=="hero" and a["hp"]),None)


def scenario(db, room_id, room, cmd):
    key = cmd.get("id")
    require(key is None or isinstance(key, str) and 0 < len(key) <= 64, "Elige una preparación de esta sala.")
    action = cmd.get("action")
    if action == "save":
        name = cmd.get("name")
        require(
            isinstance(name, str) and 0 < len(name.strip()) <= 70,
            "Escribe un nombre de hasta 70 caracteres para la preparación.",
        )
        name = name.strip()
        existing = db.execute(
            "SELECT id FROM escenarios WHERE sala=? AND alias=?", (room_id, name.casefold())
        ).fetchone()
        require(not existing or key == existing[0], "Ya hay una preparación con ese nombre.")
        if key is not None:
            require(
                db.execute("SELECT 1 FROM escenarios WHERE sala=? AND id=?", (room_id, key)).fetchone(),
                "La preparación no está en esta sala.",
            )
        else:
            key = secrets.token_hex(8)
        scene = {**get_scene(room), "name": name}
        snapshot = {
            "scene": scene,
            "actors": room["actors"],
            "counters": room["counters"],
            "material": prepare_material(room),
            "loot": treasure(room),
        }
        for key_extra in ("utiles","playerPools"):
            if key_extra in room:
                snapshot[key_extra]=room[key_extra]
        snapshot["preparacionClase"] = {
            "talentos": [t["name"] for t in modo_roguelite.preparar(room)["talents"]],
            "magos": {seat: {k: mage[k] for k in ("level", "focus", "slots")}
                      for seat, mage in hechizos_mesa.preparar(room)["magos"].items()},
        }
        data = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":"))
        db.execute(
            """INSERT INTO escenarios VALUES(?,?,?,?,?,?,?,?)
                   ON CONFLICT(sala,id) DO UPDATE SET nombre=excluded.nombre,alias=excluded.alias,
                   columnas=excluded.columnas,filas=excluded.filas,enemigos=excluded.enemigos,contenido=excluded.contenido""",
            (
                room_id,
                key,
                name,
                name.casefold(),
                scene["cols"],
                scene["rows"],
                sum(a["kind"]=="enemy" for a in room["actors"]),
                data,
            ),
        )
    elif action in ("open","travel"):
        former=None
        if action=="travel":
            require(room.get("roguelite",{}).get("phase") in ("botin","campamento") and not room.get("attack"),
                    "Concluye el encuentro antes de viajar con el grupo.")
            former=room.copy()
        require(key, "Elige la preparación que vas a abrir.")
        row = db.execute("SELECT contenido FROM escenarios WHERE sala=? AND id=?", (room_id, key)).fetchone()
        require(row, "La preparación no está en esta sala.")
        snapshot = json.loads(row[0])
        classes = snapshot.pop("preparacionClase", {})
        controls = next(a for a in room["actors"] if a["id"] == "bran").get("controlledBy", ["player"])
        hero = next(a for a in snapshot["actors"] if a["id"] == "bran")
        hero["controlledBy"] = copy.copy(controls)
        snapshot["scene"].update(instance=secrets.token_hex(8), published=False)
        active = next(
            (
                a["id"]
                for a in snapshot["actors"]
                if a["hp"] > 0 and a.get("participating", True) and not a["hidden"]
            ),
            None,
        )
        room.clear()
        room.update(
            snapshot,
            round=1,
            active=active,
            pool=hero_pool(),
            rolls=[],
            attack=None,
            lastMoves={},
            log=[],
            note="El Patio está dispuesto.",
        )
        for pool in room.get("playerPools",{}).values():
            for die in pool:
                die.pop("rollId",None)
                die.update(value=0,use="ready",target=None)
        if former:
            carry_party(room,former)
        else:
            if "talentos" in classes:
                modo_roguelite.preparar(room)["talents"] = [{"name": name, "spent": False} for name in classes["talentos"]]
            for actor in room["actors"]:
                if actor.get("classIdentity") == "Mago" and actor["kind"] == "hero":
                    seat = actor["id"]
                    hechizos_mesa.preparar_mago(room, seat)
                    if seat in classes.get("magos", {}):
                        hechizos_mesa.aplicar(room, {"op":"magia.libro", "actor":seat, **classes["magos"][seat]}, True, seat)
    else:
        require(False, "Elige guardar o abrir una preparación.")
