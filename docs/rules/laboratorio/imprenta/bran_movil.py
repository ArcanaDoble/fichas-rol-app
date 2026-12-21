"""El cuerno de la cantera. Libro de decisiones sin red ni JavaScript."""

from bran import (
    BLANCO,
    Hoja,
    crema,
    ensayo,
    oscuro,
    piedra,
    rosa,
    tablero,
    vino,
)
from tipos import brass, gold, grey, ink, light, pale, pine, red, sage, tan, teal

W, H = 360, 628
N = 28


class Cantera(Hoja):
    def __init__(self):
        super().__init__("Velada-Bran-movil", "Bran / Que golpee si se atreve")
        self.w, self.h = W, H
        self.c.setPageSize((W, H))
        self.c._doc.Catalog.setPageLayout("SinglePage")

    def link(self, texto, pagina, x, y, w, h):
        self.c.linkRect(
            texto, str(pagina), (x, H - y - h, x + w, H - y), relative=0, thickness=0
        )

    def pagina(self, grupo, titulo):
        if self.n:
            self.c.showPage()
        self.n += 1
        self.c.bookmarkPage(str(self.n), fit="Fit")
        self.c.addOutlineEntry(f"{self.n:02}   {titulo}", str(self.n))
        self.rect(0, 0, W, H, pale)
        self.rect(0, 0, W, 36, oscuro)
        self.compass(24, 18, 11, light, tan)
        self.mark(41, 22, "Velada", light, n=10.4)
        self.mark(341, 22, grupo, tan, "r", 9.5, 219)
        self.rule(0, 36, W, col=gold, grosor=1.5)
        self.txt(20, 74, titulo, 22, "h", pine, limit=W - 35)
        self.rule(20, H - 39, 340, col=tan)
        self.txt(340, H - 16, f"{self.n:02}    /   {N}", 11.6, "b", grey, "r")
        if self.n < 2:
            self.txt(20, H - 16, "Nivel 1    /    Prueba de diseño", 11.6, "i", grey)
        else:
            self.txt(20, H - 16, "Inicio", 12, "b", teal)
            self.link("Inicio", 1, 0, H - 38, 72, 38)
            if self.n != 3:
                self.txt(89, H - 16, "Cambiar de Furia", 12, "b", teal)
                self.link("Cambiar de Furia", 3, 73, H - 38, 117, 38)
            if self.n != 16:
                self.txt(212, H - 16, "Reglas", 12, "b", teal)
                self.link("Reglas", 16, 191, H - 38, 83, 38)

    def texto(self, y, t, fin, color=ink, f="s", n=14.5, lh=18.3):
        return self.para(20, y, 320, t, n, f, color, lh, fin)

    def boton(self, y, texto, num, color=pine, detalle=None):
        alto = 53 if detalle else 46
        self.talla(19, y, 322, alto, color, oscuro)
        self.talla(22, y + 3, 316, alto - 6, None, tan, 4, 0.45)
        self.txt(34, y + (22 if detalle else 28), texto, 15, "b", light, limit=251)
        if detalle:
            self.txt(34, y + 39, detalle, 11.9, "s", light, limit=251)
        self.rule(290, y + 10, 290, y + alto - 10, tan)
        self.txt(309, y + alto / 2 + 4, str(num), 12, "h", light, "c")
        self.pol(
            [(322, y + alto / 2 - 5), (329, y + alto / 2), (322, y + alto / 2 + 5)], tan
        )
        self.link(f"{texto}. Página {num}.", num, 19, y, 322, alto)

    def cuenta(self, y, titulo, dados, total, nota, calida=False):
        """Los dados de acción muestran la cara elegida, no el tamaño."""
        tint, tono = (rosa, vino) if calida else (sage, pine)
        self.talla(20, y, 320, 91, tint, piedra)
        self.mark(32, y + 17, titulo, tono, n=9.7, lim=288)
        for i, (valor, lados, color) in enumerate(dados):
            x = 52 + i * 58
            if i and total != "Vida 2":
                self.txt(x - 29, y + 51, "+", 15, "b", tono, "c")
            if i == 0 and titulo.startswith(("Flecha", "Segundo arquero")):
                self.txt(x, y + 49, str(valor), 18, "h", tono, "c")
                self.txt(x, y + 59, "BASE", 7.6, "b", tono, "c", 1.0)
            else:
                self.die(x, y + 46, valor, lados, 19, color)
        self.rule(254, y + 25, 254, y + 65, tono, 0.45)
        self.txt(
            297,
            y + 52,
            str(total),
            16 if isinstance(total, str) else 22,
            "h",
            tono,
            "c",
            limit=76,
        )
        self.txt(32, y + 80, nota, 12.1, "b", tono, limit=294)

    def cierre(self, y=467):
        self.boton(y, "Probar otra Furia", 3)
        self.boton(y + 56, "¿Y si Bran ataca primero?", 15, vino)


