// Coste de las piezas en una mesa estática con repintado forzado.
// Ejecutar contra el taller de prueba. Las sondas viven únicamente en Playwright.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.VELADA_URL || 'http://127.0.0.1:43232';
const folder = 'output/velada-blender/b1/medidas';
const locations = [
  [4, 2],
  [0, 0],
  [1, 1],
  [3, 3],
  [2, 1],
  [4, 0],
  [0, 3],
  [5, 1],
];
const profiles = [
  ['detalle', 1440, 900],
  ['fluido', 390, 844],
  ['ahorro', 390, 844],
];

async function probe(route) {
  const response = await route.fetch();
  let body = await response.text();
  function mark(anchor, replacement) {
    assert.equal(body.split(anchor).length, 2, 'Actualizar sonda de ' + anchor);
    body = body.replace(anchor, replacement);
  }
  mark(
    'init().then(abrirDetalleInicial)',
    `
    window.medir = { send:direccion.mandar, repaint(){ visualDirty=true; } };
    init().then(abrirDetalleInicial)`
  );
  const upload =
    'gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);';
  mark(
    upload,
    'if(window.medir?.times?.length>=25) medir.uploads++; ' + upload
  );
  // Solo el pase de color de la cámara principal, sin confundir la
  // preparación de la escena y el tiempo del controlador con la GPU.
  mark(
    'pass(c, false, stand);',
    `
    const m=window.medir;
    const measuring=m?.times?.length<145;
    const timer=measuring && m.ext ? gl.createQuery() : null;
    if(timer) gl.beginQuery(m.ext.TIME_ELAPSED_EXT,timer);
    pass(c, false, stand);
    if(timer) {
      gl.endQuery(m.ext.TIME_ELAPSED_EXT);
      m.queries.push(timer);
    }
    if(measuring)m.times.push(performance.now());`
  );
  await route.fulfill({ response, body });
}

async function sample() {
  const canvas = document.getElementById('mesa-en-volumen');
  const gl = canvas.getContext('webgl2');
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (ext) gl.getParameter(ext.GPU_DISJOINT_EXT);
  const times = [],
    queries = [];
  const m = window.medir;
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  Object.assign(m, { times, queries, ext, uploads: 0 });
  const start = performance.now();
  while (times.length < 145 && performance.now() - start < 30000) {
    m.repaint();
    await frame();
  }
  m.times = null;
  const last = queries[queries.length - 1];
  let tries = 0;
  while (
    last &&
    !gl.getQueryParameter(last, gl.QUERY_RESULT_AVAILABLE) &&
    tries++ < 60
  )
    await frame();
  const reliable =
    last &&
    gl.getQueryParameter(last, gl.QUERY_RESULT_AVAILABLE) &&
    !gl.getParameter(ext.GPU_DISJOINT_EXT);
  const gpu = reliable
    ? queries
        .slice(25)
        .map((q) => gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6)
    : [];
  for (const q of queries) gl.deleteQuery(q);
  const gaps = times.slice(25).map((t, i) => t - times[i + 24]);
  function stats(series) {
    if (!series.length) return 'n/d';
    series.sort((a, b) => a - b);
    return [0.5, 0.95]
      .map((k) => series[Math.floor(series.length * k)].toFixed(3))
      .join(' / ');
  }
  return {
    frames: gaps.length,
    uploads: m.uploads,
    error: gl.getError(),
    size: canvas.width + '×' + canvas.height,
    gaps: stats(gaps),
    gpu: stats(gpu),
  };
}

async function compare(browser, [mode, width, height], model) {
  const touch = mode !== 'detalle';
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    deviceScaleFactor: touch ? 2 : 1,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.route('**/velada/?graficos*', probe);
    await page.goto(
      origin +
        '/velada/?graficos=' +
        mode +
        (model === 'B1' ? '' : '&modelo=anterior')
    );
    await page.waitForFunction(
      () =>
        window.medir &&
        window.render_game_to_text &&
        JSON.parse(render_game_to_text()).relieve?.mesa3d?.solidos > 0
    );
    let count = 0;
    for (const n of [1, 4, 8]) {
      while (count < n) {
        const ok = await page.evaluate(
          ([x, y]) => window.medir.send('prop', { x, y, kind: 'chest' }),
          locations[count++]
        );
        assert.ok(ok, 'Colocar cofre');
      }
      await page.waitForFunction(
        ([n, model]) => {
          const state = JSON.parse(render_game_to_text()).relieve;
          return (
            state.cofres.length === n &&
            (model === 'B1' ? state.cofre === 'B1' : !state.cofre)
          );
        },
        [n, model]
      );
      await page.waitForTimeout(470);
      const data = await page.evaluate(sample);
      console.log(mode, model, n, data.size, data.gaps, data.gpu, data.uploads);
      assert.equal(data.error, 0, 'Error WebGL');
      assert.equal(data.frames, 120, 'El navegador dejó de dibujar');
      assert.ok(
        data.uploads < data.frames,
        'Se está transfiriendo una textura en cada dibujo de una escena estática'
      );
      if (n === 8)
        await page.screenshot({
          path: path.join(folder, mode + '-' + model + '.png'),
        });
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function run() {
  const browser = await chromium.launch(
    process.env.VELADA_GPU === '1'
      ? { channel: 'msedge', args: ['--use-angle=d3d11'] }
      : { args: ['--enable-unsafe-swiftshader'] }
  );
  try {
    console.log(
      'Perfil · Modelo · Cofres · Resolución · Intervalos P50 / P95 (ms) · GPU P50 / P95 (ms) · Texturas subidas'
    );
    for (const profile of profiles)
      for (const model of ['anterior', 'B1'])
        await compare(browser, profile, model);
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
