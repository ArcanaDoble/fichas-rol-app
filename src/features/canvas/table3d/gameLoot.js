const C = require('cannon-es');

// Patio de Ceniza, fuente/fisica-botin.js and fuente/botin.js, in room axes (Y up).
const LOOT_SPECS = {
  oro: {
    name: 'Moneda de oro',
    art: 'moneda-mesa.webp',
    width: 0.32,
    height: 0.032,
    mass: 0.28,
    friction: 0.32,
    bounce: 0.35,
    damping: 0.37,
  },
  vendaje: {
    name: 'Vendaje',
    art: 'vendaje-mesa.webp',
    width: 0.45,
    height: 0.216,
    mass: 0.2,
    friction: 0.83,
    bounce: 0.035,
    damping: 0.84,
  },
  pergamino: {
    name: 'Pergamino',
    art: 'pergamino-mesa.webp',
    width: 0.57,
    height: 0.134,
    mass: 0.26,
    friction: 0.49,
    bounce: 0.09,
    damping: 0.59,
  },
  'pocion-de-curacion': {
    name: 'Poción de curación',
    art: 'pocion-de-curacion-mesa.webp',
    width: 0.54,
    height: 0.274,
    mass: 0.74,
    friction: 0.34,
    bounce: 0.19,
    damping: 0.42,
  },
};
const SUPPLY_KINDS = ['vendaje', 'pergamino', 'pocion-de-curacion'];
const PRACTICE_LOOT = [
  'oro',
  'vendaje',
  'pergamino',
  'oro',
  'pocion-de-curacion',
];
const LOOT_STEP = 1 / 120;
const LOOT_GROUP = 4;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const bagSlots = {
  oro: 'purse',
  vendaje: 'supply1',
  pergamino: 'supply2',
  'pocion-de-curacion': 'supply3',
};

function lootKind(piece) {
  if (piece?.kind === 'coin') return 'oro';
  return piece?.kind === 'loot' && SUPPLY_KINDS.includes(piece.lootKind)
    ? piece.lootKind
    : null;
}

function lootBagSlot(piece) {
  return bagSlots[lootKind(piece)];
}

function patioRotation(x, y, z) {
  const q = new C.Quaternion();
  q.setFromEuler(x, y, z);
  return new C.Quaternion(-q.x, -q.z, -q.y, q.w);
}

function attachLootMaterials(world, surfaces) {
  const materials = {};
  const pairs = [...surfaces];
  for (const [kind, spec] of Object.entries(LOOT_SPECS)) {
    const material = new C.Material(kind);
    pairs.push([material, spec.friction, spec.bounce]);
    for (const [other, grip, bounce] of pairs) {
      world.addContactMaterial(
        new C.ContactMaterial(material, other, {
          friction: Math.sqrt(spec.friction * grip),
          restitution: Math.sqrt(spec.bounce * bounce),
        })
      );
    }
    materials[kind] = material;
  }
  return materials;
}

// The original solver distributes friction across the contact points of a pair.
function loadPatioFriction(world, dt, usesPatioFriction) {
  const gravity = world.gravity.length();
  const loads = new Map();
  const pair = ({ bi, bj }) =>
    bi.id < bj.id ? bi.id + '/' + bj.id : bj.id + '/' + bi.id;
  for (const contact of world.contacts) {
    if (!usesPatioFriction(contact)) continue;
    const speed = Math.max(0, contact.getImpactVelocityAlongNormal());
    if (speed < gravity * dt * 2.4) contact.restitution = 0;
    const interval =
      dt * Math.abs(contact.ni.y) +
      (gravity ? (speed * (1 + contact.restitution)) / gravity : 0);
    const key = pair(contact);
    const load = loads.get(key) || { count: 0, interval: 0 };
    load.count++;
    load.interval = Math.max(load.interval, interval);
    loads.set(key, load);
  }
  for (const friction of world.frictionEquations) {
    const load = loads.get(pair(friction));
    if (!load) continue;
    friction.maxForce *= load.interval / load.count;
    friction.minForce = -friction.maxForce;
  }
}

function makeLootBody(kind, material, attached = false) {
  const spec = LOOT_SPECS[kind];
  const body = new C.Body({
    mass: attached ? 0 : spec.mass,
    material,
    linearDamping: spec.damping,
    angularDamping: spec.damping,
    sleepSpeedLimit: 0.115,
    sleepTimeLimit: 0.26,
  });
  body.patioLoot = true;
  const axis = new C.Vec3(Math.SQRT1_2, 0, -Math.SQRT1_2);
  if (kind === 'oro') {
    body.addShape(new C.Cylinder(0.145, 0.145, 0.032, 16));
  } else if (kind === 'pocion-de-curacion') {
    body.addShape(new C.Sphere(0.137));
    body.addShape(new C.Sphere(0.076), axis.scale(0.143));
    body.addShape(new C.Sphere(0.058), axis.scale(0.218));
  } else {
    const bandage = kind === 'vendaje';
    const radius = bandage ? 0.108 : 0.067;
    const rotation = new C.Quaternion();
    rotation.setFromVectors(new C.Vec3(0, 1, 0), axis);
    body.addShape(
      new C.Cylinder(radius, radius, bandage ? 0.27 : 0.43, 12),
      new C.Vec3(),
      rotation
    );
  }
  return body;
}

