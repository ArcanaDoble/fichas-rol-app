"""Dos caras de una hoja de mesa para contrastar el reparto de dados."""

from random import Random

from extras import torno
from tipos import (
    bg,
    brass,
    gold,
    grey,
    ink,
    light,
    mud,
    pale,
    pine,
    rust,
    sage,
    tan,
    teal,
)


def lugar(p, x, y, activo):
    tono = rust if activo else teal
    p.circle(x, y, 48.5, None, brass, 0.6)
    p.circle(x, y, 46.6, mud if activo else sage, tono, 1.3)
    p.circle(x, y, 41.4, bg, tono, 0.58)
    for dx, dy in ((0, -46), (46, 0), (0, 46), (-46, 0)):
        p.diamond(x + dx, y + dy, 3.8, tono)
    if activo:
        p.compass(x, y, 25, tono, tan)
    else:
        p.diamond(x, y, 10, tan, brass)
        p.diamond(x, y, 7, light)


def puente(p):
    x, y, k = 58, 401, 60
    rd = Random(353)
    for i in range(8):
        p.txt(x + k * (i + 0.5), y - 6, chr(65 + i), 10.5, "b", grey, "c")
    for j in range(2):
        p.txt(x - 13, y + k * (j + 0.5) + 4, 3 + j, 11, "h", pine, "c")
        for i in range(8):
            a = x + i * k
            b = y + j * k
            p.rect(a, b, k, k, rd.choice(("#faf1df", "#fbf7ea", "#f8efdf")), brass, 0.5)
            for u in range(4):
                t = b + k * u / 4
                p.rule(a, t, a + k, col="#d4b895", grosor=0.49)
                for _ in range(2):
                    g = rd.uniform(1, 28)
                    h = rd.uniform(3, 12)
                    p.rule(
                        a + g,
                        t + h,
                        a + g + rd.uniform(10, 30),
                        t + h + rd.uniform(-1, 1),
                        "#d8bc97",
                        0.38,
                    )
            for s in (3, k - 3):
                for v in (4, k - 4):
                    p.circle(a + s, b + v, 0.7, gold)
    p.rect(x - 2.6, y - 2.6, k * 8 + 5.2, k * 2 + 5.2, None, brass, 0.66)
    for i, tag, color in ((1, "I", teal), (3, "II", teal), (5, "F3", pine), (6, "O", rust)):
        a = x + k * (i + 0.5)
        b = y + k * 0.5
        p.circle(a, b, 18.3, color if i == 6 else pale, color, 1.35)
        p.txt(a, b + 5, tag, 14.4, "h", light if i == 6 else color, "c")
    for i in (2, 4):
        p.rule(x + i * k - 5, y + k / 2, x + (i + 1) * k, y + k / 2, teal, 1.15, [3, 3])
        v = x + (i + 1) * k + 2
        p.pol([(v, y + k / 2 - 5), (v + 9, y + k / 2), (v, y + k / 2 + 5)], teal)
    torno(p, x + k * 5.5, y + k * 1.5, 17)


def jugador(p):
    p.start(
        "Experimento opcional   /   Anverso",
        "¿Qué dado dejas sobre el arma?",
        "Dos instantes independientes. Usad esta hoja después del muelle. Podéis tapar el reverso.",
    )
    p.para(
        36,
        149,
        522,
        "Coge d6, d8, d10 y d12. Lee el reto antes de tirar. Deja el d6 o el d12 en el hueco del arma, sin tirarlo. Lanza los tres que quedan. Cada uno paga una Acción. Elige antes de ver la tirada del arma qué dados quieres gastar. La elección del dado de arma dura todo el reto.",
        11.6,
        "s",
        ink,
        14.3,
        188,
    )
    p.mark(191, 215, "Mano    /    Tira primero", teal, "c", 9.4)
    p.mark(477, 215, "Arma   /   Al final", rust, "c", 9.4)
    for xx in (85, 196, 307):
        lugar(p, xx, 279, False)
    lugar(p, 477, 279, True)
    p.rule(387, 219, 387, 338, tan)
    p.para(
        36,
        353,
        522,
        "Ambos retos se resuelven en un turno. El 0 del d10 vale 10. Sin clase, ayudas, conjuros ni equipo especial. Cada ataque usa una Acción y el dado del arma. Cada cara de 6 o más hace una herida. Dos menores que sumen al menos 6 hacen una. Cada dado se usa una sola vez.",
        11.15,
        "s",
        ink,
        13.3,
        384,
    )
    puente(p)
    p.para(
        36,
        550,
        522,
        "Llega a F3. Los primeros dos pasos son gratuitos. Dos pasos más cuestan una Acción de cualquier valor. El torno de F4 se acciona desde F3 con otra Acción, también de cualquier valor. El ogro de G3 tiene cifra 6.",
        11.65,
        "s",
        ink,
        14.3,
        587,
    )
    p.mini(
        36,
        616,
        245,
        "I    La última vuelta",
        "Sales de B3. El ogro tiene 2 de Vida. Debes llegar a F3, abrir el torno y acabar con él. Solo te quedará una Acción para el golpe. ¿Qué dado quieres tirar al final?",
        719,
        12,
        15,
    )
    p.mini(
        312,
        616,
        247,
        "II    Aguantar",
        "Sales de D3. El ogro tiene 3 de Vida. Llega a F3, abre el torno y hazle al menos una herida. Además, debes parar su ataque con una cara libre de 6 o más. ¿Cambias de dado?",
        719,
        12,
        15,
        rust,
    )
    p.call(
        36,
        733,
        523,
        53,
        "Jugad ambos retos. Después repetid cada uno con el reparto contrario. Si queréis comparar exactamente las mismas caras, usad los ejemplos del reverso.",
        10.7,
    )


