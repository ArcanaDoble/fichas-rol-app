// La mesa y Tallas comparten una sola malla. El modelo anterior sigue
// disponible durante la carga, sin conexión o con ?modelo=anterior.
const archivoDeCofreB1 = '/velada/cofre-tallado.bin';
const modeloDeTallas = new URLSearchParams(location.search).get('modelo');
const compararTalla = modeloDeTallas === 'tallado';
const compararCofre = modeloDeTallas === 'blender' || compararTalla;
const usarTallaB1 =
  modeloDeTallas !== 'blender' && modeloDeTallas !== 'anterior';
// Ensayo de material. Ambos acabados se dibujan con los mismos vértices,
// eje, textura de contacto, encuadre y luces. Sólo cambia el sombreado.
const compararAcabado =
  modeloDeTallas === 'blender' &&
  new URLSearchParams(location.search).get('acabado') === 'patina';
const patinaDelCofre = compararAcabado
  ? `
uniform bool patinaActiva;
vec3 patinaB1(vec3 n,vec3 L,vec3 ray,out float shine){
  vec3 H=normalize(ray+L);
  vec3 p=local;
  float span=max(length(dFdx(p)),length(dFdy(p)));
  float fine=1.-smoothstep(.0008,.0038,span);
  float pores=stoneNoise(p*vec3(140.,222.,179.))-.5;
  float spots=stoneNoise(p*vec3(33.,55.,43.)+.65*pores);
  float grit=(stoneNoise(785.*p)-.5)*fine;
  float freckle=(grain(floor((p.xy+p.z*vec2(.73,-.63))*825.))-.5)*fine;
  float light=clamp(dot(n,L),0.,1.);
  float edge=pow(1.-clamp(dot(n,ray),0.,1.),3.);
  vec3 env=studio(reflect(-ray,n));
  float spec=max(dot(n,H),0.);
  if(kind==91||kind==97||kind==96){
    // La veta y el polvo se mueven en el espacio de la madera. La cara
    // superior usa el despliegue de la bóveda y el fondo una tabla plana.
    bool inside=kind==96;
    vec2 coord=uv;
    if(inside){
      // Reutilizar sólo la parte entre los aros. Las sombras de contacto
      // de la fachada no corresponden al piso ni a la trasera.
      bool horizontal=p.z>.167||p.z<.03;
      float u=(!horizontal&&abs(p.x)>.219)?p.y:p.x;
      coord=vec2(.33,.655)+vec2(u*.632,.621*(horizontal?p.y:p.z-.089));
    }else if(kind==97)coord=vec2(.216,.817)+uv*vec2(.196,.133);
    vec3 fib=texture(skin,coord,-.34).rgb;
    float v=dot(fib,vec3(.29,.57,.14));
    float organic=stoneNoise(vec3(coord*vec2(31.,282.)+pores*.46,3.8));
    float lines=stoneNoise(vec3(coord*vec2(72.,793.)+organic*.82,5.));
    float split=(1.-smoothstep(.12,.28,lines))*(1.-smoothstep(.0012,.004,span));
    float height=(v-.32)*.00094+(organic-.5)*.00034+
            ((lines-.5)*.00018-split*.00022)*fine+grit*.00009;
    vec3 a=cross(dFdy(world),n),b=cross(n,dFdx(world));
    float det=dot(dFdx(world),a);
    vec3 grad=(a*dFdx(height)+b*dFdy(height))*sign(det)/max(abs(det),.00000008);
    vec3 face=normalize(n-clamp(grad,vec3(-.25),vec3(.25)));
    float direct=max(0.,dot(face,L));
    vec3 timber=mix(fib,vec3(1.,.71,.56)*v,.28);
    float wear=smoothstep(.35,.76,spots+pores*.2);
    float tone=.697+.159*wear+.19*(organic-.5)+.221*(lines-.5)*fine+
               .199*pores+.195*grit+.087*freckle-.21*split;
    vec3 wood=(timber*vec3(.95,.921,.92)+vec3(.022,.007,.009))*tone;
    wood*=.673+.526*direct;
    float burnish=(.44+.51*wear)*smoothstep(.02,.27,v);
    wood+=vec3(.25,.171,.098)*burnish*(.29*pow(max(0.,dot(face,H)),34.)+.24*edge);
    wood+=vec3(.09,.065,.044)*(.8*grit+.33*freckle+.35*pores)*burnish;
    if(inside){
      float hem=min(.223-abs(p.x),.126-abs(p.y));
      float rim=smoothstep(.0,.033,hem);
      wood*=.61+.28*rim+.21*smoothstep(.026,.15,p.z);
    }
    shine=.061;
    return max(wood,vec3(.008,.005,.006));
  }
  if(kind==95){shine=.016;return vec3(.032,.015,.009)*(.63+.3*light+.21*pores);}
  // La incisión es oscura, la zona alta roza el metal. Los remaches
  // laterales, la cerradura y el asa reflejan sólo en el borde bruñido.
  bool alloy=kind==94||kind==98;
  bool iron=kind==92;
  bool scroll=alloy && p.z>.181 && abs(p.y)<.152 && abs(p.x)<.227;
  float oxide=smoothstep(.28,.79,spots+.43*pores+.31*grit);
  float wear=smoothstep(.23,.76,.92-spots+.32*grit);
  vec3 tint=scroll?vec3(.86,.56,.27):vec3(.97,.94,.87);
  vec3 pigment=scroll?(kind==94?vec3(.56,.351,.175):vec3(.379,.211,.098)):
      iron?vec3(.078,.067,.063):alloy?vec3(.341,.315,.274):vec3(.348,.335,.318);
  vec3 stain=scroll?vec3(.115,.046,.023):iron?vec3(.132,.082,.057):vec3(.145,.118,.089);
  vec3 body=mix(pigment,stain,oxide*(iron?.74:scroll?.55:.31));
  body*=.53+.575*light+.27*pores+.29*grit+.15*freckle;
  // El canto de la bocallave y el pliegue de las asas captan luz de roce.
  if(alloy&&!scroll)body+=vec3(.105,.092,.073)*(.54+edge)*wear;
  if(scroll)body+=tint*.093*(wear+.31)*light;
  float glint=pow(spec,36.+22.*wear);
  float strength=scroll?.18:iron?.128:.44;
  body+=tint*strength*(env*(.63+.62*edge+.41*pores)+glint*.81)*(.51+.65*wear);
  shine=scroll?.16:iron?.18:.39;
  return max(body,vec3(.009));
}
`
  : '';
