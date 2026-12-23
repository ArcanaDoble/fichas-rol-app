// El códice del máster. En cada doble página, a la izquierda está lo que miras
// y a la derecha todo lo demás, colgando de la parra. Lo que se saca a la mesa
// deja su hueco: en la página sólo queda el dibujo a tinta.
globalThis.codiceDelMaster = (() => {
  if (!globalThis.sitiosDeMesa) return null;
  const kit = $('master-kit'), libro = $('md-book'), papel = libro?.querySelector('.md-paper');
  if (!papel) return null;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const azar = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const movil = () => papel.clientWidth < 520;
  const TINTA = '#3a2516';
  $('md-running-title').parentElement.classList.add('cod-titulo');
  papel.prepend(el('i', 'cod-canto'));

  // ---- Láminas y frutos que el libro de antes no tenía.
  const escena = $('md-escena'), ronda = $('md-ronda'), fichas = $('md-bestiario');
  const lamina = (hoja, clase) => { const f = el('div', 'cod-lamina ' + clase); hoja.prepend(f); return f; };
  const mapa = el('canvas', 'cod-mapa');
  lamina(escena, 'cod-lamina-mapa').append(mapa);
  const retrato = lamina(ronda, 'cod-lamina-retrato');
  escena.querySelector('.md-script').classList.add('cod-izquierda');
  const nombreMapa = el('h3', 'cod-nombre'), medida = el('p', 'cod-lema');
  escena.querySelector('.md-script').prepend(nombreMapa, medida);
  // Las herramientas del escenario también cuelgan de la parra. Cada una llama
  // al mando de siempre; aquí sólo cambia dónde se coge.
  const frutos = el('div', 'cod-frutos');
  const pieza = (v) => () => { $('md-prop').value = v; $('md-place-prop').click(); };
  const pulsa = (s) => () => escena.querySelector(s).click();
  const ENSERES = [['Muro', 'muro', pulsa('[data-md-edge=wall]')], ['Puerta', 'puerta', pulsa('[data-md-edge=door]')], ['Niebla', 'niebla', pulsa('[data-md-fog=hide]')], ['Claro', 'claro', pulsa('[data-md-fog=show]')], ['Antorcha', 'antorcha', pieza('light')], ['Árbol', 'arbol', pieza('tree')], ['Cofre', 'cofre', pieza('chest')], ['Abrojos', 'abrojos', pieza('hazard')]];
  for (const [nombre, dibujo, hacer] of ENSERES) { const b = el('button', 'cod-fruto'); b.type = 'button'; b.dataset.dibujo = dibujo; b.append(el('span', 'cod-rotulo', nombre)); b.addEventListener('click', hacer); frutos.append(b); }
  escena.append(frutos);
  const otras = el('details', 'cod-cajon'), cuerpo = el('div', 'cod-cartela');
  otras.append(el('summary', '', 'Más enseres'), cuerpo);
  $('md-gold').querySelector('span').textContent = 'Moneda';
  const segunda = escena.querySelectorAll('.md-script')[1];
  segunda.querySelectorAll(':scope > details').forEach((d) => cuerpo.append(d));
  segunda.append(otras);

  for (const [i, t] of ['Turno', 'Tirada', 'Registro'].entries()) ronda.querySelectorAll('.md-roster-page > details > summary')[i].textContent = t;

  const magia = el('button', 'cod-enlace', 'Magia'); magia.type = 'button'; magia.addEventListener('click', () => masterKit.open('mesa', false, 'magia')); ronda.querySelector('.md-roster-page').append(magia);

  // ---- Capas de cada hoja: piel, tinta y oro. Pasan de página con ella.
  const hojas = ['md-bestiario', 'md-escena', 'md-ronda', 'md-mesa'].map((id) => { const s = $(id), oro = el('i', 'cod-oro'), tinta = el('canvas', 'cod-tinta'), piel = el('i', 'cod-piel'); for (const c of [oro, tinta, piel]) { c.setAttribute('aria-hidden', 'true'); s.prepend(c); } return { id, s, oro, tinta, piel, firma: '' }; });
  function curtir(W, H, una) {
    const c = el('canvas'), s = 1.5; c.width = W * s; c.height = H * s; const g = c.getContext('2d'); g.scale(s, s);
    const r = azar(77), b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, '#efe3c8'); b.addColorStop(0.55, '#eadcbd'); b.addColorStop(1, '#e0cfa9'); g.fillStyle = b; g.fillRect(0, 0, W, H);
    for (const [n, a] of [[5, 0.17], [13, 0.12], [41, 0.07]]) { const m = el('canvas'); m.width = n * 2; m.height = Math.round(n * 1.5); const q = m.getContext('2d'), d = q.createImageData(m.width, m.height); for (let i = 0; i < d.data.length; i += 4) { const v = r(); d.data.set(v > 0.5 ? [255, 249, 228, (v - 0.5) * 510] : [150, 108, 58, (0.5 - v) * 510], i); } q.putImageData(d, 0, 0); g.globalAlpha = a; g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, W, H); g.globalAlpha = 1; }
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(112,76,40,${0.03 + 0.09 * r()})`; const t = 0.25 + 0.55 * r(); g.fillRect(r() * W, r() * H, t * 2.2, t); }
    g.strokeStyle = 'rgba(140,84,58,.12)'; g.lineWidth = 0.6; for (const x of una ? [W * 0.06, W * 0.94] : [W * 0.055, W * 0.462, W * 0.545, W * 0.95]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 46; y < H - 24; y += 17) { g.fillStyle = 'rgba(74,46,26,.42)'; for (const x of una ? [W - 6] : [6, W - 6]) { g.beginPath(); g.arc(x, y, 0.75, 0, tau); g.fill(); } }
    const l = g.createLinearGradient(0, 0, W, 0); (una ? [[0, 'rgba(56,30,12,.62)'], [0.035, 'rgba(70,40,16,.28)'], [0.13, 'rgba(255,250,232,.12)'], [0.4, 'rgba(255,250,232,.20)'], [0.93, 'rgba(92,58,26,.05)'], [1, 'rgba(92,58,26,.34)']] : [[0, 'rgba(92,58,26,.36)'], [0.02, 'rgba(92,58,26,.10)'], [0.2, 'rgba(255,250,232,.20)'], [0.36, 'rgba(255,250,232,0)'], [0.47, 'rgba(70,40,16,.26)'], [0.5, 'rgba(36,18,6,.72)'], [0.522, 'rgba(70,40,16,.34)'], [0.6, 'rgba(255,250,232,.10)'], [0.72, 'rgba(255,250,232,.24)'], [0.95, 'rgba(92,58,26,.06)'], [1, 'rgba(92,58,26,.36)']]).forEach(([p, k]) => l.addColorStop(p, k)); g.fillStyle = l; g.fillRect(0, 0, W, H);
    const v = g.createLinearGradient(0, 0, 0, H); [[0, 'rgba(92,58,26,.22)'], [0.03, 'rgba(92,58,26,0)'], [0.94, 'rgba(92,58,26,0)'], [1, 'rgba(92,58,26,.30)']].forEach(([p, k]) => v.addColorStop(p, k)); g.fillStyle = v; g.fillRect(0, 0, W, H);
    return c.toDataURL('image/webp', 0.9);
  }

  // ---- La parra: tallos de tinta, hojas de hiedra y bezantes de oro.
  const HIEDRA = new Path2D('M0 0C-.1-.12-.28-.1-.42-.02C-.5-.12-.62-.3-.6-.42C-.46-.4-.34-.46-.26-.56C-.2-.74-.08-.9 0-1C.08-.9 .2-.74 .26-.56C.34-.46 .46-.4 .6-.42C.62-.3 .5-.12 .42-.02C.28-.1 .1-.12 0 0Z');
  let T, O;
  const tallo = (p, a, b = a * 0.45) => { for (let i = 1; i < p.length; i++) { T.lineWidth = a + ((b - a) * i) / p.length; T.beginPath(); T.moveTo(...p[i - 1]); T.lineTo(...p[i]); T.stroke(); } };
  function hojita(x, y, a, s) { for (const g of [O, T]) { g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.scale(s, s); if (g === O) g.fill(HIEDRA); else { g.lineWidth = 0.75 / s; g.stroke(HIEDRA); g.lineWidth = 0.4 / s; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -0.7); g.stroke(); } g.restore(); } }
  function bezante(x, y, a, r) { O.beginPath(); O.arc(x, y, r, 0, tau); O.fill(); T.lineWidth = 0.7; T.beginPath(); T.arc(x, y, r, 0, tau); T.stroke(); T.lineWidth = 0.45; for (let i = -2; i <= 2; i++) { const b = a + i * 0.42; T.beginPath(); T.moveTo(x + (r + 0.8) * Math.cos(b), y + (r + 0.8) * Math.sin(b)); T.lineTo(x + (r + 3.4) * Math.cos(b), y + (r + 3.4) * Math.sin(b)); T.stroke(); } }
  function brote(x, y, a, largo, giro, r, e = 1) {
    const p = [[x, y]], dir = [], n = Math.max(14, Math.round(largo / 2)); let th = a;
    for (let i = 0; i < n; i++) { const k = i / n; th += (giro * (0.35 + 1.9 * k * k + 0.4 * k)) / n; x += (largo / n) * Math.cos(th); y += (largo / n) * Math.sin(th); p.push([x, y]); dir.push(th); }
    tallo(p, 0.95 * e, 0.45);
    for (let i = Math.round(n * 0.2), s = 1; i < n - 2; i += Math.round(n * (0.17 + 0.05 * r())), s = -s) { const [px, py] = p[i], l = (6.5 + 4 * r()) * e, q = [[px, py]]; let u = dir[i] + s * (0.95 + 0.35 * r()), qx = px, qy = py; for (let j = 0; j < 5; j++) { u -= s * 0.16; qx += (l / 5) * Math.cos(u); qy += (l / 5) * Math.sin(u); q.push([qx, qy]); } tallo(q, 0.6, 0.45); if (r() < 0.36) bezante(qx + 1.7 * Math.cos(u), qy + 1.7 * Math.sin(u), u, 1.75 * e); else hojita(qx, qy, u, (6.6 + 1.8 * r()) * e); }
    hojita(x, y, th, 7.6 * e);
  }
  const bez = (p, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((e) => u * u * u * p[0][e] + 3 * u * u * t * p[1][e] + 3 * u * t * t * p[2][e] + t * t * t * p[3][e]); });
  function aro(x, y, R, vivo) { O.lineWidth = vivo ? 5 : 3.6; O.beginPath(); O.arc(x, y, R - 1.2, 0, tau); O.stroke(); T.lineWidth = 0.8; for (const q of [R + (vivo ? 1.4 : 0.7), R - (vivo ? 3.8 : 3.1)]) { T.beginPath(); T.arc(x, y, q, 0, tau); T.stroke(); } }
  // Dónde cuelga cada fruto. Dos columnas a destiempo, como en una planta.
  function colgar(n, z) {
    const filas = Math.ceil(n / 2), paso = z.h / filas, d = Math.min(z.w * 0.31, paso - (filas > 3 ? 31 : 40), 96), jx = [0.262, 0.738], impar = n & 1, o = [];
    if (n === 1) return [{ x: z.x + z.w / 2, y: z.y + z.h * 0.42, d: Math.min(z.w * 0.5, 130) }];
    for (let i = 0; i < n; i++) { const f = i >> 1, c = i & 1; o.push({ x: z.x + z.w * (jx[c] + (f & 1 ? 0.03 : -0.004)), y: z.y + paso * (f + 0.46 + (impar && c ? 0.5 : 0)) + (impar ? 0 : c ? -1 : 1) * Math.min(9, paso * 0.07), d }); }
    return o;
  }
  // En una sola hoja la parra corre en guirnaldas y los frutos cuelgan de ellas.
  function guirnaldas(z, frutos, vivo) {
    const r = azar(733), c = Math.min(4, frutos.length), alto = z.h / Math.ceil(frutos.length / c), d = Math.min(z.w / c - 15, alto - 52, 74);
    for (let f = 0; f * c < frutos.length; f++) {
      const y = z.y + alto * f + 6, onda = (x) => y + 3.4 * Math.sin((x - z.x) / 31 + f * 2), rama = []; for (let x = z.x - 9; x <= z.x + z.w - 8; x += 3) rama.push([x, onda(x)]); tallo(rama, 1.7, 0.8); brote(...rama.at(-1), -0.5, 26, -4.2, r, 0.75);
      const fila = frutos.slice(f * c, f * c + c);
      fila.forEach((e, i) => {
        const cx = z.x + (z.w * (i + 0.5)) / Math.max(fila.length, Math.min(c, 3)), R = d / 2, V = R + 5.5, cy = y + 13 + V + (i & 1 ? 3 : 0); e.style.setProperty('--x', cx.toFixed(1) + 'px'); e.style.setProperty('--y', cy.toFixed(1) + 'px'); e.style.setProperty('--d', d.toFixed(1) + 'px');
        tallo(bez([[cx - 9, onda(cx - 9)], [cx - 3, onda(cx) + 2], [cx + 1, y + 6], [cx, cy - V]], 14), 1.2, 1); const v = []; for (let q = 0; q <= 100; q++) { const a = -Math.PI / 2 + (q / 100) * tau * 0.95; v.push([cx + V * Math.cos(a), cy + V * Math.sin(a)]); } tallo(v, 1.15, 0.7);
        for (const [a, hoja] of [[-0.95, 1], [-0.35, 0], [Math.PI + 0.35, 1], [Math.PI + 0.95, 0]]) { const x = cx + V * Math.cos(a), yy = cy + V * Math.sin(a), b = a - 0.5, p = [x + 5 * Math.cos(b), yy + 5 * Math.sin(b)]; tallo([[x, yy], p], 0.6); if (hoja) hojita(...p, b, 7); else bezante(p[0] + 1.6 * Math.cos(b), p[1] + 1.6 * Math.sin(b), b, 1.7); }
        aro(cx, cy, R, e === vivo);
      });
    }
  }
  function parra(z, frutos, vivo) {
    const r = azar(9241), pie = [z.x + z.w * 0.47, z.y + z.h + 6], cima = [z.x + z.w * 0.505, z.y + 6], tr = bez([pie, [z.x + z.w * 0.64, z.y + z.h * 0.66], [z.x + z.w * 0.37, z.y + z.h * 0.36], cima], 90);
    tallo(tr, 2.3, 1);
    brote(...tr.at(-1), -1.75, 40, -4.4, r, 0.85); brote(...tr.at(-3), -1.2, 38, 4.4, r, 0.85); brote(...tr[4], -2.75, 40, 3.5, r, 0.8); brote(...tr[3], -0.3, 38, -3.5, r, 0.8);
    for (const [dx, dy] of [[-9, 5], [-3, 8], [5, 7], [11, 4]]) tallo(bez([pie, [pie[0] + dx * 0.2, pie[1] + 4], [pie[0] + dx * 0.7, pie[1] + dy * 0.7], [pie[0] + dx, pie[1] + dy]], 8), 1.1, 0.4);
    const eje = z.x + z.w * 0.5;
    colgar(frutos.length, z).forEach(({ x: cx, y: cy, d }, i) => {
      const e = frutos[i], R = d / 2, V = R + 6.5, izq = cx < eje ? 1 : -1, a0 = izq > 0 ? 0.42 : Math.PI - 0.42, ini = [cx + V * Math.cos(a0), cy + V * Math.sin(a0)], cerca = Math.abs(cx - eje) < V;
      e.style.setProperty('--x', cx.toFixed(1) + 'px'); e.style.setProperty('--y', cy.toFixed(1) + 'px'); e.style.setProperty('--d', d.toFixed(1) + 'px');
      let j = 0, m = 1e9; tr.forEach(([, b], q) => { const f = Math.abs(b - (cy + V * 0.9)) + (b < cy ? 40 : 0); if (f < m) { m = f; j = q; } });
      if (!cerca) tallo(bez([tr[j], [tr[j][0] - izq * 5, tr[j][1] - 16], [ini[0] + izq * 3, ini[1] + 13], ini], 22), 1.35, 1.15);
      const v = []; for (let q = 0; q <= 120; q++) { const a = a0 - izq * (q / 120) * (tau * 0.93), rr = V * (1 + 0.012 * Math.sin(q * 0.4)); v.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); } tallo(v, 1.25, 0.8);
      for (let q = 9, s = 0; q < 112; q += 10 + Math.round(4 * r()), s++) { const a = a0 - izq * (q / 120) * (tau * 0.93), b = a - izq * 0.75, x = cx + V * Math.cos(a), y = cy + V * Math.sin(a), l = 4.5 + 2.5 * r(); if ((y > cy + V * 0.5 && Math.abs(x - cx) < V) || (frutos.length > 4 && y < cy && Math.abs(x - cx) < V * 0.7)) continue; const p = [x + l * Math.cos(b), y + l * Math.sin(b)]; tallo([[x, y], p], 0.6); if (s % 3 === 1) bezante(p[0] + 1.6 * Math.cos(b), p[1] + 1.6 * Math.sin(b), b, 1.8); else hojita(...p, b, 6.8 + 1.6 * r()); }
      hojita(...v.at(-1), a0 - izq * tau * 0.93 - izq * 1.2, 8);
      aro(cx, cy, R, e === vivo);
    });
  }
  // La orla nace de la inicial y sube por el margen. Deja aire a la lámina.
  function orla(W, H, vx, vy, vh, sube = H * 0.11, una = false) {
    const r = azar(5107), s = bez([[vx - 1, vy + vh * 0.32], [vx - 19, vy - 40], [vx - 5, sube + (vy - sube) * 0.45], [18, sube]], 80); tallo(s, 1.5, 0.8);
    brote(...s.at(-1), -1.5, 46, 4.2, r); brote(...s[58], -0.75, 34, 3.9, r, 0.85); brote(...s[36], -2.35, 26, -3.6, r, 0.8); brote(...s[20], -0.9, 26, 3.6, r, 0.8);
    if (una) return;
    const b = bez([[vx - 2, vy + vh * 0.7], [vx - 20, vy + vh + (H - vy - vh) * 0.4], [vx - 8, H - 9], [W * 0.2, H - 17]], 60).concat(bez([[W * 0.2, H - 17], [W * 0.29, H - 21], [W * 0.36, H - 13], [W * 0.435, H - 20]], 50)); tallo(b, 1.5, 0.7); brote(...b.at(-1), -0.5, 40, -4.2, r, 0.95); brote(...b[96], 0.35, 18, 3.6, r, 0.62); brote(...b[34], 2.5, 20, -3.4, r, 0.72);
  }
  // Versal: letra de oro sobre lapislázuli, granate o verde, con filigrana blanca.
  function versal([a, b]) { const c = el('canvas'), s = 3; c.width = c.height = 62 * s; const g = c.getContext('2d'); g.scale(s, s); const l = g.createLinearGradient(0, 0, 62, 62); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = '#7c5219'; g.fillRect(0, 0, 62, 62); const o = g.createLinearGradient(0, 0, 62, 62); ['#c18a35', '#f4d68a', '#a87429', '#e8c06a', '#a06d25'].forEach((q, i) => o.addColorStop(i / 4, q)); g.fillStyle = o; g.fillRect(1, 1, 60, 60); g.fillStyle = '#4a2e10'; g.fillRect(3.6, 3.6, 54.8, 54.8); g.fillStyle = l; g.fillRect(4.4, 4.4, 53.2, 53.2); g.strokeStyle = 'rgba(240,238,226,.6)'; g.lineWidth = 0.7; for (const [x, y, t, d] of [[8, 54, -1, 1], [54, 54, -2.2, -1], [8, 9, 0.8, -1], [54, 9, 2.3, 1], [31, 55, -1.5, 1]]) { let px = x, py = y, th = t; g.beginPath(); g.moveTo(px, py); for (let i = 0; i < 40; i++) { th += d * (0.03 + i * 0.006); px += 0.85 * Math.cos(th); py += 0.85 * Math.sin(th); g.lineTo(px, py); if (i % 11 === 6) { g.moveTo(px + 1.5, py); g.arc(px, py, 1.1, 0, tau); g.moveTo(px, py); } } g.stroke(); } return 'url(' + c.toDataURL() + ')'; }

  // ---- Dibujo a tinta de un retrato: lo que queda en la página al sacarlo.
  const apuntes = new Map();
  function apunte(src, listo) {
    if (apuntes.has(src)) { const v = apuntes.get(src); if (v) listo(v); return; }
    apuntes.set(src, ''); const i = new Image(); i.onload = () => { const n = 260, c = el('canvas'), f = el('canvas'); c.width = c.height = f.width = f.height = n; const g = c.getContext('2d', { willReadFrequently: true }), h = f.getContext('2d'); g.drawImage(i, 0, 0, n, n); const d = g.getImageData(0, 0, n, n), L = new Float32Array(n * n); for (let k = 0; k < n * n; k++) L[k] = 0.3 * d.data[4 * k] + 0.59 * d.data[4 * k + 1] + 0.11 * d.data[4 * k + 2];
      h.filter = 'blur(2.2px)'; h.drawImage(c, 0, 0); const e = h.getImageData(0, 0, n, n).data; let m = 0; for (let k = 0; k < n * n; k++) m = Math.max(m, L[k]);
      for (let k = 0; k < n * n; k++) { const B = 0.3 * e[4 * k] + 0.59 * e[4 * k + 1] + 0.11 * e[4 * k + 2], x = k % n, y = (k / n) | 0, linea = clamp((B - L[k]) / 15, 0, 1), sombra = clamp(0.46 - B / m, 0, 0.46), trama = (x + y) % 5 < 1.6 || (sombra > 0.3 && (x - y + 900) % 5 < 1.5) ? sombra * 1.15 : 0; d.data.set([66, 40, 22, 255 * clamp(linea * 0.85 + trama, 0, 0.92)], 4 * k); }
      g.putImageData(d, 0, 0); const u = 'url(' + c.toDataURL() + ')'; apuntes.set(src, u); listo(u); }; i.src = src;
  }

  // ---- El plano de la sala, levantado a pluma desde lo que hay en la mesa.
  function levantar() {
    const e = direccion.estado?.scene, caja = mapa.parentElement; if (!e || !caja.clientWidth) return;
    const s = 2, W = caja.clientWidth, H = caja.clientHeight, u = Math.min((W - 34) / e.cols, (H - 34) / e.rows), ox = (W - u * e.cols) / 2, oy = (H - u * e.rows) / 2, r = azar(411);
    mapa.width = W * s; mapa.height = H * s; const g = mapa.getContext('2d'); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
    const P = (x, y) => [ox + x * u, oy + y * u], t = (a = 0.5) => (r() - 0.5) * a;
    const trazo = (x0, y0, x1, y1, w, c = TINTA) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0 + t(), y0 + t()); g.quadraticCurveTo((x0 + x1) / 2 + t(1.1), (y0 + y1) / 2 + t(1.1), x1 + t(), y1 + t()); g.stroke(); };
    const celdas = (k) => (direccion.estado.utiles?.areas || []).filter((a) => k.includes(a.kind) && !a.hidden).flatMap((a) => a.cells);
    const agua = new Set(celdas(['water']).map(String));
    for (const c of agua) { const [x, y] = c.split(',').map(Number), [a, b] = P(x, y); g.fillStyle = 'rgba(39,84,122,.20)'; g.fillRect(a, b, u, u); for (let i = 0; i < 3; i++) { const yy = b + u * (0.22 + 0.28 * i); g.strokeStyle = 'rgba(32,66,100,.62)'; g.lineWidth = 0.7; g.beginPath(); for (let q = 0; q <= 8; q++) g.lineTo(a + (u * q) / 8, yy + Math.sin(q * 1.6 + i + x) * u * 0.045); g.stroke(); } for (const [dx, dy, X0, Y0, X1, Y1] of [[-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1], [0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1]]) if (!agua.has([x + dx, y + dy].join())) trazo(a + X0 * u, b + Y0 * u, a + X1 * u, b + Y1 * u, 1.1, 'rgba(32,66,100,.8)'); }
    for (let x = 0; x <= e.cols; x++) trazo(...P(x, 0), ...P(x, e.rows), 0.45, 'rgba(74,46,26,.38)'); for (let y = 0; y <= e.rows; y++) trazo(...P(0, y), ...P(e.cols, y), 0.45, 'rgba(74,46,26,.38)');
    for (const [x, y] of celdas(['wall', 'stone', 'high'])) { const [a, b] = P(x, y); g.save(); g.beginPath(); g.rect(a, b, u, u); g.clip(); for (let q = -u; q < u; q += 3.4) trazo(a + q, b + u, a + q + u, b, 0.5, 'rgba(58,37,22,.6)'); g.restore(); g.strokeStyle = TINTA; g.lineWidth = 0.9; g.strokeRect(a, b, u, u); }
    for (const [x, y] of celdas(['stairs'])) { const [a, b] = P(x, y); for (let q = 0; q < 4; q++) trazo(a + u * 0.12, b + (u * (q + 0.5)) / 4, a + u * 0.88, b + (u * (q + 0.5)) / 4, 0.8); }
    for (const [x, y] of celdas(['mist', 'smoke'])) { const [a, b] = P(x, y); g.strokeStyle = 'rgba(58,37,22,.42)'; g.lineWidth = 0.7; for (let q = 0; q < 2; q++) { g.beginPath(); g.arc(a + u * (0.36 + 0.3 * q), b + u * (0.42 + 0.22 * q), u * 0.17, Math.PI, 0); g.stroke(); } }
    for (const w of e.edges || []) { const [a, b] = P(w.x, w.y), [c, d] = w.axis === 'h' ? [a + u, b] : [a, b + u]; if (w.kind === 'door') { trazo(a, b, c, d, 3, '#8c2a1c'); g.fillStyle = '#efe3c8'; g.beginPath(); g.arc((a + c) / 2, (b + d) / 2, 1.5, 0, tau); g.fill(); } else { trazo(a, b, c, d, 3.2); trazo(a, b, c, d, 1, '#eadcbd'); } }
    for (const p of e.props || []) { if (p.hidden) continue; const [a, b] = P(p.x + 0.5 + (p.dx || 0), p.y + 0.5 + (p.dy || 0)); if (p.kind === 'light') { g.fillStyle = 'rgba(214,150,48,.30)'; g.beginPath(); g.arc(a, b, u * 0.36, 0, tau); g.fill(); g.fillStyle = '#c07a1d'; g.beginPath(); g.arc(a, b, u * 0.09, 0, tau); g.fill(); for (let q = 0; q < 8; q++) { const k = (q * tau) / 8; trazo(a + u * 0.15 * Math.cos(k), b + u * 0.15 * Math.sin(k), a + u * 0.26 * Math.cos(k), b + u * 0.26 * Math.sin(k), 0.6, '#8a5413'); } } else if (p.kind === 'chest') { g.fillStyle = '#c08a35'; g.strokeStyle = TINTA; g.lineWidth = 0.8; g.beginPath(); g.rect(a - u * 0.2, b - u * 0.12, u * 0.4, u * 0.26); g.fill(); g.stroke(); trazo(a - u * 0.2, b - u * 0.01, a + u * 0.2, b - u * 0.01, 0.7); } else if (p.kind === 'tree') copa(a, b); }
    for (const p of [...(direccion.estado.utiles?.items || []), ...(direccion.estado.utiles?.under || [])]) if (p.model || p.kind === 'tree' || p.trunk) copa(...P(p.x + 0.5, p.y + 0.5));
    function copa(a, b) { g.fillStyle = 'rgba(88,104,66,.34)'; g.strokeStyle = TINTA; g.lineWidth = 0.8; g.beginPath(); for (let q = 0; q <= 40; q++) { const k = (q * tau) / 40, R = u * (0.34 + 0.045 * Math.sin(k * 7 + a)); g.lineTo(a + R * Math.cos(k), b + R * Math.sin(k)); } g.fill(); g.stroke(); g.fillStyle = TINTA; g.beginPath(); g.arc(a, b, 1.1, 0, tau); g.fill(); }
    for (const a of direccion.estado.actors || []) { if (a.defeated) continue; const [x, y] = P(a.x + 0.5, a.y + 0.5), R = u * 0.2 * Math.max(1, a.size); g.fillStyle = a.kind === 'hero' ? '#d2a348' : '#9a3022'; g.strokeStyle = TINTA; g.lineWidth = 1; g.beginPath(); g.arc(x, y, R, 0, tau); g.fill(); g.stroke(); g.fillStyle = a.kind === 'hero' ? '#2f1c0f' : '#f4e3bd'; g.font = `700 ${Math.max(7, R * 1.25)}px "Cinzel de clase",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(a.name[0].toUpperCase(), x, y + 0.6); }
    for (const c of e.fog || []) { const [x, y] = Array.isArray(c) ? c : String(c).split(',').map(Number), [a, b] = P(x, y); g.fillStyle = 'rgba(48,30,18,.34)'; g.fillRect(a, b, u, u); }
    for (const [d, w] of [[3, 1.5], [6, 0.6]]) { const [a, b] = P(0, 0); g.strokeStyle = TINTA; g.lineWidth = w; g.strokeRect(a - d, b - d, u * e.cols + 2 * d, u * e.rows + 2 * d); }
  }

  // ---- Los enseres del escenario, a tinta y aguada dentro de su medallón.
  const DIBUJO = {
    muro: (g) => { g.fillStyle = '#b9a07c'; g.fillRect(16, 34, 68, 40); for (let f = 0; f < 4; f++) for (let c = -1; c < 4; c++) g.strokeRect(16 + c * 22 + (f & 1 ? 11 : 0), 34 + f * 10, 22, 10); },
    puerta: (g) => { g.beginPath(); g.moveTo(30, 78); g.lineTo(30, 44); g.quadraticCurveTo(50, 14, 70, 44); g.lineTo(70, 78); g.closePath(); g.fillStyle = '#8a5a34'; g.fill(); g.stroke(); for (const x of [40, 50, 60]) { g.beginPath(); g.moveTo(x, 34 - (x === 50 ? 5 : 0)); g.lineTo(x, 78); g.stroke(); } g.beginPath(); g.arc(63, 56, 2.6, 0, tau); g.fillStyle = '#e3b55c'; g.fill(); g.stroke(); },
    niebla: (g) => { for (const [x, y, k] of [[34, 40, 1], [56, 54, 1.15], [38, 68, 0.8]]) { g.beginPath(); g.arc(x, y, 9 * k, Math.PI * 0.8, Math.PI * 1.75); g.arc(x + 13 * k, y - 5 * k, 9 * k, Math.PI * 1.1, Math.PI * 1.95); g.arc(x + 25 * k, y + 1 * k, 7 * k, Math.PI * 1.3, Math.PI * 0.4); g.closePath(); g.fillStyle = '#d8d6c6'; g.fill(); g.stroke(); } },
    claro: (g) => { g.beginPath(); g.arc(50, 50, 13, 0, tau); g.fillStyle = '#e3b04a'; g.fill(); g.stroke(); for (let i = 0; i < 16; i++) { const a = (i * tau) / 16, R = i & 1 ? 23 : 31; g.beginPath(); g.moveTo(50 + 17 * Math.cos(a), 50 + 17 * Math.sin(a)); g.lineTo(50 + R * Math.cos(a), 50 + R * Math.sin(a)); g.stroke(); } },
    antorcha: (g) => { g.beginPath(); g.moveTo(46, 84); g.lineTo(43, 50); g.lineTo(57, 50); g.lineTo(54, 84); g.closePath(); g.fillStyle = '#7d5230'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(39, 50); g.lineTo(61, 50); g.lineTo(58, 42); g.lineTo(42, 42); g.closePath(); g.fillStyle = '#c79644'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(50, 12); g.bezierCurveTo(68, 28, 62, 42, 50, 42); g.bezierCurveTo(36, 42, 34, 30, 43, 24); g.bezierCurveTo(44, 30, 49, 26, 50, 12); g.fillStyle = '#d5632a'; g.fill(); g.stroke(); g.beginPath(); g.ellipse(50, 35, 4.6, 7, 0, 0, tau); g.fillStyle = '#f2c45c'; g.fill(); },
    arbol: (g) => { g.beginPath(); g.moveTo(45, 84); g.quadraticCurveTo(48, 66, 45, 56); g.lineTo(55, 56); g.quadraticCurveTo(52, 68, 57, 84); g.closePath(); g.fillStyle = '#7d5230'; g.fill(); g.stroke(); g.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i * tau) / 60, R = 25 + 2.8 * Math.sin(a * 9); g.lineTo(50 + R * Math.cos(a), 38 + R * 0.92 * Math.sin(a)); } g.fillStyle = '#76895a'; g.fill(); g.stroke(); for (const [x, y] of [[40, 34], [56, 28], [60, 44], [46, 48]]) { g.beginPath(); g.arc(x, y, 5, 0.2, 2.4); g.stroke(); } },
    cofre: (g) => { g.beginPath(); g.moveTo(20, 48); g.quadraticCurveTo(22, 28, 50, 28); g.quadraticCurveTo(78, 28, 80, 48); g.closePath(); g.fillStyle = '#9a6637'; g.fill(); g.stroke(); g.beginPath(); g.rect(20, 48, 60, 26); g.fillStyle = '#84542e'; g.fill(); g.stroke(); g.fillStyle = '#e0b153'; for (const x of [28, 66]) { g.beginPath(); g.rect(x, 31, 6, 43); g.fill(); g.stroke(); } g.beginPath(); g.rect(44, 43, 12, 13); g.fill(); g.stroke(); },
    abrojos: (g) => { for (const [x, y, k] of [[36, 40, 1], [62, 50, 1.15], [42, 68, 0.85]]) { g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); for (let i = 0; i < 4; i++) { const a = -1.57 + i * 1.62; g.moveTo(-3 * Math.sin(a), 3 * Math.cos(a)); g.lineTo(17 * Math.cos(a), 17 * Math.sin(a)); g.lineTo(3 * Math.sin(a), -3 * Math.cos(a)); } g.closePath(); g.fillStyle = '#8c8f8c'; g.fill(); g.stroke(); g.restore(); } },
  };
  for (const b of frutos.children) { const c = el('canvas'); c.width = c.height = 200; const g = c.getContext('2d'); g.scale(2, 2); const f = g.createRadialGradient(46, 38, 6, 50, 50, 54); f.addColorStop(0, '#f6ead0'); f.addColorStop(1, '#d9c298'); g.fillStyle = f; g.fillRect(0, 0, 100, 100); g.strokeStyle = TINTA; g.lineWidth = 1.7; g.lineJoin = g.lineCap = 'round'; DIBUJO[b.dataset.dibujo](g); b.style.setProperty('--arte', 'url(' + c.toDataURL() + ')'); }

  // ---- Poner al día una hoja.
  const FOCO = { c2b2f55583752604cd8dd160: '34% 20%', '31afd81e5875ca3a199753a1': '22% 26%', '31c019a0e8464ab78c478f0f': '46% 22%', feed43465c17184dcb65021a: '58% 24%' };
  const foco = (src) => FOCO[/([0-9a-f]{24})/.exec(src || '')?.[1]] || '50% 20%';
  const pon = (e, k, v) => { if (e.style.getPropertyValue(k) !== v) e.style.setProperty(k, v); };
  function vestir() {
    const fuera = new Map(); for (const a of direccion.estado?.actors || []) if (a.source?.id && !a.defeated) fuera.set(a.source.id, (fuera.get(a.source.id) || 0) + 1);
    const cat = masterKit.catalogo?.() || [];
    for (const b of $('md-catalog').querySelectorAll('.md-index-entry')) {
      const m = cat.find((c) => c.id === b.dataset.mdEntry), n = fuera.get(b.dataset.mdEntry) || 0; if (!m) continue;
      if (b.dataset.mdSource !== m.id) b.dataset.mdSource = m.id;
      pon(b, '--arte', 'url("' + m.arte + '")'); pon(b, '--foco', foco(m.arte));
      // La lámina se corre lo justo para que el rostro no caiga en el fundido del margen.
      if (b.getAttribute('aria-pressed') === 'true') pon($('md-plate-art'), '--lado', Math.round(clamp(0.46 - parseFloat(foco(m.arte)) / 100, 0, 0.24) * $('md-plate-art').offsetWidth) + 'px'); apunte(m.arte, (u) => pon(b, '--apunte', u));
      let s = b.querySelector('small'); if (!s) b.append((s = el('small'))); const txt = n ? (n > 1 ? n + ' en la mesa' : 'en la mesa') : ''; if (s.textContent !== txt) s.textContent = txt; b.toggleAttribute('data-fuera', n > 0);
    }
    for (const b of $('md-roster').querySelectorAll('button')) { const src = b.querySelector('img')?.src; if (!src) continue; const a = direccion.estado?.actors.find((q) => q.id === b.dataset.mdActor); pon(b, '--arte', 'url("' + src + '")'); pon(b, '--foco', foco(src)); apunte(src, (u) => pon(b, '--apunte', u)); b.toggleAttribute('data-fuera', !!a?.defeated || a?.hp === 0); b.toggleAttribute('data-turno', b.dataset.mdActor === direccion.estado?.active); if (b.getAttribute('aria-pressed') === 'true') { pon(retrato, '--arte', 'url("' + src + '")'); pon(retrato, '--foco', foco(src)); } }
    const e = direccion.estado?.scene; if (e) { if (nombreMapa.textContent !== e.name) nombreMapa.textContent = e.name; const q = e.cols + ' × ' + e.rows + ' losas'; if (medida.textContent !== q) medida.textContent = q; }
    // El nombre encoge lo justo para caber en su hoja, sea cual sea.
    for (const h of [$('md-species'), nombreMapa, $('md-actor-name')]) { const clave = h.textContent + papel.clientWidth; if (h.dataset.medido === clave || !h.offsetWidth) continue; h.dataset.medido = clave; let c = 33; const tope = h === $('md-actor-name') ? 176 : 230; const mide = () => { const r = document.createRange(); r.selectNodeContents(h); return r.getBoundingClientRect().width / (papel.getBoundingClientRect().width / papel.clientWidth || 1); }; do pon(h, '--cuerpo', c + 'px'); while (mide() > tope && --c > 13); }
  }
  let medidaPiel = '', suelta = '', plano = '';
  function preparar(W, H, una) {
    if (medidaPiel === [W, H].join()) return;
    medidaPiel = [W, H].join();
    papel.style.setProperty('--piel', 'url(' + curtir(W, H, una) + ')');
    if (una) papel.style.setProperty('--piel-suelta', 'var(--piel)');
    kit.toggleAttribute('data-una', una);
  }
  // El pergamino se curte antes de abrir, con la mesa en reposo.
  const ocioso = globalThis.requestIdleCallback || ((f) => setTimeout(f, 1500));
  setTimeout(() => ocioso(() => {
    if (!direccion.esMaster || !libro.hidden) return;
    medir();
    libro.style.visibility = 'hidden'; libro.hidden = false;
    const W = papel.clientWidth, H = papel.clientHeight;
    libro.hidden = true; libro.style.visibility = '';
    if (W && H) preparar(W, H, W < 520);
    // Y las criaturas ya están en su sitio la primera vez que se abre.
    if (!masterKit.catalogo().length) masterKit.cargar().then(() => { vestir(); for (const { arte } of masterKit.catalogo()) new Image().src = arte; });
  }), 2500);
  const FRUTOS = { 'md-bestiario': () => [...$('md-catalog').querySelectorAll('.md-index-entry')], 'md-escena': () => [...frutos.children], 'md-ronda': () => [...$('md-roster').children] };
  const suelo = (l) => 70 + 118 * Math.ceil(l.length / 4);
  function medir() { const w = innerWidth, h = innerHeight, k = w <= 620 ? 1 : h < 620 ? clamp((h - 108) / 508, 0.55, 1) : clamp(Math.min(w / 1280, h / 800), 1, 1.5); pon(kit, '--agranda', k.toFixed(3)); }
  function pintar() {
    if (kit.dataset.open !== 'true') return;
    medir();
    if (libro.getAnimations().some((a) => a.playState === 'running')) { setTimeout(pedir, 50); return; }
    const W = papel.clientWidth, H = papel.clientHeight, una = movil(); if (!W || !H) return;
    vestir();
    preparar(W, H, una);
    if (!una && !$('md-mesa').hidden && suelta !== medidaPiel) { suelta = medidaPiel; papel.style.setProperty('--piel-suelta', 'url(' + curtir(W, H, true) + ')'); }
    const e = direccion.estado, clavePlano = JSON.stringify([e?.scene, e?.utiles?.areas, e?.actors?.map((a) => [a.id, a.x, a.y, a.defeated]), W, H]);
    if (!escena.hidden && clavePlano !== plano) { plano = clavePlano; levantar(); }
    for (const h of hojas) {
      if (h.s.hidden) continue;
      const lista = (FRUTOS[h.id]?.() || []).slice(0, 8); pon(h.s, '--suelo', suelo(lista) + 'px');
      const vivo = lista.find((b) => b.getAttribute('aria-pressed') === 'true'), tit = { 'md-bestiario': $('md-species'), 'md-escena': nombreMapa, 'md-ronda': $('md-actor-name') }[h.id];
      const base = papel.getBoundingClientRect(), t = tit?.getBoundingClientRect(), k = base.width / W || 1, firma = [W, H, una, lista.length, lista.indexOf(vivo), t && Math.round(t.top - base.top), tit?.textContent.length].join(); if (firma === h.firma) continue; h.firma = firma;
      const s = Math.min(3, Math.max(2, devicePixelRatio)), m = el('canvas'); h.tinta.width = m.width = W * s; h.tinta.height = m.height = H * s; T = h.tinta.getContext('2d'); O = m.getContext('2d'); for (const q of [T, O]) { q.scale(s, s); q.lineCap = q.lineJoin = 'round'; } T.strokeStyle = TINTA; O.fillStyle = O.strokeStyle = '#000';
      if (tit) { const vx = (t.left - base.left) / k, vy = (t.top - base.top) / k; orla(una ? W * 1.9 : W, H, vx, vy, 62, una ? 44 : undefined, una); }
      if (lista.length) { if (una) guirnaldas({ x: 14, y: H - suelo(lista), w: W - 28, h: suelo(lista) - 70 }, lista, vivo); else parra({ x: W / 2, y: 50, w: W / 2, h: H - 50 - 66 }, lista, vivo); }
      const u = 'url(' + m.toDataURL() + ')'; h.oro.style.webkitMaskImage = h.oro.style.maskImage = u;
    }
  }
  for (const [k, c] of [['--versal-azul', ['#34598a', '#1c3357']], ['--versal-verde', ['#3f7063', '#1b3a33']], ['--versal-roja', ['#9a3a2a', '#571a13']]]) papel.style.setProperty(k, versal(c));
  // El oro se enciende por donde pasa la mano, como al inclinar la hoja.
  papel.addEventListener('pointermove', (e) => { const r = papel.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; for (const [k, v] of [['--lx', x * 100 + '%'], ['--ly', y * 100 + '%'], ['--ox', -x * 120 + 'px'], ['--oy', -y * 70 + 'px'], ['--px', (0.5 - x) * 9 + 'px'], ['--py', (0.5 - y) * 6 + 'px']]) papel.style.setProperty(k, v); });
  let pedido = 0;
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; pintar(); }); };
  new MutationObserver((l) => { if (l.some((m) => !m.target.closest?.('.cod-tinta,.cod-oro'))) pedir(); }).observe(kit, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'data-open', 'aria-pressed', 'open'] });
  new ResizeObserver(pedir).observe(papel);
  document.fonts.ready.then(pedir);
  let visto = null; setInterval(() => { if (kit.dataset.open === 'true' && visto !== direccion.estado) { visto = direccion.estado; pedir(); } }, 400);
  return { pintar };
})();
