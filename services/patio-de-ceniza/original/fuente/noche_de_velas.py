"""Un farol y una antorcha. El mundo llega hasta donde llega la luz.

Ensayo aparte sobre el combate de Bran. La sala decide qué losas alumbra cada
llama y qué ve Bran. El navegador sólo hunde y levanta la piedra. Ninguna otra
sala lee este archivo.

Una peana puede llevar una luz, tener visión propia o ninguna de las dos. La luz
es de todos: alumbra también a quien la mira. La visión sólo sirve a su dueño.
"""
import math
from collections import deque

from cartografia_mesa import (TableError, blocked_edges, check_travel, clear_line, duelists, extent, gap,
                              integer, require, wall_cells)
from encuentro_dirigido import fits

# El farol cuelga del cinturón: no ocupa manos y no se gasta. La antorcha llega
# más lejos, pero se consume. Pierde una losa por ronda y en un brasero renace.
FAROL = 3.0
ANTORCHA = (5.0, 4.0, 3.0)
BRASERO = 2.5
TIENTO = 1.5    # Sin luz sólo se distinguen las ocho losas que se tocan con la mano.
COLS, ROWS = 8, 5
PUERTA = dict(x=2, y=2, axis="v")
UMBRAL = (1, 2)  # La losa desde la que Bran empuja la hoja.
BRASEROS = ((4, 1), (6, 3))
RIVALES = [("arquero", 7, 1), ("lancero", 5, 4)]
# El arquero ve a oscuras. El lancero no, y por eso trae su propio farol.
PORTES = dict(arquero=dict(vision=True), lancero=dict(luz="farol", alcance=2.5))


def montar(db, room_id, room, catalog):
    """La cripta se construye con las mismas órdenes que usa el máster."""
    import sistemas_mesa as sistemas

    def put(op, **fields):
        sistemas.command(db, room_id, room, {"op": op, **fields}, True, "bran", catalog)

    room["actors"][0].update(x=1, y=2)
    put("scene", name="La cripta sin luz", cols=COLS, rows=ROWS, published=True, vision=False, radius=5)
    put("util.area", kind="wall", pigment="rust", cells=[list(p) for p in BRASEROS], facing="n")
    for y in range(ROWS):
        puerta = y == PUERTA["y"]
        put("edge", x=2, y=y, axis="v", kind="door" if puerta else "wall", style="gate" if puerta else "stone")
    room["utiles"].pop("undoArea", None)


def encender(room):
    """Estado propio de la noche. Va dentro del combate y viaja con él.

    Bran entra con el farol en la mano. No hay nada que elegir antes de moverse.
    """
    room["cantera"]["velas"] = dict(
        sitio="bran", apagada=False, antorcha=dict(arde=False, gastado=0, desde=0), abierta=False, braseros=[False] * len(BRASEROS), destello=None,
        cenizas=[], camino=[[1, 2]], descubiertas=[], suceso=None, sucesos=0)
    anotar(room)


def estado(room):
    v = (room.get("cantera") or {}).get("velas")
    if v:  # Las salas de las primeras noches guardaban otras luces.
        v.setdefault("antorcha", dict(arde=False, gastado=0, desde=0))
    return v


def bran(room):
    return room["actors"][0]


def losas(room):
    return {(x, y) for x in range(room["scene"]["cols"]) for y in range(room["scene"]["rows"])}


def alcanza(room, foco, radio):
    """Losas a la vista desde un punto. Muros, hojas cerradas y pilares hacen sombra."""
    muros, opaco = blocked_edges(room["scene"]), frozenset(wall_cells(room))
    return {p for p in losas(room) if math.dist(foco, p) <= radio and clear_line(foco, p, muros, opaco)}


def porte(a):
    """Lo que un rival lleva encima. Quien cae suelta su luz y se apaga."""
    return PORTES.get(a.get("perfil"), {}) if a["hp"] else {}


def gastado(room):
    """Rondas de antorcha consumidas, contando la que arde ahora."""
    a = estado(room)["antorcha"]
    return a["gastado"] + (room["round"] - a["desde"] if a["arde"] else 0)


def ardiendo(room):
    """Alcance de la antorcha encendida. Cero si está apagada o consumida."""
    n = gastado(room)
    return ANTORCHA[n] if estado(room)["antorcha"]["arde"] and n < len(ANTORCHA) else 0


