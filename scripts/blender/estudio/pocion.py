"""La redoma de Bran. Torno, gollete, lienzo plisado y dos cabos trenzados."""
import sys
import random
from math import cos,sin,pi,tau,atan2
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy
from mathutils import Matrix
from malla import V, Mesh, start, material, export, save

start()
turn = Matrix.Translation((.008,.021,.325)) @ Matrix.Rotation(.523,4,'Z') @ Matrix.Rotation(pi/2-.155,4,'X')
objects=[]
parts=[
    material('Granate · vidrio soplado',184,(.38,.006,.009),'elixir',rough=.18),
    material('Filete de vidrio',185,(.5,.21,.17),'elixir',rough=.17),
    material('Corcho natural',186,(.54,.27,.12),'peltre'),
    material('Lino sin blanquear',187,(.85,.698,.51),'peltre'),
    material('Cordel encerado',188,(.44,.25,.124),'peltre'),
    material('Fibra oscura',189,(.23,.104,.047),'peltre')]
def done(name,mesh,quarter=None):
    if quarter is not None:mesh.swatch(quarter)
    obj=mesh.obj(name,parts)
    obj.matrix_world=turn
    objects.append(obj)
    return obj

# El diámetro máximo queda por debajo de la anchura del hueco del cinturón.
# La curva del vientre se prolonga hasta el cuello, sin dos esferas superpuestas.
def blown(i,a,p):
    return p*(1+.0041*cos(3*a+.18*i)+.0023*sin(7*a+.26*i)+.0018*sin(12*a-.11*i))
flask=Mesh()
profile=[(.077,-.428),(.119,-.427),(.150,-.42),(.18,-.408),(.209,-.388),
         (.232,-.365),(.253,-.339),(.27,-.308),(.288,-.27),(.3,-.225),
         (.303,-.185),(.303,-.145),(.298,-.106),(.289,-.067),(.274,-.03),
         (.258,.003),(.235,.039),(.209,.074),(.187,.104),(.161,.134),(.14,.164),
         (.122,.199),(.11,.232),(.104,.268),(.101,.313),(.103,.331),(.108,.34),
         (.13,.349),(.137,.356),(.139,.369),(.138,.38),(.131,.39),(.111,.395),
         (.091,.39),(.082,.377),(.08,.347)]
flask.lathe(profile,52,[0]*26+[1]*9,phase=-1.42,warp=blown)
done('Vidrio · vientre y cuello',flask)
lip=Mesh()
lip.lathe([(.099,.309),(.103,.312),(.107,.313),(.108,.316),(.105,.32),(.102,.321),(.10,.324)],44,1,caps=False)
done('Doble labio',lip)

# El tapón tiene una sección ligeramente oval y mellas que llegan al borde.
def notch(i,a,p):
    depth=0
    for j,k in enumerate((.17,.92,1.34,2.1,2.35,3.52,4.32,5.13,5.73)):
        angle=atan2(sin(a-k-.009*i),cos(a-k-.009*i))
        depth+=max(0,1-abs(angle)/(.101 if j%2==0 else .058))**1.48
    p.x*=1.067
    p.xy*=1-.101*depth+.023*sin(a*7+.1*i)+.015*sin(15*a)
    p.z+=.0023*sin(a*3)+.002*sin(6*a)-.006*depth*min(1,i*.21)
    return p
plug=Mesh()
plug.lathe([(.075,.337),(.08,.359),(.085,.402),(.094,.437),(.098,.458),
            (.104,.497),(.105,.514),(.102,.522),(.094,.526),(.066,.527)],68,2,warp=notch)
done('Corcho cortado',plug,1)

# Un paño cuadrado con pliegues radiales. Los cuatro picos caen a alturas distintas.
def cloth_point(a,f,rad,h):
    flap=(.5+.5*cos(a*4+.52))**5
    noise=.46*sin(9*a+.21)+.24*sin(16*a-.88)+.32*sin(6*a)+.14*sin(23*a+.14*f)
    angle=a+.013*sin(9*a)*cos(3*f)+.064*f
    stretch=max(0,1-f*2.7)
    r=rad+(.004+.029*abs(f-.39)+.023*stretch)*noise+stretch*(.009+.028*flap)
    z=h-stretch*(.087*flap+.018*sin(3*a)+.012*cos(7*a))+.005*noise
    return V((r*cos(angle),r*sin(angle),z))
