// Las zonas se componen a partir de las casillas entregadas a este puesto.
// En tileLevels hay cuatro bandas de ladoMaximo filas. Selección, material, contacto
// y detalles de superficie. Cada una pertenece a la vista de este puesto.
// Sólo se actualizan los datos que cambian. La malla no cambia al animar.
const canteria = typeof crearCanteria === 'function' ? crearCanteria() : null;

const relieveDeZonas = (() => {
  const materials = { water: 1, wall: 2, stairs: 3, hazard: 4, void: 5 };
  const handles = (k) =>
    Boolean(
      materials[k] ||
        k === 'smoke' ||
        k === 'tar' ||
        k === 'mist' ||
        k === 'rect' ||
        k === 'caltrops'
    );
  const enPlano = (areas) =>
    camaraLibre.compatible ? areas?.filter((a) => !handles(a.kind)) : areas;
  const offsets = [0, 0, -0.064, -0.065, -0.016, -0.084, 0],
    tops = [0, 0, 0.242, 0.165, 0, 0, 0];
  const stride = ladoMaximo,
    cells = new Map(),
    footprint = 4 * stride * stride,
    signal = new Uint8Array(footprint * 3),
    contacts = signal.subarray(footprint, 2 * footprint),
    details = signal.subarray(2 * footprint),
    nextContacts = new Uint8Array(footprint);
  const surface = (x, y) => x + y * stride;
  const bits = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const frames = {},
    requesting = new Set();
  const wave = new Float32Array([0, 0, -1]);
  // Estos tres efectos pueden solaparse con el terreno de apoyo. No cambian
  // la máscara de visión del servidor ni el plano en el que caen los dados.
  const spikes = new Set(),
    clouds = new Set(),
    pitch = new Set();
  const swells = new Set();
  let lastBreeze = -Infinity,
    airInterval = 50;
  function breeze(economico, software) {
    lastBreeze = performance.now();
    // La lectura se hace dentro del fotograma. Dejar 3 ms de margen evita
    // perder el segundo refresco de 60 Hz al dibujar la llama (el tercero en ahorro).
    airInterval = software
      ? 148
      : globalThis.velasDeMesa?.llamarada
        ? (economico ? 47 : 30)
        : economico
          ? 84
          : clouds.size || water || river || lake
            ? 47
            : 78;
    return reduced.matches ? 0 : lastBreeze * 0.001;
  }
  const steps = new Map(),
    connected = new Set();
  let startTime = -Infinity,
    compassVisibility = 1,
    previous = null,
    water = false,
    lake = false,
    river = false;
  // El máster guarda el acabado de cada zona de agua en la tinta de esa zona.
  // Incluso una persona sin permisos de edición recibe ese mismo pigmento.
  const cool = (z) => z.kind === 'water' && z.pigment === 'moss';
  const calm = (z) => z.kind === 'water' && z.pigment === 'chalk';
  let stamp = '',
    shape = '',
    sectors = [],
    relief = false,
    moving = false,
    changed = false,
    version = 0,
    ink = '',
    pending = null,
    active = [],
    trace = null;
  const retries = new Map();
  function paper(name, t) {
    if (!requesting.has(name)) {
      requesting.add(name);
      readImage(piedrasDeMesa[name])
        .then((im) => {
          // La mesa portátil reserva el original para el acercamiento de sobremesa.
          const side = t.economico
            ? t.profile === 'ahorro'
              ? 512
              : 768
            : im.width;
          if (side < im.width) {
            const c = document.createElement('canvas');
            c.width = side;
            c.height = Math.max(1, Math.round((side * im.height) / im.width));
            const g = c.getContext('2d');
            g.imageSmoothingQuality = 'high';
            g.drawImage(im, 0, 0, c.width, c.height);
            im = c;
          }
          frames[name] = im;
          visualDirty = true;
        })
        .catch(() => {
          // Volver a pedir una textura perdida sólo si todavía se necesita.
          const attempts = retries.get(name) || 0;
          if (attempts >= 3) return;
          retries.set(name, attempts + 1);
          setTimeout(
            () => {
              requesting.delete(name);
              visualDirty = true;
            },
            850 * 2 ** attempts
          );
        });
    }
    return frames[name];
  }
  function hold(intent, mark, sceneId) {
    const ref = {
      fields: intent.fields,
      mark,
      sceneId,
      base: direccion.estado?.utiles?.areas,
    };
    pending = ref;
    return () => {
      if (pending === ref) pending = null;
      visualDirty = true;
    };
  }
  function previewZones(areas, instance) {
    const ghost = marcasMesa.grab();
    const hand = direccion.trazoDeZona();
    const s = hand
      ? {
          fields: hand.intent.fields,
          mark: marcasMesa.cells(hand.intent, hand.stroke, hand.c),
        }
      : pending?.sceneId === instance && pending.base === areas
        ? pending
        : null;
    trace = null;
    if (ghost) return areas.map((a) => (a.id === ghost.id ? ghost : a));
    if (!s) {
      const sample = muestrario.test;
      if (!sample) return areas;
      return areas.map((a) => {
        if (a.id !== sample.id) return a;
        const test = { ...a, ...sample };
        if (sample.cells) trace = test;
        return test;
      });
    }
    const { fields, mark } = s;
    if (fields.paint === 'erase') {
      trace = { cells: mark };
      return muestrasDeSuelo.cuts(areas, fields, mark);
    }
    const base = fields.id && areas.find((a) => a.id === fields.id);
    if (!base) {
      trace = { ...fields, cells: mark };
      return areas.concat(trace);
    }
    const byId = new Map(base.cells.map((p) => [surface(...p), p]));
    for (const p of mark) byId.set(surface(...p), p);
    trace = { ...base, cells: [...byId.values()] };
    return areas.map((a) => (a.id === fields.id ? trace : a));
  }
  // Al girar las ruedas sólo se ensaya el encaje. Los sectores conservan
  // su dirección de casilla incluso en vertical, donde A1 es la esquina
  // opuesta. Las zonas de la partida no se recortan hasta soltar.
  const reticula = () => canteria?.guia || view;
  function posicion(p) {
    const guia = canteria?.guia;
    return guia && view.portrait
      ? vec(guia.cols - 0.5 - p.y, guia.rows - 0.5 - p.x, p.z || 0)
      : volumen.mesa(p);
  }
  function index(x, y) {
    const p = posicion({ x, y });
    const { cols, rows } = reticula();
    if (p.x < 0 || p.y < 0 || p.x >= cols || p.y >= rows) return -1;
    return surface(Math.floor(p.x), Math.floor(p.y));
  }
  function neighborhood(key, kind, mat) {
    const i = key % stride,
      j = (key / stride) | 0;
    let mask = 0;
    for (let d = 0; d < 4; d++) {
      const x = i + bits[d][0],
        y = j + bits[d][1];
      if (
        x < 0 ||
        y < 0 ||
        x >= reticula().cols ||
        y >= reticula().rows ||
        mat.get(surface(x, y))?.kind !== kind
      )
        mask |= 1 << d;
      else if (
        kind === 3 &&
        mat.get(surface(x, y)).facing !== mat.get(key).facing
      )
        mask |= 1 << d;
      else if (
        kind === 1 &&
        (mat.get(surface(x, y)).cool !== mat.get(key).cool ||
          mat.get(surface(x, y)).calm !== mat.get(key).calm)
      )
        mask |= 16 << d;
    }
    return mask;
  }
  function heading(facing) {
    const dir = ['n', 'e', 's', 'w'].indexOf(facing);
    return view.portrait ? [1, 0, 3, 2][dir] : dir;
  }
  // El desnivel es acumulativo dentro de una misma tirada. En tramos muy
  // largos se reduce la contrahuella para conservar la lectura de la mesa.
  function flight(key, tile, mat) {
    const [dx, dy] = bits[heading(tile.facing)];
    function run(sign) {
      let x = key % stride,
        y = Math.floor(key / stride),
        n = 0;
      while (true) {
        x += dx * sign;
        y += dy * sign;
        if (x < 0 || x >= reticula().cols || y < 0 || y >= reticula().rows) break;
        const q = mat.get(surface(x, y));
        if (q?.kind !== 3 || q.facing !== tile.facing) break;
        n++;
      }
      return n;
    }
    tile.tier = run(-1);
    tile.length = 1 + tile.tier + run(1);
    tile.rise = Math.min(0.181, 0.635 / tile.length);
    tile.height = tile.rise * (tile.tier + 1);
  }
  function update(zones, hidden, veiled, reset, now) {
    const target = new Map(),
      guest = !direccion.esMaster || !!miradaDeMesa.vista;
    const fog = new Set((hidden || []).map(([x, y]) => index(x, y)));
    const front = new Set((veiled || []).map(([x, y]) => index(x, y)));
    const focus = marcasMesa.focus(),
      grab = marcasMesa.grab();
    const flags = new Uint8Array(stride * stride);
    spikes.clear();
    clouds.clear();
    pitch.clear();
    swells.clear();
    // Las tintas, la niebla y las etiquetas pueden coexistir con el suelo.
    for (const z of zones) {
      const kind = z.kind === 'rect' && z.texture ? 6 : materials[z.kind];
      if (
        !kind &&
        !['smoke', 'mist', 'tar', 'caltrops', 'rect'].includes(z.kind)
      )
        continue;
      for (const [x, y] of z.cells) {
        if (!valid({ x, y })) continue;
        const key = index(x, y);
        if (key < 0 || (guest && fog.has(key))) continue;
        if (kind && target.get(key)?.kind !== 5)
          target.set(key, {
            kind,
            texture: z.texture,
            x,
            y,
            cool: cool(z),
            calm: calm(z),
            imprinted:
              kind === 3 &&
              z.pigment === 'chalk' &&
              cartografiaDirigida.ilustrado,
            shifting: z === grab || z === trace,
            facing: z.facing || 'n',
          });
        if (z.kind === 'smoke') flags[key] |= 1;
        if (z.kind === 'mist') flags[key] |= 2;
        if (z.kind === 'tar') flags[key] |= 64;
        if (z.kind === 'caltrops') spikes.add(key);
        if (z.kind === 'tar') pitch.add(key);
        if (z.kind === 'mist' || z.kind === 'smoke') clouds.add(key);
        if (z.hidden) flags[key] |= 4;
        if (fog.has(key)) flags[key] |= 8;
        if (
          z === trace ||
          z === grab ||
          (!trace && !grab && focus && z.id === focus.id)
        )
          flags[key] |= 16;
      }
    }
    const half = target.size,
      instant = reset || reduced.matches;
    let i = 0;
    for (const [key, entry] of target) {
      const existing = cells.get(key);
      if (
        existing &&
        existing.kind === entry.kind &&
        existing.direction === 1
      ) {
        Object.assign(existing, entry);
      } else {
        const begin =
          instant || grab || (existing && existing.direction === 1)
            ? 1
            : existing?.value || 0;
        cells.set(key, {
          ...entry,
          value: begin,
          from: begin,
          since: now + Math.min(i * 36, (i / Math.max(1, half - 1)) * 164),
          direction: 1,
        });
      }
      i++;
    }
    i = 0;
    relief = false;
    for (const [key, tile] of cells) {
      if (!target.has(key) && tile.direction === 1) {
        tile.direction = -1;
        tile.from = tile.value;
        tile.since = now + Math.min(86, i++ * 13);
      }
      if (
        tile.direction < 0 &&
        (instant ||
          trace ||
          guest ||
          grab ||
          tile.shifting ||
          fog.has(key) ||
          tile.value <= 0)
      ) {
        cells.delete(key);
        continue;
      }
      if (instant) tile.value = 1;
      else if (tile.value !== (tile.direction === 1 ? 1 : 0)) {
        const d = clamp(
          (now - tile.since) / (tile.direction === 1 ? 342 : 225),
          0,
          1
        );
        tile.value = mix(
          tile.from,
          tile.direction === 1 ? 1 : 0,
          d * d * (3 - 2 * d)
        );
        if (d < 1) moving = true;
        else if (tile.direction === -1) {
          cells.delete(key);
          continue;
        }
      }
      if (tile.kind === 2 || tile.kind === 3) relief = true;
      if (tile.direction > 0) {
        tile.mask = neighborhood(key, tile.kind, target);
        if (tile.kind === 3) flight(key, tile, target);
      }
    }
    let topology = '';
    water = river = lake = false;
    function breaks(k, flag) {
      if (!(flags[k] & flag)) return 0;
      const x = k % stride,
        y = Math.floor(k / stride);
      let n = 0;
      for (let d = 0; d < 4; d++) {
        const i = x + bits[d][0],
          j = y + bits[d][1];
        if (
          i < 0 ||
          i >= reticula().cols ||
          j < 0 ||
          j >= reticula().rows ||
          !(flags[surface(i, j)] & flag)
        )
          n |= 1 << d;
      }
      return n;
    }
    compassVisibility = 1;
    const radius = globalThis.centroDeMesa?.radio?.(reticula()) ?? 0.783;
    for (let k = 0; k < stride * stride; k++) {
      const tile = cells.get(k),
        rim = front.has(k),
        progress = tile
          ? Math.round(tile.value * 255)
          : flags[k] || rim
            ? 255
            : 0;
      const code = tile?.kind || 0,
        sides = tile?.mask || 0,
        idx = k * 4;
      if (compassVisibility > 0 && progress > 0 && (code || flags[k] & 64)) {
        const x = Math.max(
          0,
          Math.abs((k % stride) + 0.5 - reticula().cols * 0.5) - 0.5
        );
        const y = Math.max(
          0,
          Math.abs(Math.floor(k / stride) + 0.5 - reticula().rows * 0.5) - 0.5
        );
        if (x * x + y * y < radius * radius)
          compassVisibility = Math.min(
            compassVisibility,
            Math.max(0, 1 - progress / 196)
          );
      }
      if (code === 1) {
        swells.add(k);
        if (tile.calm) lake = true;
        else if (tile.cool) {
          flags[k] |= 32;
          river = true;
        } else water = true;
      }
      const style = tile?.imprinted ? 2 : tile?.calm ? 1 : 0;
      // Los cuatro bits bajos dibujan la orilla. El frente oculta lo que
      // hay debajo, pero conserva una referencia para entrar o salir.
      const haze =
          breaks(k, flags[k] & 3) |
          (rim ? 16 : guest && flags[k] & 3 && veiled ? 32 : 0),
        tar = breaks(k, 64);
      if (details[idx + 2] !== haze || details[idx + 3] !== tar) {
        details[idx + 2] = haze;
        details[idx + 3] = tar;
        changed = true;
      }
      const height = Math.round((tile?.height || 0) * 255);
      if (details[idx] !== height || details[idx + 1] !== style) {
        details[idx] = height;
        details[idx + 1] = style;
        changed = true;
      }
      if (
        signal[idx] !== progress ||
        signal[idx + 1] !== code ||
        signal[idx + 2] !== sides ||
        signal[idx + 3] !== flags[k]
      ) {
        signal[idx] = progress;
        signal[idx + 1] = code;
        signal[idx + 2] = sides;
        signal[idx + 3] = flags[k];
        changed = true;
      }
      if (tile) {
        tile.signature =
          code >= 4 || (code === 1 && (tile.calm || !(sides & 15)))
            ? ''
            : '/' +
              k +
              '.' +
              code +
              '.' +
              (sides & 15) +
              tile.facing +
              (tile.cool
                ? 'r'
                : code === 3
                  ? tile.tier + '-' + tile.length + (tile.imprinted ? 'i' : '')
                  : '');
        topology += tile.signature;
      }
    }
    // Los cantos sólo cambian cuando cambia el vecindario. El movimiento de
    // las olas y las peanas se resuelve en la textura de alturas.
    const density = cells.size > 140 ? 2 : cells.size > 72 ? 1 : 0;
    const next = density + '/' + topology;
    if (reset || next !== shape) {
      shape = next;
      const byBlock = new Map();
      for (const [k, tile] of cells) {
        if (!tile.signature) continue;
        const x = k % stride,
          y = Math.floor(k / stride);
        const id =
          Math.floor(x / 6) + Math.ceil(stride / 6) * Math.floor(y / 6);
        let block = byBlock.get(id);
        if (!block) {
          block = { tiles: new Map(), key: stamp + '/' + density, foam: false };
          byBlock.set(id, block);
        }
        block.tiles.set(k, tile);
        block.foam ||= tile.kind === 1;
        block.imprinted ||= tile.imprinted;
        block.key += tile.signature;
      }
      sectors = [...byBlock.values()];
    }
  }
  // Un único frente de ondas al caer una peana. Reposo, cambio de puesto
  // y movimiento reducido se resuelven sin un reloj de animación perpetuo.
  function impact(actors, reset, now) {
    if (reset || reduced.matches || (!water && !river && !lake)) {
      startTime = -Infinity;
      steps.clear();
    }
    if ((water || river || lake) && !reduced.matches) {
      for (const actor of actors || []) {
        const key = surface(actor.x, actor.y),
          before = steps.get(actor.id);
        steps.set(actor.id, key);
        if (before == null || key === before || !valid(actor)) continue;
        const n = Math.max(1, actor.size || 1);
        const center = posicion({
          x: actor.x + (n - 1) * 0.5,
          y: actor.y + (n - 1) * 0.5,
        });
        const k = surface(Math.floor(center.x), Math.floor(center.y));
        if (cells.get(k)?.kind === 1 && cells.get(k).direction > 0) {
          startTime = now;
          wave[0] = center.x;
          wave[1] = center.y;
        }
      }
      if (steps.size !== (actors?.length || 0))
        for (const key of steps.keys())
          if (!actors?.some((a) => a.id === key)) steps.delete(key);
    }
    wave[2] = now - startTime < 875 ? (now - startTime) / 875 : -1;
  }
  // Cortar la onda en las orillas visibles, también al cambiar la niebla.
  // Sólo caben dos losas y un poco de espuma en el recorrido del frente.
  function wetBasin() {
    connected.clear();
    if (wave[2] < 0) return;
    const origin = surface(Math.floor(wave[0]), Math.floor(wave[1]));
    if (cells.get(origin)?.kind !== 1 || cells.get(origin).direction < 0) {
      startTime = -Infinity;
      wave[2] = -1;
      return;
    }
    connected.add(origin);
    for (const k of connected) {
      const tile = cells.get(k);
      for (let d = 0; d < 4; d++) {
        if (tile.mask & (1 << d)) continue;
        const x = (k % stride) + bits[d][0],
          y = Math.floor(k / stride) + bits[d][1];
        if (Math.hypot(x + 0.5 - wave[0], y + 0.5 - wave[1]) > 2.84) continue;
        const next = surface(x, y);
        if (cells.get(next)?.kind === 1 && cells.get(next).direction > 0)
          connected.add(next);
      }
    }
  }
  function contact(items) {
    wetBasin();
    const tallas = !!globalThis.centroDeMesa?.montar && !!canteria?.rose;
    if (!tallas && !water && !river && !lake && !pitch.size && !spikes.size) return;
    nextContacts.fill(0);
    for (const k of connected) nextContacts[k * 4 + 3] = 128;
    // Medir la base real en su vuelo. Sólo ceden las piedras y juncos que
    // tocan el metal. La peana, el retrato y el plano del agua quedan rígidos.
    for (const item of items) {
      if (!item.pawnFace || !item.body || item.preview) continue;
      const p = posicion(item.body);
      const r = radius * item.size;
      const reach = r + 0.12;
      const weight = Math.round(127 * clamp((0.36 - p.z) / 0.24, 0, 1));
      if (!weight) continue;
      for (
        let j = Math.max(0, Math.floor(p.y - reach));
        j < reticula().rows && j <= p.y + reach;
        j++
      )
        for (
          let i = Math.max(0, Math.floor(p.x - reach));
          i < reticula().cols && i <= p.x + reach;
          i++
        ) {
          const k = surface(i, j);
          if (!tallas && cells.get(k)?.kind !== 1 && !spikes.has(k) && !pitch.has(k))
            continue;
          const dx = p.x - i - 0.5,
            dy = p.y - j - 0.5;
          if (
            Math.hypot(
              Math.max(0, Math.abs(dx) - 0.5),
              Math.max(0, Math.abs(dy) - 0.5)
            ) >= reach
          )
            continue;
          const u = 4 * k;
          if (nextContacts[u + 2]) {
            // Dos peanas pueden compartir una casilla en duelo.
            if (Math.hypot(dx, dy) > r + 0.48) continue;
            const oldDistance =
              Math.hypot(nextContacts[u] - 128, nextContacts[u + 1] - 128) / 32;
            if (oldDistance < nextContacts[u + 2] / 64 + 0.48) {
              nextContacts[u] = nextContacts[u + 1] = 128;
              nextContacts[u + 2] = 64;
              nextContacts[u + 3] |= 127;
              continue;
            }
          }
          nextContacts[u] = clamp(Math.round(dx * 32) + 128, 0, 255);
          nextContacts[u + 1] = clamp(Math.round(dy * 32) + 128, 0, 255);
          nextContacts[u + 2] = Math.min(255, Math.round(r * 64));
          nextContacts[u + 3] |= weight;
        }
    }
    for (let i = 0; i < footprint; i++)
      if (contacts[i] !== nextContacts[i]) {
        contacts.set(nextContacts);
        changed = true;
        break;
      }
  }
  function prepare(preview, t, items) {
    const table = miradaDeMesa.vista || direccion.estado,
      scene = table?.scene;
    const id = [
      scene?.instance,
      reticula().cols,
      reticula().rows,
      view.portrait,
      preview,
      miradaDeMesa.vista?.seat || direccion.esMaster,
    ].join('/');
    const reset = id !== stamp;
    changed = false;
    if (reset) {
      stamp = id;
      cells.clear();
      signal.fill(0);
      changed = true;
    }
    const now = performance.now(),
      focus = marcasMesa.focus(),
      grab = marcasMesa.grab();
    const areas = table?.utiles?.areas;
    const spells = table?.magia?.nieblas;
    if (
      reset ||
      moving ||
      previous?.areas !== areas ||
      previous?.spells !== spells ||
      previous?.veiled !== scene?.veiled ||
      previous?.fog !== scene?.fog ||
      previous?.props !== scene?.props ||
      previous?.focus !== focus ||
      previous?.test !== muestrario.test ||
      previous?.trazo !== globalThis.centroDeMesa?.trazo ||
      previous?.ill !== cartografiaDirigida.ilustrado ||
      previous?.grab !== grab ||
      trace ||
      pending ||
      direccion.trazoDeZona()
    ) {
      moving = false;
      active = preview
        ? []
        : miradaDeMesa.vista
          ? areas || []
          : previewZones(areas || [], scene?.instance);
      if (!preview && spells?.length)
        active = active.concat(
          spells.map(({ cells }) => ({ kind: 'mist', cells }))
        );
      update(
        active,
        scene?.fog,
        scene?.vision ? scene.veiled : null,
        reset,
        now
      );
      if (!preview)
        for (const obj of scene?.props || []) {
          if (obj.kind === 'hazard' && escenografiaVelada.raised(obj)) {
            const key = index(obj.x, obj.y);
            if (key >= 0) spikes.add(key);
          }
        }
      ink = active
        .filter((z) => z.kind === 'rect' && !z.texture)
        .map((z) => [z.name, z.kind, z.hidden, z.pigment, z.cells].join(':'))
        .join(';');
      previous = {
        areas,
        spells,
        veiled: scene?.veiled,
        fog: scene?.fog,
        props: scene?.props,
        focus,
        grab,
        test: muestrario.test,
        trazo: globalThis.centroDeMesa?.trazo,
        ill: cartografiaDirigida.ilustrado,
      };
    }
    impact(table?.actors, reset, now);
    contact(items);
    if (changed) version++;
    t.minerals(
      canteria?.rose ||
        (!cartografiaDirigida.ilustrado || cells.size
          ? paper('serpentina', t)
          : null),
      water || muestrario.showing || muestrario.actual === 1
        ? paper('cauce', t)
        : null,
      river || muestrario.showing || muestrario.actual === 5
        ? paper('rio', t)
        : null,
      (lake || muestrario.showing || muestrario.actual === 11) &&
        piedrasDeMesa.estanque
        ? paper('estanque', t)
        : null,
      pitch.size || muestrario.showing || muestrario.actual === 8
        ? paper('brea', t)
        : null
    );
  }
  function at(p, footprint = 0, settled = false) {
    const tile = cells.get(surface(Math.floor(p.x), Math.floor(p.y)));
    if (!tile) return 0;
    const a = settled ? 1 : tile.value;
    if (tile.kind === 3) {
      const t = heading(tile.facing),
        dir = bits[t];
      const v =
        0.5 +
        footprint +
        (p.x - Math.floor(p.x) - 0.5) * dir[0] +
        (p.y - Math.floor(p.y) - 0.5) * dir[1];
      const n = tile.length > 6 ? 2 : 3;
      const tread =
        tile.rise *
        (tile.tier + Math.min(n, Math.floor(clamp(v, 0, 1) * n) + 1) / n);
      const lift = a + a * (1 - a) * 0.45 * (1 - clamp(tread / 0.635, 0, 1));
      return Math.max(0, tread * lift - 0.003 * (1 - a));
    }
    return (
      a *
      (offsets[tile.kind] +
        (tile.kind === 1 ? -0.158 : 0.082) * (1 - a) +
        tops[tile.kind])
    );
  }
  // Desde la esquina de A1, en las mismas unidades que los trazos del Plano.
  // Un punto situado en una junta descansa sobre el borde más alto. No se
  // consulta la elevación de selección, que cambia al mover el propio puntero.
  function heightAt(x, y) {
    if (!relief) return 0;
    const sample = (u, v) =>
      u < 0 || v < 0 || u >= columns || v >= rows
        ? 0
        : at(volumen.mesa({ x: u - 0.5, y: v - 0.5 }));
    const dx = Math.abs(x - Math.round(x)) < 0.023 ? 0.024 : 0;
    const dy = Math.abs(y - Math.round(y)) < 0.023 ? 0.024 : 0;
    let z = sample(x - dx, y - dy);
    if (dx) z = Math.max(z, sample(x + dx, y - dy));
    if (dy) z = Math.max(z, sample(x - dx, y + dy));
    if (dx && dy) z = Math.max(z, sample(x + dx, y + dy));
    return Math.max(0, z);
  }
  // Cada pieza tiene dos o tres escalones. Partir en sextos permite
  // recorrer todas las contrahuellas exactas y unir de nuevo los tramos
  // planos. El hilo y el rayo del ratón usan el mismo perfil.
  function profile(a, b) {
    if (!relief) return [{ lo: 0, hi: 1, z: 0 }];
    const cuts = [0, 1];
    for (const axis of ['x', 'y']) {
      const s = a[axis] * 6,
        e = b[axis] * 6;
      const end = Math.min(
        Math.max(s, e),
        6 * (axis === 'x' ? columns : rows) + 1
      );
      for (let i = Math.max(0, Math.floor(Math.min(s, e)) + 1); i < end; i++)
        cuts.push((i - s) / (e - s));
    }
    cuts.sort((i, j) => i - j);
    const result = [];
    for (let i = 1; i < cuts.length; i++) {
      const lo = cuts[i - 1],
        hi = cuts[i],
        u = (lo + hi) * 0.5;
      if (hi - lo < 0.000001) continue;
      const z = heightAt(mix(a.x, b.x, u), mix(a.y, b.y, u));
      const last = result[result.length - 1];
      if (last && Math.abs(last.z - z) < 0.00001) last.hi = hi;
      else result.push({ lo, hi, z });
    }
    return result;
  }
  function touchSurface(e, offset = 0) {
    if (!relief) return;
    const ray = (z) => {
      const hit = camaraLibre.puntoEnMano(e.clientX, e.clientY, z);
      if (!hit || !Number.isFinite(hit.p.x + hit.p.y)) return;
      return view.portrait
        ? { x: columns - hit.p.y, y: rows - hit.p.x }
        : hit.p;
    };
    const span = 0.72;
    const a = ray(offset + span),
      b = ray(offset);
    if (!a || !b) return;
    for (const { lo, hi, z } of profile(a, b)) {
      const cross = 1 - z / span;
      if (cross > hi + 0.000001) continue;
      const t = clamp(cross, lo, hi);
      return {
        x: mix(a.x, b.x, t),
        y: mix(a.y, b.y, t),
        z: offset + span * (1 - t),
      };
    }
  }
  function print(g, transform) {
    const s = view.tile;
    g.save();
    g.translate(view.left, view.top);
    g.scale(1, view.q);
    transform(g, s);
    for (const z of active)
      if (z.cells.length && z.kind === 'rect' && !z.texture) {
        // Reutilizar los acabados originales para las marcas sin volumen.
        utilesCanvas.stencil(g, z, s, true);
      }
    g.restore();
    g.restore();
  }
  // Sólo se graban nombres escritos por el máster. La inscripción descansa
  // junto al borde libre de una losa, sin flotar sobre el centro del grupo.
  function inscriptions(t, items) {
    const named = active.filter((z) => z.cells.length && z.name?.trim());
    if (!named.length) return;
    const free = new Set(),
      busy = new Set();
    const table = miradaDeMesa.vista || direccion.estado;
    const bearer = items.find((item) => item.turn && item.body);
    const staff = bearer && volumen.mesa(bearer.body);
    for (const a of table?.actors || []) {
      const side = a.size || 1;
      for (let di = 0; di < side; di++)
        for (let dj = 0; dj < side; dj++)
          if (valid({ x: a.x + di, y: a.y + dj }))
            busy.add(index(a.x + di, a.y + dj));
    }
    for (const a of table?.scene?.props || [])
      if (valid(a)) busy.add(index(a.x, a.y));
    for (const item of items)
      if (item.diePose && item.diePose.z < 0.48 && valid(item.diePose))
        busy.add(index(Math.round(item.diePose.x), Math.round(item.diePose.y)));
    // El último trazo tiene prioridad si hay varias zonas superpuestas.
    for (let i = named.length - 1; i >= 0; i--) {
      const z = named[i],
        name = z.name.trim();
      const chars = Array.from(name);
      let span = 0,
        left,
        row;
      free.clear();
      for (const a of z.cells) {
        const k = index(...a);
        if (!busy.has(k)) free.add(k);
      }
      if (!free.size) continue;
      for (const k of free) {
        const x = k % stride,
          y = Math.floor(k / stride);
        if (x > 0 && free.has(k - 1)) continue;
        let size = 1;
        while (x + size < view.cols && free.has(k + size)) size++;
        if (size > span || (size === span && y > row)) {
          left = x;
          row = y;
          span = size;
        }
      }
      // No cruzar una junta. Evitar también el centro de las losas contiguas.
      const center = left + Math.floor((span - 1) * 0.5) + 0.5;
      const width = Math.min(
        0.535,
        Math.max(0.226, chars.length * 0.046 + 0.078)
      );
      // El asta de turno ocupa la junta superior de la peana. Cuando su
      // proyección cae en la cartela, usar el canto opuesto de la misma losa.
      const shift =
        staff &&
        Math.abs(center - staff.x) < 0.57 * bearer.size &&
        row < Math.floor(staff.y) &&
        staff.y - row - 0.886 < 1.24 * bearer.size;
      const edgeY = row + (shift ? 0.125 : 0.886);
      let h = 0;
      for (
        let j = Math.floor(center - width * 0.5);
        j < center + width * 0.5;
        j++
      ) {
        busy.add(surface(j, row));
        const margin =
          heading(cells.get(surface(j, row))?.facing || 'n') % 2
            ? width * 0.5
            : 0.0595;
        h = Math.max(h, relieveLosas.at({ x: j + 0.5, y: edgeY }, margin));
      }
      const height = 0.119;
      // No comprimir toda una frase dentro de una loseta suelta.
      const max = Math.floor((width - 0.055) / 0.037);
      const label =
        chars.length > max ? chars.slice(0, max - 1).join('') + '…' : name;
      const w = Math.round(width * 880),
        d = 106;
      const tint = z.hidden
        ? '#3f2a40'
        : z.kind === 'hazard'
          ? '#61271b'
          : z.kind === 'water'
            ? cool(z)
              ? '#102835'
              : '#07332c'
            : '#2b241b';
      const tex = t.surface(
        'cartela-' + i,
        [label, tint].join('|'),
        w,
        d,
        (g) => {
          const { blend, brass } = tallerNogal;
          g.fillStyle = blend(g, 0, 0, w, d, brass);
          g.fillRect(0, 0, w, d);
          chamfer(g, 4, 4, w - 8, d - 8, 20);
          g.fillStyle = '#21170e';
          g.fill();
          chamfer(g, 7, 7, w - 14, d - 14, 18);
          g.fillStyle = blend(g, 0, 7, 0, d - 7, [tint, '#0b1515', tint]);
          g.fill();
          g.strokeStyle = '#c9a97582';
          g.lineWidth = 1.6;
          g.stroke();
          g.save();
          g.globalAlpha = 0.095;
          g.drawImage(stone(2), 0, 0, w, d);
          g.restore();
          for (const x of [22, w - 22]) {
            g.beginPath();
            g.arc(x, d * 0.5 + 2, 6, 0, tau);
            g.fillStyle = '#070705';
            g.fill();
            g.beginPath();
            g.arc(x, d * 0.5, 5.5, 0, tau);
            g.fillStyle = blend(
              g,
              x - 4,
              d * 0.5 - 5,
              x + 4,
              d * 0.5 + 6,
              brass
            );
            g.fill();
          }
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.font = 'italic 56px Georgia, serif';
          g.fillStyle = '#100b06';
          g.fillText(label, w / 2, d * 0.515 + 3, w - 64);
          g.fillStyle = '#ffeab9';
          g.fillText(label, w / 2, d * 0.515, w - 64);
        },
        1
      );
      const model = t.mesh('cartela/' + width, (poly) => {
        const path = volumen.box(width, height, 0.021, -width / 2, -height / 2);
        volumen.plane(
          poly,
          [path],
          0.011,
          (p) => ({ x: 0.5 + p.x / width, y: 0.5 + p.y / height }),
          35
        );
        volumen.border(poly, path, [
          [0, 0.011],
          [0.002, 0.008, 19],
          [0.002, 0.002, 10],
          [0.001, 0, 19],
        ]);
      });
      t.add(model, tex, vec(center, edgeY, h + 0.006), undefined, {
        brass: true,
      });
    }
  }
  function summary() {
    const count = {};
    for (const tile of cells.values())
      count[tile.kind] = (count[tile.kind] || 0) + 1;
    return {
      agua: count[1] || 0,
      rio: [...cells.values()].filter((tile) => tile.cool).length,
      serena: [...cells.values()].filter((tile) => tile.calm).length,
      onda: wave[2] >= 0,
      cauceDeOnda: connected.size,
      muro: count[2] || 0,
      escalera: count[3] || 0,
      escaleraIlustrada: [...cells.values()].filter((tile) => tile.imprinted)
        .length,
      peligro: count[4] || 0,
      vacio: count[5] || 0,
      textura: count[6] || 0,
      cambiando: moving,
      trazando: trace?.cells.length ?? null,
      revision: version,
      bruma: clouds.size,
      abrojos: spikes.size,
      brea: pitch.size,
      corrientes: swells.size + pitch.size > 0 && !reduced.matches,
      aire: !!clouds.size && !reduced.matches,
    };
  }
  // xy de la textura en coordenadas del mundo. En vertical la mesa gira, el cauce no cambia.
  const shader = `
    vec2 paperPoint(vec2 p){
      // El cauce y la brea siguen en unidades de mesa al girar las ruedas.
      if(carved)p*=vec2(basis[0].x,basis[1].y);
      return rocks.z>0.?(tableSpan-p).yx:p;
    }
    vec2 mirrored(vec2 p){return 1.-abs(fract(p*.5)*2.-1.);}
    vec3 serpentine(vec3 base){
      vec2 p=paperPoint(local.xy);
      vec2 chip=floor(p);
      vec2 sheet=p*.263+vec2(grain(chip+4.),grain(chip-5.));
      vec3 jadeite=texture(jade,mirrored(sheet),-.37).rgb;
      float v=dot(jadeite,vec3(.37,.51,.12));
      vec3 verdigris=(jadeite.gbr*.29+vec3(v)*.71)*vec3(.88,1.04,1.);
      float reserve=1.-rocks.w*(1.-smoothstep(.72,.86,length(local.xy-tableSpan*.5)));
      return base+reserve*((verdigris-vec3(.335,.39,.353))*.66+vec3(.024,.016,.005));
    }
    float coastline(vec2 p,int mask){
      vec2 d=min(vec2((mask&8)!=0?p.x:1.5,(mask&1)!=0?p.y:1.5),
                 vec2((mask&2)!=0?1.-p.x:1.5,(mask&4)!=0?1.-p.y:1.5));
      return min(d.x,d.y);
    }
    // Los extremos de cada muestra se solapan un poco. Repetir reflejando
    // el bloque produciría una V en las corrientes que cruzan varias losas.
    vec3 streamPoint(sampler2D source,vec2 p){
      vec2 f=fract(p+vec2(.31,.43));
      vec2 uv=f*.848+.018;
      vec2 dx=dFdx(p)*.681,dy=dFdy(p)*.681;
      vec2 w=1.-smoothstep(vec2(.0),vec2(.141),f);
      vec3 a=textureGrad(source,uv,dx,dy).rgb;
      if(w.x>.0)a=mix(a,textureGrad(source,uv+vec2(.848,0.),dx,dy).rgb,w.x);
      if(w.y>.0){
        vec3 b=textureGrad(source,uv+vec2(.0,.848),dx,dy).rgb;
        if(w.x>.0)b=mix(b,textureGrad(source,uv+vec2(.848),dx,dy).rgb,w.x);
        a=mix(a,b,w.y);
      }
      return a;
    }
    // La orilla y el lecho están fijados al mapa. Dos trenes de ondas en
    // direcciones distintas refractan la lámina y rompen la luz a su paso.
    // Los muestrarios en el canto y en el estuche permanecen en reposo.
    vec3 springWater(vec2 p,float side,vec3 ray,vec3 L,float life){
      bool calm=layer.g==1.;
      float t=(int(relief.w)&128)!=0?0.:driftTime;
      vec2 course=paperPoint(p);
      float advect=dot(course,vec2(4.6,15.2))-.97*t;
      float crosswind=dot(course,vec2(-7.3,5.1))+.64*t;
      float a=sin(dot(course,vec2(8.15,10.36))+2.4*life-1.42*t);
      float b=cos(dot(course,vec2(22.7,-9.6))+.89*a-.6*life-.75*t);
      float c=sin(course.x*43.+2.45*sin(course.y*18.-course.x*.76-.87*t)+1.4*b-1.64*t);
      float d=cos(course.y*36.-a*2.7+1.6*c-1.96*t);
      vec2 swell=vec2(sin(crosswind+.59*a),sin(advect+.64*b));
      vec2 warp=vec2(.016*b-.005*d,.012*a+.009*c)+.011*swell;
      vec2 refraction=ray.xy*(.074+.002*d)/max(.6,ray.z);
      float crest=0.;
      if(ripple.z>=0.&&(int(relief.w)&256)!=0){
        vec2 delta=p-ripple.xy;
        float rad=length(delta);
        float arc=rad-.33-1.6*ripple.z+.008*b;
        float falloff=(1.-ripple.z)*(1.-smoothstep(.09,.31,abs(arc+.088)));
        crest=cos(arc*46.)*falloff*(1.-smoothstep(.002,.117,arc));
        vec2 face=delta/max(.18,rad);
        refraction+=face*crest*.032;
        warp+=face*crest*.035;
      }
      // Variación lenta en coordenadas del mundo. En un río ancho dos
      // tramos sucesivos nunca repiten una fila de destellos ni de cantos.
      vec2 flow=paperPoint(p+refraction)+.29*warp+.008*swell;
      float current=sin(.783*flow.x+.441*flow.y+sin(flow.y*.937));
      float pool=cos(.356*flow.x-.786*flow.y+.684*current);
      vec2 s=(flow+vec2(.31*current+.17*pool,.232*pool-.129*current))*.402;
      int neighbors=int(relief.z)>>4;
      float cool=(int(relief.w)&32)!=0?1.:0.;
      if(neighbors!=0){
        float shore=coastline(fract(p),neighbors);
        cool=mix(.5,cool,smoothstep(.0,.283,shore));
      }
      vec3 bed=vec3(.06,.375,.385);
      if(!calm&&cool<1.&&(int(rocks.y)&1)!=0)bed=streamPoint(waterbed,s);
      float light=dot(bed,vec3(.37,.45,.18));
      vec3 water=bed*vec3(.972,.864,.946)+vec3(.004,.002,.025);
      water+=vec3(.223,.138,.047)*smoothstep(.48,.72,light);
      if(cool>0.){
        vec3 stream=(int(rocks.y)&2)!=0?streamPoint(gravel,s*.86):vec3(.234,.322,.38);
        float glint=smoothstep(.41,.671,stream.g);
        stream=(stream-.29)*1.17+vec3(.239,.287,.308)+vec3(.07,.08,.096)*glint;
        water=mix(water,stream,cool);
      }
      vec3 normal=normalize(vec3(warp*6.+vec2(.054*d,-.05*b),1.));
      vec3 r=reflect(-ray,normal);
      float flash=max(0.,dot(normal,normalize(L+ray)));
      float gleam=pow(flash,342.)*(.46+.47*max(.0,d));
      float edge=pow(1.-clamp(dot(normal,ray),0.,1.),3.);
      vec3 reflection=studio(r);
      // Agua sin fondo figurativo. La luz rasante dibuja pliegues largos,
      // independientes de la cuadrícula, también en interiores.
      if(calm&&(int(rocks.y)&4)!=0){
        vec2 l=flow*vec2(.31,.292)+.058*vec2(pool,current)+.135*warp;
        l+=vec2(.024,-.011)*t;
        vec3 fresh=streamPoint(stillwater,l);
        vec3 bank=streamPoint(stillwater,vec2(l.y*.7+.4,-l.x*.76)+vec2(.018,.012)*t);
        light=dot(fresh,vec3(.29,.48,.23));
        water=fresh*vec3(1.02,1.14,1.01)+bank*.195;
        water+=vec3(.022,.048,.045)+vec3(.175,.18,.172)*smoothstep(.34,.63,light);
        water+=vec3(.72,.76,.83)*max(0.,crest)*.16;
      }else if(calm){
        float curl=stoneNoise(vec3(flow*vec2(2.6,6.),.38+current*.2));
        float curl2=stoneNoise(vec3(flow*vec2(5.,15.),curl+1.));
        float glimmer=(1.-smoothstep(.0,.055,abs(curl+.19*curl2-.61)))*smoothstep(.26,.65,curl2);
        float fold=sin(flow.y*36.+flow.x*5.+4.7*curl+1.6*pool+.53*b);
        float silk=smoothstep(.71,.99,fold)*smoothstep(.39,.73,curl);
        water=mix(vec3(.062,.127,.158),vec3(.243,.378,.42),.26+.54*curl+.223*pool);
        water+=(.111*(curl2-.4)+.034*fold+.008*d)*vec3(.9,1.,1.);
        water+=vec3(.52,.67,.67)*(.59*glimmer+.21*silk+.29*max(crest,0.));
        water+=vec3(.06,.099,.107)*(1.-smoothstep(.012,.074,side));
        light=.16;
      }
      water+=reflection*(.016+.143*edge)+gleam*vec3(1.,.927,.814)*.347;
      water+=vec3(.234,.27,.25)*(.6*max(0.,crest)+.2*crest);
      water+=vec3(.032,.067,.065)*(.57*d+.36*b)*(.38+light);
      float shore=1.-smoothstep(.018,.238,side);
      vec2 footprint=fwidth(p);
      float crisp=1.-smoothstep(.002,.014,max(footprint.x,footprint.y));
      // Filamentos de espuma sobre las crestas, con anchura filtrada a distancia.
      float roll=advect*1.95-1.05*t+1.37*swell.x+1.32*a+.82*b;
      float comb=1.-smoothstep(.0,.32+.44*(1.-crisp),abs(sin(roll)));
      float broken=smoothstep(.35,1.31,swell.y+.51*b-.48*c);
      float rim=comb*broken*(.16+.84*crisp)*(.84-.52*shore)*smoothstep(-.65,.43,c+d);
      water+=vec3(.67,.795,.87)*(rim*(calm?.27:.34)+.046*swell.y+.017*swell.x);
      float fleck=mix(.5,grain(floor(p*306.)),crisp);
      float spray=side+.007*c+.005*b+.017*(fleck-.5);
      water*=1.-.38*shore;
      water*=1.+.094*pool-.051*current;
      water+=vec3(.103,.078,.032)*shore*shore;
      float foam=smoothstep(-.15,.84,b+.6*a-.72*d)*(1.-smoothstep(.02,.086,spray));
      float ripple=1.-smoothstep(0.,.01,abs(spray-.056+.008*d));
      water+=vec3(.74,.819,.741)*(.46*foam+.29*ripple*shore)*(.43+.77*fleck)*(calm?.22:1.);
      water+=vec3(.34,.44,.38)*(1.-smoothstep(0.,.044,spray))*(.58+.36*d)*(calm?.28:1.);
      water=mix(water,vec3(dot(water,vec3(.27,.65,.08))),.254*cool);
      vec2 tile=abs(fract(p)-.5);
      float dist=.5-max(tile.x,tile.y);
      water*=.68+.32*smoothstep(.009,.032,dist);
      water+=vec3(.125,.167,.153)*(1.-smoothstep(.0,.008,abs(dist-.023)))*max(.12,c);
      return water;
    }
    // Los estratos comparten el mismo campo de densidad. La deriva sigue
    // coordenadas del mundo. En órbita cada altura se ve bajo su propio ángulo.
    vec4 vapour(vec2 p,float h,float layers,bool dark,float side,float t,vec3 sun){
      vec2 wind=vec2(.085,-.037);
      if(!dark)wind=vec2(-.049,.022);
      vec2 a=p*vec2(.39,.46)-wind*t;
      vec3 flow=texture(skin,mirrored(a*.64+vec2(.13*h,-.09*h)),.1).rgb;
      vec2 b=p+vec2(flow.r-.52,flow.g-.49)*.53+vec2(h*.18,-h*.42);
      vec3 f=texture(skin,mirrored(.58*b-wind*t*(.64+h)+vec2(.15,.43)),.0).rgb;
      vec3 w=texture(skin,mirrored(1.38*b+wind.yx*t*.46),.1).rgb;
      float billow=.54*flow.r+.29*f.g+.17*w.r;
      float mask=1.-.87*(1.-smoothstep(.0,.13+.27*h,side+.041*(w.r-.5)));
      float bulk=smoothstep(.03+h*.955,.754+h*.62,billow);
      float falloff=dark?1.-h*.86:1.-h*1.52;
      float rag=clamp(.17+.85*bulk+.14*f.b+.18*w.r,.0,1.22);
      float glint=smoothstep(.235,.781,f.g*.62+w.g*.25+flow.b*.25);
      vec3 v=dark?mix(vec3(.065,.067,.08),vec3(.459,.401,.347),glint):
        mix(vec3(.314,.402,.454),vec3(.905,.934,.94),glint);
      v*=.815+.25*flow.g+.196*bulk;
      float alpha=(1.-exp(-layers*rag*mask*falloff*(dark?3.5:2.86)));
      return vec4(v,alpha);
    }
    // Capa de pez negra. La muestra atraviesa las juntas sin repetirse en
    // cada piedra. El reflejo y el menisco se calculan con la cámara actual.
    vec3 bitumen(vec2 p,float side,vec3 ray,vec3 L,vec3 under) {
      vec2 s=paperPoint(p);
      float pool=stoneNoise(vec3(s*2.9,5.7));
      bool miniature=(int(relief.w)&128)!=0;
      float t=miniature?0.:driftTime;
      // La pez se pliega sobre sí misma. Los bordes se adhieren al suelo.
      float free=smoothstep(.0,.18,side);
      vec2 strain=vec2(sin(3.21*s.y+pool*.98-.53*t),cos(3.54*s.x+pool+.45*t));
      s+=free*(.041*strain+.013*sin(6.76*s.yx+strain+vec2(.36,-.62)*t));
      vec2 grainUV=s*vec2(.437,.424)+.032*vec2(sin(s.y*4.+pool*3.),cos(s.x*4.+pool));
      vec3 scan=(int(rocks.y)&8)!=0?streamPoint(resin,grainUV):vec3(.057+.17*pool*pool);
      float height=dot(scan,vec3(.26,.55,.19));
      float ripple=stoneNoise(vec3(s*9.2,2.1*pool));
      float glint=smoothstep(.058,.37,height);
      vec2 change=vec2(dFdx(height),dFdy(height))/max(fwidth(s),.001);
      vec2 roll=vec2(-sin(7.*p.y+3.1*pool+.61*t),cos(8.*p.x+3.6*ripple-.44*t));
      vec3 reliefNormal=normalize(vec3(.21*roll+.049*clamp(change,-3.,3.),1.));
      vec3 gloss=studio(reflect(-ray,reliefNormal));
      vec3 jet=vec3(.032,.025,.025)+vec3(.72,.79,.87)*scan;
      float shine=pow(max(0.,dot(reliefNormal,normalize(L+ray))),49.);
      jet+=gloss*(.03+.438*glint)+vec3(.754,.798,.841)*shine*(.015+.25*glint);
      jet+=vec3(.07,.048,.026)*max(0.,pool-.47);
      // La tensión superficial al pie de una ficha deja una arruga brillante
      // en el lado de la luz. La posición proviene de la misma peana física.
      if(!miniature){
        vec4 foot=floor(texelFetch(tileLevels,ivec2(floor(p))+ivec2(0,${2 * ladoMaximo}),0)*255.+.5);
        float press=mod(foot.w,128.)/127.;
        if(press>0.){
          vec2 offset=fract(p)-.5-(foot.xy-128.)/32.;
          float v=length(offset)-foot.z/64.+.047*(pool-.5)+.016*strain.x+.028*(ripple-.5);
          float ridge=1.-smoothstep(.0,.011,abs(v-.026));
          float edge=1.-smoothstep(.0,.073,abs(v));
          float rim=.22+.78*max(0.,dot(normalize(offset+vec2(.001)),L.xy)*1.5);
          jet=mix(jet,vec3(.027,.016,.012),press*edge*.71);
          jet+=vec3(.559,.49,.401)*ridge*press*rim*smoothstep(.33,.75,ripple);
          jet+=gloss*press*edge*.18*rim;
        }
      }
      float delta=side+.052*(pool-.6)+.04*(ripple-.57)+.04*(height-.15);
      float meniscus=1.-smoothstep(.007,.026,abs(delta-.04));
      vec3 film=mix(under*vec3(.25,.187,.134),jet,smoothstep(.013,.052,delta));
      return film*(.72+.28*smoothstep(.012,.091,side)) + meniscus*(.065+.188*glint)*gloss;
    }
    bool landscape(vec3 under,vec3 n,vec3 L){
      int type=int(relief.y),flags=int(relief.w);
      float life=relief.x;
      vec2 p=local.xy;
      float side=coastline(fract(p),int(relief.z));
      vec3 ray=normalize(eye-world*convergence);
      vec3 base=under;
      float shine=.12,veil=1.;
      if(kind==61){
        float margin=coastline(fract(p),int(layer.b)&15);
        vec4 field=vapour(p,uv.x,uv.y,(flags&1)!=0,margin,driftTime,L);
        base=field.rgb;
        // El humo se levanta sobre la piedra, pero su proyección debe
        // desvanecerse antes de alcanzar los herrajes del marco.
        vec2 ground=p-ray.xy*local.z/max(.08,ray.z);
        vec2 trim=min(ground,tableSpan-ground);
        veil=field.a*1.28*smoothstep(-.006,.095,min(trim.x,trim.y));
        if((int(layer.b)&16)!=0)veil=min(.91,veil*1.53);
        if((int(layer.b)&32)!=0)veil*=.55;
        if((flags&4)!=0)veil*=.64;
        if((flags&8)!=0)veil*=.42;
      }else if(kind>=62){
        // El atlas de las ruinas tiene fibra arriba y caliza abajo. Los
        // herrajes comparten una pátina, incluso en la cara del reverso.
        float l=max(0.,dot(n,L));
        float high=pow(max(0.,dot(n,normalize(ray+L))),24.);
        float edge=pow(1.-clamp(dot(n,ray),0.,1.),3.);
        float micro=stoneNoise(local*177.)-.5;
        float weathering=stoneNoise(local*vec3(19.,23.,31.));
        vec3 env=studio(reflect(-ray,n));
        if(kind>=80){
          base=noble(n,L,ray,shine);
        }else if(kind>=76&&kind<=78){
          float warp=.018*sin(12.*uv.x+18.*uv.y)+weathering*.041;
          vec2 fibre=vec2(uv.x,uv.y+warp);
          float bark=texture(skin,.02+mirrored(fibre)*vec2(.96,.462),-.32).r;
          float veins=stoneNoise(vec3(fibre*vec2(13.,103.),.31));
          float ridge=stoneNoise(vec3(fibre*vec2(5.,29.),.79));
          float split=1.-smoothstep(.0,.118,abs(veins-.21));
          float charred=smoothstep(.011,.85,.39*ridge+.19*veins+.505*bark+.084*micro);
          vec3 grain=kind==76?mix(vec3(.207,.119,.078),vec3(.904,.737,.536),charred):
            mix(vec3(.041,.032,.029),vec3(.364,.342,.308),charred);
          base=grain*(.62+.54*l-.16*split)+(.017+.044*high)*env+.037*edge;
          if(kind>76){
            float flare=smoothstep(.35,.76,weathering)*split;
            base+=vec3(.91,.18,.012)*flare*(kind==78?1.:.52);
            if(kind==78)base+=vec3(.49,.11,.013)*smoothstep(.21,.57,local.z)*(.43+.67*veins);
          }
          shine=.12;
        }else if(kind==71){
          float ridge=stoneNoise(local*vec3(106.,118.,18.)+vec3(.87*sin(local.z*17.),.31,0.));
          vec2 fibre=vec2(local.z*1.04,local.y*1.49+local.x*2.7+.072*sin(local.z*18.));
          float v=texture(skin,.02+mirrored(fibre)*vec2(.96,.462),-.32).r;
          vec3 grain=mix(vec3(.114,.077,.064),vec3(.59,.435,.307),smoothstep(.22,.81,ridge*.61+v*.39));
          float moss=smoothstep(.57,.81,weathering+.21*micro+.13*n.z-.21*smoothstep(.06,.27,local.z));
          base=mix(grain,vec3(.241,.25,.102)*(.65+.57*ridge+.47*micro),moss);
          base*=.59+.69*l+.15*micro+.063*edge;
          base+=vec3(.074,.042,.022)*high+vec3(.023,.021,.015);
          shine=.067;
        }else if(kind==70){
          base=vec3(.171,.155,.138)*(.46+.49*l+.44*micro+.3*weathering)+env*(.19+.23*edge+.23*micro)+high*.43;
          shine=.54;
        }else if(kind==72) {
          vec2 fibre=vec2(local.x*.93+.17*uv.x,local.y*1.27+local.z*1.47+.026*weathering);
          vec3 grain=texture(skin,.02+mirrored(fibre)*vec2(.96,.462),-.32).rgb;
          float v=dot(grain,vec3(.29,.57,.14));
          base=(mix(grain,vec3(v),.49)*(.86+.38*weathering+.19*micro)+vec3(.037,.022,.012))*(.59+.63*l);
          base+=vec3(.148,.107,.058)*(high+.34*edge);
          shine=.19;
        }else if(kind==62||kind==67) {
          vec2 fibre=kind==62?uv:vec2(local.z*1.14,local.y*1.7+local.x*2.7+.09*sin(local.z*14.));
          vec3 grain=texture(skin,vec2(.02,.019)+mirrored(fibre)*vec2(.96,.462),-.32).rgb;
          float v=dot(grain,vec3(.29,.57,.14));
          base=mix(grain,vec3(v),kind==62?.34:.53)*vec3(.956,.99,1.1);
          base=base*(.53+.67*l)*(.86+.27*weathering+.15*micro)+vec3(.04,.023,.013);
          base+=vec3(.96,.68,.42)*high*(.028+.22*v);
          if(kind==67)base*=.94;
          shine=.23;
        }else if(kind==63){
          vec3 rock=texture(skin,vec2(.019,.518)+mirrored(uv)*vec2(.962,.461),-.31).rgb;
          float lum=dot(rock,vec3(.34,.52,.14));
          float wear=smoothstep(.22,.69,n.z)*(1.-smoothstep(.72,.975,n.z));
          base=mix(rock,vec3(lum)*vec3(.89,.94,1.08),.39);
          base*=.87+.28*weathering+.1*micro;
          base=base*(.58+.67*l)+wear*vec3(.101,.094,.072)+high*.056;
          float lichen=smoothstep(.69,.87,weathering+.28*micro+.21*(1.-smoothstep(.0,.13,local.z)));
          base=mix(base,vec3(.236,.247,.131)*(.41+.83*l+.42*micro),.65*lichen);
          shine=.097;
        }else if(kind==66){
          base=vec3(.063,.045,.036)*(.51+.63*l+.28*micro);
        }else if(kind==68){
          base=mix(vec3(.453,.082,.018),vec3(1.,.51,.086),smoothstep(.31,.82,weathering+.24*micro));
        }else{
          bool brass=kind==65;
          float rust=smoothstep(.23,.71,weathering+.27*micro);
          vec3 metal=brass?vec3(.456,.301,.157):vec3(.188,.17,.164);
          metal=mix(metal,brass?vec3(.269,.194,.106):vec3(.25,.142,.08),rust*.56);
          base=metal*(.49+.53*l+.36*micro);
          base+=env*(brass?vec3(.59,.43,.242):vec3(.27,.29,.32))*(.64+.77*edge+.41*micro);
          base+=high*(brass?vec3(.82,.569,.27):vec3(.467,.438,.41))*(.7+micro);
          shine=.57;
        }
      }else if(kind==59||kind==60){
        // Los biseles finos recuperan la silueta incluso al encoger la muestra.
        float edge=min(min(uv.x,uv.y),1.-uv.x-uv.y);
        float smear=clamp(length(fwidth(uv))*.39,.025,.38);
        float rim=(1.-smoothstep(.0,.067+smear,edge))*(1.-smoothstep(.10,.51,smear));
        // La textura atraviesa las facetas de cada pieza, incluidos sus biseles.
        float v=stoneNoise(local*85.4);
        float patina=stoneNoise(local*vec3(52.,48.,29.)+vec3(1.,.6,2.4));
        float grit=grain(floor(local.xy*432.+local.z*56.))-.5;
        float detail=1.-smoothstep(.004,.023,length(fwidth(local)));
        vec3 steel=mix(vec3(.037,.038,.045),vec3(.442,.417,.391),.31+.35*n.z+.18*v);
        float shineEdge=pow(max(.0,dot(n,normalize(ray+L))),15.);
        base=(kind==59?steel:mix(vec3(.136,.072,.054),vec3(.448,.181,.094),v))*(.52+1.26*max(.0,dot(n,L)));
        base+=studio(reflect(-ray,n))*.51+vec3(.91,.813,.732)*shineEdge;
        base+=vec3(.31,.255,.191)*smoothstep(.069,.129,local.z);
        base=mix(base,vec3(.225,.064,.021)*(.82+.55*v),.67*smoothstep(.47,.81,patina+.21*grit*detail));
        base*=1.+detail*(.19*grit+.29*(v-.5));
        base+=vec3(.54,.46,.38)*rim*(.29+v)*(.32+.68*max(.0,dot(n,L)));
      }else if(kind>=51){
        
        if(kind==58){
          float rho=length(uv-.5);
          float froth=mix(.5,grain(floor(local.xy*313.)),1.-smoothstep(.003,.018,length(fwidth(local.xy))));
          float wave=sin(local.x*142.+sin(local.y*84.));
          float wake=rho+.027*wave+.041*(froth-.5);
          float white=1.-smoothstep(.001,.069,abs(wake-.246));
          base=mix(vec3(.021,.116,.103),vec3(.94,.944,.804),white);
          veil=smoothstep(.03,.93,life)*(.379+.324*froth)*(1.-smoothstep(.225,.494,rho));
        }else{
        float v=dot(under,vec3(.27,.58,.15));
        float scatter=grain(floor(vec2(local.x*315.,(local.y+local.z)*366.)))-.5;
        float close=1.-smoothstep(.002,.021,length(fwidth(local)));
        v+=scatter*.082*close;
        float l=max(0.,dot(n,L));
        if(kind==51||kind==54){
          float wet=1.-smoothstep(.0,.06,local.z);
          base=kind==51?vec3(.51,.482,.389):vec3(.363,.361,.33);
          base*=.23+v*1.545;
          base*=.66+.48*smoothstep(.0,.059,local.z);
          base*=.538+.64*l;
          float mat=smoothstep(.192,.287,under.r-under.b)*smoothstep(.48,.79,n.z);
          base=mix(base,vec3(.39,.396,.13)*(v+.435),.56*mat);
          if((flags&32)!=0)base=mix(base,vec3(v)*(.63+.27*n.z)*vec3(.805,.908,.96),.569);
          base+=vec3(.68,.75,.73)*pow(max(0.,dot(n,normalize(ray+L))),54.)*(.14+wet*.315);
        }else if(kind==52||kind==53){
          float x=smoothstep(.0,.24,local.z);
          vec3 tips=kind==53?vec3(.944,.74,.34):vec3(.72,.751,.216);
          base=mix(vec3(.189,.237,.073),tips,.91*x)*(.74+.52*abs(dot(n,L))+.25*v);
          base+=vec3(.13,.117,.075)*step(.013,local.z)*smoothstep(.68,.957,abs(dot(n,L)));
        }else{
          float bevel=max(0.,n.z);
          base=mix(under,vec3(v),.33)*(.79+.329*v);
          if(type==3 && layer.g==2. && paperFrame.z!=0.){
            // Proyectar el mismo pliego en cada huella sin repetirlo por escalón.
            vec2 tileUV=p/tableSpan;
            vec2 sheet=paperFrame.z>0.?tileUV:1.-tileUV.yx;
            sheet=(sheet-.5)*paperFrame.xy+.5;
            // Una pincelada del plano no debe estirarse por el canto vertical.
            // Teñir el perfil de caliza con el tono medio del dibujo contiguo.
            float face=smoothstep(.22,.74,n.z);
            vec4 paint=texture(mineral,sheet,mix(4.3,-.38,face));
            vec3 cut=base*(.17+1.62*paint.rgb);
            if(all(lessThanEqual(abs(sheet-.5),vec2(.5))))
              base=mix(base,mix(cut,paint.rgb*1.065,face),paint.a);
          }else if(kind==56)base*=vec3(.99,1.,1.02);
          if(kind==57)base*=vec3(.56,.64,.68);
          float wear=smoothstep(.388,.758,n.z)*(1.-smoothstep(.81,.985,n.z));
          // La contrahuella recoge luz rebotada de la huella inferior.
          float bounce=type==3?.28*(1.-bevel):0.;
          base*=(.34+.67*l)*(.81+.19*bevel)+bounce;
          base+=wear*vec3(.148,.118,.074)*(.43+v);
          if(type==3 && layer.g==2.)base+=wear*vec3(.04,.04,.027);
          base+=pow(max(0.,dot(n,normalize(ray+L))),22.)*.06;
        }
        }
      }else if(kind==12){
        if(type!=1)return false;
        vec3 rim=(flags&32)!=0?vec3(.075,.111,.139):vec3(.036,.202,.191);
        base=mix(under*.77,rim+.13*under,life)*(.59+.45*n.z);
      }else{
        if(type==1){
          base=springWater(p,side,ray,L,life);
          shine=.74;
        }else if(type==2||type==3){
          base=vec3(.098,.086,.077)+under*.072;
        }else if(type==5){
          float lip=1.-smoothstep(.012,.084,side);
          float nick=stoneNoise(vec3(p*36.,7.));
          base=vec3(.039,.032,.041)+under*.018;
          base+=vec3(.116,.10,.079)*lip*(.18+nick)*(.65+.35*sin(p.x*11.+p.y*17.));
          if((flags&128)!=0)base+=vec3(.56,.461,.353)*lip;
        }else if(type==4){
          vec2 pos=paperPoint(p);
          float spur=abs(fract((pos.x+pos.y)*3.)-.5);
          float seam=1.-smoothstep(.015,.05,side);
          float band=(1.-smoothstep(.104,.132,spur))*(1.-smoothstep(.005,.193,side));
          float stria=sin(2.2*pos.x+3.46*pos.y+under.g*4.);
          vec3 red=vec3(.58,.14,.088)*(.76+.56*under.r+.069*stria);
          base=mix(under,red,.71);
          base+=vec3(.42,.255,.112)*band;
          base+=vec3(.34,.124,.091)*seam;
          base*=.86+.14*smoothstep(.013,.054,.5-max(abs(fract(p.x)-.5),abs(fract(p.y)-.5)));
        }
        if(life<.999&&type!=2&&type!=3&&type!=6){
          float r=length(fract(p)-.5)+.055*sin(p.x*17.+p.y*9.);
          float distanceToRim=r+ .218-life*1.02;
          float foam=1.-smoothstep(0.,.066,abs(distanceToRim));
          base=mix(under,base,1.-smoothstep(-.18,.18,distanceToRim));
          base+=foam*vec3(.21,.306,.258);
        }
        if((flags&64)!=0&&type!=5){
          float border=(flags&128)!=0?side:coastline(fract(p),int(layer.a));
          base=bitumen(p,border,ray,L,under);
          shine=.74;
        }
        if((flags&3)!=0){
          bool dark=(flags&1)!=0;
          vec3 cloud=dark?vec3(.133,.116,.123):vec3(.49,.59,.65);
          if((flags&128)!=0){
            float haze=stoneNoise(vec3(p*2.14,1.4));
            float billow=stoneNoise(vec3(p*6.,haze*2.6));
            base=cloud*(.37+1.05*haze+.74*billow);
          }else{
          float edge=coastline(fract(p),int(layer.b)&15);
            base=mix(base,cloud,smoothstep(.01,.157,edge)*(dark?.47:.36));
          }
        }
      }
      if((int(layer.b)&16)!=0&&(flags&3)==0){
        float breath=stoneNoise(vec3(p*3.1,.64));
        base=mix(base,vec3(.113,.133,.16)*(.81+.37*breath),.55);
      }
      if((flags&16)!=0&&side<.06&&kind<51){
        float line=1.-smoothstep(.018,.056,side);
        base+=vec3(.158,.208,.18)*line;
      }
      if((flags&4)!=0)base=mix(base,vec3(.136,.117,.211),.38);
      if((flags&8)!=0){
        float trace=smoothstep(.887,.956,fract((p.x+p.y)*3.58));
        base=mix(base,vec3(.107,.098,.125)+vec3(.141,.118,.089)*trace,.64);
      }
      float direct=max(0.,dot(n,L));
      #ifdef SOFTWARE
        vec2 spot=.5+.5*(world.xy+world.z*sunSlope-lightFrame.xy)/lightFrame.z;
        float shade=texture(shadows,vec3(spot,.5-(world.z+.0017)/32.));
        if(any(greaterThan(abs(spot-.5),vec2(.497))))shade=1.;
      #else
        float shade=visibility(world,direct);
      #endif
      if((flags&128)!=0)shade=1.;
      // El paño del cofre ya incluye la oclusión de su propia bóveda. Un
      // rebote cálido conserva la talla al quedar a contraluz en la mesa.
      if(kind==86||kind==87)base+=vec3(.23,.134,.076)*base*(1.-shade);
      base*=mix(kind==86||kind==87?.74:.566,1.034,shade);
      base=byLantern(base,world+origin,n,ray,shade,shine,0.);
      if(kind==73||kind==74){
        float contour=clamp(dot(n,ray),0.,1.);
        vec3 hue=kind==73?vec3(1.,.51,.116):vec3(.236,.705,1.);
        base=mix(hue,vec3(1.,.988,.827),smoothstep(.072,.897,contour));
        base+=vec3(.14,.155,.187)*pow(contour,5.);
      }
      if(kind==75){
        base=mix(vec3(1.,.897,.49),vec3(.991,.192,.019),uv.y);
      }
      if(kind==79){
        float s=fract(uv.y);
        float ember=.58*max(.0,dot(n,ray))+.28*(1.-uv.x)+.22*s-.23*uv.x;
        base=mix(vec3(.665,.077,.009),vec3(1.,.376,.024),smoothstep(.013,.52,ember));
        base=mix(base,vec3(1.,.916,.391),smoothstep(.449,.92,ember));
      }
      if(moon.z>0.&&kind!=12&&kind!=51&&kind!=52&&kind!=53&&kind!=54)base=eclipse(base,under,ray,0.);
      pixel=vec4(base,opacity*veil);
      return true;
    }
  `;
  function sculpt(poly, tiles, foam, total = tiles.size) {
    const small = poly.lean || total > 72,
      sparse = total > 140;
    const { box, plane, border } = volumen;
    let uv;
    const face = (pts, n, material) => poly(pts, n, pts.map(uv), material);
    for (const [key, tile] of tiles) {
      const i = key % stride,
        j = (key / stride) | 0;
      let seed = 137 + tile.x * 359 + tile.y * 707;
      function rnd() {
        seed = (1664525 * seed + 1013904223) >>> 0;
        return seed / 4294967296;
      }
      const ox = 0.085 + rnd() * 0.438,
        oy = 0.096 + rnd() * 0.435;
      uv = (v) => ({
        x: ox + 0.343 * (v.x - i) + 0.19 * v.z,
        y: oy + 0.35 * (v.y - j) + 0.246 * v.z,
      });
      if (tile.kind === 1 && tile.mask && !tile.calm) {
        for (let side = 0; side < 4; side++) {
          if (!(tile.mask & (1 << side))) continue;
          const [dx, dy] = bits[side];
          // Centro y normales en el marco tangente a este tramo de costa.
          const locate = (s, h, z) =>
            vec(
              i + 0.5 + dx * (0.5 - h) - dy * (s - 0.5),
              j + 0.5 + dy * (0.5 - h) + dx * (s - 0.5),
              z
            );
          const normal = (x, y, z) =>
            unit(vec(-dy * x - dx * y, dx * x - dy * y, z));
          // Elegir cada borde por su dirección geográfica. Cubrir una orilla
          // al añadir la siguiente casilla no cambia la otra de sitio.
          const sideOfMap = view.portrait ? [1, 0, 3, 2][side] : side;
          seed = 31 + tile.x * 3729 + tile.y * 1913 + sideOfMap * 53549;
          function pebble(s, h, r) {
            const n = small ? 5 : 9,
              radial = 0.55 + rnd() * 0.31;
            const height = r * (0.48 + rnd() * 0.671);
            const angle = rnd() * 3;
            const id = rnd() < 0.48 ? 51 : 54;
            if (foam) {
              const radius = r * 1.95;
              const a = clamp(s - radius, 0.017, 0.962),
                b = clamp(s + radius, 0.029, 0.982);
              const f = clamp(h - radius * radial, 0.017, 0.963),
                g = h + radius * radial;
              const z = 0.00055 + r * 0.00056;
              poly(
                [
                  locate(a, f, z),
                  locate(b, f, z),
                  locate(b, g, z),
                  locate(a, g, z),
                ],
                up,
                [
                  [a, f],
                  [b, f],
                  [b, g],
                  [a, g],
                ].map(([x, y]) => ({
                  x: 0.5 + ((x - s) * 0.5) / radius,
                  y: 0.5 + ((y - h) * 0.5) / (radius * radial),
                })),
                58
              );
              return;
            }
            const base = [],
              top = [],
              mid = [],
              bNorm = [],
              tNorm = [],
              mNorm = [];
            for (let a = 0; a < n; a++) {
              const az =
                angle +
                ((a + Math.sin(angle + a * 3) * 0.131) * Math.PI * 2) / n;
              const k =
                r *
                (0.876 +
                  0.071 * Math.cos(az * 3) +
                  0.052 * Math.sin(az * 5 + angle));
              const x = Math.cos(az),
                y = Math.sin(az);
              const f = 0.437 + 0.156 * Math.sin(a * 7 + angle);
              base.push(
                locate(s + x * k * 0.93, h + radial * y * k * 0.93, -0.016)
              );
              mid.push(
                locate(
                  s + x * k,
                  h + radial * y * k,
                  height * (0.295 + 0.043 * Math.sin(az * 3.1))
                )
              );
              top.push(
                locate(
                  s + f * x * k,
                  h + f * radial * y * k,
                  height * (0.842 + 0.094 * Math.cos(az * 2))
                )
              );
              bNorm.push(normal(x, 1.3 * y, 0.035));
              mNorm.push(normal(x, 1.16 * y, 0.463));
              tNorm.push(normal(x * 0.382, y * 0.472, 1));
            }
            const peak = locate(s + 0.135 * r, h, height);
            for (let a = 0; a < n; a++) {
              const b = (a + 1) % n;
              const ring = small ? base : mid,
                bn = small ? bNorm : mNorm;
              if (!small)
                face(
                  [base[a], base[b], mid[b], mid[a]],
                  [bNorm[a], bNorm[b], mNorm[b], mNorm[a]],
                  id
                );
              face(
                [ring[a], ring[b], top[b], top[a]],
                [bn[a], bn[b], tNorm[b], tNorm[a]],
                id
              );
              face([top[a], top[b], peak], [tNorm[a], tNorm[b], up], id);
            }
          }
          function grass(s, h) {
            if (foam) return;
            for (let k = 0; k < (small ? 5 : 9); k++) {
              const f = (rnd() - 0.5) * 0.223,
                t = (rnd() - 0.3) * 0.106;
              const a = rnd() * 5.28,
                r = 0.0053 + rnd() * 0.009;
              const height = 0.15 + rnd() * 0.214 - 0.54 * Math.abs(f);
              const u = s + 0.15 * f,
                v = h + 0.15 * t;
              const m = k % 5 ? 52 : 53;
              const pieces = small ? 2 : 4;
              let last = [];
              for (let a1 = 0; a1 <= pieces; a1++) {
                const v1 = a1 / pieces;
                const bend = v1 * v1;
                const x = u + f * bend,
                  y = v + t * bend;
                const z = -0.009 + height * (1.22 * v1 - 0.22 * bend);
                const yaw = a + 0.96 * v1;
                const w = r * (1 - Math.pow(v1, 1.75));
                const dx = w * Math.cos(yaw),
                  dy = w * Math.sin(yaw);
                const frame = [
                  locate(x - dx, y - dy, z),
                  locate(x + 0.45 * dy, y - 0.45 * dx, z + 0.0017),
                  locate(x + dx, y + dy, z),
                ];
                if (last.length) {
                  const nx = -Math.sin(yaw),
                    ny = Math.cos(yaw);
                  if (small)
                    face(
                      [last[0], last[2], frame[2], frame[0]],
                      normal(nx, ny, -f * v1),
                      m
                    );
                  else
                    for (let v2 = 0; v2 < 2; v2++)
                      face(
                        [last[v2], last[v2 + 1], frame[v2 + 1], frame[v2]],
                        normal(
                          nx + (v2 - 0.5) * ny,
                          ny - (v2 - 0.5) * nx,
                          0.3 - f * v1
                        ),
                        m
                      );
                }
                last = frame;
              }
            }
          }
          const anchor = 0.225 + 0.549 * rnd();
          const count = tile.cool
            ? sparse
              ? 1
              : small
                ? 3
                : 5
            : sparse
              ? 2
              : small
                ? 4
                : 8;
          const sign = anchor < 0.5 ? 1 : -1;
          for (let k = 0; k < count; k++) {
            const size =
              k === 0
                ? 0.077 + 0.053 * rnd()
                : k < 3
                  ? 0.043 + rnd() * 0.045
                  : 0.018 + rnd() * 0.034;
            let s =
              k === 0
                ? anchor
                : k < 4
                  ? anchor + sign * (k % 2 ? 1 : -1) * (0.081 + k * 0.04)
                  : anchor + sign * (0.169 + rnd() * 0.327);
            s = clamp(s, size + 0.023, 1 - size - 0.023);
            pebble(
              view.portrait ? 1 - s : s,
              0.022 + size * (tile.cool ? 0.54 : 0.74) + 0.048 * rnd(),
              size * (tile.cool ? 0.685 : 1)
            );
          }
          const interior =
            i + dx >= 0 &&
            j + dy >= 0 &&
            i + dx < reticula().cols &&
            j + dy < reticula().rows;
          if (interior && !tile.cool && !sparse && rnd() > 0.412)
            grass(
              clamp(
                (view.portrait ? 1 - anchor : anchor) +
                  (view.portrait ? -1 : 1) * sign * 0.098,
                0.153,
                0.847
              ),
              0.08 + rnd() * 0.047
            );
        }
      } else if (!foam && (tile.kind === 2 || tile.kind === 3)) {
        const stairs = tile.kind === 3;
        const dir = heading(tile.facing);
        function block(x, y, w, h, z, kind, bevel = 0.012) {
          if (stairs) {
            if (dir === 1) [x, y, w, h] = [1 - y - h, x, h, w];
            if (dir === 2) [x, y] = [1 - x - w, 1 - y - h];
            if (dir === 3) [x, y, w, h] = [y, 1 - x - w, h, w];
          }
          const path = box(
            w - bevel * 2,
            h - bevel * 2,
            small ? 0 : 0.012,
            i + x + bevel,
            j + y + bevel
          );
          plane(poly, [path], z, uv, kind);
          const lip = stairs && kind === 56 && !small && !tile.imprinted;
          border(
            poly,
            path,
            [
              [0, z],
              [bevel, z - bevel],
              ...(lip
                ? [
                    [bevel, z - 0.017],
                    [bevel - 0.004, z - 0.019, 57],
                  ]
                : []),
              [lip ? bevel - 0.004 : bevel, -0.001],
            ],
            kind,
            false,
            uv
          );
        }
        if (stairs) {
          const west = (dir + 3) % 4,
            east = (dir + 1) % 4;
          const inset =
            !tile.imprinted && tile.mask & (1 << west) ? 0.078 : 0.008;
          const gap =
            !tile.imprinted && tile.mask & (1 << east) ? 0.078 : 0.008;
          const rise = tile.rise ?? 0.181,
            z0 = rise * (tile.tier || 0);
          const count = tile.length > 6 ? 2 : 3;
          const size = 0.984 / count;
          for (let k = 0; k < count; k++) {
            const y = 0.008 + k * size,
              h = 0.065 + z0 + rise * (1 - k / count);
            block(
              inset,
              y,
              1 - inset - gap,
              size - 0.002,
              h,
              56,
              tile.imprinted ? 0.0065 : 0.011
            );
            if (inset > 0.02)
              block(0.011, y, 0.064, size - 0.006, h + 0.026, 55, 0.006);
            if (gap > 0.02)
              block(0.925, y, 0.064, size - 0.006, h + 0.026, 55, 0.006);
          }
        } else {
          block(0.016, 0.016, 0.968, 0.968, 0.115, 57);
          const fractures = sparse ? 2 : 3;
          for (let n = 0; n < fractures; n++) {
            const h = 0.975 / fractures;
            const split = sparse ? 1 : 2;
            const offset = rnd() * 0.36 + 0.318;
            for (let k = 0; k < split; k++) {
              const x = k ? offset + 0.01 : 0.012,
                w = split === 1 ? 0.975 : k ? 0.977 - offset : offset - 0.017;
              block(
                x,
                0.013 + n * h,
                w,
                h - 0.014,
                0.206 + rnd() * 0.035,
                rnd() < 0.53 ? 55 : 56,
                0.016
              );
            }
          }
        }
      }
    }
  }
  // Metal ennegrecido, facetas rojizas y desgaste claro en las aristas.
  // Las estrellas se agrupan por sector y conservan la misma orientación
  // al levantar una piedra o volver a entrar en la sala.
  function thorns(poly, keys, sample = false) {
    const lean = poly.lean || keys.size > 56;
    for (const k of keys) {
      const i = k % stride,
        j = (k / stride) | 0;
      let seed = 873431 + k * 9371;
      const rand = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      const seeds = sample
        ? [
            [0.29, 0.29],
            [0.71, 0.42],
            [0.4, 0.74],
          ]
        : [];
      if (!sample) {
        const dist = (x, y) =>
          seeds.every(([i, j]) => Math.hypot(i - x, j - y) > 0.178);
        seeds.length = 0;
        for (let l = 0; l < 96 && seeds.length < (lean ? 7 : 12); l++) {
          const x = 0.14 + 0.72 * rand(),
            y = 0.14 + 0.72 * rand();
          if (dist(x, y)) seeds.push([x, y]);
        }
      }
      for (const [x, y] of seeds) {
        const radius = (sample ? 0.18 : 0.096) * (0.72 + rand() * 0.39);
        const a = rand() * Math.PI * 2;
        const center = vec(i + x, j + y, 0.005 + radius * 0.375);
        if (!sample && cells.get(k)?.kind === 3)
          center.z += at(center, 0, true);
        const local = (u, v, z) =>
          vec(
            center.x + radius * (u * Math.cos(a) - v * Math.sin(a)),
            center.y + radius * (u * Math.sin(a) + v * Math.cos(a)),
            center.z + radius * z
          );
        const edge = (angle, k, z) =>
          local(k * Math.cos(angle), k * Math.sin(angle), z);
        const face = (p, q, r, m) => {
          const n = unit(q.vsub(p).cross(r.vsub(p)));
          poly(
            [p, q, r],
            n,
            [
              { x: x + 2, y },
              { x, y: y + 2 },
              { x, y },
            ],
            m
          );
        };
        const count = lean || rand() < 0.72 ? 3 : 4;
        const top = local(0.08, -0.13, 1.04),
          pin = local(0.0, 0.0, -0.32);
        for (let l = 0; l < count; l++) {
          const d = (2 * Math.PI) / count,
            ph = l * d;
          const A = edge(ph - d * 0.5, 0.34, -0.03),
            B = edge(ph + d * 0.5, 0.34, -0.03);
          const tip = edge(ph, 0.86 + rand() * 0.1, -0.34);
          const peak = edge(ph, 0.305, 0.25);
          face(A, peak, top, 59);
          face(peak, B, top, 60);
          face(A, tip, peak, 59);
          face(peak, tip, B, 60);
          if (!lean) {
            face(pin, tip, A, 60);
            face(pin, B, tip, 59);
          }
        }
      }
    }
  }
  let billows = null;
  function cloudNoise() {
    if (billows) return billows;
    const side = 256;
    const c = document.createElement('canvas');
    c.width = c.height = side;
    const ctx = c.getContext('2d'),
      image = ctx.createImageData(side, side),
      bytes = image.data;
    let seed = 425269;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const smooth = (u) => u * u * (3 - 2 * u);
    for (let n = 0; n < 3; n++) {
      const field = new Float32Array(side * side);
      for (let f = 4, amp = 0.57; f <= 128; f *= 2, amp *= 0.52) {
        const values = Float32Array.from({ length: f * f }, rand);
        for (let y = 0; y < side; y++) {
          const v = (y * f) / side,
            j = v | 0,
            t = smooth(v - j),
            a = j * f,
            b = ((j + 1) % f) * f;
          for (let x = 0; x < side; x++) {
            const u = (x * f) / side,
              i = u | 0,
              h = (i + 1) % f,
              s = smooth(u - i);
            field[y * side + x] +=
              amp *
              (mix(
                mix(values[a + i], values[a + h], s),
                mix(values[b + i], values[b + h], s),
                t
              ) -
                0.5);
          }
        }
      }
      for (let i = 0; i < side * side; i++) {
        bytes[i * 4 + n] = 128 + field[i] * 316;
        bytes[i * 4 + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return (billows = c);
  }
  function air(t, paso) {
    if (!clouds.size) return;
    const plume = t.skin('turbulencia', cloudNoise);
    const lean = t.economico || clouds.size > 96;
    const layers = lean ? [0.057, 0.195] : [0.052, 0.137, 0.247, 0.371];
    const id = [...clouds].join('.');
    const mesh = t.mesh('bruma/' + layers.length + '/' + id, (poly) => {
      for (let n = 0; n < layers.length; n++) {
        const level = layers[n];
        for (const k of clouds) {
          const i = k % stride,
            j = (k / stride) | 0;
          const path = [
            vec(i + 0.001, j + 0.001, level),
            vec(i + 0.999, j + 0.001, level),
            vec(i + 0.999, j + 0.999, level),
            vec(i + 0.001, j + 0.999, level),
          ];
          poly(
            path,
            up,
            path.map(() => ({ x: level, y: 1 / layers.length })),
            61
          );
        }
      }
    });
    t.add(mesh, plume, vec(0, 0, 0), paso, {
      tiles: true,
      alpha: 0.67,
      noShadow: true,
      bruma: true,
    });
  }
  function build(t, paperLayers, paso) {
    muestrasDeSuelo.draw(t, cells, stride, paso);
    air(t, paso);
    if (spikes.size) {
      const signature = [...spikes]
        .map(
          (k) => k + (cells.get(k)?.kind === 3 ? cells.get(k).signature : '')
        )
        .join('.');
      const model = t.mesh('zarzas/' + signature, (poly) =>
        thorns(poly, spikes)
      );
      const tex = stone(2);
      t.add(
        model,
        t.skin(tex, () => tex),
        vec(0, 0, 0),
        paso,
        { tiles: true }
      );
    }
    if (!sectors.length) return;
    const stock = paper('caliza', t) || frames.serpentina || stone(4);
    const skin = t.skin(stock, () => stock);
    for (const block of sectors) {
      const model = t.mesh('terreno/' + block.key, (poly) =>
        sculpt(poly, block.tiles, false, cells.size)
      );
      if (block.foam) {
        const rim = t.mesh('orilla/' + block.key, (poly) =>
          sculpt(poly, block.tiles, true, cells.size)
        );
        t.add(rim, skin, vec(0, 0, 0), paso, {
          tiles: true,
          alpha: 0.975,
          noShadow: true,
        });
      }
      t.add(
        model,
        skin,
        vec(0, 0, 0),
        paso,
        block.imprinted && paperLayers ? paperLayers : { tiles: true }
      );
    }
  }
  function onCamera(c, outside) {
    if (globalThis.velasDeMesa?.arde || fuegoDeMesa.animated(c, outside)) return true;
    const r = { x: 0, y: 0, z: 0.27, w: 0.51, h: 0.51, d: 0.47 };
    for (const keys of [swells, clouds, pitch]) {
      for (const k of keys) {
        r.x = (k % stride) + 0.5;
        r.y = Math.floor(k / stride) + 0.5;
        if (!outside(r, c, false)) return true;
      }
    }
    return false;
  }
  return {
    shader,
    onCamera,
    thorns,
    breeze,
    get takesAir() {
      return (
        (clouds.size ||
          globalThis.velasDeMesa?.arde ||
          fuegoDeMesa.fires ||
          water ||
          river ||
          lake ||
          pitch.size > 0) &&
        !reduced.matches &&
        !document.hidden &&
        performance.now() - lastBreeze >= airInterval
      );
    },
    paper,
    sculpt,
    cool,
    wave,
    signal,
    at,
    heightAt,
    profile,
    touchSurface,
    get elevated() {
      return relief;
    },
    handles,
    enPlano,
    prepare,
    hold,
    build,
    inscriptions,
    print,
    summary,
    get ink() {
      return ink;
    },
    get rose() {
      return compassVisibility;
    },
    get moving() {
      return moving || wave[2] >= 0;
    },
    get version() {
      return version;
    },
  };
})();
