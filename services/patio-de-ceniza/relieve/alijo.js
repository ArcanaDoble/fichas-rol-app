// Las tres ilustraciones pertenecen al catálogo de la Forja. Solo en la
// mesa y en el estuche se sustituyen por su malla a escala de juego.
const piezasDeBotin = new Map([
  ['oro', { name: 'Oro', mesh: 'oro', height: 0.017 }],
  [
    '044025fe6c3955',
    { name: 'Poción', mesh: 'pocion-de-curacion', height: 0.137 },
  ],
  ['910af5c28052e0', { name: 'Vendaje', mesh: 'vendaje', height: 0.108 }],
  ['48cd5d94a6b61d', { name: 'Pergamino', mesh: 'pergamino', height: 0.067 }],
]);

// El maestro puede devolver un objeto que sigue en el suelo. Nunca tomar
// de la bolsa de un puesto ni de la parte de la mesa cubierta por el libro.
function cofreBajoPieza(pos) {
  if (!direccion.esMaster || !camaraLibre.volumen || miradaDeMesa.vista || !pos)
    return null;
  const scene = direccion.estado?.scene;
  return scene?.props.find(
    (p) =>
      p.kind === 'chest' &&
      p.open &&
      !p.hidden &&
      Math.hypot(p.x + (p.dx || 0) - pos.x, p.y + (p.dy || 0) - pos.y) <
        0.37 * Math.min(1.25, p.scale || 1)
  );
}
function piezaAlCofre(end, intent, item) {
  if (
    !end ||
    item?.bearer ||
    item?.hidden ||
    (!item && intent?.type !== 'source')
  )
    return null;
  const source = cofreBajoPieza({
    x: end.x + (end.dx || 0),
    y: end.y + (end.dy || 0),
  });
  if (!source) return null;
  return {
    source,
    instance: direccion.estado.scene.instance,
    ...(item
      ? { action: 'put', key: item.key, id: item.id }
      : { action: 'stock', key: intent.key, delta: 1 }),
  };
}

