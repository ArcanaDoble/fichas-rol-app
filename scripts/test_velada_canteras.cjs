// node --test scripts/test_velada_canteras.cjs
// VELADA_URL activa también una sala de ensayo local en Chromium.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '../services/patio-de-ceniza/relieve');
const cargar = (nombre) => fs.readFileSync(path.join(dir, nombre), 'utf8');
const perfilTallado = JSON.parse(cargar('loseta.json'));
const catalogo = JSON.parse(cargar('texturas.json'));
const suelos = ['ruinas', 'bosque', 'roca', 'hielo', 'lava'];
const guion = new vm.Script(
  ['esculturas.js', 'canteras.js', 'canteria.js'].map(cargar).join('\n') +
    '\nglobalThis.taller = esculturasVelada;'
);
function puesto(search, extra = {}) {
  const descargas = [];
  const contexto = {
    URLSearchParams,
    location: { search },
    ladoMaximo: 26,
    catalogoEsculturas: {},
    visualDirty: false,
    vec: (...v) => v,
    perfilTallado,
    troquelMandos: {},
    document: { createElement: () => ({ setAttribute() {} }) },
    relieveDeZonas: { paper: (k) => k },
    async fetch(ruta) {
      const nombre = path.basename(ruta);
      assert.ok(catalogo.estudio.includes(nombre));
      descargas.push(nombre);
      const b = fs.readFileSync(path.join(dir, 'estudio', nombre));
      return {
        ok: true,
        arrayBuffer: async () =>
          b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
      };
    },
    descargas,
    ...extra,
  };
  guion.runInNewContext(contexto);
  return contexto;
}

test('la mesa de partida, los fondos pintados y los otros centros no piden tallas', () => {
  for (const busqueda of [
    '',
    '?suelo=ruinas&muestra=suelos',
    '?tablero=futuro',
    '?tablero=__proto__',
    '?tablero=constructor',
  ]) {
    const c = puesto(busqueda);
    assert.equal(c.centroDeMesa, undefined);
    assert.deepEqual(c.descargas, []);
  }
  const previo = { cual: 'dragon' };
  assert.equal(
    puesto('?tablero=hielo', { centroDeMesa: previo }).centroDeMesa,
    previo
  );
});

test('la muestra recorre en ambos sentidos, reutiliza moldes y se retira al poner un mapa', async () => {
  const c = puesto('?tablero=ruinas&muestra=relieve');
  const centro = c.centroDeMesa;
  const { muestra } = centro;
  assert.equal(muestra.anterior, 'E · Lava');
  for (const n of suelos) {
    assert.ok(muestra.nombre.toLowerCase().endsWith(n));
    const receta = centro.elegir(n);
    await c.taller.cargar(receta);
    assert.equal(centro.terreno({}), 'cantera-grano');
    muestra.alternar();
  }
  assert.equal(muestra.nombre, 'A · Ruinas');
  muestra.alternar(true);
  assert.equal(muestra.nombre, 'E · Lava');
  assert.deepEqual(c.descargas, [
    'cantera-ruinas.bin',
    'cantera-roca.bin',
    'cantera-hielo.bin',
    'cantera-lava.bin',
  ]);
  const normal = puesto('?tablero=ruinas');
  const taller = normal.crearCanteria();
  assert.equal(taller.material({}, true, false, 24), null);
  assert.equal(normal.centroDeMesa.resumen.cubierto, true);
  assert.deepEqual(normal.descargas, []);
});

function comprobarIndices({ vertices, elements }) {
  assert.ok(vertices.length > 0 && vertices.length % 9 === 0);
  assert.ok(elements.length > 0 && elements.length % 3 === 0);
  assert.ok(vertices.length / 9 <= 65535);
  assert.ok(vertices.every(Number.isFinite));
  assert.ok(elements.every((i) => i < vertices.length / 9));
}
test('suelo en relieve en primer plano y en una mesa de 26 × 26 con índices de 16 bits', async () => {
  const c = puesto('?tablero=ruinas');
  await c.taller.cargar(c.centroDeMesa.elegir('ruinas'));
  const tallas = c.crearCanteria();
  function recorrer(_, seccion, dibujar, cols, filas) {
    for (let j = 0; j < filas; j++)
      for (let i = 0; i < cols; i++) dibujar(i, j);
  }
  for (const [w, h] of [
    [6, 4],
    [12, 8],
    [26, 26],
  ]) {
    assert.equal(tallas.material({}, false, false, w * h), 'pizarra');
    for (const vertical of [false, true]) {
      const piedra = tallas.lote(w, h, vertical, recorrer).indexed(false, []);
      comprobarIndices(piedra);
      const { vertices: v, elements: e } = piedra;
      const porLosa = v.length / (9 * w * h);
      const porGrupo = e.length / (w * h);
      assert.ok(Number.isInteger(porLosa));
      // El último índice detecta un posible desbordamiento de Uint16.
      assert.equal(e.at(-1), v.length / 9 - 1);
      const alturas = new Set();
      for (let i = 0; i < porLosa; i++)
        if (v[i * 9 + 8] === 11) alturas.add(v[i * 9 + 2]);
      assert.ok(alturas.size > 4);
      assert.ok(Math.max(...alturas) <= 0);
      assert.ok(
        e.every((k, i) => Math.floor(k / porLosa) === Math.floor(i / porGrupo))
      );
    }
  }
});

