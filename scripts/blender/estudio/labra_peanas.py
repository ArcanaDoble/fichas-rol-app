"""Troquel de las dos peanas. Unidades de taller en milésimas de casilla.

Las curvas describen piezas cerradas de metal. El acabado de los biseles se
modela a escala. El material y la luz se conservan al girar o levantar la pieza.
"""
from math import cos, sin, pi
from mathutils import Vector

TARNISH, BODY, CREST, LIP, LACQUER, INK, FACET, EDGE, WIRE, BONE, VAULT = range(11)


def cubic(points):
    a, b, c, d = (Vector(q) for q in points)

    def sample(t):
        u = 1-t
        return a*u**3 + b*(3*t*u*u) + c*(3*t*t*u) + d*t**3
    return sample


def solid(die, sections, finishes, side=1, grain=None):
    """Cerrar vientre, testas y filo. Cada sección va del interior al exterior."""
    # Un quad torcido hace que la normal se invierta al llegar a la punta.
    # Verificar ambos lados del corte antes de triangular la pieza.
    outside = max(range(len(finishes)), key=lambda i:
                  (sections[0][i][0]-sections[0][0][0]).length_squared)
    for start, end in zip(sections,sections[1:]):
        a,b = start[0][0], end[0][0]
        c,d = end[outside][0], start[outside][0]
        for x,y,z in ((a,b,c),(b,c,d),(c,d,a),(d,a,b)):
            if (y-x).cross(z-y) <= 0:
                raise ValueError(f'El perfil se pliega en {x}, {y}, {z}')
    rings = [[die.point(side*x, y, z) for (x,y),z in section] for section in sections]
    n = len(finishes)
    first = rings[0][0]

    def pigment(index):
        if grain is None:
            return (.5,.5)
        row, col = divmod(index-first,n)
        return (.5, 1.-grain[row][col])  # VEL1 invierte la V de Blender.

    def face(indices, material):
        order = indices if side > 0 else indices[::-1]
        die.face(order, [pigment(k) for k in order], material)

    for start, end in zip(rings, rings[1:]):
        for i, metal in enumerate(finishes):
            j = (i+1) % n
            face([start[i], end[i], end[j], start[j]], metal)
    face(rings[0], TARNISH)
    face(rings[-1][::-1], TARNISH)