function reservaDelEstuche(api) {
  const { create, shelfNode, button, foot, ray, stop, scene, board } = api;
  const empty = Object.freeze({});
  let active = false,
    direct = false,
    source = null,
    session = null,
    hand = null,
    wheel = null,
    armed = false,
    portion = 0,
    choice = 'oro',
    spread = 0,
    aim = null,
    writing = false,
    stock = {},
    lastStamp = '';
  const tab = button(
    foot,
    'botin',
    'Botín',
    'Preparar el botín en privado',
    open
  );
  tab.hidden = true;
  const drawer = create(shelfNode, 'div', 'alijo');
  drawer.hidden = true;
  drawer.setAttribute('role', 'group');
  drawer.setAttribute('aria-label', 'Contenido privado del cofre');
  tab.setAttribute('aria-controls', drawer.id);
  const title = create(drawer, 'div', 'alijo-cabecera');
  const badge = create(drawer, 'div', 'alijo-titulo');
  let frameSize = '';
  const back = create(title, 'button', 'alijo-volver', '‹ Piezas');
  const heading = create(title, 'div', 'alijo-nombre');
  const forge = create(title, 'button', 'alijo-forja', 'Forja ›');
  forge.title = 'Buscar otra pieza de la Forja';
  forge.setAttribute('aria-label', forge.title);
  const search = create(title, 'input', 'alijo-buscar');
  search.type = 'search';
  search.placeholder = 'Buscar en la Forja';
  search.setAttribute('aria-label', search.placeholder);
  search.autocomplete = 'off';
  search.enterKeyHint = 'search';
  search.spellcheck = false;
  search.maxLength = 72;
  search.hidden = true;
  const undo = create(title, 'button', 'alijo-deshacer', '↶');
  undo.title = 'Deshacer el último gesto · Ctrl+Z';
  undo.setAttribute('aria-label', 'Deshacer el último gesto');
  const tray = create(drawer, 'div', 'alijo-huecos');
  const none = create(tray, 'div', 'alijo-vacio', 'Ninguna pieza coincide');
  none.hidden = true;
  const tools = create(drawer, 'div', 'alijo-controles');
  const less = create(tools, 'button', 'alijo-menos', '−');
  const counter = create(tools, 'div', 'alijo-indice');
  counter.hidden = true;
  const measure = create(tools, 'div', 'alijo-cantidad');
  measure.tabIndex = 0;
  measure.setAttribute('role', 'slider');
  measure.setAttribute('aria-valuemin', '0');
  measure.setAttribute('aria-valuemax', '9999');
  const countTitle =
    'Desliza para ajustar la cantidad · Flechas o Re Pág y Av Pág';
  measure.title = countTitle;
  const more = create(tools, 'button', 'alijo-mas', '+');
  const lid = create(tools, 'button', 'alijo-tapa', 'Abrir');
  const footnote = create(drawer, 'div', 'alijo-pie');
  const prev = create(footnote, 'button', 'alijo-anterior', '‹');
  const advice = create(footnote, 'div', 'alijo-ayuda');
  const next = create(footnote, 'button', 'alijo-siguiente', '›');
  advice.setAttribute('role', 'status');
  prev.setAttribute('aria-label', 'Piezas anteriores');
  next.setAttribute('aria-label', 'Más piezas');
  let browsing = false;
  const wells = Array.from({ length: 5 }, (_, i) => {
    const node = create(tray, 'button', 'alijo-pieza-' + i);
    const count = create(node, 'span', null, '0');
    const printed = create(node, 'span');
    const detail = create(node, 'small');
    const slot = { node, count, printed, detail };
    node.addEventListener('pointerdown', (e) => {
      if (browsing) book.start(e, i);
      else start(e, slot);
    });
    node.addEventListener('click', (e) => {
      if (browsing) {
        if (!e.detail) book.activate(i);
      } else if (ready() && isEmpty()) send('stock', { delta: 1 }, slot.key);
      else if (!e.detail && ready()) select(slot.key, true);
    });
    return slot;
  });
  const clean = () =>
    active && api.available() && scene()?.instance === session;
  const ready = () => clean() && !writing && !hand && !wheel;
  const current = () => scene()?.reserves?.[source.x + ',' + source.y] || empty;
  const capacity = () => Math.min(9, stock.oro || 0);
  const name = (key) =>
    piezasDeBotin.get(key)?.name || card(key)?.name || 'Pieza';
  // La etiqueta de terciopelo se compone en dos renglones. El libro y
  // el nombre accesible conservan la grafía original de la Forja.
  function inscription(label, short) {
    if (!short) return label;
    const text =
      label.length > 10 && label === label.toUpperCase()
        ? label[0] + label.slice(1).toLowerCase()
        : label;
    return text
      .replace(/^Armadura de cuero (.+)$/i, 'Cuero $1')
      .replace(/^Armadura de (.+)$/i, 'Armadura $1')
      .replace(/^Bálsamo de vitalidad menor$/i, 'Bálsamo menor');
  }
  const card = (key) =>
    direccion.estado?.utiles?.catalog?.find((c) => c.key === key);
  // Al levantar el doble fondo se ve lo que hay en este cofre. Solo
  // si está vacío se ofrecen las tres primeras muestras para llenarlo.
  const basics = [...piezasDeBotin.keys()];
  const isEmpty = () => Object.keys(stock).length === 0;
  function pages() {
    const keys = Object.keys(stock);
    if (!keys.length) return [basics.slice(0, 3)];
    const list = [];
    for (let i = 0; i < keys.length; i += 3) list.push(keys.slice(i, i + 3));
    return list;
  }
  const pageOf = (key) =>
    Math.max(
      0,
      pages().findIndex((s) => s.includes(key))
    );
  const book = ficheroDeBotin({
    create,
    back,
    drawer,
    tools,
    control: more,
    tray,
    search,
    stop,
    slots: wells,
    stock: (key) => stock[key] || 0,
    ready,
    active: () => browsing && active,
    offer,
    refresh,
  });
  const family = {
    weapons: 'Arma',
    objects: 'Objeto',
    armor: 'Armadura',
    accessories: 'Accesorio',
    abilities: 'Habilidad',
  };
  function browse(yes) {
    if (browsing === yes) return;
    browsing = yes;
    drawer.toggleAttribute('data-forja', yes);
    forge.hidden = heading.hidden = lid.hidden = measure.hidden = yes;
    search.hidden = counter.hidden = !yes;
    back.textContent = yes ? '‹ Botín' : direct ? '‹ Mesa' : '‹ Piezas';
    search.value = '';
    if (yes) cancel();
    book.display(yes);
    refresh();
    if (yes) {
      if (!matchMedia('(pointer:coarse)').matches)
        search.focus({ preventScroll: true });
      else wells[0].node.focus({ preventScroll: true });
    } else forge.focus({ preventScroll: true });
  }
  function offer(key, keep = false) {
    if (!key || !ready() || !browsing) return;
    if (stock[key] >= 9999) return book.saved(key, false);
    send('stock', { delta: 1 }, key, keep);
  }
  const spot = (cell) => String.fromCharCode(65 + cell.x) + (cell.y + 1);
  function open(a, quick = false) {
    if (a.kind !== 'chest' || !direccion.esMaster) return;
    direct = quick;
    back.textContent = direct ? '‹ Mesa' : '‹ Piezas';
    source = a;
    active = true;
    lastChange = null;
    session = scene().instance;
    const reserve = current();
    choice = Object.keys(reserve)[0] || 'oro';
    stock = reserve;
    spread = pageOf(choice);
    tab.setAttribute('aria-expanded', 'true');
    shelfNode.dataset.alijo = '';
    $('regla-pliego').dataset.botin = '';
    $('regla-pliego').setAttribute('aria-labelledby', badge.id);
    $('regla-cerrar').setAttribute('aria-label', 'Volver a la mesa');
    drawer.hidden = false;
    for (const n of shelfNode.children) if (n !== drawer) n.inert = true;
    lastStamp = '';
    refresh();
    back.focus({ preventScroll: true });
    visualDirty = true;
  }
  function close(focus = false) {
    if (!active) return;
    if (browsing) browse(false);
    cancel();
    drawer.hidden = true;
    delete shelfNode.dataset.alijo;
    delete $('regla-pliego').dataset.botin;
    $('regla-pliego').setAttribute('aria-labelledby', 'regla-titulo');
    $('regla-cerrar').setAttribute('aria-label', 'Cerrar el mapa');
    badge.textContent = '';
    for (const n of shelfNode.children) if (n !== drawer) n.inert = false;
    active = false;
    lastChange = null;
    source = null;
    session = null;
    stock = {};
    for (const w of wells) {
      w.node.removeAttribute('data-articulo');
      w.node.removeAttribute('title');
      w.node.removeAttribute('aria-label');
      w.count.textContent = '';
      w.printed.textContent = '';
      w.detail.textContent = '';
      w.key = null;
    }
    measure.textContent = heading.textContent = advice.textContent = '';
    tab.setAttribute('aria-expanded', 'false');
    if (focus && direct) $('regla-cerrar').click();
    else if (focus && !tab.hidden) tab.focus({ preventScroll: true });
    direct = false;
    visualDirty = true;
  }
  function hint() {
    if (portion) return 'Separa monedas y toca una losa';
    if (browsing)
      return book.count
        ? 'Toca una pieza para añadirla'
        : 'Prueba con otro nombre';
    if (isEmpty()) return 'Cofre vacío · Toca para añadir';
    if (!source?.open) return 'Abre la tapa para repartir';
    if (armed) return 'Toca una losa libre';
    if (choice === 'oro' && capacity() > 1)
      return 'Arrastra una o toca para repartir';
    return 'Arrastra una pieza al mapa';
  }
  function refresh(msg = '') {
    if (!active) return;
    stock = current();
    const list = pages();
    spread = clamp(spread, 0, list.length - 1);
    if (!list[spread].includes(choice)) choice = list[spread][0];

    const emptyChest = !browsing && isEmpty();
    if (!stock[choice] || !source.open || capacity() < portion) armed = false;
    if (!armed || choice !== 'oro') portion = 0;
    const page = portion ? ['oro'] : browsing ? book.page() : list[spread];
    const count = wheel?.amount ?? stock[choice] ?? 0;
    const stamp = JSON.stringify([
      source.open,
      spot(source),
      stock,
      choice,
      spread,
      armed,
      writing,
      count,
      portion,
      browsing,
      browsing && book.index,
      browsing && book.reading,
      browsing && book.count,
      ...page,
    ]);
    if (stamp !== lastStamp) {
      lastStamp = stamp;
      heading.textContent = portion ? 'Repartir' : 'Privado';
      repartoDeOro.slide(capacity(), portion);
      drawer.toggleAttribute('data-reparto', !!portion);
      drawer.toggleAttribute('data-vacio', emptyChest);
      badge.textContent = browsing
        ? book.caption
        : portion
          ? 'Oro · ×' + stock.oro
          : 'Cofre · ' + spot(source);
      less.disabled = portion
        ? portion === 1
        : browsing
          ? book.count < 2
          : count === 0;
      more.disabled = portion
        ? portion === capacity()
        : browsing
          ? book.count < 2
          : count >= 9999;
      const label = name(choice);
      measure.textContent = portion
        ? 'Sacar ' + portion
        : label.length + String(count).length <= (view.w < 680 ? 7 : 10)
          ? label + ' × ' + count
          : count + (count === 1 ? ' unidad' : ' unidades');
      measure.setAttribute(
        'aria-label',
        portion
          ? 'Monedas que saldrán del cofre'
          : 'Cantidad de ' + (card(choice)?.name || name(choice))
      );
      measure.title = portion ? 'Elige cuántas monedas sacar' : countTitle;
      measure.setAttribute('aria-valuemin', portion ? '1' : '0');
      measure.setAttribute(
        'aria-valuemax',
        String(portion ? capacity() : 9999)
      );
      measure.setAttribute('aria-valuenow', String(portion || count));
      less.setAttribute(
        'aria-label',
        portion
          ? 'Apartar una moneda menos'
          : browsing
            ? 'Pieza anterior'
            : 'Quitar ' + name(choice) + ' de la reserva'
      );
      more.setAttribute(
        'aria-label',
        portion
          ? 'Apartar una moneda más'
          : browsing
            ? 'Pieza siguiente'
            : 'Añadir ' + name(choice) + ' a la reserva'
      );
      lid.textContent = portion ? 'Volver' : source.open ? 'Cerrar' : 'Abrir';
      lid.title = portion
        ? 'Devolver el puñado sin cambiar la reserva'
        : lid.textContent + ' la tapa del cofre en la mesa';
      lid.setAttribute('aria-label', lid.title);
      if (portion) lid.removeAttribute('aria-expanded');
      else lid.setAttribute('aria-expanded', String(!!source.open));
      prev.hidden = next.hidden = !!portion || browsing || list.length <= 1;
      const wide =
        !browsing && page.length === 1 && !piezasDeBotin.has(page[0]);
      tray.style.setProperty('--sitios', String(Math.max(1, page.length)));
      tray.toggleAttribute('data-folio', wide);
      tray.toggleAttribute('data-unica', wide && page.length === 1);
      none.hidden = page.length > 0;
      if (browsing) {
        counter.textContent =
          book.count === 1 ? '1 pieza' : book.count + ' piezas';
      }
      for (const [i, w] of wells.entries()) {
        const key = page[i];
        w.key = key;
        w.node.hidden = !key;
        if (!key) {
          w.node.removeAttribute('data-articulo');
          w.count.textContent =
            w.detail.textContent =
            w.printed.textContent =
              '';
          continue;
        }
        const quantity = key === choice ? count : stock[key];
        w.count.hidden = wide;
        w.count.textContent = !wide && quantity > 1 ? '×' + quantity : '';
        const row = card(key);
        const label = (wide && row?.name) || name(key);
        w.printed.textContent = inscription(label, !browsing && !wide);
        w.detail.hidden = !wide;
        w.detail.textContent =
          wide && row
            ? [
                quantity ? '×' + quantity : '',
                (!quantity || page.length === 1) && family[row.category],
                page.length === 1 && row.rarity,
              ]
                .filter(Boolean)
                .join(' · ')
            : '';
        w.node.dataset.articulo = key;
        w.node.title =
          (browsing || emptyChest ? 'Añadir ' : '') +
          (row?.name || label) +
          ' · ' +
          (stock[key] || 0);
        if (portion)
          w.node.title =
            'Aparta de 1 a ' +
            capacity() +
            ' monedas. Elige la cantidad y toca una losa.';
        w.node.setAttribute('aria-label', w.node.title);
        if (browsing) book.place(w.node, i);
        else w.node.setAttribute('aria-pressed', String(key === choice));
        w.node.toggleAttribute('data-con-reserva', !!stock[key]);
        w.node.toggleAttribute(
          'data-asible',
          !browsing && !!stock[key] && !!source.open
        );
      }
      visualDirty = true;
    }
    if (browsing) book.sync();
    undo.disabled =
      !lastChange ||
      !!portion ||
      $('escena-deshacer').disabled ||
      writing ||
      !!wheel ||
      book.busy;
    advice.textContent = msg || hint();
  }
  function select(key, offer = false) {
    choice = key;
    armed = offer && !!source.open && !!stock[key];
    portion = armed && key === 'oro' && capacity() > 1 ? 1 : 0;
    aim = null;
    const label = name(key);
    refresh(!armed && label.length > 12 ? label : '');
  }
  function separate(n) {
    if (!portion) return;
    const amount = clamp(n, 1, capacity());
    if (portion === amount) return;
    portion = amount;
    if (aim) aim = where(aim.cell.x, aim.cell.y, aim.cell.dx, aim.cell.dy);
    refresh();
    woodSound('seat', 0.097, 0, 1.3 + portion * 0.029);
    visualDirty = true;
  }
  function turnPage(dir) {
    if (!ready()) return;
    if (browsing) return book.next(dir);
    const list = pages(),
      n = list.length;
    spread = (spread + n + dir) % n;
    select(list[spread][0]);
  }
  let lastChange = null;
  async function send(action, fields, fromBook, keep = false) {
    if (!ready()) return;
    const p = source,
      key = fromBook || choice;
    writing = true;
    armed = false;
    drawer.setAttribute('aria-busy', 'true');
    refresh(
      action === 'take'
        ? fields.amount > 1
          ? 'Depositando ' + fields.amount + ' monedas…'
          : 'Depositando ' + name(key).toLowerCase() + '…'
        : ''
    );
    let ok = false;
    try {
      ok = await direccion.mandar('chest', {
        source: p,
        instance: session,
        key,
        action,
        ...fields,
      });
      if (ok) api.edited();
    } finally {
      writing = false;
      drawer.removeAttribute('aria-busy');
      aim = null;
      if (active && source === p) {
        if (ok) lastChange = { key, session };
        if (ok && fromBook) {
          stock = current();
          choice = fromBook;
          spread = pageOf(choice);
          if (!keep) {
            browse(false);
            wells
              .find((w) => w.key === choice)
              ?.node.focus({ preventScroll: true });
          }
        }
        if (keep) book.saved(key, ok);
        const placed =
          action === 'take'
            ? (fields.amount > 1 ? fields.amount + ' monedas' : name(key)) +
              ' · ' +
              spot(fields)
            : fromBook
              ? 'Guardado en el cofre'
              : '';
        refresh(ok ? placed : 'Revisa la pieza y la losa de destino');
        if (ok)
          woodSound(
            'seat',
            action === 'take' ? 0.29 : 0.12,
            0,
            action === 'take' ? 0.91 : 1.26
          );
      }
      visualDirty = true;
    }
  }
  function where(x, y, dx = 0, dy = 0) {
    if (!valid({ x, y })) return;
    const a = scene();
    const occupied = direccion.estado.actors.some(
      (actor) =>
        !actor.defeated &&
        x >= actor.x &&
        y >= actor.y &&
        x < actor.x + (actor.size || 1) &&
        y < actor.y + (actor.size || 1)
    );
    const busy = a.props.some(
      (p) =>
        !p.hidden &&
        p.x === x &&
        p.y === y &&
        !['focus', 'cold'].includes(p.style)
    );
    const max = choice === 'oro' ? 0.31 : 0.17;
    const cell = { x, y, dx: clamp(dx, -max, max), dy: clamp(dy, -max, max) };
    const grounded =
      direccion.estado?.utiles?.areas?.filter(
        (z) =>
          !z.hidden &&
          (['wall', 'void', 'water', 'stairs', 'hazard'].includes(z.kind) ||
            (z.kind === 'rect' && z.texture)) &&
          z.cells.some((c) => c[0] === x && c[1] === y)
      ) || [];
    const empty = grounded.some((z) => z.kind === 'void');
    const reason = occupied
      ? 'Hay una ficha'
      : busy
        ? 'Losa ocupada'
        : empty
          ? 'Falta la losa'
          : grounded.at(-1)?.kind === 'wall'
            ? 'Muro'
            : '';
    if (!reason && choice === 'oro') {
      if (portion > 1) cell.amount = portion;
      const poses = repartoDeOro.footprint(
        cell,
        direccion.estado.loot?.coins || []
      );
      return { cell, poses, reason: poses.length ? '' : 'No cabe el oro' };
    }
    return { cell, reason, key: choice };
  }
  function locate(e) {
    const target = document.elementFromPoint(e.clientX, e.clientY);
    const f = target?.closest('#regla-pliego,button,dialog')
      ? null
      : relieveDeZonas.touchSurface(e) || ray(e, 0);
    if (!f) return null;
    const x = Math.floor(f.x),
      y = Math.floor(f.y);
    return where(x, y, f.x - x - 0.5, f.y - y - 0.5);
  }
  function point(e) {
    aim = locate(e);
    advice.textContent = aim
      ? spot(aim.cell) +
        ' · ' +
        (aim.reason || (portion > 1 ? portion + ' monedas' : name(choice)))
      : 'Suelta fuera para cancelar';
    visualDirty = true;
  }
  function start(e, w) {
    if (!ready() || !e.isPrimary || e.button !== 0) return;
    if (!w && !armed) return;
    if (w && isEmpty()) return;
    stop(e);
    if (w && !portion) select(w.key);
    const node = w?.node || e.target;
    node.focus?.({ preventScroll: true });
    if (!source.open || !stock[choice]) return;
    hand = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      node,
      board: !w,
      moved: !w,
      counting: !!(w && portion),
    };
    if (hand.counting) separate(repartoDeOro.hit(node, e.clientX, capacity()));
    node.setPointerCapture(e.pointerId);
    if (!w) point(e);
  }
  function follow(e) {
    if (!hand || hand.id !== e.pointerId) return;
    stop(e);
    if (!hand.moved && Math.hypot(e.clientX - hand.x, e.clientY - hand.y) < 5)
      return;
    hand.moved = true;
    if (hand.counting) {
      const r = hand.node.getBoundingClientRect();
      if (
        e.clientY >= r.top - 5 &&
        e.clientY <= r.bottom + 5 &&
        e.clientX > r.left - 10 &&
        e.clientX < r.right + 10
      ) {
        if (aim) {
          aim = null;
          visualDirty = true;
          refresh();
        }
        separate(repartoDeOro.hit(hand.node, e.clientX, capacity()));
        return;
      }
    }
    point(e);
  }
  function cancel() {
    const h = hand;
    hand = null;
    const dial = wheel;
    wheel = null;
    if (dial && measure.hasPointerCapture(dial.id))
      measure.releasePointerCapture(dial.id);
    aim = null;
    armed = false;
    portion = 0;
    if (h?.node.hasPointerCapture(h.id)) h.node.releasePointerCapture(h.id);
    refresh();
    visualDirty = true;
  }
  function release(e) {
    if (!hand || hand.id !== e.pointerId) return;
    stop(e);
    const moved = hand.moved;
    const commit = e.type === 'pointerup' && clean();
    const target = commit && moved ? locate(e) : null;
    if (commit && portion && (!target || target.reason)) {
      const h = hand;
      hand = null;
      if (h.node.hasPointerCapture(h.id)) h.node.releasePointerCapture(h.id);
      aim = null;
      refresh(target?.reason ? target.reason + ' · Elige otra losa' : '');
      visualDirty = true;
      return;
    }
    cancel();
    if (!commit) return;
    if (!moved) return select(choice, true);
    if (!target || target.reason)
      return refresh(target?.reason || 'La pieza sigue en el cofre');
    // Conserva la pieza sobre la losa hasta que llegue su posición real.
    // La confirmación reemplaza la vista previa en el mismo fotograma.
    aim = target;
    send('take', target.cell);
  }
  function keydown(e) {
    if (!active || !clean() || e.ctrlKey || e.altKey || e.metaKey) return;
    if (browsing) {
      if (e.isComposing || book.key(e)) return;
      if (e.key === 'Escape') {
        stop(e);
        if (!writing) browse(false);
      } else if (e.key === 'Enter' && e.target === search) {
        stop(e);
        if (!e.repeat && book.count === 1) book.add();
        else if (book.count) wells[0].node.focus({ preventScroll: true });
      }
      return;
    }
    if (e.key === 'Escape') {
      stop(e);
      if (hand || wheel || armed) cancel();
      else close(true);
      return;
    }
    if (!ready() || !armed) return;
    if (portion && /^[1-9+\-]$/.test(e.key)) {
      stop(e);
      separate(
        e.key === '+'
          ? portion + 1
          : e.key === '-'
            ? portion - 1
            : Number(e.key)
      );
      return;
    }
    if (portion && e.target === measure) return;
    const arrow = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (arrow) {
      stop(e);
      const start = aim?.cell || source;
      const axis = camaraLibre.eje || { x: 1, y: 0 };
      const u = arrow[0] * axis.x - arrow[1] * axis.y,
        v = arrow[0] * axis.y + arrow[1] * axis.x;
      let dx = Math.abs(u) >= Math.abs(v) ? Math.sign(u) : 0;
      let dy = dx ? 0 : Math.sign(v);
      if (view.portrait) [dx, dy] = [-dy, -dx];
      aim = where(
        clamp(start.x + dx, 0, columns - 1),
        clamp(start.y + dy, 0, rows - 1)
      );
      if (aim)
        advice.textContent =
          spot(aim.cell) + ' · ' + (aim.reason || name(choice));
      visualDirty = true;
    } else if (e.key === 'Enter' && aim) {
      stop(e);
      if (!e.repeat && !aim.reason) send('take', aim.cell);
    } else if (e.key === 'Tab') cancel();
  }
  // El máster puede contar a mano o correr el rodillo sin enviar un
  // mensaje por cada moneda. Solo al soltar cambia la reserva.
  measure.addEventListener('pointerdown', (e) => {
    if (!ready() || !e.isPrimary || e.button !== 0) return;
    stop(e);
    if (!portion) cancel();
    measure.focus({ preventScroll: true });
    const count = portion || stock[choice] || 0;
    wheel = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      first: count,
      amount: count,
    };
    measure.setPointerCapture(e.pointerId);
  });
  measure.addEventListener('pointermove', (e) => {
    if (wheel?.id !== e.pointerId) return;
    stop(e);
    const x = e.clientX - wheel.x,
      y = wheel.y - e.clientY;
    const travel = Math.abs(x) > Math.abs(y) ? x : y;
    if (portion) return separate(wheel.first + Math.round(travel / 15));
    const distance = Math.abs(travel);
    const units =
      Math.floor(Math.min(96, distance) / 6) +
      Math.floor(Math.max(0, distance - 96) / 7) * 5;
    const amount = clamp(wheel.first + Math.sign(travel) * units, 0, 9999);
    if (amount === wheel.amount) return;
    wheel.amount = amount;
    refresh('Suelta para guardar · Esc para cancelar');
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    measure.addEventListener(type, (e) => {
      if (wheel?.id !== e.pointerId) return;
      stop(e);
      const { amount, first } = wheel;
      const commit = e.type === 'pointerup' && clean();
      if (portion) {
        wheel = null;
        if (!commit) separate(first);
        refresh();
        return;
      }
      cancel();
      if (commit && first !== (stock[choice] || 0))
        return refresh('La reserva ha cambiado');
      if (commit && amount !== first) send('stock', { delta: amount - first });
    });
  }
  measure.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const n = portion || stock[choice] || 0;
    const step = {
      ArrowLeft: -1,
      ArrowDown: -1,
      ArrowRight: 1,
      ArrowUp: 1,
      PageUp: 10,
      PageDown: -10,
      Home: -n,
      End: 9999 - n,
    }[e.key];
    if (!Number.isFinite(step)) return;
    stop(e);
    if (portion) return separate(n + step);
    const delta = clamp(n + step, 0, 9999) - n;
    if (delta && ready()) send('stock', { delta });
  });
  less.addEventListener('click', () =>
    portion
      ? separate(portion - 1)
      : browsing
        ? turnPage(-1)
        : send('stock', { delta: -1 })
  );
  more.addEventListener('click', () =>
    portion
      ? separate(portion + 1)
      : browsing
        ? turnPage(1)
        : send('stock', { delta: 1 })
  );
  lid.addEventListener('click', () => {
    if (!ready()) return;
    if (portion) return cancel();
    cancel();
    api.toggle(source);
  });
  // Tras soltar una carta con inercia el navegador a veces consume el
  // siguiente clic táctil. El pulsador recibe el toque al soltarlo. Un
  // clic de compatibilidad posterior no debe deshacer dos veces.
  let undoTouch = null;
  function undoStock() {
    if (ready() && !undo.disabled) $('escena-deshacer').click();
  }
  undo.addEventListener('pointerdown', (e) => {
    undoTouch =
      e.pointerType === 'touch' && e.isPrimary
        ? { id: e.pointerId, x: e.clientX, y: e.clientY }
        : null;
  });
  undo.addEventListener('pointercancel', () => {
    undoTouch = null;
  });
  undo.addEventListener('pointerup', (e) => {
    const tap = undoTouch;
    undoTouch = null;
    if (
      e.pointerId === tap?.id &&
      Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12
    )
      undoStock();
  });
  undo.addEventListener('click', (e) => {
    if (e.pointerType !== 'touch' || !e.detail) undoStock();
  });
  prev.addEventListener('click', () => turnPage(-1));
  next.addEventListener('click', () => turnPage(1));
  back.addEventListener('click', () => {
    if (writing) return;
    if (book.reading) book.inspect(false);
    else if (browsing) browse(false);
    else close(true);
  });
  forge.addEventListener('click', () => {
    if (ready()) browse(true);
  });
  search.addEventListener('input', book.query);
  search.addEventListener('keydown', (e) => e.stopPropagation());
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (!active) return;
      if ((hand || wheel) && e.pointerId !== (hand || wheel).id) {
        cancel();
        return;
      }
      if (board(e) && armed) start(e);
    },
    true
  );
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!active) return;
      if (hand) follow(e);
      else if (armed && e.pointerType === 'mouse' && board(e)) point(e);
      else if (aim && !writing) {
        aim = null;
        visualDirty = true;
      }
    },
    true
  );
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    window.addEventListener(type, release, true);
  window.addEventListener('blur', () => {
    if (active) cancel();
  });
  window.addEventListener('keydown', keydown, true);

  // Las muestras encajan en el mismo pliego que el resto de la escena.
  // El contenido y el texto los calcula cada puesto por separado.
  // El eje de la bisagra y los mandos se miden en el mismo
  // espacio que el cuerpo de la caja. Cada milímetro de la talla conserva
  // su proporción al cambiar la pantalla de orientación.
  function desk(loc) {
    const panel = $('regla-pliego'),
      { w, h } = loc(panel);
    const k = Math.min((w - 26) / 0.498, (h - 3) / 0.449);
    const x = w / 2,
      y = h / 2 + 0.068 * k;
    const inset = loc(shelfNode),
      close = loc($('regla-cerrar'));
    const control = y - 0.253 * k;
    const stamp = [w, h, inset.x, inset.y, close.cx, close.cy].join('/');
    if (stamp !== frameSize) {
      frameSize = stamp;
      const fields = {
        x: x - inset.x,
        y: y - inset.y,
        k,
        cerrarX: x + 0.15 * k - close.cx,
        cerrarY: control - close.cy,
        pestillo: control - y,
        pie: clamp(0.06 * k, 32, 39),
      };
      for (const [key, n] of Object.entries(fields))
        panel.style.setProperty('--cofre-' + key, n.toFixed(2) + 'px');
    }
    return { w, h, x, y, k, control };
  }
  function measureSlots(loc) {
    const box = desk(loc);
    const slots = browsing
      ? []
      : wells
          .filter((w) => !w.node.hidden)
          .map((w) => ({
            ...loc(w.node),
            key: w.key,
            caption: Math.max(0, loc(w.printed).h - 12),
            chosen: !browsing && choice === w.key,
            wide: tray.hasAttribute('data-folio'),
          }));
    const row = loc(tools),
      titleRect = loc(title);
    const stamp =
      (portion ? 'monedas/' + capacity() + '/' + portion + '/' : '') +
      (browsing ? (book.reading ? 'detalle/' : 'forja/') : 'reserva/') +
      [row.w, row.h, titleRect.w, titleRect.h].join('_') +
      slots
        .map((s) => [s.key, s.x, s.y, s.w, s.h, s.caption, +s.chosen].join('/'))
        .join('-');
    return {
      stamp,
      slots,
      fan: browsing ? loc(tray) : null,
      row,
      title: titleRect,
      knobs: [loc(less), loc(more)],
      private: true,
      box,
      render,
    };
  }
  function model(t, key, base, basis, options) {
    const figure = piezasDeBotin.get(key);
    if (figure) return tallarHallazgo(t, figure.mesh, base, basis, options);
    const record = card(key);
    if (!record) return;
    const corner = base.vadd(volumen.matrix(vec(-0.275, -0.323, 0.04), basis));
    const paper = utilesCanvas.texture(record);
    volumen.panel(
      t,
      'util',
      { ...corner, w: 0.55, h: 0.646 },
      t.skin(paper, () => paper),
      { depth: 0.08, cut: 0.016, basis, bevel: 0.005, ...options }
    );
  }
  // El terciopelo encaja por debajo del marco de hierro. Las sombras
  // cortas se quedan con la caja al cambiar el zoom o el rumbo del mapa.
  function silk(t, r, opt) {
    const { x, y, k } = r.box;
    const w = 0.455 * k,
      h = 0.25 * k;
    const u = x - w / 2,
      v = y - h / 2,
      pressed = !!(hand?.moved && aim && !aim.reason);
    const signature =
      r.stamp +
      '/' +
      pressed +
      '/' +
      r.slots.map((a) => Math.min(stock[a.key] || 0, 2)).join('');
    const cloth = t.surface(
      'forro-del-cofre',
      signature,
      w,
      h,
      (g) => {
        const fabric = dyedLining({ lining: [75, 23, 20], wideLining: true });
        g.drawImage(fabric, 0, 0, w, h);
        g.fillStyle = tallerNogal.blend(g, 0, 0, 0, h, [
          [0, '#0e0606e2'],
          [0.11, '#1f07063b'],
          [0.41, '#51130f13'],
          [0.64, '#2205056e'],
          [1, '#0f0605d0'],
        ]);
        g.fillRect(0, 0, w, h);
        function spot(cx, cy, rx, ry, colors) {
          g.save();
          g.translate(cx, cy);
          g.scale(rx, ry);
          const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
          for (const [a, c] of colors) grad.addColorStop(a, c);
          g.fillStyle = grad;
          g.fillRect(-1, -1, 2, 2);
          g.restore();
        }
        if (browsing && book.reading && r.fan) {
          const a = r.fan;
          spot(a.x - u + a.w * 0.214, a.cy - v + 6, a.w * 0.22, a.h * 0.53, [
            [0, '#1a0602ed'],
            [0.61, '#1d090699'],
            [1, '#13050400'],
          ]);
        }
        for (const a of r.slots) {
          if (portion) {
            repartoDeOro.imprint(g, a, capacity(), portion, u, v, spot);
            continue;
          }
          const cx = (a.wide ? a.x + a.w * 0.219 : a.cx) - u;
          const cy = a.cy - v - (a.wide ? 0 : 3 + a.caption * 0.5);
          const group = !browsing && (stock[a.key] || 0) > 1;
          const radius = Math.min(
            0.35 * a.h,
            (a.wide ? 0.182 : group ? 0.399 : 0.34) * a.w
          );
          if (a.chosen)
            spot(cx, cy, radius * 2.15, radius * 1.89, [
              [0, '#f3bf6654'],
              [0.57, '#fcbe511a'],
              [1, '#e9811f00'],
            ]);
          if (a.chosen && pressed && !group) continue;
          spot(cx + 4, cy + 5, radius * (group ? 1.63 : 1.26), radius, [
            [0, '#0d0302ef'],
            [0.44, '#130504ba'],
            [1, '#0d030300'],
          ]);
        }
        const offset = r.row.y - v;
        const seam = tallerNogal.blend(g, 0, 0, w, 0, [
          [0, '#a6714000'],
          [0.13, '#c7986080'],
          [0.5, '#eccb8071'],
          [0.87, '#c7986080'],
          [1, '#a6714000'],
        ]);
        line(g, 3, offset, w - 3, offset, seam, 0.77);
        line(g, 3, offset + r.row.h, w - 3, offset + r.row.h, seam, 0.71);
        g.strokeStyle = '#130706b0';
        g.lineWidth = 7;
        g.strokeRect(0, 0, w, h);
        g.setLineDash([2.6, 2.4]);
        g.strokeStyle = '#e7ae7360';
        g.lineWidth = 0.85;
        g.strokeRect(5, 5, w - 10, h - 10);
      },
      2.35
    );
    const bottom = t.mesh('cofre-forro', (poly) => {
      const face = volumen.box(0.455, 0.25, 0.005, -0.2275, -0.125);
      volumen.plane(
        poly,
        [face],
        0,
        (p) => ({ x: p.x / 0.455 + 0.5, y: p.y / 0.25 + 0.5 }),
        35
      );
    });
    t.add(bottom, cloth, vec(x, y, -14), volumen.spin(0, k), opt);
  }
  // Solo proyecta una sombra sobre la mesa del máster. La altura de la
  // copia ampliada no entra en el mapa de sombras del escenario compartido.
  function rest(t, r, opt) {
    const { x, y, k } = r.box;
    const shade = t.surface(
      'apoyo-cofre',
      '1',
      368,
      340,
      (g) => {
        function layer(x, y, w, h, blur, a) {
          g.save();
          g.fillStyle = g.shadowColor = 'rgb(12,5,2)';
          g.shadowBlur = blur;
          g.globalAlpha = a;
          chamfer(g, x, y, w, h, 6);
          g.fill();
          g.restore();
        }
        layer(35, 40, 306, 283, 24, 0.46);
        layer(30, 34, 309, 282, 10, 0.42);
        layer(27, 30, 313, 282, 6, 0.47);
        layer(15, 197, 337, 78, 10, 0.27);
      },
      1
    );
    const ground = t.mesh('cofre-apoyo', (poly) => {
      const face = volumen.box(368, 340, 2, -184, -170);
      volumen.plane(
        poly,
        [face],
        0,
        (p) => ({ x: p.x / 368 + 0.5, y: p.y / 340 + 0.5 }),
        16
      );
    });
    t.add(
      ground,
      shade,
      vec(x, y - 0.068 * k, -0.2 * k),
      volumen.spin(0, k / 615),
      opt
    );
  }
  function render(t, r) {
    const opt = { brass: true, folio: true, inset: true, noShadow: true };
    const { x, y, k, control } = r.box;
    rest(t, r, opt);
    escenografiaVelada.sample(
      t,
      { kind: 'chest', open: true },
      vec(x, y, -0.181 * k),
      volumen.spin(0, k),
      opt
    );
    silk(t, r, opt);
    const knob = t.mesh('torno-muestra', tornoDeEscena.brassKnob);
    const wood = t.skin(deskWalnut, () => deskWalnut);
    for (const sign of [-1, 1]) {
      t.add(
        knob,
        wood,
        vec(x + sign * 0.15 * k, control, 0.335 * k),
        volumen.spin(sign * 0.13, 0.97),
        opt
      );
    }
    const count = wheel?.amount ?? stock[choice] ?? 0;
    for (const [i, k] of r.knobs.entries()) {
      const scale = Math.min(1, (k.h - 2) / 34);
      t.add(
        knob,
        wood,
        vec(k.cx, k.cy, 0),
        volumen.spin((i * 2 - 1) * count * 0.17, scale),
        opt
      );
    }
    if (browsing) return book.render(t, r, opt, model);
    if (portion && r.slots[0])
      return repartoDeOro.display(
        t,
        r.slots[0],
        capacity(),
        portion,
        opt,
        model
      );
    for (const a of r.slots) {
      const carrying =
        a.chosen && (hand?.moved || writing) && aim && !aim.reason;
      const have = a.key === choice ? count : stock[a.key] || 0;
      const units = Math.max(0, have - (carrying ? aim.cell.amount || 1 : 0));
      if (carrying && !units) continue;
      const shape = piezasDeBotin.get(a.key);
      const gold = shape?.mesh === 'oro';
      const width = shape ? lootSpecs[shape.mesh].width : 0.55;
      const copies = browsing ? 1 : clamp(units, 1, gold ? 7 : 2);
      const span = a.wide
        ? Math.min(a.w * 0.342, a.h * 0.68)
        : Math.min(
            a.w * (copies === 1 ? 0.79 : 0.6),
            (a.h - 22 - a.caption) *
              (shape?.mesh === 'pocion-de-curacion'
                ? 1.06
                : shape?.mesh === 'oro'
                  ? 0.79
                  : 0.71)
          );
      const size = Math.max(15, span) / width;
      const lean = gold ? 0.48 : shape?.mesh === 'vendaje' ? 0.32 : 0.17;
      for (let j = 0; j < copies; j++) {
        const offset = j - (copies - 1) / 2;
        const tilt = a.wide
          ? -0.072
          : gold
            ? 0.035 - 0.09 * j
            : 0.11 + offset * 0.39;
        const c = Math.cos(lean),
          s = Math.sin(lean);
        const basis = volumen.compose(
          [1, 0, 0, 0, c, s, 0, -s, c],
          volumen.spin(tilt, size)
        );
        const cx = a.wide ? a.x + a.w * 0.219 : a.cx;
        const dx =
          offset *
          span *
          (gold ? Math.min(0.125, 0.52 / Math.max(1, copies - 1)) : 0.7);
        const dy = offset * span * (gold ? -0.043 : 0.081);
        const z = a.chosen ? 9 : 6;
        model(
          t,
          a.key,
          vec(
            cx + dx,
            a.cy -
              3 -
              (a.chosen ? 2 : 0) +
              dy -
              (a.wide ? 0 : 3 + a.caption * 0.5),
            z + j * (gold ? 7 : shape ? 21 : 8)
          ),
          basis,
          opt
        );
      }
    }
  }
  function preview(t) {
    if (!active || !aim || aim.reason || !clean()) return;
    if (aim.poses) {
      for (const coin of aim.poses) {
        const placed = acomodoDelBotin.seat(coin, coin);
        const p = relieveLosas.contact(volumen.mesa(placed.p));
        p.z += writing ? 0.017 * placed.size : 0.17;
        model(t, 'oro', p, volumen.spin(coin.angle, placed.size), {
          inHand: true,
        });
      }
      return;
    }
    const a = aim.cell;
    const placed = acomodoDelBotin.seat(a, { x: a.x + a.dx, y: a.y + a.dy });
    const p = relieveLosas.contact(volumen.mesa(placed.p));
    p.z +=
      (piezasDeBotin.get(choice)?.height || 0.043) * placed.size +
      (writing ? 0 : 0.21);
    const axis = volumen.spin(0.035, placed.size);
    model(t, choice, p, axis, { inHand: true });
  }
  return {
    tab,
    open,
    close,
    cancel,
    notice: refresh,
    canUndo: () =>
      !undo.disabled && !book.busy && lastChange?.session === session,
    lidChanged() {
      if (active) lastChange = { session, key: choice };
    },
    restored(ok) {
      if (browsing) book.restored(ok);
      const key = lastChange?.key;
      lastChange = null;
      if (ok && key && current()[key]) {
        stock = current();
        choice = key;
        spread = pageOf(key);
      }
    },
    sync() {
      if (active && !writing && !hand && !wheel && current() !== stock) {
        const next = current();
        if (JSON.stringify(stock) !== JSON.stringify(next)) refresh();
        else stock = next;
      }
    },
    preview,
    get writing() {
      return writing;
    },
    get busy() {
      return !!hand || !!wheel || armed || book.busy;
    },
    get active() {
      return active;
    },
    get target() {
      return active && aim?.cell;
    },
    get reparto() {
      return active && aim && !aim.reason && clean() ? aim : null;
    },
    measure: (loc) => (active ? measureSlots(loc) : null),
    follow(a, returning) {
      tab.hidden = a?.kind !== 'chest' || returning;
      foot.toggleAttribute('data-cofre', !tab.hidden);
      if (!active) return;
      if (
        tab.hidden ||
        !api.visible() ||
        session !== scene()?.instance ||
        a.x !== source.x ||
        a.y !== source.y
      ) {
        close();
        return;
      }
      source = a;
      refresh();
    },
  };
}
