"""Bran de nivel 1. Pruebas de una escena, al margen del motor de Velada.

Python 3.10+ y biblioteca estándar. Todas las probabilidades son exactas
hasta el formateo. El criterio del vigía es local a la escena, no mide diversión.
"""

from collections import Counter
from dataclasses import dataclass
from fractions import Fraction as F
from functools import cache
from itertools import product


def tiradas(*caras):
    return product(*(range(1, cara + 1) for cara in caras))


def vida_perdida(presion, cd):
    return max(0, presion) // cd


def porcentaje(p):
    return f"{100 * float(p):.2f}".replace(".", ",") + " %"


@cache
def sumas(*caras):
    cantidades = Counter(map(sum, tiradas(*caras)))
    return tuple((v, F(n, cantidades.total())) for v, n in sorted(cantidades.items()))


def golpe(accion, hacha, rojos, flecha, defensa, cd=7):
    """Un hachazo y una flecha. Los mismos rojos se leen en ambos golpes."""
    furia = sum(rojos)
    contra_vigia = accion + hacha + furia
    contra_bran = 3 + flecha + furia - defensa
    return vida_perdida(contra_vigia, 4), vida_perdida(contra_bran, cd)


@dataclass(frozen=True)
class Final:
    presiones: tuple[int, ...]
    respuesta: int
    defensa: int
    bran: int
    vigia: int


def escena(modo, n, reparto):
    """Las tiradas fijas del libro. En B y M se acepta el primer desafío.

    El d6 del primer arquero muestra 2. El d8 del hacha da 4 y luego 3.
    Los dados tirados para potenciar el primer golpe dan 4. En B la cara
    entrante ya se conoce. En el recorrido guiado nunca se desafía por
    segunda vez ni se añade Furia al segundo golpe.
    """
    if modo not in ("A", "B", "M") or not 0 <= n <= (2 if modo == "A" else 1):
        raise ValueError("Reserva no válida")
    if reparto not in ((4,), (4, 2), (6,)):
        raise ValueError("Reparto no previsto en el libro")
    entrada = 0 if modo == "A" else 2
    vida = 2 - vida_perdida(8 + entrada - 6, 7)
    reserva = (entrada if modo == "B" else 4) * n
    ataques = (reparto[0] + 4 + reserva,)
    if len(reparto) > 1:
        if ataques[0] >= 12:
            raise ValueError("El vigía ya cayó")
        ataques += (reparto[1] + 3,)
    resta = 6 - sum(reparto)
    respuesta = 8 + (reserva if modo == "A" else 0)
    return Final(
        ataques,
        respuesta,
        resta,
        max(0, vida - vida_perdida(respuesta - resta, 7)),
        max(0, 3 - sum(vida_perdida(a, 4) for a in ataques)),
    )


def arrollar(origen, paso, *, libre=True, movil=True, basico=True):
    """Coordenadas de ensayo. 'movil' exige un único objetivo permitido."""
    dx, dy = paso[0] - origen[0], paso[1] - origen[1]
    destino = (paso[0] + dx, paso[1] + dy)
    if max(abs(dx), abs(dy)) != 1 or not (movil and libre and basico):
        raise ValueError("Arrollar no es legal")
    return paso, destino


def angulo_barrido(con_arrollar):
    """Tras A2-B2, enumera todos los destinos del último paso o parar.

    El guardia está solo. Meterse en su casilla sin apartarlo abre Duelo y
    desactiva Barrido. Solo cuentan las casillas desde las que llegan los dos filos.
    """
    guardia, arqueros = (3, 2), ((4, 1), (4, 3))
    opciones = {(1, 2), (2, 2), (3, 1), (3, 3)}
    if con_arrollar:
        origen, desplazado = arrollar((2, 2), guardia)
        assert desplazado == (4, 2) and desplazado not in arqueros
        opciones.add(origen)
    return {
        (x, y)
        for x, y in opciones
        if all(max(abs(x - a), abs(y - b)) == 1 for a, b in arqueros)
    }


