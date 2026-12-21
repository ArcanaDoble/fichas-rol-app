"""Síntesis para la dirección de juego, vinculada a las fuentes y tablas del estudio."""

import csv
import re
from pathlib import Path

from extras import farol, torno
from tipos import P, brass, grey, ink, line, pine, rust, sage, tan, teal, tint


class Estudio(P):
    def start(self, *a, **kw):
        kw["foot"] = "Estudio de jugabilidad    /    15 dic 2026    /    Propuesta en prueba"
        super().start(*a, **kw)


def fuentes():
    ruta = Path(__file__).resolve().parents[1] / "referentes.md"
    urls = re.findall(r"\]\((https?://[^)\s]+)\)", ruta.read_text(encoding="utf-8"))

    def get(frag):
        elegidas = [s for s in urls if frag in s]
        if len(elegidas) != 1:
            raise ValueError((frag, elegidas))
        return elegidas[0]

    return get


def datos(archivo):
    with (Path(__file__).resolve().parents[1] / (archivo + ".csv")).open(encoding="utf8") as f:
        return list(csv.DictReader(f))


def pct(fraccion):
    return f"{100 * float(fraccion):.2f} %".replace(".", ",")


def primera(p):
    p.start(
        "Decisión de diseño   /   NOMA",
        "¿Me dejas tu dos?",
        "Un juego de rol táctico cooperativo por expediciones, con progresión roguelite.",
    )
    p.para(
        36,
        152,
        523,
        "Probaría una sola novedad en el juego que ya gustó. Cuando a Bran le falte muy poco para rematar, que otra persona pueda completar el golpe con su último dado.",
        14.2,
        "r",
        pine,
        19.5,
        205,
    )
    p.rect(36, 222, 523, 153, sage)
    p.mark(55, 244, "Bran   /   maza", teal)
    p.mark(296, 244, "Ogro   /   CD 7", teal, "c")
    p.mark(539, 244, "Mara", rust, "r")
    for x, k, v in ((78, 8, 6), (141, 6, 4), (204, 8, 2)):
        p.die(x, 287, v, k, 22, teal)
    for x in (109, 172):
        p.txt(x, 292, "+", 16, "h", teal, "c")
    p.rule(241, 261, 241, 316, teal, 0.5)
    p.txt(297, 293, "12", 24, "h", pine, "c")
    p.txt(344, 291, "/ 14", 15, "h", grey, "r")
    p.rule(365, 287, 469, col=rust, grosor=1, dash=[3, 3])
    p.pol([(359, 287), (368, 282), (368, 292)], rust)
    p.die(504, 287, 2, 6, 23, rust)
    p.txt(140, 337, "Dos acciones y un d8", 11.75, "b", teal, "c")
    p.txt(297, 337, "Le queda un bloque", 11.75, "b", teal, "c")
    p.txt(482, 337, "¿Lo presto?", 11.75, "b", rust, "c")
    p.txt(
        55,
        361,
        "El ogro empezó el golpe con dos bloques de Vida. Ya había gastado su acción.",
        10.9,
        "s",
        grey,
    )
    p.para(
        36,
        407,
        520,
        "Si Mara entrega el 2, el ogro cae. Si lo guarda, puede accionar el torno que abre la reja y salvar a Lía. Quien lleva a Mara debe decidirlo. Ahí buscaría la identidad del juego.",
        12.7,
        "r",
        ink,
        18.3,
        462,
    )
    p.mini(
        36,
        499,
        245,
        "Conservaría",
        "Las casillas cuadradas, los turnos, los dados de rol visibles y la defensa en el momento del peligro. Diez salas, una tienda donde preparar la clase a tu manera y algo que te llevas al volver.",
        598,
        color=teal,
    )
    p.mini(
        312,
        499,
        247,
        "Pondría a prueba",
        "Si una ayuda cambia dónde te colocas. Si el máster disfruta al anunciar el peligro. Y si vuelves a elegir la misma clase cuando sabes que puedes jugarla de otra manera.",
        598,
        color=rust,
    )
    p.call(
        36,
        619,
        523,
        88,
        "Empezad con la primera de las Hojas de mesa. Dejad a mano la ficha, los dados y el mapa. Repetid la misma tirada y cambiad solo la opción de prestar el 2.",
        12,
        False,
        "Lo primero que haría en vuestra próxima partida",
    )
    p.rule(36, 732, 559, col=tan)
    p.mark(36, 758, "Lee por interés", teal, n=8.5, lim=135)
    for x, n, k in [
        (168, "Diagnóstico", 2),
        (259, "Referentes", 3),
        (347, "Reglas", 4),
        (406, "Pruebas", 6),
        (472, "Expedición", 7),
    ]:
        p.salto(x, 758, n + " " + str(k), str(k), 10.75)
    p.txt(
        36,
        782,
        "Base revisada    /    Documento maestro 0.2.42 con la revisión de defensa del 14 de diciembre.",
        10.4,
        "s",
        grey,
    )


