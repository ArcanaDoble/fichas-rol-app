const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

test('Un móvil prepara, lanza, mueve un talento y cobra una sala con el director', {timeout: 90000}, async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'roguelite-mobile-'));
  const server = spawn('python', [path.join(__dirname, '../fuente/servidor_direccion.py'),
    '--puerto','0','--bind','127.0.0.1','--archivo',path.join(dir,'test.sqlite3')], {windowsHide:true});
  let browser;
  try {
    const url=await new Promise((resolve,reject)=>{
      let out='';
      server.on('error',reject);
      server.once('exit',code=>reject(Error('El servidor salió con '+code)));
      server.stdout.on('data',d=>{out+=d;const address=out.match(/http:\/\/127\.0\.0\.1:\d+/);if(address)resolve(address[0]);});
    });
    browser=await chromium.launch();
    const gm=await browser.newPage({viewport:{width:1210,height:816}});
    const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    const issues=[];
    for(const page of [gm,mobile]) {
      page.on('pageerror',err=>issues.push(err.message));
      if(process.env.PATIO_ROG_HTML) await page.route(/\/(Master|Jugador)\.html$/,r=>r.fulfill({path:process.env.PATIO_ROG_HTML,contentType:'text/html; charset=utf-8'}));
    }
    await gm.goto(url+'/Master.html');
    await gm.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion?.actores?.length);
    const invite=await gm.evaluate(()=>{const q=new URLSearchParams(location.hash.slice(1));return {id:q.get('s'),gm:q.get('k')};});
    const endpoint=url+'/api/salas/'+invite.id;
    const head={Authorization:'Bearer '+invite.gm};
    const room=async()=> (await gm.request.get(endpoint,{headers:head})).json();
    const initial=await room();
    const hazard=await gm.request.post(endpoint,{headers:head,data:{op:'prop',event:require('node:crypto').randomUUID(),rev:initial.rev,kind:'hazard',x:0,y:0}});
    assert.ok(hazard.ok());
    await mobile.goto(url+'/Jugador.html#'+new URLSearchParams({s:invite.id,k:initial.invitation}));
    await mobile.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion?.actores?.length);
    const open=async page=>{
      if(!await page.locator('#folio-cuerpo').isVisible())await page.locator('#folio-abrir').click();
    };
    const until=async(fn)=>{
      for(let n=0;n<75;n++){const r=await room();if(fn(r.table))return r.table;await gm.waitForTimeout(120);}
      throw Error('La mesa no alcanzó el estado esperado');
    };
    await open(mobile);
    const initialTalent=mobile.locator('[data-rog-accion=preparar]').nth(2);
    await initialTalent.tap();
    await mobile.locator('[data-rog-accion=grabar][data-blanco="Supervivencia"]').tap();
    await until(t=>t.roguelite.talents[2].name==='Supervivencia');
    await open(gm);await gm.locator('[data-rog-accion=open]').click();
    await until(t=>t.roguelite.phase==='iniciativa');
    for(const i of [0,1,2]){
      if(i)await open(mobile);
      await mobile.locator('[data-rog-accion=reserva][data-indice="'+i+'"]').tap();
      await until(t=>t.pool[i].value>0);
    }
    const rolled=await until(t=>t.roguelite.phase==='turnos');
    assert.ok(rolled.pool.every(d=>d.value>=1&&d.value<=d.sides));
    if(rolled.active!=='bran'){
      await open(gm);await gm.locator('[data-rog-accion=pass]').click();
      await until(t=>t.active==='bran');
    }
    await open(mobile);
    const tal=mobile.locator('[data-rog-accion=talento]').nth(1);
    await mobile.waitForFunction(()=>!document.querySelectorAll('[data-rog-accion=talento]')[1]?.disabled);
    await tal.scrollIntoViewIfNeeded();
    const losa=coords=>mobile.evaluate(({x,y})=>{
      const game=JSON.parse(render_game_to_text());
      const p=game.cells.find(v=>v.x===x&&v.y===y).screen,c=document.getElementById('board').getBoundingClientRect();
      return {x:p.x+c.left,y:p.y+c.top};
    },coords);
    const {x,y,width,height}=await tal.boundingBox(),to=await losa(rolled.actors.find(a=>a.id==='bran'));
    const finger=await mobile.context().newCDPSession(mobile);
    const from={x:x+width/2,y:y+height/2};
    const events=[];
    await mobile.exposeFunction('rastreoTalento',text=>events.push(text));
    await mobile.evaluate(()=>['pointerdown','pointerup','pointercancel'].forEach(type=>window.addEventListener(type,e=>{
      window.rastreoTalento([type,e.target?.closest('button')?.dataset.rogAccion,e.clientX,e.clientY,document.querySelector('#folio-cuerpo').hidden]);
    },true)));
    await finger.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
    for(let step=1;step<=14;step++){
      const t=step/14,p={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
      await finger.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[p]});await mobile.waitForTimeout(16);
    }
    await finger.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    try{await until(t=>t.roguelite.talents[1].spent);}catch(err){
      const notice=await mobile.locator('#sala-aviso').textContent();
      throw Error('Arrastrar Atletismo: '+JSON.stringify({from,to,events,notice,issues}),{cause:err});
    }
    await open(mobile);await mobile.locator('[data-rog-accion=talento]').nth(2).tap();
    await mobile.waitForFunction(()=>document.getElementById('folio-cuerpo').hidden);
    const trap=await losa({x:0,y:0});await mobile.touchscreen.tap(trap.x,trap.y);
    await until(t=>t.roguelite.talents[2].spent&&!t.scene.props.some(p=>p.kind==='hazard'));
    await open(mobile);
    const usable=mobile.locator('[data-rog-accion=sprint]');
    await usable.tap();
    await mobile.locator('[data-rog-accion=pagar]').first().tap();
    await until(t=>t.pool.some(d=>d.use==='spent')&&t.roguelite.walk.bonus>2);
    await mobile.locator('[data-rog-accion=loadout]').tap();
    const elegido=mobile.locator('[data-rog-accion=pagar]').last();
    const indice=Number(await elegido.getAttribute('data-indice'));
    await elegido.tap();
    await until(t=>t.material.loadout===1&&t.pool[indice].use==='spent'&&t.pool.filter(d=>d.use==='spent').length===2);
    const noOverflow=await mobile.locator('#rog-pliego').evaluate(n=>n.scrollWidth<=n.clientWidth+1);
    assert.equal(noOverflow,true);
    if(process.env.PATIO_ROG_SHOT)await mobile.screenshot({path:process.env.PATIO_ROG_SHOT});
    await open(gm);await gm.locator('[data-rog-accion=finish]').click();
    await until(t=>t.roguelite.phase==='botin'&&t.loot.gold===2);
    await gm.locator('[data-rog-accion=camp]').click();
    await until(t=>t.roguelite.phase==='campamento');
    // Fija las caras de la siguiente ronda para reproducir el mismo excedente
    // con dedo y con ratón; el cliente sigue usando los dados y peanas reales.
    async function send(op, fields) {
      const r=await room();
      const res=await gm.request.post(endpoint,{headers:head,data:{op,...fields,rev:r.rev,event:require('node:crypto').randomUUID()}});
      assert.ok(res.ok(),op+' '+(await res.text()).slice(0,220));
    }
    async function prepareResponse() {
      await send('pool',{actor:'bran',faces:[8,6,4]});
      await send('assign',{actor:'bran',index:0,target:'reserve'});
      await send('pass',{actor:'bran'});
      const t=(await room()).table, enemy=t.actors.find(a=>a.kind==='enemy');
      await send('attack',{actor:enemy.id,target:'bran',item:0,faces:[1]});
      await send('assign',{actor:'bran',index:0,target:'bran'});
      return enemy;
    }
    async function spot(page, destination) {
      return page.evaluate(target=>{
        const g=JSON.parse(render_game_to_text()),c=document.querySelector('#board').getBoundingClientRect();
        const p=target?g.cells.find(v=>v.x===target.x&&v.y===target.y).screen:g.direccion.folio.encuentro.excedente;
        return {x:c.left+p.x,y:c.top+p.y};
      },destination);
    }
    for(const page of [mobile,gm])if(await page.locator('#folio-cuerpo').isVisible())await page.locator('#folio-cerrar').click();
    await send('move',{actor:'bran',x:2,y:2,relocate:true});
    await send('rog.open',{});
    const enemy=await prepareResponse();
    async function waiting(page){
      const anchor=(await room()).table.attack.rolls[0];
      await page.waitForFunction(id=>{
        const d=JSON.parse(render_game_to_text()).direccion.folio.encuentro.excedente;
        return d?.golpe===id&&d.valor===4;
      },anchor);
    }
    await waiting(mobile);
    const coin=await spot(mobile,null),enemySpot=await spot(mobile,enemy);
    await finger.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[coin]});
    for(let i=1;i<=12;i++){
      const t=i/12;
      await finger.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:coin.x+(enemySpot.x-coin.x)*t,y:coin.y+(enemySpot.y-coin.y)*t}]});
      await mobile.waitForTimeout(15);
    }
    await finger.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await until(t=>!t.attack&&t.actors.find(a=>a.id===enemy.id).hp===enemy.hp-1);
    await send('pass',{actor:enemy.id});
    await prepareResponse();
    await waiting(gm);
    const medal=await spot(gm,null),empty=await spot(gm,{x:1,y:1});
    const trace=[];
    gm.on('request',rq=>{if(rq.method()==='POST')trace.push(rq.postDataJSON()?.op);});
    const surface=await gm.evaluate(({x,y})=>document.elementFromPoint(x,y)?.outerHTML.slice(0,180),medal);
    await gm.mouse.move(medal.x,medal.y);
    await gm.mouse.down();
    await gm.mouse.move(empty.x,empty.y,{steps:14});
    await gm.mouse.up();
    try{await until(t=>!t.attack&&t.actors.find(a=>a.id==='bran').x===1&&t.actors.find(a=>a.id==='bran').y===1);}
    catch(err){throw Error('Reposición con ratón: '+JSON.stringify({medal,empty,surface,trace,issues,notice:await gm.locator('#sala-aviso').textContent(),ultima:(await room()).table.note}),{cause:err});}
    assert.deepEqual(issues,[]);
  } finally {
    await browser?.close();
    if(server.exitCode===null){const done=new Promise(resolve=>server.once('exit',resolve));server.kill();await done;}
    await rm(dir,{recursive:true,force:true});
  }
});

