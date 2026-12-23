// Ejercicio óptico y de manipulación en salas de ensayo aisladas.
// Ejecutar primero scripts/blender/abrir_estudio_velada.pyw --solo-servidor.
const { chromium, firefox } = require(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
);
const assert = require('node:assert/strict');
const path = require('node:path');
const origin = process.env.VELADA_URL || 'http://127.0.0.1:43241';
const base = origin + '/velada/';
const bran = '?ficha=bran&duelo=1&detalle=1';
const gecko = process.argv.includes('--firefox');
const chrome = process.argv.includes('--chrome');
const browserName = gecko
  ? 'firefox'
  : chrome
    ? 'chrome'
    : process.env.VELADA_GPU === '1'
      ? 'edge'
      : 'chromium';
const out = path.join('output', 'playwright', 'velada-estudio', browserName);
const errors = [];
const read = (p) => p.evaluate(() => JSON.parse(render_game_to_text()));
const hero = async (p) => (await read(p)).bran;
const describe = (p) => p.locator('#guia-paso').innerText();
const rail = (p) =>
  p
    .locator('#rail-dice button')
    .evaluateAll((nodes) => nodes.map((el) => el.getAttribute('aria-label')));
const photo = (p, name) =>
  p.screenshot({ path: path.join(out, name + '.png') });
const center = async (p, selector) => {
  const box = await p.locator(selector).boundingBox();
  assert.ok(box, 'No hay punto visible para ' + selector);
  return { x: box.x + box.width * 0.5, y: box.y + box.height * 0.5 };
};
const respect = async (p) => {
  await p.waitForFunction(
    () =>
      window.render_game_to_text &&
      JSON.parse(render_game_to_text()).relieve?.mesa3d?.solidos > 0,
    null,
    { timeout: 42000 }
  );
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(620);
};
async function open(
  b,
  query,
  { touch = false, reduced = false, onBefore, viewport } = {}
) {
  const p = await b.newPage({
    viewport:
      viewport ||
      (touch ? { width: 390, height: 844 } : { width: 1140, height: 840 }),
    hasTouch: touch,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const media = [];
  p.on('pageerror', (e) => errors.push(e.message.split('#')[0]));
  p.on('console', (e) => {
    if (
      e.type() === 'error' ||
      /INVALID_OPERATION|WebGL:|GL_INVALID|shader error/i.test(e.text())
    )
      errors.push(e.text().split('#')[0].slice(0, 200));
  });
  p.on('response', (r) => {
    const name = new URL(r.url()).pathname;
    if (r.status() >= 400) errors.push(r.status() + ' ' + name);
    if (name.startsWith('/velada/estudio/'))
      media.push({ name: name.split('/').pop(), status: r.status() });
  });
  await onBefore?.(p);
  await p.goto(base + query, { waitUntil: 'domcontentloaded' });
  await respect(p);
  return { p, media };
}
async function close(p) {
  assert.equal(
    await p.evaluate(() =>
      document.querySelector('#mesa-en-volumen').getContext('webgl2').getError()
    ),
    0
  );
  await p.close();
  assert.deepEqual(errors, []);
}
async function phase(p, expected) {
  await p.waitForFunction(
    (step) => {
      const g = JSON.parse(render_game_to_text()).bran?.guia;
      return (
        g?.paso === step &&
        (step === 'fin' || (g.origen && Number.isFinite(g.origen.x)))
      );
    },
    expected,
    { timeout: 10000 }
  );
  await p.waitForTimeout(380);
  return (await hero(p)).guia;
}
function tool(p, touch) {
  let device;
  async function finger(type, pos) {
    device ??= await p.context().newCDPSession(p);
    await device.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: pos
        ? [{ ...pos, id: 0, force: 0.5, radiusX: 2, radiusY: 2 }]
        : [],
    });
  }
  async function slide(a, b, during, backToStart = false) {
    assert.ok(a && b, 'Falta un extremo del gesto');
    if (touch) {
      await finger('touchStart', a);
      for (let j = 1; j <= 12; j++) {
        await finger('touchMove', {
          x: a.x + ((b.x - a.x) * j) / 12,
          y: a.y + ((b.y - a.y) * j) / 12,
        });
        await p.waitForTimeout(23);
      }
    } else {
      await p.mouse.move(a.x, a.y);
      await p.mouse.down();
      await p.mouse.move(b.x, b.y, { steps: 13 });
    }
    await p.waitForTimeout(140);
    await during?.();
    if (backToStart) {
      if (touch) await finger('touchMove', a);
      else await p.mouse.move(a.x, a.y, { steps: 8 });
      await p.waitForTimeout(120);
    }
    if (touch) await finger('touchEnd');
    else await p.mouse.up();
    await p.waitForTimeout(545);
  }
  return {
    slide,
    tap: (pos) =>
      touch ? p.touchscreen.tap(pos.x, pos.y) : p.mouse.click(pos.x, pos.y),
  };
}

async function reaction(
  b,
  {
    reverse = false,
    touch = false,
    extra = false,
    reduced = false,
    reload = false,
  } = {}
) {
  const { p, media } = await open(
    b,
    bran + '&guia=reaccion&estudio=reaccion&lupa=1',
    { touch, reduced }
  );
  const name = touch
    ? 'tactil'
    : reverse
      ? 'inverso'
      : extra
        ? 'doble'
        : 'defensa';
  const { slide } = tool(p, touch);
  let g = await phase(p, 'cubrir');
  const origenBran = g.destino;
  assert.equal(await p.locator('#optica-velada').count(), 0);
  assert.deepEqual((await hero(p)).accion, [6, 4, 2]);
  assert.ok(media.some((x) => x.name === 'pocion.bin' && x.status === 200));
  assert.ok(!media.some((x) => /fresno|reaccion|ramas/.test(x.name)));
  await slide(
    reverse ? await center(p, '#dice button[aria-label*="d6"]') : g.origen,
    g.destino
  );
  g = await phase(p, 'exceso');
  assert.equal((await rail(p)).length, 1);
  assert.deepEqual((await hero(p)).reaccion, []);
  await slide(g.origen, g.destino);
  g = await phase(p, 'respuesta');
  const expected = [
    {
      indice: reverse ? 0 : 1,
      caras: reverse ? 8 : 6,
      original: reverse ? 6 : 4,
      valor: 2,
      apoyado: true,
    },
  ];
  async function check() {
    const a = await hero(p);
    assert.deepEqual(a.reaccion, expected);
    assert.equal(a.golpe.surplus, 2);
    assert.equal(a.vida, 8);
    assert.deepEqual(a.accion, [2]);
    assert.deepEqual(await rail(p), [
      reverse
        ? 'Coger d6 de valor 4 de Gastados'
        : 'Coger d8 de valor 6 de Gastados',
    ]);
  }
  await check();
  await photo(p, name + '-dos');
  if (reload) {
    const lejano = (await read(p)).cells.find(
      (c) => c.x === 5 && c.y === 2
    ).screen;
    await slide(g.origen, lejano);
    await check();
    await p.reload({ waitUntil: 'domcontentloaded' });
    await respect(p);
    g = await phase(p, 'respuesta');
    await check();
  }
  if (extra) {
    await slide(await center(p, '#dice button[aria-label*="d4"]'), origenBran);
    g = await phase(p, 'respuesta');
    const a = await hero(p);
    assert.deepEqual(
      a.reaccion.map((d) => [d.caras, d.valor]),
      [
        [6, 2],
        [4, 2],
      ]
    );
    assert.equal(a.golpe.surplus, 4);
    assert.equal((await rail(p)).length, 1);
    await photo(p, name + '-cuatro');
  }
  await slide(g.origen, g.destino);
  await phase(p, 'fin');
  assert.match(await describe(p), extra ? /1 de Vida/ : /sin gastar pasos/);
  assert.deepEqual((await hero(p)).reaccion, []);
  assert.equal((await rail(p)).length, extra ? 3 : 2);
  await photo(p, name + '-fin');
  await close(p);
  console.log('Reacción', name, 'correcta');
}

