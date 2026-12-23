"""Hojas A4 de Bran. Arte original de la mesa y dibujo vectorial a escala."""

import sys
from math import cos, pi, sin
from pathlib import Path

from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from tipos import P, brass, gold, grey, ink, light, pine, red, sage, tan, teal

LAB = Path(__file__).resolve().parents[1]
ARTE = LAB.parents[2] / "public" / "canvas3d" / "box"
sys.path.insert(0, str(LAB / "bran"))
import ensayo

vino = "#67261f"
cobre = "#bb713b"
crema = "#faf4e5"
rosa = "#f3ddd0"
piedra = "#d1c7b1"
oscuro = "#152e2b"
BLANCO = "#ffffff"


class Hoja(P):
    def talla(self, x, y, w, h, fondo, borde=None, radio=6, trazo=0.7):
        d = radio
        self.pol(
            [
                (x + d, y),
                (x + w - d, y),
                (x + w, y + d),
                (x + w, y + h - d),
                (x + w - d, y + h),
                (x + d, y + h),
                (x, y + h - d),
                (x, y + d),
            ],
            fondo,
            borde,
            trazo,
        )

    def sello(self, nombre, x, y, r):
        """La moneda enmarca la ilustración del proyecto sin deformarla."""
        self.circle(x, y + 1, r + 2.6, oscuro)
        self.circle(x, y, r + 2, tan, brass)
        self.circle(x, y, r, None, oscuro, 1.4)
        c = self.c
        c.saveState()
        p = c.beginPath()
        p.circle(x, self.h - y, r - 0.6)
        c.clipPath(p, stroke=0)
        img = ImageReader(str(ARTE / (nombre + ".webp")))
        w, h = img.getSize()
        alto = r * 2 * h / w
        c.drawImage(
            img, x - r, self.h - y + r + (alto - 2 * r) * 0.1 - alto, r * 2, alto
        )
        c.restoreState()
        for i in range(32):
            a = i * pi / 16
            self.rule(
                x + (r + 1) * cos(a),
                y + (r + 1) * sin(a),
                x + (r + 2) * cos(a),
                y + (r + 2) * sin(a),
                brass,
                0.48,
            )

    def filete(self, x, y, w, c=gold):
        self.rule(x, y, x + w / 2 - 7, col=c)
        self.rule(x + w / 2 + 7, y, x + w, col=c)
        self.diamond(x + w / 2, y, 4.5, c)

    def placa(self, x, y, w, h, lado, fondo, t, n, subtitulo=""):
        self.talla(x, y, w, h, fondo, lado, 6)
        self.talla(x + 2.7, y + 2.7, w - 5.4, h - 5.4, None, tan, 4, 0.45)
        self.txt(
            x + w / 2,
            y + h * 0.5 + n * 0.3 - (6 if subtitulo else 0),
            t,
            n,
            "h",
            light,
            "c",
            limit=w - 14,
        )
        if subtitulo:
            self.txt(
                x + w / 2,
                y + h * 0.5 + 13,
                subtitulo,
                10.1,
                "b",
                tan,
                "c",
                limit=w - 14,
            )

    def caja_dado(self, x, y, ancho, s, color=grey):
        self.talla(x, y, ancho, ancho, BLANCO, color, 5, 0.9)
        self.talla(x + 3, y + 3, ancho - 6, ancho - 6, None, piedra, 3, 0.45)
        self.txt(
            x + ancho / 2,
            y + ancho / 2 + 4.5,
            s,
            14.5,
            "h",
            color,
            "c",
            limit=ancho - 6,
        )

    def flecha(self, x, y, x2, color):
        self.rule(x, y, x2 - 4, y, color, 1.8)
        self.pol(
            [(x2 - 8, y - 4.7), (x2 + 1, y), (x2 - 8, y + 4.7), (x2 - 5, y)], color
        )

    def fila(self, x, y, w, num, titulo, texto, fin, color=teal, tam=11.6):
        self.icon(x + 10, y - 4, 10.2, num, color)
        self.txt(x + 28, y, titulo, 14.2, "h", color, limit=w - 29)
        return self.para(x + 28, y + 16, w - 28, texto, tam, "s", ink, tam * 1.22, fin)

    def abre(self, titulo, lado):
        if self.n:
            self.c.showPage()
        self.n += 1
        self.c.bookmarkPage(str(self.n))
        self.c.addOutlineEntry(titulo, str(self.n))
        self.rect(0, 0, self.w, self.h, BLANCO)
        self.compass(41, 32, 11)
        self.mark(60, 35, "Velada    /    El cuerno de la cantera", pine, n=10)
        self.mark(563, 35, lado, brass, "r", 9.5, 207)
        self.rule(30, 48, 565, col=gold)
        self.rule(30, 50.5, 565, col=tan, grosor=0.35)
        self.rule(30, 794, 565, col=gold)
        self.txt(
            30,
            812,
            "Ensayo de nivel 1   /   Maestro 0.2.42   /   Imprime al 100 %",
            10,
            "s",
            grey,
        )
        self.rule(390, 808, 390 + 25 * mm, col=brass)
        for x in (390, 390 + 25 * mm):
            self.rule(x, 805, x, 811, brass)
        self.txt(467, 812, "25 mm", 9.5, "s", grey)
        self.txt(564, 813, f"{self.n}  /  5", 12, "h", pine, "r")


