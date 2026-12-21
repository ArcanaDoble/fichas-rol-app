// Run against the local room API with a disposable room. Each role uses its own browser context.
const assert = require('node:assert/strict');
const path = require('node:path');
const { mkdir } = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.CANVAS3D_URL || 'http://localhost:3000';
const output = process.env.CANVAS3D_SCREENSHOTS;
const req = async (url, data, session) => {
  const response = await fetch(origin + url, {
    method: data ? 'POST' : 'GET',
    headers: {
      ...(session && { Authorization: 'Bearer ' + session.token }),
      'Content-Type': 'application/json',
      'X-Canvas-Hand': 'ensayo-botin',
    },
    body: data && JSON.stringify(data),
  });
  const info = await response.json();
  if (!response.ok)
    throw new Error(info.error || 'Error HTTP ' + response.status);
  return info;
};
async function screenshot(page, name) {
  if (!output) return;
  await mkdir(output, { recursive: true });
  await page.screenshot({ path: path.join(output, name + '.png') });
}
const state = (page) => page.evaluate(() => JSON.parse(render_game_to_text()));
const wait = (page, f, arg) => page.waitForFunction(f, arg, { timeout: 16000 });
const screens = (page, pieceId) =>
  page.evaluate(
    (id) => window.canvas3dTable.screenPoint({ pieceId: id }),
    pieceId
  );
