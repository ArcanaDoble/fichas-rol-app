import random

from cruce import portada
from tipos import P, bg, brass, gold, grey, ink, pine, rust, tan, teal, wd


def turno(p):
    p.start(
        "Primer encuentro   /   Jugadores",
        "Una ronda en la mano",
        "Lo que dejas a tu lado sigue disponible, incluso después de tu turno.",
    )
    p.mark(36, 144, "Tú decides dónde van", teal)
    p.mark(340, 144, "El golpe", rust)
    p.mark(455, 144, "Más adelante", grey)
    for x, k, v, cl in [
        (68, 6, 2, teal),
        (158, 8, 4, teal),
        (248, 10, 6, teal),
        (373, 12, "?", rust),
        (501, 4, 4, grey),
    ]:
        p.die(x, 177, v, k, 22, cl)
        p.txt(x, 216, "d" + str(k), 11, "b", cl, "c")
    p.rule(305, 149, 305, 220, tan)
    p.rule(429, 149, 429, 220, tan)
    p.rule(36, 230, 559, col=tan)
    p.lab(36, 256, "1    Mira el peligro", 245)
    p.para(
        36,
        276,
        244,
        "Tira d6, d8 y d10. El 0 del d10 vale 10. Deja los tres a la vista. Cada uno es una Acción. El máster anuncia quién te persigue, hasta dónde llegará y cuánta Vida perderías.",
        11.65,
        "s",
        ink,
        14.4,
        336,
    )
    p.para(
        36,
        352,
        244,
        "Elegid quién empieza. Cada héroe tiene un turno completo. Al terminar, aparta el d12 aunque hayas decidido no atacar.",
        11.65,
        "s",
        ink,
        14.4,
        396,
    )
    p.lab(36, 432, "2    Toma posición", 245)
    p.para(
        36,
        453,
        244,
        "Antes del golpe, mueve hasta dos casillas gratis. Cada diagonal es un paso. Puedes gastar un dado para avanzar dos más. Tras el golpe, otro dado permite retirarte hasta dos. Una vez cada cosa.",
        11.65,
        "s",
        ink,
        14.4,
        530,
    )
    p.para(
        36,
        544,
        244,
        "Una figura por casilla. No atravieses figuras ni pilares. En diagonal, evita rozar la esquina de un pilar. Para ver, traza del centro al centro. Tocar el pilar corta la línea. Las figuras dejan ver.",
        11.65,
        "s",
        ink,
        14.4,
        625,
    )
    p.lab(312, 256, "3    Apuesta y golpea", 247)
    p.para(
        312,
        276,
        247,
        "Un golpe como máximo en tu turno. Pon uno o más dados de Acción junto a un rival a tu alcance y visible. Puedes retirarlos hasta que tires el d12. Tíralo una sola vez y añádelo al grupo.",
        11.65,
        "s",
        ink,
        14.4,
        336,
    )
    p.para(
        312,
        352,
        247,
        "Cada cara que alcance la cifra enemiga causa una herida. Dos menores que sumen la cifra o más también causan una. Cada herida quita 1 de Vida. Usa cada dado una vez y luego apártalo.",
        11.65,
        "s",
        ink,
        14.4,
        427,
    )
    p.lab(312, 462, "4    Ofrece tu dado", 246)
    p.para(
        312,
        483,
        247,
        "Tras ver el d12, un aliado que tenga al rival a su alcance y lo vea puede sumar un dado libre a una cara corta sobrante para alcanzar la cifra. Incluso si ya actuó. Una ayuda por golpe, una herida más como máximo.",
        11.65,
        "s",
        ink,
        14.4,
        559,
    )
    p.para(
        312,
        582,
        247,
        "Quien presta decide. Sin cara corta libre no cabe ayuda. No hay que pedir permiso para guardar un dado.",
        11.65,
        "s",
        ink,
        14.4,
        628,
    )
    p.rule(36, 640, 559, col=tan)
    p.lab(36, 665, "5    Resiste y recoge", 522)
    p.para(
        36,
        685,
        522,
        "Los enemigos que siguen en pie avanzan y atacan al blanco anunciado si llegan. Por cada ataque, puedes gastar uno o dos dados libres que sumen al menos la cifra del atacante. Así evitas toda la pérdida. Si no paras, resta la cantidad anunciada. Al acabar la ronda, recupera los dados y vuelve a tirar.",
        11.7,
        "s",
        ink,
        14.8,
        734,
    )
    p.call(
        36,
        747,
        523,
        40,
        "Contra 6, el 12 hiere una vez. Un 5 y un 1 juntos también. Un 3, un 2 y un 1 no forman pareja.",
        10.15,
    )


