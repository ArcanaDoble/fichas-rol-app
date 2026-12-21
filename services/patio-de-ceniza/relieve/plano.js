// Aguja de cartógrafo. Coordenadas desde la esquina de A1 en las dos
// orientaciones. Las únicas guías son los extremos ya marcados y el eje
// más próximo. Nunca se redondean los dos extremos a la cuadrícula.
const tintaDelPlano = (() => {
  const { mesa, tube, orb, hardware, spin } = volumen;
  const from = (p) => ({ x: p.ax, y: p.ay });
  const to = (p) => ({ x: p.bx, y: p.by });
  const gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const mid = (a, b, f = 0.5) => ({ x: mix(a.x, b.x, f), y: mix(a.y, b.y, f) });
  const onTable = (p) => ({
    x: clamp(p.x, 0, columns),
    y: clamp(p.y, 0, rows),
  });
  const span = (a, b) => ({ ax: a.x, ay: a.y, bx: b.x, by: b.y });
  const world = (p) => mesa({ x: p.x - 0.5, y: p.y - 0.5 });
  const label = {
    ink: 'Pared',
    window: 'Ventana',
    wicket: 'Puerta',
    grate: 'Verja',
    fence: 'Valla',
  };
  const zoom = () => Math.max(view.tile * camaraMapa.scale, 1);
  const radius = () =>
    clamp(
      (matchMedia('(pointer:coarse)').matches ? 19 : 11) / zoom(),
      0.044,
      0.23
    );
  function near(p, a, b) {
    const u = b.x - a.x,
      v = b.y - a.y;
    const t = clamp(
      ((p.x - a.x) * u + (p.y - a.y) * v) / (u * u + v * v || 1),
      0,
      1
    );
    const q = mid(a, b, t);
    return { p: q, d: gap(p, q), t };
  }
  function nearest(lines, p, except, ends = false, within = radius()) {
    let pick = null;
    for (const l of lines) {
      if (l.id === except) continue;
      const a = from(l),
        b = to(l);
      let h = near(p, a, b);
      if (ends) {
        const first = gap(p, a) <= gap(p, b);
        h = {
          d: Math.min(gap(p, a), gap(p, b)),
          t: first ? 0 : 1,
          p: first ? a : b,
        };
      }
      if (h.d <= within && (!pick || h.d < pick.d)) pick = { ...h, l };
    }
    return pick;
  }
  function snap(lines, p, start, id) {
    const knot = nearest(lines, p, id, true);
    if (knot && (!start || gap(start, knot.p) > 0.045)) return knot.p;
    const reach = radius() * 0.61;
    if (start && gap(p, start) > 0.18) {
      if (Math.abs(p.x - start.x) < reach) p = { ...p, x: start.x };
      if (Math.abs(p.y - start.y) < reach) p = { ...p, y: start.y };
    }
    const hit = nearest(lines, p, id, false, reach);
    return hit && (!start || gap(hit.p, start) > 0.05) ? hit.p : p;
  }
  function standard(p, side) {
    const vertical = side === 1 || side === 3;
    const i = vertical ? 'y' : 'x',
      max = vertical ? rows : columns;
    const lo = clamp(p[i] - 0.5, 0, max - 1);
    return [
      { ...p, [i]: lo },
      { ...p, [i]: lo + 1 },
    ];
  }
  // El servidor reconstruye los mismos nudos a partir de los extremos reales.
  // Un vano recto corre por su pared. Las esquinas libres siguen al puntero.
  function seams(lines, l) {
    const ties = [];
    for (const other of lines) {
      if (other.id === l.id) continue;
      for (const [end, tip, far] of [
        ['a', from, to],
        ['b', to, from],
      ]) {
        const q = tip(other);
        const at =
          gap(q, from(l)) <= 0.00002
            ? 'a'
            : gap(q, to(l)) <= 0.00002
              ? 'b'
              : '';
        if (at) ties.push({ at, other, end, far: far(other) });
      }
    }
    return ties;
  }
  function tails(ties, action) {
    const adjusted = new Map();
    for (const { at, other, end } of ties) {
      const piece = adjusted.get(other.id) || { ...other };
      piece[end + 'x'] = action[at + 'x'];
      piece[end + 'y'] = action[at + 'y'];
      adjusted.set(other.id, piece);
    }
    return Array.from(adjusted.values());
  }
  function choose(lines, model, p) {
    if (model.kind === 'adjust' || model.kind === 'erase') {
      const hit =
        (model.kind === 'adjust' && nearest(lines, p, null, true)) ||
        nearest(lines, p);
      if (!hit) return null;
      const { l } = hit;
      const a = from(l),
        b = to(l),
        part =
          gap(p, a) <= radius() ? 'a' : gap(p, b) <= radius() ? 'b' : 'both';
      return { p, l, part, ties: seams(lines, l) };
    }
    if (model.style !== 'ink') {
      const base = nearest(
        lines.filter((l) => l.style === 'ink'),
        p
      );
      if (base) return { p, base };
    }
    return { p, a: snap(lines, p) };
  }
  function opening(hit, p, dragged) {
    const a = from(hit.l),
      b = to(hit.l),
      w = gap(a, b);
    let s = hit.t,
      e = near(p, a, b).t;
    if (!dragged) {
      const k = Math.min(1, 1 / w);
      s = clamp(hit.t - k * 0.5, 0, 1 - k);
      e = s + k;
    }
    return span(mid(a, b, s), mid(a, b, e));
  }
  function adjust(lines, grip, p) {
    const a = from(grip.l),
      b = to(grip.l);
    const { ties, l, part } = grip;
    if (part !== 'both') {
      const at = part === 'a' ? a : b;
      const far = part === 'a' ? b : a;
      const ends = ties.filter((k) => k.at === part);
      const join = ends.length === 1 && ends[0];
      let next;
      if (
        join &&
        (l.style !== 'ink' || join.other.style !== 'ink') &&
        near(at, far, join.far).d < 0.001
      ) {
        const w = gap(far, join.far);
        // Deja espacio para volver a coger las dos agujas. En un dibujo
        // anterior más estrecho se puede conservar el ancho exacto.
        const margin = (style, length) =>
          Math.max(0.0501, Math.min(length, style === 'ink' ? 0.055 : 0.24)) /
          w;
        const low = margin(l.style, gap(at, far));
        const high = 1 - margin(join.other.style, gap(at, join.far));
        next = mid(far, join.far, clamp(near(p, far, join.far).t, low, high));
      } else {
        const candidates = lines.filter(
          (line) => !ends.some((k) => k.other.id === line.id)
        );
        next = snap(candidates, p, far, l.id);
      }
      return part === 'a' ? span(next, b) : span(a, next);
    }
    if (l.style !== 'ink' && ties.length === 2) {
      const left = ties.find((k) => k.at === 'a')?.far;
      const right = ties.find((k) => k.at === 'b')?.far;
      if (
        left &&
        right &&
        near(a, left, b).d < 0.001 &&
        near(b, a, right).d < 0.001
      ) {
        const w = gap(left, right);
        const width = gap(a, b) / w;
        const offset = near(grip.p, a, b).t * width;
        const start = clamp(
          near(p, left, right).t - offset,
          0.055 / w,
          1 - width - 0.055 / w
        );
        return span(mid(left, right, start), mid(left, right, start + width));
      }
    }
    const dx = clamp(
      p.x - grip.p.x,
      -Math.min(a.x, b.x),
      columns - Math.max(a.x, b.x)
    );
    const dy = clamp(
      p.y - grip.p.y,
      -Math.min(a.y, b.y),
      rows - Math.max(a.y, b.y)
    );
    return span({ x: a.x + dx, y: a.y + dy }, { x: b.x + dx, y: b.y + dy });
  }
  function aim(scene, model, w, start, side) {
    const lines = scene.lines || [],
      p = onTable({ x: w.x + 0.5, y: w.y + 0.5 });
    const grip = start || choose(lines, model, p);
    const result = {
      op: 'line',
      grip,
      action: { kind: model.kind },
      reason: '',
    };
    if (!grip) {
      result.reason = 'Acércate a una línea del plano';
      return result;
    }
    const dragged = start && gap(p, start.p) > 0.04;
    const { l, base } = grip;
    if (model.kind === 'erase') {
      result.action.id = l.id;
      result.highlight = l;
      result.hint = 'Retirar · ' + label[l.style];
      return result;
    }
    if (l) {
      result.action = {
        id: l.id,
        kind: l.kind,
        style: l.style,
        linked: true,
        ...(dragged ? adjust(lines, grip, p) : span(from(l), to(l))),
      };
      result.peers = tails(grip.ties, result.action);
      result.hint =
        grip.part === 'both'
          ? l.style !== 'ink' && grip.ties.length === 2
            ? 'Deslizar el hueco'
            : 'Mover el tramo'
          : grip.ties.some((k) => k.at === grip.part)
            ? 'Mover la unión'
            : 'Ajustar un extremo';
      if (!dragged) result.reason = result.hint;
    } else {
      const dim = base
        ? opening(base, p, dragged)
        : dragged
          ? span(start.a, snap(lines, p, start.a))
          : span(...standard(p, side));
      result.action = { kind: model.kind, style: model.style, ...dim };
      if (base) result.action.cut = base.l.id;
    }
    const a = from(result.action),
      b = to(result.action);
    const length = gap(a, b);
    for (const line of [result.action, ...(result.peers || [])]) {
      const a = from(line),
        b = to(line);
      if (gap(a, b) < 0.05) result.reason = 'Alarga el trazo';
      if (result.reason || line.open || (line === result.action && l?.open))
        continue;
      for (const token of direccion.estado?.actors || []) {
        const n = Math.max(1, Math.floor(token.size || 1));
        for (let x = 0; x < n; x++)
          for (let y = 0; y < n; y++)
            if (
              near({ x: token.x + x + 0.5, y: token.y + y + 0.5 }, a, b).d <
              0.00001
            )
              result.reason = 'Cruza el centro de una ficha';
      }
    }
    result.highlight = result.action;
    if (l && !result.reason) {
      result.hint += ' · ' + length.toFixed(2).replace('.', ',') + ' losas';
    }
    if (!result.hint)
      result.hint =
        (base ? 'Abrir en pared · ' : label[result.action.style] + ' · ') +
        length.toFixed(2).replace('.', ',') +
        ' losas';
    return result;
  }
  // El hilo oscuro lleva un filamento claro encima. El vidrio se reconoce
  // por sus dos junquillos y la puerta por la palanca que gira al abrir.
  function stylus(poly) {
    const path = [
      [-0.47, -0.15, 0],
      [-0.37, -0.117, 0.01],
      [-0.32, -0.1, 0.02],
      [-0.25, -0.08, 0.025],
      [0.32, 0.11, 0.08],
      [0.43, 0.144, 0.09],
    ];
    const p = path.map((a) => vec(...a));
    tube(poly, p.slice(0, 3), (i) => [0.003, 0.064, 0.037][i], 19, 8);
    tube(poly, p.slice(2), (i) => [0.048, 0.051, 0.035, 0.02][i], 65, 10);
    for (const i of [2, 3, 4])
      orb(poly, p[i], i === 4 ? 0.043 : 0.058, 19, 0.86);
    tube(
      poly,
      [
        vec(-0.305, -0.1, 0.033),
        vec(-0.333, -0.12, 0.1),
        vec(-0.406, 0.01, 0.092),
        vec(-0.304, 0.159, 0.05),
      ],
      0.014,
      19,
      7
    );
    orb(poly, vec(-0.306, 0.16, 0.048), 0.033, 40, 0.8);
  }
  function divider(poly) {
    const pivot = vec(0, 0.255, 0.016);
    for (const i of [-1, 1]) {
      const knee = vec(i * 0.198, -0.094, 0.038);
      tube(
        poly,
        [pivot, knee, vec(i * 0.282, -0.286, 0.021)],
        (j) => [0.045, 0.032, 0.004][j],
        19,
        8
      );
      orb(poly, knee, 0.038, 65, 0.76);
    }
    const arc = [];
    for (let i = -6; i <= 6; i++) {
      const a = i * 0.112;
      arc.push(vec(0.33 * Math.sin(a), 0.25 - 0.33 * Math.cos(a), 0.054));
    }
    tube(poly, arc, 0.013, 19, 7);
    orb(poly, pivot, 0.085, 19, 0.63);
    orb(poly, vec(0, 0.255, 0.052), 0.056, 65, 0.61);
    orb(poly, vec(0, 0.255, 0.084), 0.022, 40, 0.5);
  }
  function stroke(poly, style) {
    const glass = style === 'window' || style === 'grate';
    for (const side of glass ? [-0.021, 0.021] : [0]) {
      const bar = (z) => [vec(-0.5, side, z), vec(0.5, side, z)];
      tube(poly, bar(0.016), glass ? 0.012 : 0.018, 64, 6);
      tube(
        poly,
        bar(0.028),
        glass ? 0.008 : 0.011,
        style === 'erase' ? 44 : style === 'ink' ? 19 : 42,
        7
      );
    }
  }
  function tack(poly, large) {
    const r = large ? 0.058 : 0.036;
    orb(poly, vec(0, 0, 0.026), r * 1.08, 65, 0.59);
    orb(poly, vec(0, 0, 0.042), r, 19, 0.62);
    orb(poly, vec(0, 0, 0.058), r * 0.57, large ? 40 : 65, 0.66);
  }
  function thread(t, p, fresh = false, erasing = false) {
    const a = from(p),
      b = to(p);
    const w = gap(a, b);
    const yaw = Math.atan2(b.y - a.y, b.x - a.x);
    const kind = erasing ? 'erase' : p.style;
    const k = clamp(124 / zoom(), 0.79, 2.25) * (fresh ? 1.18 : 1);
    const raise = fresh ? 0.059 : 0.021;
    const angle = escenografiaVelada.angle(yaw);
    let last;
    for (const { lo, hi, z } of relieveDeZonas.profile(a, b)) {
      const length = w * (hi - lo);
      if (length < 0.0001) continue;
      const o = world(mid(a, b, (lo + hi) * 0.5));
      o.z = raise + z;
      const basis = angle.map((v, i) => v * (i < 3 ? length : k));
      hardware(t, 'plano/hilo/' + kind, o, (poly) => stroke(poly, kind), {
        basis,
        noShadow: true,
      });
      if (last != null && Math.abs(last - z) > 0.002) {
        const corner = world(mid(a, b, lo));
        corner.z = raise + Math.min(last, z) + 0.021 * k;
        const height = Math.abs(last - z);
        const riser = angle.map((v, i) => v * (i < 6 ? k : height));
        hardware(
          t,
          'plano/salto/' + kind,
          corner,
          (poly) => {
            const glass = kind === 'window' || kind === 'grate';
            for (const y of glass ? [-0.021, 0.021] : [0]) {
              tube(
                poly,
                [vec(0, y, 0), vec(0, y, 1)],
                glass ? 0.011 : 0.015,
                64,
                6
              );
              tube(
                poly,
                [vec(-0.004, y, 0), vec(-0.004, y, 1)],
                glass ? 0.008 : 0.012,
                kind === 'erase' ? 44 : kind === 'ink' ? 19 : 42,
                6
              );
            }
          },
          { basis: riser, noShadow: true }
        );
      }
      last = z;
    }
    for (const tip of [a, b]) {
      const v = world(tip);
      v.z = raise + relieveDeZonas.heightAt(tip.x, tip.y);
      hardware(t, 'plano/aguja/' + fresh, v, (poly) => tack(poly, fresh), {
        basis: spin(0, k),
        noShadow: true,
      });
    }
  }
  function draw(t, scene, angle) {
    const adjust = cajonDePaisaje.showLines;
    const moving = adjust && cajonDePaisaje.lineMotion;
    for (const l of scene.lines || []) {
      if (
        moving &&
        (moving.action.id === l.id || moving.peers?.some((k) => k.id === l.id))
      )
        continue;
      if (adjust && !l.handleOnly) thread(t, l, cajonDePaisaje.hilo === l.id);
      if (l.kind !== 'door') continue;
      const p = l.hx == null ? mid(from(l), to(l)) : { x: l.hx, y: l.hy };
      const base = world(p);
      base.z = (adjust ? 0.078 : 0.024) + relieveDeZonas.heightAt(p.x, p.y);
      const yaw = l.handleOnly ? 0 : Math.atan2(l.by - l.ay, l.bx - l.ax);
      compuertas.marker(
        t,
        {
          line: l.id,
          x: Math.floor(p.x),
          y: Math.floor(p.y),
          locked: l.locked,
          open: l.open,
        },
        base,
        yaw,
        angle,
        clamp(79 / zoom(), 0.84, 2.06)
      );
    }
  }
  function preview(t, aim) {
    for (const l of aim?.peers || []) thread(t, l, true);
    if (aim?.highlight)
      thread(t, aim.highlight, true, aim.action.kind === 'erase');
  }
  // El hilo se puede coger directamente en Plano, sin equipar el compás.
  function gripAt(s, p) {
    return choose(s.lines || [], { kind: 'adjust' }, p);
  }
  function moveGrip(s, grip, p) {
    return aim(s, { kind: 'adjust' }, { x: p.x - 0.5, y: p.y - 0.5 }, grip);
  }
  return { aim, draw, preview, stylus, divider, gripAt, moveGrip };
})();
