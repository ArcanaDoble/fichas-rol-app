// Con servidor-sala.cjs en bucle local. Las salas y los datos de campaña quedan aparte.
const { chromium, firefox } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');

const base = 'http://127.0.0.1:' + (process.env.PUERTO_REPARTO || 43244);
const url = base + '/reparto?guia=1';
const gecko = process.argv.includes('--firefox');
const canal = gecko
  ? 'firefox'
  : process.argv.includes('--chrome')
    ? 'chrome'
    : process.env.VELADA_GPU === '1'
      ? 'msedge'
      : 'chromium';
const carpeta = path.resolve(__dirname, '../../../output/velada-estudio/forja/pruebas', canal);
const errores = [];
const avisos = new Set();
const cura = 'Poción de curación';
const medio = async (l) => {
  const r = await l.first().boundingBox();
  assert.ok(r, 'El punto de agarre debe estar visible.');
  return { x: r.x + r.width * 0.5, y: r.y + r.height * 0.5 };
};
const leer = (frame) => frame.evaluate(() => JSON.parse(render_game_to_text()));
const lista = (frame) =>
  frame.waitForFunction(
    () => window.render_game_to_text && JSON.parse(render_game_to_text()).hero?.screen,
    null,
    { timeout: 35000 }
  );
const estable = async (page) => {
  await page.waitForFunction(
    () =>
      window.render_game_to_text &&
      JSON.parse(render_game_to_text()).ready &&
      !JSON.parse(render_game_to_text()).guardando,
    null,
    { timeout: 26000 }
  );
  await page.evaluate(() => window.advanceTime(760));
  return leer(page);
};
function vigilar(page) {
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
    else if (
      gecko &&
      m.type() === 'warning' &&
      m.text().includes('WebGL warning: drawArraysInstanced: Depth texture comparison requests') &&
      m.text().includes('behavior is implementation-defined')
    ) {
      // Firefox informa también en la partida de control de que un controlador
      // puede sustituir LINEAR por NEAREST. Mantener el aviso en el informe.
      avisos.add('Firefox puede usar NEAREST para las sombras según la GPU.');
    } else if (/WebGL warning|shader error|INVALID_OPERATION/i.test(m.text()))
      errores.push(m.text());
  });
  page.on('request', (req) => {
    const r = new URL(req.url());
    if (/^https?:$/.test(r.protocol) && r.origin !== base)
      errores.push('Petición fuera del servidor local');
  });
  page.on('response', (res) => {
    if (res.status() >= 400)
      errores.push('HTTP ' + res.status() + ' en ' + new URL(res.url()).pathname.split('/')[1]);
  });
}
async function sesion(browser, tactil) {
  const ventana = tactil ? { width: 390, height: 844 } : { width: 1420, height: 884 };
  const page = await browser.newPage({
    viewport: ventana,
    hasTouch: tactil,
    ...(!gecko ? { isMobile: tactil } : {}),
    deviceScaleFactor: tactil ? 2 : 1.25,
  });
  vigilar(page);
  page.setDefaultTimeout(15500);
  const pref = '20-' + (tactil ? 'movil-' : '');
  const foto = (nombre) =>
    page.screenshot({ path: path.join(carpeta, pref + nombre + '.png'), scale: 'css' });
  const pausa = (ms) => page.waitForTimeout(ms);
  const dedo = tactil && !gecko ? await page.context().newCDPSession(page) : null;
  const tocar = async (s) => page.locator(s)[tactil ? 'tap' : 'click']();
  const punto = async (s) => (typeof s === 'string' ? medio(page.locator(s)) : s);
  const arrastrar = async (de, a, luego = 0) => {
    const from = await punto(de),
      to = await punto(a);
    for (const q of [from, to])
      assert.ok(
        q.x >= 0 && q.x < ventana.width && q.y >= 0 && q.y < ventana.height,
        'Todo el recorrido queda dentro de la pantalla.'
      );
    const contacto = (type, pos) =>
      dedo.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: pos ? [{ ...pos, id: 1, radiusX: 4, radiusY: 4 }] : [],
      });
    if (dedo) await contacto('touchStart', from);
    else {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
    }
    await pausa(80);
    for (let i = 1; i <= 16; i++) {
      const x = from.x + ((to.x - from.x) * i) / 16,
        y = from.y + ((to.y - from.y) * i) / 16;
      if (dedo) await contacto('touchMove', { x, y });
      else await page.mouse.move(x, y);
    }
    await pausa(102);
    if (dedo) await contacto('touchEnd');
    else await page.mouse.up();
    if (luego) await pausa(luego);
  };
  await page.goto(url);
  assert.ok((await estable(page)).compartida);
  await tocar('#sello');
  await estable(page);
  await arrastrar('[data-pieza="0"]', '#cofre');
  let s = await estable(page);
  assert.deepEqual(s.contenido, [cura, null, null]);
  assert.ok(s.aros && !s.cofre);
  await arrastrar('[data-pieza="4"]', '[data-bolsillo="2"]');
  s = await estable(page);
  assert.deepEqual(s.contenido, [cura, null, 'Llave']);
  await arrastrar('[data-bolsillo="2"]', '[data-bolsillo="0"]');
  s = await estable(page);
  assert.deepEqual(s.contenido, ['Llave', null, cura]);
  await tocar('#deshacer');
  s = await estable(page);
  assert.deepEqual(s.contenido, [cura, null, 'Llave']);
  await page.reload({ waitUntil: 'domcontentloaded' });
  s = await estable(page);
  assert.deepEqual(s.contenido, [cura, null, 'Llave']);
  assert.ok(!s.aros && !s.cofre);
  assert.equal(page.url(), url, 'La URL del ensayo no contiene las credenciales de dirección.');
  await tocar('#cofre');
  s = await estable(page);
  assert.ok(s.cofre && s.aros);
  await foto('reserva');
  await tocar('#cierre');
  s = await estable(page);
  assert.ok(s.interior);
  const casilla = async (i) =>
    page
      .locator('[data-casilla="' + i + '"]')
      .evaluate((el) => ({ x: el._rect[0], y: el._rect[1] }));
  await arrastrar('[data-bolsillo="0"]', await casilla(0));
  s = await estable(page);
  assert.deepEqual(s.suelo, [cura, null, null]);
  await arrastrar('[data-casilla="0"]', await casilla(1));
  s = await estable(page);
  assert.deepEqual(s.suelo, [null, cura, null]);
  await tocar('#deshacer');
  s = await estable(page);
  assert.deepEqual(s.suelo, [cura, null, null]);
  await foto('oferta');
  assert.equal(s.posicionBran.x, 5);
  assert.equal(s.posicionBran.y, 3);
  assert.match(s.pista, /peana/);
  await tocar('#peana-bran');
  const frame = await (await page.locator('#puesto iframe').elementHandle()).contentFrame();
  await lista(frame);
  await frame.waitForFunction(() => JSON.parse(render_game_to_text()).bran?.vida === 4);
  await page.locator('#puesto[aria-busy="false"]').waitFor();
  await pausa(1100);
  assert.equal((await leer(page)).contenido, undefined);
  assert.ok(!JSON.stringify(await leer(frame)).includes('Llave'));
  assert.ok(await frame.locator('[data-gesto-bran="potion0"]').isHidden());
  assert.ok(!(await leer(frame)).bran.objetos.some((o) => o.includes('Poción')));
  assert.match(await page.locator('#consejo').textContent(), /peana/);
  const r = await page.locator('#puesto iframe').boundingBox();
  const dentro = (pos) => ({ x: pos.x + r.x, y: pos.y + r.y });
  const sel = (id) => '[data-gesto-bran="' + id + '"]';
  const donde = (selector) => medio(frame.locator(selector));
  const ficha = async () => dentro((await leer(frame)).hero.screen);
  const loseta = async (x, y) =>
    dentro((await leer(frame)).cells.find((d) => d.x === x && d.y === y).screen);
  const fase = (nombre) =>
    frame.waitForFunction(
      (n) => JSON.parse(render_game_to_text()).bran?.pocion?.fase === n,
      nombre
    );
  await foto('jugador');
  await arrastrar(await loseta(4, 2), await ficha());
  await frame.waitForFunction(() => JSON.parse(render_game_to_text()).bran.recogiendo, null, {
    timeout: 5000,
  });
  await pausa(260);
  await foto('aire');
  await frame.waitForFunction(() => !JSON.parse(render_game_to_text()).bran.recogiendo);
  await pausa(300);
  const casa = await donde(sel('potion0'));
  assert.deepEqual((await leer(frame)).bran.accion, [6, 4, 2]);
  assert.equal((await leer(frame)).bran.vida, 4);
  await foto('cinturon');
  await arrastrar(casa, await ficha());
  await fase('pago');
  await pausa(290);
  const pago = await donde('#dice button[aria-label*="d6"]');
  await arrastrar(pago, await donde(sel('potion0')));
  await fase('d4');
  await pausa(592);
  assert.equal((await leer(frame)).bran.vida, 4);
  await foto('pago');
  await arrastrar(await donde(sel('cura0')), await loseta(3, 2));
  await fase('vacia');
  await frame.waitForFunction(() => !JSON.parse(render_game_to_text()).bran.curacion);
  s = await leer(frame);
  const dado = s.piezasDirigidas.dados.find((o) => o.id === s.bran.pocion.resultado);
  assert.ok(dado && dado.caras === 4);
  assert.equal(s.bran.vida, 4 + dado.valor);
  assert.deepEqual(s.bran.accion, [6, 2]);
  await foto('curacion');
  await arrastrar(await donde(sel('potion0')), casa, 485);
  await frame.waitForFunction(() => !JSON.parse(render_game_to_text()).bran.pocion);
  assert.equal((await leer(frame)).bran.vida, 4);
  await arrastrar(await donde('#rail-dice button[aria-label*="d6"]'), pago, 460);
  await frame.waitForFunction(() => JSON.parse(render_game_to_text()).bran.accion.length === 3);
  assert.deepEqual((await leer(frame)).bran.accion, [6, 4, 2]);
  await tocar('#volver-forja');
  await page.waitForFunction(() => JSON.parse(render_game_to_text()).deshacer === 0);
  s = await estable(page);
  assert.deepEqual(s.suelo, [null, null, null]);
  assert.deepEqual(s.contenido, [null, null, 'Llave']);
  assert.equal(await page.locator('#deshacer').isDisabled(), true);
  await page.reload();
  s = await estable(page);
  assert.deepEqual(s.contenido, [null, null, 'Llave']);
  assert.ok(s.cofre);
  await tocar('#reiniciar-mesa');
  await page.waitForFunction(
    () =>
      window.render_game_to_text && JSON.parse(render_game_to_text()).contenido?.every((p) => !p)
  );
  s = await estable(page);
  assert.ok(!s.cofre && s.forjaRecogida);
  assert.equal(errores.length, 0);
  console.log(
    canal,
    pref,
    'Reserva, intercambio, deshacer, recarga, entrega, cinturón, pago, d4, rectificación y sala nueva.'
  );
  await page.close();
}

