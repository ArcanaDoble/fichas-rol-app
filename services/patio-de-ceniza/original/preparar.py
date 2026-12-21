"""Empaqueta la prueba en un HTML autónomo con sus imágenes y fuente."""
import base64
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
source = root / "fuente"
art = root / "arte"


def data_url(name, mime):
    data = base64.b64encode((art / name).read_bytes()).decode("ascii")
    return f"data:{mime};base64,{data}"


workshop = "--muestras-mandoble" in sys.argv
directed = "--direccion" in sys.argv
table = directed or workshop or "--mesa" in sys.argv
player = table or "--jugador" in sys.argv
html = (source / "plantilla.html").read_text(encoding="utf-8")
style = (source / "estilos.css").read_text(encoding="utf-8")
style += "\n" + (source / "sala.css").read_text(encoding="utf-8")
style += "\n" + (source / "mesa.css").read_text(encoding="utf-8")
style += "\n" + (source / "jugador.css").read_text(encoding="utf-8")
style += "\n" + (source / "mesa-jugador.css").read_text(encoding="utf-8")
style = style.replace("__FONT__", data_url("cinzel.woff2", "font/woff2"))
style = style.replace("__DAMAGE_FONT__", data_url("pirata-one.ttf", "font/ttf"))
font_license = "\n".join((art / name).read_text(encoding="utf-8")
                         for name in ["cinzel-OFL.txt", "pirata-one-OFL.txt"])
assets = {
    "lootAtlas": data_url("botin/materiales-3d.webp", "image/webp"),
    "bagLid": data_url("botin/bolsa-tapa.webp", "image/webp"),
    "bagLining": data_url("botin/bolsa-forro.webp", "image/webp"),
    "bagBody": data_url("botin/bolsa-cuerpo.webp", "image/webp"),
    "bagFoley": data_url("botin/sonidos-bolsa.wav", "audio/wav"),
    "gold": data_url("botin/moneda-mesa.webp", "image/webp"),
    "supplies": {name: data_url("botin/" + name + "-mesa.webp", "image/webp")
                 for name in ["pocion-de-curacion", "vendaje", "pergamino"]},
    "foley": data_url("contactos-dados.wav", "audio/wav"),
    "hero": data_url("barbaro/bran.webp" if player else "yerma.webp", "image/webp"),
    "foe": data_url("goblin.webp", "image/webp"),
    "dice": {key: data_url("dado-" + name + ".webp", "image/webp")
             for key, name in [("ivory", "hueso"), ("jade", "jade"), ("steel", "acero"), ("rust", "cobre"), ("critical", "critico")]},
}
assets["dice"]["garnetFracture"] = data_url("fractura-granate.webp", "image/webp")
if player:
    assets["gear"] = {key: data_url("barbaro/" + key + ".webp", "image/webp")
                      for key in ("espada", "escudo", "mandoble", "gambeson", "furia")}
    assets["classDice"] = {size: data_url(f"barbaro/clase-d{size}.svg", "image/svg+xml") for size in (8, 6, 4)}
    style += "\n" + (source / "barbaro.css").read_text(encoding="utf-8").replace(
        "__CLASS_FONT__", data_url("barbaro/cinzel-clase.woff2", "font/woff2"))
if table:
    assets["relief"] = {
        "bran": data_url("barbaro/bran-profundidad.png", "image/png"),
        "pawn": data_url("peanas/relieve-redondo.png", "image/png"),
        "goblinPawn": data_url("peanas/relieve-goblin.png", "image/png"),
        "/retratos/feed43465c17184dcb65021a.webp": data_url("peanas/relieve-duende.png", "image/png"),
        "greatsword": data_url("forja/mandoble-profundidad.png", "image/png"),
    }
    assets["turnShoe"] = data_url("barbaro/pasador-de-turno.webp", "image/webp")
    assets["lifeSeal"] = data_url("barbaro/sello-de-vida.webp", "image/webp")
    # Ilustraciones de la Forja y su imagen oficial de reserva para el mandoble.
    for key in ("hacha", "mandoble", "escudo", "gambeson", "guante"):
        assets["gear"][key] = data_url(f"forja/{key}.webp", "image/webp")
    assets["supplies"] = {
        "pocion-de-curacion": data_url("barbaro/pocion-de-curacion.webp", "image/webp"),
        "vendaje": data_url("barbaro/vendaje.webp", "image/webp"),
        "pergamino": data_url("forja/pergamino.webp", "image/webp"),
    }
    html = html.replace("</main>", (source / "encaje.html").read_text(encoding="utf-8") + "\n</main>")
    for sheet in ("encaje.css", "ebanisteria.css", "tarjetas-talladas.css", "mesa-compartida.css", "herrajes-clase.css"):
        style += "\n" + (source / sheet).read_text(encoding="utf-8")
    style = style.replace("__BRASS_BAIL__", data_url("barbaro/anilla-del-cajon.webp", "image/webp"))
    style = style.replace("__DRAWER_WOOL__", data_url("pano-del-estuche.webp", "image/webp"))