def portada(p):
    p.pagina("El cuerno de la cantera", "Que golpee si se atreve")
    p.sello("barbaro", 180, 161, 67)
    p.mark(180, 251, "Bran    /    Bárbaro", vino, "c", 11.2)
    p.texto(
        283,
        "El vigía ya tiene el cuerno en los labios. Si das un paso más quedas a tiro. Te quedan dos vidas.",
        334,
        pine,
        "i",
        14.8,
        20,
    )
    p.filete(20, 352, 320)
    p.texto(
        379,
        "Toca una opción o salta a su página. Las tres rutas de Furia repiten las mismas tiradas.",
        406,
        grey,
        "s",
        13.6,
    )
    p.boton(420, "Entrar en la cantera", 2)
    p.boton(475, "Elegir una Furia", 3, vino)
    p.boton(530, "Reto aparte   /   Arrollar", 17)


def mapa(p):
    p.pagina("La escena", "El segundo paso")
    p.texto(
        105,
        "Dos arqueros disparan desde las galerías. Uno antes de que avances y el otro al final de tu turno, aunque mates al vigía.",
        152,
    )
    for i, letra in enumerate("ABCDE"):
        x = 20 + i * 64
        p.mark(x + 32, 180, letra + "2", grey, "c", 10)
        p.rect(x, 189, 64, 64, crema if i == 2 else BLANCO, piedra, 0.6)
    p.sello("barbaro", 52, 221, 24)
    p.sello("enemigo-duende", 180, 221, 24)
    p.flecha(98, 221, 134, brass)
    p.flecha(226, 221, 262, vino)
    p.mark(20, 284, "Arrollar    /    Ensayo independiente", vino, n=9.6)
    p.texto(
        310,
        "En tu turno, da un paso a B2. Entra en C2 empujando al vigía a D2. Así podrás herirlo con el filo de tu hacha desde una casilla.",
        360,
    )
    p.filete(20, 383, 320)
    p.texto(
        409,
        "El vigía ya actuó. Le quedan 3 vidas y pierde una por cada 4 de Presión. Necesitas 12 en un golpe o quitarle las 3 vidas entre varios.",
        458,
    )
    p.texto(
        486,
        "Tú tienes CD 7. Un golpe de 7 te quita una vida. Uno de 14 te tumba.",
        515,
        vino,
        "b",
    )
    p.boton(530, "Elegir cómo juego a Bran", 3)


