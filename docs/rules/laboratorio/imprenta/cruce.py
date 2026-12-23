import random
from math import cos, pi, sin

from tipos import (
    P,
    bg,
    blue,
    brass,
    gold,
    ink,
    light,
    pale,
    pine,
    red,
    rust,
    sage,
    tan,
    teal,
)


def primer_mapa(p, X, Y, k):
    rnd = random.Random(44)
    w = 7 * k
    h = 4 * k

    def cc(key):
        return X + (ord(key[0]) - 64.5) * k, Y + (int(key[1]) - 0.5) * k

    p.rect(X - 3, Y - 3, w + 6, h + 6, None, gold, 1)
    p.rect(X, Y, w, h, "#eee8d8", pine, 0.85)
    for t in range(7):
        p.txt(X + k * (t + 0.5), Y - 9, chr(65 + t), 9.2, "b", brass, "c")
    for t in range(4):
        p.txt(X - 11, Y + k * (t + 0.5) + 3, t + 1, 9.2, "b", brass, "c")
    for a in range(7):
        for b in range(4):
            x, y = X + a * k, Y + b * k
            if (a in (0, 1, 6) or b in (0, 3)) and not (b == 1 and a == 6):
                p.rect(x, y, k, k, "#c9ddda")
                for i in range(4):
                    z = x + 5 + rnd.random() * (k - 16)
                    v = y + 4 + rnd.random() * (k - 9)
                    p.rule(z, v, z + 5, v - 0.8, "#81a59f", 0.55)
                    p.rule(z + 5, v - 0.8, z + 8, v, "#81a59f", 0.55)
            else:
                p.rect(x, y, k, k, rnd.choice(["#f2e7d4", "#f3e8d2", "#e8d9bf"]))
                for j in (1, 2, 3):
                    t = x + k * j / 4
                    p.rule(t, y, t, y + k, "#cebc9b", 0.5)
            p.rect(x, y, k, k, None, "#768679", 0.48)
    # Planchas y reja. El contrapeso se encuentra en el lado de Mara.
    for j in range(4):
        t = X + 6 * k + 1.6 * j
        p.rule(t, Y + k + 1, t, Y + 2 * k - 1, pine, 1)
    p.rule(X + 6 * k - 2, Y + 1.1 * k, X + 6 * k + 7, Y + 1.1 * k, brass, 2)
    p.rule(X + 6 * k - 2, Y + 1.9 * k, X + 6 * k + 7, Y + 1.9 * k, brass, 2)
    x, y = cc("F2")
    p.circle(x, y, 0.30 * k, light, brass, 1.3)
    for a in range(6):
        p.rule(x, y, x + cos(pi * a / 3) * k * 0.37, y + sin(pi * a / 3) * k * 0.37, rust, 2)
    p.circle(x, y, 3.8, brass, pine, 0.55)
    for cas, col, ch in [
        ("C3", pine, "B"),
        ("D3", red, "O"),
        ("F3", blue, "M"),
        ("G2", brass, "L"),
    ]:
        x, y = cc(cas)
        if ch == "L":
            x += 2
        p.circle(x, y, k * 0.39, col, pine, 0.55)
        p.circle(x, y, k * 0.32, None, tan, 0.75)
        p.txt(x, y + k * 0.135, ch, k * 0.38, "h", pale, "c")
    p.compass(X + 0.97 * k, Y + 1.9 * k, 0.58 * k)
    x, y = cc("D2")
    p.die(x, y - 1, 6, 6, 0.37 * k, red)
    p.rule(x, y + k * 0.32, x, y + k * 0.51, red, 1.35)
    p.pol([(x, y + k * 0.58), (x - 3, y + k * 0.475), (x + 3, y + k * 0.475)], red)


