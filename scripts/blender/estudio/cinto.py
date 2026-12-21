"""Lino y carta sellada de Bran. El mismo material se usa en la mesa y en Tallas."""
from math import cos, sin, tau, pi, atan2
from pathlib import Path
import sys
import random

sys.path.insert(0, str(Path(__file__).resolve().parent))
from mathutils import Matrix
from malla import V, Mesh, start, material, export, save

start()
rng = random.Random(1709)
lino, canto, sombra, rojo, papel, fibra, ocre, lacre, fondo, oro, negro = range(11)
def materiales():
    return [
        material(nombre, 190+i, tono, 'cinto', metallic=metal, rough=rough)
        for i, (nombre, tono, metal, rough) in enumerate((
            ('Lino crudo', (.72,.51,.31), 0,.91),
            ('Hilaza · lomo', (.86,.73,.49), 0,.94),
            ('Pliegue · oclusión', (.15,.079,.03), 0,.96),
            ('Orillo de granza', (.23,.02,.018), 0,.81),
            ('Vitela', (.83,.54,.27), 0,.87),
            ('Corte bruñido', (.67,.35,.15), 0,.92),
            ('Tinta de agalla', (.26,.085,.043), 0,.89),
            ('Lacre rubí', (.33,.002,.006), .02,.42),
            ('Impronta del sello', (.11,.005,.009), 0,.59),
            ('Pan de oro', (.75,.41,.13), .61,.46),
            ('Interior de la voluta', (.16,.087,.032), 0,.96),
        ))
    ]

mats=materiales()
lienzo=[]

def pieza(nombre, mesh, group, zona, matrix=None, smooth=True, **kwargs):
    mesh.swatch(zona, **kwargs)
    obj=mesh.obj(nombre,mats,smooth)
    if matrix is not None: obj.matrix_world=matrix
    group.append(obj)
    return obj


def cubica(t,a,b,c,d):
    return a*(1-t)**3+b*3*t*(1-t)**2+c*3*t*t*(1-t)+d*t**3


# Una única tira se enrolla 6 veces. El interior queda hueco de parte a parte.
# El grosor cambia en el orillo, con un surco sombreado entre vueltas.
r0=.076
vueltas=6
paso=.037
final=-.8
inicio=final-tau*vueltas
ox,oy=-.098,-.035

def vuelta(q):
    a=inicio+tau*q
    r=r0+q*paso+.0038*sin(3*a+.26*q)+.0023*cos(5*a-.2*q)
    return V((ox+r*cos(a),oy+r*sin(a),0))

p0=vuelta(vueltas)
p1=p0+V((.129,.126,0))
p2=V((.286,.145,0))
p3=V((.424,.232,0))
def centro(q):
    return vuelta(q) if q<=vueltas else cubica(q-vueltas,p0,p1,p2,p3)

def paño(q,v,m):
    # v : altura del orillo. m : desplazamiento entre caras del espesor.
    j=max(0,q-vueltas)
    p=centro(q)
    tangent=(centro(q+.0005)-centro(q-.0005)).normalized()
    normal=V((tangent.y,-tangent.x,0))
    a=atan2(normal.y,normal.x)
    curva=sin(v*10*pi+.8*sin(3*a)+.34*sin(19*v+a))
    rizo=.0022*sin(24*a+q*3)+.0032*cos(12*a+q)
    relieve=.0026*curva+.002*sin(v*9*pi+a*3)
    f=min(1,max(0,q-vueltas+1))
    ondula=.045*j*j*sin(v*6+.5)+.011*sin(pi*j)*cos(14*v)+.012*j*cos(12*j+v)
    fibra_punta=j**9*(.017*sin(40*v)+.013*sin(81*v)+.012*cos(15*v)+.023*sin(26*v))
    ancho=.0179-.009*min(1,j*4)
    h=.487+.008*cos(4*a+q)+rizo+.004*sin(47*a-q*3)-.045*j
    p+=normal*(m*ancho+relieve*f+ondula)+tangent*fibra_punta
    p.z=.006+v*h+.0022*cos(8*a+q)+.003*sin(4*v+3*a)
    p.z+=.011*j+.014*sin(j*8)*j*v+.037*sin(j*6)*v*j
    return p

