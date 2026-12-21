"""Ensayo sintético de la sala del muelle. Python 3.10+.

Es un ensayo de sensibilidad de una sala, sin interfaz ni jugadores reales.
No es el motor de Velada. Las decisiones son políticas deliberadamente toscas
y reproducibles. Ver las premisas y resultados en el informe. No predice qué
hará un grupo. No se simulan las clases, equipo especial, cura ni metaprogresión.
"""

import argparse
import random
from collections import Counter, deque
from dataclasses import dataclass, field
from functools import lru_cache
from itertools import combinations

from comparar import agrupar, falta

# (nombre, posición, movimiento, alcance mínimo y máximo, Vida, cifra, daño, dado del máster)
BASE = (
    ("Ogro", "E3", 2, 1, 1, 6, 6, 3, 6),
    ("Arco", "G4", 2, 1, 4, 3, 5, 2, 8),
    ("Lanza", "E4", 2, 1, 2, 3, 5, 2, 10),
    ("Cuchillo", "F1", 3, 1, 1, 2, 4, 2, 4),
    ("Honda", "F6", 2, 1, 3, 3, 5, 2, 12),
)
SALIDA = ("B3", "B4", "B2", "B5")
PILARES = {"D2", "D5"}


def xy(k):
    return ord(k[0]) - 65, int(k[1]) - 1


def cel(pos):
    return chr(pos[0] + 65) + str(pos[1] + 1)


def dist(p, q):
    return max(abs(p[0] - q[0]), abs(p[1] - q[1]))


LIBRES = {(i, j) for i in range(8) for j in range(6)} - {xy(x) for x in PILARES}


# Ocho direcciones. No se puede atravesar la esquina de un pilar.
def unidos(p, q):
    return dist(p, q) == 1 and (p[0], q[1]) in LIBRES and (q[0], p[1]) in LIBRES


ADY = {p: sorted((q for q in LIBRES if unidos(p, q)), key=lambda a: (a[1], a[0])) for p in LIBRES}


@lru_cache(None)
def visible(p, q):
    # Segmento entre centros contra rectángulo cerrado de cada pilar.
    for k in PILARES:
        a, b = 0.0, 1.0
        for u, v, x in zip(p, q, xy(k)):
            if u == v:
                if x != u:
                    b = -1.0
            else:
                r, s = sorted(((x - u - 0.5) / (v - u), (x - u + 0.5) / (v - u)))
                a, b = max(a, r), min(b, s)
        if a <= b:
            return False
    return True


@lru_cache(12000)
def pasos(p, ocupadas, maximo):
    vistas = {p: 0}
    cola = deque([p])
    while cola:
        u = cola.popleft()
        if vistas[u] == maximo:
            continue
        for v in ADY[u]:
            if v not in vistas and v not in ocupadas:
                vistas[v] = vistas[u] + 1
                cola.append(v)
    return vistas


@dataclass
class Actor:
    nombre: str
    pos: tuple
    mov: int
    cerca: int
    lejos: int
    vida: int
    cifra: int = 0
    dano: int = 0
    dado: int = 0
    blanco: object = None
    mano: list = field(default_factory=list)
    actuado: bool = False

    def alcanza(self, p, q):
        return self.cerca <= dist(p, q) <= self.lejos and visible(p, q)


def rival(fila):
    nombre, cas, *resto = fila
    return Actor(nombre, xy(cas), *resto)


def escudo(mano, u):
    """El pago más barato, primero en dados y después en suma."""
    for k in (1, 2):
        opciones = (par for par in combinations(sorted(mano), k) if sum(par) >= u)
        pago = min(opciones, key=lambda par: (sum(par), par), default=None)
        if pago:
            return pago
    return ()


@lru_cache(None)
def hasta(pos, objetivo):
    # Distancia sin unidades, respetando los pilares. Se puede operar desde
    # la misma casilla o desde una adyacente con una línea despejada.
    return min(
        d for q, d in pasos(pos, frozenset(), 20).items() if q == objetivo or unidos(q, objetivo)
    )


