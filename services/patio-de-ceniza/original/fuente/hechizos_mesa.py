"""Niebla arcana y Barrera rúnica. Estado compartido, recursos del puesto y efectos de encuentro."""
import secrets

from cartografia_mesa import blocked_edges, checked_cell, clear_line, effective_fog, extent, get_scene, integer, require, visible_actor
from cartografia_mesa import duelists, same_air, smoke_cells, smoke_groups
import modo_roguelite as rog

HECHIZOS = {"mist": "Niebla arcana", "barrier": "Barrera rúnica"}
FOCOS = {"staff": {"name": "Bastón arcano", "range": 3, "sides": 8},
         "wand": {"name": "Varita", "range": 2, "sides": 4}}
PROTECCIONES = {"critico": "Crítico", "perforante": "Perforación", "conmocion": "Conmoción", "empuje": "Empuje"}


def _equipar_foco(actor, foco):
    item = FOCOS[foco]
    gear = actor["source"].setdefault("equipment", [])
    equipped = {"id": "catalizador-del-puesto", "name": item["name"], "damage": f'1d{item["sides"]}',
                "range": "Lejano" if foco == "staff" else "Intermedio", "cost": 1, "description": "",
                "traits": "Catalizador, Dos manos" if foco == "staff" else "Catalizador, Crítico"}
    current = next((i for i, w in enumerate(gear) if w.get("id") == equipped["id"] or w.get("name") == "Arma"), None)
    if current is None:
        gear.insert(0, equipped)
    else:
        gear[current] = equipped


def preparar(room):
    return room.setdefault("magia", {"magos": {}, "nieblas": [], "barreras": {}, "ronda": None, "encuentro": None})


def preparar_mago(room, seat):
    actor = rog.piece(room, seat)
    require(actor["id"] != "bran" and actor["kind"] == "hero", "Prepara un puesto de Mago distinto de Bran.")
    require(rog.preparar(room)["phase"] in ("mesa", "campamento", "botin"), "Prepara al Mago entre encuentros.")
    m = preparar(room)["magos"]
    if seat in m:
        return m[seat]
    actor["classIdentity"] = "Mago"
    _equipar_foco(actor, "staff")
    return m.setdefault(seat, {"level": 1, "focus": "staff", "slots": ["mist", "barrier", "mist"], "used": [False]*3,
                                "mana": 0, "guard": None, "conserved": False})


def avanzar(room, anterior=None):
    magic = preparar(room)
    r = rog.preparar(room)
    active = r["phase"] in ("iniciativa", "turnos")
    if active and magic["encuentro"] != r["encounter"]:
        magic["encuentro"], magic["ronda"] = r["encounter"], room["round"]
        for m in magic["magos"].values():
            m.update(mana=2 if m["level"] >= 5 else 1, guard=None, conserved=False)
    elif active and magic["ronda"] != room["round"]:
        magic["ronda"] = room["round"]
        for m in magic["magos"].values():
            m["mana"] = min(3, m["mana"]+1)
    elif not active and magic["encuentro"] is not None:
        magic.update(encuentro=None, ronda=None, barreras={}, nieblas=[])
        for m in magic["magos"].values():
            m.update(mana=0, guard=None, used=[False]*3, conserved=False)


def bono_cd(room, target):
    key = target.get("id") if isinstance(target, dict) else target
    return int(key in room.get("magia", {}).get("barreras", {}))


def neutraliza(room, target, rasgo):
    key = target.get("id") if isinstance(target, dict) else target
    data = room.get("magia", {})
    return (rasgo in data.get("barreras", {}).get(key, {}).get("protecciones", [])
            or data.get("magos", {}).get(key, {}).get("guard") == rasgo)


def _cells(piece):
    if isinstance(piece, dict):
        return extent(piece)
    return {tuple(piece)}


def vision_humo(room, origen, destino):
    clouds = smoke_groups(smoke_cells(room))
    if not clouds or not origen or not destino:
        return True
    return any(same_air(a, b, clouds) for a in _cells(origen) for b in _cells(destino))