def ficha(p):
    p.abre("Bran. Ficha de mesa", "Hoja de personaje")
    p.sello("barbaro", 93, 120, 55)
    p.txt(168, 86, "Bran", 29, "h", pine)
    p.mark(254, 83, "Bárbaro   /   Nivel 1", red, n=10)
    p.txt(168, 108, "«Que golpee si se atreve».", 13.6, "i", vino)
    p.txt(168, 133, "Vida", 11.6, "b", pine)
    for i in range(8):
        p.talla(197 + i * 18, 121, 15, 15, None, red, 2)
    p.txt(
        352,
        133,
        "CD 7    ·    Movimiento 2    ·    Iniciativa +2",
        11.3,
        "b",
        pine,
        limit=214,
    )
    p.txt(
        168,
        154,
        "Hacha de batalla d8   /   Escudo común   /   Gambesón",
        12.1,
        "b",
        ink,
    )
    p.para(
        168,
        170,
        395,
        "A una casilla, el hacha causa Sangrado si hiere. El gambesón neutraliza Conmoción. Suma el escudo a la CD 6 del gambesón para tener CD 7.",
        10.9,
        "s",
        grey,
        12.5,
        186,
    )
    p.filete(30, 200, 535)
    p.mark(30, 221, "Acción", pine, n=10.4)
    p.mark(307, 221, "Gastados", grey, n=10.4)
    lado = 23 * mm
    for i, t in enumerate(("d8", "d6", "d4")):
        p.caja_dado(30 + i * 78, 232, lado, t, teal)
    p.flecha(262, 264, 294, brass)
    p.talla(307, 232, 257, lado, "#f5f2ea", piedra)
    p.para(
        30,
        315,
        535,
        "Tira los tres al iniciar la ronda. Al atacar, suma uno o varios al d8 de hacha. Si te atacan, resta los que quieras de los que te quedan. Cada múltiplo de la CD quita una Vida.",
        11.9,
        "s",
        ink,
        14.8,
        334,
    )
    p.talla(30, 348, 254, 119, sage, teal)
    p.talla(309, 348, 255, 119, rosa, vino)
    p.mark(157, 368, "Furia lista", pine, "c", 10.1)
    p.mark(436, 368, "Expuesto", vino, "c", 10.1)
    for x, etiqueta, col in [
        (157, "Se suma a tu golpe", pine),
        (436, "Se suma al golpe que recibes", vino),
    ]:
        for dx in (-39, 39):
            p.caja_dado(x + dx - lado / 2, 377, lado, "d6", col)
        p.txt(x, 457, etiqueta, 11, "i", col, "c")
    p.txt(30, 498, "Prueba una Furia cada vez", 18.4, "h", pine)
    p.txt(564, 497, "A y B sustituyen el apartado 9.3.3", 10.5, "i", grey, "r")
    p.fila(
        30,
        527,
        535,
        "A",
        "Pego primero",
        "Empieza el combate con dos d6 listos. Antes de tirar el arma, añade los que quieras. Súmalos y pásalos a Expuesto sin girarlos. El próximo ataque enemigo contra ti suma esas caras antes de tu defensa. Después vuelven a estar listos, incluso si te defendiste.",
        584,
        vino,
    )
    p.fila(
        30,
        608,
        535,
        "B",
        "Te lo devuelvo",
        "Empieza con dos d6 fuera de la hoja. Antes de que un enemigo tire contra ti, puedes darle uno de fuera. Lo suma a su golpe. Al terminar, ponlo en Furia lista tal como cayó. Al atacar puedes sumar una o ambas caras. Devuelve los usados fuera de la hoja.",
        667,
    )
    p.para(
        30,
        682,
        535,
        "Usa dos d6 de otro color. Conservan su posición entre rondas. Añádelos antes de tirar el arma, solo en cuerpo a cuerpo o al arrojarla. El arma conserva sus rasgos. Los rojos nunca generan Crítico.",
        11.4,
        "b",
        pine,
        14,
        700,
    )
    p.filete(30, 713, 535)
    p.txt(30, 736, "Arrollar   /   Prueba aparte", 14, "h", vino)
    p.para(
        30,
        752,
        535,
        "Una vez por turno, con un paso de movimiento básico, empuja una casilla en línea recta a un enemigo estándar solo o una carga suelta. Ocupa su sitio. El destino debe estar libre y ser transitable. Fuera de combate mueves tú solo un carro que requeriría a dos. Si está encadenado, aún necesitas romper la cadena.",
        11.35,
        "s",
        ink,
        13.5,
        782,
    )


