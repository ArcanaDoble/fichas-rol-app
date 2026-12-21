// En Escena se agarra la pieza dibujada, no la celda que hay detrás de su silueta.
// La mano trabaja sobre una copia de la escena. El servidor solo recibe el gesto
// completo cuando se apoya la miniatura o se devuelve a la bandeja.
function manoDeEscena(api) {
  const {
    create,
    shelfNode,
    grid,
    clue,
    latch,
    isSpot,
    keyOf,
    models,
    stop,
    placeAt,
  } = api;
  let selection = null,
    grip = null,
    posting = null,
    fall = null,
    live = false;
  const bodies = [];
  const scene = () => direccion.estado?.scene;
  const board = (e) => e.target === canvas || e.target === $('mesa-en-volumen');
  const layer = () => api.open() && !miradaDeMesa.vista;
  const line = (a) => a?.ax != null;
  const idle = () => layer() && api.usable() && !api.chosen() && !posting;
  const label = (a) =>
    models.find((b) => keyOf(a) === keyOf(b))?.name || a.name || 'Pieza';
  const simpleTree = (a) => a.kind === 'tree' && !a.arbol;
  const treeAngle = (a) =>
    a.angle ??
    (simpleTree(a) ? (((a.x * 1.39 + a.y * 2.13) * 180) / Math.PI) % 360 : 0);
  const same = (a, b) =>
    a === b ||
    !!(
      a &&
      b &&
      Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every((k) => a[k] === b[k])
    );
  const list = (a) => (line(a) ? 'lines' : a.axis ? 'edges' : 'props');
  const bySource = (s, a) => s?.[list(a)]?.find((b) => same(a, b));
  const xy = (a) => ({
    x: a.x + (a.dx || 0) - (a.axis === 'v' ? 0.5 : 0),
    y: a.y + (a.dy || 0) - (a.axis === 'h' ? 0.5 : 0),
  });
  const coord = (a) =>
    String.fromCharCode(65 + clamp(a.x, 0, columns - 1)) +
    (clamp(a.y, 0, rows - 1) + 1);
  const tag = (a) =>
    line(a)
      ? coord({
          x: Math.floor((a.ax + a.bx) / 2),
          y: Math.floor((a.ay + a.by) / 2),
        })
      : coord(a) +
        (a.axis
          ? a.axis === 'v'
            ? a.x === columns
              ? ' · E'
              : ' · O'
            : a.y === rows
              ? ' · S'
              : ' · N'
          : '');
  const degrees = (v) => ((v % 360) + 360) % 360;
  const round = (v) => Math.round(v * 100) / 100;
  const pretty = (v) => round(v).toLocaleString('es-ES');
  const canRotate = (a) =>
    !line(a) && !a.axis && !isSpot(a) && a.kind !== 'light';
  const canSize = (a) => !line(a) && !a.axis && !isSpot(a);
  function seed(a, props) {
    if (a.kind !== 'tree') return { ...a, ...props };
    const form = a.form ?? (3 * a.x + 7 * a.y + (a.x ^ a.y)) % 3;
    return { ...a, form, angle: treeAngle(a), ...props };
  }

  // El mismo cajón sirve para escoger la pieza y para ajustarla. Las dos
  // posiciones del cajón conservan la bisagra y no cambian el zoom del mapa.
  const panel = create(grid, 'div', 'pieza-apoyada');
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Ajustar la pieza seleccionada');
  panel.hidden = true;
  let tuning = false;
  const foot = clue.parentElement;

  const button = (p, id, name, hint, fn) => {
    const el = create(p, 'button', 'pieza-' + id, name);
    el.setAttribute('aria-label', hint);
    el.title = hint;
    el.addEventListener('click', () => {
      if (idle() && !grip && selection) fn(selection);
    });
    return el;
  };
  // Al elegir un tramo se sigue viendo el catálogo. Las únicas piezas
  // que necesitan un torno son las que tienen medidas ajustables.
  const lid = button(foot, 'tapa', 'Abrir cofre', 'Abrir cofre', (a) => {
    if (a.kind === 'chest') submit(a, { ...a, open: !a.open });
  });
  lid.hidden = true;
  const reserve = reservaDelEstuche({
    create,
    button,
    foot,
    shelfNode,
    ray,
    board,
    scene,
    stop,
    available: idle,
    visible: layer,
    edited: api.edited,
    toggle: (a) => submit(a, { ...a, open: !a.open }),
  });
  const adjust = button(
    foot,
    'ajustar',
    'Ajustar',
    'Ajustar esta pieza',
    () => {
      tuning = !tuning;
      present(true);
      visualDirty = true;
    }
  );
  adjust.setAttribute('aria-controls', panel.id);
  adjust.hidden = true;
  const specimen = create(panel, 'div', 'pieza-muestra');
  const row = create(panel, 'div', 'torno-de-pieza');
  const wheels = {};
  function dial(id, name, minus, plus) {
    const node = create(row, 'div', 'torno-' + id);
    const less = button(node, id + '-menos', '−', minus, (a) =>
      step(a, id, -1)
    );
    const text = create(node, 'div', 'rodillo-' + id);
    text.tabIndex = 0;
    text.setAttribute('role', 'slider');
    text.setAttribute('aria-label', name);
    text.title = 'Desliza para cambiar · Flechas para ajustar';
    text.addEventListener('pointerdown', (e) => startWheel(e, id, text));
    create(text, 'span', null, name);
    const readout = create(text, 'output', 'pieza-' + id);
    const more = button(node, id + '-mas', '+', plus, (a) => step(a, id, 1));
    wheels[id] = { node, less, more, readout, text };
  }
  dial(
    'giro',
    'Giro',
    'Girar a la izquierda (Mayús + R)',
    'Girar a la derecha (R)'
  );
  dial('tamano', 'Tamaño', 'Reducir tamaño', 'Aumentar tamaño');
  dial(
    'radio',
    'Radio',
    'Reducir el alcance de la luz',
    'Aumentar el alcance de la luz'
  );
  const drawer = create(panel, 'div', 'pieza-devolver');
  drawer.textContent = 'Soltar aquí para retirar';
  drawer.hidden = true;
  let current = '';
  function panelState(a) {
    const size = a.arbol ? a.width : a.scale || 1;
    const message =
      a &&
      [
        label(a),
        tag(a),
        Math.round(treeAngle(a)),
        size,
        a.radius,
        a.axis,
        a.ax,
        a.ay,
        a.bx,
        a.by,
      ].join('|');
    if (current === message) return;
    current = message;

    for (const [id, d] of Object.entries(wheels)) {
      d.node.hidden =
        id === 'radio'
          ? a.kind !== 'light'
          : id === 'tamano'
            ? !canSize(a)
            : !canRotate(a);
      if (d.node.hidden) continue;
      const v =
        id === 'radio'
          ? a.radius
          : id === 'tamano'
            ? size
            : degrees(Math.round(treeAngle(a)));
      d.readout.textContent =
        id === 'radio'
          ? v + (v === 1 ? ' losa' : ' losas')
          : id === 'giro'
            ? v + '°'
            : pretty(v) + '×';
      d.text.setAttribute('aria-valuenow', v);
      d.text.setAttribute('aria-valuetext', d.readout.textContent);
      d.text.setAttribute(
        'aria-valuemin',
        id === 'giro' ? 0 : id === 'radio' ? 1 : a.arbol ? 0.25 : 0.5
      );
      d.text.setAttribute(
        'aria-valuemax',
        id === 'giro' ? 359 : id === 'radio' || a.arbol ? 12 : 2
      );
      d.less.disabled =
        id === 'radio'
          ? v <= 1
          : id === 'tamano' && v <= (a.arbol ? 0.25 : 0.5);
      d.more.disabled =
        id === 'radio' ? v >= 12 : id === 'tamano' && v >= (a.arbol ? 12 : 2);
    }
  }
  function present(focus = false) {
    const a = selection;
    const returning = !drawer.hidden;
    const editable = a && !a.axis && !line(a);
    if (!editable) tuning = false;
    const open = returning || tuning;
    panel.hidden = !open;
    shelfNode.toggleAttribute('data-edicion', open);
    for (const b of models) b.button.inert = open;
    api.selecting(open, false);
    lid.hidden = a?.kind !== 'chest' || returning || !!grip?.dial;
    if (!lid.hidden) {
      lid.textContent = a.open ? 'Cerrar' : 'Abrir';
      lid.title = lid.textContent + ' cofre · ' + tag(a);
      lid.setAttribute('aria-label', lid.title);
      lid.setAttribute('aria-expanded', String(!!a.open));
    }
    reserve.follow(a, returning || !!grip?.dial);
    adjust.hidden = !editable || returning;
    adjust.textContent = tuning ? '‹ Catálogo' : 'Ajustar ›';
    adjust.setAttribute('aria-expanded', String(tuning));
    adjust.setAttribute(
      'aria-label',
      tuning ? 'Volver al catálogo' : a ? 'Ajustar ' + label(a) : 'Ajustar'
    );
    adjust.title = adjust.getAttribute('aria-label');
    specimen.hidden = returning;
    row.hidden = returning;
    api.displayMode();
    if (a) {
      latch.hidden = line(a) || !!a.axis || isSpot(a);
      let text = label(a) + ' · ' + tag(a);
      if (line(a)) {
        const n = pretty(Math.hypot(a.ax - a.bx, a.ay - a.by));
        text += ' · ' + n + (n === '1' ? ' losa' : ' losas');
      }
      clue.textContent = text;
    } else clue.textContent = 'Elige o arrastra una pieza';
    if (focus && !adjust.hidden) adjust.focus({ preventScroll: true });
  }
  function select(a, focus = false) {
    if (!a) return;
    if (selection && keyOf(selection) !== keyOf(a)) tuning = false;
    selection = a;
    panelState(a);
    present(focus);
    visualDirty = true;
  }
  function clear(focus = false) {
    cancel();
    if (!selection) return;
    current = '';
    selection = null;
    present();
    if (focus) api.selecting(false, true);
    visualDirty = true;
  }
  // Conservar los volúmenes finales, incluida la corrección al compartir
  // losa con una peana, la altura de una escalera y la rotación de cámara.
  function begin() {
    bodies.length = 0;
    live = layer();
    if (!live || !selection || posting) return;
    if (!bySource(scene(), selection)) {
      if (!reserve.active || api.usable()) clear();
    } else if (reserve.active) reserve.sync();
  }
  function register(a, point, size = 1, angle = 0, height = size) {
    if (!live || a.hidden || a.kind === 'hazard') return;
    const p = view.portrait
      ? { x: columns - point.y, y: rows - point.x, z: point.z }
      : point;
    let x, y, z;
    if (a.axis) {
      x = 0.49;
      y = 0.071;
      z =
        a.kind === 'door'
          ? a.style === 'wicket'
            ? 0.36
            : 0.52
          : a.style === 'window'
            ? 0.4
            : 0.27;
      angle = a.axis === 'v' ? Math.PI / 2 : 0;
    } else if (a.kind === 'chest') {
      x = 0.257 * size;
      y = 0.166 * size;
      z = (a.open ? 0.515 : 0.276) * height;
    } else if (a.kind === 'tree') {
      x = y = 0.419 * size;
      z = (a.arbol?.includes('pino') ? 0.96 : 0.81) * height;
    } else if (isSpot(a)) {
      x = y = 0.139;
      z = 0.056;
    } else {
      x = y = (a.style === 'torch' ? 0.103 : 0.173) * size;
      z = (a.style === 'torch' ? 0.55 : 0.39) * height;
    }
    bodies.push({ a, p, x, y, z, c: Math.cos(angle), s: Math.sin(angle) });
  }
  function ray(e, z = 0) {
    const hit = camaraLibre.puntoEnMano(e.clientX, e.clientY, z);
    if (!hit || !Number.isFinite(hit.p.x + hit.p.y)) return;
    const { p, k } = hit;
    return view.portrait
      ? { x: columns - p.y, y: rows - p.x, k }
      : { x: p.x, y: p.y, k };
  }
  function hit(e, erasing = false) {
    if (api.category() === 'plano') {
      const p = relieveDeZonas.touchSurface(e, 0.021) || ray(e, 0.021);
      if (!p) return;
      const ink = tintaDelPlano.gripAt(scene(), p);
      return ink && { a: ink.l, p: { z: p.z ?? 0.021 }, ink };
    }
    if (!bodies.length) return;
    const floor = ray(e),
      top = ray(e, 1);
    if (!floor || !top) return;
    const vx = top.x - floor.x,
      vy = top.y - floor.y;
    const touch = e.pointerType === 'touch';
    const halo = clamp((touch ? 14 : 4) / floor.k, 0.012, touch ? 0.27 : 0.078);
    let best = null,
      score = -Infinity;
    const category = api.category();
    for (const body of bodies) {
      const { a, p, x, y, z, c, s } = body;
      if (
        erasing &&
        ((category === 'muros' && !a.axis) ||
          (category === 'luz' && a.kind !== 'light') ||
          (category === 'flora' && a.kind !== 'tree'))
      )
        continue;
      // Muestrear la silueta proyectada de abajo a arriba evita que un
      // árbol o un portón oculte objetos en toda su caja de proyección.
      let near = Infinity;
      for (let j = 0; j <= 8; j++) {
        const f = j / 8,
          h = p.z + z * f;
        const u = floor.x + vx * h - p.x,
          v = floor.y + vy * h - p.y;
        const tree = a.kind === 'tree';
        const k = tree ? (f < 0.25 ? 0.29 : f > 0.875 ? 0.65 : 1) : 1;
        const along = Math.abs(c * u + s * v) - x * k;
        const depth = c * v - s * u;
        // Por encima de la boca solo se agarra la tapa abatida. El
        // espacio hueco que queda delante sigue siendo del tablero.
        const cross =
          a.kind === 'chest' && a.open && f > 0.38
            ? Math.abs(depth + y * (0.96 + 0.31 * f)) - y * 0.53
            : Math.abs(depth) - y * k;
        const d = tree ? Math.hypot(u, v) - x * k : Math.max(along, cross);
        near = Math.min(near, d);
      }
      if (near > halo) continue;
      const preferred =
        api.category() === 'luz'
          ? a.kind === 'light'
          : api.category() === 'muros'
            ? a.axis
            : api.category() === 'flora'
              ? a.kind === 'tree'
              : !isSpot(a);
      const center = Math.hypot(
        floor.x + vx * (p.z + 0.4 * z) - p.x,
        floor.y + vy * (p.z + 0.4 * z) - p.y
      );
      const q =
        (near <= 0.002 ? 4 : 0) +
        (preferred ? 2 : 0) +
        (same(a, selection) ? 1 : 0) -
        Math.max(0, near) * 4 -
        center;
      if (q > score) {
        best = body;
        score = q;
      }
    }
    return best;
  }

  // La brocha utiliza el mismo volumen que la mano. Una pieza puede
  // estar desplazada, en un peldaño o recogida junto a una moneda.
  function brushTarget(e) {
    const body = hit(e, true);
    if (!body) return;
    const a = bySource(scene(), body.a);
    if (!a) return;
    const { p, z } = body;
    return {
      a,
      top: volumen.mesa({ x: p.x - 0.5, y: p.y - 0.5, z: p.z + z }),
    };
  }
  function legal(source, a) {
    if (!a) return 'Fuera del mapa';
    if (line(a)) return '';
    if (a.axis) {
      if (
        a.x < 0 ||
        a.y < 0 ||
        a.x >= columns + (a.axis === 'v') ||
        a.y >= rows + (a.axis === 'h')
      )
        return 'Fuera del mapa';
      if (
        scene().edges.some(
          (p) =>
            !same(source, p) && p.x === a.x && p.y === a.y && p.axis === a.axis
        )
      )
        return 'Junta ocupada';
    } else {
      if (!valid(a)) return 'Fuera del mapa';
      if (
        scene().props.some(
          (p) =>
            !same(source, p) &&
            p.x === a.x &&
            p.y === a.y &&
            (isSpot(p) === isSpot(a) ||
              (p.kind === 'light' && a.kind === 'light'))
        )
      )
        return 'Losa ocupada';
      if (
        a.arbol &&
        direccion.estado.actors?.some(
          (p) =>
            !p.hidden &&
            a.x >= p.x &&
            a.y >= p.y &&
            a.x < p.x + (p.size || 1) &&
            a.y < p.y + (p.size || 1)
        )
      )
        return 'Tronco sobre una peana';
    }
    return '';
  }
  function placed(a, raw) {
    if (a.axis) {
      if (
        raw.x < -0.55 ||
        raw.y < -0.55 ||
        raw.x > columns - 0.45 ||
        raw.y > rows - 0.45
      )
        return null;
      const at = {
        x: clamp(raw.x, -0.4999, columns - 0.5001),
        y: clamp(raw.y, -0.4999, rows - 0.5001),
      };
      return { ...a, ...direccion.cantoDePunto(at) };
    }
    if (!valid(raw)) return null;
    return placeAt(seed(a, cell(raw)), raw, !isSpot(a) && !api.byHand());
  }
  function step(a, id, by) {
    submit(a, adjusted(a, id, by));
  }
  function adjusted(a, id, by) {
    const at = xy(a);
    const size = a.arbol ? a.width : a.scale || 1;
    const width = clamp(
      round(size + 0.25 * by),
      a.arbol ? 0.25 : 0.5,
      a.arbol ? 12 : 2
    );
    let next;
    if (id === 'radio') next = { ...a, radius: clamp(a.radius + by, 1, 12) };
    else if (id === 'eje') {
      const v = a.axis === 'h';
      next = {
        ...a,
        axis: v ? 'v' : 'h',
        x: Math.min(a.x, columns - (v ? 0 : 1)),
        y: Math.min(a.y, rows - (v ? 1 : 0)),
      };
    } else if (id === 'giro')
      next = seed(a, { angle: degrees(Math.round(treeAngle(a) + by * 15)) });
    else
      next = a.arbol
        ? {
            ...a,
            width,
            height: clamp(round((a.height * width) / a.width), 0.25, 12),
          }
        : { ...a, scale: width };
    if (!a.axis && !a.arbol && !isSpot(a))
      next = placeAt(next, at, a.snap !== false);
    return next;
  }
  function startWheel(e, id, node) {
    if (!idle() || !selection || grip || e.button !== 0 || !e.isPrimary) return;
    stop(e);
    node.focus({ preventScroll: true });
    node.setPointerCapture(e.pointerId);
    grip = {
      node,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      source: selection,
      a: selection,
      dial: id,
      moving: false,
      touch: e.pointerType === 'touch',
    };
    node.dataset.girando = '';
    lid.hidden = true;
    clue.textContent = 'Desliza · Suelta para fijar';
    visualDirty = true;
  }
  function turnWheel(h, e) {
    const dx = e.clientX - h.x,
      dy = h.y - e.clientY;
    const travel = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (!h.moving && Math.abs(travel) < 4) return;
    h.moving = true;
    // Un dedo puede salir de la rueda. Arriba y a la derecha aumentan
    // el valor. Los pasos cortos permiten alinear dos objetos del dibujo.
    const id = h.dial;
    const units =
      id === 'giro'
        ? Math.round(travel * 1.5) / 15
        : id === 'radio'
          ? Math.round(travel / 15)
          : Math.round(travel / (h.source.arbol ? 3 : 6)) * 0.2;
    const a = units ? adjusted(h.source, id, units) : h.source;
    if (same(a, h.a)) return;
    h.a = a;
    panelState(a);
    visualDirty = true;
  }
  function command(source, a) {
    const action = { source };
    if (!a) return { ...action, remove: true };
    if (source.kind === 'chest' && !!source.open !== !!a.open)
      return { ...action, open: !!a.open };
    for (const k of [
      'x',
      'y',
      'axis',
      'dx',
      'dy',
      'snap',
      'angle',
      'scale',
      'radius',
      'width',
      'height',
      'vision',
    ])
      if (a[k] != null) action[k] = a[k];
    return action;
  }
  async function submit(source, a, height = 0, peers) {
    if (!idle()) return;
    if (a) {
      const problem = legal(source, a);
      if (problem) {
        clue.textContent = problem;
        return;
      }
      if (same(a, source)) return;
    }
    const change = { source, a, peers, instance: scene().instance };
    posting = change;
    if (a && height && !reduced.matches)
      fall = { a, time: performance.now(), height };
    visualDirty = true;
    shelfNode.setAttribute('aria-busy', 'true');
    try {
      const ok = line(source)
        ? await direccion.mandar(
            'line',
            a
              ? {
                  id: source.id,
                  kind: source.kind,
                  style: source.style,
                  ax: a.ax,
                  ay: a.ay,
                  bx: a.bx,
                  by: a.by,
                  linked: true,
                }
              : { id: source.id, kind: 'erase' }
          )
        : await direccion.mandar('scene-piece', command(source, a));
      if (ok) api.edited();
      if (
        layer() &&
        scene()?.instance === change.instance &&
        selection === source
      ) {
        if (ok && !a) {
          clear();
          clue.textContent = 'Pieza retirada · Deshacer ↶';
        } else if (ok) {
          const saved = line(a)
            ? scene().lines.find((b) => b.id === a.id)
            : scene()[list(a)].find(
                (b) =>
                  keyOf(a) === keyOf(b) &&
                  a.x === b.x &&
                  a.y === b.y &&
                  a.axis === b.axis
              );
          if (saved) {
            if (source.kind === 'chest' && !!source.open !== !!saved.open)
              reserve.lidChanged();
            select(saved);
          } else clear();
        } else if (!bySource(scene(), source)) clear();
        else clue.textContent = 'La pieza vuelve a su sitio';
      }
    } finally {
      posting = null;
      shelfNode.removeAttribute('aria-busy');
      visualDirty = true;
    }
  }

  function cancel() {
    const h = grip;
    grip = null;
    if (h?.dial) delete h.node.dataset.girando;
    drawer.hidden = true;
    delete drawer.dataset.dentro;
    const pocket = api.pocket();
    if (pocket) delete pocket.dataset.dentro;
    delete document.body.dataset.escenaSujeta;
    if (h?.node.hasPointerCapture(h.id)) h.node.releasePointerCapture(h.id);
    if (h) {
      panelState(h.source);
      present();
      visualDirty = true;
    }
  }
  function pan(e) {
    if (
      reserve.busy ||
      reserve.writing ||
      !idle() ||
      grip ||
      e.target !== canvas ||
      e.button !== 0 ||
      hit(e)
    )
      return false;
    const h = ray(e);
    if (!h || h.x < 0 || h.y < 0 || h.x > columns || h.y > rows) return false;
    clear();
    return true;
  }
  function down(e) {
    if (reserve.busy || reserve.writing) return;
    if (grip && e.pointerId !== grip.id) {
      cancel();
      return;
    }
    if (!layer() || api.chosen() || !board(e) || e.button !== 0 || !e.isPrimary)
      return;
    if (!idle()) {
      stop(e);
      return;
    }
    const body = hit(e);
    if (!body) {
      clear();
      if (e.target !== canvas) return;
      stop(e);
      return;
    }
    const a = bySource(scene(), body.a);
    if (!a) return;
    stop(e);
    fall = null;
    select(a);
    const origin = ray(e, body.p.z);
    // El muro o una peana pueden haber desplazado el apoyo. Tomamos
    // el punto que se ve, para no dar un salto al salir de esa casilla.
    const shift = body.ink ? origin : { x: body.p.x - 0.5, y: body.p.y - 0.5 };
    grip = {
      node: e.target,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      z: body.p.z,
      ink: body.ink,
      source: a,
      a,
      moving: false,
      touch: e.pointerType === 'touch',
      dx: shift.x - origin.x,
      dy: shift.y - origin.y,
    };
    if (e.target.isConnected) {
      try {
        e.target.setPointerCapture(e.pointerId);
      } catch {
        /* Un toque corto llega tras la espera para distinguir la pinza. */
      }
    }
  }
  function follow(e) {
    const h = grip;
    if (!h || h.id !== e.pointerId) return;
    if (h.dial) return turnWheel(h, e);
    if (
      !h.moving &&
      Math.hypot(e.clientX - h.x, e.clientY - h.y) < (h.touch ? 7 : 4)
    )
      return;
    if (!h.moving) {
      h.moving = true;
      drawer.hidden = false;
      present();
      document.body.dataset.escenaSujeta = '';
    }
    h.last = e;
    const targetBin = api.pocket() || drawer;
    const r = targetBin.getBoundingClientRect();
    h.remove =
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom;
    targetBin.toggleAttribute('data-dentro', h.remove);
    const target = document.elementFromPoint(e.clientX, e.clientY);
    const inShelf =
      shelfNode.contains(target) || $('regla-pliego').contains(target);
    const pos = h.ink
      ? relieveDeZonas.touchSurface(e, 0.021) || ray(e, h.z)
      : ray(e, h.z);
    if (h.ink) {
      const ok =
        pos &&
        !inShelf &&
        pos.x >= -0.04 &&
        pos.x <= columns + 0.04 &&
        pos.y >= -0.04 &&
        pos.y <= rows + 0.04;
      const result = ok ? tintaDelPlano.moveGrip(scene(), h.ink, pos) : null;
      h.a = result ? { ...h.source, ...result.action } : null;
      h.peers = result?.peers;
      h.reason = result?.reason || '';
      clue.textContent = h.remove
        ? 'Retirar ' + label(h.source)
        : result
          ? result.reason || result.hint
          : 'Suelta para cancelar';
      visualDirty = true;
      return;
    }
    const raw = pos && { x: pos.x + h.dx, y: pos.y + h.dy };
    const next = raw && !inShelf ? placed(h.source, raw) : null;
    h.reason = h.remove ? '' : legal(h.source, next);
    h.a = next;
    clue.textContent = h.remove
      ? 'Retirar ' + label(h.source)
      : !next
        ? 'Suelta para cancelar'
        : h.reason
          ? tag(next) + ' · ' + h.reason
          : tag(next) + ' · ' + label(h.source);
    visualDirty = true;
  }
  function move(e) {
    if (grip?.id === e.pointerId) {
      stop(e);
      if (!idle()) cancel();
      else follow(e);
      return;
    }
    if (e.buttons || e.pointerType !== 'mouse') return;
    const ready = idle() && board(e) && !!hit(e);
    if (ready !== document.body.hasAttribute('data-escena-tocable'))
      document.body.toggleAttribute('data-escena-tocable', ready);
  }
  function release(e) {
    if (grip?.id !== e.pointerId) return;
    stop(e);
    if (e.type === 'pointerup' && idle()) follow(e);
    const h = grip;
    cancel();
    if (h.dial) {
      if (
        e.type === 'pointerup' &&
        idle() &&
        h.moving &&
        !same(h.a, h.source)
      ) {
        panelState(h.a);
        submit(h.source, h.a);
      } else select(h.source);
      return;
    }
    if (e.type !== 'pointerup' || !idle() || !h.moving) return;
    if (h.remove) return submit(h.source, null);
    if (!h.a || h.reason) {
      clue.textContent = h.a ? h.reason : 'Pieza en su sitio';
      return;
    }
    if (h.ink) submit(h.source, h.a, 0, h.peers);
    else submit(h.source, h.a, h.a.axis ? 0.056 : h.touch ? 0.192 : 0.122);
  }
  function keys(e) {
    if (
      !selection ||
      reserve.active ||
      !idle() ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.closest?.('input,textarea,select,[contenteditable=true]')
    )
      return;
    const a = selection;
    if (e.key === 'Escape') {
      stop(e);
      if (grip) {
        cancel();
        select(a);
      } else if (tuning) {
        tuning = false;
        present(true);
        visualDirty = true;
      } else clear(true);
      return;
    }
    if (grip) return;
    const wheel = e.target.closest?.('[id^="rodillo-"][role=slider]');
    if (wheel && e.key.startsWith('Arrow')) {
      stop(e);
      step(
        a,
        wheel.id.slice(8),
        ['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : -1
      );
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      stop(e);
      if (!e.repeat) submit(a, null);
      return;
    }
    if (line(a)) return;
    if (e.key.toLowerCase() === 'r' && (a.axis || canRotate(a))) {
      stop(e);
      step(a, a.axis ? 'eje' : 'giro', e.shiftKey ? -1 : 1);
      return;
    }
    if (['+', '=', '-'].includes(e.key) && (canSize(a) || isSpot(a))) {
      stop(e);
      step(a, isSpot(a) ? 'radio' : 'tamano', e.key === '-' ? -1 : 1);
      return;
    }
    const d = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (!d) return;
    stop(e);
    const { x: rx, y: ry } = camaraLibre.eje || { x: 1, y: 0 };
    const u = d[0] * rx - d[1] * ry,
      v = d[0] * ry + d[1] * rx;
    const axis = oriented(
      Math.abs(u) >= Math.abs(v) ? Math.sign(u) : 0,
      Math.abs(u) < Math.abs(v) ? Math.sign(v) : 0
    );
    const amount = !a.axis && (isSpot(a) || api.byHand()) ? 0.0625 : 1;
    const p = xy(a);
    const next = a.axis
      ? { ...a, x: a.x + axis.x, y: a.y + axis.y }
      : placed(a, { x: p.x + axis.x * amount, y: p.y + axis.y * amount });
    if (!next) {
      clue.textContent = 'Borde del tablero';
      return;
    }
    submit(a, next);
  }
  window.addEventListener('keydown', keys, true);
  window.addEventListener('pointerdown', down, true);
  window.addEventListener('pointermove', move, true);
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    window.addEventListener(name, release, true);
  window.addEventListener('blur', cancel);

  function project(s) {
    if (!s || !layer()) return s;
    const change = posting || (grip?.moving ? grip : null);
    if (!change || (change.instance && change.instance !== s.instance))
      return s;
    const { source, a } = change;
    const slot = list(source);
    // Desaparece del tablero cuando cruza el labio del cajón. Hasta soltar
    // el gesto puede cancelarse y recupera su apoyo original.
    if (!posting && change.reason && a && (a.axis || line(a))) return s;
    const index = s[slot].findIndex((b) => same(source, b));
    if (index < 0) return s;
    const copy = s[slot].slice();
    for (const other of change.peers || []) {
      const j = copy.findIndex((b) => b.id === other.id);
      if (j >= 0) copy[j] = other;
    }
    if (a) copy[index] = a;
    else copy.splice(index, 1);
    return { ...s, [slot]: copy };
  }
  function lift(a) {
    if (!live || isSpot(a)) return 0;
    if (grip?.dial && a === grip.a) return 0.032;
    if (grip?.reason && a === grip.a) return 0.43;
    if (grip && (a === grip.a || same(a, grip.source)))
      return grip.moving
        ? a.axis
          ? 0.087
          : grip.touch
            ? 0.224
            : 0.154
        : 0.052;
    const base =
      selection && (same(a, selection) || a === posting?.a) ? 0.032 : 0;
    if (
      fall &&
      (same(a, fall.a) ||
        (same(a, selection) &&
          a.x === fall.a.x &&
          a.y === fall.a.y &&
          keyOf(a) === keyOf(fall.a)))
    )
      return (
        base +
        (fall.height || 0) *
          (1 - ease(clamp((performance.now() - fall.time) / 150, 0, 1)))
      );
    return base;
  }
  function close() {
    reserve.close();
    clear();
    delete document.body.dataset.escenaTocable;
    fall = null;
  }
  return {
    project,
    reserve,
    inspect(a) {
      const current = bySource(scene(), a);
      if (!current || current.kind !== 'chest' || current.hidden || !idle())
        return;
      select(current);
      reserve.open(current, true);
    },
    restored(ok) {
      if (!reserve.active || !selection) return;
      const saved = scene()?.props.find(
        (b) =>
          b.kind === 'chest' &&
          !b.hidden &&
          b.x === selection.x &&
          b.y === selection.y
      );
      if (!saved) return clear();
      reserve.restored(ok);
      select(saved);
      reserve.notice(
        ok
          ? 'Último gesto deshecho'
          : 'La pieza ya ha cambiado de manos o de sitio'
      );
    },
    measure: (loc) =>
      reserve.active
        ? reserve.measure(loc)
        : selection && !panel.hidden
          ? tornoDeEscena.measure(loc, grip?.dial ? grip.a : selection, grip)
          : null,
    putAway() {
      if (idle() && !grip && selection) submit(selection, null);
    },
    register,
    brushTarget,
    begin,
    pan,
    lift,
    close,
    mode() {
      if (selection && (selection.axis || isSpot(selection)))
        latch.hidden = true;
      if (grip?.last) follow(grip.last);
    },
    get active() {
      return layer();
    },
    get selected() {
      return !!selection;
    },
    get name() {
      return selection && label(selection);
    },
    get line() {
      return line(selection) ? selection.id : null;
    },
    get writing() {
      return !!posting || reserve.writing;
    },
    get moving() {
      if (!fall) return false;
      if (performance.now() - fall.time > 156) fall = null;
      return true;
    },
    get pointer() {
      if (reserve.target) return { cell: reserve.target, side: -1 };
      const a = grip?.moving && grip.a;
      if (!a || grip.reason || grip.dial || line(a)) return null;
      const x = Math.min(columns - 1, a.x),
        y = Math.min(rows - 1, a.y);
      return {
        cell: { x, y },
        side: !a.axis
          ? -1
          : a.axis === 'v'
            ? a.x === columns
              ? 1
              : 3
            : a.y === rows
              ? 2
              : 0,
      };
    },
    get summary() {
      return selection
        ? {
            seleccion: { ...selection },
            alzando: !!grip?.moving && !grip.dial,
            regulando: grip?.dial || null,
            deposito: !!grip?.remove,
            destino: grip?.a || posting?.a || null,
            impedimento: grip?.reason || null,
          }
        : null;
    },
  };
}
