// VELADA_URL=http://127.0.0.1:43290 PLAYWRIGHT_MODULE=… node --test scripts/test_velada_velas.cjs
// La noche de velas vive en su propio enlace. Se juega con ratón y dedo, y se
// comprueba que las demás mesas no reciben nada de ella.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const dir = path.join(
  process.env.VELADA_FUENTE || path.join(__dirname, '../services/patio-de-ceniza'),
  'relieve'
);
const base = process.env.VELADA_URL || 'http://127.0.0.1:43218';
const enlace = (combate) =>
  base + '/velada/?ficha=bran&duelo=1&detalle=1&combate=' + combate;
let browser;
before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'],
  });
});
after(() => browser?.close());

async function mesa(combate, opciones = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ...opciones,
  });
  const page = await context.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });
  await page.goto(enlace(combate));
  await page.waitForFunction(
    () => {
      try {
        const s = JSON.parse(render_game_to_text());
        return s.bran?.cantera && s.relieve && !s.relieve.ajustando;
      } catch {
        return false;
      }
    },
    null,
    { timeout: 30000 }
  );
  await page.waitForTimeout(1200);
  // La vela de partida se desliza hasta su esquina. Con la máquina cargada
  // tarda más, y agarrarla en pleno trayecto no es lo que se comprueba aquí.
  await page.waitForFunction(
    () => {
      const c = JSON.parse(render_game_to_text()).relieve.velas?.farol;
      if (!c) return true;
      const sitio = Math.round(c.x) + ',' + Math.round(c.y);
      if (window.__vela?.sitio !== sitio) window.__vela = { sitio, t: performance.now() };
      return performance.now() - window.__vela.t > 600;
    },
    null,
    { timeout: 15000, polling: 100 }
  );
  const leer = () =>
    page.evaluate(() => {
      const s = JSON.parse(render_game_to_text());
      return { c: s.bran.cantera, r: s.relieve.velas, bran: s.bran };
    });
  const hasta = (texto) =>
    page.waitForFunction(
      (cuerpo) => {
        const s = JSON.parse(render_game_to_text());
        return new Function('c', 'r', 'return ' + cuerpo)(
          s.bran.cantera,
          s.relieve.velas
        );
      },
      texto,
      { timeout: 12000 }
    );
  return { page, context, errores, leer, hasta };
}
const cd = (c) => c.actores.find((a) => a.id === 'bran').cd;
const centro = (c) => c.actores.find((a) => a.id === 'bran').centro;

// Las losas se piden por su casilla. El punto sale de la peana de Bran.
async function tablero(page) {
  const s = await page.evaluate(() => {
    const { bran, relieve } = JSON.parse(render_game_to_text());
    return { b: bran.cantera.actores.find((a) => a.id === 'bran'), k: relieve.puertas[0].screen.k };
  });
  const [ux, uy] = page.viewportSize().width > page.viewportSize().height ? [[1, 0], [0, 0.8]] : [[0, -0.8], [-1, 0]];
  return {
    bran: [s.b.x, s.b.y],
    peana: s.b.centro,
    losa: (x, y) => ({
      x: s.b.centro.x + s.k * ((x - s.b.x) * ux[0] + (y - s.b.y) * uy[0]),
      y: s.b.centro.y + s.k * ((x - s.b.x) * ux[1] + (y - s.b.y) * uy[1]),
    }),
  };
}
async function arrastra(page, a, b) {
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 14 });
  await page.waitForTimeout(250);
  await page.mouse.up();
}
const enLosa = (x, y) => `c.actores.some((a) => a.id === 'bran' && a.x === ${x} && a.y === ${y})`;

