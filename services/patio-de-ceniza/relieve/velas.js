// Lo que nadie ha visto es el reverso de la losa: una carta del cielo grabada en
// pizarra y rellena de latón. Es un solo dibujo que cruza todo el tablero, así
// que lo oculto se lee como un lugar y no como un sello repetido. Sale sólo de
// las medidas del tablero. No puede contar nada de lo que hay debajo.
const cartaDelCielo = (() => {
  const tau = Math.PI * 2;
  const mix = (a, b, k) => a + (b - a) * k;
  const azar = (semilla) => () => {
    semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const lienzo = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#fff';
    return g;
  };
  function astro(g, x, y, r, puntas = 4, hondo = 0.17, giro = -Math.PI / 2) {
    g.beginPath();
    for (let i = 0; i < puntas * 2; i++) {
      const a = giro + (i * Math.PI) / puntas, q = i % 2 ? r * hondo : r;
      g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a));
    }
    g.closePath(); g.fill();
  }
  // Una carta de estrellas. Los círculos nacen de la rosa del tablero.
  function trazar(surco, laton, W, H, U) {
    const dado = azar(7919 + W * 31 + H), cx = (W * U) / 2, cy = (H * U) / 2;
    const aro = (x, y, r, w) => { surco.lineWidth = w; surco.beginPath(); surco.arc(x, y, r * U, 0, tau); surco.stroke(); };
    surco.globalAlpha = 0.62;
    for (const [r, w] of [[1.32, 1.7], [2.36, 1.5], [2.5, 1.5], [3.62, 1.7], [4.75, 1.4]]) aro(cx, cy, r, w);
    aro(cx + 0.92 * U, cy - 0.58 * U, 2.05, 1.4);
    for (let i = 0; i < 144; i++) {
      const a = (i * tau) / 144, largo = i % 12 ? (i % 4 ? 0.035 : 0.07) : 0.14;
      surco.lineWidth = i % 12 ? 1.1 : 1.6; surco.beginPath();
      surco.moveTo(cx + 2.36 * U * Math.cos(a), cy + 2.36 * U * Math.sin(a));
      surco.lineTo(cx + (2.36 + largo) * U * Math.cos(a), cy + (2.36 + largo) * U * Math.sin(a)); surco.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + tau / 16; surco.lineWidth = 1.2; surco.beginPath();
      surco.moveTo(cx + 2.5 * U * Math.cos(a), cy + 2.5 * U * Math.sin(a));
      surco.lineTo(cx + 6.5 * U * Math.cos(a), cy + 6.5 * U * Math.sin(a)); surco.stroke();
    }
    // Una estrella principal por losa, lejos de la junta.
    const astros = [];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        astros.push({ x: x + 0.24 + 0.52 * dado(), y: y + 0.24 + 0.52 * dado(), m: dado() });
    const lazos = [];
    astros.forEach((a, i) => astros.forEach((b, j) => {
      if (j > i) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 1.5) lazos.push([d, i, j]); }
    }));
    const raiz = astros.map((_, i) => i), cabo = astros.map(() => 0);
    const de = (i) => (raiz[i] === i ? i : (raiz[i] = de(raiz[i])));
    const grupo = astros.map(() => 1);
    surco.globalAlpha = 0.95;
    for (const [, i, j] of lazos.sort((a, b) => a[0] - b[0])) {
      // Figuras cortas, de dos a seis estrellas, como en un atlas.
      const a = de(i), b = de(j);
      if (a === b || cabo[i] > 2 || cabo[j] > 2 || grupo[a] + grupo[b] > 6) continue;
      raiz[a] = b; grupo[b] += grupo[a]; cabo[i]++; cabo[j]++;
      const p = astros[i], q = astros[j], d = Math.hypot(p.x - q.x, p.y - q.y), k = 0.115 / d;
      surco.lineWidth = 1.7; surco.beginPath();
      surco.moveTo(mix(p.x, q.x, k) * U, mix(p.y, q.y, k) * U);
      surco.lineTo(mix(q.x, p.x, k) * U, mix(q.y, p.y, k) * U); surco.stroke();
    }
    for (const a of astros) {
      const x = a.x * U, y = a.y * U;
      if (a.m > 0.8) {
        astro(laton, x, y, 0.105 * U, 4, 0.2, -Math.PI / 4 - Math.PI / 2);
        astro(laton, x, y, 0.185 * U, 4, 0.15);
        surco.globalAlpha = 0.8; aro(x, y, 0.225, 1.4); surco.globalAlpha = 0.95;
      } else if (a.m > 0.38) astro(laton, x, y, (0.07 + 0.055 * a.m) * U, 4, 0.24);
      else { laton.beginPath(); laton.arc(x, y, (0.018 + 0.02 * a.m) * U, 0, tau); laton.fill(); }
    }
    // Polvo de latón, más denso en una banda que cruza la sala.
    for (let i = 0; i < W * H * 13; i++) {
      const x = dado() * W, y = dado() * H, banda = (y / H - 0.5 - 0.62 * (x / W - 0.5)) * 2.6;
      if (dado() > 0.2 + 0.8 * Math.exp(-banda * banda * 3)) continue;
      const jx = Math.abs((x % 1) - 0.5), jy = Math.abs((y % 1) - 0.5);
      if (Math.max(jx, jy) > 0.45) continue;
      laton.globalAlpha = 0.5 + 0.5 * dado();
      laton.beginPath(); laton.arc(x * U, y * U, 0.7 + 1.15 * dado() ** 3, 0, tau); laton.fill();
    }
    laton.globalAlpha = 1;
  }
  // La misma carta para las mesas que imprimen sus marcas sobre la losa.
  let lamina = null, sello = '';
  function pizarra(W, H) {
    if (lamina && sello === W + '/' + H) return lamina;
    const U = Math.max(40, Math.min(144, Math.floor(Math.sqrt(2.2e6 / (W * H))))), w = W * U, h = H * U;
    const surco = lienzo(w, h), laton = lienzo(w, h), aguas = lienzo(w, h), dado = azar(4211 + W * 17 + H);
    trazar(surco, laton, W, H, U);
    // Vetas de pizarra: tres mallas de grises ampliadas y sumadas.
    aguas.imageSmoothingQuality = 'high';
    for (const [n, alfa] of [[2, 1], [5, 0.5], [17, 0.3]]) {
      const c = lienzo(W * n, H * n), d = c.getImageData(0, 0, W * n, H * n);
      for (let i = 0; i < d.data.length; i += 4) d.data[i] = d.data[i + 1] = d.data[i + 2] = 255 * dado();
      c.putImageData(d, 0, 0);
      aguas.globalAlpha = alfa; aguas.drawImage(c.canvas, 0, 0, w, h);
    }
    const s = surco.getImageData(0, 0, w, h).data, l = laton.getImageData(0, 0, w, h).data,
      a = aguas.getImageData(0, 0, w, h).data;
    const sale = surco.createImageData(w, h), p = sale.data;
    const suerte = Array.from({ length: W * H }, dado);
    const alto = (x, y) => { const i = 4 * (Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))); return l[i] - s[i]; };
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = 4 * (y * w + x), qx = (x % U) / U, qy = (y % U) / U;
        const corte = s[i] / 255, metal = l[i] / 255, veta = a[i] / 255;
        // La luz entra por arriba a la izquierda, igual que en la mesa.
        const canto = (alto(x + 1, y + 1) - alto(x - 1, y - 1)) / 255;
        const junta = Math.min(qx, qy, 1 - qx, 1 - qy);
        const hueco = 1 - 0.42 * Math.exp(-Math.min(qx, qy) * 17);
        const k = (0.56 + 0.26 * suerte[Math.floor(y / U) * W + Math.floor(x / U)] + 0.62 * veta) * hueco *
          Math.min(1, 0.3 + junta * 34);
        const filo = 15 * Math.exp(-(((Math.min(1 - qx, 1 - qy) - 0.026) / 0.012) ** 2));
        for (let c = 0; c < 3; c++) {
          let v = [23, 30, 44][c] * k + filo * [0.7, 0.86, 1][c];
          v = mix(v, [122, 135, 158][c], 0.46 * corte);
          v = mix(v, [208, 160, 88][c] * (0.88 + 0.5 * canto), metal);
          p[i + c] = v + 26 * canto * (1 - metal);
        }
        p[i + 3] = 255;
      }
    surco.putImageData(sale, 0, 0);
    lamina = surco.canvas; sello = W + '/' + H; lamina.lado = U;
    return lamina;
  }
  // Se pinta en unidades de losa. El máster la ve translúcida, con su mapa debajo.
  function losas(g, celdas, ajena, W, H) {
    const c = pizarra(W, H), U = c.lado, sin = new Set(celdas.map((q) => q.join(',')));
    g.save();
    g.imageSmoothingQuality = 'high';
    g.globalAlpha = ajena ? 1 : 0.66;
    for (const [x, y] of celdas) g.drawImage(c, x * U, y * U, U, U, x, y, 1.004, 1.004);
    // Las losas ya vistas quedan por encima y dan sombra sobre las que esperan.
    for (const [x, y] of celdas)
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const a = x + dx, b = y + dy;
        if (a < 0 || b < 0 || a >= W || b >= H || sin.has(a + ',' + b)) continue;
        const x0 = dx > 0 ? x + 1 : x, y0 = dy > 0 ? y + 1 : y, hondo = dx < 0 || dy < 0 ? 0.24 : 0.13;
        const tono = g.createLinearGradient(x0, y0, x0 - dx * hondo, y0 - dy * hondo);
        tono.addColorStop(0, 'rgba(3,5,9,.78)'); tono.addColorStop(1, 'rgba(3,5,9,0)');
        g.fillStyle = tono; g.fillRect(x, y, 1, 1);
      }
    g.restore();
  }
  return { azar, lienzo, astro, trazar, losas };
})();

