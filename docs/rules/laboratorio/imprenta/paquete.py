"""Crea un ZIP transportable con las hojas en blanco. Ningún dato de partidas se exporta."""

from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from verificar import DOCUMENTOS, RAIZ, comprobar_pdf

DESTINO = RAIZ.parents[2] / "output" / "Velada-Prueba-de-mesa.zip"
GRUPOS = {
    "Para los jugadores": ("Velada-Jugadores",),
    "Para probar en pareja": ("Velada-El-dos-de-Mara", "El-ultimo-cruce", "Velada-El-muelle"),
    "Solo para el master": (
        "Velada-Estudio-de-jugabilidad",
        "Velada-Cuaderno-de-juego",
        "Velada-Hojas-de-mesa",
    ),
}
INICIO = """VELADA    /    PRUEBA DE JUGABILIDAD

Esta carpeta contiene material experimental. No hace falta instalar nada.

Si vas a jugar hoy
Abre la carpeta para los jugadores. Guarda una copia de la ficha por persona.
La página 1 reúne tus dados, Vida, avisos y equipo. El turno está en la 2.
Usa el mapa de la 3 y los rivales de la 4. Para la primera pelea basta con eso.
Cada persona necesita un juego de dados de rol. También el máster.

Si quieres ver una decisión antes de montar la mesa
En la carpeta para probar en pareja, abre El dos de Mara y toca las respuestas.
Si el lector no admite saltos, ve a la página que se indica en cada elección.
El último cruce usa tres dados de verdad. El muelle añade la pelea entera.

Si diriges
Guárdate el archivo completo. Para conservar las sorpresas comparte únicamente
la edición para jugadores. El estudio propone una prueba de veinte minutos
en su última página. No enseñes las soluciones si vas a observar cómo aprenden.
El ejercicio de control de las Hojas usa el juego original. El muelle y la
expedición usan la propuesta de parejas. Las cifras no son intercambiables.

Cuaderno del máster
1. El último cruce, ejemplo independiente
2 a 4. El muelle
5 y 6. Puesto y clases
7 y 8. Tienda y descanso
9 a 13. Dos rutas de diez salas, dragón opcional y finales
14 y 15. Diario y notas
16 a 18. Planos
19. Pruebas que distinguen ayudar de corregir tu propia tirada
20. Referencia rápida
21 y 22. Prueba opcional de elegir el dado del arma. Imprime a doble cara.
23 y 24. Primera ronda de la variante del ancla, con el d12 habitual.
La hoja 23 va a la mesa. El máster guarda la 24 para revelar las tiradas.

Consejos para guardar e imprimir
Extrae los archivos antes de guardar respuestas. Usa lápiz o un lector de PDF
que permita rellenar y guardar formularios. Guarda una copia con otro nombre
y comprueba que al volver a abrirla tus datos siguen ahí. Para notas largas,
añade saltos de línea si tu lector no ajusta el texto. Imprime los mapas al 100 %.
El cruce y El muelle son extractos del cuaderno. No hace falta repetirlos.
"""


def crear():
    base = RAIZ / "publicados"
    comprobar_pdf(base)
    docs = {
        f"{grupo}/{n}.pdf": (base / (n + ".pdf")).read_bytes()
        for grupo, nombres in GRUPOS.items()
        for n in nombres
    }
    assert sorted(Path(x).stem for x in docs) == sorted(DOCUMENTOS)
    docs["Empieza aqui.txt"] = INICIO.replace("\n", "\r\n").encode("utf-8-sig")
    DESTINO.parent.mkdir(exist_ok=True, parents=True)
    with ZipFile(DESTINO, "w") as z:
        for destino, info in docs.items():
            z.writestr(ZipInfo(destino, (2026, 12, 15, 0, 0, 0)), info, compress_type=ZIP_DEFLATED)
    with ZipFile(DESTINO) as z:
        assert z.testzip() is None
        assert set(z.namelist()) == set(docs)
        for k, v in docs.items():
            assert z.read(k) == v
    print(DESTINO.name, DESTINO.stat().st_size, "bytes verificados")


if __name__ == "__main__":
    crear()
