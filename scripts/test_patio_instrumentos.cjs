// Con npm run velada. Las pruebas abren sus propias salas, también para los invitados.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const origin = process.env.VELADA_URL || 'http://127.0.0.1:43218';
const gpu = process.env.VELADA_GPU === '1';
const folder = 'output/playwright/patio-relieve';
const errors = [];
const delay = (p, t = 550) => p.waitForTimeout(t);
const state = (p) => p.evaluate(() => JSON.parse(render_game_to_text()));
const snapshot = (p, name, clip) =>
  p.screenshot({ path: path.join(folder, 'prueba-' + name + '.png'), clip });
const point = async (p, x, y) => {
  const s = await state(p);
  const grid = s.relieve.orbita?.celdas || s.cells;
  return grid.find((c) => c.x === x && c.y === y).screen;
};
const key = async (p, keys) => {
  for (const k of keys.split(' ')) await p.keyboard.press(k);
};
const command = async (p, op, fields) => {
  const ok = await p.evaluate(
    ([op, fields]) => window.ensayo.send(op, fields),
    [op, fields]
  );
  assert.ok(ok, op);
};
async function ready(page) {
  await page.waitForFunction(
    () =>
      window.render_game_to_text &&
      JSON.parse(render_game_to_text()).relieve?.mesa3d?.solidos > 0,
    null,
    { timeout: 50000 }
  );
  await page.evaluate(() => document.fonts.ready);
  await delay(page);
}
// Añadir sondas a una copia en memoria de la página de prueba. Consultar el
// estado final de la sala no detectaría una cara intrusa entre dos fotogramas.
async function instrument(route) {
  const res = await route.fetch();
  let src = await res.text();
  function before(anchor, body) {
    assert.ok(src.includes(anchor), 'Sonda desactualizada ' + anchor);
    src = src.replace(anchor, () => body + '\n' + anchor);
  }
  before(
    'init().then(abrirDetalleInicial)',
    `
    window.ensayo={
      send:direccion.mandar,
      position(i){const a=reserveCloth.pose(i);return a&&tableScreen(a.x,a.y,a.z)},
      slot(i){return direccion.estado.pool[i]},
      viajando(i){return transitoDeDados.ocupado(looseDice[i]?.directedId)||transitoDeDados.pendiente(looseDice[i]?.directedId)},
      scene(){const {props,edges,lines}=direccion.estado.scene;return {props,edges,lines}},
      floor(){const {loot,scene,utiles}=direccion.estado;return {loot,instance:scene.instance,items:utiles.items}},
      lightAt(x,y){
        const m=fuegoDeMesa.sheet;
        if(!m||view.portrait)return null;
        const d=m.width/view.cols;
        return m.data[4*(Math.floor((y+.5)*d)*m.width+Math.floor((x+.5)*d))];
      },
      focus(){camaraMapa.enfocar(3,ground(view.left+.6*view.tile,view.top+view.tile));visualDirty=true;},
      frames:null
    };
  `
  );
  const update = 'function update(items, reserve) {';
  assert.ok(src.includes(update));
  src = src.replace(
    update,
    update +
      `
    if(window.ensayo?.frames){
      ensayo.frames.push({held:!!heldDie,released:ensayo.released,heading:$('tray-engraving').textContent,d6:[]});
      if(ensayo.frames.length>850)ensayo.frames.shift();
    }`
  );
  before(
    'const model = t.dieMesh(d.sides)',
    `
    if(d.sides===6&&window.ensayo?.frames?.length){
      const {x,y}=volumen.screen(where);
      ensayo.frames.at(-1).d6.push({x,y,finish:d.finish});
    }`
  );
  // Sólo observamos las coordenadas proyectadas. El gesto entra por el
  // lienzo con la misma captura de puntero que utiliza una persona.
  before(
    'const reporting = summary;',
    'window.proyectarEnsayo = (point) => projected(point);'
  );
  before(
    'const offset = pos(well.x, well.y, z);',
    'window.centroDelPozo = pos(well.x+well.w*.5, well.y+well.h*.5, z);'
  );
  before(
    'const model = t.dieMesh(d.sides)',
    `if(d.sides===6 && opt.target===weaponMat)window.dadoDelPano=where;
    if(d.sides===6 && d.finish==='steel')window.dadoDelEquipo=volumen.screen(where);`
  );
  await route.fulfill({ response: res, body: src });
}
async function open(b, url = origin + '/velada/', width = 1440, height = 870) {
  const page = await b.newPage({ viewport: { width, height }, hasTouch: true });
  await page.addInitScript(() =>
    window.addEventListener(
      'pointerup',
      () => {
        if (window.ensayo?.frames) window.ensayo.released = true;
      },
      true
    )
  );
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (e.type() === 'error' && !e.text().includes('400 (Bad Request)'))
      errors.push(e.text().slice(-226));
  });
  if (url === origin + '/velada/') await page.route('**/velada/', instrument);
  await page.goto(url);
  await ready(page);
  return page;
}
async function guest(b, p, seat = 'bran', width = 1170, height = 770) {
  const h = new URLSearchParams(new URL(p.url()).hash.slice(1));
  const sala = h.get('s');
  const r = await fetch(origin + '/api/salas/' + sala, {
    headers: { Authorization: 'Bearer ' + h.get('k') },
  });
  assert.ok(r.ok);
  const data = await r.json();
  const token = seat === 'bran' ? data.invitation : data.invitations[seat];
  assert.ok(token);
  return open(
    b,
    origin +
      '/velada/Jugador.html#' +
      new URLSearchParams({ s: sala, k: token }),
    width,
    height
  );
}
async function tray(p) {
  const rail = await p.locator('#rail-dice').boundingBox();
  const spent = {
    x: rail.x + rail.width * 0.5,
    y: rail.y + rail.height * 0.48,
  };
  const get = () => p.evaluate(() => ensayo.position(1));
  const slot = () => p.evaluate(() => ensayo.slot(1));
  let deny = false;
  const observed = [];
  let gate;
  await p.route('**/api/salas/*', async (r) => {
    const req = r.request();
    if (
      req.method() === 'POST' &&
      ['lend', 'free', 'tray', 'putdie'].includes(req.postDataJSON().op)
    ) {
      observed.push(req.postDataJSON().op);
      if (gate) await gate;
      await delay(p, 610);
      if (deny)
        return r.fulfill({
          status: 400,
          json: { error: 'Prueba de rechazo de la entrega' },
        });
    }
    await r.continue();
  });
  async function drag(from, to, tag) {
    await p.mouse.move(from.x, from.y);
    await p.mouse.down();
    await delay(p, 150);
    await p.mouse.move(to.x, to.y, { steps: 10 });
    await delay(p, 120);
    await p.evaluate(() => {
      ensayo.frames = [];
      ensayo.released = false;
    });
    await p.mouse.up();
    await delay(p, gpu ? 190 : 320);
    if (tag)
      await snapshot(p, tag, { x: 680, y: 550, width: 499, height: 320 });
    await delay(p, gpu ? 1010 : 1980);
    if (!gate)
      await p.waitForFunction(() => !ensayo.viajando(1), null, {
        timeout: 8500,
      });
    const frames = await p.evaluate(() => {
      const a = ensayo.frames;
      ensayo.frames = null;
      return a;
    });
    assert.ok(frames.length > 0, tag);
    return frames;
  }
  function check(frames, zone, weapon = false) {
    // Sólo el d6 de esta zona. El del estuche está arriba y el del hacha a la izquierda.
    const dice = frames.map((f) =>
      f.d6.filter((a) => a.x > (weapon ? 440 : 680) && a.x < 1160 && a.y > 500)
    );
    assert.ok(
      dice.every((q) => q.length === 1),
      zone +
        ' · Al menos un cuadro vacío o duplicado ' +
        dice.filter((a) => a.length !== 1).length
    );
    if (zone === 'gastados')
      assert.ok(
        dice.every((q) => q[0].y > rail.y - 24),
        'Reapareció en acciones antes de caer en Gastados'
      );
    if (zone === 'reserva')
      assert.ok(
        dice.every((q) => q[0].y < rail.y),
        'Volvió a aparecer en Gastados'
      );
    if (['gastados', 'reserva'].includes(zone)) {
      // Puede dibujarse otro cuadro entre el muestreo y el pointerup real.
      // Mientras sigue en la mano todavía no aporta Defensa.
      for (const f of frames.filter((f) => !f.released)) {
        assert.ok(f.held);
        assert.equal(f.heading, 'Defensa 0 · 0 dados');
      }
      const expected =
        zone === 'gastados' ? 'Defensa 0 · 0 dados' : 'Defensa 5 · 1 dado';
      assert.deepEqual(
        [...new Set(frames.filter((f) => f.released).map((f) => f.heading))],
        [expected],
        zone + ' · La leyenda y el dado se separaron'
      );
    }
  }
  const initial = await get();
  assert.ok(initial);
  const fresh = await drag(initial, spent);
  assert.equal((await state(p)).gastados.length, 0);
  const reminder = async () => (await state(p)).relieve?.nota;
  if (gpu) {
    const note = await reminder();
    assert.ok(note?.aviso, 'Explicación del retorno al paño');
    assert.match(note.texto, /Lanza el dado antes/);
    assert.ok(await p.locator('#sala-aviso').isHidden());
  }
  assert.ok(!(await slot()).value);
  assert.ok(await get(), 'El d6 sin tirar regresa al paño');
  assert.equal(observed.length, 0);
  check(fresh, 'retorno');
  await command(p, 'pool', { actor: 'bran', faces: [8, 5, 4] });
  await command(p, 'assign', {
    actor: 'bran',
    index: 1,
    target: 'reserve',
    position: { x: 0.5, y: 0.5 },
  });
  await delay(p, 990);
  assert.ok(
    !(await reminder())?.aviso,
    'El aviso anterior terminó con la tirada'
  );
  const cloth = await get();
  const down = await drag(cloth, spent, 'viaje-gastados');
  check(down, 'gastados');
  const point = (await state(p)).gastados[0]?.screen;
  assert.ok(point);
  assert.equal((await slot()).value, 5);
  const back = await drag(point, cloth, 'viaje-reserva');
  check(back, 'reserva');
  assert.ok(await get());
  assert.equal((await slot()).value, 5);
  deny = true;
  const rejected = await drag(await get(), spent);
  check(rejected, 'rechazo');
  assert.equal((await state(p)).gastados.length, 0);
  assert.ok(await get());
  assert.equal((await slot()).value, 5);
  assert.ok(observed.length >= 3);
  console.log(
    'Reserva ⇄ Gastados y rechazo con 610 ms de latencia',
    down.length + back.length + rejected.length,
    'cuadros'
  );
  deny = false;
  for (const refuse of [false, true]) {
    // Intercalar otro gesto antes del primer acuse, por muy rápido que
    // conteste la sala. El segundo viaje debe empezar sin esperar a la red.
    const before = observed.length;
    let release;
    gate = new Promise((resolve) => {
      release = resolve;
    });
    deny = refuse;
    try {
      check(await drag(await get(), spent), 'gastados');
      const source = (await state(p)).gastados[0]?.screen;
      assert.ok(source);
      check(await drag(source, cloth), 'reserva');
      assert.equal(
        observed.length,
        before + 1,
        'Esperar la primera orden para enviar la vuelta'
      );
      assert.equal((await slot()).use, 'reserve');
      assert.ok(await p.evaluate(() => ensayo.viajando(1)));
    } finally {
      gate = null;
      release();
    }
    await p.waitForFunction(() => !ensayo.viajando(1), null, { timeout: 8500 });
    assert.equal(
      observed.length,
      before + (refuse ? 1 : 2),
      'Un rechazo no genera una segunda entrega'
    );
    assert.equal((await slot()).use, 'reserve');
    assert.equal((await state(p)).gastados.length, 0);
    assert.ok(await get());
    deny = false;
  }
  console.log(
    'Segundo agarre antes de confirmar el primero, con aceptación y con rechazo'
  );
  await key(p, 'o');
  const settle = async () => {
    await p.waitForFunction(
      () =>
        JSON.parse(render_game_to_text()).relieve.orbita?.encuadrando === false
    );
    await delay(p, 270);
  };
  await settle();
  async function entrega(from, to, destination, focus) {
    const sent = observed.length;
    await drag(from, to);
    // Distinguir una pulsación perdida de una respuesta que aún no ha llegado.
    await p
      .waitForFunction((use) => ensayo.slot(1).use === use, destination, {
        timeout: 5000,
      })
      .catch(async () => {
        assert.fail(
          'Giro ' +
            focus +
            ' hacia ' +
            destination +
            '. Órdenes ' +
            JSON.stringify(observed.slice(sent)) +
            '. Resultado ' +
            JSON.stringify(await slot())
        );
      });
    assert.equal(observed.length, sent + 1, 'Una única entrega por gesto');
  }
  for (const focus of ['ficha', 'mas']) {
    await p.locator('#camara-de-mesa [data-do=' + focus + ']').click();
    await settle();
    const [src, dst] = await p.evaluate(() => [
      proyectarEnsayo(dadoDelPano),
      proyectarEnsayo(centroDelPozo),
    ]);
    await entrega(src, dst, 'spent', focus);
    assert.equal((await slot()).use, 'spent');
    const d6 = (await state(p)).relieve.orbita.objetos.find(
      (item) =>
        item.tipo === 'd6' &&
        Math.hypot(item.screen.x - dst.x, item.screen.y - dst.y) < 70
    );
    assert.ok(d6, 'El mismo dado llegó a la cubeta de Gastados');
    await entrega(d6.screen, src, 'reserve', focus);
    const current = await slot();
    assert.deepEqual([current.use, current.value], ['reserve', 5]);
    assert.equal(
      await p.locator('#tray-engraving').textContent(),
      'Defensa 5 · 1 dado'
    );
    assert.equal((await state(p)).gastados.length, 0);
  }
  console.log('El d6 vuelve a Defensa en ambos lados del giro');
}
async function loans(b) {
  for (const op of ['lend', 'free']) {
    const p = await open(b);
    // El marco y sus alojamientos cambian el encuadre. Agarrar cada d6
    // en su posición visible y seguir contando todos los fotogramas.
    const src =
      op === 'lend'
        ? (await state(p)).bancoDados.estuche.muestras.find(
            (d) => d.id === 'accion/d6'
          )?.screen
        : await p.evaluate(() => window.dadoDelEquipo);
    assert.ok(src, 'No se encontró el d6 de origen ' + op);
    const rail = await p.locator('#rail-dice').boundingBox();
    let seen = false;
    await p.route('**/api/salas/*', async (r) => {
      const req = r.request();
      if (req.method() === 'POST' && req.postDataJSON().op === op) {
        seen = true;
        await delay(p, 620);
      }
      await r.continue();
    });
    const dst = { x: rail.x + rail.width / 2, y: rail.y + rail.height * 0.48 };
    await p.mouse.move(src.x, src.y);
    await p.mouse.down();
    await delay(p, 170);
    await p.mouse.move(dst.x, dst.y, { steps: 14 });
    await delay(p, 120);
    await p.evaluate(() => {
      ensayo.frames = [];
    });
    await p.mouse.up();
    await delay(p, 1600);
    const frames = await p.evaluate(() => ensayo.frames);
    assert.ok(seen && frames.length, op);
    assert.equal((await state(p)).gastados.length, 1);
    // Ni siquiera el d6 de acero puede reaparecer brevemente en el encaje del hacha.
    const samples = frames.map((frame) =>
      frame.d6.filter(
        (a) => a.x > (op === 'free' ? 440 : 680) && a.x < 1160 && a.y > 500
      )
    );
    assert.ok(
      samples.every(
        (d) =>
          d.length === 2 && d.filter((a) => a.y >= rail.y - 24).length === 1
      ),
      op + ' · Hueco o duplicado'
    );
    await p.close();
  }
  console.log(
    'El d6 sale del estuche y de la tablilla directamente a Gastados'
  );
}

