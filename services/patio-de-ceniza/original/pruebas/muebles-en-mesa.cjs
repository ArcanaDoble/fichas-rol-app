// PATIO_MESA_URL debe apuntar al servidor de ensayo de la mesa dirigida.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.PATIO_MESA_URL||'http://127.0.0.1:4179/Master.html';
const state=page=>page.evaluate(()=>JSON.parse(render_game_to_text()));

async function woodPixels(page,atDice=false){
  return page.evaluate(atDice=>{
    const chest=JSON.parse(render_game_to_text()).bancoDados.estuche;
    const board=document.querySelector('#board'),origin=board.getBoundingClientRect();
    const actors=board.previousElementSibling,bounds=actors.getBoundingClientRect(),ctx=actors.getContext('2d');
    const points=atDice?chest.muestras.map(d=>d.screen):[.12,.24,.42,.55,.72,.90].map(f=>
      ({x:chest.x+chest.ancho*f,y:chest.y+chest.alto*.96}));
    return points.flatMap(p=>{
      const x=(origin.x+p.x-bounds.x)*actors.width/bounds.width;
      const y=(origin.y+p.y-bounds.y)*actors.height/bounds.height;
      return [...ctx.getImageData(Math.round(x),Math.round(y),2,2).data];
    });
  },atDice);
}

test('La madera y los seis dados siguen visibles al levantar la ficha fuera del encuadre inicial',async()=>{
  const browser=await chromium.launch();
  try{
    const page=await openTable(browser);
    const grip=await page.locator('#mat-grab').boundingBox();
    const before=await woodPixels(page),initial=(await state(page)).bancoDados.estuche;
    await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);
    await page.mouse.down();await page.mouse.move(grip.x+grip.width/2+8,grip.y-18,{steps:6});
    await page.waitForFunction(()=>JSON.parse(render_game_to_text()).mesa.mesaCompartida.elevacion>.15);
    assert.deepEqual(await woodPixels(page),before);
    assert.deepEqual((await state(page)).bancoDados.estuche.muestras,initial.muestras);
    await page.mouse.up();
    await page.waitForFunction(()=>JSON.parse(render_game_to_text()).mesa.mesaCompartida.elevacion<.006);
    assert.deepEqual(await woodPixels(page),before);
  }finally{await browser.close();}
});

async function openTable(browser,viewport={width:1140,height:826}){
  const page=await browser.newPage({viewport,hasTouch:true});
  await page.route('**/Master.html',async route=>{
    const response=await route.fetch(),html=await response.text();
    const hook='window.render_game_to_text=summary;';
    assert.ok(html.includes(hook));
    await route.fulfill({response,body:html.replace(hook,hook+'window.measureWood='+measureWood.toString()+
      ';window.grazePortrait='+grazePortrait.toString()+';')});
  });
  await page.goto(url);
  await page.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion.actores?.length);
  await page.locator('#board').focus();await page.mouse.move(Math.min(640,viewport.width-50),Math.min(630,viewport.height-50));await page.mouse.wheel(0,620);
  await page.waitForFunction(()=>JSON.parse(render_game_to_text()).direccion.camara.aumento<.9);
  await page.evaluate(()=>document.fonts.ready);
  return page;
}

// Repite el paso físico rasante en el que el avance normal es menor que el
// umbral de repintado. El arrastre y la extracción usan después el ratón real.
function grazePortrait(){
  const b=classFrame.body;
  for(let i=0;i<4;i++){b.position.x-=.000006;b.position.y+=.0003;readFrameBody();}
  paintFramePlacement();
}