def barridos():
    """Particiones legales de los resultados completos de Acción y arma."""
    dados = (4, 2, 5, 3)
    caminos = []
    for mascara in range(1, 2 ** len(dados) - 1):
        norte = tuple(d for i, d in enumerate(dados) if mascara & (1 << i))
        sur = tuple(d for i, d in enumerate(dados) if not mascara & (1 << i))
        if vida_perdida(sum(norte), 4) >= 2 and vida_perdida(sum(sur), 4) >= 1:
            caminos.append((norte, sur))
    return caminos


@cache
def cruce(n, hp=2, cd=7, objetivo=3, accion=4, defensa=2):
    """Si la segunda amenaza desaparece, la primera columna basta para el remate."""
    casos = Counter()
    for hacha, flecha, *rojos in tiradas(8, 8, *([6] * n)):
        quitados, perdidos = golpe(accion, hacha, rojos, flecha, defensa, cd)
        casos[quitados >= objetivo, perdidos >= hp] += 1
    gana = casos[True, False]
    cae = casos[False, True] + casos[True, True]
    remata = gana + casos[True, True]
    return tuple(F(c, casos.total()) for c in (remata, cae, gana))


@cache
def aguanta(hp, cd, defensa, descubierto):
    return F(sum(3 + i + descubierto - defensa < hp * cd for i in range(1, 9)), 8)


@cache
def planes(mano, vida, reserva, expuesto=0, hp=2, cd=7):
    """Cada elección compromete uno o varios dados en un golpe legal de hacha.

    Se maximiza la probabilidad de derribar al vigía Y seguir en pie tras
    el disparo. Cabe decidir de nuevo después de cada tirada, sin conocer
    ninguna cara futura. Si el vigía cae se defiende con lo que quede.
    """
    if vida <= 0:
        return {(): aguanta(hp, cd, sum(mano), expuesto)}
    if not mano:
        return {(): F(0)}
    opciones = {}
    for mascara in range(1, 2 ** len(mano)):
        usados = tuple(d for i, d in enumerate(mano) if mascara & (1 << i))
        libres = tuple(d for i, d in enumerate(mano) if not mascara & (1 << i))
        for n in range(reserva + 1):
            p = F(0)
            for hacha, ph in sumas(8):
                for rojo, pr in sumas(*([6] * n)):
                    restantes = vida - vida_perdida(sum(usados) + hacha + rojo, 4)
                    respuestas = planes(
                        libres, restantes, reserva - n, expuesto + rojo, hp, cd
                    )
                    p += ph * pr * max(respuestas.values())
            opciones[usados, n] = p
    return opciones


def mejores(opciones):
    return [k for k, v in opciones.items() if v == max(opciones.values())]


def tabla():
    print("Barrido desde", angulo_barrido(True), "sin Arrollar", angulo_barrido(False))
    print("Repartos válidos a los dos arqueros", barridos())
    print("Un golpe con el 4, defensa 2. Vigía CD 4 con 3 de Vida. Bran CD 7.")
    print("Rojos | Remata | Cae (2 Vida) | Ambos objetivos con 1, 2, 3 y 4 de Vida")
    for n in range(4):
        linea = (*cruce(n)[:2], *(cruce(n, hp)[2] for hp in range(1, 5)))
        print(n, " | ".join(map(porcentaje, linea)))
    print("Si puede gastar el 2 en un segundo ataque o juntar. Dos rojos listos.")
    for k, p in planes((4, 2), 3, 2).items():
        print(k, porcentaje(p))
    for cd in (6, 7, 8):
        for hp in (1, 2, 3, 4):
            fila = []
            for reserva in range(4):
                opciones = planes((4, 2), 3, reserva, hp=hp, cd=cd)
                fila.append(porcentaje(max(opciones.values())))
            print("CD", cd, "Vida", hp, "con 0, 1, 2 y 3 rojos", *fila)


if __name__ == "__main__":
    tabla()
