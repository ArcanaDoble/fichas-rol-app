// Prueba del estudio óptico y de los gestos. No abre ni modifica una partida.
// Arrancar antes abrir.pyw --solo-servidor. Ejecutar node probar.cjs [--chrome|--firefox].
const { chromium, firefox } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');

const base = 'http://127.0.0.1:' + (process.env.PUERTO_FORJA || 43243) + '/';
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
const vistas = [];
const p = (i) => '[data-pieza="' + i + '"]';
const b = (i) => '[data-bolsillo="' + i + '"]';
const c = (i) => '[data-casilla="' + i + '"]';
const cinta = (i) => '[data-cinta="' + i + '"]';
const n = (name) => 'nav a[href="#' + name + '"]';
const cofre = '#cofre',
  cura = 'Poción de curación';

async function laboratorio(browser, width, height, tactil = false) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: tactil,
    deviceScaleFactor: tactil ? 2 : 1.35,
  });
  page.setDefaultTimeout(7500);
  page.on('pageerror', (e) => errores.push(e.stack));
  page.on('console', (e) => {
    if (e.type() === 'error' || /WebGL warning|shader error|INVALID_OPERATION/i.test(e.text()))
      errores.push(e.text());
  });
  page.on('request', (req) => {
    if (!req.url().startsWith(base) || req.method() !== 'GET')
      errores.push(req.method() + ' ' + req.url());
  });
  page.on('response', (res) => {
    if (res.status() >= 400) errores.push(res.status() + ' ' + res.url());
  });
  const estado = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
  const entrar = async (url = '', principal = false) => {
    const destino = principal
      ? url
      : '?comparar=1' + (url.startsWith('?') ? '&' + url.slice(1) : url);
    await page.goto(base + destino, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => window.render_game_to_text && JSON.parse(render_game_to_text()).ready,
      null,
      { timeout: 16000 }
    );
    await page.evaluate(() => document.fonts.ready);
  };
  const acaba = async () => {
    await page.evaluate(() => window.advanceTime(700));
    return estado();
  };
  const foto = async (nombre) => {
    await page.screenshot({ path: path.join(carpeta, nombre + '.png'), scale: 'css' });
    vistas.push([nombre, await estado()]);
  };
  const punto = async (sel) => {
    if (typeof sel !== 'string') return sel;
    const r = await page.locator(sel).boundingBox();
    assert.ok(r, 'Accesible ' + sel);
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  };
  const toma = async (sel) =>
    page.locator(sel).evaluate((el) => ({ x: el._rect[0], y: el._rect[1] }));
  const archivo = async () => {
    assert.equal(await page.locator(n('bandolera')).count(), 0);
    await page.evaluate(() => {
      location.hash = 'bandolera';
    });
    await page.waitForFunction(() => JSON.parse(render_game_to_text()).modo === 'bandolera');
    return acaba();
  };
  const toca = async (sel) => {
    if (typeof sel === 'string') await page.locator(sel)[tactil ? 'tap' : 'click']();
    else await (tactil ? page.touchscreen.tap(sel.x, sel.y) : page.mouse.click(sel.x, sel.y));
    return acaba();
  };
  const cliente = tactil && !gecko ? await page.context().newCDPSession(page) : null;
  const arrastra = async (origen, destino, final = true, pasos = 17) => {
    const a = await punto(origen),
      d = await punto(destino);
    const dedo = async (type, pt) =>
      cliente.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: pt ? [{ x: pt.x, y: pt.y, id: 1, radiusX: 4, radiusY: 4 }] : [],
      });
    if (cliente) await dedo('touchStart', a);
    else {
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
    }
    for (let i = 1; i <= pasos; i++) {
      const x = a.x + ((d.x - a.x) * i) / pasos,
        y = a.y + ((d.y - a.y) * i) / pasos;
      if (cliente) await dedo('touchMove', { x, y });
      else await page.mouse.move(x, y);
    }
    if (final) {
      if (cliente) await dedo('touchEnd');
      else await page.mouse.up();
    }
    return acaba();
  };
  return { page, entrar, estado, acaba, foto, punto, toca, arrastra, toma, archivo };
}

