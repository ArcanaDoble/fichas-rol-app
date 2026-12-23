"""Lectura móvil del cuaderno del Patio. Sólo se sirven los pliegos de la prueba."""
from html import escape
from pathlib import Path
import re


ROOT=Path(__file__).resolve().parents[1]/"diseno"
CHAPTERS=(("recorrido","Recorrido","El Canvas de Roguelike en mesa.md"),
          ("preparar","Preparar el mapa","Preparar y dirigir la mesa.md"),
          ("encuentro","Encuentro","Roguelite en mesa.md"),
          ("magia","Magia","Hechizos en mesa.md"))
SUPLEMENTOS=(("barrido","Barrido del Mandoble","Barrido en mesa.md"),)


def inline(text):
    value=escape(text)
    def address(match):
        target=match[2].rsplit("/",1)[-1].replace("%20"," ")
        chapter=next((k for k,_,name in CHAPTERS+SUPLEMENTOS if name==target),None)
        return f'<a href="/Guia.html?pliego={chapter}">{match[1]}</a>' if chapter else match[1]
    value=re.sub(r"\[([^\]]+)\]\(([^)]+)\)",address,value)
    value=re.sub(r"\*\*([^*]+)\*\*",r"<strong>\1</strong>",value)
    return re.sub(r"\x60([^\x60]+)\x60",r"<code>\1</code>",value)


def typeset(md):
    lines=md.splitlines()
    output=[]
    i=0
    while i<len(lines):
        line=lines[i].strip()
        i+=1
        if not line:
            continue
        if line.startswith("#"):
            prefix,_,title=line.partition(" ")
            depth=min(4,max(2,len(prefix)+1))
            output.append(f"<h{depth}>{inline(title)}</h{depth}>")
        elif line.startswith("|"):
            labels=[x.strip() for x in line.strip("|").split("|")]
            rows=[]
            while i<len(lines) and lines[i].lstrip().startswith("|"):
                row=[x.strip() for x in lines[i].strip().strip("|").split("|")]
                i+=1
                if all(re.fullmatch(r":?-+:?",x) for x in row):
                    continue
                cells="".join(f'<td data-col="{escape(label,quote=True)}">{inline(cell)}</td>' for label,cell in zip(labels,row))
                rows.append("<tr>"+cells+"</tr>")
            output.append("<table><thead><tr>"+"".join("<th>"+inline(v)+"</th>" for v in labels)+"</tr></thead><tbody>"+"".join(rows)+"</tbody></table>")
        elif re.match(r"^(- |\d+\. )",line):
            ordered=line[0].isdigit()
            pattern=r"^\d+\. " if ordered else r"^- "
            items=[re.sub(pattern,"",line)]
            while i<len(lines) and re.match(pattern,lines[i].strip()):
                items.append(re.sub(pattern,"",lines[i].strip()));i+=1
            tag="ol" if ordered else "ul"
            output.append(f"<{tag}>"+"".join("<li>"+inline(x)+"</li>" for x in items)+f"</{tag}>")
        else:
            output.append("<p>"+inline(line)+"</p>")
    return "\n".join(output)


def guide(chapter="recorrido"):
    selected=next((c for c in CHAPTERS+SUPLEMENTOS if c[0]==chapter),CHAPTERS[0])
    tab="encuentro" if selected in SUPLEMENTOS else selected[0]
    tabs="".join(f'<a href="/Guia.html?pliego={cid}"'+(' aria-current="page"' if cid==tab else '')+'>'+label+"</a>" for cid,label,_ in CHAPTERS)
    content=typeset((ROOT/selected[2]).read_text(encoding="utf-8"))
    page="""<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Cuaderno del Patio · Roguelike</title><style>
@font-face{font-family:Cinzel;src:url(/arte/cinzel.woff2)}*{box-sizing:border-box}
body{margin:0;background:#272822;color:#302b24;font:17px/1.5 Georgia,serif}
main{max-width:960px;margin:auto;min-height:100dvh;background:#e6d8bb;border-left:5px solid #725b40;border-right:2px solid #96815e}
header{background:#25312b;color:#e9d6ae;padding:1em clamp(14px,5vw,44px) .7em;border-bottom:3px solid #9c8059}
header b{font:600 1.35em Cinzel,Georgia,serif}nav{display:flex;flex-wrap:wrap;gap:1px;padding:.2em clamp(8px,3vw,26px);background:#c9b794;border-bottom:1px solid #ac916c}
nav a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 .7em;color:#503d2b;font-weight:bold;text-underline-offset:.2em}nav a[aria-current]{color:#452a19;border-bottom:3px solid #805230;text-decoration:none}
article{padding:0 clamp(14px,5vw,44px) 3em}h2,h3,h4{font-family:Cinzel,Georgia,serif;line-height:1.25;color:#483727}h2{font-size:1.7em}h3{font-size:1.23em;margin:1.6em 0 .5em;border-bottom:1px solid #b19c79;padding-bottom:.22em}
p,ul,ol{margin:.72em 0}li{margin:.4em 0}ul,ol{padding-left:1.45em}table{border-collapse:collapse;width:100%;font-size:.92em}th,td{text-align:left;vertical-align:top;padding:.65em .45em;border-bottom:1px solid #baa98a}th{color:#57402d}code{overflow-wrap:anywhere;font-size:.84em}
@media(max-width:650px){body{font-size:16px}nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}nav a{padding:0 .16em;text-align:center;line-height:1.1}table,tbody,tr,td{display:block}thead{display:none}tr{padding:.6em 0;border-bottom:1px solid #af9975}td{border:0;padding:.22em 0}td:first-child{font-weight:bold;color:#4c3625}td+td::before{content:attr(data-col);display:block;font:600 .78em Cinzel,Georgia,serif;color:#735631;margin-top:.32em}h2{font-size:1.4em}}
</style><main><header><b>Cuaderno del Patio</b></header><nav aria-label="Pliegos">__TABS__</nav><article>__CONTENT__</article></main></html>"""
    return page.replace("__TABS__",tabs).replace("__CONTENT__",content).encode()
