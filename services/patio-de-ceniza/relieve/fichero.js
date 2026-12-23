// Los sellos solo se usan cuando la ficha carece de ilustración propia.
// El libro, la reserva y el objeto suelto leen la misma lámina. No se
// guarda una imagen de inventario ni una referencia al cofre en la sala.
const sellosDeForja = (() => {
  let atlas;
  const pendientes = new Set();
  function symbol(card) {
    const name = card.name.toLowerCase();
    if (/taiga/.test(name)) return 6;
    if (/tundra/.test(name)) return 7;
    if (/yerma/.test(name)) return 8;
    if (/uroboros|uróboros|mortuaria/.test(name)) return 4;
    if (/manada|olfato|mordisco/.test(name)) return 3;
    if (/apuntar|guía|francotirador/.test(name)) return 5;
    if (/escudo|rodela/.test(name) || card.category === 'armor') return 1;
    return card.category === 'abilities' ? 2 : 0;
  }
  function ink(card, g, x, y, w, h, update) {
    if (!atlas) {
      atlas = new Image();
      atlas.onload = () => {
        for (const draw of pendientes) draw();
        pendientes.clear();
        visualDirty = true;
      };
      atlas.onerror = () => {
        pendientes.clear();
        atlas = null;
      };
      atlas.src = piedrasDeMesa.sellos;
    }
    const idx = symbol(card);
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    // Un navegador puede conocer el tamaño antes de decodificar los píxeles.
    // En ese intervalo también hay que volver a dibujar esta carta al terminar.
    if (atlas?.complete && atlas.naturalWidth) {
      const row = Math.floor(idx / 3);
      // Nueve estampas sobre una piel continua, sin estirar los grabados.
      const bounds = [0, 239, 465, 720];
      const width = 236,
        height = bounds[row + 1] - bounds[row] - 4;
      const scale = Math.max(w / width, h / height);
      g.imageSmoothingQuality = 'high';
      g.drawImage(
        atlas,
        240 * (idx % 3) + 2,
        bounds[row] + 2,
        width,
        height,
        x + (w - width * scale) / 2,
        y + (h - height * scale) / 2,
        width * scale,
        height * scale
      );
    } else {
      if (atlas) pendientes.add(update);
      g.fillStyle = '#42251b';
      g.fillRect(x, y, w, h);
      g.fillStyle = '#c19c60';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'bold ' + h * 0.36 + 'px Georgia';
      g.fillText(card.name[0], x + w / 2, y + h / 2);
    }
    g.restore();
  }
  function small(card) {
    const plate = document.createElement('canvas');
    plate.className = 'ut-monogram';
    plate.width = plate.height = 144;
    plate.ariaHidden = 'true';
    const draw = () => ink(card, plate.getContext('2d'), 0, 0, 144, 144, draw);
    draw();
    return plate;
  }
  return { ink, small };
})();

