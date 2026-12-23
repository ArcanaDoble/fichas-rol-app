"""Codifica los fotogramas ya renderizados sin interpolarlos. Requiere PyAV."""

import argparse
from fractions import Fraction
from pathlib import Path

import av

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("folder", type=Path)
cli.add_argument("--tallado", action="store_true")
cli.add_argument("--destino", type=Path, help="Salida MP4 opcional")
args = cli.parse_args()
folder, carved = args.folder, args.tallado
target = args.destino or folder / ("Cofre-B1-tallado.mp4" if carved else "Cofre-B1.mp4")
if target.suffix.lower() != ".mp4":
    cli.error("El destino debe tener extensión .mp4")
target.parent.mkdir(exist_ok=True, parents=True)
frames = 300 if carved else 199
paths = [folder / "secuencia" / f"{i:04d}.png" for i in range(frames)]
for path in paths:
    if not path.is_file():
        raise FileNotFoundError(f"Falta el fotograma {path}")
with av.open(str(paths[0])) as source:
    width, height = source.streams.video[0].width, source.streams.video[0].height
with av.open(str(target), "w", options={"movflags": "+faststart"}) as movie:
    video = movie.add_stream("libx264", rate=24)
    video.width, video.height = width, height
    video.pix_fmt = "yuv420p"
    video.options = (
        {"crf": "18", "preset": "slow"} if carved else {"crf": "16", "preset": "medium"}
    )
    for i, path in enumerate(paths):
        with av.open(str(path)) as png:
            frame = next(png.decode(video=0))
            if (frame.width, frame.height) != (width, height):
                raise ValueError(f"Tamaño inesperado en {path}")
            frame.pts = i
            frame.time_base = Fraction(1, 24)
            for packet in video.encode(frame):
                movie.mux(packet)
    for packet in video.encode():
        movie.mux(packet)
