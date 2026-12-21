// El puesto de un invitado ocupa el espacio entre las losetas y el estuche.
// Al jugar se acerca al borde de lectura. Al orbitar se queda en la mesa.
// Los botones originales conservan teclado, tacto y permisos de la sala.
const asientoDeJugador = (() => {
  const finishes = {
    4: 'rust',
    6: 'ivory',
    8: 'jade',
    10: 'amber',
    12: 'lapis',
    20: 'obsidian',
  };
  const inclination = 0.867;
  const strip = $('puesto-personal');
  const portrait = $('puesto-retrato');
  const rack = $('puesto-dados');
  const { box, offset, plane, border, spin, matrix, compose } = volumen;
  const readyImage = (img) => img?.complete && img.naturalWidth > 0;
  let dock = null;
  const invalidate = () => {
    dock = null;
    visualDirty = true;
  };
  portrait.addEventListener('load', () => {
    visualDirty = true;
  });
  if (window.ResizeObserver) new ResizeObserver(invalidate).observe(strip);
  function active() {
    return (
      !strip.hidden &&
      fondoCompartido.personal() &&
      direccion.estado?.scene.published
    );
  }
  function position(wood) {
    if (!active()) return null;
    const available = clamp(wood.y + wood.h - view.rows - 4.9, 0.86, 1.42);
    const w = Math.min(5.42, available * 4.34, view.cols + 1.25);
    const h = w / 4.34;
    return {
      x: (view.cols - w) / 2,
      y: view.rows + 0.83,
      w,
      h,
      z: wood.z + 0.15,
    };
  }
  // Trazo de la misma silueta que se usará para fresar la pieza.
  function trace(g, path) {
    g.beginPath();
    path.forEach(({ x, y }, i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  }
  function shade(g, x, y, w, h, depth) {
    g.save();
    g.translate(x, y);
    g.scale(w, h);
    const s = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    s.addColorStop(0, 'rgba(9,4,0,' + depth + ')');
    s.addColorStop(0.38, 'rgba(9,4,0,' + depth * 0.64 + ')');
    s.addColorStop(1, 'rgba(13,9,0,0)');
    g.fillStyle = s;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  // El dado lanzado permanece en la losa. En su alojamiento queda un
  // testigo inciso con el resultado. Una reserva sí sostiene el dado real.
  function imprint(g, slot) {
    const { cx, cy, r, value, use, sides } = slot;
    const corners = { 4: 3, 6: 4, 8: 4, 10: 5, 12: 5, 20: 6 }[sides] || 6;
    const phase = sides === 6 ? Math.PI / 4 : -Math.PI / 2;
    const width = r * (sides === 4 ? 1.12 : 1.04);
    g.save();
    g.translate(cx, cy + (sides === 4 ? r * 0.13 : 0));
    const ink =
      use === 'spent' ? '#ad705e' : use === 'aim' ? '#ffcd68' : '#cdac6d';
    const hull = Array.from({ length: corners }, (_, i) => {
      const a = (i * 2 * Math.PI) / corners + phase;
      return { x: Math.cos(a) * width, y: Math.sin(a) * width };
    });
    trace(g, hull);
    g.lineWidth = 1.6;
    g.strokeStyle = '#120e0a';
    g.stroke();
    g.fillStyle = '#06161096';
    g.fill();
    g.lineWidth = 0.85;
    g.strokeStyle = ink;
    g.stroke();
    trace(g, offset(hull, -1.9));
    g.strokeStyle = ink + '8c';
    g.lineWidth = 0.58;
    g.stroke();
    g.translate(0, sides === 4 ? r * 0.12 : 0);
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.font = 'bold ' + r * (value > 9 ? 0.95 : 1.16) + 'px Georgia,serif';
    g.shadowColor = '#080a04';
    g.shadowBlur = 1.7;
    g.shadowOffsetY = 1.3;
    g.fillStyle = use === 'spent' ? '#db907a' : '#ffe6ac';
    g.fillText(String(value), 0, 0.45, r * 1.17);
    g.restore();
  }

  function vitals(w, h, split) {
    const left = Math.min(split * 0.38, h * 0.88);
    const x = left * 0.97,
      end = split - 8,
      space = end - x;
    const size = clamp(0.15 * h, 12, 16);
    const cy = h * 0.765,
      icon = Math.min(size * 1.39, space * 0.188);
    const edge = x + space * 0.6;
    return { left, x, end, space, size, cy, icon, edge };
  }
  function print(g, a, gold, slots, { w, h, split, outer, field }, orbital) {
    g.drawImage(deskWalnut, 0, 0, w, h);
    g.save();
    trace(g, field);
    g.clip();
    g.fillStyle = '#13211c';
    g.fillRect(0, 0, w, h);
    if (feltArt) {
      g.globalAlpha = 0.6;
      g.drawImage(feltArt, 0, 0, w, h);
      g.globalAlpha = 1;
    }
    const ink = g.createLinearGradient(0, 0, 0, h);
    ink.addColorStop(0, '#000b09ea');
    ink.addColorStop(0.4, '#082c23ac');
    ink.addColorStop(0.9, '#061b12e0');
    g.fillStyle = ink;
    g.fillRect(0, 0, w, h);
    const left = Math.min(split * 0.38, h * 0.88);
    if (readyImage(portrait)) {
      const pw = left * 1.27,
        ph = h;
      const scale = Math.max(
        pw / portrait.naturalWidth,
        ph / portrait.naturalHeight
      );
      const width = portrait.naturalWidth * scale,
        height = portrait.naturalHeight * scale;
      g.save();
      g.beginPath();
      g.rect(0, 0, pw, ph);
      g.clip();
      g.drawImage(
        portrait,
        (pw - width) * 0.5,
        -(height - ph) * 0.1,
        width,
        height
      );
      const fade = g.createLinearGradient(left * 0.56, 0, pw, 0);
      fade.addColorStop(0, '#11241f00');
      fade.addColorStop(0.52, '#11241fbd');
      fade.addColorStop(1, '#11241f');
      g.fillStyle = fade;
      g.fillRect(0, 0, pw, ph);
      g.restore();
    }
    const { x, end, space, size, cy, icon, edge } = vitals(w, h, split);
    const serif = '"Cinzel de clase",Georgia,serif';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.shadowColor = '#080c08';
    g.shadowBlur = 3;
    g.shadowOffsetY = 1.5;
    g.font = '600 ' + size * 0.92 + 'px ' + serif;
    g.fillStyle = parcel?.over || incoming || received ? '#ffe4a0' : '#d2b685';
    const destination = parcel?.over ? 'Guardar' : 'Mi alforja';
    g.fillText(
      incoming
        ? 'Guardando…'
        : parcel
          ? destination
          : received
            ? 'Guardado'
            : a.classIdentity || 'Aventurero',
      x,
      h * 0.239,
      space
    );
    g.font = '700 ' + size * 1.73 + 'px ' + serif;
    g.fillStyle = '#fff0c4';
    const name = String(a.name).trim();
    let short = Array.from(name);
    while (
      short.length > 2 &&
      g.measureText(short.join('')).width > space * 1.51
    )
      short.pop();
    g.fillText(
      short.join('') + (short.length < Array.from(name).length ? '…' : ''),
      x - 1,
      h * 0.472,
      space
    );
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    const line = g.createLinearGradient(x, 0, end, 0);
    line.addColorStop(0, '#b4955800');
    line.addColorStop(0.21, '#dab372c0');
    line.addColorStop(0.75, '#cd995bb0');
    line.addColorStop(1, '#dbbb7900');
    g.fillStyle = line;
    g.fillRect(x, h * 0.624, space, 0.87);
    if (readyImage(lifeSeal)) {
      g.save();
      const p = box(icon, icon, icon * 0.15, x - icon * 0.08, cy - icon * 0.5);
      trace(g, p);
      g.clip();
      g.drawImage(lifeSeal, x - icon * 0.08, cy - icon * 0.5, icon, icon);
      trace(g, p);
      g.strokeStyle = '#b48a51';
      g.lineWidth = 1.12;
      g.stroke();
      g.restore();
    }
    g.fillStyle = a.hp > 0 ? '#ffeac2' : '#ffa982';
    g.font = 'bold ' + size * 1.07 + 'px Georgia,serif';
    g.fillText(
      a.hp + '/' + a.maxHp,
      x + icon * 1.08,
      cy + 1,
      space * 0.54 - icon
    );
    shade(
      g,
      edge + icon * 0.57,
      cy + icon * 0.18,
      icon * 0.68,
      icon * 0.6,
      0.96
    );
    const coin = $('puesto-fondo')?.firstElementChild;
    if (!lootTexels && readyImage(coin))
      g.drawImage(coin, edge, cy - icon * 0.46, icon * 0.92, icon * 0.92);
    g.fillStyle = '#ffda91';
    g.fillText(
      String(gold),
      edge + icon * 1.13,
      cy + 1,
      end - edge - icon * 1.13
    );
    g.restore();
    // Colores del paño según el destino del dado. El cuarto alojamiento
    // lleva el acero del arma y un forro distinto a los dados de acción.
    for (const slot of slots) {
      const { cx, cy, r, path, weapon, value, use, sides } = slot;
      g.save();
      trace(g, path);
      g.clip();
      const dye = g.createRadialGradient(cx, cy, 1, cx, cy, r * 1.5);
      const spent = use === 'spent';
      const tones = weapon
        ? ['#66472d', '#21130b']
        : spent
          ? ['#652f23', '#1a0907']
          : use === 'aim'
            ? ['#815627', '#2e1d0b']
            : use === 'reserve'
              ? ['#29615d', '#09201c']
              : ['#334934', '#0f1d13'];
      dye.addColorStop(0, tones[0]);
      dye.addColorStop(1, tones[1]);
      g.fillStyle = dye;
      g.fillRect(0, 0, w, h);
      if (feltArt) {
        g.globalAlpha = 0.26;
        g.drawImage(feltArt, 0, 0, w, h);
        g.globalAlpha = 1;
      }
      if (slot.imprint) imprint(g, slot);
      else if (!slot.inFlight && !slot.dragged && (!orbital || !slot.weapon)) {
        shade(g, cx + r * 0.23, cy + r * 0.32, r * 1.08, r * 0.97, 0.83);
        shade(g, cx, cy + r * 0.08, r * 0.95, r * 0.85, 0.95);
      }
      g.restore();
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.shadowColor = '#140b06';
      g.shadowBlur = 2;
      g.shadowOffsetY = 1;
      g.font = '600 ' + Math.min(size, slot.width * 0.366) + 'px ' + serif;
      g.fillStyle = spent ? '#db9682' : value ? '#ffe5a0' : '#eed6a7';
      const title = weapon ? 'Arma' : 'd' + sides;
      g.fillText(title, cx, h * 0.82, slot.width - 4);
      g.shadowBlur = g.shadowOffsetY = 0;
    }
    for (const [path, delta, color] of [
      [outer, -1.7, '#c09358'],
      [field, 1.12, '#ba9057'],
      [field, 0, '#0e0702'],
    ]) {
      trace(g, offset(path, delta));
      g.strokeStyle = color;
      g.lineWidth = 0.82;
      g.stroke();
    }
  }
  let hand = null,
    hover = null;
  const screenPointOf = (e) =>
    e.puestoPantalla || { x: e.clientX, y: e.clientY };
  const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // El retrato es una segunda entrada a la misma alforja que la peana.
  // En vista de juego vive en el borde de la pantalla. En órbita hay
  // que cruzar el plano real de la bandeja, incluso vista desde detrás.
  let pocket = null,
    parcel = null,
    incoming = null,
    received = 0;
  function receipt(id) {
    if (!incoming || incoming !== id || !active()) return false;
    const item = direccion.estado.utiles.items.find(
      (v) => v.id === id && v.bearer === direccion.estado.seat
    );
    if (!item) return false;
    let status = $('puesto-aviso');
    if (!status) {
      status = document.createElement('span');
      status.id = 'puesto-aviso';
      status.setAttribute('role', 'status');
      strip.append(status);
    }
    status.textContent = item.card.name + ' en tu alforja.';
    clearTimeout(received);
    received = setTimeout(() => {
      received = 0;
      status.textContent = '';
      visualDirty = true;
    }, 1450);
    visualDirty = true;
    return true;
  }
  function overPocket(point) {
    if (
      !active() ||
      !camaraLibre.volumen ||
      !pocket ||
      pocket.orbital !== camaraLibre.activa
    )
      return false;
    const at = pocket.orbital
      ? camaraLibre.puntoEnMano(point.x, point.y, pocket.z)?.p
      : point;
    return (
      !!at &&
      at.x >= pocket.x &&
      at.x < pocket.x + pocket.w &&
      at.y >= pocket.y &&
      at.y < pocket.y + pocket.h
    );
  }
  function carry(id, e) {
    if (!active() || !camaraLibre.volumen) return;
    const point = screenPointOf(e);
    const over = overPocket(point);
    parcel = { id, point, over, touch: e.pointerType === 'touch' };
    strip.toggleAttribute('data-recibir', over);
  }
  function drop() {
    if (!parcel) return;
    parcel = null;
    strip.removeAttribute('data-recibir');
    visualDirty = true;
  }
  function keep(id, e, store) {
    if (
      !parcel ||
      parcel.id !== id ||
      incoming ||
      !overPocket(screenPointOf(e))
    )
      return false;
    incoming = id;
    drop();
    store().finally(() => {
      incoming = null;
      visualDirty = true;
    });
    return true;
  }
  function lifting(id) {
    if (!parcel || parcel.id !== id) return null;
    // Apartar ligeramente la pieza del dedo para que se vea el destino.
    const { point, touch, over } = parcel;
    const spot = camaraLibre.puntoEnMano(
      point.x,
      point.y - (touch ? 40 : over ? 26 : 9),
      0.54
    );
    if (!spot || !(spot.k > 0)) return null;
    const size = clamp(spot.k, touch ? 78 : 58, over ? 88 : 142) / spot.k;
    return { point: spot.p, size };
  }

  function cancel() {
    const a = hand;
    if (!a) return;
    hand = null;
    a.stop.abort();
    if (a.button.hasPointerCapture(a.id)) a.button.releasePointerCapture(a.id);
    visualDirty = true;
  }
  // La sala puede actualizar otra ficha mientras se sostiene un dado.
  // Conservamos el botón y su captura si sigue siendo la misma tirada.
  let serie = '';
  function refresh(table, a) {
    const now = JSON.stringify([
      table.scene.instance,
      table.seat,
      table.round,
      a.controlledBy,
      a.source?.equipment?.[0]?.damage,
      table.pool.map((d) => [d.sides, d.value, d.use, d.rollId]),
    ]);
    if (now === serie && rack.childElementCount) return false;
    cancel();
    hover = null;
    serie = now;
    return true;
  }
  // Solo el desplazamiento deliberado inicia un lanzamiento. El botón
  // recibe los toques breves y conserva la activación por teclado.
  function bind(release, mute) {
    const select = (e) => e.target.closest('[data-dado-puesto]');
    const light = (el) => {
      const key = el?.disabled ? null : (el?.dataset.dadoPuesto ?? null);
      if (key === hover) return;
      hover = key;
      visualDirty = true;
    };
    rack.onpointerover = (e) => {
      if (e.pointerType === 'mouse' && !camaraLibre.activa) light(select(e));
    };
    rack.onpointerleave = () => light(null);
    rack.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') mute(false);
    };
    rack.onpointerdown = (e) => {
      const button = select(e);
      if (!button || button.disabled || hand || e.button !== 0 || !active())
        return;
      const key = button.dataset.dadoPuesto;
      mute(false);
      const start = screenPointOf(e);
      hand = {
        key,
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        button,
        start,
        point: start,
        touch: e.pointerType === 'touch',
        moved: false,
        stop: new AbortController(),
        roll: direccion.estado.pool[key]?.rollId,
      };
      const opt = { capture: true, signal: hand.stop.signal };
      const abort = () => {
        mute();
        cancel();
      };
      window.addEventListener('blur', abort, { signal: hand.stop.signal });
      window.addEventListener('resize', abort, opt);
      window.addEventListener(
        'keydown',
        (v) => {
          if (v.key === 'Escape') {
            abort();
            v.preventDefault();
            v.stopImmediatePropagation();
          }
        },
        opt
      );
      window.addEventListener(
        'pointerdown',
        (v) => {
          if (v.pointerId !== hand?.id) abort();
        },
        opt
      );
      button.addEventListener(
        'lostpointercapture',
        (v) => {
          if (v.pointerId === hand?.id) abort();
        },
        opt
      );
      button.setPointerCapture(e.pointerId);
      visualDirty = true;
    };
    rack.onpointermove = (e) => {
      if (!hand || hand.id !== e.pointerId) return;
      hand.point = screenPointOf(e);
      if (apart(hand.point, hand.start) > 7) hand.moved = true;
      if (hand.moved) visualDirty = true;
    };
    rack.onpointerup = (e) => {
      const a = hand;
      if (!a || a.id !== e.pointerId) return;
      const end = screenPointOf(e);
      const distance = apart(end, a.start);
      cancel();
      if (!a.moved && distance <= 7) return;
      mute();
      if (
        distance <= 7 ||
        !a.button.isConnected ||
        a.button.disabled ||
        !active()
      )
        return;
      if (a.roll !== direccion.estado.pool[a.key]?.rollId) return;
      if (
        !camaraLibre.activa &&
        dock &&
        end.x >= dock.x &&
        end.x <= dock.x + dock.w &&
        end.y >= dock.y &&
        end.y <= dock.y + dock.h
      )
        return;
      release(a, e);
    };
    rack.onpointercancel = (e) => {
      if (hand?.id === e.pointerId) {
        mute();
        cancel();
      }
    };
  }
  function inHand(d) {
    return hand?.moved && hand.roll && d.directedId === hand.roll;
  }
  let depositTime = -Infinity;
  function collect() {
    if (!active() || reduced.matches) return;
    depositTime = performance.now();
    visualDirty = true;
  }
  function carried(t, die, slot, q, finish) {
    const { point, start, touch } = hand;
    const r = touch ? 28 : 31;
    const lean = new C.Quaternion().setFromEuler(
      clamp((point.y - start.y) * 0.0015, -0.24, 0.24),
      clamp((point.x - start.x) * 0.0011, -0.28, 0.28),
      -0.08
    );
    const axes = t.matrix(lean.mult(q));
    const rotulo = (c) => {
      const inv = 1 / c.k;
      const x = vec(c.rx, c.ry, 0),
        y = vec(-c.ry * c.q, c.rx * c.q, -c.lift);
      const screen = vec(c.x, c.y, c.z)
        .vadd(x.scale((point.x - c.cx) * inv))
        .vadd(y.scale((point.y - c.cy - (touch ? 38 : 4)) * inv));
      const s = Math.sqrt(1 - inclination ** 2);
      const tilt = [1, 0, 0, 0, inclination, s, 0, -s, inclination];
      const basis = compose(
        [...x.toArray(), ...y.toArray(), ...c.eye.toArray()],
        compose(tilt, axes)
      );
      return { point: screen, basis: basis.map((n) => n * r * inv) };
    };
    die({ sides: slot.sides, finish }, { q }, 0.2, {
      direct: true,
      passive: true,
      point: vec(0, 0, 0),
      rotulo,
      noShadow: true,
      inHand: true,
    });
  }

  function build(t, shape, hit, die) {
    if (!active() || (hand && !hand.button.isConnected)) cancel();
    if (!active()) return;
    const table = direccion.estado;
    const a = table.actors.find((actor) => actor.id === table.seat);
    const buttons = [...rack.querySelectorAll('button[data-dado-puesto]')];
    if (!a || buttons.length < 3) return;
    const orbital = camaraLibre.activa;
    // El panel se mide solo al cambiar el tamaño. Los contactos nativos
    // quedan alineados sin forzar otra lectura del diseño en cada cuadro.
    if (!dock || dock.vw !== view.w || dock.vh !== view.height) {
      const r = strip.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      dock = {
        x: r.left,
        y: r.top,
        w: r.width,
        h: r.height,
        vw: view.w,
        vh: view.height,
      };
    }
    // El renderizador puede reanudar esta pasada después de un giro de
    // pantalla. Toda la geometría conserva la medida que la originó.
    const footprint = dock;
    const w = orbital ? 456 : footprint.w,
      h = orbital ? 105 : footprint.h / inclination;
    const split = 0.47 * w,
      wood = shape.tapa,
      place = position(wood);
    const k = place.w / w;
    pocket = orbital
      ? { ...place, w: k * split, orbital }
      : { ...footprint, w: split, orbital };
    if (orbital) shape.ficha = place;
    const at = (x, y, z) =>
      vec(place.x + x * k, place.y + y * k, place.z + z * k);
    const origin = at(0, 0, 0);
    // En el puesto, una segunda base de cámara dirige el soporte al lector.
    // Una sola proyección para el paño, los relieves y las caras de los dados.
    const C = inclination,
      S = Math.sqrt(1 - C * C);
    let anchor, seen;
    function dial(c) {
      if (seen === c) return anchor;
      seen = c;
      const scale = 1 / c.k;
      const u = c.q * C + c.lift * S,
        v = c.q * S - c.lift * C;
      const lift = 6;
      const point = vec(
        c.x + (footprint.x - c.cx) * scale,
        c.y + ((footprint.y - c.cy) * scale + lift * c.lift) / c.q,
        c.z + lift
      );
      return (anchor = {
        point,
        basis: [scale, 0, 0, 0, u * scale, v * scale, 0, -v * scale, u * scale],
      });
    }
    const holder = (x = 0, y = 0, z = 0, m = null) =>
      orbital
        ? {}
        : {
            rotulo: (c) => {
              const base = dial(c);
              if (!m) return base;
              return {
                point: base.point.vadd(matrix(vec(x, y, z), base.basis)),
                basis: compose(base.basis, m),
              };
            },
            noShadow: true,
            toolDepth: 0.63,
            enLaMano: true,
          };
    const step = (w - split - 7) / buttons.length;
    const slots = buttons.map((button, i) => {
      const weapon = button.dataset.dadoPuesto === 'arma';
      const d = weapon ? null : table.pool[i];
      const sides = weapon
        ? Number(
            /d(20|12|10|8|6|4)\b/i.exec(
              a.source?.equipment?.[0]?.damage || ''
            )?.[1]
          )
        : d?.sides;
      const cx = split + step * (i + 0.5),
        cy = h * 0.39;
      const path = box(
        step - 3,
        h * 0.61,
        Math.min(7, step * 0.12),
        cx - step * 0.5 + 1.5,
        cy - h * 0.305
      );
      return {
        i,
        button,
        dragged: hand?.button === button && hand.moved,
        raised:
          hand?.button === button
            ? 5
            : !orbital && hover === button.dataset.dadoPuesto
              ? 2
              : 0,
        imprint: !!d?.value && d.use !== 'reserve',
        inFlight: !weapon && piezasDirigidas.lanzandoAccion(i),
        cx,
        cy,
        width: step,
        r: Math.min(step * 0.421, h * 0.25),
        path,
        weapon,
        sides,
        value: d?.value || 0,
        use: d?.use || 'ready',
      };
    });
    const outer = box(w - 5, h - 5, 7, 2.5, 2.5);
    const field = box(split - 12, h - 14, 4, 7, 7);
    const key = [w, h, buttons.length].join('/');
    const gold = table.loot?.gold || 0;
    const revision = JSON.stringify([
      key,
      a.name,
      a.hp,
      a.maxHp,
      a.classIdentity,
      parcel?.over,
      !!incoming,
      !!received,
      portrait.src,
      readyImage(portrait),
      readyImage(lifeSeal),
      readyImage($('puesto-fondo')?.firstElementChild),
      gold,
      slots.map((s) => [
        s.sides,
        s.value,
        s.use,
        s.weapon,
        s.inFlight,
        s.dragged,
      ]),
      document.fonts.status,
      orbital,
    ]);
    const texture = t.surface(
      'puesto-personal',
      revision,
      w,
      h,
      (g) => print(g, a, gold, slots, { w, h, split, outer, field }, orbital),
      orbital ? 6 : 3
    );
    const face = t.mesh('banco-personal/' + key, (poly) => {
      const uv = ({ x, y }) => ({ x: x / w, y: y / h });
      plane(poly, [outer, field, ...slots.map((s) => s.path)], 0, uv, 13);
      border(
        poly,
        outer,
        [
          [0, 0],
          [0.85, -0.37, 19],
          [2.12, -2.14, 4],
          [2.5, -3.15, 19],
        ],
        19
      );
      border(
        poly,
        field,
        [
          [0, 0],
          [-0.82, -0.79, 19],
          [-1.28, -1.7, 4],
        ],
        4,
        true
      );
      plane(poly, [offset(field, -1.28)], -1.7, uv, 8);
      for (const { path } of slots) {
        border(
          poly,
          path,
          [
            [0, 0],
            [-0.75, -0.53, 19],
            [-1.06, -2.3, 4],
            [-1.76, -5.7, 4],
          ],
          4,
          true
        );
        plane(poly, [offset(path, -1.76)], -5.7, uv, 8);
      }
    });
    const sides = t.mesh('canto-personal/' + key, (poly) => {
      const uv = ({ x, y }) => ({ x: x / w, y: y / h });
      border(
        poly,
        outer,
        [
          [2.5, -3.15],
          [2.5, -7],
          [1.75, -8.25, 4],
          [2, -9.6, 19],
          [2, -11.8],
          [0.8, -13.1],
        ],
        10,
        false,
        uv
      );
      plane(poly, [outer], -13.1, uv, 10, vec(0, 0, -1));
    });
    const opt = { brass: true, ...holder() };
    t.add(
      sides,
      t.skin(deskWalnut, () => deskWalnut),
      origin,
      spin(0, k),
      opt
    );
    t.add(face, texture, origin, spin(0, k), opt);
    if (lootTexels) {
      const { edge, icon, cy } = vitals(w, h, split);
      const progress = reduced.matches
        ? 1
        : Math.min(1, (performance.now() - depositTime) / 305);
      const lift =
        progress < 1
          ? (1 - progress) ** 2 + 0.21 * Math.sin(progress * Math.PI)
          : 0;
      if (progress < 1)
        requestAnimationFrame(() => {
          visualDirty = true;
        });
      const tx = edge + icon * 0.5,
        ty = cy - icon * 0.16 * lift,
        z = 0.28 + icon * 0.6 * lift;
      const model = spin(
        -0.17 + lift * 0.74,
        (icon * (1 + lift * 0.25)) / lootSpecs.oro.width
      );
      tallarHallazgo(
        t,
        'oro',
        at(tx, ty, z),
        model.map((n) => n * k),
        holder(tx, ty, z, model)
      );
    }
    if (orbital)
      hit({
        type: 'jugador',
        key: a.id,
        target: $('puesto-ficha'),
        r: { ...place, w: k * split },
      });
    for (const slot of slots) {
      const { i, button, sides, cx, cy, value, r, weapon } = slot;
      if (!finishes[sides]) continue;
      const tag = {
        type: 'dado-puesto',
        key: button.dataset.dadoPuesto,
        target: button,
      };
      if (orbital)
        hit({
          ...tag,
          r: { ...place, x: place.x + (split + i * step) * k, w: step * k },
        });
      if (slot.inFlight || (slot.imprint && !slot.dragged)) continue;
      const finish = weapon ? 'steel' : finishes[sides];
      const shown = value || (sides === 6 ? 5 : sides);
      const q = dockedAttitude(sides, shown, false);
      if (slot.dragged) {
        carried(t, die, slot, q, finish);
        continue;
      }
      const lift =
        -5.7 -
        Math.min(...dieShapes.get(sides).vertices.map((p) => q.vmult(p).z)) * r;
      const off = dockedCenterOffset(sides, shown, false, C);
      const x = cx + off.x * r,
        y = cy + (off.y * r) / C + ((lift * S) / C) * 0.74;
      const point = at(x, y, lift + slot.raised);
      die({ sides, finish }, { q }, k * r, {
        direct: true,
        passive: true,
        point,
        ...holder(
          x,
          y,
          lift + slot.raised,
          t.matrix(q).map((n) => n * r)
        ),
      });
      if (orbital) hit({ ...tag, point, radius: r * k });
    }
    if (!strip.hasAttribute('data-tallado'))
      strip.setAttribute('data-tallado', '');
  }
  return {
    build,
    bind,
    cancel,
    inHand,
    refresh,
    collect,
    carry,
    drop,
    keep,
    receipt,
    lifting,
    receiving: (id) => incoming !== null && incoming === id,
  };
})();