// Fichero de la Forja del máster. Hojear la baraja no publica piezas.
// El desplazamiento largo tiene dos ejes excluyentes: recorrer y guardar.
function ficheroDeBotin(api) {
  const {
    create,
    back,
    drawer,
    tools,
    control,
    tray,
    search,
    stop,
    slots,
    stock,
    ready,
    active,
    offer,
    refresh,
  } = api;
  const choose = create(tools, 'button', 'alijo-guardar');
  control.before(choose);
  const title = create(choose, 'span', 'alijo-objeto');
  const status = create(choose, 'small', 'alijo-estado');
  status.setAttribute('role', 'status');
  choose.title =
    'Guardar en el cofre. También puedes bajar la pieza sin salir de la Forja.';
  const categories = create(drawer, 'div', 'alijo-familias');
  categories.setAttribute('role', 'group');
  categories.setAttribute('aria-label', 'Filtrar piezas de la Forja');
  // Tirar hacia arriba levanta la pieza para leerla. El índice y el
  // filtro siguen en el mismo sitio al devolverla al abanico.
  const legend = create(tray, 'div', 'alijo-lectura');
  const subtitle = create(legend, 'small', 'alijo-familia');
  const fullName = create(legend, 'strong', 'alijo-leyenda');
  const details = create(legend, 'span', 'alijo-dato');
  const inside = create(legend, 'small', 'alijo-dentro');
  legend.hidden = true;
  const items = [
    ['Todo', []],
    ['Objetos', ['objects']],
    ['Equipo', ['armor', 'accessories']],
    ['Armas', ['weapons']],
    ['Habilidades', ['abilities']],
  ];
  const family = {
    weapons: 'Arma',
    objects: 'Objeto',
    armor: 'Armadura',
    accessories: 'Accesorio',
    abilities: 'Habilidad',
  };
  const moves = [0, 1, -1, 2, -2];
  const metal = {
    key: 'oro',
    name: 'Oro',
    category: 'objects',
    stat: 'Moneda',
  };
  const buttons = items.map(([name], i) => {
    const b = create(categories, 'button', null, name);
    b.addEventListener('click', () => {
      if (!ready() || grip) return;
      group = i;
      query();
    });
    return b;
  });
  const simplify = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  const wrap = (i, n) => (n ? ((i % n) + n) % n : 0);
  let group = 0,
    index = 0,
    results = [],
    grip = null,
    motion = null,
    flight = null,
    central = null,
    drift = 0,
    down = 0,
    frame = 0,
    reading = false,
    flash = null;
  const current = () => results[index];
  // La Forja exporta la defensa como cifra o como un cuadrado por
  // bloque. Se lee igual que en getArmorBlocks del inventario de NOMA.
  function characteristic(row) {
    const raw = String(row.stat || '').trim();
    const defence =
      ['armor', 'accessories'].includes(row.category) &&
      (/^[⬛■▪◼]+$/u.test(raw)
        ? Array.from(raw).length
        : /^\d+$/.test(raw)
          ? Number(raw)
          : 0);
    const label = defence ? 'Defensa ' + defence : raw === '0' ? '' : raw;
    details.hidden = !label;
    if (details.textContent !== label) details.textContent = label;
    details.style.setProperty('--remaches', String(defence || 0));
  }
  const page = () =>
    reading && current()
      ? [current().key]
      : moves
          .slice(0, results.length)
          .map((d) => results[wrap(index + d, results.length)].key);
  function setReading(value) {
    reading = value;
    drawer.toggleAttribute('data-lectura', reading);
    legend.hidden = !reading;
    categories.hidden = reading || !active();
    if (active()) back.textContent = reading ? '‹ Cartas' : '‹ Botín';
    if (!reading) {
      fullName.textContent =
        subtitle.textContent =
        details.textContent =
        inside.textContent =
          '';
    }
  }
  function inspect(value = true) {
    if (!active() || !ready() || (value && !current())) return;
    cancel();
    setReading(value);
    if (!reduced.matches && central?.key === current()?.key) {
      flight = { from: central, start: performance.now(), duration: 181 };
      request();
    }
    refresh();
    slots[0].node.focus({ preventScroll: true });
    woodSound('seat', 0.095, 0, value ? 1.32 : 1.04);
  }
  function query() {
    cancel();
    setReading(false);
    const words = simplify(search.value.trim()).split(/\s+/);
    const priority = [...piezasDeBotin.keys()];
    const allowed = items[group][1];
    const seq = (c) =>
      priority.includes(c.key) ? priority.indexOf(c.key) : 999;
    results = [metal, ...(direccion.estado?.utiles?.catalog || [])]
      .filter((c) => {
        if (allowed.length && !allowed.includes(c.category)) return false;
        const terms = simplify(
          [c.name, family[c.category], c.rarity, c.stat].join(' ')
        );
        return words.every((w) => terms.includes(w));
      })
      .sort(
        (a, b) =>
          seq(a) - seq(b) ||
          Number(!!b.art) - Number(!!a.art) ||
          a.name.localeCompare(b.name, 'es')
      );
    // Las cinco piezas de uso rápido quedan a ambos lados del oro.
    if (!group && !search.value.trim() && results.length >= 5) {
      for (const find of [
        (a) => a.key === priority[3],
        (a) => simplify(a.name) === 'linterna',
      ]) {
        const i = results.findIndex(find);
        if (i >= 0) results.push(...results.splice(i, 1));
      }
    }
    index = 0;
    buttons.forEach((b, i) =>
      b.setAttribute('aria-pressed', String(i === group))
    );
    refresh();
  }
  function display(yes) {
    categories.hidden = choose.hidden = !yes;
    if (yes) {
      group = 0;
      query();
    } else {
      cancel();
      setReading(false);
      results = [];
      index = 0;
      title.textContent = status.textContent = '';
      choose.removeAttribute('aria-label');
      for (const w of slots) w.node.style.removeProperty('--lugar');
    }
  }
  display(false);
  function sync() {
    const row = current();
    choose.disabled = !row;
    if (!row) {
      title.textContent = 'Sin resultados';
      status.textContent = 'Cambia el filtro o el nombre';
      return;
    }
    const n = stock(row.key);
    choose.setAttribute(
      'aria-label',
      'Añadir ' + row.name + ' al cofre. En la reserva, ' + n
    );
    title.textContent = reading ? 'Guardar en el cofre' : row.name;
    if (reading) {
      fullName.textContent = row.name;
      subtitle.textContent = [family[row.category], row.rarity]
        .filter(Boolean)
        .join(' · ');
      characteristic(row);
      inside.textContent = 'En el cofre · ' + n;
      legend.dataset.rareza = simplify(row.rarity || '');
    }
    choose.title =
      row.name +
      ' · ' +
      (row.rarity || family[row.category]) +
      ' · Toca para añadir o baja la pieza para seguir en la Forja';
    const tip =
      down > 0.12
        ? down >= 0.76
          ? 'Suelta para guardar'
          : 'Baja para guardar'
        : down < -0.12
          ? down <= -0.62
            ? 'Suelta para examinar'
            : 'Sube para examinar'
          : flash;
    status.textContent =
      tip ||
      (reading
        ? '↓ Guardar y seguir aquí'
        : [
            n ? '×' + n : row.rarity || family[row.category],
            '↑ Ver · ↓ Guardar',
          ].join(' · '));
    choose.toggleAttribute('data-largo', !reading && row.name.length > 22);
    choose.toggleAttribute('data-aviso', !!tip);
    choose.toggleAttribute('data-guardar', down >= 0.76);
  }
  function place(node, i) {
    node.style.setProperty('--lugar', moves[i]);
    const direct = !i;
    node.setAttribute('aria-pressed', String(direct));
    node.title =
      (reading ? 'Volver a las cartas · ' : direct ? 'Añadir ' : 'Ver ') +
      results[wrap(index + moves[i], results.length)].name;
    if (direct && !reading) node.title += ' · Sube la carta para examinarla';
    node.setAttribute('aria-label', node.title);
  }
  // Mientras se hojea, la pieza central viaja con la mano. El índice
  // cambia al atravesar la mitad de la separación entre dos cartas.
  function request() {
    visualDirty = true;
    if (!frame && (motion || flight)) frame = requestAnimationFrame(step);
  }
  function step(now) {
    frame = 0;
    if (!active()) return;
    if (flight && now >= flight.start + flight.duration) flight = null;
    if (!motion) return request();
    const t = clamp((now - motion.start) / motion.duration, 0, 1);
    const k = (1 - t) ** 3;
    drift = motion.dx * k;
    down = motion.dy * k;
    if (t >= 1) motion = null;
    request();
  }
  function settle() {
    motion = null;
    if (!reduced.matches && (Math.abs(drift) > 0.004 || down > 0.004))
      motion = { dx: drift, dy: down, start: performance.now(), duration: 178 };
    else down = drift = 0;
    request();
  }
  function go(to, animate = true) {
    const n = results.length;
    if (!n) return;
    const distance = to - index;
    index = wrap(to, n);
    flash = null;
    if (animate) {
      drift = clamp(distance, -1, 1);
      settle();
    }
    refresh();
  }
  function next(d) {
    if (!ready() || grip || results.length < 2) return;
    go(index + d);
  }
  function add(keep = false) {
    const row = current();
    if (ready() && row && !grip) offer(row.key, keep);
  }
  function saved(key, ok) {
    if (!active() || key !== current()?.key) return;
    flash = ok
      ? 'Guardado · ×' + stock(key) + ' en el cofre'
      : 'No se ha podido guardar';
    sync();
  }
  function activate(i) {
    if (reading) inspect(false);
    else if (i === 0) add();
    else next(moves[i]);
  }
  function cancel() {
    const g = grip;
    grip = null;
    if (g && tray.hasPointerCapture(g.id)) tray.releasePointerCapture(g.id);
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    motion = flight = null;
    drift = down = 0;
    flash = null;
    drawer.removeAttribute('data-hojeando');
    if (g && results.length) index = g.first;
  }
  function start(e, i) {
    if (!ready() || grip || !e.isPrimary || e.button !== 0 || !current())
      return;
    stop(e);
    cancel();
    const rect = tray.getBoundingClientRect();
    const stride = Math.max(29, rect.width * (reading ? 0.34 : 0.183));
    grip = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      first: index,
      i,
      stride,
      travel: Math.max(33, Math.min(60, rect.height * 0.62)),
    };
    slots[i].node.focus({ preventScroll: true });
    tray.setPointerCapture(e.pointerId);
  }
  tray.addEventListener('pointermove', (e) => {
    const g = grip;
    if (e.pointerId !== g?.id) return;
    stop(e);
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (!g.axis) {
      if (Math.hypot(dx, dy) < 6) return;
      g.axis = Math.abs(dy) > Math.abs(dx) * 1.17 ? 'down' : 'x';
      drawer.dataset.hojeando = g.axis;
      if (g.axis === 'down' && g.i) go(g.first + moves[g.i], false);
    }
    if (g.axis === 'down') {
      down = clamp(dy / g.travel, reading ? 0 : -1, 1);
      sync();
      request();
      return;
    }
    if (results.length < 2) return;
    const shift = -dx / g.stride,
      steps = Math.round(shift);
    drift = steps - shift;
    if (wrap(g.first + steps, results.length) !== index)
      go(g.first + steps, false);
    request();
  });
  function finish(e) {
    if (e.pointerId !== grip?.id) return;
    stop(e);
    const g = grip,
      take =
        down >= 0.76 &&
        Math.abs(e.clientX - g.x) < g.stride * 2.7 &&
        e.clientY - g.y < g.travel * 2.9;
    if (e.type !== 'pointerup' || !ready()) {
      cancel();
      refresh();
      return;
    }
    grip = null;
    if (tray.hasPointerCapture(g.id)) tray.releasePointerCapture(g.id);
    drawer.removeAttribute('data-hojeando');
    if (!g.axis) return activate(g.i);
    if (
      !reading &&
      down <= -0.62 &&
      Math.abs(e.clientX - g.x) < g.stride * 2.7 &&
      g.y - e.clientY < g.travel * 3
    ) {
      return inspect();
    }
    if (g.axis === 'down' && !take) index = g.first;
    if (take) {
      down = 0;
      add(true);
    }
    settle();
    refresh();
    sync();
  }
  for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
    tray.addEventListener(evt, finish);
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (grip && e.pointerId !== grip.id) {
        cancel();
        refresh();
      }
    },
    true
  );
  window.addEventListener('blur', () => {
    if (grip) {
      cancel();
      refresh();
    }
  });
  choose.addEventListener('click', () => add());
  tray.addEventListener('contextmenu', (e) => {
    if (!active() || !ready() || grip || !current()) return;
    stop(e);
    const i = slots.findIndex((w) => w.node.contains(e.target));
    if (i > 0) go(index + moves[i], false);
    inspect(!reading);
  });
  let last = 0;
  tray.addEventListener(
    'wheel',
    (e) => {
      if (!active() || e.ctrlKey || e.metaKey || !ready() || grip) return;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!d) return;
      stop(e);
      const now = performance.now();
      if (now - last > 58) {
        last = now;
        next(Math.sign(d));
      }
    },
    { passive: false }
  );
  function key(e) {
    if (e.key === 'Escape' && grip) {
      stop(e);
      cancel();
      refresh();
      return true;
    }
    if (reading && e.key === 'Escape') {
      stop(e);
      inspect(false);
      return true;
    }
    if (!ready() || grip) return false;
    if (e.key === 'ArrowUp' && !reading && current() && !e.isComposing) {
      stop(e);
      inspect();
      return true;
    }
    if (e.key === 'ArrowDown' && current()) {
      stop(e);
      if (!e.repeat) {
        if (e.target === search) slots[0].node.focus({ preventScroll: true });
        else add(true);
      }
      return true;
    }
    if (e.target === search) return false;
    const move = {
      ArrowRight: 1,
      ArrowLeft: -1,
      PageUp: -5,
      PageDown: 5,
      Home: -index,
      End: results.length - index - 1,
    }[e.key];
    if (!Number.isFinite(move)) return false;
    stop(e);
    next(move);
    slots[0].node.focus({ preventScroll: true });
    return true;
  }
  // El mismo objeto viaja entre la baraja y el lado izquierdo de la
  // caja. La leyenda pertenece al cajón y se mantiene legible al girar.
  function showModel(t, opt, model, key, place, size, pitch, angle, main) {
    if (main && flight && flight.from.key === key) {
      const first = flight.from;
      const t = clamp(
        (performance.now() - flight.start) / flight.duration,
        0,
        1
      );
      const u = t * t * (3 - 2 * t),
        arc = 4 * u * (1 - u),
        mix = (a, b) => a + (b - a) * u;
      place = vec(
        mix(first.place.x, place.x),
        mix(first.place.y, place.y) - arc * 8,
        mix(first.place.z, place.z) + arc * 21
      );
      angle = mix(first.angle, angle) - 0.14 * arc;
      pitch = mix(first.pitch, pitch) + 0.25 * arc;
      size = mix(first.size, size);
    }
    if (main) central = { key, place, size, pitch, angle };
    const c = Math.cos(pitch),
      s = Math.sin(pitch);
    const basis = volumen.compose(
      [1, 0, 0, 0, c, s, 0, -s, c],
      volumen.spin(angle, size)
    );
    model(t, key, place, basis, opt);
  }
  function render(t, r, opt, model) {
    const area = r.fan;
    if (!area) return;
    const n = results.length;
    if (reading && current()) {
      // La reserva se modela sin cambiar la escala del tablero. Sólo
      // se levanta la pieza que se está consultando, sin otra ventana.
      const row = current(),
        obj = piezasDeBotin.get(row.key);
      const width = Math.min(
        area.w * 0.318,
        area.h * (obj?.mesh === 'oro' ? 0.8 : 0.716)
      );
      const size =
        (width * (1 - 0.23 * down)) / (obj ? lootSpecs[obj.mesh].width : 0.55);
      const pitch =
        (obj?.mesh === 'oro' ? 0.46 : obj?.mesh ? 0.37 : 0.08) + down * 1.05;
      showModel(
        t,
        opt,
        model,
        row.key,
        vec(
          area.x + area.w * (0.204 + drift * 0.073),
          area.cy + area.h * (0.28 * down),
          24 - 13 * down
        ),
        size,
        pitch,
        -0.085 + drift * 0.125,
        true
      );
      return;
    }
    const unit = area.w * 0.184;
    // Cada objeto gira en su hueco. Los dos laterales quedan debajo
    // del que se puede retirar o deslizar al compartimento.
    for (let i = Math.min(n, moves.length) - 1; i >= 0; i--) {
      const c = results[wrap(index + moves[i], n)];
      const offset = moves[i] + drift;
      const d = Math.abs(offset);
      const side = Math.min(1, d);
      const held = i === 0 ? down : 0;
      const scale = 1 - 0.18 * side - 0.09 * Math.max(d - 1, 0) - 0.26 * held;
      const obj = piezasDeBotin.get(c.key);
      const size =
        (Math.min(unit * 1.22, area.h * (obj?.mesh === 'oro' ? 0.76 : 0.81)) *
          scale) /
        (obj ? lootSpecs[obj.mesh].width : 0.55);
      const pitch =
        (obj?.mesh === 'oro' ? 0.44 : 0.09) + Math.max(0, held) * 1.24;
      const place = vec(
        area.cx + unit * offset,
        area.cy +
          area.h * (0.062 * d - 0.035 + held * (held < 0 ? 0.105 : 0.52)),
        31 - 13 * d - held * 24
      );
      if (d < 2.53)
        showModel(
          t,
          opt,
          model,
          c.key,
          place,
          size,
          pitch,
          offset * 0.105,
          i === 0
        );
    }
  }
  return {
    query,
    inspect,
    get reading() {
      return reading;
    },
    display,
    sync,
    next,
    place,
    activate,
    add,
    saved,
    cancel,
    key,
    start,
    render,
    page,
    restored(ok) {
      flash = ok ? 'Último gesto deshecho' : 'La pieza ya ha cambiado';
      sync();
    },
    get index() {
      return index;
    },
    get count() {
      return results.length;
    },
    get busy() {
      return !!grip;
    },
    get caption() {
      return (
        'Forja' +
        (results.length ? ' · ' + (index + 1) + '/' + results.length : '')
      );
    },
  };
}
