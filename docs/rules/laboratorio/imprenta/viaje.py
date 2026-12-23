from tipos import brass, grey, ink, line, rust, tan, teal


def recorrido(p):
    p.start(
        "Una expedición   /   Diez salas",
        "Elige la orilla",
        "La página 1 es una escena aparte. Para jugar diez salas, escoged la ruta de la 10 o de la 11.",
    )
    for i, nom in enumerate(
        (
            "Muelle",
            "Trato",
            "Tienda",
            "Choque",
            "Dragón",
            "Tienda",
            "Rescate",
            "Trato",
            "Tienda",
            "Jefe",
        )
    ):
        x = 60 + i * 52.8
        cl = brass if nom == "Tienda" else rust if nom in ("Dragón", "Jefe") else teal
        if i < 9:
            p.rule(x + 13, 162, x + 40, col=tan, grosor=1.2)
        p.icon(x, 162, 13, str(i + 1), cl)
        p.txt(x, 192, nom, 10, "b", cl, "c", limit=51)
    p.lab(36, 225, "Antes de zarpar", 522)
    p.para(
        36,
        245,
        522,
        "Elegid ruta. En el cementerio los muertos se recomponen. En los puentes el clan gobierna las salidas. Preparad personajes con las páginas 5 y 6. El máster usa el diario de la 14. Usad el mapa de la 3 o la cuadrícula de la 16. Las páginas 17 y 18 ofrecen terreno alternativo.",
        11.5,
        "s",
        ink,
        14.4,
        291,
    )
    p.mini(
        36,
        322,
        245,
        "Salas 1, 4 y 7   /   Peligro",
        "Usad la página 4 con vuestra clase y vuestros dos conjuntos. Mismo reparto de rivales, cuatro rondas y los pilares de siempre. En la 1 jugad el muelle. En 4 y 7 respetad el límite de cuatro rondas aunque queden objetivos.",
        416,
    )
    p.mini(
        312,
        322,
        246,
        "Salas 2 y 8   /   Escucha",
        "Dile al máster qué intentas y cómo. Si hay peligro, acordad lo que se gana y el coste del fallo. Una tirada de grupo a cargo de quien actúe. Con 6 o más en d12 se logra. Suma d4 si tu oficio ayuda. Evita repetir la misma prueba.",
        416,
    )
    p.mini(
        36,
        446,
        245,
        "Todo mecanismo cuesta un dado",
        "En tu turno gasta cualquier Acción encima o al lado de un mecanismo visible para activarlo, antes o después del golpe. Deja una señal a lápiz. Una puerta ya abierta sigue abierta. Los objetivos se pueden pisar.",
        540,
    )
    p.mini(
        312,
        446,
        246,
        "Caer y volver",
        "Apunta la casilla de un héroe caído. Un aliado puede pagar allí o junto a ella un dado para levantarlo con 1 de Vida. Vuelve allí al empezar la ronda siguiente o a la casilla libre más próxima. Hasta entonces sigue caído. Si caéis todos, termina la expedición.",
        543,
    )
    p.lab(36, 577, "Al salir de la sala", 520)
    p.para(
        36,
        598,
        522,
        "Si alguien sigue en pie, todos avanzan. Quien siga caído vuelve con 1 de Vida. Conservad las heridas, el equipo y las decisiones. Cada héroe cobra 2 de oro al salir de las salas 1, 2, 4, 5, 7 y 8, incluso si se escapó un objetivo. En 3, 6 y 9 visitad la tienda. En 5 elegid el desvío o el dragón. En 10 os espera el jefe.",
        11.6,
        "s",
        ink,
        14.45,
        651,
    )
    p.call(
        36,
        678,
        523,
        106,
        "Al lograr el objetivo de 1, 4 o 7, tirad un d12. Elegid la alhaja de ese número, la anterior o la siguiente. El 12 y el 1 son vecinos. Prestádsela a un solo héroe para la próxima pelea. Antes de empezar, ocupa uno de sus dos huecos, sin repetir alhaja ni retirar una pieza en prenda. Al acabar, vuelve la pieza original.",
        11.1,
        False,
        "Botín opcional   /   Una pieza entre tres para probar",
    )


