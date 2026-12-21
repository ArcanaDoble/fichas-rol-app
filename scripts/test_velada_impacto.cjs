// Pruebas del reloj local sin alterar tiradas ni esperar a obtener un crítico.
// node --test scripts/test_velada_impacto.cjs
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = (file) =>
  fs.readFileSync(path.join(__dirname, '../services/patio-de-ceniza', file), 'utf8');
const source = read('relieve/golpe-bran.js');
const html = read('original/Mesa dirigida.html');
// Mismo motor de vectores y mismo límite del tablero que en la partida.
const slice = (a, b) => {
  const start = html.indexOf(a);
  const end = html.indexOf(b, start);
  assert.ok(start >= 0 && end > start, 'Revisar el montaje de ' + a);
  return html.slice(start, end + b.length);
};
const C = vm.runInNewContext(slice('const C = (() =>', 'return exports;})();') + '\nC');
const bounds = slice('function boardDiePosition(', '\n}');
const clamp = (x, a, b) => Math.min(b, Math.max(x, a));
const radius = 0.423;
const columns = 6;
const rows = 4;
const contact = 0.255;
const vec = (x, y, z) => new C.Vec3(x, y, z);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function rig(lost, { dead = false, reduced = false, linked = true } = {}) {
  const end = { x: 2, y: 1 };
  const attack = { from: 'bran', to: 'rival', dir: { x: 1, y: 0 }, end, t: 0, lunge: true };
  const turn = {
    actors: [{ id: 'rival', ...end, defeated: dead }, { id: 'bran', x: 1, y: 1 }],
    rolls: [], scene: { instance: 'sala', props: [], edges: [] }, round: 1,
    roguelite: { furyBoard: [] },
  };
  const result = {
    ...turn,
    roguelite: { ...turn.roguelite, furyResult: {
      lost, pressure: 9, target: attack.to, anchor: 'hacha', dice: [{ value: 5 }],
    } },
  };
  const plates = [], sounds = [];
  let time = 0, frame = null, timer = null;
  const ctx = {
    C, vec, columns, rows, radius, clamp, distance,
    mix: (a, b, t) => a + (b - a) * t,
    blowContactTime: contact, peanasDirigidas: { golpe: () => linked && attack },
    performance: { now: () => time }, reduced: { matches: reduced },
    lifeSeal: { naturalWidth: 512 }, visualDirty: false, fractures: [],
    view: { cols: columns, rows, portrait: false },
    volumen: {
      mesa: p => vec(p.x + 0.5, p.y + 0.5, p.z || 0),
      spin: (_, k) => [k, 0, 0, 0, k, 0, 0, 0, k],
      panel: (t, id, rect, texture, pose) => plates.push(pose.point),
    },
    relieveLosas: { at: () => 0 },
    visibleStock: () => [], gearOnMap: () => [], resultDice: () => [],
    valid: () => true, heldModelFor: () => false, restingHeight: () => 0.16,
    requestAnimationFrame: (fn) => { frame = fn; },
    setTimeout: (fn, delay) => { timer = { fn, at: time + delay }; return 1; },
    clearTimeout: () => { timer = null; },
    tone: id => sounds.push(id),
    strikeSound: () => sounds.push('contacto'),
  };
  const hit = vm.runInNewContext(bounds + '\n' + source + '\ncrearGolpeBran()', ctx);
  hit.recibir(result, turn);
  function paint(ms) {
    time = ms;
    if (frame) { frame(); frame = null; }
    if (timer && time >= timer.at) { timer.fn(); timer = null; }
    plates.length = 0;
    hit.montar({ skin: img => img });
    return hit.resumen();
  }
  function touch(ms) {
    time = ms;
    attack.t = contact;
    return hit.contener(attack);
  }
  return { hit, attack, turn, result, paint, touch, plates, sounds,
    quiet: () => !frame && !!timer, sleeping: () => !frame && !timer };
}

