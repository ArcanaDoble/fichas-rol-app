// El mismo perfil del marco D, la piedra B y el fresno de la partida. La escena
// del ensayo no necesita leer posiciones, imágenes privadas ni datos del máster.
import * as T from '/motor/three.module.min.js';
import {
  unificar,
  grupo,
  solido,
  leer,
  sombra,
  pintar,
  materia,
  molde,
  tallar,
  piezas,
  tinte,
} from './materiales.mjs';

const paso = 0.299;
const borde = 0.082;
const cols = 5;
const filas = 4;
const ancho = cols * paso,
  fondo = filas * paso;
const pie = -0.5 * paso;
const norte = pie + fondo / 2;
const altura = 0.09;
const casilla = (x, y) => [(x - 2) * paso, (1 - y) * paso];

export async function cargarPaisaje(reparto = false) {
  const textura = (f) => leer('/arte/' + f + '.webp', 'blob').then(tinte);
  const [marco, piedra, tronco, hojas, fresno, agua, bran] = await Promise.all([
    leer('/arte/guarnicion.json', 'json'),
    leer('/arte/loseta.json', 'json'),
    textura('corteza'),
    textura('ramas'),
    leer('/arte/fresno.bin'),
    textura('rio'),
    reparto ? leer('/arte/bran.webp', 'blob').then((b) => createImageBitmap(b)) : null,
  ]);
  return { marco, piedra, tronco, hojas, fresno, agua, bran };
}
function canto(marco, tintas) {
  const bytes = (s) => new DataView(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
  const v = bytes(marco.vertices),
    e = bytes(marco.indices);
  const n = v.byteLength / 10;
  const [p, d, t, c] = molde(n);
  for (let k = 0; k < n; k++) {
    for (let b = 0; b < 3; b++) {
      p[3 * k + b] = v.getInt16(k * 10 + b * 2, true) / 16000;
      d[3 * k + b] = v.getInt8(k * 10 + 6 + b) / 127;
    }
    c[k] = v.getUint8(k * 10 + 9);
  }
  const ix = new Uint16Array(e.byteLength / 2);
  for (let k = 0; k < ix.length; k++) ix[k] = e.getUint16(k * 2, true);
  return tallar(p, d, t, c, ix, tintas);
}
function bastidor(marco, lib) {
  const madera = lib.foto.moldura.clone();
  madera.wrapS = madera.wrapT = T.MirroredRepeatWrapping;
  const veta = materia(0xfde5c6, 0.82, 0.02, { map: madera, bumpMap: madera, bumpScale: 0.38 });
  const paleta = [
    materia(0x21100c),
    lib.bronce,
    lib.cobre,
    lib.oro,
    materia(0xa06231, 0.54, 0.42),
    lib.bosque,
    materia(0x347c68, 0.38, 0.28),
    materia(0x8c4e24, 0.62, 0.25),
    materia(0xd0a76a, 0.64, 0.31),
    veta,
  ];
  unificar(paleta[0], paleta[4], paleta[6], paleta[7], paleta[8]);
  const remate = canto(marco, paleta);
  const g = grupo();
  const vertices = [],
    tex = [],
    caras = [],
    capas = [];
  function cara(q, mat, uv) {
    const n = vertices.length / 3;
    for (const [k, v] of q.entries()) {
      vertices.push(...v);
      tex.push(...(uv?.[k] || [0, 0]));
      capas.push(mat);
    }
    for (let k = 1; k + 1 < q.length; k++) caras.push(n, n + k, n + k + 1);
  }
  // Cuatro ingletes con la dirección de la fibra propia de cada larguero.
  for (let i = 0; i < 4; i++) {
    const x = (i === 0 || i === 3 ? -1 : 1) * ancho * 0.5,
      y = i < 2 ? norte : norte - fondo;
    const c = [1, 0, -1, 0][i],
      s = [0, -1, 0, 1][i];
    const l = i % 2 === 0 ? ancho : fondo;
    const p = (u, v, z) => [x + u * c - v * s, y + u * s + v * c, z + altura];
    const q = remate.clone();
    q.position.set(x, y, altura);
    q.rotation.z = -Math.PI * 0.5 * i;
    q.scale.set(borde, -borde, borde);
    g.add(q);
    let anterior;
    for (const [a, h, mat] of marco.perfil) {
      const ext = borde * a;
      const z = h < 0 ? h * 0.151 : h * borde;
      const chaflan = 0.426 * ext;
      const recorte = ext - chaflan / 2;
      const pasos = [
        [-recorte, recorte],
        [-ext + chaflan, ext],
        [l + ext - chaflan, ext],
        [l + recorte, recorte],
      ];
      const cinta = pasos.map(([u, v]) => ({
        pos: p(u, v, z),
        uv: [0.27 * i + u / (4.52 * paso), 0.064 + 0.36 * a - 0.736 * h],
      }));
      if (anterior)
        for (let k = 0; k < 3; k++) {
          const tira = [anterior[k], anterior[k + 1], cinta[k + 1], cinta[k]];
          const trozo = tira.filter(
            (b, j, arr) =>
              j === 0 || arr.slice(0, j).every((r) => !r.pos.every((v, n) => v === b.pos[n]))
          );
          if (trozo.length > 2)
            cara(
              trozo.map((t) => t.pos),
              mat,
              trozo.map((t) => t.uv)
            );
        }
      anterior = cinta;
    }
    // Dos diamantes pulidos dirigen el ojo a las juntas de las losetas.
    for (let b = 1; b < (i % 2 === 0 ? cols : filas); b++) {
      const u = b * paso,
        v = 0.69 * borde;
      const ring = (r, k, h) => [
        p(u - r * borde, v, h * borde),
        p(u, v - k * borde, h * borde),
        p(u + r * borde, v, h * borde),
        p(u, v + k * borde, h * borde),
      ];
      const anillos = [
        ring(0.44, 0.147, 0.009),
        ring(0.38, 0.112, 0.028),
        ring(0.105, 0.081, 0.037),
      ];
      for (let j = 0; j < 4; j++) {
        const a = (j + 1) % 4;
        for (let q = 1; q <= 2; q++)
          cara(
            [anillos[q - 1][j], anillos[q - 1][a], anillos[q][a], anillos[q][j]],
            q === 1 ? 2 : 5
          );
        cara([anillos[2][j], anillos[2][a], p(u, v, 0.069 * borde)], 3);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(caras);
  geo.computeVertexNormals();
  g.add(
    tallar(
      geo.attributes.position.array,
      geo.attributes.normal.array,
      new Float32Array(tex),
      capas,
      new Uint16Array(caras),
      paleta
    )
  );
  g.add(regla());
  return g;
}
function regla() {
  const W = ancho + 2 * borde,
    H = fondo + 2 * borde;
  const mapa = pintar(2048, Math.round((2048 * H) / W), (c, w, h) => {
    c.scale(w / W, h / H);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ffdc96';
    const tipo = 0.023;
    // Trabajar en px para evitar que el trazado de Cinzel se redondee a 0.
    c.scale(0.001, 0.001);
    c.font = '600 ' + tipo * 1000 + 'px Cinzel, Georgia, serif';
    for (let b = 0; b < 2; b++) {
      const row = b ? fondo + borde * 1.218 : borde * 0.782;
      const col = b ? ancho + borde * 1.218 : borde * 0.782;
      for (let k = 0; k < cols; k++)
        c.fillText('DEFGH'[k], (borde + (k + 0.5) * paso) * 1000, row * 1000 + 2.2);
      for (let k = 0; k < filas; k++)
        c.fillText(String(k + 1), col * 1000, (borde + (k + 0.5) * paso) * 1000 + 2.2);
      for (let k = 1; k < 10 * cols; k++) {
        if ([4, 5, 6].includes(k % 10)) continue;
        const x = (borde + k * paso * 0.1) * 1000;
        const l = k % 10 === 0 ? 19 : k % 2 ? 7 : 10;
        c.globalAlpha = k % 10 === 0 ? 0.97 : 0.56;
        c.fillRect(x - 1, row * 1000 + (b ? -9 : 9 - l), k % 10 === 0 ? 3 : 2, l);
        if (k < filas * 10)
          c.fillRect(col * 1000 + (b ? -9 : 9 - l), x - 1, l, k % 10 === 0 ? 3 : 2);
      }
      c.globalAlpha = 1;
    }
  });
  const plano = new T.Mesh(
    new T.PlaneGeometry(W, H),
    new T.MeshBasicMaterial({ map: mapa, transparent: true, depthWrite: false })
  );
  plano.position.set(0, pie, altura + 0.0004);
  return plano;
}
function geometriaPiedra({ p, f }, celdas) {
  const pos = [],
    normales = [],
    uv = [],
    indices = [];
  for (const [col, fila] of celdas) {
    // Sólo las losetas de entrega necesitan su propio origen para levantarse.
    const [ex, ey] = celdas.length === 1 ? [0, 0] : casilla(col, fila);
    const base = pos.length / 3;
    for (const [x, y, z, nx, ny, nz, u, v] of p) {
      pos.push(ex + (x - 0.5) * paso, ey + (0.5 - y) * paso, 0.022 + z * paso);
      normales.push(nx, -ny, nz);
      uv.push((u + (col % 3)) / 3, (v + ((fila + 2) % 3)) / 3);
    }
    for (const cara of f)
      for (let k = 1; k < cara.length - 1; k++)
        indices.push(base + cara[0], base + cara[k + 1], base + cara[k]);
  }
  const m = new T.BufferGeometry();
  m.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  m.setAttribute('normal', new T.Float32BufferAttribute(normales, 3));
  m.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  m.setIndex(indices);
  return m;
}

function plantar(terreno, paisaje) {
  const corteza = materia(0xe4c49c, 0.9, 0, {
    map: paisaje.tronco,
    bumpMap: paisaje.tronco,
    bumpScale: 0.21,
  });
  const hojas = (tono) =>
    materia(tono, 0.93, 0, {
      map: paisaje.hojas,
      alphaTest: 0.49,
      side: T.DoubleSide,
      emissiveMap: paisaje.hojas,
      emissive: 0x151b07,
      emissiveIntensity: 1.55,
    });
  const pigmentos = {
    180: corteza,
    181: hojas(0xb9c3aa),
    182: hojas(0xe7e2bb),
    183: hojas(0xfffcd3),
  };
  unificar(pigmentos[181], pigmentos[182], pigmentos[183]);
  const m = piezas(paisaje.fresno, pigmentos);
  const visto = grupo(m[0], m[1]),
    lejano = grupo(m[2], m[3]);
  const copas = [];
  for (const [col, fila, escala, yaw, dx, dy] of [
    [0, 0, 0.92, 2.4, -0.01, -0.013],
    [4, 2, 0.81, 0.6, -0.015, 0],
    [4, 3, 0.54, -1.7, 0.023, 0.02],
  ]) {
    const pie = grupo(visto.clone(), lejano.clone());
    const [x, y] = casilla(col, fila);
    const k = paso * escala;
    pie.scale.set(k, -k, k);
    pie.position.set(x + dx, y + dy, 0.094);
    pie.rotation.z = yaw;
    copas.push(pie);
    terreno.add(sombra(k * 0.91, k * 0.8, 0.094, x + 0.026, y - 0.014), pie);
  }
  return (bajo) => {
    for (const arbol of copas) {
      arbol.children[0].visible = !bajo;
      arbol.children[1].visible = bajo;
    }
  };
}

// Perfil y proporciones del torno de Velada (relieve/materiales.js).
// El canto estriado y el cerco se iluminan en la misma malla.
function torno() {
  const perfil = [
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
  const n = 144,
    pos = [],
    color = [],
    indices = [];
  const luz = new T.Color(0xf8d28a),
    sombra = new T.Color(0x653c1f),
    canto = new T.Color(0xba864b);
  for (let i = 0; i < perfil.length; i++) {
    const [radio, z] = perfil[i];
    for (let k = 0; k < n; k++) {
      const a = (2 * k * Math.PI) / n;
      const ranura = i === 14 || i === 15;
      const r = radio + (ranura ? [0, 0.003, 0, -0.013][k % 4] : 0);
      pos.push(r * Math.cos(a), r * Math.sin(a), z);
      const mate = (ranura && k % 4 === 3) || [0, 3, 7, 13, 16].includes(i);
      color.push(...(mate ? sombra : ranura || i === 11 ? canto : luz).toArray());
      if (i) {
        const p = (i - 1) * n + k,
          q = (i - 1) * n + ((k + 1) % n);
        indices.push(p, p + n, q, q, p + n, q + n);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return solido(geo, materia(0xffffff, 0.42, 0.52, { vertexColors: true }));
}
function banderin(lib) {
  const palo = solido(new T.CylinderGeometry(0.013, 0.016, 0.86, 16), lib.cobre, 0, 0, 0.43);
  palo.rotation.x = Math.PI / 2;
  const asta = grupo(
    palo,
    solido(new T.SphereGeometry(0.036, 18, 12), lib.oro, 0, 0, 0.864),
    solido(new T.SphereGeometry(0.042, 16, 10), lib.cobre, 0, 0, 0.015)
  );
  const seda = pintar(384, 288, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2d1511');
    g.addColorStop(0.28, '#815439');
    g.addColorStop(0.68, '#8e5c46');
    g.addColorStop(1, '#371910');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e7b577';
    c.lineWidth = 4;
    c.setLineDash([11, 6]);
    c.beginPath();
    c.moveTo(6, 18);
    c.lineTo(w, 18);
    c.moveTo(6, h - 18);
    c.lineTo(w, h - 18);
    c.stroke();
  });
  const lienzo = new T.PlaneGeometry(1, 1, 24, 10);
  const pts = lienzo.attributes.position;
  for (let i = 0; i < pts.count; i++) {
    const u = pts.getX(i) + 0.5,
      k = 0.5 - pts.getY(i);
    const x = 0.014 + u * (0.374 - 0.108 * (1 - Math.abs(2 * k - 1)) * u);
    pts.setXYZ(
      i,
      x,
      -0.035 * Math.sin(u * 7.7) - k * 0.006,
      0.82 - k * 0.315 - 0.032 * Math.sin(6 * u)
    );
  }
  lienzo.computeVertexNormals();
  asta.add(solido(lienzo, materia(0xf7debe, 0.89, 0, { map: seda, side: T.DoubleSide })));
  asta.position.set(0, 0.381, 0.137);
  return asta;
}
function peanaBran(lib, retrato, terreno) {
  const cara = pintar(512, 512, (c, w, h) => {
    c.drawImage(retrato, 0, 0, 590, 590, 0, 0, w, h);
    const p = c.createRadialGradient(256, 256, 177, 256, 256, 256);
    p.addColorStop(0, '#22180c00');
    p.addColorStop(1, '#1b090867');
    c.fillStyle = p;
    c.fillRect(0, 0, w, h);
  });
  const ribete = pintar(768, 768, (c, w, h) => {
    c.translate(w * 0.5, h * 0.5);
    c.lineWidth = 2;
    c.strokeStyle = '#4b2d16';
    for (let j = 0; j < 120; j++) {
      c.rotate(Math.PI / 60);
      c.beginPath();
      c.moveTo(321, 0);
      c.lineTo(329, 0);
      c.stroke();
    }
    for (const signo of [-1, 1]) {
      c.save();
      c.scale(signo, 1);
      const oro = c.createLinearGradient(0, -69, 0, 69);
      oro.addColorStop(0, '#b1854c');
      oro.addColorStop(0.49, '#fff2bf');
      oro.addColorStop(1, '#916438');
      c.beginPath();
      c.arc(0, 0, 360, -0.189, 0.189);
      c.lineTo(304, 63);
      c.lineTo(309, 24);
      c.lineTo(289, 0);
      c.lineTo(309, -24);
      c.lineTo(304, -63);
      c.closePath();
      c.fillStyle = oro;
      c.fill();
      c.lineWidth = 6;
      c.strokeStyle = '#311c10';
      c.stroke();
      c.restore();
    }
  });
  const bandera = banderin(lib);
  const moneda = grupo(
    torno(),
    solido(
      new T.CircleGeometry(0.364, 96),
      materia(0xfff2db, 0.68, 0.01, { map: cara }),
      0,
      0,
      0.139
    ),
    solido(
      new T.PlaneGeometry(0.86, 0.86),
      materia(0xfdeac1, 0.49, 0.3, { map: ribete, alphaTest: 0.22 }),
      0,
      0,
      0.16
    ),
    bandera
  );
  moneda.scale.setScalar(paso * 0.99);
  const contacto = sombra(0.326, 0.326, 0.0015, 0.008, -0.011);
  const pie = grupo(contacto, moneda);
  pie.visible = false;
  terreno.add(pie);
  let sobre = false,
    despliegue = 0,
    pabellon = 1;
  return {
    pie,
    destacar(on) {
      sobre = on;
    },
    mover(bran, parte, ocupado) {
      pie.visible = !!bran && bran.x >= 3 && bran.x < 8 && bran.y >= 0 && bran.y < 4;
      if (!pie.visible) return false;
      const [x, y] = casilla(bran.x - 3, bran.y);
      pie.position.set(x, y, 0.0935);
      bandera.visible = bran.turno;
      // Liberar F3 al acercar una pieza sin ocultar la peana de F4.
      const k = ocupado ? 0.18 : 1;
      pabellon = Math.abs(k - pabellon) < 0.002 ? k : pabellon + (k - pabellon) * parte;
      bandera.scale.setScalar(pabellon);
      const fin = sobre && !ocupado ? 1 : 0;
      despliegue =
        Math.abs(fin - despliegue) < 0.002 ? fin : despliegue + (fin - despliegue) * parte;
      moneda.position.z = 0.014 * despliegue;
      moneda.rotation.x = 0.066 * despliegue;
      return fin !== despliegue || pabellon !== k;
    },
  };
}

export function paisaje(lib, datos) {
  const g = grupo(bastidor(datos.marco, lib));
  const subsuelo = solido(
    new T.BoxGeometry(ancho + 0.002, fondo + 0.002, 0.059),
    materia(0x17120e),
    0,
    pie,
    0.03
  );
  g.add(subsuelo, sombra(ancho * 1.57, fondo * 1.57, 0.001, 0.04, pie - 0.041));
  const franja = [],
    piedras = [],
    rio = [];
  const poner = (celdas, agua) => {
    const mapa = agua ? datos.agua : lib.foto.pizarra;
    const gris = materia(agua ? 0xc2ded9 : 0xe9f0e9, agua ? 0.34 : 0.78, agua ? 0.13 : 0.028, {
      map: mapa,
      bumpMap: mapa,
      bumpScale: agua ? 0.29 : 0.46,
      side: T.DoubleSide,
    });
    const [x, y] = celdas.length === 1 ? casilla(...celdas[0]) : [0, 0];
    const losa = solido(geometriaPiedra(datos.piedra.cerca, celdas), gris, x, y, 0.071);
    g.add(losa);
    return losa;
  };
  for (let col = 0; col < cols; col++)
    for (let fila = 0; fila < filas; fila++) {
      const agua = (col === 0 && fila > 0) || (col === 1 && fila === 3);
      if (fila === 2 && col > 0 && col < 4) franja.push(poner([[col, fila]], false));
      else (agua ? rio : piedras).push([col, fila]);
    }
  poner(piedras, false);
  poner(rio, true);
  const detalle = plantar(g, datos);
  const peana = datos.bran ? peanaBran(lib, datos.bran, g) : null;
  return { g, franja, ancho: ancho + 2 * borde, alto: fondo + 2 * borde, pie, detalle, peana };
}
