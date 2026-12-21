// El máster puede separar monedas sin sacarlas de la reserva. La mano y
// la vista sobre el mapa no viajan a otros puestos. Al soltar, el servidor
// vuelve a comprobar toda la huella contra las monedas que sigan en mesa.
const repartoDeOro = (() => {
  // Mismo orden que _gold_positions en cofres_mesa.py. Si la losa está
  // vacía las cantidades se reconocen como las caras de un dado.
  const pips = [
    '',
    '4',
    '26',
    '246',
    '0268',
    '02468',
    '023568',
    '0234568',
    '01235678',
    '012345678',
  ];
  function footprint(cell, coins) {
    const { x, y, dx, dy, amount = 1 } = cell;
    const busy = coins
      .map((c) => c.pose)
      .filter((p) => Math.abs(p.x - x) < 1 && Math.abs(p.y - y) < 1);
    const offsets = amount === 1 ? [[dx, dy]] : [];
    for (const i of new Set(pips[amount] + '408261735')) {
      offsets.push([((i % 3) - 1) * 0.32, (Math.floor(i / 3) - 1) * 0.32]);
    }
    const out = [];
    for (const [u, v] of offsets) {
      const px = Math.round((x + u) * 1e5) / 1e5,
        py = Math.round((y + v) * 1e5) / 1e5;
      if (busy.some((p) => (p.x - px) ** 2 + (p.y - py) ** 2 < 0.31 ** 2))
        continue;
      const pose = { x: px, y: py, angle: ((busy.length * 7) % 13) * 0.086 };
      busy.push(pose);
      out.push(pose);
      if (out.length === amount) return out;
    }
    return [];
  }
  // Se mide la misma fila para el dedo, la sombra en el forro y el metal.
  // Las monedas apartadas quedan por encima de la costura, las demás en
  // su hueco. No dependen del ángulo de la cámara del tablero.
  function layout(w, h, n) {
    const size = Math.min(h * 0.49, (w / (n + 0.33)) * 1.13);
    const step = Math.min(size * 1.1, (w - size - 10) / Math.max(1, n - 1));
    return { size, step, start: (w - step * (n - 1)) * 0.5 };
  }
  function hit(node, x, n) {
    const b = node.getBoundingClientRect();
    const { start, step } = layout(b.width, b.height, n);
    return clamp(Math.round((x - b.left - start) / step) + 1, 1, n);
  }
  function row(a, n, amount, fn) {
    const { size, step, start } = layout(a.w, a.h, n);
    for (let i = 0; i < n; i++) {
      const picked = i < amount;
      fn(
        a.x + start + i * step,
        a.y + a.h * (picked ? 0.31 : 0.67),
        size,
        picked,
        i
      );
    }
  }
  function imprint(g, slot, n, amount, u, v, spot) {
    g.save();
    g.translate(-u, -v);
    g.setLineDash([2.5, 2.5]);
    g.strokeStyle = '#c3865659';
    line(
      g,
      slot.x + 8,
      slot.cy,
      slot.x + slot.w - 8,
      slot.cy,
      g.strokeStyle,
      0.9
    );
    g.setLineDash([]);
    row(slot, n, amount, (x, y, size, picked) => {
      const radius = size * 0.53;
      const lower = slot.y + slot.h * 0.67;
      g.beginPath();
      g.arc(x, lower, radius, 0, Math.PI * 2);
      g.fillStyle = '#280d0e90';
      g.fill();
      g.lineWidth = 1;
      g.strokeStyle = '#ad774a73';
      g.stroke();
      if (picked) {
        spot(x, y, radius * 1.65, radius * 1.5, [
          [0, '#fcd4808e'],
          [1, '#e68c3300'],
        ]);
        g.fillStyle = '#ce984e';
        g.beginPath();
        g.moveTo(x, lower - 4);
        g.lineTo(x + 2.6, lower);
        g.lineTo(x, lower + 4);
        g.lineTo(x - 2.6, lower);
        g.fill();
      }
      spot(x + 2, y + 3, radius * 1.31, radius * 1.22, [
        [0, '#100501ed'],
        [0.61, '#100402a0'],
        [1, '#0d030200'],
      ]);
    });
    g.restore();
  }
  // El relieve recorre solo unos milímetros de forro. Si se vuelve atrás
  // en mitad de la carrera, parte de la altura actual, sin dar un salto.
  const lifts = [];
  let frame = 0;
  function slide(n, amount) {
    if (!amount) {
      lifts.length = 0;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      return;
    }
    const now = performance.now();
    for (let i = 0; i < n; i++) {
      const target = Number(i < amount),
        a = lifts[i];
      if (a?.target === target) continue;
      const from = a ? progress(a, now) : 0;
      lifts[i] = { from, target, time: now };
    }
    lifts.length = n;
  }
  function progress(a, now) {
    if (!a || reduced.matches || a.from === a.target) return a?.target || 0;
    const t = clamp((now - a.time) / 146, 0, 1);
    if (t < 1 && !frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        visualDirty = true;
      });
    return a.from + (a.target - a.from) * t * t * (3 - 2 * t);
  }
  function display(t, slot, n, amount, opt, model) {
    const now = performance.now();
    row(slot, n, amount, (x, y, size, picked, i) => {
      const lift = progress(lifts[i], now);
      const arc = 4 * lift * (1 - lift);
      const angle = 0.18 * ((i % 4) - 1.6) + lift * 0.12;
      const lean = 0.39 - 0.16 * lift + 0.37 * arc,
        c = Math.cos(lean),
        s = Math.sin(lean);
      const basis = volumen.compose(
        [1, 0, 0, 0, c, s, 0, -s, c],
        volumen.spin(angle, size / lootSpecs.oro.width)
      );
      model(
        t,
        'oro',
        vec(
          x,
          y + slot.h * 0.36 * (Number(picked) - lift),
          5 + i * 4 + 6 * lift + 9 * arc
        ),
        basis,
        opt
      );
    });
  }
  return { footprint, hit, imprint, display, slide };
})();