def llamas(room):
    """Punto y alcance de cada llama encendida, sea de quien sea."""
    v, b, tea = estado(room), bran(room), ardiendo(room)
    focos = [(p, BRASERO) for p, vivo in zip(BRASEROS, v["braseros"]) if vivo]
    if tea:
        focos.append(((b["x"], b["y"]), tea))
    if isinstance(v["sitio"], list) and not v["apagada"]:
        focos.append((tuple(v["sitio"]), FAROL))
    elif v["sitio"] == "bran" and not v["apagada"] and not tea:
        focos.append(((b["x"], b["y"]), FAROL))
    return focos + [((a["x"], a["y"]), porte(a)["alcance"]) for a in room["actors"][1:] if porte(a).get("luz")]


def alumbradas(room):
    return set().union(*(alcanza(room, *foco) for foco in llamas(room)))


def terminado(room):
    if not bran(room)["hp"]:
        return "derrota"
    return None if any(a["hp"] for a in room["actors"][1:]) else "victoria"


def vistas(room, luz=None):
    """Se ve lo que se toca y lo que está alumbrado, siempre con línea libre."""
    fin = terminado(room)
    if fin == "victoria":
        return losas(room)
    b = bran(room)
    aqui = (b["x"], b["y"])
    if fin == "derrota":
        return {aqui}
    luz = alumbradas(room) if luz is None else luz
    ve = {p for p in alcanza(room, aqui, 99) if p in luz or math.dist(aqui, p) <= TIENTO}
    # Quien dispara desde la oscuridad se delata mientras dura su golpe.
    a = next((a for a in room["actors"] if a["id"] == estado(room)["destello"] and a["hp"]), None)
    return ve | extent(a) if a else ve


def velados(room, ve):
    return [a for a in room["actors"][1:] if a["hp"] and not a["hidden"] and not extent(a) & ve]


def portes(room, ve):
    """La luz ajena se conoce si alumbra algo que Bran ve. El resto, si ve la peana."""
    lista = []
    for a in room["actors"][1:]:
        lleva = porte(a)
        if not lleva or a["hidden"]:
            continue
        asoma = lleva.get("luz") and alcanza(room, (a["x"], a["y"]), lleva["alcance"]) & ve
        if asoma or extent(a) & ve:
            lista.append(dict(id=a["id"], x=a["x"], y=a["y"], **lleva))
    return lista


def vista(room):
    v = estado(room)
    luz = losas(room) if terminado(room) == "victoria" else alumbradas(room)
    ve = vistas(room, luz)
    a_ciegas = velados(room, ve)
    lista = lambda grupo: [list(p) for p in sorted(grupo)]
    return dict(
        sitio=v["sitio"], apagada=v["apagada"], abierta=v["abierta"], puerta=PUERTA,
        antorcha=dict(arde=bool(ardiendo(room)), quedan=max(0, len(ANTORCHA) - gastado(room)),
                      alcance=ANTORCHA[min(gastado(room), len(ANTORCHA) - 1)]),
        farol=FAROL, portes=portes(room, ve),
        braseros=[dict(x=x, y=y, vivo=vivo) for (x, y), vivo in zip(BRASEROS, v["braseros"])],
        luz=lista(luz & ve), vistas=lista(ve), recuerdo=lista({tuple(p) for p in v["descubiertas"]} - ve),
        velados=[a["id"] for a in a_ciegas], destello=v["destello"],
        cenizas=v["cenizas"], camino=v["camino"], suceso=v["suceso"], sucesos=v["sucesos"],
        alumbrado=(bran(room)["x"], bran(room)["y"]) in luz)


def velar(room, result):
    """Un pilar que nadie ha visto no se dibuja. El resto de la sala no cambia."""
    conocidas = {tuple(p) for p in estado(room)["descubiertas"]}
    if terminado(room) == "victoria":
        return
    utiles = result["utiles"]
    utiles["areas"] = [dict(z, cells=[c for c in z["cells"] if tuple(c) in conocidas])
                       for z in utiles.get("areas", []) if any(tuple(c) in conocidas for c in z["cells"])]


def contar(room, texto):
    v = estado(room)
    v["suceso"] = texto
    v["sucesos"] += 1


def sendero(room, desde, hasta):
    """El camino embutido rodea los muros aunque Bran ande varias losas de una vez."""
    muros, opaco = blocked_edges(room["scene"]), frozenset(wall_cells(room))
    previa, cola = {desde: None}, deque([desde])
    while cola and hasta not in previa:
        p = cola.popleft()
        for dx, dy in ((-1, 0), (1, 0), (0, 1), (0, -1), (-1, 1), (-1, -1), (1, 1), (1, -1)):
            q = p[0] + dx, p[1] + dy
            if q in losas(room) and q not in previa and q not in opaco and clear_line(p, q, muros, opaco):
                previa[q] = p
                cola.append(q)
    if hasta not in previa:
        return [list(hasta)]
    tramo = []
    while hasta != desde:
        tramo.append(list(hasta))
        hasta = previa[hasta]
    return tramo[::-1]


