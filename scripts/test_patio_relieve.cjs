// npm run velada. Cada ejecución abre una sala nueva en el archivo seleccionado.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const origin = process.env.VELADA_URL || 'http://127.0.0.1:43218';
const folder = 'output/playwright/patio-relieve';
const read = (p) => p.evaluate(() => JSON.parse(render_game_to_text()));
// El canto que sobresalía del cajón tapaba de negro toda la cabecera.
// La geometría seguía siendo válida, así que leemos los píxeles de la
// franja de paño entre el marco superior y los títulos en la imagen real.
async function assertSheetHeader(p) {
  const b = await p.locator('#player-mat').boundingBox();
  const clip = {
    x: Math.round(b.x + b.width * 0.3),
    y: Math.round(b.y + b.height * 0.049),
    width: Math.round(b.width * 0.4),
    height: Math.max(2, Math.round(b.height * 0.024)),
  };
  const strip = await p.screenshot({ clip });
  const lit = await p.evaluate(async (png) => {
    const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(
      new Blob([bytes], { type: 'image/png' })
    );
    const { width, height } = image;
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const g = c.getContext('2d');
    g.drawImage(image, 0, 0);
    image.close();
    const pixels = g.getImageData(0, 0, width, height).data;
    let visible = 0;
    for (let i = 0; i < pixels.length; i += 4)
      if (pixels[i + 1] > 25) visible++;
    return visible / (width * height);
  }, strip.toString('base64'));
  assert.ok(
    lit > 0.72,
    'El canto de Equipo invade la ficha de Bran (' + lit.toFixed(2) + ')'
  );
}
const shot = async (p, name) => {
  await p.waitForTimeout(620);
  await p.screenshot({ path: path.join(folder, name + '.png') });
};
(async () => {
  const browser = await chromium.launch(
    process.env.VELADA_GPU === '1'
      ? {
          channel: 'msedge',
          args: ['--enable-gpu', '--use-angle=d3d11'],
        }
      : {
          args: [
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
          ],
        }
  );
  const errors = [];
  try {
    await fs.mkdir(folder, { recursive: true });
    const open = async (url, width, height) => {
      const p = await browser.newPage({
        viewport: { width, height },
        hasTouch: width < 600,
      });
      p.on('pageerror', (err) => errors.push(err.message));
      p.on('console', (e) => {
        if (e.type() === 'error') errors.push(e.text().slice(-300));
      });
      await p.goto(url);
      await p.waitForFunction(
        () => {
          if (!window.render_game_to_text) return false;
          const s = JSON.parse(render_game_to_text());
          return s.direccion?.actores?.length && s.relieve?.mesa3d?.solidos > 0;
        },
        null,
        { timeout: 45000 }
      );
      assert.equal((await read(p)).relieve.webgl, true);
      assert.ok(
        (await read(p)).relieve.mesa3d?.solidos > 0,
        'Falta la mesa 3D del puesto'
      );
      return p;
    };
    const pc = await open(origin + '/velada/', 1440, 870);
    const start = await read(pc);
    assert.equal(start.direccion.rol, 'master');
    assert.equal(await pc.locator('#life-stones').locator('button').count(), 8);
    assert.ok(start.bancoDados.estuche.y + start.bancoDados.estuche.alto < 870);
    await shot(pc, 'mesa');
    await assertSheetHeader(pc);
    await pc.locator('#mat-lip').press('Enter');
    await pc.waitForFunction(
      () =>
        document.querySelector('#mat-lip').getAttribute('aria-expanded') ===
        'true'
    );
    await shot(pc, 'equipo');
    await assertSheetHeader(pc);
    await pc.locator('#mat-lip').press('Enter');
    await pc.waitForTimeout(650);
    await assertSheetHeader(pc);
    // Reproducir el encuadre del informe, con el cursor bajo el tirador,
    // incluido el tramo en el que las cartas vuelven a entrar en la guía.
    const handle = pc.locator('#mat-lip');
    const edge = await handle.boundingBox();
    await pc.mouse.move(
      edge.x + edge.width * 0.5,
      edge.y + edge.height * 0.5 + 85
    );
    await pc.mouse.wheel(0, -620);
    await pc.waitForTimeout(720);
    assert.ok((await handle.boundingBox()).width > edge.width * 1.15);
    await assertSheetHeader(pc);
    await handle.press('Enter');
    await shot(pc, 'equipo-cerca-abierto');
    await assertSheetHeader(pc);
    await handle.press('Enter');
    await pc.waitForTimeout(135);
    await assertSheetHeader(pc);
    await shot(pc, 'equipo-cerca-cerrado');
    await assertSheetHeader(pc);
    await pc.locator('#board').press('0');
    await pc.waitForTimeout(540);
    await pc.locator('#tallas').click();
    await shot(pc, 'jade');
    const stage = pc.locator('#talla-superficie canvas');
    const before = await stage.screenshot();
    await stage.press('ArrowLeft');
    assert.ok(!before.equals(await stage.screenshot()));
    for (let i = 0; i < 6; i++) {
      await pc.locator('.talla-eleccion button').nth(i).click();
      if ([0, 1, 5].includes(i))
        await shot(pc, ['cobre', 'hueso', null, null, null, 'obsidiana'][i]);
    }
    await pc.locator('.talla-pie select').selectOption('critico');
    await shot(pc, 'granate');
    await pc.locator('[data-pieza=peanas]').click();
    await shot(pc, 'laton');
    await pc.locator('[data-pieza=cofre]').click();
    assert.equal((await read(pc)).relieve.detalle, 'Cofre');
    await pc.waitForTimeout(600);
    const lid = pc.locator('#talla-tapa');
    const display = await stage.boundingBox();
    const r = Math.min(display.width * 0.544, display.height * 0.551);
    const cx = display.x + display.width * 0.5;
    const cy = display.y + display.height * 0.473;
    // Arrastrar la tapa lateralmente lleva el cierre hacia la mano.
    // Si gira al revés, el nuevo punto ya no abre el cofre.
    await pc.mouse.move(cx, cy - 0.12 * r);
    await pc.mouse.down();
    await pc.mouse.move(cx + 0.185 * r, cy - 0.12 * r, { steps: 6 });
    await pc.mouse.up();
    await pc.waitForTimeout(205);
    await pc.mouse.click(cx + 0.27 * r, cy + 0.29 * r);
    assert.equal(await lid.getAttribute('aria-expanded'), 'true');
    await lid.click();
    await pc.locator('.talla-origen').click();
    await pc.waitForTimeout(620);
    await pc.mouse.move(cx + 0.14 * r, cy + 0.29 * r);
    await pc.mouse.down();
    await pc.mouse.move(cx + 0.06 * r, cy - 0.249 * r, { steps: 4 });
    await shot(pc, 'nogal-bisagra');
    await pc.mouse.move(cx - 0.11 * r, cy - 0.65 * r, { steps: 4 });
    await pc.mouse.up();
    assert.equal(await lid.getAttribute('aria-expanded'), 'true');
    await stage.press('Enter');
    assert.equal(await lid.getAttribute('aria-expanded'), 'false');
    await pc.locator('#talla-cenital').click();
    await shot(pc, 'nogal-cenital');
    const closed = await stage.screenshot();
    await lid.press('Enter');
    await shot(pc, 'nogal-interior');
    assert.equal(await lid.getAttribute('aria-expanded'), 'true');
    assert.ok(!closed.equals(await stage.screenshot()));
    await pc.locator('#talla-frente').click();
    await lid.click();
    assert.equal(await lid.getAttribute('aria-expanded'), 'false');
    await pc.locator('[data-pieza=dados]').click();
    assert.equal(await pc.locator('.talla-eleccion button').count(), 6);
    await pc.keyboard.press('Escape');
    assert.equal((await read(pc)).relieve.detalle, null);
    assert.equal((await read(pc)).direccion.revision, start.direccion.revision);
    console.log('Ficha, Equipo y revisión de piezas sin cambiar la sala');
    await pc.locator('#visor-mapa summary').click();
    await pc.locator('#inclinacion').press('Home');
    await pc.waitForFunction(
      () => JSON.parse(render_game_to_text()).relieve.grados === 40
    );
    await pc.keyboard.press('Escape');
    await shot(pc, 'inclinada');
    await pc.locator('#visor-mapa summary').click();
    await pc.locator('#vistas-patio button').nth(2).click();
    const chest = (await read(pc)).bancoDados.estuche;
    assert.ok(chest.ancho > start.bancoDados.estuche.ancho);
    const critical = chest.cajones[2].screen;
    await pc.mouse.click(critical.x, critical.y);
    await pc.waitForFunction(
      () => JSON.parse(render_game_to_text()).bancoDados.familia === 'critico'
    );
    await shot(pc, 'cajon');
    await pc.locator('#board').press('0');
    await pc.waitForTimeout(500);
    const state = await read(pc);
    const die = state.bancoDados.estuche.muestras[5].screen;
    const dest = state.cells.find((a) => a.x === 4 && a.y === 2).screen;
    await pc.mouse.move(die.x, die.y);
    await pc.mouse.down();
    assert.equal((await read(pc)).hand.kind, 'bank');
    await pc.mouse.move(dest.x + 116, dest.y, { steps: 9 });
    await pc.mouse.move(dest.x, dest.y);
    await pc.mouse.up();
    await pc.waitForFunction(() =>
      JSON.parse(render_game_to_text()).piezasDirigidas.dados.some(
        (d) => d.caras === 20
      )
    );
    const specimen = (await read(pc)).piezasDirigidas.dados.find(
      (d) => d.caras === 20
    );
    assert.equal(specimen.valor, specimen.caraSuperior);
    console.log(
      'Inclinación, estuche, extracción y d20 sobre el tablero',
      specimen.valor
    );
    const params = new URLSearchParams(new URL(pc.url()).hash.slice(1));
    const info = await (
      await fetch(origin + '/api/salas/' + params.get('s'), {
        headers: { Authorization: 'Bearer ' + params.get('k') },
      })
    ).json();
    const fragment = new URLSearchParams({
      s: params.get('s'),
      k: info.invitation,
    });
    const mobile = await open(origin + '/velada/#' + fragment, 390, 844);
    assert.equal((await read(mobile)).direccion.rol, 'player');
    assert.ok(
      (await read(mobile)).piezasDirigidas.dados.some(
        (d) => d.id === specimen.id && d.valor === specimen.valor
      )
    );
    await shot(mobile, 'jugador');
    await mobile.locator('#ver-estuche').tap();
    await shot(mobile, 'movil-estuche');
    const close = (await read(mobile)).bancoDados.estuche;
    assert.ok(close.y > 0 && close.y + close.alto < 844);
    await mobile.locator('#ver-estuche').tap();
    assert.equal((await read(mobile)).direccion.camara.aumento, 1);
    await mobile.setViewportSize({ width: 844, height: 390 });
    await shot(mobile, 'horizontal');
    await pc.reload();
    await pc.waitForFunction(
      (id) =>
        window.render_game_to_text &&
        JSON.parse(render_game_to_text()).piezasDirigidas.dados.some(
          (d) => d.id === id
        ),
      specimen.id
    );
    assert.deepEqual(errors, []);
    console.log(
      'Invitación antigua, sincronización, táctil, recarga y consola correctas'
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
