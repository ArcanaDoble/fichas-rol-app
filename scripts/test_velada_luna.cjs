// VELADA_URL=http://127.0.0.1:43260 PLAYWRIGHT_MODULE=… CHROME_PATH=… node --test scripts/test_velada_luna.cjs
// La luna que guarda los dados (?luna=1). Con SOLO=jugador, master, ficha, movil u orbita se repite una parte.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const host = process.env.VELADA_URL || 'http://127.0.0.1:43218';
const parte = (n) => ({ skip: !!process.env.SOLO && !process.env.SOLO.split(',').includes(n) });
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
  return { id, key, jugador, lee: async (k = jugador) => (await lee(k)).table };
}
async function abrir(s, { master, movil } = {}) {
  const context = await browser.newContext(movil ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } });
  const p = await context.newPage();
  p.errores = [];
  p.on('pageerror', (e) => p.errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' || /Cámara del Patio/.test(m.text())) p.errores.push(m.text()); });
  await p.goto(host + (master ? '/velada/' : '/velada/Jugador.html') + '?luna=1&sitios=1#' + new URLSearchParams({ s: s.id, k: master ? s.key : s.jugador }));
  await p.waitForFunction(() => {
    try { return /cerca|lejos/.test(JSON.parse(render_game_to_text()).relieve.losas.malla) && lunaDeDados.resumen().luna; } catch { return false; }
  }, null, { timeout: 40000, polling: 300 });
  await p.waitForTimeout(400);
  return p;
}
const luna = (p) => p.evaluate(() => lunaDeDados.resumen());
const losa = (p, x, y) => p.evaluate(([x, y]) => JSON.parse(render_game_to_text()).cells.find((c) => c.x === x && c.y === y).screen, [x, y]);
const suelto = (p, id) => p.evaluate((id) => JSON.parse(render_game_to_text()).piezasDirigidas.dados.find((d) => d.id === id)?.screen, id);
const hasta = async (p, que, plazo = 5000) => {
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
const toca = (p, q, dedo) => (dedo ? p.touchscreen.tap(q.x, q.y) : p.mouse.click(q.x, q.y));
const quieta = (p, abierta) => hasta(p, async () => { const l = await luna(p); return l.abierta === abierta && !l.gira && l; });
async function sacar(p, dedo) {
  await toca(p, (await luna(p)).luna, dedo);
  return quieta(p, true);
}
const elige = async (p, id, dedo) => { await toca(p, (await luna(p)).cuentas.find((c) => c.id === id), dedo); return hasta(p, async () => { const l = await luna(p); return l.piedra === id && !l.gira && l; }); };
const dado = (l, id) => l.dados.find((d) => d.id === id);

test('quien juega abre su luna, saca un dado suyo y lo devuelve', parte('jugador'), async () => {
  const s = await sala(), p = await abrir(s);
  assert.deepEqual([(await luna(p)).abierta, (await luna(p)).dados.length], [false, 0], 'en reposo sólo asoma la luna');
  let l = await sacar(p);
  assert.deepEqual(l.cuentas.map((c) => c.id), ['arma', 'critico', 'hielo', 'fuego'], 'sólo sus piedras');
  if (l.piedra !== 'hielo') l = await elige(p, 'hielo');
  assert.deepEqual(l.dados.filter((d) => d.falta).map((d) => d.id), ['hielo/d10', 'hielo/d12', 'hielo/d20']);
  await llevar(p, dado(l, 'hielo/d20'), await losa(p, 4, 1));
  assert.equal((await s.lee()).rolls.length, 0, 'un hueco vacío no da nada');
  await llevar(p, dado(l, 'hielo/d8'), await losa(p, 4, 1));
  const t = await hasta(p, async () => { const t = await s.lee(); return t.rolls.length && t; });
  assert.deepEqual([t.rolls[0].bankKey, t.rolls[0].finish], ['hielo/d8', 'hielo']);
  await hasta(p, async () => dado(await luna(p), 'hielo/d8')?.falta);
  // De vuelta sobre la propia luna.
  await llevar(p, await hasta(p, () => suelto(p, t.rolls[0].id)), l.luna);
  await hasta(p, async () => !(await s.lee()).rolls.length);
  await hasta(p, async () => { const d = dado(await luna(p), 'hielo/d8'); return d && !d.falta; });
  // Y se cierra con la misma luna, sin dejar nada en la madera.
  await toca(p, l.luna);
  l = await quieta(p, false);
  assert.equal(l.dados.length, 0);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('el máster gira la noche, reparte sin límite y regala sobre el retrato', parte('master'), async () => {
  const s = await sala(), p = await abrir(s, { master: true });
  let l = await sacar(p);
  assert.deepEqual(l.cuentas.map((c) => c.id), ['arma', 'critico', 'hielo', 'fuego', 'rayo', 'veneno']);
  l = await elige(p, 'rayo');
  assert.equal(l.dados.length, 12);
  assert.ok(l.dados.every((d) => !d.falta));
  for (const [i, x] of [1, 4].entries()) {
    await llevar(p, dado(l, 'rayo/d12'), await losa(p, x, 0));
    await hasta(p, async () => (await s.lee(s.key)).rolls.length === i + 1);
    await p.waitForTimeout(500);
  }
  assert.deepEqual((await s.lee(s.key)).rolls.map((r) => r.bankKey), ['rayo/d12', 'rayo/d12']);
  const caja = await p.locator('#mat-portrait').boundingBox();
  await llevar(p, dado(l, 'rayo/d12'), { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 });
  await hasta(p, async () => (await s.lee()).coleccion.mios.includes('rayo/d12'));
  // Con la luna cerrada también se guarda un dado de la mesa.
  await toca(p, l.luna);
  await quieta(p, false);
  const id = (await s.lee(s.key)).rolls[0].id;
  await llevar(p, await hasta(p, () => suelto(p, id)), l.luna);
  await hasta(p, async () => !(await s.lee(s.key)).rolls.some((r) => r.id === id));
  assert.equal((await luna(p)).abierta, false, 'guardar no la abre');
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('un dado de la ficha no se pierde en la luna', parte('ficha'), async () => {
  const s = await sala(), p = await abrir(s, { master: true }), l = await sacar(p);
  const antes = await s.lee(s.key);
  await llevar(p, dado(l, 'accion/d6'), await losa(p, 2, 2));
  await hasta(p, async () => (await s.lee(s.key)).rolls.length === antes.rolls.length + 1);
  const pool = (await s.lee(s.key)).pool.length;
  const ficha = await p.evaluate(() => { const r = document.querySelector('.die-bunk')?.getBoundingClientRect(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (ficha) {
    await llevar(p, ficha, l.luna);
    await p.waitForTimeout(900);
    assert.equal((await s.lee(s.key)).pool.length, pool, 'la reserva sigue completa');
  }
  assert.deepEqual(p.errores.filter((e) => !/409|422/.test(e)), []);
  await p.context().close();
});

test('en el móvil sale por abajo, cabe entera y se retira al coger un dado', parte('movil'), async () => {
  const s = await sala(), p = await abrir(s, { movil: true });
  assert.equal(await p.locator('#ver-estuche').isVisible(), false);
  let l = await sacar(p, true);
  assert.equal(l.abajo, true);
  for (const d of [...l.dados, ...l.cuentas]) assert.ok(d.x > 10 && d.x < 380 && d.y > 560 && d.y < 840, JSON.stringify(d));
  if (l.piedra !== 'hielo') l = await elige(p, 'hielo', true);
  await llevar(p, dado(l, 'hielo/d6'), await losa(p, 4, 1));
  const t = await hasta(p, async () => { const t = await s.lee(); return t.rolls.length && t; });
  assert.equal(t.rolls[0].bankKey, 'hielo/d6');
  await quieta(p, false);
  // Tocar fuera también la recoge.
  await sacar(p, true);
  await p.touchscreen.tap(195, 300);
  await quieta(p, false);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('en órbita la luna también se toca', parte('orbita'), async () => {
  const s = await sala(), p = await abrir(s, { master: true });
  await p.locator('#orbitar').click();
  await p.waitForTimeout(1500);
  assert.equal(await p.locator('#luna-dados').isVisible(), false);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});
