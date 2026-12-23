// Coordenadas de la escena. El plano de las losas es Z=0, X sigue el larguero
// y Y va hacia la ficha. La simulación se convierte una vez al espacio del puesto.
const volumen = (() => {
  const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  function pos(x, y, z = 0) {
    return vec(
      (x - view.left) / view.tile,
      (y - view.top + z * view.tile * view.lift) / (view.tile * view.q),
      z
    );
  }
  function mesa(p) {
    return view.portrait
      ? vec(rows - 0.5 - p.y, columns - 0.5 - p.x, p.z || 0)
      : vec(0.5 + p.x, 0.5 + p.y, p.z || 0);
  }
  function rect(r, z) {
    const p = pos(r.x, r.y, z);
    return {
      x: p.x,
      y: p.y,
      w: r.w / view.tile,
      h: r.h / (view.tile * view.q),
      z,
    };
  }
  function screen(p) {
    return {
      x: view.left + p.x * view.tile,
      y: view.top + (p.y * view.q - p.z * view.lift) * view.tile,
    };
  }
  function basis(q, scale = 1, face = false) {
    return [
      vec(1, 0, 0),
      vec(0, face && view.portrait ? -1 : 1, 0),
      up,
    ].flatMap((a) => {
      const v = q.vmult(a).scale(scale);
      return view.portrait ? [-v.y, -v.x, v.z] : v.toArray();
    });
  }
  function spin(theta, k = 1) {
    const c = Math.cos(theta) * k,
      s = Math.sin(theta) * k;
    return [c, s, 0, -s, c, 0, 0, 0, k];
  }
  function matrix(v, m = identity) {
    return vec(
      m[0] * v.x + m[3] * v.y + m[6] * v.z,
      m[1] * v.x + m[4] * v.y + m[7] * v.z,
      m[2] * v.x + m[5] * v.y + m[8] * v.z
    );
  }
  // Las matrices del taller son bases de tres columnas consecutivas.
  function compose(parent, local) {
    return local.map((_, i) => {
      const axis = i % 3,
        n = i - axis;
      return (
        parent[axis] * local[n] +
        parent[axis + 3] * local[n + 1] +
        parent[axis + 6] * local[n + 2]
      );
    });
  }
  function box(w, h, c = 0, x = 0, y = 0) {
    c = Math.min(c, w * 0.48, h * 0.48);
    return (
      c > 0
        ? [
            [c, 0],
            [w - c, 0],
            [w, c],
            [w, h - c],
            [w - c, h],
            [c, h],
            [0, h - c],
            [0, c],
          ]
        : [
            [0, 0],
            [w, 0],
            [w, h],
            [0, h],
          ]
    ).map(([a, b]) => ({ x: x + a, y: y + b }));
  }
  function ringPath(x, y, r, n = 48) {
    return Array.from({ length: n }, (_, i) => ({
      x: x + r * Math.cos((i * tau) / n),
      y: y + r * Math.sin((i * tau) / n),
    }));
  }
  function local(path, r) {
    return path.map((p) => ({
      x: (p.x - r.x) / view.tile,
      y: (p.y - r.y) / (view.tile * view.q),
    }));
  }
  function localBox3D(b, r, c = 0) {
    return local(clippedCorners(b, c), r);
  }
  const signature = (pts) =>
    pts
      .map((p) => Math.round(p.x * 2000) + ',' + Math.round(p.y * 2000))
      .join(' ');
  function winding(path) {
    let signed = 0;
    for (let i = 0; i < path.length; i++) {
      const a = path[i],
        b = path[(i + 1) % path.length];
      signed += a.x * b.y - b.x * a.y;
    }
    return signed < 0 ? -1 : 1;
  }
  // Triangulación por franjas. Cada hueco corta de verdad la superficie y tiene
  // sus propias paredes. También sirve para los hombros cóncavos de Gastados.
  function plane(poly, contours, z, uv, kind = 8, normal = up) {
    const heights = new Set(),
      edges = [];
    for (const pts of contours)
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i],
          b = pts[(i + 1) % pts.length];
        heights.add(a.y);
        if (Math.abs(b.y - a.y) < 1e-6) continue;
        edges.push({
          min: Math.min(a.y, b.y),
          max: Math.max(a.y, b.y),
          x: (y) => a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y),
        });
      }
    const levels = [...heights].sort((a, b) => a - b);
    for (let i = 1; i < levels.length; i++) {
      const y = levels[i - 1],
        s = levels[i],
        m = (y + s) * 0.5;
      if (s - y < 0.000001) continue;
      const active = edges
        .filter((a) => m >= a.min && m < a.max)
        .sort((a, b) => a.x(m) - b.x(m));
      for (let j = 0; j + 1 < active.length; j += 2) {
        const a = active[j],
          b = active[j + 1];
        const pts = [
          vec(a.x(y), y, z),
          vec(b.x(y), y, z),
          vec(b.x(s), s, z),
          vec(a.x(s), s, z),
        ];
        poly(pts, normal, pts.map(uv), kind);
      }
    }
  }
  const normal = (a, b) => unit(vec(b.y - a.y, a.x - b.x, 0));
  function offset(path, step) {
    if (!step) return path;
    const sign = winding(path),
      n = path.length;
    return path.map((p, i) => {
      const a = normal(path[(i + n - 1) % n], p),
        b = normal(p, path[(i + 1) % n]);
      const d = (sign * step) / Math.max(0.5, 1 + a.dot(b));
      return { x: p.x + d * (a.x + b.x), y: p.y + d * (a.y + b.y) };
    });
  }
  // El mismo perfil se puede tornear en ambas direcciones. El sentido de la
  // normal distingue el canto exterior de la pared interior de un alojamiento.
  function border(
    poly,
    path,
    profile,
    kind = 10,
    inside = false,
    coords = null
  ) {
    const sign = winding(path) * (inside ? -1 : 1);
    let prior = null,
      height = 0,
      expand = 0;
    for (const [inflate, z, section = kind] of profile) {
      const current = offset(path, inflate).map((p) => vec(p.x, p.y, z));
      if (prior) {
        let s = 0;
        for (let i = 0; i < path.length; i++) {
          const j = (i + 1) % path.length;
          const a = prior[i],
            b = prior[j],
            c = current[j],
            d = current[i];
          const delta = distance(a, b);
          if (delta < 1e-6) continue;
          const horizontal = normal(a, b).scale(sign * Math.abs(z - height));
          const n = unit(
            horizontal.vadd(
              vec(
                0,
                0,
                (inflate - expand) * Math.sign(height - z) * (inside ? -1 : 1)
              )
            )
          );
          const uv = (t, h) => ({ x: 0.195 + t * 0.13, y: 0.5 - h * 0.39 });
          const u = ((s % 3.1) + 0.07) * 0.65,
            v = u + Math.min(4.5, delta);
          const pts = [a, b, c, d];
          poly(
            pts,
            n,
            coords
              ? pts.map(coords)
              : [uv(u, height), uv(v, height), uv(v, z), uv(u, z)],
            section
          );
          s += delta;
        }
      }
      prior = current;
      height = z;
      expand = inflate;
    }
  }
  function panel(t, name, r, tex, opt = {}) {
    const { w, h, z } = r;
    if (!(w > 0.0001 && h > 0.0001)) return;
    const p = opt.point || vec(r.x, r.y, z);
    const depth = opt.depth ?? 0.106,
      bevel = Math.min(opt.bevel ?? 0.008, depth * 0.34);
    const outline = opt.path || box(w, h, opt.cut ?? 0.033);
    const holes = (opt.holes || []).filter((b) => b.path?.length >= 3);
    const top = bevel ? offset(outline, -bevel) : outline;
    const kind = opt.kind ?? 8;
    const profile = opt.profile || [
      [0, 0],
      ...(bevel ? [[bevel, -bevel]] : []),
      [bevel, -depth + bevel],
      ...(bevel ? [[0, -depth]] : []),
    ];
    const key = [
      name,
      kind,
      !!opt.backTex,
      opt.sideKind,
      signature(outline),
      holes
        .map((o) => [signature(o.path), o.depth, o.noFloor, o.lined].join('/'))
        .join(':'),
      profile.flat().join(','),
    ].join('|');
    const uv = (v) => ({ x: v.x / w, y: v.y / h });
    const print = t.mesh('tapa/' + key, (poly) => {
      if (opt.printTop) opt.printTop(poly, bevel, kind);
      else plane(poly, [top, ...holes.map((o) => o.path)], 0, uv, kind);
      for (const o of holes)
        if (!o.noFloor) plane(poly, [o.path], -o.depth, uv, o.kind || kind);
    });
    t.add(print, tex, p, opt.basis, opt);
    if (depth <= 0) return;
    const flank = t.mesh('canto/' + key, (poly) => {
      border(poly, top, profile, opt.sideKind || 10);
      if (!opt.backTex)
        plane(poly, [outline], -depth, uv, opt.sideKind || 10, vec(0, 0, -1));
    });
    t.add(
      flank,
      opt.sideTex || t.skin(deskWalnut, () => deskWalnut),
      p,
      opt.basis,
      opt
    );
    if (opt.backTex) {
      const back = t.mesh('vuelta/' + key, (poly) => {
        plane(
          poly,
          [top],
          -depth,
          (v) => ({ x: 1 - v.x / w, y: v.y / h }),
          8,
          vec(0, 0, -1)
        );
      });
      t.add(back, opt.backTex, p, opt.basis, opt);
    }
    if (holes.length) {
      const lining = t.mesh('alveolos/' + key, (poly) => {
        for (const hole of holes)
          if (!hole.lined)
            border(
              poly,
              hole.path,
              [
                [0, 0],
                [0, -hole.depth],
              ],
              12,
              true,
              uv
            );
      });
      t.add(lining, tex, p, opt.basis, opt);
    }
  }
  // Barras de sección redonda. Normales por vértice para que la luz avance
  // sobre la anilla de Equipo, las asas, el asta y el aro de la brújula.
  function tube(poly, points, radius, kind = 19, segments = 12) {
    if (poly.lean) segments = Math.min(segments, 5);
    let circle = null,
      lastTangent = null;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const axis = unit(
        points[Math.min(points.length - 1, i + 1)].vsub(
          points[Math.max(0, i - 1)]
        )
      );
      let tangent = lastTangent
        ? lastTangent.vsub(axis.scale(axis.dot(lastTangent)))
        : axis.cross(Math.abs(axis.z) > 0.92 ? vec(1, 0, 0) : up);
      if (tangent.length() < 1e-5)
        tangent = axis.cross(Math.abs(axis.z) > 0.92 ? vec(1, 0, 0) : up);
      tangent = unit(tangent);
      lastTangent = tangent;
      const b = axis.cross(tangent);
      const next = [];
      for (let j = 0; j < segments; j++) {
        const angle = (j * tau) / segments,
          n = tangent.scale(Math.cos(angle)).vadd(b.scale(Math.sin(angle)));
        next.push({
          p: p.vadd(n.scale(typeof radius === 'function' ? radius(i) : radius)),
          n,
        });
      }
      if (circle)
        for (let j = 0; j < segments; j++) {
          const k = (j + 1) % segments,
            vs = [circle[j], circle[k], next[k], next[j]];
          poly(
            vs.map((a) => a.p),
            vs.map((a) => a.n),
            null,
            kind
          );
        }
      circle = next;
    }
  }
  function orb(poly, p, r, k = 19, squash = 1) {
    const n = poly.lean ? 10 : 16,
      steps = poly.lean ? 6 : 10;
    const sample = (i, j) => {
      const x = (j * tau) / n,
        a = (i * Math.PI) / steps;
      const normal = vec(
        Math.cos(x) * Math.sin(a),
        Math.sin(x) * Math.sin(a),
        Math.cos(a)
      );
      const d = normal.scale(r);
      d.z *= squash;
      return {
        p: p.vadd(d),
        n: unit(vec(normal.x, normal.y, normal.z / squash)),
      };
    };
    for (let i = 0; i < steps; i++)
      for (let j = 0; j < n; j++) {
        const vs = [
          sample(i, j),
          sample(i + 1, j),
          sample(i + 1, j + 1),
          sample(i, j + 1),
        ];
        poly(
          vs.map((a) => a.p),
          vs.map((a) => a.n),
          null,
          k
        );
      }
  }
  function hardware(t, id, at, make, opt = {}) {
    const model = t.mesh('herraje/' + id, make);
    t.add(
      model,
      t.skin(deskWalnut, () => deskWalnut),
      at,
      opt.basis,
      { brass: true, ...opt }
    );
  }
  return {
    pos,
    rect,
    screen,
    mesa,
    basis,
    matrix,
    compose,
    spin,
    box,
    local,
    localBox3D,
    ringPath,
    signature,
    plane,
    offset,
    border,
    panel,
    tube,
    orb,
    hardware,
  };
})();