test('Bran se mueve desde el principio, de un tirón o de dos toques', async () => {
  const { page, context, errores, leer, hasta } = await mesa('velas');
  assert.equal((await leer()).c.fase, 'umbral');
  let t = await tablero(page);
  await arrastra(page, t.peana, t.losa(0, 4));
  await hasta(enLosa(0, 4));
  await page.waitForTimeout(700);
  // Un toque lo elige y otro lo lleva.
  t = await tablero(page);
  await page.mouse.click(t.peana.x, t.peana.y);
  await hasta('r.elegido');
  const p = t.losa(1, 0);
  await page.mouse.click(p.x, p.y);
  await hasta(enLosa(1, 0));
  assert.equal((await leer()).r.elegido, false);
  await page.waitForTimeout(700);
  // Contra la puerta cerrada, la abre. Y el primer turno es suyo.
  t = await tablero(page);
  await arrastra(page, t.peana, t.losa(3, 1));
  await hasta("r.abierta && c.fase === 'bran'");
  await page.waitForFunction(
    () => !JSON.parse(render_game_to_text()).relieve.velas.moviendo,
    null,
    { timeout: 12000 }
  );
  await page.waitForTimeout(500);
  const { r } = await leer();
  assert.ok(r.losas.filter((l) => l[0] > 1 && l[2] === 'vista').length >= 3, 'la luz entra por la puerta');
  t = await tablero(page);
  assert.deepEqual(t.bran, [1, 2]);
  await arrastra(page, t.peana, t.losa(3, 2));
  await hasta(enLosa(3, 2));
  assert.deepEqual(errores, []);
  await context.close();
});

test('Si Bran no puede moverse, la mesa dice por qué', async () => {
  const { page, context, errores, leer, hasta } = await mesa('velas');
  const { r } = await leer();
  await page.mouse.click(r.puerta.x, r.puerta.y);
  await hasta("c.fase === 'bran'");
  await page.waitForTimeout(900);
  let t = await tablero(page);
  await arrastra(page, t.peana, t.losa(3, 2));
  await hasta(enLosa(3, 2));
  await page.waitForTimeout(900);
  t = await tablero(page);
  await arrastra(page, t.peana, t.losa(4, 2));
  await page.getByText('No te quedan pasos').waitFor({ timeout: 4000 });
  await page.locator('#end-turn').click();
  await page.waitForFunction(
    () => ['riesgo', 'defensa', 'herida'].includes(JSON.parse(render_game_to_text()).bran.cantera.fase),
    null,
    { timeout: 20000 }
  );
  await page.waitForTimeout(600);
  t = await tablero(page);
  await arrastra(page, t.peana, t.losa(3, 1));
  await page.getByText(/^(Te atacan|Recoge antes)/).first().waitFor({ timeout: 4000 });
  assert.deepEqual((await tablero(page)).bran, [3, 2]);
  assert.deepEqual(errores, []);
  await context.close();
});

for (const [nombre, width, height] of [
  ['vertical', 390, 844],
  ['apaisado', 844, 390],
])
  test('En el móvil ' + nombre + ' se anda y se abre con el dedo', async () => {
    const { page, context, errores, leer, hasta } = await mesa('velas', {
      viewport: { width, height },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
    });
    const caja = await page.locator('#luz-farol').boundingBox();
    assert.ok(caja.width >= 44 && caja.height >= 44);
    assert.ok(caja.x >= 0 && caja.x + caja.width <= width + 1);
    const t = await tablero(page);
    // Bran y su farol se cogen por separado.
    assert.notEqual(
      await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, t.peana),
      'luz-farol'
    );
    await page.touchscreen.tap(t.peana.x, t.peana.y);
    await hasta('r.elegido');
    const p = t.losa(0, 1);
    await page.touchscreen.tap(p.x, p.y);
    await hasta(enLosa(0, 1));
    await page.waitForTimeout(700);
    const { r } = await leer();
    await page.touchscreen.tap(r.puerta.x, r.puerta.y);
    await hasta('r.abierta');
    assert.deepEqual(errores, []);
    await context.close();
  });

// Una ventana baja con pantalla táctil.
test('Con el dedo la luz cae en la losa que se toca', async () => {
  const { page, context, errores, leer, hasta } = await mesa('velas', {
    viewport: { width: 1280, height: 640 },
    hasTouch: true,
  });
  const cdp = await context.newCDPSession(page);
  const dedo = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 0 }],
    });
  // Dejar el dedo quieto sobre una pieza no abre el menú del navegador.
  assert.deepEqual(
    await page.evaluate(() =>
      ['#luz-farol', '.table-die', '[data-gear="axe"] button.die-bunk', '.card-handle'].filter(
        (q) =>
          document
            .querySelector(q)
            .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
      )
    ),
    []
  );
  const caja = await page.locator('#luz-farol').boundingBox();
  assert.ok(caja.width >= 44 && caja.height >= 44);
  const lado = await page.evaluate(
    () => JSON.parse(render_game_to_text()).relieve.puertas[0].screen.k
  );
  for (const y of [2, 1, 3]) {
    await page.waitForTimeout(800);
    const { c, r } = await leer(),
      b = centro(c),
      p = { x: b.x - lado, y: b.y + (y - 2) * lado * 0.8 };
    await dedo('touchStart', r.farol.x, r.farol.y);
    for (let i = 1; i <= 10; i++) {
      await dedo(
        'touchMove',
        r.farol.x + ((p.x - r.farol.x) * i) / 10,
        r.farol.y + ((p.y - r.farol.y) * i) / 10
      );
      await page.waitForTimeout(20);
    }
    await dedo('touchEnd');
    await hasta('Array.isArray(r.sitio) && !r.enMano');
    assert.deepEqual((await leer()).r.sitio, [0, y]);
    await page.waitForTimeout(800);
    const suelo = (await leer()).r.farol;
    await page.touchscreen.tap(suelo.x, suelo.y);
    await hasta("r.sitio === 'bran' && !r.enMano");
  }
  assert.deepEqual(errores, []);
  await context.close();
});

