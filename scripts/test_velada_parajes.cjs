// node --test scripts/test_velada_parajes.cjs
// VELADA_URL apunta a una instancia de ensayo para probar también el tablero 3D.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const dir = path.join(__dirname, '../services/patio-de-ceniza/relieve');
const guion = new vm.Script(
  fs.readFileSync(path.join(dir, 'parajes.js'), 'utf8')
);
const placas = [
  'claro',
  'calzada',
  'rastro',
  'hielo',
  'roca',
  'lava',
  'ruinas',
];
const piedrasDeMesa = Object.fromEntries(
  require(path.join(dir, 'texturas.json')).minerales.map((k) => [
    k,
    k + '.webp',
  ])
);
function banco(search, opciones = {}) {
  const ctx = {
    URLSearchParams,
    location: { search },
    piedrasDeMesa,
    view: { cols: 6, rows: 4 },
    relieveDeZonas: { paper: (k) => k },
    ...opciones,
  };
  guion.runInNewContext(ctx);
  return ctx;
}
test('sin petición explícita, con otro centro o sin material conserva la mesa original', () => {
  for (const busqueda of [
    '',
    '?muestra=suelos',
    '?suelo=__proto__',
    '?suelo=dragon',
  ])
    assert.equal(banco(busqueda).centroDeMesa, undefined);
  const c = { cual: 'dragon' };
  assert.equal(banco('?suelo=roca', { centroDeMesa: c }).centroDeMesa, c);
  assert.equal(
    banco('?suelo=roca', { piedrasDeMesa: {} }).centroDeMesa,
    undefined
  );
  assert.ok(!banco('?suelo=roca').centroDeMesa.muestra);
  const m = banco('?suelo=claro&muestra=suelos').centroDeMesa;
  for (const k of placas) {
    const mineral = 'suelo-' + k;
    assert.equal(m.terreno(), mineral);
    assert.equal(m.resumen.suelo, k);
    const archivo = fs.readFileSync(path.join(dir, piedrasDeMesa[mineral]));
    assert.equal(archivo.toString('ascii', 8, 12), 'WEBP');
    m.muestra.alternar();
  }
  assert.equal(m.terreno(), 'suelo-claro');
  m.muestra.alternar(true);
  assert.equal(m.terreno(), 'suelo-ruinas');
});
test('la descarga retrasada de una lámina no deja un hueco ni sustituye una elección más reciente', () => {
  const listas = new Set(['suelo-claro']);
  const { centroDeMesa: c } = banco('?suelo=claro&muestra=suelos', {
    relieveDeZonas: { paper: (k) => (listas.has(k) ? k : undefined) },
  });
  assert.equal(c.terreno(), 'suelo-claro');
  c.muestra.alternar();
  assert.equal(c.terreno(), 'suelo-claro');
  assert.equal(c.resumen.suelo, 'claro');
  c.muestra.alternar();
  listas.add('suelo-rastro');
  assert.equal(c.terreno(), 'suelo-rastro');
  listas.add('suelo-calzada');
  assert.equal(c.terreno(), 'suelo-rastro');
  assert.equal(c.resumen.suelo, 'rastro');
});
test('la espiral y el ojo evitan las juntas en los dos sentidos de las 625 retículas', () => {
  for (const [k, x, y] of [
    ['roca', 720, 514],
    ['ruinas', 632, 399],
  ]) {
    const { centroDeMesa: c, view } = banco('?suelo=' + k);
    c.terreno();
    let encuadre;
    const gl = {
      uniform3f() {},
      uniform4f(_, ...v) {
        encuadre = v;
      },
    };
    const distancia = (n) => Math.abs(n - Math.round(n));
    for (let cols = 2; cols <= 26; cols++)
      for (let rows = 2; rows <= 26; rows++) {
        Object.assign(view, { cols, rows });
        c.enviar(gl, {});
        const [ax, ay, dx, dy] = encuadre;
        const w = Math.max(cols, rows),
          h = Math.min(cols, rows);
        const donde = k + ' ' + cols + '×' + rows;
        assert.ok(Math.abs(w / ax / (h / ay) - 1.5) < 1e-8, donde);
        const fx = x / 1536 - 0.5 + dx,
          fy = y / 1024 - 0.5 + dy;
        // El detalle se mantiene en el tramo central, de escala constante.
        assert.ok(Math.max(Math.abs(fx), Math.abs(fy)) <= 0.17, donde);
        const px = w * (0.5 + fx / ax),
          py = h * (0.5 + fy / ay);
        assert.ok(Math.min(distancia(px), distancia(py)) > 0.11, donde);
      }
  }
});

