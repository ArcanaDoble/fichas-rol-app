// Lectura de las tallas de Velada en la mesa de estudio. Ningún acceso a la partida.
import * as T from '/motor/three.module.min.js';

export const grupo = (...hijos) => {
  const g = new T.Group();
  for (const hijo of hijos) g.add(hijo);
  return g;
};
export function solido(geom, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geom, mat);
  o.castShadow = o.receiveShadow = true;
  o.position.set(x, y, z);
  return o;
}
export function pintar(w, h, draw) {
  const lienzo = document.createElement('canvas');
  lienzo.width = w;
  lienzo.height = h;
  draw(lienzo.getContext('2d'), w, h);
  const t = new T.CanvasTexture(lienzo);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const difusa = pintar(96, 96, (ctx) => {
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [at, color] of [
    [0, '#1c0903'],
    [0.47, '#140801df'],
    [0.71, '#160d035d'],
    [1, '#18080000'],
  ])
    g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
});
const contacto = new T.MeshBasicMaterial({
  map: difusa,
  transparent: true,
  depthWrite: false,
  opacity: 0.76,
});
const plano = new T.PlaneGeometry();
export function sombra(w, h, z = 0.001, x = 0, y = 0) {
  const sombra = new T.Mesh(plano, contacto);
  sombra.position.set(x, y, z);
  sombra.scale.set(w, h, 1);
  return sombra;
}

export async function leer(url, tipo = 'arrayBuffer') {
  const r = await fetch(url);
  if (!r.ok) throw new Error('No se pudo leer ' + url + ' (' + r.status + ')');
  return r[tipo]();
}

export async function tinte(blob) {
  const t = new T.Texture(
    await createImageBitmap(blob, {
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    })
  );
  t.colorSpace = T.SRGBColorSpace;
  t.flipY = false;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
export const materia = (color, roughness = 0.76, metalness = 0, extra = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });

// Las paredes y los herrajes comparten una pátina anclada a la pieza. En los
// cantos se sigue la fibra horizontal y en la curva del asa se mezcla sin costura.
function labrado(m, mapa, madera = false) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.pigmentoLocal = { value: mapa };
    shader.vertexShader =
      'varying vec3 posTalla;\nvarying vec3 normalTalla;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nposTalla=position;normalTalla=normal;'
      );
    shader.fragmentShader =
      'varying vec3 posTalla;\nvarying vec3 normalTalla;\nuniform sampler2D pigmentoLocal;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
        #include <color_fragment>
        vec3 p=posTalla;
        float lado=smoothstep(.35,.8,abs(normalTalla.x));
        #ifdef VETA
          float a=texture2D(pigmentoLocal,p.xz*vec2(.8,2.4)+.47).r;
          float b=texture2D(pigmentoLocal,p.yz*vec2(.8,2.4)+.41).r;
          float marca=clamp((mix(a,b,lado)-.141)*5.,-.42,.48);
        #else
          vec2 uvLocal=p.xy+vec2(.52,-.72)*p.z+.5;
          float a=texture2D(pigmentoLocal,uvLocal*1.56).r;
          float b=texture2D(pigmentoLocal,uvLocal*4.8).r;
          float marca=clamp((a*.61+b*.39-.046)*14.,-.36,.28);
        #endif
        diffuseColor.rgb*=1.+marca;
      `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-.39*marca,.24,.94);`
        );
  };
  if (madera) m.defines = { ...m.defines, VETA: 1 };
  return m;
}

