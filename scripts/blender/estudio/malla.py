"""Mallas de Velada. Exporta el objeto evaluado, con UV, normales de esquina y metal."""
from pathlib import Path
from math import cos, sin, tau
from struct import pack
from collections import defaultdict
import bpy
from mathutils import Vector as V

ROOT = Path(__file__).resolve().parents[3]
LIB = ROOT / 'docs/design/references/velada-estudio'
WEB = ROOT / 'services/patio-de-ceniza/relieve/estudio'
WEB.mkdir(parents=True, exist_ok=True)
LIB.mkdir(parents=True, exist_ok=True)

def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.unit_settings.system = 'METRIC'
    s.unit_settings.scale_length = .05
    s.view_settings.view_transform = 'Standard'
    s.world = bpy.data.worlds.new('Luz de taller')
    s.world.color = (.23, .24, .26)
    return s


def material(title, part, rgb, pigment=None, metallic=0, rough=.78, alpha=False):
    m = bpy.data.materials.new(title)
    m['velada'] = part
    m.use_nodes = True
    m.diffuse_color = (*rgb, 1)
    bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*rgb, 1)
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metallic
    if pigment:
        tex = m.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(str(LIB / (pigment+'.png')),check_existing=True)
        if not tex.image.packed_file:
            tex.image.pack()
        tex.location = (-340,260)
        m.node_tree.links.new(tex.outputs['Color'], bs.inputs['Base Color'])
        if alpha:
            m.node_tree.links.new(tex.outputs['Alpha'], bs.inputs['Alpha'])
            m.surface_render_method = 'DITHERED'
    return m


class Mesh:
    """Herramientas comunes. Las coordenadas de las láminas siguen la convención UV de Blender."""
    def __init__(self):
        self.pos, self.faces, self.tex, self.mats = [], [], [], []

    def vert(self, p):
        self.pos.append(tuple(p))
        return len(self.pos)-1

    def face(self, ids, uv, mat=0):
        self.faces.append(tuple(ids))
        self.tex.extend(uv)
        self.mats.append(mat)

    def loops(self, rows, values=None, mat=0, shift=0, breadth=1):
        n = len(rows[0])
        for i, (row, nxt) in enumerate(zip(rows,rows[1:])):
            a,b = values[i:i+2] if values else (i/(len(rows)-1),(i+1)/(len(rows)-1))
            for j in range(n):
                k = (j+1)%n
                u,v = shift+breadth*j/n,shift+breadth*(j+1)/n
                self.face([row[j],row[k],nxt[k],nxt[j]],[(u,a),(v,a),(v,b),(u,b)],mat if isinstance(mat,int) else mat[i])

    def tube(self, path, radii, steps, mat=0, warp=None, phase=0, start=0, width=1, height=1, initial=None, caps=False):
        rows = []
        prev = initial
        ends = []
        v = [0]
        for i,p in enumerate(path):
            if i:
                v.append(v[-1]+(p-path[i-1]).length)
            t = (path[min(len(path)-1,i+1)]-path[max(0,i-1)]).normalized()
            if prev is None:
                prev = V((1,0,0)) if abs(t.x)<.91 else V((0,1,0))
            y = t.cross(prev).normalized()
            x = y.cross(t).normalized()
            row = []
            for j in range(steps):
                a = phase+tau*j/steps
                factor = warp(i,a) if warp else 1
                row.append(self.vert(p+(x*cos(a)+y*sin(a))*radii[i]*factor))
            prev=x
            rows.append(row)
            ends.append(t)
        self.loops(rows, [q*height/max(v[-1],.000001) for q in v], mat, start, width)
        if caps:
            for ids in (rows[0][::-1],rows[-1]):
                self.face(ids,[(.5+.47*cos(tau*j/steps),.5+.47*sin(tau*j/steps)) for j in range(steps)],mat)
        return rows

    def swatch(self, quarter, first=0, span=(1,1), origin=(0,0)):
        """Reservar margen para los mipmaps del lino, corcho, latón y hierro."""
        x,y=.015+.5*(quarter%2),.515-.5*(quarter//2)
        self.tex[first:]=[(x+.47*(origin[0]+u*span[0]),y+.47*(origin[1]+v*span[1]))
                          for u,v in self.tex[first:]]

    def lathe(self, profile, steps, mat=0, phase=0, warp=None, caps=True):
        """Perfil vertical (radio, cota). UV a distancia de arco y caras de cierre con UV planas."""
        rows=[]
        values=[0.]
        for i,(r,h) in enumerate(profile):
            if i:
                rp,hp=profile[i-1]
                values.append(values[-1]+((r-rp)**2+(h-hp)**2)**.5)
            row=[]
            for j in range(steps):
                a=phase+tau*j/steps
                p=V((r*cos(a),r*sin(a),h))
                row.append(self.vert(warp(i,a,p) if warp else p))
            rows.append(row)
        self.loops(rows,[v/values[-1] for v in values],mat)
        if caps:
            for k,face in ((0,rows[0][::-1]),(-1,rows[-1])):
                radius=profile[k][0]
                self.face(face,[(.5+.45*self.pos[j][0]/radius,.5+.45*self.pos[j][1]/radius) for j in face],
                          mat if isinstance(mat,int) else mat[k])
        return rows

    def obj(self,name,materials,smooth=True):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.pos,[],self.faces)
        me.update()
        for mat in materials:
            me.materials.append(mat)
        for f, m in zip(me.polygons,self.mats):
            f.use_smooth = smooth
            f.material_index = m
        uv = me.uv_layers.new(name='Pigmento')
        if len(uv.data)!=len(self.tex):
            raise ValueError('UV incompletas en '+name)
        for slot,xy in zip(uv.data,self.tex):
            slot.uv=xy
        obj=bpy.data.objects.new(name,me)
        bpy.context.collection.objects.link(obj)
        return obj


