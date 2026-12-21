"""Hojas A4 con campos AcroForm. Sin scripts, red, datos ni envíos."""

from heroes import puesto
from reportlab.lib.colors import HexColor as H
from tipos import P, bg, brass, grey, ink, line, pale, pine, rust, tan, teal, wd
from viaje import prueba, registro


class Hojas(P):
    def start(self, *args, **kw):
        kw["foot"] = "Velada    /    Hojas de mesa    /    Guardad una copia por partida"
        super().start(*args, **kw)

    def campo(self, x, y, w, h, nombre, descripcion, maximo=32, size=11, multi=False):
        self.c.acroForm.textfield(
            x=x,
            y=self.h - y - h,
            width=w,
            height=h,
            name=nombre,
            tooltip=descripcion,
            fillColor=H("#ffffff"),
            textColor=H(pine),
            borderWidth=0,
            borderColor=H(line),
            maxlen=maximo,
            fontName="Helvetica",
            fontSize=size,
            annotationFlags="print",
            fieldFlags="multiline" if multi else "",
        )

    def casilla(self, x, y, nom, desc, sz=9):
        self.c.acroForm.checkbox(
            x=x - 0.5,
            y=self.h - y - sz + 0.5,
            name=nom,
            tooltip=desc,
            size=sz,
            fieldFlags="",
            buttonStyle="check",
            fillColor=H("#ffffff"),
            borderColor=H(teal),
            textColor=H(pine),
            borderWidth=0.75,
            annotationFlags="print",
        )


def control(p):
    p.start(
        "Maestro   /   0.2.42   /   Control A",
        "Los dados de Bran",
        "Dos escenas independientes con resultados fijos. En la primera, empieza por defenderte.",
    )
    x, y, k = 44, 155, 33
    for i in range(7):
        p.txt(x + k * (i + 0.5), y - 6, chr(65 + i), 9.5, "b", teal, "c")
    for j in range(4):
        p.txt(x - 10, y + k * (j + 0.5) + 3, j + 1, 9.5, "b", teal, "c")
        for i in range(7):
            a, b = x + k * i, y + k * j
            loc = chr(i + 65) + str(j + 1)
            p.rect(a, b, k, k, "#f5f6ef" if (i + j) % 2 == 0 else bg, grey, 0.4)
            if loc in ("B4", "B1", "D3", "G3"):
                col = rust if loc in ("B1", "D3") else teal
                p.circle(a + k / 2, b + k / 2, 11, col)
                p.txt(
                    a + k / 2,
                    b + k / 2 + 4,
                    {"B4": "B", "B1": "G", "D3": "O", "G3": "M"}[loc],
                    11.7,
                    "h",
                    pale,
                    "c",
                )
            if loc == "C3":
                p.circle(a + k / 2, b + k / 2, 11, None, teal, 0.68)
                p.txt(a + k / 2, b + k / 2 + 4, "B", 11.6, "b", teal, "c")
            if loc == "G2":
                p.compass(a + k / 2, b + k / 2, 10, brass, rust)
    p.mark(306, 151, "Bran   /   Bárbaro de nivel 1", teal)
    p.para(
        306,
        171,
        250,
        "Vida 8. CD 7 por la cota. Furia 0. Maza d8 en mano. Mueve dos, en diagonal si quieres. El círculo vacío es tu segunda posición.",
        11.6,
        "s",
        ink,
        14.4,
        219,
    )
    p.para(
        306,
        238,
        250,
        "G es el goblin de B1. O es el ogro de D3. Mara espera en G3 con arco, junto al torno de G2. El espacio entre vosotros está libre.",
        11.5,
        "s",
        ink,
        14.1,
        285,
    )
    p.rule(36, 304, 559, col=tan)
    p.mark(36, 326, "Disponibles   /   deja tus dados sobre los círculos", teal, n=8.5)
    p.mark(359, 326, "Gastados", rust, n=8.5)
    for x, k, v in ((75, 8, 6), (176, 6, 4), (276, 4, 2)):
        p.circle(x, 372, 31, None, teal, 0.75)
        p.txt(x, 360, "d" + str(k), 10.6, "b", teal, "c")
        p.txt(x, 384, v, 20, "h", pine, "c")
    p.rect(359, 341, 199, 62, None, rust, 0.8)
    p.campo(365, 346, 187, 52, "a_pagados", "Dados que has gastado en este instante", 40, 11, True)
    p.lab(36, 438, "1   El disparo", 245)
    p.para(
        36,
        460,
        245,
        "Ronda 2. El goblin actúa antes que tú. Lanza 5 con su arco y añade 3. Resta los dados que quieras gastar. Pierdes 1 de Vida por cada 7 que queden. Evita la pérdida gastando lo mínimo. Nadie se expone.",
        11.5,
        "s",
        ink,
        14.3,
        539,
    )
    p.lab(312, 438, "2   La respuesta", 245, rust)
    p.para(
        312,
        460,
        245,
        "Ahora Bran está en C3. Conserva el 6 y el 4. Al ogro le quedan 2 de Vida, CD 7 y ya usó su acción. Apuesta ambos dados. La maza da 2. Suma todo y quita un bloque por cada 7. Para aquí, sin talentos ni otros efectos.",
        11.5,
        "s",
        ink,
        14.3,
        539,
    )
    for x, tag, nombre in [
        (36, "Qué te guardas", "a_libres"),
        (312, "Vida que le queda al ogro", "a_ogro"),
    ]:
        p.mark(x, 563, tag, teal, n=8.5)
        p.campo(x, 569, 245, 21, nombre, tag, 32, 11)
        p.rule(x, 592, x + 245, col=grey)
    p.call(
        36,
        616,
        523,
        95,
        "Repetid el segundo golpe. Mara puede gastar su último 2 para completar el siguiente múltiplo o gastarlo al sonar la campana en rescatar a Lía con el torno. Si decide ayudar, apartad el 2 sin volver a tirar. Dejad que lo cuente ella.",
        11.55,
        True,
        "Solo en la repetición   /   A con ayuda",
    )
    p.mark(36, 736, "Qué cambió en la conversación", teal, n=8.5)
    p.campo(36, 744, 522, 31, "a_recuerdo", "Qué cambió en la conversación", 130, 10.6, True)
    p.rule(36, 778, 559, col=grey)