async function canopy(b) {
  const p = await open(b);
  const foe = (await state(p)).direccion.actores.find(
    (a) => a.id !== 'bran'
  ).id;
  await command(p, 'scene', { cols: 8, rows: 7, vision: true, radius: 1 });
  await command(p, 'move', { actor: 'bran', x: 0, y: 2, relocate: true });
  await command(p, 'move', { actor: foe, x: 6, y: 2, relocate: true });
  await command(p, 'prop', {
    kind: 'light',
    x: 0,
    y: 2,
    style: 'torch',
    radius: 8,
  });
  const crown = {
    model: 'fa-01-arbol-verde-a1',
    x: 3,
    y: 3,
    width: 6,
    height: 5,
  };
  await command(p, 'util.arbol', { ...crown, vision: 'canopy' });
  const id = await p.evaluate(
    () => ensayo.scene().props.find((a) => a.arbol).id
  );
  const q = await guest(b, p);
  const spotted = (visible) =>
    q.waitForFunction(
      ([id, show]) =>
        JSON.parse(render_game_to_text()).direccion.actores.some(
          (a) => a.id === id
        ) === show,
      [foe, visible]
    );
  await spotted(false);
  const clipped = () =>
    JSON.parse(render_game_to_text()).relieve.mesa3d.ramasVisibles > 0;
  await q.waitForFunction(clipped);
  await p.keyboard.press('g');
  await p.waitForFunction(clipped);
  await p.keyboard.press('Escape');
  await p.waitForFunction(
    () => !JSON.parse(render_game_to_text()).relieve.mirada
  );
  await p.waitForFunction(
    () => ensayo.lightAt(0, 2) > 0 && ensayo.lightAt(6, 2) === 0
  );
  await snapshot(q, 'copa-desde-fuera');
  await command(p, 'move', { actor: 'bran', x: 2, y: 2, relocate: true });
  await spotted(true);
  await q.waitForFunction(
    () => JSON.parse(render_game_to_text()).relieve.mesa3d.ramasVisibles === 0
  );
  await command(p, 'move', { actor: 'bran', x: 0, y: 2, relocate: true });
  await spotted(false);
  await command(p, 'util.arbol', { ...crown, id, vision: 'trunk' });
  await spotted(true);
  await p.waitForFunction(
    () => ensayo.lightAt(6, 2) > 0 && ensayo.lightAt(6, 3) === 0
  );
  await q.close();
  await p.close();
  console.log(
    'El foco y el puesto distinguen el interior de la copa y la sombra del tronco'
  );
}

async function lighting(b) {
  const p = await open(b);
  const start = (await state(p)).direccion.revision;
  await p.locator('#farol-contacto').click();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).relieve.farol.luz === 'Ocaso'
  );
  await delay(p, 790);
  await key(p, 'j');
  await delay(p, 785);
  assert.equal((await state(p)).relieve.farol.luz, 'Luna');
  assert.equal((await state(p)).direccion.revision, start);
  await p.reload();
  await ready(p);
  assert.equal((await state(p)).relieve.farol.luz, 'Luna');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await key(p, 'j');
  await delay(p, 120);
  const lamp = (await state(p)).relieve.farol;
  assert.equal(lamp.luz, 'Día');
  assert.equal(lamp.cambiando, false);
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  for (const [x, y, kind] of [
    [4, 1, 'tree'],
    [2, 1, 'light'],
    [5, 3, 'light'],
    [0, 2, 'tree'],
    [4, 3, 'chest'],
  ])
    await command(p, 'prop', { x, y, kind });
  for (let i = 0; i < 3; i++)
    await command(p, 'edge', {
      x: 3,
      y: i,
      kind: i === 1 ? 'door' : 'wall',
      axis: 'v',
    });
  const q = await guest(b, p);
  assert.equal((await state(q)).direccion.rol, 'player');
  assert.equal(await q.locator('#atlas-paisaje').isVisible(), false);
  await q.locator('.cerrojo-de-mesa').waitFor();
  await key(q, 'p m');
  assert.equal((await state(q)).relieve.instrumentos.activo, null);
  assert.equal((await state(q)).relieve.escenografia, null);
  await key(q, 'j j');
  await delay(q, 790);
  assert.equal((await state(p)).relieve.farol.luz, 'Día');
  assert.equal((await state(q)).relieve.farol.luz, 'Luna');
  assert.equal((await state(q)).relieve.mesa3d.antorchas, 2);
  const door = (await state(p)).relieve.puertas[0];
  assert.ok(door.interactiva);
  await p.mouse.click(door.screen.x, door.screen.y);
  await q.waitForFunction(
    () => JSON.parse(render_game_to_text()).relieve.puertas[0].apertura === 1
  );
  await q.locator('.cerrojo-de-mesa').click();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).relieve.puertas[0].apertura === 0
  );
  await p.locator('.cerrojo-de-mesa').click({ button: 'right' });
  await q.waitForFunction(
    () => JSON.parse(render_game_to_text()).relieve.puertas[0].bloqueada
  );
  assert.ok(await q.locator('.cerrojo-de-mesa').isDisabled());
  await p.locator('.cerrojo-de-mesa').click();
  await q.locator('.cerrojo-de-mesa').click();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).relieve.puertas[0].apertura === 1
  );
  await key(q, 't Enter ArrowRight ArrowRight Enter');
  await q.waitForFunction(
    () =>
      JSON.parse(render_game_to_text()).relieve.instrumentos.medida
        ?.distancia === 2
  );
  assert.equal((await state(p)).relieve.instrumentos.medida, null);
  const ping = async (x, y) => {
    const pos = await point(p, x, y);
    await p.locator('#canto-ping').click();
    await p.mouse.click(pos.x, pos.y);
  };
  await ping(2, 1);
  await q.waitForFunction(
    () => JSON.parse(render_game_to_text()).relieve.instrumentos.sello?.x === 2
  );
  await snapshot(q, 'invitado-cordel');
  await command(p, 'fog', {
    mode: 'hide',
    cells: [
      [2, 1],
      [5, 3],
    ],
  });
  await q.waitForFunction(
    () => !JSON.parse(render_game_to_text()).relieve.mesa3d.antorchas
  );
  await delay(q, 2800);
  const box = { x: 172, y: 24, width: 735, height: 422 };
  const fog = await snapshot(q, 'niebla-antes', box);
  await ping(5, 3);
  await delay(q, 420);
  assert.equal((await state(q)).relieve.instrumentos.sello, null);
  await command(p, 'prop', { kind: 'erase', x: 2, y: 1 });
  await command(p, 'prop', { kind: 'erase', x: 5, y: 3 });
  await delay(q, 1000);
  const after = await snapshot(q, 'niebla-despues', box);
  assert.ok(
    fog.equals(after),
    'El puesto del invitado cambió al retirar fuentes de luz ocultas'
  );
  await q.close();
  await p.close();
  console.log(
    'Farol local, movimiento reducido, puerta compartida, medición privada y niebla idéntica'
  );
}

