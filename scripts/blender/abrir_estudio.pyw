"""Abre el original editable con la distribución portátil del taller."""

import ctypes
import os
import subprocess
from pathlib import Path


def main():
    portable = (
        Path(os.environ["LOCALAPPDATA"])
        / "NOMA"
        / "Herramientas"
        / "blender-4.5.17-windows-x64"
        / "blender.exe"
    )
    archivo = (
        Path(__file__).resolve().parents[2]
        / "docs"
        / "design"
        / "references"
        / "cofre-b1"
        / "tallado"
        / "Cofre-B1-tallado.blend"
    )
    if not archivo.is_file():
        raise FileNotFoundError(f"Falta el cofre de Blender en {archivo}")
    if not portable.is_file():
        raise FileNotFoundError(
            f"No se encuentra Blender en {portable}.\n\n"
            f"Puedes abrir el cofre desde otra instalación de Blender 4.5 en {archivo}"
        )
    subprocess.Popen(
        [str(portable), "--disable-autoexec", str(archivo)],
        cwd=archivo.parent,
        creationflags=subprocess.CREATE_NO_WINDOW,
    )


if __name__ == "__main__":
    try:
        main()
    except OSError as error:
        ctypes.windll.user32.MessageBoxW(None, str(error), "NOMA · Cofre B1", 16)
