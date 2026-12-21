"""Abre una práctica de Velada en un archivo local separado de las partidas."""
import argparse
import ctypes
import os
from pathlib import Path
import subprocess
import sys
from http.client import HTTPConnection

ROOT = Path(__file__).resolve().parents[2]
ARCHIVE = ROOT / "output" / "velada-estudio" / "estudio.sqlite3"
SERVER = ROOT / "services" / "patio-de-ceniza" / "abrir_velada.pyw"
PORT = 43241
BRAN = "?ficha=bran&duelo=1&detalle=1"
VIEWS = {
    "goblins": BRAN + "&combate=goblins",
    "ogro": BRAN + "&combate=ogro",
    "reaccion": BRAN + "&guia=reaccion",
    "defensa": BRAN + "&guia=defensa",
    "golpe": BRAN + "&inicio=ataque",
    "cinturon": BRAN + "&guia=equipo",
    "cura": BRAN + "&inicio=cura",
    **{key: BRAN + f"&estudio={key}&lupa=1" for key in
       ("pocion", "vendaje", "pergamino", "fuerza", "atletismo", "intimidacion", "supervivencia")},
    "arbol": "?escena=paso&estudio=arbol&lupa=1",
    "libre": BRAN,
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("vista", nargs="?", choices=VIEWS, default="reaccion")
    parser.add_argument("--solo-servidor", action="store_true")
    args = parser.parse_args()
    ARCHIVE.parent.mkdir(parents=True, exist_ok=True)
    env = dict(os.environ, VELADA_PORT=str(PORT), VELADA_ARCHIVE=str(ARCHIVE))
    result = subprocess.run(
        [sys.executable, "-B", str(SERVER), "--solo-servidor"],
        cwd=ROOT, env=env, stdin=subprocess.DEVNULL, capture_output=True,
        creationflags=subprocess.CREATE_NO_WINDOW, timeout=30, text=True, errors="replace",
    )
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or "No se pudo iniciar Velada.")
    http = HTTPConnection("127.0.0.1", PORT, timeout=10)
    try:
        http.request("GET", "/velada/", headers={"Accept-Encoding": "identity"})
        res = http.getresponse()
        if res.status != 200 or b"const cambioDeBran=" not in res.read():
            raise RuntimeError("El puerto del estudio responde con otra versión de la mesa.")
    finally:
        http.close()
    if not args.solo_servidor:
        os.startfile(f"http://127.0.0.1:{PORT}/velada/" + VIEWS[args.vista])


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        if "--solo-servidor" in sys.argv:
            raise
        ctypes.windll.user32.MessageBoxW(None, str(error), "NOMA · Estudio de Velada", 16)