if table:
    finishes = ("cuna", "pano", "cantos") if workshop else ("pano",)
    assets["swordSamples"] = {key: data_url(f"muestras-mandoble/{key}.webp", "image/webp") for key in finishes}
if directed:
    if (art / "zonas-materiales.webp").is_file():
        assets["marksMaterial"] = data_url("zonas-materiales.webp", "image/webp")
    assets["tableWalnut"] = data_url("nogal-de-mesa.webp", "image/webp")
    html=html.replace('<button id="audio"', (source/"camara-mapa.html").read_text(encoding="utf-8")+'\n<button id="audio"',1)
    folio=(source/"folio-mesa.html").read_text(encoding="utf-8")
    for key,basename in (("MAGIA","hechizos-mesa"),("ROGUELITE","modo-roguelite"),("MATERIAL","utiles-canvas")):
        folio=folio.replace("__PLIEGO_"+key+"__",(source/(basename+".html")).read_text(encoding="utf-8"))
        style+="\n"+(source/(basename+".css")).read_text(encoding="utf-8")
    html=html.replace("</main>",folio+"\n</main>")
    style+="\n"+(source/"folio-mesa.css").read_text(encoding="utf-8")
    for key, name in (("amber", "ambar"), ("lapis", "lapis"), ("obsidian", "obsidiana")):
        assets["dice"][key] = data_url(f"dado-{name}.webp", "image/webp")
    assets["sceneArt"] = {key: data_url(f"escena/{key}.webp", "image/webp") for key in ("arbol", "abrojos","antorcha")}
    project = root.parents[2]
    fog_file = project / "src/vendor/tokenmagic/fog.js"
    caltrop_file = project / "public/scenery/hazards/abrojos-1.webp"
    if fog_file.is_file():
        fog_src = fog_file.read_text(encoding="utf-8")
        assets["marksFog"] = fog_src.split("export const innerFog =", 1)[1].split(chr(96), 2)[1]
    if caltrop_file.is_file():
        assets["marksCaltrops"] = "data:image/webp;base64," + base64.b64encode(caltrop_file.read_bytes()).decode()


    html = html.replace("</main>", (source / "estuche-direccion.html").read_text(encoding="utf-8") + "\n</main>")
    style += "\n" + (source / "estuche-direccion.css").read_text(encoding="utf-8")
    html = html.replace("</main>", (source / "regla-tablero.html").read_text(encoding="utf-8") + "\n</main>")
    style += "\n" + (source / "regla-tablero.css").read_text(encoding="utf-8")
    style += "\n" + (source / "puesto-direccion.css").read_text(encoding="utf-8")
    style += "\n" + (source / "ficha-manual.css").read_text(encoding="utf-8")