lin=Mesh()
rows=[]
seq=[(0,.134,.318),(.027,.135,.321),(.157,.136,.343),(.244,.133,.359),(.34,.136,.37),
     (.4,.14,.379),(.5,.151,.397),(.60,.154,.408),(.74,.138,.429),(.89,.112,.44),(.99,.096,.441)]
for f,r,h in seq:
    rows.append([lin.vert(cloth_point(tau*j/96,f,r,h)) for j in range(96)])
lin.loops(rows,[f for f,_,_ in seq],3)
done('Lienzo recogido',lin,0)
hem=Mesh()
rim=[cloth_point(tau*j/144,0,.134,.318) for j in range(145)]
hem.tube(rim,[.0022]*len(rim),5,3)
rng=random.Random(5022)
for i in range(52):
    a=tau*(i+rng.random())/52
    p=cloth_point(a,0,.134,.318)
    q=p+V((.003*rng.random(),.004*rng.random(),-rng.uniform(.001,.009)))
    hem.tube([p,q],[.0014,.0002],3,3)
done('Borde deshilado',hem,0)

def polar(a,r,z):
    return V((r*cos(a),r*sin(a),z))
def strand(mesh,line,turns,gauge=.0074,ends=False):
    # Dos hilos helicoidales comparten una guía que transporta su normal.
    bundle=[[],[]]
    prev=V((0,0,1))
    for i,p in enumerate(line):
        tangent=(line[min(i+1,len(line)-1)]-line[max(i-1,0)]).normalized()
        y=tangent.cross(prev).normalized()
        x=y.cross(tangent).normalized()
        prev=x
        v=turns*tau*i/(len(line)-1)
        shift=(x*cos(v)+y*sin(v))*gauge*.747
        for j in range(2):
            bundle[j].append(p+shift*(1-2*j))
    for j in range(2):
        mesh.tube(bundle[j],[gauge]*len(line),6,4,phase=.28*j,caps=ends)

rope=Mesh()
kn=.82
length=144
for band in range(2):
    line=[]
    for j in range(length+1):
        a=kn+tau*j/length
        p=polar(a,.147+.003*cos(9*a),.358+.019*band+.004*sin(3*a)+.0041*j/length)
        line.append(p)
    strand(rope,line,22-band)
# Nudo de apriete sobre la cara delantera y dos colas asimétricas.
knot=[]
for j in range(42):
    a=tau*j/41
    knot.append(polar(kn+.138*sin(a),.158+.013*cos(a+.51),.367+.022*cos(a)))
strand(rope,knot,4)
for i in range(2):
    line=[]
    for j in range(43):
        f=j/42
        line.append(polar(kn-.13+i*.19+(-.46 if not i else .14)*f+.065*sin(f*tau),
            .164+.039*f+.012*sin(pi*f),.368-f*(.139 if i else .104)))
    strand(rope,line,4,ends=True)
    for k in range(6):
        end=line[-1]+V((rng.uniform(-.009,.013),rng.uniform(-.009,.009),-rng.uniform(.014,.025)))
        rope.tube([line[-2],line[-1],end],[.005,.0046,.001],4,4 if k%3 else 5)
done('Lazada de dos cabos',rope,0)

# El tapón sale como una pieza independiente al beber. La gota sólo
# se dibuja entre el labio y la peana durante una curación confirmada.
gota=Mesh()
gota.lathe([(.13,-.46),(.31,-.34),(.39,-.07),(.33,.19),(.17,.43),(.032,.72)],14)
gota.swatch(0)
rubi=gota.obj('Gota de elixir',[material('Elixir',210,(.53,.014,.026),'elixir',rough=.18)])
bpy.context.view_layer.update()
export('pocion',[objects[:2],objects[3:],objects[2:3],[rubi]])
rubi.hide_set(True)
rubi.hide_render=True
save('Poción de Bran',(0,0,.32),1.24,location=(.31,1.55,3.34))
