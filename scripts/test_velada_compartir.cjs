// En una instancia local separada. No registrar URL de las invitaciones.
const { chromium, firefox } = require(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
);
const assert = require('node:assert/strict');
const path = require('node:path');
const carved = process.argv.includes('--tallado');
const origin =
  process.env.VELADA_URL || 'http://127.0.0.1:' + (carved ? '43232' : '43218');
const folder = carved
  ? 'output/velada-blender/b1/doble'
  : 'output/playwright/ensayo-dual';
const mobile = process.argv.includes('--movil');
const fox = process.argv.includes('--firefox');
const video = process.argv.includes('--video');
const viewport = mobile
  ? { width: 390, height: 844 }
  : { width: 1680, height: 920 };
const destination = path.join(
  folder,
  mobile ? 'movil' : fox ? 'firefox' : 'pc'
);

async function run() {
  const b = fox
    ? await firefox.launch()
    : await chromium.launch(
        process.env.VELADA_GPU === '1'
          ? { channel: 'msedge', args: ['--use-angle=d3d11'] }
          : {}
      );
  const context = await b.newContext({
    viewport,
    hasTouch: mobile,
    ...(video ? { recordVideo: { dir: folder, size: viewport } } : {}),
  });
  // La captura de Playwright omite el puntero del sistema. En la grabación
  // seguir las coordenadas del ratón, sin interceptar los gestos de la mesa.
  if (video)
    await context.addInitScript(() => {
      if (window === window.top) return;
      document.addEventListener('DOMContentLoaded', () => {
        const pointer = document.createElement('div');
        pointer.style.cssText =
          'pointer-events:none;position:fixed;left:0;top:0;z-index:10000;filter:drop-shadow(1px 2px 2px black)';
        pointer.innerHTML =
          '<svg width="22" height="27" viewBox="0 0 22 27"><path d="M1 1l2 21 5-6 5 10 5-3-6-9 9-1z" fill="#ffefc1" stroke="#432716" stroke-width="1.5"/></svg>';
        pointer.hidden = true;
        document.body.append(pointer);
        for (const t of ['pointermove', 'pointerdown', 'pointerup'])
          window.addEventListener(
            t,
            (e) => {
              pointer.hidden = false;
              pointer.style.transform =
                'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
              pointer.firstChild.firstChild.setAttribute(
                'fill',
                e.buttons ? '#ff913c' : '#ffefc1'
              );
            },
            true
          );
        document.addEventListener('pointerleave', () => {
          pointer.hidden = true;
        });
      });
    });
  const page = await context.newPage();
  const errors = [];
  const listen = (p) => {
    p.on('response', (r) => {
      if (r.status() >= 400)
        errors.push([
          r.status(),
          new URL(r.url()).pathname.replace(/\/api\/.*/, '/api'),
        ]);
    });
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text());
    });
  };
  listen(page);
  context.on('page', listen);
  let privateStock, shared, owned;
  const checks = [];
  page.on('response', (r) => {
    if (
      !r.ok() ||
      r.status() === 204 ||
      !/\/api\/salas\/[^/?]+(\?|$)/.test(r.url())
    )
      return;
    checks.push(
      (async () => {
        const d = await r.json();
        if (!d.table) return;
        if (d.role === 'player') {
          assert.ok(!d.invitation && !d.invitations && !d.table.scene.reserves);
          assert.ok(!d.table.scene.props.some((p) => p.stock));
          for (const p of d.table.utiles.items) {
            if (p.key === '044025fe6c3955') {
              if (p.bearer === 'bran') owned = p.id;
              else if (p.x === 4 && p.y === 4) shared = p.id;
            }
          }
        } else {
          privateStock = d.table.scene.reserves?.['5,1'];
        }
      })().catch((e) => errors.push(e.message))
    );
  });
  const panel = (id) => page.frameLocator('#' + id + ' iframe');
  const player = panel('hero'),
    gm = panel('gm');
  const pause = (ms = 800) =>
    page.waitForTimeout(video ? Math.max(ms, 1400) : ms);
  const state = () => page.evaluate(() => JSON.parse(render_game_to_text()));
  const wait = async (n) => {
    await page.waitForFunction(
      (n) => {
        const s = JSON.parse(render_game_to_text());
        return n
          ? s.stage.startsWith(n + '/')
          : s.player?.collected && !s.director.floor.length;
      },
      n,
      { timeout: 27000 }
    );
  };
  const capture = async (name) => {
    await pause();
    await page.screenshot({ path: path.join(destination, name + '.png') });
    console.log(name, (await state()).stage);
  };
  const press = async (l) => {
    if (video) {
      await l.hover();
      await page.waitForTimeout(540);
    }
    return mobile ? l.tap() : l.click({ delay: video ? 150 : 0 });
  };
  const cell = async (id, x, y) => {
    const iframe = page.locator('#' + id + ' iframe');
    const r = await iframe.boundingBox();
    const p = await panel(id)
      .locator('body')
      .evaluate(
        (_, [x, y]) =>
          JSON.parse(render_game_to_text()).cells.find(
            (c) => c.x === x && c.y === y
          ).screen,
        [x, y]
      );
    return [p.x + r.x, p.y + r.y];
  };
  const touch = mobile && (await context.newCDPSession(page));
  const drag = async (a, b) => {
    const send = (type, coords) =>
      touch.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: coords ? [{ x: coords[0], y: coords[1], id: 1 }] : [],
      });
    if (touch) await send('touchStart', a);
    else {
      await page.mouse.move(...a);
      await page.mouse.down();
    }
    await page.waitForTimeout(300);
    for (let i = 1; i <= 13; i++) {
      const pos = a.map((n, k) => n + ((b[k] - n) * i) / 13);
      if (touch) await send('touchMove', pos);
      else await page.mouse.move(...pos);
      await page.waitForTimeout(video ? 40 : 14);
    }
    await page.waitForTimeout(220);
    if (touch) await send('touchEnd');
    else await page.mouse.up();
  };
  try {
    await page.goto(
      origin + '/velada/compartir' + (carved ? '?modelo=tallado' : '')
    );
    await wait(1);
    const hasModel = async (seat) => {
      const iframe = await page.locator('#' + seat + ' iframe').elementHandle();
      const view = await iframe.contentFrame();
      await view.waitForFunction(
        () => JSON.parse(render_game_to_text()).relieve.cofre === 'B1',
        null,
        { timeout: 26000 }
      );
    };
    await hasModel('gm');
    if (carved) await hasModel('hero');
    else
      assert.equal(
        await player
          .locator('body')
          .evaluate(() => JSON.parse(render_game_to_text()).relieve.cofre),
        undefined,
        'Una sala normal no carga el cofre oculto de Bran'
      );
    await capture('01-puerta');
    assert.deepEqual(
      await Promise.all(
        [gm, player].map((f) =>
          f
            .locator('body')
            .evaluate((el) => [
              el.dataset.puesto,
              el.dataset.mostrador,
              !!JSON.parse(render_game_to_text()).relieve.webgl,
            ])
        )
      ),
      [
        ['master', 'libre', true],
        ['player', 'bran', true],
      ]
    );
    assert.equal(privateStock.oro, 6);
    assert.equal(privateStock['044025fe6c3955'], 2);
    assert.equal(
      await page.evaluate(() => sessionStorage.getItem('patio-direccion')),
      null
    );
    assert.equal((await state()).director.enemy, true);
    assert.ok(!(await state()).player.enemy);
    await press(player.locator('.cerrojo-de-mesa'));
    await wait(2);
    await capture('02-duende');
    assert.equal((await state()).player.enemy, true);
    assert.equal((await state()).player.chest, false);
    await drag(await cell('hero', 3, 4), await cell('hero', 5, 3));
    await wait(3);
    await hasModel('hero');
    console.log('B1 visible en ambos puestos al llegar a la ventana.');
    await capture('03-ventana');
    assert.equal((await state()).player.chest, true);
    assert.equal((await state()).player.enemy, false);
    assert.equal((await state()).director.enemy, true);
    assert.equal(await player.locator('.tapa-de-mesa').count(), 0);
    if (mobile) {
      await press(page.locator('#follow'));
      await pause();
    }
    const box = gm.locator('.tapa-de-mesa');
    if (touch) await box.tap({ timeout: 8000 }); // Probar el cambio de la tapa antes de consultar la reserva.
    if (touch) {
      await pause();
      await box.tap();
      await pause();
      const p = await box.boundingBox();
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: p.x + p.width / 2, y: p.y + p.height / 2, id: 1 }],
      });
      await page.waitForTimeout(720);
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } else {
      if (video) {
        await box.hover();
        await pause();
      }
      await box.click({ button: 'right', delay: video ? 200 : 0 });
    }
    await gm.locator('#alijo').waitFor();
    await capture('04-privado');
    assert.equal((await state()).player.open, false);
    assert.equal(await player.locator('#alijo:visible').count(), 0);
    await press(gm.locator('#alijo-tapa'));
    await wait(4);
    await capture('05-tapa');
    assert.ok((await state()).player.open);
    assert.deepEqual((await state()).player.floor, []);
    await press(
      gm.locator('#alijo-huecos button[data-articulo="044025fe6c3955"]')
    );
    await pause(450);
    const target = await cell('gm', 4, 4);
    if (mobile) await page.touchscreen.tap(...target);
    else await page.mouse.click(...target);
    await wait(5);
    await capture('06-pocion');
    assert.deepEqual((await state()).player.floor, [[4, 4]]);
    assert.equal(privateStock['044025fe6c3955'], 1);
    if (mobile) {
      await press(page.locator('#follow'));
      await pause();
    }
    await drag(await cell('hero', 4, 4), await cell('hero', 5, 3));
    await wait(0);
    await capture('07-recogida');
    assert.deepEqual((await state()).player.floor, []);
    assert.equal(privateStock['044025fe6c3955'], 1);
    await press(player.locator('#folio-abrir'));
    await press(player.locator('[data-pliego="material"]'));
    await player.locator('#ut-owned button').first().waitFor({ timeout: 8000 });
    assert.match(await player.locator('#ut-owned').textContent(), /poción/i);
    await capture('08-alforja');
    await Promise.all(checks);
    assert.ok(shared && owned === shared);
    assert.deepEqual(errors, []);
    console.log('La misma poción llegó a Bran sin transmitir la reserva.');
    if (video) {
      await pause(2300);
      return;
    }
    const [guest] = await Promise.all([
      context.waitForEvent('page'),
      press(page.locator('#outside')),
    ]);
    await guest.waitForFunction(
      () =>
        window.render_game_to_text &&
        JSON.parse(render_game_to_text()).direccion.rol === 'player'
    );
    assert.ok(
      await guest.evaluate(
        () =>
          !window.opener &&
          !sessionStorage.getItem('patio-direccion') &&
          !document.getElementById('consultar-vision')
      )
    );
    await guest.waitForFunction(
      () => JSON.parse(render_game_to_text()).relieve.cofre === 'B1'
    );
    await guest.close();
    await page.bringToFront();
    await press(page.locator('#again'));
    await wait(1);
    assert.ok(!(await state()).player.chest);
    assert.equal(privateStock['044025fe6c3955'], 2);
    assert.deepEqual(errors, []);
    console.log('Invitación de jugador independiente y repetición correctas.');
  } catch (e) {
    await page.screenshot({ path: path.join(destination, 'fallo.png') });
    console.log(await state(), errors);
    throw e;
  } finally {
    await context.close();
    if (video)
      await page.video().saveAs(path.join(folder, 'demostracion.webm'));
    await b.close();
  }
}
run().catch((e) => {
  console.error(String(e).replace(/#s=[^\s]+/g, '#privado'));
  process.exitCode = 1;
});
