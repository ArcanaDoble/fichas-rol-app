# blender -b -P scripts/blender/estudio/fuego_brasero.py -- carpeta [prueba]
# La hoguera de los braseros y de la antorcha, simulada con Mantaflow. Después, fuego_cinta.py la monta.
# Se mira desde el mismo ángulo que la mesa: 53 grados sobre el horizonte.
import bpy, math, sys, os, random, time
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; SAL = a[0]; PRUEBA = len(a) > 1
INI, N, ELEV = 34, 68, math.asin(.8)
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = 24; s.frame_start = 1; s.frame_end = INI + N + 2; random.seed(4)
def obj(nombre, me): o = bpy.data.objects.new(nombre, me); s.collection.objects.link(o); return o
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1.17)); dom = bpy.context.object; dom.scale = (1.5, 1.5, 2.5); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
m = dom.modifiers.new('Fluido', 'FLUID'); m.fluid_type = 'DOMAIN'; d = m.domain_settings; d.domain_type = 'GAS'; d.resolution_max = 72 if PRUEBA else 112; d.cache_directory = SAL + '/cache'; d.cache_type = 'ALL'; d.cache_frame_start = 1; d.cache_frame_end = s.frame_end
d.use_adaptive_domain = True; d.use_noise = True; d.noise_scale = 2; d.noise_strength = 1.6; d.noise_pos_scale = 1.6; d.noise_time_anim = .22; d.vorticity = .16; d.burning_rate = .27; d.flame_smoke = .1; d.flame_vorticity = .55; d.flame_max_temp = 4.2; d.flame_ignition = 2.0; d.alpha = 1.0; d.beta = 4.6; d.use_dissolve_smoke = True; d.dissolve_speed = 12; d.time_scale = .82
for b in ('front', 'back', 'left', 'right', 'top', 'bottom'): setattr(d, 'use_collision_border_' + b, False)
# Focos irregulares: cada brasa prende y se calma por su cuenta.
for i in range(12):
    r = .31 * math.sqrt((i + .4) / 12); t = 2.39996 * i; bpy.ops.mesh.primitive_uv_sphere_add(radius=.045 + .028 * random.random(), segments=16, ring_count=8, location=(r * math.cos(t), r * math.sin(t), .10 + .09 * (1 - r / .3))); o = bpy.context.object; f = o.modifiers.new('Fluido', 'FLUID'); f.fluid_type = 'FLOW'; q = f.flow_settings; q.flow_type = 'FIRE'; q.flow_behavior = 'INFLOW'; q.fuel_amount = 1; q.temperature = 1.1; q.surface_distance = .35; q.use_initial_velocity = True; q.velocity_coord = (-.35 * math.cos(t) * r / .31, -.35 * math.sin(t) * r / .31, 1.15)
    for k in range(1, s.frame_end + 1, 5): q.fuel_amount = max(0, (1.25 if r < .15 else .62) * (.78 + .6 * math.sin(k * .37 + i * 1.9) * math.cos(k * .15 + i))); q.keyframe_insert('fuel_amount', frame=k)
    o.hide_render = True
bpy.ops.object.effector_add(type='TURBULENCE', location=(0, 0, .5)); t = bpy.context.object.field; t.strength = 1.1; t.size = .55; t.flow = .3; t.noise = .8
# Material: el calor pinta de rojo a crema. Casi nada de humo.
mt = bpy.data.materials.new('Llama'); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'flame'
cr = nt.nodes.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].position = .02; e[0].color = (.55, .02, 0, 1); e[1].position = 1; e[1].color = (1, .78, .36, 1)
for p, c in ((.22, (.95, .085, .004, 1)), (.48, (1, .24, .02, 1)), (.75, (1, .5, .1, 1))): x = e.new(p); x.color = c
po = nt.nodes.new('ShaderNodeValToRGB'); q = po.color_ramp.elements; q[0].position = .03; q[0].color = (0, 0, 0, 1); q[1].position = 1; q[1].color = (.62, .62, .62, 1)
for p, v in ((.16, .10), (.42, .62), (.62, 1), (.82, .66)): x = q.new(p); x.color = (v, v, v, 1)
mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = 4.4
nt.links.new(at.outputs['Fac'], cr.inputs['Fac']); nt.links.new(at.outputs['Fac'], po.inputs['Fac']); nt.links.new(po.outputs[0], mu.inputs[0]); nt.links.new(cr.outputs['Color'], em.inputs['Color'])
# La base se funde con las brasas: ahí el fuego nace, no se ve el foco.
geo = nt.nodes.new('ShaderNodeNewGeometry'); xyz = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; mr.inputs['From Min'].default_value = .16; mr.inputs['From Max'].default_value = .42; mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'
nt.links.new(geo.outputs['Position'], xyz.inputs[0]); nt.links.new(xyz.outputs['Z'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], mm.inputs[0]); nt.links.new(mu.outputs[0], mm.inputs[1]); nt.links.new(mm.outputs[0], em.inputs['Strength'])
nt.links.new(em.outputs[0], out.inputs['Volume']); dom.data.materials.append(mt)
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 1.9; cam = obj('c', c); mira = Vector((0, 0, .82)); cam.location = mira + 6 * Vector((0, -math.cos(ELEV), math.sin(ELEV))); cam.rotation_euler = (mira - cam.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = cam
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0
s.render.engine = 'CYCLES'; s.cycles.samples = 28; s.cycles.use_denoising = False; s.cycles.volume_step_rate = 1.0; s.cycles.max_bounces = 0; s.cycles.volume_max_steps = 256; s.view_settings.view_transform = 'Standard'; s.render.resolution_x, s.render.resolution_y = 216, 288; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGB'
s.render.threads_mode = 'FIXED'; s.render.threads = 5
t0 = time.time(); bpy.context.view_layer.objects.active = dom; dom.select_set(True)
with bpy.context.temp_override(object=dom, active_object=dom, scene=s): bpy.ops.fluid.bake_all()
print('HORNEADO', round(time.time() - t0), flush=True)
for i in (range(0, N, 9) if PRUEBA else range(N)): s.frame_set(INI + i); s.render.filepath = f'{SAL}/f{i:03d}.png'; bpy.ops.render.render(write_still=True)
print('HECHO', round(time.time() - t0), flush=True)
