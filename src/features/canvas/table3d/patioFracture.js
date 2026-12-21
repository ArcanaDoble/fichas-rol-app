import * as THREE from 'three';
import { medallionMesh } from './patioMedallions';

// The cut, rotation, fall and fade follow Patio de Ceniza, fuente/fractura.js.
const radius = 0.423;
const halfThickness = 0.145 / 2;
const debrisHold = 2;
const debrisFade = 0.65;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const circle = Array.from({ length: 64 }, (_, i) => {
  const a = (i * Math.PI) / 32;
  return { x: Math.cos(a), y: Math.sin(a) };
});

const fractureSeeds = [
  [-0.63, -0.3],
  [-0.08, -0.67],
  [0.46, -0.47],
  [-0.38, 0.1],
  [0.04, -0.08],
  [0.68, 0.12],
  [-0.5, 0.61],
  [0.07, 0.55],
  [0.49, 0.66],
];

function cutHalfPlane(poly, nx, ny, limit) {
  const out = [];
  let last = poly.at(-1);
  let old = last.x * nx + last.y * ny - limit;
  for (const p of poly) {
    const d = p.x * nx + p.y * ny - limit;
    if (d < 0 !== old < 0) {
      const t = old / (old - d);
      out.push({ x: mix(last.x, p.x, t), y: mix(last.y, p.y, t) });
    }
    if (d <= 0) out.push(p);
    last = p;
    old = d;
  }
  return out;
}

function rimEdge(a, b) {
  return Math.hypot((a.x + b.x) / 2, (a.y + b.y) / 2) > radius * 0.984;
}

function chipEdge(a, b) {
  const len = Math.hypot(a.x - b.x, a.y - b.y);
  if (rimEdge(a, b) || len < 0.062) return [];
  const reverse = a.x > b.x || (Math.abs(a.x - b.x) < 1e-7 && a.y > b.y);
  const [v, w] = reverse ? [b, a] : [a, b];
  const nx = (v.y - w.y) / len,
    ny = (w.x - v.x) / len;
  const sign = Math.cos(Math.round(70 * (v.x + w.y))) > 0 ? 1 : -1;
  const points = [0.34, 0.63].map((t, i) => {
    const o = sign * (i === 0 ? 0.055 : -0.039) * len;
    return { x: mix(v.x, w.x, t) + nx * o, y: mix(v.y, w.y, t) + ny * o };
  });
  return reverse ? points.reverse() : points;
}

function makeShards(direction) {
  const disk = circle.map(({ x, y }) => ({
    x: x * radius * 0.99,
    y: y * radius * 0.99,
  }));
  const angle = Math.atan2(direction.z, direction.x) + 0.28;
  const ca = Math.cos(angle),
    sa = Math.sin(angle);
  const sites = fractureSeeds.map(([x, y]) => ({
    x: (x * ca - y * sa) * radius,
    y: (x * sa + y * ca) * radius,
  }));
  return sites.map((site, i) => {
    let poly = disk;
    for (const other of sites) {
      if (other === site) continue;
      const nx = other.x - site.x,
        ny = other.y - site.y;
      poly = cutHalfPlane(
        poly,
        nx,
        ny,
        (nx * (other.x + site.x) + ny * (other.y + site.y)) / 2
      );
    }
    poly = poly.flatMap((a, k) => [
      a,
      ...chipEdge(a, poly[(k + 1) % poly.length]),
    ]);
    let area2 = 0,
      mx = 0,
      my = 0;
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k],
        b = poly[(k + 1) % poly.length],
        cross = a.x * b.y - b.x * a.y;
      area2 += cross;
      mx += (a.x + b.x) * cross;
      my += (a.y + b.y) * cross;
    }
    const center = { x: mx / (3 * area2), y: my / (3 * area2) };
    const len = Math.max(0.06, Math.hypot(center.x, center.y));
    const rx = center.x / len,
      ry = center.y / len;
    const energy = 0.42 + ((i * 7) % 9) * 0.079,
      spin = i % 2 ? 1 : -1;
    return {
      poly,
      center,
      x: center.x,
      y: center.y,
      z: halfThickness + 0.014,
      ax: 0,
      ay: 0,
      az: 0,
      vx: rx * energy + direction.x * 0.49,
      vy: ry * energy + direction.z * 0.49,
      vz: 2.65 + ((i * 5) % 9) * 0.17,
      wx: spin * (1.35 + ((i * 5) % 7) * 0.83),
      wy: (ry + 0.15) * 3.6,
      wz: spin * (0.8 + (i % 5) * 0.64),
      hits: 0,
      sleep: false,
    };
  });
}

