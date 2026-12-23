"""Genera las superficies de los dados. Las marcas y los reflejos se aplican en el juego."""
from pathlib import Path
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent / "arte"
SIZE = 448
rng = np.random.default_rng(86341)
y, x = np.mgrid[0:SIZE, 0:SIZE] / SIZE


def field(cells):
    low = Image.fromarray(rng.integers(0, 256, (cells, cells), dtype=np.uint8))
    return np.asarray(low.resize((SIZE, SIZE), Image.Resampling.BICUBIC)).astype(float) / 255 - 0.5


def stone():
    return field(4) + 0.48 * field(9) + 0.24 * field(18) + 0.11 * field(44)


def blend(a, b, t):
    t = np.clip(t, 0, 1)[..., None]
    return np.array(a) * (1 - t) + np.array(b) * t


def save(name, rgb):
    image = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    image.save(OUT / ("dado-" + name + ".webp"), quality=91, method=6)


marble = stone()
vein_field = np.sin(7.6 * x - 5.8 * y + 3.8 * marble + 0.7 * field(14))
cloud = np.clip(0.48 + marble * 0.86, 0, 1)
jade = blend([26, 68, 59], [86, 145, 114], cloud)
jade += np.exp(-(vein_field / .12) ** 2)[..., None] * np.array([39, 37, 25])
jade += np.exp(-((vein_field + .22) / .028) ** 2)[..., None] * np.array([50, 43, 22])
save("jade", jade + rng.normal(0, 1.6, (SIZE, SIZE, 1)))

pores = rng.normal(0, 1.8, (SIZE, SIZE))
grain = np.sin(x * 131 + y * 38 + 5 * stone()) * 1.6
ivory = blend([195, 163, 112], [245, 226, 176], .55 + stone() * .5)
save("hueso", ivory + (grain + pores)[..., None])

for name, dark, light in [
    ("acero", [61, 78, 90], [132, 154, 164]),
    ("cobre", [105, 49, 34], [196, 119, 78]),
]:
    temper = stone()
    metal = blend(dark, light, .55 + temper * .56)
    brush = rng.normal(0, 2.8, (SIZE, 1)) + rng.normal(0, 1.6, (SIZE, SIZE))
    lamina = np.sin(y * 62 - 16 * x + 8 * temper) * 2.8
    save(name, metal + (brush + lamina)[..., None])

# El ámbar y la cornalina conservan sus bandas a la escala de una cara del d10.
folds = stone()
amber = blend([121, 53, 17], [237, 165, 62], .52 + folds * .75)
amber += np.exp(-(np.sin(x * 7 + y * 4 + folds * 2.7) / .15) ** 2)[..., None] * [24, 17, 7]
save("ambar", amber + rng.normal(0, 1.6, (SIZE, SIZE, 1)))
bands = .5 + .5 * np.sin(x * 17 - y * 4 + 2.7 * stone())
save("cornalina", blend([115, 42, 35], [191, 95, 58], .17 + .5 * bands + .3 * stone()))

blue = blend([25, 51, 94], [60, 103, 151], .53 + stone() * .76)
pyrite = np.clip((field(112) + .5 * field(25) - .42) * 4, 0, 1)
save("lapis", blue + pyrite[..., None] * [127, 88, 31])
glass = stone()
obsidian = blend([32, 31, 40], [78, 70, 81], .47 + glass * .57)
silver = np.exp(-(np.sin(6*x-7*y+glass*3) / .07) ** 2)
save("obsidiana", obsidian + silver[..., None] * [20, 19, 20])

nap = rng.normal(0, 2.5, (SIZE, SIZE)) + field(96)*2.4
felt = np.array([68, 43, 41]) + nap[..., None] + (np.sin((x-y)*SIZE*1.5)*.85)[..., None]
Image.fromarray(np.clip(felt, 0, 255).astype(np.uint8)).save(OUT / "pano-del-estuche.webp", quality=89, method=6)

# Granate del Crítico. Los planos minerales dan profundidad al esmalte;
# los tajos de oro y las cifras se graban en las caras del sólido en el juego.
mineral = stone()
seam = x * 2.6 - y * 1.7 + .48 * field(5) + .07 * field(21)
planes = np.abs(np.mod(seam + .38, 1) - .5)
garnet = blend([91, 7, 27], [207, 38, 51], .48 + .82 * mineral + .32 * planes)
garnet += np.exp(-(planes / .038) ** 2)[..., None] * [27, 16, 14]
fracture = np.abs(np.sin(5 * x + 9 * y - 2 * mineral))
garnet -= np.exp(-(fracture / .066) ** 2)[..., None] * [18, 5, 6]
save("critico", garnet + rng.normal(0, 1.7, (SIZE, SIZE, 1)))
