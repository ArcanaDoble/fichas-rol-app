"""Doble clic para volver al ensayo local con la gaveta y Bran."""
from pathlib import Path
import runpy
import sys

if __name__ == "__main__":
    sys.argv[1:1] = ["--sala", "--guia"]
    runpy.run_path(str(Path(__file__).with_name("abrir.pyw")), run_name="__main__")
