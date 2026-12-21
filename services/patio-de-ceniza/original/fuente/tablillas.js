// Cada cara se imprime una sola vez para una proporción y resolución dadas.
// Su proyección sigue al sólido; los dados continúan siendo cuerpos independientes.
const seatingCards=new Map();
const lifeSeal=new Image();
lifeSeal.src=assets.lifeSeal;
let cardPaintQueued=false;
let facePixels=0;
const tabletFaces=new Map();
const surfaceBudget=5*1024*1024;

function galleryArt(g,id,w,end,rim){
  const image=fittedPieces[id].illustration;
  // El marco sigue las cuatro esquinas de la pintura, incluidas las panorámicas.
  const scale=.967*Math.min(w/image.naturalWidth,end/image.naturalHeight);
  const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
  const left=(w-width)/2,top=(end-height)/2;
  const lip=rim*.65;
  if(masterPrototype){
    const frame={x:left-lip,y:top-lip,w:width+2*lip,h:height+2*lip};
    const bevel=g.createLinearGradient(0,frame.y,0,frame.y+frame.h);
    bevel.addColorStop(0,'#896c4e');bevel.addColorStop(.22,'#684c35');bevel.addColorStop(1,'#493426');
    colourRect(g,frame,bevel,rim*1.5);
    g.save();rectPath(g,{x:left,y:top,w:width,h:height},rim);g.clip();
    g.drawImage(image,left,top,width,height);
    const shade=g.createLinearGradient(0,top,0,top+height);
    shade.addColorStop(0,'#160e0b45');shade.addColorStop(.07,'#160e0b00');
    g.fillStyle=shade;g.fillRect(left,top,width,height);g.restore();
    return;
  }
  g.fillStyle='#a78a61';g.fillRect(left-lip,top-lip,width+2*lip,height+2*lip);
  g.fillStyle='#30291e';g.fillRect(left-lip*.45,top-lip*.45,width+lip*.9,height+lip*.9);
  g.drawImage(image,left,top,width,height);
}

function letterTablet(g,id,w,h,foot,caption,left=0,top=h*foot.artEnd){
  // Grabar en unidades de casilla conserva el calibre y las líneas de base en todas las caras.
  const scale=h/(1000*slabSizes[id][1]*view.q),margin=26,available=w*foot.socketStart/scale-margin*2;
  g.save();g.translate(left,top);g.scale(scale,scale);
  g.textBaseline='alphabetic';g.fillStyle='#ffedc8';
  g.font='600 97px "Cinzel de clase",Georgia,serif';
  const name=id==='armor'?'Acolchada':fittedGear[id].short;
  const words=name.split(' ');
  const stacked=words.length>1&&g.measureText(name).width>available;
  if(stacked){
    words.forEach((word,index)=>g.fillText(word,margin,129+index*116));
  }else{
    g.fillText(name,margin,129);
    const detail=caption==='Consumible'?'':id==='potion'?'Curación':id==='armor'?caption.split(' · ')[0]:
      caption.replace('Una mano','1 mano').replace('Dos manos','2 manos').replace(' de acción',' DA');
    g.font='500 74px "Cinzel de clase",Georgia,serif';
    g.fillStyle='#e7d3b0';g.fillText(detail,margin,252);
  }
  g.restore();
}