def ruta(p, clave, titulo, sub, voz, eventos, pista):
    p.start(clave + "   /   diario del máster", titulo, sub)
    p.call(36, 136, 523, 69, voz, 11.1)
    for i, (tag, t) in enumerate(eventos):
        y = 234 + 91 * i
        p.lab(36, y, tag, 522, teal if i not in (2, 4) else rust, 14.4)
        p.para(36, y + 18, 521, t, 11.4, "s", ink, 13.8, y + 62)
        if i < 4:
            p.rule(36, y + 74, 559, col=tan, grosor=0.47)
    p.call(
        36,
        681,
        523,
        103,
        pista,
        11.1,
        True,
        "Hacia la sala 10   /   No reveles el desenlace todavía",
    )


def salmuera(p):
    ruta(
        p,
        "Ruta de los muertos",
        "Las campanas de Salmuera",
        "Alguien ha cobrado el pasaje de los muertos por segunda vez. Ahora está cobrando el de los vivos.",
        "Sala 1. Jugad el muelle. Si salváis a la tripulación, Lía os presta su campana. Anotad «Lía». Usad el terreno del muelle o la página 17 en 4, 7 y 10. En esas tres salas todos los enemigos son muertos.",
        [
            (
                "2    La mujer que no recuerda su nombre",
                "Os pide cruzar. Si la aceptáis, averiguad su nombre antes de que la barca pierda el rumbo. Usad la prueba de oficio. Con éxito, anotad «Inés». Al fallar, quien hizo la prueba pierde 1 de Vida, mínimo 1. Si la dejáis, la barca llega a tiempo y todos curan 1.",
            ),
            (
                "4    Los faroles del osario",
                "Despejad el mapa. Hay un farol en E1. Con tres o cuatro héroes, otro en E6. Son mecanismos. Si queda alguno encendido al cerrar la ronda, el ogro vivo cura 1. Si aún hay enemigos tras cuatro rondas, anotad «Deuda».",
            ),
            (
                "5    El paso bajo el cementerio",
                "Podéis cruzar sin despertar al dragón. Contad qué recuerdo dejaríais escrito en la madera para que os reconozcan al regreso. Uno de vosotros recupera 1 de Vida. Si preferís enfrentaros al dragón, usad la página 12 en su lugar.",
            ),
            (
                "7    La urna de los nombres",
                "Abrid la urna de F3 y volved a B3 con ella antes de que acabe la cuarta ronda. Quien la abra la lleva. Si cae, dejadla allí y recogedla con una Acción. Basta cruzar B3. El rescate termina al entregarla. Anotad «Urna». Si elimináis a todos antes, aún cuenta el tiempo.",
            ),
            (
                "8    El último tañido",
                "El campanero ofrece llamar a un testigo. Aceptad y decid a quién buscáis. Una prueba de oficio da «Testigo». Si falla, el héroe pierde 1 de oro si tiene. Si preferís no llamar, uno de vosotros toma una poción gratis si le queda hueco.",
            ),
        ],
        "En la última tienda, explicad que el Cobrador se alimenta de sus faroles. Dejad elegir entre apagar los faroles en persona, impedir la curación desde cerca o buscar otra manera. Si traen el nombre y la urna, preguntad a Inés a quién echará de menos al otro lado. El final está en la página 13.",
    )


def remache(p):
    ruta(
        p,
        "Ruta de los clanes",
        "El puente del Remache",
        "Los goblins desmontan los puentes ante la crecida. Vuestra gente sigue en la otra orilla.",
        "Sala 1. Jugad el muelle. Si salváis a la tripulación, anotad «Lía». Conoce al clan. En esta ruta los enemigos son de carne y hueso. En 4, 7 y 10 podéis usar la página 18. Conservad los perfiles de la página 4.",
        [
            (
                "2    Un goblin con botas demasiado grandes",
                "El aprendiz robó la llave del cabrestante para buscar a su hermana. Si prometéis ayudarlo, ganad su confianza con una prueba de oficio. Con éxito, anotad «Llave». Si falláis, quien habló pierde 1 de Vida, mínimo 1. Si seguís sin él, cada héroe cura 1.",
            ),
            (
                "4    El hambre del troll",
                "Despejad el mapa. Usad O para el troll. Al final de cada ronda recupera 1 de Vida si queda otro enemigo o si está junto al saco de F2. Retirad el saco como mecanismo. Cuando quede solo mueve 3. Si queda algún enemigo tras cuatro rondas, anotad «Alarma».",
            ),
            (
                "5    Una cuerda a través de la niebla",
                "Podéis cruzar sin despertar al dragón. Decid a quién ata cada cual su cuerda. Uno de vosotros recupera 1 de Vida. Otra posibilidad es plantarle cara al dragón y llevaros su tesoro. En ese caso usad la página 12.",
            ),
            (
                "7    El carro colgante",
                "Activad G1 y G6. Con uno o dos héroes, G6 ya está listo. Tachad Llave para activar G1 allí gratis o secar D1 en el mapa de la página 18 antes de mover. Si la guardáis, afloja una cadena en la sala 10. Al abrir ambos, anotad «Hermana» y fin del rescate. Límite de cuatro rondas.",
            ),
            (
                "8    Quién romperá el puente",
                "Se acerca la riada. Ofreced una alternativa al derribo. Una prueba de oficio da «Pacto». Al fallar, el portavoz pierde 1 de oro si tiene. Si preferís buscar herramientas, tomad un cordel gratis para un héroe que tenga hueco.",
            ),
        ],
        "En la última tienda, explicad que la capitana Gruna no permitirá que se inunde su hogar. Si habéis rescatado a la hermana y acordado un pacto, hay una salida que deja el puente intacto. Que el grupo decida si quiere exponerse para defenderlo. El final está en la página 13.",
    )