def tablero(
    p,
    x=48,
    y=150,
    s=25 * mm,
    barrido=False,
    movil=False,
    resuelto=False,
    despliegue=None,
    vacio=False,
    mini=False,
    verja=False,
):
    for i, letra in enumerate("ABCDE"):
        p.mark(x + (i + 0.5) * s, y - 8, letra, grey, "c", 9.5)
    for j in range(3):
        p.txt(x - 14, y + (j + 0.5) * s + 3.8, str(j + 1), 10, "b", grey, "c")
        for i in range(5):
            a, b = x + s * i, y + s * j
            if j != 1 and i in (0, 1, 4):
                p.rect(a, b, s, s, "#e4e0d5", piedra, 0.5)
                for k in range(1, 6):
                    t = s * k / 6
                    p.rule(a + t, b, a + s, b + s - t, piedra, 0.47)
                    p.rule(a, b + t, a + s - t, b + s, piedra, 0.47)
                p.rule(a, b, a + s, b + s, piedra, 0.47)
                continue
            p.rect(
                a,
                b,
                s,
                s,
                crema if i == 2 and j == 1 and not (vacio or despliegue) else BLANCO,
                piedra,
                0.6,
            )
            for dx, dy in ((0, 0), (0, s), (s, 0), (s, s)):
                p.diamond(a + dx, b + dy, 2, brass)
    p.talla(x - 3, y - 3, 5 * s + 6, 3 * s + 6, None, brass, 3)
    if vacio:
        return
    if verja:
        p.talla(x + 2 * s + 3, y + s + 3, s - 6, s - 6, crema, brass, 5, 1.3)
        p.talla(x + 2 * s + 5, y + s + 5, s - 10, s - 10, None, tan, 4, 0.7)
    if despliegue:
        nombres = ("barbaro", "enemigo-duende", "arco-corto", "arco-corto")
        rotulos = ("BRAN", "GUARDIA", "2 VIDAS", "1 VIDA")
        if verja:
            nombres, rotulos = nombres[:3], ("BRAN", "1 VIDA", "2 VIDAS")
        for pos, nombre, t in zip(
            despliegue,
            nombres,
            rotulos,
            strict=True,
        ):
            centro = x + s * ("ABCDE".index(pos[0]) + 0.5)
            arriba = y + s * (int(pos[1]) - 1)
            if mini:
                p.sello(nombre, centro, arriba + s * 0.5, s * 0.34)
                continue
            p.sello(nombre, centro, arriba + s * 0.41, s * 0.26)
            p.mark(
                centro,
                arriba + s * 0.89,
                t,
                pine if nombre == "barbaro" else vino,
                "c",
                7.6 if movil else 8.5,
            )
        return
    for i, nombre, t in [
        (2 if resuelto else 0, "barbaro", "BRAN"),
        (3 if resuelto else 2, "enemigo-duende", "GUARDIA" if barrido else "VIGÍA"),
    ]:
        centro = x + s * (i + 0.5)
        p.sello(nombre, centro, y + s * 1.41, s * 0.26)
        p.mark(
            centro,
            y + s * 1.89,
            t,
            pine if nombre == "barbaro" else vino,
            "c",
            7.6 if movil else 8.5,
        )
    if not resuelto:
        p.flecha(x + s * 1.15, y + s * 1.5, x + s * 1.83, brass)
        if not barrido:
            p.flecha(x + s * 3.13, y + s * 1.5, x + s * 3.84, vino)
    if barrido:
        for j, t in [(0, "2 VIDAS"), (2, "1 VIDA")]:
            p.sello("arco-corto", x + s * 3.5, y + s * (j + 0.41), s * 0.26)
            p.mark(x + s * 3.5, y + s * (j + 0.89), t, vino, "c", 7.6 if movil else 8.5)
        if resuelto:
            for signo in [-1, 1]:
                p.rule(
                    x + s * 2.8,
                    y + s * (1.5 + signo * 0.3),
                    x + s * 3.04,
                    y + s * (1.5 + signo * 0.54),
                    vino,
                    1.7,
                )
                p.diamond(x + s * 3.04, y + s * (1.5 + signo * 0.54), 3.0, vino)


