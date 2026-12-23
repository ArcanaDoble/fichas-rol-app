const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n));

export const isPawn = (piece) => piece?.kind === 'token' || piece?.kind === 'enemy';
export const usesPatioMotion = (piece) => isPawn(piece) || piece?.kind === 'die';

export function patioPieceMotion({ x, y, z }) {
  return { x, y, z, vx: 0, vy: 0, vz: 0, leanX: 0, leanZ: 0, held: false, frame: -1 };
}

function spring(body, axis, target, stiffness, damping, dt) {
  const speed = 'v' + axis;
  body[speed] += ((target - body[axis]) * stiffness - body[speed] * damping) * dt;
  body[axis] += body[speed] * dt;
}

// Translates Patio de Ceniza's juego.js and agarre.js from height Z to height Y.
export function stepPatioPiece(body, target, { held, die, reduced, dt }) {
  if (held && !body.held && !die && !reduced) body.vy = 1.85;
  if (!held && body.held) {
    body.vy = Math.min(body.vy, -0.2);
    if (die) {
      body.vx *= 0.22;
      body.vz *= 0.22;
    }
  }
  body.held = held;
  if (!held && reduced) return { resting: true, impact: 0 };

  const stiffness = held ? (die ? 540 : 330) : (die ? 260 : 220);
  const damping = held ? (die ? 36 : 29) : (die ? 28 : 24);
  const slices = Math.max(1, Math.ceil(dt * 120));
  const step = dt / slices;
  let impact = 0;
  for (let i = 0; i < slices; i++) {
    spring(body, 'x', target.x, stiffness, damping, step);
    spring(body, 'z', target.z, stiffness, damping, step);
    if (held) {
      spring(body, 'y', target.y, die ? 340 : 250, die ? 28 : 24, step);
    } else if (body.y !== target.y || body.vy !== 0) {
      const above = body.y > target.y;
      body.vy -= (die ? 19 : 17) * step;
      body.y += body.vy * step;
      if (body.y <= target.y) {
        body.y = target.y;
        if (above && body.vy < -(die ? 0.68 : 0.85)) {
          impact = Math.max(impact, -body.vy);
          body.vy *= die ? -0.23 : -0.22;
        } else body.vy = 0;
      }
    }
  }

  const lean = die ? 0.075 : 0.06;
  const limit = die ? 0.48 : 0.42;
  const blend = 1 - Math.exp(-(die ? 17 : 16) * dt);
  body.leanX += (clamp(body.vx * lean, limit) - body.leanX) * blend;
  body.leanZ += (clamp(body.vz * lean, limit) - body.leanZ) * blend;
  const resting = !held && body.y === target.y && body.vy === 0 &&
    Math.hypot(body.vx, body.vz) < 0.07 &&
    Math.hypot(body.x - target.x, body.z - target.z) < (die ? 0.006 : 0.012);
  return { resting, impact };
}
