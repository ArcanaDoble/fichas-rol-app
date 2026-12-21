from tipos import brass, grey, ink, line, red, rust, tan, teal


def puesto(p, campos=False, subtitulo=None):
    p.start(
        "Una copia por héroe",
        "Tu puesto en la mesa",
        subtitulo
        or (
            "Usa la hoja en papel o escribe en los campos. Anota las caras solo si necesitas parar o jugar a distancia."
            if campos
            else "Prueba a jugar sin levantar la vista de esta hoja y del mapa. La Vida y el oro se pueden anotar a lápiz."
        ),
    )
    for x, w, txt in [
        (36, 145, "Nombre"),
        (199, 131, "Clase"),
        (348, 129, "Oficio"),
        (493, 66, "Nivel"),
    ]:
        p.mark(x, 151, txt)
        p.rule(x, 178, x + w, col=grey)
    p.mark(36, 209, "Vida")
    if campos:
        p.rule(83, 215, 129, col=grey)
        p.txt(140, 209, "/", 12, "s", grey)
        p.rule(152, 215, 198, col=grey)
        p.mark(237, 209, "Ronda")
        p.rule(295, 215, 342, col=grey)
    else:
        for j in range(7):
            x = 104 + 35 * j
            p.circle(x, 204, 13, None, rust if j < 6 else grey, 0.78)
            p.txt(x, 207.5, str(j + 1), 10, "b", rust if j < 6 else grey, "c")
    p.mark(362, 209, "Oro")
    p.rule(391, 215, 449, col=grey)
    p.mark(465, 209, "Puesto")
    p.rule(516, 215, 559, col=grey)
    p.rule(36, 238, 559, col=tan)
    p.mark(36, 263, "Acción   /   tira los tres", teal)
    p.mark(311, 263, "Golpe", rust)
    p.mark(442, 263, "Peligro", red)
    for x, k in [(70, 6), (160, 8), (250, 10), (332, 12)]:
        col = teal if k < 12 else rust
        p.circle(x, 310, 31, None, col, 0.75)
        p.txt(x, 303 if campos else 314, "d" + str(k), 12.5, "b", grey, "c")
    p.rect(403, 278, 155, 64, None, rust, 0.72)
    if campos:
        p.txt(480, 295, "Avisos del máster", 10.9, "i", grey, "c")
    else:
        p.para(
            410,
            303,
            140,
            "Aquí van los avisos del máster. No los tires.",
            10.9,
            "i",
            grey,
            13.8,
            334,
            "c",
        )
    p.rect(36, 362, 523, 78, None, teal, 0.85)
    p.mark(50, 381, "Gastados", teal)
    p.para(
        50,
        400,
        202,
        "Deja aquí el d12 al terminar el turno. Los dados libres aún pueden ayudar o parar.",
        10.5,
        "s",
        grey,
        13.35,
        430,
    )
    p.rule(268, 371, 268, 431, col=line, dash=[3, 3])
    p.mini(36, 470, 244, "En mano", "Alcance y rasgo", 509, color=teal)
    p.mini(312, 470, 247, "En la funda", "Paga una Acción para intercambiar.", 511, color=brass)
    for x in (36, 312):
        p.rule(x, 523, x + 246, col=grey)
        p.rule(x, 549, x + 246)
    for i, nom in enumerate(("Alhaja I", "Alhaja II", "Armadura")):
        x = 36 + i * 179
        p.mark(x, 575, nom)
        p.rule(x, 603, x + 164, col=grey)
        p.rule(x, 629, x + 164)
    p.mark(36, 658, "Cinturón", teal)
    p.txt(559, 658, "Un consumible por hueco. Empiezas con una poción.", 10.7, "s", grey, "r")
    for i in range(3):
        x = 36 + i * 179
        p.rect(x, 669, 164, 45, None, brass, 0.58)
        p.txt(x + 9, 685, str(i + 1), 9, "b", brass)
    p.call(
        36,
        733,
        523,
        51,
        "Recuerda la cara baja. Tu 2 puede completar un 4 ajeno contra 6, cambiar de equipo, abrir el paso o pagar la poción.",
        11,
    )