motor = "\n".join((source / name).read_text(encoding="utf-8")
    for name in ["sonido-dados.js", "sonido-bolsa.js", "juego.js", "peanas.js", "taracea.js", "fractura.js", "barbaro.js", "reglas-barrido.js", "sala.js", "formas.js", *(["poliedros.js"] if directed else []), "fisica-dados.js", "dados.js", "talla.js", "agarre.js", "manos.js", "fisica-botin.js", "modelos-botin.js", "botin.js", "cinturon.js", "reserva.js", "jugador.js", *(["relieve-pintado.js", "encaje.js", "madera.js", "piezas-mesa.js", "tablillas.js", "equipo-mesa.js", "tiradas-equipo.js", "gestos-encaje.js", "mesa-compartida.js", "marco-en-mesa.js", "herrajes-clase.js", "defensa-mesa.js", "barrido.js", "peanas-barrido.js", "muestras-mandoble.js"] if table else []), "metal-fichas.js", "banderin-turno.js", *(["cartografia-direccion.js", "peanas-direccion.js", "direccion-piezas.js", "estuche-direccion.js", "carril-criatura.js", "partida-dirigida.js"] if directed else []), "dibujo.js"])
vendor = source / "vendor"
if directed:
    pages="\n".join((source/name).read_text(encoding="utf-8") for name in
                    ("terreno-mesa.js","acabado-zonas.js","marcas-mesa.js","regla-tablero.js","camara-mapa.js","paso-de-hoja.js","hechizos-mesa.js","modo-roguelite.js","utiles-canvas.js","reparto-mesa.js","folio-mesa.js","encajes-fisicos.js","banco-dados.js","fisica-pano.js","movimiento-reserva.js","reserva-fisica.js","bandeja-gastados.js"))
    layout = project / "src/features/tactical-shared/caltropsTexture.js"
    if layout.is_file():
        js = layout.read_text(encoding="utf-8").replace("export const ", "const ")
        pages = "const sharedCaltrops=(()=>{\n"+js+"\nreturn {createCaltropsLayout,CALTROPS_TEXTURE_SPAN};\n})();\n"+pages
    else:
        pages = "const sharedCaltrops=null;\n"+pages
    motor=motor.replace("const direccion=(()=>{",pages+"\nconst direccion=(()=>{",1)
physics = (vendor / "cannon-es.cjs.js").read_text(encoding="utf-8")
license_text = (vendor / "cannon-es-LICENSE.txt").read_text(encoding="utf-8")
motor = "// cannon-es 0.20.0\n" + license_text + "\nconst C = (() => {const exports = {};\n" + physics + "\nreturn exports;})();\n" + motor
if player:
    html = html.replace("<body>", "<body data-jugador data-encaje>" if table else "<body data-jugador>").replace("Guerrera", "Bárbaro")
if table and not workshop and not directed:
    html = html.replace('<button id="audio"', '<a id="dirigir" hidden target="_blank" rel="noopener" title="Abrir la mesa dirigida con el bestiario">Dirigir</a><button id="audio"')
if workshop:
    html = html.replace("<body data-jugador data-encaje>", "<body data-jugador data-encaje data-muestrario>")
if directed:
    html = html.replace("<body data-jugador data-encaje>", "<body data-jugador data-encaje data-direccion>")
    html = html.replace('<div id="report"', '<div id="sala-conexion" role="status">Abriendo el Patio…</div>\n  <output id="sala-aviso" aria-live="polite" hidden></output>\n  <div id="report"')
name = "Bran" if player else "Yerma"
html = html.replace("__HERO__", name)
motor = motor.replace("__HERO__", name)
html = html.replace("/* ESTILOS */", "/*\n" + font_license + "\n*/\n" + style)
html = html.replace("/* RECURSOS */", json.dumps(assets)).replace("/* MOTOR */", motor)
output = "Mesa dirigida.html" if directed else "Taller.html" if workshop else "Mesa.html" if table else "Jugador.html" if player else "Jugar.html"
target=Path(sys.argv[sys.argv.index("--archivo")+1]) if "--archivo" in sys.argv else root/output
temporary=target.with_suffix(".html.tmp")
temporary.write_text(html, encoding="utf-8")
temporary.replace(target)
if workshop:
    gallery = (source / "muestrario-mandoble.html").read_text(encoding="utf-8")
    gallery = gallery.replace("__CINZEL__", data_url("barbaro/cinzel-clase.woff2", "font/woff2"))
    for finish in assets["swordSamples"]:
        for state in ("con", "sin"):
            image = data_url(f"muestras-mandoble/{finish}-{state}.webp", "image/webp")
            gallery = gallery.replace(f"__{finish}_{state}__", image)
    (root / "Muestrario.html").write_text(gallery, encoding="utf-8")