def tejer():
    mesh=Mesh()
    # Orden del perfil hacia abajo por la cara visible, de vuelta por el forro.
    sec=[(-.98,.986,sombra),(-.74,.995,lino),(-.22,1,canto),(.4,.998,canto),(.79,.991,lino),
         (.98,.976,lino),(1,.945,lino),(1,.88,lino),(1,.83,lino),(1,.77,lino),
         (1,.71,lino),(1,.62,lino),(1,.56,lino),(1,.51,lino),(1,.42,lino),
         (1,.36,lino),(1,.29,lino),(1,.21,lino),(1,.16,lino),(1,.10,lino),
         (.98,.024,lino),(.66,.005,canto),(0,0,lino),(-.94,.014,sombra),
         (-1,.112,sombra),(-1,.52,sombra),(-1,.88,sombra),(-1,.952,sombra)]
    # Canutos interiores: el rollo oculta las paredes entre orillos.
    for i in range(vueltas+1):
        externa=i>=vueltas-1
        tail=i==vueltas
        seg=25 if tail else 84 if externa else 48
        shape=sec if externa else [sec[k] for k in (0,1,2,3,4,5,21,22,23)]
        rows=[]
        for j in range(seg+1):
            q=i+j/seg
            row=[mesh.vert(paño(q,v,m)) for m,v,_ in shape]
            rows.append(row)
        for j,(row,nxt) in enumerate(zip(rows,rows[1:])):
            u0,u1=j/seg,(j+1)/seg
            for k,(m,v,tinta) in enumerate(shape):
                l=(k+1)%len(shape)
                mm,vv,_=shape[l]
                a,b=v,vv
                if k<5 or v<.04 and vv<.04:
                    a,b=.47+.026*m,.47+.026*mm
                if tail and m<0 and mm<0 and k>5:tinta=lino
                if not externa and k>=5:tinta=sombra
                mesh.face((row[k],row[l],nxt[l],nxt[k]),[(u0,a),(u0,b),(u1,b),(u1,a)],tinta)
        if i in (0,vueltas):
            row=rows[-1] if tail else rows[0][::-1]
            ch=shape if tail else shape[::-1]
            mesh.face(row,[(.5+m*.022,v) for m,v,_ in ch],canto if tail else sombra)
    pieza('Lino · seis vueltas y extremo libre',mesh,lienzo,0)

tejer()
hilos=Mesh()
# Los cabos nacen dentro del canto. Las puntas se afinan en fibras sueltas.
for i in range(39):
    v=(i+.3+rng.random()*.4)/39
    p=paño(vueltas+1,v,rng.uniform(-.58,.58))
    d=V((rng.uniform(.009,.058),rng.uniform(.004,.033),rng.uniform(-.017,.02)))
    line=[p-d*.18,p+d*.34,p+d*.78+V((0,.003,.004)),p+d+V((0,.007,-.009))]
    hilos.tube(line,[.0034,.0036,.0023,.00051],4,canto if i%4 else lino)
for i in range(33):
    q=vueltas+rng.random()*.96 if i<9 else rng.uniform(2,vueltas)
    p=paño(q,.995,.05)
    d=V((rng.uniform(-.016,.016),rng.uniform(-.023,.024),rng.uniform(.008,.015)))
    hilos.tube([p,p+d*.64,p+d],[.0014,.00145,.00042],3,canto)
pieza('Lino · fibras de los cantos',hilos,lienzo,0)
orillo=Mesh()
for v,r in ((.32,.014),(.377,.004)):
    line=[paño(vueltas-.93+1.93*i/119,v,1.005) for i in range(120)]
    orillo.tube(line,[r]*len(line),7,rojo)
    line=[paño(vueltas+.04+.96*i/42,v,-1.035) for i in range(43)]
    orillo.tube(line,[r]*len(line),5,rojo)