def elegir(p):
    p.pagina("Primera flecha", "¿Cómo usas la Furia?")
    p.texto(
        105,
        "Elige antes de que dispare el primer arquero. La guía empleará tu 6 para defenderte.",
        140,
    )
    p.cuenta(
        161,
        "Tus tres dados de Acción",
        [(6, 8, teal), (4, 6, teal), (2, 4, teal)],
        "Vida 2",
        "El 6 va a defensa. El 4 y el 2 quedan libres.",
    )
    p.texto(
        284,
        "Con A tienes fuerza desde el principio. Con B y con la regla actual te expones al primer disparo para preparar tu respuesta.",
        333,
    )
    p.texto(359, "Tu arma es un hacha de batalla d8.", 378, pine, "b")
    p.boton(
        392, "A   /   Pego primero", 4, vino, "El rival me devuelve lo que yo añada."
    )
    p.boton(
        456,
        "B   /   Te lo devuelvo",
        5,
        teal,
        "Me quedo la cara del dado que presté.",
    )
    p.boton(
        520,
        "Regla actual  /  0.2.42",
        6,
        oscuro,
        "Me expongo para tirar otro dado de arma.",
    )


def origen(p):
    p.pagina("A   /   Pego primero", "¿Cuánto arriesgas?")
    p.cuenta(
        98,
        "Flecha   /   Base y arco",
        [(3, 6, brass), (5, 8, brass)],
        8,
        "Restas tu 6. Quedan 2. Sigues con 2 vidas.",
    )
    p.texto(
        219,
        "Arrollas al vigía y plantas el 4 de Acción junto a su peana. Preparas el hacha d8.",
        253,
    )
    p.texto(
        276,
        "Puedes lanzar hasta dos d6 rojos con el hacha. Cada cara suma ahora a tu ataque y luego a la próxima flecha, antes de defender.",
        328,
        vino,
        "b",
    )
    p.texto(360, "El 2 sigue en tu mano. Decide antes de tirar.", 381, grey, "i", 13.1)
    p.boton(402, "Guardo la Furia este turno", 7)
    p.boton(459, "Añado un rojo al hacha", 8, vino)
    p.boton(516, "Lanzo los dos rojos", 9, vino)

    p.pagina("B   /   Te lo devuelvo", "Te quedas su dado")
    p.cuenta(
        98,
        "Flecha   /   Aceptas el riesgo",
        [(3, 6, brass), (5, 8, brass), (2, 6, red)],
        10,
        "Restas tu 6. Quedan 4. Sigues con 2 vidas.",
    )
    p.texto(
        218,
        "Le has prestado un d6 antes de que tirara. Ha salido 2. Recógelo sin girarlo. Esa cara es tu Furia y puedes gastarla en el hachazo.",
        265,
    )
    p.texto(
        300,
        "Tras Arrollar te quedan el 4 y el 2 de Acción, además del 2 rojo. Puedes juntar los tres o esperar a ver qué sale en el hacha.",
        350,
        pine,
        "b",
    )
    p.boton(402, "Guardo la Furia este turno", 7)
    p.boton(459, "El 4 de Acción y el 2 rojo", 10)
    p.boton(516, "Junto las dos acciones y el rojo", 11)

    p.pagina("Regla actual   /   0.2.42", "Cambias riesgo por fuerza")
    p.cuenta(
        98,
        "Flecha   /   Exponerse",
        [(3, 6, brass), (5, 8, brass), (2, 6, red)],
        10,
        "Restas tu 6. Quedan 4. Sigues con 2 vidas.",
    )
    p.texto(
        221,
        "Te has expuesto. Ganas 1 de Furia aunque evites la herida. El 2 que salió en el dado rojo termina aquí.",
        273,
    )
    p.texto(
        303,
        "Tras Arrollar, usa el 4 para atacar. Gastar Furia añade otro d8 de hacha y da Crítico al ataque. Cada 8 permite seguir tirando.",
        365,
        pine,
        "b",
    )
    p.texto(404, "El 2 de Acción queda disponible.", 427, grey, "i", 13.5)
    p.boton(465, "Guardo la Furia este turno", 7)
    p.boton(522, "Gasto Furia y tiro los dos d8", 12, vino)


