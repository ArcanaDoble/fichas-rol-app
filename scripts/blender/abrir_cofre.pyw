"""Doble clic para abrir el cofre B1 en el taller independiente."""

import runpy
import sys
from pathlib import Path

sys.argv.append("--tallado")
runpy.run_path(str(Path(__file__).with_name("abrir_tallas.pyw")), run_name="__main__")