test('Al golpear se tocan los cantos. Al caer el rival se recupera el centro', () => {
  const cuerpo = { x: 0, y: 0 };
  const { cantoEn, terminarEmbestida } = vm.runInNewContext(
    slice('const blowContactTime=', '\nfunction attackStep(').split('function attackStep(')[0] +
    read('relieve/asiento-duelo.js') + '\n;({ cantoEn, terminarEmbestida })',
    {
      pieces: new Map([['bran', { body: cuerpo }]]),
      copy: p => ({ ...p }),
      clamp, mix: (a, b, t) => a + (b - a) * t, ease: t => t * t * (3 - 2 * t),
    }
  );
  const chico = { tamano: .64 };
  const grande = { tamano: 1.04, grande: true };
  const normal = .43 * chico.tamano;
  for (const [objetivo, diagonal, borde] of [
    [chico, true, normal], [grande, false, .43 * 1.04], [grande, true, .562 * 1.04],
  ]) {
    const dir = diagonal ? { x: Math.SQRT1_2, y: -Math.SQRT1_2 } : { x: 1, y: 0 };
    const origin = { x: -.213, y: .213 };
    const end = objetivo === chico ? { x: .213, y: -.213 } : { x: 1, y: diagonal ? -1 : 0 };
    const h = {
      t: contact, hit: true, lunge: true, dir, origin, end,
      from: 'bran', source: { ...origin }, scale: chico.tamano,
      separation: cantoEn(chico, dir) + cantoEn(objetivo, dir),
    };
    terminarEmbestida(h);
    assert.ok(Math.abs(distance(h.source, end) - (normal + borde)) < 1e-8);
    h.t = .621;
    assert.equal(terminarEmbestida(h), true);
    assert.ok(distance(h.source, cuerpo) < 1e-8);
  }
});

test('Bloqueo. Rebota el propio dado y la cara confirmada permanece intacta', () => {
  const r = rig(0);
  assert.equal(r.paint(0).desenlace, null);
  const die = { directedId: 'hacha' };
  const pose = { x: 3, y: 1, z: 0.16, q: new C.Quaternion() };
  assert.equal(r.touch(0), false);
  assert.equal(r.paint(0).desenlace, 'bloqueo');
  const contactPose = r.hit.dado(die, pose, 0.2);
  assert.ok(contactPose.x < pose.x);
  assert.notEqual(contactPose.q.w, pose.q.w);
  assert.equal(r.paint(140).vidaPerdida, 0);
  assert.ok(r.hit.dado(die, pose, 0.2).z > pose.z);
  r.paint(535);
  assert.equal(r.hit.dado(die, pose, 0.2), pose);
  assert.equal(pose.q.w, 1);
  assert.ok(r.quiet());
  assert.equal(r.paint(1740), null);
  assert.ok(r.sleeping());
});

test('Herida. La pérdida se lee al contacto sin soltar piezas en la loseta', () => {
  const r = rig(3);
  assert.equal(r.paint(120).fase, 'aproximación');
  assert.equal(r.hit.contener(r.attack), false);
  assert.equal(r.plates.length, 0);
  r.touch(150);
  r.touch(151);
  assert.deepEqual(r.sounds, ['contacto']);
  for (const ms of [0, 101, 102, 198, 199, 295, 296, 780]) {
    assert.equal(r.paint(150 + ms).vidaPerdida, 3);
    assert.equal(r.plates.length, 0);
  }
  assert.equal(r.paint(1000).fase, 'reposo');
  assert.deepEqual(r.sounds, ['contacto']);
  assert.ok(r.quiet(), 'Reposo sin solicitar otro fotograma');
  r.hit.recibir(r.result, r.result);
  assert.equal(r.paint(2499).vidaPerdida, 3);
  assert.equal(r.paint(2500), null);
  assert.equal(r.paint(3000), null);
  assert.ok(r.sleeping());
});

test('Derrota. La peana retiene el golpe 145 ms, sin repetir sonido ni romper al reconectar', () => {
  const r = rig(2, { dead: true });
  assert.equal(r.touch(0), true);
  assert.equal(r.paint(144).fase, 'pausa');
  assert.equal(r.touch(144), true);
  assert.equal(r.touch(145), false);
  assert.equal(r.paint(210).vidaPerdida, 2);
  assert.equal(r.plates.length, 0);
  assert.deepEqual(r.sounds, ['contacto']);
  r.hit.recibir(r.result, null);
  assert.equal(r.paint(300), null);
  r.hit.recibir(r.result, r.result);
  assert.equal(r.paint(400), null);
  assert.ok(r.sleeping());
});

