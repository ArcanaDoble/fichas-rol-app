// Las piezas están modeladas en unidades de losa. Cada corte se hace antes de
// subir la malla a la GPU. Al levantar una losa, su trozo sube con ella.
globalThis.centroDeMesa ??= (() => {
  const params = new URLSearchParams(location.search);
  const tableros = {
    ruinas: {
      nombre: 'A · Ruinas',
      modelo: 'cantera-ruinas',
      capas: 8,
      clima: 0,
      ojo: [-0.544, -0.377],
    },
    bosque: {
      nombre: 'B · Bosque',
      modelo: 'cantera-ruinas',
      capas: 8,
      clima: 1,
      piezas: [5, 6, 2, 7, 4],
    },
    roca: {
      nombre: 'C · Roca',
      modelo: 'cantera-roca',
      capas: 5,
      clima: 2,
      ojo: [-0.137, 0.132],
    },
    hielo: { nombre: 'D · Hielo', modelo: 'cantera-hielo', capas: 5, clima: 3 },
    lava: { nombre: 'E · Lava', modelo: 'cantera-lava', capas: 5, clima: 4 },
  };
  let pedido = params.get('tablero');
  if (!Object.hasOwn(tableros, pedido)) return undefined;
  const nombres = Object.keys(tableros);
  const vecino = (paso) =>
    nombres[(nombres.indexOf(pedido) + paso + nombres.length) % nombres.length];
  const muestra = params.get('muestra') === 'relieve' && {
    get nombre() {
      return tableros[pedido].nombre;
    },
    get siguiente() {
      return tableros[vecino(1)].nombre;
    },
    get anterior() {
      return tableros[vecino(-1)].nombre;
    },
    alternar(atras = false) {
      pedido = vecino(atras ? -1 : 1);
    },
  };
  let activo, moldes, estadistica;
  function elegir(nombre) {
    if (!Object.hasOwn(tableros, nombre)) return;
    pedido = nombre;
    return tableros[pedido];
  }
  for (const ficha of Object.values(tableros)) ficha.atlas = [];
  function terreno(t) {
    if (pedido !== activo) {
      const ficha = tableros[pedido];
      const talla = esculturasVelada.consultar(ficha);
      if (talla) {
        activo = pedido;
        moldes = ficha.piezas
          ? ficha.piezas.map((i) => talla.modelos[i])
          : talla.modelos;
      }
    }
    return relieveDeZonas.paper('cantera-grano', t);
  }
  function retirar() {
    estadistica = { tablero: pedido, cubierto: true, piezas: 0, triangulos: 0 };
  }
  // Conservar los cuatro biseles del molde de Blender y sustituir sólo la
  // tapa plana por anillos de piedra irregulares. El metal apoya a cota cero
  // en el centro. Alrededor, la tierra desciende entre los pequeños lomos.
  function labrar({ cortes, indices, canto }, n) {
    const cerca = n === 12;
    const divisiones = cerca ? 6 : 2,
      vueltas = cerca ? 6 : 3;
    const triangulos = indices.slice(3 * (n - 2));
    const perimetro = cortes.slice(canto);
    const anillo = [];
    for (const [j, a] of perimetro.entries()) {
      const b = perimetro[(j + 1) % n];
      const pasos = Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.1 ? divisiones : 1;
      for (let k = 0; k < pasos; k++) {
        anillo.push(a.map((p, l) => p + ((b[l] - p) * k) / pasos));
      }
    }
    const cara = cortes.slice(0, canto).concat(anillo);
    let anterior = canto;
    for (let i = 1; i <= vueltas; i++) {
      const inicio = cara.length;
      const r = 1 - i / (vueltas + 1);
      for (const [j, a] of anillo.entries()) {
        const p = a.slice();
        for (const eje of [0, 1, 6, 7]) p[eje] = 0.5 + (a[eje] - 0.5) * r;
        cara.push(p);
        const sig = (j + 1) % anillo.length;
        triangulos.push(
          anterior + j,
          anterior + sig,
          inicio + j,
          inicio + j,
          anterior + sig,
          inicio + sig
        );
      }
      anterior = inicio;
    }
    for (let j = 0; j < anillo.length; ++j)
      triangulos.push(
        anterior + j,
        anterior + ((j + 1) % anillo.length),
        cara.length
      );
    cara.push([0.5, 0.5, 0, 0, 0, 1, 0.5, 0.5]);
    // Compartir los perfiles entre todas las losas. Ni el zoom ni los gestos
    // de selección vuelven a generar los vértices.
    const variantes = Array.from({ length: 8 }, (_, k) => {
      const giro = k % 4;
      function cota(a, b) {
        const x = k < 4 ? a : 1 - b,
          y = k < 4 ? b : 1 - a;
        const radio = Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5));
        const suelo = Math.min(
          1,
          Math.max(0, (radio - 0.11) * 5.5),
          Math.max(0, (0.4815 - radio) * 14)
        );
        const veta =
          0.5 +
          0.24 * Math.cos(21 * x + 13 * y + 3 * giro) +
          0.17 * Math.sin(16 * y - 18 * x + giro) +
          0.09 * Math.sin(25 * y + 12 * giro);
        return -0.024 * veta * suelo;
      }
      return cara.map((p, j) => {
        if (j < canto + anillo.length) return p;
        const [x, y] = p;
        const nx = (cota(x - 0.035, y) - cota(x + 0.035, y)) / 0.07;
        const ny = (cota(x, y - 0.035) - cota(x, y + 0.035)) / 0.07;
        const norma = Math.hypot(nx, ny, 1);
        return [
          x,
          y,
          cota(x, y),
          nx / norma,
          ny / norma,
          1 / norma,
          p[6],
          p[7],
        ];
      });
    });
    return { cortes: cara, indices: triangulos, canto, variantes };
  }

  function recortar(cara, eje, corte, signo) {
    const nueva = [];
    let a = cara.at(-1);
    for (const b of cara) {
      const fueraA = (a[eje] - corte) * signo < 0;
      const fueraB = (b[eje] - corte) * signo < 0;
      if (fueraA !== fueraB) {
        const t = (corte - a[eje]) / (b[eje] - a[eje]);
        const v = a.map((r, j) => r + (b[j] - r) * t);
        v[eje] = corte;
        nueva.push(v);
      }
      if (!fueraB) nueva.push(b);
      a = b;
    }
    return nueva;
  }
  // Una misma figura puede cruzar varias losetas, también en mesas
  // impares. Las normales y la pátina se interpolan en los planos de corte.
  function colocar(
    modelo,
    x,
    y,
    escala,
    giro,
    vertical,
    alto,
    ancho,
    esquina = false
  ) {
    const { vertices: v, elements: e } = modelo;
    const c = Math.cos(giro),
      s = Math.sin(giro);
    // En el formato habitual las esquinas caben en una sola loseta.
    // Conservar los índices del molde evita recortar miles de triángulos
    // y crear un objeto por vértice en el hilo de los gestos.
    const margen = 0.017;
    const compacto = esquina ? new Float32Array(v.length) : null;
    const origen = esquina ? null : [];
    const col = vertical ? (y === 0 ? alto - 1 : 0) : x === 0 ? 0 : ancho - 1;
    const fila = vertical ? (x === 0 ? ancho - 1 : 0) : y === 0 ? 0 : alto - 1;
    const z = Math.min(1, escala),
      nz = Math.max(1, escala);
    for (let i = 0; i < v.length; i += 9) {
      // Blender trabaja con Y hacia el norte. En el móvil también cambian
      // los ejes. Los tres pasos usan la misma transformación para la normal.
      const u = x + escala * (c * v[i] + s * v[i + 1]),
        w = y + escala * (s * v[i] - c * v[i + 1]);
      const nx = c * v[i + 3] + s * v[i + 4],
        ny = s * v[i + 3] - c * v[i + 4];
      const px = vertical ? alto - w : u,
        py = vertical ? ancho - u : w;
      const dest = compacto ?? new Array(9);
      const at = esquina ? i : 0;
      dest[at] = px;
      dest[at + 1] = py;
      dest[at + 2] = v[i + 2] * z;
      dest[at + 3] = vertical ? -ny : nx;
      dest[at + 4] = vertical ? -nx : ny;
      dest[at + 5] = v[i + 5] * nz;
      dest[at + 6] = 2.1 + v[i + 8] + 0.8 * v[i + 6];
      dest[at + 7] = v[i + 7];
      dest[at + 8] = 11;
      if (!esquina) origen.push(dest);
      else if (
        px < col + margen ||
        px > col + 1 - margen ||
        py < fila + margen ||
        py > fila + 1 - margen
      ) {
        // En 2×2, o si un nuevo modelo desborda, se vuelve al corte exacto.
        return colocar(modelo, x, y, escala, giro, vertical, alto, ancho);
      }
    }
    if (compacto) return { vertices: compacto, elements: e };
    const puntos = [],
      indices = [],
      copia = new Map();
    function agregar(p) {
      if (!copia.has(p)) {
        copia.set(p, puntos.length / 9);
        puntos.push(...p);
      }
      return copia.get(p);
    }
    for (let k = 0; k < e.length; k += 3) {
      const a = origen[e[k]],
        b = origen[e[k + 1]],
        c = origen[e[k + 2]];
      const x0 = Math.min(a[0], b[0], c[0]),
        x1 = Math.max(a[0], b[0], c[0]);
      const y0 = Math.min(a[1], b[1], c[1]),
        y1 = Math.max(a[1], b[1], c[1]);
      for (let j = Math.floor(y0); j <= y1; ++j)
        for (let i = Math.floor(x0); i <= x1; ++i) {
          if (
            i < 0 ||
            j < 0 ||
            i >= (vertical ? alto : ancho) ||
            j >= (vertical ? ancho : alto)
          )
            continue;
          const xi = i + margen,
            xd = i + 1 - margen,
            ya = j + margen,
            yb = j + 1 - margen;
          if (x0 > xd || x1 < xi || y0 > yb || y1 < ya) continue;
          let tri = [a, b, c];
          if (x0 < xi) tri = recortar(tri, 0, xi, 1);
          if (x1 > xd) tri = recortar(tri, 0, xd, -1);
          if (y0 < ya) tri = recortar(tri, 1, ya, 1);
          if (y1 > yb) tri = recortar(tri, 1, yb, -1);
          for (let l = 2; l < tri.length; l++)
            indices.push(agregar(tri[0]), agregar(tri[l - 1]), agregar(tri[l]));
        }
    }
    if (puntos.length > 65535 * 9)
      throw Error('Demasiados vértices en una talla');
    return {
      vertices: new Float32Array(puntos),
      elements: new Uint16Array(indices),
    };
  }
  function colocarCentro(lado, punto, medida) {
    // Dejar el ojo del dragón y el ombligo de la concha fuera de la junta
    // incluso al pasar de un número par de losas a otro impar.
    if (!punto) return lado / 2;
    const ancla = lado * 0.5 + punto * medida;
    const resto = ancla - Math.round(ancla);
    const ajuste = Math.max(0, 0.118 * Math.min(1, medida) - Math.abs(resto));
    return lado / 2 + Math.sign(resto || 1) * ajuste;
  }
  function montar(t, textura, cols, rows, vertical) {
    if (!moldes) {
      estadistica = undefined;
      return;
    }
    const w = vertical ? rows : cols,
      h = vertical ? cols : rows;
    const estilo = tableros[activo];
    const centro = Math.min(
      1.3,
      1 + Math.max(0, Math.min(w, h) - 4) * 0.06,
      Math.min(w, h) * 0.217
    );
    const lado = Math.min(1, Math.min(w, h) * 0.24);
    const ojo = estilo.ojo;
    const plazas = [
      [
        colocarCentro(w, ojo?.[0], centro),
        colocarCentro(h, ojo?.[1], centro),
        centro,
        0,
      ],
      [0, 0, lado, 0],
      [w, 0, lado, Math.PI / 2],
      [w, h, lado, Math.PI],
      [0, h, lado, -Math.PI / 2],
    ];
    let triangulos = 0;
    for (let k = 0; k < plazas.length; k++) {
      const sub = estilo.piezas?.[k] ?? k;
      const modelo = moldes[k];
      const llave = ['cantera', estilo.modelo, sub, w, h, vertical].join('/');
      const talla = t.mesh(llave, {
        indexed: () => colocar(modelo, ...plazas[k], vertical, h, w, k > 0),
      });
      triangulos += talla.count / 3;
      t.add(talla, textura, vec(0, 0, 0), undefined, {
        tiles: true,
        carved: true,
      });
    }
    estadistica = { tablero: activo, triangulos, piezas: plazas.length };
  }

  const vertex = `
    if(kind==11&&st.x<1.5&&relief.x>0.){
      // La nueva losa cubre los surcos de la tierra.
      local.z-=point.z*relief.x;
    }else if(kind==11&&st.x>1.5){
      // Las mismas condiciones cubren la figura y su sombra.
      vec4 pisada=floor(texelFetch(tileLevels,ij+ivec2(0,${2 * ladoMaximo}),0)*255.+.5);
      if(relief.x>0.){
        local=vec3(vec2(ij)+.5,-.05);
      }else if(pisada.z>0.){
        vec2 delta=fract(point.xy)-.5-(pisada.xy-128.)/32.;
        float margen=length(delta)-pisada.z/64.;
        float presion=(mod(pisada.w,128.)/127.)*(1.-smoothstep(.006,.104,margen));
        local.z-=presion*(max(0.,point.z)+.007);
      }
    }
  `;
  const funciones = `
    uniform float clima;
    vec4 barro(vec2 p){
      // La textura de datos es periódica. Derivar antes de plegar para
      // que el cambio de mipmap no dibuje una línea en cada repetición.
      return textureGrad(jade,fract(p),dFdx(p),dFdy(p));
    }
    vec3 piedraTalla(int id){
      const vec3 paleta[48]=vec3[](
       vec3(.64,.58,.47),vec3(.35,.36,.33),vec3(.70,.62,.48),
       vec3(.88,.68,.34),vec3(.21,.17,.13),vec3(.46,.31,.21),
       vec3(.46,.29,.17),vec3(.38,.47,.19),vec3(.53,.60,.25),
       vec3(.73,.38,.16),vec3(.95,.86,.65),vec3(.91,.67,.22),
       vec3(.75,.68,.52),vec3(.65,.8,.75),vec3(.34,.38,.36),
       vec3(.33,.56,.63),vec3(.745,.844,.883),vec3(.179,.342,.413),
       vec3(.29,.25,.25),vec3(.96,.39,.11),vec3(.64,.38,.21),
       vec3(.57,.51,.42),vec3(.32,.54,.48),
       vec3(.667,.251,.125),vec3(.863,.765,.58),vec3(.976,.925,.769),
       vec3(.251,.384,.227),vec3(.584,.675,.333),vec3(.718,.471,.255),
       vec3(.282,.208,.145),vec3(.447,.514,.216),vec3(.769,.467,.196),
       vec3(.212,.522,.506),vec3(.58,.863,.796),vec3(.275,.333,.439),
       vec3(.753,.553,.231),vec3(.22,.486,.596),vec3(.655,.863,.898),
       vec3(.863,.902,.929),vec3(.188,.325,.29),vec3(.733,.204,.145),
       vec3(.404,.224,.165),vec3(.208,.169,.18),vec3(.929,.455,.067),
       vec3(.4,.322,.267),vec3(.522,.314,.192),vec3(.898,.612,.18),
       vec3(.643,.722,.329));
       return paleta[clamp(id,0,47)];
    }
  `;
  const dibujo = `
    vec2 suelo=paperPoint(local.xy);
    vec2 ir=suelo+local.z*vec2(.31,.76);
    vec4 gr=barro(mat2(.43,.21,-.21,.43)*ir);
    vec4 v=barro(mat2(-.18,.081,.081,.18)*ir);
    float terron=(gr.g-.5)+.37*(gr.a-.6);
    float polvo=gr.a-.6;
    float grano=(gr.r-.5)*.49+(v.g-.5)+.74*terron;
    if(uv.x>1.5){
      int id=int(floor(uv.x))-2;
      float tinte=(fract(uv.x)-.5)*1.25;
      float sombra=.37+.63*uv.y;
      float cal=smoothstep(.57,.84,v.b);
      float limo=smoothstep(.53,.91,gr.r*.64+v.g*.27+gr.a*.3-.7*local.z);
      t=piedraTalla(id);
      float rugoso=1.;
      // Poros de la caliza y trazo de la corteza. La coordenada continúa
      // sobre caras verticales y biseles sin sumar otro mapa de textura.
      vec4 poro=barro(mat2(1.81,-.43,.57,1.42)*ir+vec2(.15,.83));
      float grumo=(poro.g-.45)+.65*(poro.a-.59);
      float juntaFina=smoothstep(.41,.86,poro.b+.18*grumo);
      if(id<3 || id==21) {
        float rota=1.-smoothstep(.006,.034,local.z);
        vec3 liquen=vec3(.27,.295,.125)*(.75+.46*gr.g);
        t=mix(t,liquen,limo*(.23+rota*.50));
        if(id==1)t=mix(t,vec3(.51,.43,.325),.63);
        if(id==2)t=mix(t,vec3(.49,.472,.38),.53);
        t*=1.+.17*cal-.17*smoothstep(.70,.94,gr.b);
        t*=1.+.19*grumo-.29*juntaFina;
      }else if(id==6 || id==45 || id==29) {
        vec4 fibra=barro(vec2(1.23*suelo.x+1.37*suelo.y+.11*local.z+.028*polvo,.63*local.z-.06*suelo.y));
        float musgo=smoothstep(.63,.91,.39*poro.r+.42*gr.g+.17*gr.r+.18*(1.-uv.y));
        if(id==6)t*=vec3(.79,.81,.76);
        t=mix(t,vec3(.28,.339,.126),.78*musgo);
        t*=.86+(.39*fibra.g+.14*gr.g-.21*fibra.b)+.15*grumo-.22*juntaFina;
      }else if((id>=7&&id<=11)||id==26||id==27||id==30||id==47){
        rugoso=.43;
        t=mix(t,t*vec3(1.25,1.19,.86),.72*gr.r);
        if(id==8||id==7)t*=vec3(.87,.971,.96);
        t*=.96+.15*grumo+.10*poro.r;
        if(id==30)t*=.93+.28*grumo+.23*gr.r;
      }else if(id==23 || id==31 || id==40){
        t*=vec3(1.08,.97,.94)*(.93+.12*poro.r);
        rugoso=.26;
      }else if(id==24||id==25||id==28||id==46){
        t*=.86+.15*poro.g+.12*gr.g;
        rugoso=.48;
      }else if(id==14){
        float veta=smoothstep(.59,.87,gr.b+.15*grumo);
        float esquisto=barro(mat2(1.13,.09,-.36,1.8)*vec2(ir.x,ir.y+local.z*1.72)).a;
        t=mix(t*vec3(.77,.85,.904),vec3(.52,.61,.57),veta*.56);
        t*=.854+.33*esquisto+.153*grumo;
        rugoso=.86;
      }else if(id==32||id==33||id==34){
        // Inclusiones bajo las caras pulidas y bandas blancas de crecimiento.
        float corte=local.z+.22*ir.x+.057*grumo;
        float capas=barro(vec2(.156*ir.y,2.4*corte)).a;
        float veta=smoothstep(.69,.94,poro.b+.19*grumo);
        float alto=smoothstep(.054,.26,local.z);
        vec3 centro=vec3(.071,.23,.234);
        if(id==34)centro=vec3(.092,.12,.194);
        t=mix(centro,t,clamp(.19+.64*alto+.29*capas+.27*tinte,0.,1.));
        t+=vec3(.36,.52,.45)*(.075+.33*veta+.16*capas);
        t*=.93+.18*grumo;
        rugoso=.23;
      }else if(id==35){
        t*=.78+.54*gr.g;
        rugoso=.28;
      }else if(id==12) {
        float seco=smoothstep(.43,.88,gr.r+.18*v.g);
        t=mix(vec3(.415,.467,.414),vec3(.787,.727,.556),seco);
      }else if(id==13||id==15||id==16||id==17){
        rugoso=.35;
        t+=vec3(.048,.084,.09)*(.51+grano);
        if(id==15 || id==16) {
          float nieve=smoothstep(.046,.21,local.z);
          t*=.78+.12*nieve+.059*cal+polvo*.075;
          if(id==15)t=mix(t,vec3(.47,.619,.674),.21);
        }
      }else if(id==36||id==37){
        float banda=barro(vec2(dot(ir,vec2(.26,.12)),2.73*local.z+.51*ir.x+.054*polvo)).a;
        float rotura=smoothstep(.57,.84,poro.b+.18*grumo);
        vec3 fondo=vec3(.086,.203,.36);
        float estrato=clamp(.24+.44*smoothstep(.037,.278,local.z)+.48*banda+.14*tinte,0.,1.);
        t=mix(fondo,t,estrato);
        t*=.78+.12*gr.g+.17*banda+.14*grumo;
        t+=vec3(.18,.306,.316)*(.047+.37*rotura);
        rugoso=.21;
      }else if(id==38){
        float ventisca=smoothstep(.24,.74,.36*poro.r+.51*gr.g+.11*gr.b);
        t=mix(vec3(.516,.631,.719),vec3(.796,.849,.902),clamp(.31+.37*ventisca+.29*tinte+.31*uv.y,0.,1.));
        t*=.93+.047*grumo;
        rugoso=.24;
      }else if(id==39){
        t*=vec3(1.,1.18,.997)*(.95+.22*grumo+.21*poro.r);
        rugoso=.48;
      }else if(id==18){
        // Escoria porosa en los cantos. Lumbre reflejada en el basalto.
        float costra=smoothstep(.42,.71,gr.r+.43*polvo+.16*v.g);
        float reflejo=1.-smoothstep(.017,.077,local.z);
        vec3 sombraCaliente=vec3(.33,.094,.035)*reflejo*(1.-smoothstep(.05,.42,uv.y));
        t=mix(vec3(.182,.157,.147),vec3(.371,.31,.267),costra*.5+cal*.23);
        t+=sombraCaliente+vec3(.08,.017,.007)*cal;
        rugoso=.87;
      }else if(id==41||id==42||id==44){
        float hueco=1.-smoothstep(.017,.113,local.z);
        float poroLava=smoothstep(.35,.8,gr.r+.31*grumo+.21*polvo);
        float grieta=smoothstep(.70,.927,poro.b+.19*polvo+.16*grumo);
        float ascua=(id==41?.65:.27)*(.36+.64*hueco);
        vec3 reflejo=vec3(.664,.096,.011)*ascua;
        t=mix(vec3(.12,.098,.106),vec3(.384,.302,.277),poroLava);
        if(id==44)t+=vec3(.111,.077,.064);
        t*=.94+.34*grumo+.28*terron-.35*grieta;
        t+=reflejo*(.59+.69*poroLava+.76*grieta);
        rugoso=.86;
      }else if(id==43){
        float incandescencia=clamp(.673+1.51*tinte+.74*grumo+.46*terron-.45*juntaFina,0.,1.);
        t=mix(vec3(.58,.018,.002),vec3(1.,.452,.021),incandescencia);
        t+=vec3(.035,.30,.156)*smoothstep(.56,1.,incandescencia);
        sombra=.76+.24*uv.y;
        rugoso=.38;
      }else if(id==19){
        t=mix(vec3(.62,.102,.018),vec3(1.,.616,.084),clamp(.58+grano+.35*tinte,0.,1.));
        rugoso=.28;
      }else if(id==3) {
        filigree=.96;alloyRose=1.;rugoso=.34;
      }
      t*=sombra*(.95+tinte*.83+(.27*grano+.28*polvo)*rugoso);
      strata=.64+(.36*grano+.35*polvo)*rugoso;
    }else{
      vec2 tabla=rocks.z>0.?tableSpan.yx:tableSpan;
      vec2 borde=min(suelo,tabla-suelo);
      vec2 cruce=suelo-tabla*.5;
      float radio=length(cruce);
      float vetaP=dot(t,vec3(.27,.62,.11))-.35;
      float valle=v.r*.68+.21*gr.r+.43*grano;
      float vereda=abs(cruce.y+.32*cruce.x);
      float senda=1.-smoothstep(.12,.95,vereda+.46*(v.r-.5)+.21*grano);
      float marco=min(borde.x,borde.y);
      float angulo=length(borde);
      float claro=smoothstep(.20,.55,.31*marco+.47*angulo+.21*(v.g-.5));
      float orilla=1.-smoothstep(.02,.73,marco+.33*(v.r-.5)+.15*grano);
      float lado=1.-smoothstep(.31,1.26,angulo+.32*(v.g-.5)+.23*grano);
      float manchas=lado*.53+orilla*.34+valle*.71-senda*.13;
      if(clima<2.){
      float musgo=smoothstep(.50,.83,manchas);
      float brote=smoothstep(.61,.89,gr.g+.36*polvo+.36*(v.r-.5));
      float terra=.5+.46*(v.r-.5)+.39*grano;
      float vis=.78+.21*claro+.075*senda-.10*orilla;
      float onda=1.-smoothstep(.03,.24,abs(radio-.81));
      vec3 arena=mix(vec3(.31,.227,.162),vec3(.713,.557,.379),.18+.64*terra);
      vec3 verde=mix(vec3(.175,.20,.10),vec3(.385,.41,.178),.19+.45*terra+.3*brote);
      if(clima==1.){
        musgo=smoothstep(.35,.76,manchas+.19*(1.-senda));
        onda=0.;
      }
      t=mix(arena,verde,musgo);
      vec4 dosel=barro(mat2(.238,.12,-.12,.238)*suelo+vec2(.429,.976));
      float sol=smoothstep(.61,.86,dosel.r+.41*dosel.g+.13*grano-.23);
      float sombraRama=smoothstep(.22,.62,dosel.r*.6+.32*dosel.g+.08*gr.r);
      t*=mix(.78,1.05,sombraRama)+vec3(.34,.32,.28)*sol;
      t*=vis*(1.+vetaP*.66+.16*polvo-.11*onda-.06*(1.-senda));
      t+=vec3(.11,.092,.057)*brote*.59;
      strata=.65+.23*(strata-.65)+.39*grano+.40*polvo+.20*(v.g-.5);
      }else{
      vec4 plana=barro(mat2(.182,.36,-.331,.77)*suelo+vec2(.07,.49));
      float escama=plana.r-.5;
      float junta=smoothstep(.57,.88,plana.b);
      float filo=smoothstep(.63,.91,v.b);
      float cresta=clamp(.42+escama*.74+.51*grano+.38*vetaP,0.,1.);
      if(clima==2.){
        // Capas de roca en la misma dirección en todas las piedras.
        vec3 esquisto=mix(vec3(.215,.25,.24),vec3(.445,.511,.468),cresta);
        float sedimento=sin((plana.r*.43+v.r*.58+plana.g*.053)*12.6);
        float oxido=smoothstep(.65,.94,manchas+.29*plana.r);
        vec3 granate=vec3(.168,.107,.026)*(oxido+.64*filo);
        t=esquisto*(1.+.123*sedimento+.12*terron)+granate;
        t+=vec3(.065,.067,.060)*(junta+filo*.5+.7*polvo);
        t*=.78+.22*claro-.11*orilla;
        strata=.57+.38*grano+.34*escama+.28*polvo+.16*junta;
      }else if(clima==3.){
        // El hielo profundo es verde. La escarcha se acumula en los márgenes.
        float lago=smoothstep(.32,.89,lado*.39+orilla*.31+v.r*.54+gr.g*.17);
        float fractura=smoothstep(.58,.98,v.b)*(1.-smoothstep(.42,.87,gr.r));
        vec3 frio=mix(vec3(.129,.262,.312),vec3(.334,.516,.548),cresta+.19*v.r);
        frio+=vec3(.04,.051,.056)*(junta+plana.g-.5);
        t=mix(frio,vec3(.697,.796,.815),lago*.76);
        t+=vec3(.14,.203,.219)*fractura;
        float grieta=abs(cruce.y+.32*cruce.x-.08*sin(4.*cruce.x));
        t*=1.-.24*(1.-smoothstep(.02,.39,grieta))*(1.-smoothstep(.58,1.66,radio));
        t+=.053*(plana.g-.5)+.095*polvo;
        strata=.55+.15*grano+.16*polvo+.27*fractura+.35*lago;
      }else{
        float azufre=smoothstep(.33,.9,orilla*.36+v.r*.43+grano*.19+lado*.32);
        vec3 basalto=mix(vec3(.201,.194,.197),vec3(.391,.356,.341),cresta);
        t=basalto*(.926+.154*grano+.17*vetaP-.14*junta-.14*filo);
        t+=vec3(.223,.068,.015)*azufre;
        float brasa=smoothstep(.22,.91,lado*.67+orilla*.35+.46*terron+.14*v.g);
        float corriente=abs(cruce.y-.432*cruce.x-.13*sin(4.*cruce.x));
        float vivo=(1.-smoothstep(.09,.58,corriente))*(1.-smoothstep(.29,1.76,radio));
        t+=vec3(.140,.037,.006)*vivo+vec3(.116,.032,0.)*brasa;
        brasa=max(brasa,.44*vivo);
        float vena=smoothstep(.51,.89,gr.b)*brasa;
        t+=vec3(.77,.207,.026)*vena;
        strata=.62+.24*escama+.53*grano+.35*polvo-.21*junta-.21*filo;
      }
      }
    }
  `;
  return {
    cual: 'cantera',
    muestra,
    terreno,
    montar,
    labrar,
    elegir,
    retirar,
    nombres: ['clima'],
    shader: {
      funciones,
      dibujo,
      vertex,
      acabado: `
      int mineralTalla=int(floor(uv.x))-2;
      if((clima==3.&&mineralTalla<18)||mineralTalla==13){
        float cristal=uv.x>1.5?1.:.37;
        float nacar=pow(spec,29.)*.43+fresnel*.23;
        col+=vec3(.55,.78,.85)*cristal*(.098*env+nacar*.75);
      }
      if(mineralTalla==23||mineralTalla==40){
        col+=vec3(.97,.64,.41)*(.36*pow(spec,34.)+.057*fresnel);
      }
      if(mineralTalla==26||mineralTalla==27||mineralTalla==8||mineralTalla==30)
        col+=vec3(.61,.74,.19)*(.064*fresnel+.039*(1.-l))*uv.y;
      if(mineralTalla>=32&&mineralTalla<=34){
        vec3 reflejo=pow(spec,29.)*.55+.136*env+fresnel*.37;
        col+=vec3(.64,.98,.93)*(.56+.44*uv.y)*reflejo;
      }
      if(mineralTalla==35)col+=vec3(.94,.724,.33)*(.42*pow(spec,12.)+.29*fresnel+.13*env);
      if(mineralTalla==36||mineralTalla==37){
        vec3 destello=.42*pow(spec,36.)+.061*env+fresnel*.231;
        col+=vec3(.491,.816,.92)*destello;
      }
      if(mineralTalla==38){
        col=mix(col,vec3(.76,.823,.878),.136*uv.y);
        col+=vec3(.057,.104,.129)*(1.-l);
        col=col*(1.-.52*max(0.,col.b-.89));
      }
      if(mineralTalla==41||mineralTalla==42){
        float brasa=(1.-smoothstep(.021,.162,local.z))*(1.-.84*uv.y);
        col+=vec3(.43,.079,.014)*brasa*(mineralTalla==41?1.:.34);
      }
      if(mineralTalla==43){
        float llama=clamp(fract(uv.x)*1.57-.29,0.,1.);
        col+=vec3(.44,.037,.004)+vec3(.29,.181,.019)*llama;
      }
      if(mineralTalla==19)col+=vec3(.53,.13,.021)*t.r;
      if(clima==4.&&mineralTalla==18)col+=vec3(.15,.024,.002)*(1.-smoothstep(.1,.77,uv.y));
    `,
      canto: `
      vec3 ribete=clima<2.?vec3(.31,.23,.145):clima==2.?vec3(.258,.292,.272):clima==3.?vec3(.27,.465,.596):vec3(.254,.215,.199);
      t=ribete*(.64+.92*dot(t,vec3(.27,.62,.11)));
    `,
    },
    enviar(gl, u) {
      gl.uniform1f(u.clima, tableros[activo || pedido].clima);
    },
    get resumen() {
      return estadistica || { tablero: pedido, cargando: true };
    },
  };
})();
