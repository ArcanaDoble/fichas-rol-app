// node pruebas/camara-mapa.cjs http://127.0.0.1:PUERTO (crea una sala de ensayo).
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const path=require('node:path');
const {chromium}=require('playwright');
const root=process.argv[2];
const read=p=>p.evaluate(()=>JSON.parse(render_game_to_text()));
const ready=p=>p.waitForFunction(()=>typeof render_game_to_text==='function'&&JSON.parse(render_game_to_text()).direccion.actores?.length);
const square=(s,x,y)=>s.cells.find(c=>c.x===x&&c.y===y).screen;
const near=(a,b,msg)=>assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<2,msg+' · '+JSON.stringify({obtenido:a,esperado:b}));
const offset=(p,x,y)=>({x:p.x+x,y:p.y+y});
const touch=(c,type,pts)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((p,i)=>({...p,id:i+1}))});
const printGeometry=page=>page.evaluate(()=>{
  const mat=document.querySelector('#player-mat').getBoundingClientRect();
  const dimensions=[mat.height/mat.width];
  for(const sel of ['#mat-portrait','#active-mould','#spare-mould','#mat-action-cradle','#vital-rack']){
    const r=document.querySelector(sel).getBoundingClientRect();
    dimensions.push((r.x-mat.x)/mat.width,(r.y-mat.y)/mat.width,r.width/mat.width,r.height/mat.width);
  }
  return dimensions;
});
async function panMouse(page,a,b){
  await page.mouse.move(a.x,a.y);await page.mouse.down({button:'middle'});await page.mouse.move(b.x,b.y,{steps:5});await page.mouse.up({button:'middle'});
}
function followsTable(before,after,anchor,reference,k,label){
  near(after,offset(reference,(before.x-anchor.x)*k,(before.y-anchor.y)*k),label+' · posición');
  near({x:after.width,y:after.height},{x:before.width*k,y:before.height*k},label+' · tamaño');
}
async function panPhone(cdp,dx,dy){
  const a={x:173,y:375},b=offset(a,42,0);
  await touch(cdp,'touchStart',[a,b]);await touch(cdp,'touchMove',[offset(a,dx,dy),offset(b,dx,dy)]);await touch(cdp,'touchEnd',[]);
}
async function findOnTable(phone,cdp,pick){
  const target={x:192,y:409};
  for(let i=0;i<80;i++){
    const p=pick(await read(phone)),dx=target.x-p.x,dy=target.y-p.y;
    if(Math.abs(dx)<1&&Math.abs(dy)<1)break;
    await panPhone(cdp,Math.max(-150,Math.min(150,dx)),Math.max(-270,Math.min(270,dy)));
    const after=pick(await read(phone));if(Math.hypot(after.x-p.x,after.y-p.y)<.2)break;
  }
  const p=pick(await read(phone));
  assert.ok(p.x>=0&&p.x<390&&p.y>=0&&p.y<844,'Pieza alcanzable en el móvil '+JSON.stringify(p));
}
async function screenshot(page,name){
  if(process.env.PATIO_CAPTURAS)await page.screenshot({path:path.join(process.env.PATIO_CAPTURAS,name+'.png')});
}
async function checkFurniture(browser){
  // El tirador sólo desplaza el cuerpo de Bran. La rueda también funciona sobre su paño.
  const pc=await browser.newPage({viewport:{width:1360,height:900}});
  const errors=[];pc.on('pageerror',e=>errors.push(e.message));
  await pc.goto(root+'/Master.html');await ready(pc);
  const initial=await read(pc),start=initial.mesa.mesaCompartida.agarre;
  await pc.mouse.move(start.x,start.y);await pc.mouse.wheel(0,-320);await pc.mouse.wheel(0,-230);
  await pc.waitForFunction(()=>JSON.parse(render_game_to_text()).direccion.camara.aumento>=2.99);
  const zoom=await read(pc),mat=zoom.mesa.mesaCompartida,axe=zoom.piezasDirigidas.encajes['axe/0'];
  const dx=64,dy=-160,grip=mat.agarre;
  await pc.mouse.move(grip.x,grip.y);await pc.mouse.down();await pc.mouse.move(grip.x+dx,grip.y+dy,{steps:12});
  await pc.waitForTimeout(220);await pc.mouse.up();await pc.waitForTimeout(700);
  const moved=await read(pc),next=moved.mesa.mesaCompartida;
  near(square(moved,2,2),square(zoom,2,2),'Coger la ficha deja la misma losa bajo la cámara');
  assert.ok(Math.abs(next.agarre.x-grip.x-dx)<6&&Math.abs(next.agarre.y-grip.y-dy)<12,'El asa sigue al ratón a tamaño de mesa');
  near(moved.piezasDirigidas.encajes['axe/0'],offset(axe,next.agarre.x-grip.x,next.agarre.y-grip.y),'El dado encajado acompaña a su tablilla');
  assert.deepEqual(moved.piezasDirigidas.equipo,initial.piezasDirigidas.equipo);
  await screenshot(pc,'ficha-sobre-el-patio');
  await pc.keyboard.press('0');assert.equal((await read(pc)).direccion.camara.aumento,1,'Recuperar la mesa con el asa enfocada');await screenshot(pc,'ficha-en-el-mapa');
  await pc.close();

  const phone=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  phone.on('pageerror',e=>errors.push(e.message));await phone.goto(root+'/Master.html');await ready(phone);
  const c=await phone.context().newCDPSession(phone),before=await read(phone),lip=before.mesa.mesaCompartida.asa;
  const a=offset(lip,-16,0),b=offset(lip,16,0);
  await touch(c,'touchStart',[a]);await phone.waitForTimeout(165);await touch(c,'touchStart',[a,b]);
  for(let n=1;n<=5;n++)await touch(c,'touchMove',[offset(a,-7*n,0),offset(b,7*n,0)]);
  await touch(c,'touchEnd',[]);
  const after=await read(phone);assert.ok(after.direccion.camara.aumento>2.9);
  assert.equal(after.mesa.mesaCompartida.abierta,false,'El segundo dedo cancela el tirador');
  assert.equal(after.direccion.revision,before.direccion.revision);
  await findOnTable(phone,c,s=>s.mesa.mesaCompartida.asa);
  const at=(await read(phone)).mesa.mesaCompartida.asa;await phone.touchscreen.tap(at.x,at.y);
  await phone.waitForFunction(()=>JSON.parse(render_game_to_text()).mesa.mesaCompartida.cajon===1);
  await phone.waitForTimeout(450);
  const pocket=phone.locator('[data-slot=inv0]'),pocketBox=await pocket.boundingBox();
  const pageBefore=await read(phone);await panPhone(c,-54,36);const pageAfter=await read(phone);
  assert.ok(Math.abs(pageAfter.direccion.camara.aumento-pageBefore.direccion.camara.aumento)<.001,'Deslizar dos dedos conserva la ampliación del cajón');
  const pos0=square(pageBefore,2,2),pos1=square(pageAfter,2,2);
  followsTable(pocketBox,await pocket.boundingBox(),pos0,pos1,1,'El cajón abierto comparte el recorrido del mapa');
  await screenshot(phone,'equipo-en-la-mesa');
  await phone.locator('#visor-mapa summary').tap();
  await phone.getByRole('button',{name:'Ver la mesa completa'}).tap();
  const cradle=(await read(phone)).bandeja[1];await phone.touchscreen.tap(cradle.x,cradle.y);
  await phone.waitForFunction(()=>JSON.parse(render_game_to_text()).hand.kind==='fresh');
  const holding=await read(phone),first=square(holding,4,1),second=offset(first,38,0);
  await touch(c,'touchStart',[first]);await phone.waitForTimeout(190);await touch(c,'touchStart',[first,second]);
  await touch(c,'touchMove',[offset(first,-18,0),offset(second,18,0)]);await touch(c,'touchEnd',[]);
  const afterPan=await read(phone);
  assert.equal(afterPan.hand.kind,'fresh','Se puede buscar otra losa con el dado en la mano');
  assert.equal(afterPan.piezasDirigidas.lanzando,null);assert.equal(afterPan.direccion.revision,holding.direccion.revision);
  await phone.close();assert.deepEqual(errors,[]);
}
async function main(){
  assert.ok(root,'Indica la dirección del servidor de ensayo.');
  const browser=await chromium.launch();
  try{
    const pc=await browser.newPage({viewport:{width:1360,height:900}});
    const phone=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
    const errors=[];for(const p of [pc,phone])p.on('pageerror',e=>errors.push(e.message));
    await pc.goto(root+'/Master.html');await ready(pc);
    const {s,k}=Object.fromEntries(new URLSearchParams(new URL(pc.url()).hash.slice(1)));
    const url=root+'/api/salas/'+s,headers={Authorization:'Bearer '+k};
    const get=async()=>(await pc.request.get(url,{headers})).json();
    async function send(op,fields){
      const data={...fields,op,event:randomUUID(),rev:(await get()).rev},response=await pc.request.post(url,{headers,data});
      assert.equal(response.status(),200,await response.text());
    }
    const initial=await get(),enemy=initial.table.actors.find(a=>a.kind==='enemy'),originalPrint=await printGeometry(pc);
    await send('scene',{cols:24,rows:24,published:true});await send('move',{actor:'bran',x:11,y:11});await send('move',{actor:enemy.id,x:14,y:12});
    const rev=(await get()).rev;
    await phone.goto(root+'/Jugador.html#'+new URLSearchParams({s,k:initial.invitation}));await ready(phone);
    await pc.waitForFunction(rev=>JSON.parse(render_game_to_text()).direccion.revision>=rev,rev);
    const enlargedMapPrint=await printGeometry(pc);
    assert.ok(originalPrint.every((v,i)=>Math.abs(v-enlargedMapPrint[i])<.004),'Al pasar a 24 × 24 conservan su proporción el retrato, los dados, las armas y la vida');
    const base=await read(pc),origin=square(base,11,11),sheet=await pc.locator('#player-mat').boundingBox();
    const cursor={x:Math.floor(origin.x),y:Math.floor(origin.y)};
    await pc.mouse.move(cursor.x,cursor.y);await pc.mouse.wheel(0,-300);
    await pc.waitForFunction(()=>JSON.parse(render_game_to_text()).direccion.camara.aumento>2);
    await pc.mouse.wheel(0,-275);await pc.waitForFunction(()=>JSON.parse(render_game_to_text()).direccion.camara.aumento>4);
    const zoom=await read(pc),factor=zoom.direccion.camara.aumento;
    near(square(zoom,11,11),offset(cursor,(origin.x-cursor.x)*factor,(origin.y-cursor.y)*factor),'La rueda conserva la losa bajo el cursor');
    await panMouse(pc,origin,offset(origin,65,32));
    near(square(await read(pc),11,11),offset(square(zoom,11,11),65,32),'Arrastre central');
    const zoomedSheet=await pc.locator('#player-mat').boundingBox();
    followsTable(sheet,zoomedSheet,origin,square(await read(pc),11,11),factor,'La ficha de Bran comparte la proyección de las losas');
    assert.ok(zoomedSheet.y>900,'La ficha sale del encuadre al acercarse a Bran');
    assert.equal((await read(phone)).direccion.camara.aumento,1);assert.equal((await get()).rev,rev);
    const from=square(await read(pc),11,11),to=square(await read(pc),12,11);
    await pc.mouse.move(from.x,from.y);await pc.mouse.down();await pc.mouse.move(to.x,to.y,{steps:8});await pc.mouse.up();
    await phone.waitForFunction(()=>JSON.parse(render_game_to_text()).direccion.actores.some(a=>a.id==='bran'&&a.x===12));
    await screenshot(pc,'zoom-pc');

    const cdp=await phone.context().newCDPSession(phone),before=await read(phone),bran=square(before,12,11);
    const phoneMat=await phone.locator('#player-mat').boundingBox();
    // El primer dedo ya ha cogido la peana cuando entra el segundo.
    const second=offset(bran,55,0),middle=offset(bran,27.5,0);
    await touch(cdp,'touchStart',[bran]);await phone.waitForTimeout(175);await touch(cdp,'touchStart',[bran,second]);
    for(let n=1;n<=8;n++)await touch(cdp,'touchMove',[offset(bran,-n*7,0),offset(second,n*7,0)]);
    await touch(cdp,'touchEnd',[]);
    let mobile=await read(phone);assert.ok(mobile.direccion.camara.aumento>2.8,'Pellizco');
    assert.equal(mobile.direccion.revision,before.direccion.revision,'El pellizco sobre Bran no gasta el movimiento');
    const held=square(mobile,12,11);
    near(held,{x:middle.x+(bran.x-middle.x)*mobile.direccion.camara.aumento,y:bran.y},'Se amplía alrededor de los dedos');
    const a=offset(middle,-26,0),b=offset(middle,26,0);
    await touch(cdp,'touchStart',[a,b]);
    for(let n=1;n<=6;n++)await touch(cdp,'touchMove',[offset(a,-n*6,n*3),offset(b,-n*6,n*3)]);
    await touch(cdp,'touchEnd',[]);
    mobile=await read(phone);near(square(mobile,12,11),offset(held,-36,18),'Dos dedos recorren el mapa');
    followsTable(phoneMat,await phone.locator('#player-mat').boundingBox(),bran,square(mobile,12,11),mobile.direccion.camara.aumento,'Pellizco y recorrido de la ficha');
    const m=square(mobile,12,11),d=square(mobile,12,12);
    await touch(cdp,'touchStart',[m]);
    for(let n=1;n<=8;n++)await touch(cdp,'touchMove',[{x:m.x+(d.x-m.x)*n/8,y:m.y+(d.y-m.y)*n/8}]);
    await touch(cdp,'touchEnd',[]);
    await pc.waitForFunction(()=>JSON.parse(render_game_to_text()).direccion.actores.some(a=>a.id==='bran'&&a.x===12&&a.y===12));
    await screenshot(phone,'zoom-movil');
    await pc.locator('#md-spine').click();await pc.locator('#md-tab-escena').click();
    await pc.locator('[data-md-map-tool=measure]').click();
    const board=await read(pc),pa=square(board,10,11),pb=square(board,13,12);
    await pc.mouse.move(pa.x,pa.y);await pc.mouse.down();await pc.mouse.move(pb.x,pb.y,{steps:6});await pc.mouse.up();
    const ruler=(await read(pc)).direccion.medida;
    assert.deepEqual(ruler,{a:{x:10,y:11},b:{x:13,y:12}},'La regla toca las mismas losas que las peanas');
    await pc.locator('#md-spine').click();await pc.locator('#md-tab-escena').click();
    await pc.getByText('Niebla de guerra',{exact:true}).click();await pc.locator('[data-md-fog=hide]').click();
    await Promise.all([pc.waitForResponse(r=>r.url()===url&&r.request().method()==='POST'),pc.mouse.click(pa.x,pa.y)]);
    assert.ok((await get()).table.scene.fog.some(([x,y])=>x===10&&y===11),'Niebla en la losa visible');
    await pc.locator('#board').press('Escape');
    // Encuadramos la unión entre la madera y las losas para llevar un dado entre ambas.
    const closestToHand=state=>{
      const hand=state.bandeja[1],d=c=>Math.hypot(c.screen.x-hand.x,c.screen.y-hand.y);
      return state.cells.filter(c=>c.x>=2&&c.y>=2&&c.x<22&&c.y<22).reduce((a,c)=>d(c)<d(a)?c:a).screen;
    };
    await findOnTable(phone,cdp,state=>{
      const h=state.bandeja[1],c=closestToHand(state);return {x:(h.x+c.x)/2,y:(h.y+c.y)/2};
    });
    const framed=await read(phone),hand=framed.bandeja[1],release=closestToHand(framed);
    assert.ok(hand.x>0&&hand.x<390&&hand.y>0&&hand.y<844,'Bandeja visible tras recorrer la madera');
    assert.ok(release.y>80&&release.y<844,'Se puede soltar en la losa visible');
    await touch(cdp,'touchStart',[hand]);
    for(let n=1;n<=10;n++){await touch(cdp,'touchMove',[{x:hand.x+(release.x-hand.x)*n/10,y:hand.y+(release.y-hand.y)*n/10}]);await phone.waitForTimeout(18);}
    await touch(cdp,'touchEnd',[]);
    await phone.waitForFunction(()=>JSON.parse(render_game_to_text()).room.dice[1].value>0,null,{timeout:16000});
    await pc.waitForFunction(()=>JSON.parse(render_game_to_text()).room.dice[1].value>0);
    assert.deepEqual((await read(pc)).room.dice,(await read(phone)).room.dice,'Los dos puestos conservan las mismas caras');
    // Las esquinas siguen siendo alcanzables aun en el aumento máximo.
    await phone.locator('#visor-mapa summary').tap();
    const plus=phone.getByRole('button',{name:'Acercar la mesa'});
    while(await plus.isEnabled())await plus.tap();
    await phone.locator('#visor-mapa summary').tap();
    for(const [x,y] of [[0,0],[23,23]]){
      await findOnTable(phone,cdp,s=>square(s,x,y));
      const state=await read(phone),p=square(state,x,y),r=state.direccion.camara.marco;
      assert.ok(p.x>r.x&&p.x<r.x+r.w&&p.y>r.y&&p.y<r.y+r.h,'Esquina '+x+','+y);
    }
    await phone.locator('#visor-mapa summary').tap();
    await phone.getByRole('button',{name:'Ver la mesa completa'}).tap();
    near(square(await read(phone),0,0),square(before,0,0),'Recupera exactamente el encuadre inicial');
    await pc.locator('#board').focus();await pc.keyboard.press('0');
    near(square(await read(pc),0,0),square(base,0,0),'Atajo de encuadre');
    assert.deepEqual(errors,[]);await checkFurniture(browser);
    console.log('Verificados la ficha física, el cajón, los encajes, las peanas y los dados con la cámara compartida por toda la mesa y un encuadre independiente por puesto.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