def pendiente(p, devuelve=False):
    p.pagina(
        "B   /   Te lo devuelvo" if devuelve else "Guardas la Furia",
        "El vigía sigue en pie",
    )
    dados = [(4, 6, teal), (4, 8, brass)] + ([(2, 6, red)] if devuelve else [])
    p.cuenta(
        99,
        "Acción y hacha" + ("    /    + Furia" if devuelve else ""),
        dados,
        sum(v for v, _, _ in dados),
        "Dos múltiplos de 4. Al vigía le queda 1 vida.",
    )
    p.sello("enemigo-duende", 56, 250, 31)
    p.para(
        105,
        229,
        232,
        "Le haces sangrar, pero puede dar la alarma antes de que el Sangrado le afecte.",
        14.5,
        "s",
        ink,
        18,
        290,
    )
    p.filete(20, 312, 320)
    p.texto(
        348,
        "Aún tienes tu 2 de Acción. Puedes gastarlo para volver a tirar el hacha o conservarlo contra la flecha que está por llegar.",
        400,
        pine,
        "b",
    )
    p.boton(465, "Otro hachazo con el 2", 13, vino)
    p.boton(522, "Me quedo el 2 para defenderme", 14)


def final(p, etiqueta, titulo, modo, n, reparto, texto, lectura):
    estado = ensayo.escena(modo, n, reparto)
    p.pagina(etiqueta, titulo)
    if len(reparto) > 1:
        # Los dos ramales previos causan dos bloques. El segundo hachazo es común.
        rotulo, dados = (
            "Segundo golpe    /    Acción y hacha",
            [(2, 4, teal), (3, 8, brass)],
        )
    elif estado.vigia:
        rotulo, dados = "Acción sin gastar", [(2, 4, teal)]
    else:
        rotulo, dados = "Golpe   /   Acción, hacha y Furia", [(4, 6, teal)]
        if reparto == (6,):
            dados.append((2, 4, teal))
        dados.extend(
            [(4, 8, brass)]
            + [(2 if modo == "B" else 4, 8 if modo == "M" else 6, red)] * n
        )
    resultado = sum(x for x, _, _ in dados)
    if not estado.vigia:
        assert resultado == estado.presiones[-1]
    leyenda = (
        "Has frenado el hacha. El vigía da la alarma."
        if estado.vigia
        else (
            "Otra herida. El vigía cae antes de dar la alarma."
            if len(reparto) > 1
            else "El vigía cae. Todavía queda una flecha."
        )
    )
    p.cuenta(96, rotulo, dados, "Defensa" if estado.vigia else resultado, leyenda)
    p.texto(216, texto, 268)
    p.cuenta(
        294,
        "Segundo arquero   /   Antes de defender",
        [(3, 6, brass), (5, 8, brass)] + [(4, 6, red)] * (n if modo == "A" else 0),
        estado.respuesta,
        f"Presión {estado.respuesta}   -   Defensa {estado.defensa}   =   {estado.respuesta - estado.defensa}      /      Vida {estado.bran} de 8",
        True,
    )
    p.texto(412, lectura, 454, pine, "b", 14.2, 17)
    p.cierre(476)


