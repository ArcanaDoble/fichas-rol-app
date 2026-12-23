// Un dado en la mano conserva la orientación de salida y el punto donde se agarró.
const settlingDice=new Map();
let lastCastDie=null;
const dieSize=s=>playerView?(s===8?.255:s===4?.25:.24):(s===8?.35:s===4?.335:.327);
function restingHeight(d,q){return -Math.min(...collisionHull(d.sides).vertices.map(v=>q.vmult(v).z*d.size));}
function deferredDie(d){
  const motion=settlingDice.get(d);
  return motion&&!motion.drop;
}
function diePose(d){
  const m=settlingDice.get(d),b=d.body,p=b.position;
  if(m?.drop)return {x:p.x+m.drop.x,y:p.y+m.drop.y,z:p.z,q:m.q,scale:m.scale};
  return m||{...p,q:b.quaternion,scale:1};
}
function heldModelFor(d){
  if(!heldDie||!d)return null;
  return heldDie.source===d?heldDie.models[0]:(heldDie.gathering||heldDie.strikeModels)?.get(d);
}
function shapeOf(sides,finish,value,q,where,size=dieSize(sides)){
  return {sides,finish,value,size,x:where.x,y:where.y,z:where.z,q:q.clone(),level:q.clone(),vx:0,vy:0,vz:0,
    pitch:0,roll:0,yaw:0,scale:1};
}
// Al girar el dispositivo cambia la base del mapa. Convertimos las poses que
// ya existen, también las de un dado en la mano o camino de un encaje.
function reorientRoomDice(){
  const converted=new Set();
  function turn(q,sides){
    if(q&&!converted.has(q)){converted.add(q);q.copy(physicalDieAttitude(sides,q,true));}
  }
  function turnSpin(v){if(v&&!converted.has(v)){converted.add(v);v.x=-v.x;v.z=-v.z;}}
  const dice=new Set([...looseDice,...(flight?.dice||[]),...(flight?.peers||[]),...settlingDice.keys(),lastCastDie,heldDie?.source]);
  if(partidaDirigida)for(const d of piezasDirigidas.resultados())dice.add(d);
  if(fitTable){
    for(const d of [...physicalGearDice.values(),...enemyDice])dice.add(d);
    if(sweepVariant)for(const d of sweepPieces())dice.add(d);
    for(const [key,m] of seatDiceMotions)turn(m.q,physicalGearDice.get(key).sides);
    if(guard){
      const jobs=[...guard.queue,...guard.excess,guard.strike?.job];
      for(const job of jobs)if(job)turn(job.q,job.d.sides);
    }
  }
  for(const d of dice){
    if(!d)continue;
    const b=d.body;
    for(const q of [b.quaternion,b.previousQuaternion,b.interpolatedQuaternion])turn(q,d.sides);
    turnSpin(b.angularVelocity);turnSpin(b.torque);b.aabbNeedsUpdate=true;b.updateInertiaWorld(true);d.stamp=null;
  }
  for(const m of [...settlingDice.values(),...(heldDie?.models||[])]){turn(m.q,m.sides);turn(m.level,m.sides);}
  for(const [i,m] of reserveMotions)if(looseDice[i])turn(m.q,looseDice[i].sides);
  if(heldDie?.original){turn(heldDie.original.q,heldDie.source.sides);turnSpin(heldDie.original.spin);}
  flight?.supportRest?.clear();
}
function inputModels(h,fromBoard,item){
  const source=h.kind==='strike'?sweep.attack.results[h.index].die:h.kind==='stock'?looseDice[h.index]:h.kind==='fresh'?reserveCloth.model(h.index):h.kind==='result'?(partidaDirigida?piezasDirigidas.dado(h.key):fitTable&&h.key.startsWith('rival')?enemyDice[Number(h.key.slice(5))]:lastCastDie):null;
  const start=tablePoint(h.start);
  const entries=h.kind==='round'?[...$('dice').children].filter(b=>getAction(b.dataset.item)==='round'):playerView&&h.kind==='sword'?[...item.querySelectorAll('canvas')]:[item];
  let reference;
  const models=entries.map((entry,i)=>{
    const sides=source?.sides||(h.kind==='fresh'?room.dice[h.index].s:h.kind==='round'?room.dice[i].s:h.kind==='sword'?(fitTable?activeSet().sides:8):4);
    const finish=source?.finish||(h.kind==='fresh'?stockFinish(h.index):h.kind==='round'?stockFinish(i):h.kind==='sword'?(entry?.dataset.finish||'steel'):'rust');
    const value=source?.value||(sides===6?5:sides),inCradle=fitTable&&h.kind==='round';
    const motion=source&&settlingDice.get(source);
    let q=source?(!motion?.drop&&motion?.level||source.body.quaternion):inCradle?dockedAttitude(sides,value,view.portrait):placedAttitude(sides,value,view.portrait);
    let pos;
    if(h.pocket||h.kind==='fresh'){
      pos=h.pocket||{...reservePocket(traySlots()[h.index],{sides,size:dieSize(sides)},value),...reserveCloth.pose(h.index)};
      q=pos.q;
    }else if(fromBoard){
      const inReserve=playerView&&h.kind==='stock'&&room.reserved.has(h.index);
      pos=inReserve?seatPose(h.index):diePose(source);
      if(fitTable&&inReserve)q=pos.q;
    }
    else{
      const piece=playerView&&(entry.matches('.piece-model')?entry:entry.querySelector('.piece-model'));
      const r=(piece||entry).getBoundingClientRect();
      const pt=inCradle?cradleCenter(traySlots()[i],sides,value,dieSize(sides)):tablePoint({x:r.x+r.width/2,y:r.y+r.height*(piece ? .5 : .4)});
      const z=playerView?restingHeight({sides,size:dieSize(sides)},q)+(inCradle?frameSurfaceHeight():0):.16;
      const xy=ground(pt.x,pt.y+z*view.tile*view.lift);pos={...xy,z};
    }
    const m=shapeOf(sides,finish,value,q,pos,source?.size);
    if(fromBoard){m.q=pos.q.clone();m.scale=pos.scale;settlingDice.delete(source);}
    m.floor=restingHeight(m,m.level);m.stageSize=fromBoard?1:Math.min(1,23/(view.tile*m.size));m.scale=fromBoard?m.scale:m.stageSize;
    if(playerView&&!fromBoard)m.scale=m.stageSize=1;
    if(masterPrototype&&pos.mouth)markDieExtraction(m,pos);
    if(h.kind==='round'?i===h.index:!reference)reference=m;
    return m;
  });
  const ref=reference||models[0],center=project(ref.x,ref.y);
  h.grab={x:start.x-center.x,y:start.y-center.y};
  const face=project(ref.x,ref.y,ref.z),r=view.tile*ref.size;
  h.gripBias={x:clamp((start.x-face.x)/r,-.85,.85),y:clamp((start.y-face.y)/r,-.85,.85)};
  for(const m of models){m.dx=m.x-ref.x;m.dy=m.y-ref.y;}
  h.models=models;h.source=source;h.fromBoard=fromBoard;
  if(source&&fromBoard&&!h.pocket&&!room.reserved.has(h.index))touchTableWith(h);
}
function gripTarget(h,local){
  return ground(local.x-h.grab.x,local.y-h.grab.y);
}
function markDieExtraction(m,pocket){
  const z=pocket.rim+restingHeight(m,m.q)+.031;
  if(m.z<z-.002)m.extraction={pocket,start:m.z,end:z,t:0};
}
function liftDieFromPocket(h,pocket){markDieExtraction(h.models[0],pocket);}
function animateGrip(dt){
  const h=heldDie;
  if(h?.models){
    const p=gripTarget(h,tablePoint(h.latest)),k=1-Math.exp(-dt*17),calm=reduced.matches;
    const cradleFloor=fitTable&&h.kind==='round'&&rectHits(weaponMat,h.latest)?frameSurfaceHeight():0;
    const atChest=partidaDirigida&&bancoDados.at(tablePoint(h.latest));
    let sharedFloor;
    if(atChest)sharedFloor=Math.max(bancoDados.height(),placeUnderPointer(tablePoint(h.latest),h.source?.body).z);
    else if(h.gathering)sharedFloor=carryHeight(h.models[0],p);
    for(const m of h.models){
      if(m.extraction){
        const lift=m.extraction,t=clamp((lift.t+=dt)/(calm?.034:.088),0,1);
        m.z=mix(lift.start,lift.end,ease(t));
        if(t===1)m.extraction=null;
        continue;
      }
      const isGear=h.kind==='gear'&&!h.gathering;
      const finger=isGear?tablePoint(h.latest):null;
      const goal=isGear?ground(finger.x-h.surfaceGrip.x,finger.y-h.surfaceGrip.y+m.z*view.tile*view.lift):p;
      springAxis(m,'x',goal.x+m.dx,540,36,dt);springAxis(m,'y',goal.y+m.dy,540,36,dt);
      const lift=playerView?(calm?.045:.15):h.fromBoard?(calm?.17:.32):(calm?.20:view.portrait?.64:.50);
      const rest=sharedFloor??(isGear?placeUnderPointer(finger,h.source.body).z:fitTable&&h.source&&h.moved?carryHeight(m,p):cradleFloor);
      const clearance=atChest&&!calm?.34:fitTable&&h.source&&h.moved?Math.max(lift,.23):lift;
      springAxis(m,'z',m.floor+clearance+rest,340,28,dt);
      const vel=oriented(m.vx,m.vy),factor=calm?.2:1;
      m.pitch=mix(m.pitch,clamp(.075*vel.y+h.gripBias.y*.2,-.48,.48)*factor,k);
      m.roll=mix(m.roll,clamp(-.075*vel.x-h.gripBias.x*.23,-.48,.48)*factor,k);
      m.yaw=mix(m.yaw,clamp((vel.x*h.gripBias.y-vel.y*h.gripBias.x)*.030,-.28,.28)*factor,k);
      const world=oriented(m.pitch,m.roll),tilt=new C.Quaternion();
      tilt.setFromEuler(world.x,world.y,m.yaw);tilt.mult(m.level,m.q);
      const scale=playerView?1:calm?1.04:view.portrait?1.24:1.16;
      m.scale=mix(m.scale,scale,k);
    }
  }
  for(const [die,m] of settlingDice){
    if(m.drop){
      const damp=Math.exp(-dt*27);
      m.drop.x*=damp;m.drop.y*=damp;m.drop.time-=dt;
      m.q.slerp(die.body.quaternion,1-damp,m.q);m.scale=mix(m.scale,1,1-damp);
      if(m.drop.time<=0)settlingDice.delete(die);
      continue;
    }
    springAxis(m,'x',die.body.position.x,260,28,dt);springAxis(m,'y',die.body.position.y,260,28,dt);
    m.vz-=19*dt;m.z+=m.vz*dt;
    if(m.z<=m.floor){m.z=m.floor;
      if(m.vz<-.68){soundOfDie('stone',-m.vz/Math.sqrt(22*.34),die.body,null,roomDiePan(m));m.vz=reduced.matches?0:-m.vz*.23;}
      else m.vz=0;
    }
    m.q.slerp(m.level,1-Math.exp(-dt*22),m.q);m.scale=mix(m.scale,1,1-Math.exp(-dt*22));
    if(m.z===m.floor&&m.vz===0&&distance(m,die.body.position)<.006)settlingDice.delete(die);
  }
  stepTableHandling(dt);
}
function setDown(h,p,undo=false){
  const d=h.source,m=h.models[0];if(!d)return;
  if(fitTable&&undo&&d.tablePlaced){settlingDice.delete(d);d.body.wakeUp();visualDirty=true;return;}
  if(fitTable&&!undo){d.tablePlaced=false;d.sheet=null;d.body.collisionFilterGroup=1;}
  const dest=undo?copy(d.body.position):safeDieSpot(p,d);
  const level=undo?d.body.quaternion.clone():m.level.clone();
  if(!undo){
    const twist=new C.Quaternion();twist.setFromAxisAngle(up,m.yaw);twist.mult(level,level);
  }
  d.body.quaternion.copy(level);d.body.position.set(dest.x,dest.y,restingHeight(d,level));d.body.sleep();
  Object.assign(m,{level,floor:d.body.position.z,vz:Math.min(m.vz,0),vx:m.vx*.22,vy:m.vy*.22});
  settlingDice.set(d,m);visualDirty=true;
}
function safeDieSpot(p,die){
  const origin={x:clamp(p.x,-.13,columns-.87),y:clamp(p.y,-.13,rows-.87)};
  const radius=die.size*.88;
  const circles=[{...atRest('hero'),r:sizes.hero*.46},...(health?[{...atRest('foe'),r:sizes.foe*.46}]:[])];

  if(sweepVariant&&sweep.foes[1-sweep.active].hp)circles.push({...sweepOtherPose(),r:sizes.foe*.46});
  if(playerView)for(const i of room.reserved){if(looseDice[i]!==die)circles.push({...seatPose(i),r:looseDice[i].size});}
  for(const d of [...visibleStock(),...resultDice()]){
    if(d!==die)circles.push({...d.body.position,r:d.size*.90});
  }
  function fits(c){return c.x>=-.17&&c.x<=columns-.83&&c.y>=-.17&&c.y<=rows-.83&&circles.every(v=>distance(c,v)>v.r+radius);}
  if(fits(origin))return origin;
  for(let ring=1;ring<=Math.ceil(Math.max(columns,rows)/.13);ring++){
    for(let n=0;n<24;n++){
      const a=n*tau/24,c={x:origin.x+Math.cos(a)*ring*.13,y:origin.y+Math.sin(a)*ring*.13};
      if(fits(c))return c;
    }
  }
  return origin;
}
function dieEye(){return view.portrait?vec(-view.lift,0,view.q):vec(0,view.lift,view.q);}
function displayDie(g,d,q,p,s,above=null){
  const fixed=g===ctx&&!d.remote&&(d.isSample||d.body&&!settlingDice.has(d)&&(!d.body.world||d.body.type===C.Body.KINEMATIC||d.body.sleepState===C.Body.SLEEPING));
  if(fixed){
    const extent=Math.ceil(s+2),dpi=tableTextureDpi(2*extent,2*extent,640*640);
    const key=[view.portrait,dpi,s,q.x,q.y,q.z,q.w,above==null?'full':above.toFixed(6)].join('/');
    const cache=above==null?'stamp':'stampAbove';
    if(d[cache]?.key!==key){
      const tile=document.createElement('canvas');
      tile.width=tile.height=Math.ceil(2*extent*dpi);
      const cg=tile.getContext('2d');cg.scale(dpi,dpi);paintDieAt(cg,d,q,{x:extent,y:extent},s,'normal',above);
      d[cache]={key,tile,extent};
    }
    const {tile}=d[cache];g.drawImage(tile,p.x-extent,p.y-extent,tile.width/dpi,tile.height/dpi);return;
  }
  paintDieAt(g,d,q,p,s,'normal',above);
}
function paintDieAt(g,d,q,p,s,marks='normal',above=null){
  const portrait=view.portrait,pose=physicalDieAttitude(d.sides,q,portrait);
  drawPoly(g,d.sides,pose,s,p.x,p.y,d.finish,v=>({
    x:(portrait?v.y:v.x)*s,y:((portrait?-v.x:v.y)*view.q-v.z*view.lift)*s
  }),dieEye(),marks,above);
}
function dieShadow(g,x,y,z,r,height=0){
  const base=project(x,y,height),lift=Math.max(0,z-height-r*.55),size=view.tile*r;
  g.save();g.translate(base.x+size*.09+view.tile*lift*.23,base.y+size*.12+view.tile*lift*.17);
  g.scale(size*(1.15+lift*.28),size*view.q*(.84+lift*.26));
  const shadow=g.createRadialGradient(0,0,0,0,0,1.17);
  shadow.addColorStop(0,'rgba(11,15,12,'+clamp(.57-lift*.35,.12,.57)+')');
  shadow.addColorStop(.52,'rgba(16,20,16,'+clamp(.35-lift*.20,.06,.35)+')');shadow.addColorStop(1,'rgba(10,12,9,0)');
  g.fillStyle=shadow;g.fillRect(-1.2,-1.2,2.4,2.4);g.restore();
}
function addHeldDice(items){
  for(const m of heldDie.models){
    const radius=m.size*m.scale,screen=project(m.x,m.y,m.z);
    items.push({die:m,diePose:m,sides:m.sides,radius,depth:project(m.x,m.y).y+m.z*view.tile*view.lift,
      topZ:m.z+radius,draw:()=>{
        if(m.extraction)paintPocketDie(ctx,m,m,m.extraction.pocket);
        else paintDieAt(ctx,m,m.q,screen,radius*view.tile);
      }});
  }
}
function paintInHand(){
  const h=heldDie;if(!h?.models?.length)return;
  const rect=canvas.getBoundingClientRect(),dpr=view.dpr;
  const views=h.models.map(m=>({m,p:project(m.x,m.y,m.z),s:view.tile*m.size*m.scale})).sort((a,b)=>a.p.y-b.p.y);
  const left=Math.floor(Math.min(...views.map(v=>v.p.x-v.s-2))),top=Math.floor(Math.min(...views.map(v=>v.p.y-v.s-2)));
  const w=Math.ceil(Math.max(...views.map(v=>v.p.x+v.s+2))-left),height=Math.ceil(Math.max(...views.map(v=>v.p.y+v.s+2))-top);
  const pad=handSprite;
  if(pad.width!==Math.ceil(w*dpr))pad.width=Math.ceil(w*dpr);
  if(pad.height!==Math.ceil(height*dpr))pad.height=Math.ceil(height*dpr);
  pad.style.width=w+'px';pad.style.height=height+'px';pad.style.transform='translate('+Math.round(rect.x+left)+'px,'+Math.round(rect.y+top)+'px)';
  const g=pad.getContext('2d');g.setTransform(dpr,0,0,dpr,-left*dpr,-top*dpr);g.clearRect(left,top,w+1,height+1);
  views.forEach(({m,p,s})=>displayDie(g,m,m.q,p,s));
}