// Mide los polígonos que se pintan y la posición de las muestras, sin consultar
// las regiones de colisión ni el destino solicitado por el ratón.
function measureWood(){
  const c=bancoDados.box(),r=frameRect(weaponMat),scale=tableMagnification();
  const side=(points,depth)=>points.map((p,i)=>({x:p.x,y:p.y+(i>=3&&i<=points.length-2?depth:0)}));
  const sheet=side(classFrameOutline(r,view.deskScale),Math.max(1,recessProjection(.11)));
  const chest=side(clippedCorners(c,view.tile*.052),recessProjection(.22));
  const edges=poly=>poly.map((p,i)=>[p,poly[(i+1)%poly.length]]);
  const surfaces=[sheet],rim=edges(chest);
  let drawerCorner=null;
  if(!drawerLeaf.hidden&&drawerProgress===1){
    const face=frameRect(drawerHandle.parentElement);
    const {top,bottom,toTable,axis}=drawerFrontGeometry(face,frameRect(drawerHandle),view.deskScale);
    const front=[...top,...bottom].map(toTable);
    surfaces.push(front,clippedCorners(frameRect(drawerLeaf),4*view.deskScale));
    const dir=axis==='up'?1:-1;
    const tip=front.reduce((a,b)=>a.x+dir*a.y<b.x+dir*b.y?a:b);
    drawerCorner=camaraMapa.screen(tip);
  }
  function toEdge(p,[a,b]){
    const x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
    return Math.hypot(p.x-a.x-x*t,p.y-a.y-y*t);
  }
  const gaps=surfaces.map(poly=>{
    const boundary=edges(poly);
    return Math.min(...chest.flatMap(p=>boundary.map(e=>toEdge(p,e))),...poly.flatMap(p=>rim.map(e=>toEdge(p,e))));
  });
  const covered=outline=>surfaces.some(poly=>sharedSilhouette(poly,outline));
  const samples=commonWorld.bodies.map(b=>b.tableDie).filter(d=>d?.isSample);
  const coveredSample=samples.some(d=>covered(dieSolid({sides:d.sides,radius:d.size,diePose:{...d.body.position,q:d.body.quaternion}}).outline));
  return {x:c.x*scale,y:c.y*scale,chestDepth:recessProjection(.22)*scale,drawerCorner,frameGap:gaps[0]*scale,
    frameX:r.x*scale,frameY:r.y*scale,gap:Math.min(...gaps)*scale,
    overlap:covered(chest),samples:samples.length,coveredSample};
}

async function recordWoodFrames(page,gesture){
  await page.evaluate(()=>{
    window.woodFrames=[];
    const sample=()=>{
      if(window.woodFrames){woodFrames.push(measureWood());requestAnimationFrame(sample);}
    };
    sample();
  });
  await gesture();
  return page.evaluate(()=>{const list=woodFrames;window.woodFrames=null;return list;});
}

test('El banco y la ficha se detienen por ambos lados del mismo canto',async t=>{
  const browser=await chromium.launch();
  try{
    for(const id of ['spent-rail','mat-turn-place','player-mat','esquina']){
      await t.test(id,async()=>{
        const page=await openTable(browser);
        const board=await page.locator('#board').boundingBox(),part=page.locator('#'+(id==='esquina'?'spent-rail':id));
        const target=await part.boundingBox(),turn=await page.locator('#mat-turn-place').boundingBox();
        const chest=async()=>(await state(page)).bancoDados.estuche;
        const c=await chest(),right=id==='esquina'?target.x+1:id==='player-mat'?turn.x-35:target.x+target.width*.52;
        const x=board.x+c.reposo.x,y=board.y+c.reposo.y;
        const handX=x+right-(board.x+c.x+c.ancho),edge=target.y+target.height;
        await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(handX,y,{steps:6});
        const handY=y+edge-(board.y+c.y)-58;
        await page.mouse.move(handX,handY,{steps:9});await page.waitForTimeout(400);
        const frames=await recordWoodFrames(page,async()=>{
          for(let i=0;i<32;i++){
            await page.mouse.move(handX+(id==='esquina'?(i%3-1)*.8:0),handY-i*1.5+(i%3-1)*2);
            await page.waitForTimeout(12);
          }
        });
        assert.ok(frames.length>4);
        const range=key=>Math.max(...frames.map(f=>f[key]))-Math.min(...frames.map(f=>f[key]));
        assert.ok(frames.every(f=>!f.overlap&&!f.coveredSample&&f.samples===6&&f.gap<1),id+' · contacto sostenido');
        assert.ok(range('x')<2&&range('y')<2&&range('frameX')<.25&&range('frameY')<.25,id+' · presión sin temblor');
        await page.mouse.up();
        await page.waitForTimeout(500);
        const stopped=await chest(),resting=await page.evaluate(()=>measureWood());
        assert.ok(!resting.overlap&&resting.gap<1,id+' · distancia al canto visible: '+resting.gap);
        if(id!=='esquina')assert.ok(Math.abs(board.x+stopped.x+stopped.ancho-right)<2);
        const grip=await page.locator('#mat-grab').boundingBox(),gx=grip.x+grip.width/2,gy=grip.y+grip.height/2;
        const finger=id==='spent-rail'?await page.context().newCDPSession(page):null;
        const touch=(type,x,y)=>finger.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y}]});
        if(finger){
          await touch('touchStart',gx,gy);await page.waitForTimeout(200);await touch('touchMove',gx,gy-22);
        }else{
          await page.mouse.move(gx,gy);await page.mouse.down();await page.mouse.move(gx,gy-22,{steps:5});
        }
        await page.waitForFunction(()=>JSON.parse(render_game_to_text()).mesa.mesaCompartida.elevacion>.13);
        if(finger)await touch('touchMove',gx,gy+60);else await page.mouse.move(gx,gy+60,{steps:10});
        await page.waitForTimeout(180);
        if(finger)await touch('touchEnd');else await page.mouse.up();
        await page.waitForTimeout(550);
        const after=await chest(),returned=await page.evaluate(()=>measureWood());
        assert.ok(!returned.overlap&&returned.gap<1,'Al mover la ficha se respeta el mismo límite.');
        assert.ok(Math.abs(after.y-stopped.y)<1);
        const sample=after.muestras[0].screen;
        await page.mouse.move(board.x+sample.x,board.y+sample.y);await page.mouse.down();
        assert.equal((await state(page)).hand.kind,'bank');
        await page.mouse.up();await page.close();
      });
    }
  }finally{await browser.close();}
});

