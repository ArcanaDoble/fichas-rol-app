// La lupa y la cámara de mesa comparten el presupuesto del dispositivo.
// El expositor de Tallas conserva la calidad de cerca para un único objeto.
function perfilDeMesa() {
  const tactile =
    matchMedia('(pointer:coarse)').matches ||
    (navigator.maxTouchPoints > 0 && Math.min(innerWidth, innerHeight) <= 740);
  let mode = '';
  try {
    mode = localStorage.getItem('velada.graficos.1');
  } catch {}
  const preference =
    new URLSearchParams(location.search).get('graficos') || mode;
  return ['detalle', 'fluido', 'ahorro'].includes(preference)
    ? preference
    : tactile
      ? 'fluido'
      : 'detalle';
}
function contextoDeRelieve(film, roomView) {
  return film.getContext('webgl2', {
    alpha: !roomView,
    depth: true,
    antialias: !roomView || perfilDeMesa() === 'detalle',
    preserveDrawingBuffer: !roomView,
  });
}
// Dentro del cierre de la mesa dirigida. Una pasada con búfer de profundidad
// por pieza respeta las máscaras del paño, los cajones y las oclusiones de la mesa.
function crearTallerDeRelieve(
  film = document.createElement('canvas'),
  roomView = false
) {
  const profile = roomView ? perfilDeMesa() : 'detalle';
  const portable = profile !== 'detalle';
  const gl = contextoDeRelieve(film, roomView);
  if (!gl) return null;
  const renderer = gl.getParameter(gl.RENDERER);
  const debug =
    roomView && /^WebKit WebGL/.test(renderer)
      ? gl.getExtension('WEBGL_debug_renderer_info')
      : null;
  const device = debug
    ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
    : renderer;
  const software =
    roomView &&
    /swiftshader|llvmpipe|basic render driver|software rasterizer/i.test(
      device
    );
  const lean = software || portable;
  const program = gl.createProgram();
  const defines = [
    lean ? '#define SOFTWARE' : '',
    cunosDeMesa.estampas ? '#define CUNOS_LISOS' : '',
    cunosDeMesa.bestiario ? '#define BESTIARIO' : '',
  ].filter(Boolean).join('\n');
  function shader(kind, source) {
    const s = gl.createShader(kind);
    gl.shaderSource(
      s,
      defines
        ? source.replace('#version 300 es', '#version 300 es\n' + defines)
        : source
    );
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
    gl.deleteShader(s);
  }

  shader(
    gl.VERTEX_SHADER,
    `#version 300 es
    precision highp float;
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec2 st;
    layout(location=3) in float part;
    uniform mat3 basis;
    uniform vec3 eye;
    uniform vec3 across;
    uniform vec3 offset;
    uniform vec2 gaze;
    uniform highp sampler2D tileLevels;
    uniform float liftTiles;
    uniform float driftTime;
    uniform vec2 extent;
    uniform float convergence;
    uniform bool casting;
    uniform vec3 lightFrame;
    uniform vec2 sunSlope;
    out vec3 world;
    out vec3 local;
    out vec3 N;
    out vec2 uv;
    out float contact;
    out vec4 moon;
    flat out vec4 relief;
    flat out vec4 layer;
    ${globalThis.velasDeMesa?.shader.vertexDecl ?? ''}
    flat out int kind;
    #ifdef SOFTWARE
    uniform vec3 alloy;
    out vec3 filt;
    out vec3 shineRGB;
    #endif
    void main() {
      local=point; N=basis*normal; uv=st;
      kind=int(part+.5);
      // La ilustración completa se desliza bajo el aro sobre un único plano.
      // El margen de sangre cubre la ventana sin estirar rasgos ni extremidades.
      contact=1.;
      if(kind==222){
        // Ventana del troquel. Luz fija en la talla y una única estampa móvil.
        kind=2;
        contact=st.x;
        uv=.5+local.xy*(.966/.776)-gaze;
      }else if(kind==2)uv=.5+(st-.5)*.966-gaze;
      #ifdef CUNOS_LISOS
      // Retrato rígido. Al sostener la pieza se desplaza el óleo entero bajo el labio.
      if(kind==236)uv=.5+local.xy/.84-clamp(gaze,vec2(-.009),vec2(.009));
      #endif
      if(kind==59||kind==60)uv=step(vec2(1.),st);
      if(kind==75){
        // Ascuas en diez poses breves. En reposo se recogen en el hogar.
        float s=driftTime==0.?0.:floor(fract(.71*driftTime+st.x)*10.)*.1;
        local.xy+=vec2(.045*sin(7.*s+6.*st.x),-.053*s)*s;
        local.z+=s*.33;
        // Ocultar una brasa completa en el vértice evita un descarte
        // divergente al final del sombreador de superficies en Direct3D.
        if(s>=.8||driftTime==0.)local=vec3(0.);
        uv.y=s;
      }
      if(kind==41||kind==79){
        float size=kind==79?.27:1.;
        // Exposiciones cortas para la cresta y más largas al recogerse.
        // La base se conserva entre los barrotes. Nada modifica la luz de reglas.
        float s=fract(driftTime*1.19+.23*st.y);
        float pose=s<.11?0.:s<.19?1.:s<.35?2.:s<.49?3.:s<.62?4.:s<.81?5.:s<.91?6.:7.;
        float f=pose*.785398+st.y*5.2;
        local.xy+=vec2(.032*sin(f+st.x*1.5),.024*cos(2.*f+st.y))*st.x*st.x*size;
        local.z+=.052*cos(f*2.+.72)*st.x*st.x*size;
      }
      moon=vec4(0.);
      relief=vec4(0.);
      layer=vec4(0.);
      ${globalThis.velasDeMesa?.shader.vertexCero ?? ''}
      if(liftTiles<0.){
        int sampleId=int(-liftTiles);
        float type=sampleId==5||sampleId==11?1.:sampleId==12?5.:sampleId>=6?0.:float(sampleId);
        if(sampleId==11)layer.g=1.;
        float flag=sampleId==5?32.:sampleId==6?1.:sampleId==7?2.:sampleId==8?64.:0.;
        relief=vec4(1.,type,15.,128.+flag);
      }
      if(liftTiles>0.){
        ivec2 ij=ivec2(floor(point.xy));
        vec4 cell=texelFetch(tileLevels,ij,0);
        relief=texelFetch(tileLevels,ij+ivec2(0,${ladoMaximo}),0);
        relief.yzw=floor(relief.yzw*255.+.5);
        layer=floor(texelFetch(tileLevels,ij+ivec2(0,${3 * ladoMaximo}),0)*255.+.5);
        if(relief.y==1.){
          vec4 foot=floor(texelFetch(tileLevels,ij+ivec2(0,${2 * ladoMaximo}),0)*255.+.5);
          if(foot.w>=128.)relief.w+=256.;
          if((kind==51||kind==54||kind==52||kind==53||kind==58)&&foot.z>0.){
            vec2 delta=fract(point.xy)-.5-(foot.xy-128.)/32.;
            float margin=length(delta)-foot.z/64.;
            float reed=(kind==52||kind==53)?1.:0.;
            float press=(mod(foot.w,128.)/127.)*(1.-smoothstep(.017,.087,margin-.024*reed));
            local.z-=press*(.129+.256*reed);
          }
        }
        // A cero también hay que retraer la malla, tanto en el pase
        // de color como en el de profundidad. De lo contrario destella.
        if(kind==59||kind==60){
          // La estrella completa cede bajo la moneda sin atravesar el retrato.
          vec4 foot=floor(texelFetch(tileLevels,ij+ivec2(0,${2 * ladoMaximo}),0)*255.+.5);
          if(relief.y==2.)local.z+=.178*relief.x;
          else if(relief.y==3.)local.z*=relief.x;
          else if(relief.y==4.)local.z-=.016*relief.x;
          else if(relief.y==5.)local.z-=.31;
          vec2 delta=fract(st)-.5-(foot.xy-128.)/32.;
          float nearBase=1.-smoothstep(.0,.081,length(delta)-foot.z/64.);
          if(foot.z>0.)local.z-=nearBase*mod(foot.w,128.)/127.*.18;
        }else if(kind==61){
          float support=relief.y==3.?layer.r/255.:relief.y==2.?.175:0.;
          local.z+=support*relief.x;
        }else if(relief.x>0.||kind>=51){
          float p=relief.x;
          float z=relief.y==2.?-.064:relief.y==3.?-.065:relief.y==4.?-.016:relief.y==5.?-.084:0.;
          // La misma altura e impulso sostienen el bisel y la orilla.
          local.z+=p*(z+(relief.y==1.?-.158:relief.y==5.?-.033:.082)*(1.-p));
          if(kind>=51&&kind<=57)local.z=local.z-(1.-p)*max(.04,point.z+.02);
          if(relief.y==3.){
            // Levantar cada huella sin aplanar los biseles contra el mismo
            // plano. El pie del tramo llega antes y nunca vuelve a bajar.
            if(kind>=55&&kind<=57){
              float h=point.z-.065;
              float lift=p+p*(1.-p)*.45*(1.-clamp(h/.635,0.,1.));
              local.z=min(h,0.)+max(h,0.)*lift-.003*(1.-p);
            }else local.z=point.z-.065*p;
          }
          if(kind==16&&relief.y==2.)local.z+=.242*p;
          if(kind==16&&relief.y==3.)local.z+=(.065+layer.r/255.)*p;
        }
        ${roomView ? (globalThis.centroDeMesa?.shader.vertex ?? '') : ''}
        local.z+=cell.r*liftTiles;
        ${globalThis.velasDeMesa?.shader.vertex ?? ''}
        vec3 data=floor(cell.gba*255.+.5);
        float side=max(1.,mod(data.z,32.));
        moon=vec4((fract(point.xy)+data.xy)/side-.5,cell.r,step(32.,data.z));
      }
      world=basis*local+offset;
      ${globalThis.velasDeMesa?.shader.vertexMundo ?? ''}
      if(casting){
        // El mapa de profundidad sólo precisa la posición y la máscara
        // de recorte. Ningún brillo participa en la silueta de la sombra.
        gl_Position=vec4((world.xy+world.z*sunSlope-lightFrame.xy)/lightFrame.z,-world.z/16.,1.);
        return;
      }
    #ifdef SOFTWARE
      // Sin aceleración se interpola la luz del vértice, manteniendo las
      // mismas mallas y el dibujo de caras, cartas, mapas y retratos por píxel.
      vec3 n=normalize(N),light=normalize(vec3(-sunSlope,1.));
      float l=max(0.,dot(n,light));
      vec3 sight=normalize(eye-world*convergence);
      float spec=pow(max(0.,dot(n,normalize(sight+light))),44.);
      float edge=pow(1.-clamp(dot(n,sight),0.,1.),3.);
      filt=vec3(.62+.52*l);
      shineRGB=vec3(.016*edge);
      if(kind<=1){
        filt=vec3(.613+.523*l);
        shineRGB=vec3(.079,.067,.047)*spec+vec3(.012+edge*.074);
      }else if(kind==2){filt=vec3(.907+.21*l);}
      else if(kind==3||kind==4||kind==5||kind==19){
        filt=vec3(0.);
        float cap=max(0.,n.z);
        float dark=kind==4?.26:1.;
        shineRGB=dark*(alloy*(.37+.53*l+.25*cap)+vec3(.53,.43,.32)*spec+.13*edge);
      }else if(kind==37||kind==45){
        filt=vec3(.633+.485*l);
        shineRGB+=vec3(.014+.07*spec);
      }else if(kind==9||kind==10||kind==14){
        filt=vec3((.53+.54*l)*(kind==14?.63:kind==10?.89:1.));
        shineRGB+=vec3(.011+.02*spec);
      }else if(kind==11){
        filt=vec3(.94,1.,.99)*(.737+.32*l);
        shineRGB+=vec3(.043,.047,.041);
      }else if(kind==15){filt=vec3(.03);shineRGB=vec3(.078,.073,.064);}
      else if(kind==16||kind==35){filt=vec3(1.);}
      else if(kind==18){filt=vec3(0.);shineRGB=vec3(.094,.082,.07)*(.53+.45*l);}
      else if(kind==32||kind==33){
        filt=vec3(0.);
        shineRGB=(kind==32?vec3(.54,.048,.024):vec3(.36,.34,.23))*(.71+.53*l)+.55*spec+.27*edge;
      }else if(kind==36||kind==50){
        filt=vec3(.66,.59,.56)*(.32+.68*l);
        shineRGB=(vec3(.27,.229,.175)+(kind==50?vec3(.123,.101,.091):vec3(0.)))*(.32+.68*l);
      }else if(kind==40||kind>=42&&kind<=44){
        filt=vec3(0.);
        vec3 pigment=kind==42?vec3(.032,.42,.394):kind==43?vec3(.963,.862,.617):kind==44?vec3(.683,.089,.056):vec3(.055,.175,.164);
        shineRGB=pigment*(.62+.54*l)+vec3(.34,.26,.16)*spec+.093*edge;
      }else if(kind>=46&&kind<=48){
        float level=.63+.121*float(kind-46)+.096*local.z;
        filt=vec3(level*(.78+.47*l));
        shineRGB=vec3(.039,.042,.021);
      }
    #endif
      vec3 down=cross(eye,across);
      vec2 p=vec2(dot(world,across),-dot(world,down));
      float distanceAlongView=dot(world,eye);
      gl_Position=vec4(p/extent,-distanceAlongView/128.,1.-distanceAlongView*convergence);
    }`
  );
  shader(
    gl.FRAGMENT_SHADER,
    `#version 300 es
    precision highp float;
    in vec3 world;
    in vec3 local;
    in vec3 N;
    in vec2 uv;
    in float contact;
    in vec4 moon;
    flat in vec4 relief;
    flat in vec4 layer;
    ${globalThis.velasDeMesa?.shader.fragDecl ?? ''}
    flat in int kind;
    #ifdef SOFTWARE
    in vec3 filt;
    in vec3 shineRGB;
    #endif
    uniform sampler2D skin;
    uniform sampler2D mineral;
    uniform sampler2D cartography;
    uniform sampler2D fire;
    uniform sampler2D waterbed;
    uniform sampler2D gravel;
    uniform sampler2D stillwater;
    uniform sampler2D resin;
    uniform highp sampler2D tileLevels;
    uniform float oilRim;
    uniform float signal;
    uniform float dose;
    uniform sampler2D jade;
    uniform vec4 rocks;
    ${roomView && canteria ? 'uniform int treatment;\n#define carved (treatment==1)\n#define joinery (treatment>=2)\n#define engaged (treatment==3)' : '#define carved false\n#define joinery false\n#define engaged false'}
    uniform vec3 ripple;
    uniform float driftTime;
    uniform bool hasFire;
    uniform vec3 paperFrame;
    uniform mat3 basis;
    uniform vec3 eye;
    uniform vec3 across;
    uniform vec2 extent;
    uniform vec3 alloy;
    uniform float opening;
    uniform float gem;
    uniform float ivory;
    uniform float opacity;
    uniform int apertures;
    uniform vec4 peepholes[20];
    uniform bool casting;
    uniform vec3 lightFrame;
    uniform vec2 sunSlope;
    uniform vec2 hour;
    uniform vec4 lamp;
    uniform highp sampler2DShadow shadows;
    uniform highp sampler2D blockers;
    uniform float convergence;
    uniform bool economical;
    uniform vec2 tableSpan;
    uniform vec3 origin;
    uniform vec4 clipBounds;
    const bool hall=${roomView ? 'true' : 'false'};
    out vec4 pixel;
    float grain(vec2 p) {
      vec3 r=fract(p.xyx*vec3(.1031,.1030,.0973));
      r+=dot(r,r.yzx+33.33);
      return fract((r.x+r.y)*r.z);
    }
    float stoneNoise(vec3 p) {
      vec3 a=floor(p), e=fract(p);
      e=e*e*(3.-2.*e);
      vec2 b=a.xy+vec2(37.,113.)*a.z;
      vec2 c=b+vec2(37.,113.);
      vec2 dx=vec2(1.,0.),dy=vec2(0.,1.);
      vec2 low=mix(vec2(grain(b),grain(c)),vec2(grain(b+dx),grain(c+dx)),e.x);
      vec2 high=mix(vec2(grain(b+dy),grain(c+dy)),vec2(grain(b+1.),grain(c+1.)),e.x);
      vec2 v=mix(low,high,e.y);
      return mix(v.x,v.y,e.z);
    }
    // El disco de la moneda hace de obturador. Un solo creciente, incluso si
    // la criatura pisa varias losas. El nácar recibe el grano de la propia piedra.
    vec3 eclipse(vec3 base,vec3 under,vec3 sight,float micro){
      vec2 p=moon.xy;
      float phase=smoothstep(.02,.94,moon.z);
      vec2 rayAxis=normalize(.66*vec2(-across.y,across.x)+.39*sight.xy-.52*across.xy);
      float r=length(p);
      float a=r-.403,b=length(p+rayAxis*.113*phase)-.403;
      float aa=max(.001,fwidth(r)*.74);
      float edge=max(a,-b);
      float band=1.-smoothstep(-aa,aa,edge);
      float glint=1.-smoothstep(.0,.004+aa,abs(edge+.004));
      float curl=dot(p,vec2(rayAxis.y,-rayAxis.x));
      float silk=stoneNoise(vec3(p*15.3,r*47.));
      float shell=sin((r+silk*.012)*225.+curl*20.);
      float body=clamp(.65+curl*.31+.31*(silk-.5)+.055*shell+.17*micro,0.,1.);
      float light=exp(-abs(curl-(.5-.64*phase)) * 14.);
      vec3 nacre=mix(vec3(.26,.65,.66),vec3(.93,1.,.87),body);
      vec3 tint=mix(vec3(.35,.91,.85),vec3(1.,.39,.24),moon.w);
      nacre=mix(nacre,vec3(1.,.47,.36)*(.52+.64*body),moon.w);
      vec3 moonlight=nacre*(.94+.3*light)+.27*glint+.15*(under-.32);
      float halo=exp(-max(edge,0.)*19.)*(1.-smoothstep(.418,.49,r));
      float inside=1.-smoothstep(.33,.405,r);
      vec3 surface=base*(1.-.12*inside*phase)+tint*.135*halo*phase;
      return mix(surface,moonlight,phase*band*mix(.7,.93,glint));
    }
    ${roomView ? (globalThis.centroDeMesa?.shader.funciones ?? '') : ''}
    // El reflejo de dos ventanas largas y una banda de luz en la pared de enfrente.
    // Paleta de la fundición, en el mismo orden que el perfil de Blender.
    vec3 inlayStock(int m){
      if(m==0)return vec3(.115,.078,.049);
      if(m==1)return vec3(.376,.247,.131);
      if(m==2)return vec3(.748,.541,.295);
      if(m==3)return vec3(.878,.739,.443);
      if(m==4)return vec3(.605,.328,.183);
      if(m==5)return vec3(.082,.156,.141);
      if(m==6)return vec3(.093,.233,.21);
      if(m==7)return vec3(.627,.446,.238);
      if(m==9)return vec3(.615,.104,.082);
      if(m==10)return vec3(.964,.306,.132);
      if(m==11)return vec3(.926,.844,.672);
      if(m==12)return vec3(.982,.886,.677);
      if(m==13)return vec3(.087,.131,.132);
      if(m==14)return vec3(.115,.345,.317);
      return vec3(.577,.475,.315);
    }
    vec3 studio(vec3 r) {
      float windowA=smoothstep(.72,.97,dot(r,normalize(vec3(-.75,-.53,.54))));
      float windowB=smoothstep(.90,1.,dot(r,normalize(vec3(.85,-.13,.53))));
      float strip=exp(-abs(r.z-.19)*12.)*smoothstep(-.45,.42,r.y);
      return vec3(.12,.088,.07)+vec3(.52,.54,.56)*max(.0,r.z)
        +vec3(1.07,.91,.72)*windowA+vec3(.70,.77,.84)*windowB+vec3(.62,.42,.21)*strip;
    }
    // La ventana de la sala está anclada al nogal. Los travesaños reciben
    // penumbra y la luz se interrumpe con los mismos cuerpos que la sombra.
    float windowLight(vec3 p){
      vec2 q=(p.xy+p.z*sunSlope-tableSpan*.5)/max(5.8,max(tableSpan.x,tableSpan.y));
      q=mat2(.91,-.416,.416,.91)*q;
      q.y+=.08*sin(q.x*4.);
      q.x+=.052;
      float w=abs(q.x)-.55;
      float h=abs(q.y)-.92;
      float edge=1.-smoothstep(-.151,.072,max(w,h));
      float u=abs(fract(q.x*2.85+.5)-.5);
      float v=abs(fract(q.y*1.67+.27)-.5);
      float pane=mix(.48,1.,smoothstep(.0,.20,min(u,v*1.38)));
      return edge*pane;
    }
    vec3 lampTint(float tone){
      vec3 amber=vec3(1.,.51,.145);
      if(tone<.24){
        float s=driftTime;
        amber*=1.+(.071*sin(s*9.7)+.034*sin(s*15.3)+.052*sin(s*4.77))*(1.-tone/.24);
      }
      vec3 milkGlass=vec3(1.,.854,.61);
      return tone<.555?mix(amber,milkGlass,tone/.555):mix(milkGlass,vec3(.572,.747,1.),(tone-.555)/.445);
    }
    ${globalThis.velasDeMesa ? globalThis.velasDeMesa.shader.luz : `vec3 byLantern(vec3 col,vec3 p,vec3 n,vec3 sight,float shade,float shine,float micro){
      float dusk=hour.x,night=hour.y;
      float ink= smoothstep(.49,.94,dot(col,vec3(.27,.62,.11)));
      float art=kind<=2||kind==35||kind==16?.78:kind==8||kind==37?.47:kind==19||kind==13?.34:0.;
      float protectedLight=max(art,ink*.82);
      vec3 albedo=col;
      if(dusk+night>0.){
        float lit=windowLight(p)*shade;
        float z=clamp(dot(n,normalize(vec3(-sunSlope,1.))),0.,1.);
        float edge=pow(1.-clamp(dot(n,sight),0.,1.),3.);
        vec3 behind=vec3(.04,.026,.067);
        vec3 duskLight=vec3(.83,.708,.704)+vec3(.43,.285,.145)*lit;
        vec3 amber=col*duskLight+behind*(1.-.94*lit)+vec3(.094,.046,.017)*lit;
        amber+=vec3(.19,.109,.04)*shine*(z*.16+edge)*lit;
        vec3 blue=col*vec3(.52,.647,.828)+vec3(.012,.024,.059);
        blue+=lit*(col*vec3(.24,.328,.405)+vec3(.011,.042,.062));
        blue+=vec3(.09,.17,.22)*shine*(z*.27+edge)*lit;
        float wood=kind==14?1.:0.;
        blue=mix(blue,vec3(.40,.48,.66)*dot(col,vec3(.55,.35,.1))+vec3(.043,.029,.045)+lit*vec3(.025,.037,.058),wood*.23);
        col+=dusk*(amber-albedo)+night*(blue-albedo);
        col=mix(col,albedo,protectedLight*.64);
      }
      if(lamp.w>0.){
        vec3 toLamp=(lamp.xyz-p)/lamp.w;
        float r2=dot(toLamp,toLamp);
        float gain=(.054+.51*dusk+1.08*night)/(1.+.36*r2);
        vec3 lightDir=normalize(toLamp);
        vec3 hot=vec3(1.,.51,.167);
        float direct=max(0.,dot(n,lightDir));
        float glare=pow(max(0.,dot(n,normalize(sight+lightDir))),47.);
        float caustic=cos(atan(toLamp.x,toLamp.y)*12.);
        float focus=.96+.16*caustic*smoothstep(.15,.64,r2)/(1.+r2*.75);
        col+=hot*gain*(direct+.3)*(albedo*.87+vec3(.153,.098,.039))*focus;
        col+=hot*gain*glare*(.38+shine*.62)*(1.+micro*.18);
      }
      if(hasFire&&all(greaterThanEqual(p.xy,vec2(0.)))&&all(lessThan(p.xy,tableSpan))){
        vec4 field=texture(fire,p.xy/tableSpan);
        if(field.r>.001){
          vec2 horizontal=field.gb*2.-1.;
          vec3 beam=normalize(vec3(horizontal,sqrt(max(.004,1.-dot(horizontal,horizontal)))));
          float intensity=field.r*(.397+.29*dusk+.79*night);
          float sparkle=pow(max(0.,dot(n,normalize(sight+beam))),31.);
          float warm=.48+.6*max(0.,dot(n,beam));
          vec3 firelight=lampTint(field.a);
          vec3 glow=(.158+.77*albedo)*firelight*warm;
          vec3 gain=intensity*(glow+sparkle*firelight*shine)*(1.-.74*protectedLight);
          // Conservar la textura en las zonas donde se cruzan dos luces.
          col*=1.-.18*night*field.r*(1.-protectedLight);
          col+=gain/(vec3(1.)+.51*max(col-.32,vec3(0.))+.24*gain);
        }
      }
      return col;
    }
    `}
    // Vidrio lechoso, opalina y un pequeño cielo tallado por dentro.
    vec3 opaline(vec3 localPoint,vec3 n,vec3 sight,vec3 env,float micro){
      vec3 p=normalize(localPoint-vec3(0.,0.,.609));
      float d=max(.0,dot(n,sight));
      float rim=pow(1.-d,2.);
      float marble=stoneNoise(p*3.1+stoneNoise(p*7.7))-.5;
      float veins=sin(p.x*7.+p.y*4.+p.z*15.+marble*6.);
      vec3 cream=mix(vec3(.20,.35,.35),vec3(.987,.935,.682),.44+.32*p.z+marble*.45);
      vec3 amber=mix(vec3(.77,.22,.036),vec3(1.,.89,.43),.59+p.z*.31+.34*marble);
      vec3 flame=mix(vec3(.99,.37,.075),vec3(1.,.95,.693),.60+p.z*.26+.38*marble);
      vec3 shell=mix(mix(cream,amber,hour.x),flame,hour.y);
      shell+=vec3(.034,.026,.024)*veins+micro*.032;
      shell*=.825+.18*d;
      shell+=env*.18+rim*vec3(.58,.52,.43);
      // Los tres emblemas ocupan sendos gajos de la esfera de cristal.
      // Se leen cuando su meridiano avanza hasta el frente del lector.
      float yaw=atan(p.y,p.x);
      float dial=floor(mod(yaw+6.283185,6.283185)/2.094395);
      float az=(dial+.5)*2.094395;
      vec3 center=vec3(cos(az)*.7986,sin(az)*.7986,.601815);
      vec3 axis=vec3(sin(az),-cos(az),0.);
      vec2 sky=vec2(dot(p,axis),dot(p,cross(axis,center)));
      float r=length(sky),a=atan(sky.y,sky.x);
      float aa=max(.003,fwidth(r)*.70);
      float pattern=1.;
      if(dial<.5){
        float ray=cos(a*12.);
        pattern=min(r-.126,max(abs(r-.216)-.045-.024*ray,.05-ray*.083));
      }else if(dial>1.5){
        float cap=max(r-.193,-sky.y);
        pattern=min(cap,min(max(abs(sky.x)-.278,abs(sky.y+.046)-.013),max(abs(sky.x)-.153,abs(sky.y+.109)-.012)));
      }else{
        pattern=max(r-.222,.20-length(sky-vec2(.104,.086)));
      }
      float mark=step(.85,dot(center,p))*(1.-smoothstep(-aa,aa,pattern));
      shell=mix(shell,vec3(.255,.125,.043)+env*.27+vec3(.056,.026,.008)*smoothstep(-.032,0.,pattern),mark);
      return shell;
    }
    float visibility(vec3 p,float cosine) {
      vec2 spot=.5+.5*(p.xy+p.z*sunSlope-lightFrame.xy)/lightFrame.z;
      if(any(greaterThan(abs(spot-.5),vec2(.498))))return 1.;
      float texel=1./float(textureSize(shadows,0).x);
      float pitch=2.*lightFrame.z*texel;
      float bias=.0015+pitch*(1.-cosine)*1.3;
      float z=.5-(p.z+bias)/32.;
      if(economical) {
        vec3 a=vec3(texel*.58,texel*.58,0.);
        return .25*(texture(shadows,vec3(spot,z)+a)+texture(shadows,vec3(spot,z)-a)+
          texture(shadows,vec3(spot,z)+vec3(a.x,-a.y,0.))+texture(shadows,vec3(spot,z)-vec3(a.x,-a.y,0.)));
      }
      // Estimar la altura del obstáculo sobre la superficie receptora. Cerca
      // del contacto el borde es nítido y al levantar la pieza se difumina.
      vec2 d=vec2(1.,1.)*max(texel*1.35,.014/lightFrame.z);
      vec2 e=vec2(d.x,-d.y);
      vec4 occluders=vec4(texture(blockers,spot+d).r,texture(blockers,spot-d).r,
        texture(blockers,spot+e).r,texture(blockers,spot-e).r);
      vec4 dz=clamp((z-occluders)*32.,0.,.78);
      float gap=dot(dz,vec4(.25));
      float spread=max(1.05*texel,min(.077/lightFrame.z,.095*gap/lightFrame.z));
      float s=texture(shadows,vec3(spot,z))*2.;
      // Distribución estable sobre la mesa, sin ruido temporal al mover la cámara.
      const vec2 taps[12]=vec2[](vec2(.17,.18),vec2(-.37,.04),vec2(.277,-.33),
        vec2(.09,.56),vec2(-.54,-.307),vec2(.646,-.173),vec2(-.383,.616),
        vec2(-.192,-.763),vec2(.71,.491),vec2(-.892,.104),vec2(.608,-.72),vec2(.044,.976));
      for(int i=0;i<12;i++)s+=texture(shadows,vec3(spot+spread*taps[i],z));
      return s/14.;
    }
    ${labraDePeanas}
    vec3 contactoBrea(vec3 col,vec2 tablePoint){
      // Únicamente el canto en contacto con la brea. La cara ilustrada
      // conserva siempre su color y al alzar la moneda el barniz se retira.
      if(oilRim>0. && local.z<.12 && all(greaterThanEqual(tablePoint,vec2(0.))) && all(lessThan(tablePoint,tableSpan))){
        int flags=int(texelFetch(tileLevels,ivec2(floor(tablePoint))+ivec2(0,${ladoMaximo}),0).a*255.+.5);
        if((flags&64)!=0){
          float wet=stoneNoise(vec3(local.xy*18.,.85));
          float oil=local.z-(.035+.058*wet+.007*sin(dot(local.xy,vec2(47.,31.))+.84*driftTime))*oilRim;
          float lip=1.-smoothstep(.0,.004,abs(oil+.005));
          vec3 varnish=vec3(.014,.009,.006)+.23*col+vec3(.235,.191,.147)*lip*(.29+wet);
          col=mix(col,varnish,1.-smoothstep(.0,.005,oil));
        }
      }
      return col;
    }
    ${acabadoDeArqueta}
    ${roomView ? relieveDeZonas.shader : ''}
    void main() {
      if(world.z<opening) discard;
      vec2 tablePoint=world.xy+origin.xy;
      if(hall && (tablePoint.x<clipBounds.x || tablePoint.x>clipBounds.y ||
                   tablePoint.y<clipBounds.z || tablePoint.y>clipBounds.w))discard;
      bool cutout=(kind>=8&&kind<=17)||(kind>=46&&kind<=48)||(kind>=181&&kind<=183);
      if(casting&&!cutout){pixel=vec4(0.);return;}
      vec2 stockUV=joinery?1.-abs(fract(uv*.5)*2.-1.):uv;
      #ifdef BESTIARIO
      // Desenvolver el canto por la unión trasera. El grabado y el nogal
      // comparten pasada, mipmaps y la misma superficie incluso en la lupa.
      if(kind==235&&uv.y<.3)stockUV=vec2(4.*uv.y,(.084-local.z)/.065);
      #endif
      vec4 lacquer=texture(skin,stockUV,-.64);
      float strata=lacquer.a;
      if(carved||joinery)lacquer.a=1.;
      if(cutout&&lacquer.a<(kind==16?.016:kind>=181?.38:.24))discard;
      if(casting){pixel=vec4(0.);return;}
      // Huecos para las peanas visibles y los cuatro mandos. El signo
      // distingue una placa de un retrato. El pase de sombra ya ha salido.
      if(apertures>0){
        vec3 line=normalize(eye-world*convergence);
        vec2 slope=line.xy/max(.13,line.z);
        vec3 at=world+origin;
        for(int i=0;i<apertures;++i){
          vec4 hole=peepholes[i];
          if(hole.w<0.){
            float scale=-hole.w;
            float dz=at.z-(.007+.04*scale);
            if(dz<0.)continue;
            vec2 pos=abs(at.xy-hole.xy-slope*dz);
            vec2 d=(pos-vec2(hole.z,.19*scale))/scale;
            if(max(d.x,d.y)>.094)continue;
            // Rodear el bisel con un claro irregular, anclado a las hojas.
            float rim=length(max(d+.112,vec2(0.)))-.112;
            if(rim<-.018 || rim<.106*stoneNoise(local*28.)-.018) discard;
          }else if(at.z>=hole.z){
            vec2 pos=at.xy-slope*(at.z-hole.z);
            float d=distance(pos,hole.xy)/hole.w;
            if(d<1.04 || (d<1.24&&d<1.04+.2*stoneNoise(local*65.))) discard;
          }
        }
      }

      vec3 up=vec3(0,0,1);
      vec3 right=across;
      vec3 L=hall?normalize(vec3(-sunSlope,1.)):normalize(-.51*right-.43*cross(up,right)+up);
      vec3 n=normalize(N);
      ${globalThis.velasDeMesa?.shader.solidos ?? ''}
      if((kind>=211&&kind<=221)||(kind>=223&&kind<=233)||(kind>=237&&kind<=239)){
        vec3 coin=acunar(n,L);
        #ifdef CUNOS_LISOS
          if(alloy.b>.95&&kind>=237)coin+=vec3(.17,.115,.077)*smoothstep(.093,.108,local.z)*uv.x;
        #endif
        pixel=vec4(contactoBrea(coin,tablePoint),hall?opacity:1.);
        return;
      }
      #ifdef CUNOS_LISOS
      if((kind>=234&&kind<=236)
        #ifdef BESTIARIO
          ||kind==255
        #endif
      ){
        pixel=vec4(contactoBrea(cameo(n,L,lacquer.rgb),tablePoint),hall?opacity:1.);
        return;
      }
      #endif
      vec3 t=kind>=8?lacquer.rgb:texture(skin,uv,-1.15).rgb;
      if(kind==2)t*=contact;
      int metalId=int(uv.x*10.);
      if(engaged&&metalId==5)metalId=14;
      if(joinery&&kind==45)t=inlayStock(metalId);
      float leaf=0.,filigree=0.,alloyRose=0.;
      ${roomView && globalThis.centroDeMesa?.shader.canto ? `if(carved&&kind==12){${globalThis.centroDeMesa.shader.canto}}` : ''}
      if(hall && kind==11) {
        ${roomView ? 'if(!carved&&rocks.x>0.)t=serpentine(t);' : ''}
        // La junta se desplaza al ensayar otra medida. El grabado sigue
        // centrado y circular incluso si sólo se comprime uno de los ejes.
        vec2 baseXY=carved?local.xy*vec2(basis[0].x,basis[1].y):local.xy;
        vec2 corner=min(baseXY,tableSpan-baseXY);
        vec2 centre=baseXY-tableSpan*.5;
        ${globalThis.centroDeMesa && roomView ? `if(carved){${globalThis.centroDeMesa.shader.dibujo}}\n` : ''}if(${globalThis.centroDeMesa && roomView ? 'false&&' : ''}rocks.w>0.&&max(abs(centre.x),abs(centre.y))<.808){
          if(carved) {
            // Dos pases en un solo atlas del troquel de Blender. En las
            // juntas se conserva la normal del canto, no la del grabado.
            vec2 st=.5+centre*.625;
            float radius=length(centre);
            float aa=max(.00065,fwidth(radius)*.6);
            filigree=rocks.w*(1.-smoothstep(.781-aa,.781+aa,radius));
            vec2 stamp=st*vec2(.5,1.);
            vec3 cut=texture(jade,stamp,-.38).rgb;
            vec3 embossed=texture(jade,stamp+vec2(.5,0.),-.33).rgb;
            vec2 xy=embossed.rg*2.-1.;
            vec3 facet=vec3(xy,sqrt(max(.002,1.-dot(xy,xy))));
            float gleam=smoothstep(.22,.82,embossed.b);
            alloyRose=gleam*filigree;
            facet.xy*=1.+gleam*.64;
            n=normalize(mix(n,normalize(facet),filigree));
            t=mix(t,cut,filigree);
          }else{
            vec4 seal=texture(mineral,vec2(.75,.5)+centre*vec2(.29166667,.58333333),-.26);
            filigree=rocks.w*seal.a;
            t=mix(t,seal.rgb,filigree);
          }
        }
        if(${globalThis.centroDeMesa && roomView ? 'false&&' : ''}max(corner.x,corner.y)<.75){
          vec4 sprig=texture(mineral,corner/vec2(1.5,.75),-.26);
          leaf=sprig.a;
          filigree=max(filigree,leaf);
          t=mix(t,sprig.rgb*vec3(.895,.86,.854),leaf);
        }
      }
      if(hall && paperFrame.z!=0. && kind<51){
        // La lámina y el grabado de la losa comparten UV incluso al levantarla.
        // Conservar la piedra en los márgenes y bajo la transparencia del arte.
        vec2 sheet=paperFrame.z>0.?uv:1.-uv.yx;
        sheet=(sheet-.5)*paperFrame.xy+.5;
        vec4 paint=texture(mineral,sheet,-.38);
        vec4 lines=texture(cartography,uv,-.64);
        if(all(lessThanEqual(abs(sheet-.5),vec2(.5))))t=mix(t,paint.rgb,paint.a);
        t=mix(t,lines.rgb,lines.a);
      }
      ${pigmentosVelada}
      ${globalThis.velasDeMesa?.shader.pigmento ?? ''}
      ${roomView ? 'if(kind>=51 || (relief.x>0.&&(kind==8||kind==11||kind==12))){if(landscape(t,n,L))return;}' : 'if(kind>=80){float shine; pixel=vec4(noble(n,L,normalize(eye),shine),1.);return;}'}
      // La veta se corta en el propio sólido, antes de trazar los signos.
      // La misma muestra cruza cara, cuarto de vuelta y cara vecina sin costura.
      float incision=0.;
      if(kind<=1){
        vec3 a=normalize(vec3(.81,-.43,.46)),b=normalize(cross(a,vec3(-.2,.7,.5))),c=cross(a,b);
        vec3 sampleAt=.5+.458*vec3(dot(local,a),dot(local,b),dot(local,c));
        vec3 stock=texture(mineral,sampleAt.xy,-.43).rgb*.66+
          texture(mineral,sampleAt.zy,-.43).rgb*.21+texture(mineral,sampleAt.xz,-.43).rgb*.13;
        vec4 ink=texture(skin,uv,-1.08);
        incision=kind==0?ink.a:0.;
        t=mix(stock,ink.rgb/max(.001,ink.a),incision);
      }
      #ifdef SOFTWARE
      vec3 col=t*filt+shineRGB;
      if(kind<=1&&gem>1.){
        float trazo=smoothstep(.43,.75,dot(t,vec3(.27,.62,.11)))*incision;
        col+=vec3(.23,.042,.016)*(1.-.7*incision)+vec3(.36,.28,.14)*trazo;
      }
      if(carved&&alloyRose>.0)col*=1.+alloyRose*(.68*max(0.,dot(n,L))-.49);
      if(kind==11){
        vec2 st=abs(fract(local.xy)-.5);
        col*=.83+.17*smoothstep(.011,.058,.5-max(st.x,st.y));
      }
      vec2 spot=.5+.5*(world.xy+world.z*sunSlope-lightFrame.xy)/lightFrame.z;
      float z=.5-(world.z+.0017)/32.;
      float shade=texture(shadows,vec3(spot,z));
      if(any(greaterThan(abs(spot-.5),vec2(.497))))shade=1.;
      float filled=(kind==35||kind==2)?.828:(kind<=1||kind==8?.718:.52);
      col*=mix(filled,1.,shade);
      if(hour.x+hour.y>.001){
        vec3 tint=vec3(1.)+hour.x*vec3(.061,-.12,-.227)+hour.y*vec3(-.351,-.21,.04);
        col*=kind<=2||kind==35?mix(tint,vec3(1.),.68):tint;
        if(lamp.w>0.){
          vec3 beam=(lamp.xyz-(world+origin))/lamp.w;
          col+=vec3(1.,.51,.167)*(.52*hour.x+hour.y)*(.168+col*.54)/(1.+.47*dot(beam,beam));
        }
      }
      if(hasFire&&all(greaterThanEqual(tablePoint,vec2(0.)))&&all(lessThan(tablePoint,tableSpan))){
        vec4 field=texture(fire,tablePoint/tableSpan);
        col+=lampTint(field.a)*field.r*(.43+.93*hour.y+.31*hour.x)*(.17+.85*col);
      }
      ${globalThis.velasDeMesa?.shader.ligera ?? ''}
      if(kind==39)col=opaline(local,normalize(N),eye,vec3(.26),0.);
      if(kind==41)col=mix(vec3(.99,.31,.05),vec3(1.,.93,.48),max(0.,dot(normalize(N),eye)));
      if(moon.z>0.&&(kind==8||kind==11))col=eclipse(col,t,eye,0.);
      #else
      float y=dot(t,vec3(.27,.62,.11));
      vec3 dp1=dFdx(world),dp2=dFdy(world);
      // Microrrelieve limitado para que a distancia se lea el número completo.
      float mark=smoothstep(.49,.81,y)*incision;
      vec2 traceUV=local.xy+local.z*vec2(.73,-.63);
      float size=max(length(dFdx(local)),length(dFdy(local)));
      float micro=(grain(floor(traceUV*664.))-.5)*(1.-smoothstep(.002,.012,size));
      float h=kind==0?mix(-incision*.0029+mark*.0014,y*.0014*incision,ivory):0.;
      if(hall&&kind>=8)h=y*(kind==14?.007:kind==10?.003:.0007);
      if(hall&&kind==11)h+=leaf*(y-.45)*.00285;
      if(carved)h=mix((strata-.65)*.00165,(y-.35)*mix(.0026,.00055,alloyRose),filigree);
      if(kind==45)h=joinery?0.:y*.009;
      if(joinery&&kind==13)h=(strata-.65)*.00124;
      float stratum=0.,grainy=0.,vein=0.,chip=0.;
      if(kind<=1||kind==3||kind==5) {
        float coarse=stoneNoise(local*5.6);
        float fault=stoneNoise(local*13.8+coarse*.43);
        float grit=stoneNoise(local*84.);
        stratum=coarse*.6+fault*.4-.5;
        grainy=(grit-.5)*(1.-smoothstep(.006,.026,size));
        float ridge=dot(local,vec3(-.69,.13,1.1))+coarse*.17+fault*.07+grainy*.015;
        vein=(1.-smoothstep(.0008,.006+size*.7,abs(fract(ridge*2.)-.49)))*(.4+coarse)*smoothstep(.32,.68,fault);
        chip=smoothstep(.71,.91,grit)*(.5+fault)*smoothstep(.24,.57,coarse);
        h+=(grainy*.00036+vein*.00024-chip*.00059)*(1.-incision*.71);
      }
      vec3 a=cross(dp2,n),b=cross(n,dp1);
      float determinant=dot(dp1,a);
      vec3 grad=(a*dFdx(h)+b*dFdy(h))*sign(determinant)/max(abs(determinant),.0000001);
      n=normalize(n-clamp(grad,vec3(-.28),vec3(.28)));
      vec3 sight=hall?normalize(eye-world*convergence):eye;
      float v=clamp(dot(n,sight),0.,1.);
      float l=clamp(dot(n,L),0.,1.);
      float fresnel=pow(1.-v,4.);
      float spec=max(0.,dot(n,normalize(sight+L)));
      vec3 env=studio(reflect(-sight,n)),col;
      if(kind<=1) {
        // Luz amplia de la ventana y filo especular más estrecho en la piedra.
        // El hueso refleja de forma difusa. Las cifras tienen su propio pulido.
        float enamel=1.-ivory;
        float polish=mix(.47,1.,enamel);
        float veinWeight=(1.-incision)*(1.-.86*ivory);
        col=t*(.624+.484*l+.031*max(n.z,0.));
        col*=1.+(.195*stratum+.132*grainy+.058*micro-.098*chip)*(1.-.75*incision);
        col+=vec3(.117,.098,.073)*vein*veinWeight;
        col+=env*(.021+.155*fresnel)*polish;
        col+=vec3(.99,.88,.70)*pow(spec,32.)*.073*polish;
        col+=vec3(1.,.959,.918)*pow(spec,131.)*.44*polish*(.87+.44*grainy);
        vec3 reflection=reflect(-sight,n);
        float streak=abs(dot(reflection,normalize(vec3(.86,-.12,.5)))+.09);
        float window=smoothstep(.15,.83,reflection.z-reflection.y*.52);
        float prism=window*(.088*exp(-streak*14.)+.17*exp(-streak*64.));
        col+=vec3(1.,.935,.831)*prism*polish*(1.-incision*.71);
        col+=gem*(vec3(.19,.035,.01)*pow(1.-v,1.8)+.066*env*env);
        // Los tetraedros de la reserva reciben poca luz en las caras
        // oblicuas. La luz transmitida tiñe la resina, conserva el grabado.
        col+=max(0.,gem-1.)*(vec3(.24,.041,.018)*(.75+.25*l)*(1.-.7*incision)+
          vec3(.32,.23,.139)*mark);
        col+=mark*enamel*(vec3(.11,.081,.036)+vec3(.12,.097,.063)*env+micro*.058);
      } else if(kind==19) {
        // El latón de los herrajes se cepilla a lo largo de la pieza.
        float hair=sin(local.z*2120.+2.*sin(local.x*43.));
        float brushMark=hair*(1.-smoothstep(.001,.007,size));
        col=alloy*(.26+.43*l+.051*max(n.z,0.)+env*.64);
        col*=1.+.054*micro+.046*brushMark;
        col+=vec3(.51,.43,.32)*pow(spec,83.)+env*fresnel*.14;
      } else if (kind==3 || kind==4 || kind==5) {
        // Metal torneado, gargantas y estrías de las peanas.
        float dark=kind==4?.28:1.;
        vec3 base=alloy*(.31+.30*l+.089*max(n.z,0.)+env*.73);
        col=base*dark*(.99+micro*.09);
        col+=vec3(.42,.34,.23)*pow(spec,86.)*dark;
        col+=env*fresnel*.12;
        if(kind==5) col*=.72+.35*l;
        {
          float theta=atan(local.y,local.x);
          float r=length(local.xy);
          float sweep=.8+.30*cos(3.*theta+.43)+.13*cos(7.*theta-1.);
          float spin=sin(2373.*r+.64*sin(12.*theta));
          // Buril, pátina irregular y pequeñas muescas radiales en el anillo.
          col*=sweep+.039*spin+.025*sin(theta*43.+r*290.)+.24*stratum+.092*grainy-.17*chip;
          float d=abs(fract(theta*15.27887+.5)-.5);
          float marks=(1.-smoothstep(.085,.15,d))*(1.-smoothstep(.005,.007,abs(r-.393)));
          if(local.z>.151)col=mix(col,col*.36,marks);
          if(v>.89)col+=vec3(.05,.037,.023)*smoothstep(.97,1.,cos(theta*24.));
        }
      } else if(kind==2) {
        float r=length(local.xy)/.423;
        float border=1.-smoothstep(.76,.87,r);
        col=(t*1.08-.032)*(.87+.18*l)*(.64+.36*border);
        col+=(env*(.013+.059*fresnel)+pow(spec,35.)*.071)*border;
      } else if(kind==6) {
        // Losa cenital, con la taracea original atravesando las juntas.
        vec2 cell=abs(fract(local.xy+vec2(extent.x,extent.y/eye.z))-.5);
        float d=.5-max(cell.x,cell.y);
        float vein=smoothstep(.56,.8,t.r*1.1-t.b*.33);
        vec2 p=local.xy-vec2(-1.6,-1.7);
        float pool=exp(-dot(p,p)*.082);
        col=t*vec3(.94,1.,.98)*(.75+.43*pool+.06*l);
        col+=vec3(.041,.045,.04)*pool+vein*(env*.19+vec3(.07,.037,.01));
        col+=micro*.027;
        col*=.89+.11*smoothstep(.015,.062,d);
      } else if (kind==7) {
        col=t*(.24+.92*l)+env*.073;
      } else if(kind==9||kind==14||kind==10) {
        // Madera maciza. La fibra atraviesa el larguero y el poro modula el brillo.
        float wood=kind==14?1.:0.;
        float cut=kind==10?.91:1.;
        float pore=grain(floor(uv*vec2(2100.,3700.)))-.5;
        col=t*(.53+.54*l)*cut*mix(1.,.72,wood)*(.997+.091*pore);
        col+=env*(.01+.073*fresnel)+vec3(1.,.71,.42)*pow(spec,48.)*(.018+wood*.015);
      } else if (joinery) {
        if(kind==13){
          // Aceite en la fibra de la madera. Al canto llega menos luz.
          float woodlight=.61+.413*l;
          float pore=clamp(.65+(strata-.65)*1.9,0.,1.);
          float worn=pow(spec,36.)*.065+.029;
          col=t*woodlight*(.96+.12*(pore-.5))*.91;
          col+=env*(worn+.091*fresnel)*(.17+.71*pore);
        }else{
          bool enamel=metalId==5||metalId==6||metalId>=13||metalId==11;
          float pit=stoneNoise(local*vec3(76.,76.,114.))-.5;
          float patina=stoneNoise(local*9.2+pit*.27)-.5;
          float wear=(.5+pit*.43+patina*.66);
          vec3 pigment=t*(.96+.236*pit+.183*patina+.082*micro);
          vec3 lampTone=vec3(1.,.79,.52);
          if(enamel||metalId==0){
            col=pigment*(.627+.482*l);
            col+=env*(.018+.056*fresnel)+pow(spec,64.)*(enamel?.092:.021);
            if(metalId==6)col+=vec3(.039,.128,.092)*wear;
            if(metalId==14)col+=vec3(.012,.065,.063)*wear;
            if(metalId==11)col=mix(col,t,.52);
          }else{
            float polished=(metalId==3||metalId==12)?1.:metalId==1?.36:.74;
            col=pigment*(.267+.571*l+.342*env);
            col+=lampTone*(.061+.27*wear)*polished*(.14+pow(spec,36.)+.25*fresnel);
            col+=pigment*env*(.099+.123*wear)*polished;
          }
        }
      } else if (carved && (kind==11 || kind==12)) {
        // El brillo del canto sigue la curva de la losa en la órbita.
        // La calcita y la mica ya están en el corte, sin repetirlas en la rosa.
        vec2 st=abs(fract(local.xy)-.5);
        float edge=.5-max(st.x,st.y);
        float cap=clamp(N.z,0.,1.);
        float top=smoothstep(.32,.998,cap);
        float rim=smoothstep(.1,.79,cap)*(1.-smoothstep(.86,1.,cap));
        float burnish=clamp(.65+1.3*(strata-.65)+micro*.24,0.,1.);
        float ao=.73+.27*smoothstep(.002,.059,edge+.004*(strata-.65));
        float gloss=pow(spec,29.)*(.018+burnish*.015);
        vec3 soft=vec3(1.,.959,.86);
        col=t*(.627+.429*l)*vec3(.971,1.,1.)*(.71+.29*top);
        col+=env*((.019+.082*fresnel)*(.5+burnish)+.081*rim);
        col+=soft*(gloss+.119*rim*(.32+burnish)*l*l)+micro*.018;
        if (kind==12) {
          float wall=1.-smoothstep(.012,.22,cap);
          float seam=smoothstep(.08,.47,-N.z);
          float warmth=clamp(.65+.26*dot(n.xy,L.xy),0.,1.);
          col+=.027*soft*wall*warmth;
          col*=1.-.52*seam;
          col+=.047*soft*rim*smoothstep(.865,1.,spec)*(1.+micro*.42);
        }
        col*=ao;
        if(kind==11){
          float gold=max(alloyRose,leaf*smoothstep(.05,.219,t.r-t.b*.84));
          vec3 metal=t*(.61+.462*l)+env*.018;
          vec3 shine=t*(.16+.536*l+.446*env);
          float sheen=pow(spec,40.)*(.105+.052*burnish);
          shine+=soft*(.113*fresnel+sheen)*(.39+.61*t);
          shine=mix(shine,shine.ggg,.04);
          metal=mix(metal,shine,gold);
          col=mix(col,metal*ao,filigree);
          ${roomView ? (globalThis.centroDeMesa?.shader.acabado ?? '') : ''}
        }
      } else if (kind==11) {
        // Textura de las losas sin luz de cámara horneada.
        vec2 cell=abs(fract(local.xy)-.5);
        float edge=.5-max(cell.x,cell.y);
        float inlay=smoothstep(.35,.68,t.r-.27*t.b);
        col=t*(.73+.32*l)*vec3(.94,1.,.99)+inlay*env*.082;
        float gilding=leaf*smoothstep(.22,.6,y);
        col+=gilding*(.095*env+pow(spec,36.)*.21);
        // Calcita en la pizarra verde. La veta se interrumpe en la junta
        // y se retira bajo la taracea, la rosa y las ilustraciones.
        float rockHash=grain(floor(local.xy)+vec2(23.4,81.7));
        vec3 p=vec3(local.xy*vec2(1.7,2.4),rockHash*27.3);
        float cloud=stoneNoise(p);
        float fault=stoneNoise(p*2.7+cloud*.67);
        float grit=stoneNoise(p*14.+fault*.9);
        float vein=abs(cloud+fault*.159+grit*.048-.598);
        float filament=1.-smoothstep(.002,.012+size,vein);
        float chalk=(.2+.8*smoothstep(.34,.72,fault))*(filament+.27*(1.-smoothstep(.002,.045,vein)));
        float stone=(1.-leaf)*(1.-inlay)*smoothstep(.72,.89,length(local.xy-tableSpan*.5));
        vec3 salt=vec3(.69,.94,.87)*(.045*(cloud-.45)+.023*(fault-.5)+.011*(grit-.5));
        col+=stone*(salt+vec3(.051,.057,.046)*chalk*(1.-smoothstep(.009,.043,size))+.018*(rockHash-.5));
        col*=1.-.086*stone*(1.-smoothstep(.006,.085,edge));
        col*=.84+.16*smoothstep(.01,.055,edge);
        col+=micro*.031+env*(.012+.06*fresnel);
      } else if(kind==12) {
        col=t*(.42+.57*l)+env*.046;
      } else if(kind==13) {
        col=t*(.63+.42*l)+env*(.022+.14*fresnel)+pow(spec,57.)*.076;
      } else if(kind==15) {
        // El paño bajo la mesa se distingue del nogal pulido del sobre.
        vec2 twill=local.xy*71.;
        float thread=cos(twill.x*6.28+.32*sin(twill.y*2.7))*cos(twill.y*6.28);
        float coarse=stoneNoise(vec3(local.xy*1.2,0.))-.5;
        col=vec3(.078,.073,.064)+vec3(.024,.024,.021)*coarse+.036*vec3(y);
        col+=.006*thread*(1.-smoothstep(.007,.017,size));
      } else if(kind==16){
        col=t;
      } else if(kind==18){
        col=vec3(.11,.097,.083)*(.53+.45*l)+env*.018;
      } else if(kind==32||kind==33){
        // El vidrio gira con su malla. El líquido y el menisco conservan la horizontal.
        // El estuche compensa el escorzo y el tamaño de pantalla. Medir
        // el líquido con los ejes ortonormales de la botella evita que
        // el tamaño de una loseta vacíe el frasco o lo llene al girar.
        vec3 bottleX=normalize(basis[0]);
        vec3 bottleZ=normalize(cross(bottleX,basis[1]));
        vec3 rel=mat3(bottleX,cross(bottleZ,bottleX),bottleZ)*local;
        float liquid=kind==32?1.:0.;
        float height=rel.z-.044;
        vec3 through=rel-sight*height/max(.05,sight.z);
        float chord=.136*.136-dot(through,through);
        float wet=liquid*max(1.-smoothstep(-.001,.001,height),smoothstep(-.0001,.001,chord));
        float meniscus=liquid*(1.-smoothstep(.0,.004,abs(height)));
        vec3 claret=vec3(.48,.054,.041)*(.71+.53*l+.31*smoothstep(.0,.004,chord));
        vec3 glass=vec3(.30,.28,.186)*(.81+.18*l)+.19*env;
        col=mix(glass,claret,wet)+.21*env+.35*fresnel+.55*pow(spec,81.)+vec3(.22,.072,.052)*meniscus;
      } else if(kind==39){
        col=vec3(1.);
      } else if(kind==41){
        col=vec3(.99,.52,.082);
      } else if(kind==42||kind==43){
        vec3 fiber=kind==42?vec3(.032,.42,.394):vec3(.963,.862,.617);
        col=fiber*(.62+.54*l)+env*(.064+.19*fresnel)+micro*.041+.21*pow(spec,37.);
      } else if(kind==44){
        float furrow=stoneNoise(local*vec3(139.,89.,107.))-.5;
        col=vec3(.683,.089,.056)*(.54+.56*l+.25*furrow)+env*(.052+.13*fresnel)+pow(spec,51.)*.42;
      } else if(kind==40){
        col=vec3(.055,.175,.164)*(.6+.59*l)+env*(.05+.28*fresnel)+vec3(.49,.41,.29)*pow(spec,36.)+.035*micro;
      } else if(kind>=46&&kind<=48){
        // El color viene de la copa seleccionada. La luz filtrada entre
        // ramas evita convertir los verdes oscuros del dibujo en negro.
        float faceLight=clamp(.47+.62*n.z,.0,1.);
        float dapple=stoneNoise(local*vec3(28.,24.,34.));
        float crown=.687+.096*float(kind-46)+.21*dapple;
        float inner=.5+.49*faceLight+.25*l;
        col=mix(t,y*vec3(1.,.992,.94),.19)*(crown*inner)+vec3(.04,.04,.021)*(.58+faceLight*.61);
        col+=vec3(.46,.51,.25)*pow(spec,14.)*.12+env*.021;
      } else if(kind==49){
        float bark=stoneNoise(local*vec3(135.,135.,28.));
        float lightWood=.58+.41*bark+.19*stoneNoise(local*34.);
        col=vec3(.39,.227,.107)*(.55+.55*l)*lightWood;
      } else if(kind==45){
        float hammered=stoneNoise(local*vec3(72.,68.,75.))-.5;
        float patina=stoneNoise(local*7.8+hammered*.19)-.5;
        float gold=smoothstep(.19,.62,t.r-t.b*.44);
        float polish=mix(.05,.21,gold);
        col=t*(.54+.494*l+.125*hammered+.16*patina);
        col+=env*(polish+.25*fresnel)+vec3(.87,.75,.49)*pow(spec,54.)*(polish+.12);
        col*=1.-.22*smoothstep(.345,.56,hammered+patina*.28);
      } else if(kind==37){
        float patina=stoneNoise(local*vec3(68.,73.,109.))-.5;
        float gilding=smoothstep(.35,.76,y);
        col=t*(.54+.53*l)*(.995+.15*patina)+env*(.018+.12*fresnel+.25*gilding);
        col+=vec3(.94,.73,.47)*pow(spec,36.)*(.041+.35*gilding)+micro*.052;
      } else if(kind==38){
        float density=abs(dFdy(local.z))+abs(dFdx(local.z));
        float edge=cos(local.z*940.+sin(local.x*7.+local.y*9.)*.65);
        col=t*(.65+.37*l)*(.944+.118*edge*(1.-smoothstep(.001,.007,density)));
      } else if(kind==36||kind==50){
        // Piedra caliza, crestas claras y poros. Se reduce el grano al
        // alejar la cámara para que las juntas se sigan distinguiendo.
        float grain=1.-smoothstep(.004,.023,length(fwidth(local)));
        float strata=stoneNoise(local*vec3(19.,22.,96.));
        float aggregate=stoneNoise(local*vec3(138.,151.,180.))-.5;
        float cap=kind==50?1.:0.;
        vec3 limestone=t*vec3(.69,.61,.57)+vec3(.27,.229,.175)+cap*vec3(.123,.101,.091);
        float pore=grain*(aggregate*.32-.11*smoothstep(.22,.38,aggregate)+.15*micro);
        float light=.315+.695*l+.06*smoothstep(.03,.16,local.z);
        col=limestone*light*(.853+.269*strata+pore)+env*.028;
      } else if(kind==35){
        col=t*(.78+.289*l)+env*(.006+.026*fresnel);
      } else if(kind>=20){
        bool polished=kind<=22||kind==34;
        float gloss=polished?.24:.039;
        col=t*(.61+.56*l)+gloss*(env*.68+pow(spec,55.)*1.41+fresnel*.47);
      } else {
        col=t*(.78+.289*l)+env*(.006+.026*fresnel);
      }
      if(hall) {
        vec2 zone=(world.xy+origin.xy-vec2(tableSpan*.5))/max(tableSpan,vec2(5.));
        float pool=exp(-dot(zone+.165,zone+.165)*.94);
        float shade=visibility(world,l);
        float fill=kind==35?.94:kind<=2?.74:(kind==8||kind==17)?.66:kind==12?.69:.52;
        col*=mix(vec3(fill-.018,fill,fill+.042),vec3(1.),shade);
        col*=mix(.915,1.065,pool);
        if(kind==14)col=col*.895+vec3(.044,.033,.019)*pool*shade;
        if(kind==11)col+=vec3(.039,.042,.035)*pool*shade;
        if(kind<=1)col+=vec3(.033,.023,.014)*(1.-l);
        float shine=kind==19||kind==3||kind==5?1.:kind<=1||kind==40?.74:kind==14?.24:.065;
        if(kind==39)col=opaline(local,n,sight,env,micro);
        else if(kind==41){
          float ash=stoneNoise(local*vec3(77.,79.,27.)+uv.y);
          float ember=clamp(.48+.48*v-.57*uv.x+.277*(ash-.4)+.17*uv.y,0.,1.);
          col=mix(vec3(.84,.113,.012),vec3(1.,.49,.045),smoothstep(.112,.48,ember));
          col=mix(col,vec3(1.,.963,.674),smoothstep(.505,.866,ember));
        }else col=byLantern(col,world+origin,n,sight,shade,shine,micro);
        if(moon.z>0.&&(kind==8||kind==11))col=eclipse(col,t,sight,micro);
        if(moon.z>0.&&kind==12){
          float seam=1.-smoothstep(.002,.021,abs((moon.z*.0625-local.z)-.024));
          col+=moon.z*seam*mix(vec3(.03,.13,.12),vec3(.18,.05,.019),moon.w);
        }
      }
      #endif
      ${globalThis.velasDeMesa?.shader.emision ?? ''}
      // La selección calienta los cantos del dado sin blanquear las
      // cifras. El nombre bordado conserva contraste en la cara en sombra.
      if(signal>0.){
        if(kind<=1){
          float giro=pow(1.-clamp(dot(normalize(N),normalize(eye)),0.,1.),2.);
          float borde=kind==1?1.:.17+.8*giro;
          col+=signal*(vec3(.69,.41,.145)*borde*(1.-incision)+vec3(.116,.078,.04)*incision);
        }else if(kind==8)col=mix(col,t*1.14,.49*signal);
        else if(kind==3||kind==5)col+=vec3(.24,.062,.025)*signal;
      }
      col=contactoBrea(col,tablePoint);
      if(kind==15){
        float fade=smoothstep(42.,122.,length(world));
        col=mix(col,vec3(.041,.032,.029),fade);
      }
      pixel=vec4(col,hall?opacity*(cutout?lacquer.a:1.):1.);
    }`
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  const u = Object.fromEntries(
    [
      'basis',
      'eye',
      'extent',
      'alloy',
      'opening',
      'gem',
      'ivory',
      'across',
      'offset',
      'gaze',
      'casting',
      'lightFrame',
      'sunSlope',
      'hour',
      'lamp',
      'hasFire',
      'rocks',
      'ripple',
      'driftTime',
      'shadows',
      'tableSpan',
      'origin',
      'opacity',
      'apertures',
      'oilRim',
      'signal',
      'dose',
      'peepholes',
      'clipBounds',
      'convergence',
      'blockers',
      'economical',
      ...(globalThis.velasDeMesa?.nombres ?? []),
      ...(globalThis.centroDeMesa?.nombres ?? []),
    ].map((n) => [n, gl.getUniformLocation(program, n)])
  );
  if (compararAcabado)
    u.patinaActiva = gl.getUniformLocation(program, 'patinaActiva');
  gl.uniform1i(u.shadows, 1);
  gl.uniform1i(u.blockers, 2);
  gl.uniform1i(gl.getUniformLocation(program, 'mineral'), 3);
  u.liftTiles = gl.getUniformLocation(program, 'liftTiles');
  if (roomView && canteria) u.treatment = gl.getUniformLocation(program, 'treatment');
  gl.uniform1i(gl.getUniformLocation(program, 'tileLevels'), 4);
  gl.uniform1i(gl.getUniformLocation(program, 'cartography'), 5);
  gl.uniform1i(gl.getUniformLocation(program, 'fire'), 6);
  gl.uniform1i(gl.getUniformLocation(program, 'waterbed'), 7);
  gl.uniform1i(gl.getUniformLocation(program, 'jade'), 8);
  gl.uniform1i(gl.getUniformLocation(program, 'gravel'), 9);
  gl.uniform1i(gl.getUniformLocation(program, 'stillwater'), 10);
  gl.uniform1i(gl.getUniformLocation(program, 'resin'), 11);
  u.paperFrame = gl.getUniformLocation(program, 'paperFrame');
  const models = new Map(),
    textures = new Map();
  const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  // Reutilizar un vértice sólo si coinciden los nueve atributos tal y como
  // los lee WebGL. Se conservan las costuras de la ilustración, los biseles
  // y el orden de los triángulos. La tabla temporal se descarta al subirlos.
  function indexGeometry(data) {
    const words = new Uint32Array(data.buffer);
    const count = data.length / 9;
    const slots = new Uint32Array(2 ** Math.ceil(Math.log2(count * 1.65)));
    const mask = slots.length - 1,
      order = new Uint32Array(count);
    let used = 0;
    for (let i = 0, base = 0; i < count; i++, base += 9) {
      let key = 0;
      for (let j = 0; j < 9; j++)
        key = Math.imul(key ^ words[base + j], 16777619);
      let at = (key ^ (key >>> 16)) & mask;
      while (slots[at]) {
        const offset = (slots[at] - 1) * 9;
        let n = 0;
        while (n < 9 && words[base + n] === words[offset + n]) n++;
        if (n === 9) break;
        at = (at + 1) & mask;
      }
      if (!slots[at]) {
        if (used !== i)
          for (let j = 0; j < 9; j++) words[used * 9 + j] = words[base + j];
        slots[at] = ++used;
      }
      order[i] = slots[at] - 1;
    }
    return {
      vertices: data.subarray(0, used * 9),
      // WebGL 2 reserva el índice máximo para el reinicio de primitivas.
      elements: used < 65536 ? new Uint16Array(order) : order,
    };
  }
  // Centro y semiejes en coordenadas de la pieza. Se calculan al tallar
  // la malla, una sola vez, a partir de los vértices que recibirá WebGL.
  function bounds(data) {
    let left = Infinity,
      bottom = Infinity,
      back = Infinity,
      right = -Infinity,
      top = -Infinity,
      front = -Infinity;
    for (let i = 0; i < data.length; i += 9) {
      const x = data[i],
        y = data[i + 1],
        z = data[i + 2];
      left = Math.min(x, left);
      right = Math.max(x, right);
      bottom = Math.min(y, bottom);
      top = Math.max(y, top);
      back = Math.min(z, back);
      front = Math.max(z, front);
    }
    return {
      x: (left + right) * 0.5,
      y: (bottom + top) * 0.5,
      z: (back + front) * 0.5,
      w: (right - left) * 0.5,
      h: (top - bottom) * 0.5,
      d: (front - back) * 0.5,
    };
  }
  function facets(make, sections) {
    const points = [];
    const vertex = (v, n, uv, part) =>
      points.push(v.x, v.y, v.z, n.x, n.y, n.z, uv.x, uv.y, part);
    function poly(vs, ns, uvs, part) {
      for (let i = 2; i < vs.length; i++)
        for (const j of [0, i - 1, i])
          vertex(vs[j], Array.isArray(ns) ? ns[j] : ns, uvs?.[j] || up, part);
    }
    poly.lean = lean;
    // Los índices conservan el orden del tallado. Una sola malla permite
    // dibujar de una vez los tramos consecutivos visibles en la cámara.
    poly.section = (bounds) =>
      sections.push({ bounds, first: points.length / 9 });
    make(poly);
    return new Float32Array(points);
  }
  function mesh(key, make) {
    if (models.has(key)) return models.get(key);
    const sections = [];
    if (make.indexed) make = make.indexed(lean, sections);
    // indexGeometry compacta en el propio búfer. Conservar la malla de
    // Blender intacta para el expositor y para restaurar el contexto GL.
    const packed = make.elements instanceof Uint16Array && make.vertices instanceof Float32Array;
    const imported = make instanceof Float32Array;
    const data = packed ? make.vertices : imported ? make : facets(make, sections);
    const count = packed ? make.elements.length : data.length / 9;
    const { vertices, elements } = packed ? make :
      roomView && key && count >= 180
        ? indexGeometry(imported ? data.slice() : data)
        : { vertices: data };
    const vao = gl.createVertexArray(),
      buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    let offset = 0;
    [3, 3, 2, 1].forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 36, offset);
      offset += size * 4;
    });
    const model = { vao, buffer, count, vertices: vertices.length / 9 };
    if (sections.length > 1) model.sections = sections;
    if (roomView && lean && count) model.bounds = bounds(vertices);
    if (elements) {
      model.index = gl.createBuffer();
      model.indexBytes = elements.BYTES_PER_ELEMENT;
      model.indexType =
        elements.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, model.index);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, elements, gl.STATIC_DRAW);
    }
    if (key) models.set(key, model);
    return model;
  }
  function skin(key, paint) {
    if (textures.has(key)) {
      const current = textures.get(key);
      textures.delete(key);
      textures.set(key, current);
      return current;
    }
    const texture = gl.createTexture(),
      art = paint();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR
    );
    gl.generateMipmap(gl.TEXTURE_2D);
    if (key) {
      if (!roomView && textures.size >= 16) {
        const first = textures.keys().next().value;
        gl.deleteTexture(textures.get(first));
        textures.delete(first);
      }
      textures.set(key, texture);
    }
    return texture;
  }
  // El mismo lienzo y el mismo contexto sirven para todos los puestos y los aumentos.
  function expose(
    model,
    texture,
    basis,
    eye,
    alloy,
    halfW,
    halfH,
    w,
    h,
    opening = -50,
    finish = '',
    keep = false
  ) {
    if (film.width < w) film.width = 2 ** Math.ceil(Math.log2(w));
    if (film.height < h) film.height = 2 ** Math.ceil(Math.log2(h));
    gl.viewport(0, 0, w, h);
    // Al reducir esta vista, drawImage interpola también los texeles limítrofes
    // del lienzo compartido. Borrar un margen evita restos del modelo anterior.
    gl.scissor(0, 0, w + 4, h + 4);
    gl.enable(gl.SCISSOR_TEST);
    if (!keep) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(model.vao);
    if (surfaces[finish]) {
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(
        gl.TEXTURE_2D,
        skin(surfaces[finish], () => surfaces[finish])
      );
      gl.activeTexture(gl.TEXTURE0);
    }
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniformMatrix3fv(u.basis, false, basis);
    gl.uniform3f(u.eye, eye.x, eye.y, eye.z);
    gl.uniform3f(
      u.across,
      Math.abs(eye.x) > 0.01 ? 0 : 1,
      Math.abs(eye.x) > 0.01 ? 1 : 0,
      0
    );
    gl.uniform3fv(u.alloy, alloy);
    gl.uniform2f(u.extent, halfW, halfH);
    gl.uniform1f(u.opening, opening ?? -50);
    gl.uniform1f(u.gem, finish === 'critical' ? 1 : 0);
    gl.uniform1f(u.ivory, finish === 'ivory' ? 1 : 0);
    if (model.index) gl.drawElements(gl.TRIANGLES, model.count, model.indexType, 0);
    else gl.drawArrays(gl.TRIANGLES, 0, model.count);
  }
  function canvasOf(w, h = w) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  function matrix(q) {
    return [vec(1, 0, 0), vec(0, 1, 0), up].flatMap((a) =>
      q.vmult(a).toArray()
    );
  }
  function dieMesh(sides) {
    return mesh('d' + sides, (poly) => {
      const shape = dieShapes.get(sides);
      const bevel = sides === 6 ? 0.138 : sides === 4 ? 0.1 : 0.102;
      const core = shape.vertices.map((p) => p.scale(1 - bevel));
      const cols = Math.ceil(Math.sqrt(sides));
      shape.skin ||= roundedHull(shape, sides);
      for (const { face, n, points } of shape.skin) {
        if (face < 0) {
          const centers = points.map((p) =>
            core.reduce((a, b) =>
              a.distanceSquared(p) < b.distanceSquared(p) ? a : b
            )
          );
          const normals = points.map((p, j) => unit(p.vsub(centers[j])));
          // La envolvente de colisión se conserva. Sobre ella se subdividen
          // los arcos y el casquete esférico, visibles al examinar el dado.
          const steps = (sides === 6 || sides === 4) && !lean ? 4 : 2;
          function arc(a, b, i, n = steps) {
            return unit(a.scale(1 - i / n).vadd(b.scale(i / n)));
          }
          const at = (i, n) => centers[i].vadd(n.scale(bevel));
          if (points.length === 4) {
            for (let j = 0; j < steps; j++) {
              const a = arc(normals[0], normals[3], j),
                b = arc(normals[0], normals[3], j + 1);
              poly(
                [at(0, a), at(1, a), at(1, b), at(0, b)],
                [a, a, b, b],
                null,
                1
              );
            }
          } else {
            for (let i = 0; i < steps; i++) {
              const spoke = arc(normals[1], normals[2], i),
                next = arc(normals[1], normals[2], i + 1);
              for (let j = 0; j < steps; j++) {
                const ring = [
                  arc(normals[0], spoke, j),
                  arc(normals[0], spoke, j + 1),
                  arc(normals[0], next, j + 1),
                ];
                if (j) ring.push(arc(normals[0], next, j));
                poly(
                  ring.map((n) => at(0, n)),
                  ring,
                  null,
                  1
                );
              }
            }
          }
        } else {
          const uv = faceUV(shape, face).map((p) => ({
            x: ((face % cols) + (p.x * 256 + 4) / 264) / cols,
            y:
              (Math.floor(face / cols) + (p.y * 256 + 4) / 264) /
              Math.ceil(sides / cols),
          }));
          if (sides === 6) {
            // Una concavidad por punto del troquel de hueso. El plano de
            // apoyo sigue siendo el del casco de colisión, fuera de los pozos.
            const value = shape.values[face],
              sites = pips[value];
            const u = points[3].vsub(points[2]),
              v = points[1].vsub(points[2]);
            const col = face % cols,
              row = Math.floor(face / cols);
            const R = value === 1 ? 28 / 256 : 19 / 256;
            function surfaceAt(x, y) {
              const p = points[2].vadd(u.scale(x)).vadd(v.scale(y));
              let normal = n;
              for (const [a, b] of sites) {
                const dx = (x - 0.5 - (a * 65) / 256) / R,
                  dy = (y - 0.5 - (b * 65) / 256) / R;
                const dr = dx * dx + dy * dy;
                if (dr >= 1) continue;
                const dip = 0.38 * R * (1 - dr) ** 2;
                p.vsub(n.scale(dip), p);
                normal = unit(
                  n
                    .vsub(u.scale(1.52 * dx * (1 - dr)))
                    .vsub(v.scale(1.52 * dy * (1 - dr)))
                );
              }
              return {
                p,
                normal,
                uv: {
                  x: (col + (x * 256 + 4) / 264) / cols,
                  y: (row + (y * 256 + 4) / 264) / 2,
                },
              };
            }
            // Una banda sólo donde el troquel de esta cara tiene puntos.
            // El marfil liso no necesita la retícula de otra cara.
            function cuts(k) {
              const cuts = [0, 1],
                count = lean ? 2 : 5;
              for (const step of new Set(sites.map((p) => p[k])))
                for (let i = -count; i <= count; i++)
                  cuts.push(0.5 + (step * 65) / 256 + (i * R) / count);
              return cuts.sort((a, b) => a - b);
            }
            const axis = cuts(0);
            let last;
            for (const y of cuts(1)) {
              const strip = axis.map((x) => surfaceAt(x, y));
              if (last)
                for (let k = 1; k < axis.length; k++) {
                  const quad = [last[k - 1], last[k], strip[k], strip[k - 1]];
                  poly(
                    quad.map((d) => d.p),
                    quad.map((d) => d.normal),
                    quad.map((d) => d.uv),
                    0
                  );
                }
              last = strip;
            }
          } else poly(points, n, uv, 0);
        }
      }
    });
  }
  function filigree(g, sides, face, finish, marks) {
    if (marks !== 'normal' || sides === 6) return;
    const shape = dieShapes.get(sides);
    const corners = faceUV(shape, face);
    const center = {
      x: 128,
      y: (256 * corners.reduce((sum, p) => sum + p.y, 0)) / corners.length,
    };
    const gem = finish === 'critical';
    const gold = g.createLinearGradient(36, 20, 159, 238);
    for (const [p, c] of [
      [0, '#b67a46'],
      [0.19, '#ffecbb'],
      [0.4, '#c69a55'],
      [0.66, '#ffe7a7'],
      [1, '#af7644'],
    ])
      gold.addColorStop(p, c);
    g.save();
    const shapeAt = (k) =>
      corners.map((p) => ({
        x: mix(center.x, 256 * p.x, k),
        y: mix(center.y, 256 * p.y, k),
      }));
    trace(g, shapeAt(0.992));
    g.clip();
    g.lineJoin = 'round';
    if (gem) {
      for (const [i, facet] of shape.garnetCuts[face].entries()) {
        g.save();
        g.scale(256, 256);
        g.fillStyle = ['#e58d6a49', '#35091586', '#ffb96a31', '#27040d6e'][
          i % 4
        ];
        g.fill(facet.path);
        g.restore();
      }
    }
    for (const [k, col, w] of [
      [0.961, '#120f0db5', 4],
      [0.954, gold, 1.55],
      [0.902, '#1b1209d4', 3.2],
      [0.88, gold, 1.79],
      [0.818, '#160d0ba1', 2.8],
      [0.816, gold, 1.24],
    ]) {
      trace(g, shapeAt(k));
      g.strokeStyle = col;
      g.lineWidth = w;
      g.stroke();
    }
    for (const p of corners) {
      g.save();
      g.translate(center.x, center.y);
      g.rotate(Math.atan2(256 * p.x - center.x, center.y - 256 * p.y));
      const length = Math.hypot(256 * p.x - center.x, 256 * p.y - center.y);
      g.translate(0, -length * 0.69);
      const scale = clamp(length / 156, 0.56, 1);
      g.scale(scale, scale);
      if (sides !== 4) {
        const bud = new Path2D(
          'M0 -15 Q2 -6 6 -1 Q2 3 0 11 Q-2 3 -6 -1 Q-2 -6 0 -15 Z M-6 -4 Q-14 -7 -12 7 Q-9 4 -6 -4 M6 -4 Q14 -7 12 7 Q9 4 6 -4'
        );
        g.lineWidth = 2;
        g.strokeStyle = '#211a13';
        g.stroke(bud);
        g.fillStyle = gold;
        g.fill(bud);
        floorDisc(g, 0, -1, 1.9, '#432a17');
      } else floorDisc(g, 0, -14, 2.4, gold);
      g.restore();
    }
    g.restore();
  }
  function atlas(sides, finish, marks) {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    try {
      return skin([sides, finish, marks].join('/'), () => {
        const cols = Math.ceil(Math.sqrt(sides));
        const edge = lean ? 144 : 264;
        const plate = canvasOf(cols * edge, Math.ceil(sides / cols) * edge),
          ink = plate.getContext('2d');
        ink.scale(edge / 264, edge / 264);
        for (let i = 0; i < sides; i++) {
          const x = (i % cols) * 264,
            y = Math.floor(i / cols) * 264;
          ink.save();
          ink.translate(x + 4, y + 4);
          const shape = dieShapes.get(sides);
          if (finish === 'critical') {
            shape.garnetCuts ??= [];
            shape.garnetCuts[i] ??= garnetCrown(shape, i);
            if (sides === 8 && surfaces.garnetFracture)
              ink.drawImage(surfaces.garnetFracture, 0, 0);
          }
          if (marks === 'presion') {
            ink.strokeStyle = '#c39e69';
            ink.lineWidth = 4;
            ink.strokeRect(11, 11, 234, 234);
            ink.strokeStyle = '#33291e';
            ink.lineWidth = 2;
            ink.strokeRect(17, 17, 222, 222);
            for (const a of [25, 231])
              for (const b of [25, 231]) floorDisc(ink, a, b, 3, '#e4c18c');
          } else if (sides === 6) {
            const value = shape.values[i];
            for (const [a, b] of pips[value])
              pip(
                ink,
                128 + a * 65,
                128 + b * 65,
                value === 1 ? 28 : 19,
                finish === 'critical'
              );
          } else {
            const points = faceUV(shape, i).map((p) => ({
              x: p.x * 256,
              y: p.y * 256,
            }));
            const cy = points.reduce((sum, p) => sum + p.y, 0) / points.length;
            filigree(ink, sides, i, finish, marks);
            faceNumerals(ink, sides, shape, i, marks, points, {
              x: 128,
              y: cy,
            });
          }
          ink.restore();
        }
        return plate;
      });
    } finally {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }
  }
  const stamps = new Map();
  function die(
    g,
    sides,
    q,
    size,
    cx,
    cy,
    finish,
    eye,
    marks = 'normal',
    above = null,
    preview = false
  ) {
    if (
      gl.isContextLost() ||
      !finishMetal[finish] ||
      !surfaces[finish] ||
      size <= 0
    )
      return false;
    const t = g.getTransform();
    const res = clamp(
      Math.ceil((size * Math.hypot(t.a, t.b) * 4) / 16) * 16,
      112,
      1152
    );
    const key = [
      sides,
      finish,
      marks,
      res,
      eye.x,
      eye.z,
      q.x,
      q.y,
      q.z,
      q.w,
      above,
    ].join('/');
    let pic = stamps.get(key);
    if (!pic) {
      const shape = dieMesh(sides),
        texture = atlas(sides, finish, marks);
      const metal = finishMetal[finish].map((c) => c / 255);
      expose(
        shape,
        texture,
        matrix(q),
        eye,
        metal,
        1.025,
        1.025,
        res,
        res,
        above,
        finish
      );
      if (!preview && res <= 384) {
        if (stamps.size >= 64) stamps.delete(stamps.keys().next().value);
        pic = canvasOf(res);
        pic
          .getContext('2d')
          .drawImage(film, 0, film.height - res, res, res, 0, 0, res, res);
        stamps.set(key, pic);
      }
    }
    const half = size * 1.025;
    g.drawImage(
      pic || film,
      0,
      pic ? 0 : film.height - res,
      res,
      res,
      cx - half,
      cy - half,
      half * 2,
      half * 2
    );
    return true;
  }

  // Cilindro acuñado. El retrato va detrás de la pestaña que lo sujeta.
  // El canto se tornea con dos gargantas y 96 estrías independientes.
  function bezel() {
    return mesh('torno', (poly) => {
      const profile = [
        [0.359, 0.134],
        [0.367, 0.146],
        [0.373, 0.148],
        [0.377, 0.143],
        [0.381, 0.143],
        [0.385, 0.155],
        [0.394, 0.157],
        [0.4, 0.152],
        [0.405, 0.158],
        [0.415, 0.157],
        [0.427, 0.144],
        [0.43, 0.13],
        [0.423, 0.119],
        [0.419, 0.115],
        [0.415, 0.105],
        [0.415, 0.042],
        [0.422, 0.038],
        [0.427, 0.024],
        [0.41, 0.007],
        [0.365, 0.006],
      ];
      const steps = lean ? 144 : 384;
      function at(j, k) {
        const [r, h] = profile[j],
          angle = (k * tau) / steps;
        const flute = j === 14 || j === 15 ? [0, 0.003, 0, -0.013][k % 4] : 0;
        return vec(
          (r + flute) * Math.cos(angle),
          (r + flute) * Math.sin(angle),
          h
        );
      }
      for (let j = 0; j < profile.length - 1; j++) {
        for (let i = 0; i < steps; i++) {
          const a = at(j, i),
            b = at(j + 1, i),
            c = at(j + 1, i + 1),
            d = at(j, i + 1);
          const n = unit(b.vsub(a).cross(d.vsub(a)));
          poly(
            [a, b, c, d],
            n,
            null,
            [2, 3, 7, 12, 15].includes(j) ? 4 : j === 14 ? 5 : 3
          );
        }
      }
    });
  }
  function faceRelief() {
    return mesh('ventana', (poly) => {
      const at = (a) => vec(0.364 * Math.cos(a), 0.364 * Math.sin(a), 0.139);
      for (let j = 0; j < 160; j++) {
        const p = [
          vec(0, 0, 0.139),
          at((tau * j) / 160),
          at((tau * (j + 1)) / 160),
        ];
        poly(
          p,
          up,
          p.map((v) => ({ x: 0.5 + v.x / 0.728, y: 0.5 + v.y / 0.728 })),
          2
        );
      }
    });
  }
  function coin(g, face, role, flash, portrait, marks, preview = null) {
    if (gl.isContextLost() || !portrait || flash) return false;
    const eye = preview?.eye || vec(0, view.lift, view.q);
    const sc =
      preview?.scale || view.tile * Math.hypot(face.a.z, face.b.z, face.up.z);
    const dims =
      preview?.basis ||
      [face.a, face.b, face.up].flatMap((a) => {
        const z = (a.z * view.tile) / sc;
        return [a.x / sc, (a.y / sc + z * eye.y) / eye.z, z];
      });
    const half = 0.63,
      span = sc * half,
      dpr = g.getTransform();
    const res = clamp(
      Math.ceil(span * Math.hypot(dpr.a, dpr.b) * 4),
      160,
      1152
    );
    const texture = skin(portrait, () => portrait);
    const alloy = role === 'hero' ? [0.88, 0.714, 0.465] : [0.79, 0.49, 0.39];
    const cast = cunosDeMesa.model(mesh, role, !preview, marks, preview?.cells, !!preview, portrait, preview?.piece);
    if (cast?.painting && marks & pawnMark.selected) alloy[2] = 1;
    const inner = cunosDeMesa.inset(cast, dims);
    gl.uniform2fv(u.gaze, parallax(dims, face.sostenida));
    const edge = cast?.canto ? skin(cast.canto, () => cast.canto) : texture;
    expose(cast?.rim || bezel(), edge, inner, eye, alloy, half, half, res, res);
    if (cast) {
      const ring = cunosDeMesa.twist(dims, preview?.ring);
      for (const piece of [cast.painting, cast.feet, cast.bands, cast.serpents, cast.seal, cast.clips, ...cast.jewels]) {
        if (!piece) continue;
        const mount = piece === cast.feet ? dims
          : piece === cast.bands || piece === cast.serpents ? ring : inner;
        expose(piece, texture, mount, eye, alloy, half, half, res, res, -50, '', true);
      }
      if (cast.plate) expose(cast.plate.mesh, cast.plate.texture(skin), inner, eye, alloy, half, half, res, res, -50, '', true);
      marks &= ~pawnMark.selected;
    } else {
      const front = faceRelief();
      gl.bindVertexArray(front.vao);
      gl.drawArrays(gl.TRIANGLES, 0, front.count);
    }
    g.drawImage(
      film,
      0,
      film.height - res,
      res,
      res,
      face.o.x - span,
      face.o.y - span,
      span * 2,
      span * 2
    );
    if (marks) {
      const print = (radius * 0.99 * 512) / 498;
      g.save();
      transformed(face, 0.159, g);
      g.drawImage(coinInlay(marks), -print, -print, print * 2, print * 2);
      g.restore();
    }
    return true;
  }
  function parallax(dims, sostenida) {
    if (!sostenida || reduced.matches) return [0, 0];
    const x = dims[2],
      y = dims[5],
      k = 0.015 / Math.hypot(0.19, x, y);
    return [x * k, y * k];
  }
  // El mapa ilustrado y sus zonas tienen su propia composición a escala de cámara.
  // Sólo se tallan las losas de piedra, utilizando la taracea ya dibujada por el Patio.
  function slabs(g, x, y, step) {
    const { cols, rows, q, lift } = view;
    if (gl.isContextLost() || cartografiaDirigida.ilustrado) return;
    const w = cols * step,
      h = rows * step * q;
    const scale = Math.min(1, 2304 / Math.max(w, h)),
      sw = Math.round(w * scale),
      sh = Math.round(h * scale);
    if (sw < 1 || sh < 1) return;
    const source = canvasOf(sw, sh),
      ink = source.getContext('2d');
    ink.drawImage(g.canvas, x, y, w, h, 0, 0, sw, sh);
    const tex = skin(null, () => source);
    const geometry = mesh(null, (poly) => {
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          function rim(inset, z) {
            const a = inset,
              b = 1 - inset,
              cut = 0.016;
            return [
              [a + cut, a],
              [b - cut, a],
              [b, a + cut],
              [b, b - cut],
              [b - cut, b],
              [a + cut, b],
              [a, b - cut],
              [a, a + cut],
            ].map(([u, v]) => vec(c + u - cols / 2, r + v - rows / 2, z));
          }
          function uv(pt) {
            return { x: 0.5 + pt.x / cols, y: 0.5 + pt.y / rows };
          }
          const top = rim(0.018, 0),
            base = rim(0.004, -0.016);
          poly(top, up, top.map(uv), 6);
          for (let k = 0; k < 8; k++) {
            const j = (k + 1) % 8;
            const points = [top[k], base[k], base[j], top[j]];
            const n = unit(base[k].vsub(top[k]).cross(top[j].vsub(top[k])));
            poly(points, n, points.map(uv), 7);
          }
        }
    });
    expose(
      geometry,
      tex,
      identity,
      vec(0, lift, q),
      [1, 1, 1],
      cols / 2,
      (rows * q) / 2,
      sw,
      sh
    );
    g.save();
    g.fillStyle = '#19201c';
    g.fillRect(x, y, w, h);
    g.drawImage(film, 0, film.height - sh, sw, sh, x, y, w, h);
    // Sombra de la pared interior donde la piedra toca el marco.
    const inset = step * 0.08;
    for (const [a, b, length, rot] of [
      [x, y, w, 0],
      [x, y + h, h, -Math.PI / 2],
    ]) {
      g.save();
      g.translate(a, b);
      g.rotate(rot);
      const occlusion = g.createLinearGradient(0, 0, 0, inset);
      occlusion.addColorStop(0, '#0e100f8c');
      occlusion.addColorStop(1, '#0e100f00');
      g.fillStyle = occlusion;
      g.fillRect(0, 0, length, inset);
      g.restore();
    }
    g.restore();
    gl.deleteBuffer(geometry.buffer);
    gl.deleteVertexArray(geometry.vao);
    gl.deleteTexture(tex);
  }
  const portableStudy = !roomView && perfilDeMesa() !== 'detalle';
  let chestDepth;
  function studyLight() {
    if (ritmoDelPatio.ahorro) return null;
    if (chestDepth === undefined) {
      const size = portableStudy ? 640 : 1024;
      const depth = gl.createTexture();
      const frame = gl.createFramebuffer();
      if (prepararMapaDeSombra(gl, depth, frame, size)) {
        chestDepth = { size, depth, frame };
      } else {
        gl.deleteTexture(depth);
        gl.deleteFramebuffer(frame);
        chestDepth = null;
      }
    }
    return chestDepth;
  }
  function coffer(g, q, eye, cx, cy, r, progress, lens) {
    if (gl.isContextLost() || !deskWalnut) return false;
    if (u.patinaActiva) gl.uniform1i(u.patinaActiva, mallaDeCofre.patina);
    const model = escenografiaVelada.arca,
      t = { skin, muestra: true };
    const stock = relieveDeZonas.paper('umbria', t);
    const tex = model.skin(t, stock || deskWalnut);
    const [body, lid, clasp] = model.articulated(mesh);
    // El expositor mueve su copia local con un centro de cámara común.
    const {
      origin,
      head,
      top,
      hasp,
      radius: sizeModel,
    } = model.pose(progress, q);
    // Acercar el plano de proyección conserva los poros a tamaño real.
    // Dibujar sólo la ventana visible acota el coste al ampliar con dos dedos.
    const zoom = lens?.zoom || 1;
    const dpr = Math.abs(g.getTransform().a);
    const rx =
      zoom > 1
        ? Math.min(r * (zoom + Math.abs(lens.x)), g.canvas.width / (2 * dpr))
        : r;
    const ry =
      zoom > 1
        ? Math.min(r * zoom + Math.abs(lens.y) * r, g.canvas.height / dpr - cy)
        : r;
    const k = sizeModel / (r * zoom);
    // expose redondea la reserva a la potencia de dos superior. Evitar el
    // salto a 2048 por lado al ampliar en teléfonos de alta densidad.
    const maxSide = portableStudy ? (ritmoDelPatio.ahorro ? 768 : 1024) : 1536;
    const width = clamp(Math.round(rx * dpr * 3), 256, maxSide);
    const height = clamp(Math.round(ry * dpr * 3), 256, maxSide);
    const dx = (lens?.x || 0) * r;
    const dy = (lens?.y || 0) * r;
    const shift = vec(dx * k, dy * eye.z * k, -dy * eye.y * k);
    const light = hasp && studyLight();
    function show(item, basis, offset, keep = false, cast = false) {
      gl.uniform3f(
        u.offset,
        offset.x + shift.x,
        offset.y + shift.y,
        offset.z + shift.z
      );
      expose(
        item,
        tex,
        matrix(basis),
        eye,
        [1, 1, 1],
        rx * k,
        ry * k,
        cast ? light.size : width,
        cast ? light.size : height,
        -50,
        '',
        keep
      );
    }
    function pass(cast) {
      show(body, q, origin, false, cast);
      show(lid, top, head, true, cast);
      if (hasp) show(clasp, hasp.basis, hasp.position, true, cast);
    }
    try {
      if (light) {
        // El mapa de la lámpara abarca el cofre completo incluso al acercar
        // la cámara. Ningún cambio de aumento altera la sombra de la aldaba.
        gl.uniform2f(u.sunSlope, 0.62, -0.32);
        gl.uniform3f(
          u.lightFrame,
          shift.x + shift.z * 0.62,
          shift.y - shift.z * 0.32,
          sizeModel * 1.24
        );
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, light.frame);
        gl.uniform1i(u.casting, 1);
        try {
          pass(true);
        } finally {
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, light.depth);
          gl.activeTexture(gl.TEXTURE0);
          gl.uniform1i(u.casting, 0);
        }
      }
      pass(false);
    } finally {
      if (light) gl.uniform3f(u.lightFrame, 0, 0, 0);
      gl.uniform3f(u.offset, 0, 0, 0);
    }
    g.drawImage(
      film,
      0,
      film.height - height,
      width,
      height,
      cx - rx,
      cy - ry,
      rx * 2,
      ry * 2
    );
    return !!stock;
  }
  // En el estudio se usa el mismo expositor que en Tallas. Cada pieza
  // conserva su escala, comparte profundidad y gira alrededor de su apoyo.
  function muestra(g, partes, { yaw, pitch, cx, cy, lado, mitad, centro = 0 }) {
    const res = Math.min(1480, Math.ceil(lado * Math.min(devicePixelRatio, 2)));
    const eye = vec(0, Math.cos(pitch), Math.sin(pitch));
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const basis = [c, s, 0, -s, c, 0, 0, 0, 1];
    gl.uniform3f(u.offset, 0, 0, -centro);
    try {
      partes.forEach(({ key, model, image, transform }, i) => {
        expose(mesh(key, model), skin(image, () => image), transform ? transform(basis) : basis,
          eye, [1, 1, 1], mitad, mitad, res, res, -50, '', i > 0);
      });
      g.drawImage(film, 0, film.height - res, res, res, cx - lado / 2, cy - lado / 2, lado, lado);
    } finally {
      gl.uniform3f(u.offset, 0, 0, 0);
    }
  }
  if (roomView)
    return crearCamaraGL({
      profile,
      lean,
      software,
      film,
      gl,
      program,
      u,
      identity,
      mesh,
      skin,
      models,
      textures,
      bezel,
      faceRelief,
      parallax,
      dieMesh,
      atlas,
      matrix,
    });
  return {
    die,
    coin,
    coffer,
    slabs,
    muestra,
    matrix,
    active: () => !gl.isContextLost(),
  };
}
