// Con npm run velada. Cada ejecución reserva salas nuevas, sin usar enlaces privados.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const origin = process.env.VELADA_URL || 'http://127.0.0.1:43218';
const folder = 'output/playwright/patio-relieve';
const gpu = process.env.VELADA_GPU === '1';
const read = (page) => page.evaluate(() => JSON.parse(render_game_to_text()));
const errors = [];
const delay = (p, ms = 580) => p.waitForTimeout(ms);
const capture = (page, file, clip) =>
  page.screenshot({ path: path.join(folder, 'prueba-' + file + '.png'), clip });
async function open(
  browser,
  width = 1440,
  height = 870,
  url = origin + '/velada/',
  classic = false
) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: width < 600,
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(-240));
  });
  await page.goto(url);
  await page.waitForFunction(
    classic
      ? () =>
          window.render_game_to_text &&
          JSON.parse(render_game_to_text()).direccion?.actores?.length
      : () => {
          if (!window.render_game_to_text) return false;
          const state = JSON.parse(render_game_to_text());
          return (
            state.direccion?.actores?.length &&
            state.relieve?.mesa3d?.solidos > 0
          );
        },
    null,
    { timeout: 45000 }
  );
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await delay(page);
  return page;
}
const waitCells = (page, count) =>
  page.waitForFunction(
    (n) => JSON.parse(render_game_to_text()).cells.length === n,
    count
  );
