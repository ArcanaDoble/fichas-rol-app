// El modelo usa exactamente las posiciones que el simulador tiene en este
// puesto. No se piden datos ocultos ni se envía la cámara a otros jugadores.
function tallarHallazgo(t, kind, point, axis, options) {
  if (!lootTexels || !lootMeshes[kind]) return false;
  const coin = t.mesh('hallazgo/' + kind, (poly) => {
    const { vertices, triangles } = lootMeshes[kind];
    const width = lootTexels.width,
      height = lootTexels.height,
      side = width / 4;
    for (const [a, b, c, mat] of triangles) {
      const group = [vertices[a], vertices[b], vertices[c]];
      const u = (mat % 4) * side,
        v = Math.floor(mat / 4) * side;
      const uv = group.map((p) => ({
        x: (u + 1 + p.u * (side - 2)) / width,
        y: (v + 1 + p.v * (side - 2)) / height,
      }));
      poly(
        group.map((p) => p.p),
        group.map((p) => p.n),
        uv,
        20 + mat
      );
    }
  });
  t.add(
    coin,
    t.skin(lootTexels, () => lootTexels),
    point,
    axis,
    options
  );
  return true;
}

function crearEscenaPatio(film) {
  const t = crearTallerDeRelieve(film, true);
  if (!t) return null;
  const {
    pos,
    rect,
    mesa,
    basis,
    matrix,
    spin,
    box,
    local,
    ringPath,
    plane,
    border,
    panel,
    hardware,
    tube,
    orb,
  } = volumen;
  const hits = [];
  let shape = null,
    stamp = '',
    level = 0,
    rail = null;
  // El Patio expresa la cota de los apoyos con respecto a la imprenta. La
  // cubeta de Gastados es más profunda que el carril. El pedestal añade la
  // holgura por debajo del conjunto sin desplazar sus contactos de pantalla.
  const pedestal = masterPrototype
    ? Math.max(0, spentTray.depth + 0.025 - 0.11)
    : 0;
  const desk = tallerNogal.base;
  function seat(p) {
    const r = tallerNogal.rim;
    const d = Math.max(
      0,
      -p.x - r,
      -p.y - r,
      p.x - view.cols - r,
      p.y - view.rows - r
    );
    const level = desk * ease(clamp(d / 0.2, 0, 1));
    if (!shape?.ficha) return level;
    // Mientras el objeto sale del alvéolo, su origen de cotas sigue siendo
    // el mueble. Cambiar al plano de la mesa al pasar a "suelto" lo ocultaba
    // bajo el fondo durante los primeros fotogramas de la extracción.
    const outside = (b) =>
      Math.max(0, b.x - p.x, b.y - p.y, p.x - b.x - b.w, p.y - b.y - b.h);
    const margin = Math.min(
      outside(shape.ficha),
      shape.cajon ? outside(shape.cajon) : Infinity
    );
    return mix(pedestal + desk, level, ease(clamp(margin / 0.37, 0, 1)));
  }
  const raised = (p) => ({
    ...p,
    y: p.y + (level * view.lift) / view.q,
    z: p.z + level,
  });
  const register = t.add;
  // La ficha se monta sobre su propio pedestal. Un dado que ha salido de
  // ella usa la cota de la losa, aunque se dibuje junto con su reserva.
  t.enLosas = (draw) => {
    const previous = level;
    level = 0;
    try {
      return draw();
    } finally {
      level = previous;
    }
  };
  t.add = (model, tex, point, m, opt) => {
    const where = raised(point);
    register(model, tex, where, m, {
      ...opt,
      point: where,
      clip: rail || opt?.clip,
    });
  };
  // La guía se prolonga por debajo del paño. Al cruzar la boca se retiran
  // a la vez el fondo, las cartas, sus dados y su sombra, también de perfil.
  function withDrawer(draw) {
    const r = raised(rect(frameRect(weaponMat), frameSurfaceHeight()));
    rail =
      drawer.dataset.axis === 'up'
        ? [-1000, 1000, -1000, r.y + 0.002]
        : drawer.dataset.axis === 'left'
          ? [-1000, r.x + 0.002]
          : [r.x + r.w - 0.002, 1000];
    try {
      t.sobreDecorado(draw, { axis: drawer.dataset.axis, lip: r });
    } finally {
      rail = null;
    }
  }
  function hit(zone) {
    if (zone.r) zone.r = raised(zone.r);
    if (zone.point) zone.point = raised(zone.point);
    if (rail) zone.clip = rail;
    hits.push(zone);
  }
  function context(g, paint) {
    const original = ctx;
    try {
      ctx = g;
      paint();
    } finally {
      ctx = original;
    }
  }
  function furnitureBounds() {
    const luna = globalThis.lunaDeDados?.activa && globalThis.lunaDeDados.reserva();
    const parts = [
      ...(luna ? [luna] : globalThis.lunaDeDados?.activa ? [] : [rect(bancoDados.box(), bancoDados.height())]),
      { x: -0.32, y: -0.54, w: view.cols + 0.64, h: view.rows + 0.92 },
    ];
    if (frameLayout && document.body.dataset.mostrador !== 'libre') {
      const r = frameRect(weaponMat);
      parts.push(
        rect({ ...r, h: r.h + frameLayout.apron }, frameSurfaceHeight())
      );
      parts.push(rect(frameRect(drawer), seatSurfaceHeight(drawerLeaf)));
    }
    const minX = Math.min(...parts.map((p) => p.x)),
      minY = Math.min(...parts.map((p) => p.y));
    const maxX = Math.max(...parts.map((p) => p.x + p.w)),
      maxY = Math.max(...parts.map((p) => p.y + p.h));
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY, z: 0 };
  }
  function tableLimits(paper) {
    const b = bancoDados.workspace();
    const a = pos(b.left, b.top),
      d = pos(b.right, b.bottom);
    // El pliego deja a la vista más nogal en pantallas pequeñas. La
    // extensión sólo afecta al mueble local y se retira al cerrar la carta.
    if (paper) {
      const tl = pos(
        -paper.offset.x / paper.scale,
        -paper.offset.y / paper.scale
      );
      const br = pos(
        (view.w - paper.offset.x) / paper.scale,
        (view.height - paper.offset.y) / paper.scale
      );
      a.x = Math.min(a.x, tl.x - 0.6);
      a.y = Math.min(a.y, tl.y - 0.6);
      d.x = Math.max(d.x, br.x + 0.6);
      d.y = Math.max(d.y, br.y + 0.6);
    }
    const k = clamp(Math.max(view.cols, view.rows) * 0.04, 0.24, 0.8);
    return {
      x: a.x - k,
      y: a.y - k,
      w: d.x - a.x + 2 * k,
      h: d.y - a.y + 2 * k,
      z: desk,
    };
  }
  // Una tapa continua de nogal con rebajo para el tablero. Los listones,
  // el junquillo dorado y el contracanto siguen el perímetro real de la tapa.
  function table() {
    const r = shape.tapa,
      { w, h } = r;
    const { cols, rows } = view;
    const { rim, cut } = tallerNogal;
    const f = clamp(Math.min(w, h) / 11, 0.67, 1.42);
    const c = 0.58 * f;
    const well = box(
      cols + 2 * rim,
      rows + 2 * rim,
      cut,
      -r.x - rim,
      -r.y - rim
    );
    const top = t.surface(
      'nogal',
      stamp,
      w * 144,
      h * 144,
      (g) => {
        const W = w * 144,
          H = h * 144;
        const scale = Math.max(W / deskWalnut.width, H / deskWalnut.height);
        const tw = deskWalnut.width * scale,
          th = deskWalnut.height * scale;
        g.drawImage(deskWalnut, (W - tw) / 2, (H - th) / 2, tw, th);
        const shade = g.createRadialGradient(
          W * 0.35,
          H * 0.38,
          0,
          W * 0.51,
          H * 0.49,
          Math.hypot(W, H) * 0.54
        );
        shade.addColorStop(0, '#ffb96413');
        shade.addColorStop(0.64, '#21160f17');
        shade.addColorStop(1, '#140c0a55');
        g.fillStyle = shade;
        g.fillRect(0, 0, W, H);
        // Filete de arce y hebra de ébano rematados a inglete.
        for (const [d, l, color] of [
          [0.101, 0.031, '#150c08'],
          [0.122, 0.016, '#b67e4d'],
          [0.15, 0.011, '#1b1009'],
          [0.204, 0.032, '#20140c'],
          [0.205, 0.012, '#daa265'],
          [0.24, 0.006, '#8a633e'],
        ]) {
          const v = 144 * d * f;
          chamfer(g, v, v, W - 2 * v, H - 2 * v, 144 * c - 0.6 * v);
          g.strokeStyle = color;
          g.lineWidth = l * f * 144;
          g.stroke();
        }
        for (const x of [0, W])
          for (const y of [0, H]) {
            g.save();
            g.translate(x, y);
            g.scale(x ? -1 : 1, y ? -1 : 1);
            tallerNogal.rosette(g, c * 144, c * 144, f * 24);
            g.restore();
          }
      },
      1.25
    );
    panel(t, 'mesa', r, top, {
      path: box(w, h, c),
      kind: 14,
      bevel: 0,
      depth: 0.67 * f,
      holes: [{ path: well, depth: 0.122, noFloor: true }],
      profile: [
        [0, 0],
        [0.023, -0.01],
        [0.057, -0.039],
        [0.071, -0.081],
        [0.071, -0.129],
        [0.063, -0.15],
        [0.043, -0.164],
        [0.044, -0.19],
        [0.012, -0.219],
        [0.012, -0.254],
        [0.037, -0.272],
        [0.033, -0.31],
        [0.033, -0.49],
        [0.054, -0.51],
        [0.065, -0.542],
        [0.061, -0.599],
        [0.035, -0.65],
        [0.008, -0.67],
      ].map(([x, z]) => [x * f, z * f]),
    });
    // El pliego y el estuche pueden desplazar el borde aun con el mismo
    // número de casillas. La moldura debe tener la misma talla que la tapa.
    const edge = t.mesh('listones/' + [w, h, c, f].join('/'), (poly) => {
      const outline = box(w, h, c);
      for (const [x, z, r] of [
        [0.044, -0.182, 0.016],
        [0.034, -0.315, 0.009],
        [0.034, -0.475, 0.006],
        [0.065, -0.559, 0.012],
      ]) {
        border(
          poly,
          outline,
          [
            [x * f, (z + r) * f],
            [(x + r) * f, z * f],
            [x * f, (z - r) * f],
          ],
          19
        );
      }
    });
    t.add(edge, top, vec(r.x, r.y, r.z), undefined, { brass: true });
    // La sala se centra en el mueble incluso cuando el puesto se extiende
    // hacia un lado. Desvanecer el tejido antes del final de la proyección.
    const base = box(512, 512, 0, -256, -256);
    const floor = t.mesh('sala', (poly) =>
      plane(
        poly,
        [base],
        0,
        (p) => ({ x: (p.x + 256) / 512, y: (p.y + 256) / 512 }),
        15
      )
    );
    t.add(
      floor,
      t.skin(deskWalnut, () => deskWalnut),
      vec(r.x + w * 0.5, r.y + h * 0.5, desk - 0.67 * f - 0.033),
      undefined,
      { noShadow: true }
    );
  }
  function clasps(cols, rows, rim, z) {
    const texture = t.surface(
      'cantoneras',
      'hoja',
      640,
      640,
      (g) => {
        tallerNogal.escutcheon(
          g,
          250,
          250,
          250 / tallerNogal.widthFor(6, 4),
          0,
          true
        );
      },
      1
    );
    const clasp = t.mesh('cantonera', (poly) => {
      const path = tallerNogal.clasp;
      const top = volumen.offset(path, -0.022);
      const uv = (v) => ({
        x: ((v.x + 1) * 250) / 640,
        y: ((v.y + 1) * 250) / 640,
      });
      plane(poly, [top], 0.054, uv, 45);
      border(
        poly,
        top,
        [
          [0, 0.054],
          [0.02, 0.045, 19],
          [0.022, 0.03, 45],
          [0.022, 0.015, 4],
          [0.029, 0.006, 19],
          [0.029, -0.002, 4],
        ],
        19,
        false,
        uv
      );
      const outline = volumen.offset(path, -0.054);
      tube(
        poly,
        [...outline, outline[0]].map((p) => vec(p.x, p.y, 0.055)),
        0.013,
        19,
        7
      );
      const seat = (x, y, r, d, thick, kind = 19) => {
        const list = ringPath(x, y, r, poly.lean ? (r < 0.1 ? 12 : 24) : 56);
        tube(
          poly,
          [...list, list[0]].map((p) => vec(p.x, p.y, d)),
          thick,
          kind,
          8
        );
      };
      for (const [x, y] of [
        [1.106, -0.752],
        [-0.752, 1.106],
      ]) {
        seat(x, y, 0.089, 0.057, 0.015, 4);
        seat(x, y, 0.085, 0.065, 0.01);
        orb(poly, vec(x, y, 0.058), 0.067, 19, 0.53);
        tube(
          poly,
          [vec(x - 0.035, y + 0.024, 0.089), vec(x + 0.035, y - 0.024, 0.089)],
          0.007,
          4,
          6
        );
      }
      const x = -0.434,
        y = -0.434;
      seat(x, y, 0.288, 0.061, 0.023, 4);
      seat(x, y, 0.278, 0.068, 0.017);
      seat(x, y, 0.233, 0.066, 0.007);
      const radial = (a, r, h) =>
        vec(x + Math.cos(a) * r, y + Math.sin(a) * r, h);
      for (let j = 0; j < 40; j++) {
        const a = (tau * j) / 40;
        tube(
          poly,
          [radial(a, 0.239, 0.069), radial(a, 0.268, 0.07)],
          j % 5 ? 0.005 : 0.009,
          19,
          5
        );
      }
      orb(poly, vec(x, y, 0.052), 0.236, 40, 0.138);
      const apex = vec(x, y, 0.126);
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8;
        const tip = radial(a, j % 2 ? 0.125 : 0.212, 0.08);
        for (const [p, q] of [
          [radial(a - Math.PI / 8, 0.059, 0.093), tip],
          [tip, radial(a + Math.PI / 8, 0.059, 0.093)],
        ]) {
          const n = unit(p.vsub(apex).cross(q.vsub(apex)));
          poly([apex, p, q], n, null, j % 2 ? 5 : 19);
        }
      }
      orb(poly, apex, 0.029, 19, 0.61);
    });
    for (const [i, [x, y]] of [
      [0, 0],
      [cols, 0],
      [cols, rows],
      [0, rows],
    ].entries()) {
      t.add(clasp, texture, vec(x, y, z), spin((i * Math.PI) / 2, rim), {
        brass: true,
      });
    }
  }
  function classicFrame(cols, rows, rim, height) {
    const { cut } = tallerNogal;
    const w = cols + rim * 2,
      h = rows + rim * 2;
    const { skin: surround, printTop } = tallerNogal.veneer(
      t,
      cols,
      rows,
      rim,
      cut
    );
    const opening = box(cols, rows, 0, rim, rim);
    panel(t, 'bastidor', { x: -rim, y: -rim, w, h, z: height }, surround, {
      kind: 13,
      printTop,
      cut,
      depth: 0.168,
      bevel: 0.009,
      holes: [{ path: opening, depth: height + 0.05, noFloor: true }],
      profile: [
        [0, 0],
        [0.009, -0.007],
        [0.013, -0.024],
        [0.009, -0.036],
        [0.008, -0.049],
        [0.018, -0.058],
        [0.019, -0.084],
        [0.012, -0.094],
        [0.021, -0.11],
        [0.005, -0.168],
      ],
    });
    const bead = t.mesh('junquillo/' + cols + '/' + rows, (poly) => {
      // Tres molduras torneadas. Cada curva queda por debajo de la chapa
      // de la cantonera, que arranca en el mismo inglete.
      for (const [f, width, z, kind] of [
        [0.477, 0.009, 0.008, 19],
        [0.835, 0.0035, 0.0031, 19],
        [0.135, 0.0034, 0.0028, 19],
      ]) {
        const pad = (1 - f) * rim;
        const path = box(
          w - 2 * pad,
          h - 2 * pad,
          Math.max(0, cut - pad * 0.586),
          pad,
          pad
        );
        border(
          poly,
          path,
          [
            [-width, -0.0002],
            [-width * 0.76, z * 0.62],
            [-width * 0.29, z * 0.94],
            [width * 0.26, z],
            [width * 0.75, z * 0.73],
            [width, z * 0.2],
            [width, -0.0002],
          ],
          kind
        );
      }
      // Un único índice por junta. Las cuatro caras recogen la luz al orbitar.
      const index = (x, y) => {
        const r = rim * 0.107;
        const diamond = [
          vec(x - r, y, 0.003),
          vec(x, y - r, 0.003),
          vec(x + r, y, 0.003),
          vec(x, y + r, 0.003),
        ];
        const peak = vec(x, y, 0.014);
        for (let i = 0; i < 4; i++) {
          const a = diamond[i],
            b = diamond[(i + 1) % 4];
          poly([a, b, peak], unit(b.vsub(a).cross(peak.vsub(a))), null, 19);
        }
      };
      for (let i = 1; i < cols; i++)
        for (const y of [0.357 * rim, h - 0.357 * rim]) index(rim + i, y);
      for (let i = 1; i < rows; i++)
        for (const x of [0.357 * rim, w - 0.357 * rim]) index(x, rim + i);
      border(
        poly,
        box(w - 0.018, h - 0.018, cut - 0.005, 0.009, 0.009),
        [
          [0.018, -0.033],
          [0.022, -0.039],
          [0.022, -0.046],
          [0.016, -0.05],
        ],
        19
      );
      border(
        poly,
        box(w - 0.018, h - 0.018, cut - 0.005, 0.009, 0.009),
        [
          [0.024, -0.086],
          [0.029, -0.089],
          [0.027, -0.096],
          [0.022, -0.099],
        ],
        19
      );
      border(
        poly,
        opening,
        [
          [0, -0.002],
          [0, -0.025],
          [0, -height - 0.048],
        ],
        18,
        true
      );
    });
    t.add(bead, surround, vec(-rim, -rim, height), undefined, { brass: true });
    clasps(cols, rows, rim, height);
  }
  function board(items) {
    if (cunosDeMesa.bestiario) orfebreria.compararGrandes(items);
    const { cols, rows, tile: s, q } = view,
      { rim, height } = tallerNogal;
    const preview = reglaDeCanto.preview;
    const ill = cartografiaDirigida.ilustrado;
    const art = canteria?.material(t, ill, preview, cols * rows);
    const guia = canteria?.guia;
    const nx = guia?.cols || cols, ny = guia?.rows || rows;
    if (
      typeof bastidorDeTaller === 'undefined' ||
      !bastidorDeTaller.build(t, cols, rows, rim, height, nx, ny)
    ) classicFrame(cols, rows, rim, height);
    tallerNogal.graduations(t, nx, ny);
    // El cerquillo, los remaches y la cama oscura son piezas separadas del mármol.
    const inset = t.mesh('cama/' + cols + '/' + rows, (poly) => {
      plane(
        poly,
        [box(cols + 0.04, rows + 0.04, 0, -0.02, -0.02)],
        -0.138,
        (p) => ({ x: p.x / cols, y: p.y / rows }),
        18
      );
    });
    t.add(
      inset,
      t.skin(deskWalnut, () => deskWalnut),
      vec(0, 0, 0),
      undefined,
      { brass: true }
    );
    if (typeof escenografiaVelada !== 'undefined')
      escenografiaVelada.prepare(
        (miradaDeMesa.vista || direccion.estado)?.scene
      );
    const map = ill && cartografiaDirigida.papel;
    const stock = t.nativePaper(map?.imagen);
    const plano = preview && !guia;
    const layers = { tiles: !plano, carved: !!art };
    relieveDeZonas.prepare(plano, t, items);
    // Una estampa compartida por las cuatro esquinas y la rosa central.
    // La zona puede cubrir la rosa de una pieza sin romper el resto del dibujo.
    if (!ill && (!preview || guia))
      layers.stock = t.surface(
        'olivo',
        Math.min(cols, rows, 3),
        1536,
        768,
        (g) => {
          tallerNogal.inlay(g, 0, 0, 1024, 1, 1);
          tallerNogal.compassRose(g, 1152, 384, 448);
        },
        1
      );
    if (stock) {
      layers.stock = stock;
      layers.paperFrame = [
        columns / map.width,
        rows / map.height,
        view.portrait ? -1 : 1,
      ];
      layers.cartography = t.surface(
        'sobreimpresion',
        [cartografiaDirigida.version, view.portrait, cols, rows, preview].join(
          '/'
        ),
        cols * 245,
        rows * 245,
        (g) => {
          g.scale(245 / s, 245 / (s * q));
          g.translate(-view.left, -view.top);
          cartografiaDirigida.lamina(g, true);
        },
        1.28
      );
    }
    const surface = art ? t.skin(art, () => art) : t.surface(
      preview ? 'plano' : 'suelo',
      [
        floorView.stamp,
        ill,
        stock ? 'papel' : cartografiaDirigida.version,
      ].join('/'),
      cols * 245,
      rows * 245,
      (g) => {
        g.save();
        g.scale(245 / s, 245 / (s * q));
        if (preview) {
          // Cubrir las juntas anteriores con la plancha de dibujo antes de
          // imprimir la medida provisional. No cambia el encaje de la ilustración.
          g.fillStyle = '#455a50';
          g.fillRect(0, 0, s * cols, s * q * rows);
          g.save();
          g.globalAlpha = 0.72;
          g.drawImage(stone(2), 0, 0, s * cols, s * q * rows);
          g.restore();
          if (!ill) {
            g.save();
            g.scale(1, q);
            for (const [x, y, a, b] of [
              [0, 0, 1, 1],
              [cols * s, 0, -1, 1],
              [cols * s, rows * s, -1, -1],
              [0, rows * s, 1, -1],
            ]) {
              tallerNogal.inlay(g, x, y, s, a, b);
            }
            tallerNogal.compassRose(g, (cols * s) / 2, (rows * s) / 2, s);
            g.restore();
          }
        } else orfebreria.tilesOriginal(g, 0, 0, s);
        if (ill && !stock) {
          g.translate(-view.left, -view.top);
          cartografiaDirigida.lamina(g);
        }
        g.restore();
      },
      1.28
    );
    const uv = (p) => ({ x: p.x / cols, y: p.y / rows });
    const bevel = ill ? 0.008 : 0.017;
    // Tanto la piedra como la tinta conservan los mismos lotes al acercar
    // la cámara. En la prueba de medida sólo varía la retícula provisional.
    const recorrer = (lean, seccion, draw, ancho=cols, alto=rows) => {
      const max = Math.max(ancho, alto);
      const step = lean && ancho * alto >= 90 ? 4 : max;
      for (let y = 0; y < alto; y += step)
        for (let x = 0; x < ancho; x += step) {
          const w = Math.min(ancho - x, step),
            h = Math.min(alto - y, step);
          if (step < max)
            seccion({
              x: x + w * 0.5,
              y: y + h * 0.5,
              z: 0.06,
              w: w * 0.5 + 0.002,
              h: h * 0.5 + 0.002,
              d: 0.29,
            });
          for (let j = y; j < y + h; j++)
            for (let i = x; i < x + w; i++) draw(i,j);
        }
    };
    const slabs = (poly, draw) =>
      recorrer(poly.lean, poly.section, (i,j) => draw(
        box(1 - 2 * bevel, 1 - 2 * bevel, 0.016, i + bevel, j + bevel),
        i,
        j
      ));
    const marble = t.mesh(
      'losas/' + nx + '/' + ny + '/' + ill + '/' + preview +
        (art ? '/' + canteria.actual + '/' + view.portrait : '') +
        (guia ? '/' + cols + '/' + rows : ''),
      art ? canteria.lote(nx,ny,view.portrait,recorrer) : (poly) => {
        if (preview) {
          plane(poly, [box(cols, rows)], 0, uv, 8);
          return;
        }
        slabs(poly, (slab) => {
          plane(poly, [slab], 0, uv, ill ? 8 : 11);
          border(
            poly,
            slab,
            [
              [0, 0],
              [bevel * 0.76, -bevel * 0.84],
              [bevel * 0.76, -0.033],
              [bevel * 0.71, -0.038, 18],
              [bevel * 0.71, -0.108, 12],
            ],
            12,
            false,
            uv
          );
        });
      }
    );
    const paso = guia ? [guia.x, 0, 0, 0, guia.y, 0, 0, 0, 1] : undefined;
    t.add(marble, surface, vec(0, 0, 0), paso, layers);
    if (art && !preview)
      globalThis.centroDeMesa?.montar?.(t, surface, cols, rows, view.portrait);
    if (!plano)
      relieveDeZonas.build(
        t,
        ill
          ? stock
            ? layers
            : {
                stock: surface,
                paperFrame: [1, 1, 1],
                cartography: surface,
              }
          : null,
        paso
      );
    // Las marcas, zonas y gestos se imprimen sobre la misma cuadrícula. La
    // lámina se conserva intacta durante los desplazamientos de peanas.
    const targets = miradaDeMesa.vista
      ? []
      : peanasDirigidas.destinos().concat(globalThis.velasDeMesa?.destinos() ?? []);
    relieveLosas.begin(items, targets, preview);
    const scene = miradaDeMesa.vista || direccion.estado;
    const now = performance.now();
    const fresh =
      direccion.impresionActiva() ||
      cartografiaDirigida.editando?.() ||
      marcasMesa.frameDue(now);
    if (!preview && ((!miradaDeMesa.vista && fresh) || relieveDeZonas.ink)) {
      const update = fresh ? now : relieveDeZonas.ink;
      const tape = t.surface(
        'marcas',
        [
          scene?.revision,
          miradaDeMesa.vista?.seat,
          floorView.stamp,
          update,
        ].join('/'),
        cols * s,
        rows * s,
        (g) => {
          g.scale(1, 1 / q);
          g.translate(-view.left, -view.top);
          context(g, () => {
            if (miradaDeMesa.vista)
              relieveDeZonas.print(g, cartografiaDirigida.coordinates);
            else direccion.dibujarSuelo();
          });
        },
        2.3
      );
      const over = t.mesh('marcas/' + cols + '/' + rows + '/' + ill, (poly) =>
        slabs(poly, (slab) => plane(poly, [slab], 0.001, uv, 16))
      );
      t.add(over, tape, vec(0, 0, 0), undefined, {
        noShadow: true,
        tiles: true,
      });
    }
    // Las losas de piedra no llevan impresa la niebla. Sin esta capa, lo
    // oculto parece vacío mientras nadie mueve nada.
    const niebla =
      !preview && art && !fresh && cartografiaDirigida.niebla && scene?.scene?.fog;
    if (niebla?.length) {
      const ajena = !!miradaDeMesa.vista || !direccion.esMaster;
      const velo = t.surface(
        'niebla',
        [floorView.stamp, ajena, JSON.stringify(niebla)].join('/'),
        cols * s,
        rows * s,
        (g) => {
          g.save();
          cartografiaDirigida.coordinates(g, s);
          cartografiaDirigida.niebla(g, niebla, ajena);
          g.restore();
          g.restore();
        },
        1.4
      );
      t.add(
        t.mesh('marcas/' + cols + '/' + rows + '/' + ill, (poly) =>
          slabs(poly, (slab) => plane(poly, [slab], 0.001, uv, 16))
        ),
        velo,
        vec(0, 0, 0),
        undefined,
        { noShadow: true, tiles: true }
      );
    }
    relieveLosas.finish();
    if (!preview) relieveDeZonas.inscriptions(t, items);
    if (typeof escenografiaVelada !== 'undefined')
      escenografiaVelada.draw(t, items);
    cajonDePaisaje.preview(t);
    if (!preview) pasadoresDeZona.build(t);
    hit({
      type: 'tablero',
      r: { x: 0, y: 0, w: cols, h: rows, z: 0 },
      target: canvas,
    });
    if (
      !globalThis.velasDeMesa &&
      !$('regla-tablero').hidden &&
      !miradaDeMesa.vista
    ) {
      if (camaraLibre.activa || canteria?.controls) instrument();
      else t.sobreDecorado(instrument);
      reglaDeCanto.add(t);
      if (typeof atrilDeMapa !== 'undefined') atrilDeMapa.build(t);
    }
  }
  function instrument() {
    const instrument = brujulaDeMesa;
    instrument.update();
    if (canteria?.controls) {
      const d = relojeriaDeMesa.reparto().mapa;
      if (d) {
        relojeriaDeMesa.montar(t,d,'Mapa',!$('regla-pliego').hidden);
        hit({
          type:'mapa',
          r:{x:d.centro.x-.5*d.largo, y:d.centro.y-.21*d.escala,
            w:d.largo,h:.42*d.escala,z:d.centro.z+.053*d.escala},
          target:$('regla-abrir'),
        });
        return;
      }
    }
    const { W, H, dial, plate, base } = instrument;
    const b = instrument.rect(),
      r = rect(b, tallerNogal.height + 0.012),
      k = r.w / W;
    const image = t.surface(
      'brujula',
      instrument.stamp,
      W * 4,
      H * 4,
      (g) => g.drawImage(base, 0, 0),
      1
    );
    const path = plate.map(([x, y]) => ({ x: x * k, y: y * k }));
    panel(t, 'mapa', r, image, {
      depth: r.z - desk,
      kind: 45,
      path,
      bevel: 0.002,
    });
    const p = vec(r.x + dial.x * k, r.y + dial.y * k, r.z);
    const assembly = t.mesh('limbo', (poly) => {
      const uv = (v) => ({ x: (v.x + dial.x) / W, y: (v.y + dial.y) / H });
      const ring = ringPath(0, 0, 23, 96);
      border(
        poly,
        ring,
        [
          [0, 3.8],
          [0.59, 3.06],
          [0.59, 0.62],
          [0.02, -0.1],
          [0.02, -3.6],
          [-0.65, -4.7],
        ],
        3
      );
      border(
        poly,
        ringPath(0, 0, 19, 96),
        [
          [0.64, 4.35],
          [0.01, 3.58],
          [0, 2.1],
        ],
        3,
        true
      );
      plane(poly, [ring, ringPath(0, 0, 19, 96)], 3.8, uv, 13);
      plane(poly, [ringPath(0, 0, 19, 96)], 2.05, uv, 13);
      for (let j = 0; j < 80; j++) {
        const a = (tau * j) / 80;
        const rad = (z) => vec(Math.cos(a) * 23.58, Math.sin(a) * 23.58, z);
        tube(poly, [rad(0.86), rad(3)], 0.27, 4, 5);
      }
      // Caja de latón sobre la ventanilla de marfil. El árbol de la bisagra
      // queda sujeto a la misma placa que la aguja.
      const frame = instrument.display.map(([x, y]) =>
        vec(x - dial.x, y - dial.y, 0.22)
      );
      tube(poly, [...frame, frame[0]], 0.63, 19, 10);
      orb(poly, vec(165.2 - dial.x, 26 - dial.y, 0.05), 2.86, 19, 0.49);
      tube(
        poly,
        [
          vec(163.9 - dial.x, 27.5 - dial.y, 1.34),
          vec(166.5 - dial.x, 24.5 - dial.y, 1.34),
        ],
        0.34,
        4,
        8
      );
      for (const x of [54, 123]) {
        for (const [a, b] of [
          [0, 4],
          [4.5, 16.5],
          [17, 21],
        ]) {
          tube(
            poly,
            [
              vec(x + a - dial.x, 44.65 - dial.y, 0.5),
              vec(x + b - dial.x, 44.65 - dial.y, 0.5),
            ],
            2.24,
            19,
            14
          );
        }
      }
    });
    t.add(assembly, image, p, spin(0, k), { brass: true });
    const fit = t.mesh('cuna', (poly) => {
      const edge = ringPath(0, 0, 24, 80);
      border(
        poly,
        edge,
        [
          [0, -2.8],
          [-1, -5],
          [-1, -19],
        ],
        10
      );
      plane(
        poly,
        [edge],
        -2.8,
        (v) => ({ x: (v.x + 24) / 48, y: (v.y + 24) / 48 }),
        10
      );
    });
    t.add(
      fit,
      t.skin(deskWalnut, () => deskWalnut),
      p,
      spin(0, k)
    );
    const needle = t.mesh('aguja', (poly) => {
      const a = vec(-3.23, 0, 3.39),
        tip = vec(0, -16, 3.73),
        b = vec(3.23, 0, 3.39),
        mid = vec(0, 0, 5.06);
      for (const [v, normal] of [
        [[a, tip, mid], vec(-0.56, -0.11, 1)],
        [[mid, tip, b], vec(0.56, -0.11, 1)],
      ]) {
        poly(v, unit(normal), null, 3);
      }
      poly([a, b, tip], vec(0, 0, -1), null, 4);
    });
    t.add(needle, image, p, spin(instrument.angle, k), {
      metal: [1, 0.88, 0.57],
    });
    t.add(needle, image, p, spin(instrument.angle + Math.PI, k), {
      metal: [0.86, 0.28, 0.126],
    });
    hardware(
      t,
      'eje-brujula',
      p,
      (poly) => {
        orb(poly, vec(0, 0, 4.65), 3.49, 4, 0.79);
        orb(poly, vec(0, 0, 5.51), 2.87, 3, 0.84);
      },
      { basis: spin(0, k) }
    );
    hit({
      type: 'mapa',
      r: { ...r, z: r.z + 2.67 * k },
      target: $('regla-abrir'),
    });
  }
  function die(d, p, radius = d.size, opt = {}) {
    if (!p?.q || !radius || !surfaces[d.finish] || !finishMetal[d.finish])
      return;
    const q = opt.direct ? p.q : feltAttitude(d.sides, p.q, true);
    const where =
      opt.point ||
      (opt.onTable && p.z < radius * 1.1
        ? relieveLosas.contact(mesa(p))
        : mesa(p));
    if (d.directedId && !opt.passive && dueloFisico.libre)
      opt.signal = dueloFisico.dadoLibre(d, where, radius);
    const model = t.dieMesh(d.sides),
      tex = t.atlas(d.sides, d.finish, d.marks || 'normal');
    const metal = finishMetal[d.finish].map((c) => c / 255);
    const stock = t.skin(surfaces[d.finish], () => surfaces[d.finish]);
    t.add(
      model,
      tex,
      where,
      t.matrix(q).map((x) => x * radius),
      { metal, finish: d.finish, stock, ...opt }
    );
    if (!opt.passive)
      hit({
        type: 'd' + d.sides,
        point: where,
        radius: radius * 1.14,
        target: opt.target || canvas,
        key: d.key,
        clip: opt.clip,
      });
  }
  // Sólo la comparativa anterior conserva las cuatro cantoneras de la pieza de 1×1.
  function garras(point, dims, alpha) {
    hardware(t, 'cantoneras-grande', point, poly => {
      for (let i=0; i<4; i++) {
        const ang=(i+.5)*Math.PI/2, c=Math.cos(ang), s=Math.sin(ang);
        const at=(u,v,z=0)=>vec(u*c-v*s,u*s+v*c,z);
        const pata=peanasDirigidas.perfilGarra.map(([u,v])=>at(u,v));
        border(poly,pata,[[0,.003],[.015,.014,5],[.015,.032,4],
          [.012,.038,3],[.006,.045,4],[.006,.078,5],[0,.089,19],[-.012,.089,3],
          [-.018,.083,4]]);
        plane(poly,[pata],.081,p=>p,4);
        // Dos nervios abrazan el torno, dejando libre la pintura.
        for(const lado of [-1,1]){
          const trazo=[[.408,.137,.096],[.423,.109,.117],[.441,.067,.123],
            [.473,.049,.107],[.537,.012,.097]].map(([u,v,h])=>at(u,lado*v,h));
          tube(poly,trazo,.013,19,6);
        }
        const rombo=[[.395,0],[.462,-.055],[.537,0],[.462,.055]];
        const marco=rombo.map(([u,v])=>at(u,v));
        border(poly,marco,[[.005,.081],[.005,.123,4],[0,.135,19],[-.01,.135,19],
          [-.014,.13,4]]);
        const centro=at(.456,0,.172);
        const gema=rombo.map(([u,v])=>at(.462+(u-.462)*.78,v*.78,.131));
        gema.forEach((v,j)=>{
          const w=gema[(j+1)%4];
          poly([v,w,centro],unit(w.vsub(v).cross(centro.vsub(v))),null,44);
        });
      }
    }, { basis:dims, metal:[.88,.65,.36], alpha });
  }
  // El banderín de turno bordea el retrato al arrimarse a una placa.
  // Consultar únicamente las piezas que se están dibujando en este puesto.
  function clearInscription(active, point, size, visible) {
    if (!cunosDeMesa.bestiario || !visible || active.body.grande || active.preview) return 0;
    const actors = (miradaDeMesa.vista || direccion.estado)?.actors;
    let angle = 0;
    for (const other of visible) {
      if (!other.pawnFace || !other.portrait || !other.body.grande || other.role !== 'foe' ||
          other.preview || other.alpha === 0 || !other.key) continue;
      const actor = actors?.find(a => a.id === other.key);
      if (!actor || actor.hidden || actor.defeated) continue;
      const { p, scale } = reglaDeCanto.project(mesa(other.body));
      const width = other.size * scale;
      p.z = Math.max(p.z, relieveLosas.at(p, width * .411));
      angle = Math.max(angle, cunosDeMesa.mastAngle(point, size, p, width, view.lift/view.q));
    }
    return angle;
  }
  function pawn(item, visible) {
    const { pawnFace: face, portrait, role, size, body, marks, alpha } = item;
    if (!portrait) return;
    const { p: point, scale, blocked } = reglaDeCanto.project(mesa(body)),
      s = view.tile;
    // La peana rígida descansa sobre el peldaño más alto que toca su base.
    const surface = relieveLosas.at(point, size * scale * 0.411);
    point.z = Math.max(
      point.z + Math.min(0, surface) * clamp(1 - point.z * 5, 0, 1),
      surface
    );
    const dims = [face.a, face.b, face.up]
      .flatMap((a) => [a.x / s, (a.y / s + a.z * view.lift) / view.q, a.z])
      .map((v) => v * scale);
    const metal = role === 'hero' ? [0.88, 0.714, 0.465] : [0.79, 0.49, 0.39];
    const tex = t.skin(portrait, () => portrait);
    const gaze = t.parallax(
      dims.map((a) => a / (size * scale)),
      face.sostenida
    );
    if (blocked) metal.splice(0, 3, 1, 0.26, 0.12);
    const cells = cunosDeMesa.footprint(body);
    const actor = cunosDeMesa.bestiario && role === 'foe' && !item.preview && item.key
      ? (miradaDeMesa.vista || direccion.estado)?.actors?.find(a => a.id === item.key) : null;
    const cast = cunosDeMesa.model(t.mesh, role, t.lean, marks, cells, false, portrait, actor);
    if (cast?.painting && marks & pawnMark.selected) metal[2] = 1;
    const bezel = cunosDeMesa.inset(cast, dims);
    const signal = item.key && item.key === estandarteDeAtaque.agresor(direccion.estado) ? 1 : 0;
    const oilRim = clamp(1 - (point.z - surface) * 5, 0, 1);
    if (cast?.feet) t.add(cast.feet, tex, point, dims, { metal, alpha, signal, oilRim });
    else if (cells === 1 && cunosDeMesa.anterior) garras(point, dims, alpha);
    if (cast?.bands) {
      const ring = cunosDeMesa.twist(dims, face.giro);
      t.add(cast.bands, tex, point, ring, { metal, alpha, signal, oilRim });
      t.add(cast.serpents, tex, point, ring, { metal, alpha, signal, oilRim });
    }
    const edge = cast?.canto ? t.skin(cast.canto, () => cast.canto) : tex;
    t.add(cast?.rim || t.bezel(), edge, point, bezel, { metal, gaze, alpha, signal, oilRim });
    if (cast?.painting) t.add(cast.painting, tex, point, bezel, { metal, gaze, alpha, signal, oilRim });
    if (cast?.plate) t.add(cast.plate.mesh, cast.plate.texture(t.skin), point, bezel, { metal, alpha, signal, oilRim });
    if (!cast) t.add(t.faceRelief(), tex, point, dims, { metal, gaze, alpha });
    if (cast?.clips) t.add(cast.clips, tex, point, bezel, { metal, alpha });
    if (cast) {
      for (const jewel of cast.jewels)
        t.add(jewel, tex, point, bezel, { metal, alpha, signal, oilRim });
    }
    const inlay = cast ? marks & ~pawnMark.selected : marks;
    if (inlay) {
      const print = coinInlay(inlay),
        k = (radius * 0.99 * 512) / 498;
      const brass = t.mesh('grapas', (poly) =>
        plane(
          poly,
          [box(2 * k, 2 * k, 0, -k, -k)],
          0.16,
          (p) => ({ x: 0.5 + p.x / (k * 2), y: 0.5 + p.y / (k * 2) }),
          13
        )
      );
      t.add(
        brass,
        t.skin(print, () => print),
        point,
        bezel,
        { alpha }
      );
    }
    if (!estandarteDeAtaque.montar(t,item,point,bezel) && item.turn)
      flag(point, bezel, !!cast?.painting, cast?.canto && cells,
        clearInscription(item, point, size * scale, visible));
    if (!item.preview)
      hit({
        type: 'peana',
        key: item.key,
        point: point.vadd(matrix(vec(0, 0, 0.088), bezel)),
        radius: size * 0.43,
        target: canvas,
      });
  }
  function flag(point, dims, slim, size, angle) {
    const offset = slim
      ? vec(.412*Math.sin(angle), -.412*Math.cos(angle), .103)
      : vec(0, -.398, .099);
    const at = point.vadd(matrix(offset, dims));
    // Anclar al borde ya escalado. El banderín conserva su tamaño de lectura.
    if (size > 1) dims = dims.map(v => v / size);
    hardware(
      t,
      'asta',
      at,
      (poly) => {
        tube(poly, [vec(0, 0, 0), vec(0, 0, 0.88)], 0.016, 3, 16);
        orb(poly, vec(0, 0, 0.87), 0.036);
        if (slim) {
          // Un casquillo abraza el labio, dejando el pelo de Bran despejado.
          const h = [0, .009, .014, .017, .024, .044, .049, .053, .061];
          const r = [.027, .031, .031, .022, .021, .021, .024, .024, .015];
          tube(poly, h.map(z => vec(0, 0, z)), i => r[i], 3, 16);
        } else orb(poly, vec(0, 0, 0.025), 0.046, 3, 1.05);
      },
      { basis: dims }
    );
    const fabric = t.mesh('paño-de-turno', (poly) => {
      const b = turnFlagBounds;
      function v(u, k) {
        const x = 0.016 + u * 0.36,
          y = 0.035 * Math.sin(u * 7.7) + k * 0.006,
          z = 0.82 - k * 0.315;
        return {
          p: vec(x, y, z),
          uv: { x: (x - b.x) / b.w, y: (-0.646 + 0.265 * k - b.y) / b.h },
          n: unit(vec(-0.75 * Math.cos(u * 7.7), 1, 0.12)),
        };
      }
      for (let i = 0; i < 22; i++) {
        const left = i / 22,
          right = (i + 1) / 22;
        const a = [v(left, 0), v(right, 0), v(right, 1), v(left, 1)];
        poly(
          a.map((w) => w.p),
          a.map((w) => w.n),
          a.map((w) => w.uv),
          8
        );
      }
    });
    t.add(
      fabric,
      t.skin(turnFlag, () => turnFlag),
      at,
      dims
    );
  }
  const furniture = crearMobiliario(t, {
    context,
    die,
    hit,
    pedestal,
    withDrawer,
  });
  // Útiles visibles en este puesto. El contorno discontinuo sólo existe en
  // la copia de quien conoce la carta oculta.
  function utensil({ id, p, ref, paper }, interactive = true) {
    if (interactive && asientoDeJugador.receiving(id)) return;
    const lifted = interactive && asientoDeJugador.lifting(id);
    const held = lifted ? { inHand: true, noShadow: true } : null;
    const placed = acomodoDelBotin.seat(id, p, ref);
    const k = lifted ? lifted.size : placed.size;
    const m = spin(ref.angle, k),
      w = 0.55,
      h = 0.646,
      d = 0.08;
    const center = lifted ? lifted.point : relieveLosas.contact(mesa(placed.p));
    const carving =
      !ref.item.hidden && ref.item.carved && piezasDeBotin.get(ref.item.key);
    if (carving) {
      const z = (carving.height - 0.043) * k;
      // Entre la loseta, la peana y el cinto se conserva el cristal del mismo frasco.
      let dibujado = false;
      if (carving.mesh === 'pocion-de-curacion' && direccion.estado?.ensayoBotin && tallaBran.activa) {
        const junto = tallaBran.curacion.salida(id, direccion.estado);
        const base = junto || center.vadd(vec(0, 0, -0.041 * k));
        const giro = junto ? 0 : ref.angle;
        const dibujar = () => {
          dibujado = esculturasVelada.pocion(t, base, spin(giro, 0.575 * k));
        };
        if (junto || lifted) t.sobreDecorado(dibujar);
        else dibujar();
        if (junto && dibujado) return;
      }
      if (dibujado || tallarHallazgo(t, carving.mesh, center.vadd(vec(0, 0, z)), m, held)) {
        if (!interactive || lifted) return;
        hit({
          type: 'util',
          key: id,
          stack: acomodoDelBotin.stack(id),
          point: center.vadd(vec(0, 0, z)),
          radius: 0.26 * k,
          label: ref.item.card.name,
          target: canvas,
        });
        return;
      }
    }
    const base = center.vadd(matrix(vec(-w / 2, -h / 2, d / 2), m));
    const tex = ref.item.hidden
      ? t.surface(
          'secreto/' + id,
          ref.item.card.key,
          176,
          203,
          (g) => {
            g.drawImage(paper, 0, 0);
            g.strokeStyle = '#eee4bf';
            g.lineWidth = 3.5;
            g.setLineDash([14, 9]);
            g.strokeRect(4, 4, 168, 195);
          },
          1
        )
      : t.skin(paper, () => paper);
    panel(t, 'util', { ...base, w, h }, tex, {
      ...held,
      depth: d,
      cut: 0.016,
      basis: m,
      bevel: 0.005,
    });
    if (!interactive || lifted) return;
    hit({
      type: 'util',
      key: id,
      stack: acomodoDelBotin.stack(id),
      point: center,
      dim: [w * k, h * k, d * k],
      matrix: spin(ref.angle),
      label: ref.item.hidden ? 'Carta oculta' : ref.item.card.name,
      target: canvas,
    });
  }
  function loot(item) {
    const { body, button, spec, kind, directedId } = item;
    const { p, size } = acomodoDelBotin.seat(directedId, body.position);
    const at = project(p.x, p.y, p.z);
    const style = button.style;
    style.left = at.x + 'px';
    style.top = at.y + 'px';
    style.zIndex = String(1 + Math.max(0, Math.round(at.y + p.z * view.tile)));
    style.setProperty('--loot-size', view.tile * spec.width * size + 'px');
    if (
      button.classList.contains('outside') ||
      !lootTexels ||
      !lootMeshes[kind]
    )
      return;
    const point = relieveLosas.contact(mesa(p));
    level = seat(point);
    castLoot(kind, point, body.quaternion, size);
    hit({
      type: 'botin',
      key: kind,
      stack: acomodoDelBotin.stack(directedId),
      loot: item,
      point,
      radius: spec.width * 0.51 * size,
      target: button,
    });
    level = 0;
  }
  function castLoot(kind, point, q, size = 1) {
    tallarHallazgo(t, kind, point, basis(q, size));
  }
  // El mismo sólido antes y después de soltar desde el libro. El puntero
  // sigue perteneciendo a la hoja y la pieza permanece sobre el tapete.
  function fromBook() {
    const g = masterKit.enMano;
    if (!g?.screen || !camaraLibre.activa) return;
    const z = 0.43;
    const at = tablePoint(camaraLibre.desdeCuaderno(g.screen, z));
    const body = { ...ground(at.x, at.y + z * view.tile * view.lift), z };
    if (g.type === 'spawn') {
      const img = g.copy?.naturalWidth
        ? g.copy
        : g.handle?.querySelector('img');
      if (!img?.naturalWidth) return;
      const cells = Number(g.intent.fields.size) || 1;
      const size = cunosDeMesa.size(cells);
      Object.assign(body, {
        tamano: size,
        grande: cells >= 1,
        leanX: 0,
        leanY: 0,
        grip: { x: 0, y: 0 },
        enMano: true,
      });
      const face = faceSpace(body);
      face.sostenida = !reduced.matches;
      const portrait = g.portrait || document.createElement('canvas');
      if (!g.portrait) {
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const edge = Math.min(side, 768);
        portrait.width = portrait.height = edge;
        portrait
          .getContext('2d')
          .drawImage(
            img,
            (img.naturalWidth - side) / 2,
            (img.naturalHeight - side) / 2,
            side,
            side,
            0,
            0,
            edge,
            edge
          );
        g.portrait = portrait;
      }
      pawn({
        body,
        role: 'foe',
        size,
        portrait,
        alpha: 1,
        pawnFace: face,
        preview: true,
      });
    } else if (g.type === 'gold' && g.q && lootTexels)
      castLoot('oro', mesa(body), g.q);
    else if (g.die && g.q)
      die(g.die, { ...body, q: g.q }, dieSize(g.die.sides), { passive: true });
  }
  // El canto saneado y el núcleo expuesto son dos superficies distintas. Se
  // conservan el despiece, el impulso y el momento de retirada del simulador.
  function shards(debris) {
    if (debris.opacity < 0.003 || !underside || !tornMetal) return;
    const top = t.skin(debris.texture, () => debris.texture);
    const bottom = t.skin(underside, () => underside);
    const core = t.skin(tornMetal, () => tornMetal);
    const origin = mesa({ ...debris.origin, z: 0 });
    const opt = {
      alpha: debris.opacity,
      metal: [0.78, 0.44, 0.32],
      noShadow: debris.opacity < 0.5,
    };
    for (const s of debris.parts) {
      const b = basis3(s),
        h = halfThickness;
      const dims = [b.a, b.b, b.n]
        .flatMap((a) => [a.x, a.y, a.z])
        .map((v) => v * debris.scale);
      const point = origin.vadd(vec(s.x, s.y, s.z).scale(debris.scale));
      const key = volumen.signature(s.poly);
      const path = s.poly.map((p) => ({
        x: p.x - s.center.x,
        y: p.y - s.center.y,
      }));
      const uv = (v) => ({
        x: 0.5 + (v.x + s.center.x) / (radius * 2),
        y: 0.5 + (v.y + s.center.y) / (radius * 2),
      });
      const front = t.mesh('fractura/' + key, (poly) =>
        plane(poly, [path], h, uv, 8)
      );
      const back = t.mesh('reverso/' + key, (poly) =>
        plane(poly, [path], -h, uv, 13, vec(0, 0, -1))
      );
      const edges = t.mesh('rotura/' + key, (poly) => {
        const sign =
          path.reduce((sum, p, i) => {
            const a = path[(i + 1) % path.length];
            return sum + p.x * a.y - p.y * a.x;
          }, 0) > 0
            ? 1
            : -1;
        for (let i = 0; i < path.length; i++) {
          const j = (i + 1) % path.length,
            a = path[i],
            c = path[j];
          const n = unit(vec((c.y - a.y) * sign, (a.x - c.x) * sign, 0));
          const outer = rimEdge(s.poly[i], s.poly[j]);
          const strip = (lo, hi, kind) => {
            const u = Math.min(1, distance(a, c) * 2.5);
            poly(
              [
                vec(a.x, a.y, lo),
                vec(c.x, c.y, lo),
                vec(c.x, c.y, hi),
                vec(a.x, a.y, hi),
              ],
              n,
              [
                { x: 0, y: 1 },
                { x: u, y: 1 },
                { x: u, y: 0 },
                { x: 0, y: 0 },
              ],
              kind
            );
          };
          strip(-h, -h + 0.014, 4);
          strip(-h + 0.014, h - 0.015, outer ? 19 : 12);
          strip(h - 0.015, h, 19);
        }
      });
      t.add(front, top, point, dims, opt);
      t.add(back, bottom, point, dims, opt);
      t.add(edges, core, point, dims, opt);
    }
  }
  function update(items, reserve) {
    t.begin();
    globalThis.velasDeMesa?.paso();
    const guest = miradaDeMesa.vista;
    acomodoDelBotin.prepare(
      guest || direccion.estado,
      guest ? null : cajonDePaisaje.reparto
    );
    hits.length = 0;
    level = 0;
    stamp = [
      view.tile,
      view.w,
      view.height,
      view.portrait,
      view.q,
      view.cols,
      view.rows,
    ].join('/');
    const paper = brujulaDeMesa.encuadre();
    shape = {
      tapa: tableLimits(paper || globalThis.sitiosDeMesa?.tapa),
      grupo: furnitureBounds(),
      tablero: { x: 0, y: 0, w: view.cols, h: view.rows, z: 0 },
    };
    table();
    if (miradaDeMesa.vista) {
      // La consulta deja el mobiliario y los útiles privados en el puesto del máster.
      const visible = miradaDeMesa.peanas();
      board(visible);
      const floor = miradaDeMesa.suelo;
      if (floor) {
        for (const pose of floor.coins) {
          const { p, size } = acomodoDelBotin.seat(pose.id, pose);
          castLoot(
            'oro',
            relieveLosas.contact(mesa(p)),
            new C.Quaternion(...pose.q),
            size
          );
        }
        for (const ref of floor.items)
          utensil(
            {
              id: ref.item.id,
              p: ref,
              ref,
              paper: utilesCanvas.texture(ref.item.card),
            },
            false
          );
      }
      for (const token of visible) pawn(token, visible);
      t.finish();
      return shape;
    }
    board(items);
    // En el encuadre de trabajo se retiran los muebles del puesto. No se
    // mutan la reserva ni los cuerpos de la partida. En órbita sigue
    // existiendo la mesa entera, incluso al enfocar otro extremo.
    const isolated = !!paper && !paper.flap;
    if (!isolated) {
      muestrario.build(t);
      if (
        frameLayout &&
        branPrint &&
        document.body.dataset.mostrador !== 'libre'
      ) {
        level = pedestal + desk;
        shape.ficha = raised(furniture.sheet(items, reserve, stamp));
        if (!drawerLeaf.hidden && drawerProgress > 0.001)
          shape.cajon = raised(
            rect(frameRect(drawerLeaf), seatSurfaceHeight(drawerLeaf))
          );
        level = 0;
      }
      level = desk;
      shape.estuche = globalThis.lunaDeDados?.activa
        ? globalThis.lunaDeDados.reserva()
        : raised(rect(bancoDados.box(), bancoDados.height()));
      if (!globalThis.velasDeMesa && !globalThis.lunaDeDados?.activa) furniture.chest(stamp);
      globalThis.coleccionDeDados?.build(t);
      level = 0;
      globalThis.lunaDeDados?.build?.(t, shape, hit, { die, stamp });
      if (typeof cuadernoDelPatio !== 'undefined' && !globalThis.velasDeMesa)
        cuadernoDelPatio.build(t, shape, hit);
      (globalThis.velasDeMesa || farolDeMesa).build(t, shape, hit);
      globalThis.sitiosDeMesa?.build(t, shape, hit, { pawn, stamp });
    }
    if (!isolated || canteria?.controls) instrumentosDeCanto.build(t, shape);
    for (const item of groundLoot) loot(item);
    for (const debris of fractures) shards(debris);
    // Las piedras caen a cota de loseta, incluso en órbita o con la ficha fuera.
    if (tallaBran.activa) tallaBran.impacto.montar();
    const duelo = direccion.estado?.cantera && typeof dueloFisico !== 'undefined';
    if (duelo || dueloFisico.libre) dueloFisico.montar(t, die);
    for (const item of items) {
      if (item.pawnFace && item.body.enMano && item.body.grip) {
        t.sinMano(() => pawn(item, items));
      } else if (item.pawnFace) pawn(item, items);
      else if (item.utensilio) utensil(item.utensilio);
      else if (item.slab) {
        const slab = item.slab;
        if (duelo && slab.key.startsWith('vida') && dueloFisico.traslada(slab.key)) {
          t.sobreDecorado(() => furniture.card(slab));
          continue;
        }
        const fitted =
          !tablePieces.has(slab.key) && !airborneAxes.has(slab.key);
        if (
          isolated &&
          (fitted ||
            (classFrame.body &&
              slab.body.tableSupport?.body === classFrame.body))
        )
          continue;
        const carried = benchGrip?.carriedSlab?.model === slab;
        const lifting = carried && benchGrip.carriedSlab.extraction;
        if (
          fitted ||
          lifting ||
          (classFrame.body && slab.body.tableSupport?.body === classFrame.body)
        )
          level = pedestal + desk;
        else level = seat(mesa(slab.body.position));
        if (fitted && drawerLeaf.contains(fittedPieces[slab.key] || null))
          withDrawer(() => furniture.card(slab));
        else if (carried) t.sobreDecorado(() => furniture.card(slab));
        else furniture.card(slab);
        level = 0;
      } else if (item.consumido) {
        if (isolated) continue;
        const { d, p, q, rim } = item.consumido;
        level = desk;
        die(d, { ...p, q }, d.size, {
          alpha: clamp((p.z - rim + 0.28) / 0.16, 0, 1),
          passive: true,
        });
        level = 0;
      } else if (item.die && !item.die.isSample) {
        if (duelo && dueloFisico.retenido(item.die.directedId)) continue;
        if (asientoDeJugador.inHand(item.die)) continue;
        if (transitoDeDados.pendiente(item.die.directedId)) continue;
        if (cambioDeBran.porCobrar(item.die.directedId)) continue;
        if (
          isolated &&
          (item.die.sheet ||
            item.support?.body?.sheetName ||
            !item.diePose ||
            item.diePose.x < -0.5 ||
            item.diePose.x > columns - 0.5 ||
            item.diePose.y < -0.5 ||
            item.diePose.y > rows - 0.5)
        )
          continue;
        if (
          (classFrame.body && item.support?.body === classFrame.body) ||
          item.die.sheet
        )
          level = pedestal + desk;
        else level = seat(mesa(item.diePose));
        const pose = tallaBran.activa
          ? tallaBran.impacto.dado(item.die, item.diePose, item.radius ?? item.die.size)
          : item.diePose;
        const renderDie = () =>
          die(item.die, pose, item.radius, {
            onTable: !item.die.sheet && !item.support?.body?.sheetName,
          });
        if (item.die.sheet?.drawer) withDrawer(renderDie);
        else renderDie();
        level = 0;
      }
    }
    if (!isolated) {
      furniture.creature();
      fromBook();
      asientoDeJugador.build(t, shape, hit, die);
    }
    if (camaraLibre.activa && (duelo || dueloFisico.libre)) {
      for (const pieza of dueloFisico.piezas.values()) {
        if (!pieza.listo) continue;
        hit({
          type: 'impacto', key: pieza.id, pieza: pieza.tipo,
          point: pieza.punto, radius: pieza.r * 1.15, target: canvas,
        });
      }
    }
    t.finish();
    return shape;
  }
  return {
    update,
    draw: t.draw,
    hits,
    stats: t.stats,
    profile: t.profile,
    lean: t.lean,
    software: t.software,
    economico: t.economico,
  };
}