def anotar(room):
    """Después de cada jugada: lo descubierto, el camino, la ceniza y la defensa."""
    v, b = estado(room), bran(room)
    for p in sorted(vistas(room)):
        if terminado(room) is None and list(p) not in v["descubiertas"]:
            v["descubiertas"].append(list(p))
    if v["camino"][-1] != [b["x"], b["y"]]:
        v["camino"] += sendero(room, tuple(v["camino"][-1]), (b["x"], b["y"]))
    for a in room["actors"][1:]:
        if not a["hp"] and all(c["id"] != a["id"] for c in v["cenizas"]):
            v["cenizas"].append(dict(id=a["id"], x=a["x"], y=a["y"], ronda=room["round"]))
    # Junto a un brasero vivo la antorcha renace, aunque estuviera consumida.
    a = v["antorcha"]
    if gastado(room) and any(vivo and gap(b, dict(x=x, y=y, size=1)) <= 1 for (x, y), vivo in zip(BRASEROS, v["braseros"])):
        a.update(gastado=0, desde=room["round"])
        contar(room, "renace")
    elif a["arde"] and not ardiendo(room):
        a.update(arde=False, gastado=len(ANTORCHA))
        contar(room, "consumida")


def antes(room, cmd):
    """Lo que la luz impide. Se comprueba antes de tocar la sala."""
    v, op = estado(room), cmd.get("op")
    if op == "move":
        p = cmd.get("x"), cmd.get("y")
        require(p in vistas(room) or list(p) in v["descubiertas"], "Ahí no llega la luz.")


def llevar(room, cmd):
    """Un solo gesto: la luz va donde la dejas."""
    v, b = estado(room), bran(room)
    a = cmd.get("a")
    require(a in ("mesa", "bran", "losa", "brasero"), "Lleva la luz a Bran o a una losa.")
    if isinstance(v["sitio"], list):
        require(gap(b, dict(x=v["sitio"][0], y=v["sitio"][1], size=.5)) <= 1, "Acércate a la luz para cogerla.")
    if a == "brasero":
        i = integer(cmd.get("i"), 0, len(BRASEROS) - 1)
        x, y = BRASEROS[i]
        require(ardiendo(room) or v["sitio"] == "bran" and not v["apagada"], "Necesitas una llama encendida.")
        require(not v["braseros"][i], "Ese brasero ya arde.")
        require(gap(b, dict(x=x, y=y, size=1)) <= 1, "Acerca a Bran al brasero.")
        v["braseros"][i] = True
        return contar(room, "brasero")
    if a == "mesa":
        v["sitio"] = "mesa"
        return contar(room, "mesa")
    destino = "bran"
    if a == "losa":
        x, y = integer(cmd.get("x"), 0, COLS - 1), integer(cmd.get("y"), 0, ROWS - 1)
        require((x, y) != (b["x"], b["y"]), "Ahí la pisaría Bran. Dásela a él o déjala en otra losa.")
        require(gap(b, dict(x=x, y=y, size=.5)) <= 1 and (x, y) in alcanza(room, (b["x"], b["y"]), 99),
                "Deja la luz en una losa junto a Bran.")
        require((x, y) not in wall_cells(room), "Ese pilar tiene su propio brasero.")
        require(not any(o["hp"] and not o["hidden"] and (x, y) in extent(o) for o in room["actors"][1:]),
                "Esa losa está ocupada.")
        destino = [x, y]
    if v["apagada"]:
        pasos = room["roguelite"]["walk"]["bran"]
        require(pasos["base"] + pasos["bonus"] > pasos["spent"], "Encenderla otra vez cuesta un paso.")
        pasos["spent"] += 1
        v["apagada"] = False
    v["sitio"] = destino
    contar(room, "bran" if destino == "bran" else "losa")


def antorcha(room, cmd):
    """Encenderla cierra el farol del cinturón. Apagarla guarda lo que le queda."""
    a, arde = estado(room)["antorcha"], cmd.get("arde")
    require(type(arde) is bool and arde != bool(ardiendo(room)), "La antorcha ya está así.")
    require(not arde or gastado(room) < len(ANTORCHA), "La antorcha se ha consumido. Llévala junto a un brasero encendido.")
    a.update(gastado=gastado(room), arde=arde, desde=room["round"])
    contar(room, "antorcha" if arde else "farol")