def packed(objects):
    """16 bits por componente. No compartir puntos en costuras de UV o normales duras."""
    points,indices,lookup=bytearray(),bytearray(),{}
    dg=bpy.context.evaluated_depsgraph_get()
    for obj in objects:
        evaluated=obj.evaluated_get(dg)
        me=evaluated.to_mesh()
        transform=evaluated.matrix_world
        normal=transform.to_3x3().inverted_safe().transposed()
        me.calc_loop_triangles()
        uv=me.uv_layers.active
        for tri in me.loop_triangles:
            kind=me.materials[tri.material_index]['velada']
            face=[]
            for loop in tri.loops:
                p=transform @ me.vertices[me.loops[loop].vertex_index].co
                n=(normal @ me.corner_normals[loop].vector).normalized()
                u,v=uv.data[loop].uv if uv else (.5,.5)
                key=pack('<hhh hhh HH B',*(round(x*16384) for x in p),*(round(x*32767) for x in n),
                         round(u*65535),round((1-v)*65535),kind)
                if key not in lookup:
                    lookup[key]=len(lookup)
                    points.extend(key)
                face.append(lookup[key])
            if len(set(face))==3:
                indices.extend(pack('<HHH',*face))
        evaluated.to_mesh_clear()
    assert len(lookup)<65536
    return pack('<II',len(lookup),len(indices)//2)+points+indices


def export(name, groups):
    bpy.context.view_layer.update()
    body=bytearray(pack('<4sHH',b'VEL1',len(groups),0))
    for group in groups:
        part=packed(group)
        body.extend(part)
        print(name,group[0].name,len(part),'bytes')
    (WEB/(name+'.bin')).write_bytes(body)


def save(label, focus, span, location=(1.34,-2.16,1.52), resolution=(1000,1000)):
    s=bpy.context.scene
    # Guardar una escena editable y encuadrada con los pigmentos dentro del .blend.
    for title,power,at,size,color in (
        ('Ventana',83,(-1.6,-1.7,2.4),2.1,(1.,.876,.718)),
        ('Rebote',26,(1.6,-.23,1.3),2.4,(.79,.88,1.)),
        ('Perfil',45,(.34,1.89,1.9),1.2,(1.,.82,.51)),
    ):
        light=bpy.data.lights.new(title,'AREA')
        light.energy=power
        light.shape='DISK'
        light.size=size
        light.color=color
        obj=bpy.data.objects.new(title,light)
        s.collection.objects.link(obj)
        obj.location=at
        obj.rotation_euler=(V(focus)-obj.location).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new('Detalle')
    obj=bpy.data.objects.new('Detalle',data)
    s.collection.objects.link(obj)
    s.camera=obj
    data.type='ORTHO'
    data.ortho_scale=span
    obj.location=location
    obj.rotation_euler=(V(focus)-obj.location).to_track_quat('-Z','Y').to_euler()
    s.render.resolution_x, s.render.resolution_y = resolution
    s.render.resolution_percentage=100
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            sp.region_3d.view_distance=span*1.35
            sp.region_3d.view_location=V(focus)
            sp.region_3d.view_rotation=obj.rotation_euler.to_quaternion()
            sp.shading.color_type='TEXTURE'
            sp.overlay.show_overlays=False
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(LIB/(label+'.blend')),compress=True)
