// El centro y las cuatro esquinas del tablero: ondas talladas en la pizarra y, en una
// de ellas, la luz de la luna en latón, que crece con las rondas. Todo se dibuja en el
// sombreador, sin láminas.
globalThis.centroDeMesa = (() => {
  const cual = new URLSearchParams(location.search).get('centro');
  if (cual !== 'agua') return undefined;
  const comun = `
    // y oro, z piedra pulida. En centella, lo que el oro brilla de más al cambiar la ronda.
    vec3 engaste=vec3(0.);
    float centella=0.,vieja=1.,lomo=0.;
  `;
  const agua = {
    funciones: `
    // reloj: x luz de la luna 0..1, y tiempo 0..1 desde que cambió la ronda (1 en reposo).
    uniform vec2 reloj;
    // Las ondas no son una diana: cada anillo se descentra un poco más que el
    // anterior hacia u. De un lado se abren y del otro se juntan.
    // Devuelve el radio del anillo que pasa por p. En m, el sentido hacia fuera.
    float anillo(vec2 p,vec2 u,float e,out vec2 m){
      float k=dot(p,u),f=1.-e*e;
      float r=(sqrt(e*e*k*k+f*dot(p,p))-e*k)/f;
      m=(p-e*r*u)/max(r,.0001);
      return r;
    }
    // Cada número entero es un lomo. La talla y el oro comparten la cuenta,
    // y por eso el hilo va siempre por su onda. Se separan al alejarse.
    float cuenta(vec2 p,float r){
      return pow(max(r,.0001),.8)*5.9+.22*(stoneNoise(vec3(p*1.1,8.))-.5);
    }
    // Una gota detenida en la piedra. Pendiente en xy, lomo en z.
    vec3 gota(vec2 p,float x,vec2 m,float fuerza){
      float fase=6.2831853*x,cresta=max(0.,.5+.5*cos(fase));
      fuerza*=.70+.60*stoneNoise(vec3(p*1.5,3.));
      return vec3(m*(-sin(fase)*(.70+.95*(1.-cresta))),pow(cresta,.6)-.62)*fuerza;
    }
    // La luz sobre un lomo tiene perfil de luna nueva: vientre en medio, puntas en nada.
    float hoja(float a,float media){
      float c=cos(media);
      return abs(a)<media?max(0.,(cos(a)-c)/(1.-c)):0.;
    }
    // Cobertura exacta de un trazo de medio ancho w: por fino que sea, no dienta.
    float tinta(float d,float w,float aa){
      return clamp((min(d+.5*aa,w)-max(d-.5*aa,-w))/aa,0.,1.);
    }
    `,
    dibujo: `
      {
        // En las mesas grandes el dibujo crece por pasos, para que ningún lomo
        // vaya a caer a lo largo de una junta ni el filo pase por un cruce de losas.
        float lados=min(tableSpan.x,tableSpan.y),impar=abs(mod(tableSpan.x+tableSpan.y,2.));
        float porte=lados<7.5?1.:lados<12.5?1.4:mix(2.,1.85,step(.5,impar));
        float aa=max(.0007,length(fwidth(centre))*.62)/porte;
        float nitidez=1.-smoothstep(.16,.46,aa*5.9);
        vec2 c=centre/porte,q=corner/porte;
        vec3 g=vec3(0.);
        float d=1.,w=0.,viene=9.;
        vieja=1.;
        vec2 eje=vec2(0.);
        if(dot(c,c)<3.){
          // De esta parte llega la luz: arriba a la derecha.
          const vec2 alta=vec2(.875,-.485);
          vec2 m;
          float r=anillo(c+alta*.02,alta,.11,m),x=cuenta(c,r);
          g=gota(c,x,m,.96*smoothstep(.04,.50,r)*pow(max(0.,1.-r/1.62),.85)*nitidez);
          float a=atan(alta.x*m.y-alta.y*m.x,dot(m,alta)),paso=pow(max(r,.05),.2)/4.72;
          // La quinta onda lleva la luz. Con las rondas se alarga y le crece el vientre.
          float media=mix(.58,1.40,reloj.x);
          // Si una zona tapa el centro, el filo se retira entero, como hacía la rosa.
          w=mix(.0225,.0400,reloj.x)*hoja(a,media)*rocks.w;
          d=(x-5.)*paso;
          eje=m;viene=r;
        }
        if(dot(q,q)<1.7){
          const vec2 v=vec2(.70710678);
          vec2 m,lado=1.-2.*step(tableSpan*.5,baseXY);
          float r=anillo(q+v*.05,v,.10,m),x=cuenta(q,r);
          vec3 orilla=gota(q,x,m,.88*smoothstep(.04,.24,r)*pow(max(0.,1.-r/1.12),.9)*nitidez);
          g+=vec3(orilla.xy*lado,orilla.z);
          // Un solo filo por esquina, más corto y apagado que el del centro.
          // Sólo toma todo el brillo cuando cambia la ronda.
          float dq=(x-4.)*pow(max(r,.05),.2)/4.72;
          float wq=lados<2.5?0.:.0162*hoja(atan(v.x*m.y-v.y*m.x,dot(m,v))+.05*lado.y,.43);
          if(abs(dq)<.06&&wq>0.){d=dq;w=wq;eje=m*lado;viene=r;vieja=.82;}
        }
        float oro=w>0.?tinta(d,w,aa):0.;
        engaste.z=clamp(length(g.xy)*.9+abs(g.z)*.8,0.,1.)*(1.-oro);
        engaste.y=oro;
        n=normalize(n+vec3(-g.xy*.74,0.));
        #ifdef SOFTWARE
        t*=1.+.66*g.z;
        #else
        t*=1.+.50*g.z;
        #endif
        if(w>0.){
          // Embutido: asiento oscuro del lado de la sombra y lomo redondo.
          float cae=dot(eje,vec2(.76,.65));
          t*=1.-${globalThis.velasDeMesa ? '.80*max(0.,tinta(d-.003*cae,w+.0095,aa*1.4)-oro)' : '.50*max(0.,tinta(d-.0075*cae,w+.0065,aa*1.4)-oro)'}*min(1.,w/.010);
          float panza=clamp(d/max(w,.004),-1.,1.);
          lomo=panza*dot(eje,vec2(-.76,-.65));
          n=normalize(n+vec3(eje*panza*.62*oro,0.));
          // Brilla más al cambiar la ronda, cuando la luz crece.
          viene-=1.7*reloj.y;
          centella=exp(-viene*viene*14.)*(1.-reloj.y);
          if(centella>.01)centella*=.55+.9*smoothstep(.15,.95,stoneNoise(vec3(baseXY*8.,reloj.y*23.)));
        }
      }`,
  };
  // En la cripta la piedra pierde el color bajo la llama. El latón no es piedra:
  // lo lleva ya compensado, y conserva algo de calor aunque no le llegue la luz.
  const cripta = (metal, calor = '') => globalThis.velasDeMesa ? `
            ${metal}=max(vec3(0.),(${metal}*vec3(.78,.67,.52)-.5*dot(${metal}*vec3(.78,.67,.52),vec3(.3,.59,.11))*vec3(1.16,.98,.80))/.5);${calor}` : '';
  // La mesa ligera no pasa por el estudio de luz. El lomo se modela aquí.
  const llano = `
      #ifdef SOFTWARE
      t=mix(t,t*vec3(.66,.70,.73),engaste.z*.2);
      if(engaste.y>.002){
        vec3 dorado=mix(vec3(.40,.27,.12),vec3(.80,.60,.32),smoothstep(-.9,.35,lomo));
        dorado=mix(dorado,vec3(1.,.86,.55),.75*smoothstep(.25,.95,lomo));
        dorado*=mix(vieja,1.,min(1.,centella*1.6));
        dorado+=vec3(1.,.84,.54)*centella*.42;${cripta('dorado')}
        t=mix(t,dorado,engaste.y);
      }
      #endif
      `;
  const acabado = `
        ${globalThis.velasDeMesa ? 'engaste*=1.-cielo;' : ''}
        if(engaste.y+engaste.z>.002){
          if(engaste.z>.002){
            float bruma=stoneNoise(vec3(local.xy*31.,4.));
            vec3 pulida=t*(.50+.58*l)+env*(.050+.20*fresnel)*(.75+.5*bruma)+vec3(1.,.95,.86)*pow(spec,48.)*.20;
            pulida*=mix(1.,ao,.75);
            col=mix(col,pulida,engaste.z*.8);
          }
          if(engaste.y>.002){
            float hebra=stoneNoise(vec3(local.xy*47.,2.)),bate=stoneNoise(vec3(local.xy*9.,6.));
            vec3 oro=mix(vec3(.60,.425,.205),vec3(.85,.68,.40),.20+.66*bate+.22*(hebra-.5));
            vec3 metal=oro*(.18+.46*l+.70*env)+vec3(1.,.80,.50)*(pow(spec,44.)*.30+.08*fresnel);
            metal*=.93+.14*hebra;
            // Ni un reflejo pasa del tono que da el latón del marco.
            metal=min(metal,vec3(.95,.79,.50))*mix(vieja,1.,min(1.,centella*1.6))+vec3(1.,.84,.54)*centella*.55;
            metal*=mix(1.,ao,.75);${cripta('metal', 'rescoldo+=engaste.y*vec3(.060,.030,-.030);')}
            col=mix(col,metal,engaste.y);
          }
        }`;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  // Sólo para las capturas: centroDeMesa.ensayo({ fase }) fija la ronda.
  const prueba = { fase: +new URLSearchParams(location.search).get('fase') };
  let luz = null, desde = 0, hacia = 0, inicio = -1e9;
  // La mesa da por visto el fotograma al terminarlo. Se pide otro para el siguiente.
  let pedido = false;
  function seguir() {
    if (pedido) return;
    pedido = true;
    requestAnimationFrame(() => { pedido = false; visualDirty = true; });
  }
  // Un mes lunar por combate: llena en la octava ronda, luego mengua.
  function lunar() {
    const r = (prueba.fase || direccion.estado?.round || 1) - 1, now = performance.now();
    const meta = r + 1;
    if (luz === null || quieto.matches) { luz = desde = hacia = meta; }
    else if (meta !== hacia) { desde = luz; hacia = meta; inicio = now; }
    const k = Math.min(1, (now - inicio) / 1800);
    luz = desde + (hacia - desde) * k * k * (3 - 2 * k);
    if (k < 1) seguir();
    const mes = (((luz - 1) % 14) + 14) % 14, crece = mes <= 7;
    const parte = crece ? mes / 7 : 2 - mes / 7;
    return [parte, k];
  }
  return {
    cual,
    nombres: ['reloj'],
    shader: { funciones: comun + agua.funciones, dibujo: agua.dibujo + llano, acabado },
    enviar(gl, u) { gl.uniform2f(u.reloj, ...lunar()); },
    ensayo(o) { Object.assign(prueba, o); if (o.fase && !o.poco) luz = null; seguir(); },
    get resumen() { return { cual, luna: luz }; },
  };
})();
// Las tres propuestas anteriores, hasta que se elija: centro=luna, onda o veta.
globalThis.centroDeMesa ??= (() => {
  const cual = new URLSearchParams(location.search).get('centro');
  if (!['luna', 'onda', 'veta'].includes(cual)) return undefined;
  const comun = `
    // x nácar, y oro, z piedra pulida.
    vec3 engaste=vec3(0.);
    float trazo(float d,float ancho,float aa){return clamp((ancho-abs(d))/aa+.5,0.,1.);}
    float cubre(float d,float aa){return clamp(.5-d/aa,0.,1.);}
    float capas(vec3 p){return .5*stoneNoise(p)+.3*stoneNoise(p*2.13+7.)+.2*stoneNoise(p*4.31+19.);}
  `;
  const luna = {
    funciones: `
    uniform vec4 fases;
    // Un disco de sombra se retira despacio: la luz es siempre una hoja curva,
    // nunca un disco partido por la mitad. Luz en x, disco en y.
    vec2 cuarto(vec2 p,float R,float k,float giro,float aa){
      float disco=cubre(length(p)-R,aa);
      vec2 u=vec2(cos(giro),sin(giro));
      return vec2(disco*(1.-cubre(length(p+u*R*2.04*k)-R,aa)),disco);
    }`,
    dibujo: `
      {
        float aa=max(.0007,length(fwidth(centre))*.62);
        float r=length(centre);
        const float R=.56;
        if(r<R+.2){
          vec2 q=cuarto(centre,R,fases.x,fases.y,aa);
          engaste.x=q.x;engaste.z=q.y*(1.-q.x);
          engaste.y=max(trazo(r-R,.0050,aa),trazo(r-R-.080,.0022,aa)*.8);
          // El disco descansa un poco por debajo de la pizarra.
          float canto=smoothstep(.026,0.,R-r)*q.y;
          n=normalize(n+vec3(centre/max(r,.001),0.)*(-.50*canto*(1.-engaste.y)));
        }
        vec2 e=corner;
        float d=length(e);
        if(d<.9){
          vec2 lejos=step(tableSpan*.5,baseXY);
          float lugar=lejos.x>.5?(lejos.y>.5?2.:1.):(lejos.y>.5?3.:0.);
          const float Q=.105,O=.60;
          vec2 m=e-vec2(O*.70710678);
          float rm=length(m);
          float hueco=cubre(rm-Q-.024,aa);
          // Creciente, cuarto, llena y menguante, en el sentido de las agujas.
          float k=lugar<.5?.19:lugar<1.5?.46:lugar<2.5?1.:.46;
          vec2 q=cuarto(m*(1.-2.*lejos),Q,k,lugar<2.5?-.86:2.28,aa);
          engaste.y=max(engaste.y,max(max(trazo(d-O,.0040,aa),trazo(d-O-.052,.0019,aa)*.8)*(1.-hueco),trazo(rm-Q,.0036,aa)));
          engaste.x=max(engaste.x,q.x);
          engaste.z=max(engaste.z,q.y*(1.-q.x));
        }
      }`,
  };
  const onda = {
    funciones: `
    uniform vec4 fases;
    // Una gota detenida en la piedra. Pendiente en xy, lomo en z.
    vec3 gota(vec2 p,float hasta,float aa){
      float r=max(length(p),.0001);
      float x=pow(r,.84)*7.2;
      float nitidez=1.-smoothstep(.16,.46,aa*7.2);
      // Se aquieta al alejarse, con un latido largo para que no parezca un compás.
      float fuerza=smoothstep(.0,.13,r)*pow(max(0.,1.-r/hasta),1.3)*nitidez;
      fuerza*=.82+.36*stoneNoise(vec3(p*1.9,3.));
      x+=.16*(stoneNoise(vec3(p*1.3,8.))-.5);
      float fase=6.2831853*x,cresta=.5+.5*cos(fase);
      return vec3(p/r*(-sin(fase)*(.70+.95*(1.-cresta)))*fuerza,(pow(cresta,.6)-.62)*fuerza);
    }
    // La piedra acusa el golpe: un anillo sale de la ficha y pasa por debajo de todo.
    vec3 golpe(vec2 p){
      if(fases.w<=0.)return vec3(0.);
      vec2 q=p-fases.xy;
      float r=max(length(q),.001),frente=r-.30-3.1*fases.z;
      float vida=fases.w*pow(1.-fases.z,1.5)*smoothstep(0.,.06,fases.z);
      float bulto=exp(-frente*frente*8.)*vida/(1.+.22*r);
      return vec3(q/r*sin(frente*17.)*bulto,cos(frente*17.)*bulto)*1.25;
    }`,
    dibujo: `
      {
        float aa=max(.0007,length(fwidth(centre))*.62);
        float r=length(centre);
        vec3 pasa=golpe(baseXY);
        vec3 g=gota(centre,1.85,aa);
        vec3 e=gota(corner,1.18,aa);
        e.xy*=1.-2.*step(tableSpan*.5,baseXY);
        g=(g+e)*(1.+.9*abs(pasa.z));
        g+=pasa*vec3(.95,.95,.55);
        engaste.z=clamp(length(g.xy)*.9+abs(g.z)*.8,0.,1.);
        n=normalize(n+vec3(-g.xy*.74,0.));
        t*=1.+.52*g.z;
        // Una sola gota de nácar, donde cayó.
        float perla=cubre(r-.050,aa);
        engaste.x=perla;
        t*=1.-.45*(1.-perla)*smoothstep(.085,.05,r);
        n=normalize(mix(n,normalize(vec3(centre/.050*.95,.62)),perla));
      }`,
  };
  const veta = {
    funciones: `
    float quiebro(float s,float semilla){
      vec3 q=vec3(s,semilla,3.);
      float a=stoneNoise(q*vec3(1.05,1.,1.))-.5,b=stoneNoise(q*vec3(3.1,3.,1.)+9.)-.5;
      float c=stoneNoise(q*vec3(11.,5.,1.)+5.)-.5,d=stoneNoise(q*vec3(43.,7.,1.)+3.)-.5;
      return .60*a+.17*b+.036*c+.009*d;
    }
    // Distancia firmada al borde del oro. El caudal se estrecha y respira.
    float vena(vec2 p,vec2 o,float ang,float largo,float w,float semilla){
      vec2 u=vec2(cos(ang),sin(ang));
      vec2 q=p-o;
      float s=dot(q,u),v=dot(q,vec2(-u.y,u.x));
      if(s<-.01||s>largo)return 1.;
      const float e=.004;
      float f=quiebro(s,semilla)-quiebro(0.,semilla);
      float pend=(quiebro(s+e,semilla)-quiebro(s-e,semilla))/(2.*e);
      float k=s/largo;
      return abs(v-f)/sqrt(1.+pend*pend)-w*pow(max(0.,1.-k),.7)*(.40+1.2*stoneNoise(vec3(s*5.,semilla,1.)));
    }
    // Una sola veta que cruza el centro: el quiebro es continuo a los dos lados.
    float cruza(vec2 p,float ang,float largo,float w,float semilla){
      vec2 u=vec2(cos(ang),sin(ang));
      float s=dot(p,u),v=dot(p,vec2(-u.y,u.x));
      if(abs(s)>largo)return 1.;
      const float e=.004;
      float z=s+9.,o=quiebro(9.,semilla);
      float f=quiebro(z,semilla)-o;
      float pend=(quiebro(z+e,semilla)-quiebro(z-e,semilla))/(2.*e);
      return abs(v-f)/sqrt(1.+pend*pend)-w*pow(max(0.,1.-abs(s)/largo),.6)*(.40+1.2*stoneNoise(vec3(z*5.,semilla,1.)));
    }`,
    dibujo: `
      {
        float aa=max(.0007,length(fwidth(centre))*.62);
        float d=1.;
        if(length(centre)<2.1){
          d=min(d,cruza(centre,-.50,2.0,.0205,2.3));
          d=min(d,cruza(centre+vec2(.02,-.05),-.20,1.25,.0065,37.1));
        }
        if(max(corner.x,corner.y)<1.6){
          vec2 lejos=step(tableSpan*.5,baseXY);
          float semilla=6.+13.*lejos.x+31.*lejos.y;
          d=min(d,vena(corner,vec2(-.03),.78,1.35,.0215,semilla));
          d=min(d,vena(corner,vec2(-.03),.62,.95,.0070,semilla+3.));
        }
        float oro=cubre(d,aa);
        engaste.y=oro;
        t*=1.-.42*(1.-oro)*exp(-max(d,0.)*52.);
        t+=.10*(1.-oro)*vec3(.9,1.,.95)*exp(-pow(abs(d-.030)*70.,2.))*stoneNoise(vec3(local.xy*17.,8.));
        vec2 g=vec2(dFdx(d),dFdy(d)),gx=dFdx(centre),gy=dFdy(centre);
        float det=gx.x*gy.y-gx.y*gy.x;
        vec2 gr=abs(det)>1e-12?vec2(g.x*gy.y-g.y*gx.y,-g.x*gy.x+g.y*gx.x)/det:vec2(0.);
        if(length(gr)<1.6)n=normalize(n+vec3(gr*.62*oro*smoothstep(-.018,0.,d),0.));
      }`,
  };
  // Sin el estudio de luz de escritorio sólo queda el color del material.
  const llano = `
      #ifdef SOFTWARE
      t=mix(t,t*vec3(.66,.70,.73),engaste.z*${cual === 'luna' ? '.9' : '.2'});
      t=mix(t,vec3(.80,.76,.66),engaste.x);
      t=mix(t,vec3(.78,.58,.29),engaste.y);
      #endif
      `;
  const acabado = `
        ${globalThis.velasDeMesa ? 'engaste*=1.-cielo;' : ''}
        if(engaste.x+engaste.y+engaste.z>.002){
          vec3 rayo=reflect(-sight,n);
          if(engaste.z>.002){
            float bruma=stoneNoise(vec3(local.xy*31.,4.));
            ${cual === 'luna' ? `
            // La cara en sombra es la misma pizarra, pulida y con el reflejo de la sala.
            vec3 fondo=t*vec3(.60,.645,.68);
            vec3 pulida=fondo*(.52+.55*l)+env*(.045+.26*fresnel)*(.8+.4*bruma)+vec3(.9,.95,1.)*pow(spec,70.)*.10;
            col=mix(col,pulida,engaste.z*.95);` : `
            vec3 pulida=t*(.50+.58*l)+env*(.050+.20*fresnel)*(.75+.5*bruma)+vec3(1.,.95,.86)*pow(spec,48.)*.20;
            col=mix(col,pulida,engaste.z*.8);`}
          }
          if(engaste.x>.002){
            // El nácar crece en láminas finas y onduladas, casi paralelas. Cada
            // una devuelve un tono muy pálido, distinto según se mire.
            vec2 veta=mat2(.819,-.574,.574,.819)*local.xy;
            float ondea=veta.y+.115*stoneNoise(vec3(veta*vec2(1.5,2.6),2.))+.030*stoneNoise(vec3(veta*vec2(6.,9.),5.));
            float lamina=.62*stoneNoise(vec3(veta.x*1.3,ondea*15.,3.))+.38*stoneNoise(vec3(veta.x*3.1,ondea*41.,7.));
            float hilo=stoneNoise(vec3(veta.x*4.,ondea*150.,9.))*(1.-smoothstep(.0012,.006,size));
            float grosor=.42*lamina+.85*ondea+.9*dot(rayo.xy,vec2(.74,-.67))+.7*(1.-v);
            vec3 iris=.5+.5*cos(6.2831853*(grosor+vec3(.0,.17,.33)));
            float nube=capas(vec3(local.xy*2.1+13.,4.));
            vec3 perla=mix(vec3(.70,.695,.655),vec3(.87,.855,.80),.15+.85*lamina);
            perla*=(1.-.13*smoothstep(.42,.64,nube))*(.955+.075*iris);
            float seda=pow(max(0.,dot(normalize(n+vec3((lamina-.5)*.75,(lamina-.5)*1.05,0.)),normalize(sight+L))),20.);
            vec3 brillo=perla*(.33+.43*l+.27*env)+vec3(.17,.165,.15)*seda*(.75+.5*iris)+vec3(1.,.97,.92)*pow(spec,110.)*.14;
            brillo*=1.+.050*(hilo-.5)+.02*micro;
            col=mix(col,brillo,engaste.x);
          }
          if(engaste.y>.002){
            float hebra=stoneNoise(vec3(local.xy*47.,2.)),bate=stoneNoise(vec3(local.xy*9.,6.));
            vec3 oro=mix(vec3(.70,.47,.19),vec3(.93,.72,.38),.30+.62*bate+.20*(hebra-.5));
            vec3 metal=oro*(.18+.48*l+.84*env)+vec3(1.,.86,.58)*(pow(spec,44.)*.55+.10*fresnel);
            metal*=.93+.14*hebra;
            col=mix(col,metal,engaste.y);
          }
          col*=mix(1.,ao,.75);
        }`;
  const hoja = { luna, onda, veta }[cual];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const forzada = +new URLSearchParams(location.search).get('fase');
  let luz = null, desde = 0, hacia = 0, inicio = -1e9;
  const suelta = new Map();
  // La mesa da por visto el fotograma al terminarlo. Se pide otro para el siguiente.
  let pedido = false;
  function seguir() {
    if (pedido) return;
    pedido = true;
    requestAnimationFrame(() => { pedido = false; visualDirty = true; });
  }
  let choque = { x: 0, y: 0, t: -1e9 };
  const VIDA = 1500;
  // Un mes lunar por combate: llena en la octava ronda, luego mengua.
  function lunar() {
    const r = (forzada || direccion.estado?.round || 1) - 1, now = performance.now();
    const meta = r + 1;
    if (luz === null || quieto.matches) { luz = desde = hacia = meta; }
    else if (meta !== hacia) { desde = luz; hacia = meta; inicio = now; }
    const k = Math.min(1, (now - inicio) / 1800);
    luz = desde + (hacia - desde) * k * k * (3 - 2 * k);
    if (k < 1) seguir();
    const mes = (((luz - 1) % 14) + 14) % 14, crece = mes <= 7;
    const parte = crece ? mes / 7 : 2 - mes / 7;
    return [0.17 + 0.83 * Math.pow(parte, 1.25), crece ? -0.86 : -0.86 + Math.PI, 0, 0];
  }
  function rizar() {
    const now = performance.now();
    for (const a of direccion.estado?.actors || []) {
      const p = !a.defeated && peanasDirigidas.asiento(a.id);
      if (!p) { suelta.delete(a.id); continue; }
      const q = volumen.mesa(p), alto = p.z || 0, antes = suelta.get(a.id);
      const casa = Math.round(q.x * 2) + '/' + Math.round(q.y * 2);
      if (antes && antes.alto > 0.02 && alto <= 0.02) choque = { x: q.x, y: q.y, t: now };
      suelta.set(a.id, { alto, casa });
    }
    const k = (now - choque.t) / VIDA;
    if (k >= 1 || quieto.matches) return [0, 0, 0, 0];
    seguir();
    return [choque.x, choque.y, k, 1];
  }
  const valor = { luna: lunar, onda: rizar }[cual];
  return {
    cual,
    nombres: valor ? ['fases'] : [],
    shader: { funciones: comun + hoja.funciones, dibujo: hoja.dibujo + llano, acabado },
    enviar(gl, u) { if (valor) gl.uniform4f(u.fases, ...valor()); },
    get resumen() { return { cual, luna: luz, onda: performance.now() - choque.t < VIDA ? [choque.x, choque.y] : null }; },
  };
})();