def operar(t, objetivo, ocupadas, estilo, ronda, mejor, m):
    """Prueba de dos tornos. Da prioridad al encargo asignado.

    En «directo» sprint inmediato cuando permite llegar. En «camino» se
    camina hasta la tercera ronda. Los empates favorecen poder atacar.
    No se rectifica la elección a partir de un d12 que aún no se ha visto.
    """
    pueden_correr = (estilo == "directo" or ronda >= 3) and len(t.mano) >= 2
    opciones = pasos(t.pos, ocupadas, 4 if pueden_correr else 2)
    avanzan = [(hasta(p, objetivo), k, p) for p, k in opciones.items()]
    resto = min(d for d, k, p in avanzan)
    # Cuando aún no llegaría, conserva un dado de ataque si puede avanzar 2.
    if resto > 0:
        opciones = {p: k for p, k in opciones.items() if k <= 2}
        resto = min(hasta(p, objetivo) for p in opciones)
    candidatos = {p: k for p, k in opciones.items() if hasta(p, objetivo) == resto}
    if min(candidatos.values()) <= 2:
        candidatos = {p: k for p, k in candidatos.items() if k <= 2}
    ha_corrido = min(candidatos.values()) > 2
    if ha_corrido:
        t.mano.pop(0)
        m["carreras"] += 1
    hecho = resto == 0 and bool(t.mano)
    if hecho:
        m["pagos"] += 1
        t.mano.pop(0)
    obj = mejor(candidatos) if t.mano else None
    t.pos = obj[0][-1] if obj else min(candidatos, key=lambda p: (candidatos[p], cel(p)))
    assert not hecho or (t.pos == objetivo or unidos(t.pos, objetivo))
    return hecho, obj


