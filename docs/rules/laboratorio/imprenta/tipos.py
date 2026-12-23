import os
from math import cos, pi, sin
from pathlib import Path

from reportlab.lib.colors import HexColor as H
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics as pm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

OUT = Path(__file__).resolve().parents[4] / "output" / "pdf"
OUT.mkdir(exist_ok=True, parents=True)
W, Ht = A4
for k, f in {
    "s": "calibri",
    "b": "calibrib",
    "i": "georgiai",
    "r": "georgia",
    "h": "palab",
}.items():
    pm.registerFont(TTFont(k, os.path.join(os.environ["WINDIR"], "Fonts", f + ".ttf")))
ink = "#202c2b"
light = "#f9f5e9"
bg = "#fffdf8"
sage = "#dfebe4"
teal = "#144f50"
pine = "#0e3938"
blue = "#295f6c"
tint = "#e6ece9"
mud = "#f3e5d6"
plum = "#71372b"
tan = "#dab681"
gold = "#a6743e"
brass = "#92642c"
rust = "#95472b"
red = "#862f23"
grey = "#4c615e"
line = "#b9bcab"
pale = "#fffef9"


def wd(t, size=11, f="s"):
    return pm.stringWidth(str(t), f, size)


class P:
    def __init__(self, name, title, land=False):
        self.name = name
        self.w, self.h = landscape(A4) if land else A4
        self.c = c = canvas.Canvas(
            str(OUT / (name + ".pdf")), pagesize=(self.w, self.h), pageCompression=1, invariant=1
        )
        self.n = 0
        self.todo = []
        self.alerts = []
        c.setTitle(title)
        c.setAuthor("Velada / NOMA")
        c.setCreator("Laboratorio de jugabilidad")
        c.setSubject("Estudio de diseño de un juego de rol táctico cooperativo por expediciones")
        c.setViewerPreference("DisplayDocTitle", "true")

    def rect(self, x, y, w, h, fill=None, stroke=None, grosor=0.55, r=0):
        c = self.c
        c.setLineWidth(grosor)
        if fill:
            c.setFillColor(H(fill))
        if stroke:
            c.setStrokeColor(H(stroke))
        if r:
            c.roundRect(x, self.h - y - h, w, h, r, fill=bool(fill), stroke=bool(stroke))
        else:
            c.rect(x, self.h - y - h, w, h, fill=bool(fill), stroke=bool(stroke))

    def rule(self, x, y, X, Y=None, col=line, grosor=0.65, dash=None):
        c = self.c
        c.setLineWidth(grosor)
        c.setStrokeColor(H(col))
        c.setDash(dash if dash else [])
        c.line(x, self.h - y, X, self.h - (Y if Y is not None else y))
        c.setDash([])

    def pol(self, pts, fill=None, stroke=None, grosor=0.55):
        c = self.c
        p = c.beginPath()
        p.moveTo(pts[0][0], self.h - pts[0][1])
        for x, y in pts[1:]:
            p.lineTo(x, self.h - y)
        p.close()
        if fill:
            c.setFillColor(H(fill))
        if stroke:
            c.setStrokeColor(H(stroke))
        c.setLineWidth(grosor)
        c.drawPath(p, fill=bool(fill), stroke=bool(stroke))

    def circle(self, x, y, r, fill=None, stroke=None, grosor=0.65):
        c = self.c
        if fill:
            c.setFillColor(H(fill))
        if stroke:
            c.setStrokeColor(H(stroke))
        c.setLineWidth(grosor)
        c.circle(x, self.h - y, r, fill=bool(fill), stroke=bool(stroke))

    def txt(self, x, y, t, n=11, f="s", col=ink, align="l", spacing=0, limit=None):
        t = str(t)
        w = wd(t, n, f) + spacing * (len(t) - 1)
        left = x - {"c": 0.5, "r": 1, "l": 0}[align] * w
        if (
            (limit is not None and w > limit + 0.5)
            or left < -0.25
            or w + left > self.w + 0.25
            or y > self.h + 0.25
        ):
            self.alerts.append((self.n, round(y, 1), round(w, 1), limit, t[:58]))
        b = self.c.beginText(left, self.h - y)
        b.setFont(f, n)
        b.setFillColor(H(col))
        b.setCharSpace(spacing)
        b.textOut(t)
        b.setCharSpace(0)
        self.c.drawText(b)
        return w

    def mark(self, x, y, t, col=brass, align="l", n=9, lim=None):
        self.txt(x, y, t.upper(), n, "b", col, align, 1.35, lim)

    def para(self, x, y, w, t, n=11.6, f="s", col=ink, lh=None, end=None, align="l"):
        lead = lh or (1.29 * n)
        arr = simpleSplit(t, f, n, w)
        if not arr:
            return y
        for z in arr:
            self.txt(x + (w / 2 if align == "c" else 0), y, z, n, f, col, align, limit=w)
            y += lead
        if end is not None and y - lead > end + 0.3:
            self.alerts.append(("líneas", self.n, round(y - lead), end, t[:41]))
        return y

    def diamond(self, x, y, r, col=gold, stroke=None):
        self.pol([(x, y - r), (x + r * 0.75, y), (x, y + r), (x - r * 0.75, y)], col, stroke)

    def compass(self, x, y, r=12, col=teal, edge=gold):
        self.circle(x, y, 0.76 * r, None, edge, 0.55)
        self.circle(x, y, 0.60 * r, None, edge, 0.45)
        for i in range(8):
            a = pi * i / 4

            def v(b, u, a=a):
                return (x + r * u * cos(a + b), y + r * u * sin(a + b))

            p = v(0, 1.12 if i % 2 == 0 else 0.7)
            self.pol([(x, y), p, v(pi / 4, 0.24)], col)
            self.pol([(x, y), p, v(-pi / 4, 0.24)], edge)
        self.circle(x, y, 0.13 * r, bg, edge)

    def start(self, section, title, sub="", brand="VELADA", foot="Cuaderno de juego", id=None):
        c = self.c
        if self.n:
            c.showPage()
        self.n += 1
        self.c.bookmarkPage(id or str(self.n))
        self.c.addOutlineEntry(title, id or str(self.n))
        self.rect(0, 0, self.w, self.h, "#ffffff")
        self.compass(47, 32, 12)
        self.txt(67, 36, brand, 13, "h", pine, spacing=1.6)
        self.mark(self.w - 36, 35, section, brass, "r", 9.4, self.w - 220)
        self.rule(36, 52, self.w - 36, col=gold, grosor=0.85)
        self.rule(36, 55, self.w - 36, col=tan, grosor=0.35)
        size = 28
        while wd(title, size, "h") > self.w - 72:
            size -= 0.4
        self.txt(36, 89, title, size, "h", pine, limit=self.w - 72)
        if sub:
            self.para(37, 111, self.w - 75, sub, 11.3, "i", grey, 15, 127)
        self.rule(36, self.h - 43, self.w - 36, col=gold, grosor=0.6)
        self.txt(36, self.h - 25, foot, 9.5, "s", grey, limit=self.w - 153)
        self.diamond(self.w - 70, self.h - 28, 3.8, gold)
        self.txt(self.w - 36, self.h - 24, f"{self.n:02}", 11.6, "h", pine, "r")

    def die(self, x, y, val, faces=6, r=15, col=teal):
        sides, ang = {
            4: (3, -pi / 2),
            6: (4, pi / 4),
            8: (4, 0),
            10: (5, -pi / 2),
            12: (6, 0),
            20: (6, pi / 6),
        }[faces]
        a = r * (1.15 if faces == 6 else 1.14 if faces == 4 else 1)

        def poly(R):
            return [
                (
                    x + R * cos(ang + 2 * pi * i / sides),
                    y + R * sin(ang + 2 * pi * i / sides) * (1.08 if faces == 8 else 1),
                )
                for i in range(sides)
            ]

        self.pol(poly(a), col, pine, 0.55)
        self.pol(poly(a * 0.85), None, tan, 0.45)
        self.txt(
            x,
            y + (0.44 if faces == 4 else 0.28) * r,
            val,
            (0.88 if len(str(val)) == 1 else 0.68) * r,
            "b",
            pale,
            "c",
        )

    def lab(self, x, y, title, w, cl=teal, n=15.4):
        self.txt(x, y, title, n, "h", cl, limit=w)

    def ref(self, x, y, t, url, n=9.8, col=teal, f="b"):
        z = self.txt(x, y, t, n, f, col)
        self.rule(x, y + 2, x + z, col=col, grosor=0.38)
        self.c.linkURL(url, (x, self.h - y - 3, x + z, self.h - y + n), relative=0, thickness=0)
        return z

    def call(self, x, y, w, h, t, n=11.6, warm=False, tag=None):
        band, edge, col = (mud, rust, plum) if warm else (sage, teal, pine)
        self.rect(x, y, w, h, band)
        self.rect(x, y, 2.6, h, edge)
        if tag:
            self.mark(x + 13, y + 16, tag, edge, lim=w - 26)
        self.para(x + 13, y + (34 if tag else 21), w - 26, t, n, "i", col, n * 1.32, y + h - 9)

    def row(
        self,
        y,
        data,
        widths,
        ht=23.5,
        x=36,
        fsize=11,
        head=False,
        mark=None,
        left=(0,),
        tintrow=False,
    ):
        if head:
            self.rect(x, y, sum(widths), ht, pine)
        elif tintrow:
            self.rect(x, y, sum(widths), ht, tint)
        if not head:
            self.rule(x, y + ht, x + sum(widths), col=line, grosor=0.4)
        for i, (lab, w) in enumerate(zip(data, widths, strict=True)):
            col = pale if head else rust if mark == i else ink
            face = "b" if head or i == 0 or mark == i else "s"
            self.txt(
                x + (6 if i in left else w / 2),
                y + ht / 2 + fsize * 0.33,
                lab,
                fsize,
                face,
                col,
                "l" if i in left else "c",
                limit=w - 10,
            )
            x += w
        return y + ht

    def mini(self, x, y, w, head, text, lim, n=11.6, lead=None, color=teal):
        self.lab(x, y, head, w, color, 13.7)
        return self.para(x, y + 17, w, text, n, "s", ink, lead or n * 1.25, lim)

    def icon(self, x, y, s, k, col=teal):
        self.circle(x, y, s, col, pine, 0.55)
        self.circle(x, y, s * 0.84, None, tan, 0.45)
        self.txt(
            x, y + s * 0.36, k, s * (0.8 if len(str(k)) > 1 else 1.13), "b", pale, "c", limit=2 * s
        )

    def salto(self, x, y, t, dest, n=10.5):
        z = self.txt(x, y, t, n, "b", teal)
        self.rule(x, y + 2, x + z, col=teal, grosor=0.38)
        self.c.linkRect(
            t, str(dest), (x, self.h - y - 3, x + z, self.h - y + n), relative=0, thickness=0
        )
        return z

    def done(self):
        self.c.save()
        print(self.name, self.n, "avisos", len(self.alerts))
        for a in self.alerts[:55]:
            print(a)
        if self.alerts:
            raise ValueError(f"{self.name} tiene líneas que exceden el espacio de impresión")
