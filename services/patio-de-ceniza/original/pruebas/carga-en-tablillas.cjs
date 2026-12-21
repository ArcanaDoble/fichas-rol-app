const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.PATIO_MESA_URL||'http://127.0.0.1:4179/Master.html';

// Puntos de agarre proyectados desde la pieza real, también después de su primera caída.
function measure(index){
  const die=looseDice[index],card=physicalSlab('axe'),body=card.body,rect=canvas.getBoundingClientRect();
  function client(v){
    const p=screenPoint(project(v.x,v.y,v.z));return {x:p.x+rect.left,y:p.y+rect.top};
  }
  return {grip:client(body.pointToWorldFrame(vec(-card.dim[0]*.26,card.dim[1]*.32,card.dim[2]/2))),
    ground:client(vec(1.35,1.2,.22)),rim:client(vec(3.25,1.05,.22)),
    offset:die&&body.pointToLocalFrame(die.body.position),value:die?.value,ride:die?.cardRide?.piece.key,
    support:die?.body.tableSupport?.body.tableKey,asleep:die?.body.sleepState===C.Body.SLEEPING,tilt:body.vectorToWorldFrame(up).z};
}
// Continúa un arrastre real a intervalos de física fijos para que el tirón ocurra
// con la carta en movimiento incluso en pantallas lentas.
function shakeWhileMoving(index){
  const grip=benchGrip,d=looseDice[index],b=d.body,start={...grip.last},dt=1/120;
  let time=grip.samples.at(-1).t+100;
  function move(x,y){
    const p={x:start.x+x*view.tile,y:start.y+y*view.tile};
    recordDiePoint(grip.samples,p,time+=dt*1000);
    followHeld(grip,p);stepMaterialWorld(dt);
  }
  // Espiar las peticiones de audio permite probar también con el navegador silenciado.
  const wood=woodSound,foley=soundOfDie;
  let rubs=0;
  woodSound=(kind,...args)=>{if(kind==='slide')rubs++;wood(kind,...args);};
  soundOfDie=(kind,...args)=>{if(kind==='rub')rubs++;foley(kind,...args);};
  try{
    for(let i=1;i<=14;i++)move(i*.052,-i*.015);
  }finally{woodSound=wood;soundOfDie=foley;}
  const supported=!!d.cardRide,speed=Math.hypot(b.velocity.x,b.velocity.y);
  const origin=b.position.clone();
  move(index===0?-1.0:2.3,-.55);
  const slipped=!d.cardRide;
  let rise=0,range=0;
  for(let i=0;i<72;i++){
    rise=Math.max(rise,b.position.z-origin.z);
    range=Math.max(range,Math.hypot(b.position.x-origin.x,b.position.y-origin.y));
    stepMaterialWorld(dt);
  }
  return {supported,slipped,speed,rise,range,rubs,value:d.value};
}
async function carry(page,from,to,steps){
  await page.mouse.move(from.x,from.y);await page.mouse.down();
  for(let i=1;i<=steps;i++){
    await page.mouse.move(from.x+(to.x-from.x)*i/steps,from.y+(to.y-from.y)*i/steps);
    await page.waitForTimeout(20);
  }
  await page.waitForTimeout(110);
}
test('El bonificador viaja sobre el hacha y conserva el apoyo al depositarla sobre una peana',async()=>{
  const browser=await chromium.launch();
  try{
    for(const index of [1,2,0]){
      const page=await browser.newPage({viewport:{width:1240,height:900}});
      await page.route(url,async route=>{
        const res=await route.fetch(),html=await res.text(),hook='window.render_game_to_text=summary;';
        assert.ok(html.includes(hook));
        await route.fulfill({response:res,body:html.replace(hook,()=>hook+'window.measure='+measure.toString()+';window.shakeWhileMoving='+shakeWhileMoving.toString()+';')});
      });
      await page.goto(url);
      await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(render_game_to_text()).direccion.actores?.length);
      await page.evaluate(()=>document.fonts.ready.then(()=>true));
      const sample=()=>page.evaluate(i=>window.measure(i),index);
      const rack=await page.evaluate(()=>JSON.parse(render_game_to_text()).bandeja);
      const r=await page.locator('#active-mould [data-gear="axe"]').boundingBox();
      await carry(page,rack[index],{x:r.x+r.width*.48,y:r.y+r.height*.32},16);
      await page.mouse.up();
      await page.waitForFunction(i=>{const m=window.measure(i);return m.asleep&&m.support==='axe';},index);
      const initial=await sample();
      assert.equal(initial.support,'axe');
      for(const [target,steps] of [['ground',32],['rim',19]]){
        const start=await sample();
        await carry(page,start.grip,start[target],steps);
        const held=await sample();
        assert.equal(held.ride,'axe',JSON.stringify({index,target,start,held}));
        await page.mouse.up();await page.waitForTimeout(1400);
        await page.waitForFunction(i=>{const m=window.measure(i);return m.asleep&&!m.ride&&m.support==='axe';},index);
        const landed=await sample();
        assert.equal(landed.support,'axe');
        assert.equal(landed.value,initial.value);
        assert.ok(Math.hypot(landed.offset.x-initial.offset.x,landed.offset.y-initial.offset.y)<.12);
        if(target==='rim')assert.ok(landed.tilt<.995,'La carta ha de descansar inclinada en el canto');
      }
      await carry(page,(await sample()).grip,initial.ground,32);
      const shake=await page.evaluate(i=>window.shakeWhileMoving(i),index);
      assert.ok(shake.supported&&shake.speed>3,'El dado ya debía viajar sobre el hacha '+JSON.stringify(shake));
      assert.equal(shake.rubs,0,'El traslado en el aire debe ser silencioso');
      assert.ok(shake.slipped,'La sacudida tiene que soltar el dado');
      assert.ok(shake.rise<.12&&shake.range<.85,'El dado salió disparado '+JSON.stringify(shake));
      assert.equal(shake.value,initial.value);
      await page.mouse.up();await page.close();
    }
  }finally{await browser.close();}
});


