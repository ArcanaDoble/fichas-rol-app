import random
from math import cos, pi, sin

from tipos import bg, brass, gold, grey, ink, pine, rust, sage, tan, teal


def water(p, x, y, k):
    p.rect(x, y, k, k, "#d1e5e3")
    for j in range(5):
        a, b = x + 6 + 9 * j, y + 14 + (j % 3) * 16
        for i in range(4):
            p.rule(
                a + 4 * i,
                b + 1.5 * (i % 2),
                a + 4 * i + 4,
                b + 1.5 * ((i + 1) % 2),
                "#4c807f",
                0.67,
            )
    for i in range(2):
        u, v = x + k / 2, y + 7 + (k - 14) * i
        p.rule(u - 8, v, u + 8, v, "#669994", 0.5)
        p.rule(u - 3, v - 2, u + 1, v - 2, "#669994", 0.5)


def piedra(p, x, y, k):
    p.rect(x, y, k, k, "#bac8bd")
    for z, col in ((5, "#546961"), (8, "#e1e4d8"), (11, "#8e9f95")):
        p.rect(x + z, y + z, k - z * 2, k - z * 2, col, pine, 0.55)
    for z in range(0, 40, 5):
        p.rule(x + 12 + z, y + 12, x + 12 + z, y + 51, "#71877e", 0.38)
    p.compass(x + 31.5, y + 31.5, 13, pine, tan)


def farol(p, x, y, r):
    p.circle(x, y - 1, r, bg, brass, 0.55)
    p.circle(x, y - r * 0.63, 2.4, None, rust, 1.14)
    p.pol([(x - 9, y - 5), (x, y - 11), (x + 9, y - 5)], brass, rust)
    p.pol([(x - 7, y - 4), (x + 7, y - 4), (x + 5, y + 9), (x - 5, y + 9)], "#fbe5b9", brass, 0.98)
    p.rule(x - 7, y + 10, x + 7, y + 10, col=rust, grosor=1.4)
    p.pol(
        [(x - 3, y + 5), (x - 1, y), (x + 3, y - 2), (x + 2, y + 4), (x + 3, y + 5), (x, y + 8)],
        rust,
    )


def torno(p, x, y, r):
    p.circle(x, y, r, bg, teal, 0.68)
    p.circle(x, y, r * 0.54, None, brass, 2.4)
    for u in range(8):
        a = u * pi / 4
        p.rule(x, y, x + cos(a) * r * 0.75, y + sin(a) * r * 0.75, col=rust, grosor=1.55)
    p.circle(x, y, r * 0.21, brass, rust)


