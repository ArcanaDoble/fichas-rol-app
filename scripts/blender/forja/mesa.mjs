import * as T from '/motor/three.module.min.js';
import { paisaje } from './entorno.mjs';
import { grupo, solido, materia, pintar, sombra } from './materiales.mjs';

// Madera con chaflán a inglete, sección de arriba a abajo. Se comparte
// entre la moldura exterior y las losetas, todas con coordenadas de atlas.
function mesaRecta(w, h, z, r, b) {
  const pos = [],
    uv = [],
    tri = [];
  const aro = (e, k) => {
    const x = w / 2 - e,
      y = h / 2 - e,
      c = Math.max(0.0001, r - 0.57 * e);
    for (const [a, d] of [
      [x - c, y],
      [-x + c, y],
      [-x, y - c],
      [-x, -y + c],
      [-x + c, -y],
      [x - c, -y],
      [x, -y + c],
      [x, y - c],
    ]) {
      pos.push(a, d, k);
      uv.push(0.5 + a / w, 0.5 - d / h);
    }
  };
  aro(0, 0);
  aro(0, z - b);
  aro(b * 0.4, z - b * 0.32);
  aro(b, z);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 8; i++) {
      const a = i + 8 * j,
        c = ((i + 1) % 8) + 8 * j;
      tri.push(a, c, a + 8, a + 8, c, c + 8);
    }
  for (let i = 1; i < 7; i++) tri.push(24, 24 + i, 25 + i, 0, i + 1, i);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(tri);
  const facetado = g.toNonIndexed();
  facetado.computeVertexNormals();
  g.dispose();
  return facetado;
}

function marquesina() {
  // Dibujo del filete de latón. Los márgenes respetan el bisel de la pizarra.
  return pintar(2048, 2048, (c, K) => {
    c.scale(K / 1000, K / 1000);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const color = c.createLinearGradient(0, 0, 960, 900);
    ['#ac6f32', '#fbe3a1', '#c28e49', '#ffdda2', '#966733'].forEach((col, i) =>
      color.addColorStop(i / 4, col)
    );
    c.lineWidth = 1;
    c.translate(500, 500);
    const linea = (x, y, w, h, alpha = 0.72) => {
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
      c.globalAlpha = 1;
    };
    function estrella(n, r, s, x, y) {
      c.save();
      c.translate(x, y);
      c.beginPath();
      for (let j = 0; j < n * 2; j++) {
        const d = j % 2 ? s : j % 4 ? r * 0.67 : r;
        c.lineTo(d * Math.cos((j * Math.PI) / n), d * Math.sin((j * Math.PI) / n));
      }
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.restore();
    }
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(-500, -500);
      for (const [y, h] of [
        [16, 1.8],
        [20, 1],
        [39, 1],
        [43, 2],
      ])
        linea(64, y, 872, h);
      for (let k = 0; k < 36; k++) {
        const d = k % 12;
        if (d > 4 && d < 8) continue;
        linea(50 + k * 25, 39 - (d === 0 ? 8 : 4), 1.25, d === 0 ? 8 : 4, d === 0 ? 0.85 : 0.57);
      }
      for (const a of [200, 500, 800]) {
        const j = (a - 200) / 300;
        c.save();
        c.translate(a, 30);
        if (i === 2 || i === 1) c.rotate(Math.PI);
        if (i % 2) c.rotate(1.5708);
        c.font = '600 19px Cinzel, Georgia, serif';
        c.fillStyle = '#ffe0a2';
        c.fillText(
          i % 2 === 0 ? 'EFG'[i === 2 ? 2 - j : j] : String((i === 3 ? 2 - j : j) + 1),
          0,
          0.9
        );
        c.restore();
        estrella(4, 4.7, 1.8, a - 34, 30);
        estrella(4, 4.7, 1.8, a + 34, 30);
      }
      c.restore();
      c.rotate(Math.PI / 2);
    }
  });
}
function cantonera(lib) {
  // En cada codo se asienta una única palmeta de latón sobre esmalte verde.
  const path = new T.Shape();
  path.moveTo(-0.029, 0.008);
  path.lineTo(-0.029, -0.107);
  path.quadraticCurveTo(-0.011, -0.11, -0.006, -0.077);
  path.bezierCurveTo(0.001, -0.034, 0.022, -0.005, 0.074, 0.006);
  path.quadraticCurveTo(0.105, 0.011, 0.107, 0.029);
  path.lineTo(-0.008, 0.029);
  path.closePath();
  const herraje = new T.ExtrudeGeometry(path, {
    depth: 0.006,
    bevelSegments: 2,
    steps: 1,
    bevelThickness: 0.001,
    bevelSize: 0.0012,
    curveSegments: 9,
  });
  const base = grupo(solido(herraje, lib.cobre));
  const borde = solido(herraje, lib.bosque, 0, 0, 0.002);
  borde.scale.set(0.844, 0.844, 0.88);
  base.add(borde);
  const hilo = solido(new T.TorusGeometry(0.019, 0.0016, 7, 48), lib.oro, 0, 0, 0.0085);
  base.add(hilo);
  const luneta = solido(new T.OctahedronGeometry(0.012), lib.oro, 0, 0, 0.0096);
  luneta.scale.set(1, 1, 0.49);
  base.add(luneta);
  for (const [x, y] of [
    [-0.016, -0.086],
    [0.086, 0.016],
  ]) {
    const t = solido(new T.SphereGeometry(0.0045, 10, 6), lib.oro, x, y, 0.008);
    t.scale.z = 0.63;
    base.add(t);
  }
  return base;
}

