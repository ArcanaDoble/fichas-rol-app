"""Valida las copias del laboratorio con pypdf. No abre la web ni escribe en la partida."""

import re
import sys
from collections import Counter
from io import BytesIO
from pathlib import Path

from pypdf import PdfReader, PdfWriter

RAIZ = Path(__file__).resolve().parents[1]
DOCUMENTOS_BRAN = {
    "Velada-Bran-mesa": 5,
    "Velada-Bran-movil": 28,
}
DOCUMENTOS = {
    "El-ultimo-cruce": 1,
    "Velada-El-muelle": 4,
    "Velada-Cuaderno-de-juego": 24,
    "Velada-El-dos-de-Mara": 13,
    "Velada-Estudio-de-jugabilidad": 8,
    "Velada-Hojas-de-mesa": 4,
    "Velada-Jugadores": 8,
}
BRAN = {
    1: [2, 3, 17],
    2: [1, 3, 16, 3],
    3: [1, 16, 4, 5, 6],
    4: [1, 3, 16, 7, 8, 9],
    5: [1, 3, 16, 7, 10, 11],
    6: [1, 3, 16, 7, 12],
    **{i: [1, 3, 16, 13, 14] for i in (7, 10)},
    **{i: [1, 3, 16, 3, 15] for i in (8, 9, 11, 12, 13, 14)},
    15: [1, 3, 16, 16],
    16: [1, 3, 17],
    17: [1, 3, 16, 18],
    18: [1, 3, 16, 19],
    19: [1, 3, 16, 21, 20],
    20: [1, 3, 16, 22],
    21: [1, 3, 16, 19, 20],
    22: [1, 3, 16, 23],
    23: [1, 3, 16, 24, 17],
    24: [1, 3, 16, 25, 26],
    25: [1, 3, 16, 26],
    26: [1, 3, 16, 27, 28],
    27: [1, 3, 16, 28],
    28: [1, 3, 16, 27, 24],
}

ENLACES = re.compile(r"\]\(([^)]+)\)")
MARA = {
    1: [2],
    2: [1, 3, 4],
    3: [1, 5, 6],
    4: [1, 7, 8],
    5: [1, 9, 10],
    6: [1, 11, 12],
    **{i: [1, 13, 2] for i in range(7, 13)},
    13: [1, 7, 8, 9, 10, 11, 12, 2],
}


def anotaciones(pag):
    rects = []
    for a in pag.get("/Annots", []):
        obj = a.get_object()
        x, y, X, Y = obj["/Rect"]
        assert 0 <= x < X <= pag.mediabox.width
        assert 0 <= y < Y <= pag.mediabox.height
        for a1, b1, a2, b2 in rects:
            assert max(a1, x) >= min(a2, X) or max(b1, y) >= min(b2, Y), (
                pag.page_number,
                obj.get("/T"),
            )
        rects.append((x, y, X, Y))
        yield obj


def formas(pdf, personal=False):
    campos = pdf.get_fields()
    assert Counter(f["/FT"] for f in campos.values()) == (
        {"/Tx": 31} if personal else {"/Tx": 97, "/Btn": 24}
    )
    prueba = {k: "/Yes" if v["/FT"] == "/Btn" else "2" for k, v in campos.items()}
    prueba.update(
        h_nombre="Íñigo",
        h_clase="Bárbaro",
        m_grupo="Año de las grúas",
        a_recuerdo="El dos de Mara",
    )
    if personal:
        prueba.pop("m_grupo")
        prueba.pop("a_recuerdo")
        prueba["h_viaje0"] = "Dije que volvería con ella a la orilla."
    assert set(campos) == set(prueba)
    original = {
        a["/T"] for p in pdf.pages for a in anotaciones(p) if a["/Subtype"] == "/Widget"
    }
    assert original == set(campos)
    copia = PdfWriter(clone_from=pdf)
    for pagina in copia.pages:
        if any(
            c.get_object()["/Subtype"] == "/Widget" for c in pagina.get("/Annots", [])
        ):
            copia.update_page_form_field_values(pagina, prueba, auto_regenerate=False)
    buffer = BytesIO()
    copia.write(buffer)
    buffer.seek(0)
    lleno = PdfReader(buffer)
    for key, campo in lleno.get_fields().items():
        assert campo["/V"] == prueba[key]
    vistas = []
    for pag in lleno.pages:
        for celda in anotaciones(pag):
            if celda["/Subtype"] != "/Widget":
                continue
            nombre = celda["/T"]
            assert celda["/TU"] and celda["/V"] == prueba[nombre]
            ap = celda["/AP"]["/N"]
            if celda["/FT"] == "/Btn":
                assert celda["/AS"] == "/Yes"
                ap = ap["/Yes"]
            assert len(ap.get_data()) > 0
            vistas.append(nombre)
    assert len(vistas) == len(campos) == len(set(vistas))


