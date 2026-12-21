// La hojuela de nogal se despliega desde los goznes del atlas. La imprenta
// y los controles nativos comparten el plano superior para conservar Intro,
// Tab, las flechas, el foco y el lector de pantalla en todos los puestos.
const atrilDeMapa = (() => {
  const panel = $('regla-pliego'),
    root = $('regla-tablero'),
    left = $('regla-cols'),
    right = $('regla-rows');
  const { box, plane, border, ringPath, tube, orb } = volumen;
  const { blend, brass } = tallerNogal;
  const lining = { lining: [49, 66, 54], wideLining: true };
  let paper = null,
    layout = null,
    openAt = 0;
  function location(el) {
    let x = 0,
      y = 0;
    const w = el.offsetWidth,
      h = el.offsetHeight;
    for (let n = el; n && n !== panel; n = n.offsetParent) {
      x += n.offsetLeft + (n === el ? 0 : n.clientLeft);
      y += n.offsetTop + (n === el ? 0 : n.clientTop);
    }
    return {
      x: x + panel.clientLeft,
      y: y + panel.clientTop,
      w,
      h,
      cx: x + w / 2 + panel.clientLeft,
      cy: y + h / 2 + panel.clientTop,
    };
  }
  function measure() {
    if (root.hidden || panel.hidden || root.hasAttribute('data-ajustando'))
      return null;
    const w = panel.offsetWidth,
      h = panel.offsetHeight;
    if (
      (w < 284 && !panel.hasAttribute('data-plegado')) ||
      h > view.height - 18 ||
      panel.scrollHeight > panel.clientHeight + 1
    )
      return null;
    const rules = [left, right].map((n) => {
      const a = location(n),
        from = a.x + 7.5,
        len = a.w - 15;
      const k = (Number(n.value) - 2) / (ladoMaximo - 2);
      const keys = [...n.parentElement.querySelectorAll('button')].map(
        location
      );
      return { from, len, k, y: a.cy, keys };
    });
    const close = location($('regla-cerrar'));
    const field = location($('regla-utiles'));
    const slot = location($('regla-bosque'));
    const models = cajonDePaisaje.shelf(location);
    const sig = [
      models?.stamp || 'papel',
      w,
      h,
      field.y,
      slot.x,
      slot.y,
      slot.w,
      slot.h,
      rules[0].from,
      rules[0].len,
      rules[0].y,
      rules[1].y,
      close.cx,
      close.cy,
    ].join('/');
    return { w, h, rules, field, slot, close, sig, models };
  }
  function paperGrain() {
    // Textura local de fibras cortas, estable entre aperturas y tamaños.
    paper ||= surface(444, 322, (x, y) => {
      const fibre = mineral(x * 0.32 + y * 0.011, y * 1.14) - 0.5;
      const pulp = mineral(x * 1.9, y * 1.9) - 0.5;
      const age = mineral(x * 0.055 + 0.031 * y, 0.052 * y) - 0.5;
      const v = 23 * fibre + 29 * pulp + 13 * age;
      return [220 + v, 197 + v * 0.85, 150 + v * 0.77];
    });
    return paper;
  }
  function ink(g, r) {
    const { w, h, field, slot, close } = r,
      y = field.y;
    paintJoineryStock(g, 0, 0, w, h);
    const edge = (x, y, w, h, corner, color, weight = 1) => {
      chamfer(g, x, y, w, h, corner);
      g.strokeStyle = color;
      g.lineWidth = weight;
      g.stroke();
    };
    edge(2, 2, w - 4, h - 4, 9, '#261609', 2);
    edge(3, 3, w - 6, h - 6, 9, blend(g, 0, 0, w, h, brass), 1.25);
    edge(6, 6, w - 12, h - 12, 7, '#130d07', 2.2);
    g.save();
    chamfer(g, 7, 7, w - 14, h - 14, 6);
    g.clip();
    if (r.models?.folded) {
      const { slot, undo, side, bin } = r.models.handle;
      g.drawImage(dyedLining(lining), 7, 7, w - 14, h - 14);
      edge(10, 10, w - 20, h - 20, 5, '#c7a466a6', 0.85);
      for (const a of [slot, undo]) {
        if (side) line(g, 14, a.y - 1, w - 14, a.y - 1, '#c69c5aa1', 0.96);
        else line(g, a.x - 1, 15, a.x - 1, h - 15, '#c69c5aa1', 0.96);
      }
      if (bin) {
        const r = slot;
        chamfer(g, r.x + 3, r.y + 2, r.w - 6, r.h - 4, 5);
        g.fillStyle = '#32150d';
        g.fill();
        g.strokeStyle = '#d5915c';
        g.stroke();
      }
      g.restore();
      return;
    }
    g.drawImage(dyedLining(lining), 7, 7, w - 14, y - 7);
    g.fillStyle = blend(g, 0, 7, 0, y, [
      '#150f08ba',
      '#22181017',
      '#0f151222',
      '#0e140ebe',
    ]);
    g.fillRect(7, 7, w - 14, y - 7);
    g.drawImage(paperGrain(), 6, y - 2, w - 12, h - y);
    g.fillStyle = blend(g, 6, y, w - 6, y, [
      [0, '#7f482397'],
      [0.057, '#af784b3b'],
      [0.19, '#fff2c43b'],
      [0.5, '#c6a57917'],
      [0.89, '#ffecb83a'],
      [1, '#9954219a'],
    ]);
    g.fillRect(6, y - 2, w - 12, h - y);
    g.fillStyle = blend(g, 0, y - 3, 0, y + 11, [
      '#331904a4',
      '#8046203a',
      '#91572700',
    ]);
    g.fillRect(6, y - 2, w - 12, 14);
    g.fillStyle = blend(g, 0, h - 19, 0, h - 6, [
      '#7b542100',
      '#79481d24',
      '#83532c8f',
    ]);
    g.fillRect(6, h - 19, w - 12, 13);
    edge(11, y + 4, w - 22, h - y - 15, 4, '#80502a80', 0.86);
    edge(10, 10, w - 20, y - 16, 5, '#dbb67566', 0.8);
    if (r.models) {
      cajonDePaisaje.lining(g, r, edge);
      g.restore();
      return;
    }
    // La escala grabada tiene exactamente un diente por medida.
    for (const a of r.rules) {
      for (const { cx, cy } of a.keys) {
        floorDisc(g, cx, cy, 12.6, '#e6d5aa');
        floorDisc(g, cx, cy - 0.84, 12.38, '#765732');
        floorDisc(
          g,
          cx,
          cy - 0.84,
          11,
          blend(g, cx - 3, cy - 11, cx, cy + 12, [
            '#a48355',
            '#dec190',
            '#fff1c3',
          ])
        );
      }
      const x = a.from - 5;
      chamfer(g, x, a.y - 4, a.len + 10, 7, 3);
      g.fillStyle = '#ffedb9';
      g.fill();
      chamfer(g, x, a.y - 4.9, a.len + 10, 6.6, 3);
      g.fillStyle = '#382414';
      g.fill();
      line(g, x + 3, a.y - 0.85, x + a.len + 7, a.y - 0.85, '#936539', 1.8);
      for (let j = 0; j <= ladoMaximo - 2; j++) {
        const sx = a.from + (a.len * j) / (ladoMaximo - 2);
        line(
          g,
          sx,
          a.y + 3,
          sx,
          a.y + (j % 2 ? 7 : 10),
          '#71542d',
          j % 2 ? 0.63 : 1.04
        );
      }
    }
    const { cx, cy } = close;
    // Un cierre de pavón encajado en el paño. Sus dos filetes concéntricos
    // dejan libre la cruz troquelada del control táctil.
    floorDisc(g, cx, cy + 1, 17.8, '#090e0cc9');
    floorDisc(
      g,
      cx,
      cy,
      16.8,
      blend(g, cx - 13, cy - 14, cx + 6, cy + 16, [
        '#ffedb9',
        '#79481d',
        '#d5a755',
        '#583819',
      ])
    );
    floorDisc(g, cx, cy, 15.7, '#21170c');
    floorDisc(
      g,
      cx,
      cy,
      13.4,
      blend(g, cx - 7, cy - 15, cx + 5, cy + 14, [
        '#0c1917',
        '#1b332f',
        '#31473c',
      ])
    );
    const c = 39,
      q = y * 0.55;
    // Un arco de compás grabado en el paño distingue el instrumento del dial.
    g.save();
    g.translate(c, q - 13);
    for (const [rad, width] of [
      [22, 1],
      [27, 0.7],
    ]) {
      g.beginPath();
      g.arc(0, 0, rad, 0.74, 2.4);
      g.strokeStyle = '#c2ab71';
      g.lineWidth = width;
      g.stroke();
    }
    for (let i = 0; i < 15; i++) {
      const a = 0.78 + i * 0.113;
      line(
        g,
        23 * Math.cos(a),
        23 * Math.sin(a),
        26 * Math.cos(a),
        26 * Math.sin(a),
        '#bd9b5b',
        0.65
      );
    }
    g.restore();
    g.save();
    chamfer(g, slot.x, slot.y, slot.w, slot.h, 4);
    g.clip();
    g.drawImage(dyedLining(lining), slot.x, slot.y, slot.w, slot.h);
    g.fillStyle = blend(g, slot.x, slot.y, slot.x, slot.y + slot.h, [
      '#c7a56821',
      '#10201119',
      '#10151199',
    ]);
    g.fillRect(slot.x, slot.y, slot.w, slot.h);
    g.restore();
    edge(slot.x, slot.y, slot.w, slot.h, 4, '#5f4329', 1.8);
    edge(slot.x + 3, slot.y + 3, slot.w - 6, slot.h - 6, 2, '#ceb27d91', 0.8);
    g.restore();
  }
  function build(t) {
    layout = measure();
    panel.toggleAttribute('data-tallado', !!layout);
    if (!layout) {
      reset();
      return;
    }
    const r = layout,
      { w, h, sig, field, close } = r;
    if (r.models?.editing?.private) {
      cajonDePaisaje.arrange(t, r.models);
      return;
    }
    const paperTex = t.surface('atlas', sig, w, h, (g) => ink(g, r), 3);
    const print = t.mesh('cartabón/' + sig, (poly) => {
      const path = box(w, h, 11),
        uv = (v) => ({ x: v.x / w, y: v.y / h });
      plane(poly, [path], 0, uv, 35);
      border(
        poly,
        path,
        [
          [0, 0],
          [0.9, -1.7, 19],
          [0.9, -3.3, 4],
          [1.3, -4.2, 19],
          [1.3, -8, 10],
          [0.67, -9.6, 4],
        ],
        10,
        false,
        (p) => ({ x: p.x / w, y: clamp((p.y - p.z) / h, 0.03, 0.044) })
      );
      if (!r.models?.folded) {
        const lip = field.y - 2;
        tube(poly, [vec(8, lip, 0.32), vec(w - 8, lip, 0.32)], 1.05, 19, 14);
      }
      const ring = ringPath(close.cx, close.cy, 14.35, 44);
      tube(
        poly,
        [...ring, ring[0]].map((p) => vec(p.x, p.y, 0.9)),
        0.9,
        19,
        9
      );
      if (r.models?.handle) {
        const { box: b } = r.models.handle;
        const x = b.cx,
          y = b.cy - 11;
        // Tirador abatible del cajón con dos bocallaves torneados.
        for (const sign of [-1, 1]) {
          orb(poly, vec(x + sign * 13, y, 1.4), 4.3, 4, 0.42);
          orb(poly, vec(x + sign * 13, y, 2.1), 3.7, 19, 0.59);
          orb(poly, vec(x + sign * 13, y, 4.2), 1.6, 4, 0.72);
        }
        tube(
          poly,
          Array.from({ length: 19 }, (_, i) => {
            const a = (Math.PI * i) / 18;
            return vec(
              x + 13 * Math.cos(a),
              y + 9 * Math.sin(a),
              3.8 + 1.6 * Math.sin(a)
            );
          }),
          (i) => (i === 0 || i === 18 ? 1.85 : 1.55),
          19,
          12
        );
        return;
      }
      const j = 39,
        k = field.y * 0.55 - 13;
      for (const d of [1, -1]) {
        tube(
          poly,
          [
            vec(j, k, 2.4),
            vec(j + 12 * d, k + 24, 2.4),
            vec(j + 16 * d, k + 33, 2),
          ],
          (i) => [1.9, 1.52, 0.23][i],
          19,
          12
        );
        tube(
          poly,
          [vec(j + d * 8, k + 17, 2.5), vec(j + d * 10, k + 21, 2.5)],
          2.2,
          4,
          10
        );
      }
      tube(poly, [vec(j, k, 2.5), vec(j, k - 7, 2.5)], 1.68, 19, 10);
      orb(poly, vec(j, k, 3.8), 5, 19, 0.49);
      orb(poly, vec(j, k, 6), 2.3, 4, 0.63);
    });
    const mount = { folio: true, brass: true };
    t.add(print, paperTex, vec(0, 0, 0), undefined, mount);
    if (r.models?.folded) return;
    const sideHinge = panel.hasAttribute('data-al-lado');
    const block = t.mesh('pasador-del-atlas/' + sideHinge, (poly) => {
      if (sideHinge) {
        const path = box(26, 16, 3, -13, -8);
        plane(poly, [path], 0, () => up, 19);
        border(
          poly,
          path,
          [
            [0, 0],
            [0.8, -1.1],
            [0, -3],
          ],
          4
        );
        for (const x of [-9, 9]) {
          orb(poly, vec(x, 0, 0.7), 2.7, 4, 0.45);
          orb(poly, vec(x, 0, 1.3), 2.05, 19, 0.62);
          tube(
            poly,
            [vec(x - 1, -0.82, 2.4), vec(x + 1, 0.82, 2.4)],
            0.33,
            4,
            6
          );
        }
      }
      for (const [x0, x1] of [
        [-11, -7],
        [-6.5, 6.5],
        [7, 11],
      ]) {
        const pin = (x) => (sideHinge ? vec(0, x, 1.1) : vec(x, 0, 1.1));
        tube(poly, [pin(x0), pin(x1)], 3.12, 19, 16);
      }
      for (const sign of [-1, 1])
        orb(
          poly,
          sideHinge ? vec(0, 11 * sign, 1.1) : vec(11 * sign, 0, 1.1),
          2.75,
          4,
          0.97
        );
    });
    for (const side of [-1, 1])
      t.add(block, paperTex, vec(0, 0, 0), undefined, { ...mount, pin: side });
    if (r.models) {
      cajonDePaisaje.arrange(t, r.models);
      return;
    }
    const roller = t.mesh('corredera-del-atlas', (poly) => {
      const outer = box(15, 18, 3, -7.5, -9),
        uv = (v) => ({ x: (v.x + 7.5) / 15, y: (v.y + 9) / 18 });
      plane(poly, [outer], 3.7, uv, 19);
      border(
        poly,
        outer,
        [
          [0, 3.7],
          [1.3, 2.3],
          [1.2, 0.6],
          [0.6, 0],
        ],
        19
      );
      tube(poly, [vec(0, -8, 3.9), vec(0, 8, 3.9)], 0.81, 4, 8);
      for (const d of [-1, 1])
        for (const x of [3.1, 5.6])
          tube(
            poly,
            [vec(x * d, -6.8, 3.7), vec(x * d, 6.8, 3.7)],
            0.74,
            19,
            10
          );
    });
    for (const a of r.rules)
      t.add(
        roller,
        paperTex,
        vec(a.from + a.len * a.k, a.y + 0.9, 0),
        undefined,
        mount
      );
  }
  function frame(c, onPlane, projected) {
    if (!layout || panel.hidden || root.hasAttribute('data-ajustando')) return;
    const { w, h } = layout;
    const flap = panel.hasAttribute('data-al-lado');
    const x = panel.offsetLeft + (flap ? 0 : w / 2);
    const above = panel.hasAttribute('data-arriba');
    const y = panel.offsetTop + (flap ? h * 0.5 : above ? h : 0);
    // Si la fuga se comería un control junto al borde, el atril se lee
    // en proyección paralela. Las superficies táctiles conservan su medida.
    if (
      c.invD &&
      (camaraLibre.activa ||
        layout.models?.folded ||
        layout.models?.editing?.private)
    )
      c = { ...c, invD: 0 };
    if (c.invD) {
      const lower = above ? 0 : h;
      const scale = 1 - (((lower * c.invD) / c.k) * c.lift) / c.q;
      const tx = c.cx + (x - c.cx) / scale,
        ty = c.cy + (y + lower - c.cy) / scale;
      if (
        scale <= 0 ||
        tx - w / (2 * scale) < 5 ||
        tx + w / (2 * scale) > view.w - 5 ||
        ty > view.height - 8 ||
        view.w < 680
      )
        c = { ...c, invD: 0 };
    }
    const t =
      reduced.matches || above
        ? 1
        : clamp((performance.now() - openAt) / 245, 0, 1);
    if (t < 1)
      requestAnimationFrame(() => {
        visualDirty = true;
      });
    const phi = (1 - t) ** 3 * 0.69 * Math.asin(c.q);
    const cs = Math.cos(phi),
      sn = Math.sin(phi);
    const z = clamp(35 / c.k, 0.245, 0.37);
    const origin = onPlane(x, y, z, c),
      k = projected(origin, c).k;
    if (k < 1) return;
    // Orientado al lector. Cada unidad local es un píxel sobre la bisagra.
    const u = 1 / k,
      v = u / c.q,
      d = Math.min(0.013, u);
    // Los pozos miran al lector. Cada figura descansa inclinada en el paño
    // y conserva la altura de su silueta incluso al girar el tablero.
    const recess = [1, 0, 0, 0, 1, 0, 0, (c.lift * d) / u, 1];
    if (flap) {
      // La hoja gira en torno al canto derecho. Los dos pasadores se fijan
      // al costado del tablero y no al centro del panel cuando cambia su alto.
      const basis = [u * cs, 0, u * sn, 0, v, 0, -d * sn, 0, d * cs];
      const rail = projected(
        vec(view.cols + tallerNogal.rim, view.rows * 0.5, 0),
        c
      );
      const mid = clamp(rail.y - y, -h * 0.5 + 49, h * 0.5 - 49);
      panel.style.transformOrigin = '0 50%';
      panel.style.transform =
        'matrix(' + [cs, -sn * c.lift, 0, 1, 0, 0].join(',') + ')';
      return {
        basis,
        recess,
        convergence: 0,
        loose: panel.hasAttribute('data-suelto'),
        position: (m) => {
          if (m.pin) return origin.vadd(vec(-6 * u, (mid + m.pin * 31) * v, 0));
          return origin.vadd(
            volumen.matrix(
              vec(m.point.x, m.point.y - h * 0.5, m.point.z),
              basis
            )
          );
        },
      };
    }
    const basis = [
      c.rx * u,
      c.ry * u,
      0,
      -c.ry * v * cs,
      c.rx * v * cs,
      v * sn,
      c.ry * d * sn,
      -c.rx * d * sn,
      d * cs,
    ];
    const tilt = cs - (c.lift * sn) / c.q;
    const a = ((c.invD || 0) / c.k) * ((c.lift * cs) / c.q + sn);
    const upper = above ? h : 0;
    panel.style.transformOrigin = '50% ' + upper + 'px';
    panel.style.transform =
      'matrix3d(1,0,0,0,' +
      [(x - c.cx) * a, tilt + (y - c.cy) * a, 0, -a].join(',') +
      ',0,0,1,0,0,0,0,1)';
    const hinge =
      parseFloat(panel.style.getPropertyValue('--bisagra')) || w / 2;
    return {
      basis,
      recess,
      convergence: c.invD || 0,
      // Cuando el estuche descansa sobre el paño no hay bisagra con el canto.
      loose: true,
      position: (m) => {
        const pt = m.pin
          ? vec(hinge + m.pin * 29, above ? h - 3 : 3, 0)
          : m.point;
        return origin.vadd(
          volumen.matrix(vec(pt.x - w / 2, pt.y - upper, pt.z), basis)
        );
      },
    };
  }
  new MutationObserver(() => {
    if (!panel.hidden) {
      openAt = performance.now();
      visualDirty = true;
    } else {
      reset();
      visualDirty = true;
    }
  }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  function reset() {
    layout = null;
    panel.removeAttribute('data-tallado');
    panel.style.removeProperty('transform');
    panel.style.removeProperty('transform-origin');
  }
  return { build, frame, reset };
})();
