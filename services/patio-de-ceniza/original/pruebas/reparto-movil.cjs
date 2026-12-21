// Dos teléfonos independientes contra una sala desechable. El Mandoble y el Crítico se lanzan con Cannon.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const os=require('node:os');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.argv[2];
const mouse=process.argv.includes('--raton');
if(!base)throw Error('Indica la dirección de un servidor desechable con la mesa recién empaquetada.');

const read=p=>p.evaluate(()=>JSON.parse(render_game_to_text()));
const sweep=s=>s.direccion.folio.barrido;
async function until(p,fn,what){
  let s;
  for(let n=0;n<70;n++){
    s=await read(p);if(fn(s))return s;
    if(s.hand.flight)await p.evaluate(()=>advanceTime(350));
    await p.waitForTimeout(95);
  }
  throw Error(what+' '+JSON.stringify({b:sweep(s),flight:!!s.hand.flight,mano:s.hand.kind}));
}
async function drag(p,cdp,a,b){
  const r=await p.locator('#board').boundingBox();
  const at=(v,w)=>({x:r.x+v.x*(1-w)+b.x*w,y:r.y+v.y*(1-w)+b.y*w});
  if(mouse){
    const from=at(a,0),to=at(a,1);
    await p.mouse.move(from.x,from.y);await p.mouse.down();
    await p.mouse.move(to.x,to.y,{steps:12});await p.mouse.up();return;
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[at(a,0)]});
  for(let i=1;i<=10;i++){
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[at(a,i/10)]});
    await p.waitForTimeout(19);
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
(async()=>{
  const browser=await chromium.launch(),errors=[];
  try{
    const phone=()=>browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
    const director=await phone(),bran=mouse?await browser.newPage({viewport:{width:1280,height:840}}):await phone();
    for(const p of [director,bran]){p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);}
    await director.goto(base+'/Master.html');
    await director.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion.actores?.length);
    const auth=await director.evaluate(()=>Object.fromEntries(new URLSearchParams(location.hash.slice(1))));
    const api=base+'/api/salas/'+auth.s,opts={headers:{Authorization:'Bearer '+auth.k}};
    const state=async()=>(await director.request.get(api,opts)).json();
    async function cmd(op,data={}){
      const r=await director.request.post(api,{...opts,data:{...data,op,event:randomUUID(),rev:(await state()).rev}});
      assert.equal(r.status(),200,await r.text());return (await r.json()).table;
    }
    let t=(await state()).table;
    if(!t.scene.published)await cmd('publish',{published:true});
    const first={...t.actors.find(a=>a.kind==='enemy'),x:1,y:1};
    await cmd('move',{actor:first.id,x:1,y:1,relocate:true});
    t=await cmd('spawn',{source:first.source.id,x:2,y:2,size:1});
    const second=t.actors.find(a=>a.kind==='enemy'&&a.id!==first.id);
    for(const a of [first,second]){
      await cmd('edit',{...a,actor:a.id,maxHp:40});
      await cmd('health',{actor:a.id,delta:40});
    }
    await cmd('loadout',{actor:'bran',loadout:1});
    await cmd('rog.open');
    await cmd('pool',{actor:'bran',faces:[6,3,2]});
    while((await state()).table.active!=='bran')await cmd('pass',{actor:(await state()).table.active});
    await cmd('assign',{actor:'bran',index:0,target:first.id});
    await cmd('assign',{actor:'bran',index:1,target:second.id});
    await bran.goto(base+'/Jugador.html#'+new URLSearchParams({s:auth.s,k:(await state()).invitation}));
    await bran.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion.publicada);
    const touch=await bran.context().newCDPSession(bran);
    let s=await until(bran,x=>x.piezasDirigidas.encajes['greatsword/0'],'No apareció el arma.');
    const tile=(s,x,y)=>s.cells.find(c=>c.x===x&&c.y===y).screen;
    const die=(s,id)=>s.piezasDirigidas.dados.find(d=>d.id===id);
    const target=(s,a)=>tile(s,a.x,a.y);
    await drag(bran,touch,s.piezasDirigidas.encajes['greatsword/0'],target(s,first));
    s=await until(bran,x=>!!sweep(x),'El gesto desde la tablilla no declaró Barrido.');
    assert.equal(sweep(s).dice.filter(d=>d.source==='arma').length,2);
    assert.equal(await bran.locator('#rail-dice > *').count(),0,'Los DA que siguen en el mapa no pueden aparecer dos veces.');
    const assertionRolls=await until(director,x=>!!sweep(x),'El otro teléfono perdió la tirada.');
    assert.deepEqual(sweep(s).dice,sweep(assertionRolls).dice);
    const origins=sweep(s).dice.filter(d=>d.source==='arma');
    for(const d of origins)assert.equal(die(assertionRolls,d.id).caraSuperior,d.value);
    async function awaitExtraRolls(){
      s=await until(bran,x=>sweep(x)?.phase==='reparto','Los dados adicionales no se lanzaron automáticamente.');
    }
    await awaitExtraRolls();
    // Si la tirada natural carece de máximo, un segundo asalto ensaya la rama estadísticamente rara
    // sin introducir caras predeterminadas en el programa del juego.
    if(!sweep(s).dice.some(d=>d.source==='critico')){
      await cmd('cancel',{actor:'bran'});
      for(const a of (await state()).table.actors)await cmd('pass',{actor:(await state()).table.active});
      await cmd('pool',{actor:'bran',faces:[6,3,2]});
      while((await state()).table.active!=='bran')await cmd('pass',{actor:(await state()).table.active});
      await cmd('assign',{actor:'bran',index:0,target:first.id});
      await cmd('assign',{actor:'bran',index:1,target:second.id});
      await cmd('attack',{actor:'bran',gear:'greatsword',target:first.id,faces:[8,3],sockets:['greatsword/0','greatsword/1']});
      await awaitExtraRolls();
    }
    let b=sweep(s);const reds=b.dice.filter(d=>d.source==='critico'),red=reds[0];
    assert.ok(red?.origin);
    const head=b.id,q=b.dice.find(d=>d.id===red.origin);
    const remoteTrigger=await until(director,x=>sweep(x)?.id===head&&sweep(x)?.dice.length===b.dice.length,'La Fractura no llegó al segundo teléfono.');
    assert.equal(die(remoteTrigger,red.id).caraSuperior,red.value);
    async function seatDie(id,actor,phase='reparto'){
      const s=await read(bran),piece=die(s,id);assert.ok(piece);
      await drag(bran,touch,piece.screen,target(s,actor));
      const other=await until(director,x=>sweep(x)?.phase===phase&&sweep(x)?.dice.find(d=>d.id===id)?.target===actor.id,'El otro móvil no recibió el gesto sobre '+actor.name+' para '+id);
      const mine=await until(bran,x=>sweep(x)?.dice.find(d=>d.id===id)?.target===actor.id,'El dado no quedó en su peana.');
      assert.equal(die(other,id).caraSuperior,die(mine,id).valor);
      return other;
    }
    await seatDie(red.id,first);
    await seatDie(red.id,second);
    assert.notEqual(sweep(await read(director)).dice.find(d=>d.id===q.id).target,second.id);
    await bran.screenshot({path:path.join(os.tmpdir(),mouse?'barrido-mesa-raton.png':'barrido-mesa-telefono.png')});
    const dice=b.dice.filter(d=>!d.target&&d.id!==red.id);
    const targets=new Map(b.dice.filter(d=>d.target).map(d=>[d.id,d.target]));
    targets.set(red.id,second.id);
    for(let i=0;i<dice.length;i++){
      const actor=i%2?second:first,last=i===dice.length-1;
      targets.set(dice[i].id,actor.id);
      if(last){
        const before=await read(bran);
        await drag(bran,touch,die(before,dice[i].id).screen,target(before,actor));
      }else await seatDie(dice[i].id,actor);
    }
    await until(bran,x=>!sweep(x),'El último dado no cerró el Barrido.');
    await until(director,x=>!sweep(x),'El máster sigue viendo un Barrido pendiente.');
    const final=(await state()).table;
    assert.equal(final.attack,null);
    const scores=[first,second].map(a=>b.dice.filter(d=>targets.get(d.id)===a.id).reduce((n,d)=>n+d.value,0));
    assert.deepEqual([first,second].map(a=>final.actors.find(p=>p.id===a.id).hp),
      scores.map((score,i)=>40-Math.floor(score/[first,second][i].cd)));
    assert.equal(await bran.locator('#rail-dice > *').count(),2,'Ambos DA pasan al carril de Gastados al resolver.');
    assert.deepEqual(errors,[]);
    console.log(mouse?'Ratón y teléfono.':'Dos teléfonos.','Crítico automático, Fractura libre movida y Barrido resuelto tras colocar el último dado.',scores);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