def _vision(room, origen, cells):
    scene = get_scene(room)
    walls = blocked_edges(scene)
    from utiles_canvas import arboles_opacos
    from cartografia_mesa import wall_cells
    trees = arboles_opacos(scene,origen) | wall_cells(room)
    for a in room["actors"]:
        if a.get("blocksVision") and not a.get("hidden") and a["id"] != origen["id"]:
            trees |= extent(a)
    clouds = smoke_groups(smoke_cells(room))
    fog = set(tuple(c) for c in scene["fog"])
    if scene["vision"]:
        fog |= effective_fog(room, origen["id"])
    return {dest for dest in cells if dest not in fog and any(
        clear_line(src,dest,walls,trees) and same_air(src,dest,clouds) for src in extent(origen))}


def _dist(origin, square):
    return min(max(abs(a[0]-square[0]), abs(a[1]-square[1])) for a in extent(origin))


def _blind(a):
    return a.get("cegado") or "cegado" in [str(s).casefold() for s in a.get("status", [])]


def _adaptacion_libre(room, actor):
    if neutraliza(room, actor, "conmocion"):
        return False
    if actor["id"] == "bran":
        # La protección es de la prenda equipada; una cartilla suelta en mesa carece de efecto.
        from material_mesa import prepare_material
        return prepare_material(room)["gear"]["armor"].get("slot") != "body"
    return "conmocion" not in actor.get("negatedTraits", [])