// Sin el guion ni su pluma. La consigna nace con el gesto, la piedra de
// Vida lo anticipa y sólo la sala modifica las caras, la presión y la Vida.
async function checkCompactControls(p) {
  for (const [width, height] of [
    [320, 568],
    [340, 640],
    [390, 844],
    [844, 390],
    [360, 740],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(540);
    const conflicts = await p.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const collisions = [];
      for (const [a, b] of [
        ['#duelo-bran', '.mast nav'],
        ['#md-spine', '#marks-open'],
        ['#folio-abrir', '#regla-abrir'],
      ]) {
        const l = box(a);
        const r = box(b);
        if (
          l.left < r.right &&
          l.right > r.left &&
          l.top < r.bottom &&
          l.bottom > r.top
        )
          collisions.push(a + ' / ' + b);
      }
      return collisions;
    });
    assert.deepEqual(conflicts, [], 'Contactos a ' + width + '×' + height);
  }
}
async function feedback(b, touch = false) {
  const { p } = await open(b, bran, {
    touch,
    viewport: touch ? { width: 360, height: 740 } : undefined,
  });
  const { slide, tap } = tool(p, touch);
  if (touch) await checkCompactControls(p);
  const quiet = async () => {
    // Esperar al siguiente dibujo, sin agotar la duración de un aviso.
    await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    assert.equal((await read(p)).relieve.nota, null);
    assert.ok(await p.locator('#sala-aviso').isHidden());
    assert.equal(await p.locator('[data-gesto-bran="impacto"]').count(), 0);
  };
  const die = await center(p, '#dice button[aria-label*="d4"]');
  const { hero: self, foe } = await read(p);
  const waiting = async (over) => {
    const a = await hero(p);
    assert.equal(a.vida, 8);
    assert.deepEqual(a.accion, [6, 4, 2]);
    assert.equal(a.defensa.presion, 8);
    assert.equal(a.defensa.prevista, over ? 6 : 8);
    assert.equal(a.defensa.amenaza, over ? 0 : 1);
  };
  const prompt = async (text, error = false) => {
    // La nota se registra al pintar el tablón, también con WebGL por CPU.
    await p.waitForFunction(
      (error) => {
        const n = JSON.parse(render_game_to_text()).relieve.nota;
        return n?.ancla && n.aviso === error;
      },
      error,
      { timeout: 3500 }
    );
    const { nota } = (await read(p)).relieve;
    assert.ok(nota?.ancla, 'La pista debe caber en la madera');
    assert.equal(nota.texto, text);
    assert.equal(nota.aviso, error);
    assert.ok(await p.locator('#sala-aviso').isHidden());
  };
  await quiet();
  await waiting(false);
  // El tirador cambia de posición al abrir el cajón. Incluso en el
  // encuadre corto hay que encontrar madera libre y poder rectificar.
  await tap(await center(p, '#mat-lip'));
  await p.locator('#equipment-leaf').waitFor({ state: 'visible' });
  // El origen de la pieza se traslada desde la mano al abrir el cajón.
  await p.locator('#mat-drawer[data-motion="idle"] #equipment-leaf:not([inert])').waitFor({ state: 'visible' });
  const armor = await center(p, '#equipment-leaf [data-gear="armor"]');
  await slide(
    armor,
    { x: armor.x + 42, y: armor.y - 78 },
    async () => {
      await prompt('Al hueco o a la mesa');
      if (!touch) assert.equal((await read(p)).relieve.nota.ancla, 'equipo');
      await photo(p, touch ? 'equipo-tacto' : 'equipo-raton');
    },
    true
  );
  await quiet();
  await tap(await center(p, '#mat-lip'));
  await p.locator('#equipment-leaf').waitFor({ state: 'hidden' });
  const scroll = await center(p, '[data-gesto-bran^="scroll"]');
  await slide(scroll, self.screen, () => prompt('Termina el golpe'), true);
  assert.equal((await hero(p)).seleccion, null);
  await quiet();
  await waiting(false);
  // El borde tolerante de Gastados queda junto a Furia. No debe
  // consumir el dado de defensa al usar dos toques o dos clics.
  await tap(die);
  await p.waitForTimeout(170);
  await tap(await center(p, '[data-gesto-bran="furia0"]'));
  await p.waitForTimeout(480);
  await prompt('Lleva el 2 a Bran', true);
  await waiting(false);
  await tap(await center(p, '[data-gesto-bran="potion0"]'));
  await p.waitForTimeout(210);
  await prompt('Bebe en tu turno', true);
  assert.equal((await hero(p)).seleccion, null);
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).relieve.nota === null,
    null,
    { timeout: 5000 }
  );
  await quiet();
  if (!touch) {
    await p.mouse.move(die.x, die.y);
    await p.mouse.down();
    await p.waitForTimeout(180);
    await prompt('Lleva el 2 a Bran');
    for (const pos of [self.screen, foe.screen, die]) {
      await p.mouse.move(pos.x, pos.y, { steps: 9 });
      await p.waitForTimeout(150);
      await waiting(pos === self.screen);
    }
    await p.mouse.up();
    await p.waitForTimeout(470);
    await quiet();
  }
  await slide(die, foe.screen, async () => {
    await prompt('Lleva el 2 a Bran');
    await waiting(false);
  });
  await prompt('Lleva el 2 a Bran', true);
  await waiting(false);
  const id = touch ? 'tacto' : 'raton';
  await photo(p, 'regreso-' + id);
  await slide(die, self.screen, async () => {
    await prompt('Suelta para defender');
    await waiting(true);
    await photo(p, 'pista-' + id);
  });
  await quiet();
  assert.equal((await hero(p)).defensa.presion, 6);
  assert.deepEqual((await hero(p)).accion, [6, 4]);
  const aviso = (await hero(p)).aceptar;
  assert.equal(aviso?.verbo, 'Aceptar');
  const rival = (await read(p)).direccion.actores.find(a => a.nombre === 'Duende');
  assert.equal(aviso.atacante, rival.id);
  const d = (await read(p)).piezasDirigidas.dados.find(a => a.id === aviso.dado);
  if (!touch) {
    await p.mouse.move(d.screen.x, d.screen.y);
    await p.waitForTimeout(140);
    assert.match(await p.locator('#board').evaluate(el => getComputedStyle(el).cursor), /url\(|pointer/);
  }
  await photo(p, 'aceptar-' + id);
  await tap(touch ? aviso.centro : d.screen);
  await p.waitForFunction(
    () => !JSON.parse(render_game_to_text()).bran.defensa,
    null,
    { timeout: 5000 }
  );
  await p.waitForTimeout(350);
  await quiet();
  assert.equal((await hero(p)).vida, 8);
  await close(p);
  console.log('Pista en madera, retorno y presión con ' + id);
}
async function keyboard(b) {
  const { p } = await open(b, bran, { reduced: true });
  const board = p.locator('#board');
  assert.match(await board.getAttribute('aria-description'), /pulsa Intro/);
  await board.focus();
  await p.keyboard.press('Enter');
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).bran.vida === 7,
    null,
    { timeout: 5000 }
  );
  assert.equal((await hero(p)).defensa, null);
  assert.equal(await board.getAttribute('aria-description'), null);
  assert.equal((await read(p)).relieve.nota, null);
  await close(p);
  console.log('Defensa desde la peana con teclado y movimiento reducido');
}
// Detener sólo la orden probada sin bloquear el resto de la sala.
async function withHeldOrder(p, op, run) {
  if (!op) return run();
  let release;
  const hold = new Promise((resolve) => {
    release = resolve;
  });
  let delivered;
  let arrived;
  const pending = new Promise((resolve) => { arrived = resolve; });
  let count = 0;
  const delay = (route) => {
    const request = route.request();
    if (request.method() === 'POST' && request.postDataJSON().op === op) {
      count++;
      delivered = hold.then(() => route.continue());
      arrived();
      return delivered;
    }
    return route.continue();
  };
  await p.route('**/api/salas/**', delay);
  try {
    await run(async () => {
      let timer;
      try {
        await Promise.race([pending, new Promise((_,reject) => {
          timer = setTimeout(() => reject(new Error('Falta la orden ' + op)), 18000);
        })]);
      } finally { clearTimeout(timer); }
    });
    assert.ok(delivered, 'Falta la orden ' + op);
    assert.equal(count, 1, 'Orden repetida durante la espera de ' + op);
  } finally {
    release();
    await delivered;
    await p.unroute('**/api/salas/**', delay);
  }
}
async function strike(b) {
  const { p } = await open(b, bran);
  const { slide, tap } = tool(p, false);
  const { hero: self, foe } = await read(p);
  await slide(await center(p, '#dice button[aria-label*="d4"]'), self.screen);
  await tap(self.screen);
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).bran.turno === 'bran'
  );
  await p.waitForTimeout(740);
  await slide(await center(p, '[data-gesto-bran="potion0"]'), self.screen);
  assert.equal((await read(p)).relieve.nota.texto, 'Vida completa');
  for (const i of [0, 1]) {
    const origin = await center(p, '[data-gesto-bran="furia' + i + '"]');
    // Retener la primera entrega. Incluso con movimiento reducido, el
    // hueco vacío no debe admitir otro agarre ni repetir la pista.
    if (!i) await p.emulateMedia({ reducedMotion: 'reduce' });
    await withHeldOrder(p, i === 0 && 'rog.placeFury', async () => {
      await slide(origin, foe.screen, async () => {
        const n = (await read(p)).relieve.nota;
        assert.equal(n.texto, 'Furia al rival');
        assert.equal(n.aviso, false);
      });
      if (!i) {
        assert.ok(!(await hero(p)).rojos.some(Boolean));
        await p.mouse.move(origin.x, origin.y);
        await p.mouse.down();
        await p.mouse.move(origin.x - 42, origin.y - 45, { steps: 8 });
        assert.equal((await hero(p)).mano, null);
        assert.equal((await read(p)).relieve.nota, null);
        await p.mouse.move(origin.x, origin.y);
        await p.mouse.up();
      }
    });
    await p.waitForFunction(
      (slot) => !!JSON.parse(render_game_to_text()).bran.rojos[slot],
      i,
      { timeout: 5000 }
    );
    if (!i) await p.emulateMedia({ reducedMotion: 'no-preference' });
    assert.equal((await read(p)).relieve.nota, null);
    assert.equal((await hero(p)).rojos.filter(Boolean).length, i + 1);
  }
  // La lección clásica utiliza los granates sin valor grabado. Se apoyan
  // en la piedra junto al duende y se pueden agarrar por separado.
  const granates = await Promise.all(
    [0, 1].map((i) => center(p, '[data-gesto-bran="furia' + i + '"]'))
  );
  const { width } = await p.locator('[data-gesto-bran="furia0"]').boundingBox();
  for (const g of granates)
    assert.ok(Math.hypot(g.x - foe.screen.x, g.y - foe.screen.y) > width);
  assert.ok(Math.hypot(granates[0].x - granates[1].x, granates[0].y - granates[1].y) > width);
  await photo(p, 'granates-en-la-losa');
  await slide(await center(p, '#dice button[aria-label*="d6"]'), foe.screen);
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).bran.accion.length === 1,
    null,
    { timeout: 5000 }
  );
  await slide(
    await center(p, '[data-gear="axe"] button.die-bunk'),
    foe.screen,
    async () => {
      assert.equal((await read(p)).relieve.nota.texto, 'Al rival marcado');
    }
  );
  // El resultado y los críticos varían. Contrastar el grabado con la
  // tirada que la sala acaba de resolver, no con una suma prefijada.
  await p.waitForFunction(
    () => {
      const { bran: a } = JSON.parse(render_game_to_text());
      return a.resultado && a.impacto?.vidaPerdida != null;
    },
    null,
    { timeout: 38000 }
  );
  const a = await hero(p);
  assert.equal(a.cuenta, 'Golpe ' + a.resultado.pressure +
    (a.resultado.lost ? ' · −' + a.resultado.lost + ' Vida' : ''));
  assert.equal(a.impacto.vidaPerdida, a.resultado.lost);
  assert.ok(await p.locator('#sala-aviso').isHidden());
  assert.equal((await read(p)).relieve.nota, null);
  await p.waitForTimeout(710);
  await photo(p, 'golpe-en-el-pano');
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).bran.cuenta === '',
    null,
    { timeout: 5000 }
  );
  await close(p);
  console.log('Furia, acción y dado del arma sin guía ni rótulos en el mapa');
}
async function otherSeat(b, gm, viewport, reduced = true) {
  const keys = new URLSearchParams(new URL(gm.url()).hash.slice(1));
  async function table(key) {
    const res = await gm.request.get(origin + '/api/salas/' + keys.get('s'), {
      headers: { Authorization: 'Bearer ' + key },
    });
    assert.equal(res.status(), 200);
    return res.json();
  }
  const master = keys.get('k');
  const { invitation } = await table(master);
  assert.ok(invitation);
  const join = new URLSearchParams({ s: keys.get('s'), k: invitation });
  const { p: player } = await open(b, bran + '#' + join, { viewport, reduced });
  return { player, table, master, invitation };
}

