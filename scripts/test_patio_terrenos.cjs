// Con una sala temporal de Velada. Ejercita el muestrario de verdad y la
// proyección que se comparte con un invitado, incluidas las celdas ocultas.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const origin = process.env.VELADA_URL || 'http://127.0.0.1:43218';
const gpu = process.env.VELADA_GPU === '1';
const folder = 'output/playwright/patio-relieve';
const errors = [];
const photo = (p, name) =>
  p.screenshot({ path: path.join(folder, 'prueba-zonas-' + name + '.png') });
const area = (p) => p.locator('#playtest-marks');
const sample = (p, name) => area(p).getByRole('button', { name, exact: true });
const cell = (p, x, y) =>
  p.evaluate(
    ([x, y]) => {
      const s = JSON.parse(render_game_to_text());
      return (s.relieve.orbita?.celdas || s.cells).find(
        (c) => c.x === x && c.y === y
      ).screen;
    },
    [x, y]
  );
const send = async (p, op, body) =>
  assert.equal(
    await p.evaluate(([op, v]) => ensayo.enviar(op, v), [op, body]),
    true,
    op
  );
const zones = (p) => p.evaluate(() => ensayo.zonas());
const atRest = (p, expected) =>
  p.waitForFunction((spec) => {
    const z = JSON.parse(render_game_to_text()).relieve?.mesa3d?.terrenos;
    return (
      z &&
      !z.cambiando &&
      !z.onda &&
      z.trazando === null &&
      Object.keys(spec).every((k) => z[k] === spec[k])
    );
  }, expected);
const stored = (p, key, value) =>
  p.waitForFunction(
    ([k, v]) => {
      const a = ensayo.zonas();
      return k === 'total'
        ? a.length === v
        : k === 'size'
          ? a[0]?.cells.length === v
          : a[0]?.[k] === v;
    },
    [key, value]
  );