def desenlaces(p):
    pendiente(p)
    final(
        p,
        "A   /   Un rojo",
        "Devuelven el cuatro",
        "A",
        1,
        (4,),
        "Dejas el 4 rojo en Expuesto. El arquero se aprovecha de la abertura y su flecha suma exactamente ese 4. Defiendes con tu 2.",
        "Pierdes una vida y sigues en pie. Recupera el dado rojo. Lo arriesgaste justo a tiempo.",
    )
    final(
        p,
        "A   /   Dos rojos",
        "El precio del segundo dado",
        "A",
        2,
        (4,),
        "Los dos rojos muestran 4. El vigía solo tenía tres vidas. Los dos dados vuelven contra ti aunque el cuarto bloque se haya perdido.",
        "Incluso gastando tu 2, pierdes las dos vidas. La alarma calla y Bran cae. Con un rojo bastaba esta vez.",
    )
    pendiente(p, True)
    final(
        p,
        "B   /   Todo al hacha",
        "El dos que faltaba",
        "B",
        1,
        (6,),
        "El 2 que tomaste prestado completa los 12. Gastaste tus dos dados de Acción. Dejas pasar la segunda flecha sin desafiar al arquero.",
        "Te queda una vida. Esta vez conocías parte del golpe antes de lanzar el hacha. ¿Te ayudó a decidir?",
    )
    final(
        p,
        "Regla actual   /   Un punto",
        "El dado de tu arma",
        "M",
        1,
        (4,),
        "El d8 extra da 4. Te sobró el 2 de Acción y ahora lo gastas para defenderte. Ya te expusiste en la primera flecha.",
        "Conservas tus dos vidas. Esta vez el d8 dio más que el 2 que recuperabas en B. Podía haber dado 1.",
    )
    final(
        p,
        "Segundo ataque",
        "Un último hachazo",
        "A",
        0,
        (4, 2),
        "El segundo hachazo cruza la CD 4 por sí solo. No te quedan dados de Acción para defenderte de la segunda flecha.",
        "Sigues en pie con una vida. El 2 te compró otro ataque. Esta vez acertaste sin gastar más Furia.",
    )
    final(
        p,
        "Defensa",
        "Suena el cuerno",
        "A",
        0,
        (4,),
        "Usas tu 2 para protegerte. La punta de la flecha se engancha en el escudo. El vigía sigue vivo y llama a los refuerzos.",
        "Conservas las dos vidas, pero no has evitado la alarma. Podías usar el mismo 2 en un segundo ataque.",
    )


def contraste(p):
    p.pagina("Prueba al revés", "Ahora llegas tú primero")
    p.texto(
        106,
        "Estás ante el mismo vigía. Esta vez no hay arqueros y solo te queda el 4. ¿Qué cambia si nadie puede devolverte el golpe?",
        155,
    )
    p.cuenta(
        181,
        "Tus dados   /   Acción y hacha",
        [(4, 6, teal), (4, 8, brass)],
        8,
        "Te faltan 4 de Presión para silenciarlo.",
    )
    p.fila(
        20,
        303,
        320,
        "A",
        "Dos dados desde el principio",
        "Con las mismas caras, un rojo ya te basta. Lanzar los dos sale gratis si nadie va a responder.",
        386,
        vino,
        13.5,
    )
    p.fila(
        20,
        408,
        320,
        "B",
        "Sin un golpe previo",
        "Con B o con la regla actual empiezas sin Furia. Como aquí nadie te ha atacado y es tu primer golpe, el vigía conserva una vida.",
        492,
        teal,
        13.5,
    )
    p.boton(528, "Ver las tres reglas juntas", 16)
    p.pagina("Referencia", "La misma mano, tres Furias")
    p.texto(
        105,
        "En los tres casos coloca los dados sobre el objetivo. Puedes retirarlos hasta que tires el arma. Elige una sola versión por combate.",
        151,
    )
    p.fila(
        20,
        192,
        320,
        "A",
        "Pego primero",
        "Empiezas con dos d6. Suma los que tires al golpe. Sin girarlos, déjalos sobre Bran. El siguiente ataque enemigo contra ti suma esas caras. Defiéndete y recógelos.",
        290,
        vino,
        13.6,
    )
    p.fila(
        20,
        309,
        320,
        "B",
        "Te lo devuelvo",
        "Deja dos d6 fuera. Antes de que te ataquen puedes prestar uno al rival. Lo tira y lo suma. Guárdalo tal como cayó. Puedes sumar caras guardadas al atacar y devolver los dados fuera.",
        411,
        teal,
        13.6,
    )
    p.fila(
        20,
        434,
        320,
        "M",
        "Regla actual   /   Nivel 1",
        "Empiezas a cero. Puedes ganar Furia por herida, por exponerte o por un máximo de arma. Cada punto gastado añade un dado del arma. El golpe obtiene Crítico.",
        516,
        oscuro,
        13.3,
    )
    p.boton(530, "Probar Arrollar sin Furia", 17)