def classes(p, pagina=5):
    p.start(
        "Expedición   /   Personajes",
        "Una clase, un gesto",
        "Después del muelle de aprendizaje, empezad una expedición nueva. Usad las mismas reglas de ronda.",
    )
    p.lab(36, 150, "Cómo empiezas", 523)
    p.para(
        36,
        172,
        522,
        f"En la hoja de la página {pagina} escribe nombre, un oficio que conozcas y una clase. Nivel 1, Vida 6, oro 0 y una poción. Elige dos conjuntos distintos de abajo. Lleva uno en la mano. Tu herramienta de ataque sigue siendo el d12. El juego admite clases repetidas.",
        11.65,
        "s",
        ink,
        14.4,
        214,
    )
    p.mini(
        36,
        249,
        245,
        "Bárbaro   /   Furia",
        "Antes de lanzar el d12, pon también el d4 junto al enemigo y tira ambos. Es opcional. El d4 cuenta como otro dado propio. Si muestra un 1, pierdes 1 de Vida tras el daño y antes de curarte. Puedes caer.",
        343,
        color=rust,
    )
    p.mini(
        312,
        249,
        247,
        "Pícara   /   Paso fugaz",
        "Terminado tu golpe puedes moverte una casilla gratis, incluso si fallaste. Hazlo antes de la retirada de pago. Así puedes alcanzar el torno o colocarte para ayudar a quien actúe después.",
        344,
    )
    p.mini(
        36,
        379,
        245,
        "Guerrero   /   Interponerse",
        "Puedes parar por un aliado adyacente con tus propios dados. Si paras para ti o para otro con una sola cara superior a la cifra, puedes moverte un paso tras resolver ese aviso.",
        470,
    )
    p.mini(
        312,
        379,
        247,
        "Maga   /   Barrera",
        "En tu turno, gasta un dado y déjalo en una casilla vacía visible a 3 pasos o menos. Bloquea paso y visión hasta acabar la ronda, como un pilar. Una vez por turno. Nunca sobre un objetivo o una salida.",
        470,
    )
    p.rule(36, 486, 559, col=tan)
    p.lab(36, 513, "Tus dos conjuntos", 522)
    for y, tag, txt in [
        (
            537,
            "Hacha y escudo",
            "Alcance 1. Para detener un ataque que procede de una casilla adyacente, puedes usar un único dado que se quede a un punto. Es una parada sin pareja y no es exacta.",
        ),
        (
            591,
            "Arco",
            "Alcance de 2 a 4. Puedes prestar el último dado a un aliado desde lejos. No puedes atacar ni ayudar contra una figura adyacente con el arco.",
        ),
        (
            646,
            "Mandoble",
            "Alcance 1. Invierte al menos dos dados de Acción para tu golpe. Si dos caras cortas propias suman exactamente la cifra y forman pareja, causa 1 herida extra. Solo una vez por golpe.",
        ),
    ]:
        p.txt(36, y, tag, 12.4, "b", teal, limit=110)
        p.para(158, y, 401, txt, 11.4, "s", ink, 13.7, y + 42)
    p.call(
        36,
        706,
        523,
        78,
        "En tu turno puedes emplear un dado de cualquier valor para cambiar de conjunto. Al prestar ayuda basta con alcanzar al enemigo con el conjunto activo. El mandoble no exige dos dados para ayudar.",
        11.4,
        True,
    )


JEWELS = [
    (
        "Colmillo rojo",
        "Si tu pareja propia hiere a un rival que empezó el golpe con 2 o más de Vida, recupera 1 al final. No funciona si has caído.",
    ),
    (
        "Crisol de vidrio",
        "Si el d12 alcanza la cifra, puedes bajarlo a un punto por debajo antes de agrupar. Así puede formar pareja con un dado suelto.",
    ),
    (
        "Rosa de hierro",
        "Si paras con el valor exacto a un atacante adyacente a ti, ese atacante pierde 1 de Vida. Vale una cara o una pareja.",
    ),
    (
        "Campana de duelo",
        "Tras el reparto, atrae un aviso ajeno de un rival adyacente. Una vez por ronda y aviso. Excluye jefes y áreas.",
    ),
    (
        "Ascua hendida",
        "Si una pareja propia hiere, elige otro enemigo junto al primero. Pierde 1 de Vida por fuego. Ese daño no se propaga.",
    ),
    (
        "Sal de vigilia",
        "Los enemigos a dos casillas o menos de ti no pueden recuperar Vida mientras estés en pie. También funciona contra jefes.",
    ),
    (
        "Salmo del alba",
        "Si tu d12 muestra 1 o 2, puedes girarlo a la cifra del rival antes de agrupar. Contra un muerto también vale el 3.",
    ),
    (
        "Juramento de hilo",
        "Si ayudas con tu último dado, déjalo sobre uno de tus avisos. Reduce en 2 la pérdida de ese aviso, hasta cero. El dado ya está gastado.",
    ),
    (
        "Paso de liebre",
        "Puedes dar un paso justo antes de ayudar si así llegas a alcance y completas el golpe. El paso te obliga a prestar el dado.",
    ),
    (
        "Aguja de nácar",
        "Al ayudar, puedes hacer que tu 1 o tu 2 valga 4. No modifica una defensa ni un golpe que hayas iniciado tú.",
    ),
    (
        "Hilo de luto",
        "Cuando tu golpe derribe al rival, incluso con ayuda, tú o un aliado visible podéis mover hasta dos casillas. La persona que se mueve elige el camino.",
    ),
    (
        "Runa de escarcha",
        "Al parar con una sola cara superior a la cifra, puedes desplazar una casilla al atacante. No afecta al dragón ni a los jefes.",
    ),
]