def dragon(p):
    p.start(
        "Sala 5   /   Élite opcional",
        "El dragón bajo la pasarela",
        "Elegid antes de despertar al animal. Ambas rutas permiten evitarlo.",
    )
    p.call(
        36,
        133,
        523,
        71,
        "«No guarda monedas. Guarda las anclas de todos los que intentaron cruzar antes. Si lo apartamos de la cadena, puedo vender el hierro y pagaros hasta dos monedas más a cada uno».",
        11.55,
    )
    p.lab(36, 236, "Un cuerpo, dos peligros", 520)
    p.para(
        36,
        258,
        523,
        "Usa el mapa vacío con pilares. Coloca a los héroes como en el muelle. Solo hay un dragón en F3. Tiene cifra 6, mueve 2, alcanza a 1 y hace perder 3 de Vida. No se le puede desplazar. Jugad cuatro rondas.",
        11.8,
        "s",
        ink,
        15,
        292,
    )
    p.row(315, ("Héroes", "1", "2", "3", "4"), [151, 93, 93, 93, 93], 26, head=True)
    p.row(341, ("Vida del dragón", "4", "9", "14", "19"), [151, 93, 93, 93, 93], 25)
    p.mini(
        36,
        405,
        246,
        "Primero, los avisos",
        "Asigna el d6 de persecución igual que al ogro. Pon el d8 mostrando 5 en el borde de la fila con más héroes. El máster desempata. En rondas pares, también el d10 en 5 junto a la columna de la víctima del d6. No cambies las líneas aunque se muevan.",
        533,
    )
    p.mini(
        312,
        405,
        247,
        "Después, las llamas",
        "Cuando todos hayan actuado, si el dragón vive, resuelve su movimiento y golpe. Después arden las líneas marcadas, incluso tras los pilares. Cada héroe que siga en una de ellas debe parar contra 5 o perder 2. Cruzarse dos líneas solo causa un ataque.",
        532,
        color=rust,
    )
    p.lab(36, 568, "Alzarse con el hierro", 520)
    p.para(
        36,
        591,
        522,
        "Si el dragón cae y alguien queda en pie, todos reciben 2 de oro extra además de los 2 de paso. Si al acabar la cuarta ronda sigue vivo, el grupo se retira con el oro de paso y pierde la cura gratuita de la tienda 6. Aún puede pagar por descansar. Una derrota total siempre pone fin a la expedición.",
        11.8,
        "s",
        ink,
        15,
        648,
    )
    p.call(
        36,
        681,
        523,
        101,
        "Al vencer, ganad solo 1 de oro extra por persona. Antes de tirar, un voluntario puede dejar su d6 junto al dragón. Esa primera ronda es la presa y sus Acciones son d8 y d10. Si la mordida le alcanza y sigue en pie, con parada propia, ajena o sin ella, al vencer ganaréis 2 en vez de 1. En todo caso recupera su d6 al acabar esa ronda.",
        11.15,
        False,
        "Variante del ancla   /   Usa el d12 de arma habitual",
    )