function floorSupport(s) {
  const sz = Math.sin(s.ay);
  const tilt = Math.cos(s.ay) * Math.sin(s.ax);
  let lowest = 0;
  for (const v of s.poly)
    lowest = Math.min(
      lowest,
      -(v.x - s.center.x) * sz + (v.y - s.center.y) * tilt
    );
  return (
    Math.abs(Math.cos(s.ay) * Math.cos(s.ax)) * halfThickness - lowest + 0.004
  );
}

function fractureMesh({ poly, center }, materials) {
  const positions = [],
    uv = [];
  const vertex = (v, h, tx, ty) => {
    positions.push(v.x - center.x, h, v.y - center.y);
    uv.push(tx, ty);
  };
  const geo = new THREE.BufferGeometry();
  const triangles = THREE.ShapeUtils.triangulateShape(
    poly.map((p) => new THREE.Vector2(p.x, p.y)),
    []
  );
  for (const [face, y] of [
    [0, halfThickness],
    [1, -halfThickness],
  ]) {
    const start = positions.length / 3;
    for (const t of triangles)
      for (const index of t) {
        const v = poly[index];
        vertex(v, y, 0.5 + v.x / (radius * 2), 0.5 - v.y / (radius * 2));
      }
    geo.addGroup(start, positions.length / 3 - start, face);
  }
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length];
    const start = positions.length / 3;
    for (const [v, y, u, t] of [
      [a, 1, 0, 1],
      [b, 1, 1, 1],
      [a, -1, 0, 0],
      [b, 1, 1, 1],
      [b, -1, 1, 0],
      [a, -1, 0, 0],
    ])
      vertex(v, y * halfThickness, u, t);
    geo.addGroup(start, 6, rimEdge(a, b) ? 2 : 3);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, materials);
}

function strikeSparks(direction, width) {
  const group = new THREE.Group();
  group.visible = false;
  group.position.set(
    -direction.x * 0.3 * width,
    0.16,
    -direction.z * 0.3 * width
  );
  for (let i = 0; i < 15; i++) {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const spark = new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({
        color: '#ffe1a0',
        transparent: true,
        depthWrite: false,
      })
    );
    spark.frustumCulled = false;
    const speed = 0.7 + (i % 5) * 0.63,
      angle = i * 2.39996;
    spark.userData = {
      vx: speed * Math.cos(angle),
      vz: speed * Math.sin(angle),
      up: 1 + (i % 4) * 0.78,
      life: 0.28 + 0.045 * (i % 6),
    };
    group.add(spark);
  }
  return group;
}

function stepSparks(group, t) {
  if (!group) return;
  group.visible = t < 0.51;
  if (!group.visible) return;
  for (const spark of group.children) {
    const { vx, vz, up, life } = spark.userData;
    const alpha = Math.max(0, 1 - t / life);
    spark.visible = alpha > 0;
    const x = vx * t,
      y = up * t - 5 * t * t,
      z = vz * t;
    const trail = alpha * 0.033,
      vy = up - 10 * t;
    const vertices = spark.geometry.attributes.position;
    vertices.setXYZ(0, x, y, z);
    vertices.setXYZ(1, x - vx * trail, y - vy * trail, z - vz * trail);
    vertices.needsUpdate = true;
    spark.material.opacity = alpha;
  }
}

