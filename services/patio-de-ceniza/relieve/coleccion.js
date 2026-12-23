// La colección de dados. Cada piedra que guarda un puesto queda engastada en
// el pie del estuche. Al tocarla sale su bandeja, con los dados de siempre
// tallados en esa piedra. De prueba con ?coleccion=1.
const coleccionDeDados = (globalThis.coleccionDeDados = (() => {
  const pide = new URLSearchParams(location.search);
  const activa = (pide.has('coleccion') || pide.has('luna')) && !globalThis.velasDeMesa;
  const luna = () => (globalThis.lunaDeDados?.activa ? globalThis.lunaDeDados : null);
  // Misma nube y misma veta que las piedras de siempre. Sólo cambia el color.
  const PIEDRAS = {
    hielo: { nombre: 'Hielo', de: 'jade', brillo: [168, 203, 214], tonos: [[74, 118, 138], [132, 180, 198], [190, 220, 230]], veta: [240, 251, 253],
      pano: [[40, 55, 66], '#0f161c', '#46606e'], canto: ['#6f7f84', '#46545a', '#232c30'] },
    fuego: { nombre: 'Fuego', de: 'obsidian', brillo: [205, 112, 62], tonos: [[50, 24, 16], [112, 50, 27], [172, 86, 42]], veta: [255, 197, 114],
      pano: [[62, 38, 30], '#180d0a', '#6b4332'], canto: ['#926a50', '#5f4133', '#33211a'] },
    rayo: { nombre: 'Rayo', de: 'obsidian', brillo: [152, 138, 184], tonos: [[52, 45, 80], [92, 81, 130], [139, 127, 174]], veta: [238, 231, 250],
      pano: [[45, 41, 56], '#13111a', '#4f4964'], canto: ['#7b7486', '#504a5c', '#292631'] },
    veneno: { nombre: 'Veneno', de: 'jade', brillo: [162, 172, 98], tonos: [[58, 65, 32], [109, 119, 56], [157, 166, 92]], veta: [233, 238, 184],
      pano: [[47, 51, 33], '#13150b', '#565c3a'], canto: ['#81805a', '#54543b', '#2b2b1e'] },
  };
  const laminas = new Map();
  function tallar(id) {
    if (laminas.has(id)) return laminas.get(id);
    const { de, tonos, veta } = PIEDRAS[id], base = surfaces[de];
    if (!base) return undefined;
    const w = 448, hoja = () => { const c = document.createElement('canvas'); c.width = c.height = w; return c; };
    const lienzo = hoja(), g = lienzo.getContext('2d', { willReadFrequently: true });
    g.drawImage(base, 0, 0, w, w);
    const dato = g.getImageData(0, 0, w, w), px = dato.data;
    // La nube se separa de la veta reduciendo la lámina y volviéndola a ampliar.
    const nube = hoja(), n = nube.getContext('2d', { willReadFrequently: true }), chico = hoja();
    chico.width = chico.height = 28;
    chico.getContext('2d').drawImage(base, 0, 0, 28, 28);
    n.imageSmoothingQuality = 'high';
    n.drawImage(chico, 0, 0, w, w);
    const fondo = n.getImageData(0, 0, w, w).data;
    const luz = (a, i) => a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11;
    let lo = 255, hi = 0;
    for (let i = 0; i < fondo.length; i += 64) { const l = luz(fondo, i); lo = Math.min(lo, l); hi = Math.max(hi, l); }
    for (let i = 0; i < px.length; i += 4) {
      const l = luz(fondo, i), t = clamp((l - lo) / Math.max(1, hi - lo), 0, 1) * 2;
      const v = clamp((luz(px, i) - l - 7) / 26, 0, 1), a = tonos[t < 1 ? 0 : 1], b = tonos[t < 1 ? 1 : 2], k = t % 1 || (t === 2 ? 1 : 0);
      for (let c = 0; c < 3; c++) px[i + c] = mix(mix(a[c], b[c], k), veta[c], v * 0.86);
    }
    g.putImageData(dato, 0, 0);
    laminas.set(id, lienzo);
    return lienzo;
  }
  // El color se conoce siempre: un puesto sin la prueba también ve rodar estos dados.
  for (const [id, p] of Object.entries(PIEDRAS)) {
    Object.defineProperty(surfaces, id, { configurable: true, get: () => tallar(id) });
    finishMetal[id] = p.brillo;
    // Todas pesan lo mismo: ninguna rueda mejor que otra.
    relativeDensity[id] = relativeDensity.jade;
  }
  const familias = Object.entries(PIEDRAS).map(([id, p]) => ({
    id, name: p.nombre, finish: id, piedra: true, edge: p.canto,
    cloth: { lining: p.pano[0], wideLining: true, shadow: p.pano[1], wall: p.pano[2] },
    dice: [4, 6, 8, 10, 12, 20].map((sides) => ({ key: id + '/d' + sides, family: id, name: p.nombre.toLowerCase(), sides, finish: id })),
  }));
  // Se nombra por su piedra: en la mano no es un dado de acción.
  const nombre = (h) => {
    const key = direccion.estado?.rolls.find((r) => r.id === h.source?.directedId)?.bankKey, [id, d] = (key || '').split('/');
    return PIEDRAS[id] ? d + ' de ' + PIEDRAS[id].nombre.toLowerCase() + ' · ' + h.source.value : '';
  };
  const inerte = { activa: false, nombre, guardadas: () => [], brilla: () => 0, toca: () => false, indicar: () => false, falta: () => false, titulo: () => 'Dados', guardar: () => false, regalar: () => false, build() {}, start() {}, resumen: () => null };
  if (!activa) return inerte;

  // ---- De quién es cada dado
  const caudal = () => direccion.estado?.coleccion;
  const mios = () => caudal()?.mios || [];
  const guardadas = () => !caudal() ? [] : direccion.esMaster ? familias : familias.filter((f) => mios().some((k) => k.startsWith(f.id + '/')));
  const salidas = new Map();
  const enMano = (key) => {
    const de = (d) => (d?.bankEntry || d?.gearDie?.bankEntry)?.key === key;
    return heldDie && (de(heldDie.source) || [...(heldDie.gathering?.keys() || [])].some(de)) || !!flight?.dice.some(de);
  };
  const fuera = (key) => direccion.estado.pool.some((d) => d.bankKey === key && !d.prestado);
  // Un dado propio es uno solo: mientras está fuera, en el paño queda su huella.
  function falta(d) {
    const key = d.bankEntry?.key;
    if (direccion.esMaster || !PIEDRAS[d.bankEntry?.family]) return false;
    if (!mios().includes(key) || fuera(key)) { salidas.delete(key); return true; }
    if (enMano(key)) { salidas.set(key, elapsed); return true; }
    if (elapsed - (salidas.get(key) ?? -9) < 0.9) return true;
    salidas.delete(key);
    return false;
  }
  const titulo = (cajon) => cajon.piedra ? cajon.name : 'Dados';

  // ---- El pie del estuche
  const FONDO = 0.46, BAJA = 0.086, RADIO = 0.152;
  let sobre = null, pulsada = null, anterior = null;
  function pie() {
    const piedras = guardadas();
    // Con la luna, las piedras van en su canto.
    if (!piedras.length || !view.tile || luna()) return null;
    const s = view.tile, b = bancoDados.box(), canto = s * 0.17;
    const caja = { x: b.x + canto, y: b.y + b.h + recessProjection(BAJA), w: b.w - canto * 2, h: s * FONDO * view.q };
    // En vertical el botón de volver ocupa la esquina izquierda del pie.
    const estrecho = view.w < 630, paso = s * (estrecho ? 0.56 : 0.64), medio = ((piedras.length - 1) / 2) * paso;
    const eje = Math.max(b.x + b.w * 0.6375 - s * 0.04, estrecho ? b.x + s * 1.74 + medio : 0);
    return { caja, s, piedras: piedras.map((f, i) => ({ f, x: eje + (i - (piedras.length - 1) / 2) * paso, y: caja.y + caja.h * 0.5 })) };
  }
  function piedraEn(client) {
    const p = !camaraLibre.activa && pie();
    if (!p) return null;
    const at = tablePoint(client), alcance = Math.max(p.s * 0.26, 22 / tableMagnification());
    return p.piedras.find((v) => Math.hypot(at.x - v.x, at.y - v.y) < alcance)?.f || null;
  }
  // Un dado recién regalado enciende su piedra un momento.
  let sabidos = null, nueva = null;
  function novedades() {
    if (!caudal() || direccion.esMaster) return;
    const ahora = mios(), llega = sabidos?.sala === direccion.estado.scene.instance && ahora.find((k) => !sabidos.claves.includes(k));
    if (llega) {
      const [id, d] = llega.split('/');
      nueva = { id, t: elapsed };
      direccion.aviso('Guardas un ' + d + ' de ' + PIEDRAS[id].nombre.toLowerCase() + ' en tu estuche.');
      audioStart(); woodSound('set', 0.3, 0, 1.3);
    }
    sabidos = { sala: direccion.estado.scene.instance, claves: ahora.slice() };
  }
  const brilla = (id) => {
    const v = nueva?.id === id ? 0.5 * Math.exp(-(elapsed - nueva.t) * 1.1) : 0;
    if (v > 0.04) requestAnimationFrame(() => { visualDirty = true; });
    return v > 0.04 ? v : 0;
  };
  function build(t) {
    novedades();
    const p = pie();
    if (!p) return;
    const { rect, panel, hardware, tube, orb, ringPath } = volumen, { caja, s } = p, z = bancoDados.height() - BAJA;
    const r = rect(caja, z), lugar = (v) => ({ x: (v.x - caja.x) / s, y: (v.y - caja.y) / (s * view.q) });
    const firma = [Math.round(caja.w), Math.round(caja.h), view.portrait, p.piedras.map((v) => v.f.id).join('-')].join('/');
    const madera = t.surface('pie-coleccion', firma, caja.w, caja.h, (g) => {
      paintJoineryStock(g, 0, 0, caja.w, caja.h);
      const velo = g.createLinearGradient(0, 0, 0, caja.h);
      velo.addColorStop(0, '#0f0906b8'); velo.addColorStop(0.3, '#1a0f0a38'); velo.addColorStop(0.86, '#ffdba20c'); velo.addColorStop(1, '#ffdba22e');
      g.fillStyle = velo; g.fillRect(0, 0, caja.w, caja.h);
      for (const v of p.piedras) {
        const x = v.x - caja.x, y = v.y - caja.y, k = s * RADIO * 1.75, sombra = g.createRadialGradient(x, y, s * RADIO, x, y, k);
        sombra.addColorStop(0, '#0d0705a6'); sombra.addColorStop(1, '#0d070500');
        g.fillStyle = sombra; g.fillRect(x - k, y - k, k * 2, k * 2);
      }
    }, 3);
    panel(t, 'pie-coleccion', r, madera, {
      depth: 0.13, cut: 0.055, bevel: 0.012,
      holes: p.piedras.map((v) => { const c = lugar(v); return { path: ringPath(c.x, c.y, RADIO * 1.16, 40), depth: 0.03 }; }),
    });
    const aro = (poly) => tube(poly, Array.from({ length: 41 }, (_, i) => vec(Math.cos((i * tau) / 40) * RADIO * 1.15, Math.sin((i * tau) / 40) * RADIO * 1.15, 0.004)), 0.0155, 19, 8);
    const cabujon = t.mesh('cabujon', (poly) => orb(poly, vec(0, 0, 0), 1, 1, 0.52));
    for (const v of p.piedras) {
      const c = lugar(v), abierta = bancoDados.drawer === v.f, viva = sobre === v.f, k = RADIO * (pulsada === v.f ? 0.97 : 1);
      const at = vec(r.x + c.x, r.y + c.y, r.z + (pulsada === v.f ? -0.03 : abierta ? 0.022 : viva ? 0.008 : -0.012));
      hardware(t, 'aro-piedra', vec(r.x + c.x, r.y + c.y, r.z), aro, { metal: abierta ? [1, 0.86, 0.55] : [0.8, 0.62, 0.38] });
      const lamina = surfaces[v.f.id], piel = lamina && t.skin(lamina, () => lamina);
      if (piel) t.add(cabujon, piel, at, [k, 0, 0, 0, k, 0, 0, 0, k], { metal: finishMetal[v.f.id].map((n) => n / 255), finish: v.f.id, stock: piel, signal: Math.max(abierta ? 0.2 : viva ? 0.1 : 0, brilla(v.f.id)) });
    }
  }

  // ---- Mirar un dado de cerca: se coge y se deja quieto en la mano
  let lupa = null;
  const avanzar = animateGrip;
  animateGrip = function acercarDado(dt) {
    avanzar(dt);
    const h = heldDie;
    if (lupa && lupa.h !== h) lupa = null;
    if (lupa?.vuelve > 0) {
      lupa.vuelve -= dt;
      lupa.escala = mix(lupa.escala, 1, 1 - Math.exp(-dt * 15));
      h.models[0].scale = lupa.escala;
      if (lupa.vuelve <= 0) {
        const d = lupa.muestra;
        lupa = null;
        clearHand();
        if (d) { d.refill = elapsed - 0.18; salidas.delete(d.bankEntry.key); }
        woodSound('set', 0.2, 0, 0.7);
      }
      visualDirty = true;
      return;
    }
    if (h?.kind !== 'bank' || h.id == null || h.moved || h.gathering || h.release) { lupa = null; return; }
    lupa ||= { h, quieto: 0, escala: 1, giro: 0, muestra: null };
    lupa.quieto += dt;
    if (lupa.quieto < 0.36) return;
    const m = h.models[0];
    if (!lupa.cerca) {
      lupa.cerca = true;
      // Quien también examina con pulsación larga entiende que la mano se ha movido.
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: h.id, clientX: h.latest.x + 40, clientY: h.latest.y }));
      woodSound('lift', 0.16, 0, 1.2);
      hint(lupa.nombre = 'd' + m.sides + ' de ' + h.source.bankEntry.name.toLowerCase(), 'Suéltalo para dejarlo en su sitio o llévalo al tablero.');
    }
    const k = 1 - Math.exp(-dt * 8), s = view.tile, r = m.size * 2.7 * s;
    // Queda asomado sobre el dedo y siempre entero dentro de la vista.
    const dedo = tablePoint(h.latest), a = camaraMapa.table({ x: 0, y: 0 }), b = camaraMapa.table({ x: view.w, y: view.height }), aire = 8 / tableMagnification();
    const x = clamp(dedo.x, a.x + r + aire, b.x - r - aire), y = clamp(dedo.y - r * 0.62, a.y + r + aire * 7, b.y - r - aire);
    const meta = ground(x, y + m.z * s * view.lift), base = gripTarget(h, dedo);
    m.dx = mix(m.dx, meta.x - base.x, k); m.dy = mix(m.dy, meta.y - base.y, k);
    lupa.escala = mix(lupa.escala, 2.7, k);
    m.scale = lupa.escala;
    if (!reduced.matches) {
      // Rueda despacio sobre el eje que apunta a quien mira y enseña sus caras.
      lupa.giro += dt * 0.95 * clamp((lupa.quieto - 0.5) / 0.6, 0, 1);
      const eje = oriented(0.32, 1), vuelta = new C.Quaternion();
      vuelta.setFromAxisAngle(unit(vec(eje.x, eje.y, 0.25)), lupa.giro);
      vuelta.mult(m.q, m.q);
    }
    visualDirty = true;
  };
  // Al soltarlo sin haberlo movido vuelve a su hueco en lugar de quedarse en la mano.
  function devolver(h) {
    if (!lupa?.cerca || lupa.h !== h) return false;
    const s = bancoDados.chestSlots().find(({ d }) => d.bankEntry.key === h.source.bankEntry.key);
    lupa.muestra = s?.d;
    lupa.vuelve = reduced.matches ? 0.01 : 0.2;
    Object.assign(h.models[0], { dx: 0, dy: 0 });
    h.moved = false;
    visualDirty = true;
    return true;
  }

  // ---- Guardarlo de vuelta en su bandeja y regalarlo
  const roll = (d) => direccion.estado?.rolls.find((r) => r.id === d?.directedId);
  function guardar(h, gesture, bandeja, ocultar) {
    const r = roll(h.source), dentro = luna() ? luna().recibe(gesture) : gesture.point.x >= bandeja.x && gesture.point.x <= bandeja.x + bandeja.w && gesture.point.y >= bandeja.y && gesture.point.y <= bandeja.y + bandeja.h;
    if (!dentro || !r?.bankKey || !PIEDRAS[r.bankKey.split('/')[0]] || direccion.estado.attack) return false;
    const listo = ocultar(r.id), familia = familias.find((f) => f.id === r.bankKey.split('/')[0]);
    if (guardadas().includes(familia) && luna()?.abierta !== false) bancoDados.cambiar(familia);
    luna()?.guardado();
    woodSound('set', 0.3, 0, 0.7);
    direccion.mandar('recall', { actor: r.actor, roll: r.id }).finally(listo);
    return true;
  }
  function destinatario(client) {
    const w = globalThis.sitiosDeMesa?.en?.(hitGround({ clientX: client.x, clientY: client.y }));
    if (w?.kind === 'hero') return w.id;
    return document.body.dataset.mostrador !== 'libre' && rectHits($('mat-portrait'), client) ? 'bran' : null;
  }
  function regalar(h, client) {
    const e = h.source?.bankEntry, actor = direccion.esMaster && PIEDRAS[e?.family] && destinatario(client);
    if (!actor) return false;
    woodSound('set', 0.3);
    direccion.mandar('regalar', { actor, specimen: e.key }).then((ok) => { if (ok) direccion.aviso(direccion.estado.note); });
    return true;
  }
  function indicar(h, client) {
    const e = h.source?.bankEntry, actor = direccion.esMaster && PIEDRAS[e?.family] && destinatario(client);
    if (!actor) return false;
    hint('d' + e.sides + ' de ' + e.name, 'Suéltalo aquí para que ' + (direccion.estado.actors.find((a) => a.id === actor)?.name || 'el jugador') + ' lo guarde.');
    return true;
  }

  function start() {
    const previo = summary;
    summary = () => JSON.stringify({ ...JSON.parse(previo()), coleccion: resumen() });
    addEventListener('pointerdown', (e) => {
      if (e.target !== canvas || !e.isPrimary || e.button || heldDie && !heldDie.gathering || flight) return;
      const f = piedraEn({ x: e.clientX, y: e.clientY });
      if (!f) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      pulsada = f;
      visualDirty = true;
      if (bancoDados.drawer === f) bancoDados.cambiar(anterior && !anterior.piedra ? anterior : bancoDados.familias[0]);
      else { if (!bancoDados.drawer.piedra) anterior = bancoDados.drawer; bancoDados.cambiar(f); }
    }, true);
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { if (pulsada) { pulsada = null; visualDirty = true; } }, true);
    addEventListener('pointermove', (e) => {
      const f = e.target === canvas && !e.buttons && e.pointerType !== 'touch' ? piedraEn({ x: e.clientX, y: e.clientY }) : null;
      if (f !== sobre) { sobre = f; visualDirty = true; }
      if (f) { canvas.style.cursor = 'pointer'; e.stopImmediatePropagation(); }
    }, true);
  }
  function resumen() {
    const p = pie(), at = (v) => { const q = camaraMapa.screen({ x: v.x, y: v.y }); return { x: q.x, y: q.y }; };
    return { piedras: p?.piedras.map((v) => ({ id: v.f.id, abierta: bancoDados.drawer === v.f, screen: at(v) })) || [], cerca: lupa?.cerca ? lupa.nombre : null,
      faltan: bancoDados.drawer.piedra ? bancoDados.chestSlots().filter(({ d }) => falta(d)).map(({ d }) => d.bankEntry.key) : [] };
  }
  return { activa, nombre, toca: (e) => !!piedraEn({ x: e.clientX, y: e.clientY }), falta, titulo, guardadas, brilla, devolver, guardar, regalar, indicar, build, start, resumen, familias };
})());