async function scaleAtlas(b) {
  const p = await open(b, origin + '/velada/', 1440, 870);
  const fit = p.locator('#regla-cuadrar');
  const load = async (w, h) => {
    const raw = await p.evaluate(
      ([w, h]) => {
        const sheet = document.createElement('canvas');
        sheet.width = w;
        sheet.height = h;
        const g = sheet.getContext('2d');
        g.fillStyle = '#755c34';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#121714';
        g.fillRect(0, 0, w / 4, h);
        return sheet.toDataURL('image/png').split(',')[1];
      },
      [w, h]
    );
    await p.locator('#regla-archivo').setInputFiles({
      name: 'plano.png',
      mimeType: 'image/png',
      buffer: Buffer.from(raw, 'base64'),
    });
    await p.waitForFunction(
      () => !document.getElementById('regla-utiles').disabled
    );
    await fit.waitFor();
    await delay(p, 410);
  };
  await key(p, 'm');
  await delay(p, 520);
  await load(840, 560);
  assert.equal((await state(p)).cells.length, 24);
  assert.equal(await fit.locator('b').textContent(), '12 × 8');
  await p.locator('[data-escala="1"]').click();
  assert.equal(await fit.locator('b').textContent(), '15 × 10');
  await p.locator('[data-escala="-1"]').click();
  await fit.click();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).cells.length === 96
  );
  assert.equal(await fit.getAttribute('aria-disabled'), 'true');
  await load(1820, 1050);
  assert.equal(await fit.locator('b').textContent(), '26 × 15');
  await fit.click();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).cells.length === 390
  );
  await delay(p, 530);
  await command(p, 'fog', { mode: 'hide', cells: [[25, 14]] });
  await load(1470, 1400);
  assert.equal(await fit.getAttribute('aria-disabled'), 'true');
  await command(p, 'fog', { mode: 'show', cells: [[25, 14]] });
  await fit.click();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).cells.length === 420
  );
  await p.locator('#regla-retirar').click();
  await fit.waitFor({ state: 'hidden' });
  await p.close();
  console.log(
    'Escala de tres láminas, medidas alternativas y protección de la niebla al reducir'
  );
}

