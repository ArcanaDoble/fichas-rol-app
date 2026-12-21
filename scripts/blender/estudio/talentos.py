"""Cuatro talentos de Bran. Cuerpo común, esmalte, cuatro relieves intercambiables.

blender --background --factory-startup --python scripts/blender/estudio/talentos.py
Mantener el eje de volteo en el centro. El reverso se ve al gastar el talento.
"""
from pathlib import Path
from math import sin, cos, tau, pi
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy
from mathutils import Matrix
from malla import V, Mesh, start, material, export, save

start()
bronce, pulido, oxido, dorado, marfil, hierro, esmalte, filo, tinte = range(9)
mats = [material(nombre,201+i,col,'cinto' if i==esmalte else 'peltre',metal,rough)
        for i,(nombre,col,metal,rough) in enumerate((
            ('Bronce · canto',(0.49,.32,.11),.67,.54),
            ('Bronce · bruñido',(.78,.5,.21),.78,.44),
            ('Bronce · sombra',(.19,.084,.046),.37,.68),
            ('Oro viejo',(.8,.59,.22),.68,.37),
            ('Marfil tallado',(.91,.83,.62),.13,.58),
            ('Acero · revenido',(.091,.077,.068),.37,.64),
            ('Esmalte verde',(.027,.16,.13),.18,.34),
            ('Oro · arista',(.97,.78,.47),.74,.34),
            ('Huella del punzón',(.047,.026,.008),.25,.78),
        ))]
base, vidrio, fuerza, paso, miedo, rama=[],[],[],[],[],[]
def pieza(nombre, mesh, group=base, matriz=None, zona=2, suave=True):
    mesh.swatch(zona)
    obj=mesh.obj(nombre,mats,suave)
    if matriz is not None:
        obj.matrix_world=matriz
    group.append(obj)
    return obj

def rot(a):
    return Matrix.Rotation(a,4,'Z')

def centro(x,y,z=0):
    return Matrix.Translation((x*.01,y*.01,z*.01))

def placa(grupo,nombre,contorno,z=10.4,h=6.,tono=dorado,m=None,bisel=.85,luz=filo):
    # Relieve en centésimas del diámetro. Tallar los labios desde la
    # intersección de las bisectrices, conservando el ángulo de los entrantes.
    data=Mesh()
    a=[V((x,y)) for x,y in contorno]
    if sum(p.cross(q) for p,q in zip(a,a[1:]+a[:1]))<0:
        a.reverse()
    out=[]
    for i,p in enumerate(a):
        u=(p-a[i-1]).normalized()
        v=(a[(i+1)%len(a)]-p).normalized()
        s=V((-u.y-v.y,u.x+v.x))/max(.29,1+u.dot(v))
        if s.length>1.92:
            s=s.normalized()*1.92
        out.append(s)
    k=min(bisel*1.25,h*.43)
    perfil=[(-bisel*.48,z-.1),(0,z+h-k),(bisel*.48,z+h-k*.25),(bisel,z+h)]
    rows=[]
    for w,t in perfil:
        rows.append([data.vert(((p.x+w*n.x)*.01,(p.y+w*n.y)*.01,t*.01)) for p,n in zip(a,out)])
    def cara(ids,color):
        uv=[(.5+data.pos[i][0]*.99,.5+data.pos[i][1]*.99) for i in ids]
        data.face(ids,uv,color)
    for lower,upper,color in zip(rows,rows[1:],[oxido if tono not in (hierro,tinte) else tinte,tono,luz]):
        for i,k in enumerate(range(1,len(a)+1)):
            k=k%len(a)
            cara([lower[i],lower[k],upper[k],upper[i]],color)
    cara(rows[-1],tono)
    cara(rows[0][::-1],oxido)
    obj=pieza(nombre,data,grupo,m,zona=0 if tono==marfil else 3 if tono==hierro else 2,suave=False)
    return obj

