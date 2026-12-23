// Escenografía que ya tiene una presencia física en el Patio. El dibujo del
// plano se conserva en las celdas veladas y cuando se ensaya otra escala.
// Las piezas visibles comparten el origen de sus cuerpos en peanas-direccion.
const escenografiaVelada = (() => {
  const { mesa, box, plane, border, tube, orb, ringPath, offset } = volumen;
  let scene = null,
    fog = null;
  function prepare(state) {
    scene = reglaDeCanto.preview ? null : cajonDePaisaje.project(state);
    fuegoDeMesa.prepare(scene);
    fog = new Set((scene?.fog || []).map(([x, y]) => x + ',' + y));
  }
  function raised(a) {
    if (!scene || a.hidden || !camaraLibre.imprimiendo) return false;
    if (a.axis) {
      // El muro que tapa una habitación sigue teniendo una cara visible
      // desde el pasillo. El servidor ya ha recortado los cantos por puesto.
      const h = a.axis === 'h';
      const visible = (x, y) =>
        x >= 0 &&
        y >= 0 &&
        x < scene.cols &&
        y < scene.rows &&
        !fog.has(x + ',' + y);
      if (!visible(a.x, a.y) && !visible(a.x - (h ? 0 : 1), a.y - (h ? 1 : 0)))
        return false;
      return a.kind === 'door' || a.kind === 'wall';
    }
    if (fog.has(a.x + ',' + a.y)) return false;
    if (a.kind === 'chest' || a.kind === 'hazard') return true;
    const art = cartografiaDirigida.grabados;
    return (
      a.kind === 'light' ||
      (a.kind === 'tree' && arboleda.supports(a) && !!art.arbol)
    );
  }
  function angle(a = 0) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return view.portrait
      ? [-s, -c, 0, -c, s, 0, 0, 0, 1]
      : [c, s, 0, -s, c, 0, 0, 0, 1];
  }
  function plate(poly, path, low, high, cut, material, uv) {
    const top = offset(path, -cut);
    plane(poly, [top], high, uv, material);
    border(
      poly,
      top,
      [
        [0, high],
        [cut, high - cut],
        [cut, low + cut],
        [0, low],
      ],
      material,
      false,
      uv
    );
    plane(poly, [top], low, uv, material, vec(0, 0, -1));
  }
  const arca = tallerDeArqueta({ plate, relief });
  // Cada mampuesto corta la textura en una posición distinta. Los pequeños
  // desconchones son parte de la silueta y arrojan su propia sombra.
  const hashStone = (i) => {
    const a = Math.sin(i * 9.462 + 87.134) * 8212.34;
    return a - Math.floor(a);
  };
  function block(poly, x, y, w, d, b, h, seed, bevel = 0.008, mat = 63) {
    const c = Math.min(0.036, d * 0.24, w * 0.19);
    const jitter = (i) => c * (0.36 + hashStone(i + seed * 3.192) * 0.81);
    const p = (u, v) => ({ x: x + u, y: y + v });
    const path = [
      p(jitter(1), 0),
      p(w - jitter(2), 0),
      p(w, jitter(3)),
      p(w, d - jitter(4)),
      p(w - jitter(5), d),
      p(jitter(6), d),
      p(0, d - jitter(7)),
      p(0, jitter(8)),
    ];
    const u = hashStone(seed * 0.87) * 1.3,
      v = hashStone(seed + 1) * 1.2;
    const axis = (t) => ({
      x: t.x * 1.63 + u + 0.17 * t.z,
      y: v + 2.9 * (t.y - 0.967 * t.z),
    });
    plate(poly, path, b, h, Math.min(bevel, (h - b) * 0.21), mat, axis);
  }
  function nail(poly, at, r, mat = 65) {
    // Remaches de baja teselación con punta biselada.
    if (poly.lean) r *= 1.08;
    const n = poly.lean ? 5 : 7;
    const p = (i, t, z) =>
      vec(
        at.x + t * r * Math.cos((tau * i) / n),
        at.y + t * r * Math.sin((tau * i) / n),
        at.z + z * r
      );
    const cap = p(0, 0, 0.68);
    for (let i = 0; i < n; i++) {
      const a = p(i, 1, 0),
        b = p(i + 1, 1, 0),
        c = p(i + 1, 0.74, 0.5),
        d = p(i, 0.74, 0.5);
      const nrm = unit(b.vsub(a).cross(d.vsub(a)));
      poly([a, b, c, d], nrm, null, mat);
      poly([d, c, cap], vec(0, 0, 1), null, mat);
    }
  }
  // Extrusión de un contorno en el plano x,z. Los listones y las dovelas se
  // recortan en el mismo arco, sin una lámina pintada que finja el grosor.
  function relief(poly, shape, y0, y1, mat, grain = 0) {
    const uv = (v) =>
      mat === 62
        ? {
            x: v.z * 1.48 + 0.36 * grain + 0.082,
            y: v.x * 1.85 + grain * 1.14 + v.y,
          }
        : {
            x: 1.75 * v.x + grain,
            y: 3.74 * (v.z + 0.82 * v.y) + grain * 0.763,
          };
    const lower = shape.map(([x, z]) => vec(x, y0, z));
    const upper = shape.map(([x, z]) => vec(x, y1, z));
    const face = (path, normal) => poly(path, normal, path.map(uv), mat);
    face(lower, vec(0, -1, 0));
    face([...upper].reverse(), vec(0, 1, 0));
    for (let i = 0; i < shape.length; i++) {
      const k = (i + 1) % shape.length;
      const side = [lower[i], upper[i], upper[k], lower[k]];
      const tangent = lower[k].vsub(lower[i]);
      face(side, unit(vec(tangent.z, 0, -tangent.x)));
    }
  }
  const bays = tallerDeHuecos({ block, relief, plate, hashStone });
  const lights = tallerDeLuminarias(flame);
  function door(poly) {
    const mid = 0.548,
      span = 0.376;
    const edge = (t) => 0.52 - 0.26 * (0.59 * t + 0.41 * t * t);
    const arch = (x) => edge(Math.abs(x - mid) / span);
    const size = (2 * span) / 8;
    for (let i = 0; i < 8; i++) {
      const l = mid - span + i * size + 0.0013,
        r = l + size - 0.0026;
      const d = 0.031 + hashStone(i) * 0.005;
      relief(
        poly,
        [
          [l, 0.007],
          [r, 0.007],
          [r, arch(r)],
          [l, arch(l)],
        ],
        -d,
        d,
        62,
        i * 0.097
      );
    }
    // Dovelas de piedra, dos arquivoltas de hierro y una clave romboidal.
    for (const sign of [-1, 1]) {
      const point = (t, off) => [
        mid + sign * (t * span + off * (0.35 * t + 0.28)),
        edge(t) + off * (1 - t * 0.32),
      ];
      for (let i = 0; i < 6; i++) {
        const a = i / 6 + 0.002,
          b = (i + 1) / 6 - 0.002;
        const arc = (u, v) => {
          const line = [point(a, u), point(b, u), point(b, v), point(a, v)];
          return sign < 0 ? line.reverse() : line;
        };
        const d = 0.055 + 0.005 * hashStone(i + sign);
        relief(poly, arc(0.003, 0.071), -d, d, 63, i * 0.171 + sign);
        relief(poly, arc(-0.015, 0.002), -0.043, 0.043, 64);
      }
    }
    relief(
      poly,
      [
        [mid - 0.034, 0.513],
        [mid, 0.482],
        [mid + 0.034, 0.513],
        [mid + 0.027, 0.58],
        [mid, 0.6],
        [mid - 0.027, 0.58],
      ],
      -0.063,
      0.063,
      63,
      0.32
    );
    for (const s of [-1, 1]) {
      const front = (shape, lo, hi, mat) =>
        relief(poly, shape, s === 1 ? lo : -hi, s === 1 ? hi : -lo, mat);
      for (const h of [0.066, 0.231]) {
        front(
          [
            [0.169, h - 0.027],
            [0.252, h - 0.015],
            [0.836, h - 0.015],
            [0.869, h - 0.022],
            [0.915, h],
            [0.869, h + 0.022],
            [0.836, h + 0.015],
            [0.252, h + 0.015],
            [0.169, h + 0.027],
          ],
          0.032,
          0.044,
          64
        );
        for (let i = 0; i < 6; i++) {
          const x = 0.217 + i * 0.128;
          tube(
            poly,
            [vec(x, 0.043 * s, h), vec(x, 0.051 * s, h)],
            0.008,
            65,
            6
          );
        }
      }
      front(
        [
          [0.761, 0.19],
          [0.794, 0.145],
          [0.761, 0.1],
          [0.728, 0.145],
        ],
        0.033,
        0.048,
        64
      );
      tube(
        poly,
        [vec(0.761, 0.044 * s, 0.15), vec(0.761, 0.075 * s, 0.15)],
        0.013,
        65,
        7
      );
      const ring = Array.from({ length: 15 }, (_, j) => {
        const a = (tau * j) / 14;
        return vec(
          0.761 + 0.035 * Math.sin(a),
          s * (0.064 - 0.008 * Math.cos(a)),
          0.12 + 0.038 * Math.cos(a)
        );
      });
      tube(poly, ring, 0.0076, 64, 6);
    }
  }
  function stonework(poly, variant = 0) {
    const dark = (p) => ({ x: p.x, y: p.y });
    plate(
      poly,
      box(0.924, 0.067, 0.006, 0.038, -0.0335),
      -0.01,
      0.178,
      0.003,
      66,
      dark
    );
    const seed = variant * 19;
    const breaks = [
      [0.044, 0.269, 0.525, 0.731, 0.956],
      [0.044, 0.162, 0.384, 0.627, 0.865, 0.956],
      [0.044, 0.257, 0.548, 0.725, 0.956],
      [0.044, 0.201, 0.431, 0.68, 0.85, 0.956],
    ];
    for (let j = 0; j < 4; j++) {
      const cuts = breaks[j];
      for (let i = 0; i < cuts.length - 1; i++) {
        const k = seed + j * 17 + i;
        const r = hashStone(k);
        const x = cuts[i] + 0.0015,
          w = cuts[i + 1] - x - 0.001;
        let h = 0.062;
        if (j === 3) {
          const eroded =
            variant === 1 ? i > 1 : variant === 2 ? i < 2 : i === 2 || i === 3;
          if (eroded && r < 0.6) continue;
          h = (eroded ? 0.026 : 0.059) + 0.019 * r;
        }
        const b = 0.004 + j * 0.061,
          d = (j === 0 ? 0.064 : 0.052) + 0.012 * hashStone(k + 0.8);
        block(poly, x, -d, w, d * 2, b, b + h, k, 0.008 + r * 0.004);
      }
    }
    if (!poly.lean)
      for (let i = 0; i < 6; i++) {
        const x = 0.123 + 0.73 * hashStone(i + seed + 0.24),
          d = 0.014 + 0.018 * hashStone(i + 0.17);
        block(
          poly,
          x - d,
          (i % 2 ? 0.067 : -0.067) - d * 0.74,
          2 * d,
          1.48 * d,
          -0.002,
          0.009 + 0.019 * hashStone(i + seed + 0.15),
          i + seed,
          0.004
        );
      }
  }
  function pier(poly, tall = false) {
    const square = (r, z0, z1, k) =>
      block(poly, -r, -r, r * 2, r * 2, z0, z1, k);
    square(0.078, -0.01, 0.047, 8);
    for (let i = 0; i < 3; i++)
      square(
        0.061 + 0.002 * (i % 2),
        0.047 + i * 0.068,
        0.114 + i * 0.068,
        i + 1
      );
    square(0.069, 0.251, 0.285, 5);
    square(0.076, 0.284, 0.316, 6);
    if (tall) {
      square(0.054, 0.316, 0.337, 91);
      const pt = (n) =>
        vec(
          Math.cos((n * Math.PI) / 2 + 0.785) * 0.062,
          Math.sin((n * Math.PI) / 2 + 0.785) * 0.062,
          0.334
        );
      const cap = vec(0, 0, 0.41);
      for (let i = 0; i < 4; i++) {
        const a = pt(i),
          b = pt(i + 1);
        poly([a, b, cap], unit(b.vsub(a).cross(cap.vsub(a))), null, 64);
      }
    }
  }
  function torch(poly) {
    // Un hogar abierto. Los travesaños dejan ver la brasa por los dos lados.
    block(poly, -0.183, -0.174, 0.366, 0.348, 0.001, 0.057, 12, 0.013);
    block(poly, -0.142, -0.133, 0.284, 0.266, 0.054, 0.144, 37, 0.015);
    block(poly, -0.169, -0.161, 0.338, 0.322, 0.14, 0.192, 78, 0.012);
    const lathe = (p, m) => farolDeMesa.lathe(poly, p, m, poly.lean ? 10 : 17);
    const iron = 64;
    lathe(
      [
        [0, 0.201],
        [0.106, 0.201],
        [0.125, 0.219],
        [0.126, 0.238],
        [0.111, 0.241],
        [0, 0.227, 66],
      ],
      iron
    );
    lathe(
      [
        [0.113, 0.223],
        [0.123, 0.217],
        [0.131, 0.219, 65],
        [0.133, 0.247],
        [0.128, 0.25],
        [0.114, 0.246],
      ],
      iron
    );
    lathe(
      [
        [0.145, 0.307],
        [0.155, 0.304],
        [0.16, 0.332],
        [0.157, 0.339, 65],
        [0.144, 0.339],
        [0.145, 0.307],
      ],
      iron
    );
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10;
      const at = (d, h) => vec(Math.cos(a) * d, Math.sin(a) * d, h);
      const points = [at(0.113, 0.213), at(0.128, 0.254), at(0.151, 0.326)];
      if (i % 2 === 0)
        points.push(at(0.152, 0.364), at(0.161, 0.38), at(0.177, 0.384));
      tube(poly, points, (k) => (k === 4 ? 0.006 : 0.0124), iron, 7);
      if (!poly.lean)
        tube(poly, [at(0.158, 0.322), at(0.168, 0.322)], 0.0078, 65, 6);
      if (i % 2 === 0)
        tube(
          poly,
          [at(0.141, 0.195), at(0.109, 0.201), at(0.107, 0.222)],
          0.012,
          iron,
          6
        );
      const c = at(0.075, 0.243 + 0.012 * hashStone(10 + i));
      nail(poly, c, 0.031, i % 3 === 0 ? 66 : 68);
    }
    nail(poly, vec(0, 0, 0.235), 0.061, 68);
  }
  function flame(poly) {
    // Cada lengua gira en torno a un corazón de carbón y penetra el
    // siguiente estrato. La cesta permanece inmóvil cuando cambia la llama.
    const count = poly.lean ? 5 : 8;
    for (let j = 0; j < count; j++) {
      const a = 2.39996323 * j,
        seed = hashStone(j * 13.1),
        reach = j === 0 ? 0.391 : 0.136 + seed * 0.182;
      const width = j === 0 ? 0.077 : 0.028 + 0.025 * hashStone(j * 1.53);
      const radius = j === 0 ? 0 : 0.062 + 0.026 * seed;
      const segments = poly.lean ? 6 : 9;
      let previous = null;
      for (const [h, r, s, side] of [
        [0, 0.5, 0, 0],
        [0.13, 0.91, 0.08, 0.2],
        [0.24, 1, 0.05, 0.19],
        [0.399, 0.76, 0.14, -0.27],
        [0.58, 0.65, 0.42, -0.57],
        [0.73, 0.4, 0.68, 0.08],
        [0.865, 0.24, 0.63, 0.24],
        [1, 0, 0.38, -0.1],
      ]) {
        const x =
          radius * Math.cos(a) * (1 - h * 0.83) + width * side + iWind(a, h, s);
        const y = radius * Math.sin(a) * (1 - h * 0.83) + width * (s - 0.1);
        const row = Array.from({ length: segments }, (_, i) => {
          const phi = (tau * i) / segments + a * h;
          const u = Math.cos(phi),
            v = Math.sin(phi),
            w = r * width * (1 + 0.093 * Math.sin(phi * 2 + 3.7 * h));
          return {
            p: vec(x + u * w, y + v * 0.853 * w, 0.232 + h * reach),
            n: unit(vec(u, v, 0.23 + 0.34 * h)),
            uv: { x: h, y: seed },
          };
        });
        if (previous)
          for (let i = 0; i < segments; i++) {
            const k = (i + 1) % segments,
              vs = [previous[i], previous[k], row[k], row[i]];
            poly(
              vs.map((v) => v.p),
              vs.map((v) => v.n),
              vs.map((v) => v.uv),
              41
            );
          }
        previous = row;
      }
    }
    function iWind(a, h, s) {
      return 0.029 * h * h + 0.021 * s * Math.sin(5.2 * h + a);
    }
  }
  // Centros de los cantos con relieve, en las mismas coordenadas de la mesa
  // que la peana. No se consultan muros que el invitado no puede ver.
  const joints = new Set();
  // La medida incluye el cierre y los asideros. Es la misma en el ensayo,
  // el arrastre Libre y el objeto apoyado. Se calcula en los ejes del mapa.
  function footprint(a, angle = 0) {
    if (lights.ghost(a)) return [0.01, 0.01];
    if (a.kind === 'chest') {
      const u = Math.abs(Math.cos(angle)),
        v = Math.abs(Math.sin(angle));
      return [0.26 * u + 0.168 * v, 0.26 * v + 0.168 * u];
    }
    const r = a.kind === 'tree' ? 0.146 : a.style === 'torch' ? 0.118 : 0.19;
    return [r, r];
  }
  function support(a, point, size, yaw) {
    const o = mesa(a);
    const [u, v] = footprint(a, yaw);
    const w = view.portrait ? v : u,
      h = view.portrait ? u : v;
    // Trabajamos sobre los cantos recibidos por el puesto. No desplazar
    // la pieza a causa de una pared que todavía no se ha descubierto.
    const gap = (x, y, edge) =>
      joints.has(x + ',' + y) ? 0.084 : edge ? 0.01 : -0.5;
    const left = gap(o.x - 0.5, o.y, o.x === 0.5);
    const right = gap(o.x + 0.5, o.y, o.x === view.cols - 0.5);
    const top = gap(o.x, o.y - 0.5, o.y === 0.5);
    const bottom = gap(o.x, o.y + 0.5, o.y === view.rows - 0.5);
    // Dejar sitio desde que se coloca el cofre para el barrido posterior
    // de la tapa. También en las esquinas y en vista vertical, sin mover
    // la base al abrir ni separar innecesariamente el frente de una pared.
    const rear = a.kind === 'chest' ? 0.145 : 0;
    const back = rear
      ? volumen.matrix(vec(0, -rear, 0), angle(yaw))
      : { x: 0, y: 0 };
    const k = Math.min(
      size,
      (1 - left - right) / (2 * w + Math.abs(back.x)),
      (1 - top - bottom) / (2 * h + Math.abs(back.y))
    );
    point.x = clamp(
      point.x,
      o.x - 0.5 + left + (w - Math.min(0, back.x)) * k,
      o.x + 0.5 - right - (w + Math.max(0, back.x)) * k
    );
    point.y = clamp(
      point.y,
      o.y - 0.5 + top + (h - Math.min(0, back.y)) * k,
      o.y + 0.5 - bottom - (h + Math.max(0, back.y)) * k
    );
    return k;
  }
  // El alfiler de Medir debe conocer la esquina que ocupa la miniatura.
  const occupiedCorners = new Map();
  function freeCorner(p, secondary = false, trees = null) {
    const east = joints.has(p.x + 0.5 + ',' + p.y),
      west = joints.has(p.x - 0.5 + ',' + p.y),
      south = joints.has(p.x + ',' + (p.y + 0.5)),
      north = joints.has(p.x + ',' + (p.y - 0.5));
    let dx = east && !west ? -1 : 1,
      dy = south && !north ? -1 : 1;
    if (trees?.length) {
      // Mantener la preferencia del muro. Entre esquinas equivalentes
      // separar la tapa de las copas que este puesto sí tiene a la vista.
      const options = [[dx, dy]];
      if (east === west) options.push([-dx, dy]);
      if (north === south) options.push(...options.map(([x, y]) => [x, -y]));
      const gap = options.map(() => 0.29);
      for (const tree of trees) {
        const pos = lights.position(tree);
        const canopy = tree.arbol
          ? Math.min(tree.width, tree.height / tree.ratio) * 0.5
          : 0.53 * (tree.scale || 1);
        if (!Number.isFinite(canopy + pos.x + pos.y)) continue;
        for (let i = 0; i < options.length; i++) {
          const [sx, sy] = options[i];
          const d =
            Math.hypot(p.x + 0.386 * sx - pos.x, p.y + 0.386 * sy - pos.y) -
            canopy;
          gap[i] = Math.min(gap[i], d);
        }
      }
      [dx, dy] = options[gap.indexOf(Math.max(...gap))];
      occupiedCorners.set(p.x + ',' + p.y, [dx, dy]);
    } else if (secondary) {
      const current = occupiedCorners.get(p.x + ',' + p.y);
      if (current) [dx, dy] = current;
    }
    if (!secondary)
      return { dx, dy, pinned: (east && west) || (south && north) };
    if (east === west || south !== north) return { dx: -dx, dy };
    return { dx, dy: -dy };
  }
  const bare = [];
  // La junta se sostiene en el peldaño más alto que toca. Se muestrean
  // las dos caras y los dos extremos, incluso al girar el tablero en móvil.
  // La elevación momentánea de selección de una losa no empuja el muro.
  function seatHeight(e) {
    if (!relieveDeZonas.elevated) return 0;
    const v = e.axis === 'v';
    let height = 0;
    for (const along of [0.064, 0.936]) {
      for (const side of [-0.043, 0.043]) {
        const x = e.x + (v ? side : along),
          y = e.y + (v ? along : side);
        if (x < 0 || y < 0 || x >= columns || y >= rows) continue;
        height = Math.max(
          height,
          relieveDeZonas.at(mesa({ x: x - 0.5, y: y - 0.5 }))
        );
      }
    }
    return height;
  }
  // Cursos de mampostería bajo el vano. Las dovelas se conservan a escala
  // y sólo se ajusta la altura de las hiladas que tapan el desnivel.
  function footing(t, wood, base, height, yaw, style) {
    if (height <= 0.004) return;
    const n = Math.ceil(height / 0.113);
    const pier = style === 'pie';
    const span = style === 'postigo' ? 0.984 : 0.884;
    const key = 'zócalo/' + style + '/' + n;
    const mesh = t.mesh(key, (poly) => {
      for (let j = 0; j < n; j++) {
        const b = j * 0.096;
        if (pier) {
          block(
            poly,
            -0.064,
            -0.064,
            0.128,
            0.128,
            b - 0.001,
            b + 0.095,
            26 + j,
            0.005
          );
          continue;
        }
        const count = j % 2 ? 3 : 4;
        const w = span / count;
        for (let i = 0; i < count; i++) {
          const d = 0.107 + 0.013 * hashStone(i + 13 * j);
          block(
            poly,
            (1 - span) * 0.5 + i * w,
            -d * 0.5,
            w - 0.002,
            d,
            b - 0.001,
            b + 0.095,
            8 * j + i,
            0.005
          );
        }
      }
      if (!pier)
        block(
          poly,
          (1 - span) * 0.5,
          -0.066,
          span,
          0.132,
          n * 0.096 - 0.002,
          n * 0.096 + 0.015,
          83,
          0.004,
          64
        );
    });
    const origin = vec(base.x, base.y, 0);
    const basis = angle(yaw);
    basis[8] = height / (n * 0.096 + (pier ? 0 : 0.015));
    t.add(mesh, wood, origin, basis, { brass: true });
  }
  // El cofre lleva su propio acabado. Si ninguna otra pieza usa la madera
  // general, subirla en cada cuadro hace que finish() la retire sin dibujarla.
  function sceneWood(t, stock) {
    let texture;
    return () => (texture ??= t.skin(stock, () => stock));
  }
  function draw(t, items) {
    cajonDePaisaje.begin();
    joints.clear();
    occupiedCorners.clear();
    compuertas.begin(scene);
    const fringe =
      (miradaDeMesa.vista || direccion.estado)?.utiles?.branches || bare;
    const images = utilesCanvas.visibleBranches(fringe);
    if (
      !scene ||
      (!scene.edges.length &&
        !scene.props.length &&
        !scene.lines?.length &&
        !fringe.length)
    ) {
      compuertas.end();
      return;
    }
    const stock = relieveDeZonas.paper('umbria', t) || deskWalnut;
    const wood = sceneWood(t, stock);
    const art = cartografiaDirigida.grabados;
    const tokens = items.filter((a) => a.pawnFace);
    const visible = tokens
      .filter(
        (item) =>
          item.body && !item.preview && item.portrait && item.alpha !== 0
      )
      .map((item) => {
        const o = mesa(item.body);
        const r = item.size * 0.419;
        return [
          o.x,
          o.y,
          Math.max(o.z, relieveLosas.at(o, r)) + 0.075 * item.size,
          r,
        ];
      });
    // En el puesto, sobre todo con la pantalla vertical, las ramas del
    // extremo norte pueden tapar la inscripción de los mandos. Abrir la
    // copa en la dirección de la mirada conserva pivote, sombra y visión.
    let claros, comunes;
    function sight(origin) {
      if (!claros) {
        claros = [];
        if (canteria?.controls) {
          const { norte, sur } = relojeriaDeMesa.reparto();
          for (const { centro, largo, escala } of [...norte, ...sur]) {
            claros.push(centro.x, centro.y, largo * 0.5, -escala);
          }
        }
      }
      if (!visible.length && !claros.length) return null;
      if (visible.length <= 16)
        return (comunes ??= new Float32Array(visible.flat().concat(claros)));
      const d = (entry) => Math.hypot(entry[0] - origin.x, entry[1] - origin.y);
      const cercanas = [...visible].sort((a, b) => d(a) - d(b)).slice(0, 16);
      return new Float32Array(cercanas.flat().concat(claros));
    }
    if (fringe.length) arboleda.fringe(t, fringe, images, angle(), sight);
    let scale = 1;
    function piece(key, model, origin, rot = 0, image = wood()) {
      t.add(
        t.mesh('terreno/' + key, model),
        image,
        origin,
        angle(rot).map((k) => k * scale),
        {
          brass: true,
          windows:
            key.startsWith('copa/') || key.startsWith('roble/')
              ? sight(origin)
              : null,
        }
      );
    }
    const post = new Map();
    for (const e of scene.edges) {
      if (!raised(e)) continue;
      if (cajonDePaisaje.replacing(e)) continue;
      const base = mesa({ x: e.x - 0.5, y: e.y - 0.5 });
      const height = seatHeight(e);
      const lift = cajonDePaisaje.lift(e);
      base.z += lift + height;
      const v = e.axis === 'v',
        yaw = v ? Math.PI / 2 : 0;
      const isDoor = e.kind === 'door';
      const ownPosts = e.style === 'fence' || e.style === 'wicket';
      if (!lift)
        footing(t, wood(), base, height, yaw, ownPosts ? 'postigo' : 'vano');
      const joint = mesa({ x: e.x - (v ? 0.5 : 0), y: e.y - (v ? 0 : 0.5) });
      joint.z = base.z;
      cajonDePaisaje.register(e, joint);
      joints.add(joint.x + ',' + joint.y);
      if (isDoor) {
        if (e.style === 'wicket')
          piece('marco-postigo', bays.wicketFrame, base, yaw);
        compuertas.draw(
          t,
          e,
          base,
          yaw,
          angle,
          bays.models[e.style] || door,
          wood(),
          visible
        );
      } else if (bays.models[e.style]) {
        piece(e.style, bays.models[e.style], base, yaw);
      } else {
        const variant = (e.x + 5 * e.y + Number(v)) % 3;
        piece('muro/' + variant, (poly) => stonework(poly, variant), base, yaw);
      }
      if (ownPosts) continue;
      for (const end of [0, 1]) {
        const x = e.x + (v ? 0 : end),
          y = e.y + (v ? end : 0);
        const key = x + ',' + y;
        const shared = post.get(key);
        post.set(key, {
          x: x - 0.5,
          y: y - 0.5,
          z: Math.max(shared?.z || 0, height),
          lift: shared ? Math.min(shared.lift, lift) : lift,
          tall: shared?.tall || isDoor,
        });
      }
    }
    tintaDelPlano.draw(t, scene, angle);
    for (const p of post.values()) {
      const base = mesa(p);
      if (!p.lift) footing(t, wood(), base, p.z, 0, 'pie');
      base.z += p.lift;
      piece(p.tall ? 'jamba' : 'pilar', (poly) => pier(poly, p.tall), base, 0);
    }
    const trees = scene.props.filter((a) => a.kind === 'tree' && raised(a));
    const grove = trees.length;
    for (const a of scene.props) {
      if (!raised(a)) continue;
      // Las piezas plantadas desde el libro conservan su pivote exacto,
      // diámetro y regla de visión. Solo cambia el modelo, nunca la huella.
      if (a.kind === 'tree' && a.arbol) {
        const p = relieveLosas.contact(mesa({ x: a.x + a.dx, y: a.y + a.dy }));
        p.z += cajonDePaisaje.lift(a);
        const width = Math.min(a.width, a.height / a.ratio);
        const below = (
          miradaDeMesa.vista || direccion.estado
        )?.utiles?.under?.includes(a.id);
        const cut = [0, view.cols, 0, view.rows];
        const stem = Math.sqrt(a.trunk / 0.35);
        const height = Math.min(width, 1.22 + 0.37 * width);
        cajonDePaisaje.register(a, p, width, 0, height);
        const plant = (
          name,
          model,
          origin,
          rot,
          image = wood(),
          leaves = false,
          fixed = false
        ) => {
          const size = leaves || fixed ? width : width * stem;
          const basis = angle(rot).map((k, i) => k * (i === 8 ? height : size));
          t.add(t.mesh('terreno/' + name, model), image, origin, basis, {
            brass: true,
            clip: cut,
            windows: sight(origin),
            ...(leaves && below
              ? { alpha: 0.31, under: true, noShadow: true }
              : {}),
          });
        };
        arboleda.plant(plant, t, a, p, art, grove > 32);
        continue;
      }
      if (a.kind === 'light' && lights.ghost(a)) {
        if (cajonDePaisaje.showLights) {
          const point = relieveLosas.contact(lights.position(a));
          cajonDePaisaje.register(a, point);
          t.add(
            t.mesh('lente-impresa/' + a.style, (poly) =>
              lights.marker(poly, a.style === 'cold')
            ),
            wood(),
            point,
            undefined,
            { noShadow: true, toolDepth: 0.63 }
          );
        }
        continue;
      }
      const p = relieveLosas.contact(lights.position(a));
      p.z += cajonDePaisaje.lift(a);
      if (a.kind === 'hazard') continue; // Se dibuja con los abrojos de las zonas.
      const placement = corner(p, tokens, a.kind, mesa(a), trees);
      const rotation = ((a.angle || 0) * Math.PI) / 180;
      scale = support(
        a,
        p,
        placement.scale * (a.scale || 1),
        placement.yaw + rotation
      );
      if (scale < 0.015) continue;
      cajonDePaisaje.register(a, p, scale, placement.yaw + rotation);
      if (a.kind === 'chest') {
        const yaw = placement.yaw + rotation;
        const base = angle(yaw).map((v) => v * scale);
        const lid = compuertas.chest(a, p, base, scale);
        if (lid > 0) arca.raised(t, stock, p, base, lid, { brass: true });
        else arca.render(piece, t, stock, p, yaw);
      }
      if (a.kind === 'light') {
        lights.fixture(
          (k, m, o, yaw = 0) => piece(k, m, o, yaw + rotation),
          a,
          p,
          torch
        );
        const plume = lights.fire(a);
        if (plume)
          t.add(
            t.mesh('terreno/' + plume.key, plume.model),
            wood(),
            p,
            angle(a.x * 1.918 + a.y * 2.514 + rotation).map((v) => v * scale),
            { noShadow: true }
          );
      }
      if (a.kind === 'tree') {
        arboleda.plant(piece, t, a, p, art, grove > 32);
      }
    }
    compuertas.end();
  }
  // Cuando una moneda se posa en la casilla de una miniatura, el herraje
  // queda en el ángulo libre de esa losa. Al levantarla recobra su posición.
  function corner(p, tokens, kind, seat, trees) {
    let press = 0,
      large = null;
    const spread = kind === 'tree' ? 0.47 : kind === 'chest' ? 0.31 : 0.34;
    for (const item of tokens) {
      const o = mesa(item.body),
        r = item.size * 0.43;
      const approach =
        1 - ease(clamp((distance(o, p) - r + 0.07) / spread, 0, 1));
      const amount = approach * (1 - ease(clamp((o.z - 0.065) / 0.32, 0, 1)));
      if (amount <= press) continue;
      press = amount;
      if (item.size > 1) large = o;
    }
    const share =
      press > 0 && !large && kind === 'chest' && mallaDeCofre?.current?.hasp;
    let { dx, dy, pinned } = freeCorner(seat, false, share ? trees : null);
    if (large) {
      dx = p.x >= large.x ? 1 : -1;
      dy = p.y >= large.y ? 1 : -1;
    }
    const corner = pinned
      ? 0.356
      : kind === 'tree'
        ? 0.39
        : kind === 'chest'
          ? 0.386
          : 0.366;
    const k =
      1 -
      press *
        (kind === 'tree' ? (pinned ? 0.824 : 0.786) : pinned ? 0.72 : 0.66);
    p.x = mix(p.x, seat.x + corner * dx, press);
    p.y = mix(p.y, seat.y + corner * dy, press);
    let coverage = 1;
    for (const item of tokens)
      if (item.size > 1 && press > 0.01) {
        const o = mesa(item.body);
        const clear = ease(
          clamp((distance(o, p) - item.size * 0.43 + 0.03) / 0.12, 0, 1)
        );
        coverage = Math.min(coverage, mix(1, clear, press));
      }
    return { scale: k * coverage, yaw: (-press * dx * dy * Math.PI) / 4 };
  }
  // El estuche, el ensayo en la mano y la pieza colocada comparten las
  // mismas mallas. En el estuche no se registran puertas ni fuentes de luz.
  function sample(t, a, point, basis, options) {
    const stock = relieveDeZonas.paper('umbria', t) || deskWalnut;
    const wood = sceneWood(t, stock);
    const piece = (key, model, origin = point, rot = 0, image = wood()) => {
      const axis = rot ? volumen.compose(basis, volumen.spin(rot)) : basis;
      t.add(t.mesh('terreno/' + key, model), image, origin, axis, {
        brass: true,
        ...options,
      });
    };
    if (a.kind === 'chest') {
      if (a.open)
        arca.raised(t, stock, point, basis, 1, { brass: true, ...options });
      else arca.render(piece, t, stock, point);
    }
    if (a.kind === 'light') {
      lights.fixture(piece, a, point, torch);
      const plume = lights.fire(a);
      if (plume)
        piece(plume.key, plume.model, point, a.x * 1.918 + a.y * 2.514);
    }
    if (a.kind === 'tree' && cartografiaDirigida.grabados.arbol)
      arboleda.plant(
        piece,
        t,
        a,
        point,
        cartografiaDirigida.grabados,
        !!options.folio
      );
    if (a.kind === 'wall' || a.kind === 'door') {
      const at = (x) => point.vadd(volumen.matrix(vec(x, 0, 0), basis));
      if (a.style !== 'fence' && a.style !== 'wicket')
        for (const x of [-0.5, 0.5])
          piece(
            a.kind === 'door' ? 'jamba' : 'pilar',
            (poly) => pier(poly, a.kind === 'door'),
            at(x),
            0
          );
      if (a.kind === 'wall')
        piece(
          a.style || 'muro',
          bays.models[a.style] || stonework,
          at(-0.5),
          0
        );
      else {
        const small = a.style === 'wicket';
        if (small) piece('marco-postigo', bays.wicketFrame, at(-0.5));
        piece(a.style || 'compuerta', bays.models[a.style] || door, at(-0.5));
        if (!small) piece('pomo', compuertas.knob, at(-0.39));
      }
    }
  }
  return {
    prepare,
    raised,
    draw,
    freeCorner,
    sample,
    angle,
    arca,
    support,
    seatHeight,
    footprint,
  };
})();