test('Una peana que ya no está no apaga la mesa', async () => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text());
  });
  await page.route('**/api/salas/**', async (ruta) => {
    try {
      const respuesta = await ruta.fetch();
      const cuerpo = await respuesta.json();
      const v = cuerpo.table?.cantera?.velas;
      if (v)
        v.portes = [
          { id: 'ausente', luz: 'farol', alcance: 2.5, vision: true, x: 4, y: 2, size: 0.5 },
        ];
      await ruta.fulfill({ response: respuesta, json: cuerpo });
    } catch {
      // La página se cierra con una consulta en curso.
    }
  });
  await page.goto(enlace('velas'));
  await page.waitForFunction(
    () => {
      try {
        const s = JSON.parse(render_game_to_text()).relieve;
        return s?.velas && !s.ajustando;
      } catch {
        return false;
      }
    },
    null,
    { timeout: 30000 }
  );
  await page.waitForTimeout(800);
  assert.deepEqual(errores, []);
  await context.close();
});

test('La luz va clavada a la peana mientras se arrastra', async () => {
  const { page, context, errores, leer } = await mesa('velas');
  assert.equal((await leer()).r.luces[0] > 0.8, true);
  await page.evaluate(() => {
    window.__retraso = [];
    const mira = () => {
      window.__retraso.push(JSON.parse(render_game_to_text()).relieve.velas.retraso);
      window.__mira = requestAnimationFrame(mira);
    };
    mira();
  });
  const t = await tablero(page);
  await page.mouse.move(t.peana.x, t.peana.y);
  await page.mouse.down();
  for (const [x, y] of [[0, 0], [1, 4], [0, 3], [1, 0]]) {
    const p = t.losa(x, y);
    await page.mouse.move(p.x, p.y, { steps: 7 });
  }
  await page.mouse.up();
  await page.waitForTimeout(500);
  const retraso = await page.evaluate(() => (cancelAnimationFrame(window.__mira), window.__retraso));
  assert.ok(retraso.length > 20);
  assert.equal(Math.max(...retraso), 0, 'ni un fotograma de retraso');
  assert.deepEqual(errores, []);
  await context.close();
});

test('El farol cuelga de la ficha y se puede dejar en una losa', async () => {
  const { page, context, errores, leer, hasta } = await mesa('velas');
  const ficha = await page.locator('#player-mat').boundingBox();
  let { c, r } = await leer();
  assert.equal(cd(c), 7, 'la luz no toca el escudo');
  assert.ok(r.farol.x < ficha.x && r.tea.x < ficha.x + 4, 'cuelgan a la izquierda de la ficha');
  const escudo = await page.locator('[data-gear="shield"]').boundingBox();
  assert.ok(r.farol.x + r.farol.ancho / 2 < escudo.x, 'nada tapa el escudo');
  const t = await tablero(page);
  await arrastra(page, r.farol, t.losa(0, 2));
  await hasta('Array.isArray(r.sitio) && !r.enMano');
  ({ c, r } = await leer());
  assert.deepEqual([r.sitio, cd(c)], [[0, 2], 7]);
  await page.waitForTimeout(1200);
  ({ r } = await leer());
  await page.mouse.click(r.farol.x, r.farol.y);
  await hasta("r.sitio === 'bran' && !r.enMano");
  assert.deepEqual(errores, []);
  await context.close();
});

