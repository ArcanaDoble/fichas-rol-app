// Recorrido aislado de Tallas. La práctica crea una sala nueva por pestaña.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
);
const carved = process.argv.includes('--tallado');
const origin =
  process.env.VELADA_URL || 'http://127.0.0.1:' + (carved ? '43232' : '43231');
const touch = process.argv.includes('--movil');
const fox = process.argv.includes('--firefox');
const patina = process.argv.includes('--patina');
const folder = path.join(
  'output/velada-blender',
  carved ? 'b1' : patina ? 'patina' : '',
  touch ? 'tactil' : fox ? 'firefox' : 'pc'
);
async function test() {
  const b = fox
    ? await firefox.launch()
    : await chromium.launch(
        process.env.VELADA_GPU === '1'
          ? { channel: 'msedge', args: ['--use-angle=d3d11'] }
          : { args: ['--enable-unsafe-swiftshader'] }
      );
  const p = await b.newPage({
    viewport: touch
      ? { width: 390, height: 844 }
      : { width: 1480, height: 950 },
    hasTouch: touch,
    reducedMotion: 'no-preference',
  });
  const errors = [];
  let transfers = 0;
  p.on('response', (r) => {
    if (/\/cofre-(b1|tallado)\.bin$/.test(new URL(r.url()).pathname))
      transfers++;
    if (r.status() >= 400) errors.push([r.status(), new URL(r.url()).pathname]);
  });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(-200));
  });
  const select = (s) => p.locator(s);
  const press = async (s) => (touch ? select(s).tap() : select(s).click());
  const state = () =>
    p.evaluate(() => JSON.parse(render_game_to_text()).relieve);
  // Cadencia medida sólo en esta vista. La prueba mueve el cofre con el
  // mismo evento de teclado en ambos casos y omite el calentamiento.
  async function measure() {
    const stats = await select('#talla-superficie canvas').evaluate(
      async (canvas) => {
        const gaps = [];
        let prev;
        for (let i = 0; i < 145; i++) {
          const now = await new Promise((resolve) =>
            requestAnimationFrame(resolve)
          );
          if (i > 24) gaps.push(now - prev);
          prev = now;
          const key = i % 40 < 20 ? 'ArrowRight' : 'ArrowLeft';
          canvas.dispatchEvent(
            new KeyboardEvent('keydown', {
              key,
              bubbles: true,
              cancelable: true,
            })
          );
        }
        gaps.sort((a, b) => a - b);
        return { mediana: gaps[59].toFixed(1), p95: gaps[113].toFixed(1) };
      }
    );
    console.log(
      await select('#talla-nombre').textContent(),
      'intervalo en ms',
      stats
    );
  }
  const shot = async (name, full = false) => {
    await p.waitForTimeout(carved && /^(04|06|08)/.test(name) ? 1070 : 720);
    const file = path.join(folder, name + '.png');
    if (full || touch) await p.screenshot({ path: file });
    else await select('.talla-bisel').screenshot({ path: file });
    console.log(name, await select('#talla-nombre').textContent());
  };
  // El cierre sigue el eje de la tapa en la primera perspectiva. Girar,
  // acercarse con el ratón o con dos dedos y volver al centro no debe
  // levantarlo por accidente.
  async function handleChest() {
    const sheet = select('#talla-superficie canvas');
    const { x, y, width, height } = await sheet.boundingBox();
    const r = Math.min(width * 0.544, height * 0.551);
    const cx = x + width * 0.5,
      cy = y + height * 0.473;
    const start = () => select('#talla-tapa').getAttribute('aria-expanded');
    const magnified = () => select('#talla-superficie[data-lupa]').count();
    const cdp = touch && !fox ? await p.context().newCDPSession(p) : null;
    const finger = (id, x, y) => ({ id, x, y });
    const gesture = (type, ...touchPoints) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    assert.equal(await start(), 'false');
    await press('#talla-cenital');
    if (cdp) {
      await gesture('touchStart', finger(1, cx - 47, cy));
      await gesture(
        'touchStart',
        finger(1, cx - 47, cy),
        finger(2, cx + 47, cy)
      );
      for (let i = 1; i <= 9; i++) {
        await gesture(
          'touchMove',
          finger(1, cx - 47 - i * 10, cy),
          finger(2, cx + 47 + i * 10, cy)
        );
      }
      await gesture('touchEnd');
    } else {
      await p.mouse.move(cx, cy);
      await p.mouse.wheel(0, -625);
    }
    await select('#talla-superficie[data-lupa]').waitFor();
    await shot('01-detalle');
    assert.equal(await start(), 'false');
    if (!touch) {
      const before = await sheet.screenshot();
      await p.mouse.down({ button: 'right' });
      await p.mouse.move(cx - 0.47 * r, cy, { steps: 10 });
      await p.mouse.up({ button: 'right' });
      assert.ok(
        !before.equals(await sheet.screenshot()),
        'El desplazamiento no cambió la vista'
      );
      await sheet.press('0');
      assert.equal(await magnified(), 0);
      await sheet.press('+');
      assert.equal(await magnified(), 1);
    }
    await press('.talla-origen');
    assert.equal(await magnified(), 0);
    await p.waitForTimeout(330);
    const pin = (k) =>
      finger(1, cx + (0.118 - k * 0.242) * r, cy + (0.27 - k * 0.946) * r);
    const first = pin(0);
    if (cdp) await gesture('touchStart', first);
    else {
      await p.mouse.move(first.x, first.y);
      assert.equal(
        await sheet.evaluate((el) => el.style.cursor),
        'pointer',
        'Cierre fuera de su sitio'
      );
      await p.mouse.down();
    }
    for (let i = 1; i <= 18; i++) {
      const point = pin(i / 18);
      if (cdp) await gesture('touchMove', point);
      else await p.mouse.move(point.x, point.y);
    }
    if (cdp) await gesture('touchEnd');
    else await p.mouse.up();
    await select('#talla-tapa[aria-expanded=true]').waitFor();
    assert.equal(await start(), 'true');
    await sheet.press('Enter');
    await p.waitForTimeout(1050);
    assert.equal(await start(), 'false');
    // La bocallave queda por debajo de la bisagra. Comprobar la zona en
    // primer plano para que un radio fijo en píxeles no encubra un fallo.
    await press('#talla-frente');
    for (let i = 0; i < 4; i++) await sheet.press('+');
    await p.waitForTimeout(230);
    const rest = await sheet.screenshot();
    const keyhole = finger(1, cx, cy + 0.114 * r * 1.25 ** 4);
    if (cdp) await gesture('touchStart', keyhole);
    else {
      await p.mouse.move(keyhole.x, keyhole.y);
      assert.equal(await sheet.evaluate((el) => el.style.cursor), 'pointer');
      await p.mouse.down();
    }
    await p.waitForTimeout(260);
    assert.equal(await start(), 'false');
    assert.ok(
      !rest.equals(await sheet.screenshot()),
      'La lengüeta no se soltó al sujetarla'
    );
    if (cdp) {
      await gesture('touchCancel');
      await p.waitForTimeout(450);
      assert.equal(await start(), 'false');
      assert.ok(
        rest.equals(await sheet.screenshot()),
        'La lengüeta no volvió tras cancelar'
      );
      await gesture('touchStart', keyhole);
      await gesture('touchEnd');
      await cdp.detach();
    } else await p.mouse.up();
    await select('#talla-tapa[aria-expanded=true]').waitFor();
    await p.waitForTimeout(840);
    await sheet.press('Enter');
    await p.waitForTimeout(850);
    await press('.talla-origen');
    assert.equal(await start(), 'false');
  }
  async function checkF2(tapa) {
    // Comprobar el extremo real de la tapa en la cámara inicial. El
    // antiguo contacto circular se quedaba bastante por debajo.
    const { x, y, width: w, height: h } = await tapa.boundingBox();
    const at = async (dx, dy) =>
      p.mouse.click(x + (0.5 + dx) * w, y + (0.5 + dy) * h);
    const settled = async (value) =>
      p.waitForFunction(
        (end) =>
          JSON.parse(render_game_to_text()).relieve.cofres[0]?.apertura === end,
        value,
        { timeout: 7000 }
      );
    await settled(1);
    await at(0.04, -0.78);
    await settled(0);
    await at(0.61, 0.04);
    await settled(1);
    assert.equal(await tapa.getAttribute('aria-expanded'), 'true');
    const before = (await state()).cofres[0].screen;
    const cell = async (x, y) =>
      p.evaluate(
        ([x, y]) =>
          JSON.parse(render_game_to_text()).cells.find(
            (c) => c.x === x && c.y === y
          ).screen,
        [x, y]
      );
    const drop = async (a, b) => {
      await p.mouse.move(a.x, a.y);
      await p.mouse.down();
      await p.waitForTimeout(305);
      await p.mouse.move(b.x, b.y, { steps: 14 });
      await p.waitForTimeout(315);
      await p.mouse.up();
      await p.waitForTimeout(870);
    };
    const f2 = await cell(5, 1),
      d1 = await cell(3, 0);
    await drop(d1, f2);
    const small = (await state()).cofres[0];
    assert.ok(
      small.interactiva &&
        small.screen.x < before.x - 8 &&
        small.screen.y < before.y - 8,
      'La tapa debe quedar junto a la peana, lejos del árbol y del muro'
    );
    await drop(f2, d1);
    const back = (await state()).cofres[0];
    assert.equal(back.apertura, 1);
    assert.ok(
      Math.hypot(back.screen.x - before.x, back.screen.y - before.y) < 2,
      'La peana no consiguió salir o el cofre no recuperó su sitio'
    );
    console.log('F2 permite tocar la tapa alzada y volver a tomar la peana.');
  }
  async function habitual() {
    // La exposición de una figura no modifica la sala. El estudio y la
    // mesa reutilizan la carga aunque tengan contextos gráficos distintos.
    const empty = origin + '/velada/';
    const before = transfers;
    await p.goto(empty);
    await select('#tallas').waitFor();
    await p.waitForFunction(
      () =>
        window.render_game_to_text &&
        JSON.parse(render_game_to_text()).relieve?.mesa3d?.solidos > 0
    );
    await press('#tallas');
    await select('#pruebas-talla[open]').waitFor();
    assert.equal(transfers, before);
    const requested = p.waitForResponse(
      (r) => new URL(r.url()).pathname === '/velada/cofre-tallado.bin'
    );
    await press('[data-pieza=cofre]');
    const response = await requested;
    assert.equal(response.status(), 200);
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).relieve.cofre === 'B1'
    );
    assert.equal((await state()).detalle, 'Cofre');
    assert.equal(await select('#talla-modelo').count(), 0);
    await press('[data-pieza=dados]');
    await press('[data-pieza=cofre]');
    await press('#talla-tapa');
    assert.equal(
      await select('#talla-tapa').getAttribute('aria-expanded'),
      'true'
    );
    assert.equal(transfers, before + 1);
    console.log('En una sala vacía se carga B1 una vez al examinar el cofre.');
    let attempts = 0;
    const intercept = async (route) => {
      attempts++;
      if (attempts === 1)
        return route.fulfill({
          contentType: 'application/octet-stream',
          body: Buffer.alloc(10),
        });
      return route.continue();
    };
    const mesh = '**/cofre-tallado.bin*';
    await p.route(mesh, intercept);
    await p.goto(empty + '?escena=paso');
    await select('.tapa-de-mesa').waitFor();
    await press('.tapa-de-mesa');
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).relieve.cofres[0]?.apertura === 1
    );
    assert.equal(attempts, 1);
    assert.equal((await state()).cofre, undefined);
    await press('#tallas');
    await press('[data-pieza=cofre]');
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).relieve.cofre === 'B1'
    );
    await press('.talla-cerrar');
    assert.equal(attempts, 2);
    assert.equal((await state()).cofres[0].apertura, 1);
    await p.unroute(mesh, intercept);
    console.log(
      'El cofre de respaldo conserva la apertura y recupera B1 al entrar en Tallas.'
    );
  }
  async function delayedMesh() {
    // Dejar que la tapa anterior empiece a abrirse antes de entregar la
    // malla. La nueva aldaba añade un tramo inicial con la tapa quieta.
    let release;
    const wait = new Promise((resolve) => {
      release = resolve;
    });
    await p.route(
      '**/cofre-tallado.bin*',
      async (route) => {
        const response = await route.fetch();
        await wait;
        await route.fulfill({ response });
      },
      { times: 1 }
    );
    try {
      await p.goto(origin + '/velada/?escena=paso', {
        waitUntil: 'domcontentloaded',
      });
      await press('.tapa-de-mesa');
      await p.waitForFunction(
        () => JSON.parse(render_game_to_text()).relieve.cofres[0]?.apertura > 0
      );
      assert.equal((await state()).cofre, undefined);
    } finally {
      release();
    }
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).relieve.cofre === 'B1'
    );
    // Esperar al primer dibujo completo con la nueva malla.
    await p.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(resolve))
    );
    assert.equal((await state()).cofres[0].apertura, 1);
    console.log(
      'La malla recibida durante el gesto entra con la tapa en reposo.'
    );
  }
  async function retry(url) {
    const mesh = '**/cofre-tallado.bin*';
    await p.route(
      mesh,
      (r) =>
        r.fulfill({
          contentType: 'application/octet-stream',
          body: Buffer.alloc(10),
        }),
      { times: 1 }
    );
    await p.goto(url + '&modelo=tallado');
    await p.getByRole('button', { name: 'Reintentar', exact: true }).waitFor();
    assert.match(await select('#talla-nombre').textContent(), /Anterior/);
    await press('#talla-tapa');
    await press('#talla-modelo');
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).relieve.cofre === 'B1'
    );
    assert.equal(
      await select('#talla-tapa').getAttribute('aria-expanded'),
      'true'
    );
    console.log('Reintento tras una malla incompleta con la tapa abierta.');
  }
  try {
    p.setDefaultTimeout(15500);
    const url = origin + '/velada/?escena=paso&talla=cofre';
    await p.goto(
      url +
        (carved ? '&modelo=tallado' : '&modelo=blender') +
        (patina ? '&acabado=patina' : '')
    );
    await select('#talla-modelo').waitFor();
    await p.waitForFunction(
      (name) =>
        document.querySelector('#talla-nombre')?.textContent.includes(name),
      carved ? 'Talla B1' : patina ? 'Pátina' : 'Blender'
    );
    assert.ok((await state()).webgl);
    if (
      await p.evaluate(
        () =>
          matchMedia(
            '(hover: hover) and (pointer: fine) and (forced-colors: none)'
          ).matches
      )
    ) {
      const cursor = await select('#talla-modelo').evaluate(
        (el) => getComputedStyle(el).cursor
      );
      assert.match(cursor, /ffefc1/);
    }
    await shot('01-cerrado');
    if (carved) await handleChest();
    if (patina) {
      const sheet = select('#talla-superficie canvas');
      const first = await sheet.screenshot();
      await press('#talla-modelo');
      await shot('01-inicial');
      assert.ok(
        !first.equals(await sheet.screenshot()),
        'No ha cambiado el acabado'
      );
      await press('#talla-modelo');
    }
    await press('#talla-cenital');
    await shot('02-planta');
    await press('#talla-modelo');
    await shot('03-planta-original');
    assert.match(
      await select('#talla-nombre').textContent(),
      carved ? /Anterior/ : patina ? /Inicial/ : /Original/
    );
    await press('#talla-modelo');
    assert.match(
      await select('#talla-nombre').textContent(),
      carved ? /Talla B1/ : patina ? /Pátina/ : /Blender/
    );
    await press('.talla-origen');
    await p.waitForTimeout(710);
    await press('#talla-tapa');
    await shot('04-interior');
    await press('#talla-modelo');
    assert.equal(
      await select('#talla-tapa').getAttribute('aria-expanded'),
      'true'
    );
    await shot('05-interior-original');
    await press('#talla-modelo');
    await press('#talla-tapa');
    await press('#talla-frente');
    await shot('06-frente');
    if (!touch) {
      const sheet = select('#talla-superficie canvas');
      const bounds = await sheet.boundingBox();
      const x = bounds.x + bounds.width * 0.37,
        y = bounds.y + bounds.height * 0.4;
      const before = await sheet.screenshot();
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x + 100, y - 80, { steps: 10 });
      await p.mouse.up();
      await p.waitForTimeout(100);
      assert.ok(
        !before.equals(await sheet.screenshot()),
        'Giro de ratón sin efecto'
      );
    }
    if (process.argv.includes('--medir')) {
      for (let i = 0; i < 2; i++) {
        await press('.talla-origen');
        await measure();
        await press('#talla-modelo');
      }
    }
    await press('.talla-cerrar');
    await shot('07-mesa', true);
    const tapa = select('.tapa-de-mesa');
    await tapa.waitFor({ timeout: 6000 });
    await press('.tapa-de-mesa');
    await shot('08-mesa-abierta', true);
    assert.match(await tapa.getAttribute('aria-label'), /Cerrar cofre/);
    console.log('Tapa de mesa', await tapa.getAttribute('aria-label'));
    if (carved && !touch) await checkF2(tapa);
    assert.equal(transfers, 1);
    await p.goto(url + '&modelo=anterior');
    await select('#talla-tapa').waitFor();
    await p.waitForTimeout(500);
    assert.equal(await select('#talla-modelo').count(), 0);
    assert.equal(transfers, 1);
    if (carved) {
      await habitual();
      await delayedMesh();
      await retry(url);
    }
    assert.deepEqual(errors, []);
    console.log(
      'Prueba completa. El modelo anterior sigue disponible sin descarga.'
    );
  } catch (e) {
    await p.screenshot({ path: path.join(folder, 'error.png') });
    console.log(errors);
    throw e;
  } finally {
    await b.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
