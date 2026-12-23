// node --test scripts/test_velada_dragon.cjs
// Con VELADA_URL y Playwright, comprobar además los gestos en la mesa real.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const dir = path.join(__dirname, '../services/patio-de-ceniza/relieve');
const dragon = new vm.Script(
  fs.readFileSync(path.join(dir, 'dragon.js'), 'utf8')
);

function banco(
  search,
  piedrasDeMesa = { dragon: 'dragon.webp' },
  centroDeMesa
) {
  const view = { cols: 6, rows: 4 };
  const ctx = {
    URLSearchParams,
    location: { search },
    piedrasDeMesa,
    centroDeMesa,
    view,
  };
  dragon.runInNewContext(ctx);
  return ctx;
}

test('la prueba es local y respeta el centro anterior, incluso si falta el material', () => {
  const existente = { cual: 'agua' };
  assert.equal(banco('').centroDeMesa, undefined);
  assert.equal(banco('?centro=dragon', {}).centroDeMesa, undefined);
  assert.equal(
    banco('?centro=agua', undefined, existente).centroDeMesa,
    existente
  );
  const c = banco('?centro=dragon&trazo=__proto__').centroDeMesa;
  assert.equal(c.trazo, 'viento');
  assert.equal(c.mineral, 'dragon');
  assert.ok(!c.muestra);
  assert.ok(
    JSON.parse(
      fs.readFileSync(path.join(dir, 'texturas.json'))
    ).minerales.includes(c.mineral)
  );
  assert.ok(fs.existsSync(path.join(dir, c.mineral + '.webp')));
});

test('en las tres tallas el ojo libra las juntas y las esquinas quedan fuera del centro', () => {
  const { centroDeMesa: c, view } = banco('?centro=dragon&muestra=dragon');
  const valores = {};
  const u = { orfebre: 'talla', encaje: 'troquel' };
  const gl = {
    uniform3f(k, ...v) {
      valores[k] = v;
    },
    uniform3fv(k, v) {
      valores[k] = v;
    },
  };
  const margen = (n) => Math.abs(n - Math.round(n));
  for (const [i, trazo] of ['viento', 'ceniza', 'marfil'].entries()) {
    assert.equal(c.trazo, trazo);
    for (let cols = 2; cols <= 26; cols++)
      for (let rows = 2; rows <= 26; rows++) {
        Object.assign(view, { cols, rows });
        const radio = c.radio(view);
        c.enviar(gl, u);
        const [d, cos, sin] = valores.troquel;
        const donde = trazo + ' ' + cols + '×' + rows;
        assert.equal(valores.talla[0], i);
        assert.ok(Math.abs(Math.hypot(cos, sin) - 1) < 1e-10, donde);
        const x = cols / 2 + d * (-0.313 * cos + 0.216 * sin),
          y = rows / 2 + d * (-0.313 * sin - 0.216 * cos);
        assert.ok(Math.min(margen(x), margen(y)) > 0.08, donde);
        const esquina = Math.min(0.71, 0.19 * Math.min(cols, rows));
        assert.ok(
          Math.hypot(cols / 2 - esquina, rows / 2 - esquina) > radio,
          donde
        );
        assert.ok(radio >= d * 0.5 && radio <= Math.min(cols, rows) / 2, donde);
        if (cols === 6 && rows === 4) assert.equal(sin, 0);
      }
    c.muestra.alternar();
  }
  assert.equal(c.trazo, 'viento');
});

const url = process.env.VELADA_URL;
test(
  'cambiar de talla con ratón, B y tacto conserva fichas y no recarga la piedra',
  { skip: !url, timeout: 140000 },
  async () => {
    const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
    const browser = await chromium.launch({
      executablePath: process.env.CHROME_PATH || undefined,
      args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'],
    });
    try {
      for (const movil of [false, true]) {
        const p = await browser.newPage({
          viewport: movil
            ? { width: 390, height: 844 }
            : { width: 1280, height: 800 },
          hasTouch: movil,
          isMobile: movil,
          reducedMotion: 'reduce',
        });
        const errores = [],
          recursos = [];
        p.on('pageerror', (e) => errores.push(e.message));
        p.on('console', (e) => {
          if (e.type() === 'error' || /Cámara del Patio/.test(e.text()))
            errores.push(e.text().slice(0, 320));
        });
        p.on('request', (req) => {
          if (/\/(dragon|rosa)\.webp\b/.test(req.url()))
            recursos.push(new URL(req.url()).pathname);
        });
        const estado = () =>
          p.evaluate(() => JSON.parse(render_game_to_text()));
        await p.goto(
          url +
            '/velada/?centro=dragon&muestra=dragon&graficos=' +
            (movil ? 'ahorro' : 'detalle'),
          { waitUntil: 'domcontentloaded' }
        );
        await p.waitForFunction(
          () =>
            window.render_game_to_text &&
            ['cerca', 'lejos'].includes(
              JSON.parse(render_game_to_text()).relieve.losas?.malla
            ),
          null,
          { timeout: 45000 }
        );
        const boton = p.locator('#muestra-pizarra');
        const inicio = await estado();
        const revisar = async (trazo) => {
          await p.waitForFunction(
            (m) => globalThis.centroDeMesa?.trazo === m,
            trazo
          );
          await p.waitForTimeout(320);
          const actual = await estado();
          assert.deepEqual(actual.hero.cell, inicio.hero.cell);
          assert.deepEqual(actual.foe.cell, inicio.foe.cell);
          assert.deepEqual(actual.relieve.losas, inicio.relieve.losas);
          assert.match(
            (await boton.getAttribute('aria-label')).toLowerCase(),
            new RegExp('^. · ' + trazo)
          );
        };
        await revisar('viento');
        if (movil) await boton.tap();
        else await boton.click();
        await revisar('ceniza');
        if (movil) await boton.tap();
        else await p.keyboard.press('b');
        await revisar('marfil');
        if (movil) await boton.tap();
        else await p.keyboard.press('B');
        await revisar('viento');
        assert.deepEqual(recursos, ['/velada/texturas/dragon.webp']);
        if (!movil) {
          // Un mapa de campaña sustituye la talla entera incluso después de
          // pasar por la malla de distancia en una mesa grande.
          await p.locator('#regla-abrir').click();
          for (const eje of ['cols', 'rows']) {
            await p.locator('#canto-' + eje).press('End');
            await p.waitForFunction(
              (k) =>
                Number(document.getElementById('regla-' + k).value) === 26 &&
                !document.querySelector('#regla-utiles').disabled,
              eje
            );
          }
          await p.waitForFunction(() => {
            const s = JSON.parse(render_game_to_text());
            return (
              s.cells.length === 26 * 26 && s.relieve.losas.malla === 'lejos'
            );
          });
          await p.locator('#regla-bosque').click();
          await p.waitForFunction(() => {
            const { losas, mesa3d } = JSON.parse(render_game_to_text()).relieve;
            return losas.malla === 'original' && mesa3d.ilustracion;
          });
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
        assert.deepEqual(errores, []);
        await p.context().close();
      }
    } finally {
      await browser.close();
    }
  }
);