// Un farol y una antorcha. El mundo llega hasta donde llega.
//
// La luz da color y es de todos. La visión sólo da plata y es de quien la tiene.
// El farol y la antorcha de Bran cuelgan de un herraje, en el canto de su ficha. La
// luz nace en su peana y viaja con ella, sin retraso. De quien no se ve no se dice
// nada: ni dónde está, ni cuántos quedan.
//
// Ensayo aparte, sólo en /velada/?…&combate=velas. La sala decide qué ve Bran y
// aquí se levanta la piedra, se mueve la llama y se calcula su sombra. En
// cualquier otra mesa el módulo no existe y nadie cambia una línea.
globalThis.velasDeMesa = (() => {
  if (new URLSearchParams(location.search).get('combate') !== 'velas') return;
  document.documentElement.dataset.velas = '';
  const lado = ladoMaximo,
    HUNDIDA = 0.115;
  const MAX_LUCES = 7,
    MAX_BULTOS = 10,
    MAX_TAPIAS = 10;
  const quieto = () => reduced.matches;
  let v = null,
    mesa = null,
    firma = '',
    ultimo = 0,
    cola = false;

  // ── Losas ────────────────────────────────────────────────────────────
  // Una quinta banda de tileLevels: hundimiento, pizarra, ascua y ceniza.
  const banda = new Uint8Array(4 * lado * lado),
    losas = new Map();
  let version = 0,
    enMarcha = false;
  const clave = (x, y) => {
    const p = volumen.mesa({ x, y });
    return Math.floor(p.x) + lado * Math.floor(p.y);
  };
  const REPOSO = {
    oculta: [1, 1],
    recuerdo: [0.4, 0.5],
    vista: [0, 0],
  };
  function estadoDe(id) {
    if (!v) return 'oculta';
    if (v.ve.has(id)) return 'vista';
    return v.recuerdo.has(id) ? 'recuerdo' : 'oculta';
  }
  function asentar(ahora) {
    const focos = luces.filter((l) => l.i > 0.2);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < columns; x++) {
        const id = x + ',' + y;
        let losa = losas.get(id);
        if (!losa)
          losas.set(
            id,
            (losa = { x, y, k: -1, hund: 1, osc: 1, ascua: 0, ceniza: 0 })
          );
        losa.k = clave(x, y);
        let modo = estadoDe(id);
        // Al mover una luz, la piedra a su alcance se despereza.
        if (modo !== 'vista' && despereza(x, y)) modo = 'despierta';
        if (losa.modo === modo) continue;
        const [hund, osc] = modo === 'despierta'
          ? [Math.min(losa.modo === 'recuerdo' ? 0.4 : 1, 0.62), losa.modo === 'recuerdo' ? 0.45 : 0.8]
          : REPOSO[modo];
        const p = volumen.mesa({ x, y });
        const cerca = Math.min(
          6,
          ...focos.map((l) => Math.hypot(l.x - p.x, l.y - p.y))
        );
        const primera = losa.modo === undefined;
        const sube = hund < losa.hund - 0.03;
        Object.assign(losa, {
          modo,
          de: [losa.hund, losa.osc],
          a: [hund, osc],
          desde:
            ahora +
            (quieto() || primera
              ? 0
              : modo === 'despierta'
                ? 0
                : sube
                  ? cerca * (v?.fin ? 210 : 118)
                  : 90 + 40 * ((x * 7 + y * 3) % 5)),
          dura: quieto() || primera ? 1 : modo === 'despierta' ? 260 : sube ? 640 : 520,
          sube,
          suena: sube && modo === 'vista' && !primera,
        });
      }
  }
  // La losa llega con impulso, se pasa un pelo de la cota y asienta.
  const asiento = (t) => {
    const u = t - 1;
    return 1 + 2.35 * u * u * u + 1.35 * u * u;
  };
  function animar(ahora) {
    enMarcha = false;
    let cambia = false;
    for (const s of losas.values()) {
      if (s.k < 0) continue;
      const t = clamp((ahora - (s.desde || 0)) / (s.dura || 1), 0, 1);
      if (s.a) {
        const e = s.sube ? asiento(t) : ease(t);
        s.hund = mix(s.de[0], s.a[0], e);
        s.osc = mix(s.de[1], s.a[1], ease(clamp(t * 1.25, 0, 1)));
        s.ascua = s.sube && t < 1 ? Math.sin(Math.PI * Math.sqrt(t)) : 0;
        if (s.suena && t > 0.55) {
          s.suena = false;
          golpeDePiedra(s);
        }
        if (t < 1) enMarcha = true;
      }
      const c = brasas.get(s.x + ',' + s.y);
      s.ceniza = 0;
      if (c) {
        // La ceniza se posa enseguida. Las ascuas tardan en apagarse.
        const q = (ahora - c.desde) / 1000;
        const cae = clamp(q / 0.7, 0, 1),
          calor = c.vieja || quieto() ? 0 : Math.exp(-Math.max(0, q - 0.5) / 9);
        s.ceniza = 0.5 * cae + (calor > 0.02 ? 0.5 * calor * cae : 0);
        if (!c.vieja && q < 36) enMarcha ||= q < 0.8;
      }
      const u = 4 * s.k;
      const valores = [
        clamp((s.hund + 0.25) / 1.25, 0, 1),
        clamp(s.osc, 0, 1),
        clamp(s.ascua, 0, 1),
        s.ceniza,
      ];
      for (let i = 0; i < 4; i++) {
        const n = Math.round(valores[i] * 255);
        if (banda[u + i] !== n) {
          banda[u + i] = n;
          cambia = true;
        }
      }
    }
    if (cambia) version++;
  }
  // Cota de la losa para las peanas, los dados y las llamas que descansan en ella.
  function cota(p) {
    const k = Math.floor(p.x) + lado * Math.floor(p.y);
    if (p.x < 0 || p.y < 0 || p.x >= view.cols || p.y >= view.rows) return 0;
    return -((banda[4 * k] / 255) * 1.25 - 0.25) * HUNDIDA;
  }

  // ── El reverso de la losa ────────────────────────────────────────────
  // Lo desconocido es un solo grabado que cruza todas las losas. Se dibuja una
  // vez por tablero y se guarda como relieve: normal, latón y tono.
  const REVERSOS = ['carta', 'obsidiana', 'laceria'];
  const reverso = Math.max(0, REVERSOS.indexOf(new URLSearchParams(location.search).get('losa')));
  const grabado = (() => {
    const U = 144;
    let textura = null, sello = '', duena = null;
    const { lienzo, astro } = cartaDelCielo;
    // Lacería de ocho. Las cintas pasan de una losa a la siguiente.
    function laceria(surco, laton, W, H) {
      const trazos = [], media = 0.5, lado8 = Math.tan(Math.PI / 8);
      const cruce = (p, a, q, b) => {
        const d = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b);
        const t = ((q[0] - p[0]) * Math.sin(b) - (q[1] - p[1]) * Math.cos(b)) / d;
        return [p[0] + t * Math.cos(a), p[1] + t * Math.sin(a)];
      };
      const giro = (67.5 * Math.PI) / 180;
      for (let y = -1; y <= H; y++)
        for (let x = -1; x <= W; x++) {
          const c = [x + 0.5, y + 0.5];
          for (let i = 0; i < 8; i++) {
            const a = (i * tau) / 8, b = a + tau / 8;
            const p = [c[0] + media * Math.cos(a), c[1] + media * Math.sin(a)], q = [c[0] + media * Math.cos(b), c[1] + media * Math.sin(b)];
            const m = cruce(p, a + Math.PI - (Math.PI / 2 - giro) - 0.0001, q, b + Math.PI + (Math.PI / 2 - giro));
            trazos.push([p, m, q]);
          }
          // El cuadrado de las esquinas recoge las cintas en una estrella de cuatro.
          const e = [x, y], r = (media * lado8);
          for (let i = 0; i < 4; i++) {
            const a = (i * tau) / 4 + tau / 8, b = a + tau / 4;
            const p = [e[0] + r * Math.cos(a) * Math.SQRT2 * 0.7071, e[1] + r * Math.sin(a) * Math.SQRT2 * 0.7071];
            const q = [e[0] + r * Math.cos(b), e[1] + r * Math.sin(b)];
            trazos.push([p, [e[0] + r * 0.36 * Math.cos((a + b) / 2), e[1] + r * 0.36 * Math.sin((a + b) / 2)], q]);
          }
        }
      const pinta = (g, ancho, color) => {
        g.strokeStyle = color; g.lineWidth = ancho; g.lineCap = 'butt'; g.lineJoin = 'miter';
        for (const [p, m, q] of trazos) {
          g.beginPath(); g.moveTo(p[0] * U, p[1] * U); g.lineTo(m[0] * U, m[1] * U); g.lineTo(q[0] * U, q[1] * U); g.stroke();
        }
      };
      pinta(surco, 11, '#ddd'); pinta(surco, 6.5, '#000');
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) astro(laton, (x + 0.5) * U, (y + 0.5) * U, 0.075 * U, 8, 0.45);
    }
    function crear(gl, W, H) {
      const w = W * U, h = H * U, surco = lienzo(w, h), laton = lienzo(w, h);
      if (reverso === 0) cartaDelCielo.trazar(surco, laton, W, H, U);
      else if (reverso === 2) laceria(surco, laton, W, H);
      const s = surco.getImageData(0, 0, w, h).data, l = laton.getImageData(0, 0, w, h).data;
      const alto = new Float32Array(w * h), sale = new Uint8Array(4 * w * h);
      for (let i = 0; i < w * h; i++) alto[i] = l[4 * i] / 255 - s[4 * i] / 255;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const dx = alto[y * w + Math.min(w - 1, x + 1)] - alto[y * w + Math.max(0, x - 1)],
            dy = alto[Math.min(h - 1, y + 1) * w + x] - alto[Math.max(0, y - 1) * w + x];
          sale[4 * i] = 127.5 - 90 * dx; sale[4 * i + 1] = 127.5 - 90 * dy;
          sale[4 * i + 2] = l[4 * i]; sale[4 * i + 3] = s[4 * i];
        }
      textura = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, textura);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, sale);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    // Ocupa la unidad 12, que ningún otro material usa.
    return (gl, sitio) => {
      gl.activeTexture(gl.TEXTURE12);
      const ahora = view.cols + '/' + view.rows;
      if (duena !== gl || sello !== ahora) {
        if (duena === gl && textura) gl.deleteTexture(textura);
        duena = gl; sello = ahora;
        crear(gl, view.cols, view.rows);
      }
      gl.bindTexture(gl.TEXTURE_2D, textura);
      gl.uniform1i(sitio, 12);
      gl.activeTexture(gl.TEXTURE0);
    };
  })();

  // ── Geometría que corta la luz ───────────────────────────────────────
  let bultos = [],
    tapias = [];
  const uniformes = {
    focos: new Float32Array(4 * MAX_LUCES),
    genios: new Float32Array(4 * MAX_LUCES),
    tintes: new Float32Array(3 * MAX_LUCES),
    bultos: new Float32Array(4 * MAX_BULTOS),
    tapias: new Float32Array(4 * MAX_TAPIAS),
    altos: new Float32Array(MAX_TAPIAS),
    ficha: new Float32Array([1e3, 1e3, 1e3, 1e3]),
  };
  const punto = (x, y) => volumen.mesa({ x: x - 0.5, y: y - 0.5 });
  let cantos = '',
    muros = [];
  function murallas() {
    const scene = mesa?.scene;
    if (!scene) return;
    const sello = [scene.instance, view.portrait, columns, rows].join('/');
    if (cantos === sello) return;
    cantos = sello;
    muros = [];
    const filas = [...scene.edges]
      .filter((e) => e.kind === 'wall' && !['window', 'fence', 'grate'].includes(e.style))
      .sort((a, b) => a.axis.localeCompare(b.axis) || (a.axis === 'v' ? a.x - b.x || a.y - b.y : a.y - b.y || a.x - b.x));
    let tramo = null;
    for (const e of filas) {
      const v0 = e.axis === 'v';
      const largo = v0 ? e.y : e.x,
        fijo = v0 ? e.x : e.y;
      if (tramo && tramo.v === v0 && tramo.fijo === fijo && tramo.hasta === largo)
        tramo.hasta = largo + 1;
      else muros.push((tramo = { v: v0, fijo, desde: largo, hasta: largo + 1 }));
    }
    for (const m of muros) {
      m.a = m.v ? punto(m.fijo, m.desde) : punto(m.desde, m.fijo);
      m.b = m.v ? punto(m.fijo, m.hasta) : punto(m.hasta, m.fijo);
      m.alto = 0.62;
    }
    const p = v?.puerta;
    if (p) {
      const a = p.axis === 'v' ? punto(p.x, p.y) : punto(p.x, p.y);
      const b = p.axis === 'v' ? punto(p.x, p.y + 1) : punto(p.x + 1, p.y);
      muros.push({ a, b, alto: 0.6, puerta: true });
    }
  }
  function libreEntre(a, b) {
    for (const m of tapias) {
      if (m.alto < 0.15) continue;
      const dx = b.x - a.x, dy = b.y - a.y, ex = m.b.x - m.a.x, ey = m.b.y - m.a.y;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-6) continue;
      const qx = m.a.x - a.x, qy = m.a.y - a.y;
      const t = (qx * ey - qy * ex) / den, u = (qx * dy - qy * dx) / den;
      if (t > 1e-4 && t < 0.9999 && u > -0.001 && u < 1.001) return false;
    }
    return true;
  }
  function alcanza(celda, x, y, radio) {
    if (!celda || Math.hypot(celda.x - x, celda.y - y) > radio) return false;
    return libreEntre(volumen.mesa(celda), volumen.mesa({ x, y }));
  }
  function despereza(x, y) {
    if (mano?.libre) return alcanza(mano.celda, x, y, v.farol);
    return !!viaje && alcanza(viaje, x, y, v.antorcha.arde ? v.antorcha.alcance : v.farol);
  }

  // ── Llamas ───────────────────────────────────────────────────────────
  // El farol no tiembla y sus seis montantes dibujan una rueda de sombras. La
  // antorcha llega más lejos y su llama baila, así que las sombras bailan con ella.
  const LUZ = {
    farol: { hasta: 4.35, brillo: 0.92, tinte: [1, 0.81, 0.52], tiembla: 0.12, reja: 1, baila: 0 },
    antorcha: { hasta: 6.2, brillo: 1.04, tinte: [1, 0.6, 0.27], tiembla: 2.1, reja: 0, baila: 0.075 },
    propia: { hasta: 3.4, brillo: 0.8, tinte: [0.36, 0.72, 1], tiembla: 0.3, reja: 0, baila: 0 },
  };
  const BRASERO = { cuales: [0, 1], hasta: 4.3, tinte: [1, 0.62, 0.28], tiembla: 1.5, reja: 2, baila: 0.05 };
  const DESTELLO = { hasta: 1.7, tinte: [1, 0.74, 0.41], tiembla: 1, reja: 0, baila: 0 };
  const foco = (id, genio, z) => ({ id, x: 0, y: 0, z, i: 0, genio });
  const luces = [
    foco('propia', LUZ.farol, 0.6), foco('brasero0', BRASERO, 1), foco('brasero1', BRASERO, 1), foco('destello', DESTELLO, 0.4),
    foco('ajena', LUZ.farol, 0.6), foco('suelo', LUZ.farol, 0.6), foco('herraje', { ...LUZ.farol, hasta: 2.5 }, 0.7),
  ];
  // El farol cuelga, se arrastra o queda en una losa. x, y, z es su anilla.
  const farol = { x: 0, y: 0, z: 0, k: 1, vx: 0, vy: 0, lugar: null, luz: 1, humo: -Infinity, ax: 0, ay: 0, wx: 0, wy: 0 };
  const lumbre = [0, 1].map(() => ({ alto: 0, impulso: 0, prende: -Infinity }));
  const tea = { alto: 0, impulso: 0 };
  let mano = null, viaje = null, antesDeBran = null, percha = null, alba = 0, caida = 0, brio = 0, vida = 1;
  const brasas = new Map();
  const abertura = () =>
    v?.abierta ? (compuertas.summary?.()[0]?.apertura ?? 1) : 0;
  function enPeana(id) {
    const b = peanasDirigidas.asiento?.(id) || mesa?.actors.find((q) => q.id === id);
    if (!b) return null;
    const p = volumen.mesa(b), talla = b.tamano || cunosDeMesa.size(b.size);
    return { x: p.x, y: p.y, z: Math.max(cota(p), 0) + (b.z || 0) + 0.13 * talla, R: 0.415 * talla };
  }
  const enElSuelo = () => Array.isArray(v?.sitio);
  const cuelga = () => !!v && !mano && !enElSuelo();
  function sitioDelFarol() {
    if (mano?.libre) return mano.destino;
    if (enElSuelo()) {
      const p = volumen.mesa({ x: v.sitio[0], y: v.sitio[1] }), k = clamp(64 / Math.max(1, view.tile * camaraMapa.scale), 0.68, 0.9);
      return { x: p.x, y: p.y, z: cota(p) + k, k };
    }
    return percha && { x: percha.gancho.x, y: percha.gancho.y, z: percha.gancho.z, k: 0.98 * percha.k };
  }
  // Un muelle amortiguado. Se pasa un poco de la medida y vuelve, como una llama.
  function muelle(o, meta, dt, rigidez, freno) {
    const s = Math.min(dt, 40) / 1000;
    o.impulso += ((meta - o.alto) * rigidez - o.impulso * freno) * s;
    o.alto = quieto() ? meta : Math.max(0, o.alto + o.impulso * s);
    return !quieto() && (Math.abs(meta - o.alto) > 0.004 || Math.abs(o.impulso) > 0.02);
  }
  function seguir(dt) {
    const d = sitioDelFarol(), s = dt / 1000;
    let mueve = false;
    if (d) {
      if (farol.lugar === null || quieto()) Object.assign(farol, { ...d, vx: 0, vy: 0, lugar: true });
      else {
        const [rigidez, freno] = mano?.libre ? [420, 38] : [92, 15], pasos = Math.max(1, Math.ceil(dt / 8));
        for (const [c, w] of [['x', 'vx'], ['y', 'vy']])
          for (let i = 0; i < pasos; i++) {
            farol[w] += ((d[c] - farol[c]) * rigidez - farol[w] * freno) * (s / pasos);
            farol[c] += farol[w] * (s / pasos);
          }
        const lejos = Math.hypot(d.x - farol.x, d.y - farol.y), f = 1 - Math.exp(-dt / 80);
        farol.z = mix(farol.z, d.z + (mano ? 0 : Math.min(0.5, lejos * 0.3)), f);
        farol.k = mix(farol.k, d.k, f);
        mueve = lejos > 0.002 || Math.hypot(farol.vx, farol.vy) > 0.01 || Math.abs(farol.z - d.z) > 0.002 || Math.abs(farol.k - d.k) > 0.002;
      }
    }
    // Colgado, se mece con los pasos de Bran. En el aire, con la mano.
    const b = enPeana('bran');
    let ex = 0, ey = 0;
    if (b && antesDeBran && !quieto()) {
      ex = clamp((b.x - antesDeBran.x) / Math.max(s, 0.004), -9, 9); ey = clamp((b.y - antesDeBran.y) / Math.max(s, 0.004), -9, 9);
    }
    antesDeBran = b && { x: b.x, y: b.y };
    const [fx, fy] = mano?.libre ? [farol.vx, farol.vy] : cuelga() ? [ex * 0.5, ey * 0.5] : [0, 0];
    const paso = Math.min(dt, 34) / 1000, tira = enElSuelo() && !mano ? 0 : 1;
    for (const [a, w, e] of [['ax', 'wx', fx], ['ay', 'wy', fy]]) {
      farol[w] += (-52 * farol[a] - 2.1 * farol[w] + e * 1.5 * tira) * paso;
      farol[a] = quieto() || !tira ? farol[a] * 0.8 : clamp(farol[a] + farol[w] * paso, -0.5, 0.5);
    }
    mueve ||= Math.abs(farol.ax) + Math.abs(farol.ay) > 0.002 || Math.abs(farol.wx) + Math.abs(farol.wy) > 0.012;
    const arde = v && !caida && !v.apagada && !(cuelga() && v.antorcha.arde) ? 1 : 0;
    farol.luz = mix(farol.luz, arde, 1 - Math.exp(-dt / (arde ? 150 : 110)));
    const h = mesa?.actors[0], sana = h ? clamp(h.hp / Math.max(1, h.maxHp), 0, 1) : 1, turno = mesa?.active === 'bran' && !mesa?.attack ? 1 : 0;
    vida = quieto() ? sana : mix(vida, sana, 1 - Math.exp(-dt / 420));
    brio = mix(brio, turno, 1 - Math.exp(-dt / 260));
    return mueve || Math.abs(farol.luz - arde) > 0.01 || Math.abs(vida - sana) > 0.004 || Math.abs(brio - turno) > 0.01;
  }
  // Tres pasos de antorcha: entera, media y cabo.
  const resto = () => [0, 0.62, 0.8, 1][clamp(v?.antorcha.quedan ?? 3, 0, 3)];
  function iluminar(dt, ahora) {
    let vivo = false;
    const [l, b0, b1, d, otra, suelo, mesita] = luces, luz = (q, meta, ms) => {
      q.i = quieto() ? meta : mix(q.i, meta, 1 - Math.exp(-dt / ms));
      if (Math.abs(q.i - meta) > 0.01) vivo = true;
    };
    const con = v?.antorcha.arde, lleva = v && !caida && (con || (v.sitio === 'bran' && !v.apagada && !mano?.libre));
    vivo = muelle(tea, con && !caida ? resto() : 0, dt, 190, 15) || vivo;
    // La luz de Bran está siempre en su peana, también en el aire.
    const b = enPeana('bran');
    if (b) Object.assign(l, { x: b.x, y: b.y, z: Math.max(b.z + 0.1, 0.56) });
    const genio = con ? LUZ.antorcha : LUZ.farol, llega = genio.hasta - (con ? 5 - v.antorcha.alcance : 0);
    if (l.genio !== genio) { l.genio = genio; l.i *= 0.35; }
    l.hasta = quieto() || !l.hasta ? llega : mix(l.hasta, llega, 1 - Math.exp(-dt / 170));
    if (Math.abs(l.hasta - llega) > 0.02) vivo = true;
    luz(l, lleva ? (genio.brillo + 0.16 * brio) * (0.72 + 0.28 * vida) * (con ? 0.35 + 0.65 * clamp(tea.alto / resto(), 0, 1.25) : 1) : 0, lleva ? 110 : 80);
    // El farol, cuando no va en el cinturón, alumbra desde donde está.
    Object.assign(suelo, { x: farol.x + farol.ax * farol.k * 0.7, y: farol.y + farol.ay * farol.k * 0.7, z: Math.max(farol.z - 0.55 * farol.k, 0.5) });
    luz(suelo, v && !caida && (mano?.libre || (enElSuelo() && !v.apagada)) ? LUZ.farol.brillo : 0, 110);
    // Lo que arde en el herraje también alumbra la madera.
    if (percha) {
      const p = con ? percha.llama : { x: farol.x + farol.ax * 0.6, y: farol.y + farol.ay * 0.6, z: farol.z - 0.6 * farol.k };
      Object.assign(mesita, { x: p.x, y: p.y, z: Math.max(0.42, p.z) });
      mesita.genio = { ...genio, hasta: con ? 3.1 : 2.6 };
    }
    luz(mesita, percha && !caida ? (con ? 0.62 * tea.alto : cuelga() ? 0.56 * farol.luz : 0) : 0, 90);

    [b0, b1].forEach((q, i) => {
      const a = v?.braseros[i], o = lumbre[i];
      if (!a) return void (q.i = 0);
      const p = volumen.mesa(a), meta = a.vivo && !caida ? 1 : 0;
      Object.assign(q, { x: p.x, y: p.y });
      vivo = muelle(o, meta, dt, 74, meta ? 7.4 : 14) || vivo;
      q.i = 0.98 * o.alto;
    });
    const a = v?.destello && mesa.actors.find((q) => q.id === v.destello);
    if (a && !a.defeated) Object.assign(d, volumen.mesa(a), { z: 0.42 });
    luz(d, a && !a.defeated && !v.fin ? 0.5 : 0, 130);
    // La luz de un rival viaja con su peana.
    const p = v?.portes?.find((q) => q.luz);
    if (p) {
      const f = (!velada(p.id) && enPeana(p.id)) || { ...volumen.mesa(p), z: 0 };
      otra.genio = { ...LUZ[p.luz], hasta: LUZ[p.luz].hasta * (p.alcance ? Math.min(1, (p.alcance + 1.25) / LUZ[p.luz].hasta) : 1) };
      Object.assign(otra, { x: f.x, y: f.y, z: Math.max((f.z || 0) + 0.1, 0.52) });
    }
    luz(otra, p && !v?.fin ? otra.genio.brillo * 0.9 : 0, 260);
    const gana = v?.fin === 'victoria' ? 1 : 0;
    alba = quieto() ? gana : mix(alba, gana, 1 - Math.exp(-dt / 900));
    caida = v?.fin === 'derrota' ? 1 : 0;
    if (Math.abs(alba - gana) > 0.004) vivo = true;
    const t = ahora / 1000;
    luces.forEach((q, i) => {
      // Cada llama tiembla a su aire. Un temblor corto y otro respirado.
      const g = q.genio, tiembla = quieto() ? 1 :
        1 + g.tiembla * (0.035 * Math.sin(t * 9.7 + i * 2.1) + 0.022 * Math.sin(t * 15.3 + i) + 0.03 * Math.sin(t * 4.77 + i * 4));
      const n = quieto() ? 0 : g.baila || 0;
      uniformes.focos.set([
        q.x + n * (Math.sin(t * 6.1 + i * 3) + 0.6 * Math.sin(t * 11.3 + i)), q.y + n * (Math.cos(t * 5.3 + i * 2) + 0.6 * Math.sin(t * 9.1 + i * 5)),
        q.z + n * 0.7 * Math.sin(t * 7.7 + i), q.i * tiembla * (1 - 0.35 * alba)], 4 * i);
      uniformes.genios.set([q.hasta || g.hasta, g.reja, 0.3, 0], 4 * i);
      uniformes.tintes.set(g.tinte, 3 * i);
    });
    return vivo;
  }
  function obstaculos() {
    murallas();
    const abre = abertura();
    tapias = muros.map((m) => ({ ...m, alto: m.puerta ? m.alto * (1 - clamp(abre * 1.15, 0, 1)) : m.alto }))
      .slice(0, MAX_TAPIAS);
    tapias.forEach((m, i) => {
      uniformes.tapias.set([m.a.x, m.a.y, m.b.x, m.b.y], 4 * i);
      uniformes.altos[i] = m.alto;
    });
    bultos = [];
    for (const a of mesa?.actors || []) {
      if (a.defeated || velada(a.id)) continue;
      const p = enPeana(a.id);
      if (p) bultos.push([p.x, p.y, p.R, p.z + 0.06 * p.R]);
    }
    for (const b of v?.braseros || []) {
      if (estadoDe(b.x + ',' + b.y) === 'oculta') continue;
      const p = volumen.mesa(b);
      bultos.push([p.x, p.y, 0.38, 0.5]);
    }
    bultos = bultos.slice(0, MAX_BULTOS);
    bultos.forEach((b, i) => uniformes.bultos.set(b, 4 * i));
  }

  // Un latido único para las losas y las luces. Sólo pide otro dibujo completo
  // mientras algo se mueve. El temblor va por el sombreador.
  function latir() {
    if (cola) return;
    cola = true;
    requestAnimationFrame(() => {
      cola = false;
      visualDirty = true;
    });
  }
  function paso() {
    const ahora = performance.now(),
      dt = clamp(ahora - ultimo, 1, 90);
    ultimo = ahora;
    const g = v && peanasDirigidas.movimiento();
    viaje = g?.actor === 'bran' && luces[0].i > 0.1 ? celdaEn(volumen.mesa(peanasDirigidas.asiento('bran'))) : null;
    obstaculos();
    const mueve = seguir(dt);
    const cambia = iluminar(dt, ahora);
    asentar(ahora);
    animar(ahora);
    if (mueve || cambia || enMarcha || mano || viaje || ahora - farol.humo < 2100) latir();
  }

  // ── Sonido ───────────────────────────────────────────────────────────
  let ultimaPiedra = 0;
  function golpeDePiedra(s) {
    const ahora = performance.now();
    if (ahora - ultimaPiedra < 34) return;
    ultimaPiedra = ahora;
    const n = (s.x * 5 + s.y * 3) % 7;
    tone('triangle', 212 + n * 13, 88 + n * 4, 0.085, 0.05);
    tone('sine', 96, 52, 0.12, 0.055);
  }
  function chispa(fuerte = 1) {
    tone('sawtooth', 2300, 640, 0.07, 0.014 * fuerte);
    tone('triangle', 330, 520, 0.24, 0.045 * fuerte, 0.03);
    tone('sine', 660, 990, 0.42, 0.03 * fuerte, 0.09);
  }
  function fogonazo() {
    tone('sawtooth', 70, 190, 0.5, 0.05);
    tone('triangle', 150, 46, 0.8, 0.12, 0.03);
    tone('sawtooth', 1900, 380, 0.34, 0.02, 0.02);
    for (let i = 0; i < 6; i++) tone('triangle', 2100 + 400 * Math.sin(i * 7), 900, 0.05, 0.018, 0.16 + i * 0.09 + 0.03 * Math.sin(i * 5));
  }
  function soplo() {
    tone('sine', 300, 90, 0.3, 0.06);
    tone('triangle', 1400, 260, 0.17, 0.018);
  }

  // ── Lo que llega de la sala ──────────────────────────────────────────
  const velada = (id) =>
    !!v && v.velados.includes(id);
  function recibir(table, prev) {
    if (!table?.cantera?.velas) return;
    const antes = v;
    mesa = table;
    const s = table.cantera.velas,
      junta = (lista) => new Set((lista || []).map((p) => p.join(',')));
    v = {
      ...s,
      ve: junta(s.vistas),
      recuerdo: junta(s.recuerdo),
      fin: ['victoria', 'derrota'].includes(table.cantera.fase)
        ? table.cantera.fase
        : null,
    };
    // Una noticia de la sala no suelta a Bran si aún puede andar desde donde está.
    elegido &&= prev?.actors[0].x === table.actors[0].x && prev?.actors[0].y === table.actors[0].y && libres().length > 0;
    // La losa del propio Bran siempre está arriba: la toca con los pies.
    if (!antes || firma !== table.scene.instance) {
      firma = table.scene.instance;
      losas.clear();
      brasas.clear();
      cantos = '';
      alba = v.fin === 'victoria' ? 1 : 0;
      farol.lugar = null;
      v.braseros.forEach((b, i) => Object.assign(lumbre[i], { alto: +b.vivo, impulso: 0, prende: -Infinity }));
    }
    const nuevas = !antes;
    for (const c of s.cenizas || []) {
      const id = c.x + ',' + c.y;
      if (!brasas.has(id))
        brasas.set(id, { desde: performance.now() + (nuevas ? -60000 : 260), vieja: nuevas });
    }
    if (antes) {
      if (s.apagada && !antes.apagada) {
        farol.humo = performance.now();
        soplo();
      }
      if (v.fin === 'derrota' && antes.fin !== 'derrota') {
        farol.humo = performance.now();
        setTimeout(soplo, 420);
      }
      if (v.fin === 'victoria' && antes.fin !== 'victoria') {
        [262, 330, 392, 523].forEach((f, i) =>
          tone('triangle', f, f * 1.005, 0.9, 0.045, 0.5 + i * 0.17));
        taracea.guardar(table);
      }
      s.braseros.forEach((b, i) => {
        if (!b.vivo || antes.braseros[i]?.vivo) return;
        lumbre[i].prende = performance.now();
        lumbre[i].impulso = 5.2;
        fogonazo();
      });
      if (s.antorcha.arde && !antes.antorcha.arde) { tea.impulso = 6; chispa(1.1); }
      if (!s.antorcha.arde && antes.antorcha.arde) { tea.humo = performance.now(); soplo(); }
      if (antes.apagada && !s.apagada) chispa();
      if (s.sucesos !== antes.sucesos) {
        voz = { suceso: s.suceso, hasta: performance.now() + 5200 };
        setTimeout(() => canteraBran.repasar?.(), 5250);
      }
    }
    contacto();
    visualDirty = true;
  }

  // ── Las luces de Bran ────────────────────────────────────────────────
  let hoja = null, asa = null, mango = null, alzada = null, elegido = false, apuntada = null;
  const pebeteros = [];
  const enTurno = () =>
    ['umbral', 'bran'].includes(mesa?.cantera?.fase) && !mesa.barrido;
  function celdaEn(p) {
    const x = view.portrait ? columns - 1 - Math.floor(p.y) : Math.floor(p.x),
      y = view.portrait ? rows - 1 - Math.floor(p.x) : Math.floor(p.y);
    return x >= 0 && y >= 0 && x < columns && y < rows ? { x, y } : null;
  }
  // La pieza asoma por encima del dedo, pero cae en la losa que se toca.
  function bajoElPuntero(e) {
    const punto = (alza) => camaraLibre.puntoEnMano(e.clientX, e.clientY - alza, 0.16)?.p;
    if (e.pointerType !== 'touch') return { p: punto(10), cae: punto(10) };
    return { p: punto(38), cae: punto(0) };
  }
  function destinoDe(p) {
    const c = p && celdaEn(p);
    if (!c) return { a: 'bran' };
    const b = mesa.actors[0];
    const i = v.braseros.findIndex((q) => q.x === c.x && q.y === c.y);
    if (i >= 0 && estadoDe(c.x + ',' + c.y) !== 'oculta')
      return { a: 'brasero', i, ...c };
    if (c.x === b.x && c.y === b.y) return { a: 'bran', ...c };
    return { a: 'losa', ...c };
  }
  const cerca = (a, c) => Math.max(Math.abs(a.x - c.x), Math.abs(a.y - c.y)) <= 1;
  function llevar({ a, x, y, i }) {
    if (!enTurno()) {
      porque();
      return Promise.resolve(false);
    }
    if (a === 'bran' && v.sitio === 'bran') return Promise.resolve(true);
    return direccion.mandar('vela.llevar', { a, ...(a === 'losa' ? { x, y } : a === 'brasero' ? { i } : {}) });
  }
  const antorcha = (arde) => (enTurno() ? direccion.mandar('vela.antorcha', { arde }) : (porque(), Promise.resolve(false)));
  // ── Mover a Bran ─────────────────────────────────────────────────────
  // Se arrastra, o se toca y después se toca la losa. Cuando no toca moverse, la
  // mesa dice qué falta. Una peana nunca se queda quieta sin explicación.
  const ESPERA = {
    riesgo: 'Te atacan. Toca antes su dado para que tire.',
    defensa: 'Te atacan. Defiéndete, o toca su dado para aceptar el golpe.',
    replica: 'Termina antes tu réplica.',
    herida: 'Recoge antes la Vida perdida. Toca un corazón.',
    fusion: 'Fusiona antes el d4 que has ganado.',
    victoria: 'Has ganado. Pulsa Repetir para volver a la puerta.',
    derrota: 'La noche ha terminado. Pulsa Repetir para volver a la puerta.',
  };
  const anda = () => enTurno() && !mesa.pool.some((d) => d.use === 'aim');
  const libres = () => (v && anda() && mesa.cantera.destinos) || [];
  function porque(a = mesa.actors[0]) {
    const w = mesa.roguelite.walk;
    direccion.aviso(
      a.id !== 'bran' ? 'A los goblins los mueve la sala. Tú llevas a Bran.' :
      ESPERA[mesa.cantera.fase] ||
      (!enTurno() ? 'Ahora mueven los goblins. Enseguida te toca.' :
      !anda() ? 'Tienes un ataque a medias. Lanza el dado del hacha o retira la Acción.' :
      w.base + w.bonus - w.spent < 1 ? 'No te quedan pasos. Ataca o cede el turno.' : 'Ahí no llegas. Elige una losa con huellas.'));
  }
  async function andar(d) {
    elegido = false;
    visualDirty = true;
    if (await direccion.mandar('move', { actor: 'bran', x: d.x, y: d.y, duel: d.duelo })) woodSound('seat', 0.34, 0, 0.6);
  }
  // Un toque sobre una peana. Devuelve si la noche ya lo ha atendido.
  function elegir(a) {
    if (!v) return false;
    const d = elegido && a.id !== 'bran' && libres().find((q) => q.x === a.x && q.y === a.y);
    if (d) return andar(d), true;
    if (a.id !== 'bran') return (elegido = false);
    if (!libres().length) return porque(), true;
    elegido = !elegido;
    apuntada = null;
    if (elegido) woodSound('lift', 0.3, 0, 0.6);
    canteraBran.repasar?.();
    visualDirty = true;
    return true;
  }
  function apuntar(e) {
    if (!elegido) return;
    const p = camaraLibre.puntoEnMano(e.clientX, e.clientY, 0)?.p, c = p && celdaEn(p);
    const d = c && libres().find((q) => q.x === c.x && q.y === c.y);
    if (d?.x === apuntada?.x && d?.y === apuntada?.y) return;
    apuntada = d ? { x: d.x, y: d.y } : null;
    visualDirty = true;
  }
  function tocarLosa(e) {
    if (!elegido || !v || (e.target !== canvas && e.target.id !== 'mesa-en-volumen')) return;
    const p = camaraLibre.puntoEnMano(e.clientX, e.clientY, 0)?.p, c = p && celdaEn(p), b = mesa.actors[0];
    if (c && c.x === b.x && c.y === b.y) return;
    const d = c && libres().find((q) => q.x === c.x && q.y === c.y);
    if (d) return void andar(d);
    elegido = false;
    if (c) fuera(c);
    canteraBran.repasar?.();
    visualDirty = true;
  }
  // Soltarlo donde no llega. Contra la puerta cerrada, la empuja.
  function fuera(c) {
    if (mesa.cantera.fase === 'umbral' && c.x >= v.puerta.x) abrir();
    else porque();
  }
  async function abrir() {
    if (!v || v.abierta) return;
    if (!enTurno()) return void porque();
    if (await direccion.mandar('vela.puerta')) {
      tone('triangle', 118, 47, 0.62, 0.12);
      tone('sine', 73, 39, 0.75, 0.13, 0.05);
      tone('sawtooth', 210, 90, 0.28, 0.012, 0.04);
    }
  }
  function crearBoton() {
    crearFarol();
    crearAntorcha();
    $('scene').addEventListener('click', tocarLosa);
    $('scene').addEventListener('pointermove', apuntar);
    // La puerta entera responde, no sólo su pomo.
    hoja = document.createElement('button');
    hoja.type = 'button';
    hoja.id = 'vela-puerta';
    hoja.title = 'Abrir la puerta de la cripta';
    hoja.setAttribute('aria-label', hoja.title);
    hoja.addEventListener('click', abrir);
    $('scene').append(hoja);
    // El brasero de al lado se enciende tocándolo.
    for (const i of BRASERO.cuales) {
      const b = (pebeteros[i] = document.createElement('button'));
      b.type = 'button'; b.id = 'brasero-' + i; b.className = 'luz-contacto'; b.hidden = true;
      b.title = 'Encender el brasero';
      b.setAttribute('aria-label', b.title);
      b.addEventListener('click', () => llevar({ a: 'brasero', i }));
      $('scene').append(b);
    }
    // Un dedo quieto, o L2 en la Steam Deck, no abre el menú del navegador.
    $('scene').addEventListener('contextmenu', (e) => {
      if (!e.target.closest?.('input,textarea,select,[contenteditable=true]')) e.preventDefault();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (mano || elegido)) {
        mano = null;
        elegido = false;
        canteraBran.repasar?.();
        visualDirty = true;
        return;
      }
      if (e.code !== 'KeyJ' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
        e.target?.closest?.('input,textarea,select,[contenteditable=true]') ||
        document.querySelector('dialog[open]') || !v || caida) return;
      e.preventDefault();
      alternar();
    });
  }
  const alternar = () => antorcha(!v.antorcha.arde);
  // Al señalar una luz se mece y arriba se lee qué hace.
  function asomar(boton, cual) {
    for (const [suceso, si] of [['pointerenter', cual], ['pointerleave', null], ['focus', cual], ['blur', null]])
      boton.addEventListener(suceso, () => {
        if (alzada === si) return;
        alzada = si;
        if (si === 'farol' && cuelga()) farol.wx += 0.9;
        canteraBran.repasar?.();
        visualDirty = true;
      });
  }
  function crearAntorcha() {
    const boton = (mango = document.createElement('button'));
    boton.type = 'button';
    boton.id = 'luz-antorcha';
    boton.className = 'luz-contacto';
    boton.style.cursor = 'pointer';
    boton.setAttribute('aria-keyshortcuts', 'J');
    asomar(boton, 'antorcha');
    boton.addEventListener('pointerdown', (e) => e.stopPropagation());
    boton.addEventListener('click', () => { if (v && !caida) antorcha(!v.antorcha.arde); });
    $('scene').append(boton);
  }
  function crearFarol() {
    const boton = (asa = document.createElement('button'));
    boton.type = 'button';
    boton.id = 'luz-farol';
    boton.className = 'luz-contacto';
    $('scene').append(boton);
    asomar(boton, 'farol');
    boton.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button || !v || caida || mano) return;
      e.preventDefault();
      e.stopPropagation();
      audioStart();
      boton.setPointerCapture(e.pointerId);
      mano = {
        id: e.pointerId, x0: e.clientX, y0: e.clientY, libre: false,
        destino: { x: farol.x, y: farol.y, z: farol.z, k: farol.k }, celda: null,
      };
    });
    boton.addEventListener('pointermove', (e) => {
      if (mano?.id !== e.pointerId) return;
      const { p, cae } = bajoElPuntero(e);
      if (!p || !cae) return;
      if (!mano.libre) {
        if (Math.hypot(e.clientX - mano.x0, e.clientY - mano.y0) < 6) return;
        mano.libre = true;
        elegido = false;
        boton.dataset.mano = '';
        woodSound('lift', 0.4, 0, 0.6);
      }
      mano.celda = celdaEn(cae);
      const k = clamp(62 / Math.max(1, view.tile * camaraMapa.scale), 0.62, 0.95);
      mano.destino = { x: p.x, y: p.y, z: 0.22 + k, k };
      mano.fin = destinoDe(cae);
      canteraBran.repasar?.();
      visualDirty = true;
    });
    const soltar = async (e, anulada = false) => {
      if (mano?.id !== e.pointerId) return;
      const m = mano;
      delete boton.dataset.mano;
      if (boton.hasPointerCapture(e.pointerId)) boton.releasePointerCapture(e.pointerId);
      mano.libre = false;
      // Un toque lo abre, lo enciende o lo recoge. Arrastrarlo lo deja en la losa.
      if (!anulada && m.fin) await llevar(m.fin);
      else if (!anulada && v.antorcha.arde && v.sitio === 'bran') await antorcha(false);
      else if (!anulada && (v.sitio !== 'bran' || v.apagada)) await llevar({ a: 'bran' });
      else if (!anulada) { farol.wx += 1.6; direccion.aviso('Arrastra el farol a una losa de al lado para dejarlo en el suelo.'); }
      if (mano === m) mano = null;
      canteraBran.repasar?.();
      visualDirty = true;
    };
    boton.addEventListener('pointerup', (e) => soltar(e));
    boton.addEventListener('pointercancel', (e) => soltar(e, true));
    boton.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) llevar({ a: 'bran' });
    });
  }
  function contacto() {
    if (!hoja) crearBoton();
    asa.setAttribute('aria-label', 'El farol de Bran, ' + (v.apagada ? 'apagado' : enElSuelo() ? 'en el suelo' : 'en el cinturón') + '. Alumbra ' + v.farol + ' losas.');
    mango.setAttribute('aria-label', 'La antorcha de Bran, ' + (v.antorcha.arde ? 'encendida' : 'apagada') + '. Alumbra ' + v.antorcha.alcance + ' losas. Le quedan ' + v.antorcha.quedan + ' rondas.');
  }
  function marco(boton, puntos, menos) {
    const xs = puntos.map((o) => o.x), ys = puntos.map((o) => o.y), x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
    boton.style.left = (x0 + x1) / 2 + 'px';
    boton.style.top = (y0 + y1) / 2 + 'px';
    boton.style.width = Math.max(menos, x1 - x0) + 'px';
    boton.style.height = Math.max(menos, y1 - y0) + 'px';
  }
  function colocar(proyectar) {
    if (!hoja) return;
    colocarBraseros(proyectar);
    hoja.hidden = !v || v.abierta || !camaraLibre.volumen || !!mano?.libre;
    const quicio = muros.find((m) => m.puerta);
    if (!hoja.hidden && quicio)
      marco(hoja, [quicio.a, quicio.b].flatMap((q) => [proyectar(q), proyectar(vec(q.x, q.y, 0.5))]), 46);
    const dedo = matchMedia('(any-pointer:coarse)').matches ? 44 : 30;
    asa.hidden = !v || !!caida || !camaraLibre.volumen || farol.lugar === null;
    mango.hidden = asa.hidden || !percha || !!mano?.libre;
    // Cada luz se coge por sí misma. La zona sensible la envuelve.
    const k = farol.k, en = (x, y, z) => proyectar(vec(farol.x + (x + farol.ax * -z) * k, farol.y + (y + farol.ay * -z) * k, farol.z + z * k));
    if (!asa.hidden) marco(asa, [en(-0.29, 0, -0.4), en(0.29, 0, -0.4), en(0, 0, 0.02), en(0, 0.26, -1)], dedo);
    if (!mango.hidden) {
      const { base, llama: a, k: e } = percha;
      marco(mango, [[-0.13, 0, 0.1], [0.13, 0, 0.1], [0, 0, 1.25 + 0.5 * tea.alto]].map(([x, y, z]) => proyectar(vec(a.x + x * e, a.y + y * e, base.z + z * e))), dedo);
    }
  }
  function colocarBraseros(proyectar) {
    pebeteros.forEach((boton, i) => {
      boton.hidden = !camaraLibre.volumen || !alMano(i);
      if (boton.hidden) return;
      const m = volumen.mesa(v.braseros[i]), z = relieveLosas.at(m);
      marco(boton, [vec(m.x - 0.34, m.y + 0.3, z), vec(m.x + 0.34, m.y - 0.3, z + 0.34)].map(proyectar), 44);
    });
  }
  // La losa que recibirá a Bran o al farol se señala con el mismo creciente de nácar.
  // Las demás a las que puede ir llevan huellas.
  function destinos() {
    if (elegido) return apuntada ? [{ ...apuntada, size: 1 }] : [];
    if (!mano?.libre || !mano.fin || mano.fin.x === undefined) return [];
    const b = mesa.actors[0], d = mano.fin;
    if (d.a !== 'bran' && !cerca(b, d)) return [];
    return [{ x: d.x, y: d.y, size: 1 }];
  }

  // ── Piezas ───────────────────────────────────────────────────────────
  // Las formas comunes se cargan después que este módulo.
  const tube = (...a) => volumen.tube(...a),
    orb = (...a) => volumen.orb(...a),
    spin = (...a) => volumen.spin(...a),
    hardware = (...a) => volumen.hardware(...a);
  const lat = (r, a, z) => vec(r * Math.cos(a), r * Math.sin(a), z);
  // El brasero, el farol, la antorcha y su herraje se esculpen en Blender.
  const TALLAS = { brasero: { modelo: 'brasero', capas: 3, atlas: [] }, luces: { modelo: 'luces', capas: 5, atlas: [] } };
  const talla = (cual) => esculturasVelada.consultar(TALLAS[cual])?.modelos;
  function esculpida(t, id, modelo, at, basis, metal, opt = {}) {
    t.add(t.mesh('noche/' + id, modelo), t.skin(deskWalnut, () => deskWalnut), at, basis, { brass: true, metal, ...opt });
  }
  // En las piezas de hierro, el metal codifica calor, procedencia y fase de luz.
  const metalDePercha = (f) => [f, 2, cuelga() ? farol.luz : 0];
  // La marca de quien lleva luz: un anillo plano pegado a la moneda. El del farol es un
  // cerco limpio con sus seis rejas. El de la antorcha, un canto de rescoldo.
  const anillo = (modo) => (poly) => {
    const n = poly.lean ? 40 : 84, m = 6;
    const dentro = cunosDeMesa.prueba ? 0.997 : 0.93, fuera = 2.05;
    const en = (i, j) => { const u = i / m; return { p: lat(mix(dentro, fuera, u), (j * tau) / n, 0.05 * u), uv: { x: u, y: modo } }; };
    for (let i = 0; i < m; i++)
      for (let j = 0; j < n; j++) {
        const q = [en(i, j), en(i + 1, j), en(i + 1, j + 1), en(i, j + 1)];
        poly(q.map((o) => o.p), vec(0, 0, 1), q.map((o) => o.uv), 248);
      }
  };
  const MARCA = { farol: 1, antorcha: 0.5, propia: 0 };
  function cerco(t, id, luz, fuerza) {
    // En los cantos A y D la luz de Bran se refleja en el metal de la propia
    // malla. No superponerle un disco, tampoco mientras se inclina la ficha.
    if (cunosDeMesa.prueba && id === 'bran') return;
    const q = fuerza > 0.02 && enPeana(id);
    if (!q) return;
    // En el torno liso el óleo llega hasta el metal. La luz se posa en
    // ese labio. Incluso al apagarse pierde intensidad sin invadir la cara.
    const z = q.z - (cunosDeMesa.prueba ? .019 * q.R / .415 : 0);
    hardware(t, 'cerco/' + luz, vec(q.x, q.y, z), anillo(MARCA[luz]), {
      basis: spin(0.3, q.R), metal: LUZ[luz].tinte, alpha: clamp(fuerza, 0, 0.98), noShadow: true, bruma: true,
    });
  }
  // Cada lengua arranca en un hueco distinto del hogar. Sus coordenadas,
  // semiancho, altura y desfase van en la malla, no hay una película sobre
  // el cuenco. El vértice dobla la columna y conserva la raíz en la madera.
  const hogares = {
    lena: [
      [-.084, -.134, .002, .137, .53, 2.4],
      [ .076, -.114, .008, .135, .48, 4.7],
      [ .012, -.034, .013, .168, .68,  .6],
      [-.178, -.028, .003, .095, .35, 7.7],
      [ .172, -.023, .004, .116, .42, 3.2],
      [-.066,  .072, .023, .138, .48, 6.9],
      [ .076,  .105, .014, .134, .39, 1.4],
      [-.121,  .159, .007, .071, .26, 5.2],
      [ .029,  .197, .002, .081, .23, 8.3],
    ],
    estopa: [
      [-.047, -.058, .027, .087, .39, 1.6],
      [ .014, -.013, .031, .123, .54, 4.3],
      [ .063,  .043, .020, .071, .27, 8.2],
      [-.044,  .064, .023, .079, .31,  .2],
    ],
  };
  const lenguas = (hogar) => (poly) => {
    const n = poly.lean ? 16 : 32, m = poly.lean ? 2 : 4;
    for (const [x, y, z, ancho, alto, fase] of hogares[hogar]) {
      const raiz = vec(x, y, z), perfil = vec(ancho, alto, fase);
      const punto = (i, j) => ({ x: 2 * i / m - 1, y: j / n });
      for (let j = 0; j < n; j++)
        for (let i = 0; i < m; i++)
          poly([raiz, raiz, raiz, raiz], perfil,
            [punto(i, j), punto(i + 1, j), punto(i + 1, j + 1), punto(i, j + 1)], 250);
    }
  };
  function fuego(t, hogar, at, k, alto, semilla) {
    if (alto < 0.02) return;
    hardware(t, 'lumbre/' + hogar, at, lenguas(hogar), {
      basis: [k, 0, 0, 0, k * (.24 + .76 * alto), 0, 0, 0, semilla],
      alpha: .98 * Math.min(alto * 1.75, 1), noShadow: true, bruma: true,
    });
  }
  // La vela tiene volumen dentro del vidrio. Crece de la mecha y conserva
  // su sitio al dejar el farol en la mesa o al balancearlo por el asa.
  function mecha(poly) {
    const perfil = [[.002, 0], [.013, .009], [.023, .026], [.024, .044], [.017, .073], [.007, .110], [0, .150]];
    const n = 12;
    const vert = (i, j) => {
      const [r, z] = perfil[i], a = tau * j / n;
      return { p: lat(r, a, z), n: lat(1, a, .18), uv: { x: j / n, y: z / .150 } };
    };
    for (let i = 0; i < perfil.length - 1; i++)
      for (let j = 0; j < n; j++) {
        const q = [vert(i, j), vert(i, j + 1), vert(i + 1, j + 1), vert(i + 1, j)];
        poly(q.map((v) => v.p), q.map((v) => v.n), q.map((v) => v.uv), 254);
      }
  }

  // Pavesas. Cada una sube, gira y se apaga por su cuenta.
  const pavesas = (n) => (poly) => {
    const dado = cartaDelCielo.azar(911 + n);
    for (let i = 0; i < n; i++) {
      const uv = { x: dado(), y: dado() }, id = (i + 0.5) / n;
      poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => vec(x, y, id)), vec(0, 0, 1), Array(4).fill(uv), 251);
    }
  };
  // avance < 0 las suelta sin parar. De 0 a 1 es un único estallido.
  function chispas(t, at, k, n, avance, fuerza) {
    if (fuerza < 0.02 || quieto()) return;
    hardware(t, 'pavesas/' + n, at, pavesas(n), { basis: [k, 0, 0, 0, avance, 0, 0, 0, 1], alpha: clamp(fuerza, 0, 0.98), noShadow: true, bruma: true });
  }
  const esfera = (kind, y = 0, x = 0) => (poly) => {
    const pinta = (pts, ns, uv, k) => poly(pts, ns, pts.map(() => ({ x, y })), k);
    pinta.lean = false;
    orb(pinta, vec(0, 0, 0), 1, kind);
  };
  function halo(t, p, r, fuerza, tinte) {
    if (fuerza < 0.02 || r < 0.01) return;
    hardware(t, tinte ? 'vela-halo-tinte' : 'vela-halo', p, esfera(240, 0, tinte ? 1 : 0), {
      basis: spin(0, r), alpha: clamp(fuerza, 0, 0.98), noShadow: true, bruma: true, ...(tinte ? { metal: tinte } : {}),
    });
  }
  const alMano = (i) => {
    const b = v?.braseros[i];
    return !!b && !b.vivo && v.abierta && (v.antorcha.arde || (v.sitio === 'bran' && !v.apagada)) && !mano && mesa.cantera.fase === 'bran' &&
      !mesa.barrido && cerca(mesa.actors[0], b) && estadoDe(b.x + ',' + b.y) !== 'oculta';
  };
  // El herraje se atornilla al canto izquierdo de la ficha. Donde no hay nogal a ese
  // lado, arriba a la derecha.
  function clavar(shape) {
    const folio = shape.ficha;
    percha = null;
    if (!folio) return;
    const libre = folio.x + (view.left / view.tile) - 0.1, z = shape.tapa.z + 0.02;
    const alLado = !view.portrait && libre > 0.95;
    const k = alLado ? clamp(libre / 1.45, 0.7, 1.12) : clamp(64 / view.tile, 0.6, 0.95);
    const base = alLado ? vec(folio.x - 0.2 * k, folio.y + Math.min(folio.h * 0.56, 1.45 * k), z) : vec(folio.x + folio.w - 1.12 * k, folio.y - 0.02, z);
    const lado = alLado ? -1 : 1;
    percha = {
      base, k, giro: alLado ? Math.PI : 0,
      gancho: vec(base.x + lado * 0.835 * k, base.y, base.z + 1.315 * k),
      puno: vec(base.x + lado * 0.03 * k, base.y - lado * 0.135 * k, base.z + 0.6 * k),
      llama: vec(base.x + lado * 0.03 * k, base.y - lado * 0.135 * k, base.z + 1.14 * k),
    };
  }
  function humo(t, at, desde, k) {
    const q = (performance.now() - desde) / 2000;
    if (!(q > 0 && q < 1) || quieto()) return;
    for (let i = 0; i < 7; i++) {
      const s = q - i * 0.055;
      if (s <= 0) continue;
      const a = 2.4 * i + 5 * s;
      hardware(t, 'vela-humo', at.vadd(vec(0.09 * s * Math.sin(a), 0.09 * s * Math.cos(a), 0.95 * s + 0.02 * i).scale(k)),
        esfera(244), { basis: spin(0, (0.03 + 0.13 * s) * k), alpha: 0.42 * (1 - q) * (1 - i / 9), noShadow: true, bruma: true });
    }
  }
  function build(t, shape, hit) {
    clavar(shape);
    const folio = shape.ficha;
    if (folio) uniformes.ficha.set([folio.x, folio.y, folio.x + folio.w, folio.y + folio.h]);
    taracea.build(t, shape);
    if (!v) return;
    const piezas = talla('luces');
    if (piezas && percha) {
      const [herraje, , , asta, brea] = piezas, { base, puno, llama, k, giro } = percha, b = spin(giro, k);
      esculpida(t, 'herraje', herraje, base, b, metalDePercha(tea.alto));
      esculpida(t, 'antorcha', asta, puno, b, metalDePercha(tea.alto));
      esculpida(t, 'brea', brea, puno, b, [Math.min(1, tea.alto) + (v.antorcha.quedan < 3 && !v.antorcha.arde ? 0.12 : 0), 0, 0]);
      if (tea.alto > 0.05) chispas(t, llama, 0.5 * k, 14, -1, 0.9);
      fuego(t, 'estopa', llama, k, tea.alto, 3.7);
      if (tea.alto > 0.05) {
        halo(t, llama.vadd(vec(0, 0, 0.16 * k)), 0.5 * k * tea.alto, 0.34);
      }
      humo(t, llama, tea.humo ?? -Infinity, 1.1 * k);
    }
    if (piezas && farol.lugar !== null && (percha || !cuelga())) {
      const { k, ax, ay, luz } = farol, at = vec(farol.x, farol.y, farol.z), b = [k, 0, 0, 0, k, 0, -ax * k, -ay * k, k];
      esculpida(t, 'farol', piezas[1], at, b, [luz, 1, 0]);
      esculpida(t, 'vidrios', piezas[2], at, b, [luz, 1, 1], { noShadow: true, bruma: true, alpha: 0.94 });
      const cera = vec(farol.x + ax * k * 0.66, farol.y + ay * k * 0.66, farol.z - 0.66 * k);
      if (luz > 0.03) {
        const p = vec(at.x + (.009 + ax * .721) * k, at.y + ay * .721 * k, at.z - .721 * k);
        hardware(t, 'llama-vela', p, mecha, { basis: spin(0, k * luz), alpha: .99, noShadow: true });
        halo(t, cera, 0.38 * k * luz * (0.96 + 0.08 * brio), 0.22);
      }
      humo(t, at, farol.humo, k);
    }
    const lleva = v.antorcha.arde ? 'antorcha' : 'farol';
    cerco(t, 'bran', lleva, luces[0].i > 0.02 ? Math.min(1, luces[0].i / LUZ[lleva].brillo) * (0.76 + 0.2 * vida) : 0);
    if (lleva === 'antorcha' && luces[0].i > 0.1) {
      const q = enPeana('bran');
      if (q) chispas(t, vec(q.x, q.y, q.z), 0.32, 6, -1, 0.48);
    }
    for (const q of v.portes || [])
      if (q.luz && !velada(q.id)) cerco(t, q.id, q.luz, Math.min(1, luces[4].i / 0.9));
    // Los braseros coronan los pilares que Bran ya conoce.
    const cuenco = talla('brasero');
    v.braseros.forEach((b, i) => {
      if (estadoDe(b.x + ',' + b.y) === 'oculta') return;
      const m = volumen.mesa(b), z = relieveLosas.at(m), at = vec(m.x, m.y, z), o = lumbre[i], f = o.alto, k = 0.98;
      luces[1 + i].z = z + 0.86;
      if (!cuenco) return;
      const base = spin(i ? -0.22 : 0.09, k), cerca = alMano(i), arde = clamp(f, 0, 1.2);
      esculpida(t, 'brasero', cuenco[0], at, base, [arde, 0, i * 1.7]);
      esculpida(t, 'brasas', cuenco[1], at, base, [Math.max(arde, cerca ? 0.16 : 0), 0, i]);
      esculpida(t, 'troncos', cuenco[2], at, base, [arde, 0, i]);
      const boca = at.vadd(vec(0, 0, 0.4 * k));
      if (f > 0.02) {
        chispas(t, boca, 0.95 * k, 34, -1, Math.min(0.95, f));
        fuego(t, 'lena', boca, k, f, 11.3 + i * 5.1);
        halo(t, boca.vadd(vec(0, 0, 0.22)), 0.51 * k * Math.min(1.25, f), 0.14);
      }
      const golpe = (performance.now() - o.prende) / 1500;
      if (golpe > 0 && golpe < 1) { chispas(t, boca, 1.5 * k, 60, golpe, 0.98); latir(); }
    });
    if (mano) hit({ type: 'vela', point: vec(farol.x, farol.y, farol.z), radius: 0.01 });
  }

  // ── La mesa recuerda ─────────────────────────────────────────────────
  // Cada sala superada queda embutida en el nogal de este puesto.
  const taracea = (() => {
    const llave = 'velada.taracea.1';
    let salas = [];
    try {
      salas = JSON.parse(localStorage.getItem(llave)) || [];
    } catch {}
    if (!Array.isArray(salas)) salas = [];
    let nace = -Infinity;
    // Sólo se promete donde hay nogal libre para verla.
    const cabe = () => {
      const libre = view.w - (view.left + view.cols * view.tile);
      return view.w >= 980 && view.height >= 600 && libre / view.tile - 0.86 >= 1.1;
    };
    function guardar(table) {
      const s = table.cantera.velas;
      salas = [
        ...salas,
        {
          c: table.scene.cols, r: table.scene.rows, camino: s.camino, ceniza: s.cenizas.map((c) => [c.x, c.y]),
          pilares: s.braseros.map((b) => [b.x, b.y, +b.vivo]), ronda: table.round, vida: table.actors[0].hp,
          muro: table.scene.edges.map((e) => [e.x, e.y, e.axis, +(e.kind === 'door')]),
        },
      ].slice(-4);
      nace = performance.now();
      try {
        localStorage.setItem(llave, JSON.stringify(salas));
      } catch {}
    }
    function dibujar(g, s, w, h) {
      const u = Math.min((w - 34) / s.c, (h - 52) / s.r),
        x0 = (w - u * s.c) / 2, y0 = 16;
      const at = (x, y) => [x0 + (x + 0.5) * u, y0 + (y + 0.5) * u];
      g.lineJoin = g.lineCap = 'round';
      const maderas = ['#7d5230', '#6b4226', '#8a6038', '#734a2c'];
      for (let y = 0; y < s.r; y++)
        for (let x = 0; x < s.c; x++) {
          g.fillStyle = maderas[(x * 3 + y * 5 + ((x * y) % 3)) % 4];
          g.fillRect(x0 + x * u + 0.8, y0 + y * u + 0.8, u - 1.6, u - 1.6);
        }
      g.strokeStyle = '#d9b277'; g.lineWidth = 2.6;
      g.strokeRect(x0 - 4, y0 - 4, s.c * u + 8, s.r * u + 8);
      g.strokeStyle = '#2a170b'; g.lineWidth = 1;
      g.strokeRect(x0 - 6.4, y0 - 6.4, s.c * u + 12.8, s.r * u + 12.8);
      for (const [x, y, eje, puerta] of s.muro || []) {
        g.strokeStyle = puerta ? '#e0bd80' : '#24130a'; g.lineWidth = puerta ? 2.4 : 5.4;
        g.beginPath(); g.moveTo(x0 + x * u, y0 + y * u);
        g.lineTo(x0 + (x + (eje === 'h')) * u, y0 + (y + (eje === 'v')) * u); g.stroke();
      }
      for (const [x, y, vivo] of s.pilares) {
        const [a, b] = at(x, y);
        g.fillStyle = '#1f110a'; g.beginPath(); g.arc(a, b, u * 0.33, 0, tau); g.fill();
        g.strokeStyle = vivo ? '#f0ae55' : '#8d6f4b'; g.lineWidth = 2.2; g.stroke();
      }
      // El camino de Bran, en hilo de latón.
      for (const [color, ancho] of [['#23120a', 5.6], ['#f0cf92', 2.7]]) {
        g.strokeStyle = color; g.lineWidth = ancho; g.beginPath();
        s.camino.forEach((p, i) => (i ? g.lineTo(...at(...p)) : g.moveTo(...at(...p))));
        g.stroke();
      }
      const [a, b] = at(...s.camino[0]);
      g.fillStyle = '#f0cf92'; g.beginPath(); g.arc(a, b, 5, 0, tau); g.fill();
      for (const c of s.ceniza) {
        const [x, y] = at(...c);
        g.strokeStyle = '#2a0f0a'; g.lineWidth = 6; const r = u * 0.2;
        for (const pase of [0, 1]) {
          if (pase) { g.strokeStyle = '#d2674a'; g.lineWidth = 3; }
          g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke();
        }
      }
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.font = '600 15px "Cinzel de clase",Georgia,serif';
      const texto = 'Ronda ' + s.ronda + ' · Vida ' + s.vida;
      g.fillStyle = '#1b0d06'; g.fillText(texto, w / 2, h - 10 + 1.3);
      g.fillStyle = '#e4bf85'; g.fillText(texto, w / 2, h - 10);
    }
    function build(t, shape) {
      if (!salas.length || !cabe()) return;
      const z = shape.tapa.z + 0.004, W = 248, H = 214;
      const libre = view.w - (view.left + view.cols * view.tile);
      const ancho = Math.min(2.05, libre / view.tile - 0.86);
      const alto = (ancho * H) / W;
      const huecos = Math.min(salas.length, Math.max(1, Math.floor((view.rows + 1.9) / (alto + 0.2))));
      const x = view.cols + 0.42 + (libre / view.tile - 0.42 - ancho) / 2;
      const edad = clamp((performance.now() - nace - 1300) / 1500, 0, 1);
      if (nace > 0 && edad < 1) latir();
      salas.slice(-huecos).reverse().forEach((s, i) => {
        const nueva = i === 0 && nace > 0;
        if (nueva && edad <= 0) return;
        const lamina = t.surface('taracea-velas/' + i, JSON.stringify(s), W, H, (g) => dibujar(g, s, W, H), 2);
        const cara = t.mesh('taracea-velas', (poly) =>
          volumen.plane(poly, [volumen.box(1, 1, 0.02)], 0, (p) => ({ x: p.x, y: p.y }), 17));
        t.add(cara, lamina, vec(x, 0.05 + i * (alto + 0.2), z), [ancho, 0, 0, 0, alto, 0, 0, 0, 1], {
          noShadow: true, alpha: nueva ? Math.min(0.99, ease(edad)) : 0.99,
        });
      });
    }
    return { guardar, build, get cabe() { return cabe(); }, get salas() { return salas.length; } };
  })();

  // ── Palabras ─────────────────────────────────────────────────────────
  let voz = null;
  const nombre = (a) => (velada(a.id) ? '' : null);
  function frase() {
    if (!v) return null;
    const fase = mesa.cantera.fase, b = mesa.actors[0];
    const paso = mesa.roguelite.walk.base + mesa.roguelite.walk.bonus - mesa.roguelite.walk.spent;
    const pasos = paso + (paso === 1 ? ' paso' : ' pasos');
    if (mano?.libre && mano.fin) {
      const d = mano.fin, junto = d.x !== undefined && cerca(b, d);
      if (d.a === 'bran') return { titulo: 'El farol, en el cinturón de Bran', pista: 'Alumbra ' + v.farol + ' losas y no se gasta.' };
      if (d.a === 'brasero') return { titulo: v.braseros[d.i].vivo ? 'Este brasero ya arde' : 'Encender el brasero', pista: v.braseros[d.i].vivo ? '' : junto ? 'Arderá toda la noche.' : 'Acerca antes a Bran.' };
      return { titulo: 'Dejar el farol en ' + String.fromCharCode(65 + d.x) + (d.y + 1), pista: junto ? 'Alumbra desde ahí. Un goblin puede apagarlo.' : 'Sólo en una losa junto a Bran.' };
    }
    if (alzada === 'antorcha' && ['umbral', 'bran'].includes(fase)) {
      const a = v.antorcha, rondas = a.quedan + (a.quedan === 1 ? ' ronda' : ' rondas');
      return a.quedan
        ? { titulo: 'Antorcha · ' + a.alcance + ' losas · ' + rondas, pista: a.arde ? 'Tócala para apagarla y guardar lo que queda.' : 'Tócala para encenderla. Pierde una losa por ronda.' }
        : { titulo: 'La antorcha se ha consumido', pista: 'Lleva a Bran junto a un brasero encendido.' };
    }
    if (alzada === 'farol' && ['umbral', 'bran'].includes(fase))
      return { titulo: 'Farol · ' + v.farol + ' losas', pista: enElSuelo() ? 'Tócalo para recogerlo.' : v.antorcha.arde ? 'Tócalo para apagar la antorcha y volver al farol.' : v.apagada ? 'Tócalo para encenderlo. Cuesta un paso.' : 'No se gasta. Arrástralo a una losa para dejarlo en el suelo.' };
    if (elegido) return { titulo: 'Mover a Bran', pista: 'Toca una losa con huellas.' };
    if (fase === 'umbral')
      return { titulo: 'La puerta de la cripta', pista: 'Arrastra a Bran para moverlo. Toca la puerta para abrirla.' };
    if (fase === 'avance') {
      const a = mesa.actors.find((q) => q.id === mesa.active);
      const u = mesa.cantera.ultimo;
      if (a && velada(a.id) && !(u?.origen === a.id && u.ronda === mesa.round))
        return { titulo: 'La cripta aguarda', pista: 'Enseguida te toca.' };
    }
    if (voz && performance.now() < voz.hasta) {
      if (voz.suceso === 'consumida') return { titulo: 'La antorcha se consume', pista: 'Vuelves al farol. Un brasero la deja como nueva.' };
      if (voz.suceso === 'renace' && fase === 'bran') return { titulo: 'El brasero aviva la antorcha', pista: 'Vuelve a estar entera.' };
      if (voz.suceso === 'antorcha' && fase === 'bran') return { titulo: 'La antorcha prende · ' + pasos, pista: 'Alumbra ' + v.antorcha.alcance + ' losas. Pierde una por ronda.' };
      if (voz.suceso === 'pisada' && fase === 'avance')
        return { titulo: 'Un goblin apaga tu farol', pista: 'Encenderlo en tu turno cuesta un paso.' };
      if (voz.suceso === 'puerta' && fase === 'bran' && b.x < v.puerta.x)
        return { titulo: 'La puerta cede · ' + pasos, pista: 'Empiezas tú. Arrastra a Bran para entrar.' };
      if (voz.suceso === 'brasero' && fase === 'bran')
        return { titulo: 'El brasero prende · ' + pasos, pista: 'Esa parte de la cripta ya no se apaga.' };
    }
    if (fase === 'victoria') return { titulo: 'Amanece en la cripta', pista: taracea.cabe ? 'Tu camino queda embutido en la mesa.' : 'Has cruzado la cripta en ' + mesa.round + (mesa.round === 1 ? ' ronda.' : ' rondas.') };
    if (fase === 'derrota') return { titulo: 'La luz de Bran se apaga', pista: 'Repite la noche desde la puerta.' };
    if (fase === 'bran' && !mesa.pool.some((d) => d.use === 'aim')) {
      const visibles = mesa.actors.slice(1).filter((a) => !a.defeated && !velada(a.id));
      if (v.apagada && !v.antorcha.arde) return { titulo: 'A oscuras · ' + pasos, pista: 'Toca el farol para encenderlo. Cuesta un paso.' };
      const brasero = BRASERO.cuales.some(alMano);
      if (brasero && visibles.length && !visibles.some((a) => cerca(b, a)))
        return { titulo: 'Tu turno · ' + pasos, pista: 'Toca el brasero para encenderlo, o ve a por un rival.' };
      if (!visibles.length) {
        return {
          titulo: 'Tu turno · ' + pasos,
          pista: brasero ? 'Toca el brasero para encenderlo.' :
            paso ? 'Arrastra a Bran para avanzar.' : 'Sin pasos. Cede el turno.',
        };
      }
    }
    return null;
  }
  // Son hipótesis de juego y se dice en la hoja.
  const reglas =
    '<details id="reglas-velas" open><summary>Tus luces</summary>' +
      '<p><b>Mover a Bran.</b> Arrástralo, o tócalo y toca después una losa con huellas. Con la puerta cerrada anda libre. Al abrirla empieza él, con dos pasos por turno.</p>' +
      '<p><b>El mundo llega hasta donde llega la luz.</b> Los muros, los pilares y la puerta cerrada hacen sombra. Lo que ya has visto queda a media altura. De quien no ves no sabes nada.</p>' +
      '<p><b>El farol</b> cuelga de tu ficha. Alumbra tres losas y no se gasta. Arrástralo a una losa de al lado para que alumbre desde allí. Un goblin puede apagarlo.</p>' +
      '<p><b>La antorcha</b> alumbra cinco, pero pierde una por ronda y a la tercera se consume. Tócala para encenderla o apagarla.</p>' +
      '<p><b>Los braseros</b> arden toda la noche. Acerca a Bran y tócalos. Junto a uno encendido, la antorcha vuelve a estar entera.</p>' +
      '<p><small>Ensayo: los alcances, los braseros, el gasto de la antorcha y que Bran empiece al abrir no están en el maestro.</small></p></details>';

  // ── Sombreador ───────────────────────────────────────────────────────
  const shader = {
    vertexDecl: 'flat out vec4 velo;',
    vertexCero: 'velo=vec4(0.);',
    // La llama de la vela, los penachos del fuego y cada pavesa.
    vertexMundo:
      `if(kind==250){
        // La corriente es común. Los remolinos ascienden por cada columna
        // y se deshacen arriba. La sección curva atraviesa la leña en 3D.
        float k=basis[0].x, h=st.y, fase=normal.z+basis[2].z;
        float t=driftTime, a=fase+2.9*t, b=1.36*fase+4.7*t;
        float remolino=h*6.6-5.3*t+fase;
        float ancho=normal.x*(1.-.56*h)*(.97+.13*sin(remolino*1.72));
        float alto=normal.y*(.99+.12*sin(a)+.11*sin(b)+.05*cos(6.7*t-fase));
        vec2 aire=vec2(.084+.081*sin(t*2.7),.051*cos(t*2.1));
        vec2 deriva=aire*h+vec2(.138*sin(remolino),.098*cos(1.24*remolino+.6*fase));
        deriva+=.044*vec2(cos(2.12*remolino-b*.31),sin(1.72*remolino-a*.17));
        // Al mirar desde arriba se ve el espesor de la columna. Reducir el
        // bamboleo en profundidad evita que una misma llama se pliegue sobre sí.
        vec2 fondo=vec2(-across.y,across.x);
        float cenital=smoothstep(.15,.95,eye.z);
        vec2 vaiven=deriva*h*alto-point.xy*(.27*h*h);
        vaiven-=fondo*(.95*cenital*dot(fondo,vaiven)+.227*cenital*cenital*h*alto);
        vec2 seccion=across.xy*st.x+fondo*(.21-.38*st.x*st.x)*(1.-cenital);
        world=offset+vec3((point.xy+ancho*seccion)*k+vaiven*basis[1].y,point.z*k+h*alto*basis[1].y);
        velo.x=fase;
      }else if(kind==254){
        float h=st.y, s=driftTime;
        world.xy+=basis[0].x*h*h*vec2(.008+.012*sin(6.3*s-2.6*h),.008*sin(3.9*s-5.*h));
        world.z+=basis[2].z*h*(.009*sin(5.5*s)+.006*cos(9.3*s));
      }else if(kind==251){
        float k=basis[0][0],avance=basis[1][1],id=point.z;
        float vive=avance<0.?fract(driftTime*(.24+.34*st.y)+st.x):clamp(avance*(.75+.6*st.y),0.,1.);
        float giro=st.x*43.98,lejos=.27*sqrt(fract(st.y*7.31));
        vec2 rumbo=vec2(cos(giro),sin(giro));
        vec3 q=vec3(rumbo*lejos*(1.-.35*vive),.06+vive*(1.15+1.05*st.y));
        q.xy+=vec2(sin(vive*7.+id*61.),cos(vive*5.3+id*37.))*.13*vive;
        if(avance>=0.)q=vec3(rumbo*(.1+vive*(.35+.75*st.y)),.1+(.6+1.1*st.x)*sin(vive*2.7));
        float talla=(.0045+.0081*fract(st.x*13.7))*(1.-vive*vive)*(avance<0.?smoothstep(.16,.36,vive):1.);
        float r=.35*cos(vive*13.+giro);
        world=offset+q*k+(across*(point.x+r*point.y)+cross(across,eye)*point.y*1.52)*talla;
        N=vec3(vive,st.y,id);uv=point.xy;
      }`,
    vertex:
      `{
          velo=texelFetch(tileLevels,ij+ivec2(0,${4 * lado}),0);
          local.z-=(velo.r*1.25-.25)*${HUNDIDA.toFixed(3)};
        }`,
    fragDecl:
      `flat in vec4 velo;
    uniform vec4 velas[${MAX_LUCES}];
    uniform vec4 genios[${MAX_LUCES}];
    uniform vec3 tintes[${MAX_LUCES}];
    uniform vec4 bultos[${MAX_BULTOS}];
    uniform vec4 tapias[${MAX_TAPIAS}];
    uniform float altos[${MAX_TAPIAS}];
    uniform ivec2 cuerpos;
    uniform vec2 alba;
    uniform vec4 hojaFicha;
    uniform sampler2D carta;
    uniform int reverso;
    // Lo que el reverso aporta a la luz: cuánto hay, latón y pulido.
    float cielo=0.,laton=0.,espejo=0.;`,
    // Piezas que sólo existen de noche. Emiten su propia luz.
    solidos:
      `if(kind>=240&&kind<=254){
        vec3 mira=normalize(eye-world*convergence);
        float frente=clamp(dot(n,mira),0.,1.);
        if(kind==240){
          float cerca=frente*frente;
          vec3 tono=uv.x>.5?alloy:mix(vec3(1.,.36,.08),vec3(1.,.74,.36),cerca);
          pixel=vec4(tono,opacity*cerca*cerca*.72);
        }else if(kind==241||kind==242){
          // Hierro y latón. Los contactos y el pulido se hornean en los propios
          // vértices. El martillado se atenúa a la distancia normal de lectura.
          if(dot(n,mira)<0.)n=-n;
          bool dorado=kind==242;
          float oclusion=.23+.77*uv.x, desgaste=uv.y;
          float paso=length(fwidth(local));
          float muestra=1.-smoothstep(.004,.023,paso);
          float oxido=stoneNoise(local*18.6+1.6);
          float martillo=stoneNoise(local*48.+oxido);
          float poro=stoneNoise(local*185.+martillo*.4);
          float golpe=abs(martillo-.48);
          float angulo=atan(local.y,local.x);
          float surco=sin(local.z*776.+4.*oxido+.94*martillo);
          float picado=clamp(.65*golpe+.85*poro-.51,0.,1.);
          float rugoso=1.-.52*float(dorado);
          float talla=muestra*(.0023*golpe+.00051*poro+.00016*surco)*rugoso;
          vec3 a=cross(dFdy(world),n),b=cross(n,dFdx(world));
          float det=dot(a,dFdx(world));
          vec3 normal=normalize(n-(a*dFdx(talla)+b*dFdy(talla))*sign(det)/max(abs(det),.00000002));
          vec3 r=reflect(-mira,normal);
          float borde=pow(1.-clamp(dot(normal,mira),0.,1.),3.);
          float claro=max(0.,dot(normal,L)), alto=.35+.65*max(0.,normal.z);
          float metal=.30+.45*desgaste+.25*smoothstep(.15,.80,oxido);
          vec3 veta=mix(vec3(.104,.086,.079),vec3(.242,.217,.202),oxido);
          if(dorado)veta=mix(vec3(.249,.126,.059),vec3(.546,.381,.201),oxido);
          veta*=1.+muestra*(.23*(poro-.5)+.24*(martillo-.5)+.035*surco);
          veta=mix(veta,vec3(.48,.197,.072),.31*smoothstep(.64,.84,oxido+.25*picado));
          vec3 reflejo=studio(r);
          // La rendija fría del techo y el rebote de madera en los biseles.
          reflejo+=vec3(.87,.86,.90)*pow(max(0.,dot(r,normalize(vec3(-.72,.24,.63)))),12.);
          reflejo+=vec3(.44,.248,.097)*exp(-abs(r.z+.13)*10.);
          vec3 tinte=dorado?vec3(.66,.468,.268):vec3(.31,.305,.317);
          float brillo=pow(max(0.,dot(normal,normalize(L+mira))),dorado?44.:26.);
          vec3 c=veta*(.42+.41*alto+.31*claro)+tinte*metal*(.69*reflejo+brillo*.74+.48*borde);
          c+=muestra*(.21*picado+.09*smoothstep(.70,.95,poro))*tinte*(alto+.28);
          // El fuego se refleja en las paredes interiores y en los remaches.
          vec3 llama=alloy.y<.5?vec3(.0,.0,.649):alloy.y<1.5?vec3(0.,0.,-.66):vec3(.03,-.135,1.26);
          vec3 rumbo=normalize(basis*(llama-local));
          float luz=clamp(alloy.x,0.,1.);
          float arriba=alloy.y<.5?smoothstep(.22,.49,local.z):.55;
          float pulso=.91+.09*sin(driftTime*6.8+alloy.z+angulo*2.);
          c+=luz*vec3(1.,.419,.085)*pulso*(.064*arriba+.36*max(0.,dot(normal,rumbo))+
                .65*pow(max(0.,dot(normal,normalize(rumbo+mira))),17.));
          if(alloy.y>1.5){
            // Rebote de la mecha en el soporte, sólo cuando cuelga el farol.
            vec3 candil=vec3(.835,.0,.66)-local;
            float rebote=alloy.z*max(0.,dot(normal,normalize(basis*candil)));
            c+=vec3(.32,.17,.061)*rebote/(.6+dot(candil,candil)*1.6);
          }
          c*=oclusion*(.66+.34*visibility(world,claro));
          pixel=vec4(c/(1.+max(c-.73,vec3(0.))*.65),opacity);
        }else if(kind==243||kind==245||kind==247){
          // Las grietas de los troncos siguen su veta. El centro permanece oscuro
          // incluso al avivar la llama. La incandescencia empieza bajo la leña.
          float arde=clamp(alloy.x,0.,1.);
          float s=stoneNoise(local*31.+.44);
          float polvo=stoneNoise(local*96.+s);
          float grano=stoneNoise(local*256.+s);
          float pulso=sin(driftTime*2.7+local.x*17.+alloy.z*9.)*.073+sin(driftTime*4.4+local.y*13.+1.2)*.059;
          float brillo=.40+.48*max(0.,dot(n,L))+.12*frente;
          float junta=abs(stoneNoise(local*23.)-.54);
          float grieta=1.-smoothstep(.015,.074,junta);
          float ceniza=smoothstep(.24,.86,s+.42*(polvo-.5));
          float temp=.51+.41*grieta+.17*s+.23*(1.-max(0.,n.z))-.35*ceniza+pulso;
          if(kind==245){
            vec2 v=vec2(uv.x*16.,uv.y*5.25);
            // Hendeduras a lo largo del tronco, partidas en secciones de
            // longitud desigual. La cara exterior conserva islas de ceniza.
            float fibra=v.x+.32*s+.17*polvo+.056*grano;
            float liston=floor(fibra+.5);
            float corte=v.y+.52*s+.28*polvo+fract(liston*.462)*3.63;
            float fino=1.-smoothstep(.007,.060,abs(fract(fibra)-.5));
            float astilla=1.-smoothstep(.01,.096,abs(fract(corte)-.5));
            grieta=max(.38*grieta,max(fino,.88*astilla)*(.34+.68*smoothstep(.16,.71,polvo)));
            ceniza=smoothstep(.11,.76,.66*ceniza+.35*polvo+.24*grano-.81*grieta);
            float nucleo=1.-smoothstep(.028,.22,length(local.xy)+.04*polvo);
            temp=.19+.13*s+.18*(1.-n.z)+.49*grieta-.09*ceniza+.26*nucleo+pulso;
          }
          if(kind==247){
            // Hogar detrás de los calados o de los respiraderos del farol.
            temp=local.z<0.?.56+.17*s:.76+.25*s+.23*grieta+pulso;
            brillo=.125;
          }
          vec3 c=mix(vec3(.116,.083,.061),vec3(.404,.375,.327),ceniza*.78);
          c*=brillo*(.75+.48*grano+.28*(polvo-.5))*(1.-.64*grieta);
          float brasa=clamp(arde*(temp+.07*(polvo-.5)),0.,1.4);
          c=c*(1.-.48*arde)+vec3(.47,.055,.006)*smoothstep(.12,.55,brasa)
            +vec3(.61,.20,.01)*smoothstep(.49,.88,brasa)
            +vec3(.19,.46,.085)*smoothstep(.81,1.14,brasa)+vec3(.0,.25,.33)*smoothstep(1.05,1.3,brasa);
          pixel=vec4(c,opacity);
        }else if(kind==244){
          // Filamentos de ceniza al apagarla.
          vec3 q=world*14.-vec3(0.,0.,driftTime*5.3);
          float humo=stoneNoise(q)+.55*stoneNoise(q*2.7+.51);
          pixel=vec4(vec3(.64,.62,.56),opacity*pow(frente,2.4)*smoothstep(.38,1.35,humo));
        }else if(kind==253||kind==252){
          float arde=kind==252?clamp(alloy.x,0.,1.):0.;
          float v=stoneNoise(local*vec3(69.,69.,11.));
          float hilo=stoneNoise(local*vec3(190.,190.,19.)+v*1.6);
          float trama=stoneNoise(local*vec3(147.,147.,215.));
          float fibra=stoneNoise(local*vec3(14.,14.,260.)+trama);
          float sombra=.53+.57*max(0.,dot(n,L))+.09*frente;
          vec3 c=mix(vec3(.149,.079,.044),vec3(.503,.332,.199),v*.56+.58*hilo);
          c*=.81+.28*trama+.15*hilo;
          if(kind==252){
            float borde=1.-smoothstep(.02,.25,min(uv.y,1.-uv.y));
            float tostado=smoothstep(.341,.575,local.z+.052*v+.028*trama);
            vec3 trapo=mix(vec3(.29,.181,.099),vec3(.898,.776,.554),.33*v+.41*trama+.26*fibra);
            trapo*=.94+.49*(fibra-.5)+.42*(trama-.5)+.093*borde;
            c=mix(trapo,vec3(.159,.113,.079)*(.41+v+trama*.54),tostado);
            c*=.77+.22*borde+.32*max(0.,n.z)+.37*frente;
            c+=vec3(.15,.128,.10)*tostado*smoothstep(.61,.86,.54*fibra+.46*trama);
            float candela=smoothstep(.345,.624,local.z)*arde;
            float ascuas=.30+.22*sin(driftTime*3.1+v*5.)+.63*smoothstep(.5,.8,.42*v+.4*trama+.35*fibra);
            c+=candela*(vec3(.82,.136,.013)*(.52+ascuas)+vec3(1.,.52,.083)*smoothstep(.68,1.3,ascuas));
          }
          pixel=vec4(c*sombra,opacity);
        }else if(kind==246){
          // Vidrio de seis caras. Sólo el paño frontal cubre la vela y su mecha.
          if(dot(n,mira)<0.)discard;
          vec2 b=abs(2.*uv-1.);
          float suciedad=stoneNoise(local*37.), gota=stoneNoise(local*153.);
          float velo=smoothstep(.58,1.,max(b.x,b.y))*(.54+.46*suciedad);
          float borde=pow(1.-frente,2.);
          vec3 ray=reflect(-mira,n);
          vec3 ventana=studio(ray);
          float activo=alloy.x;
          float raya=pow(max(0.,1.-abs(uv.x+uv.y*.16-.23-.18*ray.y)),33.);
          float dia=.15*suciedad+.15*gota+.42*raya;
          vec3 c=mix(vec3(.154,.161,.151),vec3(.96,.487,.103),activo);
          c+=ventana*(.244+.63*borde+dia)+vec3(1.,.87,.56)*raya*.41;
          pixel=vec4(c,opacity*(.24+.32*borde+.33*velo+.28*dia));
        }else if(kind==249){
          float gota=stoneNoise(local*110.);
          float nucleo=smoothstep(-.87,-.728,local.z);
          vec3 c=vec3(.355,.264,.14)*(.43+.34*max(0.,dot(n,L))+.19*gota);
          c+=alloy.x*vec3(.87,.488,.123)*(.22+.44*nucleo);
          pixel=vec4(c,opacity);
        }else if(kind==248){
          float r=uv.x,a=atan(local.y,local.x);
          if(uv.y>.25&&uv.y<.75){
            // Rescoldo: el canto está al rojo, sin una sola lengua de fuego.
            vec2 c=vec2(cos(a),sin(a));
            float aviva=stoneNoise(vec3(c*3.1,driftTime*.55)),grano=stoneNoise(vec3(c*13.,r*6.-driftTime*.4));
            float filo=exp(-r*(23.-7.*aviva))*(.43+.64*aviva),vaho=exp(-r*4.8)*.21*(.6+.6*grano);
            vec3 tono=mix(vec3(1.,.20,.02),vec3(1.,.74,.36),smoothstep(.35,1.05,filo));
            pixel=vec4(mix(vec3(1.,.36,.08),tono,smoothstep(.05,.4,filo)),opacity*clamp(filo+vaho,0.,1.));
          }else{
            // El cerco del farol no tiembla. Sus seis montantes lo cortan, como a la luz del suelo.
            float gajo=abs(fract(a*.95493)-.5);
            float arde=exp(-r*11.)*(1.-.86*uv.y*smoothstep(.40,.47,gajo));
            vec3 oro=mix(vec3(1.,.60,.20),vec3(1.,.93,.70),exp(-r*13.));
            pixel=vec4(mix(alloy*.8+vec3(.2)*arde,oro,uv.y),opacity*smoothstep(.0,.42,arde));
          }
        }else if(kind==250){
          // El gas caliente sube más deprisa que el borde de la llama.
          // Deformar el campo antes de colorearlo produce lenguas finas
          // que se separan de la punta, sin reiniciar ciclos de fotogramas.
          float x=uv.x,h=uv.y,s=velo.x;
          float t=driftTime*(1.+.12*sin(2.1*s));
          vec3 q=vec3(1.37*x+s*1.38,h*(4.4+.22*x*x)-3.4*t,s*.51+.33*t);
          float giro=stoneNoise(q*.87)-.5;
          q.xy+=vec2(.86,-.46)*giro;
          float pliegue=stoneNoise(q*vec3(1.98,1.66,1.35)+vec3(.69,.46*t,1.7))-.5;
          float fino=stoneNoise(q*vec3(5.2,3.8,2.1)+1.4*pliegue)-.5;
          float ruido=.54*giro+.47*pliegue+.30*fino;
          float distancia=abs(x+(.19+.61*h)*giro+.20*pliegue);
          float calor=.89-.93*distancia-.66*h-.52*h*h+ruido*(.60+.83*h);
          float borde=(1.-smoothstep(.65,1.,abs(x)))*(1.-smoothstep(.79,1.,h))*smoothstep(.0,.13,h);
          float gas=smoothstep(-.085,.136,calor);
          float humo=.20*smoothstep(-.38,.02,calor);
          float intensidad=opacity*borde*(gas*(.67+.26*smoothstep(.04,.55,calor))+humo*(1.-gas));
          vec3 c=mix(vec3(.84,.094,.012),vec3(1.,.47,.043),smoothstep(-.12,.17,calor));
          c=mix(c,vec3(1.,.85,.29),smoothstep(.09,.49,calor));
          c=mix(c,vec3(1.,.99,.84),smoothstep(.40,.81,calor));
          pixel=vec4(c,intensidad);
        }else if(kind==254){
          float h=uv.y;
          float nucleo=smoothstep(.08,.58,frente+.18*sin(3.14*h))*(1.-smoothstep(.54,.91,h));
          vec3 c=mix(vec3(1.,.56,.10),vec3(1.,1.,.83),nucleo);
          c=mix(vec3(.55,.35,.79),c,smoothstep(.02,.17,h));
          pixel=vec4(c,opacity*(.55+.45*nucleo));
        }else if(kind==251){
          float r=length(uv),vive=N.x;
          vec3 c=mix(vec3(1.,.90,.58),vec3(1.,.30,.04),smoothstep(.0,.65,vive));
          pixel=vec4(c,opacity*(1.-smoothstep(.15,1.,r))*(1.-smoothstep(.62,1.,vive))*(.7+.3*sin(driftTime*21.+N.z*90.)));
        }else{
          pixel=vec4(alloy,opacity);
        }
        return;
      }`,
    // Antes de la luz: pizarra con una estrella grabada, y la ceniza.
    pigmento:
      `vec3 rescoldo=vec3(0.);
      if(kind==8||kind==11||kind==12){
        vec2 q=fract(local.xy)-.5;
        float radio=length(q);
        if(velo.a>.002&&kind!=12){
          float cae=min(1.,velo.a*2.),calor=max(0.,velo.a*2.-1.);
          float grano=stoneNoise(vec3(local.xy*13.,2.)),fino=stoneNoise(vec3(local.xy*57.,5.));
          float mancha=cae*(1.-smoothstep(.16,.43,radio+.24*(grano-.5)));
          vec3 polvo=mix(vec3(.105,.095,.092),vec3(.52,.50,.475),smoothstep(.25,.83,grano*.55+fino*.6));
          t=mix(t,polvo,mancha*.93);
          float viva=smoothstep(.60-.12*calor,.80,fino)*smoothstep(.44,.05,radio);
          rescoldo+=calor*viva*cae*mix(vec3(1.,.17,.02),vec3(1.,.62,.19),smoothstep(.72,.9,fino))*(.8+.35*sin(driftTime*2.7+grano*21.));
        }
        if(velo.g>.004){
          // Sin luz sólo queda la forma: la piedra pierde el color.
          vec3 apagada=mix(vec3(dot(t,vec3(.3,.58,.12)))*vec3(.80,.84,.94),t,.40);
          float m=clamp(velo.g*2.-1.,0.,1.);
          float grano=stoneNoise(vec3(local.xy*4.6,11.));
          // La llama levanta el cielo a jirones, no como un fundido.
          float queda=m>=1.?1.:smoothstep(grano*.62,grano*.62+.38,m);
          t=mix(t,apagada,min(1.,velo.g*2.));
          if(queda>.002){
            vec2 losa=floor(local.xy);
            float suerte=grain(losa+vec2(7.3,41.9)),nube=stoneNoise(vec3(local.xy*1.9,7.));
            float lasca=stoneNoise(vec3(local.xy*vec2(3.1,17.)+suerte*9.,3.)),fino=stoneNoise(vec3(local.xy*46.,3.));
            vec3 reves;
            cielo=queda;
            // La rosa y las ilustraciones pertenecen a la cara que aún no se ve.
            n=normalize(mix(n,normalize(N),queda));
            if(reverso==1){
              // Obsidiana: casi negra, con aguas de fractura y el canto pulido.
              float aguas=stoneNoise(vec3(local.xy*1.25+suerte*5.,2.));
              float onda=sin((length(q-vec2(suerte-.5,.7-suerte)*1.6)+.24*aguas)*46.);
              reves=vec3(.022,.028,.038)*(.75+.7*nube);
              // Un reflejo largo cruza todo el tablero y se quiebra en cada losa.
              float franja=dot(local.xy,vec2(.44,.90))*.62+.35*aguas+.10*suerte;
              reves+=vec3(.060,.075,.098)*pow(.5+.5*sin(franja*2.6),7.)*(.4+.6*nube);
              n=normalize(n+queda*vec3(aguas-.5,nube-.5,0.)*.16+queda*vec3(.012*onda));
              espejo=queda;
            }else{
              vec4 corte=kind==12?vec4(.5,.5,0.,0.):texture(carta,local.xy/tableSpan,-.4);
              float capas=smoothstep(.34,.62,lasca+.16*(fino-.5));
              reves=vec3(.084,.100,.126)*(.60+.36*suerte+.42*nube+.42*capas+.22*fino);
              // La punta raya la pizarra y deja un trazo claro de polvo.
              reves=mix(reves,vec3(.40,.44,.50)*(.72+.5*fino),.66*corte.a);
              n=normalize(n+queda*vec3((corte.xy-.5)*1.9+vec2(capas-.5,lasca-.5)*.12,0.));
              laton=corte.b*queda;
              reves=mix(reves,vec3(.60,.43,.20),corte.b);
            }
            // El borde de las losas ya levantadas da sombra sobre las que esperan.
            if(kind!=12){
              ivec2 aqui=ivec2(losa);ivec2 fin=ivec2(tableSpan)-1;
              float tapa=0.;
              for(int i=0;i<4;i++){
                ivec2 v=ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0),o=aqui+v;
                if(any(lessThan(o,ivec2(0)))||any(greaterThan(o,fin)))continue;
                float salto=velo.r-texelFetch(tileLevels,o+ivec2(0,${4 * lado}),0).r;
                float hasta=.5-dot(q,vec2(v));
                tapa+=max(0.,salto)*exp(-hasta*8.5);
              }
              reves*=1.-.86*min(1.,tapa*1.25);laton*=1.-.6*min(1.,tapa);
              reves*=.66+.34*smoothstep(.0,.045,.5-max(abs(q.x),abs(q.y)));
            }
            t=mix(t,reves,queda);
            #ifndef SOFTWARE
            filigree*=1.-queda;alloyRose*=1.-queda;leaf*=1.-queda;
            #endif
          }
        }
        if(velo.b>.004){
          // Al encajar, la piedra roza y salta el ascua por la junta.
          float junta=.5-max(abs(q.x),abs(q.y));
          float roce=kind==12?1.1:exp(-junta*24.);
          rescoldo+=velo.b*roce*mix(vec3(1.,.17,.02),vec3(1.,.64,.24),velo.b*exp(-junta*70.));
        }
      }`,
    emision: 'col+=rescoldo;',
    // Sustituye al farol: penumbra azul, focos con sombra y un amanecer.
    luz: `
    float pasoDeLuz(vec3 p,vec3 foco){
      vec2 d=foco.xy-p.xy;
      float len2=max(1e-5,dot(d,d)),len=sqrt(len2),pasa=1.;
      for(int i=0;i<cuerpos.x;i++){
        vec4 b=bultos[i];
        vec2 r=b.xy-p.xy;
        float cerca=length(r);
        if(cerca<b.z*1.05&&p.z>b.w-.07)continue;
        if(length(foco.xy-b.xy)<b.z)continue;
        float s=clamp(dot(r,d)/len2,0.,1.);
        if(s<=0.)continue;
        float fuera=length(r-d*s)-b.z;
        float borde=.014+.16*s*len*.55;
        float alto=mix(p.z,foco.z,s)-b.w;
        float paso=max(smoothstep(-borde,borde,fuera),smoothstep(-.05,.07,alto));
        pasa*=mix(1.,paso,smoothstep(0.,.17,s*len));
      }
      for(int i=0;i<cuerpos.y;i++){
        if(altos[i]<.03)continue;
        vec4 w=tapias[i];
        vec2 a=w.xy-p.xy,e=w.zw-w.xy;
        float den=d.x*e.y-d.y*e.x;
        if(abs(den)<1e-5)continue;
        float s=(a.x*e.y-a.y*e.x)/den;
        if(s<=0.||s>=1.)continue;
        float u=(a.x*d.y-a.y*d.x)/den;
        float fuera=max(-u,u-1.)*length(e);
        float borde=.012+.085*s*len;
        pasa*=max(smoothstep(-borde,borde,fuera),smoothstep(-.03,.06,mix(p.z,foco.z,s)-altos[i]));
        if(pasa<.01)return 0.;
      }
      return pasa;
    }
    vec3 byLantern(vec3 col,vec3 p,vec3 n,vec3 sight,float shade,float shine,float micro){
      vec2 fuera=max(-p.xy,p.xy-tableSpan);
      float lejos=smoothstep(.12,1.1,max(fuera.x,fuera.y));
      float tinta=smoothstep(.49,.94,dot(col,vec3(.27,.62,.11)));
      vec2 margen=max(hojaFicha.xy-p.xy,p.xy-hojaFicha.zw);
      float ficha=max(lejos*smoothstep(.0,.9,p.y-tableSpan.y),1.-smoothstep(.0,.3,max(margen.x,margen.y)));
      bool retrato=kind==2||kind==222||kind==236;
      float lee=max(retrato?.84:kind<=1?.42:0.,ficha*(kind==14?.18:.86));
      // La penumbra es azul sobre la piedra y se abre donde hay que leer.
      vec3 noche=mix(vec3(.30,.35,.47),vec3(.40,.37,.40),lejos);
      noche=mix(noche,vec3(.80,.77,.77),max(lee,ficha*tinta*.9));
      vec3 dia=vec3(1.05,.95,.83);
      // La pátina verde de la piedra se rinde al ámbar de la llama.
      // La luz da color. Lo que se ve sin ella, a tientas o con visión propia,
      // es de plata: se lee la forma y nada más.
      vec3 bajoLlama=col,sinLuz=col;
      if(kind==8||kind==11||kind==12){
        float gris=dot(col,vec3(.3,.59,.11));
        bajoLlama=mix(col,vec3(gris)*vec3(1.10,1.,.90),.35*(1.-lejos));
        sinLuz=mix(col,vec3(gris)*vec3(1.20,1.24,1.30),.90*(1.-lejos)*(1.-cielo));
        noche=mix(noche,vec3(.42,.44,.48),(1.-lejos)*(1.-cielo));
      }
      vec3 base=mix(sinLuz,bajoLlama,alba.x)*mix(noche,dia,alba.x);
      if(cielo>0.){
        // Un resplandor frío y alto dibuja el grabado donde no llega nadie.
        vec3 luna=normalize(vec3(-.42,-.60,.52));
        float roza=max(0.,dot(n,luna)),chispa=pow(max(0.,dot(n,normalize(sight+luna))),22.);
        base+=cielo*(vec3(.050,.066,.094)*(roza-.52)+vec3(.30,.36,.46)*espejo*(.10*pow(max(0.,dot(n,normalize(sight+vec3(-.5,-.7,.55)))),12.)));
        base+=laton*vec3(.40,.33,.20)*(.34+.8*chispa);
      }
      if(alba.y>0.)base*=1.-.38*alba.y*(1.-ficha);
      vec3 suma=vec3(0.);
      for(int i=0;i<${MAX_LUCES};i++){
        vec4 f=velas[i];
        if(f.w<.01)continue;
        vec3 v=f.xyz-p;
        float r=length(v.xy);
        vec4 genio=genios[i];
        float hasta=genio.x;
        if(r>hasta)continue;
        float cae=1.-r/hasta;
        cae=cae*(1.15*cae+.42)/(1.+.13*r*r)*1.36;
        // Junto a la llama la luz se satura antes de quemar el retrato.
        cae=1.34*cae/(1.+.20*cae*cae);
        vec3 dir=normalize(v);
        float cara=.36+.64*max(0.,dot(n,dir));
        float pasa=pasoDeLuz(p+n*.045,f.xyz);
        if(genio.y>1.5){
          // Por el calado del cuenco escapan dieciséis lenguas de luz.
          float arco=abs(fract(atan(v.y,v.x)*2.54648)-.5)*2.;
          float cerca=(1.-smoothstep(.55,1.45,r))*smoothstep(.30,.42,r)*smoothstep(-.1,.25,f.z-.5-p.z);
          pasa*=mix(1.,.57+.56*smoothstep(.25,.75,arco),cerca*.64);
        }else if(genio.y>.0){
          // Los seis montantes del farol proyectan su rueda de sombras.
          float gajo=abs(fract((atan(v.y,v.x)-genio.z)*.95493)-.5);
          float barra=smoothstep(.5-.075,.5-.022,gajo);
          pasa*=1.-genio.y*barra*.45*smoothstep(.12,.55,r);
        }
        float brillo=pow(max(0.,dot(n,normalize(sight+dir))),34.);
        vec3 tono=mix(tintes[i],tintes[i]*vec3(1.,.58,.37),smoothstep(.1,hasta*.77,r));
        // Lo que ya se lee solo no se quema al acercarle la llama.
        suma+=tono*f.w*cae*pasa*(cara*(bajoLlama*1.13+.014)+brillo*(.026+.33*shine)*(1.+micro*.15))*(1.-.67*lee);
        if(cielo>0.){
          // El latón guiña a la llama aunque la piedra siga a oscuras.
          vec3 medio=normalize(sight+dir);
          float guino=pow(max(0.,dot(n,medio)),16.);
          suma+=tono*f.w*cae*(.30+.70*pasa)*laton*vec3(1.,.80,.46)*(.30+1.9*guino);
          suma+=tono*f.w*cae*(.35+.65*pasa)*espejo*(1.5*pow(max(0.,dot(n,medio)),90.)+.11*pow(max(0.,dot(n,medio)),9.));
        }
      }
      // Conservar el grano de la piedra y el valor del óleo bajo dos o tres focos.
      // El hombro de la curva empieza en las altas luces, nunca en el negro.
      if(retrato){
        base=mix(base,col*vec3(.87,.86,.87),.75*(1.-alba.x));
        suma*=.42;
      }
      #ifdef CUNOS_LISOS
      if(kind==234||kind==235||(kind>=237&&kind<=239)){
        // El metal iluminado sigue teniendo sus surcos en sombra.
        suma*=kind==235?.51:.32;
        base=mix(base,col,.43*(1.-alba.x));
        // El punto de luz oscila hasta 0,17 losas con la antorcha. Medir
        // desde el eje, no desde cada fragmento del labio que está girando.
        vec2 foco=velas[0].xy-(p.xy-(basis*local).xy);
        if(velas[0].w>.01&&alloy.g>.60&&kind!=235&&local.z>.073&&length(foco)<.20){
          vec2 dir=normalize((basis*vec3(local.xy,0.)).xy);
          bool farol=genios[0].y>.5;
          float reflejo;
          if(farol){
            // Seis luces quietas separadas por los montantes del farol.
            float a=atan(dir.y,dir.x)-.30;
            reflejo=pow(.5+.5*cos(a*6.),4.);
          }else{
            // Reflejos cortos de las dos caras del bisel. La oscilación
            // viene de la llama de la escena, incluso con movimiento reducido.
            vec2 frente=normalize(vec2(-.74,-.61)+1.4*foco);
            float arco=dot(frente,dir);
            reflejo=pow(max(0.,arco),16.)+.75*pow(max(0.,-arco),26.);
          }
          float perfil=smoothstep(.57,.98,uv.x)*smoothstep(.078,.105,local.z);
          vec3 tinte=farol?vec3(.99,.83,.50):vec3(1.,.58,.22);
          suma+=tinte*velas[0].w*perfil*(.07+.96*reflejo);
        }
      }
      #endif
      vec3 margenLuz=max(vec3(.045),vec3(1.)-base);
      if(!retrato){
        // Una segunda luz calienta el ámbar antes de aclarar la pizarra.
        suma*=mix(vec3(1.),vec3(1.17,.97,.88),smoothstep(.09,.63,suma.r)*(1.-ficha));
      }
      base+=suma/(vec3(1.)+.29*suma+.71*suma/margenLuz);
      return base;
    }`,
    // La versión ligera no pasa por el mismo final que la de escritorio.
    ligera: 'if(hall&&kind!=39&&kind!=41)col=byLantern(col,world+origin,normalize(N),normalize(eye-world*convergence),shade,.12,0.);',
  };
  const nombres = ['velas', 'bultos', 'tapias', 'altos', 'cuerpos', 'alba', 'hojaFicha', 'carta', 'reverso', 'genios', 'tintes'];
  function enviar(gl, u) {
    gl.uniform4fv(u.velas, uniformes.focos);
    gl.uniform4fv(u.bultos, uniformes.bultos);
    gl.uniform4fv(u.tapias, uniformes.tapias);
    gl.uniform1fv(u.altos, uniformes.altos);
    gl.uniform2i(u.cuerpos, bultos.length, tapias.length);
    gl.uniform2f(u.alba, alba, caida);
    gl.uniform4fv(u.hojaFicha, uniformes.ficha);
    gl.uniform4fv(u.genios, uniformes.genios);
    gl.uniform3fv(u.tintes, uniformes.tintes);
    gl.uniform1i(u.reverso, reverso);
    grabado(gl, u.carta);
  }
  // Entre dos dibujos completos sólo tiembla la llama.
  function temblar() {
    iluminar(1, performance.now());
  }
  function resumen() {
    if (!v) return undefined;
    const zona = (b) => { const r = b?.hidden === false && b.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2, ancho: r.width, alto: r.height } : null; };
    const b = enPeana('bran');
    return {
      sitio: v.sitio, apagada: v.apagada, abierta: v.abierta, fin: v.fin, antorcha: v.antorcha,
      puerta: zona(hoja), farol: zona(asa), tea: zona(mango), elegido, destinos: libres().map((d) => [d.x, d.y]),
      braseros: pebeteros.map((q) => !q.hidden), enMano: !!mano, luces: luces.map((l) => +l.i.toFixed(2)),
      // Lo que separa la luz de la peana que la lleva, en losas.
      retraso: b ? +Math.hypot(uniformes.focos[0] - b.x, uniformes.focos[1] - b.y).toFixed(4) : null,
      alba: +alba.toFixed(2), salas: taracea.salas, moviendo: enMarcha,
      losas: [...losas.values()].map((s) => [s.x, s.y, s.modo, +s.hund.toFixed(2)]),
    };
  }
  return {
    banda, shader, nombres, reglas, NOCHE: { sunset: 0, moon: 0 },
    recibir, paso, temblar, enviar, build, colocar, destinos, cota, velada, nombre, frase, abrir, resumen, porque, elegir, fuera,
    get elegido() { return elegido; },
    get apuntada() { return elegido ? apuntada : null; },
    get version() { return version; },
    get arde() { return !!v; },
    // Sólo el fuego con lenguas pide la cadencia rápida en reposo.
    get llamarada() { return !!v && (tea.alto > 0.02 || lumbre.some((o) => o.alto > 0.02)); },
  };
})();
