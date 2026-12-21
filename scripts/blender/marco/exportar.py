"""Matriz indexada compacta para los cuatro herrajes de Velada."""

import base64
import json
import struct

from herrero import ANCHO, PALETA
from moldura import perfil


def empaquetar(objeto, unidad, comprobar):
    m = objeto.data
    m.calc_loop_triangles()
    unicos = {}
    elementos = []
    for tri in m.loop_triangles:
        ids = []
        for loop in tri.loops:
            x, y, z = m.vertices[m.loops[loop].vertex_index].co / unidad
            nx, ny, nz = m.corner_normals[loop].vector
            comprobar(x, -y, z)
            q = struct.pack(
                "<hhhbbbB",
                round(x * 16000),
                round(-y * 16000),
                round(z * 16000),
                round(nx * 127),
                round(-ny * 127),
                round(nz * 127),
                tri.material_index,
            )
            ids.append(unicos.setdefault(q, len(unicos)))
        if len(set(ids)) == 3:
            elementos.extend(ids[::-1])
    assert len(unicos) < 65536

    def codificar(datos):
        return base64.b64encode(datos).decode("ascii")

    return {
        "vertices": codificar(b"".join(unicos)),
        "indices": codificar(struct.pack(f"<{len(elementos)}H", *elementos)),
    }


def guardar(canto, destino):
    def comprobar(x, fila, z):
        y = -fila
        # Comprobar la huella contra las dos caras y el chaflán a 45º.
        assert min(x, -y) > -1 and x - y > -1.5485
        assert max(x, -y) < 1.36
        assert (x < 0 or y > 0) and -0.025 < z < 0.17
        if x > 0.85 or -y > 0.85:
            assert min(x, -y) < -0.5, "Guarnición por encima de una letra"

    cuerpo = {
        "perfil": perfil(),
        "materiales": PALETA,
        **empaquetar(canto, ANCHO, comprobar),
    }
    destino.write_text(
        json.dumps(cuerpo, separators=(",", ":")) + "\n", encoding="ascii"
    )
    print(
        destino.name,
        len(base64.b64decode(cuerpo["vertices"])) // 10,
        "vértices",
        len(base64.b64decode(cuerpo["indices"])) // 6,
        "triángulos",
        destino.stat().st_size,
        "bytes",
        flush=True,
    )
