import * as T from './three.module.min.js';
import * as C from './cannon-es.js';
import { dieShapes, reading } from './troqueles.js';

export const grades = [4, 6, 8, 10, 12, 20];
const stone = {
  4: 'cobre',
  6: 'hueso',
  8: 'jade',
  10: 'ambar',
  12: 'lapis',
  20: 'obsidiana',
};
export const finishes = {
  4: 'rust',
  6: 'ivory',
  8: 'jade',
  10: 'amber',
  12: 'lapis',
  20: 'obsidian',
};
const up = new T.Vector3(0, 0, 1);
const vec = (v) => new T.Vector3(v.x, v.y, v.z);
const cache = new Map(),
  illustrations = {};
export async function polish(picture) {
  await Promise.all(
    [...Object.values(stone), 'critico', 'acero'].map(async (name) => {
      illustrations[name] = await picture('/arte/dado-' + name + '.webp');
    })
  );
}

// Un atlas por talla. Cada cara usa su propio plano tangente y el número que lee Cannon.
function dieModel(sides, style) {
  const shape = dieShapes.get(sides),
    vertices = shape.vertices.map(vec);
  const size = 320,
    count = Math.ceil(Math.sqrt(sides));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * count;
  const ctx = canvas.getContext('2d');
  const brass = style !== 'hueso' && style !== 'acero';
  const bevel = brass ? 0xe1b76a : 0xc2a575;
  const letter = brass ? '#fff1c8' : '#231817';
  const tris = [],
    border = [],
    uv = [],
    edges = new Map(),
    caps = vertices.map(() => []);
  shape.faces.forEach((ids, i) => {
    const normal = vec(shape.normals[i]);
    const center = ids
      .reduce((v, j) => v.add(vertices[j]), new T.Vector3())
      .divideScalar(ids.length);
    const along = shape.layouts?.[i]?.uv;
    const top = along ? along.findIndex((p) => p.y < 1e-4) : 0;
    const y = vertices[ids[top]].clone().sub(center).normalize();
    if (sides === 6) y.applyAxisAngle(normal, Math.PI / 4);
    const x = y.clone().cross(normal);
    const points = ids.map((j) => vertices[j].clone().sub(center));
    const dx = points.map((v) => v.dot(x)),
      dy = points.map((v) => -v.dot(y));
    const factor =
      (0.924 * size) /
      Math.max(
        Math.max(...dx) - Math.min(...dx),
        Math.max(...dy) - Math.min(...dy)
      );
    const ox = (i % count) * size,
      oy = Math.floor(i / count) * size;
    const coords = ids.map((_, k) => [
      size / 2 + factor * (dx[k] - (Math.min(...dx) + Math.max(...dx)) / 2),
      size / 2 + factor * (dy[k] - (Math.min(...dy) + Math.max(...dy)) / 2),
    ]);
    const cy = coords.reduce((n, p) => n + p[1], 0) / ids.length;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.drawImage(illustrations[style], 0, 0, size, size);
    const gradient = ctx.createRadialGradient(
      size / 2,
      cy,
      20,
      size / 2,
      cy,
      size * 0.55
    );
    gradient.addColorStop(0, brass ? '#10080024' : '#ffffff21');
    gradient.addColorStop(1, '#0e030579');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    function frame(scale, width, color) {
      ctx.beginPath();
      coords.forEach(([u, v]) =>
        ctx.lineTo(size / 2 + (u - size / 2) * scale, cy + (v - cy) * scale)
      );
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    frame(0.94, 6, '#28130988');
    frame(0.934, 3, brass ? '#f6d17b' : '#947342');
    frame(0.855, 1.5, brass ? '#efd398af' : '#93704395');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    function engraving(text, px, y) {
      ctx.font = 'bold ' + px + 'px Georgia, serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = brass ? '#210905' : '#fff4d0';
      ctx.shadowOffsetY = 3;
      ctx.shadowBlur = 3;
      ctx.shadowColor = '#080509';
      ctx.strokeText(text, 0, y);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = letter;
      ctx.fillText(text, 0, y);
      if ((text === '6' || text === '9') && sides !== 6)
        ctx.fillRect(-px * 0.17, y + px * 0.38, px * 0.34, px * 0.035);
    }
    if (sides === 4) {
      // Los tres números próximos a una punta son el mismo, incluso en la cara opuesta a la cámara.
      coords.forEach(([u, v], k) => {
        ctx.save();
        ctx.translate(size / 2, cy);
        ctx.rotate(Math.atan2(u - size / 2, cy - v));
        engraving(
          String(ids[k] + 1),
          70,
          -Math.hypot(u - size / 2, v - cy) * 0.498
        );
        ctx.restore();
      });
    } else if (sides === 6) {
      const pips = shape.values[i];
      for (const a of [-1, 0, 1])
        for (const b of [-1, 0, 1]) {
          if (
            !(
              (a === 0 && b === 0 && pips % 2) ||
              (a * b === 1 && pips >= 2) ||
              (a * b === -1 && pips >= 4) ||
              (b === 0 && a !== 0 && pips === 6)
            )
          )
            continue;
          ctx.beginPath();
          ctx.arc(
            size / 2 + a * 71,
            cy + b * 71,
            pips === 1 ? 34 : 24,
            0,
            Math.PI * 2
          );
          ctx.fillStyle = pips === 1 ? '#942216' : letter;
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#c9a158';
          ctx.stroke();
        }
    } else {
      ctx.translate(size / 2, cy);
      const n = String(shape.values[i]);
      engraving(
        n,
        (sides === 12 ? 206 : sides === 10 ? 149 : 146) *
          (n.length > 1 ? 0.73 : 1),
        4
      );
    }
    ctx.restore();
    // Frentes, aristas achaflanadas y vértices truncados, sin superponer otro sólido.
    const inset = points.map((v) =>
      v
        .clone()
        .multiplyScalar(sides === 4 ? 0.938 : 0.919)
        .add(center)
    );
    ids.forEach((id, k) => {
      caps[id].push(inset[k]);
      const j = (k + 1) % ids.length;
      const key = [id, ids[j]].sort((a, b) => a - b).join('/');
      if (edges.has(key)) {
        const [a, b] = edges.get(key);
        border.push(a, b, inset[k], a, inset[k], inset[j]);
      } else edges.set(key, [inset[k], inset[j]]);
    });
    for (let k = 1; k + 1 < ids.length; k++)
      for (const j of [0, k, k + 1]) {
        tris.push(inset[j]);
        uv.push(
          (ox + coords[j][0]) / canvas.width,
          1 - (oy + coords[j][1]) / canvas.height
        );
      }
  });
  caps.forEach((pts, i) => {
    const axis = vertices[i].clone().normalize();
    const x = pts[0].clone().cross(axis).normalize(),
      y = axis.clone().cross(x);
    const angle = (p) => Math.atan2(p.dot(y), p.dot(x));
    pts.sort((a, b) => angle(a) - angle(b));
    for (let j = 1; j + 1 < pts.length; j++)
      border.push(pts[0], pts[j], pts[j + 1]);
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const geo = new T.BufferGeometry().setFromPoints([...tris, ...border]);
  geo.setAttribute(
    'uv',
    new T.Float32BufferAttribute(
      uv.concat(new Array(border.length * 2).fill(0)),
      2
    )
  );
  geo.addGroup(0, tris.length, 0);
  geo.addGroup(tris.length, border.length, 1);
  geo.computeVertexNormals();
  const face = new T.MeshStandardMaterial({
    map,
    roughness: 0.36,
    metalness: 0.14,
  });
  const edge = new T.MeshStandardMaterial({
    color: bevel,
    roughness: 0.23,
    metalness: 0.82,
    side: T.DoubleSide,
  });
  const mesh = new T.Mesh(geo, [face, edge]);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function die(sides, radius, value = 0, style = stone[sides]) {
  const key = style + sides;
  if (!cache.has(key)) cache.set(key, dieModel(sides, style));
  const mesh = cache.get(key).clone();
  mesh.scale.setScalar(radius);
  const shape = dieShapes.get(sides);
  const index =
    sides === 4
      ? (value || 4) - 1
      : shape.values.indexOf(
          sides === 10 ? (value || 10) % 10 : value || sides
        );
  const axis = vec((sides === 4 ? shape.vertices : shape.normals)[index]);
  mesh.quaternion.setFromUnitVectors(axis, up);
  const ids = shape.faces[index];
  const tip = shape.layouts?.[index]?.uv.findIndex((p) => p.y < 0.0001) ?? 0;
  const dir = vec(
    shape.vertices[sides === 4 ? (index + 1) % 4 : ids[tip]]
  ).applyQuaternion(mesh.quaternion);
  mesh.rotateOnWorldAxis(
    up,
    Math.atan2(dir.x, dir.y) + (sides === 6 ? Math.PI / 4 : 0)
  );
  if (!value)
    mesh
      .rotateOnWorldAxis(up, sides * 0.41)
      .rotateOnWorldAxis(new T.Vector3(1, 0, 0), 0.18);
  return mesh;
}

export function bottom(mesh, sides) {
  return (
    -Math.min(
      ...dieShapes
        .get(sides)
        .vertices.map((p) => vec(p).applyQuaternion(mesh.quaternion).z)
    ) * mesh.scale.x
  );
}

const random = (lo, hi) => lo + (hi - lo) * Math.random();
const fixed = 1 / 120;
export const radius = (s) =>
  s === 4 ? 0.322 : s === 6 ? 0.322 : s === 8 ? 0.314 : 0.29;
export function roll(tiles, specs, from, impulse, sound) {
  const world = new C.World({
    gravity: new C.Vec3(0, 0, -23),
    allowSleep: true,
  });
  world.solver.iterations = 16;
  Object.assign(world.defaultContactMaterial, {
    restitution: 0.38,
    friction: 0.46,
  });
  const { cols: w, rows: h } = tiles;
  function barrier(x, y, z, a, b, c) {
    world.addBody(
      new C.Body({
        mass: 0,
        position: new C.Vec3(x, y, z),
        shape: new C.Box(new C.Vec3(a, b, c)),
      })
    );
  }
  barrier(0, 0, -0.3, w / 2, h / 2, 0.3);
  for (const sign of [-1, 1]) {
    barrier(sign * (w / 2 + 0.1), 0, 1, 0.1, h / 2 + 0.2, 3);
    barrier(0, sign * (h / 2 + 0.1), 1, w / 2 + 0.2, 0.1, 3);
  }
  const clamp = T.MathUtils.clamp;
  const moving = specs.map(({ sides, style }, i) => {
    const r = radius(sides),
      shape = dieShapes.get(sides);
    const hull = new C.ConvexPolyhedron({
      vertices: shape.vertices.map((v) => v.scale(r)),
      faces: shape.faces.map((f) => [...f]),
    });
    const body = new C.Body({
      mass: 1,
      shape: hull,
      angularDamping: 0.43,
      linearDamping: 0.23,
      sleepSpeedLimit: 0.16,
      sleepTimeLimit: 0.19,
    });
    body.position.set(
      clamp(
        from.x + ((i % 3) - Math.min(specs.length - 1, 2) / 2) * 0.69,
        -w / 2 + r,
        w / 2 - r
      ),
      clamp(from.y, -h / 2 + r, h / 2 - r),
      0.73 + i * 0.26
    );
    body.quaternion.setFromEuler(
      random(0, 6.28),
      random(0, 6.28),
      random(0, 6.28)
    );
    body.velocity.set(
      impulse.x + random(-1.5, 1.5),
      impulse.y + random(-1.2, 1.2),
      random(1.7, 3.8)
    );
    body.angularVelocity.set(random(-23, 23), random(-21, 21), random(-25, 25));
    let last = -1;
    body.addEventListener('collide', ({ contact }) => {
      const speed = Math.abs(contact.getImpactVelocityAlongNormal());
      if (speed > 1 && world.time - last > 0.055) {
        last = world.time;
        sound(speed, body.position.x / w);
      }
    });
    world.addBody(body);
    return { sides, body, mesh: die(sides, r, 0, style) };
  });
  // Las peanas de latón también desvían la tirada.
  for (const pawn of tiles.actors) {
    const n = Math.max(1, Math.floor(pawn.size));
    const pos = new C.Vec3(pawn.x + (n - w) / 2, (h - n) / 2 - pawn.y, 0.116);
    const cyl = new C.Cylinder(0.42 * pawn.size, 0.44 * pawn.size, 0.232, 20);
    const base = new C.Body({ mass: 0, shape: cyl, position: pos });
    base.quaternion.setFromEuler(Math.PI / 2, 0, 0);
    world.addBody(base);
  }
  let elapsed = 0,
    attempts = 0,
    surplus = 0;
  return {
    moving,
    advance(sec) {
      surplus += sec;
      while (surplus >= fixed) {
        world.step(fixed);
        surplus -= fixed;
        elapsed += fixed;
        if (
          elapsed > 0.4 &&
          (elapsed > 3.1 ||
            moving.every((d) => d.body.sleepState === C.Body.SLEEPING))
        ) {
          const reads = moving.map((d) => reading(d, false));
          const bad = reads.findIndex(
            (r, i) =>
              r.alignment < 0.996 || moving[i].body.velocity.length() > 0.24
          );
          if (bad < 0)
            return reads.map((r, i) => ({
              sides: moving[i].sides,
              value: r.value || 10,
              pose: pose(moving[i].body, tiles),
            }));
          if (++attempts > 5) throw Error('Dados de canto. Vuelve a lanzar.');
          const b = moving[bad].body;
          b.wakeUp();
          b.position.z += 0.35;
          b.velocity.set(random(-2, 2), random(-2, 2), 3.7);
          b.angularVelocity.set(13, 17, 11);
          elapsed = 0;
        }
      }
      for (const { body, mesh } of moving) {
        mesh.position.copy(body.position);
        mesh.quaternion.copy(body.quaternion);
      }
    },
  };
}

export function pose(body, table) {
  const p = body.position;
  return {
    x: p.x + (table.cols - 1) / 2,
    y: (table.rows - 1) / 2 - p.y,
    z: p.z,
    q: body.quaternion.toArray(),
  };
}
