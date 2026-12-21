// La cubeta se mide en las mismas casillas que el patio. El origen de altura
// es su fondo. La boca, las colisiones y el corte de las caras comparten cota.
const spentTray=(()=>{
  const tray=$('spent-rail'),well=$('rail-dice'),pieces=new Map();
  const rim=.23,lining={lining:[89,62,43],wideLining:true,shadow:'#24150f'};
  let width=1.64,depth=.64;
  const physics=clothWell(pieces,contour,rim),simulation=physics.world;
  const deliveries=new Map(),departures=new Set();
  const carried=item=>departures.has(item.id)||heldDie?.source?.directedId===item.id||piezasDirigidas.lanzandoAccion(item.i);
  function contour(w,h){
    const k=Math.min(w*.12,h*.42),points=[];
    for(const [x,y,start] of [[w-k,k,-Math.PI/2],[w-k,h-k,0],[k,h-k,Math.PI/2],[k,k,Math.PI]]){
      for(let i=0;i<=4;i++){
        const a=start+i*Math.PI/8;points.push({x:x+k*Math.cos(a),y:y+k*Math.sin(a)});
      }
    }
    return points;
  }
  function fitWell(r=frameRect(well)){
    const tile=view.tile;
    if(!tile||r.w<1||r.h<1)return;
    width=r.w/tile;depth=r.h/(tile*view.q);physics.fit(width,depth);
  }
  function change(roll,target,x,y){
    const die=direccion.estado?.pool.find(p=>p.rollId===roll);
    if(!die)return Promise.resolve(false);
    return direccion.mandar('tray',{actor:'bran',roll,fromUse:die.use,target,x,y});
  }
  function add(i,d,id,flight=null){
    fitWell();
    const finish=d.finish||stockFinish(i),size=piezasDirigidas.dado('mesa:'+id)?.size||dieSize(d.s),body=diceBody(d.s,finish,size,.34);
    const button=document.createElement('button');button.type='button';button.dataset.index=i;
    button.setAttribute('aria-label','Coger d'+d.s+' de valor '+d.value+' de Gastados');
    button.title=button.getAttribute('aria-label');well.append(button);
    button.addEventListener('click',e=>{if(e.detail===0){const item=pieces.get(id);if(item)take(item,null);}});
    const landing=d.trayX??direccion.estado?.pool[i]?.trayX;
    const landingY=d.trayY??direccion.estado?.pool[i]?.trayY??.5;
    const item={id,i,sides:d.s,value:d.value,finish,size,body,button,landing,landingY,flight};
    const entry=deliveries.get(id);
    body.clothItem=item;physics.prepare(item);
    if(flight?.start.q&&flight.start.q.vmult(item.faceAxis).z>.55)body.quaternion.copy(flight.start.q);
    if(entry){
      const q=feltAttitude(item.sides,entry.from.q,true);
      if(q.vmult(item.faceAxis).z>.55)body.quaternion.copy(q);
    }
    if(!flight)simulation.addBody(body);
    physics.drop(item,entry?entry.x*width:width*(landing??(i+.5)/3),entry?entry.y*depth:depth*landingY,entry?.kick??0,entry?.side??0,entry?clamp(entry.from.z-frameSurfaceHeight()+rim-restingHeight(item,body.quaternion),.06,1.15):undefined);
    return item;
  }
  function arrive(i,d,from,delay){
    if(pieces.has(d.directedId)||!from)return;
    const delivery=deliveries.get(d.directedId);
    const start=delivery?.from||from;
    const q=physicalDieAttitude(d.sides,start.q||d.body.quaternion,view.portrait);
    const localQ=view.portrait?tetraMirrorTurn.mult(q):q;
    const flight=(delivery?.id===d.directedId||reduced.matches)&&!delay?null:{start:{...start,q:localQ.clone()},
      t:-delay,duration:reduced.matches?.01:.26};
    pieces.set(d.directedId,add(i,{s:d.sides,value:d.value,finish:d.finish},d.directedId,flight));
  }
  function sync(entries){
    const live=new Set();
    for(const {d,i,id=looseDice[i]?.directedId} of entries){
      if(!id||!d.value)continue;
      live.add(id);
      if(!pieces.has(id))pieces.set(id,add(i,d,id));
      const item=pieces.get(id);item.i=i;item.button.dataset.index=i;
      const landing=d.trayX??direccion.estado?.pool[i]?.trayX;
      const landingY=d.trayY??direccion.estado?.pool[i]?.trayY??.5;
      if((item.landing!==landing||item.landingY!==landingY)&&Number.isFinite(landing)){
        item.landing=landing;item.landingY=landingY;
        if(!deliveries.has(id)&&!carried(item))physics.drop(item,width*landing,depth*landingY);
      }
    }
    for(const [id,item] of pieces)if(!live.has(id)){
      item.button.remove();if(item.body.world)simulation.removeBody(item.body);pieces.delete(id);visualDirty=true;
    }
  }
  function moving(){return [...pieces.values()].some(d=>d.flight||d.body.world&&d.body.sleepState!==C.Body.SLEEPING);}
  function step(dt){
    if(!moving())return;
    for(const d of pieces.values())if(d.flight){
      d.flight.t+=dt;
      if(d.flight.t>=d.flight.duration){d.flight=null;simulation.addBody(d.body);d.body.wakeUp();}
    }
    physics.step(dt);
  }
  function dropPoint(client,h){
    if(!client||document.body.dataset.mostrador!=='bran')return null;
    if(rectHits(tray,client))return client;
    if(rectHits($('turn-stone'),client)||rectHits($('vital-rack'),client))return null;
    const r=tray.getBoundingClientRect(),radius=(h?.source?.size||.16)*view.tile*tableMagnification();
    if(!r.width)return null;
    function overlaps(p){
      const dx=Math.max(r.left-p.x,0,p.x-r.right),dy=Math.max(r.top-p.y,0,p.y-r.bottom);
      return Math.hypot(dx,dy)<=Math.max(8,Math.min(radius*.87,r.height*.45));
    }
    if(overlaps(client))return client;
    // Un agarre en una esquina puede dejar el centro visible sobre el labio.
    const m=h?.models?.[0];
    if(!m)return null;
    const face=tableScreen(m.x,m.y,m.z),board=canvas.getBoundingClientRect();
    const visible={x:face.x+board.left,y:face.y+board.top};
    return distance(visible,client)<=radius*1.6&&overlaps(visible)?visible:null;
  }
  function inside(client,h){return !!dropPoint(client,h);}
  function coordinates(client){
    const r=well.getBoundingClientRect();
    return {x:clamp((client.x-r.left)/r.width,0,1),y:clamp((client.y-r.top)/r.height,0,1)};
  }
  async function deposit(h,client,gesture,loose=false){
    if(!h.source?.directedId||!direccion.esMaster)return;
    const landing=dropPoint(client,h);if(!landing)return;
    const r=localBox(well),entry={...coordinates(landing),id:h.source.directedId,from:{...h.models[0],q:h.models[0].q.clone()},
      kick:clamp((gesture.vx||0)*width/r.w,-3,3),side:clamp((gesture.vy||0)*depth/r.h,-1,1)};
    deliveries.set(entry.id,entry);
    const item=pieces.get(entry.id);
    if(item){
      const q=feltAttitude(item.sides,entry.from.q,true);
      item.body.quaternion.copy(q);
      physics.drop(item,width*entry.x,depth*entry.y,entry.kick,entry.side,Math.max(.06,entry.from.z-frameSurfaceHeight()+rim-restingHeight(item,q)));
    }
    try{
      const ok=loose?await direccion.mandar('putdie',{actor:'bran',roll:entry.id,trayX:entry.x,trayY:entry.y}):
        await change(entry.id,'spent',entry.x,entry.y);
      if(!ok&&item&&deliveries.get(entry.id)===entry)physics.drop(item,width*(item.landing??.5),depth*item.landingY);
    }finally{if(deliveries.get(entry.id)===entry)deliveries.delete(entry.id);}
  }
  function departing(id,promise){
    if(!pieces.has(id))return promise;
    departures.add(id);
    return promise.finally(()=>{departures.delete(id);visualDirty=true;});
  }
  function mouth(r){
    return contour(r.w/view.tile,r.h/(view.tile*view.q)).map(p=>({x:r.x+p.x*view.tile,y:r.y+p.y*view.tile*view.q}));
  }
  function mountApron(frame,frameBox,origin){
    for(const shape of frame.spentApron||[])frame.removeShape(shape);
    const shoulders=classFrameOutline(frameBox,view.deskScale).slice(5,-3);
    if(!shoulders.length)return;
    const height=frameSurfaceHeight(),outer=pocketOnFrame(shoulders,height,0,origin).mouth;
    const opening=mouth(frameRect(well)).map(p=>({x:p.x,y:Math.max(shoulders[0].y+.01,p.y)}));
    const hole=pocketOnFrame(opening,height,0,origin).mouth,bounds=cardBox(outer);
    const base=.012;
    frame.spentApron=fillSocketDeck(frame,bounds,[hole],.055,.11-base,outer);
    const floor=cardBox(hole),bottom=new C.Box(vec(floor.width/2,floor.height/2,base/2));
    frame.addShape(bottom,vec(floor.x+floor.width/2,floor.y+floor.height/2,-.055+base/2));
    frame.spentApron.push(bottom);
  }
  function paintWell(g){
    const r=frameRect(well);if(r.w<1||r.h<1)return;
    const lip=mouth(r),drop=recessProjection(rim),cloth=dyedLining(lining),u=view.deskScale;
    g.save();trace(g,lip);g.strokeStyle='#cba67c9e';g.lineWidth=2*u;g.stroke();g.clip();
    // Una sola tira de paño tapiza la pared curva, sin costuras entre caras.
    g.drawImage(cloth,r.x,r.y,r.w,r.h);
    const wall=g.createLinearGradient(0,r.y,0,r.y+drop);
    wall.addColorStop(0,'#20130de5');wall.addColorStop(.30,'#322119aa');wall.addColorStop(.78,'#ab856028');wall.addColorStop(1,'#362218b8');
    g.fillStyle=wall;g.fillRect(r.x,r.y,r.w,r.h);
    const floor=lip.map(p=>({x:p.x,y:p.y+drop}));
    g.save();trace(g,floor);g.clip();paintLinedFloor(g,cardBox(floor),cloth,lining.shadow);
    const shade=g.createLinearGradient(0,r.y+drop,0,r.y+drop+r.h*.42);
    shade.addColorStop(0,'#281a11a8');shade.addColorStop(1,'#281a1100');
    g.fillStyle=shade;g.fillRect(r.x,r.y+drop,r.w,r.h);shadeRecessFloor(g,floor,drop);g.restore();
    trace(g,lip);g.strokeStyle='#302015ab';g.lineWidth=1.6*u;g.stroke();g.restore();
    printFrame(g,$('rail-name'),{align:'center'});
  }
  function position(item,r){
    const p=item.body.position,s=view.tile;
    return {x:r.x+p.x*s,y:r.y+(p.y*view.q+(rim-p.z)*view.lift)*s};
  }
  function paintDie(item,p,q=item.body.quaternion,above=null){
    const size=view.tile*item.size;
    drawPoly(ctx,item.sides,q,size,p.x,p.y,item.finish,
      v=>({x:v.x*size,y:(v.y*view.q-v.z*view.lift)*size}),vec(0,view.lift,view.q),'normal',above);
  }
  function paint(){
    if(!pieces.size)return;
    const r=frameRect(well);if(r.w<1||r.h<1)return;
    fitWell(r);
    const lip=mouth(r);
    ctx.save();trace(ctx,lip);ctx.clip();
    for(const item of pieces.values()){
      if(carried(item)||item.flight)continue;
      const p=item.body.position;
      castDieOnFelt(ctx,item,item.body.quaternion,{x:r.x+p.x*view.tile,y:r.y+(p.y*view.q+rim*view.lift)*view.tile},p.z);
    }
    ctx.restore();
    for(const item of [...pieces.values()].sort((a,b)=>(a.body.position.y-b.body.position.y)*view.lift+(a.body.position.z-b.body.position.z)*view.q)){
      if(carried(item)||item.flight)continue;
      const p=position(item,r),z=item.body.position.z,size=item.size*view.tile;
      ctx.save();trace(ctx,lip);ctx.clip();
      paintDie(item,p);ctx.restore();
      // Sólo sobresale del canto la parte del poliedro que está sobre la boca.
      paintDie(item,p,item.body.quaternion,(rim-z)/item.size);
      ctx.save();trace(ctx,lip);ctx.clip();physics.shadeFaces(ctx,item,p);ctx.restore();
      if(item.button===document.activeElement&&item.button.matches(':focus-visible')){
        ctx.save();ctx.strokeStyle='#e7cc94';ctx.lineWidth=view.deskScale;
        ctx.beginPath();ctx.ellipse(p.x,p.y,size*1.12,size*.98,0,0,tau);ctx.stroke();ctx.restore();
      }
      const left=clamp(item.body.position.x/width*100-100/6,0,200/3).toFixed(1)+'%';
      if(item.button.style.left!==left)item.button.style.left=left;
    }
  }
  function paintHeld(){
    for(const item of pieces.values())if(item.flight&&item.flight.t>=0){
      const {start,t,duration}=item.flight,end=position(item,frameRect(well));
      const from=project(start.x,start.y,start.z),u=ease(clamp(t/duration,0,1));
      const arc=reduced.matches?0:Math.sin(Math.PI*u)*Math.min(view.tile*.37,distance(from,end)*.19);
      paintDie(item,{x:mix(from.x,end.x,u),y:mix(from.y,end.y,u)-arc},
        start.q.slerp(item.body.quaternion,u,new C.Quaternion()));
    }
  }
  function originFor(d){
    const item=pieces.get(d.directedId);if(!item)return null;
    const r=frameRect(well),p=position(item,r),top=frameSurfaceHeight(),z=top+item.body.position.z-rim;
    return {...ground(p.x,p.y+recessProjection(z)),z,q:feltAttitude(d.sides,item.body.quaternion,false).clone(),
      scale:1,rim:top,mouth:mouth(r)};
  }
  function take(item,event){
    const source=piezasDirigidas.dado('mesa:'+item.id);
    if(!source||source.directedId!==item.id||heldDie||flight)return false;
    const p=event?localCenter(event):screenPoint(position(item,frameRect(well)));
    pick(item.i==null?'mesa:'+item.id:'stock'+item.i,p,event?.pointerId??null,true,event?.timeStamp??performance.now(),originFor(source));
    if(!heldDie)return false;
    const b=item.body;
    if(b.world)simulation.removeBody(b);
    heldDie.releasePocket=()=>{if(!b.world&&pieces.get(item.id)===item)simulation.addBody(b);};
    if(event){handBar.setPointerCapture(event.pointerId);event.preventDefault();event.stopImmediatePropagation();}
    return true;
  }
  function recoger(e){
    if(!masterPrototype||!pieces.size||heldDie||flight||!e.isPrimary||e.button!==0)return false;
    const p=tablePoint(localCenter(e)),r=frameRect(well);
    const hits=[...pieces.values()].filter(d=>!d.flight).map(item=>({item,dist:distance(position(item,r),p)}))
      .filter(({item,dist})=>dist<=Math.max(13*view.deskScale,item.size*view.tile*1.2)).sort((a,b)=>a.dist-b.dist);
    return !!hits.length&&take(hits[0].item,e);
  }
  for(const event of ['focusin','focusout'])tray.addEventListener(event,()=>{visualDirty=true;});
  function summary(){
    const r=frameRect(well);
    return [...pieces.values()].map(d=>({index:d.i,id:d.id,value:d.value,...d.body.position,size:d.size,rim,face:reading(d,false).value,atRest:d.body.sleepState===C.Body.SLEEPING,screen:screenPoint(position(d,r))}));
  }
  return {depth:rim,sync,arrive,step,moving,mountApron,paintWell,paint,paintHeld,originFor,hit:inside,coordinates,recoger,deposit,departing,isDeparting:id=>departures.has(id),summary};
})();
