// El herbario del Canvas conserva el pivote, contorno y obstrucción de la
// ilustración original. Las ramas y hojas se construyen en coordenadas locales
// del árbol. Ninguna cara gira con el observador.
function tallarHerbario({ polar, branch }) {
  const { tube, orb } = volumen;
  const uv = (p) => ({ x: 0.5 + p.x, y: 0.5 + p.y });
  function leaf(poly, vs, n, k) {
    poly(vs, n, vs.map(uv), k);
  }
  function seedOf(form) {
    let s = 243763 + form * 265627;
    return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  const along = (a, b, u) => a.scale(1 - u).vadd(b.scale(u));
  function roots(poly, foot, random, palm, simple) {
    const count = simple ? 5 : 9;
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count + 0.18 * random(),
        r = 0.077 + (palm ? 0.036 : 0.105) * random();
      const p = foot.vadd(polar(r * 0.74, a + 0.17, 0.021));
      branch(
        poly,
        [foot.vadd(vec(0, 0, 0.097)), p, foot.vadd(polar(r, a, 0.002))],
        [0.038, 0.017, 0.002],
        simple ? 4 : 6
      );
    }
  }
  function leader(f, z) {
    return vec(
      0.018 * Math.sin(z * 7.4 + f) * z,
      0.014 * Math.sin(z * 6.7 + 1.23 * f) * z,
      z
    );
  }
  // Ramificación verticilada. Cada piso se abre por debajo del anterior.
  function spruce(poly, form, simple, foliage) {
    const random = seedOf(form);
    if (!foliage) {
      const zz = [-0.015, 0.04, 0.16, 0.29, 0.45, 0.65, 0.78, 0.9, 0.998];
      branch(
        poly,
        zz.map((z) => leader(form, z)),
        [0.084, 0.069, 0.043, 0.039, 0.037, 0.029, 0.019, 0.011, 0.002],
        simple ? 6 : 11
      );
      roots(poly, vec(0, 0, 0), seedOf(form + 4), false, simple);
      for (let i = 0; i < 5; i++) {
        const s = leader(form, 0.108 + i * 0.036);
        const dir = polar(0.071 + 0.03 * (i % 3), 2.399 * i + form, 0.019);
        branch(
          poly,
          [s, s.vadd(dir.scale(0.84)), s.vadd(dir).vadd(vec(0, 0, 0.015))],
          [0.012, 0.007, 0.003],
          5
        );
      }
    }
    const levels = simple ? 6 : 8;
    for (let layer = 0; layer < levels; layer++) {
      const u = layer / (levels - 1),
        z = 0.343 + 0.602 * u;
      const count = Math.floor(mix(simple ? 8 : 10, 5, u));
      const size =
        (0.354 * (1 - 0.962 * u ** 1.16) + 0.058) * (0.954 + 0.074 * random());
      for (let j = 0; j < count; j++) {
        const a =
          (tau * (j + 0.22 * random())) / count + layer * 2.399 + form * 0.28;
        const origin = leader(form, z + 0.045 * (random() - 0.5));
        const radius = size * (0.763 + 0.421 * random());
        const sag = 0.156 + 0.233 * random() - 0.229 * u;
        const bend = 0.42 * (random() - 0.5);
        const branchPoint = (t) => {
          const s =
            0.027 * t * t * t -
            radius * (0.186 * Math.sin(Math.PI * t) + t * sag);
          return origin.vadd(polar(radius * t, a + bend * t, s));
        };
        if (!foliage) {
          if (!simple || layer < 3)
            branch(
              poly,
              [
                origin,
                branchPoint(0.36),
                branchPoint(0.68),
                branchPoint(0.944),
              ],
              [0.016 * (1 - u * 0.58), 0.011, 0.006, 0.0018],
              simple ? 4 : 5
            );
          continue;
        }
        // El raquis tiene grosor. Las ramillas de los dos lados descienden
        // y vuelven a alzarse en el extremo, con distinta longitud y caída.
        const n = simple ? 4 : 7;
        for (let i = 0; i < n; i++) {
          const t = i / n,
            m = (i + 0.5) / n,
            e = (i + 1) / n;
          const one = branchPoint(t),
            two = branchPoint(e);
          const base = one.vadd(vec(0, 0, 0.018 + 0.022 * (1 - t)));
          const tip = two.vadd(vec(0, 0, 0.018 + 0.022 * (1 - e)));
          const height = 0.013 + 0.041 * (1 - u);
          const span =
            (0.26 + 0.065 * Math.sin(i * 12.69 + j * 2.14)) *
            (0.102 + radius) *
            (0.52 + 0.48 * Math.sin(Math.PI * m));
          for (const d of [-1, 1]) {
            const phi = a + bend * m;
            const side = polar(
              span * d * 0.47,
              phi + Math.PI * 0.5,
              -height * 0.7
            );
            const reach = branchPoint(m + 0.13 * (1 - 0.53 * u));
            const end = reach.vadd(side);
            const crown = unit(polar(0.71 * d, phi + Math.PI * 0.5, 1.06));
            const rake = span * 0.43;
            const wing = base.vadd(side.scale(0.93));
            leaf(
              poly,
              [one, wing, end, two],
              unit(polar(0.68 * d, phi + Math.PI * 0.5, -0.51)),
              46
            );
            leaf(poly, [base, wing, end, tip], crown, layer === 0 ? 47 : 48);
            if (simple) continue;
            const prong = polar(
              rake,
              phi + 0.6 * d,
              height * 0.37 * (1 + Math.sin(layer + i * 5.12))
            );
            const ridge = along(wing, end, 0.59).vadd(vec(0, 0, height * 0.31));
            leaf(poly, [wing, ridge.vadd(prong), end], crown, 47);
            const bud = along(base, tip, 0.45).vadd(
              polar(
                0.029 + 0.017 * Math.sin(j * 4.75 + i),
                phi + d * 0.4,
                height * 0.68
              )
            );
            leaf(poly, [base, bud, tip], crown, 48);
            leaf(
              poly,
              [wing, bud, base],
              unit(crown.vadd(vec(0, 0, 0.26))),
              47
            );
          }
        }
      }
    }
    if (foliage) {
      const o = leader(form, 0.957);
      for (let i = 0; i < 11; i++) {
        const a = i * 2.399 + form;
        const c = polar(0.035, a, 0);
        const tip = o.vadd(polar(0.054 - 0.004 * i, a, 0.071 + i * 0.005));
        leaf(
          poly,
          [o.vadd(c), tip, o.vadd(polar(0.032, a + 0.99, 0))],
          unit(polar(0.63, a, 0.89)),
          48
        );
      }
    }
  }
  // Nervios medidos en A1 y C1. Cada par da la punta y el control central
  // en la lámina cuadrada. La base queda siempre en el cuello del tronco.
  const spines = [
    // extremo, curvatura lateral, semiancho, altura de la bóveda y caída
    [-0.357, -0.405, 0.058, 0.085, 0.169, -0.036],
    [-0.069, -0.287, -0.012, 0.049, 0.142, 0.028],
    [0.122, -0.428, -0.003, 0.075, 0.169, -0.027],
    [0.492, -0.27, -0.061, 0.094, 0.173, -0.075],
    [0.493, 0.222, 0.018, 0.091, 0.156, -0.161],
    [0.142, 0.177, -0.007, 0.034, 0.05, -0.094],
    [-0.001, 0.442, 0.016, 0.086, 0.164, -0.157],
    [-0.292, 0.238, -0.047, 0.078, 0.115, -0.024],
    [-0.205, 0.051, 0.009, 0.036, 0.041, -0.158],
    [-0.356, -0.114, -0.042, 0.068, 0.106, -0.144],
  ];
  function palmSpine(row, t, border) {
    const [ex, ey, bend, w, h, d] = row,
      l = Math.hypot(ex, ey);
    const sin = Math.sin(Math.PI * t);
    const k = sin * bend;
    const spread =
      border * w * (0.143 * (1 - t) + Math.pow(Math.max(0, sin), 0.63));
    const drop = Math.abs(spread) * (0.57 + 0.17 * Math.sin(6.6 * t));
    return vec(
      ex * t - ((k + spread) * ey) / l,
      ey * t + ((k + spread) * ex) / l,
      0.684 + sin * h + t * d - drop + 0.016 * spread * Math.sin(34 * t)
    );
  }
  function palm(poly, form, simple, foliage) {
    const random = seedOf(form);
    const stem = (t) =>
      vec(
        -0.044 * Math.sin(t * 3.14),
        0.037 * Math.sin(t * 5.6) * Math.sin(t * 3.14),
        t * 0.683
      );
    if (!foliage) {
      const n = simple ? 8 : 17;
      const path = Array.from({ length: n + 1 }, (_, i) => stem(i / n));
      branch(
        poly,
        path,
        path.map(
          (p, i) =>
            0.031 +
            0.012 * (1 - i / n) +
            0.024 * Math.exp(-i * 0.62) +
            0.009 * (i / n) ** 8
        ),
        simple ? 7 : 11
      );
      roots(poly, vec(0, 0, 0), random, true, simple);
      for (let i = 1; i < n; i++) {
        const s = i / n,
          p = stem(s),
          r = 0.035 + 0.012 * (1 - s);
        branch(
          poly,
          [p.vadd(vec(-0.002, 0, -0.021)), p, p.vadd(vec(0.002, 0, 0.011))],
          [r - 0.006, r + 0.006, r - 0.002],
          simple ? 7 : 10
        );
      }
      for (let i = 0; i < 8; i++) {
        const p = polar(0.041, i * 2.399, 0.633 + random() * 0.048);
        orb(poly, p, 0.024, 71, 1.23);
      }
      return;
    }
    const n = simple ? 8 : 18;
    for (const [i, row] of spines.entries()) {
      const a = Math.atan2(row[1], row[0]);
      const segments = simple ? 1 : 3;
      for (const d of [-1, 1]) {
        for (let j = 0; j < n; j++) {
          const t = j / n,
            r = (j + 1) / n;
          for (let k = 0; k < segments; k++) {
            const v = (d * k) / segments,
              w = (d * (k + 1)) / segments;
            const points = [
              palmSpine(row, t, v),
              palmSpine(row, t, w),
              palmSpine(row, r, w),
              palmSpine(row, r, v),
            ];
            const norm = unit(
              polar(0.56 * d, a + Math.PI * 0.5, 1.04).vadd(
                polar((r - 0.5) * 1.26, a, 0)
              )
            );
            leaf(
              poly,
              points,
              norm,
              k === segments - 1 && segments > 1 ? 47 : 48
            );
          }
        }
      }
      if (!simple) {
        const center = Array.from({ length: n + 1 }, (_, j) =>
          palmSpine(row, j / n, 0)
        );
        const rib = (vs, ns) => poly(vs, ns, vs.map(uv), 48);
        tube(rib, center, (j) => 0.004 * (1 - j / n) + 0.0008, 48, 5);
      }
    }
  }
  // Silueta de los tres olmos del catálogo local. Las coordenadas de las
  // horquillas se midieron en la lámina de 500 px. La altura de cada codo
  // está en centésimas del diámetro de la copa. El grosor decrece por rama.
  const crown = [
    [
      [250, 251, 48],
      [266, 223, 56],
      [257, 207, 62],
      [279, 179, 67],
      [256, 137, 72],
      [225, 98, 78],
      [231, 77, 83],
      [216, 24, 90],
    ],
    [
      [261, 268, 42],
      [291, 260, 52],
      [327, 238, 54],
      [351, 210, 61],
      [339, 178, 65],
      [319, 152, 67],
      [311, 113, 71],
    ],
    [
      [317, 238, 55],
      [348, 230, 59],
      [372, 210, 65],
      [393, 204, 67],
      [430, 220, 69],
      [462, 224, 70],
      [481, 239, 72],
    ],
    [
      [263, 267, 39],
      [300, 285, 45],
      [330, 301, 52],
      [355, 331, 54],
      [383, 341, 56],
      [410, 326, 59],
      [437, 301, 63],
    ],
    [
      [335, 308, 52],
      [356, 347, 55],
      [377, 365, 61],
      [420, 387, 63],
      [441, 394, 66],
      [472, 389, 69],
    ],
    [
      [244, 267, 41],
      [268, 291, 46],
      [296, 325, 54],
      [323, 354, 56],
      [337, 390, 63],
      [359, 409, 65],
      [395, 465, 71],
    ],
    [
      [251, 269, 41],
      [277, 294, 49],
      [252, 337, 55],
      [249, 358, 59],
      [263, 387, 64],
      [257, 410, 67],
      [228, 441, 71],
      [221, 474, 72],
    ],
    [
      [248, 266, 48],
      [244, 310, 55],
      [219, 348, 58],
      [175, 383, 66],
      [142, 405, 69],
    ],
    [
      [240, 267, 41],
      [220, 249, 50],
      [184, 270, 53],
      [144, 294, 58],
      [101, 291, 65],
      [75, 269, 67],
      [37, 279, 70],
    ],
    [
      [182, 270, 53],
      [157, 256, 57],
      [139, 235, 61],
      [104, 218, 63],
      [76, 201, 65],
    ],
    [
      [240, 264, 42],
      [219, 224, 51],
      [193, 198, 55],
      [168, 183, 63],
      [138, 179, 67],
      [125, 162, 72],
      [86, 145, 78],
    ],
    [
      [246, 267, 43],
      [225, 242, 49],
      [202, 221, 56],
      [183, 181, 64],
      [153, 151, 72],
      [122, 91, 78],
    ],
  ];
  const offshoots = [
    [0, 5, [213, 58, 81], [182, 50, 83], [167, 33, 86]],
    [0, 3, [289, 173, 68], [268, 155, 73], [244, 149, 75], [231, 113, 76]],
    [0, 4, [259, 111, 75], [273, 89, 80]],
    [1, 3, [366, 182, 65], [368, 168, 67], [386, 151, 71]],
    [1, 4, [341, 159, 68], [355, 137, 70]],
    [1, 2, [359, 248, 60], [375, 243, 62]],
    [2, 3, [414, 188, 69], [430, 163, 74], [456, 159, 76]],
    [2, 4, [446, 216, 71], [468, 196, 75]],
    [2, 3, [406, 218, 67], [415, 239, 70], [430, 250, 72]],
    [3, 2, [364, 295, 58], [392, 308, 61], [408, 302, 63]],
    [3, 5, [422, 344, 62], [454, 355, 67]],
    [4, 2, [390, 382, 62], [398, 399, 67], [426, 408, 69]],
    [5, 4, [327, 415, 65], [316, 445, 66]],
    [5, 4, [358, 398, 64], [378, 415, 68]],
    [5, 3, [313, 398, 61], [278, 400, 64]],
    [5, 4, [336, 431, 68], [345, 480, 72]],
    [6, 5, [276, 428, 71], [285, 454, 73]],
    [6, 2, [230, 354, 58], [203, 370, 60]],
    [7, 2, [219, 372, 63], [222, 421, 67]],
    [7, 1, [210, 328, 57], [183, 337, 59]],
    [8, 3, [127, 333, 64], [106, 380, 67]],
    [8, 3, [113, 322, 62], [78, 352, 67]],
    [8, 5, [51, 261, 70], [34, 243, 75]],
    [9, 3, [97, 199, 67], [76, 164, 72]],
    [10, 4, [118, 178, 70], [99, 194, 71]],
    [10, 2, [186, 160, 63], [174, 129, 67], [161, 111, 72]],
    [10, 2, [170, 213, 60], [148, 204, 64]],
    [11, 3, [192, 146, 69], [210, 109, 75]],
  ];
  function splinter(poly, o, a, h, phase) {
    const n = poly.lean ? 4 : 6;
    let prev = null;
    for (const [z, r, bend] of [
      [0, 0.078, 0],
      [0.153, 0.171, -0.061],
      [0.34, 0.154, 0.07],
      [0.51, 0.114, 0.1],
      [0.67, 0.065, 0.028],
      [0.81, 0.046, -0.057],
      [1, 0.002, 0.11],
    ]) {
      const offset = polar(h * bend, a, h * z);
      const ring = Array.from({ length: n }, (_, i) => {
        const angle = (i * tau) / n + 0.43 * z;
        const normal = unit(polar(1, angle, 0.4 * z));
        return {
          p: o.vadd(offset).vadd(polar(h * r, angle, 0)),
          n: normal,
          uv: { x: z, y: phase },
        };
      });
      if (prev)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n,
            vs = [prev[i], prev[j], ring[j], ring[i]];
          poly(
            vs.map((v) => v.p),
            vs.map((v) => v.n),
            vs.map((v) => v.uv),
            79
          );
        }
      prev = ring;
    }
  }
  function barren(poly, type, simple, branches) {
    const flame = type === 'fuego',
      burned = type !== 'seco';
    const bark = burned ? (flame ? 78 : 77) : 76;
    const rand = seedOf(31);
    const timber = (path, width, n) => {
      const sides = simple ? Math.min(n, 5) : n;
      const distance = [0];
      for (let i = 1; i < path.length; i++)
        distance.push(distance[i - 1] + path[i].vsub(path[i - 1]).length());
      const initial = Math.abs(path[0].x * 7 + path[0].z * 2) % 1;
      const scale = clamp(width[0] * 9, 0.073, 0.96);
      let index = 0;
      const textured = (vs, ns) => {
        const i = Math.floor(index / sides),
          j = index++ % sides;
        const coord = (d, section) => ({
          x: initial + distance[d] * 1.17,
          y: (section / sides + 0.034 * d) * scale,
        });
        poly(
          vs,
          ns,
          [coord(i, j), coord(i, j + 1), coord(i + 1, j + 1), coord(i + 1, j)],
          bark
        );
      };
      tube(textured, path, (i) => width[i], bark, sides);
    };
    if (!branches) {
      // Fuste ahuecado y retorcido, con contrafuertes que se funden en raíces.
      const stem = [
        vec(0, 0, -0.013),
        vec(-0.023, 0.008, 0.075),
        vec(-0.02, -0.029, 0.184),
        vec(0.022, 0.016, 0.316),
        vec(0.009, 0.028, 0.426),
        vec(-0.006, 0.019, 0.487),
      ];
      timber(stem, [0.112, 0.089, 0.072, 0.068, 0.071, 0.061], 13);
      for (let i = 0; i < (simple ? 5 : 10); i++) {
        const a = i * 2.39996323;
        const path = [
          polar(0.201 + 0.077 * rand(), a + 0.4, 0.003),
          polar(0.138, a + 0.132, 0.018),
          polar(0.09, a, 0.054),
          stem[2].vadd(polar(0.058, a - 0.22, 0)),
          stem[3].vadd(polar(0.051, a + 0.07, 0)),
          stem[4].vadd(polar(0.056, a + 0.52, 0)),
          stem[5].vadd(polar(0.051, a + 0.9, 0.022 + rand() * 0.054)),
        ];
        timber(path, [0.002, 0.021, 0.036, 0.034, 0.027, 0.023, 0.005], 7);
      }
      for (const a of [-0.29, 1.66, 2.77]) {
        const v = vec(-0.002, 0.02, 0.483);
        const incline = v.vadd(polar(0.072, a, 0.183));
        timber(
          [
            v,
            v.vadd(polar(0.063, a - 0.39, 0.079)),
            incline,
            incline.vadd(polar(0.027, a + 0.86, 0.026)),
          ],
          [0.036, 0.025, 0.014, 0.002],
          7
        );
      }
      orb(poly, vec(-0.011, 0.023, 0.496), 0.049, burned ? 64 : 49, 0.41);
      if (flame)
        for (let i = 0; i < 6; i++)
          splinter(
            poly,
            polar(0.027, i * 2.4, 0.496),
            i * 2.39,
            0.117 + 0.117 * rand(),
            1.53 * i
          );
      return;
    }
    const position = ([x, y, z]) =>
      vec((x - 250) / 500, (y - 250) / 500, z * 0.01);
    function spread(points, thickness, secondary = false) {
      const vs = points.map(position);
      const widths = vs.map(
        (v, i) => 0.0016 + thickness * (1 - i / (vs.length - 1)) ** 1.21
      );
      timber(vs, widths, secondary ? 6 : 9);
      for (let i = 1; i < vs.length - 1; i++) {
        const v = vs[i],
          d = unit(v.vsub(vs[i - 1])),
          a = Math.atan2(d.y, d.x);
        const side = a + (i % 2 === 1 ? 1 : -1) * (0.46 + 0.94 * rand());
        const r = (secondary ? 0.027 : 0.039) + 0.032 * rand(),
          turn = v.vadd(polar(0.68 * r, side, 0.019 + 0.009 * rand()));
        const tip = v.vadd(polar(r, side - 0.21, 0.029 + rand() * 0.05));
        if (!simple || (!secondary && i % 2 === 0))
          timber([v, turn, tip], [widths[i] * 0.62, 0.004, 0.00093], 5);
        const energy = 0.063 + 0.113 * rand();
        if (flame && (!secondary || !simple) && i % 2 === 1) {
          splinter(
            poly,
            v.vadd(vec(0, 0, widths[i] * 0.42)),
            side,
            energy * 0.84,
            6 * rand()
          );
          if (!simple)
            splinter(poly, along(v, turn, 0.65), a, energy * 0.69, 6 * rand());
        }
      }
    }
    crown.forEach((v, i) =>
      spread(v, i === 0 ? 0.049 : [2, 4, 9].includes(i) ? 0.019 : 0.035)
    );
    for (const [j, point, ...knots] of offshoots)
      spread([crown[j][point], ...knots], 0.01, true);
  }
  function grow(name, form, simple, poly, leaves) {
    if (name === 'seco' || name === 'fuego' || name === 'carbon')
      barren(poly, name, simple || poly.lean, leaves);
    if (name === 'pino') spruce(poly, form, simple || poly.lean, leaves);
    if (name === 'palma') palm(poly, form, simple || poly.lean, leaves);
  }
  function species(name) {
    if (/^local-0[123]-/.test(name))
      return ['seco', 'fuego', 'carbon'][Number(name[7]) - 1];
    if (/^fa-(09|10)-/.test(name)) return 'pino';
    if (/^fa-(11|12)-/.test(name)) return 'palma';
    return null;
  }
  return { grow, species };
}