def joyas(p):
    p.start(
        "La Forja   /   Alhajas",
        "Elige por lo que quieres hacer",
        "Cuestan 4 de oro cada una. Puedes llevar dos distintas. La tienda siempre ofrece las doce.",
    )
    p.call(
        36,
        133,
        523,
        53,
        "Para curarte, empieza por el Colmillo. Para atraer ataques, prueba la Rosa y la Campana. Para luchar entre muertos, decide entre el Salmo y la Sal.",
        11,
    )
    for i, (tag, t) in enumerate(JEWELS):
        x = 36 + (i // 6) * 273
        y = 211 + (i % 6) * 84
        p.icon(x + 10, y - 4, 9.3, i + 1, teal if i < 6 else rust)
        p.lab(x + 26, y, tag, 218, teal if i < 6 else rust, 13.2)
        p.para(x, y + 17, 249, t, 11.05, "s", ink, 13.0, y + 57)
        if i % 6 != 5:
            p.rule(x, y + 66, x + 249, col=line, grosor=0.4)
    p.rule(36, 706, 559, col=tan)
    p.para(
        36,
        726,
        522,
        "En cada golpe, primero modifica el d12 con una sola alhaja y luego forma las parejas. Una pareja propia usa dos dados tuyos. La ayuda añade como máximo una herida y no activa ventajas de pareja. Aplica cada ventaja una vez por golpe o aviso. El daño de una ventaja no dispara otra.",
        11.55,
        "s",
        ink,
        14,
        776,
    )


def shop(p):
    p.start(
        "La Forja   /   Tienda y descanso",
        "La segunda arma en prenda",
        "El campamento ocupa las salas 3, 6 y 9. Todo el catálogo está a la venta en cada visita.",
    )
    p.lab(36, 150, "Al entrar", 515)
    p.para(
        36,
        172,
        522,
        "Recupera 1 de Vida gratis. Si aún estás herido puedes pagar 3 de oro por recuperar toda la Vida. Cada cual decide con su oro. Reparte o intercambia objetos de común acuerdo aquí. Nadie puede equiparse dos veces la misma alhaja. Dejad allí lo que sobre, sin cobrar.",
        11.6,
        "s",
        ink,
        14.4,
        219,
    )
    p.call(
        36,
        235,
        523,
        106,
        "Paga 1 y deja tu segundo conjunto al tendero para probar una alhaja. Así, con 4 también puedes descansar por 3. En la sala 6 recupera la funda y paga los otros 3 por la joya o devuélvela. Hasta entonces no puedes cambiar ni ceder esas piezas. Una vez por héroe.",
        11.2,
        True,
        "Solo en la sala 3   /   Si quieres probar una alhaja",
    )
    p.lab(36, 370, "Armadura   /   3 de oro", 251)
    p.lab(312, 370, "Cinturón   /   hasta tres", 247)
    for i, (tag, t) in enumerate(
        [
            (
                "Peto estriado",
                "Puedes bajar un punto una cara al parar. Nunca por debajo de 1. Un 7 puede ser un 6 exacto para la Rosa.",
            ),
            (
                "Coraza de hierro",
                "Sin dados de Acción libres, reduce en 1 la pérdida de un aviso de 3 o más que no hayas parado.",
            ),
            (
                "Capa de juncos",
                "Reduce en 1 la pérdida si el ataque viene de tres o más casillas. No se aplica a zonas.",
            ),
            (
                "Botas de camino",
                "Tu movimiento gratis antes de atacar pasa de dos a tres casillas.",
            ),
        ]
    ):
        p.mini(36, 397 + 78 * i, 245, tag, t, 397 + 78 * i + 61, 11.3, 13.2)
    for i, (tag, t) in enumerate(
        [
            (
                "Poción   /   2 de oro",
                "Ponla sobre tu figura y paga un dado. Tira el d4 del frasco. Recupera el resultado en Vida sin rebasar tu máximo.",
            ),
            (
                "Cordel   /   1 de oro",
                "Úsalo en vez de pagar un dado para activar un mecanismo visible a dos casillas o menos.",
            ),
            (
                "Presteza   /   1 de oro",
                "Al pagar por correr antes de golpear, avanza hasta cuatro casillas extra en lugar de dos.",
            ),
            (
                "Cómo se gasta",
                "Cada consumible sirve una vez, en tu turno de combate. Se puede coger del cinturón antes o después del golpe.",
            ),
        ]
    ):
        p.mini(312, 397 + 78 * i, 247, tag, t, 397 + 78 * i + 61, 11.3, 13.2, color=rust)
    p.rule(36, 701, 559, col=tan)
    p.para(
        36,
        724,
        522,
        "Solo una armadura, incluidas las botas. En un ataque sin parada, aplica las reducciones hasta un mínimo de cero. Si se os fue la mano, devolved de palabra y con las piezas el objeto, el dado y la Vida que correspondan. Una corrección no da derecho a repetir una mala tirada.",
        11.6,
        "s",
        ink,
        14.2,
        777,
    )