// La sala prepara una tirada conocida. Se entra por la invitación normal,
// sin cargar el tutorial ni la ficha de ensayo en el móvil.
async function sharedDefense(b) {
  const context = await b.newContext();
  try {
    const url = origin + '/api/salas';
    const start = await context.request.post(url, { data: { op: 'defensa-de-bran' } });
    assert.equal(start.status(), 201);
    const { id, key } = await start.json();
    const room = async () => {
      const res = await context.request.get(url + '/' + id, {
        headers: { Authorization: 'Bearer ' + key },
      });
      assert.equal(res.status(), 200);
      return res.json();
    };
    const { table, invitation } = await room();
    const params = new URLSearchParams({ s: id, k: invitation });
    const { p } = await open(b, 'Jugador.html#' + params, {
      touch: true,
      reduced: true,
    });
    await p.waitForFunction(() => !!JSON.parse(render_game_to_text()).relieve.aceptar);
    const estado = await read(p);
    assert.equal(estado.bran, undefined);
    const aviso = estado.relieve.aceptar;
    assert.equal(aviso.atacante, table.attack.from);
    assert.equal(aviso.dado, table.attack.rolls[0]);
    assert.equal(aviso.verbo, 'Aceptar');
    await photo(p, 'aceptar-invitacion');
    await p.touchscreen.tap(aviso.centro.x, aviso.centro.y);
    await p.waitForFunction(() => !JSON.parse(render_game_to_text()).relieve.aceptar);
    const final = (await room()).table;
    assert.equal(final.attack, null);
    assert.equal(final.actors.find(a => a.id === 'bran').hp, 7);
    await close(p);
    console.log('La pluma de Jugador resuelve una sola vez el ataque del duende');
  } finally {
    await context.close();
  }
}