const check = async (p) => {
  const gl = await p.evaluate(() =>
    document.querySelector('#mesa-en-volumen')?.getContext('webgl2')?.getError()
  );
  assert.equal(gl, 0, 'Error WebGL');
  await p.close();
};
async function open(b, url = origin + '/velada/', mobile = false) {
  const p = await b.newPage(
    mobile
      ? {
          viewport: { width: 390, height: 844 },
          hasTouch: true,
          deviceScaleFactor: 2,
          isMobile: true,
        }
      : { viewport: { width: 1440, height: 870 } }
  );
  p.setDefaultTimeout(gpu ? 16000 : 54000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (r.status() >= 400)
      console.error(
        r.status(),
        r.request().method(),
        new URL(r.url()).pathname.split('/')[1]
      );
  });
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(-180));
  });
  // Estas sondas no forman parte del HTML que se entrega a la sala.
  if (url === origin + '/velada/')
    await p.route('**/velada/', async (route) => {
      const res = await route.fetch(),
        html = await res.text();
      const anchor = 'init().then(abrirDetalleInicial)';
      assert.ok(html.includes(anchor));
      const probe = `window.ensayo={
    enviar:direccion.mandar,
    zonas:()=>direccion.estado.utiles.areas,
    muestras:new Map(),
    hayPiedra:()=>tiledFloor.width>300 && lastFloorPatch!=='',
    nivel:(x,y)=>relieveLosas.at(volumen.mesa({x,y})),
        peana:(x,y)=>relieveLosas.at(volumen.mesa({x,y}),.411),
        ilustrado:()=>!!(cartografiaDirigida.ilustrado && cartografiaDirigida.papel?.imagen),
    canal:(x,y)=>{const a=volumen.mesa({x,y});const i=Math.floor(a.x)+24*Math.floor(a.y);
      return Array.from(relieveDeZonas.signal.subarray(i*4,i*4+4))},
  };`;
      const sampleStep = 'miniature(t, q.q, point, basis, opt, tex);';
      assert.ok(html.includes(sampleStep));
      await route.fulfill({
        response: res,
        body: html
          .replace(anchor, probe + anchor)
          .replace(
            sampleStep,
            'ensayo.muestras.set(code,point.z);' + sampleStep
          ),
      });
    });
  await p.goto(url);
  await p.waitForFunction(
    () =>
      window.render_game_to_text &&
      JSON.parse(render_game_to_text()).relieve?.mesa3d?.solidos > 0,
    null,
    { timeout: 56000 }
  );
  await p.evaluate(() => document.fonts.ready.then(() => true));
  return p;
}
async function guest(b, p) {
  const hash = new URLSearchParams(new URL(p.url()).hash.slice(1));
  const s = hash.get('s');
  const res = await fetch(origin + '/api/salas/' + s, {
    headers: { Authorization: 'Bearer ' + hash.get('k') },
  });
  assert.ok(res.ok);
  const k = (await res.json()).invitation;
  assert.ok(k);
  return open(
    b,
    origin + '/velada/Jugador.html#' + new URLSearchParams({ s, k })
  );
}
async function brush(p, x, y, toX = x, toY = y) {
  const start = await cell(p, x, y),
    end = await cell(p, toX, toY);
  await p.mouse.move(start.x, start.y);
  await p.mouse.down();
  await p.mouse.move(end.x, end.y, { steps: 6 });
  await p.mouse.up();
}
async function corners(b) {
  const p = await open(b),
    q = await guest(b, p);
  await p.keyboard.press('z');
  await sample(p, 'Agua sin rocas').click();
  await sample(p, 'Rectángulo').click();
  await brush(p, 3, 1, 4, 2);
  await stored(p, 'size', 4);
  await atRest(q, { agua: 4 });
  const name = area(p).getByLabel('Nombre de zona');
  await name.fill('Lago lirio');
  await name.press('Enter');
  await stored(p, 'name', 'Lago lirio');
  const key = (await zones(p))[0].id;
  const pin = p.locator('[data-esquina=sureste]');
  await pin.waitFor();
  const before = await pin.boundingBox(),
    u = await cell(p, 3, 1),
    v = await cell(p, 4, 2);
  const pull = async (cancel) => {
    const x = before.x + before.width / 2,
      y = before.y + before.height / 2;
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + v.x - u.x, y + v.y - u.y, { steps: 5 });
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).relieve.mesa3d.terrenos.agua === 9
    );
    assert.match(
      await area(p).locator('strong').first().textContent(),
      /9 losas/
    );
    assert.equal(
      await q.evaluate(
        () => JSON.parse(render_game_to_text()).relieve.mesa3d.terrenos.agua
      ),
      4,
      'Las asas ensayan el tamaño en privado'
    );
    if (cancel) await p.keyboard.press('Escape');
    await p.mouse.up();
  };
  await pull(true);
  await atRest(p, { agua: 4 });
  assert.match(
    await area(p).locator('strong').first().textContent(),
    /4 losas/
  );
  await pull(false);
  await stored(p, 'size', 9);
  await atRest(q, { agua: 9 });
  await photo(p, 'tiradores');
  await pin.press('ArrowLeft');
  await stored(p, 'size', 6);
  await atRest(q, { agua: 6 });
  await p.keyboard.press('Control+z');
  await stored(p, 'size', 9);
  await sample(p, 'Niebla').click();
  await brush(p, 4, 2);
  await stored(p, 'total', 2);
  assert.equal((await zones(p))[0].id, key);
  assert.equal(
    (await zones(p))[0].kind,
    'water',
    'Tocar una muestra crea un trazo independiente'
  );
  const point = await cell(p, 4, 2);
  const moveToTray = async (d) => {
    const box = await area(p).boundingBox();
    await p.mouse.move(point.x, point.y);
    await p.mouse.down();
    await p.mouse.move(box.x + box.width * 0.5, box.y + box.height - d, {
      steps: 6,
    });
    await p.mouse.up();
  };
  await moveToTray(141);
  await p.waitForTimeout(300);
  assert.deepEqual((await zones(p))[1].cells, [[4, 2]]);
  await moveToTray(30);
  await stored(p, 'total', 1);
  await atRest(q, { agua: 9, bruma: 0 });
  assert.equal((await zones(p))[0].id, key);
  await p.keyboard.press('Control+z');
  await stored(p, 'total', 2);
  await check(q);
  await check(p);
  console.log(
    'Asas, ensayo privado, nombre, escalado, capas, retirada, cancelación y deshacer'
  );
}