async function tracing(b) {
  const p = await open(b);
  const lines = async () => p.evaluate(() => ensayo.scene().lines);
  const item = async (name) => p.locator('#muestra-' + name).click();
  const pen = () =>
    p.evaluate(() => JSON.parse(render_game_to_text()).relieve.escenografia);
  const spot = async (x, y) => {
    const a = await point(p, 0, 0),
      u = await point(p, 1, 0),
      v = await point(p, 0, 1);
    return {
      x: a.x + (x - 0.5) * (u.x - a.x) + (y - 0.5) * (v.x - a.x),
      y: a.y + (x - 0.5) * (u.y - a.y) + (y - 0.5) * (v.y - a.y),
    };
  };
  const trace = async (start, end, count) => {
    const a = await spot(...start),
      b = await spot(...end);
    const rev = (await state(p)).direccion.revision;
    await p.mouse.move(a.x, a.y);
    await p.mouse.down();
    await p.mouse.move(b.x, b.y, { steps: 6 });
    assert.equal((await state(p)).direccion.revision, rev);
    assert.equal((await pen()).impedimento, null);
    await p.mouse.up();
    await p.waitForFunction(
      ([rev, n]) => {
        const x = JSON.parse(render_game_to_text());
        return (
          x.direccion.revision > rev &&
          ensayo.scene().lines.length === n &&
          !x.relieve.escenografia?.guardando
        );
      },
      [rev, count]
    );
  };
  await key(p, 'm');
  await delay(p, 490);
  await p.locator('#atlas-paisaje').click();
  await p.locator('#escena-plano').click();
  await delay(p, 370);
  await item('ink');
  await trace([0.37, 0.64], [5.19, 1.08], 1);
  const first = (await lines())[0];
  assert.ok(
    Math.abs(first.ax - 0.37) < 0.02 && Math.abs(first.by - 1.08) < 0.02
  );
  await trace([5.2, 1.06], [5.35, 3.8], 2);
  const second = (await lines())[1];
  assert.deepEqual([second.ax, second.ay], [first.bx, first.by]);
  await item('wicket');
  await trace([2.31, 0.82], [3.32, 0.93], 4);
  await item('window');
  await trace([0.85, 0.68], [1.87, 0.78], 6);
  assert.ok((await lines()).some((l) => l.style === 'window'));
  // Sin equipar ningún instrumento se puede coger la unión, desplazar un
  // hueco o devolverlo al estuche. Los compases siguen siendo opcionales.
  await key(p, 'Escape');
  await trace([5.19, 1.08], [5.02, 1.35], 6);
  const corner = (await lines()).find((l) => l.id === second.id);
  assert.ok(
    Math.abs(corner.ax - 5.02) < 0.02 && Math.abs(corner.ay - 1.35) < 0.02
  );
  assert.ok(
    (await lines()).some((l) => l.bx === corner.ax && l.by === corner.ay)
  );
  const jambs = async () => {
    const all = await lines();
    const door = all.find((l) => l.kind === 'door');
    assert.ok(all.some((l) => l.bx === door.ax && l.by === door.ay));
    assert.ok(all.some((l) => l.ax === door.bx && l.ay === door.by));
    return door;
  };
  const startDoor = await jambs();
  await trace([2.81, 0.87], [3.05, 1.13], 6);
  const slid = await jambs();
  assert.ok(slid.ax > startDoor.ax + 0.19);
  assert.equal((await pen()).seleccion.id, slid.id);
  await key(p, 'Delete');
  await p.waitForFunction(() => ensayo.scene().lines.length === 5);
  assert.ok(!(await lines()).some((l) => l.id === slid.id));
  await key(p, 'Control+z');
  await p.waitForFunction(() => ensayo.scene().lines.length === 6);
  assert.deepEqual(await jambs(), slid);
  await item('adjust');
  // La pared tiene un quiebro nuevo tras desplazar la esquina.
  await trace([slid.ax, slid.ay], [2.26, 0.8], 6);
  assert.ok((await jambs()).ax < slid.ax - 0.2);
  await trace([5.35, 3.8], [4.29, 3.34], 6);
  assert.ok(
    Math.abs((await lines()).find((l) => l.id === second.id).bx - 4.29) < 0.025
  );
  await item('erase');
  await trace([4.29, 3.34], [4.29, 3.34], 5);
  await key(p, 'Control+z');
  await p.waitForFunction(() => ensayo.scene().lines.length === 6);
  await item('ink');
  const s = await spot(1.7, 1.8);
  await p.mouse.move(s.x, s.y);
  await p.mouse.wheel(0, -195);
  await delay(p, 610);
  const after = await spot(1.7, 1.8);
  assert.ok(
    Math.hypot(s.x - after.x, s.y - after.y) < 4,
    'El zoom del plano desplaza el punto de calco'
  );
  await snapshot(p, 'trazado');
  await key(p, 'Escape Escape');
  await delay(p, 540);
  const q = await guest(b, p);
  const get = async (r) =>
    (await state(r)).relieve.puertas.find((d) => d.id.startsWith('plano/'));
  const door = await get(q);
  assert.ok(door?.interactiva);
  await q.mouse.move(door.screen.x, door.screen.y);
  await q.mouse.wheel(0, -157);
  await delay(q, 650);
  const enlarged = await get(q);
  assert.ok(
    enlarged.screen.k > door.screen.k * 1.1,
    'La rueda se para sobre el pomo'
  );
  await q.mouse.click(enlarged.screen.x, enlarged.screen.y);
  await p.waitForFunction(() =>
    ensayo.scene().lines.some((e) => e.kind === 'door' && e.open)
  );
  await q.waitForFunction(() =>
    JSON.parse(render_game_to_text()).relieve.puertas.some(
      (d) => d.apertura === 1
    )
  );
  assert.equal((await state(q)).relieve.escenografia, null);
  await q.close();
  await p.close();
  console.log(
    'Plano libre, imán de juntas, vano sobre pared, tirador, borrado, zoom y apertura desde otro puesto'
  );
}
async function editing(b) {
  const p = await open(b);
  const scene = () => p.evaluate(() => ensayo.scene());
  const view = async () => (await state(p)).relieve.escenografia;
  const panel = p.locator('#regla-pliego');
  const boxCheck = async () => {
    const r = await panel.boundingBox(),
      size = p.viewportSize();
    assert.ok(
      r &&
        r.x >= -0.2 &&
        r.y >= -0.2 &&
        r.x + r.width < size.width + 0.3 &&
        r.y + r.height < size.height + 0.3
    );
    const s = await state(p);
    for (const { screen: v } of s.relieve.orbita?.celdas || s.cells) {
      assert.ok(
        v.x >= 0 && v.x < size.width && v.y >= 0 && v.y < size.height,
        'Losa fuera del visor'
      );
      assert.ok(
        v.x < r.x || v.x > r.x + r.width || v.y < r.y || v.y > r.y + r.height,
        'El pliego cubre el mapa'
      );
    }
  };
  const page = async () => {
    await key(p, 'm');
    await delay(p, 545);
    await p.locator('#atlas-paisaje').click();
    await delay(p, 310);
    await boxCheck();
    assert.ok((await view()) !== null);
    assert.ok(await p.locator('#canto-rows').isHidden());
  };
  const finish = async () => {
    await key(p, 'Escape');
    await delay(p, 380);
    assert.ok(await panel.isHidden());
  };
  const drop = async (kind, x, y, delayRelease = false) => {
    const a = await p.locator('#muestra-' + kind).boundingBox(),
      c = await point(p, x, y);
    await p.mouse.move(a.x + a.width / 2, a.y + a.height * 0.5);
    await p.mouse.down();
    await p.mouse.move(c.x, c.y, { steps: 10 });
    await delay(p, 240);
    const preview = await view();
    assert.deepEqual(preview.destino, { kind, x, y });
    if (delayRelease) await snapshot(p, 'escena-en-mano');
    await p.mouse.up();
    if (!preview.impedimento)
      await p.waitForFunction(
        () =>
          JSON.parse(render_game_to_text()).relieve.escenografia?.guardando ===
          false
      );
    await delay(p, 240);
    return preview;
  };
  await p.evaluate(() => ensayo.focus());
  await delay(p, 430);
  const zoom = await point(p, 1, 1);
  await page();
  const stamp = (await state(p)).direccion.revision;
  await p.locator('#muestra-door').focus();
  await key(p, 'Enter r ArrowDown');
  assert.equal((await view()).destino.axis, 'v');
  await key(p, 'Escape');
  assert.equal((await state(p)).direccion.revision, stamp);
  await p.locator('#muestra-door').focus();
  await key(p, 'Enter r ArrowDown Enter');
  await p.waitForFunction(() =>
    ensayo.scene().edges.some((e) => e.axis === 'v' && e.kind === 'door')
  );
  await drop('light', 1, 1, true);
  assert.equal(
    (await scene()).props.find((a) => a.x === 1 && a.y === 1)?.kind,
    'light'
  );
  assert.ok((await drop('tree', 1, 1)).impedimento);
  assert.equal(
    (await scene()).props.find((a) => a.x === 1 && a.y === 1)?.kind,
    'light'
  );
  await key(p, 'Escape');
  await drop('erase', 1, 1);
  assert.ok(!(await scene()).props.some((a) => a.x === 1 && a.y === 1));
  await drop('chest', 3, 1);
  await drop('tree', 4, 2);
  await snapshot(p, 'escena-completa');
  await p.locator('#escena-muros').click();
  await delay(p, 475);
  const railPoint = async (x) => {
    const a = await point(p, x, 0),
      b = await point(p, x, 1);
    return { x: a.x + 0.453 * (b.x - a.x), y: a.y + 0.453 * (b.y - a.y) };
  };
  const wallStart = await railPoint(0),
    wallEnd = await railPoint(5);
  await p.locator('#muestra-wall').click();
  await p.mouse.move(wallStart.x, wallStart.y);
  await p.mouse.down();
  await p.mouse.move(wallEnd.x, wallEnd.y, { steps: 10 });
  assert.equal((await view()).destino.end, 5);
  assert.equal(
    (await scene()).edges.length,
    1,
    'El ensayo no se publica antes de soltar'
  );
  await p.mouse.up();
  await p.waitForFunction(() => ensayo.scene().edges.length === 7);
  for (const [x, style] of [
    [1, 'wicket'],
    [2, 'window'],
    [3, 'grate'],
    [4, 'fence'],
  ]) {
    await p.locator('#muestra-' + style).click();
    const spot = await railPoint(x);
    await p.mouse.click(spot.x, spot.y);
    await p.waitForFunction(
      (style) => ensayo.scene().edges.some((e) => e.style === style),
      style
    );
    assert.equal((await scene()).edges.length, 7);
  }
  await snapshot(p, 'huecos');
  await p.locator('#escena-deshacer').click();
  await p.waitForFunction(
    () => !ensayo.scene().edges.some((e) => e.style === 'fence')
  );
  assert.equal(
    (await scene()).edges.filter((e) => e.kind === 'door').length,
    3
  );
  await p.locator('#escena-luz').click();
  await delay(p, 490);
  await boxCheck();
  await p.locator('#luz-mas').click();
  await p.locator('#muestra-cold').click();
  const chest = await point(p, 3, 1);
  await p.mouse.click(chest.x + 12, chest.y - 8);
  await p.waitForFunction(() =>
    ensayo.scene().props.find((a) => a.style === 'cold')
  );
  const spot = (await scene()).props.find((a) => a.style === 'cold');
  assert.ok(spot.dx > 0 && spot.dy < 0);
  assert.equal(spot.radius, 4);
  assert.equal(
    (await scene()).props.filter((a) => a.x === 3 && a.y === 1).length,
    2
  );
  await p.locator('#muestra-erase').click();
  await p.mouse.click(chest.x, chest.y);
  await p.waitForFunction(
    () => !ensayo.scene().props.some((a) => a.style === 'cold')
  );
  assert.ok(
    (await scene()).props.find(
      (a) => a.x === 3 && a.y === 1 && a.kind === 'chest'
    )
  );
  for (const [x, style] of [
    [0, 'torch'],
    [2, 'bulb'],
  ]) {
    await p.locator('#muestra-' + style).click();
    const at = await point(p, x, 3);
    await p.mouse.click(at.x, at.y);
    await p.waitForFunction(
      (style) => ensayo.scene().props.some((a) => a.style === style),
      style
    );
  }
  await snapshot(p, 'luces');
  await p.locator('#escena-flora').click();
  await delay(p, 450);
  await boxCheck();
  await p.locator('#flora-siguiente').click();
  await p.locator('#flora-mas').click();
  await p.locator('#flora-vision').click();
  await p.locator('#muestra-fa-10-pino-azulado').click();
  const treeAt = await point(p, 5, 2);
  await p.mouse.click(treeAt.x, treeAt.y);
  await p.waitForFunction(() =>
    ensayo.scene().props.some((t) => t.arbol === 'fa-10-pino-azulado')
  );
  const evergreen = (await scene()).props.find((t) => t.arbol);
  assert.equal(evergreen.width, 2);
  assert.equal(evergreen.vision, 'trunk');
  await p.locator('#flora-siguiente').click();
  await snapshot(p, 'herbario');
  await p.locator('#muestra-erase').click();
  await p.mouse.click(treeAt.x, treeAt.y);
  await p.waitForFunction(() => !ensayo.scene().props.some((t) => t.arbol));
  await p.locator('#escena-deshacer').click();
  await p.waitForFunction(() => ensayo.scene().props.some((t) => t.arbol));
  assert.deepEqual(
    (await scene()).props.find((t) => t.arbol),
    evergreen
  );
  await finish();
  const restored = await point(p, 1, 1);
  assert.ok(
    Math.hypot(restored.x - zoom.x, restored.y - zoom.y) < 0.2,
    'Cambio de enfoque al cerrar Cartografía'
  );
  await p.locator('#orbitar').click();
  await delay(p, 575);
  await p.locator('#camara-de-mesa [data-do=tablero]').click();
  await delay(p, 460);
  for (const [width, height] of [
    [1440, 870],
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    await delay(p, 660);
    const before = await point(p, 2, 1);
    await page();
    const strip = await p.locator('#escena-muros').boundingBox();
    const sample = await p.locator('#muestra-light').boundingBox();
    assert.ok(
      strip.y + strip.height <= sample.y + 1,
      'Una pestaña del estuche invade la muestra'
    );
    if (width === 390) {
      const pt = await point(p, 4, 0);
      await p.locator('#muestra-light').tap();
      await p.touchscreen.tap(pt.x, pt.y);
      await p.waitForFunction(() =>
        ensayo
          .scene()
          .props.some((a) => a.kind === 'light' && a.x === 4 && a.y === 0)
      );
    }
    await snapshot(p, 'escena-orbita-' + width);
    await p.locator('#escena-luz').click();
    await delay(p, 530);
    await boxCheck();
    await finish();
    const after = await point(p, 2, 1);
    assert.ok(
      Math.hypot(before.x - after.x, before.y - after.y) < 0.2,
      'Cambio al plegar el muestrario de ' + width
    );
    await p.locator('#camara-de-mesa [data-do=mas]').click();
    await delay(p, 385);
  }
  await p.close();
  console.log(
    'Cartografía, miniaturas, cancelación, solapes y giro con ratón, teclado y tacto'
  );
}

async function threshold(b) {
  const p = await open(b, origin + '/velada/', 390, 778);
  const view = async () => (await state(p)).relieve.puertas[0];
  const wait = async (n) =>
    p.waitForFunction(
      (target) =>
        JSON.parse(render_game_to_text()).relieve.puertas[0]?.apertura ===
        target,
      n
    );
  const tap = async () => {
    const door = await view();
    assert.ok(door.interactiva);
    await p.touchscreen.tap(door.screen.x, door.screen.y);
  };
  await command(p, 'edge', {
    x: 2,
    y: 1,
    axis: 'h',
    kind: 'door',
    style: 'wicket',
  });
  await wait(0);
  const initial = await view();
  assert.ok(initial.interactiva && initial.screen.k < 84);
  await command(p, 'util.area', {
    kind: 'stairs',
    pigment: 'rust',
    cells: [
      [2, 1],
      [2, 2],
    ],
    facing: 'n',
  });
  await delay(p, 790);
  const { x, y, k } = (await view()).screen;
  assert.ok(
    initial.screen.y - y > k * 0.17,
    'El gozne sube con el último peldaño'
  );
  await tap();
  await wait(1);
  await tap();
  await wait(0);
  // El dedo que apoya en el tirador forma parte de la pinza, también si
  // el segundo dedo toca el tablero fuera de la zona de la puerta.
  const device = await p.context().newCDPSession(p);
  const touch = async (type, coords) =>
    device.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: coords.map(({ x, y }, id) => ({ x, y, id, force: 0.65 })),
    });
  await touch('touchStart', [{ x, y }]);
  await touch('touchStart', [
    { x, y },
    { x: x + 68, y: y + 72 },
  ]);
  await delay(p, 595);
  for (let i = 1; i <= 7; i++)
    await touch('touchMove', [
      { x: x - 2 * i, y: y - 2 * i },
      { x: x + 68 + i * 4, y: y + 72 + 4 * i },
    ]);
  await touch('touchEnd', []);
  await delay(p, 530);
  const zoomed = await view();
  assert.ok(zoomed.screen.k > k * 1.35);
  assert.ok(!zoomed.bloqueada && !zoomed.apertura);
  await p.setViewportSize({ width: 778, height: 390 });
  await delay(p, 870);
  await tap();
  await wait(1);
  await p.close();
  console.log(
    'Umbral elevado, apertura táctil, giro y pinza sobre una puerta sin bloqueo accidental'
  );
}
async function coffer(b) {
  // El cofre se toca en el mapa. En edición, el mismo gesto solo selecciona.
  const p = await open(b, origin + '/velada/', 320, 568);
  await command(p, 'prop', { x: 4, y: 2, kind: 'chest' });
  const q = await guest(b, p);
  const lid = p.locator('.tapa-de-mesa');
  const settled = async (page, value) => {
    await page.waitForFunction((v) => {
      const chests = JSON.parse(render_game_to_text()).relieve.cofres;
      return v === null ? chests.length === 0 : chests[0]?.apertura === v;
    }, value);
  };
  await settled(q, 0);
  assert.equal(await q.locator('.tapa-de-mesa').count(), 0);
  assert.equal((await state(q)).relieve.cofres[0].interactiva, false);
  await lid.tap();
  await settled(p, 1);
  await settled(q, 1);
  assert.equal(await lid.getAttribute('aria-expanded'), 'true');
  await command(p, 'fog', { mode: 'hide', cells: [[4, 2]] });
  await settled(q, null);
  await command(p, 'fog', { mode: 'show', cells: [[4, 2]] });
  await settled(q, 1);
  await key(p, 'm');
  await p.locator('#atlas-paisaje').tap();
  await delay(p, 580);
  assert.ok(await lid.isHidden());
  const a = await point(p, 4, 2);
  await p.touchscreen.tap(a.x, a.y);
  const knob = p.locator('#pieza-tapa');
  await knob.waitFor();
  assert.equal(await knob.getAttribute('aria-expanded'), 'true');
  await knob.tap();
  await settled(p, 0);
  await settled(q, 0);
  await key(p, 'Control+z');
  await settled(p, 1);
  await settled(q, 1);
  await q.close();
  await p.close();
  console.log(
    'Tapa del cofre, mesa táctil, máster, puesto invitado, niebla y deshacer'
  );
}