def stroke(die, side, path, width, bed, height, count, feather=False, tilt=0):
    """Sección de una pluma o una moldura. La arista de la pluma divide
    las dos barbas y lleva una incisión estrecha a cada lado."""
    if die.lite:
        profile = [(-1,-.28),(-.77,.5),(.04,1),(.79,.45),(1,-.28)]
        finishes = [WIRE,CREST,BODY,CREST,TARNISH]
    elif feather:
        profile = [(-1,-.12),(-.97,.28),(-.86,.51),(-.35,.67),(-.11,.75),
                   (-.063,.63),(-.03,.96),(.032,1),(.074,.63),(.15,.71),
                   (.78,.48),(.95,.29),(1,-.08),(.90,-.42),(-.91,-.42)]
        finishes = [BODY,LIP,CREST,CREST,TARNISH,BODY,LIP,CREST,WIRE,
                    CREST,BODY,WIRE,TARNISH,TARNISH,TARNISH]
    else:
        profile = [(-1,-.29),(-.99,.23),(-.75,.65),(-.20,.94),(.06,1),
                   (.73,.60),(.98,.21),(1,-.29),(.88,-.54),(-.87,-.54)]
        finishes = [BODY,LIP,CREST,LIP,CREST,BODY,WIRE,TARNISH,TARNISH,TARNISH]
    count = max(3,(count+1)//3) if die.lite else count
    sections, grain = [], []
    distance = 0
    for i in range(count+1):
        t = i/count
        p = path(t)
        direction = (path(min(1,t+.0005))-path(max(0,t-.0005))).normalized()
        normal = Vector((-direction.y,direction.x))
        w = width(t)
        z = bed(t)
        h = height*(.32+.68*min(1,w/6))
        section = [(p+normal*(w*u), z+h*(v+tilt*u)) for u,v in profile]
        sections.append(section)
        if feather:
            # La veta se abre en espiga desde el raquis. La fase depende de
            # la longitud de arco para que los trazos no se estiren en las curvas.
            if i:
                distance += (p-prev).length
            prev = p
            grain.append([.59+(distance-abs(u)*w*1.35)/1110 for u,_ in profile])
            if not all(.53 < phase < 1 for phase in grain[-1]):
                raise ValueError('La veta de la pluma excede la banda UV del metal')
    solid(die,sections,finishes,side,grain or None)


def quill(die, side, path, w, level, height, count, tilt=.12):
    # La anchura se mantiene cerca de la raíz y cae poco a poco hacia la punta.
    def width(t):
        return .72+w*(1-t)**.72*min(1,.32+3.1*t)*(1+.65*sin(pi*t))
    def bed(t):
        return level - 4.5*t + 1.8*sin(pi*t) - 6*(1-t)**7
    stroke(die,side,path,width,bed,height,count,True,tilt)


def wings(die):
    """Primarias desplegadas, coberteras, álula y muñeca plegada.
    Las puntas siguen arcos distintos, como las hojas de un grabado."""
    primaries = [
        (20,(203,241),(346,149),(378,-37),(304,-140)),
        (20,(180,254),(284,230),(367,123),(390,-15)),
        (21,(170,267),(284,230),(346,149),(387,73)),
        (23,(160,278),(246,273),(342,198),(363,145)),
        (21,(145,284),(208,284),(300,265),(333,207)),
        (19,(130,295),(173,308),(259,289),(292,257)),
        (17,(112,301),(154,327),(215,317),(252,301)),
        (16,(95,312),(128,340),(161,342),(206,333)),
        (14,(72,322),(94,354),(126,358),(161,356)),
        (14,(52,329),(75,361),(92,365),(116,373)),
        (13,(24,337),(42,367),(53,368),(78,383)),
        (11,(3,341),(13,368),(19,369),(40,387)),
    ]
    coverts = [
        (19,(164,254),(238,198),(296,176),(282,84)),
        (19,(147,257),(233,225),(270,181),(293,124)),
        (17,(132,264),(200,251),(256,207),(296,168)),
        (15,(120,272),(177,273),(219,238),(260,215)),
        (14,(112,279),(147,289),(178,271),(222,251)),
        (12,(103,283),(123,299),(151,299),(175,287)),
        (10,(98,295),(105,313),(129,316),(147,312)),
        (10,(86,307),(94,329),(111,328),(123,332)),
        (9,(69,318),(71,335),(86,341),(98,347)),
        (9,(47,327),(55,347),(63,350),(76,357)),
        (8,(25,335),(31,348),(37,357),(51,364)),
    ]
    for s in (-1,1):
        for i,(w,*curve) in enumerate(primaries):
            quill(die,s,cubic(curve),w,150.5+min(i,6)*.73,11,19 if i<3 else 12 if i<7 else 9,.19)
        for i,(w,*curve) in enumerate(coverts):
            quill(die,s,cubic(curve),w,164.7+.17*i,9,13 if i<4 else 8,.16)
        # Una cinta cóncava se esconde bajo el pico del hombro.
        stroke(die,s,cubic([(0,351),(48,322),(132,328),(120,270)]),
               lambda t: 4.5+7*sin(pi*t)**.8,lambda t:167-1.6*t,9,19)
        stroke(die,s,cubic([(85,291),(96,239),(203,257),(255,158)]),
               lambda t: .64 + 11*sin(pi*t)**.76,
               lambda t: 171+3*sin(pi*t),9,20)
        quill(die,s,cubic([(112,265),(151,257),(195,246),(229,205)]),8,178,6,12)
        quill(die,s,cubic([(115,273),(135,265),(166,261),(194,243)]),8,177,6,10)
        quill(die,s,cubic([(117,277),(134,277),(141,274),(170,265)]),7,173,6,9)
        stroke(die,s,cubic([(91,281),(117,248),(145,282),(105,306)]),
               lambda t: .6+8*sin(pi*t)**.60,lambda t:172+4*sin(pi*t),9,15)
        quill(die,s,cubic([(2,351),(24,328),(52,344),(85,314)]),7,169,6,12)


def jaw(die):
    """Fauce de una sola pieza. Dos contornos guiados por curvas pareadas.
    El filo interior se curva en cada colmillo. La moldura exterior forma
    entrantes sobre el esmalte de la caja y se vuelve hacia dentro en la sien."""
    # Trayectoria del filo y del lomo, altura de la nervadura al final del tramo.
    spans = [
        ((22,311),(42,297),(43,269),     (18,386),(33,378),(48,371),  11),
        ((54,278),(58,292),(72,292),     (56,368),(65,365),(78,362),   1),
        ((92,290),(103,272),(94,244),    (95,358),(111,356),(131,355),12),
        ((110,253),(116,278),(133,275),  (145,355),(166,353),(178,354),1),
        ((149,265),(153,244),(138,207),  (181,335),(191,320),(201,310),13),
        ((163,220),(168,243),(192,239),  (209,302),(216,295),(225,289),2),
        ((216,220),(218,198),(204,158),  (237,281),(246,273),(262,265),13),
        ((229,168),(231,198),(254,193),  (275,258),(289,253),(305,250),2),
        ((277,171),(284,133),(266,92),   (304,228),(311,212),(319,197),15),
        ((281,106),(294,128),(313,139),  (325,188),(331,180),(337,169),2),
        ((339,98),(340,52),(327,-4),    (348,150),(355,137),(361,122),  12),
        ((339,4),(344,20),(355,28),     (369,104),(379,86),(383,71),     0),
        ((364,0),(373,-35),(352,-71),   (397,18),(396,-42),(383,-87),1),
        ((340,-85),(323,-77),(309,-54),  (370,-126),(321,-121),(308,-55),9),
    ]
    blades(die, spans, (0,311), (0,400))


def blades(die, spans, inner, outer):
    """Nervadura continua entre dos guías, con doble bisel y filete exterior."""
    n = 4 if die.lite else 11
    rows, cuts = [], []
    lift = 2
    for i, (a,b,c, x,y,z, rise) in enumerate(spans):
        left = cubic([inner,a,b,c])
        right = cubic([outer,x,y,z])
        for j in range(0 if i==0 else 1,n+1):
            t = j/n
            p, q = left(t), right(t)
            width = (p-q).length
            f = min(width/42,1)
            h = 156 + f*4 + lift*(1-t)**2 + rise*t*t
            bevel = min(6.7/width,.145)
            ridge = .39 + .065*sin(t*pi)
            if die.lite:
                edge = [(0,143),(0,h-4*f),(bevel,h),(ridge,h+6*f),
                        (1.,154),(1.,142)]
            else:
                edge = [(0,143),(0,h-7*f),(.35*bevel,h-3*f),(bevel,h),
                        (ridge-.023,h+6*f),(ridge,h+6.5*f),(ridge+.037,h+5*f),
                        (1-2.1*bevel,156),(1-1.6*bevel,153),
                        (1-1.18*bevel,155),(1-.65*bevel,157),
                        (1.,153),(1.,142)]
            rows.append([(p.lerp(q,v),height) for v,height in edge])
            cuts.append([.04+.39*v for v,_ in edge])
        inner,outer,lift = c,z,rise
    finishes = ([TARNISH,LIP,CREST,BODY,BODY,TARNISH] if die.lite else
                [TARNISH,BODY,LIP,CREST,LIP,CREST,BODY,TARNISH,INK,WIRE,CREST,BODY,TARNISH])
    reflected = [[(Vector((-p.x,p.y)),h) for p,h in row] for row in reversed(rows[1:])]
    solid(die,reflected+rows,finishes,grain=cuts[:0:-1]+cuts)