test('El estuche sigue el canto lateral y se separa cuando se retira la mano',async()=>{
  const browser=await chromium.launch();
  try{
    const page=await openTable(browser,{width:1800,height:850});
    const board=await page.locator('#board').boundingBox(),part=await page.locator('#player-mat').boundingBox();
    const chest=async()=>(await state(page)).bancoDados.estuche;
    const c=await chest(),x=board.x+c.reposo.x,y=board.y+c.reposo.y;
    const sample=c.muestras.find(d=>d.id==='accion/d6').screen;
    await page.mouse.move(board.x+sample.x,board.y+sample.y);await page.mouse.down();
    await page.mouse.move(x+c.ancho*.17,y,{steps:10});await page.waitForTimeout(140);await page.mouse.up();
    await page.waitForFunction(()=>JSON.parse(render_game_to_text()).stockOnBoard.some(d=>d.index===3));
    const parked=async()=>(await state(page)).stockOnBoard.find(d=>d.index===3).screen;
    const gx=x+part.x+part.width-(board.x+c.x)-45,gy=y+part.y+part.height*.25-(board.y+c.y);
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+105,y,{steps:10});
    await page.waitForTimeout(300);await page.mouse.move(x+105,gy,{steps:14});
    await page.waitForTimeout(250);await page.mouse.move(gx,gy,{steps:12});await page.waitForTimeout(400);
    const pressed=await chest(),wood=await page.evaluate(()=>measureWood());
    assert.ok(wood.gap<1&&!wood.overlap&&!wood.coveredSample);
    const die=await parked();
    assert.ok(die.x>pressed.x&&die.x<pressed.x+pressed.ancho&&die.y>pressed.y&&die.y<pressed.y+pressed.alto,'El d6 viaja en Reposo.');
    await page.mouse.move(gx-22,gy,{steps:10});await page.waitForTimeout(180);
    const deep=await chest();assert.ok(Math.hypot(deep.x-pressed.x,deep.y-pressed.y)<.5);
    const still=await parked();assert.ok(Math.hypot(still.x-die.x,still.y-die.y)<1,'El d6 se mantiene en reposo al presionar.');
    await page.mouse.move(gx-22,gy-30,{steps:10});await page.waitForTimeout(200);
    const slid=await chest();assert.ok(Math.abs(slid.x-deep.x)<.5&&Math.abs(slid.y-deep.y+30)<2);
    await page.mouse.move(gx+85,gy-30,{steps:12});await page.mouse.up();await page.waitForTimeout(480);
    const free=await page.evaluate(()=>measureWood());assert.ok(free.gap>25&&!free.overlap);
  }finally{await browser.close();}
});