async function privateLoot(b) {
  const p = await open(b, origin + '/velada/', 320, 568);
  await command(p, 'prop', { x: 4, y: 2, kind: 'chest' });
  const q = await guest(b, p);
  // Inspeccionar lo que recibe realmente cada puesto sin sacar al registro
  // sus credenciales ni el resto de la biblioteca de la sala.
  const contents = async (page) => {
    const h = new URLSearchParams(new URL(page.url()).hash.slice(1));
    const r = await fetch(origin + '/api/salas/' + h.get('s') + '?lamina=ref', {
      headers: { Authorization: 'Bearer ' + h.get('k') },
    });
    assert.ok(r.ok);
    const {
      rev,
      table: { scene, utiles, loot },
    } = await r.json();
    return {
      rev,
      stock: scene.reserves?.['4,2'],
      private: 'reserves' in scene || scene.props.some((a) => 'stock' in a),
      items: utiles.items.map(({ x, y, key, bearer, carved }) => ({
        x,
        y,
        key,
        bearer,
        carved,
      })),
      coins: loot.coins.length,
    };
  };
  const tap = async (sel) => p.locator(sel).tap();
  const onBoard = async (x, y) => {
    const a = await point(p, x, y);
    await p.touchscreen.tap(a.x, a.y);
  };
  const count = async (value) =>
    p.waitForFunction(
      (n) =>
        document
          .querySelector('#alijo-cantidad')
          ?.getAttribute('aria-valuenow') === String(n) &&
        !document.getElementById('alijo').hasAttribute('aria-busy'),
      value
    );
  const potion = '044025fe6c3955';
  const initial = await contents(q);
  assert.equal(initial.private, false);
  await key(p, 'm');
  await tap('#atlas-paisaje');
  await delay(p, 620);
  await onBoard(4, 2);
  await tap('#pieza-botin');
  // No deshacer por accidente la última pieza que se colocó en Escena.
  assert.ok(await p.locator('#alijo-deshacer').isDisabled());
  const amount = p.locator('#alijo-cantidad');
  await amount.press('PageUp');
  await count(10);
  assert.deepEqual((await contents(p)).stock, { oro: 10 });
  assert.equal(await p.locator('#alijo-huecos button:visible').count(), 1);
  assert.deepEqual(await contents(q), initial);
  // El atajo M de Mapa debe respetar un nombre escrito en el cajón.
  await tap('#alijo-forja');
  const search = p.locator('#alijo-buscar');
  await search.pressSequentially('armadura de cuero');
  assert.equal(await search.inputValue(), 'armadura de cuero');
  assert.ok(await p.locator('#alijo-pieza-0').isVisible());
  // Examinar y comparar dos cartas no cambia la reserva ni la mesa.
  await search.press('ArrowUp');
  assert.equal(
    await p.locator('#alijo-leyenda').textContent(),
    'Armadura de cuero'
  );
  assert.equal(await p.locator('#alijo-dato').textContent(), 'Defensa 6');
  await p.keyboard.press('ArrowRight');
  assert.equal(
    await p.locator('#alijo-leyenda').textContent(),
    'Armadura de cuero escamado'
  );
  assert.equal(await p.locator('#alijo-dato').textContent(), 'Defensa 2');
  assert.deepEqual((await contents(p)).stock, { oro: 10 });
  assert.deepEqual(await contents(q), initial);
  await tap('#alijo-volver');
  assert.ok(await p.locator('#alijo-lectura').isHidden());
  assert.equal(await search.inputValue(), 'armadura de cuero');
  await search.press('Escape');
  assert.ok(await p.locator('#alijo-forja').isVisible());
  await tap('#alijo-forja');
  await search.fill('línterna');
  assert.equal(await p.locator('#alijo-indice').textContent(), '1 pieza');
  const lamp = await p.locator('#alijo-pieza-0').getAttribute('data-articulo');
  assert.ok(lamp);
  await search.press('Enter');
  await count(1);
  assert.deepEqual((await contents(p)).stock, { oro: 10, [lamp]: 1 });
  assert.deepEqual(await contents(q), initial);
  await tap('#alijo-deshacer');
  await count(10);
  assert.deepEqual((await contents(p)).stock, { oro: 10 });
  assert.deepEqual(await contents(q), initial);
  // Guardar tirando de la carta hacia el interior permite seguir en
  // la Forja. Cancelar o deshacer aquí tampoco revela la reserva.
  await tap('#alijo-forja');
  await search.fill('uroboros');
  await p.locator('#alijo-objeto').waitFor();
  const seal = p.locator('#alijo-pieza-0');
  const keyOfSeal = await seal.getAttribute('data-articulo');
  assert.ok(keyOfSeal && keyOfSeal !== lamp);
  const device = await p.context().newCDPSession(p);
  for (const end of ['touchCancel', 'touchEnd']) {
    const box = await seal.boundingBox();
    const pull = (type, dy) =>
      device.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          dy === undefined
            ? []
            : [
                {
                  x: box.x + box.width / 2,
                  y: box.y + box.height / 2 + dy,
                  id: 1,
                },
              ],
      });
    await pull('touchStart', 0);
    await pull('touchMove', 14);
    await pull('touchMove', 52);
    await p.waitForFunction(() =>
      document.querySelector('#alijo-estado')?.textContent.includes('Suelta')
    );
    await pull(end);
    if (end === 'touchCancel') {
      await delay(p, 275);
      assert.deepEqual((await contents(p)).stock, { oro: 10 });
    } else {
      await p.waitForFunction(() =>
        document
          .querySelector('#alijo-estado')
          ?.textContent.includes('Guardado')
      );
      assert.deepEqual((await contents(p)).stock, { oro: 10, [keyOfSeal]: 1 });
    }
    assert.equal(await search.inputValue(), 'uroboros');
    assert.deepEqual(await contents(q), initial);
  }
  await device.detach();
  await tap('#alijo-deshacer');
  await p.waitForFunction(() =>
    document.querySelector('#alijo-estado')?.textContent.includes('deshecho')
  );
  assert.deepEqual((await contents(p)).stock, { oro: 10 });
  assert.deepEqual(await contents(q), initial);
  await tap('#alijo-volver');
  await tap('#alijo-tapa');
  await p.waitForFunction(
    () =>
      document.querySelector('#alijo-tapa')?.getAttribute('aria-expanded') ===
      'true'
  );
  await q.waitForFunction(
    () => JSON.parse(render_game_to_text()).relieve.cofres[0]?.apertura === 1
  );
  // Se separan sobre el forro. Hasta que la losa admita todo el
  // puñado, ni el invitado ni la reserva deben cambiar.
  const beforeGold = await contents(q);
  await tap('#alijo-pieza-0');
  await count(1);
  assert.equal(await amount.getAttribute('aria-valuemax'), '9');
  const velvet = await p.locator('#alijo-pieza-0').boundingBox();
  await p.touchscreen.tap(
    velvet.x + velvet.width / 2,
    velvet.y + velvet.height / 2
  );
  await count(5);
  await onBoard(1, 2);
  assert.match(await p.locator('#alijo-ayuda').textContent(), /ficha/);
  assert.deepEqual((await contents(p)).stock, { oro: 10 });
  assert.deepEqual(await contents(q), beforeGold);
  await tap('#alijo-tapa');
  await count(10);
  assert.equal(
    await p.locator('#alijo-tapa').getAttribute('aria-expanded'),
    'true'
  );
  await tap('#alijo-pieza-0');
  await p.keyboard.press('5');
  await count(5);
  await onBoard(3, 0);
  await p.waitForFunction(
    () => !document.querySelector('#alijo').hasAttribute('data-reparto')
  );
  await count(5);
  assert.equal((await contents(q)).coins, 5);
  assert.deepEqual((await contents(p)).stock, { oro: 5 });
  await tap('#alijo-pieza-0');
  await p.keyboard.press('5');
  await onBoard(3, 0);
  assert.match(await p.locator('#alijo-ayuda').textContent(), /No cabe/);
  assert.equal((await contents(q)).coins, 5);
  await key(p, 'Escape');
  await tap('#alijo-deshacer');
  await count(10);
  assert.deepEqual((await contents(p)).stock, { oro: 10 });
  const openChest = await contents(q);
  assert.equal(openChest.coins, 0);
  await tap('#alijo-forja');
  await tap('#alijo-huecos [data-articulo="' + potion + '"]');
  assert.equal(
    await p.locator('#alijo-objeto').textContent(),
    'Poción de curación'
  );
  await tap('#alijo-guardar');
  await count(1);
  assert.deepEqual(await contents(q), openChest);
  assert.equal(await q.locator('#alijo').isVisible(), false);
  assert.equal(await q.locator('.tapa-de-mesa').count(), 0);
  // Una losa ocupada cancela el gesto. La segunda entrega se deshace
  // sin abandonar el compartimento ni duplicar el elemento público.
  await tap('#alijo-pieza-1');
  await onBoard(4, 2);
  assert.deepEqual(await contents(q), openChest);
  assert.equal((await contents(p)).stock[potion], 1);
  await tap('#alijo-pieza-1');
  await onBoard(1, 2);
  assert.match(await p.locator('#alijo-ayuda').textContent(), /ficha/);
  assert.deepEqual(await contents(q), openChest);
  assert.equal((await contents(p)).stock[potion], 1);
  const put = async () => {
    await tap('#alijo-pieza-1');
    await onBoard(3, 0);
    await count(10);
    assert.equal(await p.locator('#alijo-huecos button:visible').count(), 1);
    assert.deepEqual((await contents(q)).items, [
      { x: 3, y: 0, key: potion, bearer: undefined, carved: true },
    ]);
    assert.deepEqual((await contents(p)).stock, { oro: 10 });
  };
  await put();
  await tap('#alijo-deshacer');
  await count(1);
  assert.ok(await p.locator('#alijo').isVisible());
  assert.deepEqual((await contents(q)).items, []);
  assert.ok(
    await p
      .locator('#alijo-huecos button:visible > span:nth-child(2)')
      .evaluateAll(
        (nodes) =>
          nodes.length === 2 &&
          nodes.every((el) => el.scrollWidth <= el.clientWidth)
      )
  );
  await put();
  // El visor sólo recibe lo que ya se ha dejado a la vista. Recoger una
  // pieza desde el puesto real también la retira del mapa de consulta.
  await tap('#regla-cerrar');
  await key(p, 'g');
  const floor = async (count) =>
    p.waitForFunction((n) => {
      const current = JSON.parse(render_game_to_text()).relieve.mirada;
      return (
        current?.puesto === 'bran' &&
        current?.suelo?.piezas === n &&
        current.suelo.monedas === 0
      );
    }, count);
  await floor(1);
  await delay(q, 860);
  const a = await point(q, 3, 0),
    actor = await point(q, 1, 2);
  await q.mouse.move(a.x, a.y);
  await q.mouse.down();
  await delay(q, 255);
  await q.mouse.move(actor.x, actor.y, { steps: 14 });
  await delay(q, 240);
  await q.mouse.up();
  await delay(q, 750);
  const claimed = await contents(q);
  assert.equal(claimed.items[0]?.bearer, 'bran');
  assert.equal(claimed.private, false);
  await floor(0);
  await key(p, 'Escape');
  assert.deepEqual((await contents(p)).stock, { oro: 10 });
  await q.close();
  await p.close();
  console.log(
    'Botín privado en pantalla estrecha, entrega, deshacer y recogida por el jugador'
  );
}
async function sharedPractice(b) {
  const page = await open(b, origin + '/velada/?escena=grupo', 320, 568);
  const visor = page.locator('#consultar-vision');
  // Una pestaña abierta con window.opener copiaría la partida principal.
  await page.evaluate(() =>
    sessionStorage.setItem('patio-direccion', 'separada')
  );
  await visor.tap();
  const play = page.locator('#vision-jugar');
  const tabs = page.locator('#puestos-visor');
  assert.deepEqual(await tabs.locator('button').allTextContents(), [
    'Bran',
    'Gala',
    'Teo',
    'Ena',
  ]);
  await tabs.locator('[data-puesto="puesto2"]').tap();
  await page.waitForFunction(() =>
    document.getElementById('vision-jugar')?.matches(':enabled:not([hidden])')
  );
  assert.equal(await play.locator('b').textContent(), 'Gala');
  assert.equal(
    await tabs.evaluate((el) => el.clientWidth >= el.scrollWidth),
    true
  );
  assert.equal(
    await play
      .locator('span')
      .evaluate((el) => el.clientWidth >= el.scrollWidth),
    true
  );
  // No capturar el fragmento de la invitación en mensajes de error.
  const [q] = await Promise.all([
    page.context().waitForEvent('page'),
    play.tap(),
  ]);
  q.on('pageerror', (e) => errors.push(e.message));
  await ready(q);
  assert.deepEqual(
    await q.evaluate(() => [
      window.opener === null,
      sessionStorage.getItem('patio-direccion') === null,
      document.getElementById('puesto-nombre')?.textContent,
      document.getElementById('consultar-vision') === null,
      document.querySelectorAll('.tapa-de-mesa').length,
    ]),
    [true, true, 'Gala', true, 0]
  );
  assert.ok(
    await q.evaluate(
      () => location.pathname === '/velada/Jugador.html' && !location.search
    )
  );
  assert.equal((await state(q)).direccion.rol, 'player');
  assert.equal((await state(page)).direccion.rol, 'master');
  await snapshot(page, 'grupo-visor');
  await snapshot(q, 'grupo-gala');
  // La lámina táctil y la bandeja orbital deben operar el mismo dado.
  const rack = q.locator('#puesto-dados button');
  const result = async (i) => {
    await q.waitForFunction(
      (n) =>
        document
          .querySelectorAll('#puesto-dados button')
          [n]?.textContent.includes('·'),
      i,
      { timeout: 15000 }
    );
    return rack.nth(i).textContent();
  };
  assert.equal(await q.locator('#puesto-personal[data-tallado]').count(), 1);
  assert.deepEqual(await rack.allTextContents(), ['d8', 'd6', 'd4', 'Arma']);
  const held = await rack.first().boundingBox();
  const finger = await q.context().newCDPSession(q);
  const touch = (type, x, y) =>
    finger.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x == null ? [] : [{ x, y, id: 1 }],
    });
  const drag = async () => {
    await touch(
      'touchStart',
      held.x + held.width / 2,
      held.y + held.height * 0.4
    );
    await touch('touchMove', held.x, held.y - 48);
    await touch('touchMove', 124, 213);
    await delay(q, 110);
  };
  await drag();
  await touch('touchCancel');
  await delay(q, 230);
  assert.equal(await rack.first().textContent(), 'd8');
  await drag();
  await touch('touchEnd');
  const d8 = await result(0);
  assert.match(d8, /^d8 · [1-8]$/);
  await q.locator('#orbitar').tap();
  await q.locator('#camara-de-mesa [data-do="ficha"]').tap();
  await q.waitForFunction(
    () => {
      const o = JSON.parse(render_game_to_text()).relieve.orbita;
      return o?.foco === 'ficha' && !o.encuadrando;
    },
    null,
    { timeout: 10000 }
  );
  const model = (await state(q)).relieve.orbita.objetos
    .filter((o) => o.tipo === 'dado-puesto' && o.id === '1')
    .at(-1);
  assert.ok(model);
  await snapshot(q, 'grupo-talla');
  await q.touchscreen.tap(model.screen.x, model.screen.y);
  const d6 = await result(1);
  assert.match(d6, /^d6 · [1-6]$/);
  await key(q, 'Escape');
  await rack.nth(2).tap();
  assert.match(await result(2), /^d4 · [1-4]$/);
  assert.deepEqual((await rack.allTextContents()).slice(0, 2), [d8, d6]);
  await snapshot(q, 'grupo-muescas');
  await q.locator('#puesto-ficha').tap();
  await q.locator('[data-hoja="material"]').waitFor({ state: 'visible' });
  await q.locator('#folio-cerrar').tap();
  await finger.detach();
  await page.locator('#mirada-volver').tap();
  await page.reload();
  await ready(page);
  assert.equal(
    await page.evaluate(
      () => sessionStorage.getItem('patio-direccion') === 'separada'
    ),
    true
  );
  await visor.tap();
  await play.waitFor({ state: 'visible' });
  assert.equal(await tabs.locator('button').count(), 4);
  await q.close();
  await page.close();
  console.log(
    'Cuatro puestos de prácticas, visor táctil, entrada de Gala y reconexión del máster'
  );
}

