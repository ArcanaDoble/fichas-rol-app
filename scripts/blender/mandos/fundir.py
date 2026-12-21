"""Une los perfiles solapados de la tipografía para que Blender cierre cada letra.

Ejecutar con Python de escritorio, fonttools, brotli y skia-pathops. El juego
emplea directamente el WOFF2 original. Los archivos de Blender
incluyen la copia de taller y la licencia de Cinzel.
"""

import argparse
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib.instancer import instantiateVariableFont

RAIZ = Path(__file__).resolve().parents[3]
ARTE = RAIZ / "services/patio-de-ceniza/original/arte"


def fundir(destino):
    fuente = TTFont(ARTE / "barbaro/cinzel-clase.woff2")
    f = instantiateVariableFont(fuente, {"wght": 685})
    f.flavor = None
    removeOverlaps(f)
    for nombre in f["name"].names:
        # El nombre de la fundición original se conserva en los créditos.
        valor = {
            1: "Velada Taller",
            2: "Regular",
            3: "Velada Taller 685",
            4: "Velada Taller",
            6: "VeladaTaller",
            16: "Velada Taller",
            17: "Regular",
        }.get(nombre.nameID)
        if valor:
            nombre.string = valor.encode(nombre.getEncoding())
    destino.parent.mkdir(parents=True, exist_ok=True)
    f.save(destino)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument(
        "--salida", type=Path, default=RAIZ / "output/velada-blender/tablero/letras.ttf"
    )
    fundir(p.parse_args().salida)