def escenario(p, agua):
    tag = "Ruta del Remache" if agua else "Ruta de Salmuera"
    name = "La esclusa rota" if agua else "El camposanto"
    p.start(
        "Mapa opcional   /   " + tag,
        name,
        "Para las salas 4, 7 y 10. Usad este mapa en lugar del muelle si queréis variar el terreno.",
    )
    X, Y, k = 47, 160, 63
    W, H = k * 8, k * 6
    p.rect(X - 5, Y - 5, W + 10, H + 10, None, brass, 1.22)
    p.rect(X - 2, Y - 2, W + 4, H + 4, None, gold, 0.5)
    for j in range(8):
        for y in (Y - 12, Y + H + 19):
            p.txt(X + (j + 0.5) * k, y, chr(65 + j), 11, "h", pine, "c")
    for j in range(6):
        for x in (X - 17, X + W + 16):
            p.txt(x, Y + (j + 0.5) * k + 3, j + 1, 11, "h", pine, "c")
    for x in (X - 4, X + W + 4):
        for y in (Y - 4, Y + H + 4):
            p.diamond(x, y, 5, brass)
            p.diamond(x, y, 2, tan)
    rd = random.Random(236)
    for i in range(8):
        for j in range(6):
            x, y = X + i * k, Y + j * k
            a, b = x + k / 2, y + k / 2
            c = chr(65 + i) + str(j + 1)
            if agua:
                p.rect(x, y, k, k, rd.choice(("#fcf8f2", "#fffaf2", "#faf5ed")))
                for z in range(1, 4):
                    p.rule(x, y + k * z / 4, x + k, col="#d9c9b7", grosor=0.5)
                for m in range(9):
                    u = x + rd.uniform(3, 43)
                    v = y + rd.uniform(2, k - 2)
                    p.rule(u, v, u + rd.uniform(4, 17), v + rd.uniform(-0.6, 0.6), "#e2d4c3", 0.39)
                for aa in [x + 4, x + k - 4]:
                    for bb in [y + 6, y + k - 6]:
                        p.circle(aa, bb, 0.76, "#bea688")
                if c in ("D1", "D6", "E2", "E5"):
                    water(p, x, y, k)
            else:
                p.rect(x, y, k, k, rd.choice(("#fbfbf6", "#f3f5ef", "#f9f8ee")))
                for z in (1, 2):
                    p.rule(x, y + k * z / 3, x + k, col="#d7dbcd", grosor=0.52)
                for z in range(3):
                    a2 = x + rd.choice((18, 24, 39, 47))
                    p.rule(a2, y + k * z / 3, a2, y + k * (z + 1) / 3, "#d7dbcd", 0.52)
                for s in range(rd.choice((1, 1, 1, 2, 3))):
                    b2 = y + rd.uniform(4, k - 4)
                    x2 = x + rd.uniform(5, k - 6)
                    p.rule(x2, b2, x2 - 3, b2 - 3, "#a4b8aa", 0.51)
                    p.rule(x2, b2, x2 + 1, b2 - 4, "#a4b8aa", 0.51)
                    p.rule(x2, b2, x2 + 3, b2 - 2, "#a4b8aa", 0.51)
            if c in ("D2", "D5") or (not agua and c in ("C4", "F2")):
                piedra(p, x, y, k)
            p.rect(x, y, k, k, None, "#69887d", 0.6)
            if c in ("E1", "E6"):
                if not agua:
                    farol(p, a, b, 18)
                else:
                    for m in range(5):
                        u, v = a - 13 + m * 6.5, b + sin(m * pi / 2) * 3
                        p.circle(u, v, 4.2, bg, brass, 1.66)
                    p.rule(a - 16, b, a + 14, col=rust, grosor=0.9)
            if c in ("G1", "G6") and agua:
                torno(p, a, b, 18)
            if c == "F3" and not agua:
                p.circle(a, b, 17, bg, grey, 0.66)
                p.pol(
                    [
                        (a - 6, b - 7),
                        (a + 6, b - 7),
                        (a + 9, b - 2),
                        (a + 6, b + 8),
                        (a + 3, b + 11),
                        (a - 3, b + 11),
                        (a - 6, b + 8),
                        (a - 9, b - 2),
                    ],
                    sage,
                    teal,
                    0.88,
                )
                p.rule(a - 6, b - 9, a + 6, col=pine, grosor=1.4)
                p.diamond(a, b + 1, 4.6, rust)
            if c == "F2" and agua:
                p.circle(a, b, 17, bg, gold, 0.66)
                p.pol(
                    [
                        (a - 6, b - 10),
                        (a + 6, b - 10),
                        (a + 4, b - 6),
                        (a + 8, b),
                        (a + 9, b + 10),
                        (a - 8, b + 10),
                        (a - 7, b),
                        (a - 4, b - 6),
                    ],
                    tan,
                    brass,
                )
                p.rule(a - 5, b - 6, a + 5, col=rust, grosor=1.47)
    p.lab(36, 595, "Qué cambia aquí", 520)
    p.para(
        36,
        617,
        520,
        (
            "D2 y D5 cortan paso y visión. El agua de D1, D6, E2 y E5 deja ver y solo impide pisarla. En el rescate, E3 y E4 cierran el paso si están ocupadas. Atraed a un guardia o gastad la Llave para secar D1 solo esa sala."
            if agua
            else "Además de los pilares de D2 y D5, las tumbas altas de C4 y F2 bloquean el paso y la visión. Todas las demás casillas son transitables. Solo cuentan los símbolos que use vuestra sala."
        ),
        11.7,
        "s",
        ink,
        15,
        664,
    )
    p.mini(
        36,
        697,
        246,
        "Usa solo los símbolos activos",
        (
            "Saco en F2 para la sala 4. Tornos en G1 y G6 para la 7. Las cadenas de E1 y E6 solo se tensan en la 10."
            if agua
            else "Faroles en E1 y E6 para las salas 4 y 10, según el tamaño de grupo. La urna de F3 solo se utiliza en la sala 7."
        ),
        784,
    )
    p.mini(
        311,
        697,
        248,
        "Dónde empieza cada figura",
        "Héroes en B3, B4, B2 y B5. O en E3, A en G4, L en E4, C en F1 y H en F6, según la página 4. Para la sala 10, sigue la 13.",
        784,
        color=rust,
    )


