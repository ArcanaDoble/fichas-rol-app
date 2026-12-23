"""blender -b --factory-startup --python-exit-code 1 -P scripts/blender/losas/crear.py -- --render"""

import argparse
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cantera
import estudio
import piedra

p = argparse.ArgumentParser()
p.add_argument("--salida", type=Path, default=Path("output/velada-blender/tablero"))
p.add_argument(
    "--reusar", action="store_true", help="Reutilizar la textura si ya existe"
)
p.add_argument("--render", action="store_true")
p.add_argument("--ancho", type=int, default=1440)
p.add_argument("--muestras", type=int, default=64)
p.add_argument("--vistas", nargs="+", default=["Canto", "Junta", "Planta"])
args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
destino = args.salida.resolve()
destino.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
textura = destino / "pizarra.webp"
if not args.reusar or not textura.exists():
    piedra.grabar(piedra.plancha(), textura)
malla = cantera.exportar(destino / "loseta.json")
escena = estudio.montar(malla, textura)
bpy.ops.wm.save_as_mainfile(filepath=str(destino / "Pizarra.blend"), compress=True)
if args.render:
    estudio.renderizar(escena, destino, args.vistas, args.ancho, args.muestras)
