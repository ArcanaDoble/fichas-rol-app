// Plantillas de ebanistería. El marco, la carta náutica y los herrajes se
// estampan en el mismo sistema local que las mallas, en unidades de loseta.
const tallerNogal = (() => {
  // La regleta se alinea con la superficie de las losas. El espesor visible
  // se obtiene en el apoyo del tablero, sin elevar los índices por encima de ellas.
  const rim = 0.288,
    cut = 0.13,
    height = 0.007,
    base = -0.154;
  // El ancho del listón pertenece al tablero, no a la cámara. Al aumentar
  // el número de losas se reserva material para la moldura y los remaches.
  const widthFor = (columns, rows) =>
    rim + 0.208 * ease(clamp((Math.max(columns, rows) - 6) / 12, 0, 1));
  const brass = [
    '#89512a',
    '#e5c783',
    '#ac7944',
    '#f2d89a',
    '#976330',
    '#674225',
  ];
  function blend(g, x0, y0, x1, y1, stops) {
    const k = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((v, i) =>
      Array.isArray(v)
        ? k.addColorStop(...v)
        : k.addColorStop(i / (stops.length - 1), v)
    );
    return k;
  }
  function rivet(g, x, y, r, slot = false) {
    g.save();
    g.translate(x, y);
    g.scale(r, r);
    floorDisc(g, 0, 0.13, 1.2, '#170f09ec');
    floorDisc(
      g,
      0,
      0,
      1.05,
      blend(g, 0, -1, 0.3, 1, ['#352515', '#b7814c', '#ecc681'])
    );
    floorDisc(g, 0, 0, 0.89, '#382616');
    const k = g.createRadialGradient(-0.36, -0.41, 0.03, 0, 0, 0.86);
    for (const [v, c] of [
      [0, '#ffecb3'],
      [0.47, '#d7a75b'],
      [0.84, '#81502e'],
      [1, '#48321b'],
    ])
      k.addColorStop(v, c);
    floorDisc(g, 0, 0, 0.76, k);
    if (slot) {
      line(g, -0.45, 0.49, 0.59, -0.34, '#f3d09d', 0.13);
      line(g, -0.55, 0.39, 0.49, -0.44, '#392218', 0.18);
    }
    g.restore();
  }

  // Los perfiles de buril se dibujan dos veces: el rebaje oscuro y su filo iluminado.
  function burin(g, path, metal, w = 0.008) {
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = '#151c19d4';
    g.lineWidth = w * 2.35;
    g.stroke(path);
    g.strokeStyle = metal;
    g.lineWidth = w;
    g.stroke(path);
    g.restore();
  }
  function rosette(g, x, y, r) {
    g.save();
    g.translate(x, y);
    g.scale(r, r);
    floorDisc(g, 0, 0, 0.86, '#16221f');
    ring(g, 0.94, '#171811', 0.18);
    ring(g, 0.93, '#c19859', 0.065);
    const brassTone = blend(g, -1, -1, 0.85, 1, brass);
    for (let i = 0; i < 8; i++) {
      const l = i % 2 ? 0.54 : 0.81;
      g.save();
      g.rotate((i * Math.PI) / 4);
      polygon(g, [
        [-0.145, -0.143],
        [0, -l],
        [0.145, -0.143],
        [0, 0],
      ]);
      g.fillStyle = brassTone;
      g.fill();
      polygon(g, [
        [0, 0],
        [0, -l],
        [0.145, -0.143],
      ]);
      g.fillStyle = '#653615b3';
      g.fill();
      g.restore();
    }
    rivet(g, 0, 0, 0.19);
    g.restore();
  }
  // Luna creciente de nácar entre dos brotes de olivo. El tallo y el envés
  // nacen del mismo trazo. La veta se corta siempre dentro del perfil.
  function inlay(g, x, y, s, dx, dy) {
    g.save();
    g.translate(x, y);
    const scale = Math.min(1, Math.min(view.rows, view.cols) * 0.36);
    g.scale((dx * s * scale) / 100, (dy * s * scale) / 100);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const dark = '#172420';
    const gilt = blend(g, 6, 6, 53, 18, [
      '#947455',
      '#ecd89c',
      '#b09563',
      '#e1bf80',
      '#a18b60',
      '#e2c998',
    ]);
    const silver = blend(g, -9, -8, 8, 7, [
      '#928260',
      '#cfb88a',
      '#f7edc1',
      '#ae9661',
      '#caba8d',
      '#ecd7a2',
    ]);
    const path = (d) => new Path2D(d);
    const trace = (p, tint, w) => {
      g.lineWidth = w;
      g.strokeStyle = tint;
      g.stroke(p);
    };
    const hair = (p, w = 0.49) => {
      trace(p, dark, w + 0.57);
      trace(p, gilt, w);
    };
    function blade(a, b, rot, k, flip = 1) {
      g.save();
      g.translate(a, b);
      g.rotate(rot);
      g.scale(k, k * flip);
      const leaf = path(
        'M0 0 C4.5-2.1 4.7-7.5 13.4-6.5 Q18-6.3 21.3-7.9 C17-4.8 16.4-.2 10.1 .2 Q6.7 .3 4.8-.5 Q2.5-.65 0 0Z'
      );
      trace(leaf, dark, 1.08);
      g.fillStyle = blend(g, 0, 1, 18, -6, [
        '#70583c',
        '#c0904d',
        '#ddc795',
        '#ab8b57',
        '#f2d896',
      ]);
      g.fill(leaf);
      g.clip(leaf);
      const vein = path('M.3 .08 C8.6-.6 9.1-4.9 20.5-7.55');
      g.fillStyle = '#63452c96';
      g.fill(path('M.3 .08 C8.6-.6 9.1-4.9 20.5-7.55 L21 1 H0Z'));
      trace(vein, '#493318b0', 0.41);
      trace(
        path('M2-1 Q7-1.6 9.6-5.3 M9.4-3.1 Q14.5-5.7 18.4-6.6'),
        '#fff3c9c4',
        0.33
      );
      trace(
        path(
          'M7.3-2.2 Q7.9-4.2 10.7-5.7 M11.4-4.4 Q13.2-5.8 15.1-6.1 M7.9-1.8 Q10.1-1 12.7-2 M12.6-4 Q14.8-3.6 16-4.5'
        ),
        '#624528a6',
        0.22
      );
      g.restore();
    }
    for (const mirror of [0, 1]) {
      g.save();
      if (mirror) g.transform(0, 1, 1, 0, 0, 0);
      hair(
        path(
          'M11.5 11.5 C16.1 7.7 24.9 8.4 34.4 10.2 C39.9 11.23 42.6 10 46.5 9.35'
        ),
        0.65
      );
      if (!mirror)
        hair(
          path(
            'M11.5 11.5 C7.7 11 5.65 8.47 8.06 6.9 C10.6 5.3 12.2 9.71 9.25 9.16'
          ),
          0.54
        );
      hair(
        path(
          'M20.1 9.7 C28.6 9.1 29.7 14.8 35 17.8 C42.4 22.1 49 17 45.7 13.9 C43.6 12 41 13.6 42.2 15.4 Q43 16.5 43.8 15.4'
        ),
        0.54
      );
      hair(
        path('M31.8 15.7 Q39.3 25.7 46.6 25.1 M33.5 17.1 Q38.2 22.2 35.8 26.1'),
        0.39
      );
      blade(43.55, 9.78, 0.332, 0.92);
      blade(31.5, 9.63, 0.24, 0.51);
      blade(19, 9.1, 0.165, 0.49);
      blade(30.6, 14.23, 0.04, 0.32, -1);
      blade(41.55, 24.45, 0.64, 0.76);
      blade(36.2, 24.7, 0.76, 0.55, -1);
      g.restore();
    }
    // El arco apunta al centro del tablero. Los dos perfiles terminan en
    // punta por sí mismos y no necesitan una chapa para cubrir el encuentro.
    g.save();
    g.translate(23.8, 23.8);
    g.rotate(Math.PI * 0.25);
    const moon = path(
      'M2.4-10.35 C-13.6-11.9-13.6 11.9 2.4 10.35 C-7.8 8.55-7.8 -8.55 2.4-10.35 Z'
    );
    trace(moon, dark, 1.1);
    g.fillStyle = silver;
    g.fill(moon);
    g.save();
    g.clip(moon);
    trace(
      path('M1.68-10.32 C-10.9-10.05-10.9 10.05 1.68 10.32'),
      '#755531ae',
      0.33
    );
    trace(
      path('M1-10.12 Q-8.3-9.17-8.86-1 C-9.2 5-5.1 9.2 1.6 10.24'),
      '#ffedc1d9',
      0.48
    );
    g.restore();
    const spark = path(
      'M4-7.3 Q4.7-.64 10.2 0 Q4.7 .64 4 7.3 Q3.3 .64-2.2 0 Q3.3-.64 4-7.3Z'
    );
    trace(spark, dark, 0.87);
    g.fillStyle = silver;
    g.fill(spark);
    g.fillStyle = '#624b31';
    g.fill(
      path(
        'M4-6.5L4 0L3-1.1Z M9 .06 L4 0 L5.3 1Z M4 6 L4 0 L3 1Z M-1 0L4 0L2.5-.85Z'
      )
    );
    g.restore();
    g.restore();
  }
  function compassRose(g, x, y, s) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    const outer = blend(g, -0.57, -0.63, 0.67, 0.55, [
      '#997b53',
      '#cfb879',
      '#927551',
      '#e5c283',
      '#a68d62',
      '#c6ad7c',
    ]);
    const interior = g.createRadialGradient(0, 0.01, 0, 0, 0, 0.79);
    interior.addColorStop(0, '#574535');
    interior.addColorStop(0.42, '#2e423b');
    interior.addColorStop(0.86, '#32473e');
    interior.addColorStop(1, '#25352f');
    floorDisc(g, 0, 0, 0.762, interior);
    for (const [r, w, t] of [
      [0.762, 0.029, '#181e18'],
      [0.773, 0.007, outer],
      [0.754, 0.013, outer],
      [0.7, 0.022, '#151e17'],
      [0.692, 0.008, outer],
      [0.678, 0.004, outer],
      [0.47, 0.006, '#8f8659ab'],
      [0.42, 0.004, '#d6b77c7f'],
      [0.276, 0.004, '#d6b77c7f'],
    ])
      ring(g, r, t, w);
    for (let i = 0; i < 120; i++) {
      g.save();
      g.rotate((i * tau) / 120);
      const n = i % 15 === 0;
      line(
        g,
        0,
        -0.741,
        0,
        n ? -0.703 : i % 5 === 0 ? -0.716 : -0.729,
        n ? '#d8c491' : '#ac956c',
        i % 5 === 0 ? 0.009 : 0.004
      );
      if (n) {
        line(g, 0, -0.679, 0, -0.12, '#ba9b606e', 0.006);
        diamond(g, 0, -0.608, 0.026, outer);
      }
      g.restore();
    }
    g.rotate(Math.PI / 8);
    for (let i = 0; i < 16; i++) {
      const j = (i + 1) % 16;
      g.save();
      g.rotate((j * Math.PI) / 8);
      const rank = j % 2 ? 2 : j % 4 ? 1 : 0;
      const len = [0.687, 0.524, 0.387][rank],
        b = [0.102, 0.083, 0.05][rank];
      const p = new Path2D();
      p.moveTo(0, -len);
      p.lineTo(-b, -0.139);
      p.lineTo(0, -0.075);
      p.lineTo(b, -0.139);
      p.closePath();
      g.lineWidth = 0.018;
      g.strokeStyle = '#19251f';
      g.stroke(p);
      const light =
        rank === 0
          ? ['#a17a3e', '#ebd39b', '#bf9958']
          : rank === 1
            ? ['#864d30', '#d49d68', '#a66c43']
            : ['#82633e', '#ad945b', '#846d42'];
      const lit = blend(g, -b, -0.2, 0, -0.35, light);
      g.fillStyle = lit;
      g.fill(p);
      polygon(g, [
        [0, -len],
        [b, -0.139],
        [0, -0.075],
      ]);
      g.fillStyle = rank === 1 ? '#70412999' : '#50391abc';
      g.fill();
      line(g, 0, -len, 0, -0.113, '#ffebc579', rank === 0 ? 0.006 : 0.003);
      if (!rank) line(g, -b, -0.139, 0, -len, '#f2d59a8c', 0.007);
      g.restore();
    }
    for (let j = 0; j < 8; j++) {
      g.save();
      g.rotate((j * tau) / 8);
      diamond(g, 0, -0.713, 0.034, '#272717');
      diamond(g, 0, -0.713, 0.022, outer);
      g.restore();
    }
    floorDisc(g, 0, 0, 0.142, '#2b2b1f');
    ring(g, 0.139, outer, 0.014);
    ring(g, 0.11, '#b3905e', 0.006);
    rivet(g, 0, 0, 0.086);
    g.beginPath();
    g.arc(0, 0, 0.77, 0, tau);
    g.clip();
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.72;
    g.drawImage(stone(17), -0.77, -0.77, 1.54, 1.54);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 0.69;
    for (let j = 0; j < 165; j++) {
      const a = mineral(j, 87) * 1.54 - 0.77,
        b = mineral(j, 229) * 1.54 - 0.77;
      const l = 0.008 + mineral(j, 43) * 0.068;
      line(
        g,
        a,
        b,
        a + l,
        b - l * 0.31,
        j % 3 ? '#f4d4a450' : '#26352c77',
        0.002
      );
    }
    g.restore();
  }
  // Filete oscuro de ébano y escala de agrimensor en el canto interior.
  function rail(g, s, L, side, b, engraved) {
    g.save();
    if (!engraved) {
      polygon(g, [
        [0, 0],
        [-b, -b],
        [L + b, -b],
        [L, 0],
      ]);
      g.clip();
    }
    if (deskWalnut) paintJoineryStock(g, -b, -b, L + 2 * b, b);
    else g.drawImage(walnut(), -b, -b, L + 2 * b, b);
    const light = side === 0 || side === 3;
    g.fillStyle = blend(g, 0, -b, 0, 0, [
      [0, '#140c09aa'],
      [0.065, light ? '#e9b57994' : '#97582e74'],
      [0.16, '#4223135c'],
      [0.31, '#41261237'],
      [0.46, '#4525135a'],
      [0.55, '#1c130a7c'],
      [0.72, '#181613b1'],
      [0.84, '#241707db'],
      [0.902, light ? '#b6844e9f' : '#e0ad7b9f'],
      [1, '#0e0e0be9'],
    ]);
    g.fillRect(-b, -b, L + 2 * b, b);
    const metal = blend(g, 0, 0, L, -b, light ? brass : [...brass].reverse());
    // La banda interior de ébano se lee como una regla. El negro verdoso del
    // esmalte deja ver los poros incluso cuando la luz llega casi de perfil.
    g.fillStyle = blend(g, 0, -0.477 * b, 0, -0.072 * b, [
      [0, '#160f08da'],
      [0.11, '#17221ef5'],
      [0.58, '#23332fc7'],
      [0.85, '#0e201fdb'],
      [1, '#130d07ee'],
    ]);
    g.fillRect(-b, -0.477 * b, L + b * 2, 0.405 * b);
    for (const [p, w, c] of [
      [0.973, 0.035, '#25160e'],
      [0.941, 0.013, '#c39d64aa'],
      [0.882, 0.03, '#341d0fc7'],
      [0.831, 0.027, metal],
      [0.791, 0.01, '#21160ee6'],
      [0.532, 0.012, '#daa36593'],
      [0.487, 0.02, '#120f0a'],
      [0.428, 0.012, '#f8deb4ba'],
      [0.111, 0.025, metal],
      [0.061, 0.026, '#14110b'],
    ]) {
      line(g, -b, -p * b, L + b, -p * b, c, b * w);
    }
    const cells = Math.round(L / s);
    for (let i = 0; i < cells; i++) {
      for (let j = 1; j <= 10; j++) {
        if (engraved && Math.abs(5 - j) <= 1) continue;
        const x = i * s + j * 0.1 * s;
        const major = j % 5 === 0;
        const length = j === 10 ? 0.342 : major ? 0.28 : 0.233;
        line(
          g,
          x,
          -0.15 * b,
          x,
          -length * b,
          major ? '#dfc281' : '#bca272c2',
          major ? 0.026 * b : 0.014 * b
        );
      }
    }
    // El rombo de cada junta es un pequeño engaste. El latón y la piedra
    // llevan volumen propio en la vista 3D.
    for (let i = 1; i < cells; i++) {
      g.save();
      g.translate(s * i, -b * 0.643);
      g.scale(b, b);
      const bezel = new Path2D(
        'M-.674 0 Q-.29 .008-.143-.072 L0-.173 L.143-.072 Q.29 .008 .674 0 Q.29-.008 .143 .072 L0 .173 L-.143 .072 Q-.29-.008-.674 0Z'
      );
      g.fillStyle = '#160f08';
      g.fill(bezel);
      g.scale(0.94, 0.88);
      g.fillStyle = blend(g, -0.4, -0.14, 0.42, 0.12, brass);
      g.fill(bezel);
      g.fillStyle = '#132927';
      g.fill(new Path2D('M-.38 0 L0-.12 L.38 0 L0 .12 Z'));
      for (const d of [1, -1]) {
        g.save();
        g.scale(d, 1);
        line(g, 0.12, 0, 0.353, 0, '#b5864e', 0.015);
        if (d === 1) {
          g.fillStyle = '#dbb776';
          g.fill(new Path2D('M-.045 .417L0 .349L.045 .417L0 .396Z'));
        }
        g.restore();
      }
      g.restore();
    }
    g.restore();
  }
  // En un 24 × 24 casi todo el rectángulo de la textura quedaba en el
  // hueco del tablero. Entintar sólo los cuatro listones, en dos tiras
  // con sangre cada uno. La veta y las divisiones cruzan el empalme.
  function veneer(t, cols, rows, margin, cut) {
    const pad = 0.068;
    const w = Math.max(cols, rows) * 0.5 + margin + 2 * pad;
    const h = margin + pad * 2;
    const starts = [
      [margin, margin],
      [cols + margin, margin],
      [cols + margin, rows + margin],
      [margin, rows + margin],
    ];
    const bands = Array.from({ length: 8 }, (_, i) => {
      const side = i >> 1;
      const length = side % 2 ? rows : cols;
      return {
        i,
        side,
        length,
        right: i % 2 === 1,
        x: pad + (i % 2 ? -length * 0.5 : margin),
        y: i * h + pad + margin,
      };
    });
    const s = 454;
    const skin = t.surface(
      'taracea',
      [cols, rows, margin].join('/'),
      w * s,
      8 * h * s,
      (g) => {
        g.fillStyle = '#241711';
        g.fillRect(0, 0, w * s, h * 8 * s);
        for (const { i, side, length, x, y } of bands) {
          g.save();
          g.beginPath();
          g.rect(0, i * h * s, w * s, h * s);
          g.clip();
          g.translate(x * s, y * s);
          rail(g, s, length * s, side, margin * s, true);
          g.restore();
        }
      },
      1
    );
    function printTop(poly, bevel, kind) {
      const outer = margin - bevel;
      const d = cut - bevel * (2 - Math.SQRT2);
      const m = outer - d * 0.5;
      for (const { side, length: L, right, x, y } of bands) {
        const [u, v] = starts[side];
        const c = [1, 0, -1, 0][side],
          b = [0, 1, 0, -1][side];
        const span = right
          ? [
              [L * 0.5, 0],
              [L * 0.5, -outer],
              [L + outer - d, -outer],
              [L + m, -m],
              [L, 0],
            ]
          : [
              [0, 0],
              [-m, -m],
              [d - outer, -outer],
              [L * 0.5, -outer],
              [L * 0.5, 0],
            ];
        const vertices = span.map(([a, k]) =>
          vec(u + c * a - b * k, v + b * a + c * k, 0)
        );
        const coords = span.map(([a, k]) => ({
          x: (x + a) / w,
          y: (y + k) / (8 * h),
        }));
        poly(vertices, vec(0, 0, 1), coords, kind);
      }
    }
    return { skin, printTop };
  }
  // Una matriz única de tipos permite conservar los trazos finos en los
  // veinticuatro tramos de cada larguero sin agrandar la textura del mueble.
  function graduations(t, nx = view.cols, ny = view.rows) {
    const { cols, rows, portrait } = view;
    const b = widthFor(cols, rows);
    const sheetRows = Math.ceil((2 * ladoMaximo) / 8);
    const type = t.surface(
      'tipos-canto',
      document.fonts.status,
      1152,
      sheetRows * 96,
      (g) => {
        const face = blend(g, 0, 0, 0, 94, [
          '#a88e65',
          '#faebbc',
          '#dcbf80',
          '#978054',
        ]);
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        g.font = '600 74px "Cinzel de clase",Georgia,serif';
        for (let i = 0; i < 2 * ladoMaximo; i++) {
          g.save();
          const value =
            i < ladoMaximo
              ? String.fromCharCode(65 + i)
              : String(i - ladoMaximo + 1);
          const metrics = g.measureText(value);
          g.translate((i % 8) * 144, Math.floor(i / 8) * 96);
          const y =
            48 +
            (metrics.actualBoundingBoxAscent -
              metrics.actualBoundingBoxDescent) *
              0.5;
          g.fillStyle = '#080604';
          g.fillText(value, 70.5, y - 2.5, 102);
          g.fillStyle = face;
          g.fillText(value, 72, y, 102);
          g.restore();
        }
      },
      1
    );
    const mesh = t.mesh(
      'coordenadas/' + [cols, rows, portrait, nx, ny].join('/'),
      (poly) => {
        const imprint = (x, y, n, side = false) => {
          const width = side
            ? n < ladoMaximo
              ? 0.414
              : n < ladoMaximo + 9
                ? 0.513
                : 0.383
            : 0.578;
          const height = side ? (n < ladoMaximo + 9 ? 0.493 : 0.406) : 0.392;
          const quad = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ];
          const escala = Math.min(1, (side ? rows / ny : cols / nx) / (.74*b));
          const points = quad.map(([i, j]) => {
            const u = (i - 0.5) * b * width * escala,
              v = (j - 0.5) * b * height * escala;
            return vec(x + u, y + v, 0.0019);
          });
          poly(
            points,
            vec(0, 0, 1),
            quad.map(([i, j]) => ({
              x: ((n % 8) + i) / 8,
              y: (Math.floor(n / 8) + j) / sheetRows,
            })),
            16
          );
        };
        for (let i = 0; i < nx; i++) {
          const key = portrait ? ladoMaximo + nx - 1 - i : i;
          const x = ((i + 0.5) * cols) / nx;
          imprint(x, -b * 0.276, key);
          imprint(x, rows + b * 0.276, key);
        }
        for (let i = 0; i < ny; i++) {
          const key = portrait ? ny - 1 - i : ladoMaximo + i;
          const y = ((i + 0.5) * rows) / ny;
          imprint(-b * 0.276, y, key, true);
          imprint(cols + b * 0.276, y, key, true);
        }
      }
    );
    t.add(mesh, type, vec(0, 0, height), undefined, { noShadow: true });
  }
  // La guarnición está construida en anchos de listón. Los brazos se
  // reflejan en la bisectriz y acaban en punta sobre el centro de la veta.
  const clasp = (() => {
    const wing = [{ x: 1.425, y: -0.745 }];
    function q(ax, ay, bx, by, n = 9) {
      const o = wing.at(-1);
      for (let j = 1; j <= n; j++) {
        const u = j / n,
          v = 1 - u;
        wing.push({
          x: v * v * o.x + 2 * v * u * ax + u * u * bx,
          y: v * v * o.y + 2 * v * u * ay + u * u * by,
        });
      }
    }
    q(1.31, -0.569, 1.102, -0.575);
    q(0.872, -0.584, 0.748, -0.493);
    q(0.652, -0.409, 0.502, -0.415);
    q(0.132, -0.419, -0.105, -0.105, 16);
    return [
      { x: -0.928, y: 1.194 },
      { x: -0.928, y: -0.478 },
      { x: -0.478, y: -0.928 },
      { x: 1.194, y: -0.928 },
      ...wing,
      ...wing
        .slice(0, -1)
        .reverse()
        .map(({ x, y }) => ({ x: y, y: x })),
    ];
  })();
  function escutcheon(g, x, y, s, rot, raised = false) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.scale(s * rim, s * rim);
    const contour = new Path2D();
    for (const p of clasp) contour.lineTo(p.x, p.y);
    contour.closePath();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.lineWidth = 0.043;
    g.strokeStyle = '#25140d';
    g.stroke(contour);
    g.clip(contour);
    g.fillStyle = blend(g, -0.7, -0.85, 0.78, 0.85, [
      '#6e4524',
      '#b0864a',
      '#825c32',
      '#d6ae6e',
      '#513119',
    ]);
    g.fill(contour);
    g.lineWidth = 0.113;
    g.strokeStyle = '#372112';
    g.stroke(contour);
    g.lineWidth = 0.071;
    g.strokeStyle = blend(g, -0.8, -1, 1, 0.12, brass);
    g.stroke(contour);
    // Foso de esmalte y dos palmetas de hilo entorchado. Ninguna llega
    // al asiento del remache ni a la roseta central.
    const inset = new Path2D(
      'M-.829 .932 L-.829-.425 L-.425-.829 H.94 Q.809-.777 .749-.673 Q.68-.563 .42-.563 Q-.093-.54-.193-.193 Q-.54-.093-.563 .42 Q-.563 .68-.673 .749 Q-.777 .809-.829 .932Z'
    );
    g.fillStyle = blend(g, -0.84, -0.9, 0.65, 0.38, [
      '#112421',
      '#26413a',
      '#132924',
      '#426351',
      '#192926',
    ]);
    g.fill(inset);
    g.lineWidth = 0.021;
    g.strokeStyle = '#e7c181';
    g.stroke(inset);
    for (const reflect of [false, true]) {
      g.save();
      if (reflect) g.transform(0, 1, 1, 0, 0, 0);
      const steel = blend(g, -0.25, -0.8, 0.93, -0.62, brass);
      const scroll = new Path2D(
        'M-.395-.788 C-.09-.78 .13-.738 .34-.71 Q.54-.68 .745-.77 M-.291-.708 Q-.075-.574 .175-.67'
      );
      burin(g, scroll, steel, 0.017);
      for (const [a, b, c, k] of [
        [-0.19, -0.736, 0.23, 0.9],
        [0.014, -0.754, 0.084, 0.88],
        [0.33, -0.707, -0.16, 0.85],
      ]) {
        g.save();
        g.translate(a, b);
        g.rotate(c);
        g.scale(k, k);
        g.fillStyle = steel;
        g.fill(new Path2D('M0 0 Q.122-.105 .317-.023 Q.128 .042 0 0Z'));
        g.restore();
      }
      g.strokeStyle = '#46321e';
      g.lineWidth = 0.025;
      g.stroke(new Path2D('M.025-.381 Q.252-.50 .51-.49 Q.751-.497 .885-.64'));
      g.strokeStyle = '#e4c384';
      g.lineWidth = 0.014;
      g.stroke(
        new Path2D('M.025-.354 Q.252-.483 .51-.47 Q.751-.477 .885-.616')
      );
      g.restore();
    }
    if (!raised) {
      rosette(g, -0.477, -0.477, 0.28);
      rivet(g, 1.106, -0.752, 0.083, true);
      rivet(g, -0.752, 1.106, 0.083, true);
    }
    g.restore();
  }
  function top(g, W, H, s, raised = false) {
    const b = s * (raised ? widthFor(view.cols, view.rows) : rim);
    g.save();
    chamfer(g, -b, -b, W + 2 * b, H + 2 * b, (cut / rim) * b);
    g.clip();
    g.fillStyle = '#23170e';
    g.fillRect(-b, -b, W + 2 * b, H + 2 * b);
    const corners = [
      [0, 0, W],
      [W, 0, H],
      [W, H, W],
      [0, H, H],
    ];
    for (const [i, [x, y, l]] of corners.entries()) {
      g.save();
      g.translate(x, y);
      g.rotate((i * Math.PI) / 2);
      rail(g, s, l, i, b, raised);
      g.restore();
    }
    if (!raised)
      for (const [i, [x, y]] of corners.entries())
        escutcheon(g, x, y, s, (i * Math.PI) / 2);
    g.restore();
  }
  function mount(g, W, H, s) {
    const b = s * rim;
    // Profundidad del rebajo, a ras de la tapa. La sombra queda en la ranura.
    g.save();
    const shadow = 0.038 * s;
    chamfer(
      g,
      -b - shadow,
      -b - shadow,
      W + 2 * b + 2 * shadow,
      H + 2 * b + 2 * shadow,
      cut * s + shadow * 0.45
    );
    g.fillStyle = '#170f0b';
    g.shadowColor = '#080706db';
    g.shadowBlur = s * 0.104;
    g.shadowOffsetX = s * 0.014;
    g.shadowOffsetY = s * 0.037;
    g.fill();
    g.shadowColor = 'transparent';
    g.lineWidth = 0.008 * s;
    g.strokeStyle = blend(g, 0, 0, W * 0.4, H, [
      '#452d1c',
      '#714d31',
      '#b87d51',
    ]);
    g.stroke();
    g.restore();
    top(g, W, H, s);
  }
  return {
    widthFor,
    veneer,
    graduations,
    get rim() {
      return widthFor(view.cols, view.rows);
    },
    get cut() {
      return (cut * this.rim) / rim;
    },
    height,
    base,
    brass,
    blend,
    burin,
    rosette,
    rivet,
    top,
    mount,
    inlay,
    compassRose,
    clasp,
    escutcheon,
  };
})();
drawFrame = tallerNogal.mount;
ashSprig = (...args) => {
  if (!camaraLibre.imprimiendo) tallerNogal.inlay(...args);
};
compass = (...args) => {
  if (!camaraLibre.imprimiendo) tallerNogal.compassRose(...args);
};