async function invite(page) {
  const hash = new URLSearchParams(new URL(page.url()).hash.slice(1));
  const ticket = await (
    await fetch(origin + '/api/salas/' + hash.get('s'), {
      headers: { Authorization: 'Bearer ' + hash.get('k') },
    })
  ).json();
  return (
    origin +
    '/velada/Jugador.html#' +
    new URLSearchParams({ s: hash.get('s'), k: ticket.invitation })
  );
}
const orbit = async (page) => (await read(page)).relieve.orbita;
async function object(page, type, id) {
  const found = (await orbit(page)).objetos.find(
    (a) => a.tipo === type && (!id || a.id === id)
  );
  assert.ok(found, 'Falta en órbita ' + type);
  return found.screen;
}
async function control(page, id) {
  await page.locator('#camara-de-mesa [data-do="' + id + '"]').click();
  if (id === 'volver')
    await page.waitForFunction(
      () => !JSON.parse(render_game_to_text()).relieve.orbita
    );
  else
    await page.waitForFunction(
      () =>
        JSON.parse(render_game_to_text()).relieve.orbita?.encuadrando === false
    );
}
const move = (page, a, steps = 1) => page.mouse.move(a.x, a.y, { steps });
async function pick(page, type, id) {
  const p = await object(page, type, id);
  await page.mouse.click(p.x, p.y);
  await delay(page, 840);
}
async function cell(page, x, y) {
  const st = await read(page);
  return (st.relieve.orbita?.celdas || st.cells).find(
    (a) => a.x === x && a.y === y
  ).screen;
}
async function drop(page, id, x, y, tag) {
  const start = await read(page),
    actor = start.direccion.actores.find((a) => a.id === id);
  const r = start.relieve.orbita
    ? await object(page, 'peana', id)
    : await cell(page, actor.x, actor.y);
  await move(page, r);
  await page.mouse.down();
  await move(page, await cell(page, x, y), gpu ? 10 : 4);
  await page.waitForFunction(
    ([x, y]) => {
      const st = JSON.parse(render_game_to_text());
      return (
        st.relieve.mesa3d.losas.length === 1 &&
        st.relieve.mesa3d.losas[0].altura > 0.06 &&
        st.direccion.destinos.some((a) => a.x === x && a.y === y)
      );
    },
    [x, y]
  );
  const raised = await read(page);
  const tile = raised.relieve.mesa3d.losas[0];
  assert.deepEqual(
    [tile.col, tile.fila],
    [x, y],
    'La losa levantada debe ser el destino'
  );
  await capture(page, tag);
  await page.mouse.up();
  await page.waitForFunction(
    ([id, x, y]) => {
      const st = JSON.parse(render_game_to_text());
      return (
        !st.relieve.mesa3d.losas.length &&
        st.direccion.actores.some((a) => a.id === id && a.x === x && a.y === y)
      );
    },
    [id, x, y]
  );
  await delay(page, 350);
}
async function checkPortrait(page) {
  const p = await cell(page, 3, 1);
  await move(page, p);
  await page.mouse.wheel(0, -920);
  await delay(page, 900);
  const a = await cell(page, 3, 1);
  const clip = {
    x: Math.round(a.x) - 170,
    y: Math.round(a.y) - 158,
    width: 348,
    height: 320,
  };
  await move(page, { x: a.x - 316, y: a.y - 128 });
  await delay(page);
  const left = await capture(page, 'reposo-izquierda', clip);
  await move(page, { x: a.x + 316, y: a.y + 128 }, 6);
  await delay(page);
  const right = await capture(page, 'reposo-derecha', clip);
  assert.ok(left.equals(right), 'El retrato en reposo responde al ratón');
  await page.locator('#board').press('0');
  await delay(page);
}
// Leer la capa de color de cada fotograma WEBGL antes de que el
// navegador la descarte. Una captura periódica puede perder un destello.
async function watchCard(page, id) {
  await page.waitForFunction(() => !document.querySelector('[data-seating]'));
  const item = page.locator('[data-gear="' + id + '"]').first();
  const b = await item.boundingBox();
  assert.ok(b && b.width > 20, 'Falta la tablilla ' + id);
  const x = b.x + 0.38 * b.width,
    y = b.y + 0.48 * b.height;
  await page.mouse.move(x, y);
  await page.evaluate(
    ({ x, y }) => {
      const target = document.getElementById('mesa-en-volumen');
      const proto = WebGL2RenderingContext.prototype,
        methods = ['drawArrays', 'drawElements'],
        original = methods.map((k) => proto[k]);
      const dest = document.createElement('canvas'),
        s = 36;
      dest.width = dest.height = s;
      const g = dest.getContext('2d', { willReadFrequently: true });
      const samples = [];
      let queued = false;
      for (const [i, k] of methods.entries())
        proto[k] = function (...args) {
          original[i].apply(this, args);
          if (this.canvas !== target || queued) return;
          queued = true;
          queueMicrotask(() => {
            const k = target.width / target.getBoundingClientRect().width;
            g.drawImage(
              target,
              (x - 13) * k,
              (y - 25) * k,
              s * k,
              s * k,
              0,
              0,
              s,
              s
            );
            const pix = g.getImageData(0, 0, s, s).data;
            let light = 0;
            for (let i = 0; i < pix.length; i += 4)
              light += 0.62 * pix[i] + 0.38 * pix[i + 1];
            samples.push(Math.round(light / s / s));
            queued = false;
          });
        };
      window.cardFrames = () => samples.length;
      window.readCard = () => {
        for (const [i, k] of methods.entries()) proto[k] = original[i];
        delete window.cardFrames;
        return samples;
      };
    },
    { x, y }
  );
  await page.mouse.down();
  await page.waitForTimeout(62);
  await page.mouse.move(x + 8, y - 6);
  if (!gpu)
    await page.waitForFunction(() => window.cardFrames() > 0, null, {
      timeout: 16000,
    });
  await page.waitForTimeout(335);
  await page.mouse.move(x + 14, y - 7, { steps: 6 });
  await page.waitForTimeout(190);
  if (!gpu)
    await page.waitForFunction(() => window.cardFrames() >= 3, null, {
      timeout: 16000,
    });
  const levels = await page.evaluate(() => window.readCard());
  await page.mouse.up();
  await page.waitForTimeout(700);
  console.log(id, levels.length, Math.min(...levels), Math.max(...levels));
  assert.ok(levels.length >= 3, 'Faltan fotogramas de la tablilla ' + id);
  assert.ok(
    Math.min(...levels) > Math.max(...levels) * 0.48,
    'La ilustración desaparece al coger ' + id
  );
}
async function cameraAndDrawer(page) {
  await checkPortrait(page);
  for (const id of ['greatsword', 'axe', 'potion']) {
    if (id === 'potion') {
      await page.locator('#mat-lip').press('Enter');
      await delay(page, 900);
    }
    await watchCard(page, id);
  }
  await page.locator('#mat-lip').press('Enter');
  await delay(page, 910);
  assert.equal(
    await page.locator('#mat-lip').getAttribute('aria-expanded'),
    'false'
  );
  const old = await read(page);
  const duende = old.direccion.actores[1].id;
  await page.keyboard.press('o');
  await page.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.orbita?.encuadrando === false
  );
  await control(page, 'norte');
  await control(page, 'tablero');
  assert.ok((await orbit(page)).solidos > 24);
  for (const [angle, x, y] of [
    [0, 4, 2],
    [90, 3, 2],
    [180, 4, 1],
    [270, 3, 2],
    [360, 4, 2],
  ]) {
    if (angle) {
      await control(page, 'mas');
      await control(page, 'mas');
    }
    assert.equal((await orbit(page)).giro, angle % 360);
    await drop(page, duende, x, y, 'giro-' + angle);
  }
  await control(page, 'menos');
  await pick(page, 'peana', duende);
  await page.waitForFunction(() =>
    JSON.parse(render_game_to_text()).relieve.orbita.objetos.some(
      (a) => a.tipo === 'dadoCriatura'
    )
  );
  assert.equal((await read(page)).direccion.carril.actor, duende);
  const tray = await object(page, 'carril', duende);
  const die = await object(page, 'dadoCriatura');
  assert.ok(
    Math.hypot(tray.x - die.x, tray.y - die.y) < tray.k,
    'Dado fuera de la bandeja del Duende'
  );
  await capture(page, 'bandeja-duende');
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => !JSON.parse(render_game_to_text()).direccion.carril
  );
  assert.ok(await orbit(page), 'Cerrar la bandeja debe conservar la cámara');
  await control(page, 'norte');
  await control(page, 'grupo');
  await pick(page, 'tirador');
  await page.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.mesa3d.aperturaEquipo > 0.998
  );
  assert.equal(
    await page.locator('#mat-lip').getAttribute('aria-expanded'),
    'true'
  );
  await capture(page, 'equipo-girado');
  await pick(page, 'tirador');
  await page.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.mesa3d.aperturaEquipo < 0.002
  );
  assert.equal(
    await page.locator('#mat-lip').getAttribute('aria-expanded'),
    'false'
  );
  await pick(page, 'cajon', 'critico');
  await page.waitForFunction(() => {
    const s = JSON.parse(render_game_to_text());
    return (
      !s.relieve.mesa3d.deslizandoDados && s.bancoDados.familia === 'critico'
    );
  });
  assert.equal((await read(page)).bancoDados.familia, 'critico');
  await move(page, await object(page, 'd20'));
  await page.mouse.down();
  await move(page, await cell(page, 2, 1), 10);
  await delay(page, 155);
  await page.mouse.up();
  await page.waitForFunction(() =>
    JSON.parse(render_game_to_text()).piezasDirigidas.dados.some(
      (d) => d.caras === 20
    )
  );
  await delay(page, 1300);
  await pick(page, 'mapa');
  assert.ok(await page.locator('#regla-pliego[data-tallado]').isVisible());
  await page.keyboard.press('Escape');
  await delay(page, 320);
  assert.ok(await page.locator('#regla-pliego').isHidden());
  assert.ok(await orbit(page));
  await page.keyboard.press('Escape');
  await delay(page);
  const st = await read(page);
  assert.equal(st.relieve.orbita, null);
  assert.equal(st.direccion.camara.aumento, old.direccion.camara.aumento);
  assert.ok(st.relieve.mesa3d.solidos > 24);
  console.log(
    'Reposo, tarjetas, giros, elevación, cajones, d20 y retorno correctos'
  );
}
async function rulers(browser, page) {
  const guest = await open(browser, 1170, 770, await invite(page));
  assert.equal((await read(guest)).direccion.rol, 'player');
  assert.equal(await guest.locator('#regla-abrir').isVisible(), false);
  await guest.keyboard.press('o');
  await guest.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.orbita?.encuadrando === false
  );
  assert.ok(
    !(await orbit(guest)).objetos.some(
      (o) => o.tipo === 'libro' || o.tipo === 'cinta'
    )
  );
  await guest.keyboard.press('l');
  assert.equal((await read(guest)).direccion.mostrandoCuaderno, false);
  await control(guest, 'volver');
  await page.keyboard.press('m');
  await delay(page);
  const panel = page.locator('#regla-pliego'),
    columns = page.locator('#regla-cols');
  assert.ok(await panel.isVisible());
  for (const cancel of [true, false]) {
    const r = await page.locator('#canto-cols').boundingBox();
    const x = r.x + r.width * 0.5,
      y = r.y + r.height * 0.5;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - (cancel ? 81 : 46), y, { steps: 6 });
    await delay(page, 430);
    assert.ok(Number(await columns.inputValue()) > 6);
    for (const p of [page, guest])
      assert.equal((await read(p)).cells.length, 24);
    if (cancel) await page.keyboard.press('Escape');
    await page.mouse.up();
    await delay(page, 650);
    assert.equal(Number(await columns.inputValue()), cancel ? 6 : 8);
    await waitCells(guest, cancel ? 24 : 32);
    assert.ok(await panel.isVisible());
  }
  await columns.focus();
  await page.keyboard.press('ArrowRight');
  await waitCells(guest, 36);
  await delay(page, 260);
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    'regla-cols'
  );
  await page.keyboard.press('End');
  await waitCells(guest, 104);
  await page.locator('#regla-rows').press('End');
  await waitCells(guest, 676);
  await page.locator('#regla-bosque').click();
  await delay(page, 1650);
  if (
    gpu &&
    (await page.evaluate(
      () =>
        navigator.deviceMemory > 4 && !matchMedia('(pointer:coarse)').matches
    ))
  )
    await page.waitForFunction(
      () =>
        JSON.parse(render_game_to_text()).relieve.mesa3d?.ilustracion?.[0] ===
        5376,
      null,
      { timeout: 20000 }
    );
  await capture(page, 'carta');
  await page.keyboard.press('Escape');
  await delay(page);
  assert.ok(await panel.isHidden());
  assert.equal((await read(page)).cells.length, 676);
  const id = (await read(page)).direccion.actores[1].id;
  await drop(page, id, 25, 16, 'bosque-26');
  await guest.waitForFunction(
    (id) =>
      JSON.parse(render_game_to_text()).direccion.actores.some(
        (a) => a.id === id && a.x === 25 && a.y === 16
      ),
    id
  );
  assert.equal(await orbit(guest), null);
  await capture(guest, 'vista-invitado');
  await guest.close();
  await page.locator('#orbitar').click();
  await delay(page);
  await control(page, 'tablero');
  await drop(page, id, 7, 11, 'bosque-26-girado');
  console.log(
    'Mapa, cierre, cancelación, dos puestos y bosque de 26 × 26 correctos'
  );
}
async function book(page) {
  await page.keyboard.press('o');
  await page.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.orbita?.encuadrando === false
  );
  await object(page, 'libro');
  assert.equal(
    (await orbit(page)).objetos.filter((a) => a.tipo === 'cinta').length,
    4
  );
  await pick(page, 'cinta', 'escena');
  await page.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).direccion.cuaderno?.hoja === 'escena'
  );
  assert.ok(await page.locator('#md-gold').isVisible());
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => !JSON.parse(render_game_to_text()).direccion.mostrandoCuaderno
  );
  for (let i = 0; i < 3; i++) await control(page, 'mas');
  await page.keyboard.press('l');
  await page.locator('#md-tab-bestiario').click();
  const entry = page.locator('[data-md-source]').first();
  // Al pasar la hoja el botón ya tiene caja pero aún está bajo el papel
  // anterior. Esperar al contacto real y al final del giro de la página.
  await page.waitForFunction(() => {
    const book = JSON.parse(render_game_to_text()).direccion.cuaderno;
    return book.hoja === 'bestiario' && !book.hojeando;
  });
  await entry.hover();
  await page.mouse.down();
  await move(page, await cell(page, 5, 0), gpu ? 10 : 4);
  await page.waitForFunction(() =>
    JSON.parse(render_game_to_text()).relieve.mesa3d.losas.some(
      (t) => t.col === 5 && t.fila === 0 && t.altura > 0.06
    )
  );
  await capture(page, 'pieza-del-libro');
  await page.mouse.up();
  await page.waitForFunction(() =>
    JSON.parse(render_game_to_text()).direccion.actores.some(
      (a) => a.x === 5 && a.y === 0
    )
  );
  console.log(
    'Cuaderno del máster, cintas y extracción sobre el tablero girado correctos'
  );
}
async function narrow(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
    await delay(page);
    await page.locator('#regla-abrir').tap();
    await delay(page);
    const panel = page.locator('#regla-pliego[data-tallado]');
    assert.ok(await panel.isVisible());
    await page.locator('#regla-bosque').tap();
    await delay(page, 900);
    await page.locator('#regla-cerrar').tap();
    await delay(page, 210);
    await page.locator('#orbitar').tap();
    await delay(page);
    await control(page, 'tablero');
    const b = await object(page, 'mapa');
    await page.touchscreen.tap(b.x, b.y);
    await delay(page);
    const box = await panel.boundingBox();
    assert.ok(
      box && box.x >= 0 && box.x + box.width <= width,
      'El pliego sale del visor'
    );
    await capture(page, 'tactil-' + width);
    await page.locator('#regla-cerrar').tap();
    await delay(page, 200);
    await control(page, 'ficha');
    const pull = await object(page, 'tirador');
    await page.touchscreen.tap(pull.x, pull.y);
    await delay(page, 700);
    assert.equal(
      await page.locator('#mat-lip').getAttribute('aria-expanded'),
      width === 320 ? 'true' : 'false'
    );
    await control(page, 'volver');
  }
  console.log('Contacto táctil y lectura en 320 y 390 píxeles correctos');
}
(async () => {
  const browser = await chromium.launch(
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
    await fs.mkdir(folder, { recursive: true });
    for (const run of [cameraAndDrawer, rulers, narrow, book]) {
      const page = await open(
        browser,
        run === narrow ? 320 : 1440,
        run === narrow ? 568 : 870
      );
      try {
        if (run === rulers) await run(browser, page);
        else await run(page);
      } catch (err) {
        await capture(page, 'fallo-' + run.name).catch(() => {});
        throw err;
      } finally {
        await page.close();
      }
    }
    const classic = await open(
      browser,
      1200,
      820,
      origin + '/velada/?vista=clasica',
      true
    );
    assert.ok(!(await read(classic)).relieve.mesa3d);
    await capture(classic, 'clasica');
    assert.deepEqual(errors, []);
    console.log('Vista clásica disponible. Sin errores de consola.');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
