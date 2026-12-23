// VELADA_URL=http://127.0.0.1:43260 PLAYWRIGHT_MODULE=… CHROME_PATH=… node --test scripts/test_velada_sitios.cjs
// La mesa sin botones (sitios=1): barandilla, campana, cintas con nombre y códice del máster.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const raiz = process.env.VELADA_URL || 'http://127.0.0.1:43218';
let browser;
before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'],
  });
});
after(() => browser?.close());

async function sala() {
  const r = await fetch(raiz + '/api/salas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: raiz },
    body: '{"op":"grupo-del-fresno"}',
  });
  const s = await r.json();
  s.leer = async () =>
    (
      await fetch(raiz + '/api/salas/' + encodeURIComponent(s.id), {
        headers: { Authorization: 'Bearer ' + s.key },
      })
    ).json();
  return s;
}
async function abrir(s, { busca = '?sitios=1', ruta = '/velada/', clave = s.key, ...opciones } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opciones });
  const p = await context.newPage();
  p.errores = [];
  p.on('pageerror', (e) => p.errores.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' || /Cámara del Patio/.test(m.text())) p.errores.push(m.text());
  });
  await p.goto(raiz + ruta + busca + '#' + new URLSearchParams({ s: s.id, k: clave }));
  await p.waitForFunction(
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
  await p.waitForTimeout(700);
  return p;
}
const estado = (p) => p.evaluate(() => JSON.parse(render_game_to_text()));
const resumen = (p) => p.evaluate(() => sitiosDeMesa.resumen());
const visible = (p, q) => p.locator(q).isVisible();