def celda(p, x, y, k, tag, cl=teal, detalle=""):
    p.circle(x, y, k * 0.30, bg, cl, 0.65)
    p.circle(x, y, k * 0.26, None, cl, 0.45)
    p.txt(x, y + k * 0.09, tag, k * 0.29, "h", cl, "c", limit=k * 0.48)
    if detalle:
        p.txt(x, y + k * 0.408, detalle, 8.7, "b", cl, "c", limit=k * 0.93)


def tablero(p, vacio=False):
    p.start(
        "Mapa   /   8 columnas y 6 filas",
        "El tablero de la expedición" if vacio else "El muelle",
        "Anota las posiciones de los adversarios y de las salidas antes de empezar."
        if vacio
        else "Un barco espera al otro lado. El ogro ha visto a quién persigue primero.",
    )
    X, Y, k = 47, 160, 63
    W, H = 8 * k, 6 * k
    p.rect(X - 5, Y - 5, W + 10, H + 10, None, brass, 1.30)
    p.rect(X - 2, Y - 2, W + 4, H + 4, None, gold, 0.5)
    for j in range(8):
        x = X + (j + 0.5) * k
        for y in [Y - 12, Y + H + 19]:
            p.txt(x, y, chr(65 + j), 11, "h", pine, "c")
    for j in range(6):
        y = Y + (j + 0.5) * k
        for x in [X - 17, X + W + 16]:
            p.txt(x, y + 3, j + 1, 11, "h", pine, "c")
    for x in [X - 4, X + W + 4]:
        for y in [Y - 4, Y + H + 4]:
            p.diamond(x, y, 5, brass)
            p.diamond(x, y, 2, tan)
    rd = random.Random(243)
    for i, j in product_grid(8, 6):
        x, y = X + i * k, Y + j * k
        cas = chr(i + 65) + str(j + 1)
        if not vacio:
            p.rect(x, y, k, k, rd.choice(("#fcf8f2", "#fffaf2", "#faf5ed")))
            for v in range(1, 4):
                z = y + k * v / 4
                p.rule(x, z, x + k, z, "#e5d8c6", 0.38)
                for _ in range(2):
                    a = x + rd.uniform(1, 43)
                    b = z + rd.uniform(-12, -2)
                    p.rule(a, b, a + rd.uniform(4, 17), b + rd.uniform(-0.6, 0.6), "#e2d4c3", 0.39)
            for a in [x + 4, x + k - 4]:
                for b in [y + 6, y + k - 6]:
                    p.circle(a, b, 0.72, "#c0ad95")
        p.rect(x, y, k, k, None, "#81978f", 0.57)
        if cas in ("D2", "D5") and not vacio:
            p.rect(x + 0.6, y + 0.6, k - 1.2, k - 1.2, "#bfcbc3", pine, 0.85)
            for a in range(6, 123, 7):
                p.rule(
                    x + min(62, a),
                    y + max(1, a - 62),
                    x + max(1, a - 62),
                    y + min(62, a),
                    "#8c9f96",
                    0.55,
                )
            for z, c in [(5, "#5a7468"), (9, "#dbe2d9"), (12, "#809489")]:
                p.rect(x + z, y + z, k - z * 2, k - z * 2, c, pine, 0.45)
            p.compass(x + k / 2, y + k / 2, 13, pine, tan)
        desc = {
            "B3": ("1", "cerca"),
            "B4": ("2", "arco"),
            "B2": ("3", "cerca"),
            "B5": ("4", "arco"),
        }
        foes = {
            "E3": ("O", "Ogro"),
            "G4": ("A", "Arco"),
            "E4": ("L", "Lanza"),
            "F1": ("C", "Cuchillo"),
            "F6": ("H", "Honda"),
        }
        if not vacio:
            if cas in desc:
                celda(p, x + k / 2, y + k / 2, k, desc[cas][0], teal, desc[cas][1])
            if cas in foes:
                celda(p, x + k / 2, y + k / 2, k, foes[cas][0], rust, foes[cas][1])
    if vacio:
        p.lab(36, 595, "Antes de mover", 520)
        p.para(
            36,
            617,
            520,
            "Si juegas una de las rutas, marca los pilares de D2 y D5. Tacha una casilla solo si es infranqueable. Las palancas, los sellos y las salidas se pueden pisar. Repite el dibujo en papel cuadriculado para ensayar una ruta distinta.",
            11.8,
            "s",
            ink,
            15,
            669,
        )
        for y, n in [(693, "Objetivo"), (729, "Si se acaba el tiempo"), (765, "Próxima sala")]:
            p.txt(36, y, n, 12, "b", teal)
            p.rule(52 + wd(n, 12, "b"), y + 1, 559, col=grey)
    else:
        p.lab(36, 592, "Preparad la mesa", 520)
        p.para(
            36,
            613,
            521,
            "Usad el dibujo como mapa. Cada casilla mide unos 22 mm al imprimir al 100 %. Usad un peón o una inicial a lápiz por figura. Ignorad los símbolos que sobren. Las dos columnas de piedra en D2 y D5 son los únicos obstáculos fijos.",
            11.6,
            "s",
            ink,
            14.7,
            659,
        )
        p.mini(
            36,
            686,
            243,
            "Números   /   héroes",
            "Empieza por el 1 y añade un puesto por persona. Cada héroe empieza con 6 de Vida. Tu figura puede ser una inicial a lápiz.",
            761,
        )
        p.mini(
            312,
            686,
            247,
            "Letras   /   adversarios",
            "El máster elige las letras según el tamaño de grupo en la página siguiente. El número de cada peón nunca indica Vida.",
            761,
            color=rust,
        )
        p.mark(
            36,
            778,
            "Si solo vais a jugar el encuentro breve, utilizad las páginas 2, 3 y 4.",
            teal,
            n=8.5,
            lim=522,
        )


