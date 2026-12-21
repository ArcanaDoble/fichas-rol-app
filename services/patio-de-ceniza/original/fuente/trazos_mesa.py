"""Geometría de paredes dibujadas a escala de la ilustración, en unidades de loseta.

El origen es la esquina superior izquierda de A1. Los rayos de la mesa usan
centros desplazados medio paso respecto de estas coordenadas.
"""
import math
from functools import lru_cache


EPS = 1e-8


def segment(piece):
    return piece["ax"], piece["ay"], piece["bx"], piece["by"]


@lru_cache(maxsize=64)
def strokes(edges):
    # Las claves de los cantos de cuadrícula son ternas. El mismo conjunto
    # inmutable sirve para la caché de visión y para los trazos fuera de eje.
    return tuple(e for e in edges if len(e) == 4)


def intersects(start_x, start_y, end_x, end_y, lines):
    """Un extremo común sella la esquina, incluso entre dos trazos diagonales."""
    dx, dy = end_x - start_x, end_y - start_y
    left, right = min(start_x, end_x) - EPS, max(start_x, end_x) + EPS
    top, bottom = min(start_y, end_y) - EPS, max(start_y, end_y) + EPS
    for ax, ay, bx, by in lines:
        if (ax < left and bx < left or ax > right and bx > right
                or ay < top and by < top or ay > bottom and by > bottom):
            continue
        vx, vy = bx - ax, by - ay
        side_a = dy * (ax - start_x) - dx * (ay - start_y)
        side_b = dy * (bx - start_x) - dx * (by - start_y)
        if side_a > EPS and side_b > EPS or side_a < -EPS and side_b < -EPS:
            continue
        side_c = vy * (start_x - ax) - vx * (start_y - ay)
        side_d = vy * (end_x - ax) - vx * (end_y - ay)
        if not (side_c > EPS and side_d > EPS or side_c < -EPS and side_d < -EPS):
            return True
    return False


def under_foot(cells, lines):
    """El núcleo de una peana de varias losas incluye el espacio entre sus apoyos."""
    if not cells or not lines:
        return False
    xs, ys = zip(*cells)
    l, r = min(xs) + .5, max(xs) + .5
    t, b = min(ys) + .5, max(ys) + .5
    if l == r and t == b:
        return intersects(l, t, l, t, lines)
    return (any(l <= x <= r and t <= y <= b for x, y, _, _ in lines)
            or intersects(l, t, r, t, lines) or intersects(l, b, r, b, lines)
            or intersects(l, t, l, b, lines) or intersects(r, t, r, b, lines))


def at(piece, t):
    ax, ay, bx, by = segment(piece)
    return ax + (bx - ax) * t, ay + (by - ay) * t


def visible_point(scene, point, fog):
    x, y = point
    return any(0 <= u < scene["cols"] and 0 <= v < scene["rows"] and (u, v) not in fog
               for u in (math.floor(x - EPS), math.floor(x + EPS))
               for v in (math.floor(y - EPS), math.floor(y + EPS)))


def windows(scene, piece, fog):
    """Recorta contra cada celda descubierta sin transmitir los extremos ocultos."""
    if not fog:
        yield 0, 1
        return
    ax, ay, bx, by = segment(piece)
    cuts = {0, 1}
    for a, b in ((ax, bx), (ay, by)):
        if a != b:
            for i in range(math.floor(min(a, b)) + 1, math.ceil(max(a, b))):
                cuts.add(round((i - a) / (b - a), 10))
    start = None
    seq = sorted(cuts)
    for left, right in zip(seq, seq[1:]):
        if visible_point(scene, at(piece, (left + right) * .5), fog):
            if start is None:
                start = left
        elif start is not None:
            yield start, left
            start = None
    if start is not None:
        yield start, 1


def part(piece, lo, hi):
    ax, ay = at(piece, lo)
    bx, by = at(piece, hi)
    return dict(ax=round(ax, 6), ay=round(ay, 6), bx=round(bx, 6), by=round(by, 6))


def projection(piece, point):
    ax, ay, bx, by = segment(piece)
    dx, dy = bx - ax, by - ay
    return ((point[0] - ax) * dx + (point[1] - ay) * dy) / (dx * dx + dy * dy)


def relink(neighbors, before, after):
    """Un nudo mueve todos sus cabos. Deducirlos del plano guardado, nunca del cliente."""
    # Los vanos se cortan a seis decimales y el puntero envía cinco.
    knots = [(at(before, t), at(after, t)) for t in (0, 1)]
    for line in neighbors:
        replacement = {}
        for t, prefix in enumerate(("a", "b")):
            for old, new in knots:
                if math.dist(at(line, t), old) <= .00002:
                    replacement.update({prefix + "x": new[0], prefix + "y": new[1]})
                    break
        yield {**line, **replacement} if replacement else line


def overlaps(piece, other):
    """Dos piezas pueden compartir extremos, pero no un intervalo de una misma recta."""
    low, high = sorted(projection(other, at(piece, t)) for t in (0, 1))
    if low >= .99999 or high <= .00001:
        return False
    return all(math.dist(at(piece, t), at(other, projection(other, at(piece, t)))) < .001
               for t in (0, 1))

