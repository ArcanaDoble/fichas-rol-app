"""Edición para el grupo. La ficha editable queda al principio. No hay itinerarios del máster."""

from cuaderno import dirigir, tablero, turno
from heroes import classes, joyas, shop
from hojas import Hojas, ficha
from tipos import P, grey, ink, rust, tan, teal


class Participante(Hojas):
    def start(self, *args, **kw):
        kw["foot"] = ""
        P.start(self, *args, **kw)
        labels = ["Mi ficha", "Turno", "Mapa", "Rivales", "Oficio", "Clase", "Alhajas", "Tienda"]
        x = 36
        for num, label in enumerate(labels, 1):
            t = f"{num}  {label}"
            if num == self.n:
                self.txt(x, 815, t, 10.45, "b", rust, limit=60)
            else:
                self.salto(x, 815, t, num, 10.45)
            x += 61 if num != 1 else 67


def recuerdos(p):
    p.start(
        "Durante el viaje   /   Tu historia",
        "Lo que sabes hacer",
        "Antes de salir, cuéntale al grupo qué hacías antes de esta expedición. Escríbelo como oficio en tu ficha.",
    )
    p.lab(36, 154, "Dile al máster qué intentas y cómo", 522)
    p.para(
        36,
        176,
        522,
        "Una barca se ha quedado atrapada cuando la marea empieza a bajar. Una persona que conoce las mareas puede intentar sacarla. Otra que trabaja en el puerto podría convencer a sus compañeros para que acudan a ayudar. Las dos buscan lo mismo. Los riesgos son distintos.",
        11.6,
        "s",
        ink,
        15,
        222,
    )
    p.mini(
        36,
        257,
        242,
        "Si el plan es seguro",
        "Explicad qué cambia y seguid adelante. Hablar con alguien, preguntar o examinar una pista puede bastar. El máster os dirá si lo que proponéis tiene un coste.",
        354,
    )
    p.mini(
        310,
        257,
        249,
        "Si arriesgas algo",
        "Acordad qué se gana y qué puede salir mal. Quien actúa tira el d12. Si su oficio ayuda, suma un d4. Con 6 o más se logra. El grupo acepta el resultado y cambia de plan si hace falta.",
        354,
        color=rust,
    )
    p.rule(36, 363, 559, col=tan)
    p.lab(36, 393, "Salimos en la misma barca", 522)
    p.para(
        36,
        415,
        522,
        "El mapa es común y tus dados son tuyos. Si ayudas, deja tu dado junto al golpe del compañero. Después vuelve a tus gastados. Si te equivocaste y el máster está de acuerdo, devuelve la pieza a su sitio con la cara que tenía. Una mala tirada por sí sola no da derecho a repetir.",
        11.65,
        "s",
        ink,
        14.6,
        469,
    )
    p.mark(36, 498, "Lo que quiero recordar   /   Opcional", teal)
    for i, nota in enumerate(
        (
            "¿Con quién tengo un trato y qué he prometido?",
            "¿Qué pieza quiero probar y qué me permitiría hacer?",
            "¿Qué haría distinto al volver con esta clase?",
        )
    ):
        y = 530 + 77.5 * i
        p.txt(36, y, nota, 12.1, "b", teal)
        p.campo(36, y + 6, 522, 41, f"h_viaje{i}", nota, 145, 11.3, True)
        p.rule(36, y + 48, 558, col=grey)
    p.txt(
        36,
        777,
        "Guarda una copia personal antes de cerrar. La compañía lleva su propio diario.",
        11.1,
        "i",
        grey,
        limit=522,
    )


if __name__ == "__main__":
    p = Participante("Velada-Jugadores", "Velada  /  Tu puesto en la mesa")
    ficha(
        p,
        "Empieza con 6 de Vida. Para aprender, sigue las páginas 2 a 4. Para la expedición, añade oficio y clase en la 5 y la 6. Guarda una copia para ti.",
    )
    turno(p)
    tablero(p)
    dirigir(p, "Primer encuentro   /   Peligros a la vista")
    recuerdos(p)
    classes(p, 1)
    joyas(p)
    shop(p)
    p.done()