// Se corta la respuesta una vez que la ha guardado SQLite. Repetir la
// petición y recargar a mitad de la siguiente deben conservar una sola pieza.
async function confirmacion(browser) {
  const page = await browser.newPage({ viewport: { width: 1180, height: 752 } });
  vigilar(page);
  page.setDefaultTimeout(25000);
  const operaciones = [];
  let guardado, continuar, temporizador;
  const primera = new Promise((r) => {
    guardado = r;
  });
  const pausa = new Promise((r) => {
    continuar = r;
  });
  await page.route('**/api/salas/*', async (ruta) => {
    const req = ruta.request();
    if (req.method() !== 'POST' || req.postDataJSON().op !== 'botin.gesto') return ruta.continue();
    operaciones.push(req.postDataJSON());
    if (operaciones.length === 1) {
      assert.ok((await ruta.fetch()).ok());
      // Simula un cuerpo de respuesta truncado sin provocar errores de red en el navegador.
      return ruta.fulfill({ status: 200, contentType: 'application/json', body: '{' });
    }
    if (operaciones.length === 3) {
      const res = await ruta.fetch();
      assert.ok(res.ok());
      guardado();
      await pausa;
      // Tras la recarga el cliente anterior ya no escucha la respuesta.
      return ruta.fulfill({ response: res }).catch(() => {});
    }
    return ruta.continue();
  });
  await page.goto(url);
  await estable(page);
  await page.locator('#sello').click();
  await estable(page);
  await page.locator('[data-pieza="0"]').click();
  await page.locator('#cofre').click();
  let s = await estable(page);
  assert.deepEqual(s.contenido, [cura, null, null]);
  assert.equal(s.deshacer, 1);
  assert.equal(operaciones.length, 2);
  assert.equal(operaciones[0].event, operaciones[1].event);
  await page.locator('#cofre').click();
  try {
    await Promise.race([
      primera,
      new Promise((_, fallo) => {
        temporizador = setTimeout(() => fallo(new Error('Falta el acuse')), 6500);
      }),
    ]);
    assert.equal(operaciones.length, 3);
    assert.ok((await leer(page)).guardando);
    await page.reload({ waitUntil: 'domcontentloaded' });
  } finally {
    clearTimeout(temporizador);
    continuar();
  }
  s = await estable(page);
  assert.deepEqual(s.contenido, [cura, null, null]);
  assert.ok(s.cofre);
  assert.equal(s.deshacer, 1);
  await page.close();
  console.log(canal, 'Reintento tras respuesta incompleta y recarga antes de confirmar.');
}