def comprobar_pdf(folder, *, incluir_bran=False):
    fuentes = set(ENLACES.findall((RAIZ / "referentes.md").read_text("utf-8")))
    textos = {}
    lote = DOCUMENTOS | DOCUMENTOS_BRAN if incluir_bran else DOCUMENTOS
    for nombre, total in lote.items():
        doc = PdfReader(folder / (nombre + ".pdf"))
        assert len(doc.pages) == len(doc.outline) == total
        assert [doc.get_destination_page_number(m) for m in doc.outline] == list(
            range(total)
        )
        textos[nombre] = []
        internos, externos = {}, []
        for n, pagina in enumerate(doc.pages, 1):
            t = pagina.extract_text()
            assert len(t) > 100 and "\ufffd" not in t
            textos[nombre].append(t)
            internos[n] = []
            for a in anotaciones(pagina):
                if a["/Subtype"] == "/Widget":
                    assert nombre in ("Velada-Hojas-de-mesa", "Velada-Jugadores")
                elif "/Dest" in a:
                    target = doc.get_page_number(a["/Dest"][0].get_object()) + 1
                    assert 1 <= target <= total
                    internos[n].append(target)
                else:
                    url = str(a["/A"]["/URI"])
                    assert url.startswith("https://") and url in fuentes, url
                    externos.append(url)
        enlaces = sum(map(len, internos.values()))
        if nombre == "Velada-Bran-movil":
            assert internos == BRAN and not externos
        if nombre == "Velada-Bran-mesa":
            assert not enlaces and not externos
            for p in doc.pages:
                assert abs(p.mediabox.width - 595.276) < 0.01
                assert abs(p.mediabox.height - 841.890) < 0.01
        if nombre == "Velada-El-dos-de-Mara":
            assert internos == MARA
        if nombre == "Velada-Estudio-de-jugabilidad":
            assert len(set(externos)) == 16 and enlaces == 5
        if nombre == "Velada-Hojas-de-mesa":
            formas(doc)
        if nombre == "Velada-Jugadores":
            formas(doc, True)
            assert all(set(d) == set(range(1, 9)) - {p} for p, d in internos.items())
            t = " ".join(textos[nombre]).lower()
            assert not any(
                n in t
                for n in (
                    "gruna",
                    "inés",
                    "el cobrador",
                    "hermana",
                    "g6",
                    "urna",
                    "lía",
                    "sala 10",
                    "me dejas tu dos",
                    "remache",
                    "salmuera",
                    "campanero",
                    "documento maestro",
                )
            )
            assert not externos
        print(
            nombre,
            total,
            "páginas,",
            enlaces,
            "saltos,",
            len(externos),
            "fuentes enlazadas",
        )
    for nombre, n in [("Velada-El-muelle", 4), ("El-ultimo-cruce", 1)]:
        assert textos[nombre] == textos["Velada-Cuaderno-de-juego"][:n]


def documentos_locales():
    n = 0
    for f in [*RAIZ.glob("*.md"), RAIZ / "imprenta/README.md", RAIZ / "bran/README.md"]:
        for href in ENLACES.findall(f.read_text("utf-8")):
            if href.startswith(("http://", "https://")):
                continue
            local, _, ancla = href.partition("#")
            destino = f.parent / local
            assert destino.is_file(), (f, href)
            if ancla.startswith("page="):
                assert (
                    1 <= int(ancla[5:]) <= (DOCUMENTOS | DOCUMENTOS_BRAN)[destino.stem]
                ), href
            n += 1
    print(n, "enlaces locales comprobados")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Ejecuta esta comprobación sin -O")
    comprobar_pdf(
        Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / "publicados",
        incluir_bran=True,
    )
    documentos_locales()