// Dos puestos reales, orientaciones distintas. La sala resuelve la tirada
// y el golpe una vez. Recargar sobre el resultado no lo debe disparar de nuevo.
async function sharedStrike(b) {
  const { p: gm } = await open(b, bran + '&inicio=ataque');
  const { player, table, master, invitation } =
    await otherSeat(b, gm, { width: 430, height: 900 });
  const { slide } = tool(gm, false);
  const { foe } = await read(gm);
  assert.equal((await hero(player)).turno, 'bran');
  await slide(await center(gm, '#dice button[aria-label*="d6"]'), foe.screen);
  await gm.waitForFunction(
    () => JSON.parse(render_game_to_text()).bran.accion.length === 2
  );
  await slide(await center(gm, '[data-gear="axe"] button.die-bunk'), foe.screen);
  await Promise.all([gm, player].map(p => p.waitForFunction(
    () => JSON.parse(render_game_to_text()).bran?.impacto?.fase === 'reposo',
    null, { timeout: 24000 }
  )));
  const a = await hero(gm), v = await hero(player);
  assert.equal(a.impacto.desenlace, 'herida');
  assert.equal(a.impacto.vidaPerdida, a.resultado.lost);
  assert.equal(a.cuenta, 'Golpe ' + a.resultado.pressure + ' · −' + a.resultado.lost + ' Vida');
  assert.equal(a.cuenta, v.cuenta);
  assert.equal(a.impacto.piedras, undefined);
  assert.equal(v.impacto.piedras, undefined);
  assert.equal(a.resultado.pressure, v.resultado.pressure);
  assert.equal(v.resultado.anchor, a.resultado.anchor);
  assert.equal(v.resultado.lost, a.resultado.lost);
  const roll = async key =>
    (await table(key)).table.rolls.find(x => x.id === a.resultado.anchor);
  const first = await roll(master);
  const guest = await roll(invitation);
  assert.equal(first.value, a.resultado.dice[0].value);
  assert.deepEqual(first.pose, guest.pose);
  await photo(player, 'impacto-compartido-vertical');
  await player.reload({ waitUntil: 'domcontentloaded' });
  await respect(player);
  assert.equal((await hero(player)).impacto, null);
  const again = await roll(invitation);
  assert.equal(again.value, first.value);
  assert.deepEqual(again.pose, first.pose);
  await close(player);
  await close(gm);
  console.log('La misma herida en dos puestos, sin repetir al reconectar');
}

async function strength(b) {
  const { p } = await open(b, bran);
  const { slide, tap } = tool(p, false);
  const { hero: self, foe } = await read(p);
  const weapon = '[data-gear="greatsword"] button.die-bunk[data-socket="0"]';
  await slide(await center(p, '#dice button[aria-label*="d4"]'), self.screen);
  await tap(self.screen);
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).bran.turno === 'bran'
  );
  await slide(
    await center(p, '#dice button[aria-label*="d6"]'),
    await center(p, '#spare-mould')
  );
  await p.waitForFunction(() => {
    const a = JSON.parse(render_game_to_text()).bran;
    return a.conjunto === 1 && !a.cambio.enVuelo.length;
  });
  await slide(await center(p, '#dice button[aria-label*="d8"]'), foe.screen);
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).bran.accion.length === 0,
    null,
    { timeout: 5000 }
  );
  await slide(await center(p, weapon), foe.screen, async () => {
    assert.equal((await read(p)).relieve.nota.texto, 'Fuerza al rival');
  });
  const blocked = await read(p);
  assert.equal(blocked.relieve.nota.texto, 'Fuerza al rival');
  assert.equal(blocked.relieve.nota.aviso, true);
  assert.equal(blocked.bran.talentos[0].spent, false);
  assert.ok(await p.locator('#sala-aviso').isHidden());
  await photo(p, 'pista-fuerza');
  await slide(await center(p, '[data-gesto-bran="talento0"]'), foe.screen);
  assert.equal((await read(p)).relieve.nota, null);
  await slide(await center(p, weapon), foe.screen, async () => {
    assert.equal((await read(p)).relieve.nota.texto, 'Al rival marcado');
  });
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).bran.talentos[0].spent,
    null,
    { timeout: 38000 }
  );
  await close(p);
  console.log('La pista de Fuerza permite completar el golpe del mandoble');
}
async function swap(b, touch = false) {
  const { p } = await open(b, bran + '&guia=defensa', { touch });
  const { slide, tap } = tool(p, touch);
  let g = await phase(p, 'defensa');
  await slide(g.origen, g.destino);
  g = await phase(p, 'sin-dano');
  assert.match(await describe(p), /peana de Bran/i);
  assert.equal((await read(p)).relieve.nota, null);
  await tap(g.origen);
  g = await phase(p, 'conjunto');
  const label = await p
    .locator('#dice button[aria-label*="d6"]')
    .getAttribute('title');
  assert.match(label, /Dado de acción/);
  const control = async () => {
    const a = await hero(p);
    assert.deepEqual(a.accion, [6, 4]);
    assert.equal(a.cd, 7);
    assert.equal(a.conjunto, 0);
    assert.equal(a.cambio.fase, 'sobre');
    assert.equal(a.cambio.cdPrevista, 6);
  };
  if (!touch) {
    await slide(g.origen, g.destino, async () => {
      await control();
      await p.mouse.move(g.origen.x, g.origen.y, { steps: 10 });
      await p.waitForTimeout(140);
    });
    g = await phase(p, 'conjunto');
    assert.equal((await rail(p)).length, 1);
    assert.equal((await hero(p)).cd, 7);
  }
  // Retener el pago de la funda al soltar. Volver a pasar por su hueco
  // mientras llega la respuesta no puede crear una segunda mano.
  await withHeldOrder(p, !touch && 'loadout', async () => {
    await slide(g.origen, g.destino, async () => {
      await control();
      await photo(p, touch ? 'funda-tactil' : 'funda');
    });
    if (!touch) {
      const waiting = await hero(p);
      assert.equal(waiting.cambio.fase, 'pago');
      assert.equal(waiting.guia.origen, null);
      assert.equal(waiting.cd, 7);
      await p.mouse.move(g.origen.x, g.origen.y);
      await p.mouse.down();
      await p.mouse.move(g.origen.x - 60, g.origen.y - 140, { steps: 10 });
      assert.equal((await read(p)).hand.kind, null);
      await p.mouse.move(g.origen.x, g.origen.y);
      await p.mouse.up();
    }
  });
  await phase(p, 'fin');
  // La lección avanza al aceptar el pago. Terminar de encajar las tablillas
  // lleva unos fotogramas más, salvo que se haya reducido el movimiento.
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).bran.cambio.enVuelo.length === 0,
    null,
    { timeout: 5000 }
  );
  const done = await hero(p);
  assert.deepEqual(done.accion, [6]);
  assert.equal(done.cd, 6);
  assert.equal(done.conjunto, 1);
  assert.equal(done.vida, 8);
  assert.deepEqual(done.cambio.enVuelo, []);
  assert.equal((await rail(p)).length, 2);
  await photo(p, touch ? 'mandoble-tactil' : 'mandoble');
  if (!touch) {
    await slide(
      await center(p, '#dice button[aria-label*="d8"]'),
      await center(p, '#spare-mould')
    );
    await phase(p, 'fin');
    const again = await hero(p);
    assert.deepEqual(again.accion, []);
    assert.equal(again.cd, 7);
    assert.equal(again.conjunto, 0);
    assert.equal((await rail(p)).length, 3);
  }
  await close(p);
  console.log('Funda', touch ? 'tacto' : 'ratón', 'correcta');
}