async function dosPuestos(browser) {
  const page = await browser.newPage({ viewport: { width: 1296, height: 816 } });
  vigilar(page);
  await page.goto(url);
  await estable(page);
  await page.locator('#sello').click();
  await estable(page);
  await page.locator('[data-pieza="0"]').click();
  await page.locator('#cofre').click();
  await estable(page);
  await page.locator('#mirada').click();
  const abierta = page.waitForEvent('popup');
  await page.locator('#otra-mesa').click();
  const bran = await abierta;
  vigilar(bran);
  await page.locator('#volver-forja').click();
  await lista(bran);
  assert.equal(await bran.evaluate(() => !!window.opener), false);
  assert.equal(await bran.evaluate(() => !!history.state?.reparto), false);
  assert.equal(
    await bran.evaluate(() => !!sessionStorage.getItem('velada.reparto.recarga')),
    false
  );
  const publico = async () => bran.evaluate(() => JSON.parse(render_game_to_text()));
  assert.ok(!(await publico()).bran.pocion);
  await page.locator('#cofre').click();
  assert.ok((await estable(page)).cofre);
  await page.locator('[data-bolsillo="0"]').click();
  await page.locator('[data-casilla="0"]').click();
  assert.deepEqual((await estable(page)).suelo, [cura, null, null]);
  await bran.bringToFront();
  await bran.waitForTimeout(1627);
  const snap = await publico();
  const a = snap.cells.find((c) => c.x === 4 && c.y === 2).screen,
    b = snap.hero.screen;
  await bran.mouse.move(a.x, a.y);
  await bran.mouse.down();
  await bran.mouse.move(b.x, b.y, { steps: 20 });
  await bran.waitForTimeout(145);
  await bran.mouse.up();
  await bran.waitForSelector('[data-gesto-bran="potion0"]', { timeout: 8400 });
  await page.bringToFront();
  await page.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).suelo.every((p) => !p) &&
      JSON.parse(render_game_to_text()).deshacer === 0
  );
  await bran.close();
  await page.close();
  console.log(canal, 'Dos pestañas independientes con la misma entrega.');
}

