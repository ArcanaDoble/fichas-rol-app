// Medidas en casillas. El centro de masa está en el cuerpo del objeto.
const lootSpecs={
  oro:{name:'Moneda de oro',art:assets.gold,width:.32,mass:.28,friction:.32,bounce:.35,damping:.37},
  'pocion-de-curacion':{name:'Poción de curación',art:assets.supplies['pocion-de-curacion'],width:.54,mass:.74,friction:.34,bounce:.19,damping:.42},
  vendaje:{name:'Vendaje',art:assets.supplies.vendaje,width:.45,mass:.20,friction:.83,bounce:.035,damping:.84},
  pergamino:{name:'Pergamino',art:assets.supplies.pergamino,width:.57,mass:.26,friction:.49,bounce:.09,damping:.59}
};
const lootAxis=vec(Math.SQRT1_2,-Math.SQRT1_2,0);
const groundLoot=[];
let lootWorld=null,lootDieProxy=null,lootGrip=null;

function prepareLootWorld(){
  lootWorld=dieWorld();
  const surfaces=[[floorMaterial,.63,.62],[railMaterial,.50,.62],[dieMaterial,.36,.50]];
  if(fitTable)surfaces.push([woodMaterial,.52,.16]);
  for(const [key,s] of Object.entries(lootSpecs)){
    s.material=new C.Material(key);
    for(const [other,grip,bounce] of [...surfaces,[s.material,s.friction,s.bounce]]){
      lootWorld.addContactMaterial(new C.ContactMaterial(s.material,other,{
        friction:Math.sqrt(s.friction*grip),restitution:Math.sqrt(s.bounce*bounce)
      }));
    }
    surfaces.push([s.material,s.friction,s.bounce]);
  }
}

function makeLootBody(kind,p,z){
  const s=lootSpecs[kind],b=new C.Body({mass:s.mass,material:s.material,position:vec(p.x,p.y,z),
    linearDamping:s.damping,angularDamping:s.damping,sleepSpeedLimit:.115,sleepTimeLimit:.26});
  const axis=new C.Quaternion();
  if(kind==='oro'){
    axis.setFromVectors(vec(0,1,0),up);
    b.addShape(new C.Cylinder(.145,.145,.032,16),vec(0,0,0),axis);
  }else if(kind==='pocion-de-curacion'){
    b.addShape(new C.Sphere(.137));
    b.addShape(new C.Sphere(.076),lootAxis.scale(.143));
    b.addShape(new C.Sphere(.058),lootAxis.scale(.218));
  }else{
    const bandage=kind==='vendaje',r=bandage?.108:.067;
    axis.setFromVectors(vec(0,1,0),lootAxis);
    b.addShape(new C.Cylinder(r,r,bandage?.27:.43,12),vec(0,0,0),axis);
  }
  if(fitTable)b.collisionFilterGroup=4;
  if(partidaDirigida&&kind==='oro'){
    let ultimo=-1;
    b.addEventListener('collide',e=>{
      const fuerza=Math.abs(e.contact.getImpactVelocityAlongNormal());
      if(fuerza>.16&&b.tableLoot?.directedId)piezasDirigidas.contactoOro(b.tableLoot);
      if(fuerza<.72||lootWorld.time-ultimo<.12)return;
      ultimo=lootWorld.time;playBagSound('moneda',0,Math.min(.35,fuerza*.075));
    });
  }
  lootWorld.addBody(b);return b;
}

function lootMoving(){
  return !!lootWorld&&(!!lootGrip||!!lootDieProxy||groundLoot.some(i=>i.body.sleepState!==C.Body.SLEEPING)||
    (lastCastDie&&lastCastDie.body.sleepState!==C.Body.SLEEPING));
}

