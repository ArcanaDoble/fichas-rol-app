"""Una defensa repetible en una sala nueva. No se toca el catálogo del máster."""
from sistemas_mesa import command


def preparar_defensa(db, room_id, state, catalog, *, dados_rojos=False, empieza_bran=False, curacion=False):
    # Usamos las órdenes ordinarias para que el servidor conserve los costes,
    # la información de cada puesto y los límites de Furia del encuentro.
    rival = state["actors"][1]
    rival.update(initiative=7 if empieza_bran else 9, offense=4, x=2, y=2)
    for event in (
        dict(op="rog.open"),
        dict(op="pool", actor="bran", faces=[6, 4, 2]),
        # "reserve" es la ubicación física del paño. El mismo dado sirve para
        # atacar, cambiar de equipo o moverse si se decide encajar el golpe.
        *(dict(op="assign", actor="bran", index=i, target="reserve",
               position={"x": (i + .5) / 3, "y": .52}) for i in range(3)),
    ):
        command(db, room_id, state, event, True, "bran", catalog)
    if not empieza_bran:
        command(db, room_id, state, dict(op="attack", actor=rival["id"], target="bran",
                                         item=0, faces=[4]), True, "bran", catalog)
        state["branPractice"] = rival["id"]
    if curacion:
        # En esta práctica las cuatro caras del d4 tienen un resultado
        # distinto. La guía inicial conserva el golpe que cuesta una Vida.
        command(db, room_id, state, dict(op="health", actor="bran", delta=-4), True, "bran", catalog)
    if dados_rojos:
        # Hipótesis de mesa, sólo en las salas que se abren con el tutorial
        # nuevo. Cada índice es un dado físico, no un nivel de potencia.
        state["roguelite"].update(furyBoard=[None]*3, fury=3)


def cerrar_apertura(db, room_id, state, catalog):
    """El único turno automático es el del rival que inicia el ensayo."""
    rival = state.pop("branPractice", None)
    if rival and state["active"] == rival and state["round"] == 1:
        command(db, room_id, state, dict(op="pass", actor=rival), True, "bran", catalog)
