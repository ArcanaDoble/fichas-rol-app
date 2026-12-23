"""Combate privado de Bran. La IA elige casillas y armas. La mesa tira los dados."""
from collections import deque

import modo_roguelite as reglas
import noche_de_velas as noche
import pocion_mesa
from cartografia_mesa import TableError, check_travel, duelists, gap, integer, numeric, require
from encuentro_dirigido import base_size, fits, new_actor
from material_mesa import prepare_material

# Perfil, ilustración del bestiario, Vida, CD, pasos, iniciativa, ataque, alcance.
RIVALES = {
    "arquero": ("Arquero", "duende", 5, 4, 3, 8, 3, "Arco corto", "1d8", 3),
    "lancero": ("Lancero", "duende", 5, 4, 3, 8, 3, "Lanza", "1d6", 2),
    "ogro": ("Ogro", "ogro", 10, 7, 2, 6, 4, "Garrote", "2d8", 1),
}
ENCUENTROS = {
    "goblins": ("La emboscada", [("arquero", 5, 1), ("lancero", 4, 2)]),
    "ogro": ("El paso del ogro", [("ogro", 3, 1)]),
    "velas": ("La cripta sin luz", noche.RIVALES),
}


def crear_rival(catalog, perfil, x, y):
    nombre, arte, hp, cd, pasos, ini, base, arma, dados, alcance = RIVALES[perfil]
    template = next(a for a in catalog if a["name"].casefold() == arte)
    a = new_actor(template, x, y, base_size(template), False)
    if perfil == "arquero":
        a["art"] = a["source"]["art"] = "/arte/goblin.webp"
    a.update(name=nombre, hp=hp, maxHp=hp, cd=cd, steps=pasos, initiative=ini,
             offense=base, perfil=perfil, alcance=alcance)
    a["source"].update(abilities=[], equipment=[dict(
        name=arma, damage=dados, range=("Toque", "Cercano", "Intermedio", "Lejano")[alcance],
        traits="A distancia" if perfil == "arquero" else "", description=f"Alcance {alcance}")])
    return a


def preparar(db, room_id, room, catalog, combate):
    import sistemas_mesa as sistemas
    require(isinstance(combate, str) and combate in ENCUENTROS, "Elige la emboscada, el ogro o la noche de velas.")
    titulo, rivales = ENCUENTROS[combate]
    sistemas.prepare(room)
    room["scene"]["name"] = titulo
    room["actors"][0].update(x=2, y=2)
    room["actors"][1:] = [crear_rival(catalog, *spec) for spec in rivales]
    if combate == "velas":
        noche.montar(db, room_id, room, catalog)
    else:
        for x, y, modelo, ancho in ((0, 0, "fa-10-pino-azulado", 1.37),
                                    (5, 3, "fa-07-arbol-otono-rojo", 1.22)):
            sistemas.command(db, room_id, room, dict(op="util.arbol", x=x, y=y, model=modelo,
                             width=ancho, height=ancho, trunk=.22, vision="trunk"), True, "bran", catalog)
    room["cantera"] = dict(combate=combate, dados=[0, 0, 0], pendientes=0, serie=0,
                           corazones=[], defensas=[], sueltas=[None]*3, golpes=[], descarte=None,
                           intencion=None, ultimo=None, fusiones=0, exposiciones=0, gastados=0)
    room["roguelite"]["furyBoard"] = ["spent"] * 3
    sistemas._command(db, room_id, room, {"op": "rog.open"}, True, "bran", catalog)
    repartir(db, room_id, room, catalog, primero=True)
    if combate == "velas":
        noche.encender(room)
    room["log"].clear()
    room.pop("lastScenery", None)
    room["note"] = titulo


def repartir(db, room_id, room, catalog, primero=False):
    """La apertura fija permite comparar decisiones. Después se tira una mano nueva."""
    from sistemas_mesa import _command
    cmd = dict(op="pool", actor="bran")
    if primero:
        cmd["faces"] = [5, 4, 1]
    _command(db, room_id, room, cmd, True, "bran", catalog)
    for i in range(3):
        _command(db, room_id, room, dict(op="assign", actor="bran", index=i, target="reserve",
                 position={"x": (i + .5) / 3, "y": .52}), True, "bran", catalog)
    room["roguelite"]["status"] = f'Ronda {room["round"]}'