async function edit(b) {
  const p = await open(b);
  await p.keyboard.press('z');
  await area(p).waitFor();
  assert.equal(await area(p).locator('.vetas button').count(), 12);
  await area(p).getByLabel('Nombre de zona').fill('Ribera');
  await sample(p, 'Agua · Río').click();
  await brush(p, 0, 0, 2, 0);
  await stored(p, 'size', 3);
  await atRest(p, { agua: 3, rio: 3 });
  assert.equal((await zones(p))[0].name, 'Ribera');
  // Los dos extremos tienen tres lados de costa y el centro sólo dos.
  const values = await p.evaluate(() =>
    [0, 1, 2].map((x) => ensayo.canal(x, 0).slice(0, 3))
  );
  assert.deepEqual(values, [
    [255, 1, 13],
    [255, 1, 5],
    [255, 1, 7],
  ]);
  await photo(p, 'rio');
  await sample(p, 'Cambiar material').click();
  assert.equal((await zones(p))[0].pigment, 'moss');
  await sample(p, 'Agua · Turquesa').click();
  await atRest(p, { agua: 3, rio: 0 });
  await stored(p, 'pigment', 'ochre');
  await sample(p, 'Añadir casillas').click();
  await brush(p, 2, 1);
  await stored(p, 'size', 4);
  await sample(p, 'Goma').click();
  await brush(p, 1, 0);
  await stored(p, 'size', 3);
  await sample(p, 'Retirar zona').click();
  await stored(p, 'total', 0);
  await sample(p, 'Deshacer').click();
  await stored(p, 'size', 3);
  await atRest(p, { agua: 3, rio: 0 });
  assert.equal((await zones(p))[0].pigment, 'ochre');
  await p.keyboard.press('Escape');
  await sample(p, 'Escalera').click();
  await area(p).getByLabel('Dirección de la escalera').selectOption('e');
  await sample(p, 'Rectángulo').click();
  await brush(p, 3, 0, 4, 1);
  await stored(p, 'total', 2);
  assert.equal((await zones(p))[1].facing, 'e');
  await atRest(p, { escalera: 4 });
  await p.keyboard.press('z');
  await area(p).waitFor({ state: 'hidden' });
  await check(p);
  console.log(
    'Trazado, contorno, vista previa privada, edición, borrado y escalera orientada'
  );
}
async function several(b) {
  const p = await open(b),
    q = await guest(b, p);
  const count = (n) =>
    p.waitForFunction(
      (n) =>
        JSON.parse(render_game_to_text()).relieve.mesa3d.terrenos.trazando ===
        n,
      n
    );
  const apply = sample(p, 'Aplicar');
  await p.keyboard.press('z');
  await sample(p, 'Agua · Río').click();
  await sample(p, 'Unir trazos').click();
  assert.ok(await apply.isDisabled());
  await brush(p, 1, 0, 3, 0);
  await count(3);
  await sample(p, 'Rectángulo').click();
  await brush(p, 2, 0, 3, 1);
  await count(5);
  await sample(p, 'Pincel').click();
  await brush(p, 3, 1, 3, 3);
  await count(7);
  assert.equal((await zones(p)).length, 0);
  await atRest(q, { agua: 0 });
  await photo(p, 'union');
  await p.keyboard.press('Control+z');
  await count(5);
  await sample(p, 'Deshacer trazo').click();
  await count(3);
  await brush(p, 3, 0, 3, 1);
  await count(4);
  await apply.click();
  await stored(p, 'size', 4);
  await atRest(q, { agua: 4, rio: 4 });
  assert.equal((await zones(p)).length, 1);
  const goma = async () => {
    await sample(p, 'Goma').click();
    await sample(p, 'Unir trazos').click();
    await brush(p, 1, 0);
    await brush(p, 3, 1);
    await count(2);
  };
  await goma();
  await p.keyboard.press('Escape');
  await atRest(p, { agua: 4 });
  await goma();
  await p.keyboard.press('Control+Enter');
  await stored(p, 'size', 2);
  await atRest(q, { agua: 2 });
  await p.keyboard.press('Control+z');
  await stored(p, 'size', 4);
  await atRest(q, { agua: 4 });
  await check(q);
  await check(p);
  console.log(
    'Varios trazos en privado, unión sin duplicados, corrección local y borrado en un gesto'
  );
}
async function surfaces(b) {
  const p = await open(b),
    q = await guest(b, p);
  await p.keyboard.press('z');
  await sample(p, 'Vacío').click();
  await brush(p, 4, 0);
  await stored(p, 'kind', 'void');
  await atRest(p, { vacio: 1 });
  await atRest(q, { vacio: 1 });
  await p.keyboard.press('Escape');
  await sample(p, 'Zona').click();
  await area(p)
    .getByLabel('Imagen de una loseta')
    .setInputFiles(
      path.join(
        __dirname,
        '..',
        'services',
        'patio-de-ceniza',
        'relieve',
        'caliza.webp'
      )
    );
  await sample(p, 'Cambiar textura').waitFor();
  await area(p).getByLabel('Nombre de zona').fill('Patio');
  await sample(p, 'Trazar Zona').click();
  await brush(p, 5, 0, 5, 1);
  await stored(p, 'total', 2);
  await atRest(q, { textura: 2, vacio: 1 });
  const [hole, printed] = await zones(p);
  assert.equal(printed.name, 'Patio');
  assert.match(printed.texture, /^[0-9a-f]{64}$/);
  const textureStatus = async (page) => {
    const h = new URLSearchParams(new URL(page.url()).hash.slice(1));
    const r = await fetch(
      origin + '/api/salas/' + h.get('s') + '/mapa?v=' + printed.texture,
      {
        headers: { Authorization: 'Bearer ' + h.get('k') },
      }
    );
    await r.arrayBuffer();
    return r.status;
  };
  assert.equal(await textureStatus(q), 200);
  await send(p, 'fog', { mode: 'hide', cells: printed.cells });
  await atRest(q, { textura: 0 });
  assert.equal(
    await textureStatus(q),
    404,
    'La textura se retira de la vista del invitado'
  );
  assert.equal(await textureStatus(p), 200);
  await send(p, 'fog', { mode: 'show', cells: printed.cells });
  await atRest(q, { textura: 2 });
  // La goma quita sólo la capa superior y permite recuperar toda la pasada.
  await send(p, 'util.area', { kind: 'mist', cells: printed.cells });
  await atRest(q, { bruma: 2 });
  const spot = await cell(p, 5, 0);
  const layer = area(p).getByLabel('Capas de esta losa');
  await p.mouse.click(spot.x, spot.y);
  await layer.waitFor();
  assert.equal(await layer.locator('option').count(), 2);
  assert.equal(await layer.evaluate((el) => el.selectedIndex), 0);
  await p.mouse.click(spot.x, spot.y);
  assert.equal(
    await layer.inputValue(),
    printed.id,
    'Tocar otra vez llega al suelo bajo la niebla'
  );
  await sample(p, 'Otra capa').click();
  assert.equal(await layer.evaluate((el) => el.selectedIndex), 0);
  await p.keyboard.press('Escape');
  assert.ok(
    await layer.isHidden(),
    'Esc deselecciona sin modificar lo anterior'
  );
  assert.equal((await zones(p)).length, 3);
  await sample(p, 'Goma').click();
  await brush(p, 5, 0, 5, 1);
  await atRest(q, { textura: 2, bruma: 0 });
  await stored(p, 'total', 2);
  assert.equal((await zones(p))[0].id, hole.id);
  await p.keyboard.press('Control+z');
  await stored(p, 'total', 3);
  await atRest(q, { textura: 2, bruma: 2 });
  await photo(q, 'textura-niebla');
  await check(q);
  await check(p);
  console.log(
    'Vacío, recorte de textura por puesto, goma por capas y restauración en ambos puestos'
  );
}
async function illustrated(b) {
  const p = await open(b);
  await p.locator('#regla-abrir').press('Enter');
  await p.locator('#regla-bosque').click();
  await p.waitForFunction(() => ensayo.ilustrado());
  await p.locator('#regla-cerrar').press('Enter');
  await p.keyboard.press('z');
  await sample(p, 'Escalera').click();
  await sample(p, 'Dibujo del mapa').click();
  await brush(p, 4, 3, 4, 0);
  await atRest(p, { escalera: 4, escaleraIlustrada: 4 });
  await stored(p, 'pigment', 'chalk');
  const [foot, mid, top, coin] = await p.evaluate(() => [
    ensayo.nivel(4, 3),
    ensayo.nivel(4, 2),
    ensayo.nivel(4, 0),
    ensayo.peana(4, 2),
  ]);
  assert.ok(
    foot > 0 && foot < mid && mid < top && top <= 0.635,
    'Cada casilla de la subida suma relieve'
  );
  assert.ok(
    coin > mid && coin < top,
    'Una peana no se hunde en el peldaño superior'
  );
  await sample(p, 'Piedra').click();
  await atRest(p, { escalera: 4, escaleraIlustrada: 0 });
  await stored(p, 'pigment', 'ochre');
  await sample(p, 'Deshacer').click();
  await stored(p, 'pigment', 'chalk');
  await atRest(p, { escalera: 4, escaleraIlustrada: 4 });
  await photo(p, 'escalera-papel');
  await check(p);
  console.log(
    'Relieve de dibujo continuo, apoyo de peana y acabado reversible'
  );
}
async function handle(b) {
  const p = await open(b);
  const handle = p.locator('#marks-open');
  await p.locator('#marks-open[data-incrustado]').waitFor();
  const [tool, compass, measure, ping] = await Promise.all(
    ['marks-open', 'regla-abrir', 'canto-measure', 'canto-ping'].map((id) =>
      p.locator('#' + id).boundingBox()
    )
  );
  assert.ok(tool.x + tool.width < compass.x && tool.height >= 42);
  const left = await cell(p, 0, 0),
    right = await cell(p, 5, 0);
  assert.ok(
    Math.abs((measure.x + ping.x + ping.width - left.x - right.x) / 2) < 1,
    'Soporte de herramientas descentrado'
  );
  for (let i = 0; i < 2; i++) {
    await p.evaluate(() => ensayo.muestras.clear());
    await handle.click();
    await p.waitForFunction(
      () =>
        ensayo.muestras.size === 12 &&
        Math.min(...ensayo.muestras.values()) >= 3.79
    );
    await sample(p, 'Cerrar zonas').click();
  }
  const pull = async (target, abort = false) => {
    const r = await handle.boundingBox();
    await p.mouse.move(r.x + r.width * 0.22, r.y + r.height * 0.5);
    await p.mouse.down();
    await p.mouse.move(target.x, target.y);
    await area(p).waitFor();
    if (abort) await p.keyboard.press('Escape');
    await p.mouse.up();
  };
  await pull(await cell(p, 2, 1));
  await stored(p, 'total', 1);
  await atRest(p, { agua: 1, rio: 1 });
  await sample(p, 'Cambiar material').click();
  await sample(p, 'Agua · Turquesa').click();
  await stored(p, 'pigment', 'ochre');
  await sample(p, 'Cerrar zonas').click();
  await pull(await cell(p, 3, 2), true);
  await area(p).waitFor({ state: 'hidden' });
  assert.equal((await zones(p)).length, 1);
  await p.locator('#orbitar').click();
  await p.locator('#camara-de-mesa [data-do="tablero"]').click();
  await p.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.orbita?.encuadrando === false
  );
  await pull(await cell(p, 4, 0));
  await stored(p, 'total', 2);
  await atRest(p, { agua: 2, rio: 0 });
  assert.deepEqual((await zones(p))[1].cells, [[4, 0]]);
  await photo(p, 'tirador');
  await check(p);
  console.log(
    'Carrete y pluma centrados, apertura completa, cancelación y repetición del acabado en órbita'
  );
}
async function restore(b) {
  const p = await open(b);
  await send(p, 'util.area', {
    kind: 'water',
    pigment: 'moss',
    cells: [
      [1, 0],
      [1, 1],
    ],
    facing: 'n',
  });
  await atRest(p, { agua: 2, rio: 2 });
  await p.locator('#marks-open').click();
  await p.evaluate(() => {
    const gl = document.querySelector('#mesa-en-volumen').getContext('webgl2');
    ensayo.ext = gl.getExtension('WEBGL_lose_context');
    ensayo.ext.loseContext();
  });
  await p.waitForFunction(
    () => !document.body.hasAttribute('data-volumen') && ensayo.hayPiedra()
  );
  assert.equal(await p.locator('#marks-open').getAttribute('style'), null);
  await sample(p, 'Agua · Turquesa').click();
  await brush(p, 5, 2);
  await stored(p, 'total', 2);
  await photo(p, 'respaldo');
  await p.evaluate(() => ensayo.ext.restoreContext());
  await p.waitForFunction(() => document.body.hasAttribute('data-volumen'));
  await atRest(p, { agua: 3, rio: 2 });
  await sample(p, 'Cerrar zonas').click();
  await p.locator('#marks-open[data-incrustado]').waitFor();
  await check(p);
  console.log(
    'Pérdida y restauración de WebGL sin perder las zonas, incluida la añadida en la vista clásica'
  );
}
async function shared(b) {
  const p = await open(b),
    q = await guest(b, p);
  assert.equal(await q.locator('#marks-open:visible').count(), 0);
  await send(p, 'util.area', {
    kind: 'water',
    pigment: 'moss',
    cells: [
      [1, 2],
      [2, 2],
      [3, 2],
    ],
  });
  await send(p, 'util.area', {
    kind: 'water',
    pigment: 'ochre',
    cells: [
      [4, 2],
      [5, 2],
      [5, 1],
    ],
  });
  await send(p, 'util.area', {
    kind: 'water',
    hidden: true,
    cells: [
      [0, 2],
      [0, 1],
    ],
    name: 'Privada',
  });
  await atRest(p, { agua: 8, rio: 3 });
  await atRest(q, { agua: 6, rio: 3 });
  const [normal, river, summer] = await p.evaluate(() =>
    [
      [1, 0],
      [1, 2],
      [4, 2],
    ].map((a) => ensayo.nivel(...a))
  );
  assert.equal(normal, 0);
  assert.equal(river, normal);
  assert.equal(summer, normal);
  await send(p, 'fog', {
    mode: 'hide',
    cells: [
      [1, 2],
      [3, 2],
    ],
  });
  await atRest(q, { agua: 4, rio: 1 });
  await atRest(p, { agua: 8, rio: 3 });
  await photo(q, 'jugador');
  await check(q);
  await check(p);
  console.log(
    'Las dos aguas enrasadas, zona privada y recorte por la niebla del puesto invitado'
  );
}
async function sight(b) {
  const p = await open(b);
  const cloud = [
    [2, 1],
    [2, 2],
  ];
  await send(p, 'puesto.abrir', { seat: 'puesto2', x: 4, y: 2, name: 'Gala' });
  await send(p, 'scene', { vision: true, published: true, radius: 8 });
  await send(p, 'prop', { kind: 'light', x: 5, y: 2, radius: 4 });
  await send(p, 'util.area', {
    kind: 'rect',
    pigment: 'rust',
    name: 'Marca de Gala',
    cells: [[4, 3]],
  });
  await send(p, 'util.area', { kind: 'smoke', cells: cloud });
  await send(p, 'util.area', { kind: 'tar', hidden: true, cells: [[0, 1]] });
  await atRest(p, { bruma: 2, brea: 1, aire: true });
  const read = () =>
    p.evaluate(() => JSON.parse(render_game_to_text()).relieve.mirada);
  const ready = (seat, n) =>
    p.waitForFunction(
      ([id, count]) => {
        const view = JSON.parse(render_game_to_text()).relieve.mirada;
        return (
          view?.puesto === id &&
          !view.esperando &&
          view.visibles.length === count &&
          document.querySelector('#mirada-puesto[open]:not([data-cubierto])')
        );
      },
      [seat, n]
    );
  const writes = [];
  p.on('request', (req) => {
    if (req.method() === 'POST' && /\/api\/salas\/[^/?]+(\?|$)/.test(req.url()))
      writes.push(req.postDataJSON()?.op);
  });
  const initial = await cell(p, 3, 2);
  await p.click('#consultar-vision');
  await ready('bran', 1);
  await atRest(p, { bruma: 2, brea: 0 });
  assert.deepEqual((await read()).visibles, ['bran']);
  await photo(p, 'vision-bran');
  await p.keyboard.press('ArrowRight');
  await ready('puesto2', 2);
  assert.ok(!(await read()).visibles.includes('bran'));
  await photo(p, 'vision-gala');
  await p.click('#vision-mas');
  assert.ok((await read()).zoom > 1);
  await p.mouse.move(820, 380);
  await p.mouse.down();
  await p.mouse.move(710, 320, { steps: 6 });
  await p.mouse.up();
  await p.keyboard.press('Escape');
  assert.equal(await read(), null);
  await atRest(p, { bruma: 2, brea: 1 });
  assert.deepEqual(await cell(p, 3, 2), initial);
  assert.deepEqual(writes, [], 'Consultar no debe escribir en la partida');
  await p.keyboard.press('g');
  await ready('bran', 1);
  await send(p, 'util.areaGoma', { cells: cloud });
  await ready('bran', 3);
  await atRest(p, { bruma: 0, brea: 0 });
  // Desde fuera sólo se ve la primera línea de humo. Al pisarla se ve
  // el interior común y se conserva la referencia del suelo para salir.
  await send(p, 'util.area', {
    kind: 'smoke',
    cells: [
      [2, 1],
      [2, 2],
      [3, 1],
      [3, 2],
      [4, 1],
      [4, 2],
    ],
  });
  await ready('bran', 1);
  await atRest(p, { bruma: 2 });
  await p.keyboard.press('ArrowRight');
  await ready('puesto2', 2);
  await atRest(p, { bruma: 6 });
  await send(p, 'move', { actor: 'bran', x: 2, y: 2, relocate: true });
  await ready('puesto2', 3);
  await photo(p, 'interior');
  await send(p, 'move', { actor: 'bran', x: 1, y: 2, relocate: true });
  await ready('puesto2', 2);
  assert.ok(!(await read()).visibles.includes('bran'));
  await send(p, 'scene', { published: false });
  await p.waitForSelector('#mirada-puesto[data-cubierto]');
  assert.deepEqual((await read()).visibles, []);
  await p.click('#mirada-volver');
  await check(p);
  console.log(
    'Consulta de dos puestos, ocultación, vuelta al encuadre y cambios en directo'
  );
}
async function air(b) {
  const p = await open(b);
  await send(p, 'util.area', {
    kind: 'mist',
    cells: [
      [1, 0],
      [2, 0],
      [3, 0],
    ],
  });
  await atRest(p, { aire: true, bruma: 3 });
  const { x, y } = await cell(p, 2, 0);
  const clip = {
    x: Math.floor(x - 34),
    y: Math.floor(y - 26),
    width: 68,
    height: 52,
  };
  async function shifts() {
    const a = await p.screenshot({ clip });
    await p.waitForTimeout(740);
    const d = await p.screenshot({ clip });
    return !a.equals(d);
  }
  assert.ok(await shifts(), 'La bruma debe fluir con la cámara quieta');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await atRest(p, { aire: false, bruma: 3 });
  await p.waitForTimeout(600);
  assert.equal(
    await shifts(),
    false,
    'La bruma se detiene si se reduce el movimiento'
  );
  await check(p);
  console.log(
    'Bruma en reposo y preferencia de movimiento reducido comprobadas por imagen'
  );
}
async function currents(b) {
  const p = await open(b);
  const liquids = [
    ['water', 'moss'],
    ['water', 'chalk'],
    ['water', 'ochre'],
    ['tar', 'ochre'],
  ];
  for (const [i, [kind, pigment]] of liquids.entries())
    await send(p, 'util.area', { kind, pigment, cells: [[i + 1, 0]] });
  await atRest(p, { corrientes: true, agua: 3, rio: 1, serena: 1, brea: 1 });
  await p.waitForTimeout(800);
  const clip = [];
  for (let i = 1; i <= 4; i++) {
    const { x, y } = await cell(p, i, 0);
    clip.push({
      x: Math.floor(x - 31),
      y: Math.floor(y - 23),
      width: 62,
      height: 46,
    });
  }
  async function capture() {
    const samples = [];
    for (const area of clip) samples.push(await p.screenshot({ clip: area }));
    return samples;
  }
  const revision = () =>
    p.evaluate(
      () => JSON.parse(render_game_to_text()).relieve.mesa3d.terrenos.revision
    );
  const before = await revision();
  const a = await capture();
  await p.waitForTimeout(750);
  const d = await capture();
  for (const [i, material] of liquids.entries())
    assert.ok(
      !a[i].equals(d[i]),
      'Material en reposo sin corriente ' + material
    );
  assert.equal(
    await revision(),
    before,
    'La deriva no debe modificar los datos de terreno'
  );
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await atRest(p, { corrientes: false });
  await p.waitForTimeout(790);
  const stopped = await capture();
  await p.waitForTimeout(510);
  const current = await capture();
  for (const [i, material] of liquids.entries())
    assert.ok(
      stopped[i].equals(current[i]),
      'Sigue moviéndose con movimiento reducido ' + material
    );
  await check(p);
  console.log(
    'Corriente de las tres aguas y la brea sin cambiar la geometría y con movimiento reducido'
  );
}
async function impact(b) {
  const p = await open(b);
  await send(p, 'util.area', {
    kind: 'water',
    pigment: 'moss',
    cells: [
      [1, 2],
      [2, 2],
      [2, 3],
      [0, 2],
      [3, 3],
    ],
  });
  await send(p, 'util.area', {
    kind: 'water',
    pigment: 'ochre',
    cells: [
      [4, 2],
      [3, 1],
      [4, 1],
      [5, 1],
    ],
  });
  await atRest(p, { agua: 9, rio: 5 });
  // La onda pasa sólo por la primera masa de agua. Una diagonal no es un cauce.
  const a = await cell(p, 1, 2),
    d = await cell(p, 2, 2);
  await p.mouse.move(a.x, a.y);
  await p.mouse.down();
  await p.mouse.move(d.x, d.y, { steps: 6 });
  await p.waitForFunction(() => ensayo.nivel(2, 2) > 0.06);
  await p.mouse.up();
  await p.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.mesa3d.terrenos.cauceDeOnda ===
      5
  );
  await atRest(p, { agua: 9, rio: 5, cauceDeOnda: 0 });
  await p.waitForFunction(() => ensayo.nivel(2, 2) === 0);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await brush(p, 2, 2, 1, 2);
  await p.waitForFunction(() =>
    JSON.parse(render_game_to_text()).direccion.actores.some(
      (a) => a.id === 'bran' && a.x === 1
    )
  );
  assert.equal(
    await p.evaluate(
      () => JSON.parse(render_game_to_text()).relieve.mesa3d.terrenos.onda
    ),
    false
  );
  await check(p);
  console.log('Elevación real, onda delimitada y movimiento reducido');
}
async function touch(b) {
  const p = await open(b, origin + '/velada/', true);
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, a) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: a ? [{ x: a.x, y: a.y, id: 1, radiusX: 4, radiusY: 4 }] : [],
    });
  const tray = p.locator('#marks-open');
  const board = async () =>
    p.evaluate(() => JSON.parse(render_game_to_text()).relieve.mesa3d.terrenos);
  const take = async (label) => {
    const r = await sample(p, label).boundingBox();
    assert.ok(r && r.height >= 42 && r.x >= 0 && r.x + r.width <= 390);
    await touch('touchStart', { x: r.x + r.width / 2, y: r.y + 10 });
    await touch('touchMove', { x: r.x + r.width / 2, y: r.y - 8 });
  };
  await tray.tap();
  await area(p).waitFor();
  await p.waitForTimeout(540);
  await photo(p, 'caja-movil');
  await take('Agua · Río');
  await touch('touchMove', await cell(p, 5, 0));
  await touch('touchEnd');
  await stored(p, 'size', 1);
  await atRest(p, { agua: 1, rio: 1 });
  assert.deepEqual((await zones(p))[0].cells, [[5, 0]]);
  await take('Agua · Turquesa');
  await touch('touchMove', await cell(p, 1, 1));
  await p.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.mesa3d.terrenos.trazando === 1
  );
  await touch('touchMove', await cell(p, 3, 1));
  await p.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.mesa3d.terrenos.trazando === 3
  );
  await touch('touchCancel');
  await atRest(p, { agua: 1, rio: 1 });
  assert.equal((await zones(p)).length, 1);
  await sample(p, 'Cerrar zonas').tap();
  await p.locator('#orbitar').tap();
  await p.locator('#camara-de-mesa [data-do="tablero"]').tap();
  await p.waitForTimeout(900);
  await tray.tap();
  await take('Agua · Turquesa');
  await touch('touchMove', await cell(p, 3, 3));
  await p.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.mesa3d.terrenos.trazando === 1
  );
  await touch('touchMove', await cell(p, 4, 3));
  await p.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.mesa3d.terrenos.trazando === 2
  );
  await photo(p, 'pincel');
  await touch('touchEnd');
  await stored(p, 'total', 2);
  await atRest(p, { agua: 3, rio: 1 });
  assert.deepEqual((await zones(p))[1].cells, [
    [3, 3],
    [4, 3],
  ]);
  await sample(p, 'Cerrar zonas').tap();
  await p.waitForTimeout(740);
  const revision = (await board()).revision;
  await p.waitForTimeout(820);
  assert.equal(
    (await board()).revision,
    revision,
    'La zona en reposo sigue repintándose'
  );
  await check(p);
  console.log(
    'Tacto, arrastre de una losa, cancelación, trazo en órbita y reposo'
  );
}
(async () => {
  await fs.mkdir(folder, { recursive: true });
  const b = await chromium.launch(
    gpu
      ? { channel: 'msedge', args: ['--enable-gpu', '--use-angle=d3d11'] }
      : {
          args: [
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
          ],
        }
  );
  try {
    for (const test of [
      corners,
      several,
      sight,
      air,
      currents,
      edit,
      illustrated,
      surfaces,
      shared,
      impact,
      touch,
      handle,
      restore,
    ]) {
      try {
        await test(b);
      } catch (e) {
        for (const ctx of b.contexts())
          for (const p of ctx.pages()) {
            await photo(p, 'fallo-' + test.name).catch(() => {});
            console.error(
              test.name,
              await p
                .evaluate(() => [
                  JSON.parse(render_game_to_text()).relieve?.mesa3d?.terrenos,
                  document.querySelector('.marks-head')?.innerText,
                ])
                .catch(() => null)
            );
          }
        throw e;
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
