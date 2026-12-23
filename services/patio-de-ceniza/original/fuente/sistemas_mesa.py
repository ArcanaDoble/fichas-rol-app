"""Reglas de Roguelite, material compartido y cuatro puestos de aventurero."""
import secrets

import modo_roguelite
import pocion_mesa
import utiles_canvas
import hechizos_mesa
import reparto_mesa
from cartografia_mesa import MAX_SIDE, get_scene, integer, require, punto_de_vista
from encuentro_dirigido import SIDES, apply, apply_contacts, find, fits, make_roll, new_actor, projection
from escenarios_mesa import scenario
from material_mesa import captured_dice


EXTRA_SEATS = ("puesto2", "puesto3", "puesto4")
TABLES = """
CREATE TABLE IF NOT EXISTS puestos(sala TEXT, puesto TEXT, enlace TEXT NOT NULL, rev INTEGER NOT NULL,
 PRIMARY KEY(sala,puesto));
"""


def prepare(room):
    if not room.get("bases"):
        # Las antiguas salas asignaban 1 por defecto tanto a Bran como a
        # los duendes. Respetar mapas importados y duelos ya empezados.
        for actor in room["actors"]:
            normal = actor["kind"] == "hero" or actor.get("source", {}).get("name", "").casefold() == "duende"
            if actor["size"] == 1 and (normal or actor.get("duel")):
                actor["size"] = .5
        room["bases"] = True
    modo_roguelite.preparar(room)
    utiles_canvas.preparar(room)
    hechizos_mesa.preparar(room)


def view(room, gm, seat="bran", native_map=False):
    with punto_de_vista(room,seat):
        result = projection(room, gm, seat, native_map)
        result.update(system="roguelite", seat=seat)
        if not gm and not result["scene"]["published"]:
            return result
        result["roguelite"] = modo_roguelite.proyectar(room, gm, seat)
        if room.get("cantera") and gm:
            import ensayo_furia
            result["cantera"] = ensayo_furia.vista(room)
        result["utiles"] = utiles_canvas.proyectar(room, gm, seat)
        if gm and room.get("cantera", {}).get("velas"):
            import noche_de_velas
            noche_de_velas.velar(room, result)
        if room.get("pruebaBotin"):
            import ensayo_botin
            ensayo_botin.proyectar(room, result, gm)
        result["magia"] = hechizos_mesa.proyectar(room, gm, seat)
        result["barrido"] = reparto_mesa.proyectar(room, gm, seat)
        if not gm and room.get("_barrido") and result["barrido"] is None:
            result["attack"] = None
            result["roguelite"]["strike"] = None
        if result["attack"]:
            hit = result["attack"] = dict(result["attack"])
            rolling_seat = hit.pop("rollingSeat", "master")
            if hit.get("rogExtra") and rolling_seat == ("master" if gm else seat):
                hit["autoExtra"] = True
            response = next_automatic_response(room) if gm else None
            if response == "d4":
                hit["autoGuard"] = True
            elif response == "resolve":
                hit["autoClose"] = True
        return result


def add_seat(db, room_id, room, cmd, gm):
    require(gm, "El máster dispone los puestos.")
    seat = cmd.get("seat")
    require(seat in EXTRA_SEATS and not any(a["id"] == seat for a in room["actors"]), "Elige un puesto libre.")
    name = cmd.get("name")
    require(isinstance(name,str) and 1 <= len(name.strip()) <= 36, "Escribe el nombre del personaje.")
    health = integer(cmd.get("hp",8),1,99)
    defense = integer(cmd.get("defense",6),1,99)
    action = cmd.get("sides",[8,6,4])
    require(isinstance(action,list) and len(action)==3 and all(type(s) is int and s in SIDES for s in action),
            "Elige los tres dados de la ficha.")
    damage = cmd.get("damage",6)
    require(type(damage) is int and damage in SIDES,"Elige el dado del arma.")
    initiative = integer(cmd.get("initiative",0),0,99)
    steps = integer(cmd.get("steps",2),0,99)
    art = cmd.get("art", "/arte/yerma.webp")
    require(art in ("/arte/yerma.webp", "/arte/bran.webp", "/arte/picaro.webp", "/arte/blason.webp"),
            "Elige un retrato del estuche.")
    x,y = cmd.get("x"),cmd.get("y")
    fits(room,None,x,y,.5,False)
    data = {"id":seat, "name":name.strip(), "art":art, "stats":{key:{"current":v,"max":v} for key,v in
             (("vida",health),("cd",defense),("iniciativa",initiative),("movimiento",steps))},
            "equipment":[{"name":"Arma","damage":f"1d{damage}","range":"Cercano","traits":"","description":""}],
            "abilities":[], "threat":""}
    actor = new_actor(data,x,y,.5,False,hero=True)
    actor.update(id=seat,actionSides=action)
    room["actors"].append(actor)
    room.setdefault("playerPools",{})[seat] = [dict(sides=s,value=0,use="ready",target=None) for s in action]
    if cmd.get("classIdentity")=="Mago":
        hechizos_mesa.preparar_mago(room,seat)
    db.execute("INSERT OR IGNORE INTO puestos VALUES(?,?,?,1)",(room_id,seat,secrets.token_urlsafe(24)))
    return seat