def brecha(p):
    p.pagina("Reto   /   Sin Furia", "Un guardia, dos arqueros")
    p.texto(
        103,
        "Tu mandoble alcanza una casilla. Tienes dos pasos para alcanzar a los dos arqueros con un solo Barrido. ¿Dónde te plantas?",
        149,
    )
    tablero(p, 40, 186, 58, barrido=True, movil=True)
    p.texto(
        392,
        "Las franjas son roca. Compartir casilla con el guardia te mete en Duelo y pierdes Barrido.",
        436,
    )
    p.texto(
        463,
        "Arrollar te permite entrar en su casilla y empujarlo un paso en la misma dirección si queda sitio. Las diagonales cuentan como un paso.",
        523,
        pine,
        "b",
        13.9,
        17,
    )
    p.boton(531, "Comprobar mi posición", 18)
    p.pagina("Reto   /   Solución", "Desde el hueco de C2")
    p.texto(
        103,
        "Da un paso a B2 y arrolla de C2 a D2. Ocupas C2. Los dos arqueros están a una diagonal de ti. Declara Barrido contra ambos.",
        149,
    )
    tablero(p, 40, 186, 58, barrido=True, movil=True, resuelto=True)
    p.texto(
        389,
        "Gasta tus dos acciones y reparte los dados completos tras tirar. Cada arquero pierde una vida por cada 4 de Presión. Ya no se defienden.",
        447,
        n=13.7,
        lh=17,
    )
    p.texto(
        463,
        "D1 recibe 4 de Acción y 5 de arma. Pierde 2 vidas. D3 recibe 2 y 3. Pierde 1. Ambos caen.",
        512,
        pine,
        "b",
        14.2,
        17,
    )
    p.boton(531, "Probar otra formación", 19, vino)