test('El retrato detiene el estuche después de un roce y el d8 y el d20 siguen al alcance',async()=>{
  const browser=await chromium.launch();
  try{
    const page=await openTable(browser,{width:1800,height:850});
    const board=await page.locator('#board').boundingBox();
    const grip=await page.locator('#mat-grab').boundingBox();
    const handle={x:grip.x+grip.width/2,y:grip.y+grip.height/2};
    await page.mouse.move(handle.x,handle.y);await page.mouse.down();
    await page.mouse.move(handle.x+255,handle.y-40,{steps:12});await page.waitForTimeout(500);
    await page.mouse.up();await page.waitForTimeout(450);
    const face=await page.locator('#player-mat').boundingBox();
    const chest=async()=>(await state(page)).bancoDados.estuche;
    const initial=await chest(),x=board.x+initial.reposo.x,y=board.y+initial.reposo.y;
    const left=x+face.x-(board.x+initial.x+initial.ancho);
    const beside=y+face.y+15-(board.y+initial.y);
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(left-50,y,{steps:18});await page.waitForTimeout(600);
    await page.mouse.move(left-50,beside,{steps:10});await page.waitForTimeout(320);
    await page.mouse.move(left+95,beside,{steps:12});await page.waitForTimeout(320);
    await page.mouse.up();await page.waitForTimeout(450);
    const against=await chest();
    assert.ok(Math.abs(face.x-board.x-against.x-against.ancho)<1,'Contacto con el lateral del retrato');
    await page.evaluate(()=>grazePortrait());
    const hx=board.x+against.reposo.x,hy=board.y+against.reposo.y;
    await page.mouse.move(hx,hy);await page.mouse.down();
    for(let i=1;i<=5;i++){
      await page.mouse.move(hx+i*19,hy+(i%2),{steps:3});await page.waitForTimeout(65);
      const m=await page.evaluate(()=>measureWood());
      assert.ok(!m.overlap&&!m.coveredSample&&m.gap<1,'Presión sobre el canto en el paso '+i);
      assert.ok(Math.abs((await chest()).x-against.x)<.5,'El estuche permanece en el tope');
    }
    await page.mouse.up();await page.waitForTimeout(450);
    for(const id of ['accion/d8','accion/d20']){
      const sample=(await chest()).muestras.find(d=>d.id===id).screen;
      await page.mouse.move(board.x+sample.x,board.y+sample.y);await page.mouse.down();
      assert.equal((await state(page)).hand.kind,'bank',id);
      await page.mouse.move(hx,hy,{steps:10});await page.waitForTimeout(120);await page.mouse.up();
      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).hand.kind===null);
    }
  }finally{await browser.close();}
});

