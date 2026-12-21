// Estuche de agrimensor. Las teclas y los contactos del canto arman la misma
// intención que el libro. Ningún extremo del cordel se envía a la sala.
const instrumentosDeCanto = (() => {
  const { mesa, pos, spin, hardware, panel, tube, orb } = volumen;
  const { lathe } = farolDeMesa;
  const tools = [
    {
      op: 'measure',
      name: 'Medir',
      key: 'T',
      label: 'Elige dos losetas',
    },
    {
      op: 'ping',
      name: 'Señalar',
      key: 'P',
      label: 'Señala una losa',
    },
  ];
  // El tirador de Zonas sigue abriendo el formulario del máster. En un
  // larguero ancho hace pareja con la brújula. El cordel sigue centrado.
  const drawer = { op: 'zones', name: 'Zonas', place: null };
  // Reservar el espacio de los mandos al cambiar el formato, sin medir el
  // documento en cada paso de cámara.
  const nav = document.querySelector('.mast nav'),
    folio = $('folio-mesa'),
    brand = document.querySelector('.mast .brand'),
    spine = $('md-spine');
  let rail = 300;
  if (nav && folio)
    new ResizeObserver(([entry]) => {
      const width = Math.ceil(
        entry.borderBoxSize?.[0]?.inlineSize || entry.contentRect.width
      );
      if (width > 0 && rail !== width) {
        rail = width;
        folio.style.setProperty('--sitio-mandos', width + 'px');
        visualDirty = true;
      }
    }).observe(nav);
  function clearHeader(q, w, h) {
    const wide = !!q && !camaraLibre.activa && view.w >= 912;
    const cross =
      wide &&
      q.y - h * 0.58 < 43 &&
      q.y + h * 0.66 > 0 &&
      q.x - w * 0.64 < 344 &&
      q.x + w * 0.66 > 0;
    const next = cross ? Math.ceil(q.x + w * 0.66 + 16) : 0;
    brand?.toggleAttribute('data-al-paso', cross);
    if (brand && cross) {
      brand.style.setProperty('--claro-turno', next + 'px');
      brand.toggleAttribute('data-sin-claro', next + 180 > view.w - rail - 132);
    }
    spine?.toggleAttribute(
      'data-entre-cantos',
      wide &&
        q.x - w * 0.67 < 55 &&
        q.x + w * 0.67 > 0 &&
        q.y + h * 0.56 > 110 &&
        q.y - h * 0.59 < 235
    );
  }
  function setContact(a, button, bounds) {
    if (a.bounds === bounds) return;
    a.bounds = bounds;
    if (bounds) button.style.cssText = bounds;
    else button.removeAttribute('style');
  }
  // En las pantallas cortas, el listón del duelo y los tiradores del
  // máster pueden ocupar la misma fila. Conservar Zonas y Mapa en la
  // madera. Los tres accesos ceden el sitio sin alejar la ficha.
  let filaBran = 0;
  function despejarListon(q, w, h) {
    const root = document.documentElement;
    let fila = 0;
    if (
      q && view.w <= 425 && view.height > 535 && !camaraLibre.activa &&
      root.hasAttribute('data-duelo-bran') && root.hasAttribute('data-bran-cerca') &&
      !root.hasAttribute('data-guia-bran')
    ) {
      const radio = Math.max(22, h * 0.42);
      if (q.x - w / 2 < 78 && q.y - radio < 90 && q.y + radio > 40)
        fila = Math.ceil(q.y + radio + 4);
    }
    if (fila === filaBran) return;
    filaBran = fila;
    root.toggleAttribute('data-bran-liston', !!fila);
    if (fila) root.style.setProperty('--fin-liston', fila + 'px');
    else root.style.removeProperty('--fin-liston');
  }
  let measure = null,
    signal = null,
    desired = null;
  const using = () => tools.find((a) => a.op === direccion.instrumento());
  const atTable = () =>
    camaraLibre.volumen &&
    direccion.estado &&
    (direccion.esMaster || direccion.estado.scene?.published) &&
    !$('scene').inert &&
    !document.querySelector('dialog[open]') &&
    !masterKit.isOpen();
  const canPlay = () =>
    atTable() &&
    $('regla-pliego').hidden &&
    !reglaDeCanto.preview;
  const available = (a) => a.op === 'measure' || direccion.esMaster;
  function actorCell() {
    const d = direccion.estado;
    const a = d.actors?.find(
      (a) => a.id === (direccion.esMaster ? d.active : d.seat)
    );
    return a
      ? { x: a.x, y: a.y }
      : { x: Math.floor(columns * 0.5), y: Math.floor(rows * 0.5) };
  }
  function focusBoard() {
    (camaraLibre.activa ? $('mesa-en-volumen') : canvas).focus({
      preventScroll: true,
    });
  }
  function returnTool() {
    if (camaraLibre.activa) camaraLibre.liberar();
    direccion.arm(null);
    focusBoard();
  }
  function toggle(a, keyboard) {
    if (
      !available(a) ||
      !canPlay() ||
      heldDie ||
      benchGrip ||
      peanasDirigidas.ocupada ||
      camaraLibre.manoOcupada
    )
      return;
    if (using() === a) {
      returnTool();
      return;
    }
    $('visor-mapa').open = false;
    direccion.arm({ op: a.op, fields: {}, label: a.label });
    if (keyboard) direccion.apuntar(actorCell());
    announce(a.label + '. Esc para guardar.');
    focusBoard();
  }
  for (const a of tools) {
    const button = document.createElement('button');
    button.id = 'canto-' + a.op;
    button.className = 'contacto-de-canto';
    button.hidden = true;
    button.type = 'button';
    button.dataset.masterUi = '';
    button.title =
      (a.op === 'measure' ? 'Medir entre losetas' : 'Señalar al grupo') +
      ' (' +
      a.key +
      ')';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-keyshortcuts', a.key);
    button.addEventListener('click', (e) => toggle(a, !e.detail));
    for (const ev of ['pointerenter', 'pointerleave', 'focus', 'blur']) {
      button.addEventListener(ev, () => {
        a.hover = button.matches(':focus-visible,:hover');
        visualDirty = true;
      });
    }
    $('scene').append(button);
    a.button = button;
  }
  function metric({ a, b }) {
    return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  }
  const reading = (n) => n + (n === 1 ? ' losa' : ' losas');
  const direction = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.shiftKey ||
        e.target.closest?.('input,textarea,select,[contenteditable=true]') ||
        !canPlay()
      )
        return;
      const tool = tools.find(
        (a) => a.key === e.key.toUpperCase() && available(a)
      );
      const active = using();
      if (tool) {
        if (direccion.herramienta() && !active) return;
        if (!e.repeat) toggle(tool, true);
      } else if (active && e.key === 'Escape') {
        returnTool();
      } else if (
        active &&
        !camaraLibre.manoOcupada &&
        (direction[e.key] ||
          ((e.key === 'Enter' || e.key === ' ') &&
            (e.target === canvas || e.target === $('mesa-en-volumen'))))
      ) {
        const { ruler, preview } = direccion.senales();
        let { x, y } = preview || ruler?.b || actorCell();
        if (direction[e.key]) {
          const [u, v] = direction[e.key];
          const { x: rx, y: ry } = camaraLibre.eje || { x: 1, y: 0 };
          const dx = u * rx - v * ry,
            dy = u * ry + v * rx;
          const axis = oriented(
            Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0,
            Math.abs(dx) < Math.abs(dy) ? Math.sign(dy) : 0
          );
          x = clamp(x + axis.x, 0, columns - 1);
          y = clamp(y + axis.y, 0, rows - 1);
          direccion.apuntar({ x, y });
          announce(
            String.fromCharCode(65 + x) +
              (y + 1) +
              (ruler ? ' · ' + reading(metric(ruler)) : '')
          );
        } else if (!e.repeat) direccion.apuntar({ x, y }, true);
      } else return;
      if (e.cancelable) e.preventDefault();
      e.stopImmediatePropagation();
    },
    true
  );

  function position(project, pick) {
    pasadoresDeZona.position(project);
    const handle = $('marks-open');
    if (handle && muestrario.installed) {
      const d = drawer.place;
      const q = d && (canteria?.controls ? atTable() : canPlay()) && project(d.center);
      const w = q && q.k * d.width,
        h = q && q.k * d.height;
      const occupant = q && camaraLibre.activa && pick(q);
      clearHeader(q, w, h);
      const docked =
        !!q &&
        w > 28 &&
        q.x + w * 0.49 > 34 &&
        q.x - w * 0.49 < view.w - 34 &&
        q.y + h * 0.42 > 31 &&
        q.y - h * 0.42 < view.height - 25 &&
        !(occupant && occupant.z > d.center.z + 0.003);
      handle.toggleAttribute('data-incrustado', docked);
      despejarListon(docked && q, w, h);
      setContact(
        drawer,
        handle,
        docked ? projectedContact(d, q, w, h, project) : null
      );
    }
    for (const a of tools) {
      const b = a.button,
        d = a.place;
      a.center = null;
      if (!d || !canPlay()) {
        b.hidden = true;
        continue;
      }
      const q = project(d.center);
      const w = d.width * q.k,
        h = d.height * q.k;
      // El botón sigue el herraje. En perspectiva se comprueba que la propia
      // mesa, una bandeja o una peana no hayan quedado delante del útil.
      const occupant = camaraLibre.activa && pick(q);
      const blocked = occupant && occupant.z > d.center.z + 0.003;
      a.center = q;
      b.hidden =
        !!blocked ||
        w < 15 ||
        q.x < 12 ||
        q.y < 16 ||
        q.x > view.w - 12 ||
        q.y > view.height - 14;
      if (!b.hidden) {
        setContact(a, b, projectedContact(d, q, w, h, project));
        b.setAttribute('aria-pressed', String(using() === a));
      }
    }
  }
  function projectedContact(d, q, w, h, project) {
    if (!camaraLibre.activa || w < h * 1.45) {
      const W = camaraLibre.activa
        ? Math.max(31, Math.min(w, h))
        : Math.max(44, w);
      const H = camaraLibre.activa ? W : Math.max(44, h * 0.84);
      return (
        'left:' +
        q.x +
        'px;top:' +
        q.y +
        'px;width:' +
        W +
        'px;height:' +
        H +
        'px'
      );
    }
    // Los extremos del rótulo también responden cuando se gira la mesa.
    const x = d.width * 0.495,
      y = Math.max(d.height * 0.51, 22 / q.k);
    const quad = [
      [-x, -y],
      [x, -y],
      [x, y],
      [-x, y],
    ].map(([u, v]) => project(vec(d.center.x + u, d.center.y + v, d.center.z)));
    const rx = Math.max(...quad.map((p) => Math.abs(p.x - q.x))),
      ry = Math.max(...quad.map((p) => Math.abs(p.y - q.y)));
    const polygon = quad
      .map((p) => p.x - q.x + rx + 'px ' + (p.y - q.y + ry) + 'px')
      .join(',');
    return (
      'left:' +
      q.x +
      'px;top:' +
      q.y +
      'px;width:' +
      rx * 2 +
      'px;height:' +
      ry * 2 +
      'px;clip-path:polygon(' +
      polygon +
      ')'
    );
  }
  const polar = (r, a, z) => vec(Math.cos(a) * r, Math.sin(a) * r, z);
  const orbit = (r, z, n = 48) =>
    Array.from({ length: n + 1 }, (_, i) => polar(r, (tau * i) / n, z));
  function socket(poly) {
    lathe(
      poly,
      [
        [0, 0],
        [0.175, 0],
        [0.187, 0.012],
        [0.187, 0.032],
        [0.174, 0.043],
        [0.158, 0.048],
        [0.151, 0.046, 4],
        [0.143, 0.053],
        [0.122, 0.053, 40],
        [0.111, 0.044],
        [0.108, 0.028, 4],
        [0, 0.028, 4],
      ],
      19,
      48
    );
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * tau;
      tube(
        poly,
        [polar(0.151, a, 0.048), polar(0.161, a, 0.047)],
        0.0038,
        4,
        4
      );
    }
  }
  function reel(poly) {
    lathe(
      poly,
      [
        [0, 0],
        [0.099, 0],
        [0.109, 0.011],
        [0.099, 0.02],
        [0.052, 0.02, 4],
        [0.052, 0.082],
        [0.103, 0.083, 4],
        [0.112, 0.089],
        [0.11, 0.102],
        [0.096, 0.11],
        [0.077, 0.109, 40],
        [0.065, 0.104, 4],
        [0, 0.104, 40],
      ],
      19,
      40
    );
    for (let i = 0; i < 5; i++)
      tube(
        poly,
        orbit(0.091, 0.027 + i * 0.012, 36),
        0.008,
        i === 2 ? 43 : 42,
        6
      );
    tube(poly, orbit(0.08, 0.109, 32), 0.0045, 19, 6);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      tube(
        poly,
        [polar(0.023, a, 0.109), polar(0.064, a, 0.109)],
        0.0045,
        19,
        5
      );
    }
    orb(poly, vec(0, 0, 0.112), 0.031, 19, 0.58);
    tube(poly, [vec(0, 0, 0.124), vec(0.101, 0, 0.128)], 0.011, 19, 8);
    tube(poly, [vec(0.092, 0, 0.128), vec(0.092, 0, 0.156)], 0.009, 4, 8);
    orb(poly, vec(0.092, 0, 0.156), 0.018, 19);
  }
  function well(poly) {
    lathe(
      poly,
      [
        [0, 0],
        [0.083, 0],
        [0.105, 0.028],
        [0.105, 0.059],
        [0.084, 0.08],
        [0.079, 0.089, 19],
        [0.059, 0.091, 19],
        [0.058, 0.113],
        [0.069, 0.123, 19],
        [0.067, 0.132, 19],
        [0.049, 0.135, 19],
        [0.04, 0.115, 4],
        [0, 0.115, 4],
      ],
      44,
      16
    );
    tube(poly, orbit(0.104, 0.048, 32), 0.005, 19, 6);
  }

  // Pluma de señal. El raquis tiene una sección cónica y cada barba une
  // su concavidad al lomo. Las muescas de ambos lados se tallan por separado.
  function quill(poly) {
    const spine = (u) =>
      vec(
        0.24 * u + 0.19 * u * u,
        0.015 * u - 0.089 * u * u,
        0.99 * u - 0.18 * u * u
      );
    const inner = (u, s) => spine(u).vadd(vec(-0.008 * s, 0, 0.005 * s));
    const steps = 34;
    for (const s of [-1, 1]) {
      const vane = (k, t) => {
        const u = 0.29 + 0.71 * k;
        const w =
          Math.pow(Math.max(0, Math.sin(k * Math.PI)), 0.65) *
          (s === 1 ? 0.108 : 0.134) *
          t;
        return spine(u).vadd(vec(s * w * 0.82, w * t * 0.63, s * -w * 0.53));
      };
      for (let j = 0; j < steps; j++) {
        const a = j / steps,
          b = (j + 1) / steps;
        const notch = (s > 0 ? [6, 18, 24] : [3, 12, 22, 28]).includes(j)
          ? 0.49
          : 1;
        const left = vane(a, notch),
          right = vane(b, 1);
        const first = inner(
          Math.max(0.275, 0.29 + 0.71 * a - 0.077 * (1 - a)),
          s
        );
        const last = inner(
          Math.max(0.28, 0.29 + 0.71 * b - 0.077 * (1 - b)),
          s
        );
        const verts = [first, last, right, left];
        const normal = unit(last.vsub(first).cross(left.vsub(first)));
        if (normal.y < 0) {
          normal.negate(normal);
          verts.reverse();
        }
        poly(verts, normal, null, j < 4 || j === steps - 1 ? 19 : 44);
        poly([...verts].reverse(), normal.negate(), null, 44);
        tube(poly, [left, right], 0.0032, 19, 4);
        if (j > 2 && j % 3 === 0) tube(poly, [first, left], 0.0023, 4, 4);
      }
    }
    const p = Array.from({ length: 15 }, (_, j) => spine(j / 14));
    tube(poly, p.slice(0, 5), 0.012, 19, 8);
    tube(poly, p.slice(4, 11), 0.0085, 43, 7);
    tube(poly, p.slice(10), 0.0041, 43, 6);
    for (const u of [0.11, 0.143, 0.174]) orb(poly, spine(u), 0.015, 19, 0.78);
  }
  function plaque(g, word, lit, counter = false) {
    const { width: w, height: h } = g.canvas;
    const c = counter
      ? ['#c99c62', '#fff2c6', '#f4e3b6', '#c79567']
      : lit
        ? ['#082b2b', '#19605a', '#17443f', '#11332e']
        : ['#12201c', '#23362f', '#172b26', '#151e1c'];
    const gradient = g.createLinearGradient(0, 0, 0, h);
    c.forEach((v, i) => gradient.addColorStop(i / 3, v));
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
    const ink = counter ? '#614127' : '#cfa862';
    for (const inset of [8, 13]) {
      const path = volumen.box(w - 2 * inset, h - 2 * inset, 14, inset, inset);
      g.beginPath();
      for (const p of path) g.lineTo(p.x, p.y);
      g.closePath();
      g.strokeStyle = ink;
      g.lineWidth = inset === 8 ? 3 : 1.2;
      g.stroke();
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font =
      (counter ? '800 51' : '700 49') + 'px "Cinzel de clase",Georgia,serif';
    g.fillStyle = counter ? '#ffffdd' : '#100e0c';
    const x = counter ? w * 0.5 : w * 0.646,
      m = counter ? w * 0.78 : w * 0.51;
    g.fillText(word, x, h * 0.54 + 3, m);
    g.fillStyle = counter ? '#281c15' : '#f6e3bc';
    g.fillText(word, x, h * 0.54, m);
    if (counter)
      for (const x of [25, w - 25]) {
        g.fillStyle = '#774322';
        g.beginPath();
        g.arc(x, h / 2, 5, 0, tau);
        g.fill();
        g.fillStyle = '#f0c67b';
        g.beginPath();
        g.arc(x - 1, h / 2 - 1, 2.7, 0, tau);
        g.fill();
      }
  }
  function zoneMount(t, k) {
    if (
      !muestrario.installed ||
      !direccion.esMaster ||
      view.w <= 900 ||
      view.height <= 535
    )
      return;
    const plate = brujulaDeMesa.rect();
    const length = 1.117;
    const s = Math.min(
      Math.max(k * 1.08, 92 / view.tile),
      plate.w / (1.42 * view.tile)
    );
    const gap = Math.max(0.54, tallerNogal.rim * 1.61);
    const x = gap + 0.128 * s;
    // Reservar el área de las dos bisagras, también con un mapa estrecho.
    if (view.left + (x + (length + 0.19) * s) * view.tile > plate.x - 14)
      return;
    const z = tallerNogal.height + 0.059 * s;
    // El labio debe terminar antes de la primera junta, incluso visto de canto.
    const c = vec(x + 0.5 * length * s, -0.035 - 0.2245 * s, z);
    lip(t, vec(x, c.y, z - 0.039 * s), length, s);
    mount(t, drawer, c, s, false, false);
  }
  function mount(t, a, center, k, compact, busy, caja = null) {
    const current = a === drawer ? muestrario.showing : using() === a;
    const hot =
      current ||
      (a === drawer
        ? $('marks-open').matches(':focus-visible,:hover')
        : a.hover);
    const width = compact ? 0.412 : a.op === 'ping' ? 1.231 : 1.117;
    const x = caja ? relojeriaDeMesa.montar(t,caja,a.name,hot)
      : center.x - (compact ? 0 : width * 0.306) * k;
    const z = center.z;
    const pos = vec(x, center.y, z);
    if (!compact && !caja) {
      const texture = t.surface(
        'caja/' + a.op,
        [hot, document.fonts.status].join('/'),
        390,
        133,
        (g) => plaque(g, a.name, hot),
        1
      );
      panel(
        t,
        'oficio/' + a.op,
        {
          x: center.x - width * 0.5 * k,
          y: center.y - 0.186 * k,
          z: z - 0.005 * k,
          w: width * k,
          h: 0.372 * k,
        },
        texture,
        {
          kind: 37,
          depth: 0.041 * k,
          bevel: 0.01 * k,
          cut: 0.065 * k,
          sideKind: 19,
          brass: true,
        }
      );
    }
    if (!caja) hardware(t, 'cazoleta-canto', pos, socket, { basis: spin(0, k) });
    const spindle = vec(x, center.y, z + ((caja ? 0.046 : 0.032) + (hot ? 0.041 : 0)) * k);
    if (a === drawer) {
      muestrario.tirador(t, spindle, k, hot);
    } else if (a.op === 'measure') {
      if (!busy)
        hardware(t, 'carrete', spindle, reel, {
          basis: spin(hot ? -0.55 : 0.14, k),
        });
    } else {
      hardware(t, 'tintero', spindle, well, { basis: spin(0, k) });
      if (!busy)
        hardware(t, 'pluma', vec(x, center.y, spindle.z + 0.105 * k), quill, {
          basis: spin(0.32, 0.44 * k),
        });
    }
    a.place = {
      center: vec(center.x, center.y, z + 0.055 * k),
      width: width * k,
      height: 0.41 * k,
    };
  }
  function lip(t, p, length, k) {
    const edge = volumen.box(length + 0.255, 0.449, 0.092, -0.128, -0.2245);
    const tex = t.skin(deskWalnut, () => deskWalnut);
    const base = t.mesh('cajetin/' + length, (poly) => {
      const grain = (p) => ({ x: (p.x + 0.38) * 0.33, y: 0.33 + p.y * 0.41 });
      volumen.plane(poly, [edge], 0, grain, 10);
      volumen.border(
        poly,
        edge,
        [
          [0, 0],
          [0.012, -0.014, 19],
          [0.018, -0.047, 10],
          [0.018, -0.098, 10],
          [0.01, -0.107, 19],
          [0, -0.114, 4],
        ],
        10,
        false,
        grain
      );
      volumen.plane(poly, [edge], -0.114, grain, 10, vec(0, 0, -1));
      const rail = volumen.offset(edge, -0.015);
      tube(
        poly,
        [...rail, rail[0]].map((p) => vec(p.x, p.y, 0.001)),
        0.0068,
        19,
        7
      );
      for (const x of [-0.072, length + 0.072]) {
        orb(poly, vec(x, 0, 0.005), 0.033, 4, 0.37);
        orb(poly, vec(x, 0, 0.014), 0.027, 19, 0.47);
        tube(
          poly,
          [vec(x - 0.014, -0.011, 0.025), vec(x + 0.014, 0.011, 0.025)],
          0.0026,
          4,
          5
        );
      }
    });
    t.add(base, tex, p, spin(0, k), { brass: true });
  }
  function station(t, shape, { ruler, preview, ping }) {
    for (const a of tools) a.place = null;
    drawer.place = null;
    if (!canteria?.controls && (!canPlay() || drawerProgress > 0.001)) return;
    const list = tools.filter(available);
    const busy = (a) =>
      (a.op === 'measure' ? ruler : ping) || (using() === a && preview);
    const { tile, w, height, cols, rows } = view;
    if (canteria?.controls) {
      const {zona,sur}=relojeriaDeMesa.reparto();
      if(zona)mount(t,drawer,zona.centro,zona.escala,false,false,zona);
      if(!$('regla-pliego').hidden && !$('regla-pliego').hasAttribute('data-paisaje'))return;
      if(drawerProgress>.001 || !direccion.estado ||
          (!direccion.esMaster && !direccion.estado.scene?.published))return;
      for(const [i,a] of list.entries()){
        const d=sur[i];
        if(d)mount(t,a,d.centro,d.escala,d.corto,busy(a),d.corto?null:d);
      }
      return;
    }
    if (!camaraLibre.activa && (w <= 900 || height <= 535)) {
      const k = 96 / tile;
      for (const [i, a] of list.entries()) {
        const x = fondoCompartido.personal()
          ? w >= 528
            ? w - 83
            : w / 2
          : 188;
        const c = pos(x + 48 * i, height - 29, shape.tapa.z + 0.055 * k);
        c.z = shape.tapa.z + 0.004;
        mount(t, a, c, k, true, busy(a));
      }
      return;
    }
    // En órbita el medidor cabe en el espacio físico entre el marco y
    // el puesto. El zoom de lectura del móvil no cambia esa distancia.
    const k =
      camaraLibre.activa && fondoCompartido.personal()
        ? 1.28
        : clamp(101 / tile, 0.58, 2.85);
    zoneMount(t, k);
    const roomy = cols - 0.91 > k * (list.length === 2 ? 2.691 : 1.42);
    const compact = !roomy;
    const s = compact ? Math.min(k, Math.max(1, (cols - 0.4) / 1.02)) : k;
    const length = compact
      ? list.length * 0.481
      : list.length === 2
        ? 2.407
        : 1.117;
    const step = compact ? 0.481 : 1.233;
    const w0 = compact ? 0.481 : 1.117;
    const space = cols - length * s;
    const start = space * 0.5;
    const z = tallerNogal.height + (compact ? 0.003 : 0.074 * s);
    const y = rows + 0.14 + (compact ? 0 : 0.122 * s);
    if (!compact) lip(t, vec(start, y, z - 0.039 * s), length, s);
    for (const [i, a] of list.entries()) {
      mount(
        t,
        a,
        vec(start + (0.5 * w0 + step * i) * s, y, z),
        s,
        compact,
        busy(a)
      );
    }
  }
  function peg(poly) {
    lathe(
      poly,
      [
        [0, 0],
        [0.095, 0],
        [0.097, 0.016],
        [0.071, 0.021],
        [0.055, 0.042],
        [0.021, 0.053],
        [0.016, 0.14],
        [0.052, 0.15],
        [0.056, 0.174],
        [0.046, 0.18],
        [0, 0.18],
      ],
      19,
      36
    );
    orb(poly, vec(0, 0, 0.197), 0.05, 42);
    tube(poly, orbit(0.048, 0.205, 32), 0.004, 19, 6);
  }
  function seal(poly) {
    const wax = (r, z) =>
      Array.from({ length: 44 }, (_, i) => {
        const a = (i / 44) * tau;
        return polar(
          r * (1 + 0.055 * Math.sin(a * 7) + 0.035 * Math.cos(4 * a + 0.24)),
          a,
          z
        );
      });
    const rim = wax(0.18, 0.024);
    volumen.plane(poly, [rim], 0.024, () => up, 44);
    volumen.border(
      poly,
      rim,
      [
        [0, 0],
        [0.005, -0.009],
        [0, -0.021],
      ],
      44
    );
    tube(poly, [...rim, rim[0]], 0.0125, 44, 7);
    tube(poly, orbit(0.14, 0.026, 44), 0.005, 19, 7);
    const origin = vec(0, 0, 0.03);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      poly(
        [
          origin,
          polar(0.036, a - 0.41, 0.028),
          polar(i % 2 ? 0.089 : 0.122, a, 0.031),
          polar(0.036, a + 0.41, 0.028),
        ],
        up,
        null,
        19
      );
    }
    orb(poly, vec(0, 0, 0.031), 0.038, 19, 0.51);
  }
  // En una losa ocupada se fija el alfiler cerca del canto libre de la
  // pieza. La lectura se sigue calculando de centro a centro.
  function anchor(cell) {
    const p = relieveLosas.contact(mesa(cell));
    const at = (a) => !a.hidden && a.x === cell.x && a.y === cell.y;
    const pawn = direccion.estado.actors?.find(at);
    const prop = direccion.estado.scene.props?.find(at);
    if (pawn || prop) {
      const size = pawn?.size || 1;
      const c = escenografiaVelada.freeCorner(p, !!(pawn && prop));
      p.x += 0.334 * c.dx;
      p.y += 0.336 * c.dy;
      if (pawn && size > 1) p.z += 0.13;
    }
    p.z += 0.006;
    return p;
  }
  function counter(t, mid, n) {
    const w = 1,
      h = 0.303;
    const word = n ? reading(n) : 'Origen';
    const tex = t.surface(
      'contador-cordel',
      word + document.fonts.status,
      368,
      113,
      (g) => plaque(g, word, true, true),
      1
    );
    const rotulo = (c) => {
      const k = clamp(0.79 * c.k, 78, 132) / c.k;
      const x = vec(c.rx, c.ry, 0).scale(k);
      const y = vec(-c.ry * c.q, c.rx * c.q, -c.lift).scale(k);
      const z = c.eye.scale(k);
      const point = mid
        .vadd(x.scale(-0.5))
        .vadd(y.scale(-h - 0.094))
        .vadd(z.scale(0.042));
      return { point, basis: [...x.toArray(), ...y.toArray(), ...z.toArray()] };
    };
    panel(t, 'contador-cordel', { x: mid.x, y: mid.y, z: mid.z, w, h }, tex, {
      kind: 13,
      sideKind: 19,
      depth: 0.038,
      cut: 0.061,
      bevel: 0.01,
      rotulo,
      noShadow: true,
      brass: true,
    });
  }
  function across(t, { a, b }) {
    const count = metric({ a, b });
    const p = anchor(a),
      q = anchor(b);
    const k = clamp(68 / view.tile, 0.94, 1.81);
    const base = spin(-0.64 * count, k);
    hardware(t, 'carrete', p, reel, { basis: base });
    const start = p.vadd(vec(0, 0, 0.073 * k));
    if (count === 0) {
      counter(t, start.vadd(vec(0, 0, 0.132 * k)), 0);
      return;
    }
    const end = q.vadd(vec(0, 0, 0.168 * k));
    hardware(t, 'alfiler', q, peg, { basis: spin(0, k) });
    const dx = q.x - p.x,
      dy = q.y - p.y;
    const angle = Math.atan2(dy, dx);
    const d = Math.hypot(dx, dy);
    const rise = Math.round((end.z - start.z) * 1000) * 0.001;
    const clearance = pathHeight(a, b);
    const height = (u) => u * rise + Math.sin(Math.PI * u) * clearance;
    const len = Math.max(24, Math.ceil(d * 37));
    const mesh =
      'cordel/' + [count, d.toFixed(3), rise, clearance, k].join('/');
    hardware(
      t,
      mesh,
      start,
      (poly) => {
        // Dos cabos de seda trenzados con una hebra cruda. Las cuentas
        // coinciden con la regla diagonal del cuaderno.
        const strand = (u, twist, r = 0) =>
          vec(u * d, Math.cos(twist) * r, height(u) + Math.sin(twist) * r);
        const path = (n, f) =>
          Array.from({ length: n + 1 }, (_, i) => f(i / n));
        tube(
          poly,
          path(count * 7, (u) => strand(u, 0)),
          0.014 * k,
          42,
          8
        );
        for (const phase of [0, Math.PI]) {
          tube(
            poly,
            path(len, (u) => strand(u, phase + u * d * tau * 4.6, 0.013 * k)),
            0.0068 * k,
            phase ? 19 : 43,
            6
          );
        }
        for (let j = 1; j < count; j++) {
          const along = j / count;
          const center = strand(along, 0);
          const large = j % 5 === 0;
          orb(poly, center, (large ? 0.059 : 0.043) * k, 19);
          orb(
            poly,
            center.vadd(vec(0, 0, 0.018 * k)),
            (large ? 0.043 : 0.032) * k,
            large ? 44 : 42,
            0.83
          );
        }
      },
      { basis: spin(angle) }
    );
    counter(
      t,
      vec((p.x + q.x) / 2, (p.y + q.y) / 2, start.z + height(0.5)),
      count
    );
  }
  function pathHeight(a, b) {
    const scene = direccion.estado.scene;
    const n = metric({ a, b });
    let curve = n > 2 ? 0.08 : 0.027;
    for (let j = 1; j < n; j++) {
      const f = j / n;
      const x = Math.round(mix(a.x, b.x, f)),
        y = Math.round(mix(a.y, b.y, f));
      const here = (o) => !o.hidden && o.x === x && o.y === y;
      const prop = scene.props.find(here);
      const h =
        prop?.kind === 'tree'
          ? 0.87
          : prop?.kind === 'light'
            ? 0.47
            : prop?.kind === 'chest'
              ? 0.32
              : scene.edges.some(here)
                ? 0.48
                : direccion.estado.actors.some(here)
                  ? 0.172
                  : 0;
      if (h)
        curve = Math.max(
          curve,
          Math.min(0.97, (h - 0.044) / Math.sin(f * Math.PI))
        );
    }
    return Math.round(curve * 1000) / 1000;
  }
  function mark(t, cell, elapsed, applied) {
    const p = anchor(cell);
    const k = clamp(83 / view.tile, 0.9, 1.84);
    const s = reduced.matches
      ? 1
      : ease(clamp(elapsed / 176, 0, 1)) *
        ease(clamp((1700 - elapsed) / 236, 0, 1));
    if (applied)
      hardware(t, 'lacre', p, seal, { basis: spin(0, k * (0.61 + 0.39 * s)) });
    const tip = p.vadd(
      vec(0, 0, k * (applied ? 0.034 + 0.58 * (1 - s) : 0.115))
    );
    hardware(t, 'pluma', tip, quill, {
      basis: spin(-0.05 + (1 - s) * 0.16, k * (0.86 + 0.14 * s)),
    });
  }
  const xy = (c) => (c ? { x: c.x, y: c.y } : null);
  let previous = null;
  function build(t, shape) {
    const { ruler, ping, preview, elapsed } = direccion.senales();
    const tool = using();
    measure = null;
    signal = null;
    desired = null;
    station(t, shape, { ruler, preview, ping });
    if (!direccion.estado) return;
    if (ruler) {
      across(t, ruler);
      measure = {
        inicio: xy(ruler.a),
        fin: xy(ruler.b),
        distancia: metric(ruler),
      };
      if (!tool && previous !== ruler)
        announce('Distancia · ' + reading(measure.distancia));
      if (!tool) previous = ruler;
    }
    if (tool && preview) {
      desired = xy(preview);
      if (tool.op === 'ping') mark(t, preview, 1700, false);
      else if (!ruler)
        hardware(t, 'carrete', anchor(preview), reel, {
          basis: spin(0.114, clamp(75 / view.tile, 1, 1.73)),
        });
    }
    if (ping) {
      mark(t, ping, elapsed, true);
      signal = xy(ping);
    }
  }
  function summary() {
    return {
      activo: using()?.op || null,
      medida: measure,
      sello: signal,
      apunte: desired,
      contactos: tools
        .filter((a) => a.center && !a.button.hidden)
        .map((a) => ({ operacion: a.op, x: a.center.x, y: a.center.y })),
    };
  }
  return {
    position,
    build,
    summary,
    reset() {
      clearHeader(null);
      despejarListon(null);
      drawer.place = null;
      const handle = $('marks-open');
      if (handle) {
        handle.removeAttribute('data-incrustado');
        setContact(drawer, handle, null);
      }
      for (const a of tools) {
        a.place = a.center = null;
        a.button.hidden = true;
      }
      if (using()) returnTool();
    },
    get puntero() {
      return using() && desired;
    },
  };
})();
