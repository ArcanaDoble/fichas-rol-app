"""Ensayo local de reparto de la gaveta y la ficha de Bran."""

from cartografia_mesa import SCENE_OPS, edit_scene, get_scene, punto_de_vista, require, visible_piece
from material_mesa import SEATS, prepare_material
import utiles_canvas

CURACION = "044025fe6c3955"
FILA = ((4, 2), (5, 2), (6, 2))
AROS = 3


def preparar(db, sala, mesa, catalog):
    """Otra partida con una mano de Acción y el primer hueco del cinturón vacío."""
    from ensayo_bran import preparar_defensa
    import sistemas_mesa as sistemas

    def poner(op, **datos):
        sistemas.command(db, sala, mesa, dict(op=op, **datos), True, "bran", catalog)

    sistemas.prepare(mesa)
    with punto_de_vista(mesa, "bran"):
        poner("scene", name="La gaveta del máster", cols=8, rows=5, published=True, vision=True, radius=8)
        poner("move", actor="bran", x=5, y=3, relocate=True)
        poner("prop", x=5, y=1, kind="chest")
        poner("util.area", kind="water", pigment="chalk", cells=[[3, 1], [3, 2], [3, 3], [4, 3]], facing="n")
        for x, y, modelo, ancho in (
            (3, 0, "fa-04-arbol-verde-b3", 1.17),
            (7, 2, "fa-08-arbol-otono-amarillo", 1.05),
            (7, 3, "fa-08-arbol-otono-amarillo", .71),
        ):
            poner("util.arbol", x=x, y=y, model=modelo, width=ancho, height=ancho, trunk=.18, vision="trunk")
        preparar_defensa(db, sala, mesa, catalog, dados_rojos=True, empieza_bran=True, curacion=True)
        prepare_material(mesa)["gear"]["potion"] = {"slot": "absent"}
    mesa["pruebaBotin"] = {"aros": [None] * AROS, "historial": []}
    mesa.pop("lastMoves", None)
    mesa.pop("lastScenery", None)
    mesa["utiles"].pop("undoArea", None)
    mesa["log"].clear()
    mesa["note"] = "La gaveta del máster"


def _caja(room):
    caja = next((p for p in get_scene(room)["props"] if p["kind"] == "chest"
                 and (p["x"], p["y"]) == (5, 1) and not p.get("hidden")), None)
    require(caja is not None, "El cofre ya no está en F2.")
    return caja


def _piezas(room):
    return [p for p in room["utiles"]["items"] if not p.get("bearer")]


def _fila(room):
    piezas = _piezas(room)
    return [next((p for p in piezas if (p["x"], p["y"]) == celda), None) for celda in FILA]


def proyectar(room, result, gm):
    # La ordenación de los tres aros y el historial nunca viajan al jugador.
    ensayo = room["pruebaBotin"]
    if gm:
        result["gaveta"] = {"aros": ensayo["aros"][:], "deshacer": len(ensayo["historial"])}
    result["ensayoBotin"] = True


def _estado(room):
    return {
        "aros": room["pruebaBotin"]["aros"][:],
        "piezas": [p.copy() for p in _piezas(room)],
        "cofre": _caja(room).copy(),
    }


def _reponer(room, historial):
    # Sólo se puede rectificar la última disposición. Una recogida vacía el historial.
    require(historial, "El reparto ha cambiado de manos.")
    anterior = historial.pop()
    caja = _caja(room)
    # Deshacer un cambio privado de la reserva no mueve la tapa pública.
    if "stock" in anterior["cofre"]:
        caja["stock"] = anterior["cofre"]["stock"]
    else:
        caja.pop("stock", None)
    items = room["utiles"]["items"]
    items[:] = [p for p in items if p.get("bearer")] + anterior["piezas"]
    room["pruebaBotin"]["aros"] = anterior["aros"]