// El oro conserva sus puntos y las piezas buscan huecos entre ellos.
// Este reparto es local al puesto. El visor usa exclusivamente los objetos
// que ha recibido el jugador y la mano del máster solo entra en su propia vista.
const acomodoDelBotin = (() => {
  const empty = [];
  let previousItems, previousCoins, previousHand;
  const places = new Map();
  const stacks = new Map();

  function distribute(group) {
    const { x, y, pieces } = group;
    if (pieces.length < 2 || pieces.every((p) => p.gold)) return;
    const n = pieces.length;
    const side = Math.ceil(Math.sqrt(n));
    const gap = 0.96 / side;
    const grid = [];
    // Con dos objetos dejamos una única fila. Desde cuatro ocupamos
    // el cuadrado completo, incluso en mapas vistos desde un lateral.
    for (let j = 0; j < (n === 2 ? 1 : side); j++) {
      for (let i = 0; i < side; i++) {
        grid.push({
          x: x + (i - (side - 1) / 2) * gap,
          y: n === 2 ? y : y + (j - (side - 1) / 2) * gap,
        });
      }
    }
    if (n === 3 && !pieces.some((p) => p.gold)) {
      grid[0].x = x;
      grid.splice(1, 1);
    }
    // Las monedas llegan primero. Apartamos las plazas más próximas
    // al punto real de cada una antes de apoyar las cartas y los frascos.
    for (const p of pieces) {
      stacks.set(p.id, group);
      let best = 0,
        cost = Infinity;
      for (const [i, v] of grid.entries()) {
        const d = (v.x - p.x) ** 2 + (v.y - p.y) ** 2;
        if (d < cost - 1e-8) {
          best = i;
          cost = d;
        }
      }
      const [spot] = grid.splice(best, 1);
      const size = Math.min(1, (gap - 0.014) / p.span);
      const clearance = (gap - p.span * size) / 2;
      if (
        p.gold &&
        Math.abs(spot.x - p.x) <= clearance &&
        Math.abs(spot.y - p.y) <= clearance
      )
        continue;
      places.set(p.id, { ...spot, size, origin: p });
    }
  }

  function prepare(table, hand) {
    const items = table?.utiles?.items || empty;
    const coins = table?.loot?.coins || empty;
    if (
      items === previousItems &&
      coins === previousCoins &&
      hand === previousHand
    )
      return;
    previousItems = items;
    previousCoins = coins;
    previousHand = hand;
    places.clear();
    stacks.clear();
    if (!items.length && (!hand || hand.poses)) return;
    const groups = new Map();
    function add(x, y, id, px, py, span, gold = false) {
      const key = x + ',' + y;
      if (!groups.has(key)) groups.set(key, { x, y, pieces: [] });
      groups.get(key).pieces.push({ id, x: px, y: py, span, gold });
    }
    function coin(id, p) {
      if (!p || p.z > 0.05) return;
      add(Math.round(p.x), Math.round(p.y), id, p.x, p.y, 0.305, true);
    }
    function item(id, a) {
      if (a.bearer || a.x == null || a.y == null) return;
      const shape = a.carved && !a.hidden && piezasDeBotin.get(a.key);
      const span = shape
        ? shape.mesh === 'pocion-de-curacion'
          ? 0.505
          : 0.575
        : 0.69;
      add(a.x, a.y, id, a.x + (a.dx || 0), a.y + (a.dy || 0), span);
    }
    for (const c of coins) coin(c.id, c.pose);
    for (const p of hand?.poses || empty) coin(p, p);
    for (const a of items) item(a.id, a);
    if (hand && !hand.poses)
      item(hand.cell, { ...hand.cell, key: hand.key, carved: true });
    for (const g of groups.values()) distribute(g);
  }

  // Al levantar la pieza, el agarre vuelve a su escala y a su trayectoria
  // reales. Sus identificadores, las reglas y el histórico no se modifican.
  function seat(id, p, origin) {
    const target = places.get(id);
    if (!target) return { p, size: 1 };
    const base = origin || target.origin;
    const travel = Math.min(
      1,
      Math.max(Math.hypot(base.x - p.x, base.y - p.y), (p.z || 0) - 0.044) /
        0.16
    );
    const t = travel * travel * (3 - 2 * travel);
    const size = target.size + (1 - target.size) * t;
    return {
      p: {
        x: target.x + (p.x - target.x) * t,
        y: target.y + (p.y - target.y) * t,
        z: (p.z || 0) * size,
      },
      size,
    };
  }
  return { prepare, seat, stack: (id) => stacks.get(id) };
})();

