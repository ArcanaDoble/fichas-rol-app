// node pruebas/peanas-en-mesa.cjs http://127.0.0.1:PUERTO (sala de ensayo).
const assert = require('node:assert/strict');
const { chromium, firefox } = require('playwright');
const base = process.argv[2];
const read = page => page.evaluate(() => JSON.parse(render_game_to_text()));
const loaded = page => page.waitForFunction(() => window.render_game_to_text && JSON.parse(render_game_to_text()).direccion.actores?.length);

async function sheetLayout(page) {
  return page.evaluate(() => {
    const measure = selector => {
      const {x,y,width,height} = document.querySelector(selector).getBoundingClientRect();
      return {x,y,width,height};
    };
    return Object.fromEntries(['#player-mat','#mat-portrait','#active-mould','#spare-mould','#mat-action-cradle','#vital-rack','#spent-rail','#anger-rack'].map(s => [s,measure(s)]));
  });
}

// Muestrea la cara pintada. La posición/altura del cuerpo también era correcta
// cuando una losa opaca se dibujaba por encima de él.
async function portraitAt(page) {
  return page.evaluate(() => {
    const state = JSON.parse(render_game_to_text());
    const drawing = document.querySelector('#scene canvas[aria-hidden=true]');
    const rect = drawing.getBoundingClientRect(), board = document.getElementById('board').getBoundingClientRect();
    const a = state.cells[0].screen, b = state.cells[1].screen;
    const pitch = Math.hypot(b.x-a.x,b.y-a.y);
    const x = state.hero.screen.x + board.x - rect.x, y = state.hero.screen.y + board.y - rect.y + pitch*.10;
    const sx = drawing.width/rect.width, sy = drawing.height/rect.height;
    const samples = drawing.getContext('2d').getImageData(Math.round((x-pitch*.10)*sx),Math.round((y-pitch*.07)*sy),
      Math.max(1,Math.round(pitch*.20*sx)),Math.max(1,Math.round(pitch*.14*sy))).data;
    let skin = 0;
    for (let i=0; i<samples.length; i+=4) {
      if (samples[i] > samples[i+1]*1.13 && samples[i+1] > samples[i+2]*1.06) skin++;
    }
    return skin/(samples.length/4);
  });
}