def final(p):
    p.start(
        "Sala 10   /   Jefe de ruta",
        "La última orilla",
        "Tenéis cinco rondas. Si el jefe cede o cae, los demás dejan de combatir.",
    )
    p.lab(36, 149, "Preparación común", 520)
    p.para(
        36,
        170,
        523,
        "Héroes y pilares como en el muelle. El jefe empieza en F3. Usa el perfil O, sin desplazamientos forzados. Con dos o más héroes añade A. Con tres o más añade L. Con cuatro añade también C. Usan sus casillas de la página 3. No pongas al ogro ni a la Honda.",
        11.55,
        "s",
        ink,
        14.4,
        216,
    )
    p.row(233, ("Héroes", "1", "2", "3", "4"), [151, 93, 93, 93, 93], 24, head=True)
    p.row(257, ("Vida del jefe", "6", "11", "16", "21"), [151, 93, 93, 93, 93], 24)
    p.para(
        36,
        305,
        523,
        "Con la marca Lía podéis pedirle una vez que retire el aviso de un especialista antes de que actúe. Esa ronda se queda quieto. Si estáis contra el jefe a solas, la campana reduce en 1 la pérdida de un ataque suyo. Tachad la marca.",
        11.45,
        "s",
        ink,
        14.25,
        340,
    )
    p.mini(
        36,
        380,
        245,
        "Salmuera   /   El Cobrador",
        "Cada farol encendido le cura 1 al final de la ronda, hasta su máximo y solo si vive. Hay uno en E1. Con tres o cuatro héroes, otro en E6. Apaga cada uno como mecanismo. La Sal también impide la curación.",
        473,
    )
    p.mini(
        312,
        380,
        247,
        "Remache   /   Gruna",
        "Dos cadenas, en E1 y E6. Mientras quede una tensa, ignora la primera herida que sufriría por ronda. Cuando la ignore, aparta el dado del jefe un poco sin cambiar a quién señala. Afloja cada cadena como mecanismo.",
        473,
        color=rust,
    )
    p.para(
        36,
        496,
        245,
        "Con Testigo, apaga un farol antes de empezar. Con Deuda, el jefe tiene 2 de Vida máxima e inicial más. Los muertos no vuelven una vez abatidos.",
        11.45,
        "s",
        ink,
        14,
        555,
    )
    p.para(
        312,
        496,
        247,
        "Si conserváis la Llave, una cadena empieza floja. Con Alarma, Gruna mueve 3 toda la pelea. Los guardianes de los puentes te oyen llegar.",
        11.45,
        "s",
        ink,
        14,
        555,
    )
    p.lab(36, 592, "Otra salida", 243)
    p.lab(312, 592, "Otra salida", 247, rust)
    p.para(
        36,
        613,
        245,
        "Con Inés y la Urna, apagad todos los faroles. Junto al Cobrador, gastad una Acción para decir «Inés» y abrir la urna. El jefe reconoce el nombre de su hija y deja cruzar a los vivos.",
        11.45,
        "s",
        ink,
        14,
        688,
    )
    p.para(
        312,
        613,
        247,
        "Con Hermana y Pacto, aflojad las dos cadenas. Un héroe junto a Gruna puede gastar una Acción y explicarle cómo se salvará la aldea. Si cumple el trato, Gruna detiene el derribo.",
        11.45,
        "s",
        ink,
        14,
        688,
    )
    p.call(
        36,
        707,
        523,
        77,
        "Queda una condición para vencer. Debe sobrevivir al menos un héroe. Si el jefe no cede ni cae tras su quinta ronda, termina el viaje. Contad qué se perdió. Una victoria otorga el progreso de la página siguiente.",
        11.0,
    )


