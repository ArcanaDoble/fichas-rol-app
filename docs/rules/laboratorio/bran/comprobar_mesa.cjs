// Prueba optativa del archivo producido por empaquetar.cjs.
// Usar Playwright local o apuntar PLAYWRIGHT_DIR a la instalación de la herramienta.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const pw = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const raiz = path.resolve(__dirname, '../../../..');
const url = pathToFileURL(path.join(raiz, 'output/Velada-Bran.html')).href;
const salida = path.join(raiz, 'output/laboratorio/bran/navegador');
fs.mkdirSync(salida, { recursive: true });
const cell = (p) => '[data-pos="' + p + '"]';
const dado = (id) => '[data-id="' + id + '"]';
const sobre = (id) => '[data-placed="' + id + '"]';
const act = (id, v = '') =>
  '[data-act="' + id + '"]' + (v ? '[data-val="' + v + '"]' : '');
async function revisar(motor, tactil) {
  const pref = motor + (tactil ? '-tacto' : '-raton');
  const browser = await pw[motor].launch();
  try {
    const p = await browser.newPage({
      viewport: tactil
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
      hasTouch: tactil,
      ...(motor === 'chromium' && tactil ? { isMobile: true } : {}),
      locale: 'es-ES',
    });
    p.setDefaultTimeout(5200);
    const fallos = [];
    p.on('pageerror', (err) => fallos.push(String(err)));
    p.on('console', (m) => {
      if (m.type() === 'error') fallos.push(m.text());
    });
    p.on('request', (req) => {
      if (/^https?:/.test(req.url()))
        fallos.push('Petición fuera del archivo ' + req.url());
    });
    await p.goto(url);
    await p.waitForSelector('#espera', { state: 'hidden' });
    const estado = () =>
      p.evaluate(() => JSON.parse(window.render_game_to_text()));
    const avanza = () => p.evaluate(() => window.advanceTime(540));
    const loc = (x) => p.locator(x).first();
    const tocar = async (sel) => {
      if (tactil) await loc(sel).tap();
      else await loc(sel).click();
      await avanza();
    };
    const orden = (id, v) => tocar(act(id, v));
    const ir = (pos) => tocar(cell(pos));
    const foto = async (tag) => {
      await avanza();
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1
        ),
        pref + ' desbordamiento en ' + tag
      );
      await p.screenshot({
        path: path.join(salida, pref + '-' + tag + '.png'),
        fullPage: true,
      });
    };
    const cdp =
      tactil && motor === 'chromium'
        ? await p.context().newCDPSession(p)
        : null;
    const centro = async (sel) => {
      const b = await loc(sel).boundingBox();
      assert(b, sel);
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };
    const arrastrar = async (desde, hasta) => {
      const a = await centro(desde),
        b = await centro(hasta);
      if (!tactil) {
        await p.mouse.move(a.x, a.y);
        await p.mouse.down();
        await p.mouse.move(b.x, b.y, { steps: 8 });
        await p.mouse.up();
      } else if (cdp) {
        const gesto = (type, punto) =>
          cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: punto ? [punto] : [],
          });
        await gesto('touchStart', a);
        for (let i = 1; i <= 6; i++)
          await gesto('touchMove', {
            x: a.x + ((b.x - a.x) * i) / 6,
            y: a.y + ((b.y - a.y) * i) / 6,
          });
        await gesto('touchEnd');
      } else
        throw Error(
          'Se requiere Chromium para automatizar el gesto táctil continuo.'
        );
      await avanza();
    };
    const asignar = async (id, pos) => {
      await tocar(dado(id));
      await ir(pos);
    };
    await foto('inicio');
    await arrastrar(cell('A2'), cell('C2'));
    assert.equal((await estado()).fichas[0].pos, 'D2');
    await orden('deshacer');
    assert.equal((await estado()).pos, 'B2');
    await ir('C2');
    await arrastrar(act('espada'), cell('D1'));
    assert.equal((await estado()).fase, 'reparto');
    await foto('mandoble');
    await arrastrar(dado('a4'), cell('D1'));
    await arrastrar(sobre('a4'), cell('D3'));
    assert.equal((await estado()).dados[0].donde, 'sur');
    await arrastrar(sobre('a4'), '#cubilete');
    assert.equal((await estado()).dados[0].donde, 'mano');
    await asignar('a4', 'D1');
    await tocar(dado('a2'));
    await tocar(sobre('a4'));
    assert.deepEqual(
      (await estado()).dados.slice(0, 2).map((d) => d.donde),
      ['norte', 'norte']
    );
    await orden('deshacer');
    await orden('deshacer');
    for (const [id, destino] of [
      ['a4', 'D1'],
      ['a2', 'D3'],
      ['filo-0-0', 'D1'],
      ['filo-1-0', 'D3'],
    ])
      await asignar(id, destino);
    await foto('reparto');
    for (const [id, pos] of [
      ['a4', 'D1'],
      ['a2', 'D3'],
      ['filo-0-0', 'D1'],
      ['filo-1-0', 'D3'],
    ]) {
      const a = await centro(sobre(id));
      const b = await loc(cell(pos)).boundingBox();
      assert(
        a.x >= b.x &&
          a.x <= b.x + b.width &&
          a.y >= b.y &&
          a.y <= b.y + b.height
      );
    }
    await orden('resolver');
    assert.equal((await estado()).fin.ok, true);
    await orden('deshacer');
    assert.equal((await estado()).fase, 'reparto');
    await tocar(sobre('a4'));
    assert(await loc(act('resolver')).isDisabled());
    await orden('cambiar', 'no');
    await ir('C2');
    assert((await estado()).duelo);
    await foto('duelo');
    await orden('sala', 'desvio');
    await ir('C1');
    assert((await estado()).dentroDelAlcance);
    await orden('colocar');
    await arrastrar(cell('D1'), cell('C1'));
    assert.deepEqual((await estado()).formacion, ['C2', 'C1', 'D2']);
    await ir('C2');
    await ir('C1');
    assert.deepEqual((await estado()).formacion, ['C1', 'C2', 'D2']);
    await orden('deshacer');
    await orden('caminos');
    await foto('colocar');
    await orden('sortear');
    assert.notDeepEqual((await estado()).formacion, ['C1', 'C2', 'D3']);
    await orden('deshacer');
    await orden('confirmar');
    assert.deepEqual((await estado()).formacion, ['C1', 'C2', 'D3']);
    await ir('C3');
    assert((await estado()).dentroDelAlcance);
    await orden('cambiar', 'si');
    await ir('C2');
    assert((await estado()).empujo);
    await orden('registro');
    await tocar('summary');
    assert.match((await estado()).dialogo, /Con Arrollar · C2, C3/);
    await foto('alcance');
    await orden('revivir', '0');
    assert.equal((await estado()).sala, 'brecha');
    assert.deepEqual((await estado()).formacion, ['C2', 'D1', 'D3']);
    assert.equal((await estado()).pos, 'A2');
    await orden('sala', 'carro');
    await orden('cadena', 'si');
    await ir('C2');
    assert.equal((await estado()).pos, 'A2');
    await foto('cadena');
    await orden('cadena', 'no');
    await ir('C2');
    assert((await estado()).fin.ok);
    await orden('sala', 'verja');
    await foto('verja');
    await arrastrar(cell('A2'), cell('C2'));
    assert((await estado()).placaActiva);
    await arrastrar(dado('a4'), cell('D1'));
    await arrastrar(act('hacha'), cell('D1'));
    await foto('verja-dilema');
    await orden('terminar');
    assert.equal((await estado()).fase, 'defensa');
    await arrastrar(dado('a2'), cell('C2'));
    await foto('virote');
    await orden('defender');
    assert.equal((await estado()).hp, 8);
    assert((await estado()).fin.ok);
    assert.equal((await estado()).fichas[0].hp, 1);
    await orden('deshacer');
    await orden('deshacer');
    await orden('deshacer');
    await asignar('a2', 'D2');
    await orden('hacha');
    assert.equal((await estado()).hp, 7);
    assert((await estado()).fin.ok);
    assert.equal((await estado()).fichas[0].hp, 0);
    await orden('cambiar', 'no');
    await ir('B2');
    await asignar('a2', 'C2');
    await orden('hacha');
    await ir('C2');
    await asignar('a4', 'D1');
    await orden('hacha');
    assert((await estado()).fin.ok);
    assert(!(await estado()).empujo);
    await foto('verja-sin');
    await orden('sala', 'cuerno');
    await foto('flecha1');
    await arrastrar(dado('a6'), cell('A2'));
    await ir('B2');
    await arrastrar(dado('a4'), cell('C2'));
    await asignar('f1', 'C2');
    await foto('furia');
    await arrastrar(act('hacha'), cell('C2'));
    assert.equal((await estado()).presion, 12);
    await arrastrar(dado('a2'), cell('B2'));
    await foto('defensa');
    await orden('defender');
    assert.equal((await estado()).hp, 1);
    assert((await estado()).fin.ok);
    await orden('repetir');
    await orden('entrada');
    await ir('C2');
    for (const id of ['a4', 'f1', 'f2']) await asignar(id, 'D2');
    await orden('hacha');
    await asignar('a2', 'C2');
    await orden('defender');
    assert.equal((await estado()).hp, 0);
    assert(!(await estado()).fin.ok);
    await foto('dos-rojos');
    for (const modo of ['B', 'M']) {
      await orden('modo', modo);
      await orden('aceptar');
      await orden('entrada');
      await ir('C2');
      await asignar('a4', 'D2');
      await asignar('f1', 'D2');
      await orden('hacha');
      if (modo === 'B') {
        assert.equal((await estado()).fichas[0].hp, 1);
        await asignar('a2', 'D2');
        await orden('hacha');
      } else await asignar('a2', 'C2');
      await orden('defender');
      assert.equal((await estado()).hp, modo === 'B' ? 1 : 2);
      assert((await estado()).fin.ok);
      await foto('resultado-' + modo);
    }
    await orden('primero', 'si');
    assert(!(await estado()).dados.some((d) => d.tipo === 'furia'));
    await orden('tiradas');
    await orden('azar');
    const seed = (await estado()).semilla;
    assert(seed);
    await ir('B2');
    await orden('repetir');
    assert.equal((await estado()).semilla, seed);
    assert.equal((await estado()).pos, 'A2');
    await orden('reglas');
    await foto('reglas');
    await p.keyboard.press('Escape');
    await loc('#libro').waitFor({ state: 'hidden' });
    await orden('tiradas');
    await orden('fijas');
    assert.equal((await estado()).semilla, 0);
    if (!tactil) {
      await ir('B2');
      await p.keyboard.press('Control+z');
      assert.equal((await estado()).pos, 'A2');
      await p.keyboard.press('f');
      await p.waitForFunction(() => !!document.fullscreenElement);
      await p.keyboard.press('f');
      await p.waitForFunction(() => !document.fullscreenElement);
    } else {
      await p.setViewportSize({ width: 844, height: 390 });
      await ir('B2');
      await foto('apaisado');
      assert.equal((await estado()).pos, 'B2');
      // En un teléfono corto la mano y el destino deben caber antes de
      // empezar a arrastrar. Un tap de Playwright los desplazaría a la vista.
      for (const [width, height] of [
        [320, 568],
        [568, 320],
        [375, 667],
        [640, 360],
      ]) {
        await p.setViewportSize({ width, height });
        await orden('sala', 'verja');
        await orden('repetir');
        await p.evaluate(() => window.scrollTo(0, 0));
        await arrastrar(cell('A2'), cell('C2'));
        const cabe = async (sel) => {
          const b = await loc(sel).boundingBox();
          assert(
            b &&
              b.y >= 0 &&
              b.y + b.height <= height &&
              b.x >= 0 &&
              b.x + b.width <= width,
            sel + ' fuera de la vista en ' + width + ' × ' + height
          );
        };
        await cabe(dado('a4'));
        await arrastrar(dado('a4'), cell('D1'));
        await cabe(cell('D1'));
        await cabe(act('hacha'));
        await arrastrar(act('hacha'), cell('D1'));
        assert.equal((await estado()).fichas[1].hp, 0);
        assert.equal(await p.evaluate(() => window.scrollY), 0);
        await foto('paso-' + width);
      }
    }
    assert.deepEqual(fallos, []);
    console.log(
      pref + ' · pruebas terminadas sin errores ni peticiones de red.'
    );
  } finally {
    await browser.close();
  }
}
(async () => {
  await revisar('chromium', false);
  await revisar('chromium', true);
  await revisar('firefox', false);
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
