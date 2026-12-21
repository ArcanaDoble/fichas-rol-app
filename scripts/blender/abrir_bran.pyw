"""Abre la práctica de la ficha de Bran en un archivo de pruebas independiente."""

import ctypes
import os
import subprocess
import sys
from http.client import HTTPConnection
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PATIO = ROOT / "services" / "patio-de-ceniza"
ARCHIVE = ROOT / "output" / "velada-ficha" / "bran-2.sqlite3"
PORT = 43238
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
        if response.status != 200 or b"function crearGuiaBran" not in response.read():
            raise RuntimeError(f"El servidor del puerto {PORT} no ofrece el tutorial de Bran.")
    finally:
        conn.close()
    if "--solo-servidor" not in sys.argv:
        query = "?ficha=bran&duelo=1&detalle=1"
        os.startfile(URL + query + ("" if "--libre" in sys.argv else "&guia=furia"))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        if "--solo-servidor" in sys.argv:
            raise
        ctypes.windll.user32.MessageBoxW(None, str(error), "NOMA · Bran", 16)
