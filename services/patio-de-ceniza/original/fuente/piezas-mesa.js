const storedTablePieces=new Map(),tablePieces=new Map(),tableDiceBodies=new Set(),tokenSupports=new Map(),sheetSupports=[],sheetGearBodies=new Map();
const woodMaterial=new C.Material('tablilla'),tokenMaterial=railMaterial;
// Ancho, fondo y canto en casillas. El pie de nogal forma parte del sólido.
const drawerTablet=[.66,1.156,.080];
const handTablet=[.74,1.28,.086];
const twoHandTablet=[2*handTablet[0]+.05,handTablet[1],handTablet[2]];
const slabSizes={
  axe:handTablet,axe2:handTablet,shield:handTablet,greatsword:twoHandTablet,
  armor:drawerTablet,glove:drawerTablet,potion:drawerTablet,bandage:drawerTablet,scroll:drawerTablet,
  vida:[.217,.193,.071]
};
let commonWorld=null,dieProxy=null,sheetBounds=null,supportsDirty=true,benchSimActive=false,woodContacts=new Map();
let sheetLeafBounds=null,sheetLift=0,sheetInMotion=false;
function releaseGearGrip(h){
  const b=h.source.body;
  if(dieProxy!==b)return;
  removeBody(b);dieProxy=null;
  b.type=C.Body.DYNAMIC;b.updateMassProperties();
  const old=h.original;b.position.copy(old.pos);b.quaternion.copy(old.q);
  b.velocity.copy(old.vel);b.angularVelocity.copy(old.spin);b.collisionFilterGroup=old.group;b.collisionFilterMask=old.mask;
  b.aabbNeedsUpdate=true;
  if(h.fromBoard&&old.world){old.world.addBody(b);b.wakeUp();}
}
function removeBody(body){if(body?.world)body.world.removeBody(body);}
function releaseGripProxies(models){
  for(const [d,m] of models){
    const proxy=m.carryProxy||(dieProxy?.source===d?dieProxy:null);
    if(!proxy)continue;
    removeBody(proxy);
    const shape=d.body.shapes[0];
    if(shape.body===proxy){proxy.removeShape(shape);shape.body=d.body;}
    if(proxy===dieProxy)dieProxy=null;
    delete m.carryProxy;
  }
}
function resetPhysicalSpace(){
  for(const p of tablePieces.values())removeBody(p.body);
  seatingCards.clear();tablePieces.clear();storedTablePieces.clear();tableDiceBodies.clear();tokenSupports.clear();sheetSupports.length=0;sheetGearBodies.clear();
  commonWorld=null;dieProxy=null;sheetBounds=null;sheetLeafBounds=null;sheetLift=0;sheetInMotion=false;supportsDirty=true;benchSimActive=false;woodContacts.clear();
}
function dieStraddlesSheetEdge(die,slab){
  if(!slab?.tableKey||!slab.sheetName||!die.tableDie?.tablePlaced||die.tableDie.cardRide)return false;
  const piece=storedTablePieces.get(slab.tableKey);
  if(!piece)return false;
  const p=slab.pointToLocalFrame(die.position),[w,h]=piece.dim;
  return Math.min(w/2-Math.abs(p.x),h/2-Math.abs(p.y))<die.boundingRadius;
}
function installWoodWorld(world){
  commonWorld=world;
  world.solver.relieveDicePressure=relieveDicePressure;
  for(const [mat,friction,restitution] of [[floorMaterial,.53,.18],[woodMaterial,.52,.14],[dieMaterial,.42,.21],[railMaterial,.52,.14]]){
    world.addContactMaterial(new C.ContactMaterial(woodMaterial,mat,{friction,restitution}));
  }
}
function nearestDieExit(die,piece){
  const p=die.position,pad=die.boundingRadius+.014;
  const options=[];
  if(piece.tableRole){
    const dx=p.x-piece.position.x,dy=p.y-piece.position.y;
    const radial=Math.hypot(dx,dy)>.035;
    const vx=radial?dx:die.velocity.x+piece.velocity.x*.45;
    const vy=radial?dy:die.velocity.y+piece.velocity.y*.45;
    const start=Math.hypot(vx,vy)>.035?Math.atan2(vy,vx):Math.atan2((rows-1)/2-p.y,(columns-1)/2-p.x);
    const reach=piece.shapes[0].radiusBottom+pad;
    for(let i=0;i<8;i++){
      const angle=start+i*tau/8;
      options.push({x:piece.position.x+Math.cos(angle)*reach,y:piece.position.y+Math.sin(angle)*reach});
    }
  }else{
    if(piece.aabbNeedsUpdate)piece.updateAABB();
    const {lowerBound:lo,upperBound:hi}=piece.aabb;
    options.push({x:lo.x-pad,y:p.y},{x:hi.x+pad,y:p.y},{x:p.x,y:lo.y-pad},{x:p.x,y:hi.y+pad});
  }
  let best=null,gap=Infinity;
  for(const spot of options){
    if(spot.x<-.5+pad||spot.x>columns-.5-pad||spot.y<-.5+pad||spot.y>rows-.5-pad)continue;
    const dx=spot.x-p.x,dy=spot.y-p.y,len=Math.hypot(dx,dy);
    if(len<gap-.015){gap=len;best={dx,dy,len};}
  }
  return best;
}
function relieveDicePressure(contacts,dt,pair){
  const sliding=new Set(),balanced=new Set(),pushed=new Set();
  for(const c of contacts){
    if(!c.enabled||Math.abs(c.ni.z)<.60)continue;
    const [dice,piece]=c.ni.z>0?[c.bi,c.bj]:[c.bj,c.bi];
    if(dice.material!==dieMaterial||dice.type!==C.Body.DYNAMIC||!(piece.tableRole||piece.tableKey||piece.sheetName))continue;
    if(piece.velocity.z>.08)continue;
    if(dice.aabbNeedsUpdate)dice.updateAABB();
    if(dice.aabb.lowerBound.z>.045&&!dice.tableSupport)continue;
    const contact=pair(c);
    sliding.add(contact);
    if(pushed.has(dice))continue;
    const exit=nearestDieExit(dice,piece);
    if(!exit||exit.len<.002)continue;
    pushed.add(dice);
    const nx=exit.dx/exit.len,ny=exit.dy/exit.len;
    const speed=clamp(.80+exit.len*2.25+Math.max(0,-piece.velocity.z)*.17,.8,2.65);
    const impulse=clamp((speed-dice.velocity.x*nx-dice.velocity.y*ny)*25,0,32)*dt;
    dice.wakeUp();dice.velocity.x+=nx*impulse;dice.velocity.y+=ny*impulse;
    if(piece.tablePawn){
      // La peana cede al contacto mientras el dado sale de debajo de su canto.
      const rise=(dice.aabb.upperBound.z+piece.tableHalfHeight-.012-piece.position.z)/dt;
      piece.velocity.z=Math.max(piece.velocity.z,clamp(rise,0,3.2));piece.tableBlocked=true;
    }else if(piece.sheetName==='Ficha'){
      // El dado sostiene momentáneamente el bastidor sin quedar comprimido contra el suelo.
      const underside=piece.position.z+(c.ni.z>0?c.rj:c.ri).z;
      const rise=(dice.aabb.upperBound.z-.004-underside)/dt;
      piece.velocity.z=Math.max(piece.velocity.z,clamp(rise,0,.65));
      piece.force.z=Math.max(piece.force.z,0);
      piece.pressureSupport=true;
      balanced.add(contact);
    }
  }
  return {sliding,balanced};
}
function recoilFromShard(body,shard,contact){
  if(body.tablePawn?.enMano)return;
  const normal=contact.ni,sign=contact.bi===shard?1:-1;
  const relative=shard.velocity.vsub(body.velocity);
  const speed=relative.dot(normal)*sign;
  const strength=clamp((speed-.18)*shard.mass*3/(.75+body.tableHalfHeight*4),0,.78);
  if(!strength)return;
  let x=normal.x*sign,y=normal.y*sign;
  if(Math.hypot(x,y)<.24){
    // Un esquirlazo sobre el canto hace bascular la peana por ese lado.
    const lever=contact.bi===body?contact.ri:contact.rj;
    x=-lever.x/body.boundingRadius*.72;y=-lever.y/body.boundingRadius*.72;
  }
  const recoil=body.tableRecoil??={x:0,y:0,vx:0,vy:0};
  recoil.vx=clamp(recoil.vx+x*strength,-.9,.9);recoil.vy=clamp(recoil.vy+y*strength,-.9,.9);
  visualDirty=true;
}
function pawnDrawPose(pawn,key){
  const r=tokenSupports.get(key)?.tableRecoil;
  if(!r)return pawn;
  return {...pawn,tamano:pawn.tamano??coinScale(key==='hero'?'hero':'foe'),
    x:pawn.x+r.x,y:pawn.y+r.y,leanX:pawn.leanX+r.x*.8,leanY:pawn.leanY+r.y*.8};
}
function movePawnSupport(body,pawn,size,dt){
  const half=.07*size;
  body.tablePawn=pawn;body.tableHalfHeight=half;
  const r=body.tableRecoil;
  if(r){
    springAxis(r,'x',0,128,14,dt);springAxis(r,'y',0,128,14,dt);
    if(Math.hypot(r.x,r.y,r.vx,r.vy)<.001)body.tableRecoil=null;
    visualDirty=true;
  }
  const p=body.position,x=pawn.x+(r?.x||0)-p.x,y=pawn.y+(r?.y||0)-p.y,z=pawn.z+half-p.z;
  if(Math.hypot(x,y,z)>.0005){
    body.wakeUp();
    wakeTableNeighbors(p,body.boundingRadius);
    body.velocity.set(x/dt,y/dt,z/dt);
  }else body.velocity.setZero();
}
// El solver puede alternar entre dos sellos de Vida enrasados. Reconoce el
// reposo por la postura durante varios pasos y sólo duerme con peso bajo la base.
const seamRests=new WeakMap();
function settleSheetSeam(body,world){
  const now=world.time,p=body.position,q=body.quaternion;
  const last=seamRests.get(body);
  if(classFrame.target||classFrame.brace||classFrame.body?.velocity.lengthSquared()>.01||
      body.velocity.lengthSquared()>.025||body.angularVelocity.lengthSquared()>.1){
    seamRests.delete(body);return;
  }
  if(!last||now-last.contact>.05||p.distanceSquared(last.position)>.009**2||
      Math.abs(q.x*last.rotation.x+q.y*last.rotation.y+q.z*last.rotation.z+q.w*last.rotation.w)<.9999){
    seamRests.set(body,{position:p.clone(),rotation:q.clone(),since:now,contact:now});return;
  }
  last.contact=now;
  if(now-last.since<.13)return;
  const points=[];
  for(const c of world.contacts){
    if(!c.enabled||c.multiplier<=0||Math.abs(c.ni.z)<.96)continue;
    const upper=c.ni.z>0?c.bj:c.bi,lower=c.ni.z>0?c.bi:c.bj;
    if(upper===body&&lower.sheetName)points.push(upper===c.bi?c.ri:c.rj);
  }
  const hull=convexContour(points),margin=body.boundingRadius*.035;
  if(hull.length<3||hull.some((p,i)=>{
    const b=hull[(i+1)%hull.length],x=b.x-p.x,y=b.y-p.y;
    return y*p.x-x*p.y < -margin*Math.hypot(x,y);
  }))return;
  body.sleep();seamRests.delete(body);
}
function refreshDieSupports(world,dt){
  const restingFaces=new Map(),seams=new Set();
  for(const b of world.bodies){
    if(b.type!==C.Body.DYNAMIC||b.material!==dieMaterial)continue;
    const old=b.tableSupport?.body;
    if(old&&(!old.collisionResponse||old.world!==world)){b.tableSupport=null;b.wakeUp();}
    else if(b.sleepState!==C.Body.SLEEPING)b.tableSupport=null;
  }
  for(const c of world.contacts){
    if(!c.enabled||Math.abs(c.ni.z)<.60)continue;
    const up=c.ni.z>0,die=up?c.bj:c.bi,base=up?c.bi:c.bj;
    if(die.type!==C.Body.DYNAMIC||die.material!==dieMaterial)continue;
    // Un resultado ladeado por el transporte vuelve a apoyar su misma cara
    // sobre el plano de contacto. La gravedad se encarga de bajar su centro.
    const normalZ=Math.abs(c.ni.z);
    const d=die.tableDie;
    if(d?.tablePlaced&&(d.value>0||d.sides===10&&d.value===0)&&!d.cardRide&&die.sleepState!==C.Body.SLEEPING&&
        (base.type===C.Body.STATIC||base.sheetName)&&c.multiplier>0&&normalZ>.86&&normalZ>(restingFaces.get(die)?.z||0)){
      restingFaces.set(die,up?c.ni:c.ni.negate());
    }
    // El bastidor puede llevar toda la carga en este paso aunque siga tocando la loseta.
    if(normalZ>.96&&die.sleepState!==C.Body.SLEEPING&&dieStraddlesSheetEdge(die,base))seams.add(die);
    if(!(base.tableRole||base.tableKey||base.sheetName||base.material===dieMaterial))continue;
    const height=(up?c.ri:c.rj).z;
    if(base.position.z+height>die.position.z+.025)continue;
    const old=die.tableSupport;
    if(!old||base.position.z+height>old.body.position.z+old.height){
      const shape=c.si.body===base?c.si:c.sj;
      die.tableSupport={body:base,height,shape};
    }
  }
  for(const [body,normal] of restingFaces){
    const d=body.tableDie,down=normal.negate();
    const level=dockedAttitude(d.sides,d.value,view.portrait);
    const sole=level.conjugate().vmult(vec(0,0,-1));
    const current=body.quaternion.vmult(sole),alignment=current.dot(down);
    if(alignment>1-1e-12)continue;
    const tilt=new C.Quaternion().setFromVectors(current,down);
    const flat=tilt.mult(body.quaternion);
    body.quaternion.slerp(flat,alignment>.999999?1:1-Math.exp(-dt*22),body.quaternion);
    body.updateInertiaWorld(true);body.aabbNeedsUpdate=true;
  }
  for(const body of seams)settleSheetSeam(body,world);
}
function tableLayoutChanged(){
  if(masterPrototype)classTrayMeasurement=null;
  supportsDirty=true;visualDirty=true;
}
// Este cuerpo y su geometría pertenecen al objeto durante toda la partida.
function physicalSlab(key){
  let piece=storedTablePieces.get(key);
  if(piece)return piece;
  const life=key.startsWith('vida'),dim=slabSizes[life?'vida':key];
  const body=new C.Body({mass:life?.32:dim[0]*dim[1]*2.4,material:woodMaterial,
    shape:masterPrototype&&!life?tabletBodyShape(dim):new C.Box(vec(dim[0]/2,dim[1]/2,dim[2]/2)),
    linearDamping:.29,angularDamping:.48,
    collisionFilterGroup:4,sleepSpeedLimit:.079,sleepTimeLimit:.26});
  body.tableKey=key;body.addEventListener('collide',woodContact);
  piece={key,body,dim,baseMass:body.mass,node:life?lifeNodes[Number(key.slice(4))]:fittedPieces[key]};
  storedTablePieces.set(key,piece);
  return piece;
}
function freeSlab(piece){
  const b=piece.body,index=sheetSupports.indexOf(b);
  if(index!==-1)sheetSupports.splice(index,1);
  b.sheetName=null;b.sheetGoal=null;
  b.type=C.Body.DYNAMIC;b.collisionFilterGroup=4;b.collisionFilterMask=-1;
  b.collisionResponse=true;b.updateMassProperties();b.wakeUp();
  piece.hidden=false;piece.provisional=false;piece.nodeBounds=null;
  tablePieces.set(piece.key,piece);
  if(!b.world)dieWorld().addBody(b);
  benchSimActive=true;visualDirty=true;
}
function addTablePiece(key,p,z){
  const existing=tablePieces.get(key);if(existing)return existing;
  const piece=physicalSlab(key),b=piece.body;
  freeSlab(piece);
  b.position.set(p.x,p.y,z);b.quaternion.setFromEuler(0,0,view.portrait?-Math.PI/2:0);
  b.velocity.setZero();b.angularVelocity.setZero();b.force.setZero();b.torque.setZero();b.aabbNeedsUpdate=true;
  return piece;
}
function removeTablePiece(key){
  const piece=tablePieces.get(key);if(!piece)return;
  removeBody(piece.body);tablePieces.delete(key);visualDirty=true;
  wakeTableNeighbors(piece.body.position,piece.body.boundingRadius);
}
function wakeTableNeighbors(p,r){
  if(!commonWorld)return;
  for(const b of commonWorld.bodies)if(b.type===C.Body.DYNAMIC&&Math.hypot(b.position.x-p.x,b.position.y-p.y)<r+b.boundingRadius+.05)b.wakeUp();
  benchSimActive=true;
}
function woodContact(e){
  const c=e.contact,a=c.bi,b=c.bj,other=e.body;
  if(other.tableKey&&a.tableKey&&b.tableKey&&this.id>other.id)return;
  if(other.material===dieMaterial)return;
  const speed=Math.abs(c.getImpactVelocityAlongNormal()),now=commonWorld.time,k=Math.min(a.id,b.id)+'/'+Math.max(a.id,b.id);
  if(speed<.35||now-(woodContacts.get(k)??-1)<.07)return;
  woodContacts.set(k,now);woodSound('contact',Math.min(1.3,speed*.29),roomDiePan(this.position),this.mass);
}
function projectedRay(screen,skip,accept=()=>true){
  if(!commonWorld||!view.tile)return null;
  const z=4,top=ground(screen.x,screen.y+z*view.tile*view.lift),bottom=ground(screen.x,screen.y-.08*view.tile*view.lift);
  let best=null;
  commonWorld.raycastAll(vec(top.x,top.y,z),vec(bottom.x,bottom.y,-.08),{skipBackfaces:true},hit=>{
    if(hit.body===skip||hit.body===dieProxy||hit.body.gripCompanion||hit.body.material===shardMaterial||!accept(hit)||best&&hit.distance>=best.distance)return;
    best={body:hit.body,shape:hit.shape,point:hit.hitPointWorld.clone(),distance:hit.distance};
  });
  return best;
}
function touchTableKey(p,top,pointerType){
  if(tablePieces.has(top?.body.tableKey))return top.body.tableKey;
  if(pointerType!=='touch'||top?.body.tableDie||top?.body.tableRole)return null;
  for(const [dx,dy] of [[-4,0],[4,0],[0,-4],[0,4]]){
    const hit=projectedRay({x:p.x+dx,y:p.y+dy},null,h=>!h.body.tableWall&&h.body.collisionResponse);
    if(tablePieces.has(hit?.body.tableKey))return hit.body.tableKey;
  }
  return null;
}
function carryHeight(model,target){
  let height=0;
  const supports=[...tokenSupports.values(),...Array.from(tablePieces.values(),p=>p.body),
    ...Array.from(sheetGearBodies.values(),p=>p.body)];
  for(const d of tableDiceBodies)if(d!==heldDie?.source&&d.body.world)supports.push(d.body);
  if(heldDie?.kind==='stock'&&room.bench.intent==='attack'){
    for(const i of room.selected)if(i!==heldDie.index)supports.push(looseDice[i].body);
  }
  for(const b of supports){
    if(!b.collisionResponse)continue;
    const r=b.boundingRadius+model.size+.12;
    if(Math.min(distance(model,b.position),distance(target,b.position))>r)continue;
    if(b.aabbNeedsUpdate)b.updateAABB();height=Math.max(height,b.aabb.upperBound.z);
  }
  return height;
}
function placeUnderPointer(screen,skip,accept=()=>true){
  const hit=projectedRay(screen,skip,h=>!h.body.tableWall&&h.body.collisionResponse&&h.hitNormalWorld.z>.55&&accept(h));
  return hit?{x:hit.point.x,y:hit.point.y,z:hit.point.z,body:hit.body}:{...ground(screen.x,screen.y),z:0};
}
function clampPiece(p,dim){
  const bounds=tableRoomBounds(),r=Math.max(dim[0],dim[1])*.5;
  return {x:clamp(p.x,bounds.minX+r,bounds.maxX-r),y:clamp(p.y,bounds.minY+r,bounds.maxY-r)};
}
function finishPhysicalGrip(g){
  const piece=g?.preview;if(!piece)return;
  if(!g.dropped&&tablePieces.has(piece.key)){
    if(piece.provisional){removeTablePiece(piece.key);}
    else if(g.saved){
      const b=piece.body;
      b.type=C.Body.DYNAMIC;b.updateMassProperties();
      b.position.copy(g.saved.pos);b.quaternion.copy(g.saved.q);
      b.velocity.copy(g.saved.vel);b.angularVelocity.copy(g.saved.spin);
      b.aabbNeedsUpdate=true;b.wakeUp();
    }
  }
  g.preview=null;g.goal=null;
}
function dropTablePiece(key,pt,gesture){
  const g=benchGrip,held=g?.preview?.key===key?g.preview:null;
  const prior=tablePieces.get(key),support=placeUnderPointer(pt,prior?.body);
  const piece=held||prior||addTablePiece(key,support,support.z+.18),b=piece.body;
  b.type=C.Body.DYNAMIC;b.collisionResponse=true;b.collisionFilterMask=-1;b.updateMassProperties();
  if(typeof piezasDirigidas!=='undefined')b.localPieceDrop=true;
  if(!held){
    const pos=clampPiece(support,piece.dim);
    b.position.set(pos.x,pos.y,support.z+piece.dim[2]/2+.11);
  }
  const vel=oriented((gesture?.vx||0)/view.tile,(gesture?.vy||0)/(view.tile*view.q));
  const toss=throwVelocity(vel.x,vel.y,reduced.matches?.17:.36,3.1);
  b.velocity.set(toss.x,toss.y,.06+toss.speed*.095);
  b.angularVelocity.set(-toss.y*.35,toss.x*.35,(toss.x-toss.y)*.37);
  b.aabbNeedsUpdate=true;b.wakeUp();piece.hidden=false;piece.provisional=false;
  if(g)g.dropped=true;
  woodSound('set',.21+toss.speed*.10,roomDiePan(b.position),b.mass);benchSimActive=true;visualDirty=true;
}
// Las superficies y los cuerpos se miden siempre en la mesa, incluso durante un pellizco.
function tableRect(rect){
  const p=tablePoint({x:rect.left,y:rect.top}),scale=tableMagnification();
  return new DOMRect(p.x,p.y,rect.width/scale,rect.height/scale);
}
function localBox(el){
  const r=tableRect(el.getBoundingClientRect());
  return {x:r.x,y:r.y,w:r.width,h:r.height};
}
function cutBox(a,b){
  const x=Math.max(a.x,b.x),y=Math.max(a.y,b.y);
  return {x,y,w:Math.max(0,Math.min(a.x+a.w,b.x+b.w)-x),h:Math.max(0,Math.min(a.y+a.h,b.y+b.h)-y)};
}
function overClassSheet(client){
  return document.body.dataset.mostrador!=='libre'&&(rectHits(weaponMat,client)||drawerPointHits(client));
}
function markerLayout(anchor){
  const slot=room.bench.gear?.[anchor.key];
  const hand=slot&&handSet(slot)>=0?room.loadout:'';
  return [frameGeometry,!!sheetLeafBounds,slot,hand].join('/');
}
function markerSurface(key){
  if(!sheetBounds||document.body.dataset.mostrador==='libre')return null;
  if(key==='frame')return sheetBounds;
  if(key==='drawer')return sheetLeafBounds;
  const piece=sheetGearBodies.get(key);
  return piece?.sheetRect||null;
}
// El plano de referencia es el paño. El alto de apoyo lo proporciona el cuerpo de Cannon.
function markerAnchor(d,pos,forRoom=false){
  if(!d.sheet)return null;
  const base=d.sheet.drawer?'drawer':'frame',key=d.sheet.key||base;
  const r=markerSurface(key);
  if(!r?.w||!r.h)return null;
  const pt=project(pos.x,pos.y,frameSurfaceHeight()),height=pos.z-frameSurfaceHeight();
  const u=(pt.x-r.x)/r.w,v=(pt.y-r.y)/r.h;
  // La base del dado puede tocar la tablilla aunque su centro sobresalga.
  const overhang=u<0||u>1||v<0||v>1;
  if(!overhang)return {key,u,v,height};
  const edge=key!==base&&u>=-.75&&u<=1.75&&v>=-.75&&v<=1.75?{key,u,v}:null;
  if(edge&&!forRoom)return {...edge,height};
  // Una sala anterior puede guardar el mismo punto en el paño. La sala nueva
  // guarda el apoyo en la carta, también si otro puesto cambia de disposición.
  const deck=markerSurface(base);
  if(!deck?.w||!deck.h)return null;
  return {key:base,u:clamp((pt.x-deck.x)/deck.w,0,1),v:clamp((pt.y-deck.y)/deck.h,0,1),height,...(edge?{edge}:{})};
}
function restoreMarker(d,anchor){
  const r=markerSurface(anchor.key);
  if(!r?.w||!r.h)return false;
  const drawer=anchor.key==='drawer'||drawerLeaf.contains(sheetGearBodies.get(anchor.key)?.node||null);
  const xy=ground(r.x+r.w*anchor.u,r.y+r.h*anchor.v+recessProjection(frameSurfaceHeight()));
  const b=d.body;
  b.position.set(xy.x,xy.y,frameSurfaceHeight()+anchor.height);b.previousPosition.copy(b.position);b.interpolatedPosition.copy(b.position);
  b.aabbNeedsUpdate=true;b.wakeUp();b.collisionFilterMask=~2;
  d.sheet={key:anchor.key,drawer};d.tablePlaced=true;return true;
}
function matSurfaceFor(anchor){return anchor.drawer?sheetLeafBounds:sheetBounds;}
function restsOnClassFrame(body){return !!body&&(!!body.sheetName||classFrame.supported.has(body));}
const carriedOnFrame=new Map();
let frameGeometry='',furnitureWorld=null,outerWalls=[];
function sizeFurnitureBox(b,half){
  const shape=b.shapes[0];
  if(shape.halfExtents.almostEquals(half,.0002))return;
  shape.halfExtents.copy(half);shape.updateConvexPolyhedronRepresentation();shape.updateBoundingSphereRadius();
  b.updateBoundingRadius();b.updateMassProperties();b.aabbNeedsUpdate=true;
}
function fitOuterWalls(world){
  const {minX,maxX,minY,maxY}=tableRoomBounds();
  const limits=[[minX,0,1,0],[maxX,0,-1,0],[0,minY,0,1],[0,maxY,0,-1]];
  for(let i=0;i<limits.length;i++){
    const [x,y,nx,ny]=limits[i];
    let wall=outerWalls[i];
    if(!wall){
      wall=new C.Body({mass:0,shape:new C.Plane(),material:railMaterial,collisionFilterGroup:2,collisionFilterMask:4});
      wall.tableWall=true;wall.quaternion.setFromVectors(up,vec(nx,ny,0));world.addBody(wall);outerWalls.push(wall);
    }
    wall.position.set(x,y,0);wall.aabbNeedsUpdate=true;
  }
}
function installFrame(world,rect){
  if(furnitureWorld!==world){
    furnitureWorld=world;classFrame.body=null;classFrame.target=null;classFrame.brace=null;classFrame.supported.clear();classFrame.drawerRiders=new Set();carriedOnFrame.clear();
    outerWalls=[];frameGeometry='';
  }
  let b=classFrame.body;
  const signature=[view.portrait,view.tile,view.left,view.top,rect.w,rect.h,frameLayout.matX,frameLayout.matY].join('/');
  if(signature!==frameGeometry){
    frameGeometry=signature;
    const hw=rect.w/(2*view.tile),hh=rect.h/(2*view.tile*view.q);
    const recess=masterPrototype?reserveMaxDepth:0;
    const half=vec(view.portrait?hh:hw,view.portrait?hw:hh,.055-recess/2);
    if(!b){
      b=new C.Body({mass:26,fixedRotation:true,material:woodMaterial,
        collisionFilterGroup:8,collisionFilterMask:5,linearDamping:.58,sleepTimeLimit:.22,sleepSpeedLimit:.055});
      b.addShape(new C.Box(half),vec(0,0,-recess/2));
      b.sheetName='Ficha';classFrame.body=b;world.addBody(b);
    }else sizeFurnitureBox(b,half);
    const mid=frameRestCenter(classFrame.x,classFrame.y);
    b.position.set(mid.x,mid.y,.055+classFrame.height);b.velocity.setZero();b.aabbNeedsUpdate=true;b.wakeUp();
    if(masterPrototype)spentTray.mountApron(b,rect,mid);
    fitOuterWalls(world);
  }
  return b;
}
function attachFurniture(body,origin,pose,name){
  body.sheetName=name;body.frameOffset||=vec(0,0,0);pose.vsub(origin.position,body.frameOffset);
  if(!seatingCards.has(name))body.position.copy(pose);
  body.type=C.Body.KINEMATIC;body.collisionFilterGroup=8;body.collisionFilterMask=5;
  body.aabbNeedsUpdate=true;body.updateMassProperties();
  if(!body.world)commonWorld.addBody(body);
  sheetSupports.push(body);
}
function fitDrawerShape(frame,index,rect,top,thickness){
  let shape=frame.drawerParts[index];
  if(!rect||rect.w<1||rect.h<1){
    if(shape){frame.removeShape(shape);frame.drawerParts[index]=null;frame.wakeUp();}
    return;
  }
  const w=rect.w/(2*view.tile),h=rect.h/(2*view.tile*view.q);
  const half=vec(view.portrait?h:w,view.portrait?w:h,thickness/2);
  const worldTop=classFrame.height+top;
  const center=ground(rect.x+rect.w/2,rect.y+rect.h/2+worldTop*view.tile*view.lift);
  const offset=vec(center.x-frame.position.x,center.y-frame.position.y,top-thickness/2-.055);
  if(!shape){
    shape=new C.Box(half);shape.drawerPart=true;frame.addShape(shape,offset);
    frame.drawerParts[index]=shape;frame.wakeUp();return;
  }
  const prev=frame.shapeOffsets[frame.shapes.indexOf(shape)];
  if(half.almostEquals(shape.halfExtents,.0002)&&prev.almostEquals(offset,.0002))return;
  shape.halfExtents.copy(half);shape.updateConvexPolyhedronRepresentation();shape.updateBoundingSphereRadius();
  prev.copy(offset);frame.updateBoundingRadius();frame.updateMassProperties();frame.aabbNeedsUpdate=true;frame.wakeUp();
}
function pocketOnFrame(mouth,height,depth,origin){
  return {depth,mouth:mouth.map(v=>{
    const p=ground(v.x,v.y+recessProjection(height));
    return {x:p.x-origin.x,y:p.y-origin.y};
  })};
}
function tabletWellsOnFrame(beds,origin){
  return beds.map(bed=>{
    const pocket=equipmentBedPocket(bed);
    return pocketOnFrame(piecePocketMouth(pocket),piecePocketHeight(pocket),pocket.depth,origin);
  });
}
function mountDrawerDeck(frame,visible){
  const top=.07,thickness=.055;
  const origin=frameRestCenter(classFrame.x,classFrame.y);
  const wells=visible&&visible.w>1&&visible.h>1&&drawerProgress>.998?
    tabletWellsOnFrame([...drawerLeaf.querySelectorAll('[data-slot]')],origin):[];
  const height=classFrame.height+top;
  const bounds=visible&&cardBox(pocketOnFrame([
    {x:visible.x,y:visible.y},{x:visible.x+visible.w,y:visible.y+visible.h},
  ],height,0,origin).mouth);
  const holes=bounds?wells.map(well=>well.mouth).filter(poly=>poly.every(p=>
    p.x>=bounds.left&&p.x<=bounds.right&&p.y>=bounds.top&&p.y<=bounds.bottom)):[];
  const inset=holes.length?drawerPocketDepth:0;
  const base=visible&&{...visible,y:visible.y+recessProjection(inset)};
  fitDrawerShape(frame,0,base,top-inset,thickness-inset);
  // La cuna viaja con el cajón y sólo se talla al llegar al tope de apertura.
  const signature=inset?[bounds.left,bounds.right,bounds.top,bounds.bottom,...holes.flatMap(h=>h.flatMap(p=>[p.x,p.y]))]
    .map(n=>Math.round(n*10000)).join('/'):'';
  if(signature===frame.drawerDeckKey)return;
  frame.drawerDeckKey=signature;
  for(const shape of frame.drawerDeck||[])frame.removeShape(shape);
  frame.drawerDeck=inset?fillSocketDeck(frame,bounds,holes,top-.055,inset):[];
  for(const shape of frame.drawerDeck)shape.drawerPart=true;
}
function mountDrawerBody(frame){
  frame.drawerParts||=[];
  const visible=sheetLeafBounds&&cutBox(sheetLeafBounds,localBox(drawer));
  // El frente y el fondo son formas del mismo cuerpo que el bastidor. Un tope
  // bajo el cajón aplica por tanto su reacción a toda la ficha.
  if(masterPrototype)mountDrawerDeck(frame,visible);
  else fitDrawerShape(frame,0,visible,.07,.055);
  fitDrawerShape(frame,1,localBox(drawerHandle),.11,.095);
  fitDrawerShape(frame,2,drawerRailBounds(localBox(drawerHandle.parentElement)),.11,.095);
}
function stepFrameSupports(dt){
  const frame=classFrame.body;if(!frame)return;
  if(frame.pressureSupport){frame.wakeUp();frame.pressureSupport=false;}
  if(typeof piezasDirigidas!=='undefined'&&classFrame.target)frame.localPieceDrop=true;
  driveClassFrame(dt);carriedOnFrame.clear();
  const moving=!!classFrame.target||frame.velocity.lengthSquared()>.00015;
  sheetInMotion=moving||!!classFrame.brace;
  for(const child of sheetSupports){
    if(child===frame||!child.frameOffset||!child.sheetName||seatingCards.has(child.sheetName))continue;
    frame.position.vadd(child.frameOffset,child.position);
    if(moving)child.wakeUp();
    child.velocity.copy(frame.velocity);child.aabbNeedsUpdate=true;
  }
  if(!moving)return;
  for(const body of classFrame.supported.keys()){
    if(body.type!==C.Body.DYNAMIC||body.world!==commonWorld||body.tableDie===heldDie?.source&&heldDie)continue;
    // Las piezas que ya descansaban sin deslizar se llevan por rozamiento estático.
    // Un dado que todavía rueda, o una pieza que recibe un choque lateral, queda libre.
    if(body.angularVelocity.lengthSquared()>.55||body.velocity.distanceSquared(frame.velocity)>.74)continue;
    carriedOnFrame.set(body,body.position.vsub(frame.position));
    body.velocity.copy(frame.velocity);body.wakeUp();
  }
}
function finishFrameStep(world){
  const frame=classFrame.body;if(!frame)return;
  const support=new Map(),drawerRiders=new Set(),foreign=new Set(),edges=[];
  for(const c of world.contacts){
    if(!c.enabled)continue;
    const a=c.bi,b=c.bj;
    if(Math.abs(c.ni.z)<.58){
      if(!b.sheetName&&!carriedOnFrame.has(b))foreign.add(a);
      if(!a.sheetName&&!carriedOnFrame.has(a))foreign.add(b);
      continue;
    }
    const [lower,upper]=c.ni.z>0?[a,b]:[b,a];
    if(upper.type!==C.Body.DYNAMIC||upper===frame)continue;
    if(lower.sheetName){
      support.set(upper,lower);
      const shape=lower===a?c.si:c.sj;
      if(shape?.drawerPart)drawerRiders.add(upper);
    }
    else if(lower.type===C.Body.DYNAMIC)edges.push([lower,upper]);
  }
  for(const [body,base] of classFrame.supported){
    // Dos cuerpos dormidos conservan su último contacto hasta que se despiertan.
    if(body.world===world&&body.sleepState===C.Body.SLEEPING&&base.world===world&&base.sheetName&&!support.has(body)){
      support.set(body,base);if(classFrame.drawerRiders.has(body))drawerRiders.add(body);
    }
  }
  for(let pass=0;pass<edges.length;pass++){
    let found=false;
    for(const [below,above] of edges)if(!support.has(above)&&support.has(below)){support.set(above,support.get(below));if(drawerRiders.has(below))drawerRiders.add(above);found=true;}
    if(!found)break;
  }
  for(const [body,offset] of carriedOnFrame)if(!foreign.has(body)&&support.has(body)){
    frame.position.vadd(offset,body.position);body.velocity.copy(frame.velocity);body.aabbNeedsUpdate=true;
  }
  classFrame.supported=support;classFrame.drawerRiders=drawerRiders;
  readFrameBody();
  for(const child of sheetSupports){
    if(child===frame||!child.frameOffset||!child.sheetName||seatingCards.has(child.sheetName))continue;
    frame.position.vadd(child.frameOffset,child.position);child.aabbNeedsUpdate=true;
  }
}
function syncSheetSupports(){
  if(!supportsDirty||!view.tile||!commonWorld||!frameLayout)return;
  supportsDirty=false;paintFramePlacement();
  const old=new Set(sheetSupports);sheetSupports.length=0;
  if(partidaDirigida&&document.body.dataset.mostrador==='libre'){
    for(const body of old)if(body.world)removeBody(body);
    sheetBounds=sheetLeafBounds=null;classFrame.body=null;frameGeometry='';sheetGearBodies.clear();
    fitOuterWalls(commonWorld);return;
  }
  sheetBounds=localBox(weaponMat);sheetLeafBounds=drawerLeaf.hidden||!drawerProgress?null:localBox(drawerLeaf);
  const frame=installFrame(commonWorld,sheetBounds);sheetSupports.push(frame);
  if(masterPrototype){
    frame.equipmentWells=tabletWellsOnFrame(Object.values(matZones).flatMap(equipmentBeds),frameRestCenter(classFrame.x,classFrame.y));
    bancoDados.tallarReserva(frame);
  }
  mountDrawerBody(frame);
  sheetGearBodies.clear();
  const visibleDrawer=sheetLeafBounds&&cutBox(sheetLeafBounds,localBox(drawer));
  if(partidaDirigida)bancoDados.fitSheet(sheetBounds,visibleDrawer);
  for(const node of [...Object.values(fittedPieces),...lifeNodes]){
    const key=node.dataset.gear||'vida'+lifeNodes.indexOf(node);
    if(!weaponMat.contains(node)||benchGrip?.material===key&&benchGrip.ghost||tablePieces.has(key))continue;
    const slot=mountedCardGeometry(key);if(!slot)continue;
    if(drawerLeaf.contains(node)&&(!visibleDrawer||cutBox(slot.local,visibleDrawer).w<1||cutBox(slot.local,visibleDrawer).h<1))continue;
    const piece=slot.piece,b=piece.body;
    attachFurniture(b,frame,slot.pos||b.position,key);piece.sheetRect=slot.local;sheetGearBodies.set(key,piece);
    syncMountedColliders(piece);
  }
  const live=new Set(sheetSupports);
  for(const b of old)if(!live.has(b)&&b.sheetName&&!tablePieces.has(b.tableKey)){removeBody(b);b.sheetName=null;}
}
// Al soltar cerca del centro visible, toma el centro físico de la cara superior.
// Un dado encajado pertenece al cuerpo compuesto de su carta, con su propia pose.
function dieFaceUnderPointer(pt,skip){
  const hit=projectedRay(pt,skip,r=>!r.body.tableWall&&r.body.collisionResponse);
  if(!hit)return null;
  const {body,shape}=hit;
  const die=shape.mountedDie||body.tableDie;
  if(!die||die.body.shapes[0]!==shape)return null;
  const slot=body.shapes.indexOf(shape),center=body.pointToWorldFrame(body.shapeOffsets[slot]);
  if(distance(pt,project(center.x,center.y,center.z))>die.size*view.tile*.68)return null;
  const q=body.quaternion.mult(body.shapeOrientations[slot]),localUp=q.conjugate().vmult(up);
  const face=shape.faceNormals.findIndex(n=>n.dot(localUp)>.985);
  if(face<0)return null;
  const point=q.vmult(faceCenter(shape,face)).vadd(center);
  return {body,x:point.x,y:point.y,z:point.z};
}
function placeActionDie(h,client,onSheet,stackSupport=null){
  const d=h.source;if(!d)return false;
  const b=d.body,pt=tablePoint(client);
  syncSheetSupports();
  const stack=stackSupport||dieFaceUnderPointer(pt,b);
  const support=stack||placeUnderPointer(pt,b);
  const m=h.models[0],level=m.level.clone();
  if(!onSheet&&!withinTable(client))return false;
  if(h.kind==='stock'){room.reserved.delete(h.index);room.selected.delete(h.index);stopReserveMotion(h.index);}
  const atChest=partidaDirigida&&bancoDados.at(pt);
  const onWood=atChest||!!d.bankEntry&&!valid(ground(pt.x,pt.y));
  d.chestAnchor=null;d.chestBase=null;
  const landing=onSheet||onWood?{x:support.x,y:support.y}:boardDiePosition(support,d),onSupport=landing.x===support.x&&landing.y===support.y;
  // Conserva la cara de la tirada también al recolocar un d4 de una partida anterior.
  if(d.sides===4&&d.value&&reading({sides:4,body:{quaternion:level}}).alignment<.985){
    level.copy(placedAttitude(4,d.value,view.portrait));
  }
  settlingDice.delete(d);b.quaternion.copy(level);
  const floor=(onSupport?support.z:0)+restingHeight(d,level);
  const rest={x:landing.x,y:landing.y,z:floor+.002};
  b.position.set(rest.x,rest.y,Math.max(m.z,floor+.045));
  const drift=stack?0:Math.min(.14,.42/Math.max(.01,Math.hypot(m.vx,m.vy)));
  b.velocity.set(m.vx*drift,m.vy*drift,clamp(m.vz,-.85,0));
  b.angularVelocity.set(0,0,clamp(m.yaw*2,-.65,.65));b.tableSupport=null;
  d.onWood=onSheet||onWood;
  if(d.bankEntry){b.type=C.Body.DYNAMIC;b.updateMassProperties();}
  b.angularFactor.set(0,0,1);b.collisionFilterGroup=1;b.collisionFilterMask=onSheet||onWood?~2:-1;b.aabbNeedsUpdate=true;
  d.tablePlaced=true;d.sheet=null;d.marker=null;d.cardRide=null;d.markerPending=false;
  if(atChest)d.chestAnchor=bancoDados.anchor(rest);
  if(onSheet&&!atChest&&onSupport){
    const onDrawer=!!sheetLeafBounds&&drawerPointHits(client);
    const supportKey=support.body?.tableDie?.sheet?.key||support.body?.sheetName;
    const key=sheetGearBodies.has(supportKey)?supportKey:onDrawer?'drawer':'frame';
    d.sheet={key,drawer:onDrawer};d.marker=markerAnchor(d,rest);if(d.marker)d.markerLayout=markerLayout(d.marker);
  }
  // El cuerpo toca las superficies desde el primer instante. La malla conserva el agarre mientras se endereza.
  const base=onSupport&&support.body&&support.body.material!==floorMaterial?support.body:null;
  m.drop={x:m.x-b.position.x,y:m.y-b.position.y,time:.24,
    support:base?{body:base,height:support.z-base.position.z}:null};
  settlingDice.set(d,m);b.tableDie=d;
  if(!b.world)commonWorld.addBody(b);
  b.wakeUp();benchSimActive=true;visualDirty=true;return rest;
}
function moveGripProxy(proxy,m,dt,exact=false){
  // Entre clics la mano pasa por encima de las piezas que se quieren recoger.
  // El arrastre directo conserva sus contactos y la suelta usa el cuerpo del dado.
  proxy.wakeUp();proxy.quaternion.copy(m.q);proxy.collisionFilterGroup=heldDie.gathering?0:4;
  const delta=vec(m.x-proxy.position.x,m.y-proxy.position.y,m.z-proxy.position.z);
  delta.scale(exact?1/dt:Math.min(1/dt,8/Math.max(.001,delta.length())),proxy.velocity);
  proxy.aabbNeedsUpdate=true;
}
// En una pendiente suave el rozamiento estático compensa el peso tangencial.
function balancePlacedDie(d){
  const b=d.body,slab=b.tableSupport?.body;
  if(!d.tablePlaced||!slab?.tableKey||slab.type!==C.Body.DYNAMIC||b.sleepState===C.Body.SLEEPING)return;
  const normal=slab.vectorToWorldFrame(up);
  if(normal.z<.86)return;
  const relative=b.velocity.vsub(slab.getVelocityAtWorldPoint(b.position,vec(0,0,0)));
  const lift=relative.dot(normal);
  relative.vsub(normal.scale(lift),relative);
  if(Math.abs(lift)>.16||relative.lengthSquared()>.12)return;
  const gravity=commonWorld.gravity,weight=gravity.dot(normal);
  const correction=normal.scale(weight).vsub(gravity).vsub(relative.scale(18));
  const max=-weight*.65;
  if(correction.lengthSquared()>max*max)correction.scale(max/correction.length(),correction);
  const force=correction.scale(b.mass);
  b.force.vadd(force,b.force);
  if(slab.sleepState!==C.Body.SLEEPING)slab.applyForce(force.negate(),b.position.vsub(slab.position));
}
// La velocidad que iguala las posiciones en un paso pertenece al agarre. Al
// perder el apoyo sólo queda la inercia lateral adquirida por contacto con la cara.
function slipOffCard(d,ride){
  const b=d.body,slab=ride.piece.body;
  const falling=slab.type===C.Body.DYNAMIC?Math.min(0,slab.velocity.z):0;
  b.velocity.set(ride.glide.x,ride.glide.y,falling);
  d.cardRide=null;d.marker=null;d.sheet=null;d.tablePlaced=true;
}
// El rozamiento estático transmite el movimiento de la tablilla a una carga en reposo.
function stepCardRiders(dice,grip,dt){
  const carry=grip?.carriedSlab;
  let slipping=false;
  if(carry){
    const samples=grip.samples,last=samples.at(-1),swipe=tableSwipe(samples,last.t);
    // Un tirón debe recorrer una distancia apreciable en la ventana real del puntero.
    // Levantar la carta, cambiar de lecho o frenar tras un traslado no son tirones.
    const speed=Math.hypot(swipe.vx,swipe.vy/view.q)/view.tile;
    const duration=Math.min(swipeWindow,last.t-samples[0].t)/1000;
    slipping=carry.coast<.09&&speed>12&&speed*duration>.65;
  }
  for(const d of dice){
    const ride=d.cardRide;
    if(!ride){if(d.body.world===commonWorld&&!heldModelFor(d))balancePlacedDie(d);continue;}
    const {piece,offset}=ride,slab=piece.body,b=d.body;
    const held=carry?.model===piece,seating=seatingCards.has(piece.key);
    const target=slab.pointToWorldFrame(offset),delta=target.vsub(b.position);
    const at=slab.pointToLocalFrame(b.position);
    // El salto vertical que salva un marco no desplaza por sí solo la carga fuera de la madera.
    const displaced=Math.hypot(at.x-offset.x,at.y-offset.y)>Math.max(.32,d.size*1.5);
    if(b.world!==commonWorld||heldModelFor(d)){
      d.cardRide=null;d.marker=null;d.sheet=null;continue;
    }
    if(held&&slipping||displaced){slipOffCard(d,ride);continue;}
    const loose=!held&&!seating&&!slab.sheetName;
    if(loose){
      // La madera y el dado conservan el contacto durante el breve aterrizaje.
      // Una pendiente pronunciada, un golpe lateral o la pérdida del apoyo lo libera.
      const normal=slab.vectorToWorldFrame(up);
      const elapsed=(ride.landingTime||0)+dt;
      if(slab.type!==C.Body.DYNAMIC||normal.z<.86||Math.abs(at.z-offset.z)>.10||
          Math.hypot(at.x-offset.x,at.y-offset.y)>.13||elapsed>1.4){
        slipOffCard(d,ride);continue;
      }
      ride.landingTime=elapsed;
      if(elapsed>.18&&ridesOnSlab(b,slab)&&slab.velocity.lengthSquared()<.001&&slab.angularVelocity.lengthSquared()<.002&&
          commonWorld.contacts.some(c=>c.enabled&&(c.bi===slab&&c.ni.z<-.6||c.bj===slab&&c.ni.z>.6))){
        slab.quaternion.mult(ride.rotation,b.quaternion);b.aabbNeedsUpdate=true;
        slab.sleep();b.sleep();d.cardRide=null;d.marker=null;d.sheet=null;continue;
      }
    }
    // La cara apoyada sigue la ligera inclinación de la tablilla al cogerla o depositarla.
    slab.quaternion.mult(ride.rotation,b.quaternion);b.aabbNeedsUpdate=true;
    if(!held&&!seating&&slab.sheetName){
      // El último paso del encaje coloca la carta exactamente en su lecho.
      b.position.copy(target);b.previousPosition.copy(target);b.interpolatedPosition.copy(target);
      b.velocity.copy(slab.velocity);b.aabbNeedsUpdate=true;
      d.cardRide=null;
      d.sheet={key:piece.key,drawer:drawerLeaf.contains(piece.node)};
      d.marker=markerAnchor(d,target);if(d.marker)d.markerLayout=markerLayout(d.marker);
    }else{
      // Usa velocidad para que Cannon pueda resolver un choque con otra pieza.
      slab.getVelocityAtWorldPoint(target,b.velocity);
      const glide=throwVelocity(b.velocity.x,b.velocity.y,1,1.25),blend=1-Math.exp(-dt/.075);
      ride.glide.x=mix(ride.glide.x,glide.x,blend);
      ride.glide.y=mix(ride.glide.y,glide.y,blend);
      b.velocity.vadd(delta.scale(1/dt),b.velocity);
    }
    b.wakeUp();
  }
}
function stepMaterialWorld(dt){
  if(!room?.bench.gear||!view.tile)return;
  const world=dieWorld();syncSheetSupports();stepFrameSupports(dt);
  for(const piece of tablePieces.values())syncMountedColliders(piece);
  if(partidaDirigida)direccion.sincronizarSoportes(world,dt);
  if(partidaDirigida)bancoDados.physics(world,dt);
  if(!masterPrototype)for(const [role,b] of tokenSupports){
    const other=role==='otherFoe',token=other?sweepOtherPose():role==='hero'?hero:foe;b.collisionResponse=other?sweep.foes[1-sweep.active].hp>0:role==='hero'?room.heroHP>0:health>0;b.collisionFilterMask=b.collisionResponse?-1:0;
    movePawnSupport(b,token,sizes[other?'foe':role],dt);
  }
  const desired=new Set([...visibleStock(),...gearOnMap(),...resultDice()]);
  if(sweepVariant)for(const d of sweepPieces())desired.add(d);
  for(const d of tableDiceBodies)if(!desired.has(d)||heldModelFor(d)||deferredDie(d)){
    removeBody(d.body);tableDiceBodies.delete(d);
  }
  for(const d of desired){
    if(heldModelFor(d)||deferredDie(d)||flight?.dice.includes(d))continue;
    if(partidaDirigida&&d.chestAnchor)bancoDados.follow(d);
    if(d.marker&&!d.cardRide){
      const layout=markerLayout(d.marker);
      if(d.markerPending||d.markerLayout!==layout){
        d.markerPending=!restoreMarker(d,d.marker);d.markerLayout=layout;
        if(d.markerPending){removeBody(d.body);tableDiceBodies.delete(d);continue;}
      }
    }
    if(d.sheet?.drawer&&!sheetLeafBounds)continue;
    if(d.index!=null&&!room.dice[d.index]?.spent&&room.reserved.has(d.index))continue;
    const b=d.body;b.angularFactor.set(0,0,1);b.collisionFilterGroup=1;
    if(!b.world)world.addBody(b);tableDiceBodies.add(d);b.tableDie=d;
  }
  const held=heldDie?.source,m=heldDie?.models[0];
  if(held&&m){
    if(!dieProxy||dieProxy.source!==held){
      removeBody(dieProxy);
      if(heldDie.kind==='gear'){
        dieProxy=held.body;dieProxy.type=C.Body.KINEMATIC;dieProxy.updateMassProperties();
        dieProxy.angularVelocity.setZero();dieProxy.force.setZero();dieProxy.torque.setZero();
      }else dieProxy=new C.Body({type:C.Body.KINEMATIC,shape:held.body.shapes[0],material:dieMaterial,collisionFilterMask:-1});
      dieProxy.source=held;dieProxy.position.set(m.x,m.y,m.z);dieProxy.wakeUp();
      // La mano regula la altura sobre el bastidor. Durante la extracción el cursor
      // no debe empujar toda la ficha al atravesar el labio de una cubeta.
      dieProxy.collisionFilterMask&=~8;
      if(!dieProxy.world)world.addBody(dieProxy);
    }
    moveGripProxy(dieProxy,m,dt,heldDie.kind==='gear');
    const models=heldDie.gathering||heldDie.strikeModels;
    if(models)for(const [d,pose] of models){
      if(d===held)continue;
      if(!pose.carryProxy){
        const proxy=new C.Body({type:C.Body.KINEMATIC,shape:d.body.shapes[0],material:dieMaterial});
        if(heldDie.gathering)proxy.collisionFilterMask&=~8;
        proxy.gripCompanion=true;proxy.position.set(pose.x,pose.y,pose.z);
        world.addBody(proxy);pose.carryProxy=proxy;
      }
      moveGripProxy(pose.carryProxy,pose,dt);
    }
  }else if(dieProxy){removeBody(dieProxy);dieProxy=null;}
  const g=benchGrip;
  if(g?.carriedSlab)stepSlabCarry(g,dt);
  if(seatingCards.size)stepSeatingCards(dt);
  stepCardRiders(desired,g,dt);
  world.step(dt);finishFrameStep(world);
  for(const b of tokenSupports.values())if(b.tableBlocked){
    const pawn=b.tablePawn;
    pawn.z=Math.max(0,b.position.z-b.tableHalfHeight);
    pawn.vz=Math.max(0,pawn.vz);b.tableBlocked=false;
  }
  refreshDieSupports(world,dt);
  if(typeof piezasDirigidas!=='undefined'){
    for(const c of world.contacts){
      if(!c.enabled)continue;
      const [a,b]=[c.bi,c.bj];
      const die=a.tableDie?a.tableDie:b.tableDie;
      const solid=a.tableDie?b:a;
      if(!die)continue;
      if(solid.material===dieMaterial&&Math.abs(c.getImpactVelocityAlongNormal())>.12){
        piezasDirigidas.contactoEntreDados(die,solid.tableDie||solid.source);
      }
      if(solid.localPawn||solid.localPieceDrop||solid.localFracture||solid===g?.carriedSlab?.model.body||
          solid.sheetName&&classFrame.body?.localPieceDrop){
        piezasDirigidas.contactoDePieza(die);
      }
    }
    for(const b of world.bodies)if(b.localPieceDrop&&b.sleepState===C.Body.SLEEPING)b.localPieceDrop=false;
  }
  for(const b of world.bodies)if(b.material===dieMaterial&&b.type===C.Body.DYNAMIC&&b.collisionFilterGroup===1)containBoardDie(b);
  for(const d of desired){
    if(heldModelFor(d)||settlingDice.has(d)||d.cardRide)continue;
    const carrier=classFrame.supported.get(d.body);
    if(!carrier){
      if(d.sheet&&d.body.world===world){
        const r=matSurfaceFor(d.sheet),b=d.body.position,p=project(b.x,b.y,b.z);
        if(!r||p.x<r.x||p.y<r.y||p.x>r.x+r.w||p.y>r.y+r.h||b.z<.045){d.sheet=null;d.marker=null;}
      }
      continue;
    }
    const inLeaf=classFrame.drawerRiders.has(d.body)||!!fittedPieces[carrier.sheetName]&&drawerLeaf.contains(fittedPieces[carrier.sheetName]);
    const r=inLeaf?sheetLeafBounds:sheetBounds;if(!r)continue;
    const b=d.body.position,p=project(b.x,b.y,b.z);
    const key=sheetGearBodies.has(carrier.sheetName)?carrier.sheetName:inLeaf?'drawer':'frame';
    d.sheet={drawer:inLeaf,key,u:(p.x-r.x)/r.w,v:(p.y-r.y)/r.h};
    if(d.marker){
      const anchor=markerAnchor(d,b);
      if(anchor){d.marker=anchor;d.markerLayout=markerLayout(anchor);}
    }
  }
  let slide=0,pan=0;
  for(const c of world.contacts){
    if(!c.enabled||c.multiplier<=0||Math.abs(c.ni.z)<.65)continue;
    const b=c.ni.z>0?c.bj:c.bi,below=b===c.bi?c.bj:c.bi;
    if(!b.tableKey||b.type!==C.Body.DYNAMIC||b.sleepState===C.Body.SLEEPING||below.material===dieMaterial)continue;
    const point=b.position.vadd(b===c.bi?c.ri:c.rj);
    const velocity=b.getVelocityAtWorldPoint(point,vec(0,0,0));
    velocity.vsub(below.getVelocityAtWorldPoint(point,vec(0,0,0)),velocity);
    const normalSpeed=velocity.dot(c.ni);
    const speed=Math.sqrt(Math.max(0,velocity.lengthSquared()-normalSpeed*normalSpeed));
    if(speed>slide){slide=speed;pan=roomDiePan(b.position);}
  }
  if(slide>.18)woodSound('slide',Math.min(.83,slide*.32),pan);
  if(woodContacts.size>120)for(const [k,t] of woodContacts)if(world.time-t>1)woodContacts.delete(k);
  benchSimActive=sheetInMotion||!!benchGrip?.preview||world.bodies.some(b=>b.type===C.Body.DYNAMIC&&b.sleepState!==C.Body.SLEEPING);
}
// Un dado apoyado en el canto de una tablilla puede vibrar entre dos contactos.
// Se duerme en la postura alcanzada si la cara, la posición y la inclinación se mantienen.
function settleSupportedDice(cast,dt){
  cast.supportRest||=new Map();
  cast.nudges??=new Map();
  for(const d of cast.dice){
    const b=d.body;if(b.world!==cast.world)continue;
    const now=cast.world.time,grounded=cast.world.contacts.some(c=>c.enabled&&(c.bi===b&&c.ni.z<-.25||c.bj===b&&c.ni.z>.25));
    const q=b.quaternion,probe=cast.supportRest.get(b);
    const axes=d.sides===4?dieShapes.get(4).vertices:dieShapes.get(d.sides).normals;
    let first=-2,second=-2;for(const v of axes){const z=q.vmult(v).z;if(z>first){second=first;first=z;}else if(z>second)second=z;}
    d.cocked=first-second<.075||d.sides===4&&first<.985;
    const asleep=b.sleepState===C.Body.SLEEPING;if(asleep&&!d.cocked)continue;
    // En una arista el solver puede alternar contactos y velocidades aunque el dado conserve su cara y su postura.
    const lastSupport=grounded||asleep?now:probe?.lastSupport??-1;
    if(now-lastSupport>.23){cast.supportRest.delete(b);continue;}
    if(!probe||b.position.distanceSquared(probe.p)>.055**2||Math.abs(q.x*probe.q.x+q.y*probe.q.y+q.z*probe.q.z+q.w*probe.q.w)<.989){
      cast.supportRest.set(b,{p:b.position.clone(),q:q.clone(),lastSupport,time:0});continue;
    }
    probe.lastSupport=lastSupport;probe.time+=dt;
    if(probe.time<(d.sides===4&&d.cocked?.48:.78)||!grounded&&!asleep)continue;
    if(!d.cocked){b.sleep();continue;}
    // Un dado montado entre el canto y la pared vuelve a rodar hacia el interior, sin asignarle una cara.
    const tries=(cast.nudges.get(b)||0)+1;cast.nudges.set(b,tries);cast.supportRest.delete(b);
    const x=(columns-1)/2-b.position.x,y=(rows-1)/2-b.position.y,length=Math.hypot(x,y),nx=length>.08?x/length:.8,ny=length>.08?y/length:.6;
    b.wakeUp();const push=1.4+Math.min(tries,3)*.55;b.velocity.set(nx*push,ny*push,2.1+Math.min(tries,3)*.55);
    b.angularVelocity.set(-ny*6+.75,nx*6-.6,1.25);
    if(fitTable){room.rollDetail='El dado ha quedado de canto y vuelve a rodar.';announce(room.rollDetail);}
  }
}