def pelea(
    n,
    semilla=1,
    *,
    tipo="salvar",
    danza="pago",
    extra=0,
    vida=6,
    momento="pronto",
    parada="normal",
    ritmo="simple",
    rondas=4,
    estilo="mixto",
    detalle=False,
    politica="prudente",
    adaptar=False,
    orden="normal",
    zona="centro",
    tornos=(),
    plan="directo",
    calculo="parejas",
    apoyo="aliado",
):
    """Cada héroe usa el mismo turno en todas las variantes de una semilla.

    Parejas de pruebas comparten mano y d12 potencial de cada posición, sin
    condicionar la secuencia de números futuros a tiradas que no se usaron.
    """
    if calculo not in ("parejas", "multiplo"):
        raise ValueError(calculo)
    if apoyo not in ("aliado", "propio", "libre"):
        raise ValueError(apoyo)
    if n not in range(1, 5):
        raise ValueError(n)
    if orden not in ("normal", "inverso", "rotar"):
        raise ValueError(orden)
    if ritmo not in ("visual", "repartir", "simple"):
        raise ValueError(ritmo)
    if tipo not in ("todos", "sin", "salvar"):
        raise ValueError(tipo)
    if zona not in ("centro", "muelle", "este"):
        raise ValueError(zona)
    if momento not in ("pronto", "tarde", "cazador"):
        raise ValueError(momento)
    rd = random.Random(semilla)
    h = []
    for i, x in enumerate(SALIDA[:n]):
        arco = estilo == "arco" or (estilo == "mixto" and i % 2)
        h.append(Actor(str(i + 1), xy(x), 2, 2 if arco else 1, 4 if arco else 1, 6))
    e = [rival(z) for z in BASE[: n + extra]]
    e[0].vida = vida
    if adaptar:
        e = [
            rival(BASE[i]) for i in {1: (0,), 2: (0, 1, 3), 3: (0, 1, 2, 3), 4: (0, 1, 2, 3, 4)}[n]
        ]
        e[0].vida = {1: 5, 2: 6, 3: 8, 4: 10}[n]
    if zona == "muelle":
        for t, pos in zip(h, ("C3", "C4", "B2", "B5")):
            t.pos = xy(pos)
    if zona == "este":
        for x in e:
            x.pos = (x.pos[0] + 1, x.pos[1])
    assert len({a.pos for a in h + e}) == n + len(e)
    assert all(a.pos in LIBRES for a in h + e)
    if len(tornos) > min(2, n) or len(tornos) != len(set(tornos)):
        raise ValueError(tornos)
    preferidos = {1: (0,), 2: (0, 1), 3: (2, 1), 4: (2, 3)}[n]
    objetivos = {xy(k): h[i] for k, i in zip(tornos, preferidos)}
    if not objetivos.keys() <= LIBRES or plan not in ("directo", "camino"):
        raise ValueError((tornos, plan))
    if detalle:
        print("Escuadra", n, "  ", [(q.nombre, cel(q.pos), q.vida) for q in e])
    m = Counter()

    def vivos(grupo):
        return [q for q in grupo if q.vida > 0]

    def libres(t):
        return frozenset(q.pos for q in h + e if q.vida > 0 and q is not t)

    def puntos(x):
        return pasos(x.pos, libres(x), x.mov)

    def alcanzaria(x, p):
        if x.alcanza(x.pos, p):
            return True
        if momento == "tarde" or (momento == "cazador" and x.dado == 6):
            return any(a != p and x.alcanza(a, p) for a in futuros.get(x.dado, ()))
        return False

    def amenazan(t):
        return [x for x in vivos(e) if x.blanco is t and alcanzaria(x, t.pos)]

    def cubrir(mano, x):
        if parada == "exacta":
            for cantidad in (1, 2):
                for v in combinations(sorted(mano), cantidad):
                    if sum(v) == x.cifra:
                        return v
            return ()
        if parada == "doble" and x.dado == 6:
            return escudo(mano, x.cifra + 3)
        return escudo(mano, x.cifra)

    def avanzar(x, t, loc):
        ahora = [p for p in loc if x.alcanza(p, t.pos)]
        if ahora:
            return min(ahora, key=lambda p: (loc[p], cel(p)))
        return min(loc, key=lambda p: (dist(p, t.pos), loc[p], cel(p)))

    def traza(*a):
        if detalle:
            print(*a)

    for r in range(1, rondas + 1):
        m["rondas"] += 1
        traza("Ronda", r)
        for t in h:
            t.mano = sorted(rd.randint(1, x) for x in (6, 8, 10))
            t.arma = rd.randint(1, 12)
            t.actuado = False
        futuros = {}
        foco = Counter()

        def prioridad(t, foco=foco):
            return foco[t.nombre] if ritmo == "repartir" else 0

        for x in vivos(e):
            x.blanco = None
            loc = puntos(x)
            futuros[x.dado] = loc
            espera = momento == "tarde" or (momento == "cazador" and x.dado == 6)
            if ritmo == "visual":
                x.blanco = min(
                    vivos(h), key=lambda t: (foco[t.nombre], dist(x.pos, t.pos), t.vida, t.nombre)
                )
                if not espera:
                    x.pos = avanzar(x, x.blanco, loc)
                m["anuncios"] += 1
                foco[x.blanco.nombre] += 1
                traza(x.nombre, cel(x.pos), "a", x.blanco.nombre, "por", x.dano)
                continue
            # Primero se evalúan los blancos alcanzables tras el desplazamiento.
            ops = [
                (prioridad(t), k, dist(x.pos, t.pos), t.vida, t.nombre, cel(p), p, t)
                for p, k in loc.items()
                for t in vivos(h)
                if x.alcanza(p, t.pos)
            ]
            if ops:
                *_, mejor_casilla, x.blanco = min(ops)
                if not espera:
                    x.pos = mejor_casilla
                m["anuncios"] += 1
                traza(x.nombre, cel(x.pos), "a", x.blanco.nombre, "por", x.dano)
            else:
                if espera:
                    x.blanco = min(
                        vivos(h), key=lambda t: (prioridad(t), dist(x.pos, t.pos), t.vida, t.nombre)
                    )
                    m["anuncios"] += 1
                else:
                    x.pos = min(
                        loc, key=lambda p: (min(dist(p, t.pos) for t in vivos(h)), loc[p], cel(p))
                    )
                traza(
                    x.nombre,
                    "avanza o sigue",
                    cel(x.pos),
                    "a",
                    x.blanco.nombre if x.blanco else "nadie",
                )
            if x.blanco:
                foco[x.blanco.nombre] += 1
        if max(foco.values(), default=0) >= 2:
            m["concentracion"] += 1
        turno = h
        if orden == "inverso":
            turno = list(reversed(h))
        elif orden == "rotar":
            i = (r - 1) % n
            turno = h[i:] + h[:i]
        # Reasigna un encargo huérfano al superviviente más cercano disponible.
        for p, a in list(objetivos.items()):
            if a.vida:
                continue
            libres_ahora = [q for q in vivos(h) if not any(q is z for z in objetivos.values())]
            if libres_ahora:
                objetivos[p] = min(libres_ahora, key=lambda q: (hasta(q.pos, p), q.nombre))
        for t in vivos(turno):
            t.actuado = True
            if not vivos(e) and not objetivos:
                break
            m["turnos"] += 1
            if not t.mano:
                m["sin_dados"] += 1
            loc = pasos(t.pos, libres(t), 2)

            # Objetivo en alcance tras el movimiento. Se prefiere un remate,
            # después reducir el peligro propio. Evita recibir si puede moverse.
            def mejor(posibles, t=t):
                opts = []
                for p, k in posibles.items():
                    riesgo = sum(z.dano for z in vivos(e) if z.blanco is t and alcanzaria(z, p))
                    for x in vivos(e):
                        if t.alcanza(p, x.pos):
                            clave = (
                                int(x.vida > 2),
                                riesgo,
                                int(x.blanco is not t),
                                x.vida,
                                k,
                                x.cifra,
                                x.dado,
                                cel(p),
                                p,
                            )
                            opts.append((clave, x))
                return min(opts, key=lambda o: o[0]) if opts else None

            encargo = next((p for p, a in objetivos.items() if a is t), None)
            if encargo is not None:
                hecho, obj = operar(t, encargo, libres(t), plan, r, mejor, m)
                traza(t.nombre, "al torno", cel(encargo), "desde", cel(t.pos), "hecho", hecho)
                if hecho:
                    del objetivos[encargo]
            else:
                obj = mejor(loc)
                if not obj and len(t.mano) >= 2:
                    obj = mejor(pasos(t.pos, libres(t), 4))
                    if obj:
                        m["carreras"] += 1
                        t.mano.pop(0)
            if not obj or not t.mano:
                if encargo is None and vivos(e):
                    t.pos = min(
                        loc, key=lambda p: (min(dist(p, z.pos) for z in vivos(e)), loc[p], cel(p))
                    )
                traza(t.nombre, "sin golpe", cel(t.pos), t.mano)
                continue
            clave, x = obj
            t.pos = clave[-1]
            m["ataques"] += 1
            # Conserva una respuesta a lo sumo. Con poca Vida rival limita la inversión.
            amenazas = sorted(amenazan(t), key=lambda z: -z.dano)
            guardar = ()
            if amenazas and politica != "agresiva":
                parar = max(amenazas, key=lambda z: z.dano)
                gasto = cubrir(t.mano, parar)
                if len(gasto) < len(t.mano) and (
                    politica == "cauta" or parar.vida > 2 or parar is not x
                ):
                    guardar = gasto
            disponibles = t.mano.copy()
            for v in guardar:
                disponibles.remove(v)
            tope = {"agresiva": 3, "cauta": 1, "prudente": 2}[politica]
            cuenta = min(len(disponibles), tope, 1 if x.vida <= 2 else 3)
            dados = tuple(disponibles[-cuenta:])
            assert dados
            for v in dados:
                t.mano.remove(v)
            grupo = dados + (t.arma,)
            if calculo == "multiplo":
                golpe, resto = divmod(sum(grupo), x.cifra)
                falta_para = x.cifra - resto if resto else None
            else:
                golpe = agrupar(x.cifra, grupo)
                falta_para = falta(x.cifra, grupo)
            m["dados_golpe"] += len(dados)
            traza(t.nombre, cel(t.pos), "contra", x.nombre, dados, "arma", t.arma, "daño", golpe)
            if falta_para is not None and x.vida > golpe:
                ayudas = sorted(
                    (v, a.nombre, a)
                    for a in vivos(h)
                    if (
                        (a is t)
                        if apoyo == "propio"
                        else (a is not t and (apoyo == "libre" or a.alcanza(a.pos, x.pos)))
                    )
                    for v in a.mano
                    if v >= falta_para
                )
                if ayudas:
                    m["huecos"] += 1
                if ayudas and x.vida == golpe + 1:
                    m["remate_posible"] += 1
                if ayudas and tipo == "salvar":
                    ayudas = [
                        (v, k, a)
                        for v, k, a in ayudas
                        if x.vida == golpe + 1 and (a.actuado or len(a.mano) > 1)
                    ]
                if ayudas and tipo != "sin":
                    v, _, otro = ayudas[0]
                    if x.vida == golpe + 1:
                        m["remates"] += 1
                    m["ayudas"] += 1
                    if v <= 2:
                        m["bajas"] += 1
                    golpe += 1
                    if not otro.actuado and len(otro.mano) == 1:
                        m["ultimo_antes"] += 1
                    otro.mano.remove(v)
                    if calculo == "multiplo":
                        assert (sum(grupo) + v) // x.cifra >= golpe and resto > 0
                    else:
                        assert any(
                            w < x.cifra <= w + v
                            and 1 + agrupar(x.cifra, grupo[:i] + grupo[i + 1 :]) == golpe
                            for i, w in enumerate(grupo)
                        )
                    traza("Ayuda", otro.nombre, "da", v)
            x.vida = max(0, x.vida - golpe)
            traza("Vida de", x.nombre, x.vida, "queda a", t.nombre, t.mano)
            if vivos(e) and amenazan(t):
                # Si el ataque se hizo fuera de las 2 primeras casillas, ya pagó el sprint.
                quedan = max(0, 2 - clave[4])
                alcance = quedan if danza == "libre" else 0
                puede_pagar = bool(t.mano)
                if alcance or puede_pagar:
                    op = pasos(t.pos, libres(t), max(alcance, 2 if puede_pagar else 0))

                    def peligro(p, t=t):
                        return sum(z.dano for z in vivos(e) if z.blanco is t and alcanzaria(z, p))

                    a = min(
                        op,
                        key=lambda p: (
                            peligro(p),
                            op[p],
                            min(dist(p, z.pos) for z in vivos(e)),
                            cel(p),
                        ),
                    )
                    if peligro(a) < peligro(t.pos):
                        gratis = op[a] <= alcance
                        if gratis or len(amenazan(t)) > 1 or not cubrir(t.mano, amenazan(t)[0]):
                            t.pos = a
                            if not gratis:
                                t.mano.pop(0)
                            m["retiradas"] += 1
                            traza("Retirada", t.nombre, cel(a), "gratis" if gratis else "pagada")
        for x in vivos(e):
            t = x.blanco
            if not t or t.vida <= 0:
                continue
            if momento == "tarde" or (momento == "cazador" and x.dado == 6):
                loc = puntos(x)
                x.pos = avanzar(x, t, puntos(x))
            if not x.alcanza(x.pos, t.pos):
                continue
            m["amenazas"] += 1
            op = cubrir(t.mano, x)
            if op:
                for v in op:
                    t.mano.remove(v)
                m["paradas"] += 1
                traza("Para", t.nombre, op)
            else:
                t.vida = max(0, t.vida - x.dano)
                traza("Recibe", t.nombre, x.dano, "queda en", t.vida)
                if not t.vida:
                    m["caidas"] += 1
        assert all(0 <= t.vida <= 6 and len(t.mano) <= 3 for t in h)
        assert len({a.pos for a in vivos(h + e)}) == len(vivos(h + e))
        if not vivos(h) or (not vivos(e) and not objetivos):
            break
    assert m["pagos"] + len(objetivos) == len(tornos)
    m["puente"] = int(not objetivos)
    m["combate"] = int(not vivos(e))
    m["termina"] = int(not objetivos and not vivos(e) and bool(vivos(h)))
    m["derrota"] = int(not vivos(h))
    m["limite"] = int(bool(vivos(h)) and not m["termina"])
    m["perdida"] = 6 * n - sum(t.vida for t in h)
    m["intacto"] = int(not m["perdida"])
    m["cayo_alguien"] = int(m["caidas"] > 0)
    m["una_baja"] = int(m["bajas"] > 0)
    m["remato"] = int(m["remates"] > 0)
    m["hubo_sin"] = int(m["sin_dados"] > 0)
    m["sin_turno"] = int(m["ultimo_antes"] > 0)
    m["limpia"] = int(m["termina"] and m["intacto"])
    m["hubo"] = int(m["ayudas"] > 0)
    m["posible"] = int(m["huecos"] > 0)
    m["liquida"] = int(m["termina"] and m["rondas"] <= 2)
    assert m["termina"] + m["derrota"] + m["limite"] == 1
    assert m["ayudas"] <= m["huecos"] <= m["ataques"] <= m["turnos"]
    assert m["remates"] <= m["ayudas"] and m["remates"] <= m["remate_posible"]
    assert tipo != "sin" or not m["ayudas"]
    assert tipo != "salvar" or (not m["ultimo_antes"] and m["remates"] == m["ayudas"])
    assert n != 1 or apoyo == "propio" or not m["hubo"]
    assert 0 <= m["perdida"] <= 6 * n
    assert len({a.pos for a in vivos(h + e)}) == len(vivos(h + e))
    return m


