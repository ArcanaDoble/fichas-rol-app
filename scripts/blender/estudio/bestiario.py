"""Moneda de bestiario para Velada. Blender 4.5 en segundo plano.

El lomo es de nogal. El filo de bronce retiene la ilustración plana, común
a todos los retratos. Cada lado de una casilla mide una unidad de mesa.
"""
from pathlib import Path
from math import cos, sin, tau
import sys
import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from malla import LIB, WEB, Mesh, export, material, save, start
from profundidad_peanas import ART, PORTRAITS
from acabados_taller import grano

# Radio, altura, material del paño siguiente y luz en el surco. El anillo
# de apoyo y el labio comparten el diámetro físico de los modelos A y D.
METAL, WOOD = 0, 1
PROFILE = [
    (.342,.008,WOOD,.89), (.373,.008,METAL,.64), (.377,.007,METAL,.86),
    (.381,.004,METAL,.92), (.415,.004,METAL,.85), (.422,.006,METAL,.95),
    (.427,.010,METAL,.98), (.428,.014,METAL,.89), (.427,.016,WOOD,.62),
    (.426,.019,WOOD,.77), (.426,.022,WOOD,.94), (.426,.080,WOOD,.97),
    (.426,.084,WOOD,.76), (.425,.086,METAL,.52), (.429,.088,METAL,.84),
    (.430,.091,METAL,.98), (.430,.098,METAL,.95), (.429,.102,METAL,.98),
    (.426,.106,METAL,1.), (.423,.107,METAL,1.), (.418,.107,METAL,.97),
    (.415,.106,METAL,.89), (.413,.104,METAL,.77), (.412,.102,METAL,.60),
    (.411,.097,WOOD,.43)
]

