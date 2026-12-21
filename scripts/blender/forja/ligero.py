"""Segundo nivel de detalle de la Forja para móviles. Blender 4.5 en segundo plano.

El corte se aplica a copias en memoria. Cada isla de la talla ya separa normales
duras, pigmentos y UV. Se conservan las cajas de apoyo y los ejes de la mesa.
"""
from pathlib import Path
from struct import Struct, unpack_from, pack
from collections import Counter
import bpy

HERE = Path(__file__).resolve().parent
PIG = HERE / 'pigmentos'
DEST = PIG / 'ligero'
ESTUDIO = HERE.parents[2] / 'services' / 'patio-de-ceniza' / 'relieve' / 'estudio'
VERT = Struct('<hhh hhh HH B')

# Cuidado especial con la encuadernación plana y la silueta de las lunas.
LIMITES = {
    'forjas': (.63, .50, .46, .51, .51, 1, .53, 1, 1, .4, .45, 1, .21),
    'engastes': (.35, .37, 1, .62, .5, .31, .75),
    'pergamino': (.21,),
    'vendaje': (.29,),
    'pocion': (.57, .32, .58, 1),
}


def reducir(tabla, indices, proporcion):
    m = bpy.data.meshes.new('Talla de trabajo')
    m.from_pydata([v[:3] for v in tabla], [], list(zip(*[iter(indices)]*3)))
    # Usar el espacio de cuantización en la reducción previene que una arista
    # de un remache muy pequeño se confunda con un punto coincidente.
    for nombre, inicio, fin in (('normal_original', 3, 6), ('trama', 6, 8)):
        a = m.attributes.new(nombre, 'FLOAT_VECTOR', 'POINT')
        valores = [f for v in tabla for f in (v[inicio:fin] + (0,))[:3]]
        a.data.foreach_set('vector', valores)
    colores = [tabla[indices[j]][8] for j in range(0,len(indices),3)]
    m.attributes.new('tinte','INT','FACE').data.foreach_set('value', colores)
    obj = bpy.data.objects.new('Detalle de bolsillo',m)
    bpy.context.scene.collection.objects.link(obj)
    mod = obj.modifiers.new('Preservar silueta', 'DECIMATE')
    mod.decimate_type='COLLAPSE'
    mod.ratio=proporcion
    mod.use_collapse_triangulate=True
    bpy.context.view_layer.update()
    grupo = bpy.context.evaluated_depsgraph_get()
    vista = obj.evaluated_get(grupo)
    reducido = vista.to_mesh(preserve_all_data_layers=True, depsgraph=grupo)
    puntos = reducido.vertices
    ns = reducido.attributes['normal_original'].data
    uv = reducido.attributes['trama'].data
    pigmentos = reducido.attributes['tinte'].data
    datos, caras, por_punto = bytearray(), bytearray(), {}
    cuenta=Counter()
    for tri in reducido.loop_triangles:
        color = pigmentos[tri.polygon_index].value
        cara=[]
        for i in tri.vertices:
            p = puntos[i].co
            n = ns[i].vector.normalized()
            if n.length_squared<.5:
                n=tri.normal
            t = uv[i].vector
            clave = VERT.pack(*(round(f) for f in p),*(round(f*32767) for f in n),
                              *(max(0,min(65535,round(f))) for f in t[:2]), color)
            if clave not in por_punto:
                por_punto[clave] = len(por_punto)
                datos.extend(clave)
            cara.append(por_punto[clave])
        if len(set(cara))==3:
            caras.extend(pack('<HHH',*cara))
            cuenta[color]+=1
    vista.to_mesh_clear()
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.meshes.remove(m)
    assert 0<len(por_punto)<65536
    assert set(cuenta) == set(colores), ('Se perdió un pigmento',set(colores) - set(cuenta))
    return pack('<II',len(por_punto),len(caras)//2) + datos+caras


def exportar(nombre, ratios):
    f = (PIG if nombre in ['forjas','engastes'] else ESTUDIO) / (nombre+'.bin')
    d = f.read_bytes()
    assert d[:4]==b'VEL1' and unpack_from('<H',d,4)[0]==len(ratios)
    out = bytearray(d[:8])
    at = 8
    for i,ratio in enumerate(ratios):
        n,k=unpack_from('<II',d,at)
        fin = at+8+n*VERT.size
        sig = fin+k*2
        if ratio==1:
            parte=d[at:sig]
        else:
            tabla = list(VERT.iter_unpack(d[at+8:fin]))
            indices = unpack_from('<%dH'%k,d,fin)
            parte = reducir(tabla, indices,ratio)
        out.extend(parte)
        print(nombre,i,k//3,'>',unpack_from('<I',parte,4)[0]//3)
        at=sig
    assert at==len(d)
    return bytes(out)


if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    lotes = {nombre: exportar(nombre, ratios) for nombre,ratios in LIMITES.items()}
    DEST.mkdir(exist_ok=True)
    for nombre, data in lotes.items():
        (DEST/(nombre+'.bin')).write_bytes(data)