def prueba_corta(p):
    p.start(
        "Contraste   /   Para después del muelle",
        "¿De quién es el último dos?",
        "Tres pruebas breves para elegir una regla. No suméis las variantes a la expedición.",
    )
    p.lab(36, 150, "Primero, vuestro combate de siempre", 523)
    p.para(
        36,
        172,
        522,
        "Bran y Mara ven al ogro y están a alcance. Le quedan dos bloques de Vida, CD 7 y ninguna defensa disponible. Bran ya ha pagado los dos dados de Acción. El d8 de su maza da un 2. Si os falta un d8, apuntad el 6. Aislad la Presión, sin efectos adicionales.",
        11.6,
        "s",
        ink,
        14.4,
        219,
    )
    for x, v, k, t, cl in (
        (75, 6, 8, "ACCIÓN", teal),
        (158, 4, 6, "ACCIÓN", teal),
        (240, 2, 8, "MAZA", teal),
        (490, 2, 6, "MARA", rust),
    ):
        p.die(x, 262, v, k, 22, cl)
        p.mark(x, 305, t, cl, "c", 8.4)
    for x in (118, 200):
        p.txt(x, 267, "+", 16, "h", grey, "c")
    p.txt(281, 267, "=", 16, "h", grey, "c")
    p.txt(345, 269, "12 / 14", 19.1, "h", pine, "c")
    p.rule(396, 262, 451, col=rust, grosor=0.75, dash=[3, 3])
    p.pol([(391, 262), (400, 258), (400, 266)], rust)
    p.rule(36, 326, 559, col=tan)
    p.mini(
        36,
        355,
        247,
        "1   Con la Presión actual",
        "Doce alcanza 7 una vez. El ogro pierde un bloque y sigue en pie. ¿Qué tiene que pasar ahora para que Bran sobreviva y Mara pueda abrir la reja?",
        447,
    )
    p.mini(
        312,
        355,
        247,
        "2   La misma tirada con ayuda",
        "Permitid a Mara pagar el 2 que iba a usar en el torno. Solo puede completar el siguiente múltiplo. Ahora serían catorce. Puede decir que no. ¿Qué propone?",
        448,
        color=rust,
    )
    p.para(
        36,
        467,
        522,
        "Probadlo solo si el enemigo ya había gastado su acción antes del ataque y no puede defenderse. Un aliado en alcance y con visión completa el resto con un dado libre. Una vez por turno del atacante, contra un solo blanco, sin volver a tirar.",
        11.6,
        "s",
        ink,
        14.3,
        518,
    )
    p.lab(36, 557, "3   Cambiad a quién pertenece la decisión", 523)
    p.para(
        36,
        579,
        522,
        "Volved al mapa de la primera página, con las reglas de parejas. Repetid la escena del 6 y el 4. Esta vez Bran conserva un 2 y puede añadirlo tras tirar. Mara no puede ayudar. Su 2 sigue disponible para abrir la reja. Si Bran se guarda el suyo, podrá usarlo en otro lugar.",
        11.6,
        "s",
        ink,
        14.5,
        633,
    )
    p.para(
        36,
        650,
        522,
        "Esta escena cambia también el coste de salvar a Lía. Para aislar la autoría, repetid un golpe sin torno donde ambos empiecen con un 2 libre y cambiéis solo quién lo puede aportar.",
        11.5,
        "s",
        grey,
        14.3,
        693,
    )
    p.call(
        36,
        709,
        523,
        74,
        "Preguntad por separado quién tomó la decisión y en qué momento cambió su plan. Si lo único que oyó Mara fue «dame tu dos», probad a dejarla hablar primero. Anotad qué versión repetiría.",
        11.5,
        True,
    )