def diagnostico(p):
    p.start(
        "Experiencia del grupo",
        "¿Dónde se fue la hora y media?",
        "Primera prueba con goblins y ogros. La estimación de Arcana incluye la explicación y el Canvas 2D.",
    )
    p.lab(36, 148, "Una crítica concreta en una partida que gustó", 523)
    p.para(
        36,
        172,
        522,
        "Entre 90 y 120 minutos para aprender a jugar, entrar en la ficha, buscar la tirada libre, mirar el inspector, seguir la ronda y resolver el encuentro. No conocemos el reparto de ese tiempo. Reducir el tamaño del combate a ciegas puede quitar justo la parte que querían jugar.",
        12,
        "s",
        ink,
        15,
        222,
    )
    p.rule(36, 240, 559, col=tan)
    p.mini(
        36,
        271,
        244,
        "Buscar el control",
        "Ejemplo. Una persona quiere parar con el 2 y no encuentra su ficha. Repetid la misma jugada con una hoja y dados sobre ella. Si se resuelve, la primera mejora está en qué se ve y qué se puede tocar.",
        369,
    )
    p.mini(
        312,
        271,
        247,
        "Entender el resultado",
        "Ejemplo. Con 12 frente a 7, alguien duda de cuánta Vida quitar. Observad si vuelve a aparecer la duda en la siguiente ronda. Si persiste sobre papel, empieza a valer la pena comparar cálculos distintos.",
        369,
        color=rust,
    )
    p.lab(36, 401, "Tres tensiones que sí se pueden comprobar", 522)
    for i, (titulo, t) in enumerate(
        (
            (
                "La primera mano",
                "Si la misma mano decide iniciativa y defensa, actuar después del arquero ya selecciona tiradas bajas. Entre los disparos que harían daño, en un 20 % no basta un dado para evitarlo. Con mano separada sería un 10,42 %.",
            ),
            (
                "La segunda tirada",
                "Una maza d8 da todo su perfil en cada ataque. Frente a CD 7, gastar 6 y 4 por separado causa 1,875 bloques de media frente a 1,625 juntos, sin defensa ni límite de Vida. El remate concreto puede favorecer juntarlos.",
            ),
            (
                "La carrera",
                "Con los dos pasos gratuitos y una carrera por el valor de un dado, Bran puede recorrer seis casillas o más en el 85,94 % de sus manos. Si la sala mide ocho de ancho, el primer movimiento puede decidirla.",
            ),
        )
    ):
        y = 426 + i * 91
        p.icon(51, y + 12, 12, i + 1, teal)
        p.txt(74, y + 16, titulo, 11.7, "b", teal, limit=110)
        p.para(192, y + 13, 366, t, 11.5, "s", ink, 14.4, y + 73)
        if i < 2:
            p.rule(36, y + 80, 559, col=line)
    p.call(
        36,
        702,
        523,
        78,
        "Bran tiene CD 7 y tira d8, d6 y d4. El arquero usa 3 + d8 e iniciativa 8. Son casos del maestro, §§4, 5, 7, 9 y 11, sin efectos adicionales. Cada cifra se puede reproducir en el estudio.",
        11.1,
        True,
    )


