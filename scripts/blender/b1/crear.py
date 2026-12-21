"""Blender 4.5 en segundo plano. Ver el README de scripts/blender."""

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from ebanisteria import caja, pernios, tapa
from estudio import arcilla, fotos, montar
from taller import Banco

cli = argparse.ArgumentParser()
cli.add_argument("--salida", type=Path, required=True)
cli.add_argument("--ancho", type=int, default=1024)
cli.add_argument("--muestras", type=int, default=10)
cli.add_argument("--guardar", action="store_true")
cli.add_argument("--tinte", type=float, default=None)
cli.add_argument("--relieve", type=int, default=3)
cli.add_argument("--malla", action="store_true")
cli.add_argument("--comprobar", type=int, default=0)
cli.add_argument("--vistas", default="cerrado,abierto,medio,perfil")
a = cli.parse_args(sys.argv[sys.argv.index("--") + 1 :])
if a.malla and a.tinte is None:
    cli.error("Se necesita el tinte para exportar la malla")
a.salida = a.salida.resolve()
sc = montar(a.salida, a.ancho, a.muestras)
b = Banco(arcilla())
caja(b)
tapa(b)
pernios(b)
if a.comprobar:
    from comprobar import validar

    if validar(b, a.comprobar):
        raise RuntimeError("Hay intersecciones entre las piezas")
if a.tinte is not None:
    from acabados import relieve_real, tintar

    mapas = tintar(b, a.tinte)
    if a.malla:
        from visor import exportar

        exportar(sc, b, a.salida, mapas, a.comprobar)
    if a.relieve:
        relieve_real(b, a.relieve)
b.animar()
fotos(sc, b, a)
