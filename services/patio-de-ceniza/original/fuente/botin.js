const lootLayer=$('ground-loot'),purse=$('purse'),inventory=$('loot-inventory');
const bagDock=$('bag-dock'),bagToggle=$('bag-toggle'),bagRig=inventory.querySelector('.bag-rig');
bagDock.style.setProperty('--bag-body','url("'+assets.bagBody+'")');
bagDock.style.setProperty('--bag-lid','url("'+assets.bagLid+'")');
bagDock.style.setProperty('--bag-lining','url("'+assets.bagLining+'")');
let bagTimer=0;
function isBagOpen(){return bagDock.classList.contains('bag-open');}
function setBagOpen(open,audible=true){
  if(masterPrototype)return;
  clearTimeout(bagTimer);
  const changed=isBagOpen()!==open;
  if(fitTable&&changed){purseMotionUntil=performance.now()+(reduced.matches?0:555);visualDirty=true;}
  if(fitTable&&open)alignOpenPurse();
  if(!open&&inventory.contains(document.activeElement))bagToggle.focus({preventScroll:true});
  bagDock.classList.toggle('bag-open',open);
  bagToggle.setAttribute('aria-expanded',String(open));inventory.inert=!open;
  if(changed&&audible&&!bagDock.hidden)soundBagLid(open,bagRig.querySelector('.bag-flap'));
}
function toggleBag(){
  if(lootGrip)return;
  const open=!isBagOpen();
  if(fitTable&&open&&drawerAim&&!benchGrip)toggleMatDrawer(false);
  setBagOpen(open);
}
bagToggle.addEventListener('click',toggleBag);
document.addEventListener('pointerdown',e=>{
  if(!lootGrip&&isBagOpen()&&!bagDock.contains(e.target)&&!e.target.closest('.ground-item'))setBagOpen(false);
});
const inventorySlots=[...$('supplies').children];
const bagCounts={};
const bagButtons={oro:purse};
for(const [kind,s] of Object.entries(lootSpecs)){
  if(kind==='oro')continue;
  const b=document.createElement('button');b.type='button';b.className='packed-item';b.dataset.kind=kind;
  const img=new Image();img.src=s.art;img.alt='';img.draggable=false;
  b.append(img);bagButtons[kind]=b;
}

