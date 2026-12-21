"""Mesa de dirección del Patio. Estado local compartido por PC y móvil."""
import argparse
import base64
import gzip
import hashlib
import ipaddress
import json
import os
import re
import secrets
import socket
import sqlite3
import threading
from collections import OrderedDict
from contextlib import closing
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import bestiario_mesa as bestiary
from presencia_mesa import Gestures
from encuentro_dirigido import TableError, base_size, new_table, require
from escenarios_mesa import SCENARIO_TABLE, library
from importar_canvas import import_canvas
import sistemas_mesa as systems
from cartografia_mesa import MAP_BYTES, image_signature, punto_de_vista


BASE = Path(__file__).resolve().parent
ART = BASE.parent / "arte"
ASSETS = {"/arte/bran.webp": ART / "barbaro/bran.webp", "/arte/cinzel.woff2": ART / "barbaro/cinzel-clase.woff2"}
ASSETS["/arte/vida.webp"] = ART / "barbaro/sello-de-vida.webp"
ASSETS["/arte/goblin.webp"] = ART / "goblin.webp"
ASSETS["/arte/yerma.webp"] = ART / "yerma.webp"
ASSETS["/arte/picaro.webp"] = BASE.parents[3] / "public/canvas3d/box/picaro.webp"
ASSETS["/arte/blason.webp"] = ART / "barbaro/escudo.webp"
for path in [*ART.glob("dado-*.webp"), ART / "fractura-granate.webp"]:
    ASSETS["/arte/" + path.name] = path