const url = process.env.VELADA_URL;
test(
  'la mesa real alterna materiales, mantiene las piezas y cede el sitio al mapa ilustrado',
  { skip: !url, timeout: 240000 },
  async () => {
    const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
    const browser = await chromium.launch({
      executablePath: process.env.CHROME_PATH || undefined,
      args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'],
    });
    try {
      for (const tactil of [false, true]) {
        const p = await browser.newPage({
          viewport: tactil
            ? { width: 390, height: 844 }
            : { width: 1280, height: 800 },
          hasTouch: tactil,
          isMobile: tactil,
          reducedMotion: 'reduce',
        });
        const fallos = [],
          pedidas = [];
        p.on('pageerror', (e) => fallos.push(e.message));
        p.on('console', (e) => {
          if (e.type() === 'error' || /Cámara del Patio|ERROR:/.test(e.text()))
            fallos.push(e.text().slice(0, 320));
        });
        p.on('request', (req) => {
          const recurso = new URL(req.url()).pathname.match(
            /\/suelo-([a-z]+)\.webp$/
          );
          if (recurso) pedidas.push(recurso[1]);
        });
        const leer = () => p.evaluate(() => JSON.parse(render_game_to_text()));
        const boton = p.locator('#muestra-pizarra');
        const abrir = async (query) => {
          await p.goto(url + '/velada/?' + query, {
            waitUntil: 'domcontentloaded',
          });
          await p.waitForFunction(
            () =>
              window.render_game_to_text &&
              ['cerca', 'lejos'].includes(
                JSON.parse(render_game_to_text()).relieve.losas?.malla
              ),
            null,
            { timeout: 56000 }
          );
        };
        if (!tactil) {
          await abrir('graficos=detalle');
          assert.deepEqual(pedidas, []);
          assert.equal(await boton.count(), 0);
        }
        await abrir(
          'suelo=ruinas&muestra=suelos&graficos=' +
            (tactil ? 'ahorro' : 'detalle')
        );
        const antes = await leer();
        async function comprobar(k) {
          await p.waitForFunction(
            (k) => globalThis.centroDeMesa?.resumen.suelo === k,
            k
          );
          const s = await leer();
          assert.deepEqual(s.hero.cell, antes.hero.cell);
          assert.deepEqual(s.foe.cell, antes.foe.cell);
          assert.deepEqual(s.relieve.losas, antes.relieve.losas);
          assert.match(
            (await boton.getAttribute('aria-label')).toLowerCase(),
            new RegExp('^. · ' + k)
          );
        }
        await comprobar('ruinas');
        assert.deepEqual(pedidas, ['ruinas']);
        if (tactil) await boton.tap();
        else await boton.click();
        await comprobar('claro');
        if (tactil) {
          await boton.tap();
          await comprobar('calzada');
          await p.setViewportSize({ width: 844, height: 390 });
          await p.waitForFunction(() => {
            const s = JSON.parse(render_game_to_text());
            return s.cells[0].screen.x < s.cells.at(-1).screen.x;
          });
          await comprobar('calzada');
          assert.deepEqual(pedidas, ['ruinas', 'claro', 'calzada']);
        } else {
          await p.keyboard.press('Shift+b');
          await comprobar('ruinas');
          for (const k of placas) {
            await p.keyboard.press('b');
            await comprobar(k);
          }
          assert.deepEqual(pedidas, ['ruinas', ...placas.slice(0, -1)]);
          await p.locator('#regla-abrir').click();
          await p.locator('#regla-bosque').click();
          await p.waitForFunction(() => {
            const { mesa3d, losas } = JSON.parse(render_game_to_text()).relieve;
            return mesa3d.ilustracion && losas.malla === 'original';
          });
          await boton.waitFor({ state: 'hidden' });
          await p.keyboard.press('b');
          assert.match(await boton.getAttribute('aria-label'), /^G · Ruinas/);
        }
        assert.equal(
          await p.evaluate(() =>
            document
              .querySelector('#mesa-en-volumen')
              .getContext('webgl2')
              .getError()
          ),
          0
        );
        assert.deepEqual(fallos, []);
        await p.context().close();
      }
    } finally {
      await browser.close();
    }
  }
);