function lootLaunches(kinds, origin, bounds, practice) {
  const { width, depth } = bounds;
  const x = clamp(origin.x, 0.4, width - 0.4);
  const z = clamp(origin.z, 0.4, depth - 0.4);
  return kinds.map((kind, index) => {
    const angle =
      practice || kinds.length !== 2
        ? (index * 2 * Math.PI) / kinds.length + 0.2
        : index
          ? -0.76
          : 0.76;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    return {
      kind,
      position: [
        clamp(x + dx * 0.28, 0.4, width - 0.4),
        0.38 + index * 0.045,
        clamp(z + dz * 0.28, 0.4, depth - 0.4),
      ],
      orientation: patioRotation(0.19 * dz, 0.28 * dx, angle * 0.43).toArray(),
      velocity: [dx * 2.15, 2.25 + index * 0.12, dz * 2.15],
      spin: [-dz * 3.2, (index % 2 ? -1 : 1) * 2.5, dx * 3.2],
    };
  });
}

function setLootLaunch(body, launch) {
  body.position.set(...launch.position);
  body.quaternion.set(...launch.orientation);
  body.velocity.set(...launch.velocity);
  body.angularVelocity.set(...launch.spin);
  body.aabbNeedsUpdate = true;
  body.wakeUp();
}

function lootSupport(body, q) {
  const origin = new C.Vec3(),
    center = new C.Vec3();
  const rotation = new C.Quaternion();
  const min = new C.Vec3(),
    max = new C.Vec3();
  let height = 0;
  for (let i = 0; i < body.shapes.length; i++) {
    q.vmult(body.shapeOffsets[i], center);
    q.mult(body.shapeOrientations[i], rotation);
    body.shapes[i].calculateWorldAABB(origin, rotation, min, max);
    height = Math.max(height, -min.y - center.y);
  }
  return height;
}

function settleLoot(launches, { width, depth }, nearbyPawns) {
  class LootContactSolver extends C.GSSolver {
    solve(dt, world) {
      loadPatioFriction(world, dt, () => true);
      return super.solve(dt, world);
    }
  }
  const world = new C.World({
    gravity: new C.Vec3(0, -22, 0),
    allowSleep: true,
    solver: new LootContactSolver(),
  });
  world.solver.iterations = 22;
  world.solver.tolerance = 0.0001;
  const stone = new C.Material('mesa');
  const rail = new C.Material('borde');
  const materials = attachLootMaterials(world, [
    [stone, 0.63, 0.62],
    [rail, 0.5, 0.62],
  ]);
  for (const [x, y, z, normal, material] of [
    [0, 0, 0, [0, 1, 0], stone],
    [0.02, 0, 0, [1, 0, 0], rail],
    [width - 0.02, 0, 0, [-1, 0, 0], rail],
    [0, 0, 0.02, [0, 0, 1], rail],
    [0, 0, depth - 0.02, [0, 0, -1], rail],
  ]) {
    const body = new C.Body({ mass: 0, shape: new C.Plane(), material });
    body.position.set(x, y, z);
    body.quaternion.setFromVectors(new C.Vec3(0, 0, 1), new C.Vec3(...normal));
    world.addBody(body);
  }
  for (const { x, z, width, depth, height, yaw } of nearbyPawns) {
    const shape =
      Math.abs(width - depth) < 0.001
        ? new C.Cylinder(width / 2, width / 2, height, 16)
        : new C.Box(new C.Vec3(width / 2, height / 2, depth / 2));
    const body = new C.Body({
      mass: 0,
      shape,
      material: stone,
      position: new C.Vec3(x, height / 2, z),
    });
    body.quaternion.setFromAxisAngle(new C.Vec3(0, 1, 0), yaw);
    world.addBody(body);
  }
  const bodies = launches.map((launch) => {
    const body = makeLootBody(launch.kind, materials[launch.kind]);
    setLootLaunch(body, launch);
    world.addBody(body);
    return body;
  });
  for (let frame = 0; frame < 360; frame++) {
    world.step(LOOT_STEP);
    if (bodies.every((body) => body.sleepState === C.Body.SLEEPING)) break;
  }
  return bodies.map((body) => ({
    x: body.position.x,
    z: body.position.z,
    orientation: body.quaternion.toArray(),
  }));
}

module.exports = {
  LOOT_SPECS,
  SUPPLY_KINDS,
  PRACTICE_LOOT,
  LOOT_GROUP,
  LOOT_STEP,
  lootKind,
  lootBagSlot,
  patioRotation,
  attachLootMaterials,
  loadPatioFriction,
  makeLootBody,
  lootLaunches,
  setLootLaunch,
  lootSupport,
  settleLoot,
};