def ficha(p, subtitulo=None):
    puesto(p, True, subtitulo)
    for x, w, k, t in [
        (36, 145, "nombre", "Nombre"),
        (199, 131, "clase", "Clase"),
        (348, 129, "oficio", "Oficio"),
        (493, 66, "nivel", "Nivel de clase"),
    ]:
        p.campo(x, 155, w, 21, "h_" + k, t, int(w / 6), 11)
    for x, w, k, t in [
        (83, 46, "vida", "Vida actual"),
        (152, 46, "max", "Vida máxima"),
        (295, 47, "ronda", "Ronda"),
        (391, 58, "oro", "Oro"),
        (516, 43, "puesto", "Puesto inicial"),
    ]:
        p.campo(x, 191, w, 22, "h_" + k, t, 4, 12)
    for x, k in ((70, 6), (160, 8), (250, 10), (332, 12)):
        p.campo(x - 19, 307, 38, 21, "h_d" + str(k), "Resultado libre del d" + str(k), 2, 12.5)
    p.campo(410, 300, 142, 36, "h_avisos", "Peligros y pérdidas anunciadas", 48, 10.7, True)
    p.campo(274, 370, 278, 60, "h_gastados", "Dados gastados o turno hecho", 128, 11.1, True)
    for x, k in [(36, "mano"), (312, "funda")]:
        for j, t in enumerate(("Conjunto", "Alcance y rasgo")):
            p.campo(x, 502 + 26 * j, 246, 20, "h_" + k + str(j), t + " en " + k, 44, 10.65)
    for j, tag in enumerate(("Primera alhaja", "Segunda alhaja", "Armadura")):
        x = 36 + 179 * j
        p.campo(x, 580, 164, 22, "h_obj" + str(j), tag, 25, 11)
        p.campo(x, 605, 164, 22, "h_regla" + str(j), "Efecto de " + tag.lower(), 32, 10)
        p.campo(x + 20, 673, 140, 37, "h_bolsa" + str(j), "Consumible " + str(j + 1), 42, 11, True)