async function sharedGold(b) {
  const p = await open(b);
  await command(p, 'puesto.abrir', {
    seat: 'puesto2',
    name: 'Gala',
    x: 0,
    y: 3,
  });
  await command(p, 'prop', { x: 4, y: 2, kind: 'chest' });
  const q = await guest(b, p, 'puesto2', 320, 568);
  const from = await p.evaluate(() =>
    ensayo.scene().props.find((a) => a.kind === 'chest')
  );
  const floor = () => p.evaluate(() => ensayo.floor());
  const instance = (await floor()).instance;
  await command(p, 'scene-piece', { source: from, open: true });
  const source = await p.evaluate(() =>
    ensayo.scene().props.find((a) => a.kind === 'chest')
  );
  const add = async (key, delta) =>
    command(p, 'chest', { source, instance, key, action: 'stock', delta });
  const give = async (key, amount) =>
    command(p, 'chest', {
      source,
      instance,
      key,
      action: 'take',
      x: 2,
      y: 2,
      amount,
    });
  const settle = async (n, stored) => {
    await q.waitForFunction(
      ([num, bal]) =>
        document.querySelectorAll('.ground-coin').length === num &&
        document.getElementById('puesto-fondo')?.lastChild?.textContent ===
          String(bal),
      [n, stored]
    );
    await p.waitForFunction(
      ([num, bal]) =>
        ensayo.floor().loot.coins.length === num &&
        ensayo.floor().loot.gold === bal,
      [n, stored]
    );
  };
  await add('oro', 6);
  await give('oro', 1);
  await settle(1, 0);
  const tap = async () => {
    const a = await point(q, 2, 2);
    await q.touchscreen.tap(a.x, a.y);
  };
  const clear = async () => {
    await delay(q);
    const collision = await q.evaluate(() => {
      const strip = document
        .getElementById('puesto-personal')
        .getBoundingClientRect();
      return ['ver-estuche', 'farol-contacto', 'canto-measure'].filter((id) => {
        const el = document.getElementById(id);
        const r = el.getBoundingClientRect();
        return (
          r.height <= 0 ||
          (r.bottom > strip.top &&
            r.top < strip.bottom &&
            r.right > strip.left &&
            r.left < strip.right)
        );
      });
    });
    assert.deepEqual(collision, []);
  };
  await clear();
  const a = await point(q, 2, 2);
  const device = await q.context().newCDPSession(q);
  await device.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: a.x, y: a.y, id: 1 }],
  });
  await delay(q, 240);
  await device.send('Input.dispatchTouchEvent', {
    type: 'touchCancel',
    touchPoints: [],
  });
  await delay(q, 410);
  assert.equal((await floor()).loot.gold, 0);
  await tap();
  await settle(0, 1);
  await give('oro', 5);
  await settle(5, 1);
  await q.setViewportSize({ width: 568, height: 320 });
  await clear();
  await tap();
  await settle(4, 2);
  await q.reload();
  await ready(q);
  await settle(4, 2);
  assert.equal(
    await q.locator('.tapa-de-mesa:visible,#alijo:visible').count(),
    0
  );
  // El oro y las tablillas comparten una losa. Tomar la linterna desde
  // la cámara girada tiene que dejar la poción y las cuatro monedas.
  const lamp = 'bbc03578ddc614';
  const potion = '044025fe6c3955';
  for (const id of [potion, lamp]) {
    await add(id, 1);
    await give(id, 1);
  }
  const pieces = (await floor()).items;
  const lampId = pieces.find((o) => o.key === lamp).id;
  await q.setViewportSize({ width: 1330, height: 806 });
  await delay(q, 750);
  await q.locator('#orbitar').click();
  await q.waitForFunction(
    (id) => {
      const scene = JSON.parse(render_game_to_text()).relieve.orbita;
      return (
        scene &&
        !scene.encuadrando &&
        scene.objetos.some((o) => o.tipo === 'util' && o.id === id)
      );
    },
    lampId,
    { timeout: 10000 }
  );
  const seen = (await state(q)).relieve.orbita.objetos;
  const start = seen.find((o) => o.tipo === 'util' && o.id === lampId).screen;
  const end = seen.find((o) => o.tipo === 'peana' && o.id === 'puesto2').screen;
  await q.mouse.move(start.x, start.y);
  await q.mouse.down();
  await delay(q, 130);
  await q.mouse.move(end.x, end.y, { steps: 10 });
  await delay(q, 160);
  await q.mouse.up();
  await p.waitForFunction(
    (id) =>
      ensayo.floor().items.some((o) => o.id === id && o.bearer === 'puesto2'),
    lampId,
    { timeout: 6000 }
  );
  await settle(4, 2);
  assert.equal(
    (await floor()).items.find((o) => o.key === potion).bearer,
    undefined
  );
  await key(q, 'Escape');
  await q.locator('#puesto-ficha').click();
  await q
    .locator('[data-hoja="material"]')
    .getByText(/linterna/i)
    .first()
    .waitFor({ state: 'visible', timeout: 4500 });
  await delay(q, 340);
  await snapshot(q, 'grupo-alforja');
  await q.locator('#folio-cerrar').click();
  await q.setViewportSize({ width: 320, height: 568 });
  await delay(q, 790);
  const portrait = await q.locator('#puesto-ficha').boundingBox();
  const grab = async (type, x, y) =>
    device.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x == null ? [] : [{ x, y, id: 1 }],
    });
  const moveToPortrait = async () => {
    const spot = await point(q, 2, 2);
    await grab('touchStart', spot.x, spot.y);
    await grab('touchMove', spot.x - 10, spot.y + 44);
    await grab(
      'touchMove',
      portrait.x + portrait.width * 0.35,
      portrait.y + portrait.height * 0.46
    );
    await q
      .locator('#puesto-personal[data-recibir]')
      .waitFor({ timeout: 2000 });
    // Esperar hasta que el objeto quede quieto antes de cancelar.
    await delay(q, 560);
  };
  await moveToPortrait();
  await grab('touchCancel');
  await delay(q, 790);
  assert.equal(
    (await floor()).items.find((o) => o.key === potion).bearer,
    undefined
  );
  await moveToPortrait();
  await snapshot(q, 'grupo-guardar');
  await grab('touchEnd');
  await p.waitForFunction(
    (key) =>
      ensayo.floor().items.some((o) => o.key === key && o.bearer === 'puesto2'),
    potion,
    { timeout: 6000 }
  );
  await q.waitForFunction(
    () =>
      document
        .querySelector('#puesto-aviso')
        ?.textContent.includes('en tu alforja'),
    null,
    { timeout: 4500 }
  );
  await settle(4, 2);
  await snapshot(q, 'grupo-guardado');
  await device.detach();
  await q.close();
  await p.close();
  console.log(
    'Fondo común, cancelación, reconexión y alforja de Gala con botín mixto en órbita'
  );
}
async function passage(b) {
  const p = await open(b);
  const start = () =>
    new URLSearchParams(new URL(p.url()).hash.slice(1)).get('s');
  const original = start();
  assert.ok(original);
  await p.goto(origin + '/velada/?escena=paso');
  await ready(p);
  const demo = start();
  assert.ok(demo && demo !== original);
  const prev = () =>
    p.evaluate(() => JSON.parse(sessionStorage.getItem('patio-direccion'))?.id);
  assert.ok((await prev()) === original);
  const q = await guest(b, p);
  const visible = (actors, chests) =>
    q.waitForFunction(
      ([count, boxes]) => {
        const s = JSON.parse(render_game_to_text());
        return (
          s.direccion.actores.length === count &&
          s.relieve.cofres.length === boxes
        );
      },
      [actors, chests]
    );
  await visible(1, 0);
  const chestHandle = p.locator('.tapa-de-mesa');
  for (const gesture of [
    () => chestHandle.click({ button: 'right' }),
    () => chestHandle.press('Shift+Enter'),
  ]) {
    await gesture();
    await p.locator('#alijo').waitFor({ state: 'visible' });
    assert.deepEqual(
      await p
        .locator('#alijo-huecos button:visible')
        .evaluateAll((nodes) =>
          nodes.map((el) => el.querySelector('span + span').textContent).sort()
        ),
      ['Linterna', 'Oro', 'Poción']
    );
    assert.equal((await state(p)).relieve.cofres[0].apertura, 0);
    assert.equal(await q.locator('#alijo').isVisible(), false);
    await p.locator('#alijo-volver').tap();
    await chestHandle.waitFor({ state: 'visible' });
  }
  await q.locator('.cerrojo-de-mesa').tap();
  await visible(2, 0);
  await p.reload();
  await ready(p);
  assert.ok(start() === demo && (await prev()) === original);
  await p.waitForFunction(() =>
    JSON.parse(render_game_to_text()).relieve.puertas.some(
      (d) => d.apertura === 1
    )
  );
  const bran = await point(q, 3, 4),
    overlook = await point(q, 5, 3);
  await q.mouse.move(bran.x, bran.y);
  await q.mouse.down();
  await delay(q, 220);
  await q.mouse.move(overlook.x, overlook.y, { steps: 12 });
  await delay(q, 290);
  await q.mouse.up();
  await visible(1, 1);
  assert.equal(await q.locator('.tapa-de-mesa').count(), 0);
  for (const [width, height] of [
    [320, 568],
    [568, 320],
  ]) {
    await p.setViewportSize({ width, height });
    await delay(p, 690);
    const chest = (await state(p)).relieve.cofres[0];
    assert.ok(chest.interactiva && chest.screen.k >= 32);
    const lip = p.locator('#mat-lip');
    await lip.tap();
    await delay(p, 800);
    assert.equal(await lip.getAttribute('aria-expanded'), 'true');
    await snapshot(p, 'paso-equipo-' + width);
    await lip.tap();
    await delay(p, 760);
    assert.equal(await lip.getAttribute('aria-expanded'), 'false');
    await p.locator('#regla-abrir').tap();
    await delay(p, 600);
    assert.equal(await lip.isVisible(), false);
    await p.locator('#regla-cerrar').tap();
    await lip.waitFor({ state: 'visible' });
  }
  await p.goto(origin + '/velada/');
  await ready(p);
  assert.ok(start() === original);
  await q.close();
  await p.close();
  console.log(
    'El paso del Fresno, salas separadas, postigo a distancia, cofre tras la ventana y equipo al girar el móvil'
  );
}
async function handling(b) {
  const p = await open(b);
  const stillCarved = () =>
    p.waitForFunction(
      () => {
        const leaf = document.querySelector('#regla-pliego');
        return (
          leaf.hasAttribute('data-tallado') &&
          leaf.scrollHeight <= leaf.clientHeight + 1
        );
      },
      null,
      { timeout: 2900 }
    );
  const scene = () => p.evaluate(() => ensayo.scene());
  const view = async () => (await state(p)).relieve.escenografia;
  const revision = async () => (await state(p)).direccion.revision;
  const finish = async () => {
    await p.waitForFunction(
      () =>
        JSON.parse(render_game_to_text()).relieve.escenografia?.guardando ===
        false
    );
    await delay(p, 285);
  };
  const drag = async (a, z, abort = false) => {
    await p.mouse.move(a.x, a.y);
    await p.mouse.down();
    await p.mouse.move(z.x, z.y, { steps: 9 });
    await delay(p, 193);
    const s = await view();
    assert.ok(s?.alzando);
    if (abort) await key(p, 'Escape');
    await p.mouse.up();
    await finish();
    return s;
  };
  const grid = async (x, y) => {
    const a = await point(p, 0, 0),
      b = await point(p, 1, 0),
      c = await point(p, 0, 1);
    return {
      x: a.x + x * (b.x - a.x) + y * (c.x - a.x),
      y: a.y + x * (b.y - a.y) + y * (c.y - a.y),
    };
  };
  await command(p, 'prop', { kind: 'chest', x: 4, y: 2 });
  await command(p, 'prop', { kind: 'light', style: 'torch', x: 0, y: 0 });
  await command(p, 'edge', {
    kind: 'door',
    style: 'wicket',
    x: 3,
    y: 2,
    axis: 'v',
  });
  await command(p, 'util.arbol', {
    model: 'fa-10-pino-azulado',
    x: 5,
    y: 1,
    width: 1.55,
    height: 1.55,
  });
  await key(p, 'm');
  await delay(p, 650);
  await p.locator('#atlas-paisaje').click();
  await delay(p, 510);
  const start = await point(p, 4, 2),
    dest = await point(p, 2, 1);
  const before = await scene(),
    rev = await revision();
  await drag(start, dest, true);
  assert.deepEqual(await scene(), before);
  assert.equal(
    (await drag(start, await point(p, 0, 0))).impedimento,
    'Losa ocupada'
  );
  assert.equal(await revision(), rev);
  assert.equal((await view()).seleccion.kind, 'chest');
  assert.ok(await p.locator('#pieza-apoyada').isHidden());
  assert.ok(await p.locator('#muestra-chest').isVisible());
  await stillCarved();
  await p.locator('#pieza-ajustar').click();
  await p.locator('#pieza-giro-mas').click();
  await finish();
  await stillCarved();
  await p.locator('#pieza-tamano-mas').click();
  await finish();
  // El giro sigue a la mano localmente, sin enviar los pasos intermedios.
  const wheel = await p.locator('#rodillo-giro').boundingBox();
  const first = await revision();
  for (const abort of [true, false]) {
    const x = wheel.x + wheel.width / 2,
      y = wheel.y + wheel.height / 2;
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + 30, y, { steps: 10 });
    assert.equal((await view()).regulando, 'giro');
    assert.equal((await view()).destino.angle, 60);
    assert.equal(await revision(), first);
    if (abort) await key(p, 'Escape');
    await p.mouse.up();
    await finish();
    assert.equal((await scene()).props[0].angle, abort ? 15 : 60);
    assert.equal(await revision(), first + (abort ? 0 : 1));
  }
  await key(p, 'Control+z');
  await finish();
  assert.equal((await scene()).props[0].angle, 15);
  assert.equal((await scene()).props[0].scale, 1.25);
  await p.mouse.click(start.x, start.y);
  await delay(p, 185);
  await p.locator('#escena-ajuste').click();
  assert.equal((await view()).ajuste, 'libre');
  await drag(start, await grid(1.75, 0.8));
  let saved = await scene();
  const a = saved.props[0];
  assert.ok(
    a.kind === 'chest' &&
      a.x === 2 &&
      a.y === 1 &&
      a.angle === 15 &&
      a.scale === 1.25
  );
  assert.ok(
    !a.snap && Math.abs(a.dx + 0.25) < 0.02 && Math.abs(a.dy + 0.2) < 0.02
  );
  await snapshot(p, 'escena-colocada');
  await key(p, 'Delete');
  await finish();
  assert.equal((await scene()).props.length, 2);
  await key(p, 'Control+z');
  await finish();
  assert.deepEqual(await scene(), saved);
  await p.keyboard.down('Alt');
  await drag(await grid(1.75, 0.8), start);
  await p.keyboard.up('Alt');
  assert.equal((await scene()).props[0].snap, true);
  await p.locator('#escena-ajuste').click();
  await drag(await grid(2.5, 1.9), await grid(1.5, 0.9));
  assert.equal((await view()).seleccion.axis, 'v');
  assert.ok(await p.locator('#pieza-apoyada').isHidden());
  assert.ok(await p.locator('#pieza-ajustar').isHidden());
  assert.ok(await p.locator('#muestra-erase').isVisible());
  assert.equal(await p.locator('#pieza-eje').count(), 0);
  await key(p, 'r');
  await finish();
  assert.deepEqual((await scene()).edges[0], {
    ...before.edges[0],
    x: 2,
    y: 1,
    axis: 'h',
  });
  await p.locator('#escena-luz').click();
  await delay(p, 490);
  await drag(await point(p, 0, 0), await point(p, 1, 1));
  await p.locator('#pieza-ajustar').click();
  await p.locator('#pieza-radio-mas').click();
  await finish();
  assert.equal((await scene()).props[1].radius, 4);
  await p.locator('#escena-flora').click();
  await delay(p, 500);
  await drag(await point(p, 5, 1), await point(p, 4, 1));
  assert.equal((await scene()).props[2].id, before.props[2].id);
  assert.equal((await scene()).props[2].x, 4);
  await key(p, 'Escape');
  assert.ok(await p.locator('#pieza-apoyada').isHidden());
  assert.ok(await p.locator('#regla-pliego').isVisible());
  await key(p, 'Escape');
  await delay(p, 480);
  await p.setViewportSize({ width: 320, height: 568 });
  await delay(p, 795);
  await key(p, 'm');
  await delay(p, 615);
  await p.locator('#atlas-paisaje').tap();
  await delay(p, 565);
  const h = await point(p, 4, 2);
  await p.touchscreen.tap(h.x, h.y);
  await p.locator('#pieza-ajustar').waitFor();
  await stillCarved();
  const t = await p.context().newCDPSession(p);
  const touch = async (type, pnt) =>
    t.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: pnt ? [{ x: pnt.x, y: pnt.y, id: 1 }] : [],
    });
  const drop = await p.locator('#muestras-de-mesa').boundingBox();
  assert.ok(
    drop.x > 0 &&
      drop.y > 0 &&
      drop.x + drop.width < 321 &&
      drop.y + drop.height < 569
  );
  saved = await scene();
  for (const end of ['touchCancel', 'touchEnd']) {
    await touch('touchStart', h);
    await delay(p, 175);
    await touch('touchMove', {
      x: drop.x + drop.width / 2,
      y: drop.y + drop.height / 2,
    });
    await delay(p, 210);
    assert.ok((await view()).deposito);
    if (end === 'touchEnd') await snapshot(p, 'escena-devolver');
    await touch(end);
    await finish();
    if (end === 'touchCancel') assert.deepEqual(await scene(), saved);
  }
  assert.equal((await scene()).props.length, 2);
  await p.locator('#escena-deshacer').tap();
  await finish();
  assert.deepEqual(await scene(), saved);
  await p.close();
  console.log(
    'Mano de Escena, elección libre, precisión, cancelar, luz, devolución táctil y deshacer'
  );
}