// El máster y Bran pueden completar el mismo gesto en vistas distintas.
// El 2 que gira en el d6 de defensa no debe consumir el 2 que queda en el d4.
async function shared(b) {
  const { p: gm } = await open(b, bran + '&guia=reaccion');
  const { player } = await otherSeat(b, gm, { width: 520, height: 920 });
  const play = async (stage) => {
    const g = await phase(gm, stage);
    await tool(gm, false).slide(g.origen, g.destino);
  };
  const wait = (p, test) => p.waitForFunction(test, null, { timeout: 16000 });
  await play('cubrir');
  await wait(
    player,
    () => JSON.parse(render_game_to_text()).bran.accion.length === 2
  );
  await tool(player, false).slide(
    await center(player, '#dice button[aria-label*="d6"]'),
    (await read(player)).hero.screen,
    async () => {
      const a = await read(player);
      assert.equal(a.bran.defensa.excedente, 2);
      assert.equal(a.relieve.nota.texto, 'Sobran 2');
      assert.equal((await read(gm)).relieve.nota, null);
    }
  );
  await phase(gm, 'respuesta');
  const dice = (await hero(player)).reaccion;
  assert.deepEqual(
    dice.map((d) => [d.caras, d.valor]),
    [[6, 2]]
  );
  assert.deepEqual((await hero(gm)).reaccion, dice);
  assert.equal((await rail(player)).length, 1);
  await photo(player, 'relevo');
  await play('respuesta');
  await phase(gm, 'fin');
  await wait(
    player,
    () => JSON.parse(render_game_to_text()).bran.turno === 'bran'
  );
  assert.equal((await rail(player)).length, 2);
  assert.deepEqual((await hero(player)).accion, [2]);
  await tool(player, false).slide(
    await center(player, '#dice button[aria-label*="d4"]'),
    await center(player, '#spare-mould')
  );
  await wait(gm, () => JSON.parse(render_game_to_text()).bran.conjunto === 1);
  for (const p of [player, gm]) {
    const h = await hero(p);
    assert.equal(h.vida, 8);
    assert.equal(h.cd, 6);
    assert.deepEqual(h.accion, []);
    assert.deepEqual(h.reaccion, []);
    assert.equal((await rail(p)).length, 3);
  }
  await photo(player, 'relevo-funda');
  await close(player);
  await close(gm);
  console.log('Relevo entre máster y Bran correcto');
}