def referentes(p):
    p.start(
        "Investigación   /   Siete contrastes",
        "Qué tomaría prestado",
        "Los enlaces subrayados llevan a reglamentos, notas de diseño y entrevistas. La propuesta es experimental.",
    )
    u = fuentes()
    for i, (tag, t, urls) in enumerate(
        (
            (
                "El gesto ya existe",
                "Ya hay juegos que colocan dados en enemigos o permiten sumarlos a distancia. Buscaría la diferencia en quién conserva la última palabra sobre un dado y lo que pierde al darlo.",
                [("Dice Conquest", "wizkids.com"), ("Set a Watch · reglas", "SetaWatchRules")],
            ),
            (
                "Avisar a tiempo",
                "Revelar que el ogro perseguirá a Mara permite planear. Anunciar una fila que arderá deja otro problema. Elegir un peligro fijo o móvil cambia qué significa apartarse.",
                [
                    ("Slay the Spire · entrevista", "arstechnica"),
                    ("Into the Breach · entrevista", "-into-the-breach-i-"),
                ],
            ),
            (
                "Compartir la mesa",
                "Probaría una escena común y un puesto propio. Elegir el orden de los turnos permite abrir el paso y coordinarse. Solo el dueño mueve su dado. La cámara no decide de quién es el turno.",
                [
                    ("Sunderfolk", "nintendo.com"),
                    ("Slay the Spire 2 · cooperativo", "early-access-launch"),
                ],
            ),
            (
                "Construir a voluntad",
                "Mantendría todo el catálogo, con sugerencias según lo que quieras hacer. Cada persona elige. Probaría que un aliado pueda aportar una moneda sin decidir la compra.",
                [
                    ("League of Legends · tienda", "preseason-item-shop"),
                    ("Slay the Spire de mesa", "STS_KS_Rulebook.pdf#page=9"),
                ],
            ),
            (
                "Volver con la clase",
                "La primera victoria podría dar más Vida. Para que las siguientes aún interesen, la misma clase debe poder cambiar su manera de jugar al elegir otro equipo.",
                [("Hades · progreso", "hell-update-patch-notes"), ("Fabula Ultima", "need.games")],
            ),
            (
                "Dar juego al máster",
                "Se pueden agrupar los ataques o la Vida de varios esbirros. Ante una idea inesperada del grupo, el máster puede aclarar qué se gana y qué se arriesga antes de tirar.",
                [
                    ("13th Age · criaturas", "monster-rules"),
                    ("MCDM · grupos", "mcdmproductions"),
                    ("Blades in the Dark", "action-roll"),
                ],
            ),
            (
                "Cuidar la autonomía",
                "Si la persona veterana dicta todas las jugadas, probad que quien recibe el aviso hable primero. Si hay pantalla, usadla para evitar trabajo repetido y poder recuperar una partida.",
                [
                    ("Matt Leacock", "multiplicities"),
                    ("J. A. Miller", "escholarship"),
                    ("Diseño híbrido · DiGRA", "digra.org"),
                ],
            ),
        )
    ):
        y = 146 + i * 92
        p.txt(36, y + 5, tag, 13.55, "h", teal, limit=235)
        p.para(36, y + 24, 523, t, 11.65, "s", ink, 14.4, y + 53)
        x = 36
        for txt, d in urls:
            x += p.ref(x, y + 64, txt, u(d), 10.45, brass) + 23
        if x > 584:
            p.alerts.append(("refs", y, x))
        if i < 6:
            p.rule(36, y + 77, 559, col=line)