async function sobremesa(browser) {
  const { page, entrar, estado, acaba, foto, punto, toca, arrastra, toma, archivo } =
    await laboratorio(browser, 1440, 890);
  await entrar('?guia=1#gaveta');
  let s = await estado();
  assert.equal(s.total, 136);
  assert.equal(s.piezas[0], cura);
  assert.equal(s.piezas[5], 'Antídoto');
  assert.equal(await page.locator('#pluma').isVisible(), true);
  await foto('01-gaveta');
  const mango = await punto('#tirador');
  s = await arrastra(mango, { x: mango.x, y: mango.y + 57 });
  assert.equal(s.pagina, 1, 'Tirar del asa trae las seis piezas siguientes');
  await page.mouse.move(20, 370);
  await acaba();
  await foto('01-tirador');
  s = await arrastra('#tirador', { x: mango.x, y: mango.y - 59 });
  assert.equal(s.pagina, 0, 'El gesto inverso vuelve a la primera tanda');
  s = await arrastra(p(0), cofre, false);
  assert.equal(s.mano, cura);
  assert.equal(s.contenido[0], null);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  s = await acaba();
  assert.ok(!s.contenido.some(Boolean) && !s.cofre && !s.aros);
  s = await arrastra(p(0), cofre);
  assert.equal(s.contenido[0], cura);
  assert.ok(!s.cofre && s.aros, 'La reserva se llena a puerta cerrada');
  await foto('02-reserva');
  s = await toca('#mirada');
  assert.equal(s.modo, 'vista de Bran');
  assert.ok(!s.cofre && !s.suelo.some(Boolean) && !s.contenido && !s.aros);
  assert.ok(!JSON.stringify(s).includes(cura), 'La lectura pública sólo menciona lo visible');
  assert.equal(await page.locator('#pluma').isVisible(), false);
  assert.equal(await page.locator('#muestras').isVisible(), false);
  await foto('02-bran');
  await page.keyboard.press('r');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Escape');
  s = await acaba();
  assert.ok(
    !s.cofre && s.aros && s.contenido[0] === cura,
    'Mirar la otra cara no modifica el preparado'
  );
  s = await toca(cofre);
  assert.ok(s.cofre && s.aros);
  await foto('03-tapa');
  await page.keyboard.press('b');
  s = await acaba();
  assert.ok(s.cofre && !s.contenido && !JSON.stringify(s).includes(cura));
  await foto('03-bran');
  await toca('#mirada');
  s = await arrastra(b(0), await toma(c(1)), false);
  assert.equal(s.despliegue, 1, 'Los aros no ocultan la fila de entrega');
  assert.equal(s.destino, 1);
  await foto('04-entrega');
  await page.mouse.up();
  s = await acaba();
  assert.equal(s.suelo[1], cura);
  assert.ok(!s.contenido.some(Boolean));
  await foto('05-suelo');
  s = await toca('#mirada');
  assert.ok(s.cofre && s.suelo[1] === cura && !s.contenido);
  await foto('05-bran');
  await toca('#mirada');
  s = await toca('#cierre');
  assert.ok(!s.aros && s.cofre);
  assert.equal(s.suelo[1], cura, 'Los aros y la fila de delante son independientes');
  await foto('05-solape');
  await toca('#cierre');
  s = await arrastra(c(1), cofre);
  assert.equal(s.contenido[0], cura);
  assert.ok(!s.suelo.some(Boolean));
  s = await arrastra(b(0), p(0));
  assert.ok(!s.contenido.some(Boolean));
  await toca('#deshacer');
  assert.equal((await estado()).contenido[0], cura);
  await toca('#reiniciar-mesa');
  await toca('#guia');
  await toca(n('astrolabio'));
  assert.equal((await estado()).modo, 'astrolabio');
  await foto('06-astrolabio');
  s = await toca(p(1));
  assert.equal(s.piezas[6], 'Vendaje');
  const a = await punto(p(1)),
    d = await punto(p(2));
  s = await arrastra(d, a);
  assert.equal(s.indice, 2);
  assert.equal(s.piezas[6], 'Poción de presteza');
  await page.keyboard.press('ArrowLeft');
  await acaba();
  s = await arrastra(p(6), cofre);
  assert.equal(s.contenido[0], 'Vendaje');
  s = await archivo();
  assert.equal(s.contenido[0], 'Vendaje', 'Comparar propuestas conserva el cofre');
  await foto('07-bandolera');
  s = await toca('#broche');
  assert.ok(s.preparar);
  s = await arrastra(p(4), cinta(2));
  assert.equal(s.cinto[2], 'Llave');
  assert.deepEqual(s.contenido, ['Vendaje', null, null]);
  await foto('08-correas');
  await toca('#broche');
  s = await arrastra(p(2), cofre);
  assert.deepEqual(s.contenido, ['Vendaje', 'Llave', null]);
  await toca(n('gaveta'));
  s = await arrastra(p(5), cofre);
  assert.deepEqual(s.contenido, ['Vendaje', 'Llave', 'Antídoto']);
  const antes = s.deshacer;
  await foto('09-tres');
  s = await arrastra(p(0), cofre);
  assert.equal(s.deshacer, antes);
  assert.deepEqual(s.contenido, ['Vendaje', 'Llave', 'Antídoto']);
  await page.keyboard.press('Control+z');
  s = await acaba();
  assert.equal(s.contenido[2], null);
  s = await arrastra(b(0), { x: (await punto(b(1))).x, y: (await punto(b(0))).y });
  assert.deepEqual(s.contenido, ['Llave', 'Vendaje', null]);
  await toca('#vista-mesa');
  await toca(cofre);
  await foto('10-perfil');
  await toca('#reiniciar-mesa');
  await page.locator('#buscar').fill('antidoto');
  s = await acaba();
  assert.deepEqual(s.piezas, ['Antídoto']);
  await page.locator('#buscar').fill('guante blanco');
  s = await acaba();
  assert.equal(s.piezas.length, 2);
  assert.notEqual(
    await page.locator(p(0)).getAttribute('aria-label'),
    await page.locator(p(1)).getAttribute('aria-label')
  );
  await page.locator('#buscar').fill('imposible encontrar');
  s = await acaba();
  assert.equal(s.total, 0);
  await toca('#borrar');
  await page.keyboard.press('Escape');
  await toca('#antes');
  s = await acaba();
  assert.equal(s.pagina, 22);
  assert.equal(s.piezas.length, 4);
  await toca('#despues');
  s = await acaba();
  assert.equal(s.pagina, 0);
  await page.locator('#buscar').fill('arbalesta');
  s = await acaba();
  assert.equal(s.piezas[0], 'Arbalesta');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.locator(cofre).press('Enter');
  s = await acaba();
  assert.equal(s.contenido[0], 'Arbalesta');
  await page.reload();
  await page.waitForFunction(
    () => window.render_game_to_text && JSON.parse(render_game_to_text()).ready
  );
  await toca(n('astrolabio'));
  assert.ok((await estado()).pista.includes('Gira el disco'));
  await toca(p(4));
  assert.ok((await estado()).pista.includes('centro'));
  await archivo();
  assert.ok((await estado()).pista.includes('zorro'));
  await toca('#broche');
  await toca(p(4));
  await toca(cinta(0));
  assert.ok((await estado()).pista.includes('volver'));
  await toca('#broche');
  await toca(p(0));
  await toca(cofre);
  assert.equal((await estado()).contenido[0], 'Llave');
  await page.reload();
  await page.waitForFunction(
    () => window.render_game_to_text && JSON.parse(render_game_to_text()).ready
  );
  assert.ok(!(await estado()).contenido.some(Boolean), 'La prueba es efímera');
  await page.close();
}

