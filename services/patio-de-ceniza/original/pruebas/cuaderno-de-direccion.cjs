// Ejecutar contra una mesa de prueba recién empaquetada. Cada navegador de máster crea su propia sala.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const base = process.argv[2];
if (!base) throw Error('Indica la dirección del servidor de pruebas.');
const state = page => page.evaluate(() => JSON.parse(render_game_to_text()).direccion);
const chapter = (page, name) => page.waitForFunction(id => {
  const book = JSON.parse(render_game_to_text()).direccion.cuaderno;
  return book?.abierto && book.hoja === id && !book.hojeando;
}, name);
const loaded = page => page.waitForFunction(() => typeof render_game_to_text === 'function'
  && JSON.parse(render_game_to_text()).direccion.actores?.length);

async function boardCell(page,x,y) {
  return page.evaluate(([x,y]) => {
    const cell = JSON.parse(render_game_to_text()).cells.find(c => c.x === x && c.y === y);
    const r = document.getElementById('board').getBoundingClientRect();
    return {x:r.x+cell.screen.x, y:r.y+cell.screen.y};
  },[x,y]);
}
async function finger(page,from,to,cancel=false) {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
    for (let i=1; i<=8; i++) {
      const p={x:from.x+(to.x-from.x)*i/8,y:from.y+(to.y-from.y)*i/8};
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[p]});
      await page.waitForTimeout(17);
    }
    await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});
  } finally { await cdp.detach(); }
}
async function run() {
  const browser = await chromium.launch();
  try {
    for (const mobile of [false,true]) {
      const context = await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},
        isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
      const page = await context.newPage(), errors=[];
      page.setDefaultTimeout(8000);
      page.on('pageerror',e=>errors.push(e.message));
      const click = locator => mobile ? locator.tap() : locator.click();
      await page.goto(base+'/Master.html');
      await loaded(page);
      const before=await state(page);
      await click(page.locator('#md-spine'));
      await chapter(page,'bestiario');
      await click(page.getByRole('button',{name:'Consultar Trol',exact:true}));
      assert.equal(await page.locator('#md-species').innerText(),'Trol');
      assert.equal(await page.locator('#md-profile dd').first().innerText(),'10');
      assert.equal((await state(page)).revision,before.revision);
      assert.equal((await state(page)).herramienta,null);
      assert.equal(await page.locator('#md-prev').isDisabled(),true);
      if(mobile) {
        const art=await page.locator('#md-specimen').boundingBox();
        const a={x:art.x+art.width*.83,y:art.y+art.height*.53},b={x:a.x-art.width*.56,y:a.y};
        await finger(page,a,b,true);
        await chapter(page,'bestiario');
        const row=await page.getByRole('button',{name:'Consultar Trol',exact:true}).boundingBox();
        const hand={x:row.x+row.width*.65,y:row.y+row.height*.5};
        await finger(page,hand,{x:hand.x-145,y:hand.y});
      } else {
        const box=await page.locator('.md-bookhead').boundingBox();
        await page.mouse.move(box.x+box.width*.8,box.y+box.height*.5);
        await page.mouse.down();
        await page.mouse.move(box.x+box.width*.3,box.y+box.height*.51,{steps:12});
        await page.mouse.up();
      }
      await chapter(page,'escena');
      await click(page.locator('#md-map-form').locator('..').locator('summary'));
      await page.locator('#md-map-name').fill('Un nombre por confirmar');
      if(mobile) {
        const r=await page.locator('#md-leaves').boundingBox();
        await finger(page,{x:r.x+r.width*.93,y:r.y+r.height*.78},{x:r.x+r.width*.93,y:r.y+r.height*.2});
        assert.ok(await page.locator('#md-escena').evaluate(e=>e.scrollTop>0),'La página larga admite lectura vertical con el dedo');
      } else {
        const r=await page.locator('#md-leaves').boundingBox();
        await page.mouse.move(r.x+r.width*.5,r.y+r.height*.35);
        await page.mouse.wheel(160,0);await chapter(page,'ronda');
        await click(page.locator('#md-prev'));await chapter(page,'escena');
        await page.locator('#md-tab-escena').focus();await page.keyboard.press('End');await chapter(page,'mesa');
        await page.keyboard.press('Home');await chapter(page,'bestiario');
      }
      await click(page.locator('#md-tab-bestiario'));await chapter(page,'bestiario');
      assert.equal(await page.locator('#md-species').innerText(),'Trol');
      assert.equal((await state(page)).escena,before.escena);
      await click(page.locator('#md-staging>summary'));
      await page.locator('#md-reinforcement').check();
      await page.locator('#md-size').selectOption('2');
      assert.match(await page.locator('#md-placement-note').innerText(),/En secreto.*Refuerzo.*2 × 2/);
      await click(page.locator('#md-staging>summary'));
      const target=await boardCell(page,4,2);
      if(mobile) {
        await click(page.locator('#md-take-pawn'));
        await page.locator('#md-book').waitFor({state:'hidden'});
        assert.equal((await state(page)).herramienta,'spawn');
        await page.touchscreen.tap(target.x,target.y);
      } else {
        const coin=await page.locator('#md-piece-image').boundingBox();
        await page.mouse.move(coin.x+coin.width/2,coin.y+coin.height/2);await page.mouse.down();
        await page.mouse.move(target.x,target.y,{steps:15});await page.mouse.up();
      }
      await page.waitForFunction(() => JSON.parse(render_game_to_text()).direccion.actores.some(a=>a.nombre==='Trol'));
      const troll=(await state(page)).actores.find(a=>a.nombre==='Trol');
      assert.deepEqual([troll.x,troll.y,troll.tamano,troll.secreta],[4,2,2,true]);
      const credentials=await page.evaluate(()=>Object.fromEntries(new URLSearchParams(location.hash.slice(1))));
      const response=await page.request.get(base+'/api/salas/'+credentials.s,{headers:{Authorization:'Bearer '+credentials.k}});
      const room=await response.json();
      assert.equal(room.table.actors.find(a=>a.id===troll.id).participating,false);
      const playerCtx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
      const player=await playerCtx.newPage();
      await player.goto(base+'/Jugador.html#'+new URLSearchParams({s:credentials.s,k:room.invitation}));
      await loaded(player);
      assert.equal((await state(player)).cuaderno,null);
      assert.ok(!(await state(player)).actores.some(a=>a.id===troll.id));
      await player.locator('#folio-abrir').tap();
      assert.ok(await player.locator('#folio-mesa>#folio-cuerpo').isVisible());
      await click(page.locator('#folio-abrir'));await chapter(page,'mesa');
      const hosted=page.locator('#md-book #folio-cuerpo');
      assert.ok(await hosted.isVisible());
      for(const name of ['material','magia','puestos']) {
        await click(hosted.locator('[data-pliego="'+name+'"]'));
        assert.equal((await state(page)).folio.hoja,name);
      }
      await click(hosted.locator('#md-acceso>summary'));
      assert.ok(await hosted.locator('#md-invitation').inputValue());
      await click(page.locator('#folio-cerrar'));
      await page.locator('#md-book').waitFor({state:'hidden'});
      await click(page.locator('#md-spine'));await chapter(page,'mesa');
      await click(page.locator('#md-tab-ronda'));await chapter(page,'ronda');
      await click(page.locator('[data-md-actor="'+troll.id+'"]'));
      await click(page.locator('#md-actor-tools>summary'));
      await click(page.locator('#md-participate'));
      await click(page.locator('#md-visibility'));
      await player.waitForFunction(id=>JSON.parse(render_game_to_text()).direccion.actores.some(a=>a.id===id),troll.id);
      if(mobile) {
        await click(page.locator('#md-tab-bestiario'));await chapter(page,'bestiario');
        await click(page.locator('#md-staging>summary'));
        await page.locator('#md-size').selectOption('1');
        await click(page.locator('#md-staging>summary'));
        const piece=await page.locator('#md-piece-image').boundingBox();
        await finger(page,{x:piece.x+piece.width/2,y:piece.y+piece.height/2},await boardCell(page,0,0));
        await page.waitForFunction(()=>JSON.parse(render_game_to_text()).direccion.actores.some(a=>a.x===0&&a.y===0&&a.secreta&&a.tamano===1));
      } else {
        await page.emulateMedia({reducedMotion:'reduce'});
        await click(page.locator('#md-tab-bestiario'));await chapter(page,'bestiario');
        assert.equal(await page.locator('#md-leaves[data-girando]').count(),0);
      }
      assert.deepEqual(errors,[]);
      console.log(mobile?'Dedo: consulta, giro, lectura, colocación y revelado.':'Ratón y teclado: giro, rueda, esquinas, arrastre y revelado.');
      await playerCtx.close();
      await context.close();
    }
  } finally { await browser.close(); }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