def ayuda_mesa(p):
    p.start(
        "Hoja rápida   /   Para dejar sobre la mesa",
        "Una ronda de un vistazo",
        "Usad esta hoja con el mapa del muelle. Las reglas de campaña entran después del encuentro breve.",
    )
    p.lab(36, 149, "Al principio de la ronda", 522)
    p.para(
        36,
        171,
        523,
        "El máster gira el d20. Cada héroe tira d6, d8 y d10. El 0 vale 10. Asigna un aviso por enemigo vivo, en el orden de abajo, a quien tenga menos avisos. Desempata por cercanía, menos Vida y luego número de puesto. Pon tu dado con la cifra a la vista. Anuncia la pérdida.",
        11.55,
        "s",
        ink,
        14.35,
        215,
    )
    data = [
        ("Aviso", "Enemigo", "Cifra", "Vida", "Mueve", "Alcance", "Pérdida"),
        ("d6", "O   Ogro", "6", "4 / 6 / 8 / 10", "2", "1", "3"),
        ("d8", "A   Arco", "5", "3", "2", "1 a 4", "2"),
        ("d10", "L   Lanza", "5", "3", "2", "1 a 2", "2"),
        ("d4", "C   Cuchillo", "4", "2", "3", "1", "2"),
        ("d12", "H   Honda", "5", "3", "2", "1 a 3", "2"),
    ]
    y = 227
    for j, f in enumerate(data):
        y = p.row(
            y,
            f,
            [54, 96, 55, 94, 65, 81, 78],
            ht=20.7,
            fsize=10.6,
            head=j == 0,
            mark=2,
            tintrow=j in (2, 4),
            left=(1,),
        )
    p.para(
        36,
        373,
        522,
        "Con 1 héroe, O. Con 2, O A L. Con 3, añade C. Con 4, añade H. El ogro usa la Vida que corresponde. Cada héroe empieza con 6. En el muelle de aprendizaje, los puestos 1 y 3 golpean a 1 casilla. Los puestos 2 y 4, de 2 a 4.",
        11.25,
        "s",
        ink,
        13.7,
        407,
    )
    p.mini(
        36,
        438,
        245,
        "Cada héroe actúa una vez",
        "En el orden que queráis. Avanza hasta 2. Paga una Acción para correr 2 más. Apuesta una o más caras antes de tirar el d12. Un ataque por turno. Después puedes pagar otra para retroceder 2. Aparta el d12 al terminar.",
        535,
    )
    p.mini(
        312,
        438,
        247,
        "Al ver el d12",
        "Una herida por cara suficiente o pareja de caras cortas suficiente. Cada dado se usa una vez. Un aliado que vea y alcance al rival puede cerrar una cara corta con un dado libre, incluso fuera de su turno. Sin cadenas.",
        535,
        color=rust,
    )
    p.mini(
        36,
        563,
        245,
        "Mueve a los supervivientes",
        "En el mismo orden. Cada rival mueve lo mínimo para llegar y ver a su blanco. Si no puede, se acerca. Empata por letra y luego fila. Si no llega o el blanco cayó, pierde el ataque. Elimina el aviso al resolverlo.",
        662,
    )
    p.mini(
        312,
        563,
        247,
        "Para cada golpe recibido",
        "Gasta una o dos Acciones libres que sumen la cifra o más para pararlo entero. Si no, resta la pérdida. A cero, retira la figura y sus avisos. Si cae todo el grupo, se acabó. Al cerrar la ronda, recoged los dados.",
        662,
        color=rust,
    )
    p.rule(36, 674, 559, col=tan)
    p.para(
        36,
        697,
        522,
        "Cuenta las diagonales como un paso. Para ver, une los centros. Un pilar corta la visión y no permite pasar ni rozar su esquina. Las figuras impiden el paso y dejan ver. Un empate se acuerda antes de tirar. Toda curación se detiene en la Vida máxima.",
        11.4,
        "s",
        grey,
        14.2,
        740,
    )
    p.mark(36, 765, "4 rondas  /  5 contra el jefe", rust, n=8.5, lim=222)
    for x, label, k in [
        (265, "Turno", 2),
        (323, "Mapa", 3),
        (381, "Tienda", 8),
        (439, "Rutas", 9),
        (497, "Diario", 14),
    ]:
        p.salto(x, 765, label + " " + str(k), str(k), 10.4)
