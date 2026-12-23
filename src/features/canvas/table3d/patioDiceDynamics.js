// Contact and launch from Patio de Ceniza/fuente/fisica-dados.js. World units
// are grid cells. Height is Y in the shared Three/Cannon room.
import * as C from 'cannon-es';
import { collisionHull } from './patioDiceMoulds';
const { LOOT_GROUP, attachLootMaterials, loadPatioFriction } = require('./gameLoot.js');

const densities = {
  ivory: 0.92,
  jade: 1.19,
  steel: 1.62,
  rust: 1.52,
  amber: 0.82,
  lapis: 1.15,
  obsidian: 1.08,
  carnelian: 1.13,
  critical: 1.13,
};
const die = new C.Material('dado'),
  table = new C.Material('mesa'),
  rail = new C.Material('borde'),
  wood = new C.Material('madera');

export const MAP_DICE_GROUP = 2;

class DiceContactSolver extends C.GSSolver {
  solve(dt, world) {
    loadPatioFriction(world, dt, ({ bi, bj }) =>
      bi.material === die || bj.material === die || bi.patioLoot || bj.patioLoot
    );
    return super.solve(dt, world);
  }
}

export function patioWorld() {
  const world = new C.World({
    gravity: new C.Vec3(0, -22, 0),
    allowSleep: true,
    solver: new DiceContactSolver(),
  });
  world.solver.iterations = 22;
  world.solver.tolerance = 0.0001;
  world.broadphase = new C.SAPBroadphase(world);
  world.defaultContactMaterial.friction = 0.44;
  world.defaultContactMaterial.restitution = 0.28;
  for (const [other, friction, restitution] of [
    [die, 0.2, 0.44],
    [table, 0.23, 0.23],
    [wood, 0.23, 0.23],
    [rail, 0.22, 0.30],
  ]) {
    world.addContactMaterial(
      new C.ContactMaterial(die, other, {
        friction,
        restitution,
        contactEquationRelaxation: 3,
      })
    );
  }
  const floor = new C.Body({ mass: 0, shape: new C.Plane(), material: table });
  floor.quaternion.setFromAxisAngle(new C.Vec3(1, 0, 0), -Math.PI / 2);
  world.addBody(floor);
  world.lootMaterials = attachLootMaterials(world, [
    [table, 0.63, 0.62], [rail, 0.50, 0.62], [die, 0.36, 0.50], [wood, 0.52, 0.16],
  ]);
  return world;
}

export function patioDiceEdges(world) {
  const edges = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => {
    const edge = new C.Body({
      mass: 0, shape: new C.Plane(), material: rail, collisionFilterMask: MAP_DICE_GROUP | LOOT_GROUP,
    });
    edge.quaternion.setFromVectors(new C.Vec3(0, 0, 1), new C.Vec3(x, 0, z));
    world.addBody(edge);
    return edge;
  });
  return (width, depth) => {
    edges[0].position.x = 0.02;
    edges[1].position.x = width - 0.02;
    edges[2].position.z = 0.02;
    edges[3].position.z = depth - 0.02;
    for (const edge of edges) edge.aabbNeedsUpdate = true;
  };
}
export function tableMaterial(isDie, isWood) {
  return isDie ? die : isWood ? wood : table;
}

export function weighDie(body, sides, finish, radius) {
  const hull = collisionHull(Number(sides) === 100 ? 10 : sides);
  // Common conversion to the mass scale of NOMA's other freely movable pieces.
  const mass =
    0.14 * hull.volume * (densities[finish] || 1) * (radius / 0.34) ** 3;
  body.mass = mass;
  body.updateMassProperties();
  body.material = die;
  body.linearDamping = 0.19;
  body.angularDamping = 0.25;
  body.sleepTimeLimit = 0.24;
  body.sleepSpeedLimit = 0.12 * 0.34;
  const scale = mass * radius * radius;
  body.inertia.set(
    hull.inertia.x * scale,
    hull.inertia.z * scale,
    hull.inertia.y * scale
  );
  body.invInertia.set(
    1 / body.inertia.x,
    1 / body.inertia.y,
    1 / body.inertia.z
  );
  body.updateInertiaWorld(true);
}
const swipeWindow = 70;
export function recordDiePoint(samples, p, t) {
  const last = samples.at(-1);
  if (last) {
    if (t < last.t || (p.x === last.x && p.z === last.z)) return;
    if (t - last.t > swipeWindow) last.t = t - swipeWindow;
  }
  samples.push({ x: p.x, z: p.z, t });
  while (samples.length > 2 && samples[1].t <= t - swipeWindow) samples.shift();
}
export function dieSwipe(samples, now, gainMultiplier = 1.25, limit = 8.8) {
  const last = samples.at(-1),
    first = samples[0];
  if (samples.length < 2 || now - last.t >= 100) return { x: 0, z: 0 };
  const start = Math.max(first.t, last.t - swipeWindow),
    next = samples[1];
  const t = (start - first.t) / Math.max(1, next.t - first.t);
  const gain =
    (Math.max(0, Math.min(1, (100 - Math.max(0, now - last.t)) / 70)) * 1000) /
    Math.max(14, last.t - start);
  const vx = (last.x - first.x - (next.x - first.x) * t) * gain,
    vz = (last.z - first.z - (next.z - first.z) * t) * gain;
  const input = Math.hypot(vx, vz),
    speed = limit * Math.tanh((gainMultiplier * input) / limit);
  return input > 0
    ? { x: (vx * speed) / input, z: (vz * speed) / input }
    : { x: 0, z: 0 };
}
export function spinDie(body, velocity) {
  body.angularFactor.set(1, 1, 1);
  body.velocity.set(
    velocity.x,
    1.45 + Math.hypot(velocity.x, velocity.z) * 0.12,
    velocity.z
  );
  body.angularVelocity.set(
    (Math.random() - 0.5) * 13 + velocity.z * 0.45,
    (Math.random() - 0.5) * 10,
    (Math.random() - 0.5) * 13 - velocity.x * 0.45
  );
}