// El jugador puede echar una moneda visible al fondo común. No se le
// presta el cuerpo de la moneda ni el mando de la bolsa de otro puesto.
const fondoCompartido = (() => {
  const waiting = new Set();
  const personal = () =>
    partidaDirigida &&
    !direccion.esMaster &&
    !!direccion.estado?.seat &&
    direccion.estado.seat !== 'bran';
  const canDeposit = () => {
    const table = direccion.estado;
    return (
      personal() &&
      table.scene.published &&
      table.actors.some(
        (a) => a.id === table.seat && a.controlledBy?.includes('player')
      )
    );
  };
  let grip = null;
  function refresh(table) {
    const strip = $('puesto-personal');
    const active = personal() && !strip.hidden;
    document.body.toggleAttribute('data-puesto-propio', active);
    if (!active) return;
    const life = $('puesto-vida');
    let socket = $('puesto-fondo');
    if (!socket) {
      socket = document.createElement('span');
      socket.id = 'puesto-fondo';
      socket.setAttribute('role', 'status');
      socket.setAttribute('aria-live', 'polite');
      const coin = new Image();
      coin.alt = '';
      coin.src = assets.gold;
      const label = document.createElement('span');
      label.className = 'texto-fondo';
      label.textContent = 'Fondo común · ';
      socket.append(coin, label, document.createTextNode(''));
      life.after(socket);
    }
    const value = String(table.loot?.gold || 0);
    if (socket.lastChild.nodeValue !== value) {
      socket.lastChild.nodeValue = value;
      socket.title = 'Fondo común · ' + value + ' de oro';
    }
    $('puesto-ficha').title =
      'Abrir la alforja de ' +
      $('puesto-nombre').textContent +
      ' · Arrastra aquí una pieza para guardarla · ' +
      socket.title;
    if (grip && !table.loot?.coins.some((c) => c.id === grip.item.directedId))
      cancel();
  }
  function cancel() {
    const a = grip;
    grip = null;
    if (!a) return;
    a.listeners.abort();
    if (a.button.hasPointerCapture(a.pointer))
      a.button.releasePointerCapture(a.pointer);
  }
  async function deposit(item) {
    const id = item?.directedId;
    if (
      !canDeposit() ||
      !id ||
      waiting.has(id) ||
      !direccion.estado.loot.coins.some((c) => c.id === id)
    )
      return;
    waiting.add(id);
    try {
      if (!(await direccion.mandar('loot', { action: 'pocket', id }))) return;
      const coin = $('puesto-fondo')?.firstElementChild;
      if (camaraLibre.volumen) asientoDeJugador.collect();
      else if (coin && !reduced.matches)
        coin.animate(
          [
            { transform: 'translateY(-8px) scale(1.38)' },
            { transform: 'translateY(1px) scale(.94)', offset: 0.74 },
            { transform: 'none' },
          ],
          { duration: 270, easing: 'ease-out' }
        );
      playBagSound('moneda', 0, 0.52);
    } finally {
      waiting.delete(id);
    }
  }
  function touch(button, item, e) {
    if (!item || !canDeposit() || waiting.has(item.directedId)) return false;
    cancel();
    const listeners = new AbortController();
    const opts = { signal: listeners.signal };
    grip = { button, item, pointer: e.pointerId, listeners };
    const far = (v) =>
      Math.hypot(v.clientX - e.clientX, v.clientY - e.clientY) >
      (e.pointerType === 'touch' ? 11 : 6);
    button.addEventListener(
      'pointermove',
      (v) => {
        if (v.pointerId === e.pointerId && far(v)) cancel();
      },
      opts
    );
    button.addEventListener(
      'pointerup',
      (v) => {
        if (v.pointerId !== e.pointerId) return;
        cancel();
        if (!far(v)) deposit(item);
      },
      opts
    );
    for (const event of ['pointercancel', 'lostpointercapture'])
      button.addEventListener(event, cancel, opts);
    window.addEventListener('blur', cancel, opts);
    window.addEventListener(
      'pointerdown',
      (v) => {
        if (v.pointerId !== e.pointerId) cancel();
      },
      { ...opts, capture: true }
    );
    button.setPointerCapture(e.pointerId);
    e.preventDefault();
    return true;
  }
  const buttonFor = (id) => (grip?.pointer === id ? grip.button : null);
  return { personal, canDeposit, refresh, touch, deposit, buttonFor };
})();