// El cristal combina una ventana reflejada con una zona sumergida. La superficie
// cambia de inclinación al mover el frasco. Se evalúa sobre las caras del vidrio.
function vidrio(color, mapa, vaiven) {
  const m = materia(color, 0.2, 0.15, { map: mapa, side: T.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.vaiven = vaiven;
    shader.uniforms.centroFrasco = { value: color === 0xea161e ? 0.36 : 0.018 };
    shader.vertexShader =
      'varying vec3 botella;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nbotella=position;'
      );
    shader.fragmentShader =
      'varying vec3 botella;\nuniform float vaiven;\nuniform float centroFrasco;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          /* glsl */ `
        vec3 grano=texture2D(map,fract(vMapUv*1.52)).rgb;
        float nivel=centroFrasco+vaiven*(botella.x+.27*botella.y)+.014*sin(8.*botella.y+vaiven*5.);
        float nervio=abs(botella.x+.115+.028*botella.y+.063*vaiven);
        float chispas=1.-smoothstep(.0,.015,nervio);
        float rizo=.68+.32*cos(4.5*botella.y-2.9*botella.x+vaiven*3.);
        float luzClara=smoothstep(.03,.111,botella.z-centroFrasco);
        float borde=1.-smoothstep(.0,.015,abs(botella.z-nivel));
        diffuseColor.rgb *= (.15+1.87*grano.r)*(.66+1.15*(1.-smoothstep(nivel-.013,nivel+.013,botella.z)));
        diffuseColor.rgb *= .53+1.17*smoothstep(-.02,.16,abs(botella.x+.04));
        diffuseColor.rgb += borde*vec3(.39,.19,.05);
      `
        )
        .replace(
          '#include <opaque_fragment>',
          /* glsl */ `
        vec3 n=normalize(normal);
        float bisel=pow(1.-clamp(n.z,0.,1.),2.);
        vec3 reflejo=reflect(vec3(0.,0.,-1.),n);
        vec2 v=reflejo.xy-vec2(-.49,.62);
        float alf=1.-smoothstep(.09,.156,length(v*vec2(1.0,.56)));
        float anillo=smoothstep(.72,.79,n.z)*(1.-smoothstep(.79,.84,n.z));
        outgoingLight=outgoingLight*(.86+.74*smoothstep(-.05,.81,-reflejo.y))
          +(.25*anillo*smoothstep(.12,.90,n.x-.41*n.y)+.176*bisel+.79*alf)*vec3(1.,.91,.73);
        outgoingLight+=vec3(.69,.66,.54)*chispas*luzClara*rizo*(.24+.19*sin(32.*botella.y+vaiven*2.7));
        outgoingLight+=diffuse*(.014+1.1*pow(max(0.,dot(n,normalize(vec3(.48,-.71,.56)))),18.));
        #include <opaque_fragment>
      `
        );
  };
  return m;
}

// Las piezas de latón comparten pátina. Agrupar sólo materiales con el
// mismo mapa y sombreado evita un dibujo por pigmento y otro por su sombra.
// Color lineal, rugosidad y metalicidad se conservan por vértice.
const lotes = new WeakMap();
export function unificar(...acabados) {
  const modelo = acabados[0];
  const lote = modelo.clone();
  lote.vertexColors = true;
  lote.color.setHex(0xffffff);
  lote.roughness = lote.metalness = 1;
  lote.customProgramCacheKey = () => modelo.customProgramCacheKey() + ':pigmentos';
  lote.onBeforeCompile = (shader, motor) => {
    modelo.onBeforeCompile(shader, motor);
    shader.vertexShader =
      'attribute vec2 acabado; varying vec2 superficie;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsuperficie=acabado;'
      );
    shader.fragmentShader =
      'varying vec2 superficie;\n' +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor *= superficie.x;'
        )
        .replace(
          '#include <metalnessmap_fragment>',
          '#include <metalnessmap_fragment>\nmetalnessFactor *= superficie.y;'
        );
  };
  for (const m of acabados) lotes.set(m, lote);
}

// Un intervalo por material. Los índices conservan el orden del triángulo original.
export function tallar(vertices, normales, uv, capas, indices, tintas) {
  const geom = new T.BufferGeometry();
  for (const [key, arr, n] of [
    ['position', vertices, 3],
    ['normal', normales, 3],
    ['uv', uv, 2],
  ])
    geom.setAttribute(key, new T.BufferAttribute(arr, n));
  const tramos = new Map(),
    paleta = [];
  const tintado = Object.values(tintas).some((t) => lotes.has(t));
  if (tintado) {
    const rgb = new Uint16Array(capas.length * 3);
    const acabado = new Uint16Array(capas.length * 2);
    for (let i = 0; i < capas.length; i++) {
      const m = tintas[capas[i]];
      if (!m || !lotes.has(m)) continue;
      rgb[i * 3] = Math.round(65535 * m.color.r);
      rgb[i * 3 + 1] = Math.round(65535 * m.color.g);
      rgb[i * 3 + 2] = Math.round(65535 * m.color.b);
      acabado[i * 2] = Math.round(65535 * m.roughness);
      acabado[i * 2 + 1] = Math.round(65535 * m.metalness);
    }
    geom.setAttribute('color', new T.BufferAttribute(rgb, 3, true));
    geom.setAttribute('acabado', new T.BufferAttribute(acabado, 2, true));
  }
  for (let i = 0; i < indices.length; i += 3) {
    const pigmento = capas[indices[i]];
    const m = tintas[pigmento];
    if (!m) throw new Error('Falta el pigmento ' + pigmento);
    const k = lotes.get(m) || m;
    if (!tramos.has(k)) tramos.set(k, []);
    tramos.get(k).push(indices[i], indices[i + 1], indices[i + 2]);
  }
  let offset = 0;
  for (const [k, tramo] of tramos) {
    geom.addGroup(offset, tramo.length, paleta.length);
    paleta.push(k);
    indices.set(tramo, offset);
    offset += tramo.length;
  }
  geom.setIndex(new T.BufferAttribute(indices, 1));
  return solido(geom, paleta);
}
export function molde(n) {
  return [
    new Float32Array(3 * n),
    new Float32Array(3 * n),
    new Float32Array(2 * n),
    new Uint8Array(n),
  ];
}
export function piezas(buf, tintas, limite = Infinity, omitir = null) {
  const v = new DataView(buf),
    out = [];
  if (v.getUint32(0) !== 0x56454c31) throw new Error('Talla incompatible');
  let at = 8;
  const u16 = () => {
    at += 2;
    return v.getUint16(at - 2, true);
  };
  for (let j = 0; j < Math.min(limite, v.getUint16(4, true)); j++) {
    const n = v.getUint32(at, true),
      r = v.getUint32(at + 4, true);
    at += 8;
    if (omitir?.has(j)) {
      // VEL1 conserva el índice de cada grupo. Saltar sus vértices e índices
      // evita montar geometría de herramientas que sólo existen en el taller.
      at += n * 17 + r * 2;
      out.push(null);
      continue;
    }
    const [p, d, t, c] = molde(n);
    const indices = new Uint16Array(r);
    for (let i = 0; i < n; i++) {
      for (let f = 0; f < 3; f++, at += 2) p[3 * i + f] = v.getInt16(at, true) / 16384;
      for (let f = 0; f < 3; f++, at += 2) d[3 * i + f] = v.getInt16(at, true) / 32767;
      t[2 * i] = u16() / 65535;
      t[2 * i + 1] = u16() / 65535;
      c[i] = v.getUint8(at++);
    }
    for (let i = 0; i < r; i++) indices[i] = u16();
    out.push(tallar(p, d, t, c, indices, tintas));
  }
  return out;
}

// La tapa y la aldaba rotan en sus pasadores reales. Los tres cuerpos usan la
// misma textura empaquetada que en el cofre que se aprobó sobre la mesa.
async function montarCofre(buf) {
  const v = new DataView(buf);
  const cuentas = [0, 4, 8].map((i) => v.getUint32(i, true));
  const juntas = Array.from({ length: 8 }, (_, i) => v.getFloat32(12 + i * 4, true));
  const mapa = await tinte(
    new Blob([buf.slice(44 + cuentas.reduce((n, k) => n + 14 * k, 0))], { type: 'image/webp' })
  );
  const tintas = {};
  for (let i = 101; i <= 105; i++) {
    const color = [0xffffff, 0xefffff, 0xffffff, 0xd4e1d8, 0xd3c6b8][i - 101];
    tintas[i] = materia(color, 0.82, 0, {
      map: mapa,
      bumpMap: mapa,
      bumpScale: 0.75,
      side: T.DoubleSide,
    });
    // El canal alfa de la talla B contiene la altura de la incisión.
    tintas[i].onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        /texture2D\( bumpMap, ([^\n]+?) \).x/g,
        'texture2D( bumpMap, $1 ).a'
      );
    };
  }
  for (const [i, t] of [0x382820, 0x867261, 0xc3b194, 0x130b07].entries())
    tintas[i + 106] = materia(t, 0.53, 0.42, { side: T.DoubleSide });
  unificar(tintas[101], tintas[102], tintas[103], tintas[104], tintas[105]);
  unificar(tintas[106], tintas[107], tintas[108], tintas[109]);
  let at = 44;
  const [base, lid, hasp] = cuentas.map((n) => {
    const [p, d, t, c] = molde(n);
    const indices = new Uint16Array(n);
    for (let i = 0; i < n; i++, at += 14) {
      indices[i] = i;
      for (let f = 0; f < 3; f++) {
        p[i * 3 + f] = v.getInt16(at + 2 * f, true) / 60000;
        d[i * 3 + f] = v.getInt8(at + 6 + f) / 127;
      }
      c[i] = v.getUint8(at + 9);
      t[i * 2] = v.getUint16(at + 10, true) / 65535;
      t[i * 2 + 1] = v.getUint16(at + 12, true) / 65535;
    }
    return tallar(p, d, t, c, indices, tintas);
  });
  const cuerpo = grupo(base),
    tapa = grupo(),
    cierre = grupo();
  cuerpo.scale.y = -1;
  tapa.position.fromArray(juntas);
  lid.position.copy(tapa.position).negate();
  cierre.position.fromArray(juntas, 3).sub(tapa.position);
  hasp.position.fromArray(juntas, 3).negate();
  cuerpo.add(tapa);
  tapa.add(lid, cierre);
  cierre.add(hasp);
  const paso = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
  return {
    objeto: grupo(cuerpo),
    mover: (t) => {
      tapa.rotation.x = juntas[6] * paso(0.134, 1, t);
      cierre.rotation.x = juntas[7] * paso(0, 0.185, t) * (1 - paso(0.185, 0.67, t));
    },
  };
}
function asentar(o) {
  const caja = new T.Box3().setFromObject(o);
  const { x, y } = caja.getSize(new T.Vector3());
  const c = caja.getCenter(new T.Vector3());
  const base = grupo(o);
  o.position.set(-c.x, -c.y, -caja.min.z);
  base.scale.setScalar(1 / Math.max(x, y));
  return grupo(base);
}
export async function biblioteca(reducido = false, comparar = false) {
  const modelo = (f) => leer('/arte/' + (reducido ? 'ligero/' : '') + f + '.bin');
  const fotos = [
    'gaveta',
    'astrolabio', // El terciopelo interior de los aros comparte este atlas.
    ...(comparar ? ['bandolera'] : []),
    'nogal-de-mesa',
    'pizarra',
    'cinto',
    'peltre',
    'elixir',
    'moldura',
    'pano-del-estuche',
  ];
  const cargas = fotos.map((n) => leer('/arte/' + n + '.webp', 'blob').then(tinte));
  const [info, forjas, cofre, frasco, pergamino, venda, imagenes, planos, engastes] =
    await Promise.all([
      leer('/arte/forjas.json', 'json'),
      modelo('forjas'),
      leer('/arte/cofre-tallado.bin').then(montarCofre),
      modelo('pocion'),
      modelo('pergamino'),
      modelo('vendaje'),
      Promise.all(cargas),
      leer('/arte/engastes.json', 'json'),
      modelo('engastes'),
    ]);
  const foto = Object.fromEntries(fotos.map((n, i) => [n, imagenes[i]]));
  const vaiven = { value: 0 };
  const [roce, veta] = [foto.pizarra, foto.moldura].map((t) => {
    const copia = t.clone();
    copia.wrapS = copia.wrapT = T.MirroredRepeatWrapping;
    copia.needsUpdate = true;
    return copia;
  });
  const cobre = labrado(materia(0xd19b56, 0.385, 0.54), roce);
  const oro = labrado(materia(0xffd787, 0.33, 0.48), roce);
  const bronce = labrado(materia(0x714123, 0.63, 0.54), roce);
  const nogal = labrado(materia(0x61361e, 0.74), veta, true);
  const bosque = labrado(materia(0x163831, 0.67, 0.14), roce);
  const grana = labrado(materia(0x542416, 0.76), roce);
  const atlas = (map, color = 0xffffff, roughness = 0.85) =>
    materia(color, roughness, 0, { map, bumpMap: map, bumpScale: 0.42, side: T.DoubleSide });
  const tintas = [
    atlas(foto.gaveta),
    atlas(foto.astrolabio),
    comparar ? atlas(foto.bandolera) : null,
    null, // El antiguo soporte de cuero ya no forma parte del cofre.
    nogal,
    cobre,
    oro,
    bronce,
    grana,
    materia(0xd89a54),
    materia(0x70ae9f, 0.12, 0.43, { transparent: true, opacity: 0.66 }),
    materia(0x26130b),
    vidrio(0xff9827, foto.elixir, vaiven),
    vidrio(0x0ebfa4, foto.elixir, vaiven),
    materia(0xaa693b),
    materia(0xffdf98),
    labrado(materia(0x175349, 0.29, 0.31), roce),
  ];
  unificar(cobre, oro, bronce, bosque, grana, tintas[16]);
  unificar(tintas[9], tintas[11], tintas[14], tintas[15]);
  const omitir = new Set([info.forro.group]);
  if (!comparar) {
    for (const id of ['astrolabio', 'indice', 'bandolera', 'solapa', 'pasador'])
      omitir.add(info[id].group);
  }
  const cuerpos = piezas(forjas, tintas, Infinity, omitir);
  const joyas = piezas(
    engastes,
    tintas,
    Infinity,
    comparar ? null : new Set([planos.cartela.group])
  );
  function copia(key) {
    if (planos[key]) return joyas[planos[key].group].clone();
    return cuerpos[info[key].group].clone();
  }
  const rubi = vidrio(0xea161e, foto.elixir, vaiven);
  const tejidos = {
    184: rubi,
    185: rubi,
    186: atlas(foto.peltre, 0xe6d0be),
    187: atlas(foto.peltre),
    188: atlas(foto.peltre, 0xebc4a0),
    189: atlas(foto.peltre, 0x986237),
  };
  [
    0xffffff, 0xfffcf6, 0x776157, 0xffd6b7, 0xffeee0, 0xb9987f, 0x8e6e52, 0xffc7ba, 0xb36144,
    0xffe6a3, 0x695245,
  ].forEach(
    (c, i) => (tejidos[190 + i] = i === 9 ? oro : atlas(foto.cinto, c, i === 7 ? 0.49 : 0.9))
  );
  unificar(...Object.values(tejidos).filter((m) => m.map === foto.peltre));
  unificar(...Object.values(tejidos).filter((m) => m.map === foto.cinto));
  function anterior(bin, n = 1) {
    const obj = grupo(...piezas(bin, tejidos, n));
    obj.scale.y = -1;
    return asentar(obj);
  }
  const objetos = {
    pocion: anterior(frasco, 3),
    pergamino: anterior(pergamino),
    vendaje: anterior(venda),
    ...Object.fromEntries(
      ['antidoto', 'presteza', 'llave', 'monedas'].map((k) => [k, asentar(copia(k))])
    ),
  };
  return {
    copia,
    info,
    cofre,
    objetos,
    foto,
    vaiven,
    cobre,
    oro,
    bronce,
    nogal,
    grana,
    bosque,
    comparar,
  };
}