def alternativas(p):
    p.pagina("Reto   /   El desvío", "Un arquero se ha movido")
    p.texto(
        103,
        "El arquero del sur ha dado un paso. Los dos están a tiro de tu mandoble si encuentras la casilla adecuada. Te quedan dos pasos.",
        150,
    )
    tablero(p, 40, 186, 58, movil=True, despliegue=("A2", "C2", "D1", "D2"))
    p.texto(
        390,
        "Avanzas a B2. El guardia no se mueve. ¿Cuál es tu segundo paso?",
        443,
        pine,
        "b",
    )
    p.boton(461, "Entro en C2 y empujo", 21)
    p.boton(523, "Paso en diagonal a C1", 20)

    p.pagina("El desvío   /   C1", "La diagonal basta")
    p.texto(
        103,
        "Te plantas en C1. Un arquero está a tu derecha y el otro a una diagonal. No compartes casilla con nadie.",
        150,
    )
    tablero(p, 40, 186, 58, movil=True, despliegue=("C1", "C2", "D1", "D2"))
    p.texto(
        391,
        "Con el mismo 4, 2, 5 y 3 puedes volver a repartir el golpe. La casilla sirve con Arrollar y sin él.",
        450,
    )
    p.texto(474, "Esta jugada te la ha dado el mandoble.", 510, pine, "b")
    p.boton(530, "Buscar dos caminos", 22)

    p.pagina("El desvío   /   C2", "No hay hueco detrás")
    p.texto(
        103,
        "El arquero ocupa D2. El guardia de C2 no puede retroceder. Si compartes su casilla entras en Duelo y pierdes Barrido.",
        150,
    )
    tablero(p, 40, 186, 58, movil=True, despliegue=("B2", "C2", "D1", "D2"))
    p.texto(
        391,
        "Vuelve a B2 antes de dar el segundo paso. Una diagonal también cuesta un solo paso.",
        447,
    )
    p.boton(461, "Volver a intentar", 19)
    p.boton(523, "Ver la otra entrada", 20, vino)

    p.pagina("Reto   /   Dos caminos", "Esta vez manda tu estilo")
    p.texto(
        103,
        "El guardia se ha apartado. El arquero de dos vidas se coloca en medio del paso. ¿Puedes alcanzar a los dos sin empujar a nadie?",
        150,
    )
    tablero(p, 40, 186, 58, movil=True, despliegue=("A2", "C1", "C2", "D3"))
    p.texto(
        390,
        "Prueba ahora con Arrollar. También puedes desplazar a un arquero si tiene espacio detrás.",
        448,
    )
    p.texto(
        470,
        "Antes de mirar la solución, elige el camino que te apetece jugar.",
        514,
        pine,
        "b",
    )
    p.boton(531, "Comparar los dos caminos", 23)

    p.pagina("Dos caminos   /   Solución", "Tú eliges a quién mueves")
    p.texto(
        105,
        "Tras el paso a B2 puedes llegar a C3. Desde allí alcanzas a los dos arqueros, en C2 y D3.",
        151,
    )
    p.mark(24, 181, "Por la diagonal", teal, n=9.4)
    p.mark(193, 181, "Empujando", vino, n=9.4)
    tablero(p, 22, 209, 29, movil=True, despliegue=("C3", "C1", "C2", "D3"), mini=True)
    tablero(p, 192, 209, 29, movil=True, despliegue=("C2", "C1", "D2", "D3"), mini=True)
    p.texto(
        328,
        "Con Arrollar también puedes entrar en C2. Apartas al arquero hasta D2. De nuevo, los dos están a una casilla de ti.",
        383,
    )
    p.texto(
        411,
        "Ambos caminos permiten el mismo golpe. El guardia sigue en C1. ¿Dónde quieres acabar el turno si ahora le toca a él?",
        486,
        pine,
        "b",
    )
    p.boton(473, "Probarlo con el hacha", 24)
    p.boton(531, "Volver al primer reto", 17, vino)


