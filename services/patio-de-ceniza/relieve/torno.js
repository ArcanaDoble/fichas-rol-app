// Segunda posición del estuche. Los tambores y sus ruedas solo existen
// mientras la mano tenga una pieza elegida en la capa de Escena.
const tornoDeEscena = (() => {
  const { blend, brass } = tallerNogal;
  const { spin, compose, tube } = volumen;
  const tau = Math.PI * 2;
  function measure(loc, object, grip) {
    if (!object) return null;
    const lip = loc($('pieza-apoyada'));
    const returning = grip?.moving && !grip.dial;
    const kind = returning ? (grip.remove ? 'dentro' : 'boca') : 'torno';
    const sample = loc($('pieza-muestra'));
    const wheels = returning
      ? []
      : ['giro', 'tamano', 'radio'].flatMap((id) => {
          const d = $('torno-' + id);
          if (d.hidden) return [];
          return [
            {
              id,
              slot: loc(d),
              dial: loc($('rodillo-' + id)),
              left: loc($('pieza-' + id + '-menos')),
              right: loc($('pieza-' + id + '-mas')),
              value: Number($('rodillo-' + id).getAttribute('aria-valuenow')),
            },
          ];
        });
    const row = loc($('torno-de-pieza'));
    const stamp = [
      kind,
      lip.x,
      lip.y,
      lip.w,
      lip.h,
      sample.w,
      ...wheels.map((a) => a.slot.w),
    ].join('/');
    return { stamp, lip, sample, row, kind, wheels, returning, object };
  }
  function ink(g, layout, edge) {
    const { sample, lip: q, wheels, returning, kind, row } = layout;
    const felt = dyedLining({
      lining: kind === 'dentro' ? [88, 35, 23] : [27, 54, 49],
      wideLining: true,
    });
    function inlay(x, y, w, h, corner, stops, velvet = false) {
      const hue = blend(g, x, y, x + w, y + h, brass);
      g.save();
      chamfer(g, x, y, w, h, corner);
      g.clip();
      if (velvet) g.drawImage(felt, x, y, w, h);
      g.fillStyle = blend(g, x, y, x, y + h, stops);
      g.fillRect(x, y, w, h);
      g.restore();
      edge(x - 0.7, y - 0.7, w + 1.4, h + 1.4, corner + 0.3, '#140c08', 2.2);
      edge(x, y, w, h, corner, hue, 1.1);
      edge(x + 2.2, y + 2.2, w - 4.4, h - 4.4, corner - 0.8, '#0e0a07bb', 0.86);
    }
    const { x, y, w, h } = q;
    if (returning) {
      inlay(
        x,
        y,
        w,
        h,
        10,
        ['#040804db', '#160f0933', '#160f0921', '#000907aa'],
        true
      );
      g.save();
      g.setLineDash([3.3, 2.4]);
      edge(x + 6, y + 6, w - 12, h - 12, 7, '#dfbf7d69', 0.95);
      g.restore();
      const f = kind === 'dentro' ? '#ffcd97' : '#d0a778';
      const py = y + h - 37;
      for (const s of [-1, 1]) {
        line(g, q.cx + s * 8, py, q.cx + s * 0.34 * w, py, '#d7aa635e', 1);
        line(g, q.cx + s * 6, py - 2.5, q.cx, py + 1.6, f, 1.7);
      }
      const well = kind === 'dentro';
      if (!well) {
        const mid = (y + py) * 0.5;
        g.save();
        g.translate(q.cx, mid);
        const k = clamp((h - 45) / 99, 0.5, 1.1);
        g.scale(k, k);
        // Boca del cajón, en la misma orientación que el gesto de devolver.
        const engraving = (u, v, a, b) => {
          line(g, u, v + 1, a, b + 1, '#0b100eb3', 3);
          line(g, u, v, a, b, f, 2.35);
        };
        for (const s of [-1, 1]) {
          engraving(s * 15, -4, 0, 9);
          engraving(0, 21, s * 28, 21);
          engraving(s * 28, 21, s * 28, 4);
          engraving(s * 28, 4, s * 22, -4);
          engraving(s * 23, 17, s * 23, 12);
        }
        engraving(0, 8, 0, -18);
        g.restore();
      }
      return;
    }
    inlay(
      x,
      y,
      w,
      h,
      6,
      ['#0d100eda', '#10160e12', '#0e140d22', '#070806a1'],
      true
    );
    // Un único paño con una cuna a la izquierda y dos escalas grabadas.
    // Evitar que cada título, magnitud o acción parezca otra tablilla.
    const r = Math.min(sample.w, sample.h) * 0.46;
    const floor = g.createRadialGradient(
      sample.cx,
      sample.cy,
      0,
      sample.cx,
      sample.cy,
      r
    );
    floor.addColorStop(0, '#060805d6');
    floor.addColorStop(0.8, '#060a0661');
    floor.addColorStop(1, '#06080600');
    g.fillStyle = floor;
    g.fillRect(sample.cx - r, sample.cy - r, 2 * r, 2 * r);
    const stripe = (x1, y1, x2, y2) =>
      line(g, x1, y1, x2, y2, '#d7b57466', 0.88);
    stripe(row.x + 1, row.y + 6, row.x + 1, row.y + row.h - 6);
    for (const a of wheels) {
      const { slot, dial } = a;
      if (a !== wheels[0])
        stripe(slot.x + 8, slot.y, slot.x + slot.w - 8, slot.y);
      // Marcas de lectura sobre el metal, sin un recuadro por control.
      const z = slot.cy + Math.min(slot.h * 0.37, 22);
      const n = 10;
      for (let j = -n; j <= n; j++) {
        const sx = dial.cx + (j * (dial.w - 8)) / (2 * n);
        line(
          g,
          sx,
          z,
          sx,
          z - (j === 0 ? 5 : j % 5 === 0 ? 3.5 : 2),
          j === 0 ? '#ead6a1' : '#c6af7e7c',
          0.84
        );
      }
    }
  }
  function brassKnob(poly) {
    // Pie moleteado y cabeza de esmalte. El número de estrías baja con la
    // resolución del visor, sin cambiar el tamaño de la zona de contacto.
    farolDeMesa.lathe(
      poly,
      [
        [0, 0.08],
        [15.4, 0.08, 4],
        [16.4, 0.9, 4],
        [16.3, 1.8, 19],
        [15.2, 2.6, 19],
        [12.9, 2.65, 4],
        [13.2, 3.8, 4],
        [13.55, 5.6, 19],
        [12.6, 6.8, 19],
        [11.6, 7.3, 4],
        [10.5, 7.1, 19],
        [9.9, 6.7, 4],
        [9.35, 7.05, 40],
        [0, 7.44, 40],
      ],
      19,
      32
    );
    const n = poly.lean ? 14 : 24;
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        c = Math.cos(a),
        s = Math.sin(a);
      tube(
        poly,
        [vec(c * 12.7, s * 12.7, 6.67), vec(c * 13.85, s * 13.85, 5.5)],
        0.34,
        4,
        4
      );
    }
  }
  function gear(t, r) {
    const wood = t.skin(deskWalnut, () => deskWalnut);
    const mount = { brass: true, folio: true, inset: true };
    if (r.returning) {
      if (r.kind !== 'dentro') return;
      const a = r.object,
        { cx, cy, w, h } = r.lip;
      const lean = a.axis ? 1.06 : 0.68;
      const k = Math.min(
        w * 0.51,
        (h - 33) * (0.9 + (a.kind === 'chest' ? 0.7 : 0))
      );
      const c = Math.cos(lean),
        s = Math.sin(lean);
      const axis = compose(
        [1, 0, 0, 0, c, s, 0, -s, c],
        spin(a.axis ? 0.04 : a.kind === 'chest' ? -0.21 : 0, k)
      );
      const p = vec(cx, cy - 13 + (a.kind === 'tree' ? 0.18 * k : 0), 2);
      if (a.ax != null) {
        const mesh = t.mesh('plano/divider', tintaDelPlano.divider);
        t.add(
          mesh,
          wood,
          vec(cx, cy - 15, 2),
          spin(0.1, Math.min(w * 0.43, (h - 37) * 0.88)),
          mount
        );
      } else escenografiaVelada.sample(t, a, p, axis, mount);
      return;
    }
    const a = r.object,
      { cx, cy, w, h } = r.sample;
    const lean = a.kind === 'chest' ? 0.74 : 0.53;
    const k =
      a.kind === 'chest'
        ? a.open
          ? Math.min(w * 1.17, h * 1.13)
          : Math.min(w * 1.52, h * 1.83)
        : a.kind === 'light'
          ? Math.min(w * 1.53, h * 1.12)
          : Math.min(w * 0.86, h * 0.78);
    const c = Math.cos(lean),
      s = Math.sin(lean);
    const axis = compose(
      [1, 0, 0, 0, c, s, 0, -s, c],
      spin(((a.angle || 0) * Math.PI) / 180 - 0.2, k)
    );
    const pos = vec(
      cx,
      cy +
        k *
          (a.kind === 'tree'
            ? 0.19
            : a.kind === 'light'
              ? 0.14
              : a.open
                ? 0.18
                : 0.089),
      1
    );
    escenografiaVelada.sample(t, a, pos, axis, mount);
    for (const a of r.wheels) {
      const k = Math.min(1, (a.left.w - 1) / 34, (a.left.h - 1) / 34);
      const motion =
        a.id === 'giro' ? (a.value * Math.PI) / 180 : a.value * 1.73;
      const key = t.mesh('torno-muestra', brassKnob);
      for (const [i, b] of [a.left, a.right].entries()) {
        t.add(
          key,
          wood,
          vec(b.cx, b.cy, 0),
          spin((2 * i - 1) * motion, k),
          mount
        );
      }
    }
  }
  return { measure, ink, gear, brassKnob };
})();