test('Bran hace tope al empujar el estuche desde la ficha',async t=>{
  const browser=await chromium.launch();
  try{
    const scenarios=[
      {name:'lateral del d8',corner:false},{name:'esquina del d20',corner:true},
      {name:'Equipo abierto hacia arriba',corner:true,axis:'up'},
      {name:'Equipo abierto hacia la izquierda',corner:true,axis:'left'}
    ];
    for(const {name,corner,axis} of scenarios)await t.test(name,async()=>{
      const equipment=!!axis,side=axis==='left',dir=side?-1:1;
      const page=await openTable(browser,side?{width:1200,height:500}:{width:1800,height:850});
      const board=await page.locator('#board').boundingBox(),mat=page.locator('#player-mat');
      const face=await mat.boundingBox(),chest=async()=>(await state(page)).bancoDados.estuche;
      if(equipment){
        await page.locator('#mat-lip').click();
        await page.waitForFunction(()=>document.querySelector('#mat-drawer').dataset.motion==='idle'&&
          document.querySelector('#mat-lip').getAttribute('aria-expanded')==='true');
        assert.equal(await page.locator('#mat-drawer').getAttribute('data-axis'),axis);
      }
      const tip=await page.evaluate(()=>measureWood().drawerCorner);
      const initial=await chest(),hx=board.x+initial.reposo.x,hy=board.y+initial.reposo.y;
      const startTip=tip||{x:face.x-board.x,y:face.y-board.y};
      const dx=startTip.x-60-(initial.x+initial.ancho);
      const dy=startTip.y+(side?40:corner?-initial.alto-60:12)-initial.y;
      await page.mouse.move(hx,hy);await page.mouse.down();
      if(equipment&&!side){await page.mouse.move(hx,hy+dy,{steps:10});await page.waitForTimeout(300);}
      await page.mouse.move(hx+dx,equipment&&!side?hy+dy:hy,{steps:20});await page.waitForTimeout(650);
      await page.mouse.move(hx+dx,hy+dy,{steps:12});await page.waitForTimeout(350);
      await page.mouse.up();await page.waitForTimeout(450);

      const box=await chest(),grip=await page.locator('#mat-grab').boundingBox();
      const dicePixels=await woodPixels(page,true);
      const gx=grip.x+grip.width/2,gy=grip.y+grip.height/2;
      await page.mouse.move(gx,gy);await page.mouse.down();await page.mouse.move(gx+8,gy,{steps:3});
      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).mesa.mesaCompartida.elevacion>.17);
      await page.waitForTimeout(250);
      const raised=await mat.boundingBox(),start=await page.evaluate(()=>measureWood());
      const raisedTip=start.drawerCorner||{x:raised.x-board.x,y:raised.y-board.y};
      const caseX=box.x+box.ancho,caseY=box.y+(side?0:box.alto+start.chestDepth);
      const contactX=gx+8+caseX-raisedTip.x;
      const contactY=corner?gy+caseY-raisedTip.y:gy;
      if(equipment){
        await page.mouse.move(contactX+22,contactY+dir*22,{steps:10});await page.waitForTimeout(330);
      }
      await page.mouse.move(contactX-18,contactY-(corner?dir*18:0),{steps:16});
      await page.waitForTimeout(350);
      const contact=await page.evaluate(()=>measureWood());
      const tolerance=equipment?.4:1;
      assert.ok(contact.gap<tolerance,'Distancia entre los cantos visibles: '+contact.gap+' px');
      if(equipment){
        assert.ok(contact.frameGap>12,'El cajón llega primero y la base de Bran sigue separada');
        assert.ok(Math.hypot(contact.drawerCorner.x-caseX,contact.drawerCorner.y-caseY)<10,'Contacto de esquina a esquina');
      }
      else if(corner){
        const x=start.x+box.ancho-contact.frameX,y=start.y+box.alto+start.chestDepth-contact.frameY;
        assert.ok(x>0&&x<10&&y>0&&y<10,'Los dos biseles están en contacto');
      }
      const frames=await recordWoodFrames(page,async()=>{
        for(let i=1;i<=20;i++){
          const press=18+i*3;
          // La mano insiste hacia dentro con una pequeña componente lateral.
          const lateral=corner?i*.45+(i%3-1)*.7:0;
          await page.mouse.move(contactX-press-lateral,contactY-(corner?dir*press:0));
          await page.waitForTimeout(18);
        }
        await page.waitForTimeout(180);
      });
      assert.ok(frames.length>4&&frames.every(f=>f.samples===6&&!f.coveredSample&&!f.overlap&&f.gap<tolerance));
      const motion=(origin,keys)=>Math.max(...frames.map(f=>Math.hypot(...keys.map(k=>f[k]-origin[k]))));
      assert.ok(motion(start,['x','y'])<.5,'El estuche se desplazó '+motion(start,['x','y'])+' px');
      assert.ok(motion(contact,['frameX','frameY'])<1.5,'La ficha se desplazó '+motion(contact,['frameX','frameY'])+' px');
      assert.deepEqual(await woodPixels(page,true),dicePixels,'Los seis dados se siguen dibujando durante el empuje');
      await page.mouse.move(contactX+35,contactY+(corner?dir*35:0),{steps:8});await page.waitForTimeout(320);
      assert.ok((await page.evaluate(()=>measureWood())).gap>25,'La ficha se separa al retirar la mano');
      const release=await recordWoodFrames(page,async()=>{
        await page.mouse.move(contactX-50,contactY-(corner?dir*50:0),{steps:10});await page.waitForTimeout(300);
        await page.mouse.up();await page.waitForTimeout(450);
      });
      assert.ok(release.every(f=>!f.overlap&&!f.coveredSample&&f.samples===6));
      if(equipment)assert.ok([...frames,...release].every(f=>f.drawerCorner),'Equipo sigue desplegado durante todo el gesto');
      const sample=box.muestras.find(d=>d.id===(corner?'accion/d20':'accion/d8')).screen;
      await page.mouse.move(board.x+sample.x,board.y+sample.y);await page.mouse.down();
      assert.equal((await state(page)).hand.kind,'bank');
      await page.mouse.up();await page.close();
    });
  }finally{await browser.close();}
});