def verja(p):
    p.pagina("La verja   /   Sin Furia", "Dos pasos y un hacha")
    p.texto(
        105,
        "Abate al tirador de D1 y acaba solo en C2. Al abrirse la verja se dispara un virote de 8 de Presión contra ti. Tu CD es 7.",
        159,
    )
    tablero(p, 45, 190, 54, movil=True, verja=True, despliegue=("A2", "C2", "D1"))
    p.texto(
        380,
        "Avanza a B2. Queda un paso. Puedes atacar antes o después de moverte. El hacha alcanza tu casilla y las contiguas.",
        432,
    )
    p.texto(
        447,
        "Tienes un 4 y un 2 de Acción. Ambos enemigos tienen CD 4. El hacha saca 4 en cada golpe.",
        487,
        pine,
        "b",
        13.6,
        16,
    )
    p.boton(486, "Atacar desde B2 con el 2", 25)
    p.boton(538, "Arrollar y atacar con el 4", 26, vino)

    p.pagina("La verja   /   Sin empujar", "Primero el guardia")
    p.texto(
        107,
        "Desde B2 dejas el 2 sobre el guardia y lanzas el hacha. Necesitas quitarle una sola vida.",
        165,
    )
    p.cuenta(
        174,
        "Primer golpe   /   Guardia",
        [(2, 4, brass), (4, 8, teal)],
        6,
        "Cae el guardia. C2 queda libre.",
    )
    p.texto(
        291,
        "Das tu segundo paso. Estás solo en C2 y el tirador queda a una diagonal. Usas el 4.",
        345,
    )
    p.cuenta(
        354,
        "Segundo golpe   /   Tirador",
        [(4, 6, brass), (4, 8, teal)],
        8,
        "Dos heridas. El tirador cae.",
    )
    p.texto(
        469,
        "Se abre la verja. Sin dados para defenderte, el virote de 8 supera tu CD 7. Pierdes una vida.",
        516,
        pine,
        "b",
    )
    p.boton(531, "Probar el empujón", 26)

    p.pagina("La verja   /   Arrollando", "El guardia sigue vivo")
    p.texto(
        104,
        "Desde B2 arrollas al guardia hasta D2. Ocupas la placa de C2. Ya puedes alcanzar al tirador. Ponle el 4 y lanza el hacha.",
        163,
    )
    p.cuenta(
        173,
        "Primer golpe   /   Tirador",
        [(4, 6, brass), (4, 8, teal)],
        8,
        "Dos heridas. El tirador cae.",
    )
    p.texto(
        293,
        "Ya puedes abrir la verja. El guardia está en D2, a un paso de ti, y le queda una vida. En tu mano todavía tienes el 2.",
        358,
    )
    p.texto(
        379,
        "¿Gastas el 2 en el guardia o lo guardas para defenderte del virote de 8?",
        431,
        pine,
        "b",
    )
    p.boton(454, "Golpear al guardia", 27, pine, "Gastaría el 2 en el segundo hachazo.")
    p.boton(
        519,
        "Abrir y defenderme",
        28,
        vino,
        "Pongo el 2 sobre Bran al recibir el disparo.",
    )

    p.pagina("La verja   /   Atacar", "Nadie te sigue")
    p.cuenta(
        100,
        "Si golpeas al guardia",
        [(2, 4, brass), (4, 8, teal)],
        6,
        "Cae el guardia. Se agota tu Acción.",
    )
    p.texto(
        221,
        "La verja se abre. El virote te alcanza sin dados para defenderte. Con 8 de Presión frente a CD 7 pierdes una vida. Te quedan 7 de 8.",
        292,
    )
    p.filete(20, 304, 320)
    p.mark(20, 331, "Ahora cambia el primer d8", teal, n=10)
    p.texto(
        360,
        "Imagina que el hacha sacó un 1. Tu 4 y ese 1 solo quitan una vida al tirador. Aún puedes usar el 2 para volver a golpearle.",
        425,
    )
    p.texto(
        452,
        "¿Te gustó más elegir a quién atacar o tener una segunda oportunidad?",
        505,
        pine,
        "b",
    )
    p.boton(531, "Probar la defensa", 28)

    p.pagina("La verja   /   Defender", "El escudo aguanta")
    p.texto(
        108,
        "Se abre la verja. El mecanismo dispara. Coges el 2 de Acción que te quedaba y lo colocas sobre Bran.",
        165,
    )
    p.talla(20, 183, 320, 99, sage, piedra)
    p.mark(34, 204, "Virote", pine, n=10)
    p.txt(49, 244, "8", 22, "h", pine, "c")
    p.txt(84, 242, "−", 19, "b", pine, "c")
    p.die(120, 235, 2, 4, 19, brass)
    p.txt(159, 242, "=", 19, "b", pine, "c")
    p.txt(194, 244, "6", 22, "h", pine, "c")
    p.rule(228, 211, 228, 257, pine, 0.5)
    p.txt(284, 242, "CD 7", 18, "h", pine, "c")
    p.texto(
        313,
        "El disparo se queda a un punto de herirte. Conservas tus 8 vidas. El guardia sigue en D2, a una casilla de ti.",
        380,
    )
    p.texto(
        400,
        "Si el guardia actuara antes que tú en la próxima ronda, ¿habrías gastado ese 2 en el hacha?",
        460,
        pine,
        "b",
    )
    p.boton(474, "Ver el segundo golpe", 27)
    p.boton(531, "Volver al reto de la verja", 24, vino)


if __name__ == "__main__":
    p = Cantera()
    portada(p)
    mapa(p)
    elegir(p)
    origen(p)
    desenlaces(p)
    contraste(p)
    brecha(p)
    alternativas(p)
    verja(p)
    assert p.n == N
    p.done()