def hilo(grupo,nombre,ruta,radios,tono,m=None,n=7):
    malla=Mesh()
    malla.tube([V(p)*.01 for p in ruta],[r*.01 for r in radios],n,tono,caps=True)
    return pieza(nombre,malla,grupo,m,0 if tono==marfil else 2)

def esfera(grupo,matriz,x,y,z,r,tono,nombre='Remache'):
    malla=Mesh()
    malla.lathe([(r*.01*cos(a),r*.01*sin(a)) for a in (-.58,.02,.69,1.22,1.5)],10,tono)
    return pieza(nombre,malla,grupo,matriz@centro(x,y,z))

# Canto torneado con rayado de ceca y dos aros bruñidos por el uso.
perfil=[(.354,.031),(.392,.026),(.402,.007),(.414,.002),(.455,.002),(.477,.007),
        (.489,.016),(.491,.026),(.481,.032),(.481,.074),(.492,.081),(.493,.09),
        (.486,.106),(.473,.114),(.461,.115),(.458,.11),(.411,.108),(.408,.119),
        (.401,.128),(.39,.13),(.384,.126),(.379,.11),(.369,.068)]
materia=[hierro,oxido,pulido,bronce,oxido,pulido,bronce,oxido,bronce,oxido,bronce,pulido,
         pulido,bronce,oxido,oxido,bronce,pulido,filo,pulido,oxido,oxido]
def forja(i,a,p):
    w=.0021*sin(a*7)+.0017*cos(a*15-.04*i)+.00092*cos(a*27)
    return p+V((w*cos(a),w*sin(a),.0014*cos(11*a+i*.3)))
aro=Mesh()
aro.lathe(perfil,80,materia,warp=forja)
pieza('Bronce · cuerpo y cuna',aro)
canto=Mesh()
def rayado(i,a,p):
    d=.0035*sin(a*84+i*.47)
    return p+V((d*cos(a),d*sin(a),0))
canto.lathe([(.488,.031),(.49,.076)],336,bronce,warp=rayado,caps=False)
pieza('Canto · 84 estrías inclinadas',canto,suave=False)
# Terciopelo vitrificado del anverso y acero mate del dorso.
cristal=Mesh()
cristal.lathe([(.372,.096),(.377,.102),(.365,.105),(.324,.107),(.216,.108)],68,esmalte)
cristal.tex=[(.5+cristal.pos[i][0]*1.23,.5+cristal.pos[i][1]*1.23) for f in cristal.faces for i in f]
pieza('Esmalte · jade oscuro',cristal,vidrio,zona=3)
fondo=Mesh()
fondo.lathe([(.362,.017),(.394,.015),(.398,.021)],64,hierro)
pieza('Acero · cara de reposo',fondo,zona=3)

# Cuatro losanges fijan el hilo retorcido. Del canto al centro el ojo lee
# bronce, un filete, el fondo profundo y, por último, el gesto.
torzal=Mesh()
for fase in (0,pi):
    line=[]
    for i in range(193):
        a=tau*i/192
        q=a*40+fase
        r=.434+.0078*cos(q)
        line.append(V((r*cos(a),r*sin(a),.115+.005*sin(q))))
    torzal.tube(line,[.0084]*len(line),5,pulido if fase==0 else bronce)
pieza('Aro · torzal',torzal)
for k in range(4):
    m=rot(k*pi/2)
    placa(base,'Engaste',[(-3.88,-43.1),(0,-48.3),(3.88,-43.1),(0,-38.7)],
          10.77,2.38,pulido,m,.6,dorado)
    placa(base,'Punta de la brújula',[(-2.2,-43.1),(0,-46.5),(2.2,-43.1),(0,-40.2)],
          13.,.84,dorado,m,.34)
    for x in (-5.06,5.06):
        esfera(base,m,x,-43.1,12,.98,dorado)