def guia(p):
    p.start(
        "Experimento opcional   /   Reverso",
        "Las mismas cuatro caras",
        "Guía del máster. Tapa con la mano el resultado del arma hasta que quien juega haya pagado.",
    )
    p.lab(36, 152, "I    Cuando importa rematar", 522)
    for j, (d, v) in enumerate(((6, 2), (8, 3), (10, 6), (12, 9))):
        x = 75 + j * 53
        p.txt(x, 180, "d" + str(d), 10.8, "b", grey, "c")
        p.die(x, 209, v, d, 17, teal if j in (1, 2) else rust)
    p.para(
        283,
        181,
        275,
        "Con el d12 en el arma, paga carrera y torno con 2 y 3. El 6 y el 9 hacen las dos heridas. Con el d6 en el arma, el 2 que sale al final jamás puede ser la segunda herida.",
        11.6,
        "s",
        ink,
        14.5,
        242,
    )
    p.rule(36, 258, 558, col=tan)
    p.lab(36, 292, "II    Cuando hace falta volver", 522)
    for j, (d, v) in enumerate(((6, 2), (8, 3), (10, 4), (12, 9))):
        x = 75 + j * 53
        p.txt(x, 320, "d" + str(d), 10.8, "b", grey, "c")
        p.die(x, 349, v, d, 17, teal if j in (1, 2) else rust)
    p.para(
        283,
        318,
        275,
        "Con el d6 en el arma, el 3 abre el torno y el 4 se une al 2 para herir. Guarda el 9 para parar. Con el d12 en el arma, no hay una cara suficiente para defenderse tras pagar torno y ataque.",
        11.6,
        "s",
        ink,
        14.5,
        386,
    )
    p.lab(36, 422, "Si cambiáis las tiradas", 522)
    p.para(
        36,
        443,
        522,
        "Con dados justos, estos son los resultados posibles si elegimos bien qué pagar antes de ver el último dado. Cada columna suma sus propios aciertos sobre 5.760 combinaciones por reparto. No uséis los porcentajes como pista antes de que elijan.",
        11.45,
        "s",
        ink,
        14.4,
        482,
    )
    y = 495
    for i, row in enumerate(
        [
            ("Arma", "Mano", "I  ·  Rematar", "II  ·  Herir y parar"),
            ("d12", "d6, d8, d10", "43,14 %", "69,27 %"),
            ("d6", "d8, d10, d12", "14,50 %", "79,17 %"),
        ]
    ):
        y = p.row(
            y,
            row,
            [103, 145, 127, 148],
            ht=26,
            head=i == 0,
            mark=i + 1 if i else None,
            left=(0, 1),
            tintrow=i == 2,
            fsize=11.6,
        )
    p.mini(
        36,
        611,
        246,
        "¿Cuándo da lo mismo?",
        "Al invertir las tres Acciones en herir, se acaban tirando los mismos cuatro dados. También da igual en este caso concreto de cifra 6 si necesitas dos heridas con dos Acciones y parar con la otra.",
        721,
        11.8,
        14.7,
    )
    p.mini(
        312,
        611,
        247,
        "¿Cuándo lo conservaría?",
        "Si alguien mira el mapa y cambia de dado por un motivo que sabe contar. Probad a elegir al entrar en una sala. Si todo el mundo deja siempre el d12, mantened el turno original de la página 2.",
        721,
        11.8,
        14.7,
        rust,
    )
    p.call(
        36,
        737,
        523,
        49,
        "El jugador decide qué dato quiere conocer antes de arriesgarse. Nunca se cambia el dado después de tirar. Las dos escenas aíslan este gesto.",
        10.8,
    )
