// npm run velada con un archivo de ensayo. PLAYWRIGHT_MODULE como en el resto del Patio.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const origin = process.env.VELADA_URL || 'http://127.0.0.1:43218';
const out = process.env.VELADA_SHOTS || 'output/playwright/velada';
const errors = [];
const state = (p) => p.evaluate(() => JSON.parse(window.render_game_to_text()));
const shot = (p, name) => p.screenshot({ path: path.join(out, name + '.png') });
const idle = (p) =>
  p.waitForFunction(
    () =>
      window.render_game_to_text &&
      !JSON.parse(window.render_game_to_text()).busy
  );
const wait = (p, field, value) =>
  p.waitForFunction(
    ([k, v]) => JSON.parse(window.render_game_to_text())[k] === v,
    [field, value]
  );
async function cmd(p, name) {
  await p
    .locator('[data-do="' + name + '"]:visible')
    .first()
    .click({ timeout: 8000 });
  await idle(p);
}
async function tap(p, name) {
  const { screen } = await state(p);
  const pos = Array.isArray(name)
    ? screen.tiles[name[1]][name[0]]
    : screen.pieces[name];
  assert.ok(pos, 'No está en mesa ' + name);
  await p.mouse.click(...pos);
  await idle(p);
}
async function drag(p, key, to) {
  const { screen } = await state(p);
  const target = Array.isArray(to)
    ? screen.tiles[to[1]][to[0]]
    : screen.pieces[to];
  await p.mouse.move(...screen.pieces[key]);
  await p.mouse.down();
  await p.mouse.move(...target, { steps: 4 });
  await p.mouse.up();
  await idle(p);
}
async function page(browser, url, w = 1280, h = 720) {
  const p = await browser.newPage({
    viewport: { width: w, height: h },
    hasTouch: w < 600,
    reducedMotion: 'reduce',
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await p.goto(url);
  await p.waitForSelector('#boot', { state: 'hidden', timeout: 20000 });
  return p;
}
(async () => {
  await fs.mkdir(out, { recursive: true });
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader'],
  });
  let gm, player;
  try {
    gm = await page(browser, origin + '/velada/ensayo/');
    await shot(gm, 'general');
    const checked = await gm.evaluate(async () => {
      const { die } = await import('./dados.js');
      const { reading } = await import('./troqueles.js');
      const C = await import('./cannon-es.js');
      let total = 0;
      for (const sides of [4, 6, 8, 10, 12, 20]) {
        for (let value = 1; value <= sides; value++) {
          const d = die(sides, 0.3, value);
          const quaternion = new C.Quaternion(...d.quaternion.toArray());
          const r = reading({ sides, body: { quaternion } }, false);
          if ((r.value || 10) !== value || r.alignment < 0.99999)
            throw Error('d' + sides + ' · cara ' + value);
          total++;
        }
      }
      return total;
    });
    assert.equal(checked, 60);
    await tap(gm, 'master/');
    await cmd(gm, 'forest');
    assert.ok((await state(gm)).background);
    for (const [kind, pos] of [
      ['tree', [0, 0]],
      ['chest', [5, 0]],
      ['light', [0, 3]],
      ['hazard', [4, 2]],
    ]) {
      await tap(gm, 'master/');
      await cmd(gm, 'props:' + kind);
      await tap(gm, pos);
    }
    assert.equal((await state(gm)).props.length, 4);
    await gm.mouse.move(825, 421);
    await gm.mouse.down({ button: 'right' });
    await gm.mouse.move(768, 354, { steps: 2 });
    await gm.mouse.up({ button: 'right' });
    await shot(gm, 'bosque');
    await cmd(gm, 'home');
    await tap(gm, 'master/');
    await cmd(gm, 'stone');
    assert.equal((await state(gm)).background, false);
    for (const pos of [
      [0, 0],
      [5, 0],
      [0, 3],
      [4, 2],
    ]) {
      await tap(gm, 'master/');
      await cmd(gm, 'props:erase');
      await tap(gm, pos);
    }
    assert.equal((await state(gm)).props.length, 0);
    console.log('Cartografía, miniaturas y cámara correctas');
    await cmd(gm, 'case');
    await shot(gm, 'estuche');
    await tap(gm, 'die/20');
    await cmd(gm, 'inhand');
    await shot(gm, 'obsidiana');
    const before = (await state(gm)).sample.orientation;
    await gm.mouse.move(540, 327);
    await gm.mouse.down();
    await gm.mouse.move(630, 401, { steps: 3 });
    await gm.mouse.up();
    assert.notDeepEqual((await state(gm)).sample.orientation, before);
    await cmd(gm, 'prev');
    await cmd(gm, 'prev');
    await cmd(gm, 'prev');
    await cmd(gm, 'finishDie');
    await cmd(gm, 'finishDie');
    assert.equal((await state(gm)).sample.material, 'critico');
    await shot(gm, 'granate');
    await cmd(gm, 'case');
    await tap(gm, 'die/20');
    await cmd(gm, 'free');
    const d = (await state(gm)).rolls.at(-1);
    assert.ok(d.sides === 20 && d.value >= 1 && d.value <= 20);
    await cmd(gm, 'recall');
    assert.equal((await state(gm)).rolls.length, 0);
    await drag(gm, 'pawn/bran', [2, 2]);
    assert.equal((await state(gm)).actors[0].x, 2);
    console.log('Estuche, tirada libre, recogida y movimiento correctos');
    await cmd(gm, 'seats');
    await cmd(gm, 'invite:bran');
    const link = await gm.evaluate(() => navigator.clipboard.readText());
    assert.match(link, /\/velada\/ensayo\/#s=/);
    player = await page(browser, link, 390, 844);
    assert.equal((await state(player)).role, 'player');
    await shot(player, 'movil');
    const die = (await state(player)).screen.pieces['die/12'];
    await player.touchscreen.tap(...die);
    await cmd(player, 'inhand');
    await shot(player, 'movil-dado');
    await cmd(player, 'home');
    await cmd(gm, 'close');
    const foe = (await state(gm)).actors[1].id;
    const pawn = 'pawn/' + foe;
    await tap(gm, pawn);
    await cmd(gm, 'detail');
    await cmd(gm, 'visibility');
    await player.waitForFunction(
      () => JSON.parse(window.render_game_to_text()).actors.length === 1
    );
    assert.ok(
      !(await player.evaluate(() => window.render_game_to_text())).includes(
        'Duende'
      )
    );
    await tap(gm, pawn);
    await cmd(gm, 'detail');
    await cmd(gm, 'visibility');
    await player.waitForFunction(
      () => JSON.parse(window.render_game_to_text()).actors.length === 2
    );
    await cmd(gm, 'open');
    await wait(player, 'phase', 'iniciativa');
    await cmd(player, 'pool');
    await wait(gm, 'phase', 'turnos');
    let t = await state(player);
    assert.deepEqual(
      t.dice.map((d) => d.value),
      (await state(gm)).dice.map((d) => d.value)
    );
    await shot(player, 'movil-iniciativa');
    await shot(gm, 'iniciativa');
    console.log('Visibilidad e iniciativa sincronizadas');
    if (t.active !== foe) {
      await cmd(player, 'pass');
      await wait(gm, 'active', foe);
    }
    await tap(gm, 'pawn/bran');
    await cmd(gm, 'attack:bran');
    await player.waitForFunction(
      () => JSON.parse(window.render_game_to_text()).attack
    );
    await shot(player, 'defensa');
    await tap(player, 'action/1');
    t = await state(player);
    if (t.attack)
      await cmd(
        player,
        t.attack.guard > t.attack.pressure ? 'stay' : 'resolve'
      );
    await wait(gm, 'attack', null);
    await cmd(gm, 'pass');
    await player.waitForFunction(
      (id) => JSON.parse(window.render_game_to_text()).active !== id,
      foe
    );
    if ((await state(player)).phase === 'iniciativa') await cmd(player, 'pool');
    if ((await state(player)).active === foe) {
      await wait(gm, 'active', foe);
      await cmd(gm, 'pass');
    }
    await wait(player, 'active', 'bran');
    await tap(player, 'action/0');
    await tap(player, pawn);
    assert.equal((await state(player)).dice[0].use, 'aim');
    await shot(player, 'marcado');
    await cmd(player, 'attack:' + foe);
    await wait(player, 'attack', null);
    assert.equal((await state(player)).dice[0].use, 'spent');
    await player.reload();
    await player.waitForSelector('#boot', { state: 'hidden' });
    assert.equal((await state(player)).dice[0].use, 'spent');
    console.log('Golpe, defensa y gasto tras recargar correctos');
    await cmd(gm, 'book');
    await cmd(gm, 'master');
    await cmd(gm, 'finish');
    await wait(player, 'phase', 'botin');
    await cmd(gm, 'master');
    await cmd(gm, 'camp');
    await wait(player, 'phase', 'campamento');
    await cmd(gm, 'seats');
    for (let i = 2; i <= 4; i++) {
      await gm.locator('form#seat button').click();
      await idle(gm);
      assert.equal(
        (await state(gm)).actors.filter((a) => a.id.startsWith('puesto'))
          .length,
        i - 1
      );
    }
    await shot(gm, 'cuatro-puestos');
    await cmd(gm, 'close');
    await shot(gm, 'grupo');
    assert.deepEqual(errors, []);
    console.log('Campamento y cuatro puestos correctos');
  } catch (error) {
    for (const [name, p] of [
      ['gm', gm],
      ['player', player],
    ])
      if (p) {
        const t = await state(p);
        console.log(
          name,
          t.phase,
          t.pick,
          t.mode,
          t.notice,
          t.active,
          t.modal,
          t.dice
        );
        await shot(p, 'error-' + name);
      }
    console.log(errors);
    throw error;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
