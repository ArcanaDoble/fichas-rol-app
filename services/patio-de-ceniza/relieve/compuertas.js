// Las compuertas se hunden en la ranura del larguero. Al abrir con una
// criatura a cada lado, la hoja nunca atraviesa una moneda. La cerradura del
// máster se comprueba por puesto, también al reintentar un envío.
const compuertas = (() => {
  const { mesa, spin, tube, orb, hardware } = volumen;
  const gates = new Map();
  mallaDeCofre?.deferWhile(() => {
    const now = performance.now();
    // Aunque la cámara deje de dibujar la loseta, el recorrido tiene fin.
    for (const g of gates.values())
      if (g.chest && g.live && g.value !== g.dest && now < g.at + g.duration)
        return true;
    return false;
  });
  // Un segundo dedo convierte el gesto en una pinza. No cerrar una
  // puerta ni echar su llave mientras se está encuadrando la mesa.
  let cancelTouch;
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch' && !e.isPrimary) cancelTouch?.();
    },
    true
  );
  window.addEventListener('blur', () => cancelTouch?.());
  // El manejador de la mesa puede capturar el segundo pointerdown al
  // empezar la pinza. El conjunto nativo de toques sigue siendo completo.
  window.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length > 1) cancelTouch?.();
    },
    { capture: true, passive: true }
  );
  let active = false,
    instance = null;
  function reset() {
    for (const g of gates.values()) g.button?.remove();
    gates.clear();
    active = false;
  }
  function begin(scene) {
    active = false;
    if (instance !== scene?.instance) {
      reset();
      instance = scene?.instance;
    }
    for (const g of gates.values()) g.live = false;
  }
  function end() {
    for (const [id, g] of gates)
      if (!g.live) {
        g.button?.remove();
        gates.delete(id);
      }
  }
  function canUse() {
    return (
      camaraLibre.volumen &&
      !miradaDeMesa.vista &&
      !direccion.herramienta() &&
      !marcasMesa.active() &&
      !masterKit.isOpen() &&
      !heldDie &&
      !benchGrip &&
      !peanasDirigidas.ocupada &&
      $('regla-pliego').hidden &&
      !reglaDeCanto.preview &&
      !$('scene').inert
    );
  }
  function button(g) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = g.chest ? 'tapa-de-mesa' : 'cerrojo-de-mesa';
    // Que el pomo tenga su propia zona táctil no debe interrumpir la rueda
    // cuando se amplía precisamente la puerta.
    b.addEventListener(
      'wheel',
      (e) => {
        if (!e.deltaY || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        e.stopPropagation();
        const surface = camaraLibre.activa ? $('mesa-en-volumen') : canvas;
        surface.dispatchEvent(
          new WheelEvent('wheel', {
            bubbles: true,
            cancelable: true,
            clientX: e.clientX,
            clientY: e.clientY,
            deltaY: e.deltaY,
            deltaMode: e.deltaMode,
            buttons: e.buttons,
          })
        );
      },
      { passive: false }
    );
    if (direccion.esMaster) b.dataset.masterUi = '';
    let down = null,
      timer = null,
      held = false;
    const stop = () => {
      clearTimeout(timer);
      timer = null;
      if (cancelTouch === interrupt) cancelTouch = null;
    };
    const interrupt = () => {
      held = true;
      stop();
    };
    async function operate(lock) {
      if (
        !canUse() ||
        g.pending ||
        !g.live ||
        !b.isConnected ||
        (!direccion.esMaster && (lock || g.locked))
      )
        return;
      if (g.chest && !direccion.esMaster) return;
      if (g.chest && lock) {
        cajonDePaisaje.inspect(g.chest);
        return;
      }
      g.pending = true;
      try {
        if (g.chest) {
          await direccion.mandar('scene-piece', {
            source: g.chest,
            open: !g.dest,
          });
          return;
        }
        await direccion.mandar('door', {
          ...(g.line ? { line: g.line } : { x: g.x, y: g.y, axis: g.axis }),
          ...(lock ? { locked: !g.locked } : { open: !g.dest }),
        });
      } finally {
        g.pending = false;
        visualDirty = true;
      }
    }
    b.addEventListener('pointerdown', (e) => {
      stop();
      held = !e.isPrimary;
      if (held) return;
      down = { x: e.clientX, y: e.clientY };
      if (e.pointerType === 'touch') cancelTouch = interrupt;
      if (e.pointerType === 'touch' && direccion.esMaster)
        timer = setTimeout(
          () => {
            held = true;
            operate(true);
          },
          e.isTrusted ? 510 : 380
        );
    });
    const moved = (e) =>
      down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7;
    b.addEventListener('pointerup', stop);
    b.addEventListener('pointercancel', interrupt);
    b.addEventListener('pointerleave', stop);
    b.addEventListener('pointermove', (e) => {
      if (moved(e)) interrupt();
    });
    b.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (e.pointerType === 'touch' || held) return;
      stop();
      held = true;
      operate(true);
    });
    // Firefox no siempre conserva Mayús en el clic generado por Intro.
    if (g.chest)
      b.addEventListener('keydown', (e) => {
        if (
          e.key !== 'Enter' ||
          !e.shiftKey ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey
        )
          return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) operate(true);
      });
    b.addEventListener('click', (e) => {
      stop();
      if (e.detail && (held || moved(e))) return;
      operate(direccion.esMaster && (e.shiftKey || g.locked));
    });
    $('scene').append(b);
    return b;
  }
  function knob(poly) {
    const base = poly;
    poly = (path, n, uv, k) =>
      base(
        path.map((p) => vec(p.x * 0.735, p.y * 0.735, p.z * 1.53)),
        n,
        uv,
        k === 19 ? 65 : k === 40 ? 40 : 64
      );
    poly.lean = base.lean;
    farolDeMesa.lathe(
      poly,
      [
        [0, 0],
        [0.083, 0],
        [0.088, 0.015],
        [0.081, 0.031],
        [0.082, 0.139],
        [0.09, 0.152, 19],
        [0.09, 0.164, 19],
        [0.073, 0.175],
        [0, 0.175],
      ],
      4,
      12
    );
    farolDeMesa.lathe(
      poly,
      [
        [0, 0.171],
        [0.064, 0.171],
        [0.07, 0.184],
        [0.064, 0.198],
        [0.051, 0.207],
        [0, 0.207, 40],
      ],
      19,
      20
    );
    const pin = (a) => vec(0.067 * Math.cos(a), 0.067 * Math.sin(a), 0.19);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      tube(
        poly,
        [pin(a), vec(0.017 * Math.cos(a), 0.017 * Math.sin(a), 0.17)],
        0.005,
        4,
        5
      );
    }
    tube(poly, [vec(-0.042, 0, 0.209), vec(0.042, 0, 0.209)], 0.011, 19, 9);
    orb(poly, vec(0, 0, 0.21), 0.014, 19, 0.58);
  }
  function lockShape(poly) {
    const U = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i * Math.PI) / 12;
      U.push(vec(0.034 * Math.cos(a), -0.014 - 0.039 * Math.sin(a), 0.018));
    }
    tube(poly, U, 0.009, 19, 7);
    const face = volumen.box(0.102, 0.077, 0.012, -0.051, -0.017);
    volumen.border(poly, face, [
      [0, 0],
      [0, 0.024, 10],
      [0.006, 0.032, 19],
    ]);
    volumen.plane(
      poly,
      [volumen.offset(face, -0.006)],
      0.032,
      () => ({ x: 0, y: 0 }),
      19
    );
    orb(poly, vec(0, 0.01, 0.033), 0.012, 4, 0.23);
    tube(poly, [vec(0, 0.01, 0.033), vec(0, 0.039, 0.033)], 0.006, 4, 6);
  }
  function register(e) {
    const chest = e.kind === 'chest';
    const id = e.line
      ? 'plano/' + e.line
      : [chest ? 'cofre' : e.axis, e.x, e.y].join('/');
    const value = Number(!!e.open);
    const now = performance.now();
    let g = gates.get(id);
    if (!g) {
      g = {
        id,
        x: e.x,
        y: e.y,
        axis: e.axis,
        line: e.line,
        at: 0,
        source: value,
        dest: value,
        value,
      };
      gates.set(id, g);
      if (!chest) g.button = button(g);
    }
    if (chest) {
      g.chest = e;
      // No crear siquiera una zona de toque en un puesto invitado.
      if (direccion.esMaster && !miradaDeMesa.vista) g.button ||= button(g);
      else if (g.button) {
        g.button.remove();
        g.button = null;
      }
    }
    g.locked = !!e.locked;
    g.live = true;
    if (g.dest !== value) {
      g.at = now;
      g.source = g.value;
      g.dest = value;
      // Guardar el ritmo al empezar. Si la malla llega con la tapa abierta
      // el nuevo recorrido de la aldaba no debe volver a moverla.
      g.duration = chest ? tiempoDeCofre(Math.abs(value - g.source)) : 340;
      g.linear = !!(chest && mallaDeCofre?.current?.hasp);
    }
    if (g.value !== g.dest) {
      const t = reduced.matches ? 1 : clamp((now - g.at) / g.duration, 0, 1);
      g.value =
        t === 1 ? g.dest : mix(g.source, g.dest, g.linear ? t : ease(t));
      if (g.value !== g.dest) active = true;
    }
    g.label =
      (g.locked
        ? direccion.esMaster
          ? 'Desbloquear'
          : 'Cerrada con llave ·'
        : value
          ? 'Cerrar'
          : 'Abrir') +
      (chest ? ' cofre · ' : ' puerta · ') +
      String.fromCharCode(65 + Math.min(columns - 1, e.x)) +
      (Math.min(rows - 1, e.y) + 1);
    return g;
  }
  function keyPlate(poly) {
    farolDeMesa.lathe(
      poly,
      [
        [0, 0],
        [0.128, 0],
        [0.136, 0.014, 4],
        [0.132, 0.022, 19],
        [0.119, 0.031, 19],
        [0.117, 0.052, 64],
        [0.123, 0.059, 19],
        [0.117, 0.067, 19],
        [0.103, 0.07, 19],
        [0.099, 0.065, 4],
        [0, 0.065, 40],
      ],
      4,
      28
    );
    for (const sign of [-1, 1]) {
      const x = sign * 0.174;
      tube(poly, [vec(sign * 0.105, 0, 0.022), vec(x, 0, 0.022)], 0.041, 64, 7);
      orb(poly, vec(x, 0, 0.033), 0.044, 19, 0.57);
      orb(poly, vec(x, 0, 0.048), 0.028, 4, 0.46);
      orb(poly, vec(x, 0, 0.054), 0.019, 43, 0.54);
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16;
      orb(
        poly,
        vec(0.11 * Math.cos(a), 0.11 * Math.sin(a), 0.068),
        0.005,
        4,
        0.52
      );
    }
  }
  function keyHead(poly, open) {
    const path = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i * tau) / 24;
      path.push(vec(0.065 * Math.cos(a), 0.065 * Math.sin(a), 0.093));
    }
    orb(poly, vec(0, 0, 0.069), 0.091, open ? 42 : 40, 0.31);
    tube(poly, path, 0.012, 19, 7);
    // El pestillo es perpendicular a la pared cuando queda paso libre.
    tube(poly, [vec(-0.067, 0, 0.106), vec(0.067, 0, 0.106)], 0.017, 43, 9);
    for (const s of [-1, 1])
      orb(poly, vec(s * 0.072, 0, 0.104), 0.023, 19, 0.87);
  }
  function marker(t, e, base, yaw, angle, scale) {
    const g = register(e);
    const size = (a) => angle(a).map((n, i) => n * (i === 8 ? 1 : scale));
    hardware(t, 'placa-de-paso', base, keyPlate, { basis: size(yaw) });
    hardware(
      t,
      'giro-de-paso/' + e.open,
      base,
      (poly) => keyHead(poly, e.open),
      {
        basis: size(yaw + Math.PI * 0.5 * g.value),
      }
    );
    g.p = base.vadd(vec(0, 0, 0.108));
    if (g.locked)
      hardware(t, 'llave-puerta', g.p.vadd(vec(0, 0, 0.026)), lockShape, {
        basis: spin(0, 1.53 * scale),
      });
  }
  function draw(t, e, base, yaw, angle, door, wood, visible) {
    const g = register(e);
    const axis = angle(yaw);
    const at = (x, z) => base.vadd(volumen.matrix(vec(x, 0, z), axis));
    const fall = ease(clamp((g.value - 0.17) / 0.83, 0, 1));
    const small = e.style === 'wicket';
    const pivot = at(0.272, 0);
    // Abatir el postigo hacia el lado despejado. Si hay una peana en
    // ambos lados se esconde en el umbral como el rastrillo grande.
    if (small) {
      const clear = (sign) => {
        const mid = pivot.vadd(volumen.matrix(vec(0, 0.29 * sign, 0), axis));
        return (
          mid.x > 0 &&
          mid.y > 0 &&
          mid.x < view.cols &&
          mid.y < view.rows &&
          !visible.some(
            ([x, y, z, r]) =>
              z < base.z + 0.47 && Math.hypot(x - mid.x, y - mid.y) < r + 0.21
          )
        );
      };
      if (!g.value || g.swing == null)
        g.swing = clear(1) ? 1 : clear(-1) ? -1 : 0;
      if (g.value && g.swing && !clear(g.swing)) g.swing = 0;
    }
    if (small && g.swing) {
      const leaf = angle(yaw + 1.54 * g.swing * fall);
      const hinge = pivot.vsub(volumen.matrix(vec(0.272, 0, 0), leaf));
      t.add(t.mesh('terreno/wicket', door), wood, hinge, leaf, { brass: true });
    } else if (fall < 0.999)
      t.add(
        t.mesh('terreno/' + (e.style || 'compuerta'), door),
        wood,
        at(0, -(small || e.style === 'grate' ? 0.41 : 0.612) * fall),
        axis,
        {
          brass: true,
        }
      );
    const x = small ? 0.205 : 0.11;
    hardware(t, 'gozne', at(x, small ? 0.433 : 0), knob, {
      basis: angle(yaw + ease(clamp(g.value * 2.7, 0, 1)) * Math.PI * 0.5).map(
        (k, i) => k * (small ? (i === 8 ? 0.215 : 0.67) : 1)
      ),
    });
    g.p = at(x, small ? 0.501 : 0.326);
    if (g.locked)
      hardware(t, 'llave-puerta', g.p, lockShape, { basis: angle(yaw) });
  }
  function chest(a, base, axis, scale) {
    const g = register(a);
    // Siempre se puede alcanzar la caja por el mismo punto al cerrarla.
    // El punto real recoge el giro, el peldaño y la esquina de la peana.
    g.p = base.vadd(volumen.matrix(vec(0, 0.015, 0.184), axis));
    g.body = g.button && mallaDeCofre?.current?.hasp ? { base, axis } : null;
    g.scale = scale;
    return g.value;
  }
  // Mantener el blanco central para teclado y dedos. El mismo botón
  // acepta el contorno real, sin ocupar el rectángulo de la loseta.
  function chestContact(g, p, unit, project, pick) {
    const [box, lid] = escenografiaVelada.arca.contact(
      g.body.base,
      g.body.axis,
      g.value,
      project
    );
    const r = Math.ceil(unit * 0.78);
    function shape(points) {
      return (
        'polygon(' +
        points
          .map(
            (pt) =>
              Math.round(pt.x - p.x + r) +
              'px ' +
              Math.round(pt.y - p.y + r) +
              'px'
          )
          .join(',') +
        ')'
      );
    }
    const center = lid.reduce(
      (s, v) => ({ x: s.x + v.x / lid.length, y: s.y + v.y / lid.length }),
      { x: 0, y: 0 }
    );
    const over = pick(center)?.obj?.type;
    const visible = !over || over === 'tablero';
    return (
      '--alcance-cofre:' +
      2 * r +
      'px;--caja-cofre:' +
      shape(box) +
      ';' +
      (visible ? '--tapa-cofre:' + shape(lid) + ';' : '')
    );
  }
  function position(project, pick) {
    if (!gates.size) return;
    const available = canUse(),
      coarse = matchMedia('(pointer:coarse)').matches;
    for (const g of gates.values()) {
      const p = project(g.p);
      g.screen = p;
      const b = g.button;
      if (!b) continue;
      const hit = available && pick(p);
      const top = hit?.obj?.type;
      const unit = p.k * (g.scale || 1);
      const minimum = coarse ? 32 : g.line ? 24 : 32;
      b.hidden =
        !available ||
        (globalThis.velasDeMesa && !g.chest) ||
        unit < minimum ||
        p.x < 12 ||
        p.y < 12 ||
        p.x > view.w - 12 ||
        p.y > view.height - 12 ||
        (!!top &&
          top !== 'tablero' &&
          !(top === 'peana' && g.p.z > hit.z + 0.03));
      if (!b.hidden) {
        b.title =
          g.label +
          (g.chest
            ? ' · Botín privado con clic derecho o pulsación larga'
            : direccion.esMaster && !g.locked
              ? ' · Clic derecho o presión larga para bloquear'
              : '');
        if (g.chest) {
          b.setAttribute(
            'aria-description',
            'Mayús + Intro para ver el botín en privado'
          );
          b.setAttribute('aria-keyshortcuts', 'Shift+Enter');
        }
        b.disabled = g.locked && !direccion.esMaster;
        b.setAttribute('aria-label', g.label);
        if (g.chest) b.setAttribute('aria-expanded', String(!!g.dest));
        const size = Math.max(
          coarse ? clamp(0.78 * unit, 32, 44) : 23,
          Math.min(
            g.chest ? 172 : 96,
            unit * (g.chest ? 0.36 : g.line ? 0.306 : 0.19)
          )
        );
        b.style.cssText =
          'left:' +
          p.x +
          'px;top:' +
          p.y +
          'px;width:' +
          size +
          'px;height:' +
          size +
          'px;' +
          (g.body ? chestContact(g, p, unit, project, pick) : '');
      }
    }
  }
  return {
    knob,
    chest,
    marker,
    begin,
    end,
    draw,
    position,
    reset,
    get moving() {
      return active;
    },
    summary: (chests = false) =>
      Array.from(gates.values())
        .filter((g) => !!g.chest === chests)
        .map((g) => ({
          id: g.id,
          apertura: g.value,
          bloqueada: g.locked,
          interactiva: !!g.button && !g.button.hidden && !g.button.disabled,
          screen: g.screen,
        })),
  };
})();