def portada(p):
    p.start(
        "Prueba en pareja   /   3 minutos",
        "El último cruce",
        "Una reja va a caer. Un ogro va a golpear. A Mara le queda un dos.",
        foot="Velada    /    Prueba de diseño    /    15 dic 2026                                      Dos voces y tres dados",
    )
    p.para(
        36,
        144,
        522,
        "Lee en voz alta. Al sonar la campana partirá el último barco. Vosotros ya estáis en la pasarela, pero Lía sigue tras la reja. Si nadie acciona el torno antes de embarcar, la dejaréis atrás.",
        12.2,
        "r",
        ink,
        17,
        180,
    )
    primer_mapa(p, 51, 211, 38)
    p.mark(340, 220, "El muelle", brass)
    p.para(
        340,
        241,
        218,
        "B   Bran ya se ha movido. Tiene 4 de Vida y gasta su último dado.",
        11.5,
        "s",
        ink,
        14,
        256,
    )
    p.para(
        340,
        277,
        218,
        "O   Al ogro le quedan 2 de Vida. Si sigue en pie, Bran pierde 3.",
        11.5,
        "s",
        ink,
        14,
        293,
    )
    p.para(
        340,
        313,
        218,
        "M   Mara aún debe actuar. Tiene al ogro a tiro y el torno al lado.",
        11.5,
        "s",
        ink,
        14,
        329,
    )
    p.para(340, 348, 218, "L   Lía espera a que alguien le abra.", 11.5, "s", ink, 14, 364)
    p.rule(36, 385, 559, col=tan)
    p.lab(36, 411, "El golpe de Bran", 521)
    p.para(
        36,
        433,
        520,
        "El 6 del ogro indica lo que cuesta herirlo. Un dado que alcance 6 le quita 1 de Vida. Dos dados que juntos lleguen a 6 también le quitan 1. Cada dado se usa una sola vez.",
        12,
        "s",
        ink,
        16,
        450,
    )
    for x, val, faces, nom, cl in [
        (81, 6, 6, "ACCIÓN", teal),
        (205, 4, 12, "ARMA", teal),
        (458, 2, 8, "ÚLTIMO DADO DE MARA", rust),
    ]:
        p.die(x, 492, val, faces, 23, cl)
        p.mark(x, 536, nom, cl, "c", 8.4)
    p.rule(138, 469, 138, 535, brass, 0.55, [2, 3])
    p.rule(233, 492, 427, col=rust, grosor=0.8, dash=[3, 3])
    p.pol([(230, 492), (238, 488.5), (238, 495.5)], rust)
    p.rect(277, 481, 110, 24, bg)
    p.txt(332, 496, "¿Me dejas tu 2?", 11.6, "i", rust, "c")
    p.para(
        36,
        561,
        519,
        "Poned el d6 de Bran en 6, su arma (d12) en 4 y el d8 de Mara en 2. El 6 ya hiere. El 4 se queda corto. Como Mara tiene al ogro a tiro, puede gastar su 2 ahora para formar pareja con el 4.",
        11.9,
        "s",
        ink,
        15,
        591,
    )
    p.rule(36, 599, 559, col=tan)
    p.lab(36, 626, "¿Dónde pones el dos?", 522)
    p.para(
        36,
        649,
        247,
        "Junto al 4. Mara completa el golpe de Bran desde F3. El ogro cae. Bran embarca con 4 de Vida. La reja se cierra.",
        11.6,
        "s",
        ink,
        14.7,
        697,
    )
    p.para(
        312,
        649,
        247,
        "Sobre el torno. Mara gasta el dado en su turno, sea cual sea el valor. Lía sube a bordo. El ogro golpea y Bran escapa con 1 de Vida.",
        11.6,
        "s",
        ink,
        14.7,
        698,
    )
    p.rect(36, 713, 523, 69, sage)
    p.rect(36, 713, 3, 69, teal)
    p.para(
        50,
        735,
        491,
        "Dejad que decida quien lleva a Mara. Después tirad de verdad el d12 de Bran. Si sale un 3, un 4 o un 6, ¿qué haríais con el 2? Si se os ocurre otra salida, señalad en el mapa cómo la intentaríais y qué arriesgáis.",
        11.45,
        "i",
        pine,
        15,
        768,
    )


if __name__ == "__main__":
    p = P("El-ultimo-cruce", "El último cruce. Una decisión en el muelle")
    portada(p)
    p.done()
