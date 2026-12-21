"""Abre la maqueta de la gaveta o su ensayo opcional con Bran en el PC."""
import argparse
import ctypes
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time
from http.client import HTTPConnection

DIR = Path(__file__).resolve().parent


def viva(port, sala):
    conn = HTTPConnection("127.0.0.1", port, timeout=1)
    try:
        conn.request("GET", "/reparto" if sala else "/")
        r = conn.getresponse()
        html = r.read(65536)
        return r.status == 200 and b'<title>Forja' in html and b'<canvas id="mesa"' in html
    except OSError:
        return False
    finally:
        conn.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pieza", choices=["gaveta", "astrolabio", "bandolera"], default="gaveta", nargs="?")
    parser.add_argument("--solo-servidor", action="store_true")
    parser.add_argument("--guia", action="store_true", help="Abre la pluma que señala el gesto siguiente.")
    parser.add_argument("--comparar", action="store_true", help="Recupera el taller con el astrolabio.")
    parser.add_argument("--detalle", action="store_true", help="Encuadre de tres por tres, sin desplegar la mesa completa.")
    parser.add_argument("--seis", action="store_true", help="Ensayo de dos tandas con tres piezas ya guardadas.")
    parser.add_argument("--sala", action="store_true", help="Dos puestos de prueba con un archivo local independiente.")
    args = parser.parse_args()
    if args.sala and (args.comparar or args.detalle or args.seis or args.pieza != "gaveta"):
        parser.error("Las variantes de estudio se abren sin --sala.")
    nombre = "servidor-sala.cjs" if args.sala else "servidor.cjs"
    port = int(os.environ.get("PUERTO_REPARTO", "43244") if args.sala else os.environ.get("PUERTO_FORJA", "43243"))
    if not viva(port, args.sala):
        node = shutil.which("node")
        if not node:
            raise RuntimeError("Hace falta Node para abrir la maqueta.")
        proc = subprocess.Popen(
            [node, str(DIR / nombre)], cwd=DIR, stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        for _ in range(45):
            time.sleep(.15)
            if viva(port, args.sala):
                break
            if proc.poll() is not None:
                raise RuntimeError("Revisa el puerto de la maqueta y las dependencias de NOMA.")
        else:
            raise RuntimeError("La mesa de prueba no respondió.")
    if not args.solo_servidor:
        if args.sala:
            os.startfile(f"http://127.0.0.1:{port}/reparto?guia={int(args.guia)}")
            return
        opciones = []
        if args.comparar or args.pieza != "gaveta":
            opciones.append("comparar=1")
        if args.detalle:
            opciones.append("mesa=0")
        if not args.detalle and args.pieza != "bandolera":
            opciones.append("mesa=1")
            if args.guia and not args.seis:
                opciones.append("recogida=1")
        if args.guia:
            opciones.append("guia=1")
        if args.seis:
            opciones.extend(("capacidad=6", "ejemplo=1"))
        consulta = ("?" + "&".join(opciones)) if opciones else ""
        os.startfile(f"http://127.0.0.1:{port}/{consulta}#{args.pieza}")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        if "--solo-servidor" in sys.argv or os.name != "nt":
            raise
        ctypes.windll.user32.MessageBoxW(None, str(error), "Forja · Estudio de Velada", 16)
