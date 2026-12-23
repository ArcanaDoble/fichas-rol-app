// VELADA_URL=http://127.0.0.1:43330 PLAYWRIGHT_MODULE=… CHROME_PATH=… node --test scripts/test_velada_coleccion.cjs
// La colección de dados se prueba con ?coleccion=1. Con SOLO=jugador, master, regalo, movil o siempre se repite una parte.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const host = process.env.VELADA_URL || 'http://127.0.0.1:43218';
const parte = (n) => ({ skip: !!process.env.SOLO && process.env.SOLO !== n });
let browser;
before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'],
  });
});
after(() => browser?.close());

async function sala() {
  const pide = async (u, o) => (await fetch(host + u, o)).json();
  const { id, key } = await pide('/api/salas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  const lee = (k) => pide('/api/salas/' + id, { headers: { Authorization: 'Bearer ' + k } });
  const jugador = (await lee(key)).invitation;
  return { id, key, jugador, sala: () => lee(key), lee: async (k = jugador) => (await lee(k)).table };
}
async function abrir(s, { master, movil, extra = '?coleccion=1' } = {}) {
  const context = await browser.newContext(movil ? { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } });
  const p = await context.newPage();
  p.errores = [];
  p.on('pageerror', (e) => p.errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') p.errores.push(m.text()); });
  await p.goto(host + (master ? '/velada/' : '/velada/Jugador.html') + extra + '#' + new URLSearchParams({ s: s.id, k: master ? s.key : s.jugador }));
  await p.waitForFunction(() => {
    try { return /cerca|lejos/.test(JSON.parse(render_game_to_text()).relieve.losas.malla); } catch { return false; }
  }, null, { timeout: 40000, polling: 300 });
  return p;
}
const estado = (p) => p.evaluate(() => JSON.parse(render_game_to_text()));
const hasta = async (p, que, plazo = 4000) => {
  const fin = Date.now() + plazo;
  for (;;) {
    const v = await que();
    if (v) return v;
    if (Date.now() > fin) throw Error('No llegó a tiempo: ' + que);
    await p.waitForTimeout(90);
  }
};
async function llevar(p, a, b, { pasos = 9, espera = 170 } = {}) {
  await p.mouse.move(a.x, a.y);
  await p.mouse.down();
  for (let i = 1; i <= pasos; i++) {
    await p.mouse.move(a.x + ((b.x - a.x) * i) / pasos, a.y + ((b.y - a.y) * i) / pasos);
    await p.waitForTimeout(16);
  }
  if (espera) await p.waitForTimeout(espera);
  await p.mouse.up();
}
const piedra = (s, id) => s.coleccion.piedras.find((v) => v.id === id).screen;
const muestra = (s, id) => s.bancoDados.estuche.muestras.find((m) => m.id === id).screen;
const losa = (s, x, y) => s.cells.find((c) => c.x === x && c.y === y).screen;
async function sacar(p, id) {
  const q = piedra(await estado(p), id);
  await p.mouse.click(q.x, q.y);
  return hasta(p, async () => { const s = await estado(p); return s.bancoDados.familia === id && !s.bancoDados.estuche.cambiando && s; });
}

test('un jugador saca, mira, lanza, guarda y desecha los suyos', parte('jugador'), async () => {
  const s = await sala(), p = await abrir(s);
  let e = await estado(p);
  assert.deepEqual(e.coleccion.piedras.map((v) => v.id), ['hielo', 'fuego'], 'sólo las piedras que guarda');
  e = await sacar(p, 'hielo');
  assert.deepEqual(e.coleccion.faltan, ['hielo/d10', 'hielo/d12', 'hielo/d20']);

  // Quieto en la mano se acerca. Al soltarlo vuelve a su hueco sin gastar nada.
  const d8 = muestra(e, 'hielo/d8');
  await p.mouse.move(d8.x, d8.y);
  await p.mouse.down();
  await hasta(p, async () => (await estado(p)).coleccion.cerca === 'd8 de hielo');
  await p.waitForTimeout(350);
  assert.ok((await estado(p)).hand.pose[0].scale > 2, 'se ve ampliado');
  await p.mouse.up();
  await hasta(p, async () => (await estado(p)).hand.kind === null);
  assert.equal((await s.lee()).pool.length, 3);

  // Un hueco vacío no da nada.
  const vacio = muestra(e, 'hielo/d20');
  await llevar(p, vacio, losa(e, 4, 1));
  assert.equal((await s.lee()).pool.length, 3);

  // Al tablero, y en el paño queda su huella.
  await llevar(p, d8, losa(e, 4, 1));
  let t = await hasta(p, async () => { const t = await s.lee(); return t.rolls.length && t; });
  assert.deepEqual([t.rolls[0].finish, t.rolls[0].bankKey, t.rolls[0].value], ['hielo', 'hielo/d8', 8]);
  await hasta(p, async () => (await estado(p)).coleccion.faltan.includes('hielo/d8'));

  // Lanzado desde la losa.
  const suelto = async () => {
    const q = (await estado(p)).piezasDirigidas.dados.find((d) => d.id === t.rolls[0].id)?.screen;
    return Number.isFinite(q?.x) && q;
  };
  const a = await hasta(p, suelto), id = t.rolls[0].id;
  await llevar(p, a, { x: a.x - 170, y: a.y + 60 }, { pasos: 5, espera: 0 });
  t = await hasta(p, async () => { const t = await s.lee(); return t.rolls[0]?.id !== id && t; }, 7000);
  assert.equal(t.rolls[0].finish, 'hielo');

  // De vuelta a su bandeja, y otra vez fuera para echarlo a Descarte.
  e = await estado(p);
  await llevar(p, await hasta(p, suelto), muestra(e, 'hielo/d12'));
  await hasta(p, async () => !(await s.lee()).rolls.length);
  await hasta(p, async () => !(await estado(p)).coleccion.faltan.includes('hielo/d8'));
  await p.waitForTimeout(500);
  await llevar(p, d8, losa(e, 1, 0));
  t = await hasta(p, async () => { const t = await s.lee(); return t.rolls.length && t; });
  await llevar(p, await hasta(p, suelto), e.bancoDados.estuche.descarte);
  await hasta(p, async () => !(await s.lee()).rolls.length);
  await hasta(p, async () => !(await estado(p)).coleccion.faltan.includes('hielo/d8'));

  // La misma piedra guarda su bandeja y vuelve el cajón anterior.
  const q = piedra(await estado(p), 'hielo');
  await p.mouse.click(q.x, q.y);
  await hasta(p, async () => (await estado(p)).bancoDados.familia === 'accion');
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('el máster dispone de todos y regala soltando sobre el retrato', parte('master'), async () => {
  const s = await sala(), p = await abrir(s, { master: true });
  assert.deepEqual((await estado(p)).coleccion.piedras.map((v) => v.id), ['hielo', 'fuego', 'rayo', 'veneno']);
  const e = await sacar(p, 'rayo');
  assert.deepEqual(e.coleccion.faltan, []);
  const d12 = muestra(e, 'rayo/d12');
  await llevar(p, d12, losa(e, 1, 0));
  await hasta(p, async () => (await s.lee(s.key)).rolls.length === 1);
  await p.waitForTimeout(600);
  await llevar(p, d12, losa(e, 5, 3));
  const t = await hasta(p, async () => { const t = await s.lee(s.key); return t.rolls.length === 2 && t; });
  assert.deepEqual(t.rolls.map((r) => r.bankKey), ['rayo/d12', 'rayo/d12'], 'los suyos no se agotan');
  await p.waitForTimeout(600);
  const caja = await p.locator('#mat-portrait').boundingBox();
  await llevar(p, d12, { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 });
  await hasta(p, async () => (await s.lee()).coleccion.mios.includes('rayo/d12'));
  assert.equal((await s.lee(s.key)).rolls.length, 2, 'regalar no deja otro dado en la mesa');
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('al recibir un dado se engasta su piedra en el estuche del jugador', parte('regalo'), async () => {
  const s = await sala(), p = await abrir(s);
  assert.equal((await estado(p)).coleccion.piedras.length, 2);
  const { rev } = await s.sala();
  const r = await fetch(host + '/api/salas/' + s.id, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.key },
    body: JSON.stringify({ op: 'regalar', actor: 'bran', specimen: 'rayo/d20', event: 'regalo-de-prueba', rev }),
  });
  assert.equal(r.status, 200);
  await hasta(p, async () => (await estado(p)).coleccion.piedras.some((v) => v.id === 'rayo'));
  await p.waitForFunction(() => /Guardas un d20 de rayo/.test(document.body.innerText), null, { timeout: 2500 });
  if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
  const e = await sacar(p, 'rayo');
  assert.deepEqual(e.coleccion.faltan, ['rayo/d4', 'rayo/d6', 'rayo/d8', 'rayo/d10', 'rayo/d12']);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('en el móvil se elige con el dedo y se apoya en una losa', parte('movil'), async () => {
  const s = await sala(), p = await abrir(s, { movil: true });
  await p.locator('#ver-estuche').tap();
  await p.waitForTimeout(700);
  const q = piedra(await estado(p), 'hielo');
  await p.touchscreen.tap(q.x, q.y);
  let e = await hasta(p, async () => { const e = await estado(p); return e.bancoDados.familia === 'hielo' && !e.bancoDados.estuche.cambiando && e; });
  for (const k of ['hielo/d6', 'hielo/d8', 'hielo/d20']) {
    const m = muestra(e, k);
    await p.touchscreen.tap(m.x, m.y);
    await p.waitForTimeout(260);
  }
  await p.locator('#ver-estuche').tap();
  await p.waitForTimeout(700);
  e = await estado(p);
  const c = losa(e, 4, 1);
  await p.touchscreen.tap(c.x, c.y);
  const t = await hasta(p, async () => { const t = await s.lee(); return t.rolls.length && t; });
  assert.deepEqual(t.rolls.map((r) => r.bankKey).sort(), ['hielo/d6', 'hielo/d8'], 'el hueco vacío no suma');
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('sin el enlace de prueba el estuche es el de siempre', parte('siempre'), async () => {
  const s = await sala(), p = await abrir(s, { extra: '' });
  const e = await estado(p);
  assert.deepEqual(e.bancoDados.estuche.cajones.map((c) => c.id), ['accion', 'arma', 'critico', 'mesa']);
  assert.equal(e.coleccion, undefined);
  // Los dados de siempre se sacan sin límite y se desechan como antes.
  const d6 = muestra(e, 'accion/d6');
  for (const [i, x] of [1, 4].entries()) {
    await llevar(p, d6, losa(e, x, 0));
    await hasta(p, async () => (await s.lee()).rolls.length === i + 1);
    await p.waitForTimeout(500);
  }
  const { id } = (await s.lee()).rolls[0];
  const q = await hasta(p, async () => {
    const q = (await estado(p)).piezasDirigidas.dados.find((d) => d.id === id)?.screen;
    return Number.isFinite(q?.x) && q;
  });
  await llevar(p, q, e.bancoDados.estuche.descarte);
  await hasta(p, async () => { const t = await s.lee(); return t.rolls.length === 1 && t.rolls[0].id !== id; });
  assert.deepEqual(p.errores, []);
  await p.context().close();
});