test('La antorcha se enciende de un toque y llega más lejos', async () => {
  const { page, context, errores, leer, hasta } = await mesa('velas');
  let { r } = await leer();
  await page.mouse.click(r.puerta.x, r.puerta.y);
  await hasta("c.fase === 'bran' && !r.moviendo");
  await page.waitForTimeout(500);
  const ve = async () => (await leer()).r.losas.filter((l) => l[2] === 'vista').length;
  const antes = await ve();
  ({ r } = await leer());
  await page.mouse.click(r.tea.x, r.tea.y);
  await hasta('r.antorcha.arde && !r.moviendo');
  assert.ok((await ve()) > antes, 'se ven más losas que con el farol');
  await page.waitForFunction(() => window.velasDeMesa.llamarada);
  assert.equal(await page.locator('#muestra-moneda').count(), 0);
  assert.equal(await page.evaluate(() => JSON.parse(render_game_to_text()).relieve.acabadoPeana), 'patina');
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource')
    .some(r => r.name.includes('/fuego.webp'))), false);
  await page.waitForTimeout(500);
  ({ r } = await leer());
  await page.mouse.click(r.tea.x, r.tea.y);
  await hasta('!r.antorcha.arde');
  await page.waitForFunction(() => !window.velasDeMesa.llamarada);
  assert.deepEqual(errores, []);
  await context.close();
});

test('De quien no se ve no se dice nada', async () => {
  const { page, context, errores, leer } = await mesa('velas');
  const barra = await page.locator('#orden-cantera').innerText();
  assert.doesNotMatch(barra, /arquero|lancero|goblin|oscuridad/i);
  assert.doesNotMatch(await page.locator('body').innerText(), /en la oscuridad|acecha/i);
  const { r } = await leer();
  assert.equal('acechan' in r, false);
  assert.deepEqual(errores, []);
  await context.close();
});

test('El brasero de al lado se enciende de un toque', async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errores = [], ordenes = [];
  page.on('pageerror', (e) => errores.push(e.message));
  // Se escenifica un turno de Bran junto al primer brasero.
  await page.route('**/api/salas/**', async (ruta) => {
    try {
      const orden = ruta.request().postDataJSON?.();
      if (orden?.op === 'vela.llevar') ordenes.push([orden.a, orden.i]);
      const respuesta = await ruta.fetch();
      const cuerpo = await respuesta.json();
      const t = cuerpo.table, v = t?.cantera?.velas;
      if (v) {
        const [bran, arquero] = t.actors;
        t.cantera.fase = 'bran'; t.active = 'bran';
        Object.assign(bran, { x: 3, y: 2 }); Object.assign(arquero, { x: 6, y: 1 });
        Object.assign(v, {
          sitio: 'bran', abierta: true, apagada: false, portes: [],
          velados: t.actors.slice(1).map((a) => a.id), vistas: [[2, 2], [3, 2], [4, 2], [4, 1], [3, 1]],
        });
      }
      await ruta.fulfill({ response: respuesta, json: cuerpo });
    } catch {
      // La página se cierra con una consulta en curso.
    }
  });
  await page.goto(enlace('velas'));
  const boton = page.locator('#brasero-0');
  await boton.waitFor({ state: 'visible', timeout: 30000 });
  assert.equal(await page.locator('#brasero-1').isHidden(), true, 'el otro queda lejos');
  await page.waitForTimeout(900);
  assert.match(await page.locator('#cantera').innerText(), /Toca el brasero/i);
  await boton.click();
  await page.waitForTimeout(500);
  assert.deepEqual(ordenes, [['brasero', 0]]);
  assert.deepEqual(errores, []);
  await context.close();
});

test('El hogar, la vela y la tea se separan en el modelo que recibe WebGL', async () => {
  const fuentes = vm.runInNewContext(
    fs.readFileSync(path.join(dir, 'esculturas.js'), 'utf8') + '\nesculturasVelada',
    {
      catalogoEsculturas: {},
      visualDirty: false,
      fetch: async (url) => {
        const dato = fs.readFileSync(path.join(dir, 'estudio', path.basename(url)));
        return {
          ok: true,
          arrayBuffer: async () => dato.buffer.slice(dato.byteOffset, dato.byteOffset + dato.length),
        };
      },
    }
  );
  for (const [modelo, esperados] of [
    ['brasero', [[241, 242], [243, 247], [243, 245]]],
    ['luces', [[241, 242], [241, 242, 247, 249], [246], [253], [252]]],
  ]) {
    const { modelos } = await fuentes.cargar({ modelo, capas: esperados.length, atlas: [] });
    modelos.forEach(({vertices}, capa) => {
      const materiales = new Set();
      for (let i = 0; i < vertices.length; i += 9) materiales.add(vertices[i + 8]);
      assert.deepEqual([...materiales].sort(), esperados[capa], modelo + ' · capa ' + capa);
    });
  }
  const registro = JSON.parse(fs.readFileSync(path.join(dir, 'texturas.json')));
  assert.ok(!registro.estudio.includes('fuego.webp'));
});

