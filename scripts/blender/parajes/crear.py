"""Blender 4.5 en segundo plano. Ver el README de este directorio."""

import argparse
from pathlib import Path
import sys
import bpy

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[2]
sys.path[:0] = [str(AQUI), str(AQUI.parent / "estudio")]
import malla

sys.path.insert(0, str(AQUI.parent / "losas"))
import grano
from oficio import paleta, oclusion, encajar
import monte, piedras, elementos

recetas = {
    "ruinas": monte.ruinas,
    "roca": piedras.roca,
    "hielo": elementos.hielo,
    "lava": elementos.lava,
}
p = argparse.ArgumentParser()
p.add_argument("--web", type=Path, default=malla.WEB)
p.add_argument("--destino", type=Path, default=RAIZ / "docs/design/references/velada-canteras")
p.add_argument("--rapido", action="store_true")
p.add_argument("nombres", nargs="*")
args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
malla.WEB, malla.LIB = args.web.resolve(), args.destino.resolve()
for folder in (malla.WEB, malla.LIB):
    folder.mkdir(exist_ok=True, parents=True)

if not (malla.WEB.parent / "cantera-grano.webp").exists() or not args.nombres:
    grano.fabricar(malla.WEB.parent / "cantera-grano.webp")

for nombre in args.nombres or recetas:
    s = malla.start()
    mats = paleta()
    grupos = []
    posiciones = []
    for posicion, piezas in recetas[nombre]():
        if posicion[2] or posicion[0]:
            encajar(piezas)
        grupo = [pieza.objeto(mats) for pieza in piezas]
        if not args.rapido:
            oclusion(grupo)
        grupos.append(grupo)
        posiciones.append(posicion)
    malla.export("cantera-" + nombre, grupos)
    if not args.rapido:
        for i, (grupo, (x, y, angulo)) in enumerate(zip(grupos, posiciones)):
            estante = bpy.data.collections.new(f"{i + 1:02d} • {grupo[0].name}")
            s.collection.children.link(estante)
            for obj in grupo:
                obj.location = (x, -y, 0)
                obj.rotation_euler.z = -angulo
                s.collection.objects.unlink(obj)
                estante.objects.link(obj)
        malla.save(nombre.capitalize(), (0, 0, 0.03), 6.45, (0, -4, 6.35), (1540, 1080))
