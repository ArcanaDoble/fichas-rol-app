// El dragón se talla sobre las losas. Un mismo atlas de material para el centro
// y los cuatro rincones. Los filos conservan su orientación al reflejar el ala.
globalThis.centroDeMesa ??= (() => {
  const params = new URLSearchParams(location.search);
  if (params.get('centro') !== 'dragon' || !piedrasDeMesa.dragon)
    return undefined;
  const perfiles = {
    viento: { nombre: 'A · Viento', escala: 1, talla: [0, 1.03, 0.015] },
    ceniza: { nombre: 'B · Ceniza', escala: 0.975, talla: [1, 1.06, 0.03] },
    marfil: { nombre: 'C · Marfil', escala: 0.94, talla: [2, 1.05, 0.27] },
  };
  const trazos = Object.keys(perfiles);
  let trazo = trazos.includes(params.get('trazo'))
    ? params.get('trazo')
    : 'viento';
  const proximo = () => trazos[(trazos.indexOf(trazo) + 1) % trazos.length];
  const muestra = params.get('muestra') === 'dragon' && {
    get nombre() {
      return perfiles[trazo].nombre;
    },
    get siguiente() {
      return perfiles[proximo()].nombre;
    },
    alternar() {
      trazo = proximo();
      medida = undefined;
    },
  };
  // Elegir una orientación sólo al cambiar de retícula. La talla permanece
  // fija aunque se muevan las fichas, la luz o la cámara.
  let medida;
  function encajar({ cols, rows }) {
    if (medida && medida.cols === cols && medida.rows === rows) return medida;
    const { escala } = perfiles[trazo];
    const menor = Math.min(cols, rows);
    const diametro = Math.min(
      menor * 0.64,
      escala *
        (1.06 + 0.228 * Math.min(menor, 8) + 0.124 * Math.max(0, menor - 8))
    );
    // Coordenadas del ojo, la ceja y el hocico en la cara del troquel. El ojo
    // manda sobre el resto y el último sumando favorece la pose original.
    let coste = Infinity,
      giro;
    const margen = (n) => Math.abs(n - Math.round(n));
    for (let grados = -15; grados <= 15; grados++) {
      const a = (grados * Math.PI) / 180,
        c = Math.cos(a),
        s = Math.sin(a);
      const junta = (x, y, libre) => {
        const fx = cols * 0.5 + diametro * (x * c - y * s);
        const fy = rows * 0.5 + diametro * (x * s + y * c);
        return Math.max(0, libre - Math.min(margen(fx), margen(fy)));
      };
      const falta =
        junta(-0.313, -0.216, 0.12) * 4 +
        junta(-0.288, -0.251, 0.065) +
        junta(-0.363, -0.109, 0.055) * 0.75 +
        Math.abs(grados) * 0.0035;
      if (falta < coste) {
        giro = { diametro, c, s };
        coste = falta;
      }
      if (!coste) break;
    }
    medida = { cols, rows, ...giro };
    return medida;
  }
  function radio(reticula) {
    return encajar(reticula).diametro * (trazo === 'ceniza' ? 0.602 : 0.5);
  }
  const funciones = `
    // Muestra de esquina, profundidad y tono de la piedra.
    uniform vec3 orfebre;
    uniform vec3 encaje;
    vec3 buril=vec3(0.);
  `;
  const dibujo = `
    float lado=min(tableSpan.x,tableSpan.y);
    float diametro=encaje.x;
    mat2 giro=mat2(encaje.y,encaje.z,-encaje.z,encaje.y);
    vec2 sello=centre*giro;
    float punta=min(mix(.71,.64,step(1.5,orfebre.x)),lado*.19);
    float plano=smoothstep(.88,.996,N.z);
    // Un asiento de dovelas enrasadas, con las juntas en los radios de la curva.
    if(orfebre.x==1. && rocks.w>0.){
      vec2 p=centre/diametro;
      float r=length(p);
      float ancho=max(.0014,.52*fwidth(r));
      if(r<.614){
        float base=1.-smoothstep(.493,.530,r);
        float banda=smoothstep(.493,.514,r)*(1.-smoothstep(.579,.598,r));
        float a=atan(p.y,p.x+.00001)*1.909859+1.5;
        float g=abs(fract(a)-.5);
        float realce=sin(floor(a)*8.451);
        float junta=smoothstep(.484-ancho*4.,.501,g)*banda;
        vec2 radial=p/max(.05,r);
        float aro=smoothstep(.575,.589,r)*(1.-smoothstep(.592,.601,r));
        float surco=smoothstep(.484,.50,r)*(1.-smoothstep(.505,.515,r));
        float muesca=smoothstep(.515,.533,r)*(1.-smoothstep(.534,.544,r));
        float bisel=(smoothstep(.49,.50,r)-smoothstep(.508,.518,r))*(-.67)
             +.56*(smoothstep(.572,.586,r)-smoothstep(.589,.605,r))
             +.18*(smoothstep(.52,.548,r)-smoothstep(.552,.58,r));
        float vigor=plano*rocks.w;
        n=normalize(n+vec3(radial*bisel*vigor,0.));
        t*=1.+vigor*(banda*(.086+.06*realce)-.39*aro-.51*surco-.36*junta-.10*muesca);
        t*=1.-vec3(.31,.235,.234)*base*vigor;
      }
    }
    bool enCentro=rocks.w>0. && max(abs(sello.x),abs(sello.y))<diametro*.5;
    bool enCanto=max(corner.x,corner.y)<punta;
    if(enCentro||enCanto){
      vec2 st=enCentro?sello/diametro+.5:corner/punta;
      vec2 atlas=enCentro?vec2(st.x*.5,st.y*.75):vec2((orfebre.x+st.x)/6.,.75+st.y*.25);
      vec3 gubia=texture(jade,atlas,-.48).rgb;
      vec3 grano=texture(jade,atlas+vec2(.5,0.),-.44).rgb;
      vec2 simetria=enCentro?vec2(1.):1.-2.*step(tableSpan*.5,baseXY);

      vec2 borde=min(st,1.-st);
      float fuerza=plano*smoothstep(0.,.014,min(borde.x,borde.y))*(enCentro?rocks.w:.83);
      float z=gubia.g;
      float claro=(gubia.r-.50196)*fuerza;
      float profundidad=enCentro?orfebre.y:1.;
      vec2 filo=(grano.xy*2.-1.)*simetria;
      if(enCentro)filo=giro*filo;
      n=normalize(n+vec3(filo*profundidad*fuerza*.69,0.));
      float pulido=grano.b*fuerza;
      float laton=smoothstep(.02,.85,gubia.b)*fuerza;
      t*=1.+claro*2.57*profundidad;
      t=mix(t,t*vec3(1.035,1.,.945)+vec3(.119,.102,.069)*z+orfebre.z*.4,pulido);
      if (orfebre.x==2.)laton=min(1.,laton+.47*pulido*smoothstep(.035,.20,claro));
      buril=vec3(laton,pulido,claro);
      #ifdef SOFTWARE
      t=mix(t,mix(vec3(.42,.295,.15),vec3(.94,.755,.45),clamp(.42+claro*2.+.34*dot(filo,L.xy),0.,1.)),laton);
      #endif
    }`;
  const acabado = `
    ${globalThis.velasDeMesa ? 'buril*=1.-cielo;' : ''}
    if(buril.y+buril.x>.003){
      float pulido=buril.y;
      float laton=buril.x;
      float claro=buril.z;
      col+=vec3(1.,.93,.77)*pulido*pow(spec,42.)*.078*ao;
      if(laton>.002){
        float veta=stoneNoise(vec3(local.xy*38.,1.6));
        vec3 oro=mix(vec3(.51,.349,.16),vec3(.93,.74,.43),clamp(.32+claro*2.2+.22*veta,0.,1.));
        vec3 incrusta=oro*(.31+.47*l+.58*env)+vec3(1.,.85,.56)*(.35*pow(spec,37.)+.11*fresnel);
        incrusta=min(incrusta,vec3(.977,.836,.54))*ao;
        col=mix(col,incrusta,laton*.95);
      }
    }`;
  return {
    cual: 'dragon',
    mineral: 'dragon',
    muestra,
    get trazo() {
      return trazo;
    },
    nombres: ['orfebre', 'encaje'],
    radio,
    shader: { funciones, dibujo, acabado },
    enviar(gl, u) {
      const { diametro, c, s } = encajar(view);
      gl.uniform3fv(u.orfebre, perfiles[trazo].talla);
      gl.uniform3f(u.encaje, diametro, c, s);
    },
    get resumen() {
      return { cual: 'dragon', trazo };
    },
  };
})();