// Una herida de verdad, una pieza de talento y una sola poción. Retener
// la petición permite comprobar qué ve el jugador durante la confirmación.
async function belt(b, { touch = false, taps = false } = {}) {
  const name = taps ? 'dos-toques' : touch ? 'tactil' : 'raton';
  const { p, media } = await open(b, bran + '&guia=equipo', {
    touch,
    reduced: taps,
    viewport: touch && !taps ? { width: 320, height: 568 } : undefined,
  });
  const { tap, slide } = tool(p, touch);
  let g = await phase(p, 'herida');
  for (const asset of ['vendaje.bin', 'pergamino.bin', 'talentos.bin', 'cinto.webp']) {
    assert.equal(media.filter(x => x.name === asset).length, 1, asset);
  }
  assert.equal((await hero(p)).vida, 8);
  await tap(g.origen);
  g = await phase(p, 'pasos');
  assert.equal((await hero(p)).vida, 7);
  const dentro = (pt) => {
    const { width, height } = p.viewportSize();
    assert.ok(pt.x > 0 && pt.x < width && pt.y > 0 && pt.y < height);
  };
  dentro(g.origen);
  dentro(g.destino);
  await withHeldOrder(p, 'rog.talent', async (received) => {
    await slide(g.origen, g.destino);
    await received();
    await tap(g.origen);
    const a = await hero(p);
    assert.equal(a.talentos[1].spent, false);
    assert.equal(a.pasos.bonus, 0);
  });
  g = await phase(p, 'pocion');
  dentro(g.origen);
  dentro(g.destino);
  const first = await hero(p);
  assert.equal(first.talentos[1].spent, true);
  assert.equal(first.pasos.bonus, 2);
  assert.ok(first.objetos.includes('Poción'));
  assert.deepEqual(first.accion, [6, 4, 2]);
  const casa = g.origen;
  const peana = g.destino;
  if (!taps) {
    await slide(casa, peana, async () => {
      assert.equal((await hero(p)).mano, 'potion0');
      await photo(p, 'cinturon-ofrecer-' + name);
    }, true);
    const back = await hero(p);
    assert.equal(back.pocion, null);
    assert.deepEqual(back.accion, first.accion);
    assert.equal(back.vida, 7);
    assert.ok(back.objetos.includes('Poción'));
  }
  await withHeldOrder(p, 'rog.potion', async (received) => {
    if (taps) { await tap(casa); await tap(peana); }
    else await slide(casa, peana);
    await received();
    const held = await hero(p);
    assert.equal(held.pocion, null);
    assert.equal(held.vida, 7);
    assert.deepEqual(held.accion, first.accion);
  });
  g = await phase(p, 'pagar');
  dentro(g.origen);
  dentro(g.destino);
  const paño = g.origen;
  assert.equal((await hero(p)).pocion.fase, 'pago');
  assert.equal(await p.locator('[data-gesto-bran="cura0"]:not([hidden])').count(), 0);
  await withHeldOrder(p, 'rog.potion', async (received) => {
    if (taps) {
      await tap(g.destino);
      assert.equal((await hero(p)).cambio.pideDado, 'heal');
      await tap((await phase(p, 'pagar')).origen);
    } else await slide(g.origen, g.destino, async () => {
      assert.equal((await hero(p)).cambio.fase, 'pocion');
    });
    await received();
    const held = await hero(p);
    if (!taps) assert.equal(held.cambio.fase, 'pagoFrasco');
    assert.equal(held.pocion.fase, 'pago');
    assert.equal(held.vida, 7);
    assert.deepEqual(held.accion, first.accion);
  });
  g = await phase(p, 'lanzar-cura');
  dentro(g.origen);
  dentro(g.destino);
  const gasto = () => center(p, '#rail-dice button[aria-label*="d4"]');
  if (!touch) {
    await slide(await gasto(), paño);
    await phase(p, 'pagar');
    assert.deepEqual((await hero(p)).accion, first.accion);
    assert.equal((await hero(p)).vida, 7);
    await slide(paño, peana);
    await phase(p, 'lanzar-cura');
    await p.reload({ waitUntil: 'domcontentloaded' });
    await respect(p);
    g = await phase(p, 'lanzar-cura');
  }
  await p.waitForTimeout(475);
  const ready = await hero(p);
  assert.equal(ready.pocion.fase, 'd4');
  assert.deepEqual(ready.accion, [6, 4]);
  assert.equal(ready.vida, 7);
  assert.equal(ready.curacion, null);
  await photo(p, 'cinturon-en-mano-' + name);
  await withHeldOrder(p, 'rog.heal', async (received) => {
    if (taps) { await tap(g.origen); await tap(g.destino); }
    else await slide(g.origen, g.destino);
    await received();
    const started = await hero(p);
    assert.equal(started.guia.paso, 'tirada');
    assert.equal(started.curacion, null);
    assert.deepEqual(started.accion, [6, 4]);
    assert.equal(started.vida, 7);
    assert.equal(started.pocion.fase, 'lanzando');
    assert.equal(await p.locator('[data-gesto-bran="cura0"]:not([hidden])').count(), 0);
    // La sala sólo ha recibido una tirada aunque la respuesta tarde.
    await tap(await center(p, '[data-gesto-bran="potion0"]'));
    assert.equal((await hero(p)).cambio.pideDado, null);
  });
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).bran.vida === 8,
    null, { timeout: 16000 }
  );
  if (taps) assert.equal((await hero(p)).curacion, null);
  else {
    const { curacion } = await hero(p);
    assert.equal(curacion.vida, 1);
    assert.equal(curacion.piedras, 1);
    assert.equal(curacion.porEncajar, 1);
    await p.waitForFunction(() => JSON.parse(render_game_to_text()).bran.curacion?.fase === 'verter');
    assert.equal((await hero(p)).guia.paso, 'tirada', 'La guía espera al corazón');
    await photo(p, 'cinturon-verter-' + name);
  }
  await phase(p, 'fin');
  await p.waitForFunction(() => !JSON.parse(render_game_to_text()).bran.curacion);
  const final = async () => {
    const a = await hero(p);
    assert.equal(a.curacion, null);
    assert.equal(a.guia.paso, 'fin');
    assert.equal(a.cambio.fase, '');
    assert.equal(a.cambio.pideDado, null);
    assert.equal(a.vida, 8);
    assert.deepEqual(a.accion, [6, 4]);
    assert.ok(!a.objetos.includes('Poción'));
    assert.equal(a.talentos[1].spent, true);
    assert.equal(a.pasos.bonus, 2);
    assert.ok(await p.locator('#sala-aviso').isHidden());
  };
  await final();
  await photo(p, 'cinturon-final-' + name);
  await p.reload({ waitUntil: 'domcontentloaded' });
  await respect(p);
  await final();
  if (!taps) {
    const before = await read(p);
    const now = before.bran.pocion.resultado;
    const d4 = before.piezasDirigidas.dados.find((d) => d.id === now);
    assert.equal(d4.caras, 4);
    await slide(d4.screen, before.hero.screen);
    await p.waitForFunction(
      (id) => JSON.parse(render_game_to_text()).bran.pocion.resultado !== id,
      now, { timeout: 9500 }
    );
    await phase(p, 'fin');
    const again = await read(p);
    assert.equal(again.piezasDirigidas.dados.some(d => d.id === now), false);
    assert.equal(again.bran.vida, 8);
    await final();
  }
  await slide(await center(p, '[data-gesto-bran="potion0"]'), casa);
  await phase(p, 'pocion');
  const restored = await hero(p);
  assert.equal(restored.vida, 7);
  assert.equal(restored.pocion, null);
  assert.ok(restored.objetos.includes('Poción'));
  assert.deepEqual(restored.accion, [6, 4]);
  await slide(await gasto(), paño);
  assert.deepEqual((await hero(p)).accion, [6, 4, 2]);
  assert.equal((await hero(p)).vida, 7);
  await photo(p, 'cinturon-devuelto-' + name);
  await close(p);
  console.log('Cinturón', name, 'pago, lanzamiento propio, recuperación y recarga correctos');
}

// Sincronizar la misma pieza entre el puesto del máster y la ficha individual.
// El jugador usa sus dados sin recibir el tutorial que abrió el máster.
async function sharedBelt(b) {
  const { p: gm } = await open(b, bran + '&guia=equipo');
  const { player, table, master, invitation } =
    await otherSeat(b, gm, { width: 390, height: 844 });
  const { slide } = tool(player, false);
  const wait = (fn) => player.waitForFunction(fn, null, { timeout: 16000 });
  const slot = (id) => center(player, '[data-gesto-bran="' + id + '"]');
  assert.ok(!(await hero(player)).guia);
  await tool(gm, false).tap((await phase(gm, 'herida')).origen);
  await wait(() => JSON.parse(render_game_to_text()).bran.vida === 7);
  await phase(gm, 'pasos');
  await withHeldOrder(player, 'rog.talent', async (received) => {
    await slide(await slot('talento1'), (await read(player)).hero.screen);
    await received();
    for (const p of [player, gm]) assert.equal((await hero(p)).pasos.bonus, 0);
  });
  await phase(gm, 'pocion');
  await wait(() => JSON.parse(render_game_to_text()).bran.talentos[1].spent);
  const loose = await center(player, '#dice button[aria-label*="d4"]');
  const bottle = await slot('potion0');
  // Incluso pagando primero el jugador tiene que mover el frasco.
  await slide(loose, bottle);
  await wait(() => JSON.parse(render_game_to_text()).bran.pocion?.fase === 'frasco');
  const self = (await read(player)).hero.screen;
  await slide(bottle, self);
  await wait(() => JSON.parse(render_game_to_text()).bran.pocion?.fase === 'd4');
  await phase(gm, 'lanzar-cura');
  await player.reload({ waitUntil: 'domcontentloaded' });
  await respect(player);
  for (const p of [player, gm]) {
    const held = await hero(p);
    assert.deepEqual(held.accion, [6, 4]);
    assert.equal(held.pocion.fase, 'd4');
    assert.equal(held.vida, 7);
  }
  await withHeldOrder(player, 'rog.heal', async (received) => {
    const target = (await read(player)).cells.find(c => c.x === 1 && c.y === 1);
    await slide(await slot('cura0'), target.screen);
    await received();
    for (const p of [player, gm]) {
      const state = await hero(p);
      assert.equal(state.curacion, null);
      assert.equal(state.vida, 7);
      assert.deepEqual(state.accion, [6, 4]);
      assert.equal(state.pasos.bonus, 2);
      assert.equal(state.pocion.pagada, true);
    }
  });
  await wait(() => JSON.parse(render_game_to_text()).bran.vida === 8);
  assert.equal((await hero(player)).curacion, null); // Prefiere menos movimiento.
  await gm.waitForFunction(() => JSON.parse(render_game_to_text()).bran.curacion?.vida === 1);
  await phase(gm, 'fin');
  const current = async (key) => {
    const updated = (await table(key)).table;
    assert.equal(updated.material.gear.potion.slot, 'absent');
    const dice = updated.rolls.filter(r => r.label === 'Poción de curación');
    assert.equal(dice.length, 1);
    return dice[0].id;
  };
  const id = await current(master);
  assert.equal(await current(invitation), id);
  await player.reload({ waitUntil: 'domcontentloaded' });
  await respect(player);
  assert.equal(await current(invitation), id);
  for (const p of [player, gm]) {
    const state = await hero(p);
    assert.equal(state.vida, 8);
    assert.deepEqual(state.accion, [6, 4]);
    assert.equal(state.talentos[1].spent, true);
    assert.ok(!state.objetos.includes('Poción'));
    assert.equal(state.curacion, null);
  }
  // Acuerdo verbal del máster. Bran mueve las dos piezas por sí mismo.
  const gasto = await center(player, '#rail-dice button[aria-label*="d4"]');
  await slide(gasto, loose);
  await wait(() => JSON.parse(render_game_to_text()).bran.accion.length === 3);
  assert.equal((await hero(player)).vida, 8);
  await slide(await slot('potion0'), bottle);
  await phase(gm, 'pocion');
  for (const p of [player, gm]) {
    const state = await hero(p);
    assert.equal(state.vida, 7);
    assert.deepEqual(state.accion, [6, 4, 2]);
    assert.equal(state.pocion, null);
    assert.ok(state.objetos.includes('Poción'));
    assert.equal((await read(p)).piezasDirigidas.dados.some(d => d.id === id), false);
  }
  await close(player);
  await close(gm);
  console.log('Bran paga antes, lanza y devuelve el material con el máster conectado');
}