def opciones(p):
    p.start(
        "Prototipos   /   Cuatro caminos",
        "¿Qué significa sacar un cuatro?",
        "Cambia una cosa cada vez. Si se pierde un gesto que gusta, identifica cuál antes de dar marcha atrás.",
    )
    p.call(
        36,
        136,
        523,
        86,
        "Antes de elegir, separaría dos decisiones. La primera es cómo se convierte una tirada en daño. La segunda es si alguien más puede intervenir cuando ve el resultado.",
        12.45,
    )
    casos = [
        (
            "A",
            "Presión del maestro",
            "CD 7. Bran paga 6 y 4 y la maza da 2. La Presión 12 quita un bloque. Si el enemigo ya gastó su acción, probad después que Mara cierre el siguiente múltiplo con otro 2.",
            "Conserva las armas y la defensa. Puede costar ver de un vistazo qué pago evita la siguiente herida.",
        ),
        (
            "B",
            "Caras y parejas",
            "Cifra 6. El 6 hiere. El 4 de la tirada de arma se queda corto. El 2 de Mara puede formar pareja con él. Cada dado se usa una vez. Tres caras pequeñas no forman una pareja.",
            "Las piezas enseñan la solución. Un 12 natural hiere una vez, igual que un 6. Se pierde parte del impacto de los máximos.",
        ),
        (
            "C",
            "Vida en puntos",
            "Al ogro le quedan 12 puntos. Un 6 y un 4 le dejan dos. Un ataque posterior de 2 basta. En una segunda prueba, comparad dos impactos de 7 y 5 con los múltiplos de 6.",
            "Todo punto cuenta entre golpes. Hay más cifras que borrar y escribir, sobre todo con cinco criaturas.",
        ),
        (
            "D",
            "Resolver la sala",
            "Dos tablas van a caer. Gastad dados para sujetarlas, abrir la reja y escoltar a Lía. Se gana llegando a tiempo al barco. No hay que medir la Vida del ogro.",
            "El problema tiene una solución espacial. Si el grupo echa de menos asestar el golpe final, lo usaría en un rescate puntual.",
        ),
    ]
    for j, (k, tag, t, peso) in enumerate(casos):
        y = 251 + j * 112
        p.icon(51, y, 12, k, rust if j == 1 else teal)
        p.txt(75, y + 5, tag, 14.6, "h", teal, limit=261)
        p.para(75, y + 24, 268, t, 11.15, "s", ink, 13.45, y + 93)
        p.rule(363, y - 3, 363, y + 82, tan)
        p.para(379, y + 5, 178, peso, 11.04, "s", grey, 13.4, y + 90)
        if j < 3:
            p.rule(36, y + 94, 559, col=line)
    p.call(
        36,
        700,
        523,
        81,
        "La prueba larga usa B para descubrir sus fallos. La primera modificación que llevaría a vuestro juego es más pequeña. Probad la ayuda de A durante una sola escena y volved a jugar sin ella.",
        11.65,
        True,
    )


def rematar(p):
    p.start(
        "Maestro   /   Un golpe",
        "Cuándo dejaría ayudar a Mara",
        "CD 7 y dos bloques de Vida. Bran gasta las dos caras más altas de su mano. Maza d8. Mara ya tiene un 2.",
    )
    p.lab(36, 150, "Si el ogro ya ha gastado su acción", 522)
    p.para(
        36,
        173,
        520,
        "Hay 1.536 combinaciones de los tres dados de Bran y la maza. De ellas, 708 alcanzan 14. Otras 330 dan 12 o 13. En estas últimas el 2 que tiene Mara puede cambiar el desenlace.",
        11.85,
        "s",
        ink,
        15,
        212,
    )
    p.mark(36, 237, "Frecuencia de remate entre todas las combinaciones", teal, n=8.65)
    a = 170
    w = 299
    for j, (nombre, n) in enumerate((("Bran solo", 708), ("Si Mara quiere", 1038))):
        y = 256 + j * 39
        p.txt(36, y + 15, nombre, 12.5, "b", teal)
        p.rect(a, y, w, 21, tint)
        p.rect(a, y, w * 708 / 1536, 21, teal)
        if j:
            p.rect(a + w * 708 / 1536, y, w * 330 / 1536, 21, rust)
        p.txt(557, y + 16, pct(n / 1536), 13.1, "h", rust if j else pine, "r")
    p.txt(a, 334, "0 %", 9.6, "s", grey)
    p.txt(a + w * 0.5, 334, "50 %", 9.6, "s", grey, "c")
    p.txt(a + w, 334, "100 %", 9.6, "s", grey, "r")
    p.para(
        36,
        363,
        520,
        "La franja cobriza supone que Mara ya tiene un 2. Si conserva 3d6 al azar y el ogro solo gasta su acción si va antes que Bran, coinciden oportunidad y cara 2 en el 1,07 % de las aperturas. Con cualquier cara suficiente, 7,68 %. Ambos héroes llegan y ven al rival.",
        11.55,
        "s",
        grey,
        14.4,
        403,
    )
    p.rule(36, 421, 559, col=tan)
    p.lab(36, 451, "Si al ogro le queda su acción", 522, rust)
    p.para(
        36,
        473,
        521,
        "Puede defenderse con 2d8. En esta comparación, el máster lo hace cuando ve un golpe letal. Cuando anticipa el 2, incluso la amenaza de recibirlo puede hacerle gastar la acción.",
        11.7,
        "s",
        ink,
        14.6,
        509,
    )
    rows = [
        ("Qué cree el máster", "Ogro cae", "Se cubre", "Mara paga"),
        ("No se permite ayuda", "2,14 %", "46,09 %", "0 %"),
        ("Hay ayuda y solo mira a Bran", "27,42 %", "46,09 %", "25,28 %"),
        ("Hay ayuda y prevé el 2", "5,94 %", "67,58 %", "3,79 %"),
    ]
    y = 523
    for i, r in enumerate(rows):
        y = p.row(y, r, [231, 97, 96, 99], ht=24.2, fsize=11.4, head=not i, mark=1, tintrow=i == 3)
    p.para(
        36,
        643,
        522,
        "Una sola tirada, 98.304 ramas por pauta de defensa. Sin modificadores ni efectos tras el daño. Los números dependen de la conducta supuesta. El excedente puede afectar a Bran.",
        10.95,
        "s",
        grey,
        13.2,
        678,
    )
    p.call(
        36,
        696,
        523,
        86,
        "Si el rival ya había gastado su acción al empezar el golpe y no podía defenderse, un aliado en alcance y con visión puede pagar un dado libre para cerrar el siguiente bloque. Solo si hay resto. Una vez por turno del atacante, sin otra tirada.",
        11.35,
        False,
        "Regla para la primera prueba de A",
    )


