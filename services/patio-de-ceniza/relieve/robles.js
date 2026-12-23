// Roble de los lindes. Los brazos se bifurcan antes de las copas. El hueco
// que dejan permite leer el tronco incluso con la cámara bastante alta.
const arboleda = (() => {
  const { tube } = volumen;
  const polar = (r, a, z) => vec(Math.cos(a) * r, Math.sin(a) * r, z);
  const wood = 71;
  function branch(poly, path, radii, steps = 6) {
    tube(poly, path, (i) => radii[i], wood, steps);
  }
  function stems(form) {
    const groups = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + 0.14 * Math.sin(i * 3.94 + form * 0.71),
        h = 0.49 + 0.039 * Math.sin(a * 3 + 1.4 * form) + 0.055 * (i % 3);
      const r = 0.238 + 0.05 * Math.sin(5.3 * i + form);
      const root = vec(-0.021, 0.003, 0.257 + 0.021 * (i % 3));
      const elbow = polar(0.164, a + 0.08, h - 0.102);
      const twig = polar(r, a + 0.21, h - 0.081);
      const tip = polar(r + 0.027, a + 0.114, h);
      const back = polar(0.27, a - 0.23, h - 0.027);
      const broken = (i + form) % 5 === 1;
      groups.push({
        a,
        h,
        r,
        path: [root, polar(0.091, a - 0.17, h - 0.127), elbow, twig, tip],
        back,
        tip,
        broken,
      });
    }
    return groups;
  }
  function trunk(poly, form, simple) {
    const core = [
      vec(0, 0, -0.013),
      vec(-0.028, 0.002, 0.078),
      vec(-0.01, 0.018, 0.154),
      vec(0.028, 0.021, 0.219),
      vec(-0.018, 0, 0.316),
      vec(0.036, -0.006, 0.399),
      vec(0.022, 0.012, 0.474),
      vec(-0.023, -0.026, 0.573),
      vec(0.025, -0.054, 0.666),
    ];
    const diam = [0.113, 0.082, 0.07, 0.073, 0.056, 0.041, 0.038, 0.023, 0.009];
    branch(poly, core, diam, simple ? 8 : 15);
    for (let i = 0; i < (simple ? 5 : 9); i++) {
      const a = i * 2.39996323 + 0.15 * Math.sin(i * 11.83);
      const spur = polar(0.16 + 0.049 * Math.cos(a * 4.52), a + 0.46, -0.002);
      const crack = polar(0.128 + 0.018 * Math.sin(i * 4.43), a + 0.105, 0.008);
      branch(
        poly,
        [
          core[2],
          polar(0.059, a + 0.09, 0.112),
          polar(0.095, a - 0.092, 0.055),
          crack,
          spur,
        ],
        [0.035, 0.031, 0.024, 0.015, 0.004],
        simple ? 4 : 7
      );
      if (!simple) {
        const line = core
          .slice(0, 7)
          .map((p, j) =>
            p.vadd(
              polar(diam[j] * 0.918, a + 0.264 * j + 0.018 * Math.sin(j), 0.002)
            )
          );
        branch(
          poly,
          line,
          [0.023, 0.022, 0.014, 0.017, 0.011, 0.009, 0.006],
          5
        );
        branch(
          poly,
          [
            crack,
            polar(0.161, a - 0.16, 0.005),
            polar(0.172, a - 0.32, -0.003),
          ],
          [0.012, 0.011, 0.002],
          4
        );
      }
    }
    for (const { a, r, h, path, back, tip, broken } of stems(form)) {
      const knee = path[2];
      branch(poly, path, [0.046, 0.034, 0.027, 0.019, 0.008], simple ? 5 : 9);
      branch(
        poly,
        [
          knee,
          polar(0.183, a - 0.13, h - 0.098),
          polar(0.219, a - 0.21, h - 0.087),
          back,
        ],
        [0.021, 0.014, 0.012, 0.004]
      );
      const reach = polar(0.348, a + 0.18, h + 0.054),
        turn = polar(0.363, a + 0.085, h + 0.073);
      if (broken || !simple) {
        branch(
          poly,
          [tip, polar(r + 0.07, a + 0.087, h + 0.04), reach, turn],
          [0.009, 0.008, 0.005, 0.0015],
          5
        );
        branch(
          poly,
          [
            reach,
            polar(0.39, a + 0.264, h + 0.092),
            polar(0.382, a + 0.259, h + 0.082),
          ],
          [0.006, 0.004, 0.001],
          5
        );
        branch(
          poly,
          [
            knee,
            polar(0.247, a - 0.032, h - 0.162),
            polar(0.292, a - 0.091, h - 0.132),
            polar(0.338, a - 0.145, h - 0.15),
          ],
          [0.014, 0.009, 0.005, 0.001],
          5
        );
      }
    }
    branch(
      poly,
      [
        core[5],
        vec(-0.06, 0.021, 0.48),
        vec(-0.121, 0.02, 0.51),
        vec(-0.144, 0.071, 0.604),
      ],
      [0.031, 0.02, 0.016, 0.005]
    );
    branch(
      poly,
      [
        core[7],
        vec(0.101, -0.017, 0.61),
        vec(0.109, 0.041, 0.64),
        vec(0.146, 0.034, 0.695),
      ],
      [0.021, 0.017, 0.013, 0.003]
    );
  }
  // Cada ramificación sostiene una bóveda desigual. Los lóbulos, el envés
  // y los brotes terminales usan la misma posición en la lámina del herbario.
  // Al girar se abren los claros entre las ramas, sin orientar hojas a cámara.
  function canopy(poly, form, simple, ratio) {
    let seed = 547131 + form * 977;
    const random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const uv = (v) => ({ x: 0.5 + v.x, y: 0.5 + v.y / ratio });
    // Desplegar cada brote alrededor de su tangente evita que las hojas
    // se alarguen en vertical cuando la copa cae por el costado.
    function facet(v, n, part) {
      const o = v
        .reduce((acc, p) => acc.vadd(p), vec(0, 0, 0))
        .scale(1 / v.length);
      let axis = unit(v[1].vsub(v[0]).cross(v[2].vsub(v[0])));
      if (axis.z < 0) axis = axis.scale(-1);
      const points = v.map((p) => {
        const local = p.vsub(o);
        const fold =
          local.z + (axis.x * local.x + axis.y * local.y) / (1 + axis.z);
        return uv(p.vsub(axis.scale(fold)));
      });
      poly(v, n, points, part);
    }
    function bough(c, w, h, angle, top = false) {
      const tails = simple ? 8 : 14;
      const apex = c.vadd(polar(w * 0.13, angle + 0.6, h));
      const rim = [],
        band = [],
        bottom = [];
      for (let j = 0; j < tails; j++) {
        const a = (tau * j) / tails + angle;
        const r = w * (0.93 + 0.26 * random());
        const lobe = 0.18 * Math.sin(a * 3 + form) + 0.14 * random();
        const dz = h * (lobe - 0.19 * random());
        const outer = c.vadd(polar(r, a, dz));
        const mid = c.vadd(
          polar(
            r * (0.61 + 0.16 * random()),
            a + 0.14,
            h * (0.46 + 0.33 * random() + lobe * 0.33)
          )
        );
        const low = c.vadd(
          polar(
            r * (0.53 + 0.24 * random()),
            a - 0.16,
            -h * (0.41 + 0.38 * random() - lobe)
          )
        );
        const res = (p, d, z) => ({ p, n: unit(polar(d, a, z)) });
        rim.push(res(outer, 0.91, 0.39 + lobe));
        band.push(res(mid, 0.56, 0.81 + lobe));
        bottom.push(res(low, 0.87, -0.57));
      }
      for (let j = 0; j < tails; j++) {
        const k = (j + 1) % tails;
        facet(
          [apex, band[j].p, band[k].p],
          [vec(0, 0, 1), band[j].n, band[k].n],
          48
        );
        facet(
          [band[j].p, rim[j].p, rim[k].p, band[k].p],
          [band[j].n, rim[j].n, rim[k].n, band[k].n],
          47
        );
        facet(
          [rim[j].p, bottom[j].p, bottom[k].p, rim[k].p],
          [rim[j].n, bottom[j].n, bottom[k].n, rim[k].n],
          46
        );
        if (!simple)
          facet(
            [c.vadd(vec(0, 0, -h * 0.83)), bottom[k].p, bottom[j].p],
            [vec(0, 0, -1), bottom[k].n, bottom[j].n],
            46
          );
        // Haces de hojas plegadas que rompen el borde de las masas,
        // con mayor número en la corona vista de perfil.
        if (simple && j % 2) continue;
        const a = (tau * j) / tails + angle;
        const tip = rim[j].p;
        for (let l = 0; l < (simple ? 2 : 7); l++) {
          const phi = a + 1.97 * (random() - 0.5);
          const range = w * (0.184 + 0.25 * random());
          const z =
            (l % 3 === 0 ? 0.37 : l % 3 === 1 ? -0.77 : -0.15) +
            0.37 * (random() - 0.5);
          const p = (l === 0 || l === 3 ? band[j].p : tip).vadd(
            polar(-w * 0.1, phi, h * (random() - 0.5) * 0.49)
          );
          const f = polar(range, phi, range * z),
            cross = polar(0.29 * range, phi + Math.PI * 0.5, 0);
          const m = p.vadd(f.scale(0.48)),
            tip2 = p.vadd(f);
          const n = unit(polar(-z, phi, 1));
          const middle = m.vadd(n.scale(range * 0.082));
          for (const d of [-1, 1]) {
            const outer = m.vadd(cross.scale(d));
            const vectors = [p, outer, tip2, middle];
            facet(
              vectors,
              unit(n.vadd(cross.scale((d * 0.94) / range))),
              l % 3 === 1 ? 46 : 48
            );
          }
        }
      }
    }
    for (const { tip, back, broken, a } of stems(form)) {
      const radius = 0.132 + 0.045 * random();
      bough(tip, radius, 0.093 + random() * 0.048, a);
      if (!simple || !broken)
        bough(back, 0.12 + random() * 0.047, 0.094, a - 0.23);
    }
    bough(vec(0.022, -0.053, 0.66), 0.185, 0.109, 0.73, true);
    bough(vec(-0.144, 0.071, 0.604), 0.166, 0.112, 0.12, true);
    bough(vec(0.146, 0.034, 0.695), 0.136, 0.09, 0.995, true);
  }
  const broad = '589674039ce77e0f4b1952.webp';
  const species = tallarHerbario({ polar, branch });
  function supports(a) {
    return (
      !a.arbol || /^fa-0[1-8]-/.test(a.arbol) || !!species.species(a.arbol)
    );
  }
  function plant(add, t, a, p, art, small, original = false) {
    const custom = !!a.arbol;
    const form = a.form ?? (3 * a.x + 7 * a.y + (a.x ^ a.y)) % 3;
    const yaw =
      a.angle != null ? (a.angle * Math.PI) / 180 : a.x * 1.39 + a.y * 2.13;
    const ratio = custom ? a.ratio : 1;
    const bare = custom && a.arbol.startsWith('local-');
    const source =
      !bare &&
      (utilesCanvas.treeImage(custom ? a.art : broad) ||
        (!custom && art.arbol));
    const key = form + '/' + small;
    const type = custom && species.species(a.arbol);
    if (!original && a.arbol === 'fa-04-arbol-verde-b3' && !estudioVelada?.fresnoAnterior &&
        esculturasVelada.plantar(add, t, p, yaw, small || t.lean)) return;
    if (type) {
      add(
        'roble/' + type + '/' + key,
        (poly) => species.grow(type, form, small, poly, false),
        p,
        yaw,
        undefined,
        false,
        true
      );
      if (source || bare)
        add(
          'copa/' + type + '/' + key,
          (poly) => species.grow(type, form, small, poly, true),
          p,
          yaw,
          bare ? undefined : t.skin(source, () => source),
          true
        );
      return;
    }
    add(
      'roble/' + key,
      (poly) => trunk(poly, form, small || poly.lean),
      p,
      yaw
    );
    if (source)
      add(
        'copa/' + key + '/' + ratio,
        (poly) => canopy(poly, form, small || poly.lean, ratio),
        p,
        yaw,
        t.skin(source, () => source),
        true
      );
  }
  // Cuando el tronco sigue oculto sólo conocemos fragmentos de 72 px.
  // Formar ramilletes con esos píxeles, nunca reconstruir el árbol oculto.
  function fringe(t, tiles, images, basis, sight) {
    const groups = new Map(),
      patch = 76;
    for (const tile of tiles) {
      const image = images.get(tile.key);
      if (!image) continue;
      const { x, y, under } = tile;
      const group = [x >> 2, y >> 2, +under].join('/');
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push({ ...tile, image });
    }
    const cells = new Set(tiles.map((v) => v.x + 32 * v.y));
    for (const [group, list] of groups) {
      const left = Math.min(...list.map((v) => v.x)),
        top = Math.min(...list.map((v) => v.y));
      const nx = Math.max(...list.map((v) => v.x)) - left + 1,
        ny = Math.max(...list.map((v) => v.y)) - top + 1;
      const w = nx * patch,
        h = ny * patch;
      const neighbor = (x, y) => cells.has(x + y * 32);
      const adj = ({ x, y }) =>
        [
          neighbor(x - 1, y),
          neighbor(x + 1, y),
          neighbor(x, y - 1),
          neighbor(x, y + 1),
        ]
          .map(Number)
          .join('');
      const key =
        'ramas/' +
        group +
        '/' +
        list.map((v) => [v.key, v.x, v.y, adj(v)].join(':')).join(',');
      const material = t.skin(key, () => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d');
        for (const v of list)
          g.drawImage(
            v.image,
            (v.x - left) * patch + 2,
            (v.y - top) * patch + 2,
            72,
            72
          );
        return c;
      });
      const simple = tiles.length > 30 || t.economico;
      const model = t.mesh(key + '/' + simple, (poly) => {
        const used = new Set();
        for (const v of list) {
          const { x, y } = v;
          const cell = x + 32 * y;
          if (used.has(cell)) continue;
          used.add(cell);
          let seed = (cell + 763) * 847111;
          const rand = () =>
            (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
          const point = (u, v, z) => vec(x - left + u, y - top + v, z);
          const uv = (p) => ({
            x: (patch * Math.floor(p.x) + 2 + 72 * (p.x % 1)) / w,
            y: (patch * Math.floor(p.y) + 2 + 72 * (p.y % 1)) / h,
          });
          const n = simple ? 4 : 7;
          const [l, r, a, b] = adj(v).split('').map(Number);
          const inset = (u, v) =>
            Math.min(l ? 1 : u, r ? 1 : 1 - u, a ? 1 : v, b ? 1 : 1 - v);
          // La fronda se extingue en brotes de longitud desigual. Usar una
          // fracción del recorte para cada hoja evita estrías en el envés.
          for (let j = 0; j < n; j++)
            for (let i = 0; i < n; i++) {
              const cx = (i + 0.13 + rand() * 0.74) / n,
                cy = (j + 0.13 + rand() * 0.74) / n;
              const margin = inset(cx, cy);
              if (margin < 0.02 + rand() * 0.063) continue;
              const shape =
                0.71 +
                0.24 * Math.cos((x + cx) * 5.3 + (y + cy) * 4.1) +
                0.14 * rand();
              const topZ = (0.032 + 0.254 * Math.min(1, margin * 3.4)) * shape;
              const density = simple ? 9 : 13;
              const turn = rand() * tau;
              const width = (0.74 + rand() * 0.52) / n;
              for (let k = 0; k < density; k++) {
                const az = turn + 2.4 * k,
                  dx = Math.cos(az),
                  dy = Math.sin(az);
                const f = k / density;
                const leaf = width * (0.32 + 0.68 * f + 0.27 * rand());
                const x1 = cx + dx * leaf,
                  y1 = cy + dy * leaf;
                if (
                  inset(x1, y1) < 0.01 + rand() * 0.048 ||
                  x1 < 0.005 ||
                  x1 > 0.995 ||
                  y1 < 0.005 ||
                  y1 > 0.995
                )
                  continue;
                const mid = leaf * (0.39 + rand() * 0.2);
                const spread = (0.136 + rand() * 0.133) * width;
                const h0 = Math.max(
                  0.014,
                  topZ * (0.19 + 0.35 * rand()) - 0.048 * f
                );
                const h1 = Math.max(
                  0.022,
                  topZ * (0.6 + 0.49 * rand()) - 0.075 * f
                );
                const stem = point(cx, cy, h0);
                const tip = point(x1, y1, h1);
                const fold = point(
                  cx + dx * mid,
                  cy + dy * mid,
                  0.5 * (h0 + h1) + 0.029
                );
                for (const s of [-1, 1]) {
                  const u = cx + dx * mid - dy * spread * s;
                  const v = cy + dy * mid + dx * spread * s;
                  if (u <= 0 || v <= 0 || u >= 1 || v >= 1) continue;
                  const side = point(u, v, 0.5 * (h0 + h1) + rand() * 0.017);
                  const points =
                    s > 0 ? [fold, tip, side, stem] : [fold, stem, side, tip];
                  const normal = unit(
                    vec(
                      -dx * 0.32 - dy * s * 0.53,
                      -dy * 0.32 + dx * s * 0.53,
                      0.92
                    )
                  );
                  const coords = points.map((p) =>
                    uv(fold.scale(0.42).vadd(p.scale(0.58)))
                  );
                  poly(
                    points,
                    [up, normal, normal, normal],
                    coords,
                    s > 0 ? 47 : 48
                  );
                }
              }
            }
        }
      });
      const origin = volumen.mesa({ x: left - 0.5, y: top - 0.5 });
      t.add(model, material, origin, basis, {
        brass: true,
        recortes: list.length,
        windows: sight(origin),
        ...(list[0].under ? { alpha: 0.31, under: true, noShadow: true } : {}),
      });
    }
  }
  return { plant, supports, fringe };
})();