def diario(p):
    registro(p)
    for x, w, k, t in [
        (36, 233, "grupo", "Compañía"),
        (295, 163, "ruta", "Ruta"),
        (477, 82, "fecha", "Fecha"),
    ]:
        p.campo(x, 155, w, 24, "m_" + k, t, int(w / 6), 11)
    for i in range(10):
        p.casilla(56 + i * 52.8, 197, "m_sala" + str(i + 1), "Sala " + str(i + 1) + " superada")
    for x, tit, ls in (
        (36, "Salmuera", ("Lía", "Inés", "Deuda", "Urna", "Testigo")),
        (312, "Remache", ("Lía", "Llave", "Alarma", "Hermana", "Pacto")),
    ):
        a = x
        for j, t in enumerate(ls):
            p.casilla(a, 303, "m_" + tit + str(j), tit + " / " + t)
            a += 11 + wd(t, 10.15) + 6
    p.campo(180, 324, 378, 21, "m_botin", "Alhaja prestada y portador", 65, 10.5)
    p.campo(180, 354, 378, 21, "m_prenda", "Prenda hasta la sala 6", 65, 10.5)
    k = [61, 107, 82, 76, 67, 130]
    for j, key in enumerate(("d6", "d8", "d10", "d4", "d12")):
        for i, nom in enumerate(("Enemigo", "Vida", "Posición", "Víctima", "Notas"), 1):
            p.campo(
                36 + sum(k[:i]) + 1.5,
                448 + j * 26,
                k[i] - 3,
                23,
                "m_" + key + "_" + str(i),
                key + " / " + nom,
                int(k[i] / 5.4),
                10,
            )
    p.campo(188, 587, 370, 21, "m_pendiente", "Ronda y objetivos pendientes", 65, 10.5)


def observacion(p):
    prueba(p)
    for j, (x, t) in enumerate(
        ((97, "Papel"), (184, "Mixta"), (273, "Digital simulada"), (411, "Otra"))
    ):
        p.casilla(x, 139, "o_soporte" + str(j), t)
    p.campo(453, 131, 105, 22, "o_otra", "Qué soporte o variante probaste", 19, 10.5)
    for j, (x, t) in enumerate(
        ((153, "Explicar"), (264, "Decidir"), (379, "Resolver"), (483, "Buscar"))
    ):
        p.campo(x, 163, 45, 20, "o_min" + str(j), t + " en minutos", 5, 11)
    k = [58, 68, 72, 81, 69, 175]
    for j in range(5):
        for i, nom in enumerate(("Ayudas", "Rechazos", "Consultas", "Caídos", "Cambio de plan"), 1):
            p.campo(
                36 + sum(k[:i]) + 1.5,
                262 + j * 28,
                k[i] - 3,
                25,
                "o_r" + str(j + 1) + "_" + str(i),
                "Ronda " + str(j + 1) + " / " + nom,
                int(k[i] / 5.4),
                10,
            )
    for j, t in enumerate(
        (
            "Qué contarías",
            "El dado más difícil de gastar",
            "Dónde te perdiste",
            "Qué quieres probar la próxima vez",
        )
    ):
        p.campo(36, 498 + j * 58, 522, 24, "o_q" + str(j), t, 98, 10.5)


if __name__ == "__main__":
    p = Hojas("Velada-Hojas-de-mesa", "Velada  /  Hojas de mesa y observación")
    control(p)
    ficha(p)
    diario(p)
    observacion(p)
    p.done()
