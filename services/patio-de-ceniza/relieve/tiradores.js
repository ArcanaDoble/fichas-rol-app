// Cuatro pasadores de agrimensor. El largo en losas pertenece al mapa.
// Solo el tamaño de las asas táctiles se expresa en píxeles de pantalla.
const pasadoresDeZona = (() => {
  let grips = [],
    drag = null,
    proposal = null,
    waiting = false;
  const corners = [
    [-1, -1, 'noroeste'],
    [1, -1, 'noreste'],
    [1, 1, 'sureste'],
    [-1, 1, 'suroeste'],
  ];
  const frame = (zone) => {
    const x = zone.cells.map((c) => c[0]),
      y = zone.cells.map((c) => c[1]);
    return [
      Math.min(...x),
      Math.min(...y),
      Math.max(...x) + 1,
      Math.max(...y) + 1,
    ];
  };
  const measure = (r) => r[2] - r[0] + ' × ' + (r[3] - r[1]);
  // Rectángulos y óvalos se reconstruyen en la nueva escala. En un
  // dibujo a mano no se rellena la caja ni se pierden trazos finos.
  function reshape(zone, r) {
    const [left, top, right, bottom] = frame(zone),
      [x, y, m, n] = r;
    const w = right - left,
      h = bottom - top,
      W = m - x,
      H = n - y;
    if (w === W && h === H) return zone.cells;
    const from = new Set(zone.cells.map(([a, b]) => a - left + (b - top) * w));
    const result = new Map();
    const inside = (a, b, u, v) =>
      ((2 * a + 1 - u) / u) ** 2 + ((2 * b + 1 - v) / v) ** 2 <= 1;
    let oval = from.size !== w * h;
    for (let b = 0; b < h && oval; b++)
      for (let a = 0; a < w; a++)
        if (inside(a, b, w, h) !== from.has(a + b * w)) {
          oval = false;
          break;
        }
    const at = (i, u, v) => Math.min(v - 1, Math.floor(((i + 0.5) * v) / u));
    for (let b = 0; b < H; b++)
      for (let a = 0; a < W; a++) {
        if (oval ? inside(a, b, W, H) : from.has(at(a, W, w) + at(b, H, h) * w))
          result.set(a + b * W, [x + a, y + b]);
      }
    if (!oval && (W < w || H < h)) {
      for (const [a, b] of zone.cells) {
        const i = at(a - left, w, W),
          j = at(b - top, h, H);
        result.set(i + j * W, [x + i, y + j]);
      }
    }
    return [...result.values()];
  }
  function size(start, pin, dx, dy) {
    const r = [...start];
    if (pin.sx > 0) r[2] = clamp(r[2] + dx, r[0] + 1, columns);
    else r[0] = clamp(r[0] + dx, 0, r[2] - 1);
    if (pin.sy > 0) r[3] = clamp(r[3] + dy, r[1] + 1, rows);
    else r[1] = clamp(r[1] + dy, 0, r[3] - 1);
    return r;
  }
  function aim(e, z) {
    const hit = camaraLibre.puntoEnMano(e.clientX, e.clientY, z)?.p;
    if (!hit || !Number.isFinite(hit.x + hit.y)) return;
    return view.portrait ? { x: columns - hit.y, y: rows - hit.x } : hit;
  }
  function active() {
    if (
      !camaraLibre.volumen ||
      !muestrario.showing ||
      !direccion.esMaster ||
      direccion.herramienta() ||
      miradaDeMesa.vista ||
      masterKit.isOpen() ||
      $('scene').inert
    )
      return null;
    return marcasMesa.focus();
  }
  function dirty() {
    visualDirty = true;
  }
  function stop() {
    const a = drag;
    drag = null;
    if (a?.pin.button.hasPointerCapture(a.id))
      a.pin.button.releasePointerCapture(a.id);
    if (!waiting) proposal = null;
    dirty();
  }
  function begin(e, pin) {
    if (e.button !== 0 || !e.isPrimary || drag || waiting || !pin.point) return;
    const zone = active(),
      o = aim(e, pin.point.z);
    if (!zone || !o) return;
    e.preventDefault();
    e.stopPropagation();
    pin.button.focus({ preventScroll: true });
    pin.button.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      pin,
      z: pin.point.z,
      zone,
      start: frame(zone),
      o,
      sig: '',
    };
    dirty();
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const p = aim(e, drag.z);
    if (!p || active()?.id !== drag.zone.id) {
      stop();
      return;
    }
    const { o, start, pin, zone } = drag;
    const target = size(
      start,
      pin,
      Math.round(p.x - o.x),
      Math.round(p.y - o.y)
    );
    const sig = measure(target);
    if (sig !== drag.sig) {
      drag.sig = sig;
      proposal =
        sig === measure(start)
          ? null
          : { id: zone.id, cells: reshape(zone, target) };
      dirty();
    }
  }
  async function commit(change) {
    if (waiting || !change || !active() || active().id !== change.id) return;
    waiting = true;
    proposal = change;
    dirty();
    try {
      await direccion.mandar('util.area', change);
    } finally {
      waiting = false;
      proposal = null;
      dirty();
    }
  }
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    move(e);
    const change = proposal;
    stop();
    if (change) commit(change);
  }
  function key(e, pin) {
    if (e.key === 'Escape' && drag) {
      e.preventDefault();
      stop();
      return;
    }
    const step = {
      ArrowUp: [0, -1],
      ArrowRight: [1, 0],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
    }[e.key];
    if (!step || drag || waiting) return;
    const zone = active();
    if (!zone) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    let [x, y] = step;
    const basis = camaraLibre.eje || { x: 1, y: 0 };
    const a = x * basis.x - y * basis.y,
      b = y * basis.x + x * basis.y;
    [x, y] = Math.abs(a) >= Math.abs(b) ? [Math.sign(a), 0] : [0, Math.sign(b)];
    if (view.portrait) [x, y] = [-y, -x];
    const start = frame(zone),
      target = size(start, pin, x, y);
    if (measure(target) !== measure(start))
      commit({ id: zone.id, cells: reshape(zone, target) });
  }
  function mount() {
    if (grips.length) return;
    grips = corners.map(([sx, sy, name]) => {
      const button = document.createElement('button');
      const pin = { sx, sy, button, point: null };
      button.type = 'button';
      button.hidden = true;
      button.dataset.esquina = name;
      button.className = 'pasador-de-zona';
      button.dataset.masterUi = '';
      button.setAttribute('aria-label', 'Ajustar esquina ' + name);
      button.title = 'Arrastra para cambiar el tamaño o usa las flechas';
      button.addEventListener('keydown', (e) => key(e, pin));
      button.addEventListener('pointerdown', (e) => begin(e, pin));
      button.addEventListener('pointermove', move);
      button.addEventListener('pointerup', release);
      for (const type of ['lostpointercapture', 'pointercancel'])
        button.addEventListener(type, (e) => {
          if (e.pointerId === drag?.id) stop();
        });
      $('scene').append(button);
      return pin;
    });
    window.addEventListener('blur', () => {
      if (drag) stop();
    });
    window.addEventListener(
      'keydown',
      (e) => {
        if (!drag || e.key !== 'Escape') return;
        e.stopImmediatePropagation();
        e.preventDefault();
        stop();
      },
      true
    );
  }
  function head(poly, hot) {
    const { lathe } = farolDeMesa;
    // Un husillo de plata vieja, aro de esmalte y dos flechas repujadas.
    lathe(
      poly,
      [
        [0, 0],
        [0.57, 0.01],
        [0.85, 0.33, 4],
        [1, 0.43, 19],
        [1, 0.56, 4],
        [0.924, 0.68, 19],
        [0.801, 0.71, 19],
        [0.762, 0.63, 4],
        [0, 0.63, hot ? 44 : 42],
      ],
      4,
      28
    );
    for (const dir of [-1, 1]) {
      const arm = dir * 0.56;
      const shape = [
        vec(arm - dir * 0.24, -0.26, 0.68),
        vec(arm, 0, 0.68),
        vec(arm - dir * 0.24, 0.26, 0.68),
      ];
      volumen.tube(poly, shape, 0.071, 43, 6);
    }
    volumen.tube(poly, [vec(-0.48, 0, 0.68), vec(0.48, 0, 0.68)], 0.053, 43, 5);
  }
  function build(t) {
    const zone = active();
    if (drag && drag.zone.id !== zone?.id) stop();
    if (zone && !grips.length) mount();
    for (const g of grips) g.point = null;
    if (!zone || !zone.cells.length) return;
    const z =
      marcasMesa.grab() ||
      (proposal?.id === zone.id && proposal.cells ? proposal : zone);
    const r = frame(z);
    const skin = t.skin(deskWalnut, () => deskWalnut);
    for (const pin of grips) {
      const dx = pin.sx,
        dy = pin.sy;
      const x = r[dx > 0 ? 2 : 0],
        y = r[dy > 0 ? 3 : 1];
      const p = volumen.mesa({ x: x - 0.5, y: y - 0.5 });
      const start = volumen.mesa({
        x: x - 0.5 - dx * 0.09,
        y: y - 0.5 - dy * 0.09,
      });
      p.z = Math.max(0.022, relieveLosas.at(start, 0.03) + 0.022);
      const hot =
        drag?.pin === pin || pin.button.matches(':hover,:focus-visible');
      const model = t.mesh('agrimensor/esquina/' + hot, (poly) =>
        head(poly, hot)
      );
      const yaw = Math.atan2(p.y - start.y, p.x - start.x);
      pin.point = p;
      pin.measure = measure(r);
      t.add(model, skin, p, undefined, {
        brass: true,
        noShadow: true,
        rotulo: (c) => {
          const k = clamp((hot ? 12 : 10) / c.k, 0.033, 0.195);
          return { point: p, basis: volumen.spin(yaw, k) };
        },
      });
    }
  }
  function position(project) {
    if (!grips.length) return;
    const show = !!active(),
      coarse = matchMedia('(pointer:coarse)').matches;
    for (const g of grips) {
      const b = g.button,
        p = g.point && show && project(g.point);
      b.hidden =
        (!p ||
          p.x < 3 ||
          p.x > view.w - 3 ||
          p.y < 3 ||
          p.y > view.height - 3) &&
        drag?.pin !== g;
      if (b.hidden || !p) continue;
      b.setAttribute('aria-description', g.measure + ' losas');
      const length = clamp(p.k * 0.46, 24, coarse ? 43 : 32);
      const dir = project(
        volumen.mesa({
          x: (g.sx < 0 ? 1 : 0) - 0.5,
          y: (g.sy < 0 ? 1 : 0) - 0.5,
        })
      );
      const other = project(
        volumen.mesa({
          x: (g.sx < 0 ? 0 : 1) - 0.5,
          y: (g.sy < 0 ? 0 : 1) - 0.5,
        })
      );
      const cursor =
        (dir.x - other.x) * (dir.y - other.y) > 0
          ? 'nwse-resize'
          : 'nesw-resize';
      b.style.cssText =
        'left:' +
        p.x +
        'px;top:' +
        (p.y - 3) +
        'px;width:' +
        length +
        'px;height:' +
        length +
        'px;cursor:' +
        cursor;
    }
  }
  return {
    build,
    position,
    stop,
    get draft() {
      return proposal;
    },
    get resizing() {
      return !!drag;
    },
    get measure() {
      return drag?.sig;
    },
    get waiting() {
      return waiting;
    },
  };
})();