def sim(p):
    p.start(
        "Prototipo B   /   Una sala",
        "Ayudar siempre también tiene un precio",
        "Dos héroes, un ogro y dos especialistas en un muelle de ocho por seis. Cuatro rondas para despejarlo.",
    )
    mc = datos("resultados")
    d = {(int(f["n"]), f["politica"]): f for f in mc}
    p.para(
        36,
        151,
        522,
        "He repetido las mismas 2.000 secuencias de dados con tres maneras programadas de ofrecer ayuda. Una pauta nunca ofrece. Otra solo remata y conserva el último dado de quien no ha actuado. La tercera presta siempre que suma una herida útil.",
        11.9,
        "s",
        ink,
        15.2,
        194,
    )
    p.mark(36, 218, "Porcentaje de encuentros simulados   /   Dos héroes", n=8.55)
    p.rect(37, 234, 10, 10, teal)
    p.txt(54, 243, "Despejan a tiempo", 11.1, "b", pine)
    p.rect(197, 234, 10, 10, rust)
    p.txt(214, 243, "Cae algún héroe", 11.1, "b", rust)
    p.txt(553, 243, "Ambos resultados pueden coincidir.", 10.6, "s", grey, "r")
    for i, (tag, pol) in enumerate(
        (("Nunca", "sin"), ("Si remata", "base"), ("Siempre que sirve", "siempre"))
    ):
        y = 265 + i * 55
        p.txt(36, y + 19, tag, 11.9, "b", teal)
        for q, (k, c) in enumerate((("termina", teal), ("cayo_alguien", rust))):
            a = float(d[2, pol][k])
            p.rect(172, y + q * 18, 309, 12.5, tint)
            p.rect(172, y + q * 18, 309 * a, 12.5, c)
            p.txt(555, y + 10.3 + q * 18, pct(a), 11.35, "b", c, "r")
    for xx, t in ((172, "0 %"), (326.5, "50 %"), (481, "100 %")):
        p.txt(xx, 424, t, 9.3, "s", grey, "c")
    p.rule(36, 442, 558, col=tan)
    p.mini(
        36,
        470,
        246,
        "La mesa de cuatro",
        "Se despeja el 99,35 % con ayuda de remate y el 95,35 % sin ella. Este primer encuentro enseña. No lo daría por equilibrado para cuatro. Probaría el rescate antes de subir la Vida.",
        558,
    )
    p.mini(
        312,
        470,
        246,
        "¿Y si lo hicieras tú?",
        "En otro lote de dos, un dado propio añadido tras tirar da 84,20 % de despeje. La ayuda de otra persona, 82,40 %. Si el grupo solo quiere acertar, hay una solución más sencilla.",
        558,
        color=rust,
    )
    p.lab(36, 594, "Qué dejaría decidir a las personas", 522)
    p.para(
        36,
        615,
        522,
        "Preguntaría a Mara si recuerda la vez que guardó un dado y por qué. Si ninguna mano cambia de plan y nunca importa dónde se coloca el aliado, probaría la corrección propia. Que baje o suba la dificultad no decide cuál da mejor conversación.",
        11.8,
        "s",
        ink,
        14.8,
        666,
    )
    p.call(
        36,
        691,
        523,
        91,
        "322.000 trayectorias sobre 20.000 secuencias base en tres experimentos. Sin clases, tienda ni jugadores humanos en esas simulaciones. Solo se muestra una parte. El orden, las prioridades y el mapa cambian los resultados.",
        11.25,
        True,
        "Alcance de las cifras",
    )


