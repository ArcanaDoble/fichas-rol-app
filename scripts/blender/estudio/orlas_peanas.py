"""Ouroboros de Velada. Talla en milésimas del cuño.

El torno, las escamas y la cabeza son piezas independientes de metal.
La cara central puede recibir cualquier ilustración de la mesa.
"""
from math import cos, sin, tau, pi
from mathutils import Vector
from labra_peanas import (TARNISH, BODY, CREST, LIP, INK, WIRE, BONE,
                          VAULT, solid, cubic, stroke)


def collar(die):
    """Asiento del retrato y canto estriado. Dejar el sello del reverso al aire."""
    profile = [(275,12,TARNISH),(282,3,CREST),(289,3,INK),(297,8,VAULT),
               (355,6,INK),(366,2,WIRE),(373,2,LIP),(379,6,TARNISH),
               (398,7,INK),(408,3,BODY),(417,3,CREST),(427,9,LIP),
               (430,15,BODY),(429,22,LIP),(425,24,INK),(423,28,VAULT),
               (423,49,TARNISH),(425,54,WIRE),(428,60,BODY),(427,68,CREST),
               (424,75,LIP),(419,76,BODY),(415,69,INK),(399,86,TARNISH),
               (355,117,INK),(341,134,BODY),(335,140,BODY),(329,145,CREST),
               (323,144,INK),(318,136,VAULT),(312,127,TARNISH),(287,69,INK)]
    if die.lite:
        profile = [profile[i] for i in (0,1,7,10,12,14,15,16,18,20,21,22,23,24,26,27,28,29,30)]
    rows = []
    count = 112 if die.lite else 288
    for i in range(count):
        a = tau*i/count
        row = []
        for r,z,_ in profile:
            x = r-(4.8 if i%2 and 25<z<53 else 2 if i%2 and 56<z<72 else 0)
            knurl = 3.2 if i%2 and 54<=z<=76 else 0
            row.append(die.point(x*cos(a),x*sin(a),z-knurl))
        rows.append(row+[row[0]])
    for p,q in zip(rows,rows[1:]+rows[:1]):
        for j,(_,_,metal) in enumerate(profile):
            die.face([p[j],q[j],q[j+1],p[j+1]],[(.5,.5)]*4,metal)


def scales(die):
    """Un octavo de la trenza. Tres filas alternan raíz, lomo y punta.
    La fila central monta sobre las otras dos como las tejas de un tejado.
    """
    pitch = tau/40
    profile = [(-1,-7),(-.99,-1),(-.91,.56),(-.65,1.3),(-.13,4.8),
               (.03,5.3),(.22,4),(.85,1),(.98,-.5),(1,-7)]
    colors = [INK,WIRE,BODY,CREST,CREST,CREST,BODY,WIRE,TARNISH,INK]
    sections = [(0,.048,6.),(.14,.37,6.6),(.35,.76,5.6),(.58,.98,2.4),
                (.70,1.0,.2),(.85,.90,-3.),(.95,.60,-7.),(1.,.16,-9.)]
    if die.lite:
        profile = [profile[i] for i in (0,2,5,7,9)]
        colors = [WIRE,CREST,BODY,BODY,INK]
        sections = [sections[i] for i in (0,2,3,5,7)]
    for k in range(5):
        for j,(r,width,slant) in enumerate([(352,15,-5.),(396,17,5.),(375,18.3,0)]):
            cuts = []
            for t,spread,lift in sections:
                row=[]
                for u,v in profile:
                    a = pitch*(k + (.49 if j==2 else 0) + (t-.5)*1.30)
                    y = r+u*width*spread+slant*(2*t-1)
                    d = y-335
                    h = 131-.37*d-.00475*d*d+lift+v*(.46+.54*spread)
                    # Ligera asimetría del golpe de cincel en la arista.
                    h += .95*sin(3.2*k+4*j+4*t+u)*spread
                    if j==2:
                        h += 3.2
                    row.append((Vector((y*sin(a),y*cos(a))),h))
                cuts.append(row)
            finishes = colors[:]
            if not die.lite and (k+j)%3 == 0:
                finishes[1] = LIP
                finishes[4] = BODY
            solid(die,cuts,finishes)