# El reverso se usa para la pieza gastada. Tres surcos en el acero y dos
# arcos riman con el lobo del tapete, sin sellos de texto en la mesa.
dorso=Matrix.Rotation(pi,4,'Y')
for k in (-1,0,1):
    m=dorso@rot(.33)@centro(k*11.5,k*1.7)
    a=29 if k==0 else 21
    placa(base,'Garra · corte',[(-3.7,-a),(.9,-a+5),(3.6,-6),(3.6,6),(-1,a),(-1.6,3),(-2,-6)],
          -2.04,1.3,bronce,m,.44,pulido)
    placa(base,'Garra · pátina',[(-2.4,-a+4),(.45,-a+7),(2.7,-6),(2.6,4),(-.38,a-5),(-1,-6)],
          -.86,.58,tinte,m,.21,oxido)
for k in (-1,1):
    puntos=[(34*cos(t*pi/14),34*sin(t*pi/14),-1.6) for t in range(-4,5)]
    hilo(base,'Arco de poniente',puntos,[.08,.38,.55,.65,.68,.65,.55,.38,.08],pulido,dorso@rot(pi*k/2+pi/2+.33),6)

# Fuerza. Un puño cerrado, con el pulgar cruzando los primeros dos
# dedos y la piel plegándose sobre el brazalete remachado.
m=rot(.29)
placa(fuerza,'Palma',[(-22,-7),(-12,-12),(19,-10),(24,-6),(24,2),(18,10),(13,14),(12,17),
      (-13,17),(-15,13),(-21,9),(-24,4)],10,5.5,pulido,m,1.33,dorado)
placa(fuerza,'Canto de la mano',[(-3,4),(5,5),(21,-4),(22,1),(12,12),(11,15),(-5,15),(-9,10)],
      15.1,1.49,dorado,m,.62)
for j,(x,arriba,abajo) in enumerate(((-16.5,-21,-7),(-5.65,-27,-5),(5.4,-26.4,-4),(16.65,-22,-5.7))):
    b=5.28 if j!=3 else 5.04
    dedos=[(x-b,arriba+5),(x-3,arriba+1.5),(x+.5,arriba),(x+3.36,arriba+.95),
           (x+b,arriba+4.4),(x+b-.04,abajo-3.1),(x+2.55,abajo),(x-2.4,abajo),
           (x-b,abajo-3)]
    placa(fuerza,'Falange '+str(j+1),dedos,10.48,8.67-j*.26,dorado,m,1.33)
    hilo(fuerza,'Nudillo',[(x-3,arriba+6,19.1-j*.26),(x-.4,arriba+4,19.1-j*.26),
                           (x+3,arriba+5,19-j*.26)],[.05,.73,.11],filo,m)
    hilo(fuerza,'Pliegue',[(x-3.3,abajo-5.3,19.2-j*.26),(x+.77,abajo-6,19.28-j*.26),
                           (x+3.7,abajo-4.9,19.2-j*.26)],[.09,.6,.16],bronce,m)
placa(fuerza,'Pulgar',[(-24,6),(-26,-3),(-24,-9),(-20,-12),(-14,-12),(.6,-7.3),(4,-4),(3.4,.4),
      (-.89,3.8),(-11.1,1.2),(-5.7,7.3),(-9.8,13),(-17,11.8)],14.6,7.09,dorado,m,1.33)
placa(fuerza,'Uña',[(-6.19,-7.45),(-.6,-6.2),(2.2,-4.2),(1.4,-1.8),(-1,.03),(-7.3,-1.87)],
      21.5,.57,pulido,m,.4,dorado)
placa(fuerza,'Puño de cuero',[(-15.5,17.4),(15,17.4),(16.4,23.5),(12,29),(-11,29),(-16,25)],
      10.45,7.65,bronce,m,1.05,pulido)
for y in (18.6,26.8):
    hilo(fuerza,'Ribete del brazal',[(-14,y,18),(-5,y+.5,18.3),(5,y+.5,18.3),(14,y,18)],
         [.3,.97,.97,.3],dorado,m)
for x in (-9.6,9.6):
    esfera(fuerza,m,x,23.,18.1,1.29,dorado)
placa(fuerza,'Broche',[(-4.3,22.7),(0,18.5),(4.3,22.7),(0,27.1)],17.8,1.64,dorado,m,.47)

