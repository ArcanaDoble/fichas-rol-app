// Ejecutar contra un servidor local desechable que sirva la página recién empaquetada.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const os = require('node:os');
const path = require('node:path');
const {chromium} = require('playwright');
const base=process.argv[2];
if(!base) throw Error('Indica la URL de la sala de prueba.');
async function cell(page,x,y){
  return page.evaluate(([gx,gy])=>{const a=JSON.parse(window.render_game_to_text()).cells.find(c=>c.x===gx&&c.y===gy).screen,r=document.getElementById('board').getBoundingClientRect();return{x:r.left+a.x,y:r.top+a.y};},[x,y]);
}
async function folio(page){
  if(!await page.locator('#folio-cuerpo').isVisible())await page.locator('#folio-abrir').click();
  await page.locator('[data-pliego=magia]').click();
}
(async()=>{
  const browser=await chromium.launch();
  try {
    const master=await browser.newPage({viewport:{width:1120,height:820}});
    const phone=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
    const errors=[];
    for(const p of [master,phone]){p.on('pageerror',error=>errors.push(error.message));p.setDefaultTimeout(20000);}
    await master.goto(base+'/Master.html');
    await master.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion?.actores?.length);
    const cred=await master.evaluate(()=>Object.fromEntries(new URLSearchParams(location.hash.slice(1))));
    const api=base+'/api/salas/'+cred.s,opts={headers:{Authorization:'Bearer '+cred.k}};
    const get=async()=> (await master.request.get(api,opts)).json();
    const cmd=async(op,fields)=>{const {rev}=await get(),r=await master.request.post(api,{...opts,data:{...fields,op,rev,event:crypto.randomUUID()}});assert.equal(r.status(),200,await r.text());};
    await folio(master);await master.getByRole('button',{name:'Sentar a un Mago'}).click();
    const c=await cell(master,0,1);await master.mouse.click(c.x,c.y);
    await master.waitForFunction(()=>document.querySelector('#mag-nombre')?.textContent==='Mago del Patio');
    const data=await get();assert.ok(data.table.magia.magos.puesto2);
    await phone.goto(base+'/Jugador.html#'+new URLSearchParams({s:cred.s,k:data.invitations.puesto2}));
    await phone.waitForFunction(()=>!document.querySelector('#folio-abrir')?.closest('[hidden]'));
    await folio(phone);
    await cmd('rog.open',{});
    await cmd('pool',{actor:'bran',faces:[1,1,1]});
    await cmd('puesto.tirada',{actor:'puesto2',faces:[6,6,4]});
    while((await get()).table.active!=='puesto2')await cmd('pass',{actor:(await get()).table.active});
    await phone.waitForFunction(()=>JSON.parse(render_game_to_text()).direccion.activa==='puesto2');
    await phone.getByRole('button',{name:'Empuje',exact:true}).tap();
    await phone.locator('#mag-mano [aria-label="Dado de acción d6 de 6"]').first().tap();
    await phone.locator('[data-slot="0"]').tap();
    await phone.getByRole('button',{name:'Situar la nube'}).tap();
    const pos=await cell(phone,1,1);await phone.touchscreen.tap(pos.x,pos.y);
    await phone.waitForFunction(()=>document.querySelector('#mag-paginas [data-slot="0"]')?.disabled);
    assert.equal((await get()).table.magia.nieblas[0].cells.length,4);
    await phone.locator('#mag-mano [aria-label="Dado de acción d6 de 6"]:enabled').first().tap();
    const slip=await phone.locator('#mag-paginas [data-slot="1"]').boundingBox(), hero=await cell(phone,0,1);
    const start={x:slip.x+slip.width/2,y:slip.y+slip.height/2};
    const touch=await phone.context().newCDPSession(phone);
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});
    for(let i=1;i<=12;i++){
      await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+(hero.x-start.x)*i/12,y:start.y+(hero.y-start.y)*i/12}]});
      await phone.waitForTimeout(15);
    }
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await phone.waitForFunction(()=>document.querySelector('#mag-paginas [data-slot="1"]')?.disabled);
    const caster=(await get()).table.magia.magos.puesto2;
    assert.deepEqual(caster.used,[true,true,false]);
    assert.deepEqual(caster.dice.map(d=>d.use),['spent','spent','ready']);
    await phone.waitForTimeout(300);
    await phone.screenshot({path:path.join(os.tmpdir(),'patio-grimorio-telefono.png')});
    await master.screenshot({path:path.join(os.tmpdir(),'patio-grimorio-escritorio.png')});
    await folio(master);
    await master.waitForFunction(()=>document.querySelector('#mag-paginas [data-slot="1"]')?.disabled);
    const pageSlip=await master.locator('#mag-paginas [data-slot="2"]').boundingBox(),dest=await cell(master,0,0);
    await master.mouse.move(pageSlip.x+pageSlip.width/2,pageSlip.y+pageSlip.height/2);await master.mouse.down();
    await master.mouse.move(dest.x,dest.y,{steps:18});await master.mouse.up();
    await phone.waitForFunction(()=>document.querySelector('#mag-paginas [data-slot="2"]')?.disabled);
    assert.equal((await get()).table.magia.nieblas.length,2);
    assert.deepEqual(errors,[]);console.log('Mago en puesto propio. Niebla y Barrera con toque y arrastre táctil. Nueva nube por arrastre del ratón, sincronizada con el teléfono.');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

