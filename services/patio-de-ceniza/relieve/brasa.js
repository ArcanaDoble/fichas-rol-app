// Luz de las miniaturas. La parte de escena recibida es el único origen de
// información. El cálculo de visibilidad y las reglas continúan en el Patio.
const fuegoDeMesa = (() => {
  let sheet = null,
    version = 0,
    stamp = '',
    count = 0,
    burning = [],
    crowns = [];
  function prepare(scene) {
    // Las ramas encendidas se animan con su propio dibujo. Para iluminar
    // los alrededores el máster puede colocar un foco independiente.
    crowns = (scene?.props || [])
      .filter((a) => !a.hidden && a.arbol?.startsWith('local-02-'))
      .map((a) => {
        const p = volumen.mesa({ x: a.x + a.dx, y: a.y + a.dy });
        const d = Math.min(a.width, a.height / a.ratio);
        return {
          x: p.x,
          y: p.y,
          z: d * 0.5,
          w: d * 0.55,
          h: d * 0.55,
          d: d * 0.62,
        };
      });
    // El ensayo pertenece al máster que lo sostiene. No cambia la niebla,
    // la luz de reglas ni lo que reciben los otros puestos.
    const preview = cajonDePaisaje.lightPreview;
    if (preview && scene)
      scene = {
        ...scene,
        props: [
          ...scene.props.filter(
            (p) => p.kind !== 'light' || p.x !== preview.x || p.y !== preview.y
          ),
          preview,
        ],
      };
    if (!scene?.props.some((a) => a.kind === 'light' && !a.hidden)) {
      stamp = '';
      sheet = null;
      count = 0;
      burning = [];
      return;
    }
    const fog = new Set((scene?.fog || []).map(([x, y]) => x + y * columns));
    const table = miradaDeMesa.vista || direccion.estado;
    const masonry = new Set(),
      holes = new Set();
    const vapour = [];
    for (const z of table?.utiles?.areas || []) {
      if (z.hidden) continue;
      if (z.kind === 'mist' || z.kind === 'smoke') vapour.push(z.cells);
      if (
        !['wall', 'water', 'stairs', 'hazard', 'void'].includes(z.kind) &&
        !z.texture
      )
        continue;
      for (const [x, y] of z.cells) {
        const k = x + y * columns;
        if (z.kind === 'void') holes.add(k);
        if (z.kind === 'wall' && !holes.has(k)) masonry.add(k);
        else masonry.delete(k);
      }
    }
    for (const z of table?.magia?.nieblas || []) vapour.push(z.cells);
    const flames =
      scene?.props.filter(
        (a) =>
          a.kind === 'light' &&
          !a.hidden &&
          !fog.has(a.x + a.y * columns) &&
          !masonry.has(a.x + a.y * columns)
      ) || [];
    count = flames.length;
    burning = flames
      .filter((a) => !a.style || a.style === 'torch')
      .map((a) => {
        const p = volumen.mesa({ x: a.x + (a.dx || 0), y: a.y + (a.dy || 0) });
        return {
          x: p.x,
          y: p.y,
          z: 0.15,
          w: a.radius || 3,
          h: a.radius || 3,
          d: 0.74,
        };
      });
    if (!count) {
      stamp = '';
      sheet = null;
      return;
    }
    // Misma copa o tronco que interviene en la visión. El puesto sólo
    // recibe las celdas que ha descubierto, aunque la copa siga fuera.
    const shade =
      table?.utiles?.shade ??
      scene.props
        .filter((a) => a.kind === 'tree' && !a.hidden)
        .map((a) => [a.x, a.y]);
    const blocks = (e) =>
      !e.hidden &&
      (e.kind === 'wall' || !e.open) &&
      !['window', 'fence', 'grate'].includes(e.style);
    const walls = scene.edges.filter(blocks);
    const lines = (scene.lines || []).filter((e) => !e.handleOnly && blocks(e));
    const rocks = new Map();
    for (const z of scene.terrainZones || [])
      for (const [x, y] of z.cells)
        rocks.set(x + y * columns, z.material === 'rock');
    for (const [k, solid] of rocks) if (solid) masonry.add(k);
    const key = JSON.stringify([
      !!preview,
      columns,
      rows,
      view.portrait,
      flames,
      walls,
      lines,
      scene.fog,
      shade,
      vapour,
      [...masonry],
    ]);
    if (stamp === key) return;
    version++;
    stamp = key;
    const vertical = new Uint8Array((columns + 1) * rows),
      horizontal = new Uint8Array(columns * (rows + 1)),
      dark = new Uint8Array(columns * rows);
    for (const e of walls) {
      if (e.axis === 'v') vertical[e.x + e.y * (columns + 1)] = 1;
      else horizontal[e.x + e.y * columns] = 1;
    }
    for (const k of fog) dark[k] = 1;
    for (const [x, y] of shade) dark[x + y * columns] = 1;
    for (const k of masonry) dark[k] = 1;
    const clouds = new Uint16Array(columns * rows);
    for (const cells of vapour)
      for (const [x, y] of cells || []) clouds[x + y * columns] = 1;
    let group = 1;
    for (let i = 0; i < clouds.length; i++) {
      if (clouds[i] !== 1) continue;
      clouds[i] = ++group;
      const queue = [i];
      for (const k of queue)
        for (const next of [
          k - columns,
          k + columns,
          k % columns ? k - 1 : -1,
          k % columns < columns - 1 ? k + 1 : -1,
        ])
          if (clouds[next] === 1) {
            clouds[next] = group;
            queue.push(next);
          }
    }
    // Un rayo atraviesa primero el canto vertical u horizontal más cercano.
    // La pared corta la luz a mitad de la silueta, incluso en diagonal.
    let segments = [];
    function visible(x, y, u, v, ox, oy) {
      const dx = u - (x + 0.5 + ox),
        dy = v - (y + 0.5 + oy);
      for (let i = 0; i < segments.length; i++) {
        const s = segments[i];
        if (dx < s.left || dx > s.right || dy < s.top || dy > s.bottom)
          continue;
        const a = dy * s.ax - dx * s.ay,
          b = dy * s.bx - dx * s.by;
        if ((a > 1e-8 && b > 1e-8) || (a < -1e-8 && b < -1e-8)) continue;
        const tip = s.base + s.vy * dx - s.vx * dy;
        if ((s.base > 1e-8 && tip > 1e-8) || (s.base < -1e-8 && tip < -1e-8))
          continue;
        return false;
      }
      const sx = dx < 0 ? -1 : 1,
        sy = dy < 0 ? -1 : 1;
      const ex = Math.floor(u),
        ey = Math.floor(v);
      const stepX = 1 / Math.abs(dx),
        stepY = 1 / Math.abs(dy);
      const within = clouds[x + y * columns];
      if (within && within !== clouds[ex + ey * columns]) return false;
      let tx = (0.5 - ox * sx) * stepX,
        ty = (0.5 - oy * sy) * stepY;
      while (x !== ex || y !== ey) {
        const vx = x !== ex && (y === ey || tx <= ty + 1e-8),
          vy = y !== ey && (x === ex || ty <= tx + 1e-8);
        const ix = x + Number(sx > 0) + y * (columns + 1),
          iy = x + (y + Number(sy > 0)) * columns;
        if (vx && (vertical[ix] || (vy && vertical[ix + sy * (columns + 1)])))
          return false;
        if (vy && (horizontal[iy] || (vx && horizontal[iy + sx]))) return false;
        if (vx) {
          tx += stepX;
          x += sx;
        }
        if (vy) {
          ty += stepY;
          y += sy;
        }
        if (
          (x !== ex || y !== ey) &&
          (dark[x + y * columns] || (!within && clouds[x + y * columns]))
        )
          return false;
      }
      return true;
    }
    // Energía, dirección horizontal y temperatura media. El shader recupera
    // la altura del vector unitario, sin otra textura por cada tipo de luz.
    const d = Math.min(
      48,
      Math.floor(640 / Math.max(rows, columns)),
      count > 32 ? 12 : count > 12 ? 22 : preview ? 26 : 48
    );
    const width = d * view.cols,
      height = d * view.rows;
    const data = new Uint8Array(width * height * 4);
    const rays = new Float32Array(data.length);
    for (const a of flames) {
      const ox = a.dx || 0,
        oy = a.dy || 0;
      const tone = { cold: 1, bulb: 0.56, focus: 0.25, torch: 0 }[a.style] || 0;
      const x = a.x + 0.5 + ox,
        y = a.y + 0.5 + oy,
        r = clamp(a.radius || 3, 1, 12);
      // Preparar sólo los segmentos que alcanza cada foco, relativos a su origen.
      segments = [];
      for (const line of lines) {
        const ax = line.ax - x,
          ay = line.ay - y,
          bx = line.bx - x,
          by = line.by - y;
        const vx = bx - ax,
          vy = by - ay;
        const u = clamp(-(ax * vx + ay * vy) / (vx * vx + vy * vy || 1), 0, 1);
        if ((ax + vx * u) ** 2 + (ay + vy * u) ** 2 > r * r) continue;
        segments.push({
          ax,
          ay,
          bx,
          by,
          vx,
          vy,
          base: vx * ay - vy * ax,
          left: Math.min(ax, bx) > 0 ? Math.min(ax, bx) - 1e-8 : -Infinity,
          right: Math.max(ax, bx) < 0 ? Math.max(ax, bx) + 1e-8 : Infinity,
          top: Math.min(ay, by) > 0 ? Math.min(ay, by) - 1e-8 : -Infinity,
          bottom: Math.max(ay, by) < 0 ? Math.max(ay, by) + 1e-8 : Infinity,
        });
      }
      const left = Math.max(0, Math.floor(d * (x - r))),
        right = Math.min(columns * d, Math.ceil(d * (x + r)));
      const top = Math.max(0, Math.floor(d * (y - r))),
        bottom = Math.min(rows * d, Math.ceil(d * (y + r)));
      for (let j = top; j < bottom; j++) {
        const py = (j + 0.5) / d,
          dy = y - py;
        for (let i = left; i < right; i++) {
          const px = (i + 0.5) / d,
            dx = x - px,
            r2 = dx * dx + dy * dy;
          if (r2 >= r * r || fog.has(Math.floor(px) + columns * Math.floor(py)))
            continue;
          const k =
            4 *
            (view.portrait
              ? width - 1 - j + width * (height - 1 - i)
              : i + width * j);
          if (rays[k] >= 3 || !visible(a.x, a.y, px, py, ox, oy)) continue;
          const roll = 1 - r2 / (r * r);
          const power = (roll * roll) / (1 + 2.04 * r2);
          const dir = power / Math.sqrt(0.13 + r2);
          rays[k] += power;
          rays[k + 1] += dir * (view.portrait ? -dy : dx);
          rays[k + 2] += dir * (view.portrait ? -dx : dy);
          rays[k + 3] += power * tone;
        }
      }
    }
    // Penumbra en las diagonales. El filtro se detiene ante un canto
    // cerrado y no puede arrastrar luz al otro lado de la puerta.
    const blur = new Float32Array(rays.length);
    for (let pass = 0; pass < 2; pass++) {
      const step = pass ? 4 * width : 4,
        source = pass ? blur : rays,
        out = pass ? rays : blur;
      const limit = pass ? height : width;
      out.fill(0);
      const half = Math.max(1, Math.round(0.076 * d));
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const k = 4 * (x + y * width),
            t = pass ? y : x;
          const col = Math.floor((view.portrait ? height - 1 - y : x) / d),
            row = Math.floor((view.portrait ? width - 1 - x : y) / d);
          if (fog.has(col + row * columns)) continue;
          const linked = (sign) => {
            const plus = view.portrait ? -sign : sign,
              b = Number(plus > 0);
            if ((pass === 0) !== view.portrait)
              return (
                !vertical[col + b + row * (columns + 1)] &&
                !dark[col + plus + row * columns]
              );
            return (
              !horizontal[col + (row + b) * columns] &&
              !dark[col + (row + plus) * columns]
            );
          };
          const offset = t % d;
          const a =
            t >= half && (offset >= half || linked(-1))
              ? -half
              : -Math.min(half, offset);
          const b =
            t + half < limit && (d - 1 - offset >= half || linked(1))
              ? half
              : Math.min(half, d - 1 - offset);
          let weight = 0;
          for (let j = a; j <= b; j++) {
            const n = k + step * j,
              f = half + 1 - Math.abs(j);
            weight += f;
            for (let c = 0; c < 4; c++) out[k + c] += source[n + c] * f;
          }
          for (let c = 0; c < 4; c++) out[k + c] /= weight;
        }
    }
    for (let i = 0; i < rays.length; i += 4) {
      const power = rays[i];
      if (power === 0) {
        data[i + 1] = data[i + 2] = 128;
        continue;
      }
      data[i] = Math.round(255 * (1 - Math.exp(-1.75 * power)));
      data[i + 1] = Math.round(128 + (127 * rays[i + 1]) / power);
      data[i + 2] = Math.round(128 + (127 * rays[i + 2]) / power);
      data[i + 3] = Math.min(255, Math.round((255 * rays[i + 3]) / power));
    }
    sheet = { width, height, data, version };
  }
  return {
    prepare,
    animated(c, outside) {
      return (
        burning.some((r) => !outside(r, c, false)) ||
        crowns.some((r) => !outside(r, c, false))
      );
    },
    get fires() {
      return burning.length + crowns.length;
    },
    get count() {
      return count;
    },
    get sheet() {
      return sheet;
    },
  };
})();
