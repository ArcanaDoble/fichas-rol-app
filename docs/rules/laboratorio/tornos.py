"""Cambia la posición de dos objetivos. Nuevo bloque de semillas y mismas tiradas por pareja."""

import csv
from argparse import ArgumentParser
from pathlib import Path

from ensayo import comprobar, fila, parametros
from muelle import pelea


def ejecutar(nrep, ruta):
    comprobar()
    if not 2 <= nrep <= 100000:
        raise ValueError(nrep)
    w = None
    with Path(ruta).open("w", encoding="utf-8", newline="") as fd:
        for j in (2, 3, 4):
            for orden in ("normal",) if j == 2 else ("normal", "inverso"):
                for sitio, plan in [
                    ("", "directo"),
                    ("D", "directo"),
                    ("F", "directo"),
                    ("G", "directo"),
                    ("G", "camino"),
                    ("H", "directo"),
                    ("H", "camino"),
                ]:
                    k = () if not sitio else (sitio + "1", sitio + "6")
                    nombre = sitio + "_" + plan if sitio else "sin_tornos"
                    datos = [
                        pelea(
                            j,
                            48115117 + j * 100000 + i,
                            orden=orden,
                            tornos=k,
                            plan=plan,
                            **parametros(j, "base"),
                        )
                        for i in range(nrep)
                    ]
                    if not k:
                        base = datos
                    f = fila(j, nombre, datos, base)
                    f["orden"] = orden
                    f["puente"] = sum(t["puente"] for t in datos) / nrep
                    f["combate"] = sum(t["combate"] for t in datos) / nrep
                    if not w:
                        w = csv.DictWriter(fd, fieldnames=list(f), lineterminator="\n")
                        w.writeheader()
                    w.writerow(f)
                    fd.flush()
                print(j, orden, nrep * 7, "escenarios", flush=True)


if __name__ == "__main__":
    p = ArgumentParser()
    p.add_argument("-n", type=int, default=2000)
    p.add_argument("--salida", type=Path, default=Path(__file__).with_name("tornos.csv"))
    a = p.parse_args()
    ejecutar(a.n, a.salida)