// Con cuatro heridas las cuatro caras cambian la Vida. Es importante
// comprobar la cara real de Cannon y volver a tomar el mismo dado en mesa.
async function freeHeal(b, touch = false) {
  const { p } = await open(b, bran + '&inicio=cura', { touch });
  const { slide } = tool(p, touch);
  const slot = (id) => center(p, '[data-gesto-bran="' + id + '"]');
  const phaseOf = (state) => p.waitForFunction(
    (s) => JSON.parse(render_game_to_text()).bran.pocion?.fase === s,
    state, { timeout: 9000 }
  );
  const first = await read(p);
  assert.equal(first.bran.vida, 4);
  assert.equal(first.bran.turno, 'bran');
  assert.ok(!first.bran.guia);
  assert.deepEqual(first.bran.accion, [6, 4, 2]);
  const casa = await slot('potion0');
  const centro = first.hero.screen;
  const pago = await center(p, '#dice button[aria-label*="d6"]');
  const blanca = first.cells.find(c => c.x === 3 && c.y === 2).screen;
  await slide(casa, centro);
  await phaseOf('pago');
  await slide(pago, await slot('potion0'));
  await phaseOf('d4');
  await p.waitForTimeout(210);
  await photo(p, 'listo-para-curar' + (touch ? '-movil' : ''));
  assert.equal((await hero(p)).vida, 4);
  await slide(await slot('cura0'), blanca);
  const rolls = new Set();
  for (let i=0; i<(touch?2:4); i++) {
    await phaseOf('vacia');
    await p.waitForFunction(() => !JSON.parse(render_game_to_text()).bran.curacion);
    const current = await read(p);
    const id = current.bran.pocion.resultado;
    const d = current.piezasDirigidas.dados.find(o => o.id === id);
    assert.ok(d && !rolls.has(id), 'Bran vuelve a lanzar el d4');
    assert.ok(!current.piezasDirigidas.dados.some(o => rolls.has(o.id)), 'El d4 anterior sigue en la mesa');
    assert.equal(d.caras, 4);
    assert.equal(d.caraSuperior, d.valor);
    assert.equal(current.bran.vida, 4 + d.valor);
    assert.deepEqual(current.bran.accion, [6, 2]);
    assert.ok(Math.hypot(d.screen.x-centro.x,d.screen.y-centro.y)>22, 'El d4 tapa el retrato');
    rolls.add(id);
    if (i === (touch ? 1 : 3)) break;
    await slide(d.screen, centro);
    await p.waitForFunction(
      (prev) => JSON.parse(render_game_to_text()).bran.pocion.resultado !== prev,
      id, { timeout: 11000 }
    );
  }
  await slide(await slot('potion0'), casa);
  assert.equal((await hero(p)).vida,4);
  assert.equal((await hero(p)).pocion,null);
  await slide(await center(p, '#rail-dice button[aria-label*="d6"]'), pago);
  assert.deepEqual((await hero(p)).accion, first.bran.accion);
  await close(p);
  console.log('Cuatro heridas, d4 en mano y retorno de las dos piezas', touch?'en vertical':'con ratón');
}

async function carvings(b, touch = false) {
  for (const name of ['vendaje', 'pergamino', 'fuerza', 'atletismo', 'intimidacion', 'supervivencia']) {
    const { p, media } = await open(b, bran + '&estudio=' + name + '&lupa=1', {
      touch, viewport: touch ? { width: 320, height: 568 } : undefined,
    });
    await p.waitForFunction(() => JSON.parse(render_game_to_text()).estudio?.lupa?.disponible);
    const study = async () => (await read(p)).estudio;
    const medal = !['vendaje', 'pergamino'].includes(name);
    assert.ok(media.some(x => x.name === (medal ? 'talentos' : name) + '.bin'));
    assert.equal((await study()).variante, 'B');
    assert.equal((await study()).fallo, false);
    const box = p.locator('#lupa-velada');
    const before = (await study()).lupa;
    assert.ok(before.pitch > 0);
    assert.ok(await box.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight + 1), name);
    await photo(p, 'lupa-' + name + (touch ? '-tactil' : ''));
    if (medal) {
      const turn = box.locator('[data-cara]');
      if (touch) await turn.tap();
      else await turn.click();
      assert.ok((await study()).lupa.pitch < 0);
      await p.waitForFunction(() => document.querySelector('#lupa-velada [data-cara]').textContent === 'Anverso');
      await turn.click();
      assert.equal((await study()).lupa.pitch, before.pitch);
    }
    if (touch) await box.locator('[data-modo]').tap();
    else await p.keyboard.press('b');
    assert.equal((await study()).variante, 'A');
    await box.locator('[data-volver]').click();
    assert.equal((await study()).lupa, null);
    await p.locator('#optica-velada [data-ensayo="1"]').click();
    assert.equal((await study()).variante, 'B');
    assert.equal((await hero(p)).talentos.filter(t => t.spent).length, 0);
    const focus = p.locator('#optica-velada .ov-foco');
    assert.equal(await focus.isDisabled(), name === 'supervivencia');
    if (name === 'supervivencia') assert.equal(await focus.innerText(), 'En reserva');
    await close(p);
  }
  console.log('Seis tallas, cuatro reversos y cambio A/B', touch ? 'en vertical' : 'con ratón');
}