function resetLoot(){
  endLootGrip();
  stopBagSounds();setBagOpen(false,false);bagRig.querySelectorAll('.bag-deposit').forEach(el=>el.remove());
  lootWorld=null;lootDieProxy=null;lootLayer.replaceChildren();groundLoot.length=0;
  for(const kind of Object.keys(lootSpecs))bagCounts[kind]=0;
}
function lootHint(){
  if(masterPrototype)return 'Guarda el oro en Equipo. Puedes sacarlo desde el inventario.';
  return groundLoot.length?'Levanta un objeto y suéltalo en la bolsa que se abre.':
    'Abre la bolsa de __HERO__ para volver a sacar los objetos.';
}
function sePuedeCogerBotin(kind){
  return partidaDirigida?kind==='oro'&&piezasDirigidas.controlaBran():room.phase==='over'&&!health;
}
function refreshPurse(){
  const victory=room.phase==='over'&&health===0;
  bagDock.hidden=masterPrototype||!playerView&&!victory;$('hand').querySelector('.reserve').hidden=victory;
  purse.disabled=!bagCounts.oro;
  const count=$('purse-gold');
  if(count.textContent!==String(bagCounts.oro)){
    count.textContent=bagCounts.oro;if(masterPrototype)invalidateClassFace();
  }
  purse.classList.toggle('stacked',bagCounts.oro>1);
  const balance='Fondo común, '+bagCounts.oro+' de oro';
  purse.title=balance;
  purse.setAttribute('aria-label',balance+(bagCounts.oro?'. Dejar una moneda junto a __HERO__.':''));
  for(const [kind,button] of Object.entries(bagButtons)){
    if(kind==='oro')continue;
    if(!bagCounts[kind])button.remove();
    button.title=lootSpecs[kind].name+' · dejar en el tablero';button.setAttribute('aria-label',button.title);
  }
  $('bag-ledger').textContent=$('supplies').querySelectorAll('.packed-item').length+' / '+inventorySlots.length+'  ·  '+bagCounts.oro+' de oro';
  for(const {button,kind} of groundLoot)button.disabled=!sePuedeCogerBotin(kind);
}
function updateLootHud(title){
  if(fitTable&&room?.bench?.gear)paintHud();else refreshPurse();
  info(title||'Patio despejado · '+bagCounts.oro+' de oro en el fondo común',lootHint());
}
function putLoot(kind,p,z){
  const spec=lootSpecs[kind],body=makeLootBody(kind,p,z);
  const button=document.createElement('button');button.type='button';button.className='ground-item'+(kind==='oro'?' ground-coin':'');
  button.dataset.loot=kind;button.title=spec.name+' · arrastrar o tocar para guardar';button.setAttribute('aria-label',button.title);
  button.disabled=partidaDirigida?!sePuedeCogerBotin(kind):room.phase!=='over';
  const item={kind,spec,body,button,stamp:{}};
  if(fitTable){
    body.tableLoot=item;
    // El botón conserva su acceso con teclado. El contacto del dedo o ratón se
    // comprueba contra el objeto visible, incluida otra pieza que lo cubra.
    button.style.pointerEvents='none';
  }
  groundLoot.push(item);lootLayer.append(button);
  bindLoot(button,kind,item);
  visualDirty=true;return item;
}
function dropRoomLoot(origin,practice){
  prepareLootWorld();
  const kinds=practice?['oro','vendaje','pergamino','oro','pocion-de-curacion']:['oro','oro'];
  kinds.forEach((kind,i)=>{
    const a=practice?i*2*Math.PI/kinds.length+.2:(i?-.76:.76);
    const dx=Math.cos(a),dy=Math.sin(a),x=clamp(origin.x+dx*.28,-.1,columns-.9),y=clamp(origin.y+dy*.28,-.1,rows-.9);
    const b=putLoot(kind,{x,y},.38+i*.045).body;
    b.quaternion.setFromEuler(.19*dy,.28*dx,a*.43);
    const push=reduced.matches?1.1:2.15;
    b.velocity.set(dx*push,dy*push,reduced.matches?.45:2.25+i*.12);
    b.angularVelocity.set(dy*3.2,-dx*3.2,(i%2?1:-1)*2.5);
  });
}
function placeBesideHero(kind){
  const best=Array.from({length:12},(_,i)=>{
    const a=i*Math.PI/6,c=atRest('hero'),r=radius*sizes.hero+.4;return {x:c.x+Math.cos(a)*r,y:c.y+Math.sin(a)*r};
  }).filter(p=>p.x>-.15&&p.x<columns-.85&&p.y>-.15&&p.y<rows-.85)
    .sort((a,b)=>clearance(b)-clearance(a))[0]||hero.home;
  function clearance(p){return Math.min(2,...groundLoot.map(i=>distance(p,i.body.position)));}
  unpackLoot(kind,best,{vx:0,vy:0});
}
function unpackLoot(kind,p,swipe){
  if(!bagCounts[kind])return;
  if(partidaDirigida&&kind==='oro'){piezasDirigidas.retirarOro(p,swipe);return;}
  const item=putLoot(kind,p,.46);
  bagCounts[kind]--;releaseLootBody(item,p,swipe);updateLootHud();
}
function collectLoot(item,keyboard,destination=packingTarget(item.kind),source=null,confirmada=false){
  const index=groundLoot.indexOf(item);if(index<0)return;
  if(!destination)return;
  if(partidaDirigida&&item.kind==='oro'&&!confirmada){piezasDirigidas.guardarOro(item,keyboard,destination,source);return;}
  setBagOpen(true);
  const isCoin=item.kind==='oro';
  if(isCoin){if(!masterPrototype)animateCoinDeposit(item,destination,source);}
  else seatSupply(item,destination,source);
  lootWorld.removeBody(item.body);groundLoot.splice(index,1);item.button.remove();
  bagCounts[item.kind]++;
  if(item.kind==='oro')playBagSound(bagCounts.oro===1?'moneda':'monedas',reduced.matches?0:.12,.76);
  updateLootHud(item.kind==='oro'?'Fondo común · '+bagCounts.oro+' de oro':item.spec.name+' en el inventario');
  visualDirty=true;
  if(keyboard)(groundLoot[0]?.button||(masterPrototype?drawerHandle:bagToggle)).focus({preventScroll:true});
  const pause=isCoin?(reduced.matches?0:225):(reduced.matches?190:450);
  bagTimer=setTimeout(()=>setBagOpen(false),pause);
}
function seatSupply(item,slot,source){
  const button=bagButtons[item.kind],icon=button.querySelector('img');
  slot.append(button);
  for(const motion of icon.getAnimations())motion.cancel();
  if(reduced.matches)return;
  const seat=icon.getBoundingClientRect(),start=source||item.button.getBoundingClientRect();
  const x=source?start.clientX:start.left+start.width/2,y=source?start.clientY-8:start.top+start.height/2;
  const dx=clamp((x-seat.left-seat.width/2)*icon.offsetWidth/seat.width,-180,180);
  const dy=clamp((y-seat.top-seat.height/2)*icon.offsetHeight/seat.height,-90,34);
  // La misma pieza pasa por detrás de la costura y se queda allí.
  icon.animate([
    {transform:'translate('+dx+'px,'+dy+'px) rotate(-12deg) scale(1.14)'},
    {transform:'translate(0,-13px) rotate(-5deg)',offset:.52,easing:'ease-in'},
    {transform:'translate(0,1.5px) rotate(1deg)',offset:.85},
    {transform:'none'}
  ],{duration:280,easing:'ease-out'});
  slot.querySelector('.pocket-leather').animate([
    {translate:'0 0'},{translate:'0 2.5px',offset:.65},{translate:'0 0'}
  ],{duration:220,delay:90,easing:'ease-out'});
}
function animateCoinDeposit(item,destination,source){
  if(reduced.matches)return;
  const bag=inventory.getBoundingClientRect(),target=destination.getBoundingClientRect(),start=source||item.button.getBoundingClientRect();
  const x=source?start.clientX:start.left+start.width/2,y=source?start.clientY:start.top+start.height/2;
  const endX=target.left+target.width/2,endY=target.top+target.height/2;
  const model=renderLootModel(item.kind,item.body.quaternion,90,item.stamp);
  const chip=document.createElement('canvas');chip.width=chip.height=90;
  chip.getContext('2d').drawImage(model,0,0);chip.className='bag-deposit';
  const sx=bag.width/inventory.offsetWidth||1,sy=bag.height/inventory.offsetHeight||1;
  chip.style.left=((endX-bag.left)/sx)+'px';chip.style.top=((endY-bag.top)/sy)+'px';
  bagRig.append(chip);
  const animation=chip.animate([
    {transform:'translate('+(x-endX)/sx+'px,'+((y-endY)/sy-8)+'px) scale(1.15)',opacity:1},
    {transform:'translate(0,-8px) scale(.85)',offset:.64,opacity:1},
    {transform:'translate(0,12px) scale(.45)',opacity:0}
  ],{duration:220,easing:'cubic-bezier(.2,.72,.32,1)',fill:'forwards'});
  animation.onfinish=()=>chip.remove();
  bagDock.classList.remove('bag-dock-hit');void bagDock.offsetWidth;bagDock.classList.add('bag-dock-hit');
}
function endLootGrip(){
  const h=lootGrip;if(!h)return;
  lootGrip=null;h.ghost?.remove();h.button.classList.remove('lifted','outside');
  inventory.classList.remove('receiving');
  h.destination?.classList.remove('drop-target');
  if(h.button.hasPointerCapture(h.id))h.button.releasePointerCapture(h.id);
  visualDirty=true;
}
function discardWithdrawal(h){
  if(!h?.withdrawn)return;
  const index=groundLoot.indexOf(h.item);
  if(index>=0)groundLoot.splice(index,1);
  lootWorld?.removeBody(h.item.body);h.item.button.remove();h.withdrawn=false;
}
function cancelLootGrip(audible=true){
  const h=lootGrip;
  if(h?.withdrawn)discardWithdrawal(h);
  if(h?.item){
    h.item.body.velocity.set(0,0,0);h.item.body.angularVelocity.set(0,0,0);h.item.body.wakeUp();
  }
  endLootGrip();
  setBagOpen(false,audible);
}
function trackLootGrip(h,e){
  const client={x:e.clientX,y:e.clientY},p=point(e),g=ground(p.x,p.y);
  recordDiePoint(h.samples,client,e.timeStamp);
  if(distance(client,h.start)>6)h.moved=true;
  if(fitTable){
    const onTable=withinTable(client);
    if(h.item&&!h.withdrawn&&h.moved){
      if(masterPrototype&&!drawerAim&&rectHits(drawerHandle,client)){
        h.entry=drawerHandle.getBoundingClientRect();toggleMatDrawer(true);
      }
      else if(!masterPrototype&&!isBagOpen()&&rectHits(bagToggle,client,8))setBagOpen(true);
    }
    if(!h.item&&h.moved&&bagCounts[h.kind]){
      const initial=ground(p.x,p.y+.40*view.tile*view.lift);
      h.item=putLoot(h.kind,initial,.40);h.withdrawn=true;
      h.screenOffset={x:0,y:0};
    }
    if(h.withdrawn&&!h.folded&&distance(client,h.start)>20&&!containsPointer(h.button,e)){
      h.folded=true;setBagOpen(false);
    }
    if(h.item){
      const b=h.item.body,center={x:p.x+h.screenOffset.x,y:p.y+h.screenOffset.y};
      const floor=placeUnderPointer(center,b);
      const z=floor.z+b.boundingRadius+.13;
      const xy=lootTarget(ground(center.x,center.y+z*view.tile*view.lift),b);
      h.target={...xy,z};
    }
    return {g,overBoard:onTable};
  }
  if(h.item){
    h.target=lootTarget({x:g.x+h.offset.x,y:g.y+h.offset.y},h.item.body);
  }
  return {g,overBoard:valid(g)};
}
function showLootGhost(h,e,show){
  if(!show){h.ghost?.remove();h.ghost=null;return;}
  if(!h.ghost){
    h.ghost=document.createElement('canvas');h.ghost.className='loot-in-hand';h.ghost.setAttribute('aria-hidden','true');
    h.ghost.width=h.ghost.height=96;h.ghost.style.width=h.ghost.style.height='56px';
    document.body.append(h.ghost);
  }
  const g=h.ghost.getContext('2d'),q=h.item?.body.quaternion||h.rotation;
  g.clearRect(0,0,96,96);g.drawImage(renderLootModel(h.kind,q,96,h.ghostStamp),0,0);
  h.ghost.style.left=e.clientX+'px';h.ghost.style.top=e.clientY+'px';
}
function containsPointer(el,e){
  const r=el.getBoundingClientRect();
  return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom;
}
function overBag(e){
  if(!isBagOpen())return false;
  if(fitTable&&!document.elementFromPoint(e.clientX,e.clientY)?.closest('#bag-toggle,#loot-inventory'))return false;
  return containsPointer(inventory,e)||containsPointer(bagRig.querySelector('.bag-flap'),e)||containsPointer(bagToggle,e);
}
function packingTarget(kind,e,entry){
  if(masterPrototype){
    if(kind!=='oro')return null;
    const p=e&&localCenter(e);
    if(!p||rectHits(drawerHandle,p)||drawerAim&&rectHits(purse.parentElement,p))return purse;
    return entry&&p.x>=entry.left&&p.x<=entry.right&&p.y>=entry.top&&p.y<=entry.bottom?purse:null;
  }
  if(bagDock.hidden||(e&&!overBag(e)&&!(!fitTable&&playerView&&overCoin(point(e),'hero'))))return null;
  if(kind==='oro')return purse;
  const packed=bagButtons[kind].parentElement;
  if(packed)return packed;
  const free=inventorySlots.filter(slot=>!slot.querySelector('.packed-item'));
  return (e&&free.find(slot=>containsPointer(slot,e)))||free[0]||null;
}
function beginLootGrip(button,kind,item,e){
  if(lootGrip||heldDie||e.button!==0||!e.isPrimary||!sePuedeCogerBotin(kind)||button.disabled)return false;
  if(partidaDirigida&&!lootWorld)prepareLootWorld();
  const start={x:e.clientX,y:e.clientY},where=hitGround(e);
  const pos=item?.body.position||where;
  lootGrip={kind,item,button,id:e.pointerId,start,time:e.timeStamp,target:{x:pos.x,y:pos.y,z:pos.z??.40},
    rotation:item?item.body.quaternion.clone():new C.Quaternion(),ghostStamp:{},
    offset:{x:pos.x-where.x,y:pos.y-where.y},samples:[{...start,t:e.timeStamp}],moved:false};
  if(fitTable){
    const p=point(e),c=item?project(pos.x,pos.y,pos.z):p;
    lootGrip.screenOffset={x:c.x-p.x,y:c.y-p.y};
    trackLootGrip(lootGrip,e);
  }
  button.setPointerCapture(e.pointerId);button.classList.add('lifted');e.preventDefault();visualDirty=true;
  item?.body.wakeUp();
  if(!fitTable||!item||partidaDirigida)setBagOpen(true);
  return true;
}
function bindLoot(button,kind,item){
  button.addEventListener('pointerdown',e=>beginLootGrip(button,kind,item,e));
  button.addEventListener('pointermove',e=>{
    const h=lootGrip;if(h?.button!==button||e.pointerId!==h.id)return;
    const {overBoard}=trackLootGrip(h,e);
    if(item&&h.moved){
      inventory.classList.add('receiving');
      const target=packingTarget(kind,e,h.entry);
      if(h.destination!==target){
        h.destination?.classList.remove('drop-target');target?.classList.add('drop-target');
        h.destination=target;
      }
    }
    if(fitTable){
      if(h.withdrawn)button.classList.toggle('outside',bagCounts[kind]===1);
      visualDirty=true;return;
    }
    const ghost=h.moved&&(!item||!overBoard||!!h.destination);
    showLootGhost(h,e,ghost);button.classList.toggle('outside',ghost&&(!!item||bagCounts[kind]===1));visualDirty=true;
  });
  button.addEventListener('pointerup',e=>{
    const h=lootGrip;if(h?.button!==button||e.pointerId!==h.id)return;
    const {g,overBoard}=trackLootGrip(h,e);
    const tap=!h.moved&&e.timeStamp-h.time<390,swipe=tableSwipe(h.samples,e.timeStamp);
    endLootGrip();
    if(fitTable&&h.withdrawn){
      const overInventory=masterPrototype?packingTarget(kind,e):overBag(e)||containsPointer(bagToggle,e);
      if(overBoard&&!overInventory){
        if(partidaDirigida&&kind==='oro')piezasDirigidas.retirarOro(h.target,swipe,h.item);
        else{bagCounts[kind]--;releaseLootBody(h.item,h.target,swipe,true);updateLootHud();}
      }else discardWithdrawal(h);
      setBagOpen(false);return;
    }
    if(item){
      const target=h.moved&&packingTarget(kind,e,h.entry);
      if(tap||target){collectLoot(item,false,target||packingTarget(kind),e);return;}
      if(overBoard){
        releaseLootBody(item,h.target,swipe,fitTable);
        if(partidaDirigida&&kind==='oro')piezasDirigidas.moverOro(item);
      }
      else {item.body.velocity.set(0,0,0);item.body.wakeUp();}
    }else if(h.moved&&overBoard&&!overBag(e))unpackLoot(kind,g,swipe);
    else if(tap)placeBesideHero(kind);
    setBagOpen(false);
  });
  button.addEventListener('click',e=>{
    if(e.detail!==0||!sePuedeCogerBotin(kind)||button.disabled)return;
    if(item)collectLoot(item,true);else {placeBesideHero(kind);setBagOpen(false);(masterPrototype?drawerHandle:bagToggle).focus({preventScroll:true});}
  });
  for(const name of ['lostpointercapture','pointercancel'])button.addEventListener(name,e=>{
    if(lootGrip?.button===button&&lootGrip.id===e.pointerId)cancelLootGrip();
  });
}
for(const [kind,button] of Object.entries(bagButtons))bindLoot(button,kind,null);
if(fitTable)$('scene').addEventListener('pointerdown',e=>{
  if(!ready||!groundLoot.length||!sePuedeCogerBotin('oro')||e.button!==0||!e.isPrimary)return;
  if(e.target.closest('#bag-dock')&&isBagOpen()||e.target.closest('#turn-stone,#again,#dice,#mat-lip,#mat-grab,#purse,#spent-rail'))return;
  const p=point(e);
  const cast=p=>projectedRay(p,null,h=>!h.body.tableWall&&h.body.collisionResponse);
  const hit=cast(p),body=hit?.body;
  let item=body?.tableLoot;
  if(!item&&e.pointerType==='touch'&&(!body||body===classFrame.body||body.shapes[0] instanceof C.Plane)){
    for(const [x,y] of [[-5,0],[5,0],[0,-5],[0,5]]){
      item=cast({x:p.x+x,y:p.y+y})?.body.tableLoot;
      if(item)break;
    }
  }
  if(item&&beginLootGrip(item.button,item.kind,item,e))e.stopImmediatePropagation();
},true);

function blurBag(){stopBagSounds();cancelLootGrip(false);}
window.addEventListener('blur',blurBag);
document.addEventListener('visibilitychange',()=>{if(document.hidden)blurBag();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')cancelLootGrip();});