def ruta(p):
    p.start(
        "Una expedición   /   Diez salas",
        "El mismo Bárbaro, dos historias",
        "Para saber si hay ganas de repetir, devolvería a Bran a la primera tienda con una ruta distinta.",
    )
    for i, nom in enumerate(
        (
            "Muelle",
            "Trato",
            "Tienda",
            "Choque",
            "Desvío",
            "Tienda",
            "Rescate",
            "Trato",
            "Tienda",
            "Jefe",
        )
    ):
        x = 60 + i * 52.8
        cl = brass if nom == "Tienda" else rust if nom in ("Desvío", "Jefe") else teal
        if i < 9:
            p.rule(x + 13, 157, x + 40, col=tan, grosor=1.1)
        p.icon(x, 157, 13, str(i + 1), cl)
        p.txt(x, 186, nom, 10.15, "b", cl, "c", limit=51)
    p.para(
        36,
        218,
        522,
        "Cuatro encuentros, dos tratos, tres tiendas con descanso y un desvío que permite desafiar a un dragón en la sala 5. Se puede cerrar la sesión en la tienda 6. El jefe de la 10 siempre permite un desenlace que depende de a quién ayudasteis.",
        11.85,
        "s",
        ink,
        15,
        263,
    )
    p.rule(36, 280, 559, col=tan)
    farol(p, 53, 312, 17)
    torno(p, 329, 312, 17)
    p.lab(84, 317, "Salmuera", 186, n=16)
    p.lab(361, 317, "Remache", 182, rust, 16)
    p.para(
        36,
        355,
        244,
        "Un muerto se recompone junto a los faroles. Con la Sal puedes impedírselo si te acercas. Otra persona puede distraerlo o apagar la luz. Una urna y el nombre de una mujer cambian el final.",
        11.65,
        "s",
        ink,
        14.4,
        435,
    )
    p.para(
        312,
        355,
        247,
        "Dos enemigos tapan el paso del puente. Gastar la llave abre un paso lateral para salvar a la hermana del aprendiz. Conservarla libera una de las cadenas de la jefa antes del combate.",
        11.65,
        "s",
        ink,
        14.4,
        435,
    )
    p.lab(36, 470, "Elige la primera pieza y decide si vuelves a por la segunda", 522)
    p.para(
        36,
        491,
        521,
        "Llegas con 4 de oro en la sala 3. Compras la primera joya entre doce. En la sala 6 puedes añadir otra por 4 o una armadura por 3 si no necesitaste ese dinero para descansar.",
        11.75,
        "s",
        ink,
        14.6,
        538,
    )
    for i, (tag, t) in enumerate(
        (
            (
                "Curación",
                "Colmillo y luego Crisol. Un d12 alto puede formar una pareja que cura.",
            ),
            ("Espinas", "Rosa y luego Peto. Ajusta un 7 a 6 al parar para devolver daño."),
            (
                "Protección",
                "Campana y luego Juramento. Atrae un ataque y ayuda al amigo al que cubres.",
            ),
            ("Fuego", "Ascua y luego Crisol. Cierra una pareja y alcanza a dos rivales juntos."),
        )
    ):
        y = 566 + 26 * i
        p.txt(36, y, tag, 11.8, "b", teal, limit=94)
        p.txt(137, y, t, 11.05, "s", ink, limit=422)
        if i < 3:
            p.rule(36, y + 8, 559, col=line)
    p.call(
        36,
        679,
        523,
        104,
        "Probaría primero dos victorias con la misma clase. La primera da un punto de Vida máxima e inicial para la próxima salida. La segunda añade una moneda inicial. El equipo se reinicia. Preguntaría si quieren volver antes de contarles el premio.",
        11.55,
        False,
        "Entre expediciones",
    )