async function studio(b, tree, touch = false) {
  const tipo = tree ? 'arbol' : 'pocion';
  const qs = (tree ? '?escena=paso' : bran) + '&estudio=' + tipo + '&lupa=1';
  const { p, media } = await open(b, qs, { touch });
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).estudio?.lupa?.disponible,
    null,
    { timeout: 14500 }
  );
  const current = async () => (await read(p)).estudio;
  const before = await current();
  assert.equal(before.variante, 'B');
  assert.equal(before.fallo, false);
  assert.ok(
    media.some(
      (x) => x.name === (tree ? 'fresno.bin' : 'pocion.bin') && x.status === 200
    )
  );
  await photo(p, 'lupa-' + tipo + (touch ? '-tactil' : ''));
  if (!touch) {
    await p.keyboard.press('ArrowLeft');
    await p.keyboard.press('Equal');
    await p.waitForTimeout(300);
    const later = (await current()).lupa;
    assert.ok(later.escala > before.lupa.escala);
    assert.notEqual(later.yaw, before.lupa.yaw);
    await p.keyboard.press('b');
  } else {
    const mode = p.locator('#lupa-velada [data-modo]');
    if (!tree) {
      // Una pieza en horizontal, luego en vertical. La lupa ha de ofrecer
      // la otra variante sin exigir un segundo toque tras el giro.
      await p.setViewportSize({ width: 812, height: 375 });
      await p.waitForSelector('#lupa-velada:not([data-una])');
      await mode.tap();
      await p.waitForSelector('#lupa-velada[data-una]');
      await p.setViewportSize({ width: 320, height: 568 });
      await p.waitForFunction(
        () =>
          document.querySelector('#lupa-velada [data-modo]').textContent ===
          'Siguiente pieza'
      );
      assert.equal((await current()).variante, 'B');
    }
    await mode.tap();
  }
  assert.equal((await current()).variante, 'A');
  await p.locator('#lupa-velada [data-volver]').click();
  assert.equal((await current()).lupa, null);
  await p.locator('#optica-velada [data-ensayo="1"]').click();
  assert.equal((await current()).variante, 'B');
  const focus = p.locator('#optica-velada .ov-foco');
  if (touch) {
    const ruler = await p.locator('#optica-velada').boundingBox();
    assert.ok(ruler.x >= 0 && ruler.x + ruler.width <= p.viewportSize().width);
    await focus.tap();
  } else await focus.click();
  await p.waitForTimeout(600);
  await photo(p, 'mesa-' + tipo + (touch ? '-tactil' : ''));
  await close(p);
  console.log('Estudio', tipo, touch ? 'táctil' : 'normal', 'correcto');
}
// Sin preparar datos por API. Comprueba en la mesa del máster tanto la
// lectura de Entrada como la base efectiva al salir del Bestiario.
async function bases(b) {
  const { p } = await open(b, '', { viewport: { width: 1423, height: 884 } });
  const { tap, slide } = tool(p, false);
  const actors = async () => (await read(p)).direccion.actores;
  await p.locator('#md-spine').click();
  for (const [nombre, lado, nota] of [
    ['Ogro', '1', 'Grande · 1 × 1'],
    ['Trol', '1', 'Grande · 1 × 1'],
    ['Duende', '.5', 'Normal · ½'],
    ['Cíclope', '2', 'Grande · 2 × 2'],
  ]) {
    await p.locator('[data-md-entry]').filter({ hasText: nombre }).click();
    assert.equal(await p.locator('#md-size').inputValue(), lado);
    assert.ok((await p.locator('#md-placement-note').innerText()).includes(nota));
  }
  await p.locator('#md-staging summary').click();
  await p.locator('#md-hidden').uncheck();
  await p.locator('#md-take-pawn').click();
  await p.waitForTimeout(600);
  const { cells } = await read(p);
  const cell = (x, y) => cells.find((c) => c.x === x && c.y === y).screen;
  await tap(cell(4, 1));
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).direccion.actores.length === 3
  );
  await p.waitForTimeout(550);
  const [bran, duende, ciclope] = await actors();
  assert.deepEqual([bran.tamano, duende.tamano, ciclope.tamano], [0.5, 0.5, 2]);
  const sizes = async () => (await read(p)).direccion.peanas.map((a) => a.tamano);
  const antes = await sizes();
  for (const [x, y, rivales] of [
    [3, 2, [ciclope.id]],
    [3, 1, [duende.id, ciclope.id]],
    [3, 3, [ciclope.id]],
    [2, 2, []],
  ]) {
    const body = (await read(p)).direccion.peanas.find((a) => a.id === bran.id);
    const origen = cell(0, 0);
    const pos = {
      x: origen.x + body.x * (cell(1, 0).x - origen.x),
      y: origen.y + body.y * (cell(0, 1).y - origen.y) - 6,
    };
    await slide(pos, cell(x, y));
    const [jugador, ...otros] = await actors();
    assert.deepEqual([jugador.x, jugador.y], [x, y]);
    assert.deepEqual(new Set(jugador.duelos), new Set(rivales));
    for (const rival of otros)
      assert.equal(rival.duelos.includes(bran.id), rivales.includes(rival.id));
    assert.deepEqual(await sizes(), antes);
    if (rivales.length === 2) await photo(p, 'duelo-doble');
  }
  await close(p);
  console.log('Peanas constantes y contacto con el perímetro de una base 2 × 2');
}
async function run() {
  const b = gecko
    ? await firefox.launch()
    : await chromium.launch(
        chrome || process.env.VELADA_GPU === '1'
          ? {
              channel: chrome ? 'chrome' : 'msedge',
              args: process.platform === 'win32' ? ['--use-angle=d3d11'] : [],
            }
          : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
      );
  try {
    const cases = {
      bases: () => bases(b),
      defensaInvitado: () => sharedDefense(b),
      avisos: () => feedback(b),
      teclado: () => keyboard(b),
      golpe: () => strike(b),
      impacto: () => sharedStrike(b),
      fuerza: () => strength(b),
      cinturon: () => belt(b),
      cura: () => sharedBelt(b),
      curaLibre: () => freeHeal(b),
      tallas: () => carvings(b),
      recarga: () => reaction(b, { reload: true }),
      inverso: () => reaction(b, { reverse: true, reduced: true }),
      doble: () => reaction(b, { extra: true }),
      funda: () => swap(b),
      relevo: () => shared(b),
      arbol: () => studio(b, true),
      pocion: () => studio(b, false),
      ...(!gecko
        ? {
            tacto: () => reaction(b, { touch: true }),
            avisosTacto: () => feedback(b, true),
            cambio: () => swap(b, true),
            cinturonTacto: () => belt(b, { touch: true }),
            curaLibreTacto: () => freeHeal(b, true),
            toques: () => belt(b, { touch: true, taps: true }),
            tallasTacto: () => carvings(b, true),
            lupa: () => studio(b, false, true),
            ramaje: () => studio(b, true, true),
          }
        : {}),
    };
    const filtro = process.argv.slice(2).filter((s) => !s.startsWith('--'));
    for (const id of filtro.length ? filtro : Object.keys(cases))
      await cases[id]();
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(String(e.stack || e).replace(/#s=[^\s'"]+/g, '#privado'));
  process.exitCode = 1;
});