def sala(p):
    p.abre("El cuerno de la cantera. Escena", "Guía de mesa")
    p.txt(30, 86, "Que no suene el cuerno", 26, "h", pine)
    p.txt(
        30,
        108,
        "Abate al vigía y sigue en pie tras la segunda flecha.",
        12.8,
        "i",
        vino,
    )
    p.sello("enemigo-duende", 531, 87, 30)
    tablero(p)
    p.mark(422, 158, "La escena", teal, n=10)
    p.para(
        422,
        178,
        142,
        "Bran tiene 2 de sus 8 vidas. Sus dados muestran 6, 4 y 2.",
        11.9,
        "s",
        ink,
        14,
        218,
    )
    p.para(
        422,
        235,
        142,
        "El vigía ya actuó. Le quedan 3 vidas y CD 4. No puede defenderse.",
        11.9,
        "s",
        ink,
        14,
        282,
    )
    p.para(
        422,
        306,
        142,
        "Dos arqueros disparan desde fuera del plano. Cada flecha tiene Presión 8. Sin Amenaza ni cobertura.",
        11.5,
        "s",
        ink,
        13.4,
        365,
    )
    p.fila(
        30,
        394,
        535,
        "1",
        "Primera flecha",
        "Defiende con tu 6. En B y con la regla actual, acepta el riesgo antes del disparo. El d6 extra sale 2. En las tres versiones conservas tus 2 vidas, el 4 y el 2 de Acción.",
        446,
    )
    p.fila(
        30,
        462,
        535,
        "2",
        "Entra en la cantera",
        "Avanza de A2 a B2. Con tu segundo paso, arrolla al vigía de C2 a D2 y ocupa C2. Quedas a una casilla, a distancia de hacha. Para aislar la Furia, repite esta apertura en las tres pasadas.",
        517,
    )
    p.fila(
        30,
        532,
        535,
        "3",
        "Elige antes de leer las caras",
        "¿Qué dados de Acción y de Furia pondrás sobre el vigía? El primer hachazo saca 4. Cada dado de Furia que tires al atacar saca 4. Con B conservas el 2 recibido. Si te queda Acción puedes atacar otra vez. El segundo hachazo saca 3.",
        595,
        vino,
    )
    p.fila(
        30,
        613,
        535,
        "4",
        "Segunda flecha",
        "El otro arquero dispara aunque el vigía haya caído. Con A, suma las caras de Expuesto. Para comparar, no desafíes a este arquero. Resta la Acción que te quede. Con 7 pierdes una Vida y con 14 caes. Repite con otra Furia.",
        671,
    )
    p.talla(30, 687, 534, 71, crema, tan)
    p.txt(43, 705, "Tercera pasada   /   Maestro 0.2.42", 12.2, "h", pine)
    p.para(
        43,
        721,
        507,
        "Empiezas a cero. Exponerte a la primera flecha da 1 de Furia aunque evites la herida. Gástala antes de un hachazo para añadir un d8 y darle Crítico. Solo puedes exponerte una vez por ronda. El ejercicio termina con la segunda flecha.",
        11,
        "s",
        ink,
        13.2,
        749,
    )
    p.txt(
        30,
        780,
        "Al repetir, prueba tiradas libres o retira al segundo arquero. ¿Cambia tu apuesta?",
        11.3,
        "i",
        vino,
    )


