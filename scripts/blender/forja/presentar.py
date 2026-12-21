"""Montaje para F12. Los objetos que comparte la demostración se enlazan tras exportar VEL1."""
from math import cos, sin, radians
from pathlib import Path
import bpy
from mathutils import Matrix, Vector as V


def barniz(mat, rough, variacion, grano=170):
    nodos = mat.node_tree.nodes
    conectar = mat.node_tree.links.new
    bs = nodos.get('Principled BSDF')
    if not bs:
        return
    noise = nodos.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = grano
    noise.inputs['Detail'].default_value = 4
    noise.location = -870, -330
    rugoso = nodos.new('ShaderNodeMapRange')
    rugoso.inputs['To Min'].default_value = max(.064, rough - variacion)
    rugoso.inputs['To Max'].default_value = min(1, rough + variacion)
    rugoso.location = -625, -210
    conectar(noise.outputs['Fac'], rugoso.inputs[0])
    conectar(rugoso.outputs[0], bs.inputs['Roughness'])
    relieve = nodos.new('ShaderNodeBump')
    relieve.inputs['Distance'].default_value = .00043
    relieve.inputs['Strength'].default_value = .25
    relieve.location = -370, -335
    conectar(noise.outputs['Fac'], relieve.inputs['Height'])
    color = bs.inputs['Base Color']
    if color.is_linked:
        relieve2 = nodos.new('ShaderNodeBump')
        relieve2.location = -260, -84
        relieve2.inputs['Distance'].default_value = .0013
        relieve2.inputs['Strength'].default_value = .43
        conectar(color.links[0].from_socket, relieve2.inputs['Height'])
        conectar(relieve.outputs['Normal'], relieve2.inputs['Normal'])
        relieve = relieve2
    conectar(relieve.outputs['Normal'], bs.inputs['Normal'])


def pigmento(mat, rgb, transmision):
    bs = mat.node_tree.nodes.get('Principled BSDF')
    if not bs:
        return
    base = bs.inputs['Base Color']
    for arista in list(base.links):
        mat.node_tree.links.remove(arista)
    base.default_value = (*rgb, 1)
    bs.inputs['Transmission Weight'].default_value = transmision
    bs.inputs['Coat Weight'].default_value = .31
    bs.inputs['Coat Roughness'].default_value = .086
    bs.inputs['Roughness'].default_value = .153
    bs.inputs['Metallic'].default_value = 0
    bs.inputs['IOR'].default_value = 1.455


