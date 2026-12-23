// VELADA_URL=http://127.0.0.1:43260 PLAYWRIGHT_MODULE=… CHROME_PATH=… node --test scripts/test_velada_cartas.cjs
// Las cartas del máster (cartas=1): repartir, leer por detrás, soltar la ficha en el tablero y gobernarla.
// Con SOLO=mazo, leer, ficha, vuelve, gobierno, copias, golpe o movil se repite una parte.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const raiz = process.env.VELADA_URL || 'http://127.0.0.1:43218';
const parte = (n) => ({ skip: !!process.env.SOLO && !process.env.SOLO.split(',').includes(n) });
let browser;
before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'],
  });
});
after(() => browser?.close());

async function mesa(opciones = {}) {
  const r = await fetch(raiz + '/api/salas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: raiz },
    body: '{"op":"grupo-del-fresno"}',
  });
  const s = await r.json();
  s.leer = async () =>
    (
      await (
        await fetch(raiz + '/api/salas/' + encodeURIComponent(s.id), {
          headers: { Authorization: 'Bearer ' + s.key },
        })
      ).json()
    ).table;
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opciones });
  const p = await context.newPage();
  p.errores = [];
  p.on('pageerror', (e) => p.errores.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' || /Cámara del Patio/.test(m.text())) p.errores.push(m.text());
  });
  await p.goto(raiz + '/velada/?sitios=1&cartas=1#' + new URLSearchParams({ s: s.id, k: s.key }));
  await p.waitForFunction(
    () => {
      try {
        const { malla } = JSON.parse(render_game_to_text()).relieve.losas;
        return (malla === 'cerca' || malla === 'lejos') && !!document.querySelector('.mazo');
      } catch {
        return false;
      }
    },
    null,
    { timeout: 30000 }
  );
  await p.waitForTimeout(1200);
  return { s, p };
}
const cartas = (p) => p.evaluate(() => cartasDelMaster.resumen());
const losa = (p, x, y) =>
  p.evaluate(([x, y]) => JSON.parse(render_game_to_text()).cells.find((c) => c.x === x && c.y === y).screen, [x, y]);
async function repartir(p) {
  const { mazo } = await cartas(p);
  await p.mouse.click(mazo.x, mazo.y);
  // Todas en su sitio: se tocan donde se ven.
  await p.waitForFunction(() => { const { sitios } = cartasDelMaster.resumen(), l = [...document.querySelectorAll('.carta')]; return l.length === 4 && l.every((c, i) => { const r = c.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - sitios[i].x, r.y + r.height / 2 - sitios[i].y) < 8; }); }, null, { timeout: 5000 });
  return (await cartas(p)).sitios;
}
async function llevar(p, a, b, antes = 0) {
  await p.mouse.move(a.x, a.y);
  await p.mouse.down();
  for (let i = 1; i <= 14; i++) {
    await p.mouse.move(a.x + ((b.x - a.x) * i) / 14, a.y + ((b.y - a.y) * i) / 14);
    await p.waitForTimeout(16);
  }
  await p.waitForTimeout(320 + antes);
}

const vacia = async (p) => {
  for (const q of ['.carta-viva', '.pieza', '.carta.ausente']) assert.equal(await p.locator(q).count(), 0, 'no queda nada en el aire: ' + q);
};
const letra = (p) => p.locator('.naipe-letra').innerText();

