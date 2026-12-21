"""Arranque local de Velada en Windows, independiente de la terminal de desarrollo."""

import ctypes
from http.client import HTTPConnection, HTTPException
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time


ROOT = Path(__file__).resolve().parents[2]
HOME = Path(os.environ["LOCALAPPDATA"]) / "NOMA" / "Velada"
PORT = int(os.environ.get("VELADA_PORT", "43218"))
URL = f"http://127.0.0.1:{PORT}/velada/"


def check(path, timeout=1):
    conn = HTTPConnection("127.0.0.1", PORT, timeout=timeout)
    try:
        conn.request("GET", path)
        response = conn.getresponse()
        if response.status != 200:
            return False
        if path == "/velada/":
            return b"<title>Velada " in response.read(2048)
        return response.read(4) == b"wOF2"
    except (OSError, HTTPException):
        return False
    finally:
        conn.close()


def main():
    if not check("/velada/"):
        node = shutil.which("node.exe")
        if not node:
            raise RuntimeError("No se encuentra Node.js en el equipo.")
        HOME.mkdir(parents=True, exist_ok=True)
        log_path = HOME / "servidor.log"
        python = Path(sys.executable).with_name("python.exe")
        env = os.environ.copy()
        env.setdefault("NOMA_PATIO_PYTHON", str(python))
        with log_path.open("ab") as log:
            server = subprocess.Popen(
                [node, str(Path(__file__).with_name("velada.cjs"))],
                cwd=ROOT, env=env, stdin=subprocess.DEVNULL, stdout=log, stderr=log,
                creationflags=subprocess.CREATE_NO_WINDOW,
            )
        deadline = time.monotonic() + 12
        while not check("/velada/"):
            if server.poll() is not None or time.monotonic() >= deadline:
                raise RuntimeError(f"No se pudo abrir Velada en el puerto {PORT}. Revisa {log_path}")
            time.sleep(0.2)

    # La fuente pasa por el servidor de salas. Comprobarla evita crear una partida de prueba.
    if not check("/arte/cinzel.woff2", timeout=12):
        raise RuntimeError("El servidor de salas no responde. Comprueba Python y Pillow.")
    if "--solo-servidor" not in sys.argv:
        os.startfile(URL)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        if "--solo-servidor" in sys.argv:
            raise
        ctypes.windll.user32.MessageBoxW(None, str(error), "NOMA · Velada", 16)