function patina(lib, torn) {
  const size = torn ? [144, 54] : [300, 300];
  return lib.texture('patio:fractura:' + torn, ...size, (ctx, w, h) => {
    const image = ctx.createImageData(w, h);
    let seed = 147124;
    const grain = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const lattice = Float32Array.from({ length: 256 * 256 }, grain);
    const mineral = (x, y) => {
      const ix = Math.floor(x),
        iy = Math.floor(y);
      const u = ease(x - ix),
        v = ease(y - iy);
      const a = (iy & 255) * 256,
        b = ((iy + 1) & 255) * 256;
      return mix(
        mix(lattice[a + (ix & 255)], lattice[a + ((ix + 1) & 255)], u),
        mix(lattice[b + (ix & 255)], lattice[b + ((ix + 1) & 255)], u),
        v
      );
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const k = (y * w + x) * 4;
        const pits = grain();
        if (torn) {
          const coarse = mineral(x * 0.13, y * 0.2);
          const flute = mineral(x * 0.38 + y * 0.07, y * 0.027);
          const v =
            57 + coarse * 62 + flute * 67 + pits * 39 + (pits > 0.95 ? 29 : 0);
          image.data.set([v * 1.04, v * 0.99, v * 0.89, 255], k);
        } else {
          const r = Math.hypot(x - 150, y - 150);
          const tarnish = clamp(
            (mineral(x * 0.038, y * 0.04) - 0.53) * 3,
            0,
            1
          );
          const lum =
            9 * mineral(x * 0.11, y * 0.1) +
            17 * pits +
            5 * Math.sin(r * 1.7) +
            11 * (1 - x / 300);
          image.data.set(
            [
              105 + lum - 50 * tarnish,
              70 + lum - 9 * tarnish,
              51 + lum + 5 * tarnish,
              255,
            ],
            k
          );
        }
      }
    }
    ctx.putImageData(image, 0, 0);
    if (torn) return;
    for (const radius of [126, 119, 72, 65, 24]) {
      for (const [r, color, width] of [
        [radius, '#563f34', 2.3],
        [radius - 1.4, '#d0a37799', 1.2],
      ]) {
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
    ctx.translate(w / 2, h / 2);
    for (let i = 0; i < 48; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 24);
      ctx.beginPath();
      ctx.moveTo(0, -117);
      ctx.lineTo(0, i % 4 ? -111 : -107);
      ctx.strokeStyle = '#e0af8082';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.moveTo(0, -61);
      ctx.lineTo(-6, -27);
      ctx.lineTo(0, -34);
      ctx.lineTo(6, -27);
      ctx.closePath();
      ctx.fillStyle = '#c5a47b';
      ctx.fill();
      ctx.restore();
    }
  });
}

export function makePatioFracture(table, fallen, direction, delay) {
  const { p, h, node: old } = fallen;
  const node = new THREE.Group();
  node.position.copy(old.position);
  node.position.y -= h / 2;
  const texture = old.userData.texture;
  const plate = medallionMesh(p.width, p.depth, h, true, texture);
  plate.position.y = h * 0.5;
  plate.quaternion.copy(old.quaternion);
  node.add(plate);
  const material = (map, color = 0xffffff) =>
    new THREE.MeshBasicMaterial({
      map,
      color,
      side: THREE.DoubleSide,
      transparent: true,
    });
  const materials = [
    material(texture),
    material(patina(table.lib, false)),
    material(null, '#8c5240'),
    material(patina(table.lib, true)),
  ];
  const parts = makeShards(direction);
  const shards = new THREE.Group();
  const sparks = table.reduceMotion ? null : strikeSparks(direction, p.width);
  shards.scale.set(
    p.width / (radius * 2),
    h / (halfThickness * 2),
    p.depth / (radius * 2)
  );
  shards.visible = false;
  node.add(shards);
  if (sparks) node.add(sparks);
  for (const s of parts) {
    s.mesh = fractureMesh(s, materials);
    s.mesh.position.set(s.x, s.z, s.y);
    shards.add(s.mesh);
  }
  return {
    node,
    plate,
    shards,
    sparks,
    parts,
    materials,
    kind: 'fracture',
    piece: p,
    height: h,
    quiet: table.reduceMotion,
    t: -delay,
    restTime: 0,
    opacity: 1,
    settled: false,
  };
}

