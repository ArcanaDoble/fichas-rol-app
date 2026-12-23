let flight=null,heldDie=null,looseDice=[],handlingTable=null;
function criticalDie(sides,root=null){return {sides,finish:'critical',origin:'Crítico',root};}
function resultDice(){
  if(partidaDirigida){
    return piezasDirigidas.resultados();
  }
  const results=fitTable?enemyDice.filter(d=>d.pressureLeft>0):[];
  if(lastCastDie&&!results.includes(lastCastDie))results.push(lastCastDie);
  return results;
}
function roomDiePan(p){return (2*project(p.x,p.y,p.z).x/view.w-1)*.72;}
function boardDiePosition(p,die){
  const margin=die.size+.02;
  return {x:clamp(p.x,-.5+margin,columns-.5-margin),y:clamp(p.y,-.5+margin,rows-.5-margin)};
}
function containBoardDie(body){
  if(body.tableDie?.sheet)return;
  if(body.tableDie?.onWood){
    const bounds=tableRoomBounds(),p=body.position,r=body.boundingRadius;
    const x=clamp(p.x,bounds.minX+r,bounds.maxX-r),y=clamp(p.y,bounds.minY+r,bounds.maxY-r);
    if(x!==p.x){p.x=x;body.velocity.x*=-.30;body.aabbNeedsUpdate=true;}
    if(y!==p.y){p.y=y;body.velocity.y*=-.30;body.aabbNeedsUpdate=true;}
    return;
  }
  const p=body.position,r=body.boundingRadius,right=columns-.5,bottom=rows-.5;
  if(p.x-r>=-.5&&p.x+r<=right&&p.y-r>=-.5&&p.y+r<=bottom)return;
  if(body.aabbNeedsUpdate)body.updateAABB();
  const {lowerBound:low,upperBound:high}=body.aabb;
  // Las paredes resuelven el choque. La envolvente corrige lo que atravesó el canto durante este paso.
  const dx=Math.max(0,-.5-low.x)+Math.min(0,right-high.x);
  const dy=Math.max(0,-.5-low.y)+Math.min(0,bottom-high.y);
  if(!dx&&!dy)return;
  p.x+=dx;p.y+=dy;body.aabbNeedsUpdate=true;
  if(body.velocity.x*dx<0)body.velocity.x*=-.30;
  if(body.velocity.y*dy<0)body.velocity.y*=-.30;
}
function dieWorld(){
  if(fitTable&&commonWorld)return commonWorld;
  const world=diceWorld(22,false);
  listenToDice(world,'stone',.34,roomDiePan);
  function plane(position,normal){
    const body=new C.Body({mass:0,shape:new C.Plane(),position,material:normal.z?floorMaterial:railMaterial});
    if(fitTable&&!normal.z){body.tableWall=true;body.collisionFilterGroup=2;body.collisionFilterMask=1|shardGroup;}
    body.quaternion.setFromVectors(up,normal);world.addBody(body);
  }
  plane(vec(0,0,0),up);
  plane(vec(-.48,0,0),vec(1,0,0));plane(vec(columns-.52,0,0),vec(-1,0,0));
  plane(vec(0,-.48,0),vec(0,1,0));plane(vec(0,rows-.52,0),vec(0,-1,0));
  for(const role of (partidaDirigida?[]:sweepVariant?['hero','foe','otherFoe']:['hero','foe'])){
    if(role==='foe'&&!health&&!sweepVariant)continue;
    const baseRole=role==='otherFoe'?'foe':role;
    const p=role==='otherFoe'?sweepOtherPose():atRest(role),r=radius*coinScale(baseRole);
    const coin=new C.Body({mass:0,shape:new C.Cylinder(r*.94,r,.14*sizes[baseRole],16),position:vec(p.x,p.y,.07*sizes[baseRole]),material:railMaterial});
    if(fitTable){coin.type=C.Body.KINEMATIC;coin.tableRole=role;tokenSupports.set(role,coin);}
    coin.quaternion.setFromAxisAngle(vec(1,0,0),Math.PI/2);world.addBody(coin);
  }
  if(fitTable)installWoodWorld(world);
  return world;
}
function tableBystanders(world,held){
  const pieces=[...new Set([...visibleStock(),...(fitTable?gearOnMap():[]),...resultDice(),...(sweepVariant?sweepPieces():[])])].filter(d=>d!==held&&!heldModelFor(d)&&!d.sweepSeated&&!d.markerPending&&(!d.sheet?.drawer||!!sheetLeafBounds));
  for(const d of pieces){
    const b=d.body,m=settlingDice.get(d);
    if(m&&!m.drop){b.position.set(m.x,m.y,m.z);b.quaternion.copy(m.level);settlingDice.delete(d);b.wakeUp();}
    if(b.world)b.world.removeBody(b);
    // Un resultado ya asignado puede deslizarse y girar sobre su cara de apoyo.
    b.angularFactor.set(0,0,1);b.angularVelocity.x=b.angularVelocity.y=0;
    b.aabbNeedsUpdate=true;world.addBody(b);
  }
  return pieces;
}
function releaseContactTable(){
  if(!handlingTable)return;
  for(const d of handlingTable.peers)handlingTable.world.removeBody(d.body);
  handlingTable=null;
}
function touchTableWith(h){
  if(fitTable)return;
  if(lootWorld&&h.source===lastCastDie)return;
  releaseContactTable();
  const world=dieWorld(),source=h.source,peers=tableBystanders(world,source);
  if(!peers.length)return;
  const proxy=diceBody(source.sides,source.finish,source.size,.34),m=h.models[0];
  proxy.type=C.Body.KINEMATIC;proxy.allowSleep=false;proxy.position.set(m.x,m.y,m.z);proxy.quaternion.copy(m.q);
  world.addBody(proxy);handlingTable={source,world,peers,proxy};
}
function stepTableHandling(dt){
  if(!handlingTable)return;
  const {source,world,peers,proxy}=handlingTable;
  const pose=heldDie?.source===source?heldDie.models[0]:settlingDice.get(source);
  if(pose&&proxy.world){
    const pos=proxy.position;
    const dx=pose.x-pos.x,dy=pose.y-pos.y,dz=pose.z-pos.z;
    const gain=Math.min(1/dt,9/Math.max(.001,Math.hypot(dx,dy,dz)));
    proxy.velocity.set(dx*gain,dy*gain,dz*gain);
    proxy.quaternion.copy(pose.q);proxy.aabbNeedsUpdate=true;
  }else if(proxy.world)world.removeBody(proxy);
  world.step(dt);visualDirty=true;
  if(!pose&&peers.every(d=>d.body.sleepState===C.Body.SLEEPING))releaseContactTable();
}
function spin(body){
  const u=Math.random(),a=Math.random()*tau,b=Math.random()*tau;
  body.quaternion.set(Math.sqrt(1-u)*Math.sin(a),Math.sqrt(1-u)*Math.cos(a),Math.sqrt(u)*Math.sin(b),Math.sqrt(u)*Math.cos(b));
}
// Si se suelta encima de otra pieza, apoyamos el dado sobre ella antes de darle
// velocidad. Así el solver no añade un segundo impulso para separar dos sólidos.
function clearThrowOrigin(body,world){
  const obstacles=world.bodies.filter(b=>b.shapes[0] instanceof C.ConvexPolyhedron);
  for(const b of obstacles)if(b.aabbNeedsUpdate)b.updateAABB();
  obstacles.sort((a,b)=>a.aabb.upperBound.z-b.aabb.upperBound.z);
  body.updateAABB();
  for(const b of obstacles){
    if(!body.aabb.overlaps(b.aabb))continue;
    if(!body.shapes[0].findSeparatingAxis(b.shapes[0],body.position,body.quaternion,b.position,b.quaternion,vec(0,0,0)))continue;
    body.position.z+=b.aabb.upperBound.z-body.aabb.lowerBound.z+.002;
    body.updateAABB();
  }
}
function fling(specs,gesture,done,hold=.64){
  if(flight)return;
  releaseContactTable();
  if(lastCastDie){settlingDice.delete(lastCastDie);lastCastDie=null;}
  const world=dieWorld(),peers=tableBystanders(world,null);
  const dice=launchDiceInWorld(world,specs,gesture);
  flight={world,dice,peers,done,hold,quiet:0,rest:0,landed:false};visualDirty=true;audioStart();
}
function launchDiceInWorld(world,specs,gesture){
  const point=gesture.point,origin=ground(point.x,point.y);
  const velocity=oriented(gesture.vx/view.tile,gesture.vy/(view.tile*view.q));
  const launch=throwVelocity(velocity.x,velocity.y,1.25,8.8),spread=oriented(1,0);
  return specs.map((spec,i)=>{
    const size=spec.gearDie?.size||dieSize(spec.sides);
    const die=spec.gearDie||gesture.gearDie||null;
    const onWood=!!die?.bankEntry&&!valid(origin),limits=onWood?tableRoomBounds():null;
    const minX=limits?limits.minX+size:-.13,maxX=limits?limits.maxX-size:columns-.87;
    const minY=limits?limits.minY+size:-.13,maxY=limits?limits.maxY-size:rows-.87;
    const offset=(i-(specs.length-1)/2)*.60;
    const body=die?.body||diceBody(spec.sides,spec.finish,size,.34);
    if(die){
      if(fitTable)releaseMountedShape(die);
      if(body.world)body.world.removeBody(body);
      body.angularFactor.set(1,1,1);body.collisionFilterGroup=1;body.collisionFilterMask=-1;
      body.force.setZero();body.torque.setZero();body.wakeUp();die.tablePlaced=false;die.cardRide=null;die.sheet=null;die.marker=null;die.markerPending=false;die.chestAnchor=null;die.chestBase=null;die.onWood=onWood;die.cocked=false;die.value=0;die.stamp=null;
      if(die.bankEntry){
        body.type=C.Body.DYNAMIC;body.updateMassProperties();body.tableDie=die;die.onWood=onWood;
        body.collisionFilterMask=onWood?~2:-1;
      }
    }
    body.tableSupport=null;
    body.position.set(clamp(origin.x+spread.x*offset,minX,maxX),clamp(origin.y+spread.y*offset,minY,maxY),.52+i*.16);
    const carried=gesture.models?.[i];
    if(carried){
      body.quaternion.copy(carried.q);
      const gripNear=distance(carried,origin)<1.4;
      body.position.set(clamp(gripNear?carried.x:body.position.x,minX,maxX),clamp(gripNear?carried.y:body.position.y,minY,maxY),Math.max(.36,carried.z));
    }else spin(body);
    clearThrowOrigin(body,world);
    body.velocity.set(launch.x+spread.x*offset*.42,launch.y+spread.y*offset*.42,1.45+launch.speed*.12);
    body.angularVelocity.set((Math.random()-.5)*13+launch.y*.45,(Math.random()-.5)*13-launch.x*.45,(Math.random()-.5)*10);
    world.addBody(body);return die||{...spec,body,size};
  });
}
function stepDice(dt){
  if(!flight)return;
  const f=flight;
  if(!f.landed){
    const ticks=reduced.matches?4:1;
    if(!fitTable)for(let i=0;i<ticks;i++)f.world.step(dt);
    if(fitTable)settleSupportedDice(f,dt);
    const moving=fitTable?f.dice:[...f.dice,...f.peers.filter(d=>d.body.world===f.world)];
    const quiet=moving.every(d=>!d.cocked&&(d.body.sleepState===C.Body.SLEEPING||d.body.velocity.lengthSquared()<.0018&&d.body.angularVelocity.lengthSquared()<.016));
    f.quiet=quiet?f.quiet+ticks*dt:0;
    if(f.quiet<=.20)return;
    for(const d of f.dice)d.value=reading(d).value;
    for(const d of moving)if(d.body.world===f.world){d.body.sleep();f.world.removeBody(d.body);}
    f.landed=true;visualDirty=true;
    if(f.hold>0)return;
  }
  if((f.rest+=dt)<=f.hold)return;
  if(f.dice.length===1&&!f.dice[0].owner&&!f.dice[0].bankEntry){
    lastCastDie=f.dice[0];
    if(!fitTable){
      const p=lastCastDie.body.position,spot=safeDieSpot(p,lastCastDie);
      p.x=spot.x;p.y=spot.y;
    }
  }
  flight=null;f.done(f.dice.map(d=>d.value),f.dice);visualDirty=true;
}
function drawDice(scenePieces){
  const visible=d=>!d.markerPending&&(!d.sheet?.drawer||!fitTable||!drawerLeaf.hidden);
  const rolling=flight?.dice||(typeof piezasDirigidas!=='undefined'?piezasDirigidas.dadosEnTransito():[]);
  const bodies=visibleStock().filter(visible).concat(fitTable?gearOnMap().filter(visible):[],rolling);
  if(sweepVariant)bodies.push(...sweepPieces());
  for(const d of resultDice())if(visible(d)&&heldDie?.source!==d)bodies.push(d);
  if(bodies.length){
    const sorted=[...new Set(bodies)].filter(d=>!heldModelFor(d)&&(!partidaDirigida||!direccion.ocultarDado(d))).map(d=>({d,pose:diePose(d)})).sort((a,b)=>project(a.pose.x,a.pose.y).y-project(b.pose.x,b.pose.y).y);
    for(const {d,pose} of sorted){
      const support=d.body.tableSupport||settlingDice.get(d)?.drop?.support;
      const base=support?.body.world?support.body.position:null;
      const height=base?Math.max(0,base.z+support.height):0;
      const draw=()=>paintSettledDie(d,pose,height);
      let depth=project(pose.x,pose.y).y+pose.z*view.tile*view.lift;
      if(base)depth=Math.max(depth,project(base.x,base.y).y+base.z*view.tile*view.lift+.01);
      if(scenePieces)scenePieces.push({depth,topZ:pose.z+d.size,die:d,diePose:pose,radius:d.size*pose.scale,sides:d.sides,
        support:base?support:null,draw});
      else draw();
    }
  }
}
function paintSettledDie(d,pose,height=0){
  const p=project(pose.x,pose.y,pose.z),s=view.tile*d.size*pose.scale;
  if(playerView&&reservePulse>0&&d.index!=null){
    const a=Math.sin(Math.PI*reservePulse/1.25),base=project(pose.x,pose.y);
    ctx.save();ctx.strokeStyle='rgba(245,215,149,'+a*.69+')';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.ellipse(base.x,base.y,s*(1.43-reservePulse*.17),s*view.q*(1.43-reservePulse*.17),0,0,tau);ctx.stroke();ctx.restore();
  }
  if(playerView&&room.selected.has(d.index))markDie(p,s,true);
  if(!partidaDirigida)dieShadow(ctx,pose.x,pose.y,pose.z,d.size,height);
  displayDie(ctx,d,pose.q,p,s);
  if(flight?.landed&&flight.dice.includes(d)){
    const label=d.owner?d.owner.name+' · '+d.value:String(d.value);ctx.save();ctx.font='bold '+clamp(s*.62,13,22)+'px Georgia';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#29291f';ctx.strokeText(label,p.x,p.y-s-4);ctx.fillStyle='#fff2c8';ctx.fillText(label,p.x,p.y-s-4);ctx.restore();
  }
}
function visibleStock(){
  if(!room||room.phase==='over'||(!partidaDirigida&&['round','roundEnd'].includes(room.phase)))return [];
  return looseDice.filter(d=>(!partidaDirigida||!piezasDirigidas.lanzandoAccion(d.index))&&!room.reserved.has(d.index)&&!room.dice[d.index].spent&&(playerView||!room.selected.has(d.index))&&!(heldDie?.kind==='stock'&&heldDie.index===d.index));
}
function stockAt(p){
  return visibleStock().map(d=>{
    const v=diePose(d),where=project(v.x,v.y,v.z);
    return {i:d.index,distance:distance(where,p)};
  }).filter(hit=>hit.distance<Math.max((playerView?24:20)/(partidaDirigida?camaraMapa.scale:1),view.tile*.3)).sort((a,b)=>a.distance-b.distance)[0]?.i;
}
function clearStockSpace(){
  // Despeja las fichas y los dados apilados para poder cogerlos por separado.
  const occupied=[{...atRest('hero'),r:sizes.hero*.47},...(health?[{...atRest('foe'),r:sizes.foe*.47}]:[])];

  if(sweepVariant&&sweep.foes[1-sweep.active].hp)occupied.push({...sweepOtherPose(),r:sizes.foe*.47});
  if(playerView&&room.reserved.size)for(const i of room.reserved){const p=seatPose(i);occupied.push({...p,r:looseDice[i].size});}
  for(const d of looseDice){
    if(!d)continue;
    if(d.tablePlaced||room.dice[d.index].spent||room.reserved.has(d.index)||room.selected.has(d.index))continue;
    const b=d.body.position,origin=copy(b),r=d.size*.95;
    const fits=p=>p.x>=-.2&&p.y>=-.2&&p.x<=columns-.8&&p.y<=rows-.8&&occupied.every(v=>distance(v,p)>v.r+r);
    if(!fits(b)){
      let target=null;
      for(let ring=1;ring<=Math.ceil(Math.max(columns,rows)/.18)&&!target;ring++){
        for(let n=0;n<16;n++){
          const a=n*tau/16,c={x:origin.x+Math.cos(a)*ring*.18,y:origin.y+Math.sin(a)*ring*.18};
          if(fits(c)){target=c;break;}
        }
      }
      if(target){
        if(playerView&&!settlingDice.has(d)){
          const m=shapeOf(d.sides,d.finish,d.value,d.body.quaternion,b,d.size);
          m.floor=restingHeight(d,m.level);settlingDice.set(d,m);
        }
        b.x=target.x;b.y=target.y;
      }
    }
    occupied.push({x:b.x,y:b.y,r});
  }
  if(!fitTable&&lastCastDie&&!lastCastDie.tablePlaced){const b=lastCastDie.body.position,p=safeDieSpot(b,lastCastDie);b.x=p.x;b.y=p.y;}
}