(async () => {
  await fs.mkdir(carpeta, { recursive: true });
  const browser = gecko
    ? await firefox.launch()
    : await chromium.launch({
        ...(canal === 'chromium' ? {} : { channel: canal }),
        args: canal === 'chromium' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=d3d11'],
      });
  try {
    if (process.argv.includes('--solo-confirmacion')) {
      await confirmacion(browser);
      assert.deepEqual(errores, []);
      return;
    }
    if (!process.argv.includes('--solo-dos')) {
      if (!process.argv.includes('--solo-tacto')) await sesion(browser, false);
      if (!gecko && !process.argv.includes('--solo-pc')) await sesion(browser, true);
    }
    if (!process.argv.includes('--solo-pc') && !process.argv.includes('--solo-tacto')) {
      await dosPuestos(browser);
      if (!process.argv.includes('--solo-dos')) await confirmacion(browser);
    }
    assert.deepEqual(errores, []);
  } finally {
    await browser.close();
    for (const aviso of avisos) console.warn(aviso);
  }
})().catch((err) => {
  // Nunca se guardan las invitaciones en los informes de las pruebas.
  console.error(
    [err.stack, ...errores]
      .join('\n')
      .replace(/#s=[^\s]+/g, '#')
      .slice(0, 1200)
  );
  process.exitCode = 1;
});
