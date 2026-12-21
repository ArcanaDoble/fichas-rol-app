// node pruebas/rueda-en-mesa.cjs http://127.0.0.1:PUERTO (sala de ensayo).
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const origin = process.argv[2];

(async () => {
  assert.ok(origin, 'Falta el servidor de ensayo.');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 3840, height: 2160 } });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.route('**/Master.html', async route => {
      const response = await route.fetch();
      const html = await response.text();
      const marker = "material.style.transform='matrix('";
      assert.ok(html.includes(marker));
      await route.fulfill({ response, body: html.replace(marker, 'window.cameraCommits = (window.cameraCommits || 0) + 1;' + marker) });
    });
    await page.goto(`${origin}/Master.html`);
    await page.waitForFunction(() => window.render_game_to_text && JSON.parse(render_game_to_text()).direccion.actores?.length);
    const result = await page.evaluate(async () => {
      const table = () => JSON.parse(render_game_to_text());
      const before = table();
      const board = document.getElementById('board');
      const rect = board.getBoundingClientRect();
      const cursor = before.cells.find(c => c.x === 2 && c.y === 1).screen;
      const n = window.cameraCommits;
      for (let i = 0; i < 10; i++) board.dispatchEvent(new WheelEvent('wheel', {
        clientX: rect.left + cursor.x, clientY: rect.top + cursor.y,
        deltaY: -10, bubbles: true, cancelable: true,
      }));
      const immediate = window.cameraCommits - n;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const after = table();
      const moved = after.cells.find(c => c.x === 2 && c.y === 1).screen;
      return { immediate, commits: window.cameraCommits - n, scale: after.direccion.camara.aumento,
        drift: Math.hypot(moved.x - cursor.x, moved.y - cursor.y), sameRevision: before.direccion.revision === after.direccion.revision };
    });
    assert.equal(result.immediate, 0, 'La rueda no debe recalcular la cámara en cada evento.');
    assert.equal(result.commits, 1, 'Una ráfaga se presenta en un fotograma.');
    assert.ok(Math.abs(result.scale - Math.exp(.28)) < .00001, 'Se conserva el recorrido de los diez pasos.');
    assert.ok(result.drift < 2, `El cursor se apartó ${result.drift} px de su casilla.`);
    assert.ok(result.sameRevision, 'La rueda no cambia el estado de la partida.');
    assert.deepEqual(errors, []);
    console.log(JSON.stringify(result));
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