def head(die):
    """Perfil del ofidio en los ejes del dibujo de taller. Boca abierta
    entre dos volúmenes, ceja en doble voluta y pupila rasgada de niel."""
    def relief(sections, upper=CREST, lower=BODY, bed=95):
        # x, contorno interior, contorno exterior y cota del lomo.
        # Redondear el canto bajo la mandíbula en vez de dejar una
        # pared vertical. Así recibe luz al ras de una casilla.
        profile = [(0,0),(.025,.43),(.082,.72),(.17,.91),(.32,.983),
                   (.47,1),(.62,.974),(.73,.92),(.815,.829),(.91,.67),
                   (.965,.46),(.993,.28),(1,0)]
        colors = [TARNISH,BODY,WIRE,upper,upper,upper,lower,BODY,BODY,
                  lower,BODY,TARNISH,INK]
        if die.lite:
            profile = [profile[i] for i in (0,2,4,6,8,10,12)]
            colors = [BODY,WIRE,upper,BODY,BODY,TARNISH,INK]
        rows = [[(Vector((x,a+(b-a)*t)),bed+(top-bed)*w)
                 for t,w in profile] for x,a,b,top in sections]
        solid(die,rows,colors)

    def cut(path,w,start,height,count=12,tilt=0,tip=1):
        stroke(die,1,cubic(path),lambda t:tip+w*(sin(pi*t)**.66),
               (lambda t:start) if not callable(start) else start,height,count,tilt=tilt)

    # La cola se afila bajo el colmillo, siguiendo la tangente de la trenza.
    relief([(582,1093,1097,125),(607,1084,1103,133),(641,1078,1108,137),
            (671,1068,1112,139),(705,1057,1113,134),(731,1048,1114,127),
            (756,1043,1111,120),(791,1046,1092,109),(815,1054,1082,104)],
           BODY, TARNISH, 89)
    cut([(592,1097),(671,1097),(693,1074),(783,1061)],3.3,
        lambda t:127+12*sin(pi*t)-13*t**4,4,17,-.22)
    # Cuello que sale de las escamas y bóveda hasta el hocico.
    relief([(377,987,997,128),(399,989,1033,135),(427,994,1059,143),
            (464,995,1087,149),(495,996,1092,157),(531,988,1091,165),
            (565,985,1091,169),(595,987,1084,167),(617,994,1080,165),
            (644,1009,1080,161),(667,1019,1077,162),(687,1021,1079,166),
            (699,1025,1081,166),(709,1030,1081,164),(718,1036,1077,160),
            (724,1043,1071,155),(727,1052,1064,149)],BODY,TARNISH)
    # Mandíbula inferior y comisura. La cola pasa por debajo del colmillo.
    relief([(467,1074,1082,124),(481,1060,1117,135),(495,1054,1131,147),
            (508,1051,1141,155),(521,1052,1145,162),(542,1059,1149,167),
            (552,1068,1150,165),(564,1084,1150,161),(580,1093,1149,155),
            (602,1100,1144,153),(627,1104,1139,149),(657,1107,1137,145),
            (679,1114,1135,141),(689,1118,1132,137),(695,1124,1128,129)],
           BODY,TARNISH,80)
    # Diente curvo en sección, afilado al doblarse sobre la cola.
    def tooth():
        rows = []
        guide = [(663,1069,5,157),(663,1073,8.5,160),(662,1079,9.2,161),
                 (661,1088,7.8,161),(658,1098,5.6,159),(654,1106,3.8,156),
                 (649,1113,1.3,149)]
        for x,y,w,z in guide:
            rows.append([(Vector((x-w*t,y)),z+w*h) for t,h in [
                (-1,-1.7),(-.94,-.1),(-.61,.55),(-.17,.77),
                (.29,.66),(.87,.10),(1,-.9),(.84,-2.3)]])
        solid(die,rows,[TARNISH,BODY,LIP,BONE,LIP,CREST,BODY,INK])
    tooth()
    # Escudos de la garganta. Los labios se solapan sobre el doblez
    # de la mandíbula y dibujan una hilera de medias lunas bruñidas.
    for i, (x, y, z) in enumerate([(507,1116,154),(524,1122,159),
                                    (543,1127,159),(562,1130,154),
                                    (581,1129,150),(602,1126,146),
                                    (621,1126,142)]):
        if die.lite and i%2:
            continue
        cut([(x+3,y-9),(x-2,y+5),(x+2,y+15),(x+20,y+14)],
            3.9 if die.lite else 3.1,
            lambda t:z+2*sin(t*pi)-(24 if i<4 else 19)*t,6.6,9,-.19)
    # Pequeñas placas de la mejilla y cubierta del cuello.
    if not die.lite:
        for i in range(3):
            x = 440+i*21
            cut([(x-26,1031+i*9),(x-22,1047+i*10),(x-4,1064+i*10),(x+18,1056+i*10)],
                6,lambda t:143+i*4+5*t,6.5,10,.18)
    # Dos volutas sobre la nuca del animal y arco supraorbital.
    cut([(469,1066),(495,1024),(554,993),(593,999)],11,168,18,22,.15)
    cut([(583,999),(602,995),(636,1009),(651,1039)],10,166,19,14,.18)
    cut([(443,982),(422,1017),(471,1043),(541,1013)],10,
        lambda t:153+15*t,16,18,-.34)
    cut([(436,1005),(422,977),(463,960),(465,985)],6.6,154,12,15)
    cut([(466,984),(466,993),(459,994),(454,990)],3.3,154,8,8)
    cut([(521,970),(506,984),(540,997),(569,995)],7.3,164,11,13)
    cut([(514,977),(514,965),(532,958),(532,974)],4.7,165,9,10)
    # Mejilla articulada, belfo y puente nasal.
    cut([(497,1114),(498,1052),(553,1045),(579,1075)],11.8,
        lambda t:150+13*t,11,18,.1)
    cut([(546,1082),(589,1060),(638,1070),(681,1064)],7.4,161,10.5,17,.15)
    cut([(617,1027),(655,1017),(699,1029),(717,1059)],6.1,164,11,16)
    cut([(526,1109),(547,1077),(585,1109),(617,1111)],7.2,
        lambda t:164-12*t,8,17,-.21)
    cut([(613,1110),(644,1113),(666,1112),(688,1126)],6.9,
        lambda t:153-15*t,6.5,14,-.23)

    # El ojo y la fosa nasal están tallados en el mismo metal, sin engastes.
    def lens(cx,cy,rx,ry,z,rise,material,angle=0):
        rows = []
        steps = 7 if die.lite else 14
        for i in range(steps+1):
            t = pi*(.04+.92*i/steps)
            x = -rx*cos(t)
            width = ry*sin(t)
            ring = []
            for p,h in [(-1,-2),(-.86,.24),(-.35,.93),(0,1),(.85,.44),(1,-3)]:
                ring.append((Vector((cx+x,cy+width*p+x*angle)),z+rise*(h*sin(t)-.05)))
            rows.append(ring)
        solid(die,rows,[INK,material,material,material,INK,INK])

    lens(588,1028,34,19,168,5,INK,.17)
    lens(589,1029,21,15,172,7,CREST,.10)
    lens(591,1029,4,13.8,179,1.8,INK)
    cut([(553,1026),(571,1048),(604,1055),(619,1033)],3.2,167,6,16)
    lens(690,1049,13,6,165,3,INK,.36)
    cut([(677,1048),(683,1036),(700,1040),(704,1059)],3.7,167,7,10)
    # El contorno de referencia ya sigue la curvatura del aro.
    for i,(x,y,z) in enumerate(die.pos):
        die.pos[i]=((x-.589)*.70,(y-.601)*.745,z)