test('las cuatro esquinas caben en la loseta y reutilizan los índices de Blender al girar el móvil', async () => {
  const c = puesto('?tablero=ruinas');
  const centro = c.centroDeMesa;
  for (const n of suelos) {
    const receta = centro.elegir(n);
    const { modelos } = await c.taller.cargar(receta);
    const textura = centro.terreno({});
    const [primera, ...esquinas] = (receta.piezas ?? [0, 1, 2, 3, 4]).map(
      (i) => modelos[i]
    );
    for (const vertical of [false, true]) {
      const dimensiones = vertical ? [4, 6] : [6, 4];
      // Cuatro casillas dejan el canto de la talla al 96 % de su escala.
      const escala = 0.96;
      const destinos = vertical
        ? [
            [3, 5],
            [3, 0],
            [0, 0],
            [0, 5],
          ]
        : [
            [0, 0],
            [5, 0],
            [5, 3],
            [0, 3],
          ];
      const piezas = [];
      centro.montar(
        {
          mesh(_, make) {
            const m = make.indexed();
            piezas.push(m);
            return { count: m.elements.length };
          },
          add() {},
        },
        textura,
        ...dimensiones,
        vertical
      );
      assert.notEqual(piezas[0].elements, primera.elements);
      esquinas.forEach((molde, i) => {
        const { vertices, elements } = piezas[i + 1];
        // Las esquinas transformadas aún apuntan a los mismos triángulos.
        assert.ok(
          elements === molde.elements,
          n + ' esquina ' + i + ' recortada dos veces'
        );
        assert.equal(vertices.length, molde.vertices.length);
        const [x, y] = destinos[i];
        for (let j = 0; j < vertices.length; j += 9) {
          if (
            Math.floor(vertices[j]) !== x ||
            Math.floor(vertices[j + 1]) !== y
          )
            assert.fail(n + ' esquina descolocada ' + i);
          if (vertices[j + 2] !== Math.fround(molde.vertices[j + 2] * escala))
            assert.fail(n + ' altura alterada en ' + i);
        }
      });
    }
  }
});

test('cada triángulo de la figura y las esquinas pertenece a una sola casilla', async () => {
  const c = puesto('?tablero=ruinas');
  const centro = c.centroDeMesa;
  for (const n of suelos) {
    await c.taller.cargar(centro.elegir(n));
    const grano = centro.terreno({});
    for (const [w, h, vertical] of [
      [6, 4, false],
      [4, 6, true],
      [5, 7, false],
      [2, 2, true],
      [26, 26, false],
    ]) {
      const contexto = n + ' ' + w + '×' + h;
      const claves = new Set();
      const t = {
        mesh(key, make) {
          claves.add(key);
          const m = make.indexed();
          comprobarIndices(m);
          const { vertices: v, elements: e } = m;
          const casillas = new Uint16Array(v.length / 9);
          let altura = 0;
          for (let i = 0; i < v.length; i += 9) {
            const x = v[i],
              y = v[i + 1];
            if (!(x >= 0 && x < w && y >= 0 && y < h))
              assert.fail(contexto + ' toca el marco');
            if (
              Math.abs(x - Math.round(x)) < 0.01699 ||
              Math.abs(y - Math.round(y)) < 0.01699
            )
              assert.fail(contexto + ' invade el bisel');
            casillas[i / 9] = Math.floor(x) + w * Math.floor(y);
            altura = Math.max(altura, v[i + 2]);
          }
          assert.ok(altura > 0.001, contexto + ' sin relieve');
          for (let i = 0; i < e.length; i += 3) {
            const a = casillas[e[i]];
            if (a !== casillas[e[i + 1]] || a !== casillas[e[i + 2]])
              assert.fail(contexto + ' cruza la junta');
          }
          return { count: e.length };
        },
        add(g, tex, v, r, opts) {
          assert.equal(tex, grano);
          assert.equal(opts.tiles, true);
        },
      };
      centro.montar(t, grano, w, h, vertical);
      assert.equal(claves.size, 5, contexto);
      assert.equal(centro.resumen.tablero, n);
      assert.equal(centro.resumen.piezas, 5);
    }
  }
});