# Atletismo. El dibujo de la suela conserva dos huellas, avance
# alterno y ángulos distintos de entrada de cada pie.
for lado in (-1,1):
    m=centro(12*lado,7.79*lado)@rot(.26+lado*.19)@Matrix.Diagonal((lado,1,1,1))
    suela=[(-9.6,-13),(-7.7,-18),(-4,-21),(-.1,-21.7),(5.6,-20),(9.7,-15),(10.6,-9),
           (9.5,-4),(5.55,4.2),(5.1,7.9),(-6.1,7.9),(-7.6,1),(-9.65,-4)]
    placa(paso,'Botín · planta',suela,10.47,6.2,dorado,m,1.14)
    placa(paso,'Botín · tacón',[(-6.4,10.78),(5.82,10.78),(7.22,17),(5.08,20.2),(.85,21.6),
          (-3.47,21.45),(-6.16,19.85),(-7.21,16.3)],10.6,6.05,dorado,m,1.03)
    placa(paso,'Tacón · sello',[(-5.4,13.43),(4.89,13.43),(2.8,17.59),(-2.19,17.59)],
          16.51,.94,bronce,m,.49,pulido)
    for j in range(3):
        y=-13.92+j*6.4
        w=7.56 if j<2 else 6.05
        placa(paso,'Surco de la suela',[(-w,y),(-.51,y-3.2),(w,y),(w-.48,y+2.76),
              (0,y+.61),(-w+.31,y+2.86)],16.59,.77,oxido,m,.29,bronce)
    hilo(paso,'Remache del puente',[(-4.1,4.28,16.75),(-.75,3.64,16.92),(4.38,4,16.75)],
         [.38,.85,.39],pulido,m)

# Intimidación. Dos colmillos tallados en redondo se curvan hacia la
# garganta, con sus raíces bajo el labio y la punta levantada.
placa(miedo,'Fauces',[(-28.2,-6.76),(-18.9,-17.2),(0,-22.77),(20.5,-17.8),(28.76,-5.52),
      (22,9),(15.1,19.65),(0,26.06),(-18,20),(-24.6,8.94)],10.2,2,hierro,None,1.08,oxido)
for lado in (-1,1):
    m=Matrix.Diagonal((lado,1,1,1))
    placa(miedo,'Hocico',[(-.21,-22.75),(12.3,-21.5),(24.8,-16.9),(32,-9.6),(31.87,-3.88),
          (27.2,-6.2),(27.1,-.8),(21.72,-6.54),(14.6,-7.34),(9.28,-6.3),(0,-7.75)],
          11.6,7.23,dorado,m,1.28)
    hilo(miedo,'Labio',[(.65,-9.1,18.86),(8.44,-7.15,19.),(15,-9.36,19.1),
         (21.75,-8.22,19.14),(28,-6.2,18.88)],[.31,.91,1.33,1.14,.18],filo,m)
    hilo(miedo,'Colmillo',[(17.68,-9.25,15.4),(18.3,-4.74,16.3),(18.75,.28,17.1),
         (18.16,7.19,17.47),(16.65,13.43,17.68),(13.75,19.28,18.64),(10.2,24.82,20.27)],
         [4.23,5.51,5.52,4.41,3.54,2.1,.19],marfil,m,12)
    hilo(miedo,'Incisivo',[(5.15,-7.2,15.25),(5.15,-5.38,15.52),(6.09,2.35,15.26),
         (6.54,5.29,15.73)],[3.1,4.2,1.62,.16],marfil,m,10)
    hilo(miedo,'Diente inferior',[(4.26,19.56,14.7),(4.1,16.69,14.57),(5.32,10.6,15.7)],
         [2.91,2.68,.22],marfil,m,9)
    placa(miedo,'Mandíbula',[(.28,20),(11.07,18.5),(9.79,22.69),(4.61,26.39),(.26,25.64)],
          11.7,5.49,pulido,m,.68,dorado)
    for x,y in [(13.45,-14.53),(19.65,-13.99),(16.37,-11.97)]:
        esfera(miedo,m,x,y,18.81,.94,oxido)