pieza('Lino · dos pasadas de granza',orillo,lienzo,2)

export('vendaje',[lienzo])
save('Vendaje de Bran',(0,0,.24),1.27,location=(.31,1.9,2.52))

# La carta es una sola piel. Basta mirarla de canto para ver el hueco
# de las dos volutas y cómo el cuero del centro descansa bajo el cordón.
start()
mats=materiales()
carta=[]
giro=Matrix.Rotation(.395,4,'Z')
radio=.131
cuello=.311
ancho=.323
n=86

def hoja(u,q,grosor):
    lado=1 if q>=0 else -1
    t=abs(q)
    filo=abs(u)**8
    # Melladuras en los bordes, incluso en la hoja que se enrolla.
    rotos=((.71,.045,.026),(-.49,.051,.041),(1.61,.043,.058),(-1.68,.041,.046),
           (2.31,.048,.036)) if u>=0 else ((-.72,.025,.02),(.51,.084,.03),
                                           (-1.84,.045,.04),(1.52,.053,.025))
    mordida=sum(d*max(0.,1-abs(q-c)/w) for c,w,d in rotos)
    x=u*(ancho+filo*(.0038*cos(49*q)+.004*sin(21*q)-mordida))
    r=radio-.038*max(0,t-1)+.004*cos(6*x+lado*min(1,t))+.004*sin(17*x+2*t)
    a=tau*max(0.,t-1)
    arco=.009*u*u+.005*cos(11*x+lado*3*min(1,t))
    y=(cuello*min(t,1)+(r+grosor)*sin(a)+.008*sin(12*x+t)*min(t,1))*lado
    z=.164+arco-(r+grosor)*cos(a)+.0075*cos(tau*x+2*t)
    if t<1:
        z+=.032*(1-t*t)
    return V((x,y,z))

def carta_sellada():
    # Espesor recortado y labios de las bobinas. Las normales del canto
    # se separan de las dos caras para que no parezca una almohadilla.
    piel=Mesh()
    bordes=Mesh()
    us=[-1,-.974,-.886]+[j/10 for j in range(-8,9)]+[.886,.974,1]
    mitad=[j/20 for j in range(20)]+[1+2.25*j/n for j in range(n+1)]
    qs=[-j for j in mitad[:0:-1]]+mitad
    coords=[(.5+u*.49,.5+q*.15) for q in qs for u in us]
    for signo in (-1,1):
        filas=[[piel.vert(hoja(u,q,signo*.0095)) for u in us] for q in qs]
        for j,(f,g) in enumerate(zip(filas,filas[1:])):
            t=abs((qs[j]+qs[j+1])*.5)
            tono=papel if t<1.09 or (t<1.98 and signo==1) else fibra if t<2.64 else negro
            for k in range(len(us)-1):
                ids=[f[k],f[k+1],g[k+1],g[k]]
                uv=[coords[m%len(coords)] for m in ids]
                piel.face(ids[::-signo],uv[::-signo],tono)
    def remate(camino):
        filas=[[bordes.vert(hoja(u,q,e)) for e in (-.0095,0,.0095)] for u,q in camino]
        for j,(f,g) in enumerate(zip(filas,filas[1:])):
            u=j/(len(filas)-1)
            v=(j+1)/(len(filas)-1)
            for k in (0,1):
                bordes.face([f[k],g[k],g[k+1],f[k+1]],[(u,.49),(v,.49),(v,.53),(u,.53)],fibra if k==0 else papel)
    for s in (-1,1):
        remate([(s,q) for q in qs[::s]])
        remate([(u,s*qs[-1]) for u in us[::-s]])
    pieza('Vitela · dos volutas',piel,carta,1,giro)
    pieza('Vitela · canto de la piel',bordes,carta,1,giro,False)
    # Pautas de la escribanía. Enrolladas con la superficie, sin letras falsas.
    pautas=Mesh()
    for s in (-1,1):
        for u,r in ((.882,.0028),(.845,.0013)):
            for inicio,fin in ((-.79,.79),(-1.9,-1.23),(1.23,1.9)):
                linea=[hoja(u*s,inicio+(fin-inicio)*j/35,.010 if abs(inicio)>1 else -.010) for j in range(36)]
                pautas.tube(linea,[r]*36,4,ocre)
    pieza('Vitela · doble filete a la almagra',pautas,carta,1,giro)