const url = process.env.VELADA_URL;
test(
  'la mesa de juego cambia de tablero, levanta la piedra C3 y cede el sitio a la ilustración',
  { skip: !url, timeout: 240000 },
  async () => {
    const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
    const browser = await chromium.launch({
      executablePath: process.env.CHROME_PATH || undefined,
      args: [
        '--ignore-gpu-blocklist',
        '--enable-gpu',
        '--use-angle=gl-egl',
        '--disable-dev-shm-usage',
      ],
    });
    try {
      for (const tactil of [false, true]) {
        const p = await browser.newPage({
          viewport: tactil
            ? { width: 390, height: 844 }
            : { width: 1280, height: 800 },
          isMobile: tactil,
          hasTouch: tactil,
          reducedMotion: 'reduce',
        });
        const errores = [],
          pedidos = [];
        p.on('pageerror', (e) => errores.push(e.message));
        p.on('console', (e) => {
          if (e.type() === 'error' || /Cámara del Patio|ERROR:/.test(e.text()))
            errores.push(e.text().slice(0, 230));
        });
        p.on('request', (req) => {
          const m = new URL(req.url()).pathname.match(
            /\/(cantera-\w+\.bin|suelo-\w+\.webp)$/
          );
          if (m) pedidos.push(m[1]);
        });
        const ver = () => p.evaluate(() => JSON.parse(render_game_to_text()));
        const boton = p.locator('#muestra-pizarra');
        const esperar = async (nombre) => {
          await p
            .waitForFunction(
              (n) => {
                if (!window.render_game_to_text) return false;
                const s = globalThis.centroDeMesa?.resumen;
                const estado = JSON.parse(render_game_to_text()).relieve;
                return (
                  s?.piezas === 5 &&
                  s.tablero === n &&
                  estado?.mesa3d?.solidos > 0 &&
                  ['cerca', 'lejos'].includes(estado.losas?.malla)
                );
              },
              nombre,
              { timeout: 42000 }
            )
            .catch((e) => {
              throw Error([e.message, ...errores].join(' • '));
            });
          assert.ok(
            (await boton.getAttribute('aria-label'))
              .split('.')[0]
              .toLowerCase()
              .endsWith(nombre)
          );
        };
        await p.goto(url + '/velada/?tablero=ruinas&muestra=relieve', {
          waitUntil: 'domcontentloaded',
        });
        await esperar('ruinas');
        const inicio = await ver();
        assert.equal(inicio.relieve.orbita, null);
        assert.deepEqual(pedidos, ['cantera-ruinas.bin']);
        if (tactil) await boton.tap();
        else await boton.click();
        await esperar('bosque');
        assert.deepEqual(pedidos, ['cantera-ruinas.bin']);
        for (const nombre of ['roca', 'hielo', 'lava', 'ruinas']) {
          if (tactil) await boton.tap();
          else await p.keyboard.press('b');
          await esperar(nombre);
          const s = await ver();
          assert.deepEqual(s.hero.cell, inicio.hero.cell);
          assert.deepEqual(s.foe.cell, inicio.foe.cell);
        }
        assert.deepEqual(pedidos, [
          'cantera-ruinas.bin',
          'cantera-roca.bin',
          'cantera-hielo.bin',
          'cantera-lava.bin',
        ]);
        if (tactil) {
          await p.setViewportSize({ width: 844, height: 390 });
          await boton.tap();
          await esperar('bosque');
        } else {
          await p.keyboard.press('Shift+b');
          await esperar('lava');
          const s = await ver();
          assert.equal(s.relieve.orbita, null);
          const punto = (x, y) =>
            s.cells.find((c) => c.x === x && c.y === y).screen;
          const a = punto(1, 2),
            b = punto(2, 2);
          await p.mouse.move(a.x, a.y);
          await p.mouse.down();
          await p.mouse.move(b.x, b.y, { steps: 10 });
          await p.waitForFunction(() =>
            JSON.parse(render_game_to_text()).relieve.mesa3d.losas.some(
              (l) => l.col === 2 && l.fila === 2 && l.altura > 0.06
            )
          );
          await p.mouse.up();
          await p.waitForFunction(
            () => !JSON.parse(render_game_to_text()).relieve.mesa3d.losas.length
          );
          await p.locator('#regla-abrir').click();
          await p.locator('#regla-bosque').click();
          await p.waitForFunction(() => {
            const r = JSON.parse(render_game_to_text()).relieve;
            return (
              r.mesa3d.ilustracion &&
              r.losas.malla === 'original' &&
              globalThis.centroDeMesa.resumen.cubierto
            );
          });
          await boton.waitFor({ state: 'hidden' });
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
