// Comparativa en la propia mesa. Cada prueba abre una sala de ensayo.
// Usar VELADA_URL para elegir el servidor. No guardar el fragmento de acceso.
const { chromium, firefox } = require(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
);
const assert = require('node:assert/strict');
const path = require('node:path');
const origin = process.env.VELADA_URL || 'http://127.0.0.1:43218';
const base = origin + '/velada/';
const firefoxTest = process.argv.includes('--firefox');
const errors = [];
const photo = (p, name) =>
  p.screenshot({
    path: path.join('output/playwright/velada-tablero', name + '.png'),
  });
const read = (p) => p.evaluate(() => JSON.parse(render_game_to_text()));
const malla = (p, opcion) =>
  p.waitForFunction(
    (target) => {
      if (!window.render_game_to_text) return false;
      const r = JSON.parse(render_game_to_text()).relieve;
      return (
        r?.mesa3d?.solidos > 0 &&
        r.losas?.opcion === target &&
        (target === 'A'
          ? r.losas.malla === 'original'
          : ['cerca', 'lejos'].includes(r.losas.malla))
      );
    },
    opcion,
    { timeout: 35000 }
  );
const focus = (p) =>
  p.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.orbita?.encuadrando === false
  );
async function open(
  b,
  url,
  opcion = 'D',
  width = 1440,
  height = 870,
  touch = false,
  beforeLoad
) {
  const p = await b.newPage({ viewport: { width, height }, hasTouch: touch });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(-135));
  });
  await beforeLoad?.(p);
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await malla(p, opcion);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(380);
  return p;
}
async function close(p) {
  assert.equal(
    await p.evaluate(() =>
      document.querySelector('#mesa-en-volumen').getContext('webgl2').getError()
    ),
    0
  );
  await p.close();
}
async function cell(p, x, y) {
  const s = await read(p);
  return (s.relieve.orbita?.celdas || s.cells).find(
    (c) => c.x === x && c.y === y
  ).screen;
}
async function contact(p, id, minimum = 0) {
  const r = await p.locator('#' + id).boundingBox();
  assert.ok(r && r.height >= minimum - 0.1, id + ' sin contacto suficiente');
  const x = r.x + r.width * 0.5,
    y = r.y + r.height * 0.5;
  assert.ok(
    await p.evaluate(
      ([x, y, id]) =>
        document.getElementById(id).contains(document.elementFromPoint(x, y)),
      [x, y, id]
    ),
    'Otro objeto tapa ' + id
  );
  return { x, y };
}
async function comparison(b, query, current, previous) {
  const p = await open(b, base + query, current);
  const a = await read(p);
  const before = await p.screenshot();
  await p.keyboard.press('b');
  await malla(p, previous);
  const c = await read(p);
  const after = await p.screenshot();
  assert.equal(a.direccion.revision, c.direccion.revision);
  assert.deepEqual(
    a.cells,
    c.cells,
    'Cambió la cuadrícula al alternar la talla'
  );
  // Un cambio de leyenda en la cabecera no basta. Contar píxeles
  // distintos por debajo de ella en la captura real de WebGL.
  const pixels = await p.evaluate(
    async (pair) => {
      const images = await Promise.all(
        pair.map(async (data) => {
          const img = new Image();
          img.src = 'data:image/png;base64,' + data;
          await img.decode();
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          return ctx.getImageData(0, 55, img.width, img.height - 55).data;
        })
      );
      const [a, b] = images;
      let n = 0;
      for (let i = 0; i < a.length; i += 4)
        if (
          Math.abs(a[i] - b[i]) +
            Math.abs(a[i + 1] - b[i + 1]) +
            Math.abs(a[i + 2] - b[i + 2]) >
          42
        )
          n++;
      return n;
    },
    [before, after].map((img) => img.toString('base64'))
  );
  assert.ok(pixels > 2400, current + ' sin diferencia visible en la mesa');
  await p.locator('#muestra-pizarra').click();
  await malla(p, current);
  assert.deepEqual((await read(p)).cells, a.cells);
  console.log(
    previous + ' / ' + current,
    pixels,
    'píxeles distintos, mismas casillas y revisión'
  );
  await close(p);
}
async function guests(b, p) {
  const h = new URLSearchParams(new URL(p.url()).hash.slice(1));
  const sala = h.get('s');
  const r = await fetch(origin + '/api/salas/' + sala, {
    headers: { Authorization: 'Bearer ' + h.get('k') },
  });
  assert.ok(r.ok);
  const { invitation } = await r.json();
  assert.ok(invitation);
  const q = await open(
    b,
    base + 'Jugador.html#' + new URLSearchParams({ s: sala, k: invitation }),
    'D',
    1170,
    770,
    true
  );
  for (const id of [
    'regla-abrir',
    'canto-ping',
    'marks-open',
    'muestra-pizarra',
  ])
    assert.equal(
      await q.locator('#' + id).isVisible(),
      false,
      id + ' al descubierto en el puesto'
    );
  await contact(q, 'canto-measure', 42);
  await q.locator('#canto-measure').tap();
  await q.locator('#canto-measure[aria-pressed=true]').waitFor();
  await q.keyboard.press('Escape');
  await photo(q, 'puesto');
  console.log(
    'El puesto invitado conserva el carrete y carece de controles de edición'
  );
  return q;
}
async function madera(b) {
  let soltar,
    solicitada = false;
  const espera = new Promise((ok) => {
    soltar = ok;
  });
  let p, antes;
  try {
    p = await open(b, base, 'D', 1440, 870, false, async (p) => {
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await p.route('**/velada/texturas/moldura.webp*', async (route) => {
        solicitada = true;
        await espera;
        await route.continue();
      });
    });
    assert.ok(solicitada, 'Falta la veta de los largueros');
    antes = await read(p);
    for (const id of [
      'regla-abrir',
      'canto-measure',
      'marks-open',
      'canto-ping',
    ])
      await contact(p, id);
  } finally {
    soltar();
  }
  const marco = antes.relieve.mesa3d;
  await p.waitForFunction(
    (n) => JSON.parse(render_game_to_text()).relieve.mesa3d.texturas > n,
    marco.texturas
  );
  const despues = await read(p);
  assert.deepEqual(antes.cells, despues.cells);
  for (const key of ['solidos', 'triangulos', 'mallas'])
    assert.equal(
      despues.relieve.mesa3d[key],
      marco[key],
      'La carga de la madera ha movido el marco'
    );
  console.log(
    'Las curvas y las cajas conservan el asiento mientras se descarga la veta'
  );
  await close(p);
}
async function lift(p) {
  const a = await cell(p, 1, 2),
    b = await cell(p, 2, 2);
  await p.mouse.move(a.x, a.y);
  await p.mouse.down();
  await p.mouse.move(b.x, b.y, { steps: 10 });
  await p.waitForFunction(() =>
    JSON.parse(render_game_to_text()).relieve.mesa3d.losas.some(
      (l) => l.col === 2 && l.fila === 2 && l.altura > 0.06
    )
  );
  await photo(p, 'loseta');
  await p.mouse.up();
  await p.waitForFunction(
    () => !JSON.parse(render_game_to_text()).relieve.mesa3d.losas.length
  );
  console.log('Alzado y retorno de la loseta C3');
}
async function turnWheel(p, id, dx, dy) {
  const pos = await contact(p, 'canto-' + id, 44);
  const title = await p.locator('#canto-' + id).getAttribute('title');
  if (dx) assert.ok(title.includes(dx > 0 ? 'derecha' : 'izquierda'), title);
  if (dy) assert.ok(title.includes(dy > 0 ? 'abajo' : 'arriba'), title);
  const selector = '#regla-' + id;
  const before = await p.locator(selector).inputValue();
  await p.mouse.move(pos.x, pos.y);
  await p.mouse.down();
  await p.mouse.move(pos.x + 25 * dx, pos.y + 25 * dy, { steps: 5 });
  await p.waitForFunction(
    ([selector, n]) =>
      Number(document.querySelector(selector).value) > Number(n),
    [selector, before]
  );
  await p.keyboard.press('Escape');
  await p.mouse.up();
  assert.equal(await p.locator(selector).inputValue(), before);
}
async function rotate(p) {
  await p.keyboard.press('o');
  await focus(p);
  const ctl = async (id) => {
    await p.locator('#camara-de-mesa [data-do="' + id + '"]').click();
    await p.waitForTimeout(100);
    await focus(p);
  };
  await ctl('tablero');
  await ctl('norte');
  for (let i = 0; i < 8; i++) {
    if (i) await ctl('mas');
    const o = (await read(p)).relieve.orbita;
    assert.equal(o.giro, i * 45);
    for (const id of ['canto-measure', 'canto-ping', 'marks-open'])
      await contact(p, id);
    const map = o.objetos.find((a) => a.tipo === 'mapa')?.screen;
    const { width, height } = p.viewportSize();
    assert.ok(
      map && map.x > 0 && map.y > 0 && map.x < width && map.y < height,
      'Brújula fuera de plano'
    );
    if (i === 4 || i === 7) {
      await photo(p, 'orbita');
      await p.mouse.click(map.x, map.y);
      await p.locator('#regla-pliego').waitFor();
      await p.waitForTimeout(490);
      if (i === 4) {
        await turnWheel(p, 'cols', 1, 0);
        await turnWheel(p, 'rows', 0, -1);
      } else {
        await turnWheel(p, 'cols', -1, 1);
        await turnWheel(p, 'rows', 1, 1);
      }
      await p.locator('#regla-cerrar').click();
      await p.locator('#regla-pliego').waitFor({ state: 'hidden' });
      await focus(p);
    }
  }
  await p.locator('#camara-de-mesa [data-do=volver]').click();
  await p.waitForFunction(
    () => !JSON.parse(render_game_to_text()).relieve.orbita
  );
  console.log('Una vuelta completa y apertura de Cartografía en perspectiva');
}
async function drawRiver(p) {
  // Gesto directo con la muestra de Zonas, sin usar el protocolo del juego.
  const sample = await p.locator('#marks-open').boundingBox();
  await p.mouse.move(
    sample.x + sample.width * 0.2,
    sample.y + sample.height * 0.5
  );
  await p.mouse.down();
  for (const [i, j] of [
    [1, 0],
    [2, 0],
    [2, 1],
  ]) {
    const { x, y } = await cell(p, i, j);
    await p.mouse.move(x, y, { steps: 9 });
    // La primera parada fija el inicio. Cruzar una casilla de paso
    // antes de la pausa sólo desplaza la muestra.
    if (i === 1)
      await p.waitForFunction(() =>
        document
          .querySelector('#playtest-marks')
          .textContent.includes('Desliza para ampliar el trazo')
      );
  }
  await p.mouse.up();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).relieve.mesa3d.terrenos.rio === 3
  );
  const close = p
    .locator('#playtest-marks')
    .getByRole('button', { name: 'Cerrar zonas' });
  if (await close.isVisible()) await close.click();
}
async function resize(p, guest) {
  await drawRiver(p);
  const onGuest = async (count) => {
    await guest.waitForFunction((n) => {
      const s = JSON.parse(render_game_to_text());
      return s.cells.length === n && s.relieve.mesa3d.terrenos.rio === 3;
    }, count);
    assert.ok(
      !(await read(guest)).relieve.losas.prueba,
      'El invitado ve la medida del máster antes de tiempo'
    );
  };
  await onGuest(24);
  await p.locator('#regla-abrir').click();
  await p.locator('#regla-pliego').waitFor();
  await p.waitForTimeout(500);
  const wheel = await contact(p, 'canto-cols', 44);
  await contact(p, 'canto-rows', 44);
  const drag = async () => {
    await p.mouse.move(wheel.x, wheel.y);
    await p.mouse.down();
    await p.mouse.move(wheel.x - 46, wheel.y, { steps: 8 });
    await p.waitForFunction(
      () => Number(document.getElementById('regla-cols').value) > 6
    );
    await p.waitForFunction(() => {
      const { losas } = JSON.parse(render_game_to_text()).relieve;
      return (
        losas.malla === 'cerca' &&
        losas.prueba?.[0] ===
          Number(document.getElementById('regla-cols').value) &&
        losas.prueba[1] === 4
      );
    });
    const s = await read(p);
    assert.equal(s.relieve.mesa3d.terrenos.rio, 3, 'Se pierde el río al medir');
    assert.equal(s.cells.length, 24, 'El arrastre publicó la vista previa');
  };
  await drag();
  await onGuest(24);
  await photo(guest, 'invitado');
  await photo(p, 'ensayo');
  await p.keyboard.press('Escape');
  await p.mouse.up();
  await p.waitForFunction(
    () => !JSON.parse(render_game_to_text()).relieve.losas.prueba
  );
  assert.equal(await p.locator('#regla-cols').inputValue(), '6');
  assert.equal((await read(p)).relieve.mesa3d.terrenos.rio, 3);
  await p.mouse.move(wheel.x, wheel.y);
  await p.mouse.down();
  await p.mouse.move(wheel.x + 300, wheel.y, { steps: 6 });
  await p.waitForFunction(() => {
    const r = JSON.parse(render_game_to_text()).relieve;
    return r.losas.prueba?.[0] === 2 && r.mesa3d.terrenos.rio === 1;
  });
  await p.keyboard.press('Escape');
  await p.mouse.up();
  await p.waitForFunction(() => {
    const r = JSON.parse(render_game_to_text()).relieve;
    return !r.losas.prueba && r.mesa3d.terrenos.rio === 3;
  });
  await onGuest(24);
  await drag();
  const count = Number(await p.locator('#regla-cols').inputValue());
  await p.mouse.up();
  await p.waitForFunction(
    (n) => JSON.parse(render_game_to_text()).cells.length === n,
    count * 4
  );
  await onGuest(count * 4);
  await photo(guest, 'invitado-confirmado');
  await close(guest);
  console.log(
    'El invitado conserva las 24 casillas al cancelar y recibe el cambio al soltar'
  );
  for (const id of ['cols', 'rows']) {
    const slider = p.locator('#canto-' + id);
    await slider.press('End');
    await p.waitForFunction(
      (k) =>
        Number(document.getElementById('regla-' + k).value) === 26 &&
        !document.querySelector('#regla-utiles').disabled,
      id
    );
  }
  await p.waitForFunction(() => {
    const s = JSON.parse(render_game_to_text());
    return s.cells.length === 676 && s.relieve.losas.malla === 'lejos';
  });
  await p.waitForTimeout(480);
  await photo(p, 'maximo');
  await contact(p, 'marks-open', 42);
  await p.locator('#marks-open').click();
  await p.locator('#regla-pliego').waitFor({ state: 'hidden' });
  await p
    .locator('#playtest-marks')
    .getByRole('button', { name: 'Cerrar zonas' })
    .click();
  await p.locator('#regla-abrir').click();
  await p.locator('#regla-bosque').click();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).relieve.losas.malla === 'original'
  );
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).relieve.mesa3d.ilustracion
  );
  await photo(p, 'plano');
  console.log(
    'Previsión, cancelación, cambio a 26 × 26, Zonas y mapa ilustrado'
  );
}
async function cancelTouch(p, device, id) {
  const axis = p.locator('#canto-' + id);
  const { x, y } = await contact(p, 'canto-' + id, 44);
  const horizontal =
    (await axis.getAttribute('aria-orientation')) === 'horizontal';
  const event = (type, delta) =>
    device.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        delta === undefined
          ? []
          : [
              {
                x: x - (horizontal ? delta : 0),
                y: y + (horizontal ? 0 : delta),
                id: 5,
              },
            ],
    });
  const control = p.locator('#regla-' + id);
  const original = await control.inputValue();
  const length = (await read(p)).cells.length;
  await event('touchStart', 0);
  for (const delta of [6, 12, 18, 24]) await event('touchMove', delta);
  await p.waitForFunction(
    () => !!JSON.parse(render_game_to_text()).relieve.losas?.prueba
  );
  assert.ok(Number(await control.inputValue()) > Number(original));
  await event('touchCancel');
  await p.waitForFunction(
    () => !JSON.parse(render_game_to_text()).relieve.losas?.prueba
  );
  assert.equal(await control.inputValue(), original);
  assert.equal((await read(p)).cells.length, length);
}
async function mobile(b) {
  const p = await open(b, base + '?escena=paso', 'D', 390, 844, true);
  const device = firefoxTest ? null : await p.context().newCDPSession(p);
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [568, 320],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(630);
    const chest = (await read(p)).relieve.cofres[0];
    assert.ok(
      chest.interactiva && chest.screen.k >= 32,
      'El marco arrincona el cofre en ' + width
    );
    for (const id of [
      'regla-abrir',
      'canto-measure',
      'canto-ping',
      'marks-open',
    ])
      await contact(p, id, 42);
    await p.locator('#canto-measure').tap();
    await p.locator('#canto-measure[aria-pressed=true]').waitFor();
    await photo(p, 'tacto-' + width);
    await p.locator('#canto-measure').tap();
    await p.locator('#regla-abrir').tap();
    await p.locator('#regla-pliego').waitFor();
    await p.waitForTimeout(510);
    for (const id of ['cols', 'rows']) {
      if (device) await cancelTouch(p, device, id);
      else await contact(p, 'canto-' + id, 44);
    }
    await p.locator('#regla-cerrar').tap();
    await p.waitForTimeout(420);
  }
  await close(p);
  console.log(
    'Contacto real de la mesa en dos teléfonos emulados en ambas orientaciones'
  );
}
(async () => {
  const b = firefoxTest
    ? await firefox.launch()
    : await chromium.launch(
        process.env.VELADA_GPU === '1'
          ? { channel: 'msedge', args: ['--use-angle=d3d11'] }
          : { args: ['--enable-unsafe-swiftshader'] }
      );
  try {
    await madera(b);
    await comparison(b, '?losas=talladas', 'B', 'A');
    await comparison(b, '?marco=tallado', 'C', 'B');
    await comparison(b, '?mandos=tallados', 'D', 'C');
    const p = await open(b, base);
    assert.equal(await p.locator('#muestra-pizarra').count(), 0);
    await lift(p);
    await rotate(p);
    const guest = await guests(b, p);
    await resize(p, guest);
    await close(p);
    await mobile(b);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(String(err.stack || err).replace(/#s=[^\s]+/g, '…'));
  process.exitCode = 1;
});