test('Movimiento reducido y actualización agrupada. Se lee el resultado sin esperar a la embestida', () => {
  const r = rig(2, { reduced: true, dead: true });
  assert.equal(r.touch(0), false);
  assert.equal(r.paint(0).fase, 'reposo');
  assert.equal(r.plates.length, 0);
  assert.deepEqual(r.sounds, []);
  assert.ok(r.quiet());
  r.hit.recibir({ ...r.result, round: 2 }, r.result);
  assert.equal(r.paint(360), null);
  assert.ok(r.sleeping());
  const grouped = rig(1, { linked: false });
  assert.equal(grouped.paint(109).vidaPerdida, 1);
  assert.equal(grouped.plates.length, 0);
});

test('Apoyo. Evita la pared, respeta el borde y conserva la cara y el giro de la tirada', () => {
  const { hit, turn } = rig(1);
  const die = { size: 0.2, body: { quaternion: new C.Quaternion() } };
  turn.actors[0].x = turn.actors[0].y = 0;
  turn.scene.edges.push({ x: 1, y: 0, axis: 'v', kind: 'wall' });
  const point = { x: 0.11, y: 0, z: 0.31, q: [0,0,0,1], value: 5 };
  const cmd = { actor: 'bran', target: 'rival', poses: [point] };
  const prev = { ...point };
  hit.apoyar(cmd, [die], turn, 'move');
  assert.deepEqual(point, prev);
  hit.apoyar(cmd, [die], turn, 'attack');
  assert.ok(distance(point, turn.actors[0]) > radius + die.size);
  assert.ok(point.y > 0 && point.x >= -0.28 && point.x < 0.5 - die.size);
  assert.equal(point.z, 0.162);
  assert.equal(point.value, 5);
  assert.equal(point.q, prev.q);
});

test('El d4 de cura se aparta de la cara y de la botella sin repetir la lectura', () => {
  for (const reduced of [true, false]) {
    const { hit, turn } = rig(1, { reduced });
    const frasco = { x: 0.299, y: 1.236, r: 0.246 };
    const die = { size: 0.25, body: { quaternion: new C.Quaternion() } };
    const q = [0,0,0,1];
    for (const [x,y,z] of [[1,1,0.325],[0.92,1.08,0.161],[frasco.x,frasco.y,0.16]]) {
      const p = { x,y,z,q };
      hit.apoyar({ actor: 'bran', poses: [p] }, [die], turn, 'rog.heal', frasco);
      assert.equal(p.q, q);
      assert.equal(p.z, 0.162);
      for (const a of turn.actors) assert.ok(distance(a,p) > radius + die.size);
      assert.ok(distance(p,frasco) > frasco.r + die.size);
    }
    const libre = { x: 4, y: 2, z: 0.16, q };
    const p = { ...libre };
    hit.apoyar({ actor: 'bran', poses: [p] }, [die], turn, 'rog.heal', frasco);
    assert.deepEqual(p, libre);
  }
});

test('El d4 soltado en Bran sale hacia la mesa visible, un lanzamiento conserva su impulso', () => {
  const bran = { id: 'bran', x: 1, y: 2 };
  const t = {
    actors: [bran, { id: 'duende', x: 2, y: 2 }],
    roguelite: { potion: { placed: true, used: true, result: 'ambar' } },
  };
  let release;
  const ctx = {
    distance, columns, rows, flight: null, direccion: { estado: t },
    mesaRoguelite: { sobreMesa: () => ({ actor: bran }) },
    tallaBran: { curacion: { limite: () => ({ x: 0.3, y: 2.24 }) } },
    piezasDirigidas: { tirar: (job, gesture) => {
      release = gesture;
      job.alTerminar();
      return true;
    } },
    innerWidth: 1050, innerHeight: 710, view: { q: 0.8, tile: 120 },
    canvas: { getBoundingClientRect: () => ({ left: 80, top: -100 }) },
    tableScreen: (x, y) => ({ x: x * 120 + 100, y: y * 96 + 43 }),
    valid: p => p.x >= -0.5 && p.x < columns - 0.5 && p.y >= -0.5 && p.y < rows - 0.5,
    oriented: (x, y) => ({ x, y }), ground: () => bran, resultDice: () => [],
  };
  const flask = vm.runInNewContext(read('relieve/redoma-bran.js') + '\nredomaDeBran', ctx);
  const hand = { source: { directedId: 'ambar' } };
  const point = { x: 220, y: 235 };
  assert.ok(flask.repetir(hand, { point, vx: 0, vy: 0 }, point));
  assert.ok(release.vy > 0, 'El d4 se va hacia la fila tapada por la barra');
  const force = { point, vx: 56, vy: -189 };
  assert.ok(flask.repetir(hand, force, point));
  assert.equal(release, force);
});
