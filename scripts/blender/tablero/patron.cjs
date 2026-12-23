// Recoge los cortes del taller de Velada en coordenadas locales de caja.
// Sólo lee nuestra geometría de tablero y los ejes de los instrumentos.
// Los ensayos se hacen en una página de prueba que no lleva clave de sala.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

const origin = process.env.VELADA_URL || 'http://127.0.0.1:43236';
const folder = process.argv[2] || 'output/velada-blender/tablero/talla-D';
const url = new URL('/velada/', origin);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));

async function plano(route) {
  const res = await route.fetch();
  let src = await res.text();
  function observar(ancla, codigo) {
    assert.equal(
      src.split(ancla).length,
      2,
      'Actualizar el patrón de ' + ancla
    );
    src = src.replace(ancla, () => ancla + codigo);
  }
  observar(
    'const model = { vao, buffer, count, vertices: vertices.length / 9 };',
    'model.patron={key,vertices,elements};'
  );
  observar(
    'const item = { model, tex, point, basis, ...opt };',
    'window.trazosDeTaller=list;'
  );
  observar(
    'tallerNogal.inlay(g, 0, 0, 1024, 1, 1);',
    'window.taraceaDeTaller=tallerNogal.inlay;'
  );
  await route.fulfill({ response: res, body: src });
}
async function piezas(page, regla = false) {
  return page.evaluate((regla) => {
    const geometria = {};
    const piezas = [];
    // El muestrario de Zonas aparece asimismo en el canto del mapa abierto.
    // Una sola instancia de la pieza superior basta para los dos modos.
    for (const {
      model: {
        patron: { key, vertices, elements },
      },
      point,
      basis,
    } of trazosDeTaller) {
      if (
        !/^(?:listones-taller\/|cantonera-taller$|losas\/|fundicion\/|calce-muestra$|muestra\/|herraje\/(?:carrete|pluma|tintero)$|cifra-rueda$)/.test(
          key
        )
      )
        continue;
      if (regla && (point.y < 4 || !/^(?:fundicion\/|cifra-rueda)/.test(key)))
        continue;
      const nombre = key.startsWith('listones-taller/')
        ? 'marco'
        : key.startsWith('losas/')
          ? 'pizarra'
          : key.startsWith('muestra/')
            ? 'zona'
            : key;
      if (!geometria[nombre]) {
        const index =
          elements ||
          Uint32Array.from({ length: vertices.length / 9 }, (_, i) => i);
        const codifica = (d) => {
          const b = new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
          let out = '';
          for (let j = 0; j < b.length; j += 8192)
            out += String.fromCharCode(...b.subarray(j, j + 8192));
          return btoa(out);
        };
        geometria[nombre] = {
          v: codifica(vertices),
          f: codifica(Uint32Array.from(index)),
        };
      }
      const { x, y, z } = point;
      piezas.push({ nombre, centro: [x, y, z], base: Array.from(basis) });
    }
    return { geometria, piezas };
  }, regla);
}
(async () => {
  const navegador = await chromium.launch(
    process.env.VELADA_GPU === '1'
      ? { channel: 'msedge', args: ['--use-angle=d3d11'] }
      : { args: ['--enable-unsafe-swiftshader'] }
  );
  try {
    const p = await navegador.newPage({
      viewport: { width: 1480, height: 960 },
      reducedMotion: 'reduce',
    });
    await p.route(url.href, plano);
    await p.goto(url.href);
    await p.waitForFunction(
      () =>
        window.render_game_to_text &&
        JSON.parse(render_game_to_text()).relieve.losas?.opcion === 'D' &&
        window.trazosDeTaller?.some(
          (x) => x.model.patron.key === 'cantonera-taller'
        ) &&
        trazosDeTaller.some(
          (x) =>
            x.model.patron.key?.startsWith('losas/') &&
            x.tiles &&
            x.model.patron.key.includes('cerca')
        )
    );
    const juego = await piezas(p);
    // Volver a estampar el creciente aislado con la misma escala de las
    // uniones del juego. En Blender cada una depende de su propia losa.
    const creciente = await p.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1024;
      window.taraceaDeTaller(canvas.getContext('2d'), 0, 0, 1024 / 0.75, 1, 1);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await p.locator('#regla-abrir').click();
    await p.waitForFunction(
      () =>
        trazosDeTaller.filter(
          (x) => x.model.patron.key === 'fundicion/contador'
        ).length === 2
    );
    const regla = await piezas(p, true);
    const data = {
      geometria: { ...juego.geometria, ...regla.geometria },
      juego: juego.piezas,
      regla: regla.piezas,
    };
    assert.equal(
      data.juego.filter((p) => p.nombre === 'cantonera-taller').length,
      4
    );
    assert.ok(
      data.geometria['herraje/carrete'] &&
        data.geometria['herraje/pluma'] &&
        data.geometria.zona
    );
    assert.equal(
      data.regla.filter((p) => p.nombre === 'fundicion/volante').length,
      2
    );
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(
      path.join(folder, 'creciente.png'),
      Buffer.from(creciente, 'base64')
    );
    await fs.writeFile(path.join(folder, 'patron.json'), JSON.stringify(data));
    console.log(
      Object.keys(data.geometria).length,
      'mallas de la mesa',
      data.juego.length,
      'piezas',
      data.regla.length,
      'piezas de Cartografía'
    );
  } finally {
    await navegador.close();
  }
})().catch((err) => {
  console.error(String(err.message).replace(/#s=[^\s]+/g, '…'));
  process.exitCode = 1;
});