def disk(name, lite, mats):
    poly = Mesh()
    n = 80 if lite else 160
    profile = [p for i,p in enumerate(PROFILE)
               if not lite or i not in (0,2,5,7,9,12,15,17,19,22)]
    rows = []
    for r,z,m,ao in profile:
        row=[]
        for j in range(n):
            angle=tau*j/n
            # La talla conserva las pequeñas irregularidades en el labio,
            # sin superar .43 ni cambiar de silueta durante el agarre.
            mark=.00014*(sin(angle*13)+sin(angle*21-.8)+sin(angle*37))
            i = poly.vert((r*cos(angle),r*sin(angle),z+mark))
            row.append((i,(ao,.84)))
        rows.append(row)
    for lower,upper,(_,_,mat,_) in zip(rows,rows[1:],profile):
        for j in range(n):
            ids,uv=zip(lower[j-1],lower[j],upper[j],upper[j-1])
            # U guarda la oclusión. Un cuarto del canal V transporta una
            # vuelta entera, con una sola costura UV en la nuca de la pieza.
            k = (j-1 - 3*n//4) % n
            uv = [(light, .75 + (k+step)/(4*n))
                  for (light,_),step in zip(uv,(0,1,1,0))]
            poly.face(ids,uv,mat)
    for k in (0,-1):
        row=rows[k] if k else rows[k][::-1]
        pole=poly.vert((0,0,profile[k][1]))
        for j in range(n):
            ids,uv=zip((pole,(.96,.84)),row[j-1],row[j])
            poly.face(ids,uv,WOOD)
    return poly.obj(name,mats)

def illustration(lite):
    poly=Mesh()
    n=88 if lite else 192
    poly.vert((0,0,.101))
    for j in range(n):
        a=tau*j/n
        poly.vert((.414*cos(a),.414*sin(a),.101))
    for j in range(n):
        poly.face((0,j+1,(j+1)%n+1),[(.5,.5)]*3)
    return poly.obj('Pintura plana',[material('Óleo',236,(.37,.23,.09),rough=.82)])

def preview(obj, name):
    """El navegador aporta su propio retrato al cuño en blanco."""
    file,x0,y0,span=PORTRAITS[name]
    tree=obj.data.materials[0].node_tree
    tex=tree.nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(ART/file),check_existing=True)
    tex.image.pack()
    tex.location=(-332,274)
    tree.links.new(tex.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
    w,h=tex.image.size
    for loop, corner in zip(obj.data.loops,obj.data.uv_layers.active.data):
        x,y,_=obj.data.vertices[loop.vertex_index].co
        corner.uv=((x0+(.5+x/.84)*span)/w, 1-(y0+(.5+y/.84)*span)/h)

def inlay(obj, wood):
    """La misma plancha se usa en los dos tamaños del juego y en el .blend."""
    me=obj.data
    band=me.uv_layers.new(name='Sierra')
    section=me.uv_layers['Pigmento']
    for loop in me.loops:
        theta=4*(1-section.data[loop.index].uv.y)
        z=me.vertices[loop.vertex_index].co.z
        band.data[loop.index].uv=(theta, (z-.019)/.065)
    me.uv_layers.active_index=0
    me.uv_layers[0].active_render=True
    tree=wood.node_tree
    bs=tree.nodes.get('Principled BSDF')
    link=tree.links.new
    def node(kind,title,x,y):
        nd=tree.nodes.new('ShaderNode'+kind)
        nd.location=(x,y)
        nd.label=title
        return nd
    uv=node('UVMap','Canto cilíndrico',-870,-530)
    uv.uv_map=band.name
    ink=node('TexImage','Plancha de la sierra',-620,-525)
    ink.image=bpy.data.images.load(str(WEB/'sierra.webp'))
    ink.image.colorspace_settings.name='Non-Color'
    ink.image.pack()
    ink.extension='CLIP'
    link(uv.outputs[0],ink.inputs[0])
    # La propiedad aparece en Objeto > Propiedades personalizadas. La
    # madera ordinaria y la de jefe mantienen una única geometría editable.
    obj['Jefe'] = False
    obj.id_properties_ui('Jefe').update(description='Grabar el paisaje en la madera')
    mark=node('Math','Sólo en jefes',-329,-481)
    mark.operation='MULTIPLY'
    link(ink.outputs['Color'],mark.inputs[0])
    mark.inputs[1].default_value=0.
    drive=mark.inputs[1].driver_add('default_value').driver
    drive.type='AVERAGE'
    var=drive.variables.new()
    var.type='SINGLE_PROP'
    var.targets[0].id=obj
    var.targets[0].data_path='["Jefe"]'
    palette=node('MixRGB','Latón incrustado',115,410)
    color=bs.inputs['Base Color']
    link(color.links[0].from_socket,palette.inputs[1])
    palette.inputs[2].default_value=(.645,.34,.078,1)
    link(mark.outputs[0],palette.inputs[0])
    link(palette.outputs[0],color)
    link(mark.outputs[0],bs.inputs['Metallic'])
    rim=node('Bump','Incisión',100,-165)
    rim.inputs['Strength'].default_value=.31
    rim.inputs['Distance'].default_value=.0007
    rim.invert=True
    norm=bs.inputs['Normal']
    link(norm.links[0].from_socket,rim.inputs['Normal'])
    link(mark.outputs[0],rim.inputs['Height'])
    link(rim.outputs['Normal'],norm)

def arc(name, half_angle, lite, bronze, lettering, studs=None):
    """Dos labios de bronce, canal hundido y lengüetas en punta.

    El tablero lee U de izquierda a derecha del anverso y V del retrato al
    canto. La misma plancha se puede esmaltar para cualquier valor de vida.
    """
    poly = Mesh()
    n = round(half_angle * (46 if lite else 92))
    # Radio, Z, oclusión, coordenada del esmalte. La cara tiene una ligera
    # convexidad entre los dos biseles y está a distinta altura que el metal.
    profile = [
        (.3475, .0980, .39, None),
        (.3475, .1040, .51, None),
        (.3490, .1070, .94, None),
        (.3505, .1082, 1.0, None),
        (.3535, .1082, .99, None),
        (.3550, .1070, .84, None),
        (.3560, .1045, .52, .00),
        (.3585, .1052, .56, .05),
        (.3650, .1062, .56, .16),
        (.3840, .1068, .56, .50),
        (.4055, .1061, .56, .86),
        (.4110, .1051, .56, .96),
        (.4135, .1045, .54, 1.0),
        (.4150, .1087, .82, None),
        (.4170, .1103, 1.0, None),
        (.4205, .1103, .92, None),
        (.4225, .1080, .71, None),
        (.4230, .1000, .41, None),
    ]
    if lite:
        profile = [row for i,row in enumerate(profile) if i not in (1, 3, 5, 7, 8, 10, 11, 13, 16)]
    rows = []
    for r,z,ao,enamel in profile:
        row = []
        for j in range(n+1):
            t = 2*j/n-1
            a = t*(half_angle-.006)
            # La punta se pierde sobre el latón del canto, nunca en el óleo.
            # El perfil recto del centro deja sitio para el nombre y los clavos.
            tip = max(0, (abs(t)-.385)/.615) ** 2.45
            scale = 1 - .945*tip
            d = .419 + (r-.419)*scale
            level = z if z < .101 else z + (.1086-z)*tip
            row.append(poly.vert((d*sin(a), d*cos(a), level)))
        rows.append(row)
    for lower,upper,lo,hi in zip(rows,rows[1:],profile,profile[1:]):
        panel = lo[3] is not None and hi[3] is not None
        for j in range(n):
            ids = [lower[j],lower[j+1],upper[j+1],upper[j]]
            if panel:
                u,v = j/n,(j+1)/n
                poly.face(ids,[(u,1-lo[3]),(v,1-lo[3]),(v,1-hi[3]),(u,1-hi[3])],1)
            else:
                poly.face(ids,[(lo[2],.85)]*2+[(hi[2],.85)]*2)

    for j in range(n):
        poly.face([rows[0][j],rows[-1][j],rows[-1][j+1],rows[0][j+1]],[(.49,.85)]*4)
    for j in (0,-1):
        ids = [row[j] for row in rows]
        cap = sum((Vector(poly.pos[i]) for i in ids),Vector((0,0,0)))/len(ids)
        center = poly.vert(cap)
        if j == -1:
            ids.reverse()
        for i,k in zip(ids,ids[1:]+ids[:1]):
            poly.face([center,i,k],[(.87,.85)]*3)
    if studs:
        for sign in (-1,1):
            a = sign*studs
            x,y = .386*sin(a),.386*cos(a)
            circles = []
            steps = 10 if lite else 20
            for r,z,light in ((.014,.105,.36),(.013,.108,.62),(.011,.111,.98),
                              (.008,.114,.99),(.004,.116,1.),(.0006,.1164,.96)):
                row=[]
                for j in range(steps):
                    t=tau*j/steps
                    row.append((poly.vert((x+r*cos(t),y+r*sin(t),z)),(light,.84)))
                circles.append(row)
            for row,other in zip(circles,circles[1:]):
                for i in range(steps):
                    ids,uv=zip(row[i-1],row[i],other[i],other[i-1])
                    poly.face(ids,uv)
            ids,uv=zip(*circles[-1])
            poly.face(ids,uv)
    return poly.obj(name,[bronze,lettering])

def build(lite):
    scene=start()
    bronze=material('Bronce cepillado',234,(.42,.25,.085),metallic=.78,rough=.39)
    wood=material('Nogal oscuro',235,(.044,.015,.006),rough=.78)
    body=disk('Moneda de bestiario',lite,[bronze,wood])
    portrait=illustration(lite)
    ink=material('Esmalte intercambiable',255,(.013,.018,.016),metallic=.26,rough=.52)
    ribbons=[
        arc('Nombre en el anverso', .54, lite, bronze, ink, .473),
        arc('Vida en el anverso', .68, lite, bronze, ink),
        arc('Nombre y vida', 1.14, lite, bronze, ink, .388),
    ]
    export('bestiario-ligero' if lite else 'bestiario',[[part] for part in (body,portrait,*ribbons)])
    if lite:
        return
    grano(bronze,'Pátina',(48,48,54),((.075,.033,.009),(.36,.215,.084),(.73,.525,.26)),.13,luz=True)
    grano(wood,'Veta',(11,14,144),((.009,.003,.001),(.047,.017,.007),(.113,.041,.016)),.19,luz=True)
    inlay(body,wood)
    preview(portrait,'Ogro')
    body.scale.y=portrait.scale.y=-1
    for part,finish in zip(ribbons,('nombre','vida','completa')):
        # El ejemplo lleva siete divisiones de diez. Las otras dos piezas
        # quedan en el esquema para intercambiarlas sin cambiar el encuadre.
        part.scale.y=-1
        part.hide_set(finish != 'completa')
        part.hide_render=finish != 'completa'
        sample=material('Esmalte · '+finish,255,(.2,.03,.01),
                        'Esmalte-'+finish,metallic=.18,rough=.41)
        part.data.materials[1]=sample
        tree=sample.node_tree
        bs=tree.nodes.get('Principled BSDF')
        color=bs.inputs['Base Color'].links[0].from_socket
        color.node.extension='EXTEND'
        # Una reflexión estrecha deja leer el rojo incluso frente a la ventana.
        bs.inputs['Specular IOR Level'].default_value=.095
        bs.inputs['Roughness'].default_value=.335
        # Los filetes dorados y letras reflejan la luz del estudio.
        bump=tree.nodes.new('ShaderNodeBump')
        bump.location=(-335,-148)
        bump.inputs['Strength'].default_value=.36
        bump.inputs['Distance'].default_value=.0014
        tree.links.new(color,bump.inputs['Height'])
        tree.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
        tree.links.new(color,bs.inputs['Metallic'])
    bpy.ops.mesh.primitive_cube_add(size=2,location=(0,0,-.045))
    floor=bpy.context.active_object
    floor.scale=(1.34,1.24,.045)
    floor.name='Pizarra'
    floor.data.materials.append(material('Pizarra',0,(.046,.075,.069),rough=.96))
    scene.render.engine='CYCLES'
    scene.cycles.samples=16
    scene.view_settings.exposure=-.56
    scene.cycles.use_denoising=True
    # Si se desempaqueta el archivo en otro equipo, buscar los originales
    # a partir de la propia carpeta del taller.
    for image in bpy.data.images:
        if image.source == 'FILE' and image.packed_file:
            image.filepath_raw = bpy.path.relpath(image.filepath, start=str(LIB))
    save('Bestiario',(0,0,.042),1.02,location=(0,-2.16,1.85),resolution=(840,596))

if __name__ == '__main__':
    build(True)
    build(False)
