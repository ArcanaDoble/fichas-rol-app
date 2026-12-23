// Con la mesa local abierta, ejecuta node --test pruebas/fisica-en-mesa.cjs.
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {chromium}=require('playwright');
const url=process.env.PATIO_MESA_URL||'http://127.0.0.1:4179/Mesa.html';
const state=page=>page.evaluate(()=>JSON.parse(render_game_to_text()));

// Este acceso a los cuerpos y a su envolvente existe solo en el navegador de prueba.
function installPhysicsProbe(){
  window.rollProbe=({sides,gear,at,v,tilted})=>{
    const [x,y]=at,[vx,vy]=v;
    const bounds=canvas.getBoundingClientRect(),point=project(x,y);
    const client={x:point.x+bounds.left,y:point.y+bounds.top};
    const gesture={point,vx:vx*view.tile,vy:vy*view.tile*view.q};
    if(gear){
      const d=physicalGearDie(gear,0);
      releaseGearDie({gear,source:d,socketKey:d.key,kind:'gear'},client,gesture);
    }else fling([{sides,finish:'rust'}],gesture,()=>{});
    const shot=flight,d=shot.dice[0],b=d.body;
    if(tilted){
      const tilt=new C.Quaternion().setFromAxisAngle(vec(1,0,0),.4);
      tilt.mult(dockedAttitude(4,2,view.portrait),b.quaternion);
      b.position.set(x,y,restingHeight(d,b.quaternion));
      b.aabbNeedsUpdate=true;b.sleep();
    }
    let overflow=0,marked=null;
    for(let n=0;n<1200&&flight===shot;n++){
      stepTime(1000/120);
      b.updateAABB();
      const {lowerBound:low,upperBound:high}=b.aabb;
      overflow=Math.max(overflow,-.5-low.x,-.5-low.y,high.x-(columns-.5),high.y-(rows-.5));
      if(shot.landed&&!marked)marked=b.position.clone();
    }
    const seen=reading(d);
    return {overflow,finished:flight!==shot,value:d.value,face:seen.value,alignment:seen.alignment,
      jump:marked?.distanceTo(b.position)};
  };
  window.contactProbe=kind=>{
    const at={x:1.30,y:kind==='underFrame'?.14:.90};
    const d=physicalGearDie('axe',0),b=d.body;
    b.quaternion.copy(placedAttitude(d.sides,d.value,view.portrait));
    b.position.set(at.x,at.y,restingHeight(d,b.quaternion)+.002);
    b.aabbNeedsUpdate=true;b.wakeUp();
    keepGearResult(d.key,d);stepTime(400);
    const initialZ=b.position.z;
    if(kind.startsWith('under')){
      const start=b.position.clone();
      let slab;
      if(kind==='underPawn'){
        tokenSupports.get('hero').sleep();
        Object.assign(hero,at,{z:.55,vx:0,vy:0,vz:0});
        hero.home={...at};destination=at;mode='landing';
      }else if(kind==='underFrame'){
        const body=classFrame.body;
        body.position.set(at.x,at.y,.46);body.velocity.setZero();body.aabbNeedsUpdate=true;body.wakeUp();
        slab={body};
      }else slab=addTablePiece('shield',at,.50);
      stepTime(1700);
      return {slide:Math.hypot(b.position.x-start.x,b.position.y-start.y),
        fall:slab?.body.position.z||hero.z,initialZ,finalZ:b.position.z,value:d.value,face:reading(d).value};
    }
    const pawn=kind==='onPawn',base=pawn?tokenSupports.get('hero'):addTablePiece('shield',{x:4,y:1},.043).body;
    stepTime(320);
    const point={x:base.position.x,y:base.position.y-.18};
    const top=base.position.z+(pawn?.07:.043),screen=project(point.x,point.y,top);
    const rect=canvas.getBoundingClientRect();
    const m=shapeOf(d.sides,d.finish,d.value,b.quaternion,{...point,z:top+.44},d.size);
    placeActionDie({kind:'result',source:d,models:[m]},{x:rect.x+screen.x,y:rect.y+screen.y},false);
    stepTime(950);
    const landing={placed:b.tableSupport?.body===base,expected:top+restingHeight(d,b.quaternion),
      z:b.position.z,face:reading(d).value,value:d.value};
    if(!pawn){removeTablePiece('shield');stepTime(850);landing.withoutSupport=b.position.z;landing.floor=initialZ;}
    return landing;
  };
  window.fractureProbe=()=>{
    const victim={x:2,y:2},home={x:3,y:2};
    Object.assign(hero,resting(),home,{home});
    Object.assign(foeCell,victim);
    Object.assign(foe,resting(),victim);
    const lay=(gear,at)=>{
      const d=physicalGearDie(gear,0),b=d.body;
      b.quaternion.copy(placedAttitude(d.sides,d.value,view.portrait));
      b.position.set(at.x,at.y,restingHeight(d,b.quaternion)+.002);
      b.aabbNeedsUpdate=true;b.wakeUp();
      keepGearResult(d.key,d);
      return d;
    };
    const near=lay('axe',{x:2.16,y:1.65}),far=lay('greatsword',{x:4.95,y:.2});
    stepTime(420);
    const start=near.body.position.clone(),farStart=far.body.position.clone();
    health=0;
    beginFracture({x:1,y:0},victim,1);
    const effect=fracture,pawn=tokenSupports.get('hero');
    let recoil=0,movement=0;
    for(let i=0;i<170;i++){
      stepTime(1000/120);
      movement=Math.max(movement,near.body.position.distanceTo(start));
      recoil=Math.max(recoil,Math.hypot(pawn.position.x-home.x,pawn.position.y-home.y));
    }
    const slide=near.body.position.distanceTo(start);
    const still=farStart.distanceTo(far.body.position);
    stepTime(8500);
    return {slide,still,recoil,movement,face:reading(near).value,value:near.value,portrait:view.portrait,
      cleaned:effect.parts.every(s=>s.body&&!s.body.world)&&!fracture,
      anchor:hero.home,returned:Math.hypot(pawn.position.x-home.x,pawn.position.y-home.y)};
  };
  window.normalAttackProbe=gear=>{
    const home={x:2,y:2},target={x:3,y:2};
    Object.assign(hero,resting(),home,{home});
    Object.assign(foeCell,target);
    Object.assign(foe,resting(),target);
    castRound(tableGesture({x:1,y:1}));
    for(let i=0;i<1600&&flight;i++)stepTime(1000/120);
    const count=gearSocketCount(gear),stages=[];
    room.loadout=gear==='greatsword'?1:0;
    room.foeAction=false;
    for(let i=0;i<count;i++){
      const d=looseDice[i],pose=diePose(d);
      pledgeAction(i,target,{source:d,models:[shapeOf(d.sides,d.finish,d.value,pose.q,pose,d.size)]});
    }
    const settle=()=>{
      const cast=flight;
      for(let i=0;i<1600&&cast&&!cast.landed;i++)stepTime(1000/120);
      stages.push({settled:!!cast?.landed,awaiting:flight===cast,phase:room.phase,mode});
    };
    startDiceAttack(gear,0,tableGesture({x:4,y:2}));
    settle();
    if(count===2){
      castAttackPart(gear,1,tableGesture({x:4,y:3}));
      settle();
    }
    for(let i=0;i<16&&flight&&stages.at(-1)?.settled&&!stages.at(-1)?.awaiting;i++)settle();
    stepTime(340);
    return {stages,hit:!!attack?.hit,health,spent:room.dice.filter(d=>d.spent).length};
  };
}