// La bóveda de Blender se desplaza para el render de estudio. En la mesa
// reconstruimos la normal con la talla del canal alfa y la fibra del
// pigmento. El tinte y los poros se mueven en el espacio de cada pieza.
const relieveDelCofre = usarTallaB1
  ? `
float luzDelTaller(float light) {
  if(hall||lightFrame.z<=0.)return 1.;
  vec2 spot=.5+.5*(world.xy+world.z*sunSlope-lightFrame.xy)/lightFrame.z;
  float texel=1./float(textureSize(shadows,0).x);
  float pitch=2.*texel*lightFrame.z;
  float bias=.00026+pitch*(.24+2.35*(1.-light));
  float z=.5-(world.z+bias)/32.;
  vec2 s=texel*vec2(.91,.42), t=vec2(s.y,-s.x);
  float value=texture(shadows,vec3(spot,z))*2.;
  value+=texture(shadows,vec3(spot+s,z))+texture(shadows,vec3(spot-s,z));
  value+=texture(shadows,vec3(spot+t,z))+texture(shadows,vec3(spot-t,z));
  return value/6.;
}
vec3 cofreB1(vec3 n,vec3 L,vec3 ray,out float shine){
  vec3 p=local;
  if(!hall&&lightFrame.z>0.)L=normalize(vec3(-sunSlope,1.));
  vec3 H=normalize(ray+L);
  vec3 dx=dFdx(world),dy=dFdy(world);
  float span=max(length(dFdx(p)),length(dFdy(p)));
  float detail=1.-smoothstep(.0007,.0038,span);
  float light=max(dot(n,L),0.);
  float visible=luzDelTaller(light);
  float grazing=pow(1.-clamp(dot(n,ray),0.,1.),3.);
  float freckles=(grain(floor((p.xy+p.z*vec2(.73,-.63))*1120.))-.5)*detail;
  if(kind<=105) {
    vec4 printAt=texture(skin,uv,-.32);
    vec3 fib=printAt.rgb;
    float h=(printAt.a*255.-36.)/216.;
    float depth=((h-.47)*.0041+fib.r*.00037)*length(basis[0]);
    vec3 a=cross(dy,n),b=cross(n,dx);
    float det=dot(dx,a);
    vec3 grad=(a*dFdx(depth)+b*dFdy(depth))*sign(det)/max(abs(det),.000000008);
    vec3 face=normalize(n-clamp(grad,vec3(-.84),vec3(.84)));
    float direct=max(0.,dot(face,L));
    float wear=smoothstep(.22,.74,h);
    float dotH=max(0.,dot(face,H));
    float sheen=pow(dotH,39.);
    float stain=stoneNoise(p*vec3(57.,39.,97.))-.5;
    float dust=stoneNoise(p*vec3(310.,417.,324.))-.5;
    float drag=1.+.037*freckles+.11*stain+.074*dust*detail;
    float edge=abs(abs(p.x)-.1494);
    float lip=min(edge-.0188,abs(abs(p.x)-.235)-.009);
    bool crown=kind==101&&uv.y<.665;
    bool box=kind==102||kind==103;
    bool inner=kind==105||(kind==101&&!crown)||
      (box&&abs(p.x)<.230&&abs(p.y)<.111&&p.z<.15);
    vec3 scale=kind==104?vec3(.738,.82,.79):kind==105?vec3(1.09,1.35,1.33):
               kind==102?vec3(.95,1.09,1.06):vec3(1.);
    float ao=1.;
    if(inner){
      float rim=min(.231-abs(p.x),.112-abs(p.y));
      ao=.386+.27*smoothstep(-.003,.027,rim)+.357*smoothstep(.02,.158,p.z);
    }else if(box){
      float fromBand=abs(p.y)>.12&&kind==102?lip:.05;
      float contact=min(min(p.z-.022,abs(.15-p.z)),fromBand);
      ao=.56+.44*smoothstep(-.002,.013,contact);
      if(kind==102&&p.y>.12){
        float lock=length(vec2(p.x,p.z-.111)*vec2(24.,21.));
        ao*=.52+.48*smoothstep(.77,1.36,lock);
      }
    }else if(crown){
      ao=.72+.28*smoothstep(.162,.183,p.z);
    }
    vec3 wood=fib*scale*drag*(.62+.53*direct*visible+.064*max(0.,n.z));
    wood+=vec3(.105,.081,.065)*(.28+.61*wear)*(.4*sheen*visible+.27*grazing);
    shine=.069;
    return max(vec3(.008,.005,.004),wood*ao);
  }
  if(kind==109){shine=.014;return vec3(.031,.017,.012)*(.59+.39*light);}
  // Hierro pavonado bajo los flejes y plata mate sobre los pliegues.
  float cloud=stoneNoise(p*64.);
  float pore=stoneNoise(p*251.)-.5;
  float salt=(stoneNoise(964.*p)-.5)*detail;
  float oxide=smoothstep(.25,.68,1.-cloud+.36*pore+.22*salt);
  float scratch=smoothstep(.32,.68,cloud+.3*salt);
  bool dark=kind==106;
  bool silver=kind==108;
  vec3 metal=dark?vec3(.086,.076,.073):silver?vec3(.458,.435,.409):vec3(.294,.278,.264);
  vec3 stain=dark?vec3(.128,.08,.063):vec3(.19,.132,.089);
  metal=mix(metal,stain,oxide*(dark?.61:.38));
  float polish=pow(max(0.,dot(n,H)),31.+23.*scratch);
  vec3 sky=studio(reflect(-ray,n));
  float k=dark?.117:silver?.56:.397;
  vec3 glint=(sky*(.56+.64*grazing+.32*pore)+.76*polish)*(.56+.61*scratch);
  vec3 body=metal*(.534+.582*light*visible+.28*pore+.36*salt+.21*freckles);
  shine=dark?.133:.38;
  return max(vec3(.013),body+vec3(1.,.972,.915)*k*glint*(.48+.52*visible));
}
`
  : '';