def aplicar(room, cmd, gm, seat="bran"):
    avanzar(room)
    magic = preparar(room)
    sk = cmd.get("actor", seat)
    op = cmd.get("op")
    if op == "magia.preparar":
        require(gm, "El máster prepara la pieza de clase.")
        preparar_mago(room, sk)
        return
    a = rog.owner(room, sk, gm, seat)
    require(sk in magic["magos"] and a["kind"] == "hero", "Esta pieza no tiene un grimorio preparado.")
    m = magic["magos"][sk]
    if op == "magia.libro":
        require(rog.preparar(room)["phase"] not in ("turnos", "iniciativa"), "Prepara el grimorio entre encuentros.")
        focus = cmd.get("focus", m["focus"])
        lvl = integer(cmd.get("level", m["level"]), 1, 10)
        slots = cmd.get("slots", m["slots"])
        require(focus in FOCOS and isinstance(slots,list) and len(slots)==3 and all(isinstance(x,str) and x in HECHIZOS for x in slots),
                "Elige un Catalizador y tres copias de los conjuros del taller.")
        require(gm or lvl==m["level"], "El nivel de la prueba lo prepara el máster.")
        m.update(focus=focus, level=lvl, slots=list(slots), used=[False]*3)
        _equipar_foco(a, focus)
        return
    if op == "magia.tunica":
        require(rog.preparar(room)["phase"] in ("iniciativa","turnos") and not m["guard"] and cmd.get("guard") in PROTECCIONES,
                "La protección de la Túnica se elige una vez por encuentro.")
        m["guard"] = cmd["guard"]
        return
    require(op=="magia.lanzar", "Elige un conjuro preparado.")
    s=rog.preparar(room)
    require(cmd.get("encounter")==s["encounter"] and cmd.get("round")==room["round"], "La ronda cambió mientras apuntabas.")
    rog.own_turn(room,a)
    require(rog.standing(a) and not a.get("cannotAttack") and not a.get("preventAttack"), "El Mago no puede lanzar en su estado actual.")
    require(m["guard"], "Elige primero qué rasgo neutraliza la Túnica.")
    slot=integer(cmd.get("slot"),0,2)
    require(not m["used"][slot], "Esta copia ya se gastó.")
    d=rog.available_die(room,a,cmd.get("index"))
    require(d["use"]=="ready", "Devuelve primero el dado reservado a la mano.")
    power, conserve=cmd.get("power",False), cmd.get("conserve",False)
    require(type(power) is bool and type(conserve) is bool, "Comprueba la potenciación del conjuro.")
    require(not conserve or m["level"]>=2 and not m["conserved"], "Conservación arcana exige nivel 2 y un uso disponible.")
    cost=int(power)+int(conserve)
    require(cost<=m["mana"], "Falta Maná para esa combinación.")
    spell=m["slots"][slot]
    require(cmd.get("spell")==spell, "La copia preparada ha cambiado.")
    if spell=="mist":
        scene=get_scene(room);x,y=cmd.get("x"),cmd.get("y");checked_cell(scene,x,y)
        n=3 if power else 2
        cells={(x+dx,y+dy) for dx in range(n) for dy in range(n)}
        require(x+n<=scene["cols"] and y+n<=scene["rows"], "La plantilla completa ha de caber en el mapa.")
        require(not duelists(room, a), "El alcance de este Catalizador impide usarlo en Duelo.")
        require(not _blind(a), "El Mago debe ver toda la plantilla.")
        require(max(_dist(a,c) for c in cells)<=FOCOS[m["focus"]]["range"], "Una de las losas queda fuera del alcance del Catalizador.")
        require(_vision(room,a,cells)==cells, "Hay losas que el Mago no puede ver.")
        magic["nieblas"].append({"id":secrets.token_hex(8),"x":x,"y":y,"n":n})
    else:
        target=rog.piece(room,cmd.get("target"))
        require(target["kind"]=="hero" and target["hp"]>0 and not target.get("hidden"), "Elige al Mago o a un aliado vivo y revelado.")
        require(target["id"] not in magic["barreras"], "Esa peana ya tiene una Barrera rúnica.")
        require(min(_dist(a,c) for c in extent(target))<=FOCOS[m["focus"]]["range"], "El aliado está fuera de alcance.")
        require(a["id"]==target["id"] or not _blind(a) and bool(_vision(room,a,extent(target))), "El Mago necesita ver al aliado.")
        require(not power or _adaptacion_libre(room,target), "La armadura ya neutraliza Conmoción.")
        protections=(["critico"] if m["focus"]=="wand" else [])+(["conmocion"] if power else [])
        magic["barreras"][target["id"]]={"protecciones":protections}
    rog.consume(d)
    s["committedTurn"] = True
    m["mana"] -= cost
    if conserve:
        m["conserved"]=True
    else:
        m["used"][slot]=True


def proyectar(room,gm,seat="bran"):
    magic=preparar(room)
    if not gm and not get_scene(room)["published"]:
        return {"disponible":False}
    actors={a["id"]:a for a in room["actors"]}
    fog=set() if gm else effective_fog(room,seat)
    origin=actors.get(seat)
    seen={key for key,a in actors.items() if gm or (visible_actor(a,fog) and
          (key==seat or vision_humo(room,origin,a)))}
    profiles={}
    for key,m in magic["magos"].items():
        a=actors.get(key)
        if not a or not (gm or key==seat and a.get("controlledBy")):
            continue
        profiles[key]={**m,"name":a["name"],"dice":[{"index":i,"sides":d["sides"],"value":d.get("value",0),"use":d.get("use","ready")}
                       for i,d in enumerate(rog.pool(room,key))]}
    clouds=[]
    floor = effective_fog(room, seat, surface=True) if not gm and magic["nieblas"] else fog
    for cloud in magic["nieblas"]:
        cells=[[cloud["x"]+i,cloud["y"]+j] for i in range(cloud["n"]) for j in range(cloud["n"])
               if (cloud["x"]+i,cloud["y"]+j) not in floor]
        if cells:clouds.append({"id":cloud["id"],"cells":cells})
    return {"disponible":bool(gm or profiles),"magos":profiles,"nieblas":clouds,"encounter":rog.preparar(room)["encounter"],
            "barreras":[{"actor":k,**v} for k,v in magic["barreras"].items() if k in seen]}