carta_sellada()

# Dos vueltas de cordón se cruzan dentro del lacre. Cada una tiene
# dos cabos retorcidos y enlaza el anverso con el reverso de la hoja.
lazo=Mesh()
for lado in (-1,1):
    camino=[]
    for frente in (1,-1):
        for j in range(41):
            u=(j/20-1)*frente
            q=u*.165*lado+.009*sin(u*7)+lado*.016
            punto=hoja(u,q,-.028*frente)
            camino.append(punto)
        for j in range(1,8):
            a=pi*j/8
            punto=hoja(frente,frente*.165*lado+lado*.016,-.028*frente*cos(a))
            punto.x+=frente*.022*sin(a)
            camino.append(punto)
    camino.append(camino[0])
    lazo.tube(camino,[.0186]*len(camino),8,rojo)
    for fase in (0,pi):
        hebra=[]
        for i,p in enumerate(camino):
            tang=(camino[(i+1)%96]-camino[(i-1)%96]).normalized()
            a=fase+tau*26*i/96
            hebra.append(p+(V((0,1,0))*cos(a)+tang.cross(V((0,1,0)))*sin(a))*.014)
        lazo.tube(hebra,[.0068]*len(hebra),5,lacre if fase else rojo)
pieza('Cordón de seda carmesí',lazo,carta,2,giro)

# Sello de cera con excedente irregular y un sello de luna y estrella
# hundido al centro. La parte de arriba conserva la huella redonda del cuño.
centro_sello=giro@Matrix.Translation((.007,-.009,.112))@Matrix.Rotation(-1.28,4,'Z')
cera=Mesh()
def labio(j,a,p):
    d=.011*cos(5*a-.2)+.007*sin(9*a)+.006*sin(13*a+.3)+.009*cos(3*a)
    w=(.79,.93,1.,.98,.83,.47,.13,0,0,0,0,0)[j]
    return p+V((w*d*cos(a),w*d*sin(a),.008*w*cos(4*a+.48)+.003*w*sin(12*a)))

perfil=[(.096,-.027),(.134,-.018),(.153,.003),(.158,.021),(.15,.039),(.134,.051),
        (.118,.054),(.11,.052),(.102,.039),(.097,.033),(.094,.036),(.09,.039)]
cera.lathe(perfil,84,[fondo,lacre,lacre,lacre,lacre,lacre,lacre,fondo,fondo,lacre,fondo],warp=labio)
pieza('Lacre · copa impresa a mano',cera,carta,2,centro_sello)
sello=Mesh()
# La creciente y el lucero se leen desde la altura de juego.
luna=[V((.067*cos(.69+4.9*i/38),.067*sin(.69+4.9*i/38),.045)) for i in range(39)]
sello.tube(luna,[.0015+.022*sin(pi*i/38)**1.17 for i in range(39)],10,oro,caps=True)
estrella=[V((.036+(.043 if i%2==0 else .014)*cos(tau*i/8),(.051 if i%2==0 else .014)*sin(tau*i/8),.042)) for i in range(8)]
pico=sello.vert((.036,0,.066))
puntas=[sello.vert(v) for v in estrella]
for i in range(8):
    sello.face([puntas[i],puntas[(i+1)%8],pico],[(.4,.4),(.6,.4),(.5,.6)],oro)
pieza('Troquel · luna y lucero',sello,carta,1,centro_sello)
export('pergamino',[carta])
save('Pergamino de Bran',(0,0,.122),1.37,location=(.31,1.9,3.55))

