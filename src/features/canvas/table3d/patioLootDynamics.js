import * as C from 'cannon-es';
import * as THREE from 'three';

const {
  LOOT_GROUP,
  LOOT_SPECS,
  lootKind,
  lootSupport,
  patioRotation,
  setLootLaunch,
} = require('./gameLoot.js');
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const tableClearance = 0.026;

export function dynamicLoot(o, table) {
  const { body, p } = o;
  const { cols, rows } = table.game.scenes[table.game.sceneId];
  body.type = C.Body.DYNAMIC;
  body.mass = LOOT_SPECS[lootKind(p)].mass;
  body.collisionFilterMask = -1;
  body.collisionFilterGroup =
    body.position.x >= 0 &&
    body.position.x <= table.metricX(cols) &&
    body.position.z >= 0 &&
    body.position.z <= rows
      ? LOOT_GROUP
      : 1;
  body.angularFactor.set(1, 1, 1);
  body.updateMassProperties();
  body.aabbNeedsUpdate = true;
  body.wakeUp();
}

export function restLoot(o) {
  const { body } = o;
  body.type = C.Body.STATIC;
  body.mass = 0;
  body.collisionFilterGroup = 1;
  body.collisionFilterMask = -1;
  body.velocity.setZero();
  body.angularVelocity.setZero();
  body.updateMassProperties();
  body.aabbNeedsUpdate = true;
}

export function startLootGrip(table, o, grip) {
  table.lootDrops.delete(o.p.id);
  const { body, node } = o;
  body.position.copy(node.position);
  if (grip.fromBag) body.position.set(grip.point.x, 0.46, grip.point.z);
  body.quaternion.copy(grip.level);
  body.velocity.setZero();
  body.angularVelocity.setZero();
  dynamicLoot(o, table);
  body.collisionFilterGroup = 1;
  grip.loot = true;
  table.bag.hold(o.p, grip.fromBag);
}

export function trackLootGrip(table, o, grip) {
  const { body } = o;
  const p = grip.point,
    current = body.position;
  const lift = Math.max(
    table.reduceMotion ? 0.26 : 0.5,
    table.supportBelow(o.p, p) + 0.3
  );
  const hand = new C.Vec3(
    (p.x - current.x) * 34,
    (lift - current.y) * 34,
    (p.z - current.z) * 34
  );
  const speed = hand.length();
  if (speed > 14) hand.scale(14 / speed, hand);
  body.velocity.copy(hand);
  const correction = patioRotation(
    -0.42 + clamp(hand.z * 0.065, -0.34, 0.34),
    clamp(-hand.x * 0.07, -0.48, 0.48),
    0.12 + clamp(hand.x * 0.035, -0.25, 0.25)
  )
    .mult(new C.Quaternion(...grip.level.toArray()))
    .mult(body.quaternion.inverse());
  correction.normalize();
  const strength = (correction.w < 0 ? -1 : 1) * (table.reduceMotion ? 6 : 13);
  body.angularVelocity.set(
    correction.x * strength,
    correction.y * strength,
    correction.z * strength
  );
  body.wakeUp();
}

export function releaseLoot(table, o, velocity) {
  const { x, z } = velocity;
  dynamicLoot(o, table);
  const { body } = o,
    speed = Math.hypot(x, z);
  body.velocity.set(x, Math.min(0.18 * speed, 1.15), z);
  body.angularVelocity.set(z * 0.85, -(x + z) * 0.6, -x * 0.85);
}

export function scheduleLootDrop(table, o, delay) {
  if (table.reduceMotion) return;
  table.lootDrops.set(o.p.id, {
    resume: table.clock + delay,
    started: null,
    resting: null,
  });
  o.node.visible = false;
  o.shadow.visible = false;
  o.body.collisionFilterMask = 0;
}

export function startLootDrops(table) {
  for (const [id, drop] of table.lootDrops) {
    if (drop.started !== null || table.clock < drop.resume) continue;
    const o = table.objects.get(id);
    setLootLaunch(o.body, o.p.lootLaunch);
    o.body.position.y += tableClearance;
    dynamicLoot(o, table);
    drop.started = table.clock;
  }
}

export function settleLootDrops(table) {
  for (const [id, drop] of table.lootDrops) {
    if (drop.started === null) continue;
    const o = table.objects.get(id),
      { body, p } = o;
    if (
      !drop.resting &&
      (body.sleepState === C.Body.SLEEPING || table.clock - drop.started >= 2.5)
    ) {
      const orientation = new C.Quaternion(...p.orientation);
      const x = table.metricX(p.x),
        z = p.z;
      const y =
        lootSupport(body, orientation) +
        tableClearance +
        table.supportBelow(p, { x, z });
      drop.resting = {
        at: table.clock,
        from: body.position.clone(),
        rotation: body.quaternion.clone(),
        to: new C.Vec3(x, y, z),
        orientation,
      };
      restLoot(o);
    }
    if (drop.resting) {
      const r = drop.resting;
      const t = Math.min(1, (table.clock - r.at) / 0.2);
      const k = t * t * (3 - 2 * t);
      r.from.lerp(r.to, k, body.position);
      r.rotation.slerp(r.orientation, k, body.quaternion);
      body.aabbNeedsUpdate = true;
      if (t >= 1) table.lootDrops.delete(id);
    }
  }
}

export function savedLootPose(o, outside) {
  const q = !o.p.parentId && o.p.orientation;
  return new THREE.Quaternion().fromArray(outside || q || [0, 0, 0, 1]);
}

export function groundedLootHeight(o, q) {
  return (
    lootSupport(o.body, new C.Quaternion(q.x, q.y, q.z, q.w)) + tableClearance
  );
}
