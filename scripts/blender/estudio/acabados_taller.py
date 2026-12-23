"""Superficies editables de Blender. El juego usa los materiales de WebGL.

En los metales y el torno, U contiene la luz precalculada. En la tela la
suciedad asciende por el eje local de la tea, igual que en velas.js.
"""


def grano(mat, nombre, escala, tonos, relieve, *, luz=False, chamuscado=False):
    tree = mat.node_tree
    bs = tree.nodes.get('Principled BSDF')
    bs.location = (340, 220)
    tree.nodes.get('Material Output').location = (665, 230)
    link = tree.links.new

    def node(kind, title, x, y):
        nd = tree.nodes.new('ShaderNode' + kind)
        nd.location = (x, y)
        nd.label = title
        return nd

    coords = node('TexCoord', 'Pieza', -1210, 250)
    scale = node('VectorMath', 'Sentido del grano', -985, 260)
    scale.operation = 'MULTIPLY'
    scale.inputs[1].default_value = escala
    link(coords.outputs['Object'], scale.inputs[0])
    grain = node('TexNoise', nombre, -752, 260)
    grain.inputs['Scale'].default_value = 1
    grain.inputs['Detail'].default_value = 3.5
    grain.inputs['Roughness'].default_value = .64
    link(scale.outputs[0], grain.inputs['Vector'])

    value = grain.outputs['Fac']
    if luz or chamuscado:
        axis = node('SeparateXYZ', 'Altura' if chamuscado else 'Luz del perfil', -749, -170)
        link(coords.outputs['Object' if chamuscado else 'UV'], axis.inputs[0])
        tone = node('Math', 'Brea quemada' if chamuscado else 'Contacto', -515, 242)
        tone.operation = 'SUBTRACT' if chamuscado else 'MULTIPLY'
        link(value, tone.inputs[0])
        if chamuscado:
            char = node('MapRange', 'Carbonización', -517, -116)
            char.inputs['From Min'].default_value = .335
            char.inputs['From Max'].default_value = .566
            char.inputs['To Max'].default_value = .43
            link(axis.outputs['Z'], char.inputs['Value'])
            link(char.outputs[0], tone.inputs[1])
        else:
            link(axis.outputs['X'], tone.inputs[1])
        value = tone.outputs[0]

    ramp = node('ValToRGB', mat.name, -252, 310)
    stops = ramp.color_ramp.elements
    stops[0].position, stops[1].position = .23, .70
    stops.new(.49)
    for stop, rgb in zip(stops, tonos):
        stop.color = (*rgb, 1)
    link(value, ramp.inputs['Fac'])
    link(ramp.outputs['Color'], bs.inputs['Base Color'])
    bump = node('Bump', 'Desgaste', -190, -65)
    bump.inputs['Strength'].default_value = relieve
    bump.inputs['Distance'].default_value = .002
    link(grain.outputs['Fac'], bump.inputs['Height'])
    link(bump.outputs['Normal'], bs.inputs['Normal'])
