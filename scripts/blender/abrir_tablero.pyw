"""Abre el tablero D de Velada en el taller local de Blender.

Doble clic para jugar. Con --comparar, la tecla B intercambia los mandos C y D.
"""

import ctypes
import os
import subprocess
import sys
from http.client import HTTPConnection
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PATIO = ROOT / "services" / "patio-de-ceniza"
ARCHIVE = ROOT / "output" / "velada-blender" / "tablero" / "mandos.sqlite3"
PORT = 43236
URL = f"http://127.0.0.1:{PORT}/velada/"


def main():
    ARCHIVE.parent.mkdir(parents=True, exist_ok=True)
    env = os.environ.copy()
    env.update(VELADA_PORT=str(PORT), VELADA_ARCHIVE=str(ARCHIVE))
    result = subprocess.run(
        [sys.executable, "-B", str(PATIO / "abrir_velada.pyw"), "--solo-servidor"],
        check=False,
        cwd=ROOT,
        env=env,
        stdin=subprocess.DEVNULL,
        capture_output=True,
        creationflags=subprocess.CREATE_NO_WINDOW,
        timeout=30,
        text=True,
        errors="replace",
    )
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or "No se pudo iniciar Velada.")

    # Verificar también el ensamblaje en una página sin abrir una sala.
    conn = HTTPConnection("127.0.0.1", PORT, timeout=7)
    try:
        conn.request("GET", "/velada/", headers={"Accept-Encoding": "identity"})
        response = conn.getresponse()
        if response.status != 200 or b"const troquelMandos" not in response.read():
            raise RuntimeError(f"El servidor del puerto {PORT} no ofrece el tablero D.")
    finally:
        conn.close()
    if "--solo-servidor" not in sys.argv:
        os.startfile(URL + ("?mandos=tallados" if "--comparar" in sys.argv else ""))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        if "--solo-servidor" in sys.argv:
            raise
        ctypes.windll.user32.MessageBoxW(None, str(error), "NOMA · Tablero", 16)