test('sin pedirlo, la mesa conserva la barra y las cuatro cintas', async () => {
  const s = await sala(), p = await abrir(s, { busca: '' });
  assert.equal(await p.evaluate(() => typeof sitiosDeMesa === 'object' && sitiosDeMesa), null);
  assert.equal(await visible(p, '#consultar-vision'), true);
  assert.equal(await visible(p, '#folio-abrir'), true);
  assert.equal(await p.locator('.cinta-libro:visible').count(), 4);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('la gente se sienta en la barandilla, y tocar un medallón es mirar con sus ojos', async () => {
  const s = await sala(), p = await abrir(s);
  const { asientos } = await resumen(p);
  assert.deepEqual(asientos.map((a) => a.nombre), ['Bran', 'Gala', 'Teo', 'Ena']);
  for (const q of ['#consultar-vision', '#tallas', '#folio-abrir']) assert.equal(await visible(p, q), false, q);
  assert.equal(await p.locator('.cinta-libro:visible').count(), 3);
  await p.mouse.click(asientos[1].x, asientos[1].y);
  await p.waitForFunction(() => JSON.parse(render_game_to_text()).relieve?.mirada?.esperando === false);
  assert.equal((await estado(p)).relieve.mirada.puesto, 'puesto2');
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('la campana suena y abre el encuentro', async () => {
  const s = await sala(), p = await abrir(s);
  assert.equal((await s.leer()).table.roguelite.phase, 'mesa');
  const { campana } = await resumen(p);
  assert.ok(campana.r > 20 && campana.x < 250, JSON.stringify(campana));
  await p.mouse.click(campana.x, campana.y);
  assert.equal((await resumen(p)).campana.sonando, true);
  await p.waitForTimeout(1900);
  assert.notEqual((await s.leer()).table.roguelite.phase, 'mesa');
  // Se queda quieta, aunque la máquina vaya cargada.
  await p.waitForFunction(() => sitiosDeMesa.resumen().campana.sonando === false, null, { timeout: 8000 });
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('el libro aparta la mesa; una criatura se arranca de la parra y deja su hueco', async () => {
  const s = await sala(), p = await abrir(s);
  const antes = await estado(p);
  await p.locator('#md-spine').click();
  await p.waitForSelector('.md-index-entry[data-md-source]');
  await p.waitForTimeout(1300);
  const libro = await p.locator('#md-book .md-cover').boundingBox(), abierto = await estado(p);
  assert.ok(Math.min(...abierto.cells.map((c) => c.screen.x)) > libro.x + libro.width, 'ninguna losa queda debajo');
  assert.ok(Math.max(...abierto.cells.map((c) => c.screen.x)) < 1280, 'ni fuera de la pantalla');
  const ogro = p.locator('.md-index-entry', { hasText: 'Ogro' });
  assert.equal(await ogro.getAttribute('data-fuera'), null);
  await ogro.click();
  await p.waitForTimeout(200);
  assert.equal(await p.locator('#md-species').textContent(), 'Ogro');
  assert.equal(await p.locator('#master-kit').getAttribute('data-open'), 'true', 'tocar sólo es mirar');
  const b = await ogro.boundingBox(), t = (await s.leer()).table;
  const ocupada = new Set([...t.actors, ...t.utiles.items, ...t.scene.props].map((a) => a.x + ',' + a.y));
  const losa = abierto.cells.find((c) => c.x === 4 && c.y === 4 && !ocupada.has('4,4')) || abierto.cells.find((c) => c.y === 5 && !ocupada.has(c.x + ',' + c.y));
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await p.mouse.down();
  await p.mouse.move(b.x + 90, b.y + 60, { steps: 5 });
  await p.mouse.move(losa.screen.x, losa.screen.y, { steps: 12 });
  await p.waitForTimeout(400);
  const enMano = (await estado(p)).cells.find((c) => c.x === losa.x && c.y === losa.y).screen;
  assert.ok(Math.hypot(enMano.x - losa.screen.x, enMano.y - losa.screen.y) < 2, 'la mesa espera a que la pieza se pose');
  await p.mouse.up();
  await p.waitForTimeout(1400);
  const nuevo = (await s.leer()).table.actors.find((a) => /ogro/i.test(a.name));
  assert.deepEqual([nuevo?.x, nuevo?.y], [losa.x, losa.y]);
  const vuelta = await estado(p);
  assert.ok(Math.abs(vuelta.cells[0].screen.x - antes.cells[0].screen.x) < 1, 'la mesa vuelve a su sitio');
  await p.locator('#md-spine').click();
  await p.waitForTimeout(1200);
  assert.equal(await ogro.getAttribute('data-fuera'), '');
  assert.match(await ogro.locator('small').textContent(), /en la mesa/);
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('en el móvil todo cabe y se toca: libro, dados, campana y gente', async () => {
  const s = await sala(), p = await abrir(s, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  for (const q of ['.sitio-abajo', '#ver-estuche', '#campana', '.sitio-asiento >> nth=0', '#orbitar', '#audio']) {
    const b = await p.locator(q).boundingBox();
    assert.ok(b && b.width >= 40 && b.height >= 40, q + ' ' + JSON.stringify(b));
    assert.ok(b.x >= -4 && b.x + b.width <= 394 && b.y >= -4 && b.y + b.height <= 850, q + ' ' + JSON.stringify(b));
  }
  await p.tap('.sitio-abajo');
  await p.waitForTimeout(1500);
  for (const hoja of ['bestiario', 'escena', 'ronda']) {
    await p.tap('#md-tab-' + hoja);
    await p.waitForTimeout(900);
    const papel = await p.locator('.md-paper').boundingBox();
    const frutos = p.locator(`#md-${hoja} :is(.md-index-entry, .cod-fruto, #md-roster > button)`);
    assert.ok((await frutos.count()) >= 4);
    for (const b of await Promise.all((await frutos.all()).map((f) => f.boundingBox())))
      assert.ok(b.width >= 44 && b.x >= papel.x && b.x + b.width <= papel.x + papel.width && b.y + b.height <= papel.y + papel.height, hoja + ' ' + JSON.stringify(b));
  }
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('mantener pulsada una peana la examina; un toque corto abre su ficha', async () => {
  const s = await sala(), p = await abrir(s), { hero } = await estado(p);
  await p.mouse.move(hero.screen.x, hero.screen.y);
  await p.mouse.down();
  await p.waitForTimeout(260);
  await p.mouse.up();
  await p.waitForTimeout(700);
  assert.equal(await p.locator('dialog[open]').count(), 0);
  assert.equal(await p.locator('#md-actor-name').textContent(), 'Bran');
  await p.locator('#md-shut').click();
  await p.waitForTimeout(900);
  await p.mouse.move(hero.screen.x, hero.screen.y);
  await p.mouse.down();
  await p.waitForTimeout(1000);
  await p.mouse.up();
  await p.waitForTimeout(500);
  assert.equal(await p.locator('dialog[open]').count(), 1);
  assert.equal(await p.locator('[data-pieza=peanas]').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(p.errores, []);
  await p.context().close();
});

test('quien juega ve la barandilla, pero no la campana ni el libro', async () => {
  const s = await sala(), d = await s.leer();
  const clave = String(d.invitation).replace(/^.*[#&]k=/, '').replace(/&.*/, '');
  const p = await abrir(s, { ruta: '/velada/Jugador.html', clave });
  const r = await resumen(p);
  assert.equal(r.campana, null);
  assert.deepEqual(r.asientos.map((a) => a.nombre), ['Bran', 'Gala'], 'sólo a quien ve');
  assert.equal(await visible(p, '#campana'), false);
  assert.equal(await visible(p, '#folio-abrir'), true, 'conserva sus hojas');
  assert.deepEqual(p.errores, []);
  await p.context().close();
});