def registro(p):
    p.start(
        "Una copia por expedición",
        "Diario de la compañía",
        "Conservad el diario, el mapa y las hojas de héroe. Si paráis en combate, anotad las caras libres.",
    )
    for x, w, t in [(36, 233, "Compañía"), (295, 163, "Ruta"), (477, 82, "Fecha")]:
        p.mark(x, 151, t)
        p.rule(x, 180, x + w, col=grey)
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
        if i < 9:
            p.rule(x + 13, 221, x + 40, col=tan, grosor=1)
        p.circle(x, 221, 13, None, teal)
        p.txt(x, 225, i + 1, 11.8, "b", teal, "c")
        p.txt(x, 251, nom, 10, "b", teal, "c", limit=51)
    p.mark(36, 285, "Salmuera")
    p.mark(312, 285, "Remache")
    for x, ls in (
        (36, ("Lía", "Inés", "Deuda", "Urna", "Testigo")),
        (312, ("Lía", "Llave", "Alarma", "Hermana", "Pacto")),
    ):
        a = x
        for t in ls:
            p.rect(a, 303, 8, 8, None, grey)
            a += 11 + p.txt(a + 11, 311, t, 10.15, "s", ink) + 6
    p.txt(36, 344, "Alhaja prestada y portador", 11.6, "b", teal)
    p.rule(180, 346, 559, col=grey)
    p.txt(36, 374, "Prenda hasta la sala 6", 11.6, "b", teal)
    p.rule(180, 376, 559, col=grey)
    p.lab(36, 411, "Enemigos   /   borra al salir de cada sala", 522)
    y = p.row(
        425,
        ("Aviso", "Enemigo", "Vida", "Posición", "Víctima", "Notas"),
        [61, 107, 82, 76, 67, 130],
        21.5,
        head=True,
    )
    for j, key in enumerate(("d6", "d8", "d10", "d4", "d12")):
        k = [61, 107, 82, 76, 67, 130]
        y = p.row(y, (key, "", "", "", "", ""), k, 26, left=())
        for i in range(1, len(k)):
            a = 36 + sum(k[:i])
            p.rule(a, y - 26, a, y, col=line, grosor=0.4)
    p.txt(36, 608, "Ronda y objetivos pendientes", 11.6, "b", teal)
    p.rule(188, 609, 559, col=grey)
    p.lab(36, 647, "Lo que traes al siguiente viaje", 522)
    p.para(
        36,
        667,
        522,
        "Si ganáis, sube un nivel la clase con la que jugaste, hasta nivel 3 en este ensayo. En nivel 2 empiezas cada viaje con 7 de Vida máxima e inicial. En nivel 3 conservas ese beneficio y empiezas con 1 de oro. Si perdéis, conserváis el nivel que ya teníais.",
        11.5,
        "s",
        ink,
        14.4,
        716,
    )
    p.para(
        36,
        736,
        522,
        "Empieza de nuevo sin oro sobrante, compras, heridas ni botín del viaje anterior. Si mezcláis niveles, podéis acordar que todos jueguen a nivel 1 sin perder el progreso anotado. Para comparar rutas, usad el mismo nivel.",
        11.5,
        "s",
        ink,
        14.4,
        779,
    )


def prueba(p):
    p.start(
        "Después de jugar   /   Observación",
        "¿Volverías a dar ese dos?",
        "Antes de dar la recompensa, escuchad a cada participante por separado, incluido el máster.",
    )
    p.mark(36, 147, "Prueba")
    for x, t in ((97, "Papel"), (184, "Mixta"), (273, "Digital simulada"), (411, "Otra")):
        p.rect(x, 139, 8, 8, None, teal)
        p.txt(x + 13, 147, t, 11, "s", ink)
    p.mark(36, 184, "Minutos")
    for x, t, w in [
        (100, "Explicar", 153),
        (217, "Decidir", 264),
        (327, "Resolver", 379),
        (439, "Buscar", 483),
    ]:
        p.txt(x, 184, t, 11, "s", ink)
        p.rule(w, 185, w + 45, col=grey)
    p.lab(36, 224, "Anota lo que ocurrió", 522)
    y = p.row(
        239,
        ("Ronda", "Ayudas", "Rechazos", "Consultas", "Caídos", "Cambio de plan"),
        [58, 68, 72, 81, 69, 175],
        21.5,
        head=True,
    )
    for k in range(1, 6):
        w = [58, 68, 72, 81, 69, 175]
        y = p.row(y, (str(k), "", "", "", "", ""), w, 28, left=())
        for i in range(1, len(w)):
            a = 36 + sum(w[:i])
            p.rule(a, y - 28, a, y, col=line, grosor=0.4)
    p.para(
        36,
        423,
        522,
        "Cuenta un rechazo si alguien decide conservar un dado que podía ofrecer. Una consulta es una parada para buscar qué hacer o dónde hacerlo. Un cambio de plan puede ser tan simple como ir a otra casilla para ayudar. Si algo no se presentó, deja una raya.",
        11.35,
        "s",
        ink,
        14,
        465,
    )
    for j, q in enumerate(
        (
            "¿Qué momento contarías mañana?",
            "¿Qué dado te dolió gastar y qué alternativa viste?",
            "¿Dónde te perdiste o sentiste que otra persona decidía por ti?",
            "¿Qué probarías con la misma clase si jugásemos otra vez?",
        )
    ):
        top = 494 + j * 58
        p.txt(36, top, q, 12.4, "b", teal, limit=522)
        p.rule(36, top + 30, 559, col=line)
    p.call(
        36,
        715,
        523,
        69,
        "Para el máster. ¿Qué decisión disfrutaste tomando y qué parte parecía trabajo? Si mañana tuvieses que preparar otro encuentro, ¿qué cambiarías sin escribir una regla nueva?",
        11.35,
        True,
    )