// El último dado sigue mostrando su resultado al recibir un empujón lateral.
function syncLootDie(dt){
  if(!lastCastDie)return;
  const d=lastCastDie,b=d.body;
  const pose=heldDie?.source===d?heldDie.models[0]:settlingDice.get(d);
  if(pose){
    if(!lootDieProxy){
      if(b.world===lootWorld)lootWorld.removeBody(b);
      lootDieProxy=new C.Body({type:C.Body.KINEMATIC,shape:b.shapes[0],material:dieMaterial});
      lootDieProxy.position.set(pose.x,pose.y,pose.z);lootWorld.addBody(lootDieProxy);
    }
    const proxy=lootDieProxy;
    proxy.velocity.set((pose.x-proxy.position.x)/dt,(pose.y-proxy.position.y)/dt,(pose.z-proxy.position.z)/dt);
    proxy.quaternion.copy(pose.q);proxy.aabbNeedsUpdate=true;
  }else if(b.world!==lootWorld){
    if(lootDieProxy){lootWorld.removeBody(lootDieProxy);lootDieProxy=null;}
    if(b.world)b.world.removeBody(b);
    b.angularFactor.set(0,0,1);b.angularVelocity.set(0,0,0);b.velocity.set(0,0,0);
    lootWorld.addBody(b);b.wakeUp();
  }
}
function stepLoot(dt){
  if(!lootWorld)return;
  if(!fitTable)syncLootDie(dt);
  if(lootGrip?.item){
    const b=lootGrip.item.body,p=lootGrip.target;
    const gain=34,lift=fitTable?p.z:.50;
    const velocity=vec((p.x-b.position.x)*gain,(p.y-b.position.y)*gain,(lift-b.position.z)*gain);
    const speed=velocity.length();if(speed>14)velocity.scale(14/speed,velocity);
    b.velocity.copy(velocity);
    const hand=oriented(velocity.x,velocity.y),tilt=oriented(-.42+clamp(hand.y*.065,-.34,.34),clamp(-hand.x*.07,-.48,.48));
    const turn=new C.Quaternion();
    turn.setFromEuler(tilt.x,tilt.y,.12+clamp(hand.x*.035,-.25,.25));
    const error=turn.mult(lootGrip.rotation).mult(b.quaternion.inverse());
    error.normalize();
    const strength=(error.w<0?-1:1)*(reduced.matches?6:13);
    b.angularVelocity.set(error.x*strength,error.y*strength,error.z*strength);b.wakeUp();
  }
  if(!fitTable)lootWorld.step(dt);
}
function lootTarget(g,body){
  if(fitTable)return clampPiece(g,[body.boundingRadius*2,body.boundingRadius*2]);
  const r=body.boundingRadius+.012;
  return {x:clamp(g.x,-.48+r,columns-.52-r),y:clamp(g.y,-.48+r,rows-.52-r)};
}
function releaseLootBody(item,p,swipe,carried=false){
  const b=item.body,target=lootTarget(p,b);
  const v=oriented(swipe.vx/view.tile,swipe.vy/(view.tile*view.q));
  const kick=throwVelocity(v.x,v.y,1.00,7.0);
  if(fitTable){
    if(!carried){
      b.position.set(target.x,target.y,p.z??.46);
      b.aabbNeedsUpdate=true;
    }
    b.velocity.set(kick.x,kick.y,Math.min(.18*kick.speed,1.15));
    b.angularVelocity.set(-kick.y*.85,kick.x*.85,(kick.x+kick.y)*.6);
    b.wakeUp();benchSimActive=true;visualDirty=true;return;
  }
  // Un gesto corto entre dos fotogramas también termina donde se soltó.
  b.position.set(target.x,target.y,Math.max(.45,b.position.z));
  b.aabbNeedsUpdate=true;b.updateAABB();
  for(const other of lootWorld.bodies){
    if(other===b||other.shapes[0] instanceof C.Plane)continue;
    if(other.aabbNeedsUpdate)other.updateAABB();
    if(b.aabb.overlaps(other.aabb)){
      b.position.z+=other.aabb.upperBound.z-b.aabb.lowerBound.z+.006;b.updateAABB();
    }
  }
  b.velocity.set(kick.x,kick.y,.18*kick.speed);
  b.angularVelocity.set(-kick.y*.85,kick.x*.85,(kick.x+kick.y)*.6);b.wakeUp();
  visualDirty=true;
}
function paintLoot(item){
  const {body:b,button,spec,kind}=item,p=b.position,where=project(p.x,p.y,p.z);
  const style=button.style;
  style.left=where.x+'px';style.top=where.y+'px';
  style.zIndex=String(1+Math.max(0,Math.round(where.y+p.z*view.tile)));
  const size=fitTable?view.tile*spec.width:clamp(view.tile*spec.width,kind==='oro'?24:32,84);
  style.setProperty('--loot-size',size+'px');
  if(button.classList.contains('outside'))return;
  const lift=lootGrip?.item===item?clamp((p.z-.1)/.4,0,1):0;
  const extent=fitTable?size*1.13:size*((kind==='oro'?1.2:1.39)+.40*lift);
  const model=renderLootModel(kind,b.quaternion,fitTable?Math.min(184,extent*Math.max(1.4,view.dpr)):extent*Math.max(1.4,view.dpr),item.stamp);
  ctx.drawImage(model,where.x-extent/2,where.y-extent/2,extent,extent);
}
function lootSummary(){
  return {gold:bagCounts.oro,bag:{...bagCounts},bagOpen:isBagOpen(),held:lootGrip?.kind||null,
    ground:groundLoot.map(i=>({kind:i.kind,x:i.body.position.x,y:i.body.position.y,z:i.body.position.z,
      ...(partidaDirigida?{id:i.directedId,screen:tableScreen(i.body.position.x,i.body.position.y,i.body.position.z)}:{}),
      speed:i.body.velocity.length(),asleep:i.body.sleepState===C.Body.SLEEPING}))};
}
