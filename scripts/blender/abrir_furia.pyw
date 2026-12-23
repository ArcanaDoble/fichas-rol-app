"""Abre la emboscada de Bran. El selector de la mesa permite cambiar al ogro."""
from pathlib import Path
import runpy
import sys


if __name__ == "__main__":
    sys.argv[1:] = ["goblins", *sys.argv[1:]]
    runpy.run_path(str(Path(__file__).with_name("abrir_estudio_velada.pyw")), run_name="__main__")
