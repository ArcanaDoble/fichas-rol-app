// El planetario de mano es local al puesto. Cambia la luz que recibe la madera,
// nunca la niebla, el turno ni la información que ha enviado el director.
const farolDeMesa = (() => {
  const { tube, orb, spin, hardware } = volumen;
  const labels = ['Día', 'Ocaso', 'Luna'];
  const storeKey = 'velada.luz.1';
  let index = 0,
    source = [0, 0],
    from = 0,
    dial = 0,
    initial = 0,
    target = 0;
  let home = null,
    changing = false,
    frame = null;
  try {
    index = Math.max(0, labels.indexOf(localStorage.getItem(storeKey)));
  } catch {}
  const setting = () => [Number(index === 1), Number(index === 2)];
  source = setting();
  dial = initial = target = (index * tau) / 3;
  const control = document.createElement('button');
  control.type = 'button';
  control.id = 'luz-local';
  control.setAttribute('aria-keyshortcuts', 'J');
  const contact = document.createElement('button');
  contact.id = 'farol-contacto';
  contact.type = 'button';
  contact.hidden = true;
  contact.dataset.masterUi = '';
  $('scene').append(contact);
  const visor = $('visor-mapa');
  visor.querySelector('.visor-controles').append(control);
  function refresh() {
    control.textContent = 'Luz · ' + labels[index];
    const label =
      'Farol · ' +
      labels[index] +
      '. Cambiar a ' +
      labels[(index + 1) % 3] +
      ' (J)';
    for (const node of [control, contact]) {
      node.title = label;
      node.setAttribute('aria-label', label);
    }
  }
  refresh();
  function sample() {
    const t =
      changing && !reduced.matches
        ? clamp((performance.now() - from) / 620, 0, 1)
        : 1;
    const dest = setting();
    const [sunset, moon] = dest.map((a, i) => mix(source[i], a, ease(t)));
    dial = mix(initial, target, ease(clamp(t * 1.35, 0, 1)));
    if (t >= 1) changing = false;
    return { sunset, moon };
  }
  function turn() {
    if (!camaraLibre.volumen) return;
    const { sunset, moon } = sample();
    source = [sunset, moon];
    initial = dial;
    index = (index + 1) % 3;
    target += tau / 3;
    from = performance.now();
    changing = true;
    visualDirty = true;
    refresh();
    announce('Luz de la mesa · ' + labels[index]);
    try {
      localStorage.setItem(storeKey, labels[index]);
    } catch {}
  }
  contact.addEventListener('click', turn);
  control.addEventListener('click', turn);
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        e.code !== 'KeyJ' ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        !camaraLibre.volumen ||
        globalThis.velasDeMesa ||
        $('scene').inert ||
        e.target?.closest?.('input,textarea,select,[contenteditable=true]') ||
        document.querySelector('dialog[open]')
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (document.activeElement === contact) contact.blur();
      turn();
    },
    true
  );

  function locate(shape) {
    const r = shape.tapa,
      s = clamp(Math.max(view.rows, view.cols) / 7, 0.94, 1.9);
    const x = -Math.min(1.34 * s, -r.x * 0.53);
    const available = view.left / view.tile;
    const fits = (p, k, foot = false) => {
      const w = 0.54 * k,
        margin = 0.14 * k;
      if (
        p.x - w < r.x + 0.21 ||
        p.x + w > r.x + r.w - 0.21 ||
        p.y - w < r.y + 0.24 ||
        p.y + w > r.y + r.h - 0.24
      )
        return false;
      if (!camaraLibre.activa) {
        const c = volumen.screen(vec(p.x, p.y, p.z + 0.47 * k));
        const radius = 0.56 * k * view.tile;
        if (
          c.x < radius + 5 ||
          c.x > view.w - radius - 5 ||
          c.y < radius + 48 ||
          c.y > view.height - radius - (foot ? 4 : 56)
        )
          return false;
      }
      for (const b of [
        shape.ficha,
        shape.cajon,
        shape.estuche,
        shape.libro,
        { x: -0.32, y: -0.54, w: view.cols + 0.64, h: view.rows + 0.92 },
      ]) {
        if (!b) continue;
        if (
          p.x + w + margin > b.x &&
          p.x - w - margin < b.x + b.w &&
          p.y + w + margin > b.y &&
          p.y - w - margin < b.y + b.h
        )
          return false;
      }
      return true;
    };
    if (view.w <= 900 || view.height <= 535) {
      const k = 42 / view.tile;
      const p = volumen.pos(
        view.w - 32,
        view.height - 30,
        r.z + 0.002 + 0.47 * k
      );
      p.z = r.z + 0.002;
      if (fits(p, k, true)) return { p, k };
    }
    for (const k of [s, s * 0.75, s * 0.585]) {
      const left = -Math.min(1.35 * s, (available + 0.27) * 0.5);
      const slots = [
        [x, view.rows + 1.6 * s],
        [left, view.rows + 1.6 * s],
        [left, view.rows * 0.84],
        [x, view.rows * 0.66],
        [x, view.rows * 0.25],
        [view.cols * 0.18, r.y * 0.54],
        [r.x + 1.25 * k, r.y + 1.28 * k],
        [r.x + r.w - 1.25 * k, r.y + 1.28 * k],
      ];
      for (const [a, b] of slots) {
        const p = vec(a, b, r.z + 0.002);
        if (fits(p, k)) return { p, k };
      }
    }
    return null;
  }
  const center = (r, a, z) => vec(r * Math.cos(a), r * Math.sin(a), z);
  // Torno de revolución con normales continuas en torno al eje y aristas
  // netas entre los filetes del pie de latón.
  function lathe(poly, profile, kind, n = 48) {
    if (poly.lean) n = Math.min(24, n);
    for (let i = 1; i < profile.length; i++) {
      const [r0, h0] = profile[i - 1],
        [r1, h1] = profile[i];
      const v = unit(vec(h1 - h0, 0, r0 - r1)),
        normal = (a) => center(v.x, a, v.z);
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          b = (tau * (j + 1)) / n;
        poly(
          [
            center(r0, a, h0),
            center(r0, b, h0),
            center(r1, b, h1),
            center(r1, a, h1),
          ],
          [normal(a), normal(b), normal(b), normal(a)],
          null,
          profile[i][2] ?? kind
        );
      }
    }
  }
  function foot(poly) {
    lathe(
      poly,
      [
        [0, 0.003],
        [0.396, 0.003],
        [0.411, 0.022],
        [0.412, 0.041],
        [0.393, 0.061],
        [0.39, 0.075, 4],
        [0.373, 0.088],
        [0.36, 0.1],
        [0.304, 0.106, 40],
        [0.289, 0.115],
        [0.276, 0.13],
        [0.261, 0.135, 4],
        [0.255, 0.14],
        [0.195, 0.17, 40],
        [0.185, 0.184],
        [0.161, 0.184],
        [0.155, 0.204],
        [0.125, 0.211, 4],
        [0.09, 0.238],
        [0.092, 0.27],
        [0.12, 0.28],
        [0.121, 0.301],
        [0.063, 0.31],
        [0, 0.31],
      ],
      19,
      64
    );
    for (let i = 0; i < 60; i++) {
      const a = (i * tau) / 60,
        b = i % 5 === 0;
      const path = [
        center(b ? 0.311 : 0.336, a, b ? 0.107 : 0.104),
        center(0.356, a, 0.103),
      ];
      tube(poly, path, b ? 0.007 : 0.0038, 19, 5);
    }
    for (const s of [-1, 1]) {
      const p = vec(0.352 * s, 0, 0.609);
      const ride = Array.from({ length: 25 }, (_, j) => {
        const a = (j / 24) * Math.PI * 0.49;
        return vec(0.358 * s * Math.sin(a), 0, 0.602 - 0.342 * Math.cos(a));
      });
      tube(
        poly,
        ride,
        (i) => 0.019 + 0.013 * Math.cos((i / 24) * Math.PI * 2) ** 4,
        19,
        10
      );
      tube(
        poly,
        [vec(0.272 * s, 0, 0.609), vec(0.42 * s, 0, 0.609)],
        0.03,
        4,
        10
      );
      orb(poly, p, 0.064, 19);
      orb(poly, vec(0.42 * s, 0, 0.609), 0.032, 19);
    }
  }
  function halo(poly) {
    // Banda de latón inclinada, perforada para dejar ver el astro entre sus nervios.
    const point = (a, r = 0.321) =>
      vec(
        r * Math.cos(a),
        r * Math.sin(a) * 0.286,
        0.609 + r * Math.sin(a) * 0.958
      );
    const path = (r) =>
      Array.from({ length: 81 }, (_, i) => point((i * tau) / 80, r));
    tube(poly, path(0.304), 0.0095, 19, 8);
    tube(poly, path(0.329), 0.0075, 19, 8);
    for (let i = 0; i < 48; i++) {
      const a = (i * tau) / 48;
      tube(
        poly,
        [point(a, 0.304), point(a, 0.329)],
        i % 4 ? 0.004 : 0.008,
        19,
        5
      );
    }
    for (const d of [1, -1]) {
      const a = point((d * Math.PI) / 2);
      orb(poly, a, 0.031, 19);
    }
  }
  function astrolabe(poly) {
    const R = 0.272;
    for (let i = 0; i < 3; i++) {
      const phi = (i * tau) / 3;
      const loop = Array.from({ length: 41 }, (_, j) => {
        const a = (j * Math.PI) / 40;
        return center(R * Math.sin(a), phi, 0.609 + R * Math.cos(a));
      });
      tube(poly, loop, 0.0082, 19, 7);
    }
    for (const angle of [1.437, 2.46]) {
      const a = 0.609 + R * Math.cos(angle);
      const ring = Array.from({ length: 65 }, (_, j) =>
        center(R * Math.sin(angle), (j * tau) / 64, a)
      );
      tube(poly, ring, 0.0065, 19, 7);
    }
    for (const d of [-1, 1]) orb(poly, vec(0, 0, 0.609 + d * R), 0.026, 19);
  }
  function core(poly) {
    const R = 0.263;
    const parallels = poly.lean ? 14 : 32,
      meridians = poly.lean ? 24 : 56;
    const star = (i, j) => {
      const a = (j * tau) / meridians,
        b = (Math.PI * i) / parallels;
      const n = center(Math.sin(b), a, Math.cos(b));
      return { p: n.scale(R).vadd(vec(0, 0, 0.609)), n };
    };
    for (let i = 0; i < parallels; i++)
      for (let j = 0; j < meridians; j++) {
        const v = [
          star(i, j),
          star(i + 1, j),
          star(i + 1, j + 1),
          star(i, j + 1),
        ];
        poly(
          v.map((a) => a.p),
          v.map((a) => a.n),
          null,
          39
        );
      }
  }
  let lighting = null;
  function build(t, shape, hit) {
    lighting = sample();
    // La luz no cambia aunque la bandeja de dados tape el farol en el móvil.
    home = globalThis.lunaDeDados?.tapa?.() ? null : locate(shape);
    if (!home) return;
    const { p, k } = home;
    const fixed = spin(-0.17, k),
      moving = spin(dial + 0.52, k);
    hardware(t, 'farol-pie', p, foot, { basis: fixed });
    hardware(t, 'farol-meridiano', p, halo, { basis: fixed });
    hardware(t, 'farol-verjas', p, astrolabe, { basis: moving });
    hardware(t, 'farol-nucleo', p, core, { basis: moving });
    hit({
      type: 'farol',
      point: vec(p.x, p.y, p.z + 0.49 * k),
      radius: k * 0.479,
    });
  }
  function position(project) {
    frame = null;
    if (home) {
      const { p, k } = home,
        a = project(vec(p.x, p.y, p.z + 0.47 * k));
      frame = { x: a.x, y: a.y, r: a.k * k * 0.49 };
    }
    const hide =
      !frame ||
      camaraLibre.activa ||
      frame.r < 12 ||
      frame.x < 16 ||
      frame.y < 32 ||
      frame.x > view.w - 16 ||
      frame.y > view.height - 18;
    contact.hidden = hide;
    if (!hide) {
      const d = Math.max(44, frame.r * 2.15);
      contact.style.cssText =
        'left:' +
        frame.x +
        'px;top:' +
        frame.y +
        'px;width:' +
        d +
        'px;height:' +
        d +
        'px';
    }
  }
  return {
    build,
    position,
    turn,
    locate,
    lathe,
    get lighting() {
      return lighting;
    },
    get moving() {
      return changing;
    },
    get home() {
      return home;
    },
    summary: () => ({ luz: labels[index], cambiando: changing, screen: frame }),
  };
})();
