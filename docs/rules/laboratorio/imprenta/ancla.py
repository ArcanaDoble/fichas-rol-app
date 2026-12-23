"""Una hoja a doble cara para probar la primera mordida de la sala 5."""

import sys
from pathlib import Path
from random import Random

from tipos import brass, grey, ink, mud, pine, plum, rust, tan, teal


def figura(p, u, v, k, letra, color, nombre):
    cx, cy = u + k / 2, v + k / 2 - 3.8
    p.circle(cx, cy, 17.4, "#fffdf8", color, 0.72)
    p.circle(cx, cy, 15, "#fffdf8", color, 0.42)
    p.txt(cx, cy + 5.1, letra, 16.3, "h", color, "c")
    p.txt(cx, cy + 27.1, nombre, 9.3, "b", color, "c")


def pasarela(p):
    x, y, k = 46, 235, 63
    rd = Random(513)
    for i in range(8):
        for top in (y - 7, y + 6 * k + 15):
            p.txt(x + k * (i + 0.5), top, chr(65 + i), 10, "h", pine, "c")
    for j in range(6):
        for a in (x - 13, x + k * 8 + 13):
            p.txt(a, y + k * (j + 0.5) + 3, j + 1, 11.3, "h", rust if j == 2 else pine, "c")
        for i in range(8):
            u, v = x + k * i, y + k * j
            if (i, j) in ((3, 1), (3, 4)):
                p.rect(u, v, k, k, "#b7c7bd", pine)
                for b in (3, 7):
                    p.rect(u + b, v + b, k - b * 2, k - b * 2, None, pine)
                p.compass(u + k / 2, v + k / 2, 13, pine, tan)
                continue
            p.rect(
                u, v, k, k, rd.choice(("#fcf9f1", "#fdf9f2", "#fcf6ec")) if j != 2 else "#f5dccc"
            )
            for z in range(4):
                t = v + k * z / 4
                if z:
                    p.rule(u, t, u + k, col="#d7c6b0", grosor=0.46)
                for _ in range(3):
                    a = u + rd.uniform(3, 43)
                    b = t + rd.uniform(2, 14)
                    p.rule(a, b, a + rd.uniform(6, 15), b + rd.uniform(-1, 1), "#dfcdb9", 0.45)
            p.rect(u, v, k, k, None, "#809f99", 0.6)
            if j == 2:
                p.rule(u, v + 2, u + k, v + 2, rust, 1.3)
                p.rule(u, v + k - 2, u + k, v + k - 2, rust, 1.3)
            if j == 2 and i in (0, 7):
                m, n = u + k / 2, v + k / 2
                p.pol(
                    [
                        (m - 8, n + 2),
                        (m - 6, n - 11),
                        (m - 2, n - 6),
                        (m + 2, n - 20),
                        (m + 8, n - 6),
                        (m + 6, n + 3),
                        (m, n + 6),
                    ],
                    rust,
                )
                p.pol([(m - 4, n + 3), (m, n - 6), (m + 4, n + 3), (m, n + 6)], mud)
                p.txt(m, n + 20, "FUEGO", 8.6, "b", plum, "c", 0.62)
            if i == 1 and j in (2, 3):
                figura(
                    p,
                    u,
                    v,
                    k,
                    "M" if j == 2 else "I",
                    teal if j == 2 else pine,
                    "Mara" if j == 2 else "Ivo",
                )
            if i == 5 and j == 2:
                figura(p, u, v, k, "D", rust, "Dragón")
    p.rect(x - 3, y - 3, 8 * k + 6, 6 * k + 6, None, brass, 1)
    p.rect(x - 1, y - 1, 8 * k + 2, 6 * k + 2, None, tan, 0.45)


def reto(p):
    p.start(
        "Sala 5   /   Variante del ancla   /   Dos héroes",
        "A una mordida de caer",
        "Mara ha enganchado el hierro. Deja su d6 junto al dragón. La fila 3 arderá al terminar la ronda.",
    )
    for x, label, vida, mano, color in (
        (36, "Mara   /   Pícara", 3, [(2, 8), (4, 10)], teal),
        (309, "Ivo   /   Guerrero", 4, [(1, 6), (2, 8), (5, 10)], pine),
    ):
        p.lab(x, 149, label, 180, color, 14.4)
        p.txt(x + 249, 148, f"Vida   {vida}", 11.2, "b", rust if vida == 3 else grey, "r")
        p.rule(x, 157, x + 249, col=tan)
        for i, (v, c) in enumerate(mano):
            p.die(x + 20 + i * 50, 184, v, c, 18, color)
        p.die(x + 228, 184, "?", 12, 18, rust)
        p.txt(x + 201, 187, "Arma", 10.35, "b", grey, "r")
    pasarela(p)
    p.mini(
        36,
        657,
        245,
        "Mueve y elige",
        "Primero Mara, luego Ivo. Ambos con arco, a 2–4 casillas y sin otros objetos. Elegid posición y pagos antes de descubrir cada d12. Mara puede dar un paso tras su golpe.",
        749,
        11.25,
        13.55,
    )
    p.mini(
        312,
        657,
        247,
        "A quién proteges",
        "Dragón de cifra 6 y Vida 9. Mueve 2 hacia Mara. A una casilla, muerde por 3. Ivo puede parar por ella si está a su lado. Después, quien siga en la fila 3 para contra 5 o pierde 2.",
        749,
        11.25,
        13.55,
        color=rust,
    )
    p.call(
        36,
        747,
        523,
        40,
        "¿Qué haríais para conservar toda la Vida y cobrar el segundo oro al vencer? Reglas en la página 12.",
        10.0,
    )