def abrir(room):
    v, b = estado(room), bran(room)
    require(not v["abierta"], "La puerta ya está abierta.")
    # Bran se planta en el umbral, salvo que allí haya dejado su farol.
    if v["sitio"] != list(UMBRAL):
        b.update(x=UMBRAL[0], y=UMBRAL[1])
    hoja = next(e for e in room["scene"]["edges"] if e["kind"] == "door")
    hoja["open"] = v["abierta"] = True
    # Quien abre elige el momento, así que actúa antes que la sala.
    orden = room["roguelite"]["initiative"]
    orden[b["id"]] = 1 + max([orden.get(a["id"], 0) for a in room["actors"][1:]], default=0)
    room["active"] = b["id"]
    contar(room, "puerta")


def pasear(room, cmd, libres):
    """Con la puerta cerrada no hay turnos ni pasos que gastar."""
    require(cmd.get("actor", "bran") == "bran", "Aquí sólo está Bran.")
    p = dict(x=cmd.get("x"), y=cmd.get("y"))
    require(any(d["x"] == p["x"] and d["y"] == p["y"] for d in libres), "La puerta está cerrada. Tócala para abrirla.")
    require(estado(room)["sitio"] != [p["x"], p["y"]], "Ahí está tu farol. Recógelo antes.")
    bran(room).update(p)


def ruta(room, a, meta, ideal, luz=frozenset(), tiro=False):
    """Primer paso del mejor recorrido legal hacia una losa."""
    if duelists(room, a):
        return None
    pasos = room["roguelite"]["walk"][a["id"]]
    presupuesto = pasos["base"] - pasos["spent"]
    muros, opaco = blocked_edges(room["scene"]), frozenset(wall_cells(room))
    origen = a["x"], a["y"]
    caminos, cola = {origen: []}, deque([origen])

    def valor(p):
        lejos = max(abs(p[0] - meta[0]), abs(p[1] - meta[1]))
        tapado = tiro and not clear_line(p, meta, muros, opaco)
        fuera = lejos > a["alcance"] if tiro else 0
        return tapado, fuera, p in luz, abs(lejos - ideal), len(caminos[p]), abs(p[0] - meta[0]) + abs(p[1] - meta[1])

    while cola:
        p = cola.popleft()
        if len(caminos[p]) == presupuesto:
            continue
        for dx, dy in ((-1, 0), (1, 0), (0, 1), (0, -1), (-1, 1), (-1, -1), (1, 1), (1, -1)):
            q = p[0] + dx, p[1] + dy
            if q in caminos:
                continue
            try:
                fits(room, a["id"], *q, a["size"], False)
                check_travel(room["scene"], dict(a, x=p[0], y=p[1]), *q, room["actors"], room=room)
            except TableError:
                continue
            caminos[q] = caminos[p] + [q]
            cola.append(q)
    mejor = caminos[min(caminos, key=valor)]
    return mejor[0] if mejor else None


def turno(room, a, ejecutar):
    """El arquero ve a oscuras y huye de la luz. El lancero va a pisar la que dejes en el suelo."""
    c, s, v, b = room["cantera"], room["roguelite"], estado(room), bran(room)
    v["destello"] = None
    aqui, pasos = (b["x"], b["y"]), s["walk"][a["id"]]
    muros, opaco = blocked_edges(room["scene"]), frozenset(wall_cells(room))
    arquero = a["perfil"] == "arquero"
    en_el_suelo = isinstance(v["sitio"], list) and not v["apagada"]
    vela = tuple(v["sitio"]) if en_el_suelo else None
    if a["id"] not in s["mainSpent"]:
        if pasos["spent"] < pasos["base"]:
            restan = pasos["base"] - pasos["spent"]
            if (vela and not arquero and gap(a, b) > 1
                    and max(abs(vela[0] - a["x"]), abs(vela[1] - a["y"])) <= restan):
                paso = ruta(room, a, vela, 0)
            elif arquero:
                paso = ruta(room, a, aqui, 3, frozenset(alumbradas(room)), tiro=True)
            else:
                paso = ruta(room, a, aqui, 1)
            if paso:
                ejecutar(dict(op="move", actor=a["id"], x=paso[0], y=paso[1]))
                if vela == paso:
                    v.update(sitio="mesa", apagada=True)
                    contar(room, "pisada")
                return
        libre = clear_line((a["x"], a["y"]), aqui, muros, opaco)
        if libre and gap(a, b) <= a["alcance"] and (a["alcance"] <= 1 or not duelists(room, a)):
            arma = a["source"]["equipment"][0]
            if extent(a).isdisjoint(vistas(room)):
                contar(room, "emboscada")
            v["destello"] = a["id"]
            c["intencion"] = dict(actor=a["id"], arma=arma["name"], dados=arma["damage"], base=a["offense"],
                                  exponer=False if s["exposed"] else None)
            return
    ejecutar(dict(op="pass", actor=a["id"]))