def brecha(p):
    assert ensayo.angulo_barrido(True) == {(3, 2)} and not ensayo.angulo_barrido(False)
    assert ((4, 5), (2, 3)) in ensayo.barridos()
    p.abre("Una brecha entre dos arqueros", "Prueba de Arrollar")
    p.txt(30, 86, "Una brecha y dos arqueros", 25, "h", pine)
    p.txt(
        30,
        108,
        "Otra escena. Tumba a los dos arqueros de un solo Barrido.",
        12.6,
        "i",
        vino,
    )
    p.sello("mandoble", 531, 87, 30)
    tablero(p, barrido=True)
    p.mark(422, 158, "Preparación", teal, n=10)
    p.para(
        422,
        179,
        142,
        "Empiezas con el mandoble a dos manos. Sin escudo, tu CD es 6. Aparta la Furia y los talentos.",
        11.6,
        "s",
        ink,
        14,
        240,
    )
    p.para(
        422,
        262,
        142,
        "Te quedan dos pasos y dos dados de Acción. El mandoble exige ambos.",
        11.6,
        "s",
        ink,
        14,
        308,
    )
    p.para(
        422,
        329,
        142,
        "Los dos arqueros tienen CD 4. Ya actuaron y no se defienden.",
        11.6,
        "s",
        ink,
        14,
        363,
    )
    p.fila(
        30,
        398,
        535,
        "1",
        "Busca desde dónde atacar",
        "Las franjas son roca. Una diagonal cuenta como un paso. Puedes compartir casilla con el guardia, pero al entrar en Duelo pierdes Barrido. Prueba primero sin Arrollar y luego con él.",
        447,
    )
    p.fila(
        30,
        463,
        535,
        "2",
        "Reparte el golpe",
        "Declara los dos blancos antes de tirar. Acerca a cada arquero los dados que le asignas, sin dividir ninguna cara. Cada uno resuelve su propia Presión. ¿Consigues quitar dos vidas en D1 y una en D3?",
        519,
    )
    for x, label, vals, color in [
        (110, "Acción", [4, 2], teal),
        (297, "Mandoble", [5, 3], brass),
    ]:
        p.mark(x, 539, label, color, "c", 9.8)
        for i, val in enumerate(vals):
            p.die(
                x - 36 + i * 72, 577, val, [6, 4][i] if color == teal else 8, 24, color
            )
    p.para(
        408,
        550,
        152,
        "Si usas dados reales, déjalos junto al borde de cada arquero.",
        11.6,
        "i",
        grey,
        15,
        601,
    )
    p.filete(30, 623, 534)
    p.txt(30, 649, "Comprueba el paso", 14.2, "h", vino)
    p.para(
        30,
        667,
        534,
        "Ve a B2 y arrolla de C2 a D2. Te quedas en C2 sin Duelo, a una diagonal de cada arquero. El 4 y el 5 hacen 9 al del norte. El 2 y el 3 hacen 5 al del sur. Hay cuatro repartos válidos.",
        11.8,
        "s",
        ink,
        14.6,
        699,
    )
    p.talla(30, 710, 534, 67, crema, tan)
    p.txt(43, 729, "Fuera del combate", 12.2, "h", pine)
    p.para(
        43,
        747,
        507,
        "Cambia al guardia por un carro de mineral suelto. Bran lo aparta él solo. Ahora encadena el carro. ¿Gastáis Fuerza para romper la cadena o buscáis cómo abrir el candado sin hacer ruido?",
        11.4,
        "s",
        ink,
        14,
        766,
    )


