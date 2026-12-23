"""Empaqueta el muestrario independiente, incluidas las texturas y las físicas."""
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parent
source = root / "fuente"
art = root / "arte"


def uri(name, mime):
    return f"data:{mime};base64," + base64.b64encode((art / name).read_bytes()).decode("ascii")


finishes = dict(ivory="hueso", jade="jade", steel="acero", rust="cobre",
                amber="ambar", lapis="lapis", obsidian="obsidiana", carnelian="cornalina")
assets = {"dice": {k: uri("dado-" + v + ".webp", "image/webp") for k, v in finishes.items()},
          "felt": uri("pano-del-estuche.webp", "image/webp"), "foley": uri("contactos-dados.wav", "audio/wav")}
vendor = source / "vendor"
physics = ((vendor / "cannon-es-LICENSE.txt").read_text(encoding="utf-8") +
           "\nconst C=(()=>{const exports={};\n" + (vendor / "cannon-es.cjs.js").read_text(encoding="utf-8") +
           "\nreturn exports;})();\n")
engine = physics + "\n".join((source / f).read_text(encoding="utf-8")
                              for f in ["formas.js", "talla.js", "poliedros.js", "sonido-dados.js", "fisica-dados.js", "estuche.js"])
style = (source / "estuche.css").read_text(encoding="utf-8").replace("__FONT__", uri("cinzel.woff2", "font/woff2"))
style = "/*\n" + (art / "cinzel-OFL.txt").read_text(encoding="utf-8") + "\n*/\n" + style
html = (source / "estuche.html").read_text(encoding="utf-8")
(root / "Dados.html").write_text(html.replace("/* ESTILOS */", style).replace("/* RECURSOS */", json.dumps(assets)).replace("/* MOTOR */", engine), encoding="utf-8")