test('el mazo reparte y recoge, y el libro deja de hacer falta', parte('mazo'), async () => {
  const { p } = await mesa();
  assert.equal(await p.locator('#md-spine').isVisible(), false);
  assert.equal(await p.locator('.cinta-libro:visible').count(), 0);
  await repartir(p);
  assert.equal(await p.locator('.carta').count(), 4);
  assert.deepEqual((await cartas(p)).huecos, ['Duende'], 'el duende ya está en la mesa');
  const { mazo } = await cartas(p);
  await p.mouse.click(mazo.x, mazo.y);
  await p.waitForFunction(() => !document.querySelector('.carta'), null, { timeout: 5000 });
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('al voltear una carta se leen sus cifras, sus armas y sus habilidades', parte('leer'), async () => {
  const { p } = await mesa(), sitios = await repartir(p);
  await p.mouse.click(sitios[1].x, sitios[1].y);
  await p.waitForTimeout(800);
  const r = await cartas(p);
  assert.deepEqual([r.leyendo, r.girada, r.actor], ['Trol', true, null]);
  const texto = await letra(p);
  for (const t of [/Trol/i, /Una casilla/, /Ataque 4/, /Iniciativa 6/, /Pasos 2/, /Garras de Nox/i, /Regeneración/i, /recupera 1 de vida/i, /Rabia/i]) assert.match(texto, t);
  assert.doesNotMatch(texto, /lorem|undefined|null/i);
  assert.equal(await p.locator('.naipe-letra .naipe-dado').count(), 1, 'el arma enseña su dado');
  await p.locator('.carta-viva').click({ position: { x: 200, y: 330 } });
  await p.waitForTimeout(600);
  assert.equal((await cartas(p)).girada, false, 'vuelve al retrato');
  await p.mouse.click(1120, 640);
  await p.waitForTimeout(600);
  assert.equal((await cartas(p)).leyendo, null);
  await vacia(p);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('la ficha se suelta de su carta al entrar en el tablero y se posa en su losa', parte('ficha'), async () => {
  const { s, p } = await mesa(), sitios = await repartir(p), fin = await losa(p, 5, 4);
  await p.mouse.move(sitios[2].x, sitios[2].y);
  await p.mouse.down();
  await p.mouse.move(sitios[2].x + 20, sitios[2].y + 14, { steps: 4 });
  await p.waitForTimeout(260);
  let r = await cartas(p);
  assert.deepEqual([r.enMano, r.suelta], [true, false], 'fuera del tablero sigue siendo carta');
  await p.mouse.up();
  await p.waitForTimeout(500);
  await vacia(p);
  await llevar(p, sitios[2], fin);
  r = await cartas(p);
  assert.deepEqual([r.enMano, r.suelta], [true, true]);
  assert.deepEqual(r.huecos, ['Duende', 'Ogro'], 'la carta ha vuelto a su sitio y enseña el hueco');
  const c = await p.locator('.pieza-aro').first().boundingBox();
  assert.ok(Math.hypot(c.x + c.width / 2 - fin.x, c.y + c.height / 2 - fin.y) < 4, 'la ficha va bajo el dedo');
  await p.mouse.up();
  await p.waitForTimeout(1000);
  const ogro = (await s.leer()).actors.find((a) => /ogro/i.test(a.name));
  assert.deepEqual([ogro?.x, ogro?.y, ogro?.size, ogro?.hidden], [5, 4, 1, true]);
  await vacia(p);
  assert.deepEqual((await cartas(p)).huecos, ['Duende', 'Ogro']);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('si la losa no vale, la ficha vuelve a su hueco y no se pierde', parte('vuelve'), async () => {
  const { s, p } = await mesa(), sitios = await repartir(p), antes = (await s.leer()).actors.length;
  for (const fin of [await losa(p, 2, 5), { x: 640, y: 760 }]) {
    await llevar(p, sitios[1], fin);
    await p.mouse.up();
    await p.waitForTimeout(1300);
    assert.equal((await s.leer()).actors.length, antes);
    await vacia(p);
    assert.deepEqual((await cartas(p)).huecos, ['Duende']);
  }
  assert.deepEqual(p.errores.filter((e) => !/422|409/.test(e)), []);
  await p.context().close();
});

test('una criatura de la mesa se gobierna desde su carta, y al retirarla vuelve a ella', parte('gobierno'), async () => {
  const { s, p } = await mesa(), sitios = await repartir(p);
  const id = (await s.leer()).actors.find((a) => a.kind === 'enemy').id;
  await p.mouse.click(sitios[0].x, sitios[0].y);
  await p.waitForTimeout(800);
  assert.equal((await cartas(p)).actor, id, 'el hueco abre la criatura que está en juego');
  await p.getByRole('button', { name: 'Quitar 1 de Vida' }).click();
  await p.waitForFunction(() => /4\s*de 5/.test(document.querySelector('.naipe-vida')?.innerText || ''));
  assert.equal((await s.leer()).actors.find((a) => a.id === id).hp, 4);
  await p.getByRole('button', { name: 'Ocultar' }).click();
  await p.getByRole('button', { name: 'Revelar' }).waitFor();
  await p.getByRole('button', { name: 'Retirar', exact: true }).click();
  await p.waitForTimeout(1500);
  assert.equal((await s.leer()).actors.some((a) => a.id === id), false);
  await vacia(p);
  assert.deepEqual((await cartas(p)).huecos, []);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('de una carta salen varias fichas y cada una lleva su propia vida', parte('copias'), async () => {
  const { s, p } = await mesa(), sitios = await repartir(p);
  await llevar(p, sitios[0], await losa(p, 5, 4));
  await p.mouse.up();
  await p.waitForTimeout(1000);
  const [a, b] = (await s.leer()).actors.filter((q) => q.kind === 'enemy');
  assert.ok(a && b);
  await p.mouse.click(sitios[0].x, sitios[0].y);
  await p.waitForTimeout(800);
  assert.equal(await p.locator('.naipe-copias button').count(), 2);
  await p.locator('.naipe-copias button').nth(1).click();
  assert.equal((await cartas(p)).actor, b.id);
  await p.getByRole('button', { name: 'Quitar 1 de Vida' }).click();
  await p.waitForFunction(() => /4\s*de 5/.test(document.querySelector('.naipe-vida')?.innerText || ''));
  const t = (await s.leer()).actors;
  assert.deepEqual([t.find((q) => q.id === a.id).hp, t.find((q) => q.id === b.id).hp], [5, 4]);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('el dado de un arma se lleva de la carta al rival, y una habilidad se anuncia', parte('golpe'), async () => {
  const { s, p } = await mesa(), sitios = await repartir(p);
  await p.mouse.click(sitios[0].x, sitios[0].y);
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'Usar Bola de fuego' }).click();
  await p.waitForTimeout(500);
  assert.match((await s.leer()).note, /Duende usa Bola de fuego/i);
  const { actors } = await s.leer(), bran = actors.find((a) => a.id === 'bran'), duende = actors.find((a) => a.kind === 'enemy');
  const dado = await p.locator('button.naipe-dado').first().boundingBox(), fin = await losa(p, bran.x, bran.y);
  await p.mouse.move(dado.x + dado.width / 2, dado.y + dado.height / 2);
  await p.mouse.down();
  for (let i = 1; i <= 12; i++) { await p.mouse.move(dado.x + ((fin.x - dado.x) * i) / 12, dado.y + ((fin.y - dado.y) * i) / 12); await p.waitForTimeout(20); }
  assert.equal((await cartas(p)).leyendo, null, 'la carta se aparta para ver el tablero');
  await p.waitForTimeout(200);
  await p.mouse.up();
  // El dado rueda de verdad y el golpe se resuelve en la mesa.
  let t;
  for (let i = 0; i < 60 && !((t = await s.leer()).attack || /golpe|Estilete/i.test(t.note)); i++) await p.waitForTimeout(120);
  assert.ok(t.attack?.to === 'bran' || /Bran.*golpe|Estilete/i.test(t.note), t.note);
  assert.ok(t.rolls.some((r) => r.actor === duende.id), 'el dado es del duende');
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('en el móvil la mano de cartas cabe entera y se coloca con el dedo', parte('movil'), async () => {
  const { s, p } = await mesa({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const sitios = await repartir(p);
  for (const c of await p.locator('.carta').all()) {
    const b = await c.boundingBox();
    assert.ok(b.x >= -3 && b.x + b.width <= 393 && b.width >= 70 && b.y + b.height <= 844, JSON.stringify(b));
  }
  await p.mouse.click(sitios[1].x, sitios[1].y);
  await p.waitForTimeout(800);
  const b = await p.locator('.naipe-letra').boundingBox();
  assert.ok(b.x >= 0 && b.x + b.width <= 390 && b.y >= 0 && b.y + b.height <= 844, JSON.stringify(b));
  await p.mouse.click(195, 60);
  await p.waitForTimeout(600);
  await llevar(p, sitios[2], await losa(p, 5, 4));
  await p.mouse.up();
  await p.waitForTimeout(1000);
  assert.ok((await s.leer()).actors.some((a) => /ogro/i.test(a.name)));
  await vacia(p);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});