def mapa_libre(p):
    p.abre("La cantera. Mapa libre", "Prueba sin soluciones")
    p.txt(30, 86, "Tu turno en la cantera", 26, "h", pine)
    p.txt(
        30,
        108,
        "Derriba a ambos arqueros con un Barrido. Tienes dos pasos.",
        12.8,
        "i",
        vino,
    )
    p.sello("barbaro", 531, 87, 30)
    tablero(p, vacio=True)
    p.mark(422, 158, "Las peanas", teal, n=10.4)
    p.para(
        422,
        179,
        142,
        "Coloca un dado para Bran en A2 y otro distinto para el guardia. Usa dos dados más con el 2 y el 1 hacia arriba para los arqueros.",
        11.6,
        "s",
        ink,
        14,
        269,
    )
    p.para(
        422,
        288,
        142,
        "En cada fila apunta la casilla de ataque que encuentres. Si hay varias, apúntalas todas. Si no ves ninguna, deja un guion.",
        11.5,
        "s",
        ink,
        13.4,
        365,
    )
    p.talla(30, 385, 534, 31, oscuro, oscuro)
    for pos, t in [
        (87, "Posición"),
        (183, "Guardia"),
        (249, "2 vidas"),
        (311, "1 vida"),
        (401, "Sin Arrollar"),
        (510, "Con Arrollar"),
    ]:
        p.mark(pos, 405, t, light, "c", 9.1)
    for i, (titulo, piezas) in enumerate(
        [
            ("La brecha", ["C2", "D1", "D3"]),
            ("El desvío", ["C2", "D1", "D2"]),
            ("Dos caminos", ["C1", "C2", "D3"]),
            ("Tu emboscada", ["", "", ""]),
        ]
    ):
        y = 416 + 29 * i
        if i % 2 == 0:
            p.rect(30, y, 534, 29, crema)
        p.txt(43, y + 19, titulo, 11.35, "b", pine)
        for pos, t in zip((183, 249, 311), piezas, strict=True):
            p.txt(pos, y + 19, t, 11.6, "b", vino, "c")
            if not t:
                p.rule(pos - 20, y + 21, pos + 20, col=tan)
        for pos in (401, 510):
            p.rule(pos - 43, y + 21, pos + 43, col=tan)
    p.fila(
        30,
        564,
        534,
        "1",
        "Busca el ángulo",
        "Las diagonales cuestan un paso. Evita la roca rayada. Compartir loseta con un enemigo es entrar en Duelo y perder Barrido. Para usarlo ambos arqueros deben quedar a una casilla de Bran.",
        612,
    )
    p.fila(
        30,
        627,
        534,
        "2",
        "Repite con Arrollar",
        "Una vez durante esos dos pasos, puedes ocupar la casilla de un enemigo solo empujándolo una casilla en la misma dirección. Debe haber sitio libre. No haces daño al empujar.",
        676,
        vino,
    )
    p.fila(
        30,
        691,
        534,
        "3",
        "Si llegas, golpea",
        "Usa el 4 y el 2 de Acción y el 5 y el 3 del mandoble. Reparte los cuatro dados enteros. Cada arquero debe recibir al menos uno y pierde una vida por cada 4 de Presión. Ninguno se defiende.",
        740,
    )
    p.txt(
        30,
        775,
        "¿Cuándo cambió tu plan? ¿Lo repetirías con otra arma?",
        12.4,
        "i",
        vino,
    )