test('Ritmo del fuego en reposo, ahorro de energía y movimiento reducido', () => {
  let ms = 100;
  const mesa = {
    ladoMaximo: 8,
    document: { hidden: false },
    performance: { now: () => ms },
    reduced: { matches: false },
    fuegoDeMesa: { fires: false },
    velasDeMesa: { arde: true, llamarada: false },
  };
  const aire = vm.runInNewContext(
    fs.readFileSync(path.join(dir, 'terrenos.js'), 'utf8') + '\nrelieveDeZonas',
    mesa
  );
  const check = (economico, software, antes, despues) => {
    aire.breeze(economico, software);
    const inicio = ms;
    ms = inicio + antes;
    assert.equal(aire.takesAir, false);
    ms = inicio + despues;
    assert.equal(aire.takesAir, true);
  };
  check(false, false, 65, 83); // Farol
  mesa.velasDeMesa.llamarada = true;
  check(false, false, 18, 32); // Segundo refresco, con 1 ms de margen
  check(true, false, 34, 49);
  check(false, true, 100, 150);
  mesa.document.hidden = true;
  assert.equal(aire.takesAir, false);
  mesa.document.hidden = false;
  mesa.reduced.matches = true;
  assert.equal(aire.breeze(false, false), 0);
  ms += 1000;
  assert.equal(aire.takesAir, false);
  mesa.reduced.matches = false;
  mesa.velasDeMesa.arde = false;
  mesa.velasDeMesa.llamarada = false;
  assert.equal(aire.takesAir, false);
});

test('Fuera de su enlace el módulo no existe', () => {
  const cargar = (search) => {
    const mundo = {
      URLSearchParams,
      location: { search },
      document: { documentElement: { dataset: {} } },
      ladoMaximo: 26,
      localStorage: { getItem: () => null },
    };
    vm.runInNewContext(
      fs.readFileSync(path.join(dir, 'velas.js'), 'utf8'),
      mundo
    );
    return mundo;
  };
  for (const search of ['', '?ficha=bran', '?ficha=bran&combate=goblins']) {
    const mundo = cargar(search);
    assert.equal(mundo.velasDeMesa, undefined);
    assert.deepEqual(mundo.document.documentElement.dataset, {});
  }
  const noche = cargar('?ficha=bran&combate=velas').velasDeMesa;
  assert.match(noche.shader.fragDecl, /uniform vec4 velas/);
});

test('La loseta oculta sólo depende de las medidas del tablero', () => {
  const mundo = { URLSearchParams, location: { search: '' }, document: {} };
  vm.runInNewContext(
    fs.readFileSync(path.join(dir, 'velas.js'), 'utf8') +
      ';this.carta = cartaDelCielo;',
    mundo
  );
  const trazos = (cols, rows) => {
    const pasos = [];
    const pluma = () =>
      new Proxy({}, {
        get: (_, k) => (...v) => pasos.push([k, ...v]),
        set: (_, k, v) => pasos.push([k, v]),
      });
    mundo.carta.trazar(pluma(), pluma(), cols, rows, 100);
    return JSON.stringify(pasos);
  };
  // Si cambiara con la sala, el dibujo delataría lo que hay debajo.
  assert.equal(trazos(8, 6), trazos(8, 6));
  assert.notEqual(trazos(8, 6), trazos(8, 5));
  assert.equal(mundo.carta.trazar.length, 5);
});

test('Las demás mesas no reciben nada de esta noche', async () => {
  const { page, context, errores, leer } = await mesa('goblins');
  const { c, r } = await leer();
  assert.equal(r, undefined);
  assert.equal(c.velas, undefined);
  assert.equal(await page.locator('.luz-contacto, #vela-puerta').count(), 0);
  assert.deepEqual(errores, []);
  await context.close();
});
