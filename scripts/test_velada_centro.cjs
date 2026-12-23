// VELADA_URL=http://127.0.0.1:43260 PLAYWRIGHT_MODULE=… CHROME_PATH=… node --test scripts/test_velada_centro.cjs
// Las ondas del centro y las esquinas se ven con centro=agua. Posar una ficha no añade nada.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const base = (process.env.VELADA_URL || 'http://127.0.0.1:43218') + '/velada/';
let browser;
before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'],
  });
});
after(() => browser?.close());

async function abrir(url, opciones = {}) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    ...opciones,
  });
  const page = await context.newPage();
  page.errores = [];
  page.on('pageerror', (e) => page.errores.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || /Cámara del Patio/.test(m.text()))
      page.errores.push(m.text());
  });
  await page.goto(url);
  await page.waitForFunction(
    () => {
      try {
        const { malla } = JSON.parse(render_game_to_text()).relieve.losas;
        return malla === 'cerca' || malla === 'lejos';
      } catch {
        return false;
      }
    },
    null,
    { timeout: 30000 }
  );
  await page.waitForTimeout(900);
  return page;
}
const estado = (p) => p.evaluate(() => JSON.parse(render_game_to_text()));
async function llevar(p, x, y, prisa = 25) {
  const s = await estado(p);
  const a = s.hero.screen, b = s.cells.find((c) => c.x === x && c.y === y).screen;
  await p.mouse.move(a.x, a.y);
  await p.mouse.down();
  for (let i = 1; i <= 12; i++) {
    await p.mouse.move(a.x + ((b.x - a.x) * i) / 12, a.y + ((b.y - a.y) * i) / 12);
    await p.waitForTimeout(prisa);
  }
  await p.mouse.up();
}

test('sin pedirlo, la mesa conserva la rosa de los vientos', async () => {
  const p = await abrir(base);
  assert.equal(await p.evaluate(() => typeof centroDeMesa), 'undefined');
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('posar una ficha no añade nada y la mesa quieta no vuelve a dibujar', async () => {
  const p = await abrir(base + '?centro=agua');
  await llevar(p, 2, 1);
  await p.waitForTimeout(1300);
  const dibujos = await p.evaluate(async () => {
    let n = 0;
    const c = centroDeMesa, enviar = c.enviar;
    c.enviar = (...a) => (n++, enviar.apply(c, a));
    await new Promise((ok) => setTimeout(ok, 1500));
    return n;
  });
  assert.deepEqual((await estado(p)).hero.cell, { x: 2, y: 1 });
  assert.equal(dibujos, 0);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('la luz crece con las rondas, también en la cripta y en el móvil', async () => {
  await Promise.all([
    ['?centro=agua&fase=8'],
    ['?ficha=bran&duelo=1&detalle=1&combate=velas&centro=agua&fase=8'],
    ['?centro=agua&fase=8', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ].map(async ([mesa, opciones]) => {
    const p = await abrir(base + mesa, opciones);
    assert.deepEqual(await p.evaluate(() => centroDeMesa.resumen), { cual: 'agua', luna: 8 });
    assert.deepEqual(p.errores, [], mesa);
    await p.context().close();
  }));
});
