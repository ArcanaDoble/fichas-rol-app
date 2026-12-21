"""Una sala de prácticas para probar juntos la cartografía y el cofre."""

import sistemas_mesa as systems
from cartografia_mesa import punto_de_vista


def preparar(db, room_id, room, catalog, *, grupo=False):
    """Construir sólo una sala nueva, con las mismas validaciones que la mesa."""
    systems.prepare(room)

    def put(op, **fields):
        systems.command(db, room_id, room, {"op": op, **fields}, True, "bran", catalog)

    with punto_de_vista(room, "bran"):
        put("scene", name="El paso del Fresno", cols=8, rows=6, published=True, vision=True, radius=8)
        put("move", actor="bran", x=3, y=4, relocate=True)
        if len(room["actors"]) > 1:
            put("move", actor=room["actors"][1]["id"], x=3, y=0, relocate=True)

        # Una corriente, un remanso y la niebla. El vano de F3 permanece
        # libre para poder asomarse por la ventana desde la otra orilla.
        for kind, pigment, cells in (
            ("water", "moss", [[0, 0], [1, 0], [1, 1], [1, 2], [0, 2], [0, 3], [0, 4], [0, 5], [1, 5]]),
            ("mist", "chalk", [[0, 0], [1, 0], [0, 1], [1, 1]]),
            ("water", "chalk", [[7, 4], [7, 5], [6, 5]]),
            ("stairs", "rust", [[3, 3], [3, 2]]),
            ("wall", "rust", [[2, 2], [4, 2], [6, 2], [6, 3]]),
        ):
            put("util.area", kind=kind, pigment=pigment, cells=cells, facing="n")
        for x, style in ((2, "stone"), (3, "wicket"), (4, "stone"), (5, "window"), (6, "stone")):
            put("edge", x=x, y=2, axis="h", kind="door" if style == "wicket" else "wall", style=style)
        for x, y, style, radius in (
            (2, 3, "torch", 3), (4, 3, "torch", 3), (4, 0, "bulb", 3),
            (2, 0, "cold", 3), (6, 4, "cold", 2),
        ):
            put("prop", x=x, y=y, kind="light", style=style, radius=radius)
        for x, y, model, width in (
            (1, 3, "fa-04-arbol-verde-b3", 1.72), (2, 5, "fa-10-pino-azulado", 1.49),
            (5, 5, "fa-01-arbol-verde-a1", 1.44), (7, 3, "local-01-arbol-podrido", 1.75),
            (7, 1, "fa-09-pino-verde", 1.37), (6, 1, "fa-07-arbol-otono-rojo", 1.17),
        ):
            put("util.arbol", x=x, y=y, model=model, width=width, height=width, trunk=.22, vision="trunk")

        put("prop", x=5, y=1, kind="chest")
        scene = room["scene"]
        chest = next(p for p in scene["props"] if p["kind"] == "chest")
        for key, quantity in (("oro", 6), ("044025fe6c3955", 2), ("bbc03578ddc614", 1)):
            put("chest", instance=scene["instance"], source=chest, action="stock", key=key, delta=quantity)

        if grupo:
            room["practiceSeats"] = True
            # La ventana, el muro y la niebla separan cuatro campos de visión.
            # Cada plaza obtiene su propia invitación como en una partida normal.
            for seat, name, x, y, art in (
                ("puesto2", "Gala", 5, 3, "yerma"),
                ("puesto3", "Teo", 4, 1, "picaro"),
                ("puesto4", "Ena", 0, 1, "blason"),
            ):
                put("puesto.abrir", seat=seat, name=name, x=x, y=y, art=f"/arte/{art}.webp")

    # El montaje es el estado inicial. Deshacer sólo corresponde a gestos
    # posteriores de los participantes.
    room.pop("lastMoves", None)
    room.pop("lastScenery", None)
    room["utiles"].pop("undoArea", None)
    room["log"].clear()
    room["note"] = "El paso del Fresno"