def disponer(room, cmd, gm):
    """Tables.visit comprueba la revisión y deduplica cada gesto antes de ejecutarlo."""
    require(gm, "Sólo el máster prepara el cofre.")
    ensayo = room["pruebaBotin"]
    historial = ensayo["historial"]
    if cmd.get("accion") == "deshacer":
        _reponer(room, historial)
        return
    caja = _caja(room)
    if cmd.get("accion") == "tapa":
        abierto = cmd.get("abierto")
        require(type(abierto) is bool, "Indica si quieres abrir o cerrar el cofre.")
        edit_scene(room, {"op": "scene-piece", "source": visible_piece(caja), "open": abierto})
        room.pop("lastScenery", None)
        return
    require(cmd.get("accion") == "mover", "Elige una pieza.")
    aros = ensayo["aros"]
    suelo = _fila(room)
    # Las posiciones 0–2 son aros y las 3–5 son losetas. Un extremo nulo indica la gaveta.
    origen, destino = cmd.get("de"), cmd.get("a")
    require("de" in cmd and "a" in cmd and origen != destino and all(
        k is None or type(k) is int and 0 <= k < AROS + len(FILA)
        for k in (origen, destino)
    ), "Elige dónde dejar la pieza.")
    desde_aro = origen is not None and origen < AROS
    a_aro = destino is not None and destino < AROS
    if origen is None:
        clave = cmd.get("pieza")
        require(a_aro and isinstance(clave, str) and clave in utiles_canvas.catalogo(),
                "Elige una pieza de la Forja.")
    elif desde_aro:
        clave = aros[origen]
    else:
        objeto = suelo[origen - AROS]
        require(objeto, "La pieza ya no está en el suelo.")
        clave = objeto["key"]
    require(clave, "Ese aro ya está vacío.")
    antes = _estado(room)

    def transferir(action, **datos):
        edit_scene(room, dict(op="chest", instance=get_scene(room)["instance"],
                              source=visible_piece(caja), action=action, key=clave, **datos))
        # La reserva y el orden de los aros tienen un único historial.
        room.pop("lastScenery", None)

    if destino is None:
        if desde_aro:
            transferir("stock", delta=-1)
            aros[origen] = None
        else:
            utiles_canvas.aplicar(room, {"op": "util.retirar", "id": objeto["id"]}, True)
    elif a_aro:
        if desde_aro:
            aros[destino], aros[origen] = clave, aros[destino]
        else:
            require(not aros[destino], "Ese aro ya está ocupado.")
            if origen is None:
                transferir("stock", delta=1)
            else:
                transferir("put", id=objeto["id"])
            aros[destino] = clave
    else:
        x, y = FILA[destino - AROS]
        otra = suelo[destino - AROS]
        if desde_aro:
            require(not otra, "La loseta ya está ocupada.")
            transferir("take", x=x, y=y)
            aros[origen] = None
        else:
            if otra:
                otra.update(x=objeto["x"], y=objeto["y"])
            objeto.update(x=x, y=y)
    historial.append(antes)
    del historial[:-24]


def antes(room, cmd):
    """Evita dos editores de la misma reserva y la aparición de un frasco de repuesto."""
    op = cmd.get("op")
    require(isinstance(op, str) and op not in SCENE_OPS and op != "scenario", "En este ensayo usa la gaveta para editar el cofre.")
    if op == "gear" and cmd.get("key") == "potion":
        p = room["roguelite"].get("potion")
        require(room["pruebaBotin"].get("frasco") and not (p and p["placed"]),
                "Primero recoge el frasco o devuélvelo al cinturón.")
    if op in ("util.mover", "util.crear") and not cmd.get("bearer"):
        destino = (cmd.get("x"), cmd.get("y"))
        require(destino not in FILA or not any(
            (op != "util.mover" or p["id"] != cmd.get("id")) and (p["x"], p["y"]) == destino
            for p in _piezas(room)
        ), "Esa loseta ya tiene una pieza.")


def despues(room, cmd):
    """La recogida por arrastre y por peana usan la misma transferencia atómica."""
    ensayo = room["pruebaBotin"]
    if cmd.get("op") in ("util.mover", "util.crear", "util.retirar", "move"):
        ensayo["historial"].clear()
    gear = prepare_material(room)["gear"]
    items = room["utiles"]["items"]
    for p in tuple(items):
        if p.get("bearer") != "bran" or p["key"] != CURACION:
            continue
        ocupado = {g["slot"] for g in gear.values()}
        hueco = next((k for k in sorted(SEATS["potion"]) if k not in ocupado), None)
        require(hueco and not ensayo.get("frasco"), "Cinturón lleno. La poción sigue en la loseta.")
        # Se traslada el ejemplar, sin conservar una copia en Mi alforja.
        items.remove(p)
        ensayo["frasco"] = p["id"]
        gear["potion"] = {"slot": hueco}
    if ensayo.get("frasco"):
        usado = room["roguelite"].get("potion")
        if gear["potion"]["slot"] == "absent" and not usado:
            ensayo.pop("frasco")
        else:
            gear["potion"]["itemId"] = ensayo["frasco"]