def solucion(p):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from dragon import RUTAS, escena, recorrer, secuencia

    escena()
    pieza = recorrer(RUTAS[2])
    chances = secuencia(2, pieza)
    assert round(float(chances[-1]) * 100, 3) == 99.989
    p.start(
        "Sala 5   /   Solo para quien dirige",
        "El dado que le dejas a Ivo",
        "Oculta esta cara. Revela cada d12 cuando el héroe se comprometa a atacar con dados concretos.",
    )
    p.call(
        36,
        134,
        523,
        66,
        "Si Mara ataca, muestra un 8. Si Ivo ataca, muestra un 4. No reveles el resultado de un golpe que nadie intentó. Si el grupo propone otro plan, resuélvelo con sus decisiones.",
        11.25,
    )
    p.lab(36, 233, "Tres maneras de enganchar el ancla", 520)
    p.para(
        36,
        254,
        522,
        "Mara va de B3 a D4 pasando por C4. Ivo avanza de B4 a C4. Los dos ven al dragón. Al responder, llega a E3. Para morder tiene que tocar a Mara, que está junto al Guerrero. Los dos han salido del fuego. En las tres opciones de abajo evitan la pérdida. No usamos el paso adicional de Mara.",
        11.45,
        "s",
        ink,
        14.2,
        303,
    )
    anchos = [129, 108, 109, 91, 86]
    t = p.row(
        311, ("Quién para", "Paga Mara", "Paga Ivo", "Parada", "Vida rival"), anchos, 23, head=True
    )
    for fila in (
        ("Mara", "Sin golpe", "1, 2 y 5", "2 + 4", "7"),
        ("Ivo", "2 y 4", "2", "1 + 5", "6"),
        ("Ivo", "2 y 4", "1", "2 + 5", "7"),
    ):
        t = p.row(t, fila, anchos, 23, tintrow=fila[-1] == "6")
    p.para(
        36,
        426,
        522,
        "Con el 8, Mara hace dos heridas al atacar. El 4 de Ivo necesita el 2 que le queda si para con 1 y 5. Con 1 y 4 se queda corto. De las doce caras del d12, solo con un 4 cambia el daño por invertir el 2 en vez del 1. Pregunta por qué eligieron ese dado antes de revelar la tirada.",
        11.45,
        "s",
        ink,
        14.2,
        471,
    )
    p.lab(36, 508, "El plan que renuncia a la segunda moneda", 520, rust)
    p.para(
        36,
        529,
        522,
        "Mara acaba en B5 por A4. Ivo se queda en B4. Ambos gastan todo y causan cuatro heridas en total. El dragón queda con 5 de Vida y llega a D3. No muerde. La fila 3 arde lejos de ambos. Si ganan, el premio extra es de 1 por persona.",
        11.45,
        "s",
        ink,
        14.2,
        575,
    )
    p.rule(36, 589, 559, col=tan)
    p.lab(36, 618, "Lo que descubrimos al intentar romper la sala", 520)
    p.para(
        36,
        639,
        522,
        "Sin apostar el d6, una pareja con arco puede evitar el peligro cuatro rondas seguidas. El truco es cruzar las líneas antes de que ardan y terminar lejos de la mordida. Con la ruta estudiada y las caras más altas, la probabilidad calculada de abatirlo llega al 99,99 %. Es un caso preparado con la misma Vida inicial en ambos puestos.",
        11.45,
        "s",
        ink,
        14.2,
        695,
    )
    p.call(
        36,
        713,
        523,
        72,
        "Si sabéis que podéis salir ilesos, ¿quién se atreve a poner el d6? Dejad elegir antes de ver la mano. Probad otra vez con una compra pendiente que cueste justo una moneda más.",
        11.15,
        True,
        "La conversación que interesa",
    )