def next_automatic_response(room):
    rules = modo_roguelite.preparar(room)
    hit, sweep = room.get("attack"), room.get("_barrido")
    if not hit or hit.get("rogExtra") or (sweep and sweep["phase"] != "defensa"):
        return None
    phase = rules["phase"]
    if phase not in ("mesa", "turnos") or (phase == "turnos" and hit["guard"] > hit["pressure"]):
        return None
    defender = modo_roguelite.piece(room, hit["to"])
    if defender["kind"] == "hero":
        if room.get("cantera"):
            # Incluso sin dados el jugador tiene tiempo para leer el golpe.
            return None
        dice = modo_roguelite.pool(room, defender["id"])
        return None if any(d["value"] and d["use"] != "spent" for d in dice) else "resolve"
    if hit["enemyGuard"] or defender["id"] in rules.get("mainSpent", ()):
        return "resolve"
    if sweep and defender["source"]["name"].casefold() != "duende":
        return None
    # Un enemigo con acción tira su d4 ante un golpe que lo derribaría.
    cd = max(1, defender["cd"] + hechizos_mesa.bono_cd(room, defender["id"]))
    return "d4" if hit["pressure"] >= defender["hp"] * cd else "resolve"


def finish_ready_strikes(room):
    while next_automatic_response(room) == "resolve":
        hit = room["attack"]
        target = modo_roguelite.piece(room, hit["to"])
        before_hp = target["hp"]
        cmd = {"op": "resolve", "actor": hit["to"], "anchor": hit["rolls"][0]}
        sweep_before = reparto_mesa.antes(room, cmd, True)
        previous = modo_roguelite.antes(room, cmd, True)
        apply(room, cmd, True, [])
        if not room.get("_barrido"):
            room["log"][-1]["impact"] = {
                "from": hit["from"], "to": hit["to"], "blocks": before_hp - target["hp"],
            }
        modo_roguelite.despues(room, cmd, True, previo=previous)
        reparto_mesa.despues(room, cmd, True, previo=sweep_before)


def command(db,room_id,room,cmd,gm,seat,catalog):
    if room.get("cantera"):
        import ensayo_furia
        return ensayo_furia.jugar(db, room_id, room, cmd, gm, seat, catalog)
    if room.get("pruebaBotin"):
        import ensayo_botin
        if cmd.get("op") == "botin.gesto":
            return ensayo_botin.disponer(room, cmd, gm)
        ensayo_botin.antes(room, cmd)
    chosen = _command(db,room_id,room,cmd,gm,seat,catalog)
    if room.get("roguelite", {}).get("potion"):
        pocion_mesa.sync(room)
    if room.get("pruebaBotin"):
        ensayo_botin.despues(room, cmd)
    return chosen