function axeStack(){
  const lower=physicalGearDie('axe',0),piece=physicalSlab('axe'),seat=slabSocket(piece,0);
  const die=looseDice[1],rect=canvas.getBoundingClientRect(),aim=screenPoint(seat.screen);
  const onDie=die?.body.tableSupport?.shape===lower.body.shapes[0];
  return {aim:{x:rect.left+aim.x,y:rect.top+aim.y},onDie,held:heldDie?.source===lower,
    asleep:die?.body.sleepState===C.Body.SLEEPING,bottom:die&&die.body.position.z-restingHeight(die,die.body.quaternion),
    top:seat.world.z+restingHeight(lower,seat.q),cardZ:piece.body.position.z+piece.dim[2]/2};
}
function slideAfterFall({surface,tilt}){
  const die=looseDice[1],body=die.body;
  const r=sheetBounds;
  // El retrato deja una extensión del bastidor despejada para medir el frenado.
  const pad=placeUnderPointer({x:r.x+r.w*.08,y:r.y+r.h*.42},body);
  const p=surface==='sheet'?pad:{x:.5,y:.30,z:0};
  const face=placedAttitude(die.sides,die.value,view.portrait);
  new C.Quaternion().setFromEuler(tilt,-.12,0).mult(face,body.quaternion);
  body.position.set(p.x,p.y,p.z+restingHeight(die,body.quaternion)+.08);
  body.velocity.set(1.22,0,-.4);body.angularVelocity.setZero();body.tableSupport=null;
  body.wakeUp();body.aabbNeedsUpdate=true;die.marker=null;die.sheet=null;
  let atRest=null;
  for(let i=0;i<240;i++){
    stepMaterialWorld(1/120);
    if(atRest===null&&body.sleepState===C.Body.SLEEPING)atRest=(i+1)/120;
  }
  return {atRest,distance:Math.hypot(body.position.x-p.x,body.position.y-p.y),face:reading(die).value,
    onFrame:body.tableSupport?.body===classFrame.body,value:die.value};
}
test('El bonificador apoya en el d6 encajado, cae al retirarlo y frena tras una caída ladeada',async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1240,height:900}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route(url,async route=>{
      const res=await route.fetch(),html=await res.text(),hook='window.render_game_to_text=summary;';
      await route.fulfill({response:res,body:html.replace(hook,()=>hook+'window.axeStack='+axeStack.toString()+';window.slideAfterFall='+slideAfterFall.toString()+';')});
    });
    await page.goto(url);
    await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(render_game_to_text()).direccion.actores?.length);
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    const rack=await page.evaluate(()=>JSON.parse(render_game_to_text()).bandeja);
    const {aim}=await page.evaluate(()=>window.axeStack());
    await carry(page,rack[1],aim,18);await page.mouse.up();
    await page.waitForFunction(()=>{const m=window.axeStack();return m.onDie&&m.asleep;});
    const placed=await page.evaluate(()=>window.axeStack());
    assert.ok(Math.abs(placed.bottom-placed.top)<.006&&placed.top-placed.cardZ>.10);
    // El dado de acción es mayor y tapa parte del pequeño. Su encaje admite teclado.
    await page.locator('#active-mould [data-gear="axe"] .die-bunk').press('Enter');
    await page.waitForFunction(()=>{const m=window.axeStack();return m.held&&!m.onDie&&m.bottom<m.cardZ+.025;});
    await page.keyboard.press('Escape');
    for(const surface of ['board','sheet'])for(const tilt of [.13,.45]){
      const r=await page.evaluate(s=>window.slideAfterFall(s),{surface,tilt});
      assert.equal(r.face,r.value);
      assert.equal(r.onFrame,surface==='sheet');
      assert.ok(r.atRest!==null&&r.atRest<1.2&&r.distance>.02&&r.distance<.55,JSON.stringify({surface,...r}));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});