const acabadoDeArqueta = `
${patinaDelCofre}
${relieveDelCofre}
vec3 noble(vec3 n,vec3 L,vec3 ray,out float shine){
  ${usarTallaB1 ? 'if(kind>=101)return cofreB1(n,L,ray,shine);' : ''}
  ${compararAcabado ? 'if(kind>=91&&patinaActiva)return patinaB1(n,L,ray,shine);' : ''}
  vec3 H=normalize(ray+L);
  float lit=max(0.,dot(n,L));
  float nearEdge=pow(1.-clamp(dot(n,ray),0.,1.),3.);
  vec3 reflection=studio(reflect(-ray,n));
  float pore=stoneNoise(local*vec3(139.,207.,194.))-.5;
  float bloom=stoneNoise(local*vec3(17.,21.,49.));
  float gloss=max(0.,dot(n,H));
  shine=.23;
  ${
    modeloDeTallas === 'blender'
      ? `
  // Materiales exclusivos de la prueba. El nogal trae el pigmento con
  // oclusión de contacto de Cycles. El reflejo se mueve con el ojo.
  if(kind>=91){
    vec3 studioLight=reflection;
    float angle=pow(max(0.,1.-abs(dot(n,ray))),3.);
    float polish=pow(gloss,32.);
    float sky=clamp(.5+.5*n.z,0.,1.);
    float dust=stoneNoise(local*vec3(1400.,1333.,1288.))-.5;
    float patina=stoneNoise(local*vec3(46.,49.,37.));
    float fill=.50+.14*sky+.52*lit;
    if(kind==91||kind==97){
      vec3 grain=kind==91?texture(skin,uv,-.25).rgb:
        texture(skin,vec2(.216,.817)+uv*vec2(.196,.133)).rgb*.88;
      float glossMask=clamp(2.4*grain.r,.13,1.);
      vec3 wood=grain*vec3(1.13,1.09,1.06)*(.712+.403*lit+.083*bloom+.029*dust);
      shine=.17;
      return wood+(studioLight*(.139+.16*angle)+vec3(.162,.143,.121)*pow(gloss,15.))*glossMask;
    }
    if(kind==95){shine=.018;return vec3(.047,.021,.012)*(.65+.4*lit+.27*pore);}
    if(kind==96){
      float cavity=smoothstep(.02,.175,local.z);
      float fleece=.62+.24*patina+.15*bloom+.11*dust+.27*lit;
      float rim=1.-smoothstep(.0,.017,min(.223-abs(local.x),.126-abs(local.y)));
      shine=.076;
      return vec3(.39,.066,.080)*fleece*(.53+.47*cavity)*(1.-.24*rim)
          +vec3(.11,.022,.021)*angle;
    }
    bool alloy=kind==94||kind==98;
    bool black=kind==92;
    float d=.86+.18*patina+.14*pore+.078*dust;
    vec3 tint=alloy?vec3(1.,.75,.39):vec3(.97,.965,.923);
    vec3 pigment=kind==94?vec3(.53,.323,.119):kind==98?vec3(.36,.185,.067):
                 black?vec3(.105,.092,.084):vec3(.311,.297,.275);
    float intensity=black?.21:alloy?.57:.59;
    shine=.37;
    return pigment*fill*d+tint*(studioLight*(.64+.26*angle)+.78*polish)*intensity*d;
  }
  `
      : ''
  }
  if(kind==80||kind==81){
    // Fibra, altura de la talla y reservas de latón. Los cortes de gubia
    // recogen luz distinta al girar y la veta continúa por debajo.
    vec2 grainUv=1.-abs(fract(.5*(uv+vec2(.035*bloom,.017*pore)))*2.-1.);
    vec3 fib=texture(skin,.014+grainUv*vec2(.92,.463),-.30).rgb;
    float v=dot(fib,vec3(.29,.57,.14));
    float warm=.70+.245*bloom+.125*pore;
    vec3 wood=(vec3(.060,.029,.019)+mix(fib,v*vec3(1.,.75,.65),.57)*vec3(.806,.77,.71))*warm;
    if(kind==80){
      vec2 q=vec2(uv.x,.5+.5*uv.y);
      vec3 cut=texture(skin,q,-.42).rgb;
      float radius=clamp(.0016+length(fwidth(q))*.26,.0017,.005);
      vec2 d=vec2(radius,0.);
      vec2 bevel=vec2(
        texture(skin,q-d.xy).r-texture(skin,q+d.xy).r,
        texture(skin,q-d.yx).r-texture(skin,q+d.yx).r);
      vec3 along=normalize(basis[0]);
      vec3 roundLid=normalize(cross(n,along));
      vec3 face=normalize(n+along*bevel.x*.92+roundLid*bevel.y*1.1);
      float light=max(0.,dot(face,L));
      float sheen=pow(max(0.,dot(face,H)),34.);
      float edging=smoothstep(.15,.83,cut.g);
      float worn=smoothstep(.1,.8,cut.b);
      vec3 gold=vec3(.64,.437,.222)*(.83+.29*bloom+.19*pore);
      vec3 body=mix(wood,wood*vec3(1.16,1.09,.98),worn);
      body=mix(body,gold,edging*.46);
      body*=clamp(.099+1.69*cut.r,.08,1.27)*(.47+.80*light);
      body+=vec3(.72,.49,.25)*(.095*sheen+.138*nearEdge)*clamp(cut.r+.55*edging,.0,1.);
      return body;
    }
    return wood*(.64+.57*lit)+vec3(.18,.132,.096)*(.34*nearEdge+.45*pow(gloss,27.));
  }
  if(kind==85){shine=.045;return vec3(.024,.019,.016)*(.82+.55*lit+.35*pore);}
  if(kind==86||kind==87){
    // La pared sombreada del fondo y la bóveda no comparten normales.
    // El dibujo gofrado sigue el arco interior, incluso en vista rasante.
    shine=.085;
    float nap=stoneNoise(local*vec3(437.,437.,357.));
    float seam=min(.223-abs(local.x),.126-abs(local.y));
    float hem=1.-smoothstep(.003,.023,seam);
    float ambient=.39+.56*smoothstep(.018,.178,local.z);
    vec3 velvet=vec3(.292,.071,.061)*(.56+.48*lit+.39*nap+.22*bloom)+vec3(.099,.054,.032)*nearEdge;
    if(kind==87){
      vec2 q=vec2(.5+local.x/.441,.75+.485*(uv.y-.5));
      vec3 seal=texture(skin,clamp(q,vec2(.002,.505),vec2(.998,.995))).rgb;
      float pressure=clamp(.24+1.48*seal.r,.29,1.14);
      float rib=min(.204-abs(local.x),.101-abs(local.y));
      float rim=1.-smoothstep(.001,.0026+min(.004,.5*fwidth(rib)),abs(rib));
      float cavity=smoothstep(.163,.264,local.z);
      float ao=.98-.31*cavity-.24*hem;
      vec3 thread=vec3(.271,.155,.066)*(.69+.26*nap+.29*lit);
      return (velvet*pressure+thread*(seal.g+.76*rim))*ao;
    }
    float piping=max(0.,1.-abs(seam-.009)*640.)*step(.6,n.z);
    float well=ambient+.29*smoothstep(.0,.091,seam);
    return velvet*(well-.117*hem)+vec3(.157,.081,.031)*piping;
  }
  bool brass=kind==84;
  bool polish=kind==83;
  float oxidation=smoothstep(.36,.86,bloom+pore*.29);
  vec3 iron=polish?vec3(.289,.281,.252):vec3(.086,.082,.08);
  vec3 metal=brass?vec3(.493,.323,.152):iron;
  metal=mix(metal,brass?vec3(.225,.135,.054):vec3(.153,.093,.063),oxidation*(polish?.26:.56));
  metal*=.47+.63*lit+.29*pore;
  float glint=pow(gloss,polish?41.:24.);
  float strength=polish?.36:brass?.4:.16;
  vec3 tint=brass?vec3(1.,.72,.34):vec3(.944,.98,1.);
  metal+=tint*strength*(reflection*(.69+.66*nearEdge+.38*pore)+glint*.92);
  shine=polish?.62:.39;
  return metal;
}
`;