def _command(db,room_id,room,cmd,gm,seat,catalog):
    op = cmd.get("op")
    require(isinstance(op,str),"Elige una acción de mesa.")
    if not gm:
        own = next((a for a in room["actors"] if a["id"]==seat),None)
        require(own and get_scene(room)["published"] and "player" in own.get("controlledBy",["player"]),
                "El máster está preparando tu puesto.")
    if op == "puesto.abrir":
        return add_seat(db,room_id,room,cmd,gm)
    if op == "puesto.renovar":
        require(gm and cmd.get("seat") in EXTRA_SEATS,"Elige la invitación de ese puesto.")
        require(db.execute("UPDATE puestos SET enlace=? WHERE sala=? AND puesto=?",
                (secrets.token_urlsafe(24),room_id,cmd["seat"])).rowcount==1,"Ese puesto todavía está libre.")
        return
    if op == "scenario":
        require(gm,"La biblioteca de escenarios pertenece al máster.")
        scenario(db,room_id,room,cmd)
        prepare(room)
        return
    if op == "scene" and ("cols" in cmd or "rows" in cmd):
        sc=get_scene(room)
        cols=integer(cmd.get("cols",sc["cols"]),2,MAX_SIDE)
        rows=integer(cmd.get("rows",sc["rows"]),2,MAX_SIDE)
        require(utiles_canvas.cabe(room,cols,rows),"Retira primero el material que quedaría fuera del mapa.")
    round_before=room["round"]
    sweep_before = reparto_mesa.antes(room,cmd,gm,seat)
    if op.startswith(("rog.","util.","magia.","barrido.")):
        module={"rog":modo_roguelite,"util":utiles_canvas,"magia":hechizos_mesa,"barrido":reparto_mesa}[op.split(".",1)[0]]
        module.aplicar(room,cmd,gm,seat)
        reparto_mesa.despues(room,cmd,gm,seat,sweep_before)
        if op in ("barrido.colocar", "rog.extra", "rog.react"):
            finish_ready_strikes(room)
        hechizos_mesa.avanzar(room,round_before)
        if "contacts" in cmd:
            apply_contacts(room,cmd,gm)
        return
    if not gm and seat!="bran":
        deposit = op == "loot" and cmd.get("action") == "pocket"
        require(deposit or op in ("move","door","pass","free","putdie","assign","attack","resolve","puesto.tirada","actionDie","tray","lend","handful","recall"),"Esa pieza pertenece a otro puesto.")
        require(not cmd.get("sockets") and not cmd.get("gear") and cmd.get("socket") is None,"Ese encaje pertenece a otra ficha.")
        if op=="attack":
            a=find(room,seat,False)
            target=find(room,cmd.get("target"),False)
            options=modo_roguelite.counter_weapons(room,a,target)
            require(any(w["id"]==str(cmd.get("item")) for w in options),
                    "Tu arma necesita un rival a su alcance y a la vista.")
    previous = modo_roguelite.antes(room,cmd,gm,seat)
    if room.get("cantera") and sweep_before and "declarados" in sweep_before:
        # Los dos destinos siguen participando aunque se haya lanzado el
        # mandoble sobre uno solo. Los dados rojos entran en el mismo reparto.
        previous["destinosFuria"] = sweep_before["declarados"]
    chosen=None
    if op=="puesto.tirada":
        actor=find(room,cmd.get("actor",seat),gm)
        require((gm or actor["id"]==seat) and actor["id"] in room.get("playerPools",{}) and actor["hp"]>0,"Elige tu reserva de acción.")
        pool=room["playerPools"][actor["id"]]
        pool=[d for d in pool if not d.get("bankKey")]
        require(all(not d["value"] for d in pool),"Esta reserva ya se ha lanzado.")
        for d,cap in zip(pool,captured_dice(room,cmd,[d["sides"] for d in pool])):
            require(not cap[2],"El dado pertenece al puesto.")
            rolled=make_roll(room,actor,d["sides"],"Reserva personal",capture=cap)
            d.update(value=rolled["value"],rollId=rolled["id"])
    elif not (isinstance(previous,dict) and previous.get("handled")):
        chosen=apply(room,cmd,gm,catalog,seat)
    modo_roguelite.despues(room,cmd,gm,seat,previous)
    reparto_mesa.despues(room,cmd,gm,seat,sweep_before)
    if op in ("attack", "assign", "guard", "resolve"):
        finish_ready_strikes(room)
    hechizos_mesa.avanzar(room,round_before)
    if op=="move":
        utiles_canvas.recoger_al_mover(room,cmd.get("actor",seat))
    return chosen