function composeTablet(g,id,w,h,front,caption){
  const foot=front?tabletFootprint(id):null;
  if(front&&slabSizes[id]===twoHandTablet){swordSample.paintFace(g,id,w,h,foot,caption);return;}
  if(masterPrototype)paintTabletTimber(g,0,0,w,h);else g.drawImage(woodenStock(),0,0,w,h);
  g.fillStyle='#261b1659';g.fillRect(0,0,w,h);
  if(!front){
    g.save();g.globalAlpha=.45;compass(g,w/2,h/2,Math.min(w,h)*.32);g.restore();
    return;
  }
  const end=h*foot.artEnd,rim=Math.min(w,h)*.018;
  galleryArt(g,id,w,end,rim);
  const rail=g.createLinearGradient(0,end,0,h);
  rail.addColorStop(0,'#25190faa');rail.addColorStop(.13,'#3c291c7a');
  rail.addColorStop(.65,masterPrototype?'#2619103b':'#3a281b61');rail.addColorStop(1,'#261a11ac');
  g.fillStyle=rail;g.fillRect(0,end,w,h-end);
  g.fillStyle='#b9945c81';g.fillRect(0,end,w,rim*.43);
  if(!masterPrototype){g.fillStyle='#b9945c55';g.fillRect(rim,h-rim,w-2*rim,rim*.45);}
  letterTablet(g,id,w,h,foot,caption);
}
function cachedTablet(id,w,h,front){
  const data=fittedGear[id];
  const caption=front?(fittedPieces[id].inscription.textContent||data.caption):'';
  // Sólo la forma de la pieza cambia su composición. El giro, la elevación y el
  // movimiento no obligan a preparar otra pintura ni a volver a medir el texto.
  const aspect=Math.max(.125,Math.round(w/h*1000)/1000);
  const target=Math.max(w,h)*Math.min(devicePixelRatio||1,2)*tableMagnification();
  const edge=target<=160?160:target<=288?288:target<=480?480:target<=800?800:1280;
  const artId=id==='axe2'?'axe':id;
  const key=[artId,aspect,edge,front,caption].join('|');
  let tile=tabletFaces.get(key);
  if(tile){tabletFaces.delete(key);tabletFaces.set(key,tile);return tile;}
  tile=document.createElement('canvas');
  tile.width=Math.round(edge*Math.min(1,aspect));tile.height=Math.round(edge*Math.min(1,1/aspect));
  const ink=tile.getContext('2d'),height=100,width=height*aspect;
  ink.scale(tile.width/width,tile.height/height);
  const [w0,h0]=slabSizes[id],cx=tabletCorner*width/w0,cy=tabletCorner*height/h0;
  if(masterPrototype){trace(ink,tabletOutline({x:0,y:0,w:width,h:height},cx,cy));ink.clip();}
  composeTablet(ink,artId,width,height,front,caption);
  if(masterPrototype){
    trace(ink,tabletOutline({x:0,y:0,w:width,h:height},cx,cy));
    const rim=ink.createLinearGradient(0,0,width*.2,height);
    rim.addColorStop(0,'#cba78266');rim.addColorStop(.26,'#93714e20');rim.addColorStop(1,'#2a1c1794');
    ink.strokeStyle=rim;ink.lineWidth=Math.min(cx,cy)*.22;ink.stroke();
  }
  tabletFaces.set(key,tile);facePixels+=tile.width*tile.height;
  while(facePixels>surfaceBudget&&tabletFaces.size>1){
    const oldest=tabletFaces.keys().next().value,expired=tabletFaces.get(oldest);
    facePixels-=expired.width*expired.height;tabletFaces.delete(oldest);
  }
  return tile;
}
function paintTabletSurface(ink,piece,points,front){
  const [a,b,,c]=points;
  const w=piece.dim[0]*view.tile,h=piece.dim[1]*view.tile*view.q;
  if(w<=0||h<=0||distance(a,b)<.8||distance(a,c)<.8)return;
  const face=piece.key.startsWith('vida')?lifeSeal:cachedTablet(piece.key,w,h,front);
  ink.save();ink.transform((b.x-a.x)/w,(b.y-a.y)/w,(c.x-a.x)/h,(c.y-a.y)/h,a.x,a.y);
  if(front&&piece.key==='greatsword'){
    const image=fittedPieces.greatsword.illustration,{x,y,aw,ah}=swordArtBounds(piece.key,w,h);
    const normal=piece.body.vectorToLocalFrame(up);
    const yaw=clamp(normal.x/.18,-1,1),pitch=clamp(normal.y*(view.portrait?-1:1)/.18,-1,1);
    ink.drawImage(paintedRelief.sword(image,yaw,pitch),x,y,aw,ah);
  }
  ink.drawImage(face,0,0,w,h);ink.restore();
}
// Se utiliza también para la animación reglada del hacha arrojada.
function flatCard(key){
  return {key,dim:slabSizes[key.startsWith('vida')?'vida':key],body:new C.Body()};
}
function mountedCardGeometry(id,rect){
  const node=fittedPieces[id]||lifeNodes[Number(id.slice(4))];
  if(!node||!view.tile||!weaponMat.contains(node))return null;
  rect=rect||node.getBoundingClientRect();
  if(rect.width<=1||rect.height<=1)return null;
  const bounds=tableRect(rect);
  const local={x:bounds.x,y:bounds.y,w:bounds.width,h:bounds.height};
  const piece=physicalSlab(id),height=seatSurfaceHeight(node)+piece.dim[2]/2;
  const center=ground(local.x+local.w/2,local.y+local.h/2+height*view.tile*view.lift);
  const pocket=masterPrototype?mountedPocket(id,node):null;
  const pos=pocket?piecePocketPose(pocket):vec(center.x,center.y,height),q=new C.Quaternion();
  q.setFromEuler(0,0,view.portrait?-Math.PI/2:0);
  if(!tablePieces.has(id)&&!seatingCards.has(id)){
    piece.body.position.copy(pos);piece.body.quaternion.copy(q);piece.body.aabbNeedsUpdate=true;
  }
  return {piece,pos,q,corners:slabCorners(piece),rect,local,pocket};
}
function paintMountedCard(el,id,force=false){
  const paper=el.querySelector('.carved-face');
  if(!paper||!view.tile||!weaponMat.contains(el)||tablePieces.has(id)||seatingCards.has(id))return;
  const slot=mountedCardGeometry(id);if(!slot)return;
  const {piece,local,corners}=slot,r=local,dpi=Math.min(devicePixelRatio||1,2);
  const sockets=Array.from(el.querySelectorAll('.die-bunk'));
  const states=sockets.map(b=>b.dataset.away+'/'+b.dataset.ready+'/'+b.dataset.hasDie).join(',');
  const stamp=[r.w,r.h,view.portrait,view.q,dpi,states,el.dataset.armed,el.dataset.thrown,el.querySelector('small').textContent,document.fonts.status].join('|');
  if(!force&&paper.dataset.stamp===stamp)return;
  // La tinta ya se dibuja en la mesa. Aquí sólo se colocan las zonas de
  // contacto y foco del mismo poliedro para ratón, tacto y teclado.
  paper.dataset.stamp=stamp;
  for(const dock of sockets){
    const n=Number(dock.dataset.socket),s=slabSocket(piece,n,corners);if(!s)continue;
    const radius=s.radius||s.size*view.tile;
    dock.style.left=(100*(s.screen.x-r.x)/r.w)+'%';dock.style.top=(100*(s.screen.y-r.y)/r.h)+'%';
    const diameter=Math.max(radius*2.03,matchMedia('(pointer:coarse)').matches?Math.min(35,r.w*.29):14);
    dock.style.width=(100*diameter/r.w)+'%';dock.style.height=(100*diameter/r.h)+'%';
  }
}
function queueMountedCards(){
  if(cardPaintQueued)return;cardPaintQueued=true;
  requestAnimationFrame(()=>{cardPaintQueued=false;if(!view.tile||!room?.bench?.gear)return;
    for(const [id,el] of Object.entries(fittedPieces))paintMountedCard(el,id);
  });
}
function snapshotPose(piece,pocket=null){
  return {dim:[...piece.dim],pos:piece.body.position.clone(),q:piece.body.quaternion.clone(),pocket};
}
function snapshotLife(id){
  const loose=tablePieces.get(id);
  if(loose)return snapshotPose(loose,benchGrip?.material===id?benchGrip.carriedSlab?.extraction?.pocket:null);
  const mount=mountedCardGeometry(id);
  if(!mount)return null;
  const move=seatingCards.get(id);
  return snapshotPose(mount.piece,move?move.opening:mount.pocket);
}
function cardBox(points){
  const xs=points.map(v=>v.x),ys=points.map(v=>v.y),left=Math.min(...xs),top=Math.min(...ys),right=Math.max(...xs),bottom=Math.max(...ys);
  return {x:left,y:top,left,top,right,bottom,width:right-left,height:bottom-top};
}
function graspPoint(b,dim,screen){
  // Intersección del rayo de la cámara con la cara. Funciona aunque la pieza
  // esté ladeada, girada o boca abajo; la mano puede agarrar también el canto.
  const base=ground(screen.x,screen.y),high=ground(screen.x,screen.y+view.tile*view.lift);
  const ray=vec(high.x-base.x,high.y-base.y,1),origin=vec(base.x,base.y,0);
  const normal=b.vectorToWorldFrame(up),denom=normal.dot(ray);
  const face=b.pointToWorldFrame(vec(0,0,(denom<0?-1:1)*dim[2]/2));
  const z=Math.abs(denom)>.08?normal.dot(face.vsub(origin))/denom:b.position.z;
  return b.pointToLocalFrame(origin.vadd(ray.scale(z)));
}
function beginSlabCarry(g){
  const id=g.material,loose=tablePieces.get(id);
  const mount=loose||masterPrototype&&g.role==='bag'?null:mountedCardGeometry(id,g.box);
  const piece=loose||mount?.piece||physicalSlab(id),b=piece.body;
  if(!loose&&!mount){
    // Un consumible que sale del bolsillo nace en el mismo punto de la mesa.
    const r=tableRect(g.box),h=piece.dim[2]/2+(masterPrototype&&weaponMat.contains(g.source)?frameSurfaceHeight():0);
    const p=ground(r.x+r.width/2,r.y+r.height/2+h*view.tile*view.lift);
    b.position.set(p.x,p.y,h);b.quaternion.setFromEuler(0,0,view.portrait?-Math.PI/2:0);
  }
  const local=graspPoint(b,piece.dim,tablePoint(g.start));
  // Toma sólo los dados apoyados en esta carta, también cuando hay uno encima de otro.
  for(const die of tableDiceBodies){
    if(!heldModelFor(die)&&(ridesOnSlab(die.body,b)||restsOnSlabFace(die,piece))){
      die.cardRide={piece,offset:b.pointToLocalFrame(die.body.position),
        rotation:b.quaternion.conjugate().mult(die.body.quaternion),glide:{x:0,y:0}};
      die.onWood=true;die.body.collisionFilterMask&=~2;
      if(partidaDirigida)piezasDirigidas.contactoDePieza(die);
    }
  }
  if(loose){
    g.saved={pos:b.position.clone(),q:b.quaternion.clone(),vel:b.velocity.clone(),spin:b.angularVelocity.clone()};
  }
  g.carriedSlab={model:piece,local,rotation:b.quaternion.clone(),lastMotion:null,coast:0,pocket:mount?.pocket};
  if(!loose)freeSlab(piece);
  piece.provisional=!loose;g.preview=piece;
  b.type=C.Body.KINEMATIC;b.updateMassProperties();
  if(mount?.pocket){
    const pocket=seatingCards.get(id)?.opening||mount.pocket;
    if(b.position.z-piece.dim[2]/2<piecePocketHeight(pocket)-.001){
      g.carriedSlab.extraction={pocket,z:b.position.z,age:0};
    }
    b.collisionFilterMask&=~8;
  }
  b.velocity.setZero();b.angularVelocity.setZero();b.wakeUp();
  wakeTableNeighbors(b.position,b.boundingRadius);
  seatingCards.delete(id);g.source.removeAttribute('data-seating');g.ghost.classList.add('grip-measure');
}
// El dado apoyado sobre la tablilla es carga. Incluirlo entre los obstáculos haría
// que la mano levantase la carta para salvar el mismo dado que acaba de levantar.
function ridesOnSlab(body,slab){
  for(let support=body.tableSupport?.body;support;support=support.tableSupport?.body){
    if(support===slab)return true;
    if(!support.tableDie||support===body||support.position.z>=body.position.z)break;
    body=support;
  }
  return false;
}
function restsOnSlabFace(die,piece){
  // Un dado recién colocado o restaurado de la sala puede esperar aún su primer contacto.
  const slab=piece.body,b=die.body,at=slab.pointToLocalFrame(b.position),[w,h,t]=piece.dim;
  if(Math.abs(at.x)>w/2||Math.abs(at.y)>h/2||at.z<t/2||at.z>t/2+die.size+.035)return false;
  const rotation=slab.quaternion.conjugate().mult(b.quaternion);
  const gap=at.z-t/2-restingHeight(die,rotation);
  return Math.abs(gap)<.035&&Math.abs(b.velocity.vsub(slab.velocity).dot(slab.vectorToWorldFrame(up)))<.5;
}
function isSlabLoad(body,piece){
  if(body.tableDie?.cardRide?.piece===piece||ridesOnSlab(body,piece.body))return true;
  if(!body.tableDie)return false;
  // Al cruzar el canto puede perderse un contacto durante un paso. La mano
  // sigue pasando por debajo mientras el dado se solape con la cara superior.
  const p=piece.body.pointToLocalFrame(body.position),[w,h,t]=piece.dim,r=body.boundingRadius;
  return p.z>=t/2&&Math.abs(p.x)<=w/2+r&&Math.abs(p.y)<=h/2+r;
}
function carriedSlabFloor(piece,goal){
  const b=piece.body;
  if(b.aabbNeedsUpdate)b.updateAABB();
  const lo=b.aabb.lowerBound,hi=b.aabb.upperBound;
  const x=goal.x-b.position.x,y=goal.y-b.position.y,pad=.09;
  // La mano salva el canto cuando llega la primera esquina de la tablilla,
  // aunque el dedo aún esté fuera del marco o el cajón.
  const left=lo.x+Math.min(0,x)-pad,right=hi.x+Math.max(0,x)+pad;
  const top=lo.y+Math.min(0,y)-pad,bottom=hi.y+Math.max(0,y)+pad;
  let floor=0;
  for(const other of commonWorld.bodies){
    if(other===b||!other.collisionResponse||!(other.sheetName||other.tableKey||other.tableRole||other.tableDie)||isSlabLoad(other,piece))continue;
    if(other.aabbNeedsUpdate)other.updateAABB();
    const lower=other.aabb.lowerBound,upper=other.aabb.upperBound;
    if(right<lower.x||left>upper.x||bottom<lower.y||top>upper.y||lower.z>b.position.z+.45)continue;
    floor=Math.max(floor,upper.z);
  }
  return floor;
}
function stepSlabCarry(g,dt){
  const carry=g.carriedSlab,b=carry.model.body,screen=tablePoint(g.last);
  if(carry.extraction){
    const lift=carry.extraction,anchor=piecePocketPose(lift.pocket);
    const t=clamp((lift.age+=dt)/(reduced.matches?.038:.10),0,1);
    anchor.z=mix(lift.z,piecePocketHeight(lift.pocket)+carry.model.dim[2]/2+.03,ease(t));
    anchor.vsub(b.position).scale(1/dt,b.velocity);
    b.quaternion.copy(carry.rotation);b.aabbNeedsUpdate=true;b.wakeUp();visualDirty=true;
    if(t===1)carry.extraction=null;
    return;
  }
  const support=placeUnderPointer(screen,b,hit=>!isSlabLoad(hit.body,carry.model)),velocity=tableSwipe(g.samples,g.samples.at(-1).t);
  const lastSample=g.samples.at(-1);
  if(lastSample!==carry.lastMotion){carry.lastMotion=lastSample;carry.coast=0;}
  carry.coast+=dt;
  const tiltGain=reduced.matches?0:.029*Math.exp(-8*carry.coast)/view.tile;
  const pitch=clamp(velocity.vy*tiltGain,-.15,.15),roll=clamp(-velocity.vx*tiltGain,-.15,.15);
  const tilt=oriented(pitch,roll),rotation=new C.Quaternion();
  rotation.setFromEuler(tilt.x,tilt.y,0);rotation.mult(carry.rotation,rotation);
  const blend=1-Math.exp(-dt*42);
  b.quaternion.slerp(rotation,blend,b.quaternion);
  const local=b.vectorToWorldFrame(carry.local);
  const lift=reduced.matches?.08:.19;
  let height=support.z+carry.model.dim[2]/2+lift;
  let p=ground(screen.x,screen.y+(height+local.z)*view.tile*view.lift);
  const floor=carriedSlabFloor(carry.model,{x:p.x-local.x,y:p.y-local.y});
  height=Math.max(height,floor+(b.position.z-b.aabb.lowerBound.z)+lift);
  p=ground(screen.x,screen.y+(height+local.z)*view.tile*view.lift);
  const goal=vec(p.x-local.x,p.y-local.y,height);
  goal.vsub(b.position).scale(blend/dt,b.velocity);
  b.wakeUp();b.aabbNeedsUpdate=true;visualDirty=true;
}
function seatCardModel(id,from){
  if(!from)return;
  const el=fittedPieces[id]||lifeNodes[Number(id.slice(4))];
  if(!weaponMat.contains(el))return;
  const model=physicalSlab(id);
  if(reduced.matches){
    mountedCardGeometry(id);return;
  }
  el.dataset.seating='true';
  const record={model,el,from,age:0};
  const pocket=masterPrototype?mountedPocket(id,el):null;
  if(pocket){
    const end=piecePocketPose(pocket),half=model.dim[2]/2;
    const old=from.pocket,oldPlane=old?piecePocketHeight(old):0;
    const tilt=from.q.vmult(up);
    const aligns=distance(end,from.pos)<.004&&tilt.z>.999&&from.pos.z>=end.z-.005;
    const extra=half+Math.hypot(model.dim[0],model.dim[1])*.5*Math.hypot(tilt.x,tilt.y);
    const height=Math.max(from.pos.z,oldPlane+extra+.018,piecePocketHeight(pocket)+extra+.035,end.z+.038);
    record.path=aligns?{duration:.12,height:from.pos.z,raise:0,slide:0}:
      {height,raise:height>from.pos.z+.006?.082:0,slide:clamp(.075+distance(end,from.pos)*.034,.075,.165),duration:0};
    if(!aligns)record.path.duration=record.path.raise+record.path.slide+.112;
    record.opening=old;
  }
  seatingCards.set(id,record);
  model.body.type=C.Body.KINEMATIC;model.body.position.copy(from.pos);model.body.quaternion.copy(from.q);
  model.body.updateMassProperties();model.body.wakeUp();model.body.velocity.setZero();model.body.angularVelocity.setZero();model.body.aabbNeedsUpdate=true;
  visualDirty=true;
}
function stepSeatingCards(dt){
  for(const [id,rec] of seatingCards){
    const dest=mountedCardGeometry(id);
    rec.age+=dt;
    if(!dest||rec.age>=(rec.path?.duration||.165)){
      seatingCards.delete(id);rec.el.removeAttribute('data-seating');
      if(dest){
        const b=rec.model.body;b.position.copy(dest.pos);b.quaternion.copy(dest.q);
        b.velocity.setZero();b.angularVelocity.setZero();b.aabbNeedsUpdate=true;
        if(fittedPieces[id])paintMountedCard(rec.el,id,true);
      }
      tableLayoutChanged();continue;
    }
    if(rec.path){
      advancePocketSeating(rec,dest,dt);
      continue;
    }
    const t=rec.age/.165,k=t*(2-t),b=rec.model.body,target=vec(0,0,0);
    rec.from.pos.lerp(dest.pos,k,target);rec.from.q.slerp(dest.q,k,b.quaternion);
    if(b.world)target.vsub(b.position).scale(1/dt,b.velocity);
    else b.position.copy(target);
    b.aabbNeedsUpdate=true;visualDirty=true;
  }
}
function advancePocketSeating(rec,dest,dt){
  const {raise,slide,height,duration}=rec.path,b=rec.model.body;
  const anchor=rec.from.pocket?piecePocketPose(rec.from.pocket):rec.from.pos;
  const safe=Math.max(height,piecePocketHeight(dest.pocket)+rec.model.dim[2]/2+.014);
  let target;
  if(rec.age<raise){
    target=vec(anchor.x,anchor.y,mix(rec.from.pos.z,safe,ease(rec.age/raise)));
  }else if(rec.age<raise+slide){
    const t=ease((rec.age-raise)/slide);
    target=vec(mix(anchor.x,dest.pos.x,t),mix(anchor.y,dest.pos.y,t),safe);
    rec.from.q.slerp(dest.q,t,b.quaternion);rec.opening=null;
  }else{
    const t=ease((rec.age-raise-slide)/(duration-raise-slide));
    target=vec(dest.pos.x,dest.pos.y,mix(slide?safe:rec.from.pos.z,dest.pos.z,t));
    b.quaternion.copy(dest.q);rec.opening=dest.pocket;
  }
  if(b.world)target.vsub(b.position).scale(1/dt,b.velocity);
  else b.position.copy(target);
  b.aabbNeedsUpdate=true;visualDirty=true;
}
