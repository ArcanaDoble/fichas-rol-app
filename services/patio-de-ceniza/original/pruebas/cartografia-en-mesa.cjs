// node pruebas/cartografia-en-mesa.cjs http://127.0.0.1:PUERTO
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const base = process.argv[2];
const ready = page => page.waitForFunction(() => typeof render_game_to_text === 'function'
  && JSON.parse(render_game_to_text()).direccion.actores?.length);
const size = (page, cols, rows) => page.waitForFunction(([cols, rows]) => {
  const cells = JSON.parse(render_game_to_text()).cells;
  return cells.length === cols * rows && cells.some(cell => cell.x === cols - 1 && cell.y === rows - 1);
}, [cols, rows]);

async function run() {
  const browser = await chromium.launch();
  try {
    const master = await browser.newPage({viewport:{width:1440,height:940}});
    const phone = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await master.goto(base + '/Master.html');
    await ready(master);
    const link = new URL(master.url()).hash.slice(1);
    const params = new URLSearchParams(link);
    const snapshot = async () => {
      const response = await fetch(base + '/api/salas/' + params.get('s'), {
        headers:{Authorization:'Bearer ' + params.get('k')},
      });
      assert.equal(response.status, 200);
      return response.json();
    };
    const initial = await snapshot();
    const player = await browser.newPage();
    await player.goto(base + '/Jugador.html#' + new URLSearchParams({s:params.get('s'),k:initial.invitation}));
    await ready(player);
    assert.equal(await player.locator('#regla-abrir').isVisible(), false);
    await master.locator('#regla-abrir').click();
    await master.getByRole('button',{name:'Añadir una columna'}).click();
    await size(player, 7, 4);
    await master.locator('#regla-bosque').click();
    await player.waitForFunction(() => document.body.dataset.cartografia === 'ilustrado');
    await phone.goto(master.url());
    await ready(phone);
    await phone.locator('#regla-abrir').tap();
    await phone.getByRole('button',{name:'Añadir una fila'}).tap();
    await size(master, 7, 5);
    await size(player, 7, 5);
    await phone.getByRole('button',{name:'Llenar tablero'}).tap();
    await phone.waitForFunction(() => !document.getElementById('regla-utiles').disabled);
    const edited = (await snapshot()).table;
    assert.equal(edited.scene.backgroundFit, 'cover');
    assert.deepEqual(edited.material.gear, initial.table.material.gear, 'La regla intercepta el gesto sobre el equipo.');
    await master.reload();
    await ready(master);
    await size(master, 7, 5);
    console.log('Cartografía: regla, mapa, equipo debajo del pliego y vista compartida en PC y móvil.');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
