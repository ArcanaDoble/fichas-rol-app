"""Una ronda guiada. PDF vertical con elecciones internas, sin conexión ni Javascript."""

import sys
from pathlib import Path
from random import Random

from tipos import (
    P,
    bg,
    brass,
    gold,
    grey,
    ink,
    light,
    pale,
    pine,
    red,
    rust,
    sage,
    tan,
    teal,
    wd,
)

# El estudio mantiene los cálculos sin dependencias de maquetación.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ronda import PLANES, verificar

W, H = 360, 614
datos = verificar()


class Libro(P):
    def __init__(self):
        super().__init__("Velada-El-dos-de-Mara", "Velada  /  El dos de Mara")
        self.w, self.h = W, H
        self.c.setPageSize((W, H))
        self.c._doc.Catalog.setPageLayout("SinglePage")

    def inicio(self, capitulo, titulo):
        if self.n:
            self.c.showPage()
        self.n += 1
        self.c.bookmarkPage(str(self.n))
        self.c.addOutlineEntry(f"{self.n}   {titulo}", str(self.n))
        self.rect(0, 0, W, H, bg)
        self.rect(0, 0, W, 35, pine)
        self.compass(27, 17, 11, light, tan)
        self.mark(46, 21, "VELADA", light, n=10)
        self.txt(W - 21, 21, capitulo, 11.3, "b", light, "r", 0.35, 188)
        self.rule(0, 36, W, col=gold, grosor=0.9)
        n = 22.8
        while wd(titulo, n, "h") > W - 42:
            n -= 0.25
        self.txt(21, 70, titulo, n, "h", pine, limit=W - 42)
        self.rule(21, H - 38, W - 21, col=tan)
        self.txt(21, H - 16, "El dos de Mara", 11.6, "i", grey)
        self.txt(W - 21, H - 16, f"{self.n:02}   /   13", 11.6, "b", pine, "r")
        if self.n > 1:
            self.txt(205, H - 16, "Volver al inicio", 11.4, "b", teal, "c")
            self.rule(166, H - 14, 244, col=teal, grosor=0.39)
            self.link("Volver al inicio", 1, 149, H - 35, 260, H - 1)

    def leer(self, y, t, fin, tam=14.2, f="s", cl=ink, lead=17.8):
        return self.para(22, y, W - 44, t, tam, f, cl, lead, fin)

    def link(self, label, num, x, y, x2, y2):
        self.c.linkRect(label, str(num), (x, H - y2, x2, H - y), relative=0, thickness=0)

    def elegir(self, y, texto, destino, cl=teal):
        x, z = 19, W - 19
        self.pol(
            [
                (x, y + 6),
                (x + 6, y),
                (z - 6, y),
                (z, y + 6),
                (z, y + 40),
                (z - 6, y + 46),
                (x + 6, y + 46),
                (x, y + 40),
            ],
            cl,
        )
        self.diamond(32, y + 23, 4, tan)
        self.txt(45, y + 28, texto, 14.4, "b", pale, limit=235)
        self.rule(282, y + 10, 282, y + 36, tan)
        self.txt(302, y + 27, str(destino), 13.3, "b", light, "c")
        self.pol([(321, y + 18), (328, y + 23), (321, y + 28)], tan)
        self.link(f"{texto}. Página {destino}", destino, x, y, z, y + 46)

    def baraja(self, y, piezas, etiqueta, tono=pine):
        self.mark(22, y, etiqueta, tono, n=9.9, lim=318)
        for i, (lados, numero, titulo, color) in enumerate(piezas):
            k = 316 / len(piezas)
            x = 22 + k * (i + 0.5)
            self.die(x, y + 34, numero, lados, 22, color)
            self.txt(x, y + 75, titulo, 12.1, "b", color, "c", limit=k - 4)
        self.rule(22, y + 87, 338, col=tan)

    def mapa(self, y, actua):
        """Dos filas de la pasarela. Todos los avisos ya se han repartido."""
        c = 44
        x = 26
        for i in range(7):
            self.txt(x + (i + 0.5) * c, y - 7, chr(65 + i), 10.4, "b", grey, "c")
        ran = Random(565)
        for j in range(2):
            for i in range(7):
                a = x + i * c
                b = y + c * j
                self.rect(a, b, c, c, ran.choice(("#f7eddc", "#f2e7d4", "#f6ebd9")), brass, 0.51)
                for k in range(1, 4):
                    self.rule(a, b + 11 * k, a + c, col="#d2baa0", grosor=0.4)
                for k in range(8):
                    h = ran.uniform(2, 42)
                    g = ran.uniform(1, 25)
                    self.rule(
                        a + g,
                        b + h,
                        a + g + ran.uniform(4, 17),
                        b + h + ran.uniform(-0.7, 0.7),
                        "#d5baa2",
                        0.33,
                    )
                for h in (3, 41):
                    for g in (4, 40):
                        self.circle(a + g, b + h, 0.68, brass)
            self.txt(15, y + 26 + j * c, 3 + j, 12, "b", pine, "c")
        for i, j, lab, color in [
            (3 if actua else 1, 0, "B", teal),
            (1, 1, "M", teal),
            (4, 0, "O", red),
            (4, 1, "L", red),
            (6, 1, "A", red),
        ]:
            a = x + (i + 0.5) * c
            b = y + (j + 0.5) * c
            self.circle(a + 1, b + 2, 16, "#bfa67f")
            self.circle(a, b, 16, color, pine, 0.55)
            self.circle(a, b, 14, None, tan, 0.75)
            self.txt(a, b + 5, lab, 15.2, "h", pale, "c")
        if actua:
            self.rule(x + c * 1.50, y + c * 0.5, x + c * 2.83, col=teal, grosor=1.5, dash=[3, 2])
            self.pol([(x + c * 2.82, y + 16), (x + c * 3.04, y + 22), (x + c * 2.82, y + 28)], teal)
        self.rect(x - 2.5, y - 2.5, c * 7 + 5, c * 2 + 5, None, gold, 0.82)