def product_grid(x, y):
    return [(i, j) for i in range(x) for j in range(y)]


def dirigir(p, seccion="Primer encuentro   /   Máster"):
    p.start(
        seccion,
        "Que nadie pierda el barco",
        "Jugad con 1 a 4 héroes y una persona que dirige. Cada participante necesita un juego de dados de rol.",
    )
    p.call(
        36,
        136,
        523,
        56,
        "«El barco soltará amarras tras la cuarta ronda. Si antes despejáis el muelle, la tripulación escapará con vosotros». Leed la página 2 y colocad las figuras de la 3.",
        11.25,
    )
    p.lab(36, 219, "Preparación", 522)
    p.para(
        36,
        239,
        523,
        "Con un héroe usa solo O. Con dos, O, A y L. Con tres añade C. Con cuatro añade también H. El ogro empieza con 4, 6, 8 o 10 de Vida, respectivamente. Anota la Vida de cada rival a lápiz.",
        11.55,
        "s",
        ink,
        14.4,
        271,
    )
    filas = [
        ("En este orden", "Aviso", "Cifra", "Vida", "Mueve", "Alcance", "Pérdida"),
        ("O   Ogro", "d6", "6", "ver arriba", "2", "1", "3"),
        ("A   Arco", "d8", "5", "3", "2", "1 a 4", "2"),
        ("L   Lanza", "d10", "5", "3", "2", "1 a 2", "2"),
        ("C   Cuchillo", "d4", "4", "2", "3", "1", "2"),
        ("H   Honda", "d12", "5", "3", "2", "1 a 3", "2"),
    ]
    y = 282
    for j, f in enumerate(filas):
        y = p.row(
            y,
            f,
            [110, 58, 56, 75, 66, 79, 79],
            ht=21.4,
            fsize=10.65,
            head=j == 0,
            mark=2,
            tintrow=j in (2, 4),
        )
    p.para(
        36,
        432,
        523,
        "Los héroes 1 y 3 golpean a una casilla. Los héroes 2 y 4 usan arco a distancia de dos a cuatro. Mide por el mayor número de columnas o filas de separación. En esta práctica no hay clases ni equipo especial.",
        11.35,
        "s",
        ink,
        14.2,
        463,
    )
    p.mini(
        36,
        494,
        245,
        "Antes de los turnos",
        "Marca la ronda con tu d20. Todos tiran sus tres dados. Por orden de la tabla, asigna cada rival a quien tenga menos avisos. Desempata por cercanía, después por menos Vida y luego por el número menor del héroe.",
        589,
    )
    p.para(
        36,
        607,
        245,
        "Pon el dado de aviso con su cifra delante de la víctima. No lo lances. Di en voz alta quién la persigue y la pérdida si llega. Retira el aviso si el enemigo cae.",
        11.55,
        "s",
        ink,
        14.3,
        677,
    )
    p.mini(
        312,
        494,
        247,
        "Cuando todos hayan actuado",
        "Por orden de la tabla, mueve cada rival lo mínimo para llegar a alcance y ver a su blanco. Si no puede, acércalo cuanto puedas. En empate elige la coordenada anterior por letra y luego por fila.",
        589,
        color=rust,
    )
    p.para(
        312,
        607,
        247,
        "Si llega, que el héroe decida si para. Si no llega o su blanco cayó, no ataca. Nunca lo redirijas. Retira cada aviso al resolverlo.",
        11.55,
        "s",
        ink,
        14.3,
        676,
    )
    p.rule(36, 685, 559, col=tan)
    p.lab(36, 709, "Al sonar la cuarta campana", 522)
    p.para(
        36,
        730,
        522,
        "A 0 de Vida, retira la figura. Si el grupo entero cae, termina la prueba. Si quedan enemigos tras la cuarta ronda, los héroes en pie escapan sin la tripulación. Si los vencen antes o durante esa ronda, se salvan todos. Anotad qué dado os dolió más gastar.",
        11.6,
        "s",
        ink,
        14.6,
        778,
    )


def muestra(p):
    portada(p)
    turno(p)
    tablero(p)
    dirigir(p)


if __name__ == "__main__":
    from heroes import classes, joyas, puesto, shop

    p = P("Velada-El-muelle", "Velada  /  El muelle • Prueba en cuatro páginas")
    muestra(p)
    p.done()
    p = P("Velada-Cuaderno-de-juego", "Velada  /  El último cruce • Cuaderno de juego")
    muestra(p)
    puesto(p)
    classes(p)
    joyas(p)
    shop(p)
    from viaje import dragon, final, prueba, recorrido, registro, remache, salmuera

    recorrido(p)
    salmuera(p)
    remache(p)
    dragon(p)
    final(p)
    registro(p)
    prueba(p)
    tablero(p, True)
    from extras import ayuda_mesa, escenario, prueba_corta

    escenario(p, False)
    escenario(p, True)
    prueba_corta(p)
    ayuda_mesa(p)
    from repartir import guia, jugador

    jugador(p)
    guia(p)
    from ancla import reto, solucion

    reto(p)
    solucion(p)
    p.done()