async function openPhysicsProbe(page){
  await page.route(url,async route=>{
    const response=await route.fetch(),body=await response.text();
    const end=body.lastIndexOf('  })();');
    assert.ok(end>=0);
    await route.fulfill({response,body:body.slice(0,end)+'('+installPhysicsProbe.toString()+')();\n'+body.slice(end)});
  });
  await page.goto(url);
  await page.waitForFunction(()=>typeof render_game_to_text==='function'&&typeof rollProbe==='function');
}

test('Los dados físicos rebotan dentro del tablero y un d4 inclinado termina sobre su base',async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1360,height:900}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await openPhysicsProbe(page);
    const cases=[
      {sides:8,gear:'greatsword',at:[4.65,.17],v:[32,-25]},
      {sides:6,gear:'axe',at:[.25,2.7],v:[-29,26]},
      {sides:4,at:[4.8,2.84],v:[25,28]},
      {sides:4,gear:'potion',at:[1.35,.35],v:[9,-12],tilted:true}
    ];
    for(const [index,options] of cases.entries()){
      const result=await page.evaluate(({options,index})=>{
        const random=Math.random;let seed=23+index;
        Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
        try{return rollProbe(options);}finally{Math.random=random;}
      },{options,index});
      assert.ok(result.finished,JSON.stringify(result));
      assert.ok(result.overflow<.003,JSON.stringify(result));
      assert.ok(result.jump<.006,JSON.stringify(result));
      assert.equal(result.value,result.face);
      if(options.sides===4)assert.ok(result.alignment>=.985,JSON.stringify(result));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('Una peana o tablilla desplaza el dado que tiene debajo y sostiene el que cae encima',async()=>{
  const browser=await chromium.launch();
  try{
    for(const kind of ['underPawn','underSlab','underFrame','onPawn','onSlab']){
      const page=await browser.newPage({viewport:{width:1360,height:900}}),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await openPhysicsProbe(page);
      const result=await page.evaluate(kind=>contactProbe(kind),kind);
      const detail=kind+' '+JSON.stringify(result);
      assert.equal(result.value,result.face,detail);
      if(kind.startsWith('under')){
        assert.ok(result.slide>.46&&result.slide<1.8,detail);
        assert.ok(result.fall<.07&&Math.abs(result.finalZ-result.initialZ)<.012,detail);
      }else{
        assert.ok(result.placed&&Math.abs(result.z-result.expected)<.012,detail);
        if(kind==='onSlab')assert.ok(Math.abs(result.withoutSupport-result.floor)<.012,detail);
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();}
});

test('Al romperse una peana, los fragmentos chocan con dados y hacen ceder la peana cercana',async()=>{
  const browser=await chromium.launch();
  try{
    for(const viewport of [{width:1360,height:900},{width:390,height:844}]){
      const page=await browser.newPage({viewport,hasTouch:viewport.width===390,deviceScaleFactor:1}),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon.ico'))errors.push(m.text());});
      await openPhysicsProbe(page);
      const result=await page.evaluate(()=>fractureProbe()),detail=JSON.stringify(result);
      assert.ok(result.movement>.05&&result.slide>.035,detail);
      assert.ok(result.recoil>.008&&result.returned<.005,detail);
      assert.ok(result.still<.006&&result.cleaned,detail);
      assert.equal(result.face,result.value,detail);
      assert.deepEqual(result.anchor,{x:3,y:2});
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();}
});

test('El ataque normal empieza en el paso en que se asienta su último dado',async()=>{
  const browser=await chromium.launch();
  try{
    for(const [gear,viewport] of [['axe',{width:1360,height:900}],['greatsword',{width:390,height:844}]]){
      const page=await browser.newPage({viewport,hasTouch:viewport.width===390,deviceScaleFactor:1}),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await openPhysicsProbe(page);
      const result=await page.evaluate(gear=>normalAttackProbe(gear),gear),detail=JSON.stringify(result);
      assert.ok(result.stages.every(s=>s.settled&&!s.awaiting),detail);
      if(gear==='greatsword'){
        assert.equal(result.stages[0].phase,'weaponDice',detail);
        assert.notEqual(result.stages[0].mode,'attack',detail);
      }
      assert.equal(result.stages.at(-1).mode,'attack',detail);
      assert.ok(result.hit,detail);
      assert.equal(result.spent,gear==='greatsword'?2:1);
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();}
});

test('Mover un dado de acción muestra la caída y conserva el valor ante otro gesto rápido',async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1360,height:900}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    await page.waitForFunction(()=>typeof render_game_to_text==='function');
    let s=await state(page);
    const board=await page.locator('#board').boundingBox();
    const move=p=>page.mouse.move(p.x+board.x,p.y+board.y);
    const cell=(s,x,y)=>s.cells.find(c=>c.x===x&&c.y===y).screen;
    await move(s.bandeja[1]);await page.mouse.down();await move(cell(s,2,1));await page.mouse.up();
    await page.waitForFunction(()=>JSON.parse(render_game_to_text()).room.dice.every(d=>d.value>0));
    s=await state(page);
    const values=s.room.dice.map(d=>d.value);
    await move(s.stockOnBoard.find(d=>d.index===2).screen);await page.mouse.down();
    await page.waitForFunction(()=>JSON.parse(render_game_to_text()).hand.kind==='stock');
    await move(cell(s,4,2));
    await page.waitForTimeout(100);
    await move(cell(s,5,3));await page.mouse.up();
    s=await state(page);
    assert.ok(s.hand.settling>0,'El d4 sigue en su descenso al soltarlo');
    assert.equal(s.hand.flight,null);
    assert.deepEqual(s.room.dice.map(d=>d.value),values);
    await page.waitForFunction(()=>!JSON.parse(render_game_to_text()).hand.settling);
    s=await state(page);
    assert.deepEqual(s.room.dice.map(d=>d.value),values);
    assert.equal(s.stockOnBoard.find(d=>d.index===2).value,values[2]);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});