placa(miedo,'Trufa',[(-10.45,-20.8),(.2,-23.48),(10.4,-20.87),(7.7,-15.1),(1.2,-10.04),
      (-1.88,-10.6),(-7.31,-14.7)],18.42,3.24,hierro,None,1.36,pulido)

# Supervivencia. Cada hoja tiene dos caras en distinta pendiente.
m=rot(.59)
hilo(rama,'Tallo',[(-2.6,31.12,12.41),(.45,19.73,13.79),(1.1,6.52,14),
     (-1.2,-9.45,14.18),(-.39,-24.12,14.)],[.72,1.93,1.44,1,.42],dorado,m)
for j in range(5):
    ang=[-1.11,1.09,-.86,.87,.19][j]
    l=[26,23.,24.,24.5,20.04][j]
    mx=m@centro(*[(.09,17.6),(.6,14.4),(.38,.6),(-.5,-1.),(-1,-12.46)][j])@rot(ang)
    hoja=Mesh()
    caras=[]
    for i in range(11):
        t=i/10
        b=.11+6.05*sin(pi*t)**.86
        x=2*sin(pi*t)
        y=-l*t
        z=12.4+sin(pi*t)*1.84+3*t
        caras.append([hoja.vert(((x+w*b)*.01,y*.01,(z+q)*.01))
                      for w,q in ((-.95,-.35),(.02,4.9*sin(pi*t)+1.08),(.98,.37),(.03,-1.89))])
    hoja.loops(caras[::-1])
    hoja.mats=[dorado,pulido,oxido,oxido]*(len(caras)-1)
    for extremos in (caras[0][::-1],caras[-1]):
        hoja.face(extremos,[(.49,.47),(.5,.46),(.51,.47),(.5,.48)],pulido)
    pieza('Lámina '+str(j+1),hoja,rama,mx)
    hilo(rama,'Nervio',[(2*sin(pi*i/10),-l*i/10,13.32+6.74*sin(pi*i/10)+.3*i) for i in range(11)],
         [.84-.065*i for i in range(11)],filo,mx,5)
    for lado in (-1,1):
        for i in (3,5):
            t=i/10
            hilo(rama,'Vena',[(2*sin(pi*t),-l*t,13.4+6.74*sin(pi*t)+3*t),
                 (2+lado*3.86,-l*(t+.14),16.6+1.23*t),(2+lado*4.75,-l*(t+.22),16.47)],
                 [.21,.34,.09],bronce,mx,4)

# El labio es el apoyo al poner el talento boca abajo. Rebajar la
# acuñación hasta que ni la uña ni los colmillos rocen el terciopelo.
acuñar=centro(0,0,2.4)@Matrix.Diagonal((1,1,.48,1))
for obj in vidrio+fuerza+paso+miedo+rama:
    obj.matrix_world=acuñar@obj.matrix_world
export('talentos',[base,vidrio,fuerza,paso,miedo,rama])
# En el fichero de trabajo se ven los cuatro cuños y el reverso, para
# poder retocar cada parte sin las demás delante. Las bases son enlazadas.
for j,(x,y,grupo) in enumerate(((-1.14,-.6,fuerza),(0,-.6,paso),(1.14,-.6,miedo),
                              (-.57,.6,rama),(.57,.6,[]))):
    move=Matrix.Translation((x,y,.131 if j==4 else 0))
    if j==4:
        move=move@dorso
    for obj in grupo:
        obj.matrix_world=move@obj.matrix_world
    for obj in base+vidrio:
        molde=obj.copy()
        bpy.context.collection.objects.link(molde)
        molde.matrix_world=move@obj.matrix_world
for obj in base+vidrio:
    obj.hide_render=True
    obj.hide_set(True)
save('Talentos de Bran',(0,0,.1),3.7,location=(.31,1.85,4.4))