function restAtSeam(){
  const d=looseDice[1]||resultDice().find(d=>d.sides===6&&d.tablePlaced),b=d.body;
  let asleepAt=null,restScreen=null,restShiftPx=0,contactPoint=null,travel=0,hidden=false;
  for(let i=0;i<180;i++){
    animateGrip(1/120);stepMaterialWorld(1/120);
    if(b.tableSupport&&!contactPoint)contactPoint=b.position.clone();
    if(contactPoint)travel=Math.max(travel,Math.hypot(b.position.x-contactPoint.x,b.position.y-contactPoint.y));
    if(asleepAt!==null||b.sleepState===C.Body.SLEEPING){
      const screen=screenPoint(project(b.position.x,b.position.y,b.position.z));
      if(!restScreen){asleepAt=i/120;restScreen=screen;}
      restShiftPx=Math.max(restShiftPx,distance(screen,restScreen));
    }
    hidden||=!!d.markerPending;
  }
  // El mismo fotograma sobre Vida ha de verse igual si el solver omite el contacto.
  const snapshot=()=>{
    render();const p=ctx.getTransform().transformPoint(project(b.position.x,b.position.y,b.position.z));
    const r=Math.ceil(view.tile*d.size*1.6*ctx.getTransform().a);
    return ctx.getImageData(Math.round(p.x)-r,Math.round(p.y)-r,r*2,r*2).data;
  };
  render(); // Aplica al lienzo el último paso del bastidor antes de comparar las poses.
  const supported=snapshot(),support=b.tableSupport;
  b.tableSupport=null;const free=snapshot();b.tableSupport=support;
  const asleep=b.sleepState===C.Body.SLEEPING,at=b.position.clone();
  const anchor=markerAnchor(d,at);
  const restored=anchor&&restoreMarker(d,anchor);
  return {asleepAt,travel,hidden,asleep,restShiftPx,restoreError:restored?at.distanceTo(b.position):null,
    difference:supported.reduce((sum,v,i)=>sum+Math.abs(v-free[i]),0)};
}

test('El d6 conserva su posición entre el escudo y el mandoble y sobre las losetas de Vida',async()=>{
  const browser=await chromium.launch();
  try{
    for(const [place,x,y] of [['shield',.985,.37],['shield',1.12,.37],['greatsword',-.035,.54],['vida4',.76,.54]]){
      const page=await browser.newPage({viewport:{width:1240,height:900}});
      await page.route(url,async route=>{
        const res=await route.fetch(),html=await res.text(),hook='window.render_game_to_text=summary;';
        await route.fulfill({response:res,body:html.replace(hook,()=>hook+'window.restAtSeam='+restAtSeam.toString()+';window.mountedRect=id=>mountedCardGeometry(id).rect.toJSON();')});
      });
      await page.goto(url);
      await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(render_game_to_text()).direccion.actores?.length);
      const rack=await page.evaluate(()=>JSON.parse(render_game_to_text()).bandeja);
      const r=await page.evaluate(id=>window.mountedRect(id),place);
      await carry(page,rack[1],{x:r.x+r.width*x,y:r.y+r.height*y},18);
      await page.mouse.up();
      const state=await page.evaluate(()=>window.restAtSeam());
      assert.ok(state.asleep&&state.asleepAt!==null&&state.asleepAt<.95&&state.travel<.015,JSON.stringify({place,x,...state}));
      assert.ok(state.restShiftPx<.25,JSON.stringify({place,x,...state}));
      assert.ok(state.restoreError!==null&&state.restoreError<.002,JSON.stringify({place,x,...state}));
      assert.equal(state.hidden,false);assert.equal(state.difference,0,JSON.stringify({place,...state}));
      await page.close();
    }
  }finally{await browser.close();}
});