// El objeto desplazado cabe junto al muro, comparte la losa con un foco.
// La brocha usa el mismo blanco que la mano y respeta cada hoja de Escena.
async function brush(b) {
  const p = await open(b, origin + '/velada/', 1350, 828);
  const scene = () => p.evaluate(() => ensayo.scene());
  const view = async () => (await state(p)).relieve.escenografia;
  const spot = { x: 4, y: 2, dx: 0.41, dy: 0.04 };
  await command(p, 'prop', { ...spot, kind: 'chest', snap: false });
  await command(p, 'prop', {
    ...spot,
    kind: 'light',
    style: 'cold',
    radius: 3,
  });
  await command(p, 'edge', { x: 5, y: 2, kind: 'wall', axis: 'v' });
  const initial = await scene();
  await key(p, 'm');
  await delay(p, 630);
  await p.locator('#atlas-paisaje').click();
  await delay(p, 520);
  for (const [tab, kind] of [
    ['piezas', 'chest'],
    ['luz', 'light'],
    ['muros', 'wall'],
  ]) {
    if (tab !== 'piezas') {
      await p.locator('#escena-' + tab).click();
      await delay(p, 475);
    }
    const a = await point(p, 4, 2),
      b = await point(p, 5, 2),
      c = await point(p, 4, 3);
    const u = tab === 'luz' ? 0.41 : tab === 'muros' ? 0.49 : 0.34;
    const x = a.x + u * (b.x - a.x) - 0.07 * (c.x - a.x),
      y = a.y + u * (b.y - a.y) - 0.07 * (c.y - a.y);
    await p.locator('#muestra-erase').click();
    await p.mouse.move(x, y, { steps: 7 });
    await p.mouse.down();
    await delay(p, 140);
    assert.deepEqual(await scene(), initial);
    assert.equal((await view()).impedimento, null);
    assert.equal((await view()).destino.kind, 'erase');
    await p.mouse.up();
    await p.waitForFunction(
      (k) =>
        ![...ensayo.scene().edges, ...ensayo.scene().props].some(
          (a) => a.kind === k
        ),
      kind
    );
    const now = await scene();
    for (const list of ['props', 'edges'])
      assert.deepEqual(
        now[list],
        initial[list].filter((a) => a.kind !== kind)
      );
    await p.locator('#escena-deshacer').click();
    await p.waitForFunction(
      () =>
        ensayo.scene().props.length === 2 && ensayo.scene().edges.length === 1
    );
    await delay(p, 285);
    assert.deepEqual(await scene(), initial);
  }
  await p.close();
  console.log('Brocha de escena sobre cofre libre, luz y muro contiguos');
}
async function folding(b) {
  const p = await open(b, origin + '/velada/', 568, 320);
  const scene = () => p.evaluate(() => ensayo.scene());
  const view = async () => (await state(p)).relieve.escenografia;
  const tap = async (id) => {
    await p.locator('#' + id).tap();
    await delay(p, 490);
  };
  const tile = async () => {
    const a = await point(p, 0, 0),
      b = await point(p, 1, 0);
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  await command(p, 'prop', { kind: 'chest', x: 4, y: 2 });
  const initial = await scene();
  await key(p, 'm');
  await delay(p, 620);
  await tap('atlas-paisaje');
  const before = await tile();
  await tap('escena-plegar');
  assert.ok((await view()).plegado);
  assert.ok(
    (await tile()) > before * 1.6,
    'Plegar debe dejar más espacio en apaisado'
  );
  const chest = await point(p, 4, 2);
  await p.touchscreen.tap(chest.x, chest.y);
  assert.equal((await view()).seleccion.kind, 'chest');
  await tap('escena-ajuste');
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    await delay(p, 805);
    const layout = await view();
    assert.ok(layout.plegado);
    assert.equal(layout.ajuste, 'libre');
    assert.equal(layout.seleccion.kind, 'chest');
    for (const id of [
      'regla-cerrar',
      'escena-plegar',
      'escena-ajuste',
      'escena-deshacer',
    ]) {
      const box = await p.locator('#' + id).boundingBox();
      assert.ok(
        box &&
          box.x >= 0 &&
          box.y >= 0 &&
          box.x + box.width <= width &&
          box.y + box.height <= height &&
          box.width >= 44 &&
          box.height >= 44,
        id + ' queda dentro y se puede tocar'
      );
    }
    assert.equal(await p.locator('#mat-lip').isVisible(), false);
  }
  await snapshot(p, 'escena-plegada');
  await tap('escena-plegar');
  assert.equal(await p.locator('#pieza-apoyada').isVisible(), false);
  assert.ok(await p.locator('#pieza-ajustar').isVisible());
  await tap('muestra-erase');
  const grip = await point(p, 4, 2);
  await p.touchscreen.tap(grip.x, grip.y);
  await p.waitForFunction(() => ensayo.scene().props.length === 0);
  await tap('escena-plegar');
  await tap('escena-deshacer');
  await p.waitForFunction(() => ensayo.scene().props.length === 1);
  assert.deepEqual(await scene(), initial);
  await tap('regla-cerrar');
  assert.ok(await p.locator('#regla-pliego').isHidden());
  await key(p, 'm');
  await delay(p, 570);
  await tap('atlas-paisaje');
  assert.ok(!(await view()).plegado);
  assert.ok(await p.locator('#muestra-chest').isVisible());
  await p.close();
  console.log('Estuche plegable, selección, giro del móvil y deshacer táctil');
}
async function precision(b) {
  const p = await open(b, origin + '/velada/', 1680, 960);
  const lens = async (q = p) => (await state(q)).relieve.mesa3d.lupa;
  const waitLens = async (label) =>
    p.waitForFunction(
      (label) => {
        const scene = JSON.parse(render_game_to_text()).relieve.mesa3d;
        return (scene.lupa?.casilla || null) === label;
      },
      label,
      { timeout: 16000 }
    );
  const tabs = ['bestiario', 'escena', 'ronda', 'mesa'];
  const spine = p.locator('#md-spine');
  for (const [i, name] of tabs.entries()) {
    if (i === 2) {
      await p.setViewportSize({ width: 1920, height: 1080 });
      await delay(p, 410);
    }
    await p
      .locator('.cinta-libro')
      .nth(i)
      .tap({ timeout: gpu ? 3800 : 16000 });
    await p.waitForFunction(
      (id) =>
        document
          .getElementById('md-tab-' + id)
          .getAttribute('aria-selected') === 'true',
      name
    );
    await key(p, 'Escape');
    await delay(p, 288);
  }
  await spine.click();
  assert.equal(
    await p
      .locator('[data-md-tab][aria-selected="true"]')
      .getAttribute('data-md-tab'),
    'mesa'
  );
  await key(p, 'Escape');
  await delay(p, 322);
  await key(p, 'l');
  assert.equal(await spine.getAttribute('aria-expanded'), 'true');
  await key(p, 'Escape');
  await delay(p, 370);
  await p.setViewportSize({ width: 390, height: 844 });
  await delay(p, 590);
  assert.equal(await spine.getAttribute('data-tapa'), null);
  await key(p, 'm');
  await delay(p, 350);
  for (const axis of ['cols', 'rows']) {
    await p.locator('#regla-' + axis).press('End');
    await delay(p, 530);
  }
  await p.locator('#regla-bosque').click();
  await p.waitForFunction(
    () => !document.getElementById('regla-encaje').hidden
  );
  await delay(p, 700);
  for (const [width, height] of [
    [568, 320],
    [660, 390],
    [320, 568],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await delay(p, 520);
    const r = await p.locator('#regla-pliego').boundingBox();
    assert.ok(r.y + r.height < height, 'El pliego rebasa la mesa de ' + width);
    const a = await p.locator('#atlas-paisaje').boundingBox();
    const x = await p.locator('#regla-cerrar').boundingBox();
    assert.ok(x.x - (a.x + a.width) > 6, 'El cierre se monta sobre Escena');
    for (const id of ['cols', 'rows']) {
      const tab = p.locator('#canto-' + id);
      assert.ok(
        await tab.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return (
            document.elementFromPoint(
              r.left + r.width / 2,
              r.top + r.height / 2
            ) === el
          );
        }),
        'Rodillo tapado en ' + width
      );
    }
  }
  await key(p, 'Escape');
  await delay(p, 515);
  assert.equal((await state(p)).cells.length, 26 * 26);
  const q = await guest(b, p);
  assert.equal(await q.locator('.cinta-libro:visible').count(), 0);
  assert.equal((await state(q)).relieve.cuaderno, null);
  const device = await p.context().newCDPSession(p);
  const send = (type, a) =>
    device.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: a ? [{ x: a.x, y: a.y, id: 1, radiusX: 4, radiusY: 4 }] : [],
    });
  const drag = async (x, y, tx, ty) => {
    const start = await point(p, x, y),
      finish = await point(p, tx, ty);
    await send('touchStart', start);
    await delay(p, 55);
    for (let i = 1; i <= 5; i++)
      await send('touchMove', {
        x: start.x + ((finish.x - start.x) * i) / 5,
        y: start.y + ((finish.y - start.y) * i) / 5,
      });
  };
  await drag(1, 2, 14, 16);
  await waitLens('O17');
  await delay(p, 410);
  assert.equal(await lens(q), null);
  const glass = await lens(),
    drop = await point(p, 14, 16);
  assert.ok(Math.hypot(glass.x - drop.x, glass.y - drop.y) > glass.radio + 25);
  await snapshot(p, 'lupa-bosque');
  await send('touchEnd');
  await waitLens(null);
  await q.waitForFunction(() =>
    JSON.parse(render_game_to_text()).direccion.actores.some(
      (a) => a.id === 'bran' && a.x === 14 && a.y === 16
    )
  );
  await p.locator('#orbitar').tap();
  await delay(p, 555);
  await p.locator('#camara-de-mesa [data-do=tablero]').tap();
  await delay(p, 558);
  await drag(14, 16, 8, 7);
  await waitLens('I8');
  await snapshot(p, 'lupa-orbita');
  await send('touchCancel');
  await waitLens(null);
  await delay(p, 385);
  const bran = (await state(p)).direccion.actores.find((a) => a.id === 'bran');
  assert.deepEqual([bran.x, bran.y], [14, 16]);
  await key(p, 'Escape');
  await delay(p, 480);
  await key(p, 'v v');
  await drag(14, 16, 7, 5);
  await delay(p, 540);
  assert.equal(await lens(), null);
  await send('touchCancel');
  assert.equal(
    await p.evaluate(() =>
      document.querySelector('#mesa-en-volumen').getContext('webgl2').getError()
    ),
    0
  );
  await q.close();
  await p.close();
  console.log(
    'Cuatro cintas, rodillos pequeños y lupa local con tacto, giro y cancelación'
  );
}
(async () => {
  const b = await chromium.launch(
    gpu
      ? { channel: 'msedge', args: ['--enable-gpu', '--use-angle=d3d11'] }
      : {
          args: [
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
          ],
        }
  );
  try {
    const p = await open(b);
    await tray(p);
    await p.close();
    await loans(b);
    await lighting(b);
    await canopy(b);
    await editing(b);
    await threshold(b);
    await coffer(b);
    await privateLoot(b);
    await sharedGold(b);
    await sharedPractice(b);
    await passage(b);
    await handling(b);
    await brush(b);
    await folding(b);
    await scaleAtlas(b);
    await tracing(b);
    await precision(b);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
