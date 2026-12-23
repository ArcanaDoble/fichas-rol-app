// La mesa sin botones. Cada mando es un objeto con su sitio: la gente se sienta
// en la barandilla, la campana abre el encuentro y el libro guarda lo demás.
// De prueba con ?sitios=1. No envía nada que no enviaran ya los mandos de antes.
globalThis.sitiosDeMesa = (() => {
  if (!new URLSearchParams(location.search).has('sitios')) return null;
  document.body.dataset.sitios = '';
  document.body.toggleAttribute('data-dirige', direccion.esMaster);
  const { tube, orb, spin, hardware, panel, plane, border, box, compose, pos } = volumen;
  const { lathe } = farolDeMesa;
  const ASIENTOS = ['bran', 'puesto2', 'puesto3', 'puesto4'];
  const center = (r, a, z) => vec(r * Math.cos(a), r * Math.sin(a), z);
  const girar = (eje, a) => {
    const c = Math.cos(a), s = Math.sin(a);
    return eje === 'x' ? [1, 0, 0, 0, c, s, 0, -s, c] : [c, 0, -s, 0, 1, 0, s, 0, c];
  };
  const toque = (id, clase, etiqueta) => {
    const b = document.createElement('button');
    b.type = 'button';
    if (id) b.id = id;
    b.className = clase;
    b.hidden = true;
    b.dataset.masterUi = '';
    if (etiqueta) b.setAttribute('aria-label', etiqueta);
    $('scene').append(b);
    return b;
  };
  const dirige = () => direccion.esMaster;
  const tabla = () => miradaDeMesa.vista || direccion.estado;
  const partida = () => direccion.estado?.roguelite;

  // ---- La campana. Comparte con el farol el pie torneado, el esmalte y el nácar.
  const campana = toque('campana', 'sitio-campana');
  let suena = null, casa = null, vista = null, oida = null;
  // Una campana de mano de toda la vida: bronce torneado, mango de nogal y un
  // solo anillo de esmalte, el mismo que lleva el pie del farol.
  const VASO = [
    [0.25, 0.012, 4], [0.334, 0], [0.352, 0.009], [0.356, 0.026], [0.348, 0.044], [0.331, 0.054], [0.324, 0.057, 4], [0.3185, 0.064],
    [0.296, 0.095, 40], [0.278, 0.128, 40], [0.2835, 0.133], [0.2835, 0.142], [0.274, 0.148], [0.27, 0.151, 4], [0.2665, 0.158],
    [0.252, 0.195], [0.2405, 0.236], [0.231, 0.28], [0.2225, 0.325], [0.2165, 0.36], [0.2125, 0.364, 4], [0.2125, 0.371, 4], [0.2145, 0.374], [0.2115, 0.392], [0.2075, 0.396, 4], [0.2075, 0.403, 4], [0.2095, 0.406],
    [0.2015, 0.436], [0.186, 0.464], [0.163, 0.489], [0.133, 0.509], [0.098, 0.522], [0.09, 0.525, 4], [0.084, 0.533], [0.062, 0.537, 4], [0.053, 0.549], [0.064, 0.563], [0.064, 0.577], [0.05, 0.587], [0.043, 0.59, 4],
  ];
  const MANGO = [[0.042, 0.59], [0.0485, 0.606], [0.062, 0.64], [0.0725, 0.684], [0.0755, 0.73], [0.071, 0.782], [0.059, 0.838], [0.0465, 0.886], [0.0415, 0.914], [0.0445, 0.924], [0.06, 0.939], [0.0685, 0.962], [0.066, 0.988], [0.053, 1.01], [0.031, 1.022], [0, 1.026]];
  // Como el torno del farol, con las normales algo alzadas: el bronce recoge la
  // luz de la vela en la cintura en vez de reflejar el tablero en sombra.
  function torno(poly, perfil, alza, n = 72, veta = false) {
    if (poly.lean) n = 26;
    for (let i = 1; i < perfil.length; i++) {
      const [r0, h0] = perfil[i - 1], [r1, h1] = perfil[i], v = unit(vec(h1 - h0, 0, r0 - r1)), N = (a) => unit(center(v.x, a, v.z + alza)), uv = (j, h) => ({ x: 0.22 + h * 0.34, y: 0.3 + 0.11 * Math.abs(((2 * j) / n) % 2 - 1) });
      for (let j = 0; j < n; j++) { const a = (tau * j) / n, b = (tau * (j + 1)) / n; poly([center(r0, a, h0), center(r0, b, h0), center(r1, b, h1), center(r1, a, h1)], [N(a), N(b), N(b), N(a)], veta ? [uv(j, h0), uv(j + 1, h0), uv(j + 1, h1), uv(j, h1)] : null, veta ? 45 : perfil[i][2] ?? 19); }
    }
  }
  const vaso = (poly) => torno(poly, VASO, 0.5);
  const mango = (poly) => { torno(poly, MANGO, 0.3, 32, true); orb(poly, vec(0, 0, 1.034), 0.024, 19); };
  const badajo = (poly) => { tube(poly, [vec(0, 0, 0.4), vec(0, 0, 0.05)], 0.014, 4, 8); orb(poly, vec(0, 0, 0.012), 0.062, 19); };
  // La perla repite la esfera de nácar del farol. Se ilumina con su misma hora.
  const perla = (poly) => {
    const R = 0.263, n = poly.lean ? 9 : 16, m = poly.lean ? 14 : 28;
    const v = (i, j) => { const w = center(Math.sin((Math.PI * i) / n), (j * tau) / m, Math.cos((Math.PI * i) / n)); return { p: w.scale(R).vadd(vec(0, 0, 0.609)), n: w }; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)]; poly(q.map((a) => a.p), q.map((a) => a.n), null, 39); }
  };
  const ponPerla = (t, p, r, base = null) => { const k = r / 0.263, b = base ? compose(base, spin(-0.52, k)) : spin(-0.52, k); hardware(t, 'sitio-perla', p.vsub(volumen.matrix(vec(0, 0, 0.609), b)), perla, { basis: b }); };
  function gesto() {
    if (!suena) return { a: 0, b: 0, alza: 0 };
    const s = (performance.now() - suena) / 1000;
    if (s > 1.5) { suena = null; return { a: 0, b: 0, alza: 0 }; }
    const cae = Math.exp(-2.4 * s) * clamp(s * 14, 0, 1) * clamp((1.5 - s) * 3, 0, 1);
    return { a: 0.42 * cae * Math.sin(s * 15.5), b: -0.62 * cae * Math.sin(s * 15.5 - 1.1), alza: 0.15 * clamp(s * 9, 0, 1) * clamp((1.32 - s) * 3.4, 0, 1) };
  }
  // El sitio: junto al farol, donde no pise la ficha, el libro ni el estuche.
  function sitioCampana(shape) {
    const f = farolDeMesa.home, r = shape.tapa;
    if (movil()) return { p: enPantalla(view.w - 88, view.height - 13, r.z + 0.002), k: px(48) };
    if (!f) return null;
    const cabe = (p, k) => {
      const w = 0.43 * k, c = volumen.screen(vec(p.x, p.y, p.z + 0.4 * k)), s = 0.47 * k * view.tile;
      if (p.x - w < r.x + 0.16 || p.x + w > r.x + r.w - 0.16 || p.y + w > r.y + r.h - 0.16) return false;
      if (c.x < s + 3 || c.x > view.w - s - 3 || c.y < s + 40 || c.y > view.height - s * 0.92) return false;
      const obst = [shape.ficha, shape.cajon, shape.estuche, shape.libro, { x: -0.32, y: -0.54, w: view.cols + 0.64, h: view.rows + 0.92 }, { x: f.p.x - 0.42 * f.k, y: f.p.y - 0.5 * f.k, w: 0.84 * f.k, h: 0.92 * f.k }];
      return !obst.some((b) => b && p.x + w > b.x && p.x - w < b.x + b.w && p.y + w > b.y && p.y - w - 0.35 * k < b.y + b.h);
    };
    for (const m of [1, 0.86, 0.72]) for (const [dx, dy] of [[-0.62, 1.42], [-0.35, 1.4], [0.1, 1.36], [-0.98, 0.42], [-0.98, 0.1], [0.98, 0.3], [0.98, -0.1], [-1, -0.4], [0, -1.35]]) {
      const k = f.k * m * 1.1, p = vec(f.p.x + dx * f.k, f.p.y + dy * f.k, f.p.z);
      if (cabe(p, k)) return { p, k };
    }
    return null;
  }
  // El nogal rojizo del marco, más claro que la mesa para que el mango se vea.
  function nogalClaro(g) {
    g.fillStyle = '#a5613a';
    g.fillRect(0, 0, 160, 160);
    g.globalAlpha = 0.72;
    g.globalCompositeOperation = 'overlay';
    g.drawImage(deskWalnut, 0, 0, deskWalnut.width * 0.4, deskWalnut.height * 0.4, 0, 0, 160, 160);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  function montarCampana(t, shape, hit, taller) {
    casa = dirige() && !globalThis.lunaDeDados?.tapa?.() ? sitioCampana(shape) : null;
    if (!casa) return;
    const { p, k } = casa, g = gesto(), fija = spin(0.12, k);
    const asa = 0.95, giro = compose(girar('y', g.a), girar('x', 0)), b = compose(giro, fija).map((v) => v);
    const eje = p.vadd(vec(0, 0, (asa + g.alza) * k)), base = eje.vsub(volumen.matrix(vec(0, 0, asa), b));
    hardware(t, 'campana-vaso', base, vaso, { basis: b, metal: [1.0, 0.735, 0.4] });
    if (suena) { const c = compose(girar('y', g.a + g.b), fija); hardware(t, 'campana-badajo', base.vadd(volumen.matrix(vec(0, 0, 0.4), b)).vsub(volumen.matrix(vec(0, 0, 0.4), c)), badajo, { basis: c }); }
    t.add(t.mesh('herraje/campana-mango', mango), t.surface('mango-de-nogal', taller.stamp, 160, 160, nogalClaro, 1), base, b, { brass: true });
    hit({ type: 'campana', label: nombreCampana(), point: vec(p.x, p.y, p.z + 0.42 * k), radius: 0.46 * k });
  }
  const orden = () => ({ mesa: 'Abrir el encuentro', botin: 'Entrar en la siguiente sala', campamento: 'Entrar en la siguiente sala' })[partida()?.phase];
  const nombreCampana = () => orden() || 'Expedición';
  // Tañido de campanilla: seis parciales de bronce y el roce del badajo.
  function tanido(fuerza = 1) {
    audioStart();
    if (!soundOn || audioCtx?.state !== 'running') return;
    const T = audioCtx.currentTime + 0.012, bus = audioCtx.createGain();
    bus.gain.value = 0.115 * fuerza;
    bus.connect(audioCtx.destination);
    for (const [cuando, g] of [[0.1, 1], [0.302, 0.62], [0.505, 0.34]])
      for (const [r, a, cae] of [[0.5, 0.3, 2.6], [1, 1, 2.1], [1.187, 0.36, 1.5], [2.004, 0.52, 1.15], [2.74, 0.27, 0.7], [3.76, 0.17, 0.42], [5.43, 0.09, 0.2]]) {
        const o = audioCtx.createOscillator(), v = audioCtx.createGain(), t0 = T + cuando;
        o.frequency.value = 1174 * r * (1 + (cuando - 0.3) * 0.0016);
        v.gain.setValueAtTime(0, t0);
        v.gain.linearRampToValueAtTime(a * g, t0 + 0.004);
        v.gain.exponentialRampToValueAtTime(0.0004, t0 + cae);
        o.connect(v).connect(bus);
        o.start(t0);
        o.stop(t0 + cae + 0.02);
      }
  }
  function tocar() {
    suena = performance.now();
    visualDirty = true;
    tanido();
  }
  campana.addEventListener('click', () => {
    if (suena && performance.now() - suena < 700) return;
    tocar();
    if (orden()) direccion.mandar('rog.open', {});
    else masterKit.open('mesa', false, 'sistema');
  });

  // ---- La barandilla. Cuatro asientos para la gente en el canto de la mesa.
  const asientos = ASIENTOS.map((id) => {
    const b = toque('', 'sitio-asiento');
    b.dataset.asiento = id;
    b.append(document.createElement('span'));
    for (const e of ['mouseenter', 'mouseleave', 'focus', 'blur']) b.addEventListener(e, () => (visualDirty = true));
    b.addEventListener('click', () => mirarComo(id));
    return b;
  });
  const quien = (id) => tabla()?.actors?.find((a) => a.id === id);
  // Quien juega sólo recibe a los compañeros que ve. A los que ya conoce y ha
  // perdido de vista se les guarda el sitio; de los demás no se dice nada.
  const conocidos = new Map();
  const enSitio = (id) => quien(id) || (dirige() ? null : conocidos.get(id));
  function sentados() {
    if (dirige()) return ASIENTOS;
    for (const a of tabla()?.actors || []) if (ASIENTOS.includes(a.id)) conocidos.set(a.id, a);
    return ASIENTOS.filter((id) => conocidos.has(id));
  }
  function mirarComo(id) {
    if (!dirige()) return;
    if (!quien(id)) { masterKit.open('mesa', false, 'puestos'); return; }
    $('consultar-vision').click();
    document.querySelector('#puestos-visor [data-puesto="' + id + '"]')?.click();
  }
  let banco = null;
  const movil = () => view.w <= 620 && !camaraLibre.activa;
  const lupa = () => (camaraLibre.activa ? 1 : camaraMapa.scale);
  const enPantalla = (x, y, z) => enMesa({ z: lupa(), o: camaraLibre.activa ? { x: 0, y: 0 } : camaraMapa.offset }, x, y, z);
  const px = (n) => n / (view.tile * lupa());
  function medidas() {
    const w = view.w, movil = w <= 620, z = camaraLibre.activa ? 1 : camaraMapa.scale, o = camaraLibre.activa ? { x: 0, y: 0 } : camaraMapa.offset;
    const R = movil ? 23 : clamp(25 * largeTableScale(w, view.height), 23, 36), paso = R * (movil ? 2.42 : 2.62);
    const quienes = sentados(), ancho = paso * Math.max(1, quienes.length) + R * 0.62, X = w * 0.5, Y = movil ? 34 : R + 3;
    return { quienes, R, paso, ancho, X, Y, z, o, u: 1 / (view.tile * z) };
  }
  const enMesa = (m, x, y, z) => pos((x - m.o.x) / m.z, (y - m.o.y) / m.z, z);
  function asientosDe(m) { return m.quienes.map((id, i) => ({ id, x: m.X + (i - (m.quienes.length - 1) / 2) * m.paso, y: m.Y })); }
  function nogalDeBanco(g, W, H, m, k, vivo) {
    const s = Math.max(W / deskWalnut.width, (H * 2.4) / deskWalnut.height);
    g.drawImage(deskWalnut, (W - deskWalnut.width * s) / 2, (H - deskWalnut.height * s) * 0.38, deskWalnut.width * s, deskWalnut.height * s);
    const luz = g.createLinearGradient(0, 0, 0, H);
    luz.addColorStop(0, '#ffb86a3d');
    luz.addColorStop(0.5, '#7a43201f');
    luz.addColorStop(1, '#1a0c0670');
    g.fillStyle = luz;
    g.fillRect(0, 0, W, H);
    for (const [d, l, c] of [[4.2, 2.6, '#170c07'], [5.4, 1, '#d8a55d'], [8.4, 0.7, '#8d6238']]) { chamfer(g, d * k, d * k, W - 2 * d * k, H - 2 * d * k, 9 * k); g.strokeStyle = c; g.lineWidth = l * k; g.stroke(); }
    const n = m.quienes.length, medio = (n - 1) / 2;
    if (vivo >= 0) { const x = W / 2 + (vivo - medio) * m.paso * k, h = g.createRadialGradient(x, H / 2, m.R * 0.95 * k, x, H / 2, m.R * 1.95 * k); h.addColorStop(0, '#ffcf7ad0'); h.addColorStop(0.24, '#ffab4a75'); h.addColorStop(0.62, '#f7852a26'); h.addColorStop(1, '#f7852a00'); g.fillStyle = h; g.fillRect(0, 0, W, H); }
    // El paño de cada asiento va pintado en el fondo de su hueco.
    for (let i = 0; i < n; i++) {
      const x = W / 2 + (i - medio) * m.paso * k, y = H / 2, r = m.R * 1.06 * k, p = g.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r);
      p.addColorStop(0, '#2c5a49');
      p.addColorStop(0.7, '#1c4036');
      p.addColorStop(1, '#0d211c');
      g.fillStyle = p;
      g.beginPath();
      g.arc(x, y, r, 0, tau);
      g.fill();
    }
    g.fillStyle = '#e2b56b';
    for (let i = 1; i < n; i++) { const x = W / 2 + (i - 0.5 - medio) * m.paso * k, y = H / 2, a = 3 * k; g.beginPath(); g.moveTo(x, y - a * 1.7); g.lineTo(x + a * 0.8, y); g.lineTo(x, y + a * 1.7); g.lineTo(x - a * 0.8, y); g.fill(); }
  }
  function montarBaranda(t, hit, taller) {
    const m = (banco = medidas()), u = m.u, alto = 0.05, grueso = 0.17 * clamp(110 * u, 0.4, 1.2);
    const w = m.ancho * u, fondo = m.R * 2.42 * u, c = enMesa(m, m.X, m.Y, alto), r = { x: c.x - w / 2, y: c.y - fondo / 2, w, h: fondo, z: alto };
    const turno = tabla()?.active, vivo = m.quienes.indexOf(turno);
    if (!m.quienes.length) { banco = null; return; }
    const K = 3, tela = t.surface('baranda/' + vivo, taller.stamp + '/' + m.quienes.length + '/' + [m.ancho, m.R].map((v) => v.toFixed(1)).join('x'), m.ancho * K, m.R * 2.42 * K, (g) => nogalDeBanco(g, m.ancho * K, m.R * 2.42 * K, m, K, vivo), 1);
    const rueda = (x, y, q, n = 44) => Array.from({ length: n }, (_, i) => ({ x: x + q * Math.cos((i * tau) / n), y: y + q * Math.sin((i * tau) / n) }));
    const hueco = m.R * 1.0 * u;
    panel(t, 'baranda', r, tela, { path: box(w, fondo, 9 * u), kind: 14, depth: grueso, bevel: 0.022, holes: m.quienes.map((_, i) => ({ path: rueda(w / 2 + (i - (m.quienes.length - 1) / 2) * m.paso * u, fondo / 2, hueco), depth: 0.075, kind: 8 })) });
    // Cantos de latón: uno por asiento y dos listones al frente.
    for (const [i, a] of asientosDe(m).entries()) {
      const p = enMesa(m, a.x, a.y, alto), k = m.R * u, vivo = turno === a.id, actor = enSitio(a.id), b = asientos[ASIENTOS.indexOf(a.id)], encima = !camaraLibre.activa && b.matches(':hover,:focus-visible') && !reduced.matches;
      hardware(t, 'baranda-aro' + (vivo ? '-vivo' : ''), p, (poly) => lathe(poly, vivo ? [[0.985, -0.03, 4], [1.0, 0.03], [1.035, 0.052], [1.075, 0.05], [1.105, 0.02], [1.11, 0]] : [[0.985, -0.03, 4], [1.0, 0.016], [1.03, 0.032], [1.06, 0.026], [1.075, 0]], 19, 60), { basis: spin(0, k) });
      const perlas = enMesa(m, a.x, a.y + m.R * 0.99 * view.q, alto + 0.03);
      hardware(t, 'baranda-engaste', perlas.vsub(vec(0, 0, 0.03)), (poly) => lathe(poly, [[0.2, 0], [0.2, 0.05], [0.16, 0.09], [0.12, 0.05, 4]], 19, 24), { basis: spin(0, k) });
      if (vivo) hardware(t, 'baranda-ascua', perlas, (poly) => orb(poly, vec(0, 0, 0.09), 0.135, 41), { basis: spin(0, k) });
      else ponPerla(t, perlas.vadd(vec(0, 0, 0.09 * k)), 0.125 * k);
      if (actor) {
        const retrato = peanasDirigidas.imageFor(actor), z = 0.012 + (vivo ? 0.05 : 0) + (encima ? 0.085 : 0);
        const q = enMesa(m, a.x, a.y, z), cuerpo = { ...resting(), ...deMesa(q), z, tamano: (m.R * u) / 0.411 / 1.02, grande: true, enMano: false };
        taller.pawn({ body: cuerpo, role: 'hero', size: cuerpo.tamano, portrait: retrato, alpha: actor.defeated || !quien(a.id) ? 0.4 : 1, pawnFace: faceSpace(cuerpo), preview: true, key: actor.id }, []);
      }
      hit({ type: 'asiento', key: a.id, label: rotulo(a.id), point: vec(p.x, p.y, p.z), radius: k });
    }
  }
  const deMesa = (p) => (view.portrait ? { x: columns - 0.5 - p.y, y: rows - 0.5 - p.x } : { x: p.x - 0.5, y: p.y - 0.5 });
  const rotulo = (id) => { const a = enSitio(id); return !a ? 'Invitar a alguien' : dirige() ? a.name + ' · Mirar con sus ojos' : a.name; };
  // Seda con el nombre a punto de satén, leído a lo largo de la cinta.
  function bordar(g, nombre, color, w, h) {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    const luz = g.createLinearGradient(0, 0, w, 0);
    [[0, '#0006'], [0.2, '#ffffff18'], [0.52, '#ffffff22'], [0.8, '#0000'], [1, '#0007']].forEach(([p, c]) => luz.addColorStop(p, c));
    g.fillStyle = luz;
    g.fillRect(0, 0, w, h);
    const cae = g.createLinearGradient(0, 0, 0, h);
    [[0, '#000a'], [0.14, '#0000'], [0.86, '#0000'], [1, '#0004']].forEach(([p, c]) => cae.addColorStop(p, c));
    g.fillStyle = cae;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff0b';
    g.lineWidth = 1;
    for (let y = 1; y < h; y += 3) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = '#efcf94';
    g.lineWidth = 2.4;
    g.setLineDash([8, 5]);
    for (const x of [10, w - 10]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.setLineDash([]);
    g.save();
    g.translate(w / 2 - 2, h * 0.49);
    g.rotate(Math.PI / 2);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.letterSpacing = '2px';
    let cuerpo = 50;
    do g.font = '650 ' + cuerpo + 'px "Cinzel de clase",Georgia,serif'; while (g.measureText(nombre).width > h * 0.72 && --cuerpo > 24);
    g.lineJoin = 'round';
    g.strokeStyle = '#140a06a8';
    g.lineWidth = 6;
    g.strokeText(nombre, 1, 2);
    g.fillStyle = '#f6dfac';
    g.fillText(nombre, 0, 0);
    // Hebras: finas rayas oblicuas sólo dentro de las letras.
    g.globalCompositeOperation = 'source-atop';
    g.restore();
  }
  // En el móvil, el libro y los dados asoman por el canto de abajo.
  const libroAbajo = toque('', 'sitio-abajo', 'Abrir el libro del máster');
  libroAbajo.addEventListener('click', () => masterKit.open());
  function libroAsoma() {
    if (!movil() || !dirige()) return null;
    const p = enPantalla(60, view.height + 9, 0);
    return { x: p.x, y: p.y, scale: px(53), angle: -0.075 };
  }
  function montarCajon(t, shape, taller) {
    const w = 122, h = 66, K = 3, u = px(1), p = enPantalla(view.w * 0.475, view.height - 6, shape.tapa.z + 0.09), r = { x: p.x - (w * u) / 2, y: p.y - (h * u) / 2, w: w * u, h: h * u, z: p.z };
    const tela = t.surface('cajon-de-dados', taller.stamp, w * K, h * K, (g) => {
      const W = w * K, H = h * K, s = Math.max(W / deskWalnut.width, (H * 2) / deskWalnut.height);
      g.drawImage(deskWalnut, (W - deskWalnut.width * s) / 2, (H - deskWalnut.height * s) * 0.6, deskWalnut.width * s, deskWalnut.height * s);
      const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#ffb86a4d'); l.addColorStop(1, '#6d391b33'); g.fillStyle = l; g.fillRect(0, 0, W, H);
      for (const [d, a, c] of [[4, 2.4, '#170c07'], [5.2, 1, '#d8a55d']]) { chamfer(g, d * K, d * K, W - 2 * d * K, H * 1.4, 9 * K); g.strokeStyle = c; g.lineWidth = a * K; g.stroke(); }
      g.font = '650 ' + 15 * K + 'px "Cinzel de clase",Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#150a06'; g.fillText('Dados', W * 0.64, H * 0.39 + 1.2 * K); g.fillStyle = '#f0dcb0'; g.fillText('Dados', W * 0.64, H * 0.39);
    }, 1);
    panel(t, 'cajon-de-dados', r, tela, { path: box(r.w, r.h, 9 * u), kind: 14, depth: 0.2, bevel: 0.022 });
    hardware(t, 'cajon-asa', vec(p.x - w * 0.27 * u, p.y - h * 0.13 * u, p.z), (poly) => { const a = Array.from({ length: 15 }, (_, i) => { const b = (Math.PI * i) / 14; return vec(-Math.cos(b), 0.42 * Math.sin(b), 0.12 + 0.3 * Math.sin(b)); }); tube(poly, a, (i) => 0.1 + 0.05 * Math.sin((Math.PI * i) / 14), 19, 10); for (const s of [-1, 1]) orb(poly, vec(s, 0, 0.12), 0.19, 19, 0.7); }, { basis: spin(0, 14 * u) });
  }
  function build(t, shape, hit, taller) {
    montarCampana(t, shape, hit, taller);
    if (movil() && !globalThis.lunaDeDados?.activa) montarCajon(t, shape, taller);
    montarBaranda(t, hit, taller);
    if (suena) requestAnimationFrame(() => (visualDirty = true));
  }
  // El libro abierto aparta la mesa. Mientras se lleva una criatura al tablero
  // la mesa no se mueve: vuelve a su sitio cuando la pieza ya está posada.
  let corre = 0;
  const libro = $('md-book'), kit = $('master-kit');
  function aparte(s0, o0) {
    const L = 5 + anchoLibro() * (parseFloat(kit.style.getPropertyValue('--agranda')) || 1) + 12, m = 0.68 * view.tile, x0 = view.left - m, x1 = view.left + view.cols * view.tile + m, y0 = view.top - 0.95 * view.tile;
    const libre = view.w - L - 10, s = Math.min(s0, Math.max(0.6, libre / (x1 - x0)));
    const x = L - x0 * s + Math.max(0, (libre - (x1 - x0) * s) / 2), y = y0 * s0 + o0.y - y0 * s;
    return { scale: s, offset: { x, y } };
  }
  // La madera llega siempre hasta donde hará falta al apartarse. Así no hay que
  // volver a tallar el mueble justo cuando se abre el libro.
  const anchoLibro = () => libro.offsetWidth || 616;
  const tablero = () => (dirige() && view.w > 900 && !camaraLibre.activa ? aparte(1, { x: 0, y: 0 }) : null);
  // Se recoloca de una vez y el último tramo lo desliza el compositor: aunque
  // la escena sea pesada, el gesto no da tirones.
  (function vigilar() {
    requestAnimationFrame(vigilar);
    const lleva = !!masterKit.enMano;
    const meta = lleva ? corre : +(dirige() && view.w > 900 && !camaraLibre.activa && !libro.hidden && kit.dataset.open === 'true');
    if (meta === corre) return;
    corre = meta;
    camaraMapa.enfocar();
    visualDirty = true;
    const lente = camaraLibre.volumen && !reduced.matches && $('mesa-en-volumen');
    lente?.animate?.([{ transform: `scale(1.06) translateX(${corre ? -2.6 : 2.6}%)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.16,.72,.22,1)' });
  })();
  function position(project) {
    vista = null;
    if (casa) { const { p, k } = casa, a = project(vec(p.x, p.y, p.z + 0.44 * k)); vista = { x: a.x, y: a.y, r: a.k * k * 0.48 }; }
    const fuera = !vista || camaraLibre.activa || vista.r < 11 || !!brujulaDeMesa.encuadre();
    const abajo = movil() && dirige() && !brujulaDeMesa.encuadre();
    if (libroAbajo.hidden === abajo) libroAbajo.hidden = !abajo;
    document.body.toggleAttribute('data-asoma', movil());
    if (campana.hidden !== fuera) campana.hidden = fuera;
    if (!fuera) { const d = Math.max(44, vista.r * 2.1); Object.assign(campana.style, { left: vista.x + 'px', top: vista.y + 'px', width: d + 'px', height: d + 'px' }); const n = nombreCampana(); if (campana.title !== n) { campana.title = n; campana.setAttribute('aria-label', n); } }
    const puestos = banco && !brujulaDeMesa.encuadre() ? asientosDe(banco) : [];
    for (const [i, b] of asientos.entries()) {
      const a = puestos.find((q) => q.id === ASIENTOS[i]), ver = !!a && !camaraLibre.activa;
      if (b.hidden === ver) b.hidden = !ver;
      if (!ver) continue;
      const d = Math.max(44, banco.R * 2.1);
      Object.assign(b.style, { left: a.x + 'px', top: a.y + 'px', width: d + 'px', height: d + 'px' });
      const n = rotulo(a.id);
      if (b.getAttribute('aria-label') !== n) { b.setAttribute('aria-label', n); b.firstChild.textContent = !enSitio(a.id) ? 'Invitar' : dirige() ? 'Mirar con sus ojos' : enSitio(a.id).name; }
    }
  }
  // Soltar algo sobre un medallón equivale a soltarlo sobre la peana de esa persona.
  function en(w) {
    if (!banco || !w || camaraLibre.activa) return null;
    const s = camaraMapa.screen(project(w.x, w.y));
    for (const a of asientosDe(banco)) if (Math.hypot(s.x - a.x, (s.y - a.y) / view.q) < banco.R * 1.2) return quien(a.id) || null;
    return null;
  }
  // Mantener pulsada una peana o un dado los lleva a examinar de cerca.
  let pulso = null;
  const soltar = () => { clearTimeout(pulso?.t); pulso = null; };
  $('scene').addEventListener('pointerdown', (e) => {
    soltar();
    if (!e.isPrimary || e.button || camaraLibre.activa || !camaraLibre.volumen || masterKit.isOpen() || direccion.herramienta?.()) return;
    const caja = bancoDados.box(), q = camaraMapa.table({ x: e.clientX, y: e.clientY });
    // Con la colección, un dado se mira de cerca en la propia mano.
    const dado = !globalThis.coleccionDeDados?.activa && (!!e.target.closest?.('.table-die,.die-bunk') || (e.target === canvas && q.x > caja.x && q.x < caja.x + caja.w && q.y > caja.y && q.y < caja.y + caja.h));
    if (!dado && !(e.target === canvas && peanasDirigidas.actorEn(hitGround(e)))) return;
    pulso = { id: e.pointerId, x: e.clientX, y: e.clientY, t: setTimeout(() => {
      e.target.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: true, bubbles: true }));
      pulso = null;
      $('tallas').click();
      document.querySelector('#pruebas-talla [data-pieza="' + (dado ? 'dados' : 'peanas') + '"]')?.click();
    }, 700) };
  }, true);
  addEventListener('pointermove', (e) => { if (pulso?.id === e.pointerId && Math.hypot(e.clientX - pulso.x, e.clientY - pulso.y) > 6) soltar(); }, true);
  for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, soltar, true);
  // Lo que se reparte vive en la gaveta del equipo.
  if (dirige()) {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'gaveta-material';
    b.textContent = 'Material';
    b.title = 'Repartir material';
    b.addEventListener('click', () => masterKit.open('mesa', false, 'material'));
    document.querySelector('#drawer-items')?.after(b);
  }
  // Toda la mesa oye la campana cuando empieza un encuentro.
  function escuchar() {
    const e = partida();
    if (!e) return;
    const clave = direccion.estado.id + '/' + (e.encounter || 0) + '/' + (e.phase === 'mesa' ? 0 : 1);
    if (oida !== null && oida !== clave && e.phase === 'iniciativa' && !suena) tocar();
    oida = clave;
  }
  setInterval(escuchar, 700);
  return { build, position, en, tocar, bordar, libroAsoma, get corre() { return corre; }, get tapa() { return tablero(); }, apartar: aparte, get campana() { return vista; }, resumen: () => ({ campana: vista && { x: Math.round(vista.x), y: Math.round(vista.y), r: Math.round(vista.r), sonando: !!suena }, asientos: banco && asientosDe(banco).map((a) => ({ id: a.id, x: Math.round(a.x), y: Math.round(a.y), nombre: quien(a.id)?.name || null })) }) };
})();