async function movil(browser) {
  const { page, entrar, estado, acaba, foto, punto, toca, arrastra, toma, archivo } =
    await laboratorio(browser, 390, 844, true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await entrar('#gaveta');
  await toca(p(0));
  let s = await toca(cofre);
  assert.ok(!s.cofre && s.aros);
  await toca(b(0));
  s = await toca(b(2));
  assert.deepEqual(s.contenido, [null, null, cura]);
  assert.ok(!s.cofre && s.aros, 'A dos toques los aros siguen siendo privados');
  await toca(b(2));
  s = await toca(b(0));
  assert.deepEqual(s.contenido, [cura, null, null]);
  assert.ok(!s.cofre);
  const linea = await punto(b(0));
  s = await toca({ x: (await punto(cofre)).x, y: linea.y });
  assert.ok(!s.cofre, 'Tocar un aro vacío tampoco abre la tapa');
  await toca(cofre);
  await toca(b(0));
  s = await toca(c(2));
  assert.equal(s.suelo[2], cura);
  await foto('11-movil');
  s = await toca('#mirada');
  assert.ok(s.suelo[2] === cura && !s.contenido && !s.aros);
  await foto('11-bran');
  await toca('#mirada');
  if (!gecko) {
    s = await arrastra(c(2), cofre);
    assert.equal(s.contenido[0], cura);
    s = await arrastra(b(0), await toma(c(1)));
    assert.equal(s.suelo[1], cura, 'Arrastre táctil entre la luna y F3');
  }
  s = await toca('#reiniciar-mesa');
  assert.equal(s.deshacer, 0, 'El primer toque tras arrastrar llega al mando');
  assert.ok(!s.suelo.some(Boolean) && !s.cofre && !s.aros);
  s = await toca('#tirador');
  assert.equal(s.pagina, 1);
  if (!gecko) {
    const asa = await punto('#tirador');
    s = await arrastra(asa, { x: asa.x, y: asa.y - 36 });
  } else s = await toca('#antes');
  assert.equal(s.pagina, 0);
  await archivo();
  await toca('#broche');
  await toca(p(4));
  s = await toca(cinta(0));
  assert.equal(s.cinto[0], 'Llave');
  await foto('12-movil-broche');
  s = await toca('#mirada');
  assert.ok(!JSON.stringify(s).includes('Llave'));
  s = await toca('#mirada');
  assert.ok(s.preparar && s.cinto[0] === 'Llave');
  await toca('#broche');
  await toca(p(0));
  s = await toca(cofre);
  assert.equal(s.contenido[0], 'Llave');
  await toca(n('astrolabio'));
  await toca(p(5));
  s = await acaba();
  assert.equal(s.piezas[6], 'Antídoto');
  for (const [w, h] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForFunction(
      ([w, h]) => window.innerWidth === w && window.innerHeight === h,
      [w, h]
    );
    await acaba();
    const limites = await page.evaluate(() =>
      [...document.querySelectorAll('header a,header button,#buscar,.toque:not([hidden]),#pista')]
        .filter((el) => el.offsetWidth > 0)
        .map((e) => [
          e.id || e.getAttribute('aria-label') || e.textContent,
          e.getBoundingClientRect().toJSON(),
        ])
    );
    for (const [nombre, { left, top, right, bottom }] of limites) {
      assert.ok(
        left >= -1 && right <= w + 1 && top >= -1 && bottom <= h + 1,
        nombre + ' fuera de la vista ' + w + ' × ' + h
      );
    }
    const norte = await page.locator(p(0)).boundingBox();
    const lente = await page.locator('#buscador').boundingBox();
    assert.ok(
      lente.x >= norte.x + norte.width - 1 || lente.y + lente.height <= norte.y + 1,
      'La lente tapa el norte a ' + w + ' × ' + h
    );
    await foto('13-' + w + 'x' + h);
  }
  await page.close();
}

async function engastes(browser, tactil = false) {
  const { page, entrar, estado, acaba, foto, punto, toca, arrastra, toma } = await laboratorio(
    browser,
    tactil ? 390 : 1420,
    tactil ? 844 : 884,
    tactil
  );
  await entrar('?mesa=1&capacidad=6#astrolabio');
  const pref = tactil ? '15-movil-' : '14-';
  await acaba();
  assert.equal((await estado()).mesa, true);
  assert.equal(await page.locator('nav a').count(), 2);
  assert.equal(await page.locator('#sello').isVisible(), true);
  await foto(pref + 'preparar');
  const empieza = await punto(p(6)),
    luna = await toma(b(2));
  if (!tactil) {
    await page.mouse.move(empieza.x, empieza.y);
    await page.mouse.down();
    await page.mouse.move(empieza.x + 64, empieza.y + 18, { steps: 5 });
    assert.equal((await acaba()).despliegue, 0, 'Coger la muestra no despliega los aros');
    const caja = await punto(cofre);
    await page.mouse.move(caja.x, caja.y, { steps: 9 });
    assert.equal((await acaba()).despliegue, 1, 'Sólo cerca del cofre');
    await page.mouse.move((luna.x + caja.x) / 2, (luna.y + caja.y) / 2, { steps: 6 });
    assert.equal((await acaba()).despliegue, 1, 'Sin parpadeos entre la cerradura y la luna');
    await page.mouse.move(empieza.x + 83, empieza.y, { steps: 6 });
    assert.equal((await acaba()).despliegue, 0, 'Si se retira, los aros desaparecen');
    await page.mouse.up();
    await acaba();
  }
  let s;
  if (!tactil || !gecko) s = await arrastra(p(6), luna, true, 4);
  else {
    await toca(cofre);
    await toca(p(6));
    s = await toca(b(2));
  }
  assert.equal(s.contenido[2], cura);
  assert.equal(s.contenido.filter(Boolean).length, 1);
  await toca(p(6));
  s = await toca(b(2));
  assert.equal(s.contenido.filter(Boolean).length, 1, 'Un aro ocupado no desvía el depósito');
  assert.equal(s.deshacer, 1);
  if (!s.cofre) s = await toca(cofre);
  await toca(n('gaveta'));
  assert.equal((await estado()).contenido[2], cura, 'Misma reserva al cambiar de instrumento');
  await toca(p(4));
  s = await toca(b(0));
  assert.deepEqual(s.contenido.slice(0, 3), ['Llave', null, cura]);
  await toca(p(2));
  await toca(b(1));
  await toca(b(0));
  s = await toca(b(2));
  assert.deepEqual(s.contenido.slice(0, 3), [cura, 'Poción de presteza', 'Llave']);
  await foto(pref + 'gaveta');
  s = await toca('#cierre');
  assert.ok(s.interior && !s.aros);
  await foto(pref + 'interior');
  s = await toca('#mirada');
  assert.ok(s.cofre && !JSON.stringify(s).includes('Llave') && !s.contenido);
  assert.equal(await page.locator('#otra-fila').isVisible(), false);
  assert.equal(await page.locator('#sello').isVisible(), false);
  await foto(pref + 'secreto');
  await toca('#mirada');
  assert.equal(
    await page.locator('#sonido').getAttribute('aria-pressed'),
    'true',
    'Al volver del ojo no se pulsa Sonido'
  );
  await toca('#cierre');
  await toca(n('astrolabio'));
  await page.locator('#buscar').fill('guante blanco');
  await acaba();
  await page.locator('#buscar').press('Enter');
  await acaba();
  assert.equal((await estado()).total, 2);
  s = await toca('#sello');
  assert.ok(s.forjaRecogida);
  await foto(pref + 'recogido');
  s = await toca('#sello');
  assert.equal(s.total, 2, 'Plegar conserva la búsqueda');
  assert.ok(!s.forjaRecogida);
  await foto(pref + 'buscar');
  const guante = s.piezas.at(-1);
  await toca(p(6));
  s = await toca(cofre);
  assert.equal(s.tanda, 2);
  assert.equal(s.contenido[3], guante);
  assert.equal(s.contenido.filter(Boolean).length, 4);
  await foto(pref + 'cuarta');
  s = await toca('#otra-fila');
  assert.equal(s.tanda, 1);
  assert.equal(s.contenido[2], 'Llave');
  s = await toca('#deshacer');
  assert.equal(s.tanda, 1);
  assert.equal(s.contenido.filter(Boolean).length, 3);
  assert.equal(s.contenido[3], null);
  await toca('#borrar');
  await page.locator('#buscar').press('Enter');
  await toca('#vista-mesa');
  s = await toca('#cierre');
  await foto(pref + 'perfil');
  if (!tactil) {
    assert.ok(s.interior);
    s = await arrastra(b(2), await toma(c(1)));
  } else {
    await toca('#cierre');
    await toca(b(2));
    s = await toca(c(1));
  }
  assert.equal(s.suelo[1], 'Llave', 'Recogida desde el interior o el aro');
  assert.equal(s.contenido.filter(Boolean).length, 2);
  s = await toca('#mirada');
  assert.ok(!JSON.stringify(s).includes(cura));
  assert.equal(s.suelo[1], 'Llave');
  await foto(pref + 'entrega');
  await page.close();
}

async function recorrido(browser, tactil) {
  const { page, entrar, acaba, foto, toca, estado, punto, arrastra, toma } = await laboratorio(
    browser,
    tactil ? 390 : 1420,
    tactil ? 844 : 884,
    tactil
  );
  await entrar('?mesa=1&guia=1&recogida=1#astrolabio');
  const pref = tactil ? '17-movil-' : '16-';
  let s = await acaba();
  assert.equal(s.capacidad, 3);
  assert.equal(s.calidad, tactil ? 'movil' : 'alta');
  assert.ok(s.forjaRecogida && /yunque/.test(s.pista));
  await foto(pref + 'yunque');
  if (tactil) s = await toca('#sello');
  else {
    await page.keyboard.press('/');
    assert.ok(await page.locator('#buscar').evaluate((a) => document.activeElement === a));
    await page.keyboard.press('Escape');
    s = await acaba();
  }
  assert.ok(!s.forjaRecogida && !s.aros);
  await toca(p(4));
  assert.equal((await estado()).piezas.at(-1), 'Llave');
  if (!tactil || !gecko) s = await arrastra(p(6), await toma(b(1)));
  else {
    await toca(cofre);
    await toca(p(6));
    s = await toca(b(1));
  }
  assert.deepEqual(s.contenido, [null, 'Llave', null]);
  if (!s.cofre) s = await toca(cofre);
  assert.ok(s.cofre && s.aros);
  await foto(pref + 'lunas');
  await toca(b(1));
  s = await toca('#sello');
  assert.equal(s.contenido[1], 'Llave', 'Recoger la Forja no devuelve la pieza seleccionada');
  await toca('#sello');
  await toca(b(1));
  s = await toca(c(1));
  assert.equal(s.suelo[1], 'Llave');
  s = await acaba();
  assert.match(s.pista, /ojo/);
  s = await toca('#mirada');
  assert.deepEqual(s.suelo, [null, 'Llave', null]);
  s = await toca('#mirada');
  assert.match(s.pista, /gaveta/);
  await toca(n('gaveta'));
  assert.ok(!(await estado()).contenido.some(Boolean));
  await toca(p(0));
  await toca(b(0));
  await page.evaluate(() => window.advanceTime(1200));
  s = await estado();
  assert.match(s.pista, /cerradura/);
  await toca('#cierre');
  s = await toca(await punto(cofre));
  assert.ok(!s.cofre && !s.mano, 'El centro de la tapa cierra aunque haya botín dentro');
  await toca(cofre);
  await toca(p(3));
  await toca(b(1));
  s = await toca('#cierre');
  assert.ok(s.interior && !s.aros);
  await foto(pref + 'dentro');
  s = await toca(await punto(cofre));
  assert.ok(!s.cofre && !s.mano, 'No llevarse el pergamino al cerrar');
  await toca(cofre);
  await toca(b(0));
  s = await toca(c(2));
  assert.deepEqual(s.suelo, [null, 'Llave', cura]);
  if (!tactil || !gecko) s = await arrastra(c(1), c(2));
  else {
    await toca(c(1));
    s = await toca(c(2));
  }
  assert.deepEqual(s.suelo, [null, cura, 'Llave']);
  s = await toca('#deshacer');
  assert.deepEqual(s.suelo, [null, 'Llave', cura]);
  await toca('#mirada');
  await foto(pref + 'vista');
  s = await estado();
  assert.ok(!JSON.stringify(s).includes('Pergamino'));
  await toca('#mirada');
  await toca('#guia');
  await toca(n('astrolabio'));
  if (tactil) {
    await page.locator('#buscar').fill('guante blanco');
    await page.evaluate(() => {
      Object.defineProperty(visualViewport, 'height', { value: 504, configurable: true });
      visualViewport.dispatchEvent(new Event('resize'));
    });
    s = await acaba();
    assert.equal(s.total, 2);
    assert.ok(
      await page.locator('#buscar').evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.top > 0 && r.bottom < visualViewport.height && el.scrollWidth - el.clientWidth < 2;
      }),
      'Pergamino accesible al aparecer el teclado móvil'
    );
    await page.evaluate(() => {
      delete visualViewport.height;
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await page.keyboard.press('Enter');
    await acaba();
  }
  await page.close();
}

async function puesto(browser, tactil) {
  const { page, entrar, acaba, foto, toca, estado, punto, arrastra, toma } = await laboratorio(
    browser,
    tactil ? 390 : 1420,
    tactil ? 844 : 884,
    tactil
  );
  const pref = tactil ? '19-movil-' : '18-';
  const gestos = !tactil || !gecko;
  await entrar('?guia=1', true);
  let s = await acaba();
  assert.equal(s.modo, 'gaveta');
  assert.equal(s.mesa, true);
  assert.equal(s.capacidad, 3);
  assert.equal(await page.locator('nav').isVisible(), false);
  assert.equal(await page.locator('[data-cinta]').count(), 0);
  assert.ok(s.forjaRecogida);
  assert.match(s.pista, /yunque/);
  const recursos = await page.evaluate(() =>
    performance.getEntriesByType('resource').map((e) => e.name)
  );
  assert.equal(
    recursos.some((u) => /\/(bandolera|forro)\.webp/.test(u)),
    false
  );
  await foto(pref + 'yunque');
  await page.keyboard.press('2');
  await toca('#sello');
  s = await acaba();
  assert.equal(s.modo, 'gaveta');
  assert.ok(!s.aros && !s.forjaRecogida);
  assert.match(s.pista, /poción roja/);
  await foto(pref + 'gaveta');
  if (gestos) s = await arrastra(p(0), await toma(b(0)));
  else {
    await toca(p(0));
    s = await toca(cofre);
  }
  assert.deepEqual(s.contenido, [cura, null, null]);
  assert.ok(s.aros && !s.cofre);
  s = await acaba();
  assert.match(s.pista, /raro/);
  await toca('#buscar');
  await page.locator('#buscar').fill('raro');
  await page.keyboard.press('Enter');
  s = await acaba();
  assert.match(s.pista, /otra pieza/);
  assert.equal(s.piezas[2], 'Capa de agilidad');
  await foto(pref + 'buscar');
  if (gestos) s = await arrastra(p(2), b(2));
  else {
    await toca(p(2));
    s = await toca(b(2));
  }
  assert.deepEqual(s.contenido, [cura, null, 'Capa de agilidad']);
  await toca('#borrar');
  await page.keyboard.press('Escape');
  await toca(p(4));
  s = await toca(b(1));
  assert.deepEqual(s.contenido, [cura, 'Llave', 'Capa de agilidad']);
  s = await acaba();
  assert.match(s.pista, /tapa/);
  s = await toca(cofre);
  assert.ok(s.cofre && s.aros);
  assert.match(s.pista, /cerradura/);
  await foto(pref + 'aros');
  if (tactil) {
    await page.setViewportSize({ width: 844, height: 390 });
    await acaba();
    await foto(pref + 'panorama');
    await page.setViewportSize({ width: 390, height: 844 });
    await acaba();
  }
  s = await toca('#cierre');
  assert.ok(s.interior && !s.aros);
  await acaba();
  await foto(pref + 'dentro');
  if (gestos) s = await arrastra(b(0), await toma(c(1)));
  else {
    await toca(b(0));
    s = await toca(c(1));
  }
  assert.deepEqual(s.suelo, [null, cura, null]);
  assert.deepEqual(s.contenido, [null, 'Llave', 'Capa de agilidad']);
  s = await acaba();
  assert.match(s.pista, /ojo/);
  s = await toca('#mirada');
  assert.equal(s.modo, 'vista de Bran');
  assert.ok(!('contenido' in s) && !('piezas' in s));
  assert.deepEqual(s.suelo, [null, cura, null]);
  assert.equal(await page.locator('#buscar').isVisible(), false);
  assert.equal(await page.locator('#huecos').isVisible(), false);
  await foto(pref + 'bran');
  s = await toca('#mirada');
  assert.match(s.pista, /yunque/);
  s = await toca('#sello');
  assert.ok(s.forjaRecogida);
  assert.match(s.pista, /pluma/);
  await toca('#guia');
  await toca('#sello');
  s = await toca('#deshacer');
  assert.deepEqual(s.contenido, [cura, 'Llave', 'Capa de agilidad']);
  assert.ok(!s.suelo.some(Boolean));
  await toca('#reiniciar-mesa');
  s = await acaba();
  assert.equal(s.modo, 'gaveta');
  assert.ok(s.forjaRecogida && !s.cofre && !s.aros);
  await entrar('?capacidad=6&ejemplo=1', true);
  s = await acaba();
  assert.ok(s.cofre && s.aros && s.mesa);
  await toca(p(1));
  s = await toca(cofre);
  assert.equal(s.tanda, 2);
  assert.equal(s.contenido[3], 'Vendaje');
  await foto(pref + 'cuarta');
  s = await toca('#otra-fila');
  assert.equal(s.tanda, 1);
  assert.deepEqual(s.contenido.slice(0, 3), [cura, 'Llave', 'Poción de presteza']);
  await page.close();
}

async function medidas(browser) {
  const { page, entrar, toca, acaba } = await laboratorio(browser, 390, 844, true);
  await entrar('?mesa=1&ejemplo=1&capacidad=6#astrolabio');
  const encuadres = [
    [320, 568],
    [360, 670],
    [375, 702],
    [390, 844],
    [414, 915],
    [460, 710],
    [480, 640],
    [540, 670],
    [600, 700],
    [680, 830],
    [720, 900],
    [723, 900],
    [739, 771],
    [768, 1024],
    [820, 1180],
    [854, 1200],
    [912, 1368],
    [1024, 1366],
    [518, 324],
    [568, 320],
    [630, 334],
    [650, 369],
    [720, 413],
    [844, 390],
    [900, 478],
    [980, 490],
    [981, 500],
    [1024, 720],
    [1080, 786],
    [1150, 760],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
  ];
  for (const modo of ['astrolabio', 'gaveta', 'principal', 'interior']) {
    if (modo === 'interior') {
      await toca('#cierre');
      await toca(b(0));
    } else if (modo === 'principal') await entrar('?ejemplo=1&capacidad=6', true);
    else await toca(n(modo));
    for (let angulo = 0; angulo < 2; angulo++) {
      for (const [width, height] of encuadres) {
        await page.setViewportSize({ width, height });
        await page.evaluate(async () => {
          await new Promise(requestAnimationFrame);
          window.advanceTime(20);
        });
        const fallos = await page.evaluate(() => {
          const interior = JSON.parse(window.render_game_to_text()).interior;
          const nodos = document.querySelectorAll(
            'header .nombre, header a, header button, #rotulo button, #pista,#buscador, #muestras button, #sello,#cofre, #huecos button, #otra-fila, #tirador, #broche, #destino' +
              (interior ? ', #cierre, #suelo button' : '')
          );
          const areas = [...nodos]
            .filter((el) => el.offsetWidth > 0)
            .map((el) => ({
              rect: el.getBoundingClientRect(),
              etiqueta:
                el.id || el.getAttribute('aria-label') || el.textContent.trim().slice(0, 20),
            }));
          const problemas = [];
          for (const a of areas) {
            const r = a.rect;
            if (
              r.left < -0.5 ||
              r.top < -0.5 ||
              r.right > innerWidth + 0.5 ||
              r.bottom > innerHeight + 0.5
            )
              problemas.push(['fuera', a.etiqueta]);
            for (const b of areas) {
              if (b === a) break;
              const s = b.rect;
              if (
                Math.min(r.right, s.right) - Math.max(r.left, s.left) > 2 &&
                Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 2
              )
                problemas.push([a.etiqueta, b.etiqueta]);
            }
          }
          return problemas;
        });
        assert.deepEqual(
          fallos,
          [],
          modo +
            ' ' +
            width +
            '×' +
            height +
            ' inclinación ' +
            angulo +
            ' ' +
            JSON.stringify(fallos)
        );
      }
      await page.keyboard.press('v');
      await acaba();
    }
  }
  await page.close();
  console.log(encuadres.length * 8 + ' composiciones sin solapamientos');
}

async function main() {
  await fs.mkdir(carpeta, { recursive: true });
  const red = await fetch(base + 'muestrario.json');
  assert.equal(red.status, 200);
  const items = await red.json();
  assert.equal(items.length, 136);
  assert.equal(new Set(items.map((o) => o.key)).size, items.length);
  assert.ok(items.every((o) => !('description' in o) && !('stats' in o)));
  for (const url of [
    'api',
    'partida.json',
    'malla.py',
    'servidor.cjs',
    'modelar.py',
    '../package.json',
  ])
    assert.equal((await fetch(base + url)).status, 404);
  assert.equal((await fetch(base, { method: 'POST' })).status, 405);
  const browser = gecko
    ? await firefox.launch()
    : await chromium.launch({
        ...(canal === 'chromium' ? {} : { channel: canal }),
        args: canal === 'chromium' ? ['--enable-unsafe-swiftshader'] : ['--use-angle=d3d11'],
      });
  try {
    if (process.argv.includes('--medidas')) {
      await medidas(browser);
      assert.deepEqual(errores, []);
      return;
    }
    if (!process.argv.some((arg) => ['--solo-aros', '--solo-guia'].includes(arg))) {
      await puesto(browser, false);
      await puesto(browser, true);
    }
    if (process.argv.includes('--gaveta')) {
      assert.deepEqual(errores, []);
      console.log(canal + ' · Gaveta y cofre · ' + vistas.length + ' capturas.');
      return;
    }
    if (!process.argv.includes('--solo-aros') && !process.argv.includes('--solo-guia')) {
      await sobremesa(browser);
      await movil(browser);
    }
    if (!process.argv.includes('--solo-guia')) {
      await engastes(browser);
      await engastes(browser, true);
    }
    if (!process.argv.includes('--solo-aros')) {
      await recorrido(browser, false);
      await recorrido(browser, true);
    }
    assert.deepEqual(errores, []);
    console.log(
      canal +
        ' · OK · ' +
        vistas.length +
        ' capturas. Forja, reserva, tapa, suelo, vuelta, filtros, teclado y tacto.'
    );
  } finally {
    await fs.writeFile(
      path.join(carpeta, 'pasos.json'),
      JSON.stringify({ errores, vistas }, null, 2)
    );
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