// Ambos ensayos usan la pose cerrada como origen. La segunda exportación
// contiene además el eje de la aldaba y las dos amplitudes en radianes.
// La elección es visual y local a esta pestaña. No se guarda en la sala.
const mallaDeCofre = (() => {
  if (!usarTallaB1 && !compararCofre) return null;
  let parts = null,
    pending = null,
    failed = false,
    selected = true;
  const gestures = [];
  async function unpack(buffer) {
    const data = new DataView(buffer);
    const header = usarTallaB1 ? 44 : 8;
    if (buffer.byteLength < header)
      throw Error('Falta la cabecera de la malla');
    const box = data.getUint32(0, true),
      lid = data.getUint32(4, true);
    const hasp = usarTallaB1 ? data.getUint32(8, true) : 0;
    // Las mallas comparten una única imagen. Un solo fichero impide que
    // una recarga mezcle coordenadas y vetas de exportaciones distintas.
    const end = header + (box + lid + hasp) * 14;
    if (
      !box ||
      !lid ||
      box % 3 ||
      lid % 3 ||
      (usarTallaB1 && (!hasp || hasp % 3)) ||
      end + 12 > buffer.byteLength ||
      data.getUint32(end) !== 0x52494646 ||
      data.getUint32(end + 8) !== 0x57454250
    )
      throw Error('Malla de cofre incompleta');
    let at = header;
    function read(count) {
      const vertices = new Float32Array(count * 9);
      for (let i = 0; i < vertices.length; i += 9, at += 14) {
        const material = data.getUint8(at + 9);
        if (
          usarTallaB1
            ? material < 101 || material > 109
            : material < 91 || material > 98
        )
          throw Error('Material de cofre desconocido');
        vertices[i] = data.getInt16(at, true) / 60000;
        vertices[i + 1] = data.getInt16(at + 2, true) / 60000;
        vertices[i + 2] = data.getInt16(at + 4, true) / 60000;
        vertices[i + 3] = data.getInt8(at + 6) / 127;
        vertices[i + 4] = data.getInt8(at + 7) / 127;
        vertices[i + 5] = data.getInt8(at + 8) / 127;
        vertices[i + 6] = data.getUint16(at + 10, true) / 65535;
        vertices[i + 7] = data.getUint16(at + 12, true) / 65535;
        vertices[i + 8] = material;
      }
      return vertices;
    }
    const pieces = { box: read(box), lid: read(lid) };
    if (hasp) {
      const joints = Array.from({ length: 8 }, (_, i) =>
        data.getFloat32(12 + i * 4, true)
      );
      if (!joints.every(Number.isFinite))
        throw Error('Ejes de cofre inválidos');
      pieces.hasp = read(hasp);
      pieces.hinge = vec(...joints.slice(0, 3));
      pieces.pin = vec(...joints.slice(3, 6));
      pieces.sweep = joints[6];
      pieces.lift = joints[7];
    }
    const blob = new Blob([new Uint8Array(buffer, end)], {
      type: 'image/webp',
    });
    if (hasp && typeof createImageBitmap === 'function') {
      // El alfa mide la talla, no es transparencia. Evitar el redondeo
      // de los colores oscuros al pasar por un lienzo premultiplicado.
      const profile = perfilDeMesa();
      const side =
        profile === 'ahorro' ? 1024 : profile === 'fluido' ? 1536 : 2048;
      const image = await createImageBitmap(blob, {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
        ...(side < 2048 && {
          resizeWidth: side,
          resizeHeight: side,
          resizeQuality: 'high',
        }),
      });
      return { ...pieces, image };
    }
    const image = new Image();
    image.src = URL.createObjectURL(blob);
    try {
      await image.decode();
      return { ...pieces, image };
    } finally {
      URL.revokeObjectURL(image.src);
    }
  }
  async function load(reload = false) {
    const file = usarTallaB1 ? archivoDeCofreB1 : '/velada/cofre-b1.bin';
    if (!file) throw Error('Falta el cofre B1');
    const response = await fetch(file, {
      cache: compararCofre ? 'no-store' : reload ? 'reload' : 'default',
      signal: AbortSignal.timeout?.(20000),
    });
    if (!response.ok) throw Error('No se pudo cargar el cofre de Blender');
    const next = await unpack(await response.arrayBuffer());
    // Un mismo porcentaje da ángulos distintos con y sin aldaba. Si el
    // modelo llega durante un gesto, conservar la pieza que se está moviendo
    // hasta que repose. La descarga y la decodificación ya han terminado.
    while (gestures.some((inUse) => inUse()))
      await new Promise((resume) => requestAnimationFrame(resume));
    parts = next;
    visualDirty = true;
  }
  return {
    get current() {
      return selected || compararAcabado ? parts : null;
    },
    get patina() {
      return compararAcabado && selected;
    },
    load,
    deferWhile(inUse) {
      gestures.push(inUse);
    },
    // Solo se llama al dibujar un cofre visible o al entrar en su expositor.
    // Una petición sirve para todas las piezas y para los dos contextos GL.
    // Si falla, reabrir el expositor concede otro intento, nunca cada frame.
    ensure(retry = false) {
      if (compararCofre || parts || (failed && !retry)) return;
      if (!pending) {
        const reload = failed;
        failed = false;
        pending = load(reload)
          .catch(() => {
            failed = true;
          })
          .finally(() => {
            pending = null;
          });
      }
      return pending;
    },
    toggle() {
      selected = !selected;
      visualDirty = true;
    },
  };
})();

// El B1 reparte su tiempo entre la aldaba y la tapa, cada una con su
// aceleración. Los otros cofres sólo tienen un giro de bisagra.
const soltarAldaba = 0.134;
// Al volver a pulsar en mitad del gesto sólo se recorre el tramo pendiente.
// El visor pasa por la misma curva en pasos de una fracción del total.
const tiempoDeCofre = (tramo = 1) =>
  mallaDeCofre?.current?.hasp ? Math.max(1, 748 * tramo) : 416;
const aperturaDeCofre = (t) => (mallaDeCofre?.current?.hasp ? t : ease(t));

