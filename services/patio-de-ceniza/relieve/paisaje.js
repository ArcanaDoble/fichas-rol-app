// Segunda hoja de Cartografía. Las muestras del estuche sólo se convierten
// en piezas de escena cuando se sueltan sobre una losa o una junta válida.
const cajonDePaisaje = (() => {
  const panel = $('regla-pliego'),
    root = $('regla-tablero'),
    tools = $('regla-utiles');
  const { spin, compose, mesa, box, border, plane, tube, orb } = volumen;
  const { blend, brass } = tallerNogal;
  const models = [
    { kind: 'tree', name: 'Roble', k: 0.61 },
    { kind: 'light', name: 'Brasero', k: 0.89 },
    { kind: 'chest', name: 'Cofre', k: 1.06 },
    { kind: 'wall', name: 'Muro', k: 0.81, edge: true },
    { kind: 'door', name: 'Portón', k: 0.81, edge: true },
    { kind: 'erase', name: 'Retirar', k: 0.92 },
    { kind: 'wall', style: 'window', name: 'Ventana', k: 0.81, edge: true },
    { kind: 'wall', style: 'fence', name: 'Valla', k: 0.88, edge: true },
    { kind: 'door', style: 'wicket', name: 'Puerta', k: 0.93, edge: true },
    { kind: 'door', style: 'grate', name: 'Verja', k: 0.81, edge: true },
    { kind: 'light', style: 'focus', name: 'Foco cálido', k: 1.04 },
    { kind: 'light', style: 'cold', name: 'Foco frío', k: 1.04 },
    { kind: 'light', style: 'torch', name: 'Antorcha', k: 0.66 },
    { kind: 'light', style: 'bulb', name: 'Lámpara', k: 0.95 },
    {
      kind: 'wall',
      style: 'ink',
      name: 'Pared',
      k: 0.94,
      edge: true,
      pen: 'stylus',
    },
    { kind: 'adjust', name: 'Ajustar', k: 1.04, pen: 'divider' },
  ];
  // El nombre completo y la ilustración vienen del catálogo recibido con
  // el puesto de dirección. En el encastre sólo se graba el título corto.
  const species = [
    ['fa-01-arbol-verde-a1', 'Verde A1'],
    ['fa-02-arbol-verde-a2', 'Verde A2'],
    ['fa-03-arbol-verde-b1', 'Verde B1'],
    ['fa-04-arbol-verde-b3', 'Verde B3'],
    ['fa-05-arbol-verde-c1', 'Verde C1'],
    ['fa-06-arbol-verde-d1', 'Verde D1'],
    ['fa-07-arbol-otono-rojo', 'Otoño rojo'],
    ['fa-08-arbol-otono-amarillo', 'Ámbar'],
    ['fa-09-pino-verde', 'Pino'],
    ['fa-10-pino-azulado', 'Pino azul'],
    ['fa-11-palmera-a1', 'Palma A1'],
    ['fa-12-palmera-c1', 'Palma C1'],
    ['local-01-arbol-podrido', 'Seco'],
    ['local-02-arbol-en-llamas', 'En llamas'],
    ['local-03-arbol-calcinado-con-brasas', 'Calcinado'],
  ];
  const herbarium = species.map(([id, name], index) => ({
    kind: 'tree',
    name,
    id,
    k: index < 8 ? 0.65 : index < 10 ? 0.56 : 0.593,
  }));
  models.push(...herbarium);
  let leafIndex = 0,
    diameter = 1.5,
    trunkOnly = false;
  const slates = [
    {
      id: 'piezas',
      title: 'Piezas',
      items: ['tree', 'light', 'chest', 'wall', 'door', 'erase'],
    },
    {
      id: 'muros',
      title: 'Muros',
      items: ['wall', 'window', 'fence', 'wicket', 'grate', 'erase'],
    },
    {
      id: 'luz',
      title: 'Luces',
      items: ['light', 'torch', 'bulb', 'focus', 'cold', 'erase'],
    },
    {
      id: 'plano',
      title: 'Plano',
      items: ['ink', 'window', 'wicket', 'grate', 'adjust', 'erase'],
    },
  ];
  const flora = { id: 'flora', title: 'Flora', items: [] };
  slates.push(flora);
  const isSpot = (a) => a.style === 'focus' || a.style === 'cold';
  const keyOf = (a) =>
    a.arbol ||
    a.style ||
    (a.kind === 'tree' && a.id && species.some(([id]) => id === a.id)
      ? a.id
      : a.kind);
  const record = (a) =>
    a.id && direccion.estado?.utiles?.trees?.find((item) => item.key === a.id);
  const pieceOf = (a) => ({
    kind: a.kind,
    ...(a.kind === 'tree' && a.id
      ? {
          arbol: a.id,
          art: record(a)?.art,
          ratio: record(a)?.ratio || 1,
          angle: 0,
        }
      : {}),
    ...(a.style ? { style: a.style } : {}),
  });
  const general = 'Elige o arrastra una pieza';
  const create = (parent, tag, id, label) => {
    const node = document.createElement(tag);
    if (id) node.id = id;
    if (label) node.textContent = label;
    if (tag === 'button') node.type = 'button';
    parent.append(node);
    return node;
  };
  const title = $('regla-titulo');
  const cover = create(title, 'span', 'titulo-de-carta', title.textContent);
  title.replaceChildren(cover);
  const mapTab = create(title, 'button', 'atlas-papel', 'Cartografía');
  const stageTab = create(title, 'button', 'atlas-paisaje', 'Escena');
  mapTab.setAttribute('aria-controls', tools.id);
  mapTab.title = 'Medidas de la cuadrícula y mapas';
  stageTab.title = 'Colocar piezas de escenario';
  const pages = document.createElement('div');
  pages.id = 'hojas-de-carta';
  tools.before(pages);
  pages.append(tools);
  const shelfNode = create(pages, 'div', 'muestrario');
  shelfNode.setAttribute('role', 'group');
  shelfNode.setAttribute('aria-label', 'Piezas de escenario');
  stageTab.setAttribute('aria-controls', shelfNode.id);
  let picked = null,
    aim = null,
    hand = null,
    waiting = false,
    edition = null,
    delivery = null;
  let page = slates[0];
  const strip = create(shelfNode, 'div', 'registros-de-escena');
  for (const a of slates) {
    a.button = create(strip, 'button', 'escena-' + a.id, a.title);
    a.button.setAttribute('aria-controls', 'muestras-de-mesa');
    a.button.addEventListener('click', () => {
      if (usable()) setPage(a);
    });
  }
  const undo = create(strip, 'button', 'escena-deshacer', '↶');
  undo.title = 'Deshacer el último gesto de escena (Ctrl + Z)';
  undo.setAttribute('aria-label', 'Deshacer el último gesto de escena');
  undo.disabled = true;
  undo.addEventListener('click', undoAction);
  const grid = create(shelfNode, 'div', 'muestras-de-mesa');
  for (const a of models) {
    const button = create(grid, 'button', 'muestra-' + keyOf(a), a.name);
    button.dataset.pieza = keyOf(a);
    button.title = isSpot(a)
      ? 'Ilumina un punto del dibujo sin añadir una miniatura'
      : a.kind === 'erase'
        ? 'Retirar una pieza de la losa o del canto'
        : a.style === 'window' || a.style === 'fence'
          ? 'Deja pasar luz y visión. Corta el paso.'
          : a.style === 'grate'
            ? 'Se puede ver a través de la verja. Ábrela para pasar.'
            : a.kind === 'wall'
              ? 'Elige la junta y arrastra para construir un tramo'
              : a.edge
                ? 'Colocar en una junta del tablero'
                : 'Colocar en una losa';
    button.setAttribute('aria-pressed', 'false');
    a.hint = button.title;
    button.setAttribute('aria-describedby', 'instrucciones-de-muestra');
    a.button = button;
    button.addEventListener('pointerdown', (e) => begin(e, a));
    button.addEventListener('click', (e) => {
      if (e.detail === 0 && usable()) pick(a === picked ? null : a, true);
    });
  }
  const range = create(shelfNode, 'div', 'alcance-de-luz');
  range.hidden = true;
  const titleRange = create(range, 'label', '', 'Radio');
  titleRange.htmlFor = 'luz-radio';
  const less = create(range, 'button', 'luz-menos', '−');
  const dial = create(range, 'input', 'luz-radio');
  Object.assign(dial, {
    type: 'range',
    min: '1',
    max: '12',
    step: '1',
    value: '3',
  });
  const more = create(range, 'button', 'luz-mas', '+');
  const number = create(range, 'output', 'luz-lectura', '3');
  number.setAttribute('for', dial.id);
  less.setAttribute('aria-label', 'Reducir el radio de luz');
  more.setAttribute('aria-label', 'Aumentar el radio de luz');
  const readRadius = () => {
    number.value = dial.value;
    dial.setAttribute(
      'aria-valuetext',
      dial.value + (dial.value === '1' ? ' loseta' : ' losetas')
    );
    less.disabled = dial.value === '1';
    more.disabled = dial.value === '12';
    visualDirty = true;
  };
  less.onclick = () => {
    dial.stepDown();
    readRadius();
  };
  more.onclick = () => {
    dial.stepUp();
    readRadius();
  };
  dial.oninput = readRadius;
  const seeds = create(shelfNode, 'div', 'hojas-de-flora');
  seeds.hidden = true;
  const bud = (name, id, title, action) => {
    const b = create(seeds, 'button', 'flora-' + id, name);
    b.title = title;
    b.setAttribute('aria-label', title);
    b.onclick = () => {
      if (usable() && !hand) action();
    };
    return b;
  };
  const turnLeaf = (dir) => {
    leafIndex = (leafIndex + dir + 3) % 3;
    setPage(flora);
  };
  bud('‹', 'anterior', 'Hoja anterior del herbario', () => turnLeaf(-1));
  const leaf = create(seeds, 'output', 'flora-hoja');
  leaf.setAttribute('aria-live', 'polite');
  bud('›', 'siguiente', 'Hoja siguiente del herbario', () => turnLeaf(1));
  const size = (delta) => {
    diameter = clamp(diameter + delta, 0.5, 6);
    updateSeeds();
    if (aim && picked?.id) point(aim.cell, aim.side, aim.location);
    clue.textContent =
      'Diámetro · ' +
      diameter.toLocaleString('es-ES') +
      (diameter === 1 ? ' losa' : ' losas');
    visualDirty = true;
  };
  const shrink = bud('−', 'menos', 'Reducir el diámetro de la copa', () =>
    size(-0.5)
  );
  const diameterLabel = create(seeds, 'output', 'flora-ancho');
  diameterLabel.title = 'Diámetro de la copa en losetas';
  const enlarge = bud('+', 'mas', 'Ampliar el diámetro de la copa', () =>
    size(0.5)
  );
  const veil = bud(
    'Copa',
    'vision',
    'Elegir qué parte bloquea la visión',
    () => {
      trunkOnly = !trunkOnly;
      updateSeeds();
      clue.textContent = trunkOnly
        ? 'El tronco corta la visión'
        : 'La copa corta la visión';
    }
  );
  function updateSeeds() {
    leaf.value = leafIndex + 1 + ' / 3';
    leaf.setAttribute(
      'aria-label',
      'Herbario, hoja ' + (leafIndex + 1) + ' de 3'
    );
    diameterLabel.value = diameter.toLocaleString('es-ES') + '×';
    shrink.disabled = diameter <= 0.5;
    enlarge.disabled = diameter >= 6;
    veil.textContent = trunkOnly ? 'Tronco' : 'Copa';
    veil.setAttribute(
      'aria-label',
      (trunkOnly ? 'El tronco' : 'La copa') + ' bloquea la visión. Cambiar'
    );
    veil.title = 'Bloquea la visión · ' + veil.textContent;
  }
  const foot = create(shelfNode, 'div', 'apoyo-de-escena');
  const latch = create(foot, 'button', 'escena-ajuste');
  const modeName = create(latch, 'span');
  const clue = create(foot, 'div', 'instrucciones-de-muestra', general);
  clue.setAttribute('role', 'status');
  let free = false,
    invert = false;
  const byHand = () => free !== invert;
  function displayMode() {
    const joint = page.id === 'muros' || picked?.edge;
    const fixed =
      joint || (picked && isSpot(picked)) || picked?.kind === 'erase';
    latch.hidden = page.id === 'plano' || !!fixed;
    modeName.textContent = byHand() ? 'Libre' : 'Centro';
    const hint = byHand()
      ? 'Ajustar al centro de cada losa'
      : 'Colocar con precisión dentro de la losa';
    latch.title = hint + ' · Mantén Alt para invertir';
    latch.setAttribute('aria-label', modeName.textContent + ' · ' + hint);
    pressed(latch, byHand());
  }
  function updateMode() {
    displayMode();
    handling.mode();
    if (aim && picked && !aim.run) point(aim.cell, aim.side, aim.location);
    visualDirty = true;
  }
  latch.addEventListener('click', () => {
    if (!usable()) return;
    free = !free;
    updateMode();
    if (!aim)
      clue.textContent = byHand()
        ? 'Suelta en el punto exacto'
        : 'Encaja en el centro';
  });
  function alt(on) {
    if (on === invert) return;
    invert = on;
    if (open()) updateMode();
  }
  window.addEventListener(
    'keyup',
    (e) => {
      if (e.key === 'Alt') alt(false);
    },
    true
  );
  window.addEventListener('blur', () => alt(false));
  // El borde exterior deja margen para que el cuerpo siga sobre la mesa
  // incluso al girarlo. Los focos sin soporte pueden llegar hasta el canto.
  function placeAt(piece, raw, snap) {
    const { x, y } = piece;
    const scale = piece.scale || 1;
    const angle = ((piece.angle || 0) * Math.PI) / 180;
    const [w, h] = escenografiaVelada.footprint(piece, angle);
    const offset = (v, i, n, m) =>
      snap
        ? 0
        : clamp(
            Math.round((clamp(v, m - 0.5, n - 0.5 - m) - i) * 128) / 128,
            -0.49,
            0.49
          );
    return {
      ...piece,
      snap,
      dx: offset(raw.x, x, columns, w * scale),
      dy: offset(raw.y, y, rows, h * scale),
    };
  }
  const open = () =>
    !panel.hidden &&
    !root.hidden &&
    !shelfNode.hidden &&
    direccion.esMaster &&
    camaraLibre.volumen;
  const usable = () =>
    open() &&
    !waiting &&
    !tools.disabled &&
    !$('scene').inert &&
    !document.querySelector('dialog[open]');
  const pressed = (el, b) => el.setAttribute('aria-pressed', String(b));
  function setPage(next) {
    handling.close();
    pick(null);
    page = next;
    seeds.hidden = page !== flora;
    if (!seeds.hidden) {
      page.items = [
        ...herbarium.slice(leafIndex * 5, leafIndex * 5 + 5).map((a) => a.id),
        'erase',
      ];
      for (const a of herbarium) a.hint = record(a)?.name || a.name;
      updateSeeds();
    }
    for (const a of slates) pressed(a.button, a === page);
    for (const a of models) a.button.hidden = !page.items.includes(keyOf(a));
    for (const id of page.items)
      grid.append(models.find((a) => keyOf(a) === id).button);
    for (const a of models)
      a.button.title = page.id === 'plano' ? guide(a) : a.hint;
    shelfNode.dataset.cajon = page.id;
    displayMode();
    range.hidden = page.id !== 'luz';
    if (!range.hidden) readRadius();
    panel.toggleAttribute('data-luz', !range.hidden || !seeds.hidden);
    clue.textContent =
      page === flora
        ? 'Tamaño y visión del árbol'
        : page.id === 'plano'
          ? 'Tira de un hilo o de sus extremos'
          : page.id === 'luz'
            ? 'Un foco ilumina el dibujo'
            : page.id === 'muros'
              ? 'Elige una pieza y arrastra sobre una junta'
              : general;
    visualDirty = true;
  }
  async function undoAction() {
    if (!usable() || undo.disabled || handling.writing) return;
    const chest = handling.reserve.active;
    if (chest && !handling.reserve.canUndo()) return;
    if (chest) handling.reserve.cancel();
    else {
      handling.close();
      pick(null);
    }
    waiting = true;
    let restored = false;
    try {
      if (await direccion.mandar('scene-undo', {})) {
        delivery = null;
        clue.textContent = 'Último gesto deshecho';
        restored = true;
      }
      if (document.activeElement === undo) {
        if (fold.folded) fold.focus();
        else page.button.focus({ preventScroll: true });
      }
      undo.disabled = true;
    } finally {
      waiting = false;
      if (chest) handling.restored(restored);
      visualDirty = true;
    }
  }
  const stop = (e) => {
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
  };
  const handling = manoDeEscena({
    grid,
    shelfNode,
    create,
    clue,
    latch,
    isSpot,
    keyOf,
    models,
    stop,
    placeAt,
    open,
    usable,
    byHand,
    displayMode,
    pocket: () => fold.pocket,
    category: () => page.id,
    chosen: () => picked,
    edited: () => {
      undo.disabled = false;
      delivery = null;
    },
    selecting: (yes, focus) => {
      seeds.inert = range.inert = yes;
      if (focus) {
        if (fold.folded) fold.focus();
        else page.button.focus({ preventScroll: true });
      }
      if (yes) delivery = null;
    },
  });
  const fold = cantoDeEscena({
    panel,
    create,
    latch,
    undo,
    state: () => ({ picked, page, name: handling.name }),
    ready: () => {
      if (
        !usable() ||
        hand ||
        handling.writing ||
        document.body.hasAttribute('data-escena-sujeta')
      )
        return false;
      handling.reserve.close();
      return true;
    },
    action: () => {
      if (handling.selected) handling.putAway();
      else if (picked) pick(null);
      else pick(models.find((a) => keyOf(a) === page.items[0]));
    },
  });
  function show(stage) {
    fold.close();
    handling.close();
    pick(null);
    tools.inert = stage;
    shelfNode.hidden = !stage;
    panel.toggleAttribute('data-paisaje', stage);
    if (!stage) panel.removeAttribute('data-luz');
    pressed(mapTab, !stage);
    pressed(stageTab, stage);
    if (stage) {
      if (edition !== direccion.estado.scene.instance) undo.disabled = true;
      setPage(slates[0]);
      edition = direccion.estado.scene.instance;
      if (direccion.herramienta()) direccion.arm(null);
    }
    visualDirty = true;
  }
  function cancel() {
    const h = hand;
    hand = null;
    if (h?.button.hasPointerCapture(h.id)) h.button.releasePointerCapture(h.id);
    document.body.removeAttribute('data-pieza-en-mano');
  }
  function guide(model) {
    if (model.kind === 'erase') return 'Toca el trazo que quieres retirar';
    if (model.kind === 'adjust') return 'Mueve una unión o desliza una puerta';
    if (model.style === 'ink')
      return 'Arrastra de extremo a extremo sobre el mapa';
    return 'Toca una pared o dibuja el ancho del hueco';
  }
  function pick(model, keyboard = false) {
    if (model && handling.selected) handling.close();
    cancel();
    if (picked) pressed(picked.button, false);
    picked = model;
    displayMode();
    aim = null;
    visualDirty = true;
    if (!picked) {
      clue.textContent = general;
      return;
    }
    picked.button.focus({ preventScroll: true });
    pressed(picked.button, true);
    document.body.setAttribute('data-pieza-en-mano', '');
    clue.textContent =
      page.id === 'plano'
        ? guide(model)
        : isSpot(model)
          ? 'Señala el origen de la luz'
          : model.kind === 'erase' && page.id === 'luz'
            ? 'Toca la luz que quieres retirar'
            : model.kind === 'erase'
              ? 'Toca una pieza o un muro para retirarlo'
              : model.kind === 'wall' && model.style !== 'window'
                ? 'Toca una junta o arrastra un tramo'
                : model.edge
                  ? 'Acerca la pieza a una junta del mapa'
                  : 'Toca donde irá la pieza';
    if (keyboard)
      point(
        { x: Math.floor((columns - 1) / 2), y: Math.floor((rows - 1) / 2) },
        0
      );
  }
  mapTab.addEventListener('click', () => show(false));
  stageTab.addEventListener('click', () => {
    if (!tools.disabled && direccion.esMaster && camaraLibre.volumen)
      show(true);
  });
  new MutationObserver(() => {
    if (panel.hidden || root.hidden) show(false);
  }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(() => {
    if (root.hidden) show(false);
  }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
  show(false);
  function point(c, side, location, target) {
    if (!picked) return;
    const scene = direccion.estado?.scene;
    if (scene?.instance !== edition) {
      show(false);
      return;
    }
    if (!c) {
      if (aim) {
        aim = null;
        clue.textContent = 'Vuelve al mapa o suelta';
        visualDirty = true;
      }
      return;
    }
    const { x, y } = c;
    const step = [
      [0, -0.47],
      [0.47, 0],
      [0, 0.47],
      [-0.47, 0],
    ];
    const [u, v] = step[side] || [0, 0];
    const raw = location || { x: x + u, y: y + v };
    if (page.id === 'plano') {
      const prop = tintaDelPlano.aim(scene, picked, raw, hand?.ink, side);
      aim = { ...prop, cell: c, side, location };
      clue.textContent = prop.reason || prop.hint;
      visualDirty = true;
      return;
    }
    const edge = target?.a.axis
      ? { axis: target.a.axis, x: target.a.x, y: target.a.y }
      : direccion.cantoDePunto(raw);
    const joint = scene.edges.find(
      (a) => a.axis === edge.axis && a.x === edge.x && a.y === edge.y
    );
    const remove = picked.kind === 'erase';
    const lighting = page.id === 'luz';
    const things = scene.props.filter((a) => a.x === x && a.y === y);
    const light = things.find((a) => a.kind === 'light');
    const solid = things.find((a) => !isSpot(a));
    const obj =
      isSpot(picked) || (remove && lighting)
        ? light
        : solid || (remove || picked.kind === 'light' ? light : null);
    const onEdge =
      picked.edge ||
      (remove &&
        page !== flora &&
        !lighting &&
        (target ? !!target.a.axis : side >= 0));
    const previous = target?.a || (onEdge ? joint : obj);
    const id = String.fromCharCode(65 + x) + (y + 1);
    const quadrant =
      edge.axis === 'v' ? (edge.x === c.x ? 3 : 1) : edge.y === c.y ? 0 : 2;
    const name = onEdge
      ? id + ' · ' + ['Norte', 'Este', 'Sur', 'Oeste'][quadrant]
      : id;
    const action = { ...pieceOf(picked), ...(onEdge ? edge : { x, y }) };
    if (picked.id) {
      Object.assign(action, {
        model: picked.id,
        width: diameter,
        height: diameter,
        trunk: 0.27,
        vision: trunkOnly ? 'trunk' : 'canopy',
        snap: true,
      });
    }
    if (lighting) {
      if (remove) action.layer = 'light';
      else action.radius = Number(dial.value);
      if (isSpot(picked)) {
        const offset = (v) => clamp(Math.round(v * 64) / 64, -0.49, 0.49);
        action.dx = location ? offset(raw.x - x) : 0;
        action.dy = location ? offset(raw.y - y) : 0;
        if (aim?.action.dx !== action.dx || aim?.action.dy !== action.dy)
          visualDirty = true;
      }
    }
    if (!remove && !onEdge && !isSpot(picked) && byHand()) {
      Object.assign(action, placeAt(action, raw, false));
    }
    if (aim?.action.dx !== action.dx || aim?.action.dy !== action.dy)
      visualDirty = true;
    let reason = '';
    if (remove) {
      if (
        !previous ||
        (page === flora && previous.kind !== 'tree') ||
        (page.id === 'muros' && !previous.axis) ||
        (!lighting && isSpot(previous))
      )
        reason = page === flora ? 'Sin árbol' : 'Sin pieza';
      else if (previous.arbol && !previous.hidden) action.id = previous.id;
      else if (previous.hidden || previous.kind === 'hazard')
        reason = 'Usa el libro del máster';
    } else if (
      previous &&
      !(
        lighting &&
        previous.kind === 'light' &&
        !previous.hidden &&
        (isSpot(picked) || !solid || solid === previous)
      ) &&
      !(
        onEdge &&
        previous.kind === 'wall' &&
        (picked.kind === 'door' || keyOf(previous) !== keyOf(picked))
      )
    )
      reason = 'Retira primero la pieza';
    if (
      picked.id &&
      !reason &&
      direccion.estado.actors?.some((token) => {
        const n = Math.max(1, Math.floor(token.size || 1));
        return (
          !token.hidden &&
          x >= token.x &&
          x < token.x + n &&
          y >= token.y &&
          y < token.y + n
        );
      })
    )
      reason = 'Tronco sobre una peana';
    const msg =
      name +
      ' · ' +
      (reason ||
        (remove
          ? 'Retirar ' +
            (models.find((a) => keyOf(a) === keyOf(previous))?.name || 'pieza')
          : picked.name));
    const mode = location ? '' : onEdge ? ' · R gira' : ' · Intro';
    if (clue.textContent !== msg + mode) {
      clue.textContent = msg + mode;
      visualDirty = true;
    }
    aim = {
      cell: c,
      side: onEdge ? quadrant : -1,
      action,
      op: picked.id
        ? 'util.arbol'
        : remove && action.id
          ? 'util.arbolRetirar'
          : onEdge
            ? 'edge'
            : 'prop',
      reason,
      location,
      source: remove && !reason ? previous : null,
      top: target?.top,
    };
  }
  function brushAt(e, w) {
    const target = handling.brushTarget(e);
    if (!target) {
      if (aim) visualDirty = true;
      aim = null;
      clue.textContent =
        page === flora
          ? 'Señala un árbol'
          : page.id === 'luz'
            ? 'Señala una luz'
            : page.id === 'muros'
              ? 'Señala una junta con obra'
              : 'Acerca la brocha a la pieza';
      return;
    }
    const { a } = target;
    const c = { x: Math.min(columns - 1, a.x), y: Math.min(rows - 1, a.y) };
    if (a.axis === 'v' && w.x < a.x - 0.5) c.x = Math.max(0, a.x - 1);
    if (a.axis === 'h' && w.y < a.y - 0.5) c.y = Math.max(0, a.y - 1);
    point(c, -1, w, target);
  }
  function extend(c, w, event) {
    const first = hand.start,
      h = first.axis === 'h',
      end = h ? c.x : c.y;
    const from = h ? first.x : first.y,
      erasing = first.kind === 'erase';
    const all = direccion.estado.scene.edges;
    const range = [];
    for (let i = Math.min(from, end); i <= Math.max(from, end); i++) {
      const e = { ...first, x: h ? i : first.x, y: h ? first.y : i };
      const previous = all.find(
        (p) => p.x === e.x && p.y === e.y && p.axis === e.axis
      );
      if (Boolean(previous) === erasing) range.push(e);
    }
    if (from === end) {
      if (erasing) return brushAt(event, w);
      point(c, -1, w);
      return;
    }
    const reason = range.length
      ? ''
      : erasing
        ? 'Sin piezas en ese tramo'
        : 'Tramo ocupado';
    aim = {
      cell: c,
      op: 'edge',
      action: { ...first, end },
      location: w,
      reason,
      run: range,
    };
    clue.textContent =
      reason ||
      (erasing ? 'Retirar' : picked.name) +
        ' · ' +
        range.length +
        (range.length === 1 ? ' tramo' : ' tramos');
    visualDirty = true;
  }
  function track(e) {
    if (!usable() || !picked) return;
    const x = e.clientX,
      y = e.clientY;
    if (hand && !hand.fromMap && Math.hypot(x - hand.x, y - hand.y) >= 7) {
      hand.pointer = { x, y };
      if (!aim || aim.reason) visualDirty = true;
    }
    if (panel.contains(document.elementFromPoint(x, y))) return point(null);
    const loc = tablePoint(camaraLibre.desdeCuaderno({ x, y }));
    const p = relieveDeZonas.touchSurface(e, page.id === 'plano' ? 0.021 : 0);
    const w = p ? { x: p.x - 0.5, y: p.y - 0.5 } : ground(loc.x, loc.y);
    if (hand?.start && valid(w)) return extend(cell(w), w, e);
    if (picked.kind === 'erase' && page.id !== 'plano') return brushAt(e, w);
    point(valid(w) ? cell(w) : null, -1, w);
  }
  function begin(e, model) {
    if (!usable() || hand || e.button !== 0 || e.isPrimary === false) return;
    stop(e);
    const same = picked === model;
    pick(model);
    hand = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      same,
      button: model.button,
    };
    model.button.setPointerCapture(e.pointerId);
  }
  async function drop(repeat) {
    if (!usable() || !picked || !aim) return;
    if (!aim.run && !aim.source && aim.op !== 'line')
      point(aim.cell, aim.side, aim.location);
    if (!aim || aim.reason) return;
    const { op, action, source } = aim;
    const model = picked;
    delivery = {
      op,
      action,
      run: aim.run,
      peers: aim.peers,
      edition,
      time: performance.now(),
    };
    pick(null);
    clue.textContent =
      model.kind === 'erase'
        ? 'Retirando la pieza…'
        : 'Colocando ' + model.name.toLowerCase() + '…';
    waiting = true;
    shelfNode.setAttribute('aria-busy', 'true');
    try {
      const ok = source
        ? await direccion.mandar('scene-piece', { source, remove: true })
        : await direccion.mandar(op, action);
      if (!ok) {
        delivery = null;
        clue.textContent = general;
      }
      if (ok && open() && edition === direccion.estado.scene?.instance) {
        undo.disabled = false;
        if (repeat) pick(model);
        else
          clue.textContent =
            model.kind === 'erase'
              ? 'Pieza retirada'
              : model.name + ' · En el tablero';
      }
    } finally {
      waiting = false;
      shelfNode.removeAttribute('aria-busy');
      visualDirty = true;
    }
  }
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (!picked || !usable() || root.contains(e.target)) return;
      if (hand || e.button !== 0 || !e.isPrimary) {
        pick(null);
        return;
      }
      track(e);
      if (!aim) {
        pick(null);
        return;
      }
      stop(e);
      hand = { id: e.pointerId, fromMap: true, button: picked.button };
      if (aim.op === 'line') hand.ink = aim.grip;
      if (
        aim.op === 'edge' &&
        (picked.kind === 'erase' ||
          (picked.kind === 'wall' && picked.style !== 'window'))
      )
        hand.start = { ...aim.action };
      picked.button.setPointerCapture(e.pointerId);
    },
    true
  );
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!picked || (hand && hand.id !== e.pointerId)) return;
      if (!hand && e.pointerType !== 'mouse') return;
      if (hand) stop(e);
      track(e);
    },
    true
  );
  window.addEventListener(
    'pointerup',
    (e) => {
      if (!picked || !hand || e.pointerId !== hand.id) return;
      stop(e);
      const h = hand;
      track(e);
      hand = null;
      if (h.button.hasPointerCapture(e.pointerId))
        h.button.releasePointerCapture(e.pointerId);
      if (!usable()) {
        pick(null);
        return;
      }
      if (!h.fromMap && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 7) {
        if (h.same) pick(null);
        return;
      }
      if (!aim) pick(null);
      else drop(e.shiftKey || page.id === 'plano');
    },
    true
  );
  for (const event of ['pointercancel', 'lostpointercapture'])
    window.addEventListener(
      event,
      (e) => {
        if (hand && hand.id === e.pointerId) pick(null);
      },
      true
    );
  window.addEventListener('blur', () => {
    if (picked) pick(null);
  });
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.target?.id === 'alijo-buscar') return;
      if (
        usable() &&
        (e.ctrlKey || e.metaKey) &&
        !e.shiftKey &&
        e.key.toLowerCase() === 'z' &&
        !undo.disabled
      ) {
        stop(e);
        if (!e.repeat) undoAction();
        return;
      }
      if (e.key === 'Alt' && usable() && !e.ctrlKey && !e.metaKey) {
        alt(true);
        if (picked) stop(e);
        return;
      }
      if (!picked || !usable() || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape') {
        stop(e);
        pick(null);
        return;
      }
      if (e.key === 'Tab') {
        pick(null);
        return;
      }
      if (hand || e.target !== picked.button) return;
      const d = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }[e.key];
      const p = aim?.cell || {
        x: Math.floor((columns - 1) / 2),
        y: Math.floor((rows - 1) / 2),
      };
      if (d) {
        const { x: rx, y: ry } = camaraLibre.eje || { x: 1, y: 0 };
        const u = d[0] * rx - d[1] * ry,
          v = d[0] * ry + d[1] * rx;
        const axis = oriented(
          Math.abs(u) >= Math.abs(v) ? Math.sign(u) : 0,
          Math.abs(u) < Math.abs(v) ? Math.sign(v) : 0
        );
        point(
          {
            x: clamp(p.x + axis.x, 0, columns - 1),
            y: clamp(p.y + axis.y, 0, rows - 1),
          },
          aim?.side ?? (picked.edge ? 0 : -1)
        );
      } else if (
        e.key.toLowerCase() === 'r' &&
        (picked.edge || picked.kind === 'erase')
      ) {
        const next = (aim?.side ?? -1) + 1;
        point(p, next > 3 ? (picked.edge ? 0 : -1) : next);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (!e.repeat) {
          if (aim) drop(e.shiftKey);
          else pick(null);
        }
      } else return;
      stop(e);
    },
    true
  );

  function shelf(location) {
    if (!open()) return null;
    const handle = fold.geometry(location);
    if (fold.folded)
      return {
        folded: true,
        handle,
        stamp:
          'canto/' +
          [
            handle.side,
            handle.bin,
            handle.slot.x,
            handle.slot.y,
            handle.box.w,
          ].join('/'),
      };
    const wells = page.items
      .map((id) => models.find((a) => keyOf(a) === id))
      .map((a) => ({
        ...location(a.button),
        sample: a,
        chosen: a === picked,
      }));
    const stamp =
      page.id +
      (page === flora ? leafIndex : '') +
      '-' +
      wells
        .map((w) => [w.x, w.y, w.w, w.h, w.chosen ? 1 : 0].join('_'))
        .join('.');
    const editing = handling.measure(location);
    return {
      wells,
      handle,
      stamp: stamp + (editing ? '/ajustar/' + editing.stamp : ''),
      editing,
    };
  }
  function lining(g, r, edge) {
    const { w, h, field, models } = r;
    const velvet = dyedLining({ lining: [39, 56, 47], wideLining: true });
    const y = field.y;
    paintJoineryStock(g, 6, y - 1, w - 12, h - y - 6);
    edge(10, y + 3, w - 20, h - y - 13, 5, '#18100b', 1.8);
    edge(11, y + 4, w - 22, h - y - 15, 4, '#c8955387', 0.96);
    for (const a of models.editing ? [] : models.wells) {
      const x = a.x + 1,
        y = a.y + 1,
        ww = a.w - 2,
        hh = a.h - 2;
      g.save();
      chamfer(g, x, y, ww, hh, 5);
      g.clip();
      g.drawImage(velvet, x, y, ww, hh);
      g.fillStyle = blend(g, 0, y, 0, y + hh, [
        [0, '#090d0adc'],
        [0.12, '#10100f21'],
        [0.6, '#13190f22'],
        [0.78, '#0c100dd9'],
        [1, '#060b0add'],
      ]);
      g.fillRect(x, y, ww, hh);
      if (a.chosen) {
        g.fillStyle = '#3872615c';
        g.fillRect(x, y, ww, hh);
      }
      g.restore();
      edge(x, y, ww, hh, 5, '#0d0a08', 1.95);
      edge(
        x - 0.7,
        y - 0.85,
        ww + 1.4,
        hh + 1.7,
        5,
        a.chosen ? '#fce8a8' : '#c39a6370',
        a.chosen ? 1.6 : 0.8
      );
    }
    const last = models.wells[5];
    const lip = last.y + last.h + 2;
    g.fillStyle = blend(g, 0, lip, 0, h - 9, [
      '#0f0b06bd',
      '#26170df0',
      '#271a1357',
    ]);
    g.fillRect(12, lip, w - 24, h - lip - 11);
    line(g, 14, lip, w - 14, lip, '#ca9754bf', 0.85);
    if (models.editing) tornoDeEscena.ink(g, models.editing, edge);
  }
  function brush(poly) {
    const joint = (a, b, r, m) =>
      tube(poly, [vec(a, 0, 0.048), vec(b, 0, 0.048)], r, m, 12);
    tube(
      poly,
      [
        vec(-0.064, 0, 0.048),
        vec(0.08, 0, 0.048),
        vec(0.31, 0, 0.048),
        vec(0.39, 0, 0.048),
      ],
      (i) => [0.028, 0.047, 0.058, 0.032][i],
      40,
      16
    );
    orb(poly, vec(0.383, 0, 0.048), 0.038, 19, 0.89);
    for (const x of [-0.024, 0.02, 0.297, 0.326])
      joint(x, x + 0.016, 0.059, 19);
    for (let i = 0; i < 19; i++) {
      const v = i / 18 - 0.5;
      const end = -0.36 + Math.sin(27 * i) * 0.013 + v * v * 0.16;
      tube(
        poly,
        [
          vec(-0.12, v * 0.134, 0.049),
          vec(-0.208, v * 0.187, 0.043),
          vec(end, v * 0.303, 0.019),
        ],
        (j) => [0.011, 0.013, 0.008][j],
        i % 4 ? 19 : 45,
        7
      );
    }
    const plate = box(0.124, 0.17, 0.012, -0.163, -0.085);
    plane(poly, [plate], 0.085, () => up, 19);
    border(
      poly,
      plate,
      [
        [0, 0.085],
        [0.008, 0.076],
        [0.006, 0.016],
        [0, 0.008],
      ],
      4
    );
    for (const x of [-0.135, -0.108, -0.075])
      tube(poly, [vec(x, -0.072, 0.09), vec(x, 0.072, 0.09)], 0.008, 4, 8);
  }
  function arrange(t, s) {
    if (s.folded) return;
    if (s.editing?.private) return s.editing.render(t, s.editing);
    if (s.editing) return tornoDeEscena.gear(t, s.editing);
    const mount = { brass: true, folio: true, inset: true };
    for (const a of s.wells) {
      const model = a.sample;
      const w = a.w,
        h = a.h;
      const base = vec(a.cx, a.cy, 0);
      const slot = t.mesh('pozo/' + w + '/' + h, (poly) => {
        const outline = box(w - 3, h - 3, 5, 1.5 - w / 2, 1.5 - h / 2);
        border(
          poly,
          outline,
          [
            [0, 0.13],
            [0.94, 1.21],
            [1.56, 1.62],
            [2.12, 0.39],
          ],
          4,
          true
        );
      });
      const wood = t.skin(deskWalnut, () => deskWalnut);
      t.add(slot, wood, base, undefined, { brass: true, folio: true });
      if (waiting && delivery && keyOf(delivery.action) === keyOf(model))
        continue;
      if (a.chosen && ((aim && !aim.reason) || hand?.pointer)) continue;
      const k = Math.min(w * 0.795, (h - 12) * 1.69) * model.k;
      const angle = model.edge
        ? 0.09
        : model.kind === 'erase'
          ? -0.37
          : model.kind === 'chest'
            ? -0.23
            : 0;
      const lean = model.pen
        ? 0.32
        : model.edge
          ? 1.01
          : model.kind === 'tree'
            ? 0.79
            : 0.69;
      const co = Math.cos(lean),
        si = Math.sin(lean);
      const basis = compose([1, 0, 0, 0, co, si, 0, -si, co], spin(angle, k));
      const y = {
        tree: 5,
        light: 0,
        wall: -1,
        door: -1,
        chest: -4,
        erase: -6,
        adjust: -5,
      }[model.kind];
      const origin = base.vadd(
        vec(
          0,
          y - (a.chosen ? 2 : 0),
          (a.chosen ? 7 : 2) + (model.edge ? 7 : 15)
        )
      );
      if (model.pen)
        t.add(
          t.mesh('plano/' + model.pen, tintaDelPlano[model.pen]),
          wood,
          origin,
          basis,
          mount
        );
      else if (model.kind === 'erase')
        t.add(t.mesh('brocha', brush), wood, origin, basis, mount);
      else
        escenografiaVelada.sample(
          t,
          { x: 1, y: 2, ...pieceOf(model) },
          origin,
          basis,
          mount
        );
    }
  }
  function same(a, b) {
    return (
      a.x === b.x && a.y === b.y && a.axis === b.axis && keyOf(a) === keyOf(b)
    );
  }
  function lift(a) {
    const height = handling.lift(a);
    if (height) return height;
    if (
      !delivery ||
      !(delivery.run || [delivery.action]).some((b) => same(a, b)) ||
      delivery.edition !== direccion.estado?.scene?.instance ||
      reduced.matches
    )
      return 0;
    return (
      0.145 * (1 - ease(clamp((performance.now() - delivery.time) / 173, 0, 1)))
    );
  }
  function spot(a) {
    const v = a.axis === 'v';
    const p = a.axis
      ? mesa({ x: a.x - (v ? 0.5 : 0), y: a.y - (v ? 0 : 0.5) })
      : relieveLosas.contact(
          mesa({ x: a.x + (a.dx || 0), y: a.y + (a.dy || 0) })
        );
    const basis = escenografiaVelada.angle(v ? Math.PI * 0.5 : 0);
    if (a.axis) p.z = escenografiaVelada.seatHeight(a);
    if (!a.axis && !a.arbol && !isSpot(a) && a.kind !== 'erase')
      escenografiaVelada.support(a, p, 1, 0);
    if (a.arbol && a.width) {
      const width = Math.min(a.width, a.height / a.ratio);
      const height = Math.min(width, 1.22 + 0.37 * width);
      return {
        p,
        basis: basis.map((v, i) => v * (i === 8 ? height : width)),
      };
    }
    return { p, basis };
  }
  function pending(t) {
    if (!delivery || !waiting) return;
    if (delivery.op === 'line') {
      if (delivery.action.kind !== 'erase')
        tintaDelPlano.preview(t, {
          highlight: delivery.action,
          action: delivery.action,
          peers: delivery.peers,
        });
      return;
    }
    const { action: a, op } = delivery,
      scene = direccion.estado?.scene;
    if (!scene || scene.instance !== delivery.edition || a.kind === 'erase')
      return;
    const list = op === 'edge' ? scene.edges : scene.props;
    for (const piece of delivery.run || [a]) {
      if (list.some((b) => same(piece, b))) continue;
      const { p, basis } = spot(piece);
      p.z += lift(piece);
      escenografiaVelada.sample(t, piece, p, basis, {});
    }
  }
  function inHand(t) {
    const pointer = hand?.pointer;
    if (!pointer || !picked) return;
    const ray = camaraLibre.puntoEnMano(pointer.x, pointer.y, 0.48);
    if (!ray) return;
    const k = clamp((72 * picked.k) / ray.k, 0.24, 1);
    const axis = spin(-0.17, k);
    const opt = { inHand: true, brass: true };
    if (picked.pen)
      t.add(
        t.mesh('plano/' + picked.pen, tintaDelPlano[picked.pen]),
        t.skin(deskWalnut, () => deskWalnut),
        ray.p,
        spin(-0.48, k),
        opt
      );
    else if (picked.kind === 'erase')
      t.add(
        t.mesh('brocha', brush),
        t.skin(deskWalnut, () => deskWalnut),
        ray.p,
        spin(-0.48, k),
        opt
      );
    else
      escenografiaVelada.sample(
        t,
        { x: 1, y: 2, ...pieceOf(picked) },
        ray.p,
        axis,
        opt
      );
  }
  function preview(t) {
    if (handling.reserve.active) return handling.reserve.preview(t);
    pending(t);
    if (!picked || !open()) return;
    if (!aim) {
      inHand(t);
      return;
    }
    if (edition !== direccion.estado.scene?.instance) {
      show(false);
      return;
    }
    if (aim.op === 'line') {
      tintaDelPlano.preview(t, aim);
      return;
    }
    if (aim.run && !aim.reason) {
      for (const a of aim.run) previewOne(t, a, aim.op);
    } else previewOne(t, aim.action, aim.op);
  }
  function previewOne(t, a, op) {
    const { p, basis: axis } = spot(a);
    const removing = a.kind === 'erase';
    if (aim.reason) {
      inHand(t);
      return;
    }
    const level = removing ? 0.34 : isSpot(a) ? 0.025 : 0.145;
    const origin =
      removing && aim.top
        ? aim.top.vadd(vec(0, 0, 0.045))
        : p.vadd(vec(0, 0, level));
    if (removing)
      t.add(
        t.mesh('brocha', brush),
        t.skin(deskWalnut, () => deskWalnut),
        origin,
        spin(-0.47, 0.72),
        {
          brass: true,
          toolDepth: 0.5,
          noShadow: true,
        }
      );
    else escenografiaVelada.sample(t, a, origin, axis, {});
  }
  function summary() {
    return !open()
      ? null
      : {
          pieza: picked ? keyOf(picked) : null,
          cajon: page.id,
          plegado: fold.folded,
          destino: aim?.action || null,
          impedimento: aim?.reason || null,
          ajuste: byHand() ? 'libre' : 'centro',
          guardando: waiting || handling.writing,
          ...handling.summary,
        };
  }
  return {
    inspect(a) {
      if (
        !direccion.esMaster ||
        !camaraLibre.volumen ||
        !panel.hidden ||
        root.hidden ||
        tools.disabled ||
        waiting ||
        miradaDeMesa.vista
      )
        return;
      $('regla-abrir').click();
      if (panel.hidden) return;
      show(true);
      handling.inspect(a);
    },
    get showLines() {
      return open() && page.id === 'plano' && !miradaDeMesa.vista;
    },
    get hilo() {
      return handling.line;
    },
    get lineMotion() {
      if (waiting && delivery?.op === 'line' && delivery.action.id)
        return delivery;
      return hand?.ink?.l && aim?.op === 'line' && aim.action.linked
        ? aim
        : null;
    },
    get showLights() {
      return open() && page.id === 'luz' && !miradaDeMesa.vista;
    },
    get lightPreview() {
      if (!open() || miradaDeMesa.vista || aim?.reason) return null;
      if (aim?.action.kind === 'light') return aim.action;
      if (waiting && delivery?.action.kind === 'light') return delivery.action;
      return null;
    },
    replacing(e) {
      const next =
        aim?.op === 'edge' &&
        !aim.reason &&
        aim.action.kind !== 'erase' &&
        !aim.run
          ? aim.action
          : waiting && delivery?.op === 'edge' && !delivery.run
            ? delivery.action
            : null;
      return (
        !!next &&
        next.x === e.x &&
        next.y === e.y &&
        next.axis === e.axis &&
        keyOf(e) !== keyOf(next)
      );
    },
    shelf,
    lining,
    arrange,
    preview,
    get reparto() {
      return handling.reserve.reparto;
    },
    summary,
    get puntero() {
      return picked && open() ? aim : handling.pointer;
    },
    get editando() {
      return open();
    },
    get folded() {
      return open() && fold.folded;
    },
    begin: handling.begin,
    register: handling.register,
    project: handling.project,
    pan: handling.pan,
    lift,
    get moving() {
      if (handling.moving) return true;
      if (!delivery) return false;
      if (!waiting && !lift(delivery.action)) {
        delivery = null;
        return true;
      }
      return !!delivery && !!lift(delivery.action);
    },
    get active() {
      return open();
    },
  };
})();
