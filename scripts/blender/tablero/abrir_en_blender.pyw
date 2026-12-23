"""Abre el tablero aprobado en la instalación portátil. --comprobar valida sin interfaz."""

import ctypes
import os
import shutil
import subprocess
import sys
from pathlib import Path

TALLER = Path(__file__).resolve().parent
RAIZ = TALLER.parents[2]
TABLERO = RAIZ / "docs/design/references/velada-losas/Tablero-D.blend"


def abrir():
    portable = (
        Path(os.environ["LOCALAPPDATA"])
        / "NOMA"
        / "Herramientas"
        / "blender-4.5.17-windows-x64"
        / "blender.exe"
    )
    if not TABLERO.is_file():
        raise FileNotFoundError(f"Falta el tablero de Blender en {TABLERO}")
    programa = portable if portable.is_file() else shutil.which("blender")
    if not programa:
        raise FileNotFoundError(
            f"Puedes abrir {TABLERO} desde Blender 4.5 o posterior."
        )
    cmd = [str(programa), "--disable-autoexec"]
    if "--comprobar" in sys.argv:
        subprocess.run(
            [
                *cmd,
                "-b",
                str(TABLERO),
                "--python-exit-code",
                "1",
                "-P",
                str(TALLER / "comprobar.py"),
            ],
            check=True,
            cwd=TABLERO.parent,
        )
        return
    subprocess.Popen(
        [*cmd, str(TABLERO)],
        cwd=TABLERO.parent,
        creationflags=subprocess.CREATE_NO_WINDOW,
    )


if __name__ == "__main__":
    try:
        abrir()
    except OSError as error:
        if "--comprobar" in sys.argv:
            raise
        ctypes.windll.user32.MessageBoxW(None, str(error), "Velada · Tablero D", 16)