def abrir(p):
    p.inicio("Ronda guiada   /   Variante B", "El dos de Mara")
    p.leer(
        98,
        "El barco zarpa en cuatro rondas. Jugad la primera. Tú llevas a Mara. Alguien más puede llevar a Bran. Si juegas a solas, decides por ambos.",
        141,
    )
    p.mapa(173, False)
    p.leer(
        288,
        "Bran (B) y Mara (M) tienen 6 de Vida cada uno. El máster ya ha anunciado quién va a por quién.",
        311,
        13.8,
    )
    for i, (r, h, c, a) in enumerate(
        [("Ogro", "Bran", 6, 3), ("Arco", "Mara", 5, 2), ("Lanza", "Bran", 5, 2)]
    ):
        y = 338 + i * 22
        p.txt(24, y, r, 13.7, "b", red)
        p.txt(93, y, h, 13.7, "b", teal)
        p.txt(165, y, f"Cifra {c}", 13, "s", ink)
        p.txt(333, y, f"Pierde {a} de Vida", 13, "s", ink, "r")
    p.rule(22, 394, 338, col=tan)
    p.leer(
        416,
        "Su cifra sirve para herirlo y para parar su ataque. Al final solo atacan los que sigan en pie.",
        444,
        13.9,
    )
    p.leer(
        464,
        "Toca una respuesta o ve a su página. No necesitas dados. Las tiradas están preparadas.",
        495,
        12.55,
        "i",
        grey,
        16.3,
    )
    p.elegir(512, "Que empiece Bran", 2)


def ogro(p):
    p.inicio("1    /    El turno de Bran", "Bran se adelanta")
    p.leer(
        98,
        "Bran avanza dos casillas y paga un 6 para golpear al ogro. Su d12 de arma saca un 4.",
        129,
    )
    p.mapa(156, True)
    p.baraja(
        276,
        [(10, 6, "Bran", teal), (12, 4, "Su arma", teal), (6, 2, "Mara", rust)],
        "El ogro tiene cifra 6 y 6 de Vida",
    )
    p.leer(
        388,
        "El 6 ya le quita 1. Mara ve al ogro y su arco llega. Puede unir su 2 al 4 para quitarle otra Vida.",
        410,
    )
    p.leer(
        434,
        "Mara tiene un 7, un 5 y ese 2. Si lo entrega ahora, no podrá gastarlo luego. Ella decide.",
        457,
        13.7,
        "i",
        pine,
        17.1,
    )
    p.elegir(471, "Le doy mi 2 a Bran", 3)
    p.elegir(522, "Me guardo el 2", 4)