def anotar_golpe(room, golpe, perdida):
    from hechizos_mesa import bono_cd
    c = room["cantera"]
    s = room["roguelite"]
    rojos = c["dados"]
    capacidad = sum((12-n)//4 for n in rojos) - c["pendientes"]
    entrada = 0
    if golpe["to"] == "bran":
        entrada = perdida + int(bool(golpe.get("exposed")))
        for _ in range(entrada):
            if 0 in rojos:
                i = rojos.index(0)
                rojos[i] = 4
                s["furyBoard"][i] = None
                s["fury"] += 1
            elif c["pendientes"] < sum((12-n)//4 for n in rojos):
                c["pendientes"] += 1
    elif not room.get("_barrido", {}).get("index"):
        c["gastados"] += golpe.get("furySpent", 0)
    by_id = {r["id"]: r for r in room["rolls"]}
    aporte = sum(by_id[r]["value"] for r in golpe.get("deFuria", ())
                 if r in golpe["rolls"] and r in by_id)
    destinos = []
    barrido = room.get("_barrido")
    acciones = golpe.get("acciones", [])
    pagos = set()
    if barrido:
        # Si una peana sólo recibió Acción, su ancla también figura en rolls.
        # Contarla de nuevo como arma falsearía la suma del cuaderno.
        pagos = {k for k, d in barrido["dice"].items() if d["source"] == "accion"
                 and d["target"] == golpe["to"]}
        acciones = [r["value"] for k, r in by_id.items() if k in pagos]
        if barrido.get("index"):
            destinos = c["ultimo"].get("barrido", [])
        destinos.append(dict(id=golpe["to"], perdida=perdida, furia=aporte,
                             presion=golpe["pressure"], defensa=golpe["guard"]))
    blanco = reglas.piece(room, golpe["to"])
    c["ultimo"] = dict(id=golpe["rolls"][0], ronda=room["round"], origen=golpe["from"],
                       destino=golpe["to"], perdida=perdida, vida=blanco["hp"], base=golpe["base"],
                       furia=aporte, barrido=destinos,
                       presion=golpe["pressure"], defensa=golpe["guard"], entrada=min(entrada, capacidad),
                       desborde=max(0, entrada-capacidad), cd=max(1, blanco["cd"]+bono_cd(room, blanco["id"])),
                       expuesto=golpe.get("exposed", False),
                       acciones=acciones, replica=golpe.get("replica"),
                       coberturas=[room["pool"][p["index"]]["value"] for p in c.get("defensas", [])]
                       if golpe["to"] == "bran" else [],
                       tirada=[dict(sides=by_id[r]["sides"], value=by_id[r]["value"],
                                    label=by_id[r]["label"], roja=r in golpe.get("deFuria", ()))
                               for r in golpe["rolls"] if r in by_id and r not in pagos])
    # Una línea por blanco resuelto. Las repeticiones por crítico y la defensa
    # se leen junto al ataque que las originó, incluso después de recogerlo.
    c.setdefault("golpes", []).append(c["ultimo"])
    del c["golpes"][:-12]


def fase(room):
    c = room["cantera"]
    if not room["actors"][0]["hp"]:
        return "derrota"
    if not any(a["hp"] for a in room["actors"][1:]):
        return "victoria"
    if c.get("velas") and not c["velas"]["abierta"]:
        return "umbral"
    if room.get("attack"):
        hit = room["attack"]
        if hit["to"] != "bran":
            return "golpe"
        return "replica" if hit["guard"] > hit["pressure"] else "defensa"
    if c.get("corazones"):
        return "herida"
    if c["pendientes"]:
        return "fusion"
    if room["active"] == "bran":
        return "bran"
    if c["intencion"]:
        return "riesgo" if c["intencion"]["exponer"] is None else "tirada"
    return "avance"


def destinos(room, pasos, duelo):
    """Las huellas se limitan a casillas válidas para el gesto actual."""
    scene = room["scene"]
    b = room["actors"][0]
    celdas = []
    a_la_vista = None
    if noche.estado(room):
        a_la_vista = noche.vistas(room) | {tuple(p) for p in noche.estado(room)["descubiertas"]}
    for y in range(max(0, b["y"]-pasos), min(scene["rows"], b["y"]+pasos+1)):
        for x in range(max(0, b["x"]-pasos), min(scene["cols"], b["x"]+pasos+1)):
            coste = max(abs(x-b["x"]), abs(y-b["y"]))
            if not coste or a_la_vista is not None and (x, y) not in a_la_vista:
                continue
            try:
                otro = fits(room, b["id"], x, y, b["size"], b["hidden"], duel=duelo)
                check_travel(scene, b, x, y, (a for a in room["actors"]
                                             if a is not otro and a["id"] != b.get("duel")), room=room)
            except TableError:
                continue
            final = dict(b, x=x, y=y, duel=otro["id"] if otro else None)
            celdas.append(dict(x=x, y=y, pasos=coste, duelo=bool(otro), duelos=duelists(room, final)))
    return celdas


def vista(room):
    c = room["cantera"]
    f = fase(room)
    datos = {**c, **({"velas": noche.vista(room)} if c.get("velas") else {}), "fase": f, "defensas": [d["index"] for d in c.get("defensas", [])]}
    if f == "replica":
        hit = room["attack"]
        rival = reglas.piece(room, hit["from"])
        exceso = hit["guard"] - hit["pressure"]
        if reglas.counter_weapons(room, room["actors"][0], rival):
            datos["contraataque"] = min(rival["hp"], exceso // max(1, rival["cd"]))
        datos["destinos"] = destinos(room, exceso, False)
    elif f == "bran":
        w = room["roguelite"]["walk"]["bran"]
        datos["destinos"] = destinos(room, max(0, w["base"]+w["bonus"]-w["spent"]), True)
    elif f == "umbral":
        datos["destinos"] = destinos(room, noche.COLS, False)
    return datos


def retirar_defensa(room, cmd):
    """Hasta el impacto, devolver una contribución conserva la cara original.

    Se recalculan las caras de réplica en orden de colocación. Así se puede
    retirar incluso el primero de varios dados sin duplicar el excedente.
    """
    c, golpe = room["cantera"], room["attack"]
    i = integer(cmd.get("index"), 0, len(room["pool"])-1)
    pago = next((p for p in c.get("defensas", []) if p["index"] == i), None)
    dado = room["pool"][i]
    require(pago and pago["id"] == dado["rollId"] and dado["use"] == "spent"
            and cmd.get("anchor") == golpe["rolls"][0], "Ese dado ya no defiende este golpe.")
    dado.update(use=pago["use"], position=pago.get("position"), target=None)
    if pago["use"] == "ready":
        dado.update(use="reserve", position={"x": (i+.5)/3, "y": .52})
    c["defensas"].remove(pago)
    golpe["guard"] -= dado["value"]
    golpe.pop("reactionDice", None)
    resto = golpe["guard"] - sum(room["pool"][p["index"]]["value"] for p in c["defensas"])
    for defensa in c["defensas"]:
        valor = room["pool"][defensa["index"]]["value"]
        resto += valor
        sobra = min(valor, resto - golpe["pressure"])
        if sobra > 0:
            golpe.setdefault("reactionDice", []).append({"id": defensa["id"], "value": sobra})


def ruta(room, a):
    """Busca el recorrido legal más corto hacia la distancia que prefiere cada enemigo."""
    origen = a["x"], a["y"]
    b = room["actors"][0]
    objetivo = b["x"], b["y"]
    if duelists(room, a):
        return []
    pasos = room["roguelite"]["walk"][a["id"]]
    presupuesto = pasos["base"] - pasos["spent"]
    # El arquero se aparta sin atravesar a Bran. La lanza alcanza desde
    # segunda línea si no cabe delante, pero el lancero busca fijar a Bran.
    ideal = 3 if a["perfil"] == "arquero" else 1
    def valor(p):
        dx, dy = abs(p[0] - objetivo[0]), abs(p[1] - objetivo[1])
        d = gap(dict(a, x=p[0], y=p[1]), b)
        return abs(d - ideal), len(caminos[p]), dx + dy
    caminos = {origen: []}
    cola = deque([origen])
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
    return caminos[min(caminos, key=valor)]


def avanzar(room, ejecutar):
    c, s = room["cantera"], room["roguelite"]
    a = reglas.piece(room, room["active"])
    b = room["actors"][0]
    pasos = s["walk"][a["id"]]
    if noche.estado(room):
        return noche.turno(room, a, ejecutar)
    if a["id"] not in s["mainSpent"]:
        if pasos["spent"] < pasos["base"]:
            camino = ruta(room, a)
            if camino:
                x, y = camino[0]
                ejecutar(dict(op="move", actor=a["id"], x=x, y=y))
                return
        # Una lanza o un arco trabados no tienen ataque legal. Ceder sin
        # abrir una tirada que la sala tendría que rechazar.
        if gap(a, b) <= a["alcance"] and (a["alcance"] <= 1 or not duelists(room, a)):
            arma = a["source"]["equipment"][0]
            c["intencion"] = dict(actor=a["id"], arma=arma["name"], dados=arma["damage"],
                                  base=a["offense"], exponer=False if s["exposed"] else None)
            return
    ejecutar(dict(op="pass", actor=a["id"]))


def descartar(room):
    """Conserva el resultado a la vista sin crear otro dado utilizable."""
    p = room["roguelite"]["potion"]
    tiro = next((r for r in room["rolls"] if r["id"] == p["result"]), None)
    require(tiro and tiro["sides"] == 4, "Falta la tirada de curación.")
    room["cantera"]["descarte"] = dict(id=tiro["id"], valor=tiro["value"], ronda=room["round"])


def limpiar(room):
    """Retira tiros resueltos, conserva los dados de Acción y devuelve el arma a la ficha."""
    ids = {d.get("rollId") for d in room["pool"]}
    ids.add(room["roguelite"].get("potion", {}).get("result"))
    room["rolls"] = [d for d in room["rolls"] if d.get("socket") or d["id"] in ids]
    for d in room["rolls"]:
        if d.get("socket"):
            d["mounted"] = d["socket"]


def jugar(db, room_id, room, cmd, gm, seat, catalog):
    from sistemas_mesa import _command
    require(gm, "Abre tu propia práctica de Bran.")
    c, s = room["cantera"], room["roguelite"]
    f = fase(room)
    op = cmd.get("op")
    require(isinstance(op, str), "Elige una acción.")
    require(f not in ("derrota", "victoria"), "El combate ha terminado. Puedes repetirlo.")
    def ejecutar(evento):
        return _command(db, room_id, room, evento, gm, seat, catalog)

    # Recoger los dados caídos sale solo y no decide nada. Si coincide con un
    # gesto del jugador, llega tarde sin estorbar. La luz valida su propia sala.
    if op.startswith("cantera.") and op != "cantera.recoger":
        require(cmd.get("serie") == c["serie"], "La situación ha cambiado.")
    if op.startswith("vela."):
        require(c.get("velas") and f in ("umbral", "bran") and not room.get("_barrido"), "Espera a tu turno.")
        gesto = {"vela.llevar": noche.llevar, "vela.antorcha": noche.antorcha, "vela.puerta": lambda r, _: noche.abrir(r)}.get(op)
        require(gesto, "Lleva la luz o abre la puerta.")
        gesto(room, cmd)
    elif f == "umbral" and op == "move":
        noche.pasear(room, cmd, destinos(room, noche.COLS, False))
    elif op == "cantera.avanzar":
        require(f == "avance", "Espera al rival.")
        limpiar(room)
        avanzar(room, ejecutar)
    elif op == "cantera.descartar":
        p = s.get("potion", {})
        require(f == "bran" and not c.get("descarte") and p.get("result")
                and cmd.get("anchor") == p["result"], "El frasco ya no está en la mesa.")
        descartar(room)
    elif op == "cantera.perdida":
        # La herida ya está descontada. Este gesto sólo recoge las piezas y
        # no vuelve a bajar Vida ni vuelve a conceder Furia, incluso al recargar.
        require(f == "herida" and cmd.get("anchor") == c["ultimo"]["id"],
                "Esa pérdida ya está recogida.")
        c["corazones"] = []
    elif op == "cantera.retirar":
        require(f in ("defensa", "replica"), "Ese ataque ya se ha resuelto.")
        retirar_defensa(room, cmd)
    elif op == "cantera.riesgo":
        require(f == "riesgo" and type(cmd.get("exponer")) is bool and not s["exposed"],
                "Decide antes de la tirada y una sola vez por ronda.")
        ataque = c["intencion"]
        ataque["exponer"] = cmd["exponer"]
        if ataque["exponer"]:
            s["exposed"] = True
            c["exposiciones"] += 1
            rival = reglas.piece(room, ataque["actor"])
            rival["source"]["equipment"][0]["damage"] = ataque["dados"] + " + 1d4"
    elif op == "cantera.fusion":
        require(f == "fusion", "Ya no quedan dados por fusionar.")
        i = integer(cmd.get("slot"), 0, 2)
        require(c["dados"][i] in (4, 8), "Elige un d4 o un d8 de la reserva.")
        c["dados"][i] += 4
        c["pendientes"] -= 1
        c["fusiones"] += 1
    elif op == "cantera.recoger":
        require(f == "bran" and not room.get("_barrido"), "Espera a que termine el golpe.")
        limpiar(room)
    elif op == "attack" and f == "tirada":
        ataque = c["intencion"]
        require(cmd.get("actor") == ataque["actor"] and cmd.get("target") == "bran" and cmd.get("item") == 0,
                "La intención del rival ha cambiado.")
        ejecutar(cmd)
        c["defensas"] = []
        if ataque["exponer"]:
            reglas.piece(room, ataque["actor"])["source"]["equipment"][0]["damage"] = ataque["dados"]
            room["attack"]["exposed"] = True
            room["rolls"][-1].update(label="Exponerse", finish="critical")
        c["intencion"] = None
    else:
        # La práctica sólo concede al navegador los gestos de Bran y las tiradas
        # físicas de una respuesta ya autorizada. No admite la vía de arbitraje.
        cmd = {k: v for k, v in cmd.items() if k not in ("relocate", "fichaManual")}
        if op in ("feltrest", "contacts"):
            require(cmd.get("actor", "bran") == "bran", "Esa pieza no es de Bran.")
        elif f == "golpe":
            require(op in ("rog.extra", "guard", "barrido.colocar"), "Espera a que caigan los dados.")
            if op == "guard":
                require(cmd.get("sides") == 4, "La criatura se defiende con un d4.")
        elif f in ("defensa", "replica"):
            require(op in ("assign", "resolve", "rog.react") and cmd.get("actor", "bran") == "bran",
                    "Resuelve antes la defensa de Bran.")
            if op == "assign":
                require(cmd.get("target") == "bran", "Arrastra un dado a Bran para defender.")
                i = integer(cmd.get("index"), 0, len(room["pool"])-1)
                pieza = room["pool"][i]
                pago = dict(index=i, id=pieza["rollId"], use=pieza["use"], position=pieza.get("position"))
        else:
            require(f == "bran" and cmd.get("actor", "bran") == "bran", "Espera a tu turno.")
            require(op in ("assign", "move", "undoMove", "loadout", "attack", "pass", "putdie",
                           "rog.placeFury", "rog.talent", "rog.sprint", "rog.heal", "rog.potion",
                           "rog.aid", "gear", "tray", "free", "handful"), "Usa los dados de la ficha.")
            if op == "attack":
                rival = reglas.piece(room, cmd.get("target"))
                b = room["actors"][0]
                require(cmd.get("gear") in ("axe", "axe2", "greatsword") and rival["kind"] == "enemy",
                        "Lanza un dado del arma que llevas en mano.")
                require(gap(b, rival) <= 1,
                        "Acerca a Bran a una casilla del rival.")
        if c.get("velas"):
            noche.antes(room, cmd)
        if op == "pass":
            # Los dados que el jugador retiró del ataque vuelven al paño
            # antes del turno del enemigo. Ni se pagan ni se vuelven a tirar.
            for i, d in enumerate(room["pool"]):
                if d.get("use") == "aim":
                    d.update(use="reserve", target=None, position={"x": (i + .5)/3, "y": .52})
        defendiendo = f in ("defensa", "replica")
        if defendiendo and op in ("resolve", "rog.react"):
            vivas = {i for i, p in prepare_material(room)["stones"].items() if p["slot"] == "life"}
        if op == "rog.placeFury":
            # Apoyar en una losa es reversible y no aporta daño a ningún blanco.
            punto = cmd.get("losa")
            if punto is not None:
                require(isinstance(punto, dict) and cmd.get("target") is None, "Elige losa o rival.")
                punto = dict(x=numeric(punto.get("x"), -.5, room["scene"]["cols"]-.5),
                             y=numeric(punto.get("y"), -.5, room["scene"]["rows"]-.5))
        # La primera maniobra posterior también despeja la losa. Durante
        # este turno siguen siendo posibles tanto devolver como repetir.
        if op in ("pass", "attack", "move") and s.get("potion", {}).get("result") and not c.get("descarte"):
            descartar(room)
        ejecutar(cmd)
        if op == "rog.heal" or (op == "rog.potion" and cmd.get("action") == "return"):
            c["descarte"] = None
        if op == "rog.placeFury":
            c.setdefault("sueltas", [None]*3)[cmd["slot"]] = punto
        if op == "pass":
            c["sueltas"] = [None]*3
        if defendiendo and op == "assign":
            c.setdefault("defensas", []).append(pago)
        if defendiendo and op in ("resolve", "rog.react") and not room["attack"]:
            c["defensas"] = []
            c["corazones"] = [int(i) for i, p in prepare_material(room)["stones"].items()
                              if i in vivas and p["slot"] == "cup"] if room["actors"][0]["hp"] else []
            limpiar(room)
    if s.get("potion"):
        pocion_mesa.sync(room)
    if s["phase"] == "iniciativa" and any(a["hp"] for a in room["actors"][1:]):
        repartir(db, room_id, room, catalog)
    if not room["attack"] and not room.get("_barrido"):
        for a in room["actors"][1:]:
            if not a["hp"] and not a["hidden"]:
                a["hidden"] = True
                if a.get("duel"):
                    reglas.piece(room, a.pop("duel")).pop("duel", None)
    if c.get("velas"):
        noche.anotar(room)
    if op not in ("feltrest", "contacts"):
        c["serie"] += 1
