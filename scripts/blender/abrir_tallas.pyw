"""Abre la comparación del cofre en una mesa local de ensayo independiente."""

import ctypes
import os
import subprocess
import sys
from http.client import HTTPConnection
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PATIO = ROOT / "services" / "patio-de-ceniza"
TALLADO = "--tallado" in sys.argv
ARCHIVE = (
    ROOT
    / "output"
    / "velada-blender"
    / ("b1/taller.sqlite3" if TALLADO else "ensayos.sqlite3")
)
PORT = 43232 if TALLADO else 43231
MODELO = "tallado" if TALLADO else "blender"
URL = f"http://127.0.0.1:{PORT}/velada/?escena=paso&talla=cofre&modelo={MODELO}"


def main():
    model = PATIO / "relieve" / ("cofre-tallado.bin" if TALLADO else "cofre-b1.bin")
    if not model.is_file():
        raise RuntimeError(f"No se encuentra la malla del cofre en {model}")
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

    # Una petición sin cuerpo verifica la muestra sin crear una sala.
    conn = HTTPConnection("127.0.0.1", PORT, timeout=4)
    try:
        conn.request(
            "HEAD", f"/velada/{model.name}", headers={"Accept-Encoding": "identity"}
        )
        response = conn.getresponse()
        if response.status != 200 or response.getheader("Content-Length") != str(
            model.stat().st_size
        ):
            raise RuntimeError(
                f"El servidor del puerto {PORT} no ofrece la malla del cofre."
            )
    finally:
        conn.close()
    if "--solo-servidor" not in sys.argv:
        os.startfile(URL)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        if "--solo-servidor" in sys.argv:
            raise
        ctypes.windll.user32.MessageBoxW(None, str(error), "NOMA · Tallas", 16)