def compact(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


def map_reference(table):
    """Identifica sólo los píxeles que puede ver este puesto, incluida su niebla."""
    scene = table["scene"]
    if scene["background"]:
        scene["background"] = image_signature(scene["background"])
    if scene.get("nomaPieces"):
        scene["nomaPieces"] = [
            {**p, "art": image_signature(p["art"])} if p.get("art") else p for p in scene["nomaPieces"]
        ]
    layers = table.get("utiles", {})
    if any(z.get("texture") for z in layers.get("areas", [])):
        # La vista del máster puede compartir la lista con el estado persistido.
        layers["areas"] = [{**z, "texture": image_signature(z["texture"])} if z.get("texture") else z
                           for z in layers["areas"]]
    return table


@lru_cache(maxsize=1)
def physical_page(path, modified):
    html=path.read_bytes()
    return html,gzip.compress(html,compresslevel=4,mtime=0)


@lru_cache(maxsize=1)
def preview_page(path, modified, room, key):
    html=physical_page(path,modified)[0]
    body=f'<body data-preview-room="{room}" data-preview-key="{key}"'.encode()
    html=html.replace(b"<body",body,1)
    return html,gzip.compress(html,compresslevel=4,mtime=0)


class Tables:
    def __init__(self, path, catalog):
        self.path = path
        self.catalog = catalog
        self.refresh_lock = threading.Lock()
        self.motion_lock = threading.Lock()
        self.motion_states = OrderedDict()
        with closing(self.connection()) as db:
            db.executescript("""
              CREATE TABLE IF NOT EXISTS salas(id TEXT PRIMARY KEY,gm TEXT NOT NULL,player TEXT NOT NULL,
                state TEXT NOT NULL,rev INTEGER NOT NULL,pub INTEGER NOT NULL);
              CREATE TABLE IF NOT EXISTS acciones(sala TEXT,role TEXT,key TEXT,actor TEXT,PRIMARY KEY(sala,role,key));
            """ + SCENARIO_TABLE + systems.TABLES)

    def connection(self):
        return sqlite3.connect(self.path, timeout=6)

    def credentials(self, db, room_id, key, row):
        if not row or not key:
            raise PermissionError
        if secrets.compare_digest(row[0],self.digest(key)):
            return True,"bran"
        if secrets.compare_digest(row[1].encode(),key.encode()):
            return False,"bran"
        for seat,invite in db.execute("SELECT puesto,enlace FROM puestos WHERE sala=?", (room_id,)):
            if secrets.compare_digest(invite.encode(),key.encode()):
                return False,seat
        raise PermissionError

    def motion(self, room_id, key, gestures, command):
        with closing(self.connection()) as db:
            db.execute("BEGIN")
            row=db.execute("SELECT gm,player,rev FROM salas WHERE id=?",(room_id,)).fetchone()
            gm,seat=self.credentials(db,room_id,key,row)
            # Los fotogramas no vuelven a leer el fondo, los escenarios guardados ni el equipo.
            with self.motion_lock:
                cached=self.motion_states.get(room_id)
                if cached and cached[0]==row[2]:
                    state=cached[1]
                else:
                    saved=json.loads(db.execute("SELECT state FROM salas WHERE id=?",(room_id,)).fetchone()[0])
                    state={"actors":[{k:a[k] for k in ("id","size","x","y","hidden","blocksVision","controlledBy") if k in a} for a in saved["actors"]]}
                    state["round"]=saved["round"]
                    state["felt_rolls"]=[d.get("rollId") for d in saved["pool"]]
                    state["rolls_by_id"]={r["id"]:r for r in saved["rolls"]}
                    state["loot"]={"coins":saved.get("loot",{}).get("coins",[])}
                    state["utiles"]={"areas":saved.get("utiles",{}).get("areas",[])}
                    state["magia"]={"nieblas":saved.get("magia",{}).get("nieblas",[])}
                    if "scene" in saved:
                        state["scene"]={k:v for k,v in saved["scene"].items() if k!="background"}
                    self.motion_states[room_id]=(row[2],state)
                self.motion_states.move_to_end(room_id)
                if len(self.motion_states)>48:
                    self.motion_states.popitem(last=False)
        return gestures.exchange(room_id,state,gm,command,seat)

    def create(self, map_copy=None, *, paso=False, grupo=False, bran=False, dados_rojos=False,
               empieza_bran=False, curacion=False, botin=False, cantera=None):
        room_id, gm, player = secrets.token_urlsafe(12), secrets.token_urlsafe(24), secrets.token_urlsafe(24)
        state = new_table(self.catalog["enemies"])
        if map_copy is not None:
            import_canvas(state, map_copy)
        with closing(self.connection()) as db, db:
            if cantera is not None:
                from ensayo_furia import preparar
                preparar(db, room_id, state, self.catalog["enemies"], cantera)
            elif bran:
                from ensayo_bran import preparar_defensa
                preparar_defensa(db, room_id, state, self.catalog["enemies"], dados_rojos=dados_rojos,
                                 empieza_bran=empieza_bran or curacion, curacion=curacion)
            if botin:
                from ensayo_botin import preparar
                preparar(db, room_id, state, self.catalog["enemies"])
            if paso or grupo:
                from paso_del_fresno import preparar
                preparar(db, room_id, state, self.catalog["enemies"], grupo=grupo)
            db.execute("INSERT INTO salas VALUES(?,?,?,?,1,1)", (room_id, self.digest(gm), player, compact(state)))
        return {"id": room_id, "key": gm}

    @staticmethod
    def digest(value):
        return hashlib.sha256(value.encode()).hexdigest()

    def visit(self, room_id, key, cmd=None, catalogue=False, refresh=False, since=None, native_map=False):
        with closing(self.connection()) as db, db:
            db.execute("BEGIN IMMEDIATE" if cmd is not None else "BEGIN")
            row = db.execute("SELECT gm,player,rev,pub FROM salas WHERE id=?", (room_id,)).fetchone()
            if not row or not key:
                raise PermissionError
            hashed, invitation, rev, pub = row
            gm,seat=self.credentials(db,room_id,key,row)
            other=dict(db.execute("SELECT puesto,rev FROM puestos WHERE sala=?", (room_id,)))
            def revision():
                return rev if gm else pub if seat=="bran" else other[seat]
            if catalogue:
                if not gm:
                    raise PermissionError
                if refresh:
                    with self.refresh_lock:
                        self.catalog = bestiary.refresh()
                return {**self.catalog, "enemies": [dict(a, base=base_size(a)) for a in self.catalog["enemies"]]}
            if cmd is None and since == str(revision()):
                return None
            state=json.loads(db.execute("SELECT state FROM salas WHERE id=?",(room_id,)).fetchone()[0])
            systems.prepare(state)
            chosen=None
            if cmd is not None:
                event = cmd.get("event", "")
                require(isinstance(event, str) and re.fullmatch(r"[a-zA-Z0-9_-]{8,80}", event), "Falta el identificador de la acción.")
                role = "gm" if gm else "player" if seat=="bran" else seat
                old = db.execute("SELECT actor FROM acciones WHERE sala=? AND role=? AND key=?", (room_id, role, event)).fetchone()
                if old:
                    chosen = old[0]
                else:
                    if cmd.get("rev") != revision():
                        raise InterruptedError
                    before={s:compact(map_reference(systems.view(state,False,s,True))) for s in ("bran",*other)}
                    with punto_de_vista(state,seat):
                        chosen=systems.command(db,room_id,state,cmd,gm,seat,self.catalog["enemies"])
                        if state.get("branPractice") and not state.get("attack"):
                            from ensayo_bran import cerrar_apertura
                            cerrar_apertura(db, room_id, state, self.catalog["enemies"])
                    if cmd.get("op") == "invite":
                        invitation = secrets.token_urlsafe(24)
                        db.execute("UPDATE salas SET player=? WHERE id=?", (invitation, room_id))
                    rev += 1
                    pub += before["bran"] != compact(map_reference(systems.view(state,False,"bran",True)))
                    for s in other:
                        if before[s] != compact(map_reference(systems.view(state,False,s,True))):
                            other[s]+=1
                            db.execute("UPDATE puestos SET rev=? WHERE sala=? AND puesto=?",(other[s],room_id,s))
                    db.execute("UPDATE salas SET state=?,rev=?,pub=? WHERE id=?", (compact(state), rev, pub, room_id))
                    db.execute("INSERT INTO acciones VALUES(?,?,?,?)", (room_id, role, event, chosen))
            result = {"role": "master" if gm else "player", "rev": revision(), "table": systems.view(state, gm,seat,native_map)}
            if gm:
                result["invitation"] = invitation
                result["invitations"]=dict(db.execute("SELECT puesto,enlace FROM puestos WHERE sala=?", (room_id,)))
                result["table"]["library"] = library(db,room_id)
                if state.get("practiceSeats"):
                    result["table"]["practiceSeats"] = True
            if chosen:
                result["chosen"] = chosen
            return result


class ServidorMesa(ThreadingHTTPServer):
    # Varias hojas pueden pedir sus grabados en paralelo al entrar en sala.
    # Se amplía la cola de conexiones pendientes sin repetir jugadas en la red.
    request_queue_size = max(64, ThreadingHTTPServer.request_queue_size)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def raw(self, status, body=b"", mime="application/json; charset=utf-8", cache="no-store", encoding=None, frame_deny=False):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        if encoding:
            self.send_header("Content-Encoding", encoding)
        if mime.startswith("text/html"):
            self.send_header("Vary", "Accept-Encoding")
        if frame_deny:
            self.send_header("X-Frame-Options","DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if body:
            try:
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass

    def answer(self, code, data):
        self.raw(code, compact(data).encode())

    def do_GET(self):
        path = urlsplit(self.path).path
        if path.startswith("/api/"):
            return self.api()
        if path=="/patio":
            if not getattr(self.server,"preview",None):
                return self.answer(404,{})
            hosts={f"localhost:{self.server.server_port}",f"127.0.0.1:{self.server.server_port}"}
            if (not ipaddress.ip_address(self.client_address[0]).is_loopback
                or self.headers.get("Host") not in hosts
                or self.headers.get("Sec-Fetch-Dest") not in (None,"document")):
                return self.answer(403,{})
            page=self.server.pagina
            plain,compressed=preview_page(page,page.stat().st_mtime_ns,*self.server.preview)
            send_gzip="gzip" in self.headers.get("Accept-Encoding","")
            return self.raw(200,compressed if send_gzip else plain,"text/html; charset=utf-8",encoding="gzip" if send_gzip else None,
                            frame_deny=True)
        if path in ("/", "/Master.html", "/Jugador.html"):
            page=self.server.pagina
            plain,compressed=physical_page(page,page.stat().st_mtime_ns)
            send_gzip="gzip" in self.headers.get("Accept-Encoding","")
            self.raw(200,compressed if send_gzip else plain,"text/html; charset=utf-8",encoding="gzip" if send_gzip else None)
        elif path=="/Guia.html":
            from guia_mesa import guide
            chapter=parse_qs(urlsplit(self.path).query).get("pliego",["recorrido"])[0]
            self.raw(200,guide(chapter),"text/html; charset=utf-8")
        elif re.fullmatch(r"/utiles/forja/[a-zA-Z0-9_-]{1,120}\.webp",path):
            file=systems.utiles_canvas.archivo_arte(path.rsplit("/",1)[-1])
            if not file or not Path(file).is_file():
                return self.answer(404,{})
            self.raw(200,Path(file).read_bytes(),"image/webp","private, max-age=14400")
        elif path in ASSETS or re.fullmatch(r"/retratos/[0-9a-f]{24}\.webp", path):
            file = ASSETS.get(path, bestiary.DEST / path.rsplit("/", 1)[-1])
            if not file.is_file():
                return self.answer(404, {})
            self.raw(200, file.read_bytes(), "font/woff2" if path.endswith(".woff2") else "image/webp", "private, max-age=3600")
        else:
            self.answer(404, {})

    def do_POST(self):
        origin = self.headers.get("Origin")
        if origin and urlsplit(origin).netloc != self.headers.get("Host"):
            return self.answer(403, {"error": "Origen no válido."})
        self.api(True)

    def api(self, post=False):
        route = urlsplit(self.path)
        try:
            if post:
                length = int(self.headers.get("Content-Length", "0"))
                require(0 <= length <= 4 * ((MAP_BYTES + 2) // 3) + 4096, "Petición demasiado extensa.")
                if route.path == "/api/salas":
                    address = self.client_address[0]
                    if not ipaddress.ip_address(address).is_loopback and address != self.server.address_lan:
                        return self.answer(403, {"error": "Abre la mesa de máster en el PC que la aloja."})
                    require(length <= 4 * ((MAP_BYTES + 2) // 3) + 128 * 1024, "La copia del mapa es demasiado extensa.")
                elif length > 8192:
                    destination = re.fullmatch(r"/api/salas/([\w-]+)", route.path)
                    require(destination, "Petición demasiado extensa.")
                    key = self.headers.get("Authorization","").removeprefix("Bearer ")
                    self.server.tables.visit(destination.group(1),key,catalogue=True)
                cmd = json.loads(self.rfile.read(length) or b"{}")
                require(isinstance(cmd, dict), "Acción desconocida.")
                allow_import = route.path == "/api/salas" and cmd.get("op") == "import-noma"
                sample = cmd.get("op") == "util.area" and length <= systems.utiles_canvas.MAX_TILE_REQUEST
                require(length <= 8192 or allow_import or sample or cmd.get("op") in ("background","fog"),"Petición demasiado extensa.")
            if route.path == "/api/salas" and post:
                address = self.client_address[0]
                if not ipaddress.ip_address(address).is_loopback and address != self.server.address_lan:
                    return self.answer(403, {"error": "Para crear una sala, abre la mesa de máster en el PC que la aloja. Para unirte, abre tu invitación."})
                if cmd.get("op") == "import-noma":
                    require(isinstance(cmd.get("map"), dict), "No hay un mapa de NOMA para copiar.")
                    return self.answer(201, {**self.server.tables.create(cmd["map"]), "imported": True, "pieces": len(cmd["map"].get("pieces", []))})
                if cmd.get("op") == "botin-de-bran":
                    require(os.environ.get("VELADA_ESTUDIO_BOTIN") == "1", "Abre el ensayo de la gaveta.")
                    return self.answer(201, self.server.tables.create(botin=True))
                return self.answer(201, self.server.tables.create(
                    cantera=cmd.get("combate", "goblins") if cmd.get("op") == "cantera-bran" else None,
                    bran=cmd.get("op") in ("defensa-de-bran", "furia-de-bran"),
                    dados_rojos=cmd.get("op") == "furia-de-bran",
                    empieza_bran=cmd.get("op") == "furia-de-bran" and cmd.get("inicio") == "ataque",
                    curacion=cmd.get("op") == "furia-de-bran" and cmd.get("inicio") == "cura",
                    paso=cmd.get("op") == "paso-del-fresno",
                    grupo=cmd.get("op") == "grupo-del-fresno"))
            match = re.fullmatch(r"/api/salas/([\w-]+)(/bestiario|/gestos|/mapa)?", route.path)
            if not match:
                return self.answer(404, {})
            room, catalog = match.groups()
            key = self.headers.get("Authorization", "").removeprefix("Bearer ")
            query = parse_qs(route.query)
            if catalog == "/mapa":
                if post:
                    return self.raw(405)
                table = self.server.tables.visit(room, key, native_map=True)["table"]
                scene = table["scene"]
                assets = [scene["background"], *(p.get("art") for p in scene.get("nomaPieces", []))]
                assets.extend(z.get("texture") for z in table.get("utiles", {}).get("areas", []))
                data = next((art for art in assets if art and query.get("v") == [image_signature(art)]), None)
                if not data:
                    return self.raw(404)
                mime, payload = data.removeprefix("data:").split(";base64,", 1)
                return self.raw(200, base64.b64decode(payload), mime)
            if catalog == "/gestos":
                return self.answer(200,self.server.tables.motion(room,key,self.server.gestures,cmd if post else None))
            since = query.get("despues", [None])[0]
            result = self.server.tables.visit(room, key, cmd if post and not catalog else None,
                                             bool(catalog), post and bool(catalog), since, query.get("lamina") == ["ref"])
            if result is None:
                return self.raw(204)
            if not catalog and query.get("lamina") == ["ref"]:
                map_reference(result["table"])
            if "invitation" in result:
                result["lan"] = self.server.address_lan
            return self.answer(200, result)
        except PermissionError:
            self.answer(403, {"error": "Este enlace no da acceso a la sala."})
        except InterruptedError:
            self.answer(409, {"error": "La mesa acaba de cambiar. Vuelve a hacer el gesto."})
        except (TableError, ValueError, TypeError, IndexError) as exc:
            self.answer(422, {"error": str(exc) if isinstance(exc, TableError) else "Acción no válida."})
        except (OSError, sqlite3.Error):
            self.answer(503, {"error": "No se pudo completar la operación. Se conserva la última mesa guardada."})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--puerto", type=int, default=4182)
    parser.add_argument("--bind", default="0.0.0.0")
    parser.add_argument("--pagina",type=Path,default=BASE.parent/"Mesa dirigida.html")
    parser.add_argument("--archivo", type=Path, default=Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "NOMA" / "Patio de Ceniza" / "salas.sqlite3")
    parser.add_argument("--preview-room-file",type=Path)
    args = parser.parse_args()
    preview=None
    if args.preview_room_file:
        if args.bind!="127.0.0.1":
            parser.error("The private preview requires --bind 127.0.0.1")
        try:
            record=json.loads(args.preview_room_file.read_text(encoding="utf-8"))
            preview=tuple(record[k] for k in ("room","key"))
            if not all(re.fullmatch(r"[a-zA-Z0-9_-]{1,128}",v) for v in preview):
                raise ValueError
        except (OSError,ValueError,TypeError,KeyError):
            parser.error("Invalid private preview room file")
    args.archivo.parent.mkdir(parents=True, exist_ok=True)
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        try:
            sock.connect(("192.0.2.1", 80))
            lan = sock.getsockname()[0]
        except OSError:
            lan = "127.0.0.1"
    with ServidorMesa((args.bind, args.puerto), Handler) as server:
        server.tables = Tables(args.archivo, bestiary.cached())
        server.preview=preview
        server.pagina=args.pagina.resolve()
        server.gestures = Gestures()
        server.address_lan = lan
        print(f"Mesa de dirección: http://127.0.0.1:{server.server_port}/Master.html", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