def verja(p):
    p.abre("La verja. Con el hacha", "Prueba sin soluciones")
    p.txt(30, 86, "La verja de la cantera", 26, "h", pine)
    p.txt(
        30, 111, "Abate al tirador de D1 y acaba solo en la placa de C2.", 14, "i", vino
    )
    p.sello("barbaro", 535, 87, 27)
    tablero(p, despliegue=("A2", "C2", "D1"), verja=True)
    p.mark(422, 158, "En la mano", teal, n=10.4)
    p.para(
        422,
        180,
        142,
        "Acción 4 y 2. Hacha y escudo. Tus rivales tienen CD 4 y ya actuaron. El guardia puede vivir. Sin Furia.",
        11.6,
        "s",
        ink,
        14,
        266,
    )
    p.para(
        422,
        274,
        142,
        "Al abrir la verja recibes 8 de Presión de un virote. Resta los dados que gastes en defenderte. Tu CD es 7.",
        11.6,
        "s",
        ink,
        14,
        363,
    )
    p.fila(
        30,
        396,
        534,
        "1",
        "Juega sin Arrollar",
        "Puedes dividir tus dos pasos entre ataques. El hacha llega a tu casilla y las contiguas. Suma el dado o los dados que gastes al d8 del hacha, que hoy saca un 4 en cada golpe. Cada 4 de Presión causa una herida a un enemigo.",
        448,
    )
    p.fila(
        30,
        474,
        534,
        "2",
        "Vuelve a empezar con Arrollar",
        "Una vez por turno, al entrar en la casilla de un enemigo solo, puedes apartarlo una casilla en la misma dirección si queda libre. Ocupas su lugar. El empujón no causa daño. Juega con las mismas tiradas.",
        526,
        vino,
    )
    p.fila(
        30,
        551,
        534,
        "3",
        "Prueba de nuevo con tus dados",
        "Tira el d8 al golpear y anota cada cara en orden. Repite la escena con los mismos resultados. Si te falta el segundo, tíralo al atacar. Al abrir la verja pierdes una vida si te llegan 7 o más de Presión. El ensayo termina antes de aplicar Sangrado.",
        603,
    )
    p.talla(30, 620, 534, 31, oscuro, oscuro)
    for pos, t in [
        (88, "Intento"),
        (207, "Primer golpe"),
        (308, "Segundo"),
        (406, "Defensa"),
        (508, "¿Se abrió?"),
    ]:
        p.mark(pos, 640, t, light, "c", 8.8)
    for i, nombre in enumerate(("Sin Arrollar", "Con Arrollar", "Tirada libre")):
        y = 651 + 28 * i
        if i % 2 == 0:
            p.rect(30, y, 534, 28, crema)
        p.txt(43, y + 18, nombre, 11.4, "b", pine)
        for pos in (207, 308, 406, 508):
            p.rule(pos - 38, y + 21, pos + 38, col=tan)
    p.txt(
        30,
        767,
        "¿En qué momento te importó más apartar al guardia que derrotarlo?",
        12.4,
        "i",
        vino,
    )


if __name__ == "__main__":
    hoja = Hoja("Velada-Bran-mesa", "Bran  /  El cuerno de la cantera  /  Mesa")
    ficha(hoja)
    sala(hoja)
    brecha(hoja)
    mapa_libre(hoja)
    verja(hoja)
    hoja.done()