export function escena(lib, renderer, datos) {
  const sala = new T.Scene();
  const camara = new T.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
  camara.up.set(0, 0, 1);
  const v = new T.Vector3();
  const nogal = lib.foto['nogal-de-mesa'].clone();
  nogal.wrapS = nogal.wrapT = T.MirroredRepeatWrapping;
  nogal.offset.set(0.71, 0.03);
  nogal.repeat.set(3.55, 3.55);
  const fondo = solido(
    new T.PlaneGeometry(4600, 4600),
    materia(0xe4c5ac, 0.82, 0, { map: nogal, bumpMap: nogal, bumpScale: 1.04 })
  );
  fondo.castShadow = false;
  sala.add(fondo);
  const cielo = new T.HemisphereLight(0xfff1de, 0xd3c2b9, 1.05);
  cielo.position.set(0, 0, 100);
  sala.add(cielo);
  const poniente = new T.DirectionalLight(0xffebce, 2.38);
  poniente.position.set(-815, 660, 1500);
  poniente.castShadow = true;
  poniente.shadow.camera.near = 200;
  poniente.shadow.camera.far = 3800;
  poniente.shadow.normalBias = 0.55;
  poniente.shadow.bias = -0.00041;
  poniente.shadow.radius = 3.75;
  poniente.shadow.blurSamples = 6;
  const recorte = new T.DirectionalLight(0xdac6a0, 0.69);
  recorte.position.set(785, -421, 574);
  sala.add(poniente, recorte);
  const disco = new T.PointLight(0xffcb76, 0, 0, 2);
  sala.add(disco);
  const tarima = grupo();
  const entorno = datos ? paisaje(lib, datos) : null;
  let franja;
  if (entorno) {
    tarima.add(entorno.g);
    const montura = lib.copia('montura');
    const rueda = grupo(lib.copia('rodillo'), lib.copia('sello'));
    const sello = grupo(montura, rueda);
    tarima.add(sello);
    Object.assign(entorno, { sello, montura, rueda });
    franja = entorno.franja;
  } else {
    const base = lib.foto.moldura.clone();
    base.offset.set(0.05, 0.81);
    base.repeat.set(0.82, 0.17);
    const veta = materia(0xf8e1c4, 0.83, 0.03, { map: base, bumpMap: base, bumpScale: 0.38 });
    const cenefa = materia(0x291913, 0.81);
    for (const [d, z, h, mat, r, b] of [
      [1, 0.001, 0.031, cenefa, 0.038, 0.006],
      [0.993, 0.03, 0.004, lib.bronce, 0.036, 0.0012],
      [0.991, 0.033, 0.025, veta, 0.036, 0.005],
      [0.977, 0.057, 0.0035, lib.cobre, 0.029, 0.001],
      [0.971, 0.06, 0.008, lib.bosque, 0.027, 0.003],
      [0.912, 0.067, 0.0028, lib.bronce, 0.009, 0.001],
      [0.905, 0.069, 0.004, cenefa, 0.006, 0.001],
    ])
      tarima.add(solido(mesaRecta(d, d, h, r, b), mat, 0, 0, z));
    franja = [];
    const damero = mesaRecta(0.296, 0.296, 0.022, 0.005, 0.006);
    for (let i = 0; i < 9; i++) {
      const col = i % 3,
        fila = Math.floor(i / 3);
      const m = lib.foto.pizarra.clone();
      m.offset.set(col / 3 + 0.002, fila / 3 + 0.002);
      m.repeat.set(0.329, 0.329);
      const gris = materia(0xdde8eb, 0.75, 0.03, { map: m, bumpMap: m, bumpScale: 0.69 });
      const baldosa = solido(damero, gris, (col - 1) * 0.299, (1 - fila) * 0.299, 0.071);
      tarima.add(baldosa);
      if (fila === 2) franja.push(baldosa);
    }
    const filete = new T.Mesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({ map: marquesina(), transparent: true, depthWrite: false })
    );
    filete.position.z = 0.06818;
    tarima.add(filete);
    const hoja = cantonera(lib);
    for (let j = 0; j < 4; j++) {
      const g = hoja.clone();
      g.position.set(j < 2 ? -0.464 : 0.464, j === 0 || j === 3 ? 0.464 : -0.464, 0.069);
      g.rotation.z = (j * Math.PI) / 2;
      tarima.add(g);
    }
    tarima.add(sombra(1.54, 1.33, 0.0004, 0.044, -0.04));
  }
  const caja = lib.cofre.objeto;
  caja.position.set(0, -0.024, 0.094);
  caja.scale.setScalar(0.714);
  const apoyo = sombra(0.595, 0.392, 0.0938, 0.017, -0.034);
  for (const x of [-0.149, 0.149]) {
    const eje = new T.CylinderGeometry(0.008, 0.008, 0.052, 16).rotateZ(Math.PI / 2);
    caja.add(solido(eje, lib.bronce, x, 0.133, 0.16));
    for (const delta of [-0.015, 0.015]) {
      const camisa = new T.CylinderGeometry(0.0088, 0.0088, 0.011, 16).rotateZ(Math.PI / 2);
      caja.add(solido(camisa, lib.cobre, x + delta, 0.133, 0.16));
    }
  }
  tarima.add(caja, apoyo);
  // Aros privados independientes. Dejan libre la fila de entrega incluso con la tapa abierta.
  const diametro = 0.214;
  const aros = [-1, 0, 1].map((signo) => {
    const aro = lib.copia('engaste');
    const marca = lib.copia(signo ? 'luna' : 'estrella');
    if (signo > 0) marca.rotation.z = Math.PI;
    const cajaAro = grupo(aro, marca);
    cajaAro.scale.setScalar(diametro);
    const asiento = grupo();
    const raiz = grupo(cajaAro, asiento);
    asiento.position.z = 0.025 * diametro;
    tarima.add(raiz);
    return { raiz, asiento, cajaAro, marca, signo, alza: 0 };
  });
  const huecos = aros.map((a) => a.asiento);
  const cambio = lib.copia('rodillo');
  cambio.visible = false;
  tarima.add(cambio);
  const forja = grupo();
  sala.add(tarima, forja);
  let W = 1,
    H = 1,
    ang = 0.41;
  function pantalla(n, x = 0, y = 0, z = 0) {
    n.localToWorld(v.set(x, y, z)).project(camara);
    return { x: ((1 + v.x) * W) / 2, y: ((1 - v.y) * H) / 2 };
  }
  function punto(x, y, z) {
    return new T.Vector3(x - W / 2, (H / 2 - y - z * Math.sin(ang)) / Math.cos(ang), z);
  }
  function colocar(g, x, y, s) {
    g.scale.setScalar(s);
    g.position.copy(punto(x, y, 0.08));
  }
  function ajustar(w, h, dpr) {
    W = w;
    H = h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    const ext = Math.max(w * 0.53, h * 0.7);
    const l = poniente.shadow;
    l.mapSize.setScalar(Math.min(w, h) < 600 ? 768 : 1024);
    if (l.map && l.map.width !== l.mapSize.x) {
      l.map.dispose();
      l.map = null;
      l.mapPass?.dispose();
      l.mapPass = null;
    }
    Object.assign(l.camera, { left: -ext, right: ext, bottom: -ext, top: ext });
    l.camera.updateProjectionMatrix();
    Object.assign(camara, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 });
    camara.updateProjectionMatrix();
  }
  function cam(angle) {
    ang = angle;
    camara.position.set(0, -2500 * Math.sin(ang), 2500 * Math.cos(ang));
    camara.lookAt(0, 0, 0);
    camara.updateMatrixWorld();
  }
  // Todos los gestos comparten el destino final de los aros. Incluso un trazo
  // rápido puede terminar antes de que el aro haya llegado a su posición.
  function aumento() {
    // Deja un blanco táctil independiente por aro incluso con la mesa en apaisado.
    return T.MathUtils.clamp(39 / (tarima.scale.x * diametro), 1, 1.41);
  }
  // Para examinar el interior se levanta la misma caja hacia la mirada.
  // El canto delantero deja libre la fila de entrega aun mirando de lado.
  const asientoInterior = new T.Vector3();
  function inspeccionar(progreso, angulo) {
    const k = T.MathUtils.smoothstep(progreso, 0, 1);
    const sn = Math.sin(angulo),
      cs = Math.cos(angulo);
    const factor = 1 + (entorno ? 1 : 0.68) * k;
    const giro = (angulo - 0.16) * k;
    const altura = 0.094 + 0.046 * k + Math.sin(giro) * 0.164 * 0.714 * factor;
    const proyectada = T.MathUtils.lerp(-0.024 * cs + 0.094 * sn, 0.018 + 0.226 * sn, k);
    caja.scale.setScalar(0.714 * factor);
    caja.rotation.x = giro;
    caja.position.set(0, (proyectada - altura * sn) / cs, altura);
    apoyo.scale.set(0.595 * factor, 0.392 * factor, 1);
    apoyo.position.y = caja.position.y - 0.012;
    apoyo.position.x = 0.017 + 0.031 * k;
  }
  function metaAro(i, angulo) {
    const signo = aros[i].signo;
    const sn = Math.sin(angulo),
      cs = Math.cos(angulo);
    const cima = -0.024 * cs + 0.094 * sn + 0.714 * (0.25 * cs + 0.39 * sn);
    const z = 0.245 + 0.084 * sn;
    const extra = aumento() - 1;
    const y = (cima + (signo ? 0.121 : 0.158) + 0.094 * extra - z * sn) / cs;
    return { x: signo * (0.249 + 0.237 * extra), y, z };
  }
  function abrir(t, desplegado, cerca, destino, foco, parte, angulo, privado, repartiendo) {
    let animar = false;
    for (let i = 0; i < franja.length; i++) {
      const seleccion = i === destino;
      const losa = franja[i];
      const elevar = seleccion ? 0.015 : repartiendo ? 0.003 : 0;
      const falta = elevar - (losa.position.z - 0.071);
      losa.position.z += falta * parte;
      if (Math.abs(falta) > 0.0001) animar = true;
      losa.material.emissive.setHex(seleccion ? 0x243b31 : repartiendo ? 0x101814 : 0);
    }
    lib.cofre.mover(t);
    const inclinacion = angulo * 0.7;
    for (const [i, a] of aros.entries()) {
      const { raiz, asiento, signo } = a;
      const k = T.MathUtils.smoothstep(desplegado, 0.075 * i, 0.85 + 0.075 * i);
      // Al plegar los aros el mismo objeto baja al fondo del cofre, nunca queda
      // una segunda copia. Sólo el máster ve la pieza y su sombra.
      const dentro = privado && t > 0.38 && !!asiento.children.length;
      raiz.visible = privado && (k > 0.001 || dentro);
      a.cajaAro.visible = k > 0.018;
      a.cajaAro.scale.setScalar(diametro * T.MathUtils.smoothstep(k, 0, 0.62));
      const objetivo = i === foco ? 1 : 0;
      a.alza += (objetivo - a.alza) * parte;
      if (Math.abs(objetivo - a.alza) > 0.004) animar = true;
      if (!raiz.visible) continue;
      const { x, y: hasta, z: suelo } = metaAro(i, angulo);
      const arco = Math.sin(k * Math.PI);
      const escalaCaja = caja.scale.x / 0.714;
      asientoInterior
        .set(signo * 0.104, 0.006, 0.032)
        .multiplyScalar(escalaCaja)
        .applyQuaternion(caja.quaternion)
        .add(caja.position);
      raiz.position.copy(asientoInterior).lerp(v.set(x, hasta, suelo), k);
      raiz.position.z += 0.218 * arco + a.alza * 0.02;
      raiz.rotation.set(
        caja.rotation.x * (1 - k) + inclinacion * k - 0.34 * arco,
        signo * arco * 0.19,
        signo * arco * 0.32
      );
      raiz.scale.setScalar((0.514 * escalaCaja * (1 - k) + aumento() * k) * (1 + 0.044 * a.alza));
      a.marca.visible = !asiento.children.length;
    }
    const k = tarima.scale.x;
    const levantada = caja.scale.x / 0.714 - 1;
    disco.position
      .copy(tarima.position)
      .add(v.set(-0.016 * k, (-0.078 - levantada * 0.18) * k, (0.36 + levantada * 0.245) * k));
    disco.intensity = k * k * (0.006 * cerca + 0.006 * t + 0.015 * levantada);
    return animar;
  }
  return {
    sala,
    camara,
    tarima,
    forja,
    caja,
    aros,
    huecos,
    franja,
    diametro,
    cambio,
    entorno,
    metaAro,
    inspeccionar,
    aumento,
    ajustar,
    cam,
    abrir,
    pantalla,
    punto,
    colocar,
  };
}