def experimento(n, reps=500, **kw):
    d = Counter()
    for i in range(reps):
        d.update(pelea(n, 761045 + 10000 * n + i, **kw))
    return d


def resumen(n, reps=500, **kw):
    d = experimento(n, reps, **kw)
    print(
        n,
        kw,
        "ascenso / KO / límite / en dos / intactos / hay hueco / ayudan / sin mano",
        *(
            round(100 * d[k] / reps, 1)
            for k in ("termina", "derrota", "limite", "liquida", "intacto", "posible", "hubo")
        ),
        round(100 * d["sin_dados"] / max(1, d["turnos"]), 1),
        "rondas / Vida por PJ / ayudas / paradas",
        *(
            round(d[k] / reps / (n if k == "perdida" else 1), 2)
            for k in ("rondas", "perdida", "ayudas", "paradas")
        ),
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("-n", type=int, default=500)
    p.add_argument("--traza", type=int, default=None)
    p.add_argument("--jugadores", type=int, default=2)
    a = p.parse_args()
    if a.traza is not None:
        print(pelea(a.jugadores, a.traza, adaptar=True, detalle=True))
    else:
        for i in range(1, 5):
            for variantes in ({}, {"extra": 1}, {"adaptar": True}):
                resumen(i, a.n, **variantes)
