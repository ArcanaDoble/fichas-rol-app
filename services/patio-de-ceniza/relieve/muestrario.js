// Las muestras se tallan con los mismos modelos que las losas. Los controles
// nativos siguen recibiendo el foco y conservan la edición de cada plantilla.
const muestrario = (() => {
  const list = [
    ['water', 'Río', 5, 'moss'],
    ['water', 'Agua', 11, 'chalk'],
    ['water', 'Turquesa', 1, 'ochre'],
    ['wall', 'Muro', 2],
    ['stairs', 'Escalera', 3],
    ['hazard', 'Peligro', 4],
    ['smoke', 'Humo', 6],
    ['mist', 'Niebla', 7],
    ['tar', 'Brea', 8],
    ['caltrops', 'Abrojos', 9],
    ['void', 'Vacío', 12],
    ['rect', 'Zona', 10],
  ].map(([kind, label, code, pigment]) => ({ kind, label, code, pigment }));
  const byKind = (kind, pigment) =>
    list.find(
      (q) =>
        q.kind === kind &&
        (q.kind !== 'water' ||
          q.pigment ===
            (['moss', 'chalk'].includes(pigment) ? pigment : 'ochre'))
    ) || list[0];
  const forms = [
    ['brush', 'Pincel'],
    ['rect', 'Rectángulo'],
    ['circle', 'Óvalo'],
  ];
  let ui = null,
    api = null,
    selected = list[0],
    draft = null,
    gesture = null,
    pull = null,
    tool = null,
    fold = null;
  let layout = null,
    openAt = 0,
    saved = null,
    grid = null,
    shapeBar = null,
    finishBar = null,
    imprinted = false,
    live = null,
    caption = null,
    dirty = true;
  const samples = [],
    shapes = [];
  let batch = null,
    strokeBar,
    join,
    undoStroke,
    commitStrokes;
  let layerBox,
    layerPlace,
    layerMenu,
    anchor = null,
    repeat = false;
  const contains = (z, pt) =>
    z?.cells.some(([x, y]) => pt.x === x && pt.y === y);
  const strata = (areas, pt) =>
    areas.filter((z) => z.id && contains(z, pt)).reverse();
  function pickLayer(w, areas, current) {
    if (!ui) return null;
    const pos = { x: Math.floor(w.x + 0.5), y: Math.floor(w.y + 0.5) };
    const stack = strata(areas, pos);
    repeat =
      !!current &&
      !draft &&
      anchor?.x === pos.x &&
      anchor?.y === pos.y &&
      stack.length > 1;
    anchor = stack.length ? pos : null;
    return stack.find((z) => z.id === current?.id) || stack[0];
  }
  function touchCell() {
    if (!ui) return false;
    showLayers();
    return repeat;
  }
  function nextLayer() {
    if (!ui || layerBox.hidden || !anchor || !layerMenu.length) return;
    api.selectLayer(
      layerMenu.options[(layerMenu.selectedIndex + 1) % layerMenu.length].value
    );
  }
  function showLayers() {
    if (!layerBox) return;
    const a = api.get();
    const old = !layerBox.hidden;
    if (!a || !anchor || !contains(a, anchor)) anchor = null;
    if (a && !anchor && a.cells.length && !tool) {
      const [x, y] = a.cells[0];
      anchor = { x, y };
    }
    const entries =
      anchor && !tool
        ? strata(direccion.estado?.utiles?.areas || [], anchor)
        : [];
    layerBox.hidden = entries.length < 2;
    if (!layerBox.hidden) {
      layerPlace.textContent =
        String.fromCharCode(65 + anchor.x) + (anchor.y + 1);
      layerMenu.replaceChildren(
        ...entries.map((z, i) => {
          const label = byKind(z.kind, z.pigment).label;
          const option = new Option(
            i +
              1 +
              ' · ' +
              label +
              (z.name && z.name !== label ? ' · ' + z.name : ''),
            z.id
          );
          option.selected = a.id === z.id;
          return option;
        })
      );
      layerMenu.value = a.id;
    }
    if (old === layerBox.hidden) showLayout();
  }
  function button(label, fn) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', fn);
    return b;
  }
  function showLayout() {
    dirty = true;
    visualDirty = true;
  }
  function isOpen() {
    return !!ui && !ui.panel.hidden;
  }
  function paint(fields) {
    if (ui && !fields.id && fields.name === api.get()?.name) fields.name = '';
    if (ui && fields.kind === 'water')
      return { ...fields, pigment: selected.pigment || 'moss' };
    if (ui && fields.kind === 'stairs')
      return {
        ...fields,
        pigment: imprinted && cartografiaDirigida.ilustrado ? 'chalk' : 'ochre',
      };
    if (ui && fields.kind === 'rect')
      return { ...fields, texture: muestrasDeSuelo.texture };
    return fields;
  }
  function selectionTitle(zone) {
    const preview = pasadoresDeZona.draft;
    const n = (preview?.id === zone.id ? preview : zone).cells.length;
    return (
      byKind(zone.kind, zone.pigment).label +
      ' · ' +
      n +
      (n === 1 ? ' losa' : ' losas')
    );
  }
  function highlight() {
    if (!ui) return;
    for (const entry of samples)
      entry.b.setAttribute('aria-pressed', String(selected === entry.choice));
    for (const entry of shapes)
      entry.b.setAttribute(
        'aria-pressed',
        String(api.shape.value === entry.value)
      );
    const a = api.get();
    fold.hidden = !a || !!tool;
    if (!a || tool || draft) compact(false);
    const erasing = tool?.fields.paint === 'erase';
    const replacing = !!a && exchange;
    ui.panel.toggleAttribute('data-intercambio', replacing);
    api.add.hidden = !!a;
    api.add.textContent = 'Pintar';
    ui.edit[1].hidden = ui.edit[2].hidden = bin.hidden = !a;
    cutTool.hidden = !!a;
    swap.hidden = !a;
    swap.textContent = replacing ? 'Cancelar' : 'Material';
    swap.setAttribute('aria-pressed', String(replacing));
    entryLabel.hidden = !a;
    entryLabel.textContent = replacing
      ? 'Elige el nuevo material'
      : 'Pintar otra zona';
    grid.setAttribute(
      'aria-label',
      replacing ? 'Sustituir material' : 'Pintar una zona nueva'
    );
    for (const entry of samples)
      entry.b.title =
        (replacing ? 'Cambiar a ' : 'Pintar ') + entry.choice.label;
    showLayers();
    api.help.textContent = replacing
      ? 'La zona conservará su nombre y su forma.'
      : a
        ? 'Mueve por el centro, ajusta las esquinas o trae la zona aquí para retirarla.'
        : 'Elige una muestra para pintar o toca una zona para editarla.';

    muestrasDeSuelo.reveal(!tool && selected.kind === 'rect');
    ui.panel.dataset.material = selected.kind;
    const orient = tool
      ? tool.fields.kind === 'stairs'
      : selected.kind === 'stairs';
    ui.facing.hidden = !orient;
    finishBar.hidden = !orient || !cartografiaDirigida.ilustrado;
    for (const b of finishBar.children)
      b.setAttribute(
        'aria-pressed',
        String((b.dataset.papel === 'si') === imprinted)
      );
    if (tool && orient && ui.facing.parentNode !== api.title)
      api.title.insertBefore(ui.facing, live);
    if (!tool && ui.facing.parentNode !== ui.form)
      ui.form.insertBefore(ui.facing, ui.summary);
    ui.panel.toggleAttribute('data-selected', !!a);
    ui.panel.toggleAttribute('data-preview', !!draft);
    caption.textContent = erasing
      ? 'Goma'
      : tool || draft
        ? selected.label
        : a
          ? selectionTitle(a)
          : 'Losetas de zona';
    caption.title = caption.textContent;
    api.toggle.title =
      'Zonas (Z) · Pulsa para elegir o arrastra ' +
      selected.label +
      ' al tablero';
    api.title
      .querySelector('button:last-child')
      .setAttribute('aria-label', tool ? 'Cancelar trazo' : 'Cerrar zonas');
    ui.hint.textContent = batch
      ? 'Vista previa · Cierra para cancelar'
      : erasing
        ? tool.fields.id
          ? 'Borra sólo en la zona elegida'
          : 'Borra la capa superior de cada losa'
        : tool?.fields.paint === 'add'
          ? 'Amplía la zona'
          : 'Traza sobre el mapa';
    api.add.setAttribute('aria-label', 'Trazar ' + selected.label);
    for (const c of [ui.name, api.add]) c.disabled = !!tool;
    ui.facing.disabled = !!tool && !orient;
    showLayout();
  }
  function sync(zone) {
    if (!ui) return;
    draft = null;
    saved = zone;
    exchange = false;
    if (zone) {
      selected = byKind(zone.kind, zone.pigment);
      if (zone.kind === 'stairs') imprinted = zone.pigment === 'chalk';
      if (zone.kind === 'rect') muestrasDeSuelo.set(zone.texture);
    }
    ui.kind.value = selected.kind;
    highlight();
    if (
      zone &&
      !tool &&
      (innerHeight < 680 || (camaraLibre.activa && innerWidth <= 650))
    )
      compact(true);
  }
  function compact(yes) {
    ui.panel.toggleAttribute('data-recogido', yes);
    fold.textContent = yes ? 'Editar' : 'Recoger';
    fold.setAttribute('aria-expanded', String(!yes));
    if (yes) ui.panel.scrollTop = 0;
    showLayout();
  }
  let exchange = false,
    swap,
    writing = null,
    entryLabel,
    bin,
    cutTool;
  const fresh = () => {
    exchange = false;
    if (api.get()) api.clear();
  };
  function choose(choice, apply = true) {
    selected = choice;
    ui.kind.value = choice.kind;
    const a = api.get();
    exchange = false;
    if (apply && a) {
      // Una orden para el acabado. El nombre tiene su propia edición y
      // jamás sobreescribe una modificación simultánea de la superficie.
      const fields = paint({
        id: a.id,
        kind: choice.kind,
        facing: ui.facing.value,
      });
      if (!['stairs', 'water'].includes(choice.kind) && a.kind !== choice.kind)
        fields.pigment = 'ochre';
      draft = fields;
      direccion.mandar('util.area', fields).finally(() => {
        if (draft !== fields) return;
        draft = null;
        if (api.get()?.id === fields.id) sync(api.get());
        else highlight();
      });
    }
    highlight();
  }
  function finishName() {
    const a = api.get(),
      value = ui.name.value.trim();
    if (!a || writing?.id !== a.id || a.name === value) {
      writing = null;
      return;
    }
    writing = null;
    const id = a.id;
    ui.name.value = value;
    direccion.mandar('util.area', { id, name: value }).finally(() => {
      if (writing || api.get()?.id !== id) return;
      ui.name.value = api.get().name || '';
      highlight();
    });
  }
  function inside(e, node) {
    if (!node || node.hidden) return false;
    const box = node.getBoundingClientRect();
    return (
      e.clientX >= box.left &&
      e.clientX < box.right &&
      e.clientY >= box.top &&
      e.clientY < box.bottom
    );
  }
  function binHover(e, moved) {
    if (!ui || !isOpen()) return false;
    ui.panel.toggleAttribute('data-al-borde', !!moved);
    const over = !!(
      e &&
      moved &&
      inside(e, ui.panel.querySelector('.devolver-zona'))
    );
    ui.panel.toggleAttribute('data-retirar', over);
    return over;
  }
  function putAway(e, moved) {
    const over = binHover(e, moved);
    const canceled = !!(moved && inside(e, ui.panel));
    binHover(null, false);
    return over ? 'remove' : canceled ? 'cancel' : null;
  }

  function point(e) {
    const above = document.elementFromPoint(e.clientX, e.clientY);
    if (
      !above ||
      ui.panel.contains(above) ||
      above.closest('button, input, select, dialog')
    )
      return null;
    const hit = camaraLibre.puntoEnMano(e.clientX, e.clientY, 0)?.p;
    if (
      !hit ||
      hit.x < 0 ||
      hit.y < 0 ||
      hit.x >= view.cols ||
      hit.y >= view.rows
    )
      return null;
    const i = Math.floor(hit.x),
      j = Math.floor(hit.y);
    return view.portrait
      ? { x: columns - 1 - j, y: rows - 1 - i }
      : { x: i, y: j };
  }
  function startDrag(e, choice, fromHandle = false) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      gesture ||
      tool ||
      !camaraLibre.volumen
    )
      return;
    // Capturar en la caja, que continúa visible al retirarse las muestras.
    gesture = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      touch: e.pointerType === 'touch',
      fromHandle,
      choice,
      drag: false,
    };
    ui.panel.setPointerCapture(e.pointerId);
  }
  function stopDrag() {
    const a = gesture;
    gesture = null;
    if (a) clearTimeout(a.timer);
    if (a && ui?.panel.hasPointerCapture(a.id))
      ui.panel.releasePointerCapture(a.id);
    return a;
  }
  function drag(e) {
    const a = gesture;
    if (!a || e.pointerId !== a.id) return;
    if (!a.drag) {
      if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < 7) return;
      a.drag = true;
      fresh();
      choose(a.choice, false);
      api.start('replace');
    }
    if (!tool) {
      stopDrag();
      return;
    }
    e.preventDefault();
    const last = a.last;
    a.cursor = rawBoardPoint(e.clientX, e.clientY);
    a.last = point(e);
    if (a.fixed) direccion.pincelDeZona(a.last);
    else {
      // Pasar por las losas de camino a otra no deja un trazo involuntario.
      // Una pausa en la losa de arranque fija el origen para seguir pintando.
      ui.hint.textContent = 'Suelta una losa o mantén para trazar';
      if (a.last?.x !== last?.x || a.last?.y !== last?.y) {
        clearTimeout(a.timer);
        if (a.last)
          a.timer = setTimeout(() => {
            if (gesture !== a || !tool) return;
            a.fixed = true;
            ui.hint.textContent = 'Desliza para ampliar el trazo';
            direccion.pincelDeZona(a.last);
          }, 184);
      }
      visualDirty = true;
    }
  }
  function drop(e) {
    if (!gesture || gesture.id !== e.pointerId) return;
    const a = stopDrag();
    e.preventDefault();
    if (!a.drag) return pick(a.choice);
    const target = point(e);
    direccion.pincelDeZona(target, true);
    if (!target && a.fromHandle) api.toggleLayer(false);
  }
  function pick(q) {
    if (api.get() && exchange) {
      choose(q);
      return;
    }
    fresh();
    choose(q, false);
    if (q.kind !== 'rect') api.start('replace');
  }
  function cancel() {
    pull = null;
    const a = stopDrag();
    if (a?.drag || tool) api.arm(null);
    if (a?.fromHandle && isOpen()) api.toggleLayer(false);
    draft = null;
    if (ui && api.get()) sync(api.get());
    showLayout();
  }
  function toggle(open) {
    if (!ui) return;
    if (open) {
      if (!$('regla-pliego').hidden) $('regla-cerrar').click();
      openAt = performance.now();
    } else {
      stopDrag();
      pasadoresDeZona.stop();
      binHover(null, false);
      layout = null;
      draft = null;
    }
    document.body.toggleAttribute('data-muestrario', open);
    showLayout();
  }
  function drawing(intent) {
    if (!ui) return;
    if (intent !== tool) batch = null;
    tool = intent?.op === 'playtest-mark' ? intent : null;
    draft = null;
    ui.panel.toggleAttribute('data-trazo', !!tool);
    if (tool) {
      ui.panel.insertBefore(shapeBar, ui.hint);
      ui.panel.insertBefore(finishBar, ui.hint);
      ui.panel.scrollTop = 0;
    } else {
      grid.after(shapeBar, finishBar);
    }
    if (!isOpen()) toggle(false);
    updateStrokes();
    highlight();
  }
  // La unión vive en el puesto del máster. Un trazo que cruza otro sólo
  // aporta sus celdas nuevas, de modo que atrás nunca agujerea el anterior.
  function updateStrokes() {
    strokeBar.hidden = !tool;
    join.hidden = !!batch;
    undoStroke.hidden = commitStrokes.hidden = !batch;
    undoStroke.disabled = commitStrokes.disabled = !batch?.cells.size;
    ui.panel.toggleAttribute('data-boceto', !!batch);
    showLayout();
  }
  function beginStrokes() {
    if (!tool || batch || direccion.pintando()) return;
    batch = { cells: new Map(), changes: [] };
    updateStrokes();
    highlight();
    canvas.focus({ preventScroll: true });
  }
  function undoLocal() {
    if (!batch?.changes.length || direccion.pintando()) return;
    for (const key of batch.changes.pop()) batch.cells.delete(key);
    updateStrokes();
  }
  function merge(cells, intent, stroke, end) {
    const added = [];
    for (const p of marcasMesa.cells(intent, stroke, end)) {
      const key = p[0] + ',' + p[1];
      if (cells.has(key)) continue;
      cells.set(key, p);
      added.push(key);
    }
    return added;
  }
  function collect(intent, stroke, end) {
    if (!batch || intent !== tool) return false;
    const keys = merge(batch.cells, intent, stroke, end);
    if (keys.length) batch.changes.push(keys);
    updateStrokes();
    return true;
  }
  function trazo(intent, stroke, c) {
    if (!batch || intent !== tool) return stroke ? { intent, stroke, c } : null;
    const cells = stroke ? new Map(batch.cells) : batch.cells;
    if (stroke) merge(cells, intent, stroke, c);
    return cells.size
      ? {
          intent: { ...intent, shape: 'brush' },
          stroke: { cells, last: stroke?.last },
          c: null,
        }
      : null;
  }
  function applyStrokes() {
    if (!batch?.cells.size || direccion.pintando()) return;
    const all = trazo(tool, null, null);
    api.arm(null);
    marcasMesa.complete(all.intent, all.stroke, null);
  }
  // El tirador conserva el acabado elegido. Hasta despegar la loseta sólo
  // hay un clic normal, de modo que siguen funcionando teclado y lector.
  function prepareHandle(handle) {
    const release = (e) => {
      if (pull?.pointerId === e.pointerId) pull = null;
    };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
      handle.addEventListener(ev, release);
    handle.addEventListener('pointerdown', (e) => {
      if (
        !camaraLibre.volumen ||
        !e.isPrimary ||
        e.button !== 0 ||
        isOpen() ||
        gesture ||
        tool ||
        direccion.herramienta() ||
        heldDie ||
        benchGrip ||
        peanasDirigidas.ocupada ||
        camaraLibre.manoOcupada
      )
        return;
      pull = e;
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', (e) => {
      const start = pull;
      if (
        !start ||
        start.pointerId !== e.pointerId ||
        Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) < 9
      )
        return;
      pull = null;
      if (!camaraLibre.volumen || isOpen() || direccion.herramienta()) return;
      api.toggleLayer(true);
      startDrag(start, selected, true);
      drag(e);
    });
  }
  // El cabezal deja pasar los botones. Al separar la caja del canto se
  // conserva el lado que eligió la mano, incluso al recoger el estuche.
  function encajarCaja(title, panel) {
    let grip = null;
    title.title =
      'Arrastra para cambiar de esquina. Doble clic para volver al inicio.';
    title.addEventListener('pointerdown', (e) => {
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        e.target.closest('button,select') ||
        gesture
      )
        return;
      const r = panel.getBoundingClientRect();
      grip = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        left: r.left,
        top: r.top,
        w: r.width,
        h: r.height,
      };
      title.setPointerCapture(e.pointerId);
    });
    title.addEventListener('pointermove', (e) => {
      if (grip?.id !== e.pointerId) return;
      const g = grip,
        dx = e.clientX - g.x,
        dy = e.clientY - g.y;
      if (!g.moved && Math.hypot(dx, dy) < 5) return;
      e.preventDefault();
      g.moved = true;
      g.l = clamp(g.left + dx, 4, innerWidth - g.w - 4);
      g.t = clamp(g.top + dy, 4, innerHeight - g.h - 4);
      panel.style.setProperty('--pos-x', g.l + 'px');
      panel.style.setProperty('--pos-y', g.t + 'px');
      panel.setAttribute('data-grip', '');
      showLayout();
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
      title.addEventListener(ev, (e) => {
        if (e.pointerId !== grip?.id) return;
        const g = grip;
        grip = null;
        panel.removeAttribute('data-grip');
        if (g.moved && ev === 'pointerup') {
          panel.dataset.ancla =
            (g.l + g.w / 2 < innerWidth / 2 ? 'o' : 'e') +
            (g.t + g.h / 2 < innerHeight / 2 ? 'n' : 's');
        }
        showLayout();
      });
    title.addEventListener('dblclick', (e) => {
      if (!e.target.closest('button,select')) {
        delete panel.dataset.ancla;
        showLayout();
      }
    });
  }
  function mount(form, actions) {
    if (!camaraLibre.compatible) return;
    ui = form;
    api = actions;
    const { panel, kind, facing, name, undo, hint, edit } = ui;
    const { shape, help, add, title, controls, toggle } = api;
    panel.classList.add('cantera');
    panel.setAttribute('aria-label', 'Muestrario de zonas');
    toggle.setAttribute('aria-keyshortcuts', 'Z');
    toggle.title = 'Trazar y editar zonas (Z)';
    toggle.setAttribute('aria-controls', panel.id);
    toggle.classList.add('tirador-zonas');
    prepareHandle(toggle);
    for (const ev of ['pointerenter', 'pointerleave', 'focus', 'blur'])
      toggle.addEventListener(ev, () => {
        visualDirty = true;
      });
    caption = title.querySelector('strong');
    const close = title.querySelector('button');
    fold = button('Recoger', () =>
      compact(!panel.hasAttribute('data-recogido'))
    );
    fold.className = 'plegar-vetas';
    fold.hidden = true;
    title.insertBefore(fold, close);
    close.textContent = '×';
    close.title = 'Cerrar zonas · Esc';
    close.addEventListener(
      'click',
      (e) => {
        if (tool) {
          e.stopImmediatePropagation();
          cancel();
        }
      },
      { capture: true }
    );
    for (const entry of list)
      if (!api.names[entry.kind]) {
        kind.append(new Option(entry.label, entry.kind));
        api.names[entry.kind] = entry.label;
      }
    kind.value = selected.kind;
    kind.onchange = () =>
      choose(byKind(kind.value, kind.value === 'water' ? 'moss' : null));
    facing.addEventListener('change', () => {
      if (tool?.fields.kind === 'stairs') {
        tool.fields.facing = facing.value;
        visualDirty = true;
      } else choose(selected);
    });
    shape.value = 'brush';
    shape.addEventListener('change', highlight);
    grid = document.createElement('div');
    grid.className = 'vetas';
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'Terrenos');
    for (const q of list) {
      const b = button(q.label, (e) => {
        if (e.detail === 0 || !camaraLibre.volumen) pick(q);
      });
      b.dataset.roca = q.code;
      b.title = q.label + ' · Arrastra al mapa o pulsa para elegir';
      if (q.code === 11) {
        b.title = 'Agua sin rocas ni vegetación';
        b.setAttribute('aria-label', 'Agua sin rocas');
      } else if (q.kind === 'water')
        b.setAttribute('aria-label', 'Agua · ' + q.label);
      const well = document.createElement('i');
      well.setAttribute('aria-hidden', 'true');
      b.prepend(well);
      grid.append(b);
      samples.push({ b, choice: q, well });
      b.addEventListener('pointerdown', (e) => startDrag(e, q));
    }
    shapeBar = document.createElement('div');
    shapeBar.className = 'puntas';
    shapeBar.setAttribute('role', 'group');
    shapeBar.setAttribute('aria-label', 'Forma del trazo');
    for (const [key, label] of forms) {
      const b = button(label, () => {
        shape.value = key;
        if (tool && !direccion.pintando()) tool.shape = key;
        highlight();
      });
      b.dataset.forma = key;
      b.title = label;
      const symbol = document.createElement('i');
      symbol.setAttribute('aria-hidden', 'true');
      b.prepend(symbol);
      shapeBar.append(b);
      shapes.push({ b, value: key });
    }
    kind.classList.add('opcion-nativa');
    shape.classList.add('opcion-nativa');
    ui.form.prepend(grid);
    layerBox = document.createElement('div');
    layerBox.className = 'capas-zona';
    layerBox.hidden = true;
    layerPlace = document.createElement('b');
    layerMenu = document.createElement('select');
    layerMenu.setAttribute('aria-label', 'Capas de esta losa');
    layerMenu.addEventListener('change', () =>
      api.selectLayer(layerMenu.value)
    );
    const cycle = button('Otra capa', nextLayer);
    cycle.title = 'Siguiente capa · También puedes tocar la losa otra vez';
    layerBox.append(layerPlace, layerMenu, cycle);
    ui.form.prepend(layerBox);
    ui.form.insertBefore(shapeBar, name);
    finishBar = document.createElement('div');
    finishBar.className = 'acabado-escalera puntas';
    finishBar.setAttribute('role', 'group');
    finishBar.setAttribute('aria-label', 'Acabado de la escalera');
    finishBar.hidden = true;
    for (const art of [false, true]) {
      const b = button(art ? 'Dibujo del mapa' : 'Piedra', () => {
        if (direccion.pintando()) return;
        imprinted = art;
        if (tool?.fields.kind === 'stairs') {
          tool.fields.pigment = art ? 'chalk' : 'ochre';
          highlight();
        } else choose(selected);
      });
      b.dataset.papel = art ? 'si' : 'no';
      b.title = art
        ? 'Levanta la ilustración original en cada peldaño'
        : 'Talla peldaños con bordes de caliza';
      finishBar.append(b);
    }
    ui.form.insertBefore(finishBar, name);
    muestrasDeSuelo.mount(
      ui.form,
      button,
      () => choose(byKind('rect')),
      api.notice,
      () => api.get()?.id
    );

    // El buril de material solo queda armado si se pulsa expresamente.
    // Una muestra normal siempre inicia un terreno aparte, incluso si
    // otra capa sigue seleccionada bajo el puntero.
    swap = button('Cambiar', () => {
      exchange = !exchange;
      compact(false);
      highlight();
    });
    swap.className = 'intercambio';
    swap.setAttribute('aria-label', 'Cambiar material');
    swap.title = 'Elegir otro material para esta zona';
    const boxName = document.createElement('label');
    boxName.className = 'nombre-grabado';
    const legend = document.createElement('span');
    legend.textContent = 'Nombre';
    boxName.append(legend, name);
    ui.form.insertBefore(boxName, grid);
    controls.prepend(swap);
    ui.form.insertBefore(controls, grid);
    entryLabel = document.createElement('div');
    entryLabel.className = 'destino-roca';
    ui.form.insertBefore(entryLabel, grid);
    name.autocomplete = 'off';
    name.placeholder = 'Opcional';
    name.addEventListener(
      'focus',
      () => (writing = { id: api.get()?.id, prior: name.value })
    );
    name.addEventListener('blur', finishName);
    name.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.stopPropagation();
        e.preventDefault();
        if (e.key === 'Escape') {
          name.value = writing?.prior || '';
          writing = null;
        }
        name.blur();
        canvas.focus({ preventScroll: true });
      }
    });
    const row = document.createElement('div');
    row.className = 'marks-actions utensilios';
    ui.form.insertBefore(row, help);
    undo.classList.add('rehacer');
    undo.textContent = 'Deshacer';
    undo.title = 'Deshacer el último gesto · Ctrl + Z';
    undo.setAttribute('aria-label', 'Deshacer');
    const [old, extend, erase, remove] = edit;
    old.remove();
    extend.textContent = '+ Losas';
    extend.className = 'sumar';
    extend.title = 'Pinta más losas de esta misma zona';
    erase.textContent = 'Goma';
    erase.setAttribute('aria-label', 'Goma');
    erase.className = 'goma';
    erase.title = 'Quita losas solo de esta zona';
    bin = remove;
    bin.className = 'quitar-zona';
    bin.textContent = 'Retirar';
    bin.title = 'Arrastra la zona al estuche o pulsa Supr';
    bin.setAttribute('aria-label', 'Retirar zona');
    cutTool = button('Goma', () => {
      api.arm({
        op: 'playtest-mark',
        fields: { paint: 'erase' },
        shape: shape.value,
      });
    });
    cutTool.title = 'Quita solo la capa superior de cada losa';
    cutTool.className = 'goma';
    row.append(extend, erase, cutTool, undo, bin);
    ui.details.remove();
    add.title = 'Trazar una zona nueva';
    controls.classList.add('trazar');
    const slot = document.createElement('div');
    slot.className = 'devolver-zona';
    slot.textContent = 'Suelta aquí para retirar la zona';
    panel.append(slot);

    live = document.createElement('span');
    live.className = 'cuenta';
    live.setAttribute('role', 'status');
    title.insertBefore(live, close);
    strokeBar = document.createElement('div');
    strokeBar.className = 'marks-actions trazos';
    strokeBar.hidden = true;
    join = button('Unir trazos', beginStrokes);
    join.className = 'unir-trazos';
    join.title = 'Prepara varias pasadas antes de modificar el tablero';
    undoStroke = button('Deshacer trazo', undoLocal);
    undoStroke.title = 'Quitar sólo el último trazo · Ctrl + Z';
    commitStrokes = button('Aplicar', applyStrokes);
    commitStrokes.className = 'marks-primary';
    commitStrokes.title = 'Aplicar todos los trazos · Ctrl + Intro';
    strokeBar.append(join, undoStroke, commitStrokes);
    hint.after(strokeBar);

    encajarCaja(title, panel);
    panel.addEventListener('pointermove', drag);
    panel.addEventListener('pointerup', drop);
    for (const ev of ['pointercancel', 'lostpointercapture'])
      panel.addEventListener(ev, (e) => {
        if (gesture?.id === e.pointerId) cancel();
      });
    window.addEventListener('blur', () => {
      if (gesture || pull) cancel();
    });
    panel.addEventListener('scroll', showLayout, { passive: true });
    const observer = new ResizeObserver(showLayout);
    for (const e of [panel, grid, shapeBar, controls]) observer.observe(e);
    window.addEventListener('resize', showLayout);
    new MutationObserver(() => {
      if (isOpen() && !$('regla-pliego').hidden) api.toggleLayer(false);
    }).observe($('regla-pliego'), { attributeFilter: ['hidden'] });
    showLayout();
  }
  function needsSync(z, lastId, selectedId) {
    if (!ui) return !z || lastId !== selectedId;
    if (!z) return !!lastId;
    if (lastId !== selectedId) return true;
    if (!isOpen() || tool || draft || !saved || ui.name.value !== saved.name)
      return false;
    return (
      z.kind !== saved.kind ||
      z.pigment !== saved.pigment ||
      z.texture !== saved.texture ||
      z.name !== saved.name ||
      z.facing !== saved.facing ||
      z.cells.length !== saved.cells.length
    );
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        !ui ||
        !camaraLibre.volumen ||
        e.altKey ||
        e.defaultPrevented ||
        e.target.closest?.('input,textarea,select,[contenteditable="true"]') ||
        document.querySelector('dialog[open]') ||
        masterKit.isOpen()
      )
        return;
      const open = isOpen();
      const key = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) {
        if (open && batch && !e.shiftKey && (key === 'z' || key === 'enter')) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) (key === 'z' ? undoLocal : applyStrokes)();
          return;
        }
        if (
          open &&
          key === 'z' &&
          !e.shiftKey &&
          !tool &&
          !gesture &&
          !ui.undo.hidden
        ) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) api.restore();
        }
        return;
      }
      if (
        key === 'z' &&
        !e.repeat &&
        !heldDie &&
        !benchGrip &&
        !peanasDirigidas.ocupada
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (open || !direccion.herramienta()) api.toggleLayer(!open);
        return;
      }
      if (!open) return;
      if (key === 'escape' && pasadoresDeZona.resizing) {
        e.stopImmediatePropagation();
        e.preventDefault();
        pasadoresDeZona.stop();
        return;
      }
      if (key === 'escape' && exchange) {
        e.stopImmediatePropagation();
        e.preventDefault();
        exchange = false;
        highlight();
        return;
      }
      if (key === 'escape') {
        e.stopImmediatePropagation();
        e.preventDefault();
        if (tool || gesture) {
          camaraLibre.liberar();
          cancel();
        } else if (api.get()) {
          api.cancel();
          api.clear();
        } else api.toggleLayer(false);
      } else if (!tool && (key === 'delete' || key === 'backspace')) {
        e.stopImmediatePropagation();
        e.preventDefault();
        if (!e.repeat && api.get()) api.remove();
      }
    },
    true
  );

  const lining = { lining: [31, 63, 56], wideLining: true };
  function locate(el, root) {
    const r = el.getBoundingClientRect();
    const x = r.left - root.left,
      y = r.top - root.top,
      w = r.width,
      h = r.height;
    return { x, y, w, h, cx: x + w * 0.5, cy: y + h * 0.5 };
  }
  function measure() {
    const root = ui.panel.getBoundingClientRect(),
      w = root.width,
      h = root.height;
    if (w < 1 || h < 1) return null;
    const stones = tool
      ? []
      : samples
          .map((entry) => ({ ...locate(entry.well, root), q: entry.choice }))
          .filter((q) => q.h > 0 && q.y > 2 && q.y + q.h < h - 3);
    const frame = locate(grid, root),
      head = locate(api.title, root);
    const sig = [
      w,
      h,
      frame.y,
      frame.h,
      head.y,
      head.h,
      ...stones.flatMap((q) => [q.x, q.y, q.w, q.h]),
    ].join('/');
    const { x, y } = rawBoardPoint(root.x, root.y);
    return { x, y, w, h, head, stones, field: frame, sig };
  }
  function marquetry(g, r) {
    const { blend, brass, rivet } = tallerNogal;
    const { w, h, head, stones, field } = r;
    const line = (x, y, w, h, c, color, weight = 1) => {
      chamfer(g, x, y, w, h, c);
      g.strokeStyle = color;
      g.lineWidth = weight;
      g.stroke();
    };
    paintJoineryStock(g, 0, 0, w, h);
    g.fillStyle = '#170f0b2b';
    g.fillRect(0, 0, w, h);
    line(2, 2, w - 4, h - 4, 9, '#201309', 2.8);
    line(3, 3, w - 6, h - 6, 9, blend(g, 0, 0, w, h, brass), 1.2);
    line(6, 6, w - 12, h - 12, 7, '#130b07', 2.2);
    const y = field.h ? field.y + field.h + 2 : head.y + head.h;
    g.save();
    chamfer(g, 7, 7, w - 14, h - 14, 6);
    g.clip();
    g.drawImage(dyedLining(lining), 7, 7, w - 14, y - 7);
    g.fillStyle = blend(g, 0, 7, 0, y, [
      '#071c18bf',
      '#192d286b',
      '#0d14123e',
      '#090e0dd6',
    ]);
    g.fillRect(7, 7, w - 14, y - 7);
    for (const j of [head.y + head.h, y])
      if (j > 4) {
        g.fillStyle = '#160f08da';
        g.fillRect(5, j - 1, w - 10, 3);
        g.fillStyle = blend(g, 0, 0, w, 0, brass);
        g.fillRect(5, j - 0.35, w - 10, 1.35);
      }
    for (const q of stones) {
      const f = 4;
      chamfer(g, q.x - f, q.y + 1, q.w + f * 2, q.h + f + 2, 4);
      g.fillStyle = '#0a0907db';
      g.fill();
      line(q.x - f, q.y + 1, q.w + f * 2, q.h + f + 2, 4, '#c9b37968', 0.87);
      const grad = g.createLinearGradient(0, q.y, 0, q.y + q.h + 9);
      grad.addColorStop(0, '#000000da');
      grad.addColorStop(0.85, '#181714cc');
      grad.addColorStop(1, '#00000026');
      chamfer(g, q.x + 1, q.y + 5, q.w + f, q.h + f + 2, 4);
      g.fillStyle = grad;
      g.fill();
    }
    g.restore();
    for (const x of [10.5, w - 10.5])
      for (const y of [10.5, h - 10.5]) rivet(g, x, y, 1.93, true);
  }
  function sample(t, q, tex, fraction) {
    const { code } = q.q;
    const pilot = code === selected.code;
    const point = vec(q.x, q.y + 2, 0.8 + (3 + (pilot ? 5.7 : 0)) * fraction);
    const basis = [q.w, 0, 0, 0, q.h, 0, 0, 0, q.w * 0.9];
    const opt = {
      folio: true,
      tray: true,
      block: true,
      sample: code,
      brass: true,
      noShadow: true,
    };
    miniature(t, q.q, point, basis, opt, tex);
  }
  function tirador(t, spindle, k, hot) {
    if (gesture?.drag && gesture.fromHandle) return;
    const basis = volumen.spin(hot ? 0.075 : -0.137, 0.317 * k);
    const point = spindle.vsub(volumen.matrix(vec(0.5, 0.5, -0.211), basis));
    miniature(
      t,
      selected,
      point,
      basis,
      { sample: selected.code, brass: true },
      t.skin(stone(2), () => stone(2))
    );
  }
  function miniature(t, choice, point, basis, opt, tex) {
    const { box, plane, border } = volumen;
    const { code } = choice;
    const key = 'muestra/' + code + '/' + view.portrait + '/' + ui.facing.value;
    const slab = t.mesh('calce-muestra', (poly) => {
      const path = box(0.951, 0.951, 0.072, 0.0245, 0.0245);
      const uv = (v) => ({ x: v.x, y: v.y });
      plane(poly, [path], 0, uv, 8);
      border(
        poly,
        path,
        [
          [0, 0],
          [0.017, -0.024, 12],
          [0.017, -0.081, 12],
          [0.019, -0.088, 19],
          [0.019, -0.111, 19],
          [0.012, -0.12, 4],
          [0.012, -0.155, 4],
          [0.021, -0.17, 19],
          [0.021, -0.2, 19],
        ],
        19,
        false,
        uv
      );
    });
    let skin = tex;
    if (code === 10) {
      const im = muestrasDeSuelo.surface;
      skin = im
        ? t.skin(im, () => im)
        : t.surface(
            'marca-muestra-zona',
            true,
            144,
            144,
            (g) => {
              g.drawImage(stone(2), 0, 0, 144, 144);
              g.scale(144, 144);
              g.fillStyle = '#e2bc6757';
              g.strokeStyle = '#eec881';
              g.lineWidth = 0.035;
              g.fillRect(0.1, 0.1, 0.8, 0.8);
              g.setLineDash([0.1, 0.048]);
              g.strokeRect(0.1, 0.1, 0.8, 0.8);
            },
            1
          );
    }
    t.add(slab, skin, point, basis, opt);
    if (code === 9) {
      const cluster = t.mesh(key, (poly) =>
        relieveDeZonas.thorns(poly, new Set([0]), true)
      );
      t.add(cluster, tex, point, basis, opt);
    }
    if ([1, 2, 3, 5].includes(code)) {
      const unit = {
        x: 1,
        y: 2,
        mask: 15,
        kind: code === 5 ? 1 : code,
        cool: code === 5,
        facing: ui.facing.value,
      };
      const model = t.mesh(key, (poly) => {
        poly.lean = true;
        relieveDeZonas.sculpt(poly, new Map([[0, unit]]));
      });
      const stock = relieveDeZonas.paper('caliza', t) || stone(4);
      t.add(
        model,
        t.skin(stock, () => stock),
        point,
        basis,
        opt
      );
    }
  }
  let adjusting = false;
  function build(t) {
    if (!isOpen() || !camaraLibre.volumen) {
      layout = null;
      return;
    }
    if (dirty || !layout) {
      layout = measure();
      dirty = false;
    }
    if (!layout) return;
    const { w, h, stones, sig } = layout;
    const { box, plane, border, tube, ringPath } = volumen;
    const panel = t.surface(
      'paño-muestras',
      sig,
      w,
      h,
      (g) => marquetry(g, layout),
      2
    );
    const model = t.mesh('gaveta/' + sig, (poly) => {
      const path = box(w, h, 10);
      plane(poly, [path], 0, (p) => ({ x: p.x / w, y: p.y / h }), 35);
      border(poly, path, [
        [0, 0],
        [0.94, -1.7, 19],
        [0.94, -4.1, 10],
        [1.27, -4.83, 19],
        [0.82, -8.46, 10],
        [0.55, -9.41, 4],
      ]);
      const bar = layout.head;
      if (bar.cy > 8) {
        const points = ringPath(bar.x + bar.w - 21, bar.cy, 13, 28);
        tube(
          poly,
          [...points, points[0]].map((p) => vec(p.x, p.y, 0.9)),
          1.26,
          19,
          7
        );
      }
    });
    t.add(model, panel, vec(0, 0, 0), undefined, {
      folio: true,
      tray: true,
      brass: true,
    });
    const step = reduced.matches
      ? 1
      : clamp((performance.now() - openAt) / 206, 0, 1);
    // El Patio limpia visualDirty al salir de render(). Solicitar el siguiente
    // paso después de esa limpieza, incluso si nadie mueve el puntero.
    if (step < 1) queueMicrotask(showNextFrame);
    const tex = t.skin(stone(2), () => stone(2));
    for (const q of stones) sample(t, q, tex, 1 - (1 - step) ** 3);
    if (gesture?.drag && gesture.cursor && !gesture.fixed) {
      const { x, y } = gesture.cursor;
      const width = gesture.touch ? 51 : 44;
      const left = clamp(
        x + (gesture.touch ? -width * 0.5 : 13),
        4,
        view.w - width - 5
      );
      const top = y < 90 ? y + 42 : y - (gesture.touch ? 87 : 49);
      sample(
        t,
        {
          x: left - layout.x,
          y: top - layout.y,
          w: width,
          h: width * 0.78,
          q: gesture.choice,
        },
        tex,
        1
      );
    }
    const hand = direccion.trazoDeZona();
    const sizing = pasadoresDeZona.resizing || pasadoresDeZona.waiting;
    if (sizing || adjusting) {
      adjusting = sizing;
      const current = api.get();
      if (current && !tool && !draft) {
        const title = selectionTitle(current);
        if (caption.textContent !== title)
          caption.title = caption.textContent = title;
      }
    }
    let msg = '';
    if (hand) {
      const count = marcasMesa.cells(hand.intent, hand.stroke, hand.c).length;
      msg = count + (count === 1 ? ' losa' : ' losas');
    } else if (pasadoresDeZona.resizing) msg = pasadoresDeZona.measure || '';
    else if (draft) msg = '…';
    if (live.textContent !== msg) live.textContent = msg;
  }
  function showNextFrame() {
    if (isOpen() && camaraLibre.volumen) visualDirty = true;
  }
  function frame(c, onPlane) {
    if (!layout || !isOpen()) return null;
    const { x, y } = layout;
    const u = 1 / c.k,
      v = u / c.q,
      d = u * 0.89;
    const basis = [c.rx * u, c.ry * u, 0, -c.ry * v, c.rx * v, 0, 0, 0, d];
    const origin = onPlane(x, y, 0.345, { ...c, invD: 0 });
    return {
      basis,
      convergence: 0,
      tray: true,
      position: (m) => origin.vadd(volumen.matrix(m.point, basis)),
    };
  }
  return {
    mount,
    binHover,
    putAway,
    collect,
    cancel,
    trazo,
    get pendiente() {
      return !!batch?.cells.size;
    },
    pickLayer,
    touchCell,
    nextLayer,
    tirador,
    alPerderVolumen() {
      if (!ui) return;
      if (gesture || pull || tool) cancel();
      pasadoresDeZona.stop();
      layout = null;
      dirty = true;
    },
    get actual() {
      return ui && view.w > 900 && view.height > 535 ? selected.code : null;
    },
    paint,
    needsSync,
    build,
    frame,
    sync,
    drawing,
    toggle,
    get test() {
      return isOpen() ? pasadoresDeZona.draft || draft : null;
    },
    get installed() {
      return !!ui;
    },
    get showing() {
      return isOpen();
    },
    get point() {
      return gesture?.drag && !gesture.fixed ? gesture.last : null;
    },
  };
})();