async function run(engine, touchPlayer) {
  const browser = await engine.launch();
  try {
    const options = {viewport:{width:620,height:660}};
    const master = await browser.newPage(options);
    const player = await browser.newPage({...options,hasTouch:touchPlayer});
    const errors = [];
    for (const page of [master,player]) page.on('pageerror', error => errors.push(error.message));
    await master.goto(base+'/Master.html');
    await loaded(master);
    const {s,k} = Object.fromEntries(new URLSearchParams(new URL(master.url()).hash.slice(1)));
    const room = await (await master.request.get(base+'/api/salas/'+s,{headers:{Authorization:'Bearer '+k}})).json();
    await player.goto(base+'/Jugador.html#'+new URLSearchParams({s,k:room.invitation}));
    await loaded(player);
    await Promise.all([master,player].map(p => p.evaluate(() => document.fonts.ready)));
    const sheet = await sheetLayout(master);
    assert.deepEqual(sheet,await sheetLayout(player),'Los dos puestos tienen los mismos encajes y herrajes');
    assert.ok(sheet['#mat-action-cradle'].x > sheet['#spare-mould'].x + sheet['#spare-mould'].width,'Los dados quedan a la derecha de la funda');
    const centerY = rect => rect.y+rect.height/2;
    for (const rack of ['#spent-rail','#anger-rack']) assert.ok(Math.abs(centerY(sheet[rack])-centerY(sheet['#vital-rack']))<2,'Vida, Gastados y Furia comparten la franja inferior');
    assert.ok(sheet['#vital-rack'].y >= sheet['#active-mould'].y+sheet['#active-mould'].height,'La vida queda debajo de las armas');
    for (const page of [master,player]) assert.equal(await page.locator('#visor-mapa [data-vista=mas]').isVisible(),false);
    assert.equal(await master.locator('#md-spine').isVisible(),true);
    assert.equal(await player.locator('#md-spine').isVisible(),false);

    for (const [page,peer] of [[master,player],[player,master]]) {
      const before = await read(page), actor = before.direccion.actores.find(a=>a.id==='bran');
      const dx = page===master ? -1 : 1;
      const cell = before.cells.find(c=>c.x===actor.x+dx && c.y===actor.y);
      await page.waitForFunction(([x,y])=>{
        const h=JSON.parse(render_game_to_text()).hero;return Math.hypot(h.x-x,h.y-y)<.03&&h.height<.01;
      },[actor.x,actor.y]);
      const from = (await read(page)).hero.screen, to = cell.screen;
      const cdp = page===player&&touchPlayer ? await page.context().newCDPSession(page) : null;
      const touch = (type,points) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(p=>({...p,id:1}))});
      const atRest = await portraitAt(page);
      assert.ok(atRest>.38,'El punto inicial está en el retrato de Bran');
      if (cdp) {await touch('touchStart',[from]);await page.waitForTimeout(145);}
      else {await page.mouse.move(from.x,from.y);await page.mouse.down();}
      for (let i=1;i<=10;i++) {
        const p={x:from.x+(to.x-from.x)*i/10,y:from.y+(to.y-from.y)*i/10};
        if(cdp)await touch('touchMove',[p]);else await page.mouse.move(p.x,p.y);
      }
      await page.waitForFunction(x=>{
        const h=JSON.parse(render_game_to_text()).hero;return h.height>.42&&Math.abs(h.x-x)<.07;
      },cell.x);
      const held = await portraitAt(page);
      assert.ok(held>atRest*.64,'La cara de Bran sigue visible sobre la losa elevada · reposo '+atRest.toFixed(2)+' · agarre '+held.toFixed(2));
      await peer.waitForFunction(([x,y])=>{
        const state=JSON.parse(render_game_to_text()).direccion;
        return state.peanas.some(p=>p.id==='bran'&&p.enMano&&p.z>.32)&&state.destinos.some(d=>d.id==='bran'&&d.x===x&&d.y===y);
      },[cell.x,cell.y]);
      assert.ok(await portraitAt(peer)>atRest*.64,'La otra persona también ve el retrato sobre la piedra');

      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).direccion.peanas.some(p=>p.id==='bran'&&p.enMano&&p.z===.48));
      const heldPose = state => state.direccion.peanas.find(p=>p.id==='bran');
      const still = heldPose(await read(page));
      await page.waitForTimeout(250);
      assert.deepEqual(heldPose(await read(page)),still,'La peana se estabiliza en el aire y conserva el agarre');
      const resumed = {x:to.x+10,y:to.y+6};
      if(cdp)await touch('touchMove',[resumed]);else await page.mouse.move(resumed.x,resumed.y);
      for(const client of [page,peer])await client.waitForFunction(({x,y})=>{
        const p=JSON.parse(render_game_to_text()).direccion.peanas.find(p=>p.id==='bran');
        return p.enMano&&Math.hypot(p.x-x,p.y-y)>.04;
      },still);

      if(cdp)await touch('touchEnd',[]);else await page.mouse.up();
      for(const client of [page,peer])await client.waitForFunction(([x,y])=>{
        const state=JSON.parse(render_game_to_text()),p=state.hero;
        return p.cell.x===x&&p.cell.y===y&&Math.hypot(p.x-x,p.y-y)<.02&&p.height<.005;
      },[cell.x,cell.y]);
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name()+' · ficha, zoom, retrato durante el agarre y llegada a la misma casilla en ambos puestos'+(touchPlayer?' · jugador táctil':''));
  } finally {await browser.close();}
}
(async()=>{assert.ok(base,'Indica el servidor de ensayo');await run(chromium,true);await run(firefox,false);})().catch(e=>{console.error(e);process.exitCode=1;});
