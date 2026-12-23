// El puesto del director. Los cuatro marcapáginas coinciden con las hojas
// del cuaderno original. La cubierta abre la última hoja consultada.
const cuadernoDelPatio = (() => {
  const tabs = ['bestiario', 'escena', 'ronda', 'mesa'];
  const words = ['Bestiario', 'Mapa', 'Fichas', 'Partida'];
  const ribbons = ['#58644a', '#425654', '#8d3926', '#725538'];
  const W = 2,
    H = 2.64;
  const { matrix, spin, plane, box, border, panel, hardware, tube, orb } =
    volumen;

  function stamp(g) {
    const w = 800,
      h = 1056;
    // Piel de cordobán. El grano se ilumina además en el sombreado 3D.
    g.fillStyle = '#542622';
    g.fillRect(0, 0, w, h);
    const hide = g.createRadialGradient(284, 211, 38, 427, 404, 720);
    hide.addColorStop(0, '#823e31');
    hide.addColorStop(0.55, '#5b2723');
    hide.addColorStop(1, '#371512');
    g.fillStyle = hide;
    g.fillRect(0, 0, w, h);
    let seed = 253;
    const random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 7600; i++) {
      const x = random() * w,
        y = random() * h,
        s = random() * 10;
      g.fillStyle = i % 2 ? '#180d0b0c' : '#fdae5509';
      g.beginPath();
      g.ellipse(x, y, s * 0.49, s, random() * Math.PI, 0, tau);
      g.fill();
    }
    const tooling = g.createLinearGradient(0, 0, w, h);
    [
      [0, '#a16a38'],
      [0.24, '#edc576'],
      [0.52, '#ba8144'],
      [0.71, '#e3b56d'],
      [1, '#966235'],
    ].forEach(([a, b]) => tooling.addColorStop(a, b));
    function rule(x, y, width, height, cut, size, tint) {
      chamfer(g, x, y, width, height, cut);
      g.strokeStyle = tint;
      g.lineWidth = size;
      g.stroke();
    }
    rule(16, 16, w - 32, h - 32, 21, 6, '#2d110e');
    rule(18, 19, w - 36, h - 38, 19, 2, '#ac6742');
    g.setLineDash([6.5, 4.2]);
    rule(30, 30, w - 60, h - 60, 18, 2.4, '#c38454a0');
    g.setLineDash([]);
    for (const [d, b, c] of [
      [0, 12, '#2b100d'],
      [0, 6, tooling],
      [14, 2.5, tooling],
      [29, 2, '#b97542'],
    ]) {
      rule(
        104 + d,
        56 + d,
        w - 160 - 2 * d,
        h - 112 - 2 * d,
        48 - d * 0.65,
        b,
        c
      );
    }
    const spine = g.createLinearGradient(0, 0, 94, 0);
    [
      [0, '#261315'],
      [0.18, '#64382a'],
      [0.42, '#85452e'],
      [0.66, '#53241b'],
      [0.8, '#2e100c'],
      [0.93, '#9b5531'],
      [1, '#532016'],
    ].forEach(([a, b]) => spine.addColorStop(a, b));
    g.fillStyle = spine;
    g.fillRect(0, 0, 94, h);
    g.strokeStyle = tooling;
    g.lineWidth = 2;
    g.strokeRect(48, 26, 10, h - 52);
    g.save();
    g.translate(425, 451);
    const circle = (r, l, c) => {
      g.beginPath();
      g.arc(0, 0, r, 0, tau);
      g.strokeStyle = c;
      g.lineWidth = l;
      g.stroke();
    };
    function star(x, y, r) {
      g.save();
      g.translate(x, y);
      const points = [
        [0, -r],
        [0.18 * r, -0.23 * r],
        [0.84 * r, 0],
        [0.18 * r, 0.23 * r],
        [0, r],
        [-0.18 * r, 0.23 * r],
        [-0.84 * r, 0],
        [-0.18 * r, -0.23 * r],
      ];
      g.beginPath();
      for (const [a, b] of points) g.lineTo(a, b);
      g.closePath();
      g.fillStyle = r > 38 ? '#e4be78' : tooling;
      g.fill();
      g.restore();
    }
    // Dos arcos de sextante y sus divisiones en torno al eclipse.
    circle(222, 14, '#32130f');
    circle(224, 4, tooling);
    circle(217, 2, tooling);
    circle(189, 2.6, tooling);
    circle(182, 1.3, tooling);
    g.save();
    for (let i = 0; i < 96; i++) {
      if (i % 12 === 0) star(0, -203, 12);
      else {
        g.fillStyle = tooling;
        g.fillRect(-1.3, -213, 2.6, i % 4 === 0 ? 17 : 8);
      }
      g.rotate(tau / 96);
    }
    g.restore();
    for (const a of [-1, 1]) {
      g.save();
      g.scale(a, 1);
      const shape = new Path2D(
        'M 24 -231 Q 132 -251 196 -302 Q 197 -257 257 -235 Q 220 -201 229 -108 C 213 -167 187 -198 136 -224'
      );
      g.strokeStyle = tooling;
      g.lineWidth = 3.4;
      g.stroke(shape);
      star(207, -246, 21);
      const tail = new Path2D(
        'M 98 210 Q 152 184 226 196 Q 185 157 223 73 Q 177 177 98 210'
      );
      g.lineWidth = 2.8;
      g.stroke(tail);
      g.restore();
    }
    star(0, -283, 39);
    star(0, -339, 7);
    star(0, 249, 15);
    g.beginPath();
    g.arc(0, 0, 173, 0, tau);
    g.fillStyle = '#231417';
    g.fill();
    const night = g.createLinearGradient(0, -151, 0, 155);
    night.addColorStop(0, '#121718');
    night.addColorStop(1, '#234044');
    g.fillStyle = night;
    g.fill();
    circle(173, 6, '#281311');
    circle(169, 2, '#d7ad64');
    g.save();
    g.rotate(-0.27);
    const moon = new Path2D(
      'M -129 -60 A 144 144 0 0 0 133 52 C 51 129 -116 66 -129 -60 Z'
    );
    const silver = g.createLinearGradient(0, -84, -13, 149);
    silver.addColorStop(0, '#faf0ce');
    silver.addColorStop(0.51, '#c4cdbe');
    silver.addColorStop(0.8, '#91b3a9');
    silver.addColorStop(1, '#ecdbab');
    g.fillStyle = silver;
    g.fill(moon);
    g.strokeStyle = '#f9e9bd';
    g.lineWidth = 2.5;
    g.stroke(moon);
    g.restore();
    star(7, -24, 67);
    star(-61, -76, 15);
    star(86, -63, 12);
    star(67, 7, 9);
    star(-102, -19, 7);
    g.restore();
    // Título corto para leerlo desde el otro lado de la mesa.
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.font = '650 111px "Cinzel de clase",Georgia,serif';
    g.fillStyle = '#1b0908';
    g.fillText('Máster', 425, 805, 498);
    g.fillStyle = '#f1d194';
    g.fillText('Máster', 425, 801, 498);
    for (const a of [-1, 1]) {
      g.save();
      g.translate(425, 905);
      g.scale(a, 1);
      g.strokeStyle = tooling;
      g.lineWidth = 4;
      g.stroke(
        new Path2D('M 12 0 H 112 Q 190 0 211 -28 M 23 10 H 104 Q 136 10 151 25')
      );
      g.restore();
    }
    star(425, 905, 17);
  }

  const spine = $('md-spine');
  const strips = tabs.map((id, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cinta-libro';
    b.dataset.masterUi = '';
    b.hidden = true;
    b.title = words[i];
    b.setAttribute('aria-label', 'Abrir el cuaderno por ' + words[i]);
    b.setAttribute('aria-controls', 'md-book');
    b.addEventListener('click', (e) => masterKit.open(id, e.detail === 0));
    b.addEventListener('mouseenter', () => (visualDirty = true));
    b.addEventListener('mouseleave', () => (visualDirty = true));
    b.addEventListener('focus', () => (visualDirty = true));
    b.addEventListener('blur', () => (visualDirty = true));
    $('scene').append(b);
    return b;
  });
  let contacts = [],
    center = null;
  // El lomo nativo conserva su foco y su gesto de abrir el libro. Su blanco
  // adopta la perspectiva de la cubierta mientras cabe completa en el puesto.
  function reset() {
    center = null;
    for (const node of strips) if (!node.hidden) node.hidden = true;
    if (spine.hasAttribute('data-tapa')) {
      spine.removeAttribute('data-tapa');
      spine.style.removeProperty('--canto');
      spine.style.removeProperty('--alto');
      spine.style.removeProperty('--ancho');
      spine.title = 'Tira del lomo para abrir el cuaderno del máster';
    }
  }
  function place(project) {
    if (
      globalThis.sitiosDeMesa?.libroAsoma() ||
      camaraLibre.activa ||
      !contacts.length ||
      !camaraLibre.volumen ||
      !direccion.esMaster
    )
      return reset();
    const canvasRect = canvas.getBoundingClientRect();
    for (const [i, touch] of contacts.entries()) {
      const { at, x, y, z, w, h } = touch;
      const a = project(at(x, y, z)),
        b = project(at(x + w, y, z)),
        d = project(at(x, y + h, z));
      const width = distance(a, b),
        height = distance(a, d);
      if (i === 0) {
        const c = project(at(W * 0.5, H * 0.5, 0.252));
        if (
          c.x - width * 0.56 < 5 ||
          c.y - height * 0.55 < 43 ||
          c.y + height * 0.8 > view.height - 18 ||
          width < 139 ||
          width > view.w * 0.49 ||
          c.x + width * 0.58 > view.w
        )
          return reset();
        center = c;
        spine.title = 'Abrir el cuaderno del máster (L)';
      }
      const node = i ? strips[i - 1] : spine;
      if (i) node.hidden = false;
      else node.dataset.tapa = '';
      const matrix = [
        (b.x - a.x) / width,
        (b.y - a.y) / width,
        (d.x - a.x) / height,
        (d.y - a.y) / height,
        a.x + canvasRect.x,
        a.y + canvasRect.y,
      ];
      node.style.setProperty('--canto', 'matrix(' + matrix.join(',') + ')');
      node.style.setProperty('--ancho', width + 'px');
      node.style.setProperty('--alto', height + 'px');
    }
  }
  function position(r, parts) {
    // En el móvil el libro asoma por la esquina de abajo, siempre a mano.
    const asoma = globalThis.sitiosDeMesa?.libroAsoma();
    if (asoma) return asoma;
    const carta = !camaraLibre.activa && brujulaDeMesa.encuadre();
    const edge = view.left - view.tile * tallerNogal.rim;
    const start = carta ? -carta.offset.x / carta.scale : 0;
    const room = edge - start;
    const extent = Math.min(
      (room - 48) / 2.3,
      Math.max(105, view.tile * 1.04),
      (view.height - 156) / 3.2,
      view.tile * 2.52
    );
    if (
      view.w > 900 &&
      view.height > 535 &&
      extent >= (matchMedia('(pointer:coarse)').matches ? 119 : 75)
    ) {
      const scale = extent / view.tile;
      const x = (start + room * 0.5 - view.left) / view.tile;
      const y = Math.max(
        view.rows * 0.47,
        (54 - view.top) / view.tile / view.q + 1.66 * scale
      );
      const occupied = parts.some(
        (a) =>
          a &&
          a.x + a.w > x - 1.11 * scale &&
          a.x < x + 1.11 * scale &&
          a.y + a.h > y - 1.45 * scale &&
          a.y < y + 1.77 * scale
      );
      if (!occupied && y + scale * 1.76 < r.y + r.h - 0.18)
        return { x, y, scale, angle: -0.082 };
    }
    if (!camaraLibre.activa) return null;
    const l = -r.x - 0.84,
      top = -r.y - 0.95;
    const k = clamp(Math.max(view.rows, view.cols) * 0.12, 1.08, 1.92);
    const side = Math.min(k, l / (W + 0.23));
    const head = Math.min(k, top / (H + 0.46));
    const layouts = [
      [r.x * 0.5, view.rows * 0.5, side, -0.064],
      [view.cols * 0.5, r.y * 0.5, head, 0.028],
      [r.x * 0.5, view.rows * 0.22, side, -0.064],
      [r.x * 0.5, view.rows * 0.78, side, -0.064],
    ];
    for (const [x, y, scale, angle] of layouts) {
      if (scale < 0.42) continue;
      const w = 1.11 * scale,
        h = 1.57 * scale;
      if (
        parts.some(
          (a) =>
            a &&
            a.x + a.w > x - w &&
            a.x < x + w &&
            a.y + a.h > y - h &&
            a.y < y + h
        )
      )
        continue;
      return { x, y, scale, angle };
    }
  }

  function build(t, shape, hit) {
    contacts = [];
    if (!direccion.esMaster || globalThis.cartasDelMaster) return;
    const layout = position(shape.tapa, [
      shape.estuche,
      shape.ficha,
      shape.cajon,
    ]);
    if (!layout) return;
    const { x, y, scale, angle } = layout;
    shape.libro = {
      x: x - 1.11 * scale,
      y: y - 1.45 * scale,
      w: 2.22 * scale,
      h: (globalThis.sitiosDeMesa ? 3.5 : 3.14) * scale,
    };
    const basis = spin(angle, scale),
      orientation = spin(angle);
    const origin = vec(x, y, shape.tapa.z + 0.002);
    const at = (u, v, z) =>
      origin.vadd(matrix(vec(u - W * 0.5, v - H * 0.5, z), basis));
    contacts.push({ at, x: 0, y: 0, z: 0.252, w: W, h: H });
    const cover = t.surface(
      'libro-piel',
      document.fonts.status,
      800,
      1056,
      stamp,
      1
    );
    const matter = t.surface(
      'libro-hojas',
      1,
      72,
      72,
      (g) => {
        const c = g.createLinearGradient(0, 0, 72, 72);
        c.addColorStop(0, '#be9c72');
        c.addColorStop(0.7, '#e1c699');
        c.addColorStop(1, '#ac825b');
        g.fillStyle = c;
        g.fillRect(0, 0, 72, 72);
      },
      1
    );
    const leather = t.surface(
      'lomo',
      1,
      48,
      48,
      (g) => {
        g.fillStyle = '#552921';
        g.fillRect(0, 0, 48, 48);
      },
      1
    );
    const hitbox = (type, key, u, v, z, w, h, d) =>
      hit({
        type,
        key,
        matrix: orientation,
        point: at(u, v, z),
        dim: [w * scale, h * scale, d * scale],
      });
    for (const z of [0.052, 0.252]) {
      panel(t, 'libro-cubierta', { w: W, h: H }, cover, {
        point: at(0, 0, z),
        basis,
        depth: 0.052,
        cut: 0.061,
        bevel: 0.018,
        kind: 37,
        sideTex: leather,
        sideKind: 37,
      });
    }
    const leaves = box(W - 0.117, H - 0.119, 0.014);
    panel(t, 'papel-libro', { w: W - 0.117, h: H - 0.119 }, matter, {
      point: at(0.058, 0.059, 0.2),
      basis,
      depth: 0.148,
      path: leaves,
      bevel: 0.006,
      kind: 8,
      sideTex: matter,
      sideKind: 38,
    });
    const ridge = t.mesh('lomo', (poly) => {
      const spine = (v) => vec(0.058, v, 0.126);
      tube(poly, [spine(0.024), spine(H - 0.024)], 0.126, 37, 32);
      for (const y of [0.024, H - 0.024]) {
        const outline = Array.from({ length: 32 }, (_, i) =>
          vec(
            0.058 + 0.126 * Math.sin((tau * i) / 32),
            y,
            0.126 + 0.126 * Math.cos((tau * i) / 32)
          )
        );
        poly(outline, vec(0, y === 0.024 ? -1 : 1, 0), null, 37);
      }
    });
    t.add(ridge, leather, at(0, 0, 0), basis);
    hardware(
      t,
      'libro',
      at(0, 0, 0),
      (poly) => {
        // Doble filete de metal alrededor del sello y estrella de ocho facetas.
        for (const rad of [173, 223]) {
          const rim = Array.from({ length: 97 }, (_, i) =>
            vec(
              (425 + rad * Math.cos((i * tau) / 96)) / 400,
              (451 + rad * Math.sin((i * tau) / 96)) / 400,
              0.253
            )
          );
          tube(poly, rim, rad === 173 ? 0.0078 : 0.0054, 19, 8);
        }
        const crown = vec(432 / 400, 427 / 400, 0.29);
        const star = [
          [0, -67],
          [12, -15],
          [56, 0],
          [12, 15],
          [0, 67],
          [-12, 15],
          [-56, 0],
          [-12, -15],
        ].map(([a, b]) => vec((432 + a) / 400, (427 + b) / 400, 0.252));
        for (const [j, p] of star.entries()) {
          const end = star[(j + 1) % 8];
          poly(
            [crown, p, end],
            unit(p.vsub(crown).cross(end.vsub(crown))),
            null,
            19
          );
        }
        // Nervios de cosido, cantoneras y remaches. Todos descansan sobre la piel.
        for (const y of [0.251, 0.671, H - 0.671, H - 0.251]) {
          const band = [];
          for (let i = 0; i <= 18; i++) {
            const a = (Math.PI * i) / 18;
            band.push(
              vec(0.059 - 0.129 * Math.sin(a), y, 0.126 + 0.129 * Math.cos(a))
            );
          }
          tube(poly, band, 0.021, 19, 10);
          tube(poly, [vec(0.05, y, 0.254), vec(0.192, y, 0.254)], 0.018, 19, 8);
        }
        for (const v of [0, H]) {
          const sign = v ? -1 : 1;
          const path = [
            [0.27, 0.039],
            [0.092, 0.039],
            [0.039, 0.094],
            [0.039, 0.27],
            [0.082, 0.226],
            [0.105, 0.157],
            [0.157, 0.105],
            [0.226, 0.082],
          ].map(([a, b]) => ({ x: W - a, y: v + sign * b }));
          plane(poly, [path], 0.268, () => ({ x: 0, y: 0 }), 19);
          border(
            poly,
            path,
            [
              [0, 0.268],
              [0.006, 0.257],
              [0.006, 0.248],
            ],
            19
          );
          orb(poly, vec(W - 0.092, v + sign * 0.092, 0.271), 0.022, 4, 0.58);
        }
        // Broche de latón moldeado en el corte delantero.
        const hinge = box(0.179, 0.172, 0.028, 1.8, H / 2 - 0.086);
        plane(poly, [hinge], 0.276, () => ({ x: 0, y: 0 }), 19);
        border(
          poly,
          hinge,
          [
            [0, 0.276],
            [0.007, 0.267],
            [0.007, 0.25],
          ],
          19
        );
        for (const y of [H * 0.5 - 0.047, H * 0.5 + 0.047])
          tube(
            poly,
            [
              vec(1.95, y, 0.274),
              vec(2.011, y, 0.248),
              vec(2.011, y, 0.038),
              vec(1.95, y, 0.02),
            ],
            0.018,
            4,
            8
          );
        orb(poly, vec(1.867, H * 0.5, 0.282), 0.045, 4, 0.64);
      },
      { basis }
    );
    hitbox('libro', 'master', W / 2, H / 2, 0.132, W, H, 0.264);
    const bordadas = !!globalThis.sitiosDeMesa;
    for (const [i, name] of tabs.entries()) {
      if (bordadas && name === 'mesa') continue;
      const x = bordadas ? 0.33 + 0.43 * i : 0.282 + 0.373 * i,
        w = bordadas ? 0.315 : 0.244,
        h = bordadas ? [0.86, 0.66, 0.75][i] : 0.32 + 0.026 * (i % 2);
      const image = t.surface(
        (bordadas ? 'seda-' : 'marca-') + name,
        document.fonts.status,
        bordadas ? 126 : 112,
        bordadas ? Math.round(400 * h) : 150,
        (g) => {
          if (bordadas) {
            globalThis.sitiosDeMesa.bordar(g, words[i], ribbons[i], 126, Math.round(400 * h));
            return;
          }
          g.fillStyle = ribbons[i];
          g.fillRect(0, 0, 112, 150);
          g.fillStyle = '#f0d093';
          g.font = '600 43px "Cinzel de clase",Georgia,serif';
          g.textAlign = 'center';
          g.fillText(['I', 'II', 'III', 'IV'][i], 56, 99, 97);
          for (const x of [6, 105]) g.fillRect(x, 0, 2, 146);
        },
        1
      );
      // La cinta cae desde el corte del papel hasta apoyarse en la madera.
      const cloth = t.mesh('cinta/' + [h, w], (poly) => {
        function vertex(u, j) {
          const v = (j / 16) * (h - (u === 0.5 ? (bordadas ? 0.085 : 0.046) : 0));
          const f = clamp((v - 0.072) / (Math.min(h, 0.34) - 0.095), 0, 1);
          const z = 0.113 - 0.103 * ease(f);
          return {
            p: vec(w * u, v, z),
            n: unit(vec(0, (6 * f * (1 - f) * 0.103) / (Math.min(h, 0.34) - 0.095), 1)),
            uv: { x: u, y: v / h },
          };
        }
        for (let j = 0; j < 16; j++)
          for (const u of [0, 0.5]) {
            const quad = [
              vertex(u, j),
              vertex(u + 0.5, j),
              vertex(u + 0.5, j + 1),
              vertex(u, j + 1),
            ];
            poly(
              quad.map((a) => a.p),
              quad.map((a) => a.n),
              quad.map((a) => a.uv),
              8
            );
          }
      });
      const active =
        !camaraLibre.activa && strips[i].matches(':focus-visible,:hover');
      const advance = active && !reduced.matches ? 0.047 : 0;
      t.add(cloth, image, at(x, H - 0.079 + advance, 0), basis);
      contacts.push({
        at,
        x: x - 0.062,
        y: H - 0.031,
        z: 0.086,
        w: w + 0.124,
        h: h + 0.19,
      });
      hitbox(
        'cinta',
        name,
        x + w * 0.5,
        H + (h - 0.087) * 0.5,
        0.057,
        w,
        h - 0.075,
        0.112
      );
    }
  }
  function title(id) {
    return words[tabs.indexOf(id)] || 'Libro del máster';
  }
  return {
    build,
    title,
    place,
    reset,
    get centro() {
      return center;
    },
  };
})();