export function stepPatioFracture(f, dt, table) {
  const previous = f.t;
  f.t += dt;
  if (f.t < 0) return false;
  if (previous <= 0 && !f.quiet) table.audio.fracture();
  stepSparks(f.sparks, f.t);
  f.plate.visible = f.t < 0.085;
  f.shards.visible = !f.plate.visible;
  if (f.plate.visible) return false;
  if (f.settled) {
    f.restTime += dt;
    f.opacity = 1 - ease(clamp((f.restTime - debrisHold) / debrisFade, 0, 1));
    for (const mat of f.materials) mat.opacity = f.opacity;
    return f.opacity <= 0;
  }
  const { cols, rows } = table.game.scenes[table.game.sceneId];
  const { x, z } = f.node.position,
    scale = f.shards.scale;
  for (const [i, s] of f.parts.entries()) {
    if (s.sleep) continue;
    if (f.quiet) {
      s.x = s.center.x * 1.27;
      s.y = s.center.y * 1.27;
      s.z = halfThickness + 0.004;
      s.sleep = true;
    } else {
      s.vz -= 14 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      const cx = clamp(
        s.x,
        (0.22 - x) / scale.x,
        (table.metricX(cols) - x - 0.22) / scale.x
      );
      const cz = clamp(s.y, (0.22 - z) / scale.z, (rows - z - 0.22) / scale.z);
      if (cx !== s.x) {
        s.x = cx;
        s.vx *= -0.43;
      }
      if (cz !== s.y) {
        s.y = cz;
        s.vy *= -0.43;
      }
      s.ax += s.wx * dt;
      s.ay += s.wy * dt;
      s.az += s.wz * dt;
      const support = floorSupport(s);
      if (s.z <= support && s.vz <= 0) {
        s.z = support;
        if (-s.vz > 0.8) {
          if (s.hits === 0 && (i === 0 || i === 5))
            table.audio.fracture(i ? 860 : 610);
          s.vz = -s.vz * 0.27;
          s.hits++;
        } else s.vz = 0;
        const brake = s.vz ? 0.73 : Math.exp(-10 * dt);
        s.vx *= brake;
        s.vy *= brake;
        s.wx *= brake;
        s.wy *= brake;
        s.wz *= brake;
      }
      if (s.hits && (s.z <= support + 0.06 || s.hits > 1)) {
        const k = 1 - Math.exp(-14 * dt);
        s.ax = mix(s.ax, Math.round(s.ax / Math.PI) * Math.PI, k);
        s.ay = mix(s.ay, Math.round(s.ay / Math.PI) * Math.PI, k);
      }
      if (f.t > 1.6) {
        s.ax = Math.round(s.ax / Math.PI) * Math.PI;
        s.ay = Math.round(s.ay / Math.PI) * Math.PI;
        s.z = halfThickness + 0.004;
        s.sleep = true;
      }
    }
    s.mesh.position.set(s.x, s.z, s.y);
    s.mesh.rotation.set(-s.ax, -s.az, -s.ay, 'YZX');
  }
  f.settled = f.parts.every((s) => s.sleep);
  return false;
}

export function posePatioStrike(node, blow, now) {
  const t = now - blow.start;
  if (t >= 0.62) return false;
  const { direction, distance, width, separation } = blow;
  const back = -0.25 * width,
    hit = Math.max(0, distance - separation);
  let move, height;
  if (t < 0.16) {
    const u = ease(clamp(t / 0.16, 0, 1));
    move = back * u;
    height = 0.7 * u;
  } else if (t < 0.255) {
    const u = ((t - 0.16) / 0.095) ** 2;
    move = mix(back, hit, u);
    height = mix(0.7, 0.065, u);
  } else {
    const u = clamp((t - 0.33) / 0.29, 0, 1);
    move = mix(hit, 0, ease(u));
    height = 0.065 * (1 - u) + Math.sin(Math.PI * u) * 0.3;
  }
  node.position.x += direction.x * move;
  node.position.y += height;
  node.position.z += direction.z * move;
  const tilt = t < 0.255 ? -0.25 : 0.1;
  node.rotateX(direction.z * tilt);
  node.rotateZ(-direction.x * tilt);
  return true;
}
