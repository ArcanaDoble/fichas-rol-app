// Empaqueta la mesa y prueba dos navegadores en un encuentro temporal.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawn,execFileSync}=require('node:child_process');
const {mkdtemp,rm}=require('node:fs/promises');
const {tmpdir}=require('node:os');
const path=require('node:path');
const {once}=require('node:events');
const {chromium}=require('playwright');

async function mirror(p,predicate,what){
  const start=Date.now();
  while(Date.now()-start<10000){
    const value=await p();
    if(predicate(value))return value;
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw Error(what);
}
async function material(page,section,phone=false){
  const tap=phone?'tap':'click';
  if(await page.locator('#folio-cuerpo').isHidden()){
    await page.locator('#folio-abrir')[tap]();
    if(phone)await page.locator('#folio-cuerpo').waitFor({state:'visible',timeout:2500});
  }
  await page.locator('[data-pliego="material"]')[tap]();
  if(section)await page.locator('[data-ut-page="'+section+'"]')[tap]();
  await page.locator('#md-utiles').waitFor({state:'visible'});
}
async function spot(page,x,y){
  const s=await page.evaluate(()=>JSON.parse(render_game_to_text()));
  const pt=s.cells.find(c=>c.x===x&&c.y===y).screen;
  return pt;
}
async function touch(cdp,from,to){
  const send=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  await send('touchStart',[{...from,id:1}]);
  await new Promise(r=>setTimeout(r,120));
  for(let i=1;i<=6;i++){await send('touchMove',[{x:from.x+(to.x-from.x)*i/6,y:from.y+(to.y-from.y)*i/6,id:1}]);await new Promise(r=>setTimeout(r,20));}
  await send('touchEnd',[]);
}
test('La Forja, la alforja privada y las plantillas comparten el mapa con ratón y dedo',{timeout:105000},async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'patio-utiles-'));
  const python=process.env.PYTHON||'python',bundle=path.join(dir,'Mesa.html');
  execFileSync(python,[path.join(__dirname,'../preparar.py'),'--direccion','--archivo',bundle],{windowsHide:true});
  const proc=spawn(python,[path.join(__dirname,'../fuente/servidor_direccion.py'),'--puerto','0','--bind','127.0.0.1','--archivo',path.join(dir,'qa.sqlite3'),'--pagina',bundle],{windowsHide:true});
  let browser;
  try{
    const addr=await new Promise((resolve,reject)=>{
      const wake=setTimeout(()=>reject(Error('El servidor de prueba no arrancó')),10000);
      proc.on('exit',code=>{clearTimeout(wake);if(code)reject(Error('Salida '+code));});
      proc.stdout.on('data',buf=>{const m=buf.toString().match(/http:\/\/127\.0\.0\.1:\d+/);if(m){clearTimeout(wake);resolve(m[0]);}});
      proc.stderr.on('data',s=>process.stderr.write(s));
    });
    browser=await chromium.launch();
    const master=await browser.newPage({viewport:{width:1230,height:860}});
    const player=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
    const errors=[];for(const pg of [master,player]){pg.setDefaultTimeout(9000);pg.on('pageerror',e=>errors.push(e.message));}
    await master.goto(addr+'/Master.html');
    await master.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion.actores?.length);
    const auth=await master.evaluate(()=>Object.fromEntries(new URLSearchParams(location.hash.slice(1))));
    const url=addr+'/api/salas/'+auth.s,headers={Authorization:'Bearer '+auth.k};
    const state=async()=>(await master.request.get(url,{headers})).json();
    const first=await state(),hero=first.table.actors.find(a=>a.id==='bran');
    await player.goto(addr+'/Jugador.html#'+new URLSearchParams({s:auth.s,k:first.invitation}));
    await player.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion.publicada);
    const peer=async()=>(await player.request.get(url,{headers:{Authorization:'Bearer '+first.invitation}})).json();
    await material(master,'forge');
    await master.locator('#ut-search').fill('Antídoto');
    await master.getByRole('button',{name:'Colocar Antídoto',exact:true}).click();
    const floor=await spot(master,0,0);
    await master.mouse.click(floor.x,floor.y);
    let snapshot=await mirror(state,s=>s.table.utiles.items.some(v=>v.card.name==='Antídoto'),'La tablilla no está en la losa');
    const id=snapshot.table.utiles.items.find(v=>v.card.name==='Antídoto').id;
    await mirror(peer,s=>s.table.utiles.items.some(v=>v.id===id),'El invitado no ve la tablilla pública');
    const cdp=await player.context().newCDPSession(player);
    await player.waitForTimeout(650);
    await touch(cdp,await spot(player,0,0),await spot(player,hero.x,hero.y));
    await mirror(state,s=>s.table.utiles.items.find(v=>v.id===id)?.bearer==='bran','Soltar en la peana con el dedo debe guardar el objeto');
    await material(player,null,true);
    await player.locator('#ut-owned').getByRole('button',{name:'Mover Antídoto'}).tap();
    await player.locator('#folio-cuerpo').waitFor({state:'hidden',timeout:3500});
    const back=await spot(player,1,0);await player.touchscreen.tap(back.x,back.y);
    await mirror(state,s=>s.table.utiles.items.find(v=>v.id===id)?.x===1,'La tablilla debe poder volver a la mesa');
    await material(master,'areas');
    await master.locator('[data-ut-stencil="stairs"]').click();
    const from=await spot(master,2,0),to=await spot(master,4,1);
    await master.mouse.move(from.x,from.y);await master.mouse.down();await master.mouse.move(to.x,to.y,{steps:6});await master.mouse.up();
    snapshot=await mirror(state,s=>s.table.utiles.areas.length===1,'El arrastre tiene que tender una plantilla');
    assert.equal(snapshot.table.utiles.areas[0].cells.length,6);
    await material(master,'areas');
    await master.locator('#ut-laid').getByRole('button',{name:'Ocultar'}).click();
    await mirror(peer,s=>s.table.utiles.areas.length===0,'Una plantilla secreta no llega al invitado');
    await master.locator('#ut-laid').getByRole('button',{name:'Revelar'}).click();
    await mirror(peer,s=>s.table.utiles.areas.length===1,'La plantilla debe reaparecer');
    await master.locator('#ut-laid').getByRole('button',{name:'Levantar'}).click();
    await mirror(state,s=>s.table.utiles.areas.length===0,'La plantilla debe levantarse');
    await material(master,'forge');
    await master.getByRole('button',{name:'Colocar Antídoto',exact:true}).focus();
    await master.keyboard.press('Enter');await master.keyboard.press('ArrowUp');await master.keyboard.press('Enter');
    await mirror(state,s=>s.table.utiles.items.some(i=>i.id!==id&&i.x===hero.x&&i.y===hero.y-1),'Las flechas e Intro deben situar una segunda copia');
    const mobileGM=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
    mobileGM.setDefaultTimeout(9000);
    mobileGM.on('pageerror',e=>errors.push(e.message));
    await mobileGM.goto(addr+'/Master.html#'+new URLSearchParams({s:auth.s,k:auth.k}));
    await mobileGM.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion.actores?.length);
    await material(mobileGM,'areas',true);
    await mobileGM.locator('[data-ut-stencil="rect"]').tap();
    const firstCorner=await spot(mobileGM,0,1),lastCorner=await spot(mobileGM,2,2);
    await mobileGM.touchscreen.tap(firstCorner.x,firstCorner.y);await mobileGM.touchscreen.tap(lastCorner.x,lastCorner.y);
    await mirror(state,s=>s.table.utiles.areas[0]?.cells.length===6,'Dos toques deben dibujar el rectángulo completo');
    await material(mobileGM,'areas',true);
    await mobileGM.locator('#ut-surface summary').tap();
    await mobileGM.locator('#ut-surface select[name="stroke"]').selectOption('dot');
    await mobileGM.locator('#ut-surface [name="strength"]').fill('65');
    await mobileGM.getByRole('button',{name:'Aplicar al tapete'}).tap();
    await mirror(peer,s=>s.table.utiles.surface.strength===65&&s.table.utiles.surface.stroke==='dot','La junta elegida debe verse desde el otro puesto');
    await mobileGM.locator('#ut-woods > summary').tap();
    assert.equal(await mobileGM.locator('#ut-tree-model option').count(),15);
    await mobileGM.locator('#ut-tree-model').selectOption('fa-02-arbol-verde-a2');
    await mobileGM.locator('#ut-tree-grip').tap();
    const where=await spot(mobileGM,3,0);await mobileGM.touchscreen.tap(where.x,where.y);
    snapshot=await mirror(peer,s=>s.table.scene.props.some(p=>p.arbol==='fa-02-arbol-verde-a2'),'El árbol plantado debe aparecer en la vista de jugador');
    const tree=snapshot.table.scene.props.find(p=>p.arbol);assert.ok(tree.art);
    assert.equal((await player.request.get(addr+'/utiles/forja/'+tree.art)).status(),200);
    const dmTouch=await mobileGM.context().newCDPSession(mobileGM);
    await touch(dmTouch,await spot(mobileGM,3,0),await spot(mobileGM,5,2));
    await mirror(state,s=>s.table.scene.props.some(p=>p.id===tree.id&&p.x===5&&p.y===2),'El máster puede replantar directamente por el tronco');
    await material(mobileGM,'areas',true);
    await mobileGM.locator('#ut-tree-list').getByRole('button',{name:'Tallar'}).tap();
    await mobileGM.locator('#ut-tree-w').fill('4');await mobileGM.locator('#ut-tree-h').fill('3');
    await mobileGM.locator('#ut-tree-angle').fill('90');await mobileGM.locator('#ut-tree-vision').selectOption('trunk');
    await mobileGM.locator('#ut-tree-apply').tap();
    await mirror(peer,s=>s.table.scene.props.some(p=>p.id===tree.id&&p.angle===90&&p.width===4&&p.vision==='trunk'),'La talla se debe conservar en la misma miniatura');
    await mobileGM.locator('#ut-tree-list').getByRole('button',{name:'Ocultar'}).tap();
    await mirror(peer,s=>!s.table.scene.props.some(p=>p.id===tree.id),'El inspector de jugador no puede recibir el árbol secreto');
    assert.deepEqual(errors,[]);
  }finally{
    if(browser)await browser.close();
    if(proc.exitCode===null&&proc.signalCode===null){const exit=once(proc,'exit');proc.kill();await exit;}
    assert.equal(path.dirname(dir),path.resolve(tmpdir()));
    assert.match(path.basename(dir),/^patio-utiles-/);
    await rm(dir,{recursive:true,force:true});
  }
});