def mara(p, cedio):
    p.inicio("2    /    El turno de Mara", "Ya he dado el 2" if cedio else "Aún tengo el 2")
    n = 4 if cedio else 5
    p.leer(
        98,
        f"Al ogro le quedan {n} de Vida. Mara avanza de B4 a C4 para disparar al rival de la lanza, en E4. Tiene 3 de Vida y va a por Bran.",
        142,
    )
    piezas = [(10, 7, "Ataque", teal), (8, 5, "¿Lo guardo?", rust)]
    if not cedio:
        piezas.append((6, 2, "Ataque", teal))
    p.baraja(176, piezas, "Dados que le quedan a Mara")
    p.leer(
        289,
        "La lanza tiene cifra 5. Cada dado que llegue causa una herida. Dos dados pequeños que juntos lleguen también causan una. Usa cada dado una sola vez.",
        346,
    )
    p.leer(
        379,
        "Apuesta antes de tirar el d12. Si guardas el 5, podrás parar el disparo que viene hacia ti. Si lo gastas, arriesgas 2 de Vida.",
        433,
        14.4,
        "s",
        pine,
    )
    p.elegir(
        471, "Gasto el 7 y guardo el 5" if cedio else "Gasto 7 y 2, guardo el 5", 5 if cedio else 7
    )
    p.elegir(522, "Gasto el 7 y el 5" if cedio else "Gasto mis tres dados", 6 if cedio else 8)


def vuelta(p, arriesga):
    p.inicio("3    /    Vuelve a elegir Bran", "El d12 de Mara da un 3")
    datos_m = (
        "El 7 y el 5 hacen dos heridas. Al rival de la lanza le queda 1 de Vida."
        if arriesga
        else "El 7 hace una herida. Al rival de la lanza le quedan 2 de Vida. Mara tiene el 5 para defenderse."
    )
    p.leer(98, datos_m, 144)
    p.baraja(
        174,
        [(12, 3, "Arma de Mara", rust), (6, 2, "Bran", teal), (8, 4, "Bran", teal)],
        "A la lanza se le hiere con un 5",
    )
    texto = (
        "Bran está al lado. Si une su 2 al 3 de Mara, la lanza cae antes de atacar."
        if arriesga
        else "Bran está al lado. Su 2 junto al 3 de Mara causa otra herida. La lanza todavía podría atacar."
    )
    p.leer(291, texto, 336)
    p.leer(
        374,
        "Bran necesita su 4 y su 2 juntos para parar al ogro. Si paga con cualquiera de ellos se queda sin defensa. ¿Qué hace?",
        432,
        14.4,
        "s",
        pine,
    )
    p.elegir(471, "Le doy mi 2 a Mara", 11 if arriesga else 9)
    p.elegir(522, "Me cubro con el 4 y el 2", 12 if arriesga else 10)


FINALES = {
    7: (
        "Dos defensas",
        "El d12 de Mara da 3. Su 7 hiere y el 2 que guardó se une al 3 para herir de nuevo. La lanza conserva 1 de Vida.",
    ),
    8: (
        "Una carga menos",
        "El d12 de Mara da 3. El 7 y el 5 hieren por separado. Su 2 y el 3 juntos hacen la tercera herida. Cae el rival de la lanza.",
    ),
    9: (
        "El precio de dos favores",
        "El 2 de Bran junto al 3 de Mara deja a la lanza con 1 de Vida. Habéis herido más a los dos rivales, pero ambos contraatacan.",
    ),
    10: (
        "A cubierto",
        "Mara conserva el 5, Bran se guarda sus dos dados. El 3 del d12 queda suelto. El rival de la lanza sigue con 2 de Vida.",
    ),
    11: (
        "Dos favores y una baja",
        "Mara gastó su 5 para atacar. El 2 de Bran completa el 3. Acabáis con la lanza antes de que pueda atacar. Ahora nadie puede parar.",
    ),
    12: (
        "Bran conserva su defensa",
        "El 3 de Mara queda sin pareja. La lanza tiene 1 de Vida. Bran conserva ambos dados y Mara ha gastado los suyos.",
    ),
}