const center = async (locator) => {
  const r = await locator.boundingBox();
  assert.ok(r, 'Control visible');
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};
function track(page, pen) {
  let from;
  return {
    async take(point) {
      from = point;
      if (pen)
        await pen.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [point],
        });
      else {
        await page.mouse.move(point.x, point.y);
        await page.mouse.down();
      }
    },
    async move(to, frames = 8) {
      for (let i = 1; i <= frames; i++) {
        const point = {
          x: from.x + ((to.x - from.x) * i) / frames,
          y: from.y + ((to.y - from.y) * i) / frames,
        };
        if (pen)
          await pen.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [point],
          });
        else await page.mouse.move(point.x, point.y);
      }
      from = to;
    },
    async drop() {
      if (pen)
        await pen.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        });
      else await page.mouse.up();
    },
  };
}
async function run(browser, touch) {
  const errors = [];
  const scene = {
    id: 'patio',
    name: 'Patio de Ceniza',
    cols: 8,
    rows: 6,
    enemies: [
      {
        id: 'duende-del-patio',
        name: 'Duende',
        x: 4.5,
        z: 2.5,
        life: 1,
        defense: 5,
        dice: [6],
        image: '/canvas3d/box/enemigo-duende.webp',
      },
    ],
  };
  const master = await req('/api/canvas3d/rooms', { name: 'Máster', scene });
  const endpoint = '/api/canvas3d/rooms/' + master.roomId;
  const ticket = await req(
    endpoint + '/invites',
    { seatId: 'puesto1' },
    master
  );
  const director = await browser.newPage({
    viewport: { width: 1200, height: 800 },
  });
  const player = await browser.newPage({
    viewport: touch
      ? { width: 412, height: 820 }
      : { width: 1100, height: 780 },
    hasTouch: touch,
  });
  for (const page of [director, player]) {
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.on('console', (m) => {
      if (
        m.type() === 'error' &&
        /shader|canvas 3d|gl_invalid/i.test(m.text())
      ) {
        errors.push(m.text());
        console.error(m.text());
      }
    });
  }
  try {
    await director.addInitScript((s) => {
      sessionStorage.setItem('noma.canvas3d.room.last', s.roomId);
      sessionStorage.setItem(
        'noma.canvas3d.room.' + s.roomId,
        JSON.stringify(s)
      );
    }, master);
    const url = origin + '/canvas-3d?mesa=' + master.roomId;
    await director.goto(url);
    await wait(director, () => !!window.render_game_to_text);
    await player.goto(url + '#invitacion=' + encodeURIComponent(ticket.invite));
    await player.getByLabel('Tu nombre').fill('Bran');
    await player.getByRole('button', { name: 'Sentarme a la mesa' }).click();
    await player
      .locator('.n3-box button')
      .filter({ hasText: 'Bárbaro' })
      .first()
      .click();
    await wait(
      director,
      () => JSON.parse(render_game_to_text()).seats.length === 1
    );
    const goblin = 'patio:enemy:duende-del-patio';
    let revision = (await req(endpoint + '/view', null, master)).revision;
    async function command(command) {
      const lease = command.pieceId
        ? await req(endpoint + '/grab', { pieceId: command.pieceId }, master)
        : {};
      const receipt = await req(
        endpoint + '/commands',
        {
          operationId: randomUUID(),
          baseRevision: revision,
          command,
          leaseId: lease.leaseId,
        },
        master
      );
      revision = receipt.revision;
    }
    const mat = 'puesto1:mat',
      pawn = 'puesto1:peana',
      action = 'puesto1:accion1';
    const weapon = 'puesto1:equipo2';
    await command({ type: 'drop', pieceId: pawn, x: 3.5, z: 2.5 });
    await command({
      type: 'drop',
      pieceId: weapon,
      parentId: mat,
      slot: 'hand1',
    });
    await command({ type: 'roll', pieceId: action, value: 6, x: 3.5, z: 3.5 });
    await command({ type: 'drop', pieceId: action, targetId: goblin });
    await command({
      type: 'roll',
      pieceId: weapon + ':die1',
      value: 6,
      x: 3.5,
      z: 3.5,
    });
    for (const page of [director, player]) {
      await page.evaluate(() => canvas3dTable.focus('map'));
      assert.equal((await state(page)).renderer, 'webgl2');
    }
    console.log(touch ? 'Mesa táctil preparada' : 'Mesa de ratón preparada');
    const impact = (p) =>
      wait(p, () => {
        const s = JSON.parse(render_game_to_text());
        return (
          s.fractures.some((f) => f.fragments === 9 && f.visible) &&
          s.pieces.some(
            (x) => x.lootKind && x.visible && x.height > 0.25 && x.speed > 1
          )
        );
      });
    await Promise.all([
      impact(director),
      impact(player),
      director.getByRole('button', { name: 'Resolver defensa' }).click(),
    ]);
    console.log('Rotura y vuelo vistos por los dos puestos');
    const suffix = touch ? '-tactil' : '';
    const settled = (p) =>
      wait(p, () => {
        const s = JSON.parse(render_game_to_text());
        return (
          s.pieces.filter((p) => p.lootKind).length === 5 &&
          !s.loot.falling.length
        );
      });
    await Promise.all([settled(director), settled(player)]);
    const ground = (await state(player)).pieces.filter((x) => x.lootKind);
    assert.deepEqual(ground.map((p) => p.lootKind).sort(), [
      'oro',
      'oro',
      'pergamino',
      'pocion-de-curacion',
      'vendaje',
    ]);
    for (const p of ground) {
      const peer = (await state(director)).pieces.find((x) => x.id === p.id);
      assert.equal(p.x, peer.x);
      assert.equal(p.z, peer.z);
      assert.deepEqual(p.rotation, peer.rotation);
    }
    await screenshot(player, 'botin-noma-suelo' + suffix);
    const coin = ground.find((p) => p.kind === 'coin');
    const bandage = ground.find((p) => p.lootKind === 'vendaje');
    const cdp = touch ? await player.context().newCDPSession(player) : null;
    const hand = track(player, cdp);
    const pouch = player.locator('.patio-bag-purse');
    const bagSwitch = player.locator('.patio-bag-toggle');
    for (const p of [coin, bandage]) {
      const point = await screens(player, p.id);
      await hand.take(point);
      await hand.move({ x: point.x - 29, y: point.y + 22 }, 4);
      await wait(
        player,
        (id) => {
          const s = JSON.parse(render_game_to_text());
          return (
            s.held === id &&
            s.loot.open &&
            s.pieces.find((p) => p.id === id)?.height > 0.32
          );
        },
        p.id
      );
      const target =
        p.kind === 'coin'
          ? pouch
          : player.locator('.patio-inventory-slot').first();
      await player.waitForFunction(
        () =>
          parseFloat(
            getComputedStyle(
              document.querySelector('.patio-bag-flap')
            ).getPropertyValue('--patio-bag-hinge')
          ) > 110
      );
      await hand.move(await center(target), 12);
      await hand.drop();
      const inBag = (page) =>
        wait(
          page,
          (id) =>
            JSON.parse(render_game_to_text()).pieces.some(
              (p) => p.id === id && p.parentId === 'puesto1:bolsa'
            ),
          p.id
        );
      await Promise.all([inBag(player), inBag(director)]);
      await wait(player, () => !JSON.parse(render_game_to_text()).loot.open);
    }
    console.log('Moneda y vendaje recogidos y sincronizados');
    if (touch) {
      const p = await center(bagSwitch);
      await player.touchscreen.tap(p.x, p.y);
    } else await bagSwitch.click();
    await player.waitForFunction(
      () =>
        parseFloat(
          getComputedStyle(
            document.querySelector('.patio-bag-flap')
          ).getPropertyValue('--patio-bag-tip')
        ) > 125
    );
    await screenshot(player, 'botin-noma-bolsa' + suffix);
    await hand.take(await center(pouch));
    await hand.move(
      {
        x: player.viewportSize().width * 0.63,
        y: player.viewportSize().height * 0.46,
      },
      10
    );
    await wait(
      player,
      (id) => JSON.parse(render_game_to_text()).held === id,
      coin.id
    );
    await hand.drop();
    await Promise.all(
      [player, director].map((p) =>
        wait(
          p,
          (id) =>
            JSON.parse(render_game_to_text()).pieces.some(
              (o) => o.id === id && !o.parentId
            ),
          coin.id
        )
      )
    );
    await wait(player, () => !JSON.parse(render_game_to_text()).loot.open);
    await wait(player, (id) => {
      const s = JSON.parse(render_game_to_text());
      return !s.rolling.includes(id) && !s.settling.includes(id);
    }, coin.id);
    const settledCoin = (await state(player)).pieces.find(
      (p) => p.id === coin.id
    );
    await player.reload();
    await wait(
      player,
      (id) =>
        window.render_game_to_text &&
        JSON.parse(render_game_to_text()).pieces.some((p) => p.id === id),
      coin.id
    );
    const restored = await state(player);
    assert.ok(!restored.loot.falling.length && !restored.fractures.length);
    const restoredCoin = restored.pieces.find((p) => p.id === coin.id);
    assert.equal(restoredCoin.x, settledCoin.x);
    assert.equal(restoredCoin.z, settledCoin.z);
    assert.deepEqual(restoredCoin.rotation, settledCoin.rotation);
    assert.equal(restored.gold, 2);
    assert.deepEqual(errors, []);
    console.log(
      'Retirada física, bolsa plegada y posición y oro conservados tras recargar'
    );
  } finally {
    await player.close();
    await director.close();
  }
}
(async () => {
  const browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    for (const touch of process.argv.includes('--touch')
      ? [true]
      : process.argv.includes('--mouse')
        ? [false]
        : [false, true])
      await run(browser, touch);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(
    e.stack.replace(/#invitacion=[\w-]+/g, '#invitacion=[omitida]')
  );
  process.exitCode = 1;
});