function tallerDeArqueta({ plate, relief }) {
  const { box, orb, tube } = volumen;
  const w = 0.249,
    ry = 0.152,
    rz = 0.094,
    z0 = 0.181;
  const pivot = vec(0, -ry - 0.005, z0 + 0.001);
  const sweep = 1.77;
  const clasp = vec(0, ry + 0.019, z0 - 0.004);
  const axis = vec(1, 0, 0);
  // El modelo de B1 lleva una aldaba con su propio eje, hijo de la tapa.
  // El tiempo y el barrido coinciden con taller.giros de Blender.
  function mechanism(progress) {
    const parts = mallaDeCofre?.current;
    if (!parts?.hasp)
      return { pivot, angle: progress * sweep, phase: progress };
    function ramp(a, b) {
      const t = clamp((progress - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    }
    const phase = ramp(soltarAldaba, 1);
    return {
      pivot: parts.hinge,
      phase,
      angle: parts.sweep * phase,
      pin: parts.pin,
      lift: parts.lift * ramp(0, 0.185) * (1 - ramp(0.185, 0.67)),
    };
  }
  // En Tallas la pose llega como cuaternión. Sobre una loseta la base ya
  // tiene escala y giro. En ambos casos el punto fijo de la unión es el mismo.
  function around(origin, parent, fixed, angle) {
    const room = typeof parent.vmult !== 'function';
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const basis = room
      ? volumen.compose(parent, [1, 0, 0, 0, c, s, 0, -s, c])
      : parent.mult(new C.Quaternion().setFromAxisAngle(axis, angle));
    const at = (m) => (room ? volumen.matrix(fixed, m) : m.vmult(fixed));
    return { position: origin.vadd(at(parent)).vsub(at(basis)), basis };
  }
  function fold(origin, base, joint) {
    const { position: head, basis: top } = around(
      origin,
      base,
      joint.pivot,
      joint.angle
    );
    const hasp = joint.pin && around(head, top, joint.pin, joint.lift);
    return { head, top, hasp };
  }
  function pose(progress, q) {
    const joint = mechanism(progress);
    const center = joint.pin
      ? vec(
          0,
          -0.073 * joint.phase,
          0.14 + 0.081 * Math.sin((joint.phase * Math.PI) / 2)
        )
      : vec(0, -0.045 * progress, 0.137 + 0.102 * progress);
    const origin = q.vmult(center).negate();
    const { head, top, hasp } = fold(origin, q, joint);
    const radius = joint.pin
      ? 0.341 + 0.082 * Math.sin((joint.phase * Math.PI) / 2)
      : 0.347 + 0.096 * progress;
    // Agarrar justo por el bulón da un arco continuo al tirar del cierre.
    const lock = top.vmult(joint.pin || clasp).vadd(head);
    // El agarre abarca la lengüeta móvil hasta su punta. Cuando descansa
    // se prolonga hasta la boca de la llave, que pertenece a la caja.
    const tip =
      hasp &&
      hasp.basis.vmult(joint.pin.vadd(vec(0, 0, -0.048))).vadd(hasp.position);
    const keyhole =
      hasp && joint.phase < 0.002
        ? q.vmult(vec(0, 0.132, 0.099)).vadd(origin)
        : null;
    return { origin, head, top, hasp, radius, lock, tip, keyhole };
  }
  const sides = [-1, 1];
  const hoop = 0.153,
    end = 0.237;
  const straps = [
    [hoop, 0.022],
    [end, 0.01],
  ];
  const wood = 81,
    iron = 82,
    edge = 83,
    brass = 84,
    shadow = 85;
  const grain = (p) => ({
    x: 0.5 + 1.62 * p.x + 0.47 * p.y,
    y: 0.53 + 0.91 * p.y - 2.7 * p.z,
  });
  function skin(t, stock) {
    mallaDeCofre?.ensure();
    const model = mallaDeCofre?.current;
    if (model) return t.skin('cofre-b1/patina', () => model.image);
    return t.skin(
      stock === deskWalnut ? 'arqueta/prueba' : 'arqueta/nogal',
      () => {
        const c = document.createElement('canvas'),
          s = t.economico ? 512 : t.muestra ? 1536 : 1024;
        c.width = c.height = s;
        const g = c.getContext('2d');
        g.drawImage(stock, 0, 0, s, s);
        g.translate(s * 0.5, s * 0.75);
        g.scale(s / 1024, s / 1024);
        g.beginPath();
        g.rect(-512, -256, 1024, 512);
        g.clip();
        g.fillStyle = '#830620';
        g.fillRect(-512, -256, 1024, 512);
        g.lineJoin = 'round';
        g.lineCap = 'round';
        const stroke = (p, r, color) => {
          g.lineWidth = r;
          g.strokeStyle = color;
          g.stroke(p);
        };
        function cut(d, r = 6, inlay = false) {
          const p = new Path2D(d);
          stroke(p, r + 10, '#460514');
          stroke(p, r + 5, '#16060e');
          stroke(p, r, inlay ? '#a7c0ba' : '#a92461');
          if (r >= 5) stroke(p, r * 0.31, inlay ? '#bef8a7' : '#ba426c');
        }
        function eye(x, y, r, tilt) {
          const p = new Path2D();
          p.ellipse(x, y, r, r * 0.75, tilt, 0, tau);
          g.fillStyle = '#9f9786';
          g.fill(p);
          stroke(p, 5.2, '#160213');
        }
        // Las molduras reúnen los cuatro pájaros en el losange. Cada cinta
        // se sumerge debajo de la contigua antes de volver a la superficie.
        cut('M0 -216 L253 -107 L253 107 L0 216 L-253 107 L-253 -107 Z', 7);
        cut('M0 -235 L268 -122 L268 122 L0 235 L-268 122 L-268 -122 Z', 5);
        cut('M0 -34 L48 0 L0 34 L-48 0 Z', 7, true);
        eye(0, 0, 8, 0);
        for (const sx of sides)
          for (const sy of sides) {
            g.save();
            g.scale(sx, sy);
            cut(
              'M9 33 L40 55 L12 84 L51 117 C67 142 47 172 14 178 L23 157 Q33 136 9 115',
              9,
              true
            );
            cut('M251 153 L88 232 L185 222 L264 185', 5);
            cut(
              'M17 79 Q49 87 81 118 Q121 152 156 112 C187 78 231 127 238 76 L216 85 C196 87 206 57 178 55 Q156 53 130 72',
              7
            );
            cut(
              'M39 0 Q104 27 184 70 Q205 81 212 65 L232 25 Q242 13 249 28',
              10,
              true
            );
            cut(
              'M46 0 L73 0 Q126 27 159 14 L193 3 L173 24 L216 6 Q239 0 249 8',
              4
            );
            cut('M87 52 C72 77 91 91 123 99 L161 103', 4);
            eye(90, 78, 14, 0.62);
            eye(136, 114, 10, 0.4);
            eye(220, 90, 8, -0.4);
            cut('M364 194 L364 23 M370 227 L370 0', 4);
            cut(
              'M388 203 Q385 175 401 161 C476 152 430 92 456 72 Q413 99 391 54 C379 25 392 12 421 8 L455 8',
              8
            );
            cut(
              'M389 0 Q426 12 437 51 Q445 83 417 79 Q399 76 405 57 Q411 48 419 62',
              8,
              true
            );
            cut('M375 121 Q409 153 428 120 Q438 102 421 99 Q407 99 417 114', 6);
            eye(396, 99, 10, 0.24);
            g.restore();
          }
        return c;
      }
    );
  }

  const plank = (
    poly,
    x,
    y,
    z,
    width,
    depth,
    height,
    mat,
    bevel = 0.002,
    c = 0.005
  ) => {
    plate(
      poly,
      box(width, depth, c, x - width / 2, y - depth / 2),
      z,
      z + height,
      bevel,
      mat,
      grain
    );
  };
  // Cabezas de remaches de sección baja, también en las caras verticales.
  function stud(poly, p, normal, r, mat) {
    const n = poly.lean ? 5 : 8;
    const axis = unit(
      normal.cross(Math.abs(normal.z) > 0.94 ? vec(1, 0, 0) : up)
    );
    const other = normal.cross(axis);
    const at = (i) =>
      axis
        .scale(r * Math.cos((i * tau) / n))
        .vadd(other.scale(r * Math.sin((i * tau) / n)));
    const tip = p.vadd(normal.scale(0.66 * r));
    for (let i = 0; i < n; i++) {
      const a = at(i),
        b = at(i + 1);
      const va = p.vadd(a),
        vb = p.vadd(b);
      poly(
        [va, vb, tip],
        [
          unit(a.vadd(normal.scale(0.62 * r))),
          unit(b.vadd(normal.scale(0.62 * r))),
          normal,
        ],
        null,
        mat
      );
    }
  }
  function hinge(poly, lid) {
    for (const side of sides) {
      const x = hoop * side;
      const knuckles = lid
        ? [[-0.019, 0.019]]
        : [
            [-0.034, -0.0205],
            [0.0205, 0.034],
          ];
      for (const [a, b] of knuckles) {
        const at = (k) => vec(x + k, pivot.y, pivot.z);
        tube(
          poly,
          [at(a), at(a + 0.0016), at(b - 0.0016), at(b)],
          (j) => (j === 1 || j === 2 ? 0.009 : 0.0075),
          lid ? iron : edge,
          10
        );
      }
      if (!lid) {
        tube(
          poly,
          [vec(x - 0.035, pivot.y, pivot.z), vec(x + 0.035, pivot.y, pivot.z)],
          0.006,
          shadow,
          8
        );
        for (const s of sides)
          stud(
            poly,
            vec(x + s * 0.034, pivot.y, pivot.z),
            vec(s, 0, 0),
            0.0063,
            brass
          );
      }
    }
  }
  function body(poly, open = false) {
    // Fondo y fajas. En el tablero basta una pieza de madera detrás de la
    // guarnición. En el expositor el rebajo es real y tiene fondo de paño.
    plank(poly, 0, 0, 0.001, 2 * w, 2 * ry, 0.011, iron, 0.002, 0.009);
    if (open) {
      plank(poly, 0, 0, 0.009, 2 * w - 0.009, 2 * ry - 0.009, 0.008, wood);
      for (const side of sides) {
        plank(
          poly,
          0,
          (ry - 0.009) * side,
          0.01,
          2 * w,
          0.018,
          z0 - 0.015,
          wood
        );
        plank(
          poly,
          (w - 0.009) * side,
          0,
          0.01,
          0.018,
          2 * ry - 0.036,
          z0 - 0.015,
          wood
        );
        plank(
          poly,
          0,
          (ry - 0.022) * side,
          0.015,
          2 * w - 0.036,
          0.008,
          z0 - 0.024,
          86,
          0.001
        );
        plank(
          poly,
          (w - 0.022) * side,
          0,
          0.015,
          0.008,
          2 * ry - 0.052,
          z0 - 0.024,
          86,
          0.001
        );
      }
      plank(poly, 0, 0, 0.014, 0.452, 0.254, 0.007, 86, 0.003, 0.008);
      for (const d of sides) {
        // Junquillo interior de nogal y filete bruñido. Dejar libre la
        // junta de la bisagra, que barre el canto trasero al levantarse.
        plank(poly, 0, d * 0.135, z0 - 0.012, 0.468, 0.014, 0.008, wood, 0.001);
        plank(poly, d * 0.233, 0, z0 - 0.012, 0.014, 0.26, 0.008, wood, 0.001);
        for (const z of [z0 - 0.011, z0 - 0.005]) {
          tube(
            poly,
            [vec(-0.232, d * 0.129, z), vec(0.232, d * 0.129, z)],
            0.0014,
            brass,
            6
          );
          tube(
            poly,
            [vec(d * 0.227, -0.13, z), vec(d * 0.227, 0.13, z)],
            0.0014,
            brass,
            6
          );
        }
        for (const side of sides) {
          tube(
            poly,
            [
              vec(-0.245, d * (0.146 + side * 0.006), z0 - 0.003),
              vec(0.245, d * (0.146 + side * 0.006), z0 - 0.003),
            ],
            0.0011,
            iron,
            6
          );
          tube(
            poly,
            [
              vec(d * (0.243 + side * 0.006), -0.139, z0 - 0.003),
              vec(d * (0.243 + side * 0.006), 0.139, z0 - 0.003),
            ],
            0.0011,
            iron,
            6
          );
        }
        for (let i = -4; i <= 4; i++) {
          if (d === 1 || Math.abs(i) !== 2)
            stud(
              poly,
              vec(i * 0.058, d * 0.146, z0 - 0.003),
              up,
              0.0029,
              brass
            );
        }
        for (let j = -2; j <= 2; j++)
          stud(poly, vec(d * 0.243, j * 0.059, z0 - 0.003), up, 0.0029, brass);
        tube(
          poly,
          [vec(-0.221, d * 0.124, 0.021), vec(0.221, d * 0.124, 0.021)],
          0.0025,
          shadow,
          7
        );
        for (const side of sides) {
          const a = vec(d * 0.221, side * 0.124, 0.024),
            b = vec(d * 0.221, side * 0.124, z0 - 0.009);
          tube(poly, [a, b], 0.0025, brass, 5);
        }
      }
    } else {
      plank(poly, 0, 0, 0.008, 2 * w, 2 * ry, z0 - 0.012, wood, 0.003, 0.008);
    }
    for (const side of sides) {
      const y = ry * side;
      // Moldura en dos niveles bajo la junta de la tapa.
      for (const [z, d, h, m] of [
        [0.009, 0.008, 0.01, iron],
        [0.018, 0.006, 0.003, edge],
        [z0 - 0.015, 0.009, 0.012, iron],
        [z0 - 0.006, 0.011, 0.003, edge],
      ]) {
        plank(
          poly,
          0,
          y - side * 0.004,
          z,
          w * 2 + d,
          d + 0.011,
          h,
          m,
          0.0009,
          0.003
        );
        plank(
          poly,
          side * (w - 0.004),
          0,
          z,
          d + 0.009,
          2 * ry - 0.016,
          h,
          m,
          0.001,
          0.003
        );
      }
      for (const z of [0.056, 0.093, 0.13]) {
        plank(poly, 0, y, z, w * 2 - 0.034, 0.0032, 0.0023, shadow, 0.0007);
        plank(
          poly,
          w * side,
          0,
          z,
          0.0032,
          ry * 2 - 0.018,
          0.0023,
          shadow,
          0.0007
        );
      }
      for (const [at, half] of straps) {
        const x = at * side;
        for (const d of sides) {
          plank(
            poly,
            x,
            d * (ry + 0.003),
            0.003,
            2 * half + 0.004,
            0.01,
            z0 - 0.005,
            shadow,
            0.0014
          );
          plank(
            poly,
            x,
            d * (ry + 0.006),
            0.008,
            2 * half,
            0.01,
            z0 - 0.009,
            iron,
            0.0017
          );
          for (const z of [0.027, 0.09, z0 - 0.027])
            stud(poly, vec(x, d * (ry + 0.011), z), vec(0, d, 0), 0.0051, edge);
          if (at === hoop) {
            for (const sign of sides)
              plank(
                poly,
                x + sign * (half - 0.002),
                d * (ry + 0.011),
                0.009,
                0.003,
                0.0025,
                z0 - 0.022,
                edge,
                0.0006
              );
            for (const z of [0.058, 0.122]) {
              const diamond = [
                [x - 0.012, z],
                [x, z - 0.016],
                [x + 0.012, z],
                [x, z + 0.016],
              ];
              relief(poly, diamond, d * (ry + 0.01), d * (ry + 0.012), edge);
              stud(
                poly,
                vec(x, d * (ry + 0.012), z),
                vec(0, d, 0),
                0.004,
                shadow
              );
            }
          }
        }
      }
      const hook = (u, z, off = 0.006) => vec((w + off) * side, u, z);
      for (const d of sides) {
        plank(
          poly,
          side * (w + 0.003),
          0.052 * d,
          0.088,
          0.009,
          0.029,
          0.047,
          iron,
          0.0018
        );
        stud(poly, hook(0.052 * d, 0.116, 0.008), vec(side, 0, 0), 0.009, edge);
        stud(
          poly,
          hook(0.052 * d, 0.098, 0.008),
          vec(side, 0, 0),
          0.0037,
          brass
        );
      }
      // Asa colgante forjada en arco, recogida junto al costado.
      const loop = Array.from({ length: 13 }, (_, i) => {
        const a = (i * Math.PI) / 12;
        return hook(
          -0.052 * Math.cos(a),
          0.116 - 0.052 * Math.sin(a),
          0.014 + 0.009 * Math.sin(a)
        );
      });
      tube(
        poly,
        loop,
        (i) =>
          i === 0 || i === 12 ? 0.0068 : i >= 4 && i <= 8 ? 0.0052 : 0.004,
        edge,
        8
      );
      tube(poly, loop.slice(4, 9), 0.0055, iron, 8);
      for (const d of sides) {
        plank(
          poly,
          side * (w - 0.008),
          d * 0.133,
          0.021,
          0.022,
          0.021,
          z0 - 0.031,
          iron,
          0.003
        );
        stud(
          poly,
          hook(d * 0.133, 0.126, 0.003),
          vec(side, 0, 0),
          0.0041,
          edge
        );
      }
    }
    const zLock = z0 - 0.109;
    const lock = [
      [-0.043, 0.089],
      [-0.037, 0.046],
      [-0.017, 0.03],
      [0, 0.025],
      [0.017, 0.03],
      [0.037, 0.046],
      [0.043, 0.089],
      [0.027, 0.1],
      [-0.027, 0.1],
    ].map(([x, z]) => [x, z + zLock]);
    relief(poly, lock, ry - 0.002, ry + 0.01, shadow);
    const inset = (k) =>
      lock.map(([x, z]) => [x * k, zLock + 0.067 + (z - zLock - 0.067) * k]);
    relief(poly, inset(0.945), ry + 0.009, ry + 0.012, edge);
    relief(poly, inset(0.865), ry + 0.011, ry + 0.014, iron);
    relief(poly, inset(0.69), ry + 0.013, ry + 0.016, brass);
    const mouth = Array.from({ length: 14 }, (_, i) => [
      0.008 * Math.cos((i * tau) / 14),
      zLock + 0.068 + 0.008 * Math.sin((i * tau) / 14),
    ]);
    relief(poly, mouth, ry + 0.015, ry + 0.017, shadow);
    relief(
      poly,
      [
        [-0.003, zLock + 0.064],
        [-0.007, zLock + 0.048],
        [0.007, zLock + 0.048],
        [0.003, zLock + 0.064],
      ],
      ry + 0.015,
      ry + 0.017,
      shadow
    );
    for (const x of [-0.03, 0.03])
      stud(poly, vec(x, ry + 0.015, zLock + 0.061), vec(0, 1, 0), 0.0035, edge);
    hinge(poly, false);
  }
  function lid(poly, open = false) {
    const arc = (x, a, d = 0) =>
      vec(x, Math.sin(a) * (ry + d), z0 + Math.cos(a) * (rz + d));
    const n = (h) => unit(vec(0, Math.sin(h) * rz, Math.cos(h) * ry));
    function strip(x0, x1, d, a, b, material) {
      const v = [arc(x0, a, d), arc(x1, a, d), arc(x1, b, d), arc(x0, b, d)];
      const uv = v.map((p, i) => {
        const h = i < 2 ? a : b;
        return {
          x: 0.5 + p.x / (2 * w),
          y: 0.5 + 0.466 * Math.sin(h) + (0.068 * h) / Math.PI,
        };
      });
      poly(v, [n(a), n(a), n(b), n(b)], uv, material);
    }
    const count = poly.lean ? 18 : open ? 52 : 32;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI) / count - Math.PI / 2,
        b = a + Math.PI / count;
      strip(-w, w, 0, a, b, 80);
      for (const side of sides) {
        const x = side * w,
          v = [vec(x, 0, z0), arc(x, a), arc(x, b)];
        poly(
          v,
          vec(side, 0, 0),
          v.map((p) => ({ x: 0.5 + 1.6 * p.y, y: 0.94 - 2.7 * p.z })),
          wood
        );
        if (!poly.lean) {
          const a0 = arc(x, a),
            b0 = arc(x, b),
            d = 0.0035 * side;
          poly(
            [
              a0,
              b0,
              vec(x + d, b0.y * 0.899, z0 + (b0.z - z0) * 0.846),
              vec(x + d, a0.y * 0.899, z0 + (a0.z - z0) * 0.846),
            ],
            vec(side, 0, 0),
            null,
            iron
          );
        }
        for (const [center, half] of straps) {
          const X = center * side;
          strip(X - half - 0.002, X + half + 0.002, 0.0016, a, b, shadow);
          strip(X - half, X + half, 0.0034, a, b, iron);
        }
      }
    }
    // El rombo bruñido queda en positivo. Las dos hojas de hierro oscuro
    // se juntan en una cabeza central y siguen la curva en los cuatro aros.
    for (const side of sides) {
      for (const [center, half] of straps) {
        const x = center * side,
          main = center === hoop;
        const span = main ? half * 0.735 : half * 0.83;
        const count = 12;
        for (let i = 0; i < count; i++) {
          const a = Math.PI * ((i + 0.5) / count - 0.5),
            delta = (0.5 * Math.PI) / count;
          const c = arc(x, a, 0.0059);
          const corners = [
            arc(x - span, a, 0.005),
            arc(x, a - delta, 0.005),
            arc(x + span, a, 0.005),
            arc(x, a + delta, 0.005),
          ];
          for (let j = 0; j < 4; j++) {
            const l = corners[j],
              r = corners[(j + 1) % 4];
            const normal = unit(l.vsub(c).cross(r.vsub(c)));
            poly([c, l, r], normal, null, edge);
          }
          for (const d of sides) {
            const k = x + d * span;
            const leaf = [
              arc(k, a, 0.0055),
              arc(k, a + delta * 0.78, 0.0055),
              arc(x + span * 0.23 * d, a + delta * 0.98, 0.0055),
            ];
            poly(leaf, n(a), null, shadow);
            const o = [
              arc(k, a, 0.0055),
              arc(x + span * 0.23 * d, a - delta * 0.98, 0.0055),
              arc(k, a - delta * 0.78, 0.0055),
            ];
            poly(o, n(a), null, shadow);
          }
          if (main && !poly.lean && i > 0 && i < 11)
            stud(poly, arc(x, a + delta, 0.0048), n(a + delta), 0.0025, brass);
        }
        for (const d of sides) {
          const cords = (dx, e) =>
            Array.from({ length: 25 }, (_, i) =>
              arc(x + d * dx, Math.PI * (i / 24 - 0.5), e)
            );
          tube(
            poly,
            cords(half - 0.0011, 0.0039),
            main ? 0.0023 : 0.0015,
            edge,
            5
          );
          if (main && !poly.lean)
            tube(poly, cords(span, 0.0047), 0.001, edge, 4);
        }
      }
      const y = side * ry;
      plank(
        poly,
        0,
        y,
        z0 - 0.002,
        2 * w + 0.004,
        0.01,
        0.006,
        iron,
        0.0016,
        0.003
      );
      for (const d of sides)
        stud(
          poly,
          vec(side * (w + 0.003), 0.091 * d, z0 + 0.022),
          vec(side, 0, 0),
          0.0042,
          edge
        );
    }
    // Borde del cierre y escudete frontal. Las piezas móviles acompañan
    // exclusivamente a la tapa.
    const tip = [
      [-0.025, 0.116],
      [-0.016, 0.087],
      [0, 0.08],
      [0.016, 0.087],
      [0.025, 0.116],
      [0, 0.145],
    ].map(([x, z]) => [x, z + z0 - 0.109]);
    relief(poly, tip, ry - 0.018, ry + 0.017, iron);
    relief(
      poly,
      tip.map(([x, z]) => [0.88 * x, z0 + 0.004 + 0.87 * (z - z0 - 0.004)]),
      ry + 0.016,
      ry + 0.019,
      brass
    );
    stud(poly, clasp, vec(0, 1, 0), 0.0062, edge);
    if (open) {
      // Cascarón de madera de sección elíptica. La tela sube desde ambos
      // listones hasta la clave de la tapa; las testas conservan su espesor.
      const ix = w - 0.021,
        iy = ry - 0.019,
        iz = rz - 0.019;
      const round = (x, a, d = 0) =>
        vec(x, (iy - d) * Math.sin(a), z0 + (iz - d) * Math.cos(a));
      const inner = (a) => unit(vec(0, -iz * Math.sin(a), -iy * Math.cos(a)));
      const end = Math.PI * 0.5;
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI) / count - end;
        const b = ((i + 1) * Math.PI) / count - end;
        const under = [
          round(-ix, a),
          round(-ix, b),
          round(ix, b),
          round(ix, a),
        ];
        const coords = under.map((p, j) => ({
          x: 0.5 + p.x,
          y: 0.5 + (j === 0 || j === 3 ? a : b) / Math.PI,
        }));
        poly(under, [inner(a), inner(b), inner(b), inner(a)], coords, 87);
        for (const d of sides) {
          const x = ix * d;
          const cheek = [vec(x, 0, z0), round(x, a), round(x, b)];
          poly(cheek, vec(-d, 0, 0), cheek.map(grain), wood);
        }
      }
      for (const d of sides) {
        // El remate sigue la bóveda y deja libre todo el interior central.
        for (const x of [ix - 0.003, hoop]) {
          const line = Array.from({ length: count + 1 }, (_, i) =>
            round(x * d, (i * Math.PI) / count - end, 0.001)
          );
          tube(poly, line, x === hoop ? 0.0041 : 0.0033, wood, 7);
          tube(
            poly,
            line.map((p) =>
              vec(p.x - 0.003 * d, p.y * 0.988, z0 + (p.z - z0) * 0.982)
            ),
            0.0013,
            brass,
            5
          );
          for (let i = 1; i < 6; i++) {
            const a = (i * Math.PI) / 6 - end;
            stud(poly, round(x * d, a, 0.0047), inner(a), 0.0025, brass);
          }
        }
        plank(
          poly,
          0,
          d * (ry - 0.009),
          z0 - 0.001,
          2 * w - 0.004,
          0.02,
          0.007,
          wood,
          0.0014,
          0.002
        );
        plank(
          poly,
          d * (w - 0.0105),
          0,
          z0 - 0.001,
          0.021,
          2 * iy + 0.001,
          0.006,
          wood,
          0.001,
          0.002
        );
        plank(
          poly,
          0,
          d * (iy + 0.004),
          z0 - 0.002,
          2 * ix + 0.012,
          0.004,
          0.003,
          brass,
          0.0006,
          0.001
        );
        plank(
          poly,
          d * (ix + 0.004),
          0,
          z0 - 0.002,
          0.004,
          2 * iy + 0.01,
          0.003,
          brass,
          0.0006,
          0.001
        );
        for (let i = -2; i <= 2; i++)
          stud(
            poly,
            vec(i * 0.091, (ry - 0.009) * d, z0 - 0.001),
            vec(0, 0, -1),
            0.0025,
            iron
          );
      }
    }
    hinge(poly, true);
  }
  function whole(poly) {
    body(poly);
    lid(poly);
  }
  function render(piece, t, stock, p, yaw = 0) {
    const tex = skin(t, stock);
    const parts = mallaDeCofre?.current;
    if (!parts) return piece('nogal', whole, p, yaw, tex);
    piece('cofre-b1/caja', parts.box, p, yaw, tex);
    piece('cofre-b1/tapa', parts.lid, p, yaw, tex);
    if (parts.hasp) piece('cofre-b1/aldaba', parts.hasp, p, yaw, tex);
  }
  function articulated(mesh) {
    const parts = mallaDeCofre?.current;
    return parts
      ? [
          mesh('terreno/cofre-b1/caja', parts.box),
          mesh('terreno/cofre-b1/tapa', parts.lid),
          parts.hasp && mesh('terreno/cofre-b1/aldaba', parts.hasp),
        ]
      : [
          mesh('terreno/nogal-interior', (poly) => body(poly, true)),
          mesh('terreno/nogal-boveda', (poly) => lid(poly, true)),
        ];
  }
  // En el expositor se centra el conjunto. Sobre la mesa queda clavado
  // el fondo y solo gira la bóveda alrededor de la barra posterior.
  function raised(t, stock, p, base, progress, options) {
    const tex = skin(t, stock);
    const { head, top, hasp } = fold(p, base, mechanism(progress));
    const [boxMesh, lidMesh, haspMesh] = articulated(t.mesh);
    t.add(boxMesh, tex, p, base, options);
    t.add(lidMesh, tex, head, top, options);
    if (hasp) t.add(haspMesh, tex, hasp.position, hasp.basis, options);
  }
  // Perfiles de contacto del B1, en el espacio de la malla exportada. La
  // caja y la bóveda se proyectan por separado para dejar libre el hueco
  // entre ambas en una vista lateral. La bisagra es la del dibujo.
  const chestRim = [],
    crownRim = [];
  for (const sign of sides) {
    for (const x of sides)
      for (const z of [0, 0.159]) chestRim.push(vec(x * w, sign * 0.13, z));
    for (let i = 0; i <= 8; i++) {
      const t = (Math.PI * i) / 8;
      crownRim.push(
        vec(sign * 0.247, 0.132 * Math.cos(t), 0.162 + 0.116 * Math.sin(t))
      );
    }
  }
  function contact(origin, base, progress, project) {
    const { head, top } = fold(origin, base, mechanism(progress));
    const contour = (edge, center, basis) =>
      convexContour(
        edge.map((v) => project(center.vadd(volumen.matrix(v, basis))))
      );
    return [contour(chestRim, origin, base), contour(crownRim, head, top)];
  }
  return { render, raised, articulated, skin, pose, contact };
}
