// Con la mesa empaquetada (python preparar.py --direccion), ejecuta node --test pruebas/dados-dirigidos.cjs.
const test=require('node:test');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {mkdtemp,rm}=require('node:fs/promises');
const {tmpdir}=require('node:os');
const path=require('node:path');
const {once}=require('node:events');
const {chromium}=require('playwright');

const read=page=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
async function until(page,check){
  for(let n=0;n<60;n++){
    const s=await read(page);
    if(check(s))return s;
    if(s.hand.flight)await page.evaluate(()=>window.advanceTime(440));
    await page.waitForTimeout(110);
  }
  assert.fail('La segunda mesa no recibió el estado esperado.');
}
async function touchDrag(page,session,from,to){
  const r=await page.locator('#board').boundingBox();
  const a={x:r.x+from.x,y:r.y+from.y},b={x:r.x+to.x,y:r.y+to.y};
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
  for(let i=1;i<=12;i++){
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*i/12,y:a.y+(b.y-a.y)*i/12}]});
    await page.waitForTimeout(18);
  }
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
async function checkMasterChest(master,player){
  const board=await master.locator('#board').boundingBox(),mouse=master.mouse;
  await master.locator('#board').focus();
  await mouse.move(board.x+board.width*.54,board.y+board.height*.7);await mouse.wheel(0,320);
  await until(master,s=>s.direccion.camara.aumento<1);
  const c=(await read(master)).bancoDados.estuche;
  if(c.y+c.alto>board.height-15){
    await mouse.move(board.x+board.width*.6,board.y+board.height*.6);await mouse.down({button:'middle'});
    await mouse.move(board.x+board.width*.6,board.y+board.height*.3,{steps:10});await mouse.up({button:'middle'});
  }
  const point=p=>({x:board.x+p.x,y:board.y+p.y});
  const move=async p=>{const at=point(p);await mouse.move(at.x,at.y,{steps:10});};
  async function drawer(id){
    const c=(await read(master)).bancoDados.estuche,tab=point(c.cajones.find(f=>f.id===id).screen);
    await mouse.click(tab.x,tab.y);
    const s=await until(master,s=>s.bancoDados.familia===id&&!s.bancoDados.estuche.cambiando);
    const slots=s.bancoDados.estuche.muestras;
    assert.deepEqual(slots.map(d=>d.id),[4,6,8,10,12,20].map(n=>id+'/d'+n));
    return slots;
  }
  for(const id of ['accion','arma','mesa'])await drawer(id);
  const slots=await drawer('critico'),twenty=slots[5];
  async function checkDescent(page){
    await page.waitForFunction(()=>window.chuteSteps?.some(p=>p.height<-.25)&&
      !JSON.parse(render_game_to_text()).bancoDados.consumiendo);
    const steps=await page.evaluate(()=>window.chuteSteps);
    assert.ok(steps.some(p=>p.height>.08),'El dado empieza por encima de la boca.');
    assert.ok(steps.filter(p=>p.height<=0).every(p=>p.u>=0&&p.u<=1&&p.v>=0&&p.v<=1),
      'Al cruzar el borde el dado debe seguir dentro del hueco de Descarte.');
  }
  await move(twenty.screen);await mouse.down();assert.equal((await read(master)).hand.kind,'bank');
  await move((await read(master)).bancoDados.estuche.descarte);await master.waitForTimeout(180);await mouse.up();
  await checkDescent(master);
  // El puntero llega antes que el dado en la mano al lanzarlo desde el tablero.
  await master.evaluate(()=>{window.chuteSteps=[];});
  await move(twenty.screen);await mouse.down();assert.equal((await read(master)).hand.kind,'bank');
  await move((await read(master)).cells.find(p=>p.x===0&&p.y===0).screen);await master.waitForTimeout(200);
  const bin=point((await read(master)).bancoDados.estuche.descarte);
  await mouse.move(bin.x,bin.y);await mouse.up();
  await checkDescent(master);
  await master.evaluate(()=>{window.chuteSteps=[];});
  await move(twenty.screen);await mouse.down();
  assert.equal((await read(master)).hand.kind,'bank');
  const felt=await master.locator('#action-dice-seats').boundingBox();
  await mouse.move(felt.x+felt.width*.62,felt.y+felt.height*.68,{steps:18});await mouse.up();
  const loan=await until(player,s=>s.room.dice.some(d=>d.bankKey==='critico/d20'));
  assert.equal(loan.room.dice.find(d=>d.bankKey==='critico/d20').finish,'critical');
  await move(twenty.screen);await mouse.down();
  assert.equal((await read(master)).hand.kind,'bank','El mismo grado continúa disponible.');
  const rest=(await read(master)).bancoDados.estuche.reposo;
  await move(rest);await master.waitForTimeout(120);await mouse.up();
  const parked=await until(master,s=>s.room.dice.filter(d=>d.bankKey==='critico/d20').length===2);
  assert.equal(parked.room.dice[4].spent,false);
  await until(player,s=>s.room.dice.length===5);
  await drawer('accion');
  const settled=await until(master,s=>s.reserve.some(d=>d.index===3&&d.atRest));
  await move(settled.reserve.find(d=>d.index===3).screen);await mouse.down();
  const sinking=player.waitForFunction(()=>JSON.parse(render_game_to_text()).bancoDados.consumiendo>0);
  await move(settled.bancoDados.estuche.descarte);await mouse.up();
  await sinking;
  await Promise.all([checkDescent(master),checkDescent(player)]);
  await until(player,s=>s.room.dice.length===4);
  assert.equal((await drawer('critico'))[5].id,'critico/d20');

  // El d6 del hacha conserva su encaje de origen al aparcarlo y volverlo a coger.
  const before=await read(master),axe=before.piezasDirigidas.encajes['axe/0'];
  await move(axe);await mouse.down();assert.equal((await read(master)).hand.kind,'gear');
  await move(rest);await master.waitForTimeout(140);await mouse.up();
  await until(master,s=>s.piezasDirigidas.dados.some(d=>d.encaje==='axe/0'&&d.en==='mesa'));
  await until(player,s=>s.piezasDirigidas.dados.some(d=>d.encaje==='axe/0'&&d.en==='mesa'));
  await master.waitForTimeout(450);
  const external=(await read(master)).piezasDirigidas.dados.find(d=>d.encaje==='axe/0');
  await move(external.screen);await mouse.down();
  assert.equal((await read(master)).hand.kind,'gear','El dado de equipo queda por encima del paño.');
  await move(axe);await mouse.up();
  await until(master,s=>s.piezasDirigidas.dados.some(d=>d.encaje==='axe/0'&&d.en==='axe/0'));
  await drawer('accion');await master.locator('#board').focus();await master.keyboard.press('0');
}
async function checkHandful(master,player,contact){
  // Un toque breve puede acabar antes de que el navegador capture el dedo.
  // El segundo toque sobre la misma muestra debe producir otro cuerpo.
  const board=await player.locator('#board').boundingBox();
  await player.mouse.move(board.x+board.width*.54,board.y+board.height*.7);await player.mouse.wheel(0,320);
  const overview=await until(player,s=>s.direccion.camara.aumento<1);
  const tap=p=>player.touchscreen.tap(board.x+p.x,board.y+p.y);
  const specimens=overview.bancoDados.estuche.muestras;
  for(const [i,n] of [[1,1],[1,2],[0,3]]){
    await tap(specimens[i].screen);
    assert.equal((await read(player)).hand.pose.length,n);
  }
  const prior=(await read(master)).room.dice.length;
  await tap(overview.cells.find(c=>c.x===1&&c.y===1).screen);
  const placed=await until(master,s=>s.room.dice.length===prior+3);
  assert.deepEqual(placed.room.dice.slice(-3).map(d=>[d.s,d.value]),[[6,5],[6,5],[4,4]]);
  const ids=placed.piezasDirigidas.mano.slice(-3).map(d=>d.rollId);
  // El ratón atraviesa el espacio entre clics, a diferencia de un tap táctil.
  const masterBoard=await master.locator('#board').boundingBox();
  await master.locator('#board').focus();
  const loose=await until(master,s=>!s.hand.settling&&ids.every(id=>s.piezasDirigidas.dados.some(d=>d.id===id)));
  for(const [i,id] of ids.entries()){
    const target=loose.piezasDirigidas.dados.find(d=>d.id===id).screen;
    await master.mouse.move(masterBoard.x+target.x,masterBoard.y+target.y,{steps:18});
    await master.evaluate(()=>advanceTime(360));
    const at=(await read(master)).piezasDirigidas.dados.find(d=>d.id===id).screen;
    assert.ok(Math.hypot(at.x-target.x,at.y-target.y)<1.5,'El dado bajo el cursor debe seguir en su sitio hasta el clic.');
    await master.mouse.down();await master.mouse.up();
    assert.equal((await read(master)).hand.pose.length,i+1);
  }
  await master.keyboard.press('Escape');
  await until(master,s=>s.hand.pose.length===0);
  for(const index of [prior,prior+1,prior+2]){
    const settled=await until(player,s=>s.stockOnBoard.some(d=>d.index===index)&&!s.hand.settling);
    await tap(settled.stockOnBoard.find(d=>d.index===index).screen);
  }
  assert.equal((await read(player)).hand.pose.length,3);
  const remoteFlight=master.waitForResponse(async response=>{
    if(!response.url().endsWith('/gestos'))return false;
    const data=await response.json().catch(()=>({}));
    return data.motions?.some(m=>m.cast&&ids.every(id=>m.poses.some(p=>p.id===id)));
  });
  const cell=(x,y)=>overview.cells.find(c=>c.x===x&&c.y===y).screen;
  const saved=player.waitForResponse(r=>r.request().method()==='POST'&&r.request().postDataJSON()?.op==='handful');
  await touchDrag(player,contact,cell(2,0),cell(4,1));
  await remoteFlight;
  const response=await saved;assert.equal(response.status(),200);
  const results=(await response.json()).table.rolls.filter(r=>ids.includes(r.id));
  assert.equal(new Set(results.map(r=>r.castKey)).size,1);
  assert.equal(results.length,3);
  await until(master,s=>results.every(r=>s.piezasDirigidas.dados.some(d=>d.id===r.id&&d.valor===r.value)));
  assert.equal((await read(master)).room.dice.length,prior+3);
}
test('Dos puestos comparten los dados, el golpe automático contra un trol y las monedas de la bolsa',{timeout:90000},async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'patio-dados-'));
  const server=spawn(process.env.PYTHON||'python',[path.join(__dirname,'../fuente/servidor_direccion.py'),'--puerto','0','--bind','127.0.0.1','--archivo',path.join(dir,'test.sqlite3')],{windowsHide:true});
  let browser;
  try{
    const root=await new Promise((resolve,reject)=>{
      let message='';
      server.on('error',reject);
      server.once('exit',code=>reject(new Error('El servidor salió con '+code)));
      server.stdout.on('data',chunk=>{
        message+=chunk;
        const match=message.match(/http:\/\/127\.0\.0\.1:\d+/);
        if(match)resolve(match[0]);
      });
    });
    browser=await chromium.launch();
    const master=await browser.newPage({viewport:{width:1140,height:826}});
    const player=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
    const errors=[];
    for(const page of [master,player])page.on('pageerror',e=>errors.push(e.message));
    // Mide también los pasos entre fotogramas, antes de que se guarde la posición final.
    async function instrument(route){
      const response=await route.fetch(),source=await response.text();
      const draw='paintPocketDie(g,item,pose,bed);';assert.ok(source.includes(draw));
      const chute='const v=discards[i];v.t+=dt;';assert.ok(source.includes(chute));
      const html=source.replace(draw,draw+'window.sampleImpact?.(item);').replace(chute,chute+`
        const rim=chestRim+lift,p=v.body.position,at=project(p.x,p.y,rim),bay=compartments().discard;
        (window.chuteSteps??=[]).push({height:p.z-rim,u:(at.x-bay.x)/bay.w,v:(at.y-bay.y)/bay.h});`);
      const hook='window.render_game_to_text=summary;';
      assert.ok(html.includes(hook));
      function observeFlick(index){
        const die=visibleStock().find(d=>d.index===index),b=die.body,start=b.position.clone();
        const stats={riding:die.cardRide?.piece.key,rise:0,travel:0};
        const sample=()=>{
          stats.rise=Math.max(stats.rise,b.position.z-start.z);
          stats.travel=Math.max(stats.travel,Math.hypot(b.position.x-start.x,b.position.y-start.y));
        };
        commonWorld.addEventListener('postStep',sample);
        window.finishFlick=()=>{commonWorld.removeEventListener('postStep',sample);return stats;};
      }
      function felt(index){
        const d=reserveCloth.state(index),t=trayLayout();
        if(d.x==null)return null;
        return {...d,x:d.x*view.tile/t.w,y:d.y*view.tile*view.q/t.h};
      }
      await route.fulfill({response,body:html.replace(hook,()=>hook+'window.observeFlick='+observeFlick.toString()+';window.felt='+felt.toString()+';window.feltMoving=movimientoReserva.enCurso;')});
    }
    await master.route('**/Master.html',instrument);
    await player.route('**/Jugador.html',instrument);
    await master.goto(root+'/Master.html');
    await master.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion.actores?.some(a=>a.id==='bran'));
    const room=await master.evaluate(()=>Object.fromEntries(new URLSearchParams(location.hash.slice(1))));
    const api=root+'/api/salas/'+room.s,headers={Authorization:'Bearer '+room.k};
    const getState=async()=>(await master.request.get(api,{headers})).json();
    const send=async(op,fields)=>{
      const {rev}=await getState();
      const response=await master.request.post(api,{headers,data:{...fields,op,rev,event:require('node:crypto').randomUUID()}});
      assert.equal(response.status(),200,await response.text());
      return (await response.json()).table;
    };
    const initial=await getState();
    const catalog=(await (await master.request.get(api+'/bestiario',{headers})).json()).enemies;
    const troll=catalog.find(a=>a.name.toLowerCase()==='trol');
    assert.ok(troll,'El bestiario suministra un trol para esta prueba.');
    if(!initial.table.scene.published)await send('publish',{published:true});
    const trainingEnemy=initial.table.actors.find(a=>a.kind==='enemy');
    await send('remove',{actor:trainingEnemy.id});
    const encounter=await send('spawn',{source:troll.id,x:2,y:2,size:1});
    const enemy=encounter.actors.find(a=>a.source?.id===troll.id);
    assert.ok(enemy);
    await player.goto(root+'/Jugador.html#'+new URLSearchParams({s:room.s,k:initial.invitation}));
    await player.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion.publicada);
    for(const page of [master,player]){
      const {piezasDirigidas:{encajes}}=await until(page,s=>s.piezasDirigidas.encajes['greatsword/1']);
      const upper=encajes['greatsword/0'],lower=encajes['greatsword/1'];
      assert.ok(Math.abs(upper.x-lower.x)<1&&lower.y>upper.y,'Los dos d8 del mandoble ocupan el carril de paño en vertical.');
    }
    // Una pieza del estuche puede entrar en Gastados antes de lanzar la mano de clase.
    const loan=await send('lend',{actor:'bran',specimen:'accion/d6',value:5,target:'spent',x:.48});
    const loanId=loan.pool[3].rollId;
    const inTray=await until(master,u=>u.gastados.some(d=>d.id===loanId&&d.atRest));
    const take=inTray.gastados.find(d=>d.id===loanId).screen,loanLanding=inTray.cells.find(c=>c.x===0&&c.y===0).screen;
    const viewport=await master.locator('#board').boundingBox();
    await master.mouse.move(viewport.x+take.x,viewport.y+take.y);await master.mouse.down();
    await master.mouse.move(viewport.x+loanLanding.x,viewport.y+loanLanding.y,{steps:14});
    await master.waitForTimeout(200);await master.mouse.up();
    const released=await until(player,u=>u.stockOnBoard.some(d=>d.index===3));
    assert.equal(released.piezasDirigidas.mano[3].rollId,loanId);
    assert.equal(released.room.dice[3].value,5);
    assert.ok(released.room.dice.slice(0,3).every(d=>!d.value));
    const contact=await player.context().newCDPSession(player);
    const axe=await player.locator('[data-gear="axe"]').first().boundingBox();
    const playerBoard=await player.locator('#board').boundingBox();
    const onCard={x:axe.x+axe.width*.48-playerBoard.x,y:axe.y+axe.height*.35-playerBoard.y};
    await touchDrag(player,contact,released.stockOnBoard.find(d=>d.index===3).screen,onCard);
    const card=await master.locator('[data-gear="axe"]').first().boundingBox();
    await until(master,u=>{
      const p=u.stockOnBoard.find(d=>d.index===3)?.screen;
      return p&&p.x+viewport.x>card.x&&p.x+viewport.x<card.x+card.width&&p.y+viewport.y>card.y&&p.y+viewport.y<card.y+card.height;
    });
    const marker=(await getState()).table.rolls.find(d=>d.id===loanId);
    assert.equal(marker.pose.sheet.key,'axe');
    assert.equal(marker.value,5);
    // Pasa el hacha de la funda a la mano con el préstamo aún apoyado en ella.
    await send('loadout',{actor:'bran',loadout:1});
    const axeSelector='[data-gear="axe"]';
    await master.waitForSelector('#spare-mould '+axeSelector);
    const sheath=await master.locator(axeSelector).boundingBox();
    const hands=await master.locator('#active-mould').boundingBox();
    const start={x:sheath.x+sheath.width*.24,y:sheath.y+sheath.height*.82};
    const goal={x:hands.x+hands.width*.12,y:hands.y+hands.height*.82};
    await master.mouse.move(start.x,start.y);await master.mouse.down();
    for(let step=1;step<=18;step++){
      const t=step/18,f=t*t*(3-2*t);
      await master.mouse.move(start.x+(goal.x-start.x)*f,start.y+(goal.y-start.y)*f);
      await master.waitForTimeout(8);
    }
    const laden=(await read(master)).stockOnBoard.find(d=>d.index===3).screen;
    assert.ok(Math.abs(viewport.x+laden.x-goal.x)<sheath.width*.6,'El dado viaja encima del hacha mientras la mano la sostiene.');
    await master.mouse.up();
    await player.waitForSelector('#active-mould '+axeSelector);
    const equipped=await player.locator(axeSelector).boundingBox();
    await until(player,s=>{
      const p=s.stockOnBoard.find(d=>d.index===3)?.screen;
      return p&&Math.abs(playerBoard.x+p.x-equipped.x-equipped.width/2)<equipped.width*.48;
    });
    const inHand=await master.locator(axeSelector).boundingBox();
    const grip={x:inHand.x+inHand.width*.24,y:inHand.y+inHand.height*.82};
    await master.mouse.move(grip.x,grip.y);await master.mouse.down();
    await master.mouse.move(grip.x+6,grip.y,{steps:3});await master.waitForTimeout(260);
    await master.evaluate(()=>window.observeFlick(3));
    await master.mouse.move(grip.x+2.7*inHand.width,grip.y-.3*inHand.height,{steps:2});
    await master.waitForTimeout(260);await master.mouse.up();
    let fallen;
    for(let i=0;i<70;i++){
      fallen=(await getState()).table.rolls.find(d=>d.id===loanId);
      if(fallen?.pose&&fallen.pose.sheet?.key!=='axe')break;
      await master.waitForTimeout(80);
    }
    const flick=await master.evaluate(()=>window.finishFlick());
    assert.equal(flick.riding,'axe','El dado empieza apoyado en la carta levantada.');
    assert.ok(flick.rise<.10,'Al retirarle el apoyo el dado salió hacia arriba '+flick.rise+' casillas.');
    assert.ok(flick.travel<.8,'El canto arrastró el dado '+flick.travel+' casillas.');
    assert.equal(fallen.value,5);
    assert.notEqual(fallen.pose.sheet?.key,'axe','La sacudida suelta el dado y guarda su nuevo apoyo.');
    await send('loadout',{actor:'bran',loadout:0});
    await send('recall',{actor:'bran',roll:loanId});
    await until(player,u=>u.room.dice.length===3);
    // Retener la confirmación permite comprobar que la pieza sobre el paño sigue ahí desde el primer fotograma.
    let confirmDrop;
    const hold=new Promise(resolve=>{confirmDrop=resolve;});
    const pendingAssign=route=>route.request().method()==='POST'&&route.request().postDataJSON()?.op==='assign'
      ?hold.then(()=>route.continue()):route.continue();
    await master.route(api,pendingAssign);
    const fresh=(await read(master)).bandeja[1],cloth=await master.locator('#action-dice-seats').boundingBox();
    const freshDrop={x:cloth.x+cloth.width*.55,y:cloth.y+cloth.height*.77};
    await master.mouse.move(viewport.x+fresh.x,viewport.y+fresh.y);await master.mouse.down();
    await master.mouse.move(freshDrop.x,freshDrop.y,{steps:10});await master.waitForTimeout(140);
    assert.equal((await read(master)).hand.kind,'fresh');
    await master.evaluate(()=>{
      window.freshFrames=[];
      addEventListener('pointerup',()=>requestAnimationFrame(function sample(){
        if(!JSON.parse(render_game_to_text()).hand.kind)window.freshFrames.push(window.felt(1));
        if(window.freshFrames.length<24)requestAnimationFrame(sample);
      }),{once:true});
    });
    try{
      await master.mouse.up();
      await master.waitForFunction(()=>window.freshFrames.length>=24);
      const frames=await master.evaluate(()=>window.freshFrames);
      assert.ok(frames.every(p=>p&&p.y>.54),'El d6 permanece en el lugar de la suelta mientras espera la confirmación.');
      assert.ok(frames.some(p=>!p.atRest),'Cae como cuerpo físico antes de confirmar la colocación.');
    }finally{confirmDrop();await master.unroute(api,pendingAssign);}
    const freshRemote=await until(player,u=>u.room.dice[1].feltRest?.space==='cloth');
    assert.equal(freshRemote.room.dice[1].value,0);
    assert.deepEqual(freshRemote.reserve,[]);
    const checkRest=async(page,i,rest)=>{
      const p=await page.evaluate(i=>window.felt(i),i);
      assert.ok(p?.atRest&&Math.hypot(p.x-rest.x,p.y-rest.y)<.001,'El cuerpo visible ocupa el lugar guardado en el paño.');
    };
    await checkRest(master,1,freshRemote.room.dice[1].feltRest);
    await checkRest(player,1,freshRemote.room.dice[1].feltRest);
    let s=await read(player);
    const floor=(x,y)=>s.cells.find(c=>c.x===x&&c.y===y).screen;
    for(const [n,i] of [1,0,2].entries()){
      await touchDrag(player,contact,s.bandeja[i],floor(2,1));
      s=await until(player,u=>u.room.dice[i].value>0&&!u.hand.flight);
      assert.equal(s.room.dice.filter(d=>d.value>0).length,n+1);
    }
    const other=await until(master,u=>u.room.dice.every(d=>d.value>0));
    assert.deepEqual(s.room.dice,other.room.dice);
    for(const state of [s,other])for(const d of state.piezasDirigidas.dados)assert.equal(d.valor,d.caraSuperior);
    const hand=await until(master,u=>!u.hand.flight&&u.stockOnBoard.some(d=>d.index===2));
    const four=hand.stockOnBoard.find(d=>d.index===2);
    const board=await master.locator('#board').boundingBox();
    const row=await master.locator('#action-dice-seats').boundingBox();
    await master.mouse.move(board.x+four.screen.x,board.y+four.screen.y);
    await master.mouse.down();
    await master.mouse.move(board.x+hand.bandeja[1].x,row.y-8,{steps:14});
    await master.mouse.up();
    const parked=await until(master,u=>u.reserve.some(d=>d.index===2&&Math.abs(d.screen.x-hand.bandeja[1].x)<4));
    const seated=parked.reserve.find(d=>d.index===2);
    assert.ok(Math.abs(seated.screen.x-hand.bandeja[1].x)<4,'El d4 conserva el punto donde se soltó en el paño.');
    assert.equal(seated.value,four.value);
    const first=await until(player,u=>u.reserve.some(d=>d.index===2&&d.atRest)&&u.room.dice[2].feltRest);
    const resting=first.reserve.find(d=>d.index===2);
    // El espectador debe dibujar la caída y la reacción antes de que la sala pueda guardar el reposo.
    async function liveImpact(sender,viewer,upper,lower,drop){
      await viewer.waitForFunction(()=>!window.feltMoving());
      let release;
      const hold=new Promise(resolve=>{release=resolve;});
      const delayRest=route=>route.request().method()==='POST'&&route.request().postDataJSON().op==='feltrest'
        ?hold.then(()=>route.continue()):route.continue();
      await sender.route(api,delayRest);
      try{
        await viewer.evaluate(()=>{
          window.motionFrames={};window.sampleImpact=item=>{
            if(!item.remote)return;
            const p=item.body.position;(window.motionFrames[item.sides]??=[]).push([p.x,p.y,p.z]);
          };
        });
        await drop();
        await viewer.waitForFunction(([upper,lower])=>{
          const a=window.motionFrames[upper]||[],b=window.motionFrames[lower]||[];
          return a.length>2&&b.length>2&&Math.max(...a.map(p=>p[2]))-Math.min(...a.map(p=>p[2]))>.09&&
            b.some(p=>Math.hypot(p[0]-b[0][0],p[1]-b[0][1])>.004)&&new Set(a.map(p=>p[2])).size>=3;
        },[upper,lower],{timeout:3000});
      }finally{release();await sender.unroute(api,delayRest);await viewer.evaluate(()=>delete window.sampleImpact);}
    }
    await liveImpact(player,master,6,4,()=>touchDrag(player,contact,s.stockOnBoard.find(d=>d.index===1).screen,resting.screen));
    const collision=await until(player,u=>u.reserve.length===2&&u.reserve.every(d=>d.atRest&&u.room.dice[d.index].feltRest));
    const [a,b]=collision.reserve;
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>(a.size+b.size)*.5,'Los poliedros ocupan volúmenes distintos.');
    for(const die of collision.reserve)assert.equal(die.face,die.value);
    const movedFour=collision.reserve.find(d=>d.index===2);
    assert.ok(Math.hypot(movedFour.x-resting.x,movedFour.y-resting.y)>.005,'El impacto desplaza el d4 que estaba en el paño.');
    const rests=collision.room.dice.map(d=>d.feltRest);
    const spectator=await until(master,u=>[1,2].every(i=>JSON.stringify(u.room.dice[i].feltRest)===JSON.stringify(rests[i])));
    assert.equal(spectator.reserve.length,2);
    function samePair(source,remote){
      const separation=s=>{const [six,four]=[1,2].map(i=>s.reserve.find(d=>d.index===i));return {x:six.x-four.x,y:six.y-four.y};};
      const a=separation(source),b=separation(remote);
      const reach=source.reserve.reduce((sum,d)=>sum+d.size,0);
      for(const axis of ['x','y']){
        const local=a[axis],other=b[axis];
        if(Math.abs(local)<=reach)assert.ok(Math.abs(local-other)<.015,'Las piezas contiguas conservan su separación.');
        else assert.ok(Math.sign(local)===Math.sign(other)&&Math.abs(other)>=reach-.015,'El espacio libre cambia de escala y cada dado conserva su lado.');
      }
      for(const d of remote.reserve)assert.equal(d.face,d.value);
    }
    for(const i of [1,2])await checkRest(player,i,rests[i]);
    samePair(collision,spectator);
    const [sixAt,fourAt]=[1,2].map(i=>spectator.reserve.find(d=>d.index===i).screen);
    await liveImpact(master,player,4,6,async()=>{
      await master.mouse.move(board.x+fourAt.x,board.y+fourAt.y);await master.mouse.down();
      await master.mouse.move(board.x+sixAt.x,board.y+sixAt.y,{steps:10});await master.waitForTimeout(140);await master.mouse.up();
    });
    const swapped=await until(master,u=>u.reserve.every(d=>d.atRest)&&u.room.dice[2].feltRest&&
      JSON.stringify(u.room.dice[2].feltRest)!==JSON.stringify(rests[2]));
    const movedSix=swapped.reserve.find(d=>d.index===1),beforeSix=spectator.reserve.find(d=>d.index===1);
    assert.ok(Math.hypot(movedSix.x-beforeSix.x,movedSix.y-beforeSix.y)>.005,'El d4 también desplaza al d6 al caer.');
    await player.reload();
    await player.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion.publicada);
    const rejoined=await until(player,u=>u.reserve.length===2&&u.reserve.every(d=>d.atRest));
    for(const i of [1,2])assert.deepEqual(rejoined.room.dice[i].feltRest,swapped.room.dice[i].feltRest);
    samePair(swapped,rejoined);
    const [left,right]=rejoined.reserve;
    assert.ok(Math.hypot(left.x-right.x,left.y-right.y,left.z-right.z)>(left.size+right.size)*.5,'La reserva del móvil también separa ambos cuerpos.');
    s=await read(player);
    await touchDrag(player,contact,s.stockOnBoard.find(d=>d.index===0).screen,floor(2,2));
    await until(master,u=>u.piezasDirigidas.mano[0].target===enemy.id);
    s=await read(player);
    const blows=[master,player].map(page=>page.waitForFunction(
      id=>JSON.parse(render_game_to_text()).direccion.golpe?.to===id,enemy.id));
    await touchDrag(player,contact,s.piezasDirigidas.encajes['axe/0'],floor(3,2));
    s=await until(player,u=>u.piezasDirigidas.dados.some(d=>d.encaje==='axe/0'));
    const result=s.piezasDirigidas.dados.find(d=>d.encaje==='axe/0');
    const remote=await until(master,u=>u.piezasDirigidas.dados.some(d=>d.id===result.id));
    assert.equal(remote.piezasDirigidas.dados.find(d=>d.id===result.id).caraSuperior,result.valor);
    assert.equal(remote.piezasDirigidas.equipo.axe,'h00');
    await Promise.all(blows);
    const practice=(await getState()).table;
    assert.equal(practice.attack,null,'La tirada de hacha cierra el golpe también sin abrir la iniciativa.');
    assert.equal(practice.log.at(-1).impact.to,enemy.id);
    const paid=await until(master,u=>u.gastados.some(d=>d.index===0));
    assert.equal(paid.gastados.find(d=>d.index===0).value,other.room.dice[0].value);
    await touchDrag(player,contact,result.screen,s.piezasDirigidas.encajes['axe/0']);
    await until(master,u=>u.piezasDirigidas.dados.some(d=>d.id===result.id&&d.en==='axe/0'&&d.valor===result.valor));
    if(await master.locator('#md-spine').getAttribute('aria-expanded')!=='true')await master.locator('#md-spine').click();
    await master.locator('#md-tab-escena').click();
    await master.locator('#md-gold').click();
    const tablero=await master.locator('#board').boundingBox(),casilla=(await read(master)).cells.find(c=>c.x===0&&c.y===0).screen;
    await master.mouse.click(tablero.x+casilla.x,tablero.y+casilla.y);
    s=await until(player,u=>u.loot.ground.some(c=>c.id));
    const coin=s.loot.ground[0],canvas=await player.locator('#board').boundingBox();
    await contact.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:canvas.x+coin.screen.x,y:canvas.y+coin.screen.y}]});
    await until(player,u=>u.loot.held==='oro'&&u.loot.bagOpen);
    await player.waitForTimeout(400);
    const pouch=await player.locator('#purse').boundingBox();
    await contact.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pouch.x+pouch.width/2,y:pouch.y+pouch.height/2}]});
    await player.waitForTimeout(150);
    await contact.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await until(master,u=>u.loot.gold===1&&u.loot.ground.length===0);
    await until(player,u=>u.loot.gold===1&&!u.loot.bagOpen);
    await player.locator('#bag-toggle').click();await player.waitForTimeout(470);
    const purse=await player.locator('#purse').boundingBox(),drop=floor(1,1);
    await touchDrag(player,contact,{x:purse.x+purse.width/2-canvas.x,y:purse.y+purse.height/2-canvas.y},drop);
    await until(master,u=>u.loot.gold===0&&u.loot.ground.length===1);
    await until(player,u=>u.loot.gold===0&&u.loot.ground.length===1);
    assert.equal(await master.locator('#bag-toggle').isVisible(),false);
    await master.locator('.ground-coin').press('Enter');
    await until(master,u=>u.loot.gold===1&&!u.loot.ground.length);
    await master.locator('#mat-lip').press('Enter');
    await until(master,u=>u.mesa.mesaCompartida.cajon>.99);
    const wallet=await master.locator('.inventory-well #purse').boundingBox();
    const landing=(await read(master)).cells.find(c=>c.x===1&&c.y===1).screen;
    await master.mouse.move(wallet.x+wallet.width/2,wallet.y+wallet.height/2);
    await master.mouse.down();
    await master.mouse.move(board.x+landing.x,board.y+landing.y,{steps:12});
    await master.mouse.up();
    await until(player,u=>u.loot.gold===0&&u.loot.ground.length===1);
    const withdrawnCoin=(await until(master,u=>u.loot.ground.length===1&&u.loot.ground[0].speed<.1)).loot.ground[0].screen;
    await master.mouse.move(board.x+withdrawnCoin.x,board.y+withdrawnCoin.y);
    await master.mouse.down();
    await master.mouse.move(wallet.x+wallet.width/2,wallet.y+wallet.height/2,{steps:12});
    await master.mouse.up();
    await until(player,u=>u.loot.gold===1&&!u.loot.ground.length);
    await master.locator('#mat-lip').press('Enter');
    await send('edit',{...enemy,actor:enemy.id,maxHp:1,cd:1});
    let fight=await send('rog.open');
    while(fight.active!=='bran')fight=await send('pass',{actor:fight.active});
    await send('assign',{actor:'bran',index:2,target:enemy.id});
    fight=await send('attack',{actor:'bran',gear:'axe',target:enemy.id,faces:[6],sockets:['axe/0']});
    assert.equal(fight.attack.autoGuard,true);
    const defeated=await until(master,u=>u.fracture);
    await until(player,u=>u.fracture);
    fight=(await getState()).table;
    assert.equal(fight.attack,null);
    assert.equal(fight.actors.find(a=>a.id===enemy.id).hp,0);
    const guard=fight.rolls.find(r=>r.label==='Defensa'&&r.actor===enemy.id);
    assert.ok(guard?.pose,'El d4 automático se lanza sobre el tablero.');
    assert.equal(guard.sides,4);
    assert.equal(defeated.piezasDirigidas.dados.find(d=>d.id===guard.id).caraSuperior,guard.value);
    // La suelta del d20 puede apartar los atributos. Prueba el mueble en su propia sala.
    const chestRoom=await (await master.request.post(root+'/api/salas',{data:{}})).json();
    const chestApi=root+'/api/salas/'+chestRoom.id,chestAuth={Authorization:'Bearer '+chestRoom.key};
    const chestState=await (await master.request.get(chestApi,{headers:chestAuth})).json();
    if(!chestState.table.scene.published){
      const response=await master.request.post(chestApi,{headers:chestAuth,data:{op:'publish',published:true,rev:chestState.rev,event:require('node:crypto').randomUUID()}});
      assert.equal(response.status(),200);
    }
    await Promise.all([master.goto('about:blank'),player.goto('about:blank')]);
    await master.goto(root+'/Master.html#'+new URLSearchParams({s:chestRoom.id,k:chestRoom.key}));
    await player.goto(root+'/Jugador.html#'+new URLSearchParams({s:chestRoom.id,k:chestState.invitation}));
    for(const page of [master,player])await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(render_game_to_text()).direccion.publicada);
    await checkMasterChest(master,player);
    await checkHandful(master,player,contact);
    assert.deepEqual(errors,[]);
  }finally{
    if(browser)await browser.close();
    if(server.exitCode===null){const ended=once(server,'exit');server.kill();await ended;}
    await rm(dir,{recursive:true,force:true});
  }
});