def final(p, numero):
    titulo, texto = FINALES[numero]
    p.inicio("Fin de la primera ronda", titulo)
    p.leer(98, texto, 161)
    final = datos[numero]
    _, apuesta, ayuda = PLANES[numero]
    p.mark(22, 183, "Los que siguen en pie responden", teal, lim=318)
    lineas = [
        ("Ogro", "Bran tiene solo un 4. Pierde 3." if ayuda else "Bran para con 4 y 2. Suman 6."),
        (
            "Arco",
            "Mara ya gastó el 5. Pierde 2." if 5 in apuesta else "Mara para con el 5 que guardó.",
        ),
        (
            "Lanza",
            "No llega a atacar. Ha caído."
            if not final.lanza
            else "Sin defensa, Bran pierde 2 más."
            if ayuda
            else "Bran ya no puede parar. Pierde 2.",
        ),
    ]
    for j, (r, d) in enumerate(lineas):
        y = 211 + j * 31
        p.txt(22, y, r, 14.4, "b", rust)
        p.txt(92, y, d, 13.8, "s", ink, limit=245)
        p.rule(22, y + 9, 338, col=tan)
    p.rect(20, 300, 320, 86, sage)
    for i, (h, vida) in enumerate((("Bran", final.bran), ("Mara", final.mara))):
        x = 33 + 157 * i
        p.txt(x, 325, h, 14.7, "h", pine)
        p.txt(x + 132, 325, f"{vida} / 6", 14.7, "b", pine, "r")
        for c in range(6):
            p.circle(x + 9 + c * 23, 357, 8, teal if c < vida else pale, teal, 0.68)
    p.leer(
        409,
        f"Vida rival   /   Ogro {final.ogro}   ·   Arco {final.arco}   ·   Lanza {final.lanza}",
        428,
        13.4,
        "b",
        rust,
    )
    p.leer(445, "Empieza otra ronda. ¿A quién iríais a buscar?", 457, 12.7, "i", grey)
    p.elegir(471, "Comparar con otras decisiones", 13)
    p.elegir(522, "Volver al primer 2", 2)


def debate(p):
    p.inicio("Después de jugar", "¿Volverías a prestarlo?")
    p.leer(
        98,
        "Mismas caras, seis finales. Cada fila indica la Vida que queda tras los ataques. El arquero siempre conserva sus 3 de Vida.",
        141,
    )
    p.row(
        165,
        ("Página", "Bran", "Mara", "Ogro", "Lanza"),
        [64, 63, 63, 63, 65],
        ht=29,
        x=21,
        fsize=12.4,
        head=True,
        left=(),
    )
    for i, (pag, d) in enumerate(datos.items()):
        y = 194 + 28 * i
        p.row(
            y,
            (str(pag), str(d.bran), str(d.mara), str(d.ogro), str(d.lanza)),
            [64, 63, 63, 63, 65],
            ht=28,
            x=21,
            fsize=13.7,
            mark=0,
            left=(),
            tintrow=i % 2 == 1,
        )
        p.link(f"Ver final de la página {pag}", pag, 21, y, 339, y + 28)
    p.leer(
        389,
        "Toca una fila para leer ese final. En el 8, Mara se guardó su 2. En el 11 se ayudaron los dos. En ambos cae la lanza. ¿Os merece la pena herir más al ogro?",
        448,
        13.7,
        "s",
        ink,
        17.1,
    )
    p.leer(
        481,
        "Imagina que el d12 de Mara muestra un 5. ¿Para qué habría servido su 2?",
        508,
        12.6,
        "i",
        pine,
        16.3,
    )
    p.elegir(522, "Repetir sin cambiar las caras", 2)


if __name__ == "__main__":
    p = Libro()
    abrir(p)
    ogro(p)
    mara(p, True)
    mara(p, False)
    vuelta(p, False)
    vuelta(p, True)
    for i in FINALES:
        final(p, i)
    debate(p)
    p.done()
