// Pintura continua sobre la cara de cada losa del tablero sin mapa.
// La muestra es local al puesto y se mueve con cada pieza de piedra.
globalThis.centroDeMesa ??= (() => {
  const params = new URLSearchParams(location.search);
  if (!params.has('suelo')) return undefined;
  const suelos = {
    claro: 'A · Claro',
    calzada: 'B · Calzada',
    rastro: 'C · Rastro',
    hielo: 'D · Hielo',
    roca: 'E · Roca',
    lava: 'F · Lava',
    ruinas: 'G · Ruinas',
  };
  const serie = Object.keys(suelos).filter((k) => piedrasDeMesa['suelo-' + k]);
  let pedido = params.get('suelo');
  if (!serie.includes(pedido)) return undefined;
  let actual;
  const vecino = (paso) =>
    serie[(serie.indexOf(pedido) + paso + serie.length) % serie.length];
  const muestra = params.get('muestra') === 'suelos' && {
    get nombre() {
      return suelos[pedido];
    },
    get siguiente() {
      return suelos[vecino(1)];
    },
    get anterior() {
      return suelos[vecino(-1)];
    },
    alternar(atras = false) {
      pedido = vecino(atras ? -1 : 1);
    },
  };
  function terreno(t) {
    // Conservar la superficie anterior mientras se descarga la siguiente.
    const nueva = relieveDeZonas.paper('suelo-' + pedido, t);
    if (nueva) actual = pedido;
    return nueva || (actual && relieveDeZonas.paper('suelo-' + actual, t));
  }
  // Centro de la espiral y ojo del dragón en sus láminas de 1536 × 1024.
  // Mover sólo la zona central si la junta cortaría ese detalle.
  const anclas = {
    roca: [720 / 1536, 514 / 1024],
    ruinas: [632 / 1536, 399 / 1024],
  };
  function apartar(lado, pintura, posicion) {
    const lugar = lado / 2 + (posicion - 0.5) * pintura;
    const cerca = lugar - Math.round(lugar);
    const margen = Math.min(0.26, 0.092 * pintura);
    return (
      (Math.sign(cerca || 1) * Math.max(0, margen - Math.abs(cerca))) / pintura
    );
  }
  const funciones = `
    uniform vec3 paraje;
    uniform vec4 encuadre;
    // Las láminas miden 3:2. Mantener la escala en el centro y las orillas.
    // Repartir el espacio sobrante por los dos tramos de terreno libre.
    vec2 extender(vec2 p){
      vec2 d=abs(p)*encuadre.xy;
      vec2 extra=.5*(encuadre.xy-1.);
      vec2 tramo=clamp(d-.17,vec2(0.),.22+extra);
      vec2 h=tramo/(.22+extra);
      vec2 k=extra/.22*h*(1.-h);
      return sign(p)*(d-tramo+.22*(h+k)/(1.+2.*k));
    }
  `;
  const dibujo = `
    vec2 lados=rocks.z>0.?tableSpan.yx:tableSpan;
    vec2 campo=paperPoint(local.xy)/lados;
    if(lados.y>lados.x)campo=vec2(campo.y,1.-campo.x);
    vec2 trazo=extender(campo-.5);
    trazo-=encuadre.zw*(1.-smoothstep(.17,.43,max(abs(trazo.x),abs(trazo.y))));
    vec3 suelo=texture(jade,clamp(.5+trazo,.001,.999),-.4).rgb;
    // En un pasillo largo la veta no debe convertirse en rayas. Completar
    // el tramo sobrante con el grano de cada losa, teñido por la propia lámina.
    if(max(encuadre.x,encuadre.y)>1.24){
      vec2 d=min(abs(campo-.5),.5-abs(campo-.5))*encuadre.xy;
      float fondo=smoothstep(.235,.417,max(d.x,d.y))*smoothstep(1.24,1.8,max(encuadre.x,encuadre.y));
      vec3 tono=textureLod(jade,vec2(.5),9.).rgb;
      float grano=dot(t,vec3(.27,.62,.11))-.35;
      suelo=mix(suelo,tono*(1.+grano*1.35),fondo);
    }
    t=suelo*vec3(.895,.895,.905);
    strata=.65+(strata-.65)*.34+(dot(suelo,vec3(.25,.62,.13))-.41)*paraje.x;
  `;
  const acabado = `
    // Reflejo rasante del hielo y luz entre las grietas del basalto.
    float libre=${globalThis.velasDeMesa ? '1.-cielo' : '1.'};
    if(paraje.y>0.){
      float escarcha=smoothstep(.35,.68,t.g)*.55+.45;
      col+=vec3(.65,.85,1.)*libre*escarcha*ao*(.028*env+.075*pow(spec,14.)+.17*fresnel);
    }
    if(paraje.z>0.){
      float brasa=smoothstep(.18,.56,t.r-t.b)*smoothstep(.34,.83,t.r);
      col+=libre*brasa*vec3(.27,.12,.021);
    }
  `;
  return {
    cual: 'suelo',
    muestra,
    terreno,
    nombres: ['paraje', 'encuadre'],
    shader: { funciones, dibujo, acabado },
    enviar(gl, u) {
      const largo = Math.max(view.cols, view.rows);
      const corto = Math.min(view.cols, view.rows);
      const alto = Math.min(corto, largo / 1.5);
      const ancho = 1.5 * alto;
      const ancla = anclas[actual];
      const hielo = actual === 'hielo';
      gl.uniform4f(
        u.encuadre,
        largo / ancho,
        corto / alto,
        ancla ? apartar(largo, ancho, ancla[0]) : 0,
        ancla ? apartar(corto, alto, ancla[1]) : 0
      );
      gl.uniform3f(u.paraje, hielo ? 0.49 : 1.53, +hielo, +(actual === 'lava'));
    },
    get resumen() {
      return { cual: 'suelo', suelo: actual };
    },
  };
})();