def protocolo(p):
    p.start(
        "Prueba con el grupo",
        "La próxima vez que quedéis",
        "Para esta prueba bastan dos personas, dados de rol, lápiz, las Hojas de mesa y el mapa.",
    )
    p.lab(36, 149, "Reservaría veinte minutos para decidir qué merece otra tarde", 523, n=14.75)
    for i, (tiempo, tag, t) in enumerate(
        (
            (
                "0–5",
                "El disparo",
                "Usad la primera hoja. Bran recibe 8 y tiene CD 7. Dejad que decida con qué se defiende. Después resolved el golpe de Bran al ogro, con las caras impresas.",
            ),
            (
                "5–10",
                "El dos de Mara",
                "Repetid el golpe y añadid solo la ayuda. Quien lleva a Bran no toca el dado de Mara. ¿Quién propone la primera idea y quién decide al final?",
            ),
            (
                "10–15",
                "La pasarela",
                "Probad la página 1 del cuaderno. En lugar de sumar todo, juntad las dos caras cortas. Cambiad el 4 por un 3 y luego por un 6. Mirad qué hace Mara.",
            ),
            (
                "15–20",
                "Sin votación",
                "Que cada persona conteste por separado qué querría repetir. Ofreced seguir con el muelle o terminar. Incluid la voz de quien dirige.",
            ),
        )
    ):
        y = 182 + i * 81
        p.mark(36, y, tiempo + " MIN", rust, n=8.6)
        p.txt(36, y + 23, tag, 12.25, "h", teal, limit=105)
        p.para(156, y + 1, 402, t, 11.75, "s", ink, 14.9, y + 49)
        if i < 3:
            p.rule(36, y + 56, 559, col=line)
    p.rule(36, 482, 559, col=tan)
    p.lab(36, 512, "La misma situación, tres soportes", 522)
    for i, (tag, t) in enumerate(
        (
            (
                "Papel",
                "Dados delante de cada persona, posiciones en casillas y Vida a lápiz. El dado del máster anuncia el peligro sin tirarse.",
            ),
            (
                "Mixto",
                "Mapa, terreno y visibilidad en pantalla. El resto sigue en las manos. Al volver al mapa se comunican cambios, sin copiar las caras.",
            ),
            (
                "Digital",
                "Una escena compartida y un puesto propio. Antes de programarlo, ensayad el gesto con un mapa compartido y las hojas rellenables.",
            ),
        )
    ):
        y = 539 + i * 45
        p.txt(36, y, tag, 12.5, "b", teal)
        p.para(127, y, 430, t, 11.45, "s", ink, 14.2, y + 30)
    p.call(
        36,
        678,
        523,
        80,
        "Si el flujo mejora con los datos juntos, conservad ese descubrimiento para cualquier reglamento. Si además preguntan por qué ya no pueden prestarse el dado al volver a las reglas actuales, ahí tenéis una razón para cambiarlo.",
        11.55,
        True,
    )
    p.txt(
        36,
        781,
        "Cuaderno    /    Muelle 2–4    ·    Puesto 5    ·    Tienda 7–8    ·    Rutas 9–13    ·    Ayuda 20    ·    Reto de dados 21–22",
        10.35,
        "b",
        grey,
        limit=522,
    )


if __name__ == "__main__":
    p = Estudio(
        "Velada-Estudio-de-jugabilidad", "Velada  /  ¿Me dejas tu dos?   •   Estudio de jugabilidad"
    )
    for pagina in (primera, diagnostico, referentes, opciones, rematar, sim, ruta, protocolo):
        pagina(p)
    p.done()
