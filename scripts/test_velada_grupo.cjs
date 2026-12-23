const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const origin = process.env.VELADA_URL || 'http://127.0.0.1:43218';
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader'],
  });
  try {
    const errors = [];
    let conflicts = 0;
    const pg = async (url) => {
      const page = await b.newPage({
        viewport: { width: 520, height: 776 },
        reducedMotion: 'reduce',
      });
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => {
        if (r.status() === 409) conflicts++;
      });
      await page.goto(url);
      await page
        .waitForSelector('#boot', { state: 'hidden', timeout: 30000 })
        .catch(async (e) => {
          console.log(await page.locator('#boot').innerText(), errors);
          throw e;
        });
      return page;
    };
    const get = async (p) =>
      await p.evaluate(() => JSON.parse(window.render_game_to_text()));
    const master = await pg(origin + '/velada/ensayo/');
    const cred = new URLSearchParams(new URL(master.url()).hash.slice(1));
    const endpoint = origin + '/api/salas/' + cred.get('s');
    const headers = {
      Authorization: 'Bearer ' + cred.get('k'),
      'Content-Type': 'application/json',
    };
    const read = async () => await (await fetch(endpoint, { headers })).json();
    const send = async (body) => {
      const rev = (await read()).rev;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ rev, event: crypto.randomUUID(), ...body }),
      });
      assert.equal(res.status, 200);
      return await res.json();
    };
    for (let i = 2; i <= 4; i++)
      await send({
        op: 'puesto.abrir',
        seat: 'puesto' + i,
        name: 'Hero ' + i,
        x: i,
        y: 3,
      });
    const room = await send({ op: 'rog.open' });
    const group = [];
    for (const k of [room.invitation, ...Object.values(room.invitations)]) {
      group.push(await pg(origin + '/velada/ensayo/#s=' + cred.get('s') + '&k=' + k));
    }
    console.log('5 clientes conectados');
    await Promise.all(
      group.map((p) => p.locator('[data-do=pool]').click({ timeout: 30000 }))
    );
    await Promise.all(
      [...group, master].map((p) =>
        p.waitForFunction(
          () => JSON.parse(window.render_game_to_text()).phase === 'turnos',
          null,
          { timeout: 35000 }
        )
      )
    );
    const info = await read();
    const states = await Promise.all(group.map(get));
    assert.equal(info.table.rolls.length, 12);
    assert.ok(
      states.every(
        (s) =>
          s.dice.every((d) => d.value > 0) && s.active === info.table.active
      )
    );
    assert.equal(new Set(info.table.rolls.map((r) => r.id)).size, 12);
    for (const s of states) {
      assert.equal(s.rolls.length, 12);
      assert.ok(
        s.dice.every((d) =>
          info.table.rolls.some((r) => r.id === d.rollId && r.value === d.value)
        )
      );
    }
    assert.deepEqual(errors, []);
    console.log({
      conflicts,
      results: states.map((s) => s.dice.map((d) => d.value)),
      rolls: info.table.rolls.length,
    });
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