def presentacion(scene, lib, modelos, mats, info):
    for i, rough in enumerate([.76,.49,.79,.80,.71,.36,.25,.49,.77,.88]):
        barniz(mats[i], rough, .21, 95 if i in (0,1,2,3) else 146)
    pigmento(mats[10], (.39,.60,.5), .70)
    pigmento(mats[12], (.75,.286,.023), .68)
    pigmento(mats[13], (.023,.361,.274), .78)
    # Se cargan las tres tallas ya aprobadas sin volver a crear sus originales.
    originales = {}
    for clave, nombre in [('pocion','Poción'),('pergamino','Pergamino'),('venda','Vendaje')]:
        with bpy.data.libraries.load(str(lib/(nombre+' de Bran.blend')),link=False) as (src, dst):
            dst.objects = [n for n in src.objects if n not in ('Gota de elixir','Ventana','Rebote','Perfil','Detalle')]
        originales[clave] = [o for o in dst.objects if o.type == 'MESH']
    for m in bpy.data.materials:
        if m.name.startswith('Granate · vidrio soplado'):
            pigmento(m, (.58,.019,.018), .68)
    for k in ('llave','presteza','antidoto','monedas'):
        originales[k] = [modelos[k]]

    def insertar(clave, x, y, z, talla, giro=0):
        os = originales[clave]
        rot = Matrix.Rotation(radians(giro),4,'Z')
        if clave=='pocion':
            rot = rot @ Matrix.Rotation(-1.396,4,'X')
        elif clave=='pergamino':
            rot = rot @ Matrix.Rotation(radians(-21),4,'Z')
        def local(o):
            return o.matrix_basis if clave in ('pergamino','venda') else Matrix.Identity(4)
        pts = [(rot @ local(o)) @ p.co for o in os for p in o.data.vertices]
        mn, mx = [V(tuple(f(p[i] for p in pts) for i in range(3))) for f in (min,max)]
        escala = talla / max((mx-mn)[:2])
        centro = V(((mx.x+mn.x)/2, (mx.y+mn.y)/2, mn.z))
        matriz = Matrix.Translation(V((x,y,z))-centro*escala) @ Matrix.Scale(escala,4) @ rot
        for o in os:
            copia = o.copy()
            copia.hide_render = False
            copia.animation_data_clear()
            scene.collection.objects.link(copia)
            copia.matrix_world = matriz @ local(o)

    fichas = [('pocion',.233,-24), ('venda',.225,-14), ('presteza',.237,-13),
              ('pergamino',.223,-18), ('llave',.24,-39), ('antidoto',.238,14)]
    for (nombre,talla,giro),(x,y,z) in zip(fichas, info['gaveta']['sites']):
        insertar(nombre,x-1.22,y-.011,z+.0004,talla*.95,giro)
    for (nombre,talla,giro),(x,y,z) in zip(fichas, info['astrolabio']['sites']):
        insertar(nombre,x,y-.009,z+.0004,talla*.596,giro)
    insertar('pocion',0,-.013,.065,.317,-24)
    centro=modelos['pasador']
    centro.location.y=-.194
    for i,(nombre,talla,giro) in enumerate([('pocion',.316,-6), ('pergamino',.266,2), ('antidoto',.393,0)]):
        x,y,z=info['bandolera']['sites'][i]
        insertar(nombre,x+1.24,y-.024,z+.001,talla*.965,giro)
        if i!=1:
            paso=centro.copy()
            scene.collection.objects.link(paso)
            paso.location.x=x+1.24
            if i==0:
                paso.scale.z=1.16
    for i,(nombre,talla,giro) in enumerate([('venda',.191,-22),('llave',.197,-31),('monedas',.201,-14)]):
        insertar(nombre,(i-1)*.314,-.807,.0218,talla*.91,giro)
    insertar('monedas',-1.33,-.77,0,.254,-23)
    insertar('llave',.97,-.765,.001,.45,-68)
    insertar('antidoto',1.42,-.811,0,.346,49)
    for k in ('llave','presteza','antidoto','monedas'):
        # La pieza en bruto se conserva en las copias con malla compartida.
        bpy.data.objects.remove(modelos[k], do_unlink=True)

    # La mesa de nogal procede del mismo archivo de Velada que monta Three.
    ruta = Path(__file__).resolve().parents[3] / 'services/patio-de-ceniza/original/arte/nogal-de-mesa.webp'
    mesa = bpy.data.materials.new('Mesa del máster · nogal')
    mesa.use_nodes=True
    nodos = mesa.node_tree.nodes
    textura=nodos.new('ShaderNodeTexImage')
    textura.location=-700,220
    textura.image=bpy.data.images.load(str(ruta))
    difuso=nodos.get('Principled BSDF')
    mesa.node_tree.links.new(textura.outputs['Color'],difuso.inputs['Base Color'])
    barniz(mesa,.82,.1)
    bpy.ops.mesh.primitive_plane_add(size=5,location=(0,0,-.00015))
    bpy.context.object.name='Madera de Velada'
    bpy.context.object.data.materials.append(mesa)

    def foco(nombre, xyz, potencia, color, size, lado):
        bpy.ops.object.light_add(type='AREA',location=xyz)
        lampara=bpy.context.object
        lampara.name=nombre
        lampara.rotation_euler=(-V(xyz)).to_track_quat('-Z','Y').to_euler()
        lampara.data.energy=potencia
        lampara.data.color=color
        lampara.data.shape='RECTANGLE'
        lampara.data.size=size
        lampara.data.size_y=lado

    scene.world.color=(.139,.103,.08)
    foco('Luz de ventana',(-2.01,.85,3.8),182,(1,.89,.73),1.85,2.77)
    foco('Rebote suave',(.65,-3.3,1.88),52,(1,.82,.67),3.72,1.34)
    foco('Reflejo del esmalte',(1.83,1.7,1.67),47,(.69,.84,1),.334,2.04)
    ang=radians(27)
    bpy.ops.object.camera_add(location=(0,-.136-sin(ang)*6,cos(ang)*6),rotation=(ang,0,0))
    scene.camera=bpy.context.object
    scene.camera.data.type='ORTHO'
    scene.camera.data.ortho_scale=3.94
    scene.render.engine='CYCLES'
    scene.cycles.samples=48
    scene.cycles.use_denoising=True
    scene.render.resolution_x=2280
    scene.render.resolution_y=1140
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.image_settings.file_format='PNG'
