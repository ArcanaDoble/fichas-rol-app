function rectHits(el,p,extra=0){
  if(!el||!p)return false;
  if(el===weaponMat&&drawerPointHits(p,extra))return true;
  if(el.closest('#equipment-leaf')&&!drawerPointHits(p,extra))return false;
  const r=el.getBoundingClientRect();return r.width>0&&p.x>=r.left-extra&&p.x<=r.right+extra&&p.y>=r.top-extra&&p.y<=r.bottom+extra;
}
function targetOnGoblin(client){
  if(sweepVariant)return sweepTargetAt(tablePoint(client));
  if(!health)return null;
  const p=tablePoint(client),c=cell(ground(p.x,p.y));
  return isEnemy(c)?c:overCoin(p,'foe')?copy(foeCell):null;
}
function currentOrigin(id){
  const place=room.bench.gear[id],home=handSet(place)>=0?place:room.bench.axeHomes[id];
  return handSet(home)===room.loadout?matZones.active:matZones.spare;
}
function gearRole(id){
  if(room.bench.gear[id]==='table')return 'floor';
  if(fittedGear[id].kind)return 'item';
  if(currentOrigin(id)===matZones.spare)return 'set';
  return id==='shield'?'shield':'weapon';
}
function releaseGear(id,role,client,gesture){
  if(!ready)return false;
    const data=fittedGear[id];
    if(data.supply&&(rectHits(bagToggle,client)||isBagOpen()&&rectHits(inventory,client))){
      const pocket=inventorySlots.findIndex(s=>rectHits(s,client));
      const existing=inventorySlots.indexOf(bagButtons[data.supply].parentElement);
      const n=pocket>=0?pocket:existing>=0?existing:inventorySlots.findIndex(s=>!s.querySelector('.packed-item'));
      if(n>=0&&setCardSlot(id,'inv'+n)){setBagOpen(false);return true;}
      return false;
    }
    return dropCard(id,client,gesture);
}
function benchInterceptsBoard(){return !!chosenGear||!!chosenMaterial||!!benchGrip;}
function benchBoardTap(e){
  if(chosenMaterial&&!heldDie){const key=chosenMaterial;chosenMaterial=null;return dropCard(key,{x:e.clientX,y:e.clientY});}
  if(!chosenGear||heldDie)return false;
  const id=chosenGear;chosenGear=null;
  const p={x:e.clientX,y:e.clientY};
  releaseGear(id,gearRole(id),p);paintHud();visualDirty=true;return true;
}
function clearBenchGrip(){
  const g=benchGrip;benchGrip=null;
  if(g){
    const recovery=masterPrototype&&g.carriedSlab?.pocket&&!g.releasePose&&g.preview?.provisional&&weaponMat.contains(g.source)?
      snapshotPose(g.preview,g.carriedSlab?.extraction?.pocket):null;
    clearTimeout(g.notchTimer);clearTimeout(g.bagHoverTimer);finishPhysicalGrip(g);
    if(recovery)seatCardModel(g.material,recovery);
    if(g.material)tableLayoutChanged();markLegalSlots(chosenMaterial);
    g.ghost?.remove();
    const scene=$('scene');if(scene.hasPointerCapture(g.id))scene.releasePointerCapture(g.id);
    if(g.source.hasPointerCapture(g.id))g.source.releasePointerCapture(g.id);
  }
  document.querySelectorAll('[data-lifted=true]').forEach(b=>b.removeAttribute('data-lifted'));
  document.querySelectorAll('.bench-hover,.mould.receiving').forEach(b=>b.classList.remove('bench-hover','receiving'));
  weaponMat.removeAttribute('data-grip');visualDirty=true;
}
function createHeld(g){
  const ghost=document.createElement('div');ghost.className='bench-held';ghost.setAttribute('aria-hidden','true');ghost.inert=true;
  const box=g.source.getBoundingClientRect(),node=g.source;
  if(g.material){
    node.dataset.lifted='true';Object.assign(g,{ghost,box});document.body.append(ghost);
    beginSlabCarry(g);weaponMat.dataset.grip=g.role;tableLayoutChanged();return;
  }
  const clone=node.cloneNode(true);
  for(const [i,model] of node.querySelectorAll('canvas').entries()){if(model.width&&model.height)clone.querySelectorAll('canvas')[i].getContext('2d').drawImage(model,0,0);}
  for(const attr of ['id','data-board','data-chosen','data-await','data-lifted'])clone.removeAttribute(attr);
  if(g.role==='floor'){clone.style.cssText='width:100%;height:100%;transform:none';}
  if(g.role==='life'){clone.removeAttribute('data-lost');clone.style.cssText='width:100%;height:100%;transform:none;inset:0';}
  if(g.role==='bag'){clone.style.cssText='position:static;display:block;width:100%;height:100%;transform:none;background:none;border:0';}
  ghost.append(clone);node.dataset.lifted='true';
  ghost.style.width=box.width+'px';ghost.style.height=box.height+'px';document.body.append(ghost);
  Object.assign(g,{ghost,box});weaponMat.dataset.grip=g.role;
}
function followHeld(g,p){
  const dx=p.x-g.start.x,dy=p.y-g.start.y,lean=reduced.matches?0:clamp((p.x-g.last.x)*.29,-7,7);
  if(!g.carriedSlab)g.ghost.style.transform='translate('+(g.box.x+dx)+'px,'+(g.box.y+dy-(reduced.matches?0:5))+'px) rotate('+lean+'deg)';
  if(g.material){
    const atPurse=fittedGear[g.key]?.supply&&rectHits(bagToggle,p,3)&&!isBagOpen();
    if(atPurse&&!g.bagHoverTimer)g.bagHoverTimer=setTimeout(()=>{if(benchGrip===g)setBagOpen(true);},280);
    else if(!atPurse){clearTimeout(g.bagHoverTimer);g.bagHoverTimer=null;}
    const lip=rectHits($('mat-lip'),p,4)&&$('equipment-leaf').hidden;
    if(lip&&!g.notchTimer)g.notchTimer=setTimeout(()=>{if(benchGrip===g&&$('equipment-leaf').hidden){showBench();if(g.key)markLegalSlots(g.key);}},250);
    else if(!lip){clearTimeout(g.notchTimer);g.notchTimer=null;}
  }
  if(g.role==='weapon'&&isAxe(g.key)&&benchOwnTurn()&&targetOnGoblin(p)&&!rectHits(weaponMat,p)){
    hint(room.bench.throwPlan?.has(g.key)?'Suelta para retirar el lanzamiento.':'Suelta para preparar el lanzamiento de esta hacha.','Al resolver, quedará en la casilla del goblin.');
  }
  g.last=p;
  if(!partidaDirigida){
    const hot=g.role==='set'?matZones.active:g.role==='floor'?currentOrigin(g.key):g.role==='fury'?matZones.active:null;
    for(const zone of Object.values(matZones))zone.classList.toggle('receiving',zone===hot&&rectHits(zone,p,7));
  }
  visualDirty=true;
}
function returnHeld(g,accepted){
  if(!g.ghost)return;
  const ghost=g.ghost;g.ghost=null;
  if(g.carriedSlab){
    if(!accepted||weaponMat.contains(g.source))seatCardModel(g.material,g.releasePose);
    ghost.remove();return;
  }
  if(accepted&&g.role==='set'&&room.bench.intent==='swap'&&!reduced.matches){
    for(const copy of ghost.querySelectorAll('[data-gear]')){
      const plate=fittedPieces[copy.dataset.gear],from=copy.getBoundingClientRect(),to=plate.getBoundingClientRect();
      const dx=from.x+(from.width-to.width)/2-to.x,dy=from.y+(from.height-to.height)/2-to.y;
      const scale=(view.deskScale||1)*tableMagnification();
      plate.animate([{translate:dx/scale+'px '+dy/scale+'px'},{translate:'0px 0px'}],{duration:215,easing:'cubic-bezier(.25,.72,.28,1)'});
    }
  }
  if(accepted||reduced.matches){ghost.remove();return;}
  const now=ghost.getBoundingClientRect(),end=g.box;
  const anim=ghost.animate([{transform:'translate('+now.x+'px,'+now.y+'px)'},{transform:'translate('+end.x+'px,'+end.y+'px)'}],{duration:170,easing:'cubic-bezier(.25,.74,.35,1)',fill:'forwards'});
  anim.onfinish=()=>ghost.remove();
}
function applyChosenTo(el,client){
  if(!chosenGear)return false;
  const id=chosenGear,role=gearRole(id),other=el.closest('[data-gear]')?.dataset.gear;
  if(other===id){chosenGear=null;paintHud();return true;}
  if(role==='set'&&rectHits(matZones.active,client,6)||role==='floor'&&rectHits(currentOrigin(id),client,6)){
    chosenGear=null;releaseGear(id,role,client);paintHud();return true;
  }
  chosenGear=null;return false;
}
function benchPieceTap(g,client){
  if(g.role==='life'){toggleLife(g.index);return;}
  if(g.role==='fury'){placeFuryMark(g.index,!room.furyPins.has(g.index));return;}
  if(chosenMaterial){const key=chosenMaterial;chosenMaterial=null;if(key!==g.key){dropCard(key,client);return;}}
  if(chosenGear&&applyChosenTo(g.source,client))return;
  if(g.role==='item'||g.role==='weapon'||g.role==='shield'||g.role==='floor'&&!room.bench.thrownAxes[g.key]){chosenMaterial=g.key;woodSound('lift',.43);benchNote('Toca un encaje compatible o una losa del patio.');markLegalSlots(g.key);return;}
  if(g.role==='bag'){if(g.key==='potion')requestPotion();else{chosenMaterial=g.key;setBagOpen(false);}return;}
  if(g.role==='set'){chosenGear=g.key;benchNote('Toca las manos para cambiar de conjunto.');return;}
  if(room.bench.thrownAxes[g.key])requestRecovery(g.key);
}
function requestPotion(){
  if(partidaDirigida){direccion.aviso('Lanza el d4 de la poción y devuelve las losetas de vida recuperadas.');return;}
  if(!benchOwnTurn()){benchNote('La poción se bebe durante el turno de Bran.');return;}
  setBagOpen(false);startBenchIntent('heal');
}
function commitBenchGrip(g,p,e){
  if(g.role==='life')return placeLife(g.index,lifeAt(p),p,tableSwipe(g.samples,e.timeStamp));
  if(g.role==='fury'){
    if(rectHits(matZones.active,p)){placeFuryMark(g.index,true);return true;}
    return false;
  }
  if(g.role==='bag'&&g.key==='potion'&&(rectHits($('vital-rack'),p)||overCoin(tablePoint(p),'hero'))){requestPotion();return true;}
  const velocity=tableSwipe(g.samples,e.timeStamp),gesture={point:tablePoint(p),...velocity};
  return releaseGear(g.key,g.role,p,gesture);
}
function finishBenchRelease(g,p,time){
  if(g.carriedSlab)g.releasePose=snapshotPose(g.carriedSlab.model,g.carriedSlab.extraction?.pocket);
  returnHeld(g,commitBenchGrip(g,p,{timeStamp:time}));
  clearBenchGrip();paintBench();visualDirty=true;
}
function finishReleasedSlab(dt){
  const g=benchGrip,release=g?.release;
  if(!release||g.carriedSlab.extraction)return;
  release.delay-=dt;
  if(release.delay<=0)finishBenchRelease(g,release.point,release.time);
}
function registerBenchDrag(){
  const scene=$('scene');
  scene.addEventListener('pointerdown',e=>{
    if(!ready||e.button!==0||!e.isPrimary||benchGrip)return;
    if(partidaDirigida&&(e.target.closest('[data-master-ui]')||direccion.usaInstrumento(e)))return;
    const client={x:e.clientX,y:e.clientY};
    const atBag=e.target.closest('#bag-dock');
    const control=e.target.closest('#turn-stone,#purse');
    if(atBag&&isBagOpen()&&!e.target.closest('.packed-item'))return;
    const pt=tablePoint(client),onCanvas=e.target===canvas||e.target.closest('#loose-gear');
    if(onCanvas&&!heldDie&&beginPressureGrip(e,pt)){e.preventDefault();e.stopImmediatePropagation();return;}
    const onSheet=(!atBag||!isBagOpen())&&overClassSheet(client);
    if(heldDie?.id===null&&(onSheet||onCanvas)&&!e.target.closest('#end-turn')){
      if(partidaDirigida&&bancoDados.continueHandful(heldDie,e,pt)){e.preventDefault();e.stopImmediatePropagation();return;}
      const h=heldDie;clearHand();commitHand(h,client,{point:pt,vx:0,vy:0});paintHud();e.preventDefault();e.stopImmediatePropagation();return;
    }
    if(masterPrototype&&spentTray.recoger(e))return;
    if(partidaDirigida&&!masterPrototype&&e.target.closest('#rail-dice button:enabled')){
      const b=e.target.closest('button'),key=b.dataset.dieKey,d=key.startsWith('mesa:')?piezasDirigidas.dado(key):looseDice[Number(b.dataset.index)];
      if(d&&!heldDie){
        const r=frameRect(b),q=dockedAttitude(d.sides,d.value,view.portrait),z=frameSurfaceHeight()+restingHeight(d,q);
        const pos=ground(r.x+r.w/2,r.y+r.h/2+recessProjection(z));
        pick(key,client,e.pointerId,true,e.timeStamp,{...pos,z,q,scale:1});
        if(heldDie){handBar.setPointerCapture(e.pointerId);e.preventDefault();e.stopImmediatePropagation();return;}
      }
    }
    const top=onCanvas||onSheet?projectedRay(pt,null,hit=>!hit.body.tableWall&&hit.body.collisionResponse):null;
    if(sweepVariant&&sweep.attack&&onCanvas&&!onSheet&&!heldDie){
      const result=sweepResultAt(pt,e.pointerType==='touch',top);
      if(result){
        pick('golpe'+result.id,client,e.pointerId,true,e.timeStamp);
        if(heldDie){handBar.setPointerCapture(e.pointerId);e.preventDefault();e.stopImmediatePropagation();return;}
      }
    }
    const topDie=top?.body?.tableDie;
    const atChest=partidaDirigida&&(onCanvas||onSheet)&&bancoDados.at(pt);
    if(atChest&&(!top||top.body.tableRole==='Estuche'||topDie?.isSample||onCanvas&&!topDie)&&bancoDados.recoger(e,topDie))return;
    if(partidaDirigida&&onSheet&&overManualReserve(client)&&!heldDie){
      const i=reserveCloth.dieAt(pt);
      if(i!=null){
        pick('stock'+i,client,e.pointerId,room.reserved.has(i),e.timeStamp);
        if(heldDie){handBar.setPointerCapture(e.pointerId);e.preventDefault();e.stopImmediatePropagation();return;}
      }
    }
    if(topDie&&(!partidaDirigida||!topDie.key)&&!flight&&!heldDie&&(topDie.tablePlaced||onSheet)&&(!onSheet||topDie.sheet||atChest)&&
        (topDie===lastCastDie||topDie.owner&&enemyDieAvailable(topDie)||visibleStock().includes(topDie))){
      const k=visibleStock().includes(topDie)?'stock'+topDie.index:topDie.resultKey||'result';
      pick(k,client,e.pointerId,true,e.timeStamp);
      if(heldDie){e.preventDefault();e.stopImmediatePropagation();handBar.setPointerCapture(e.pointerId);return;}
    }
    if(control&&!topDie?.sheet)return;
    const hitPiece=storedTablePieces.get(top?.body.tableKey);
    const looseCard=hitPiece&&tablePieces.has(hitPiece.key);
    const domPlate=e.target.closest('[data-gear]');
    // Una tablilla libre puede tapar los dados o los botones que tiene debajo.
    const plate=hitPiece?fittedPieces[hitPiece.key]:domPlate;
    const dock=plate&&plate===domPlate&&!looseCard?e.target.closest('.die-bunk'):null;
    const mapKey=onCanvas||onSheet?looseGearAtPointer(pt,top,e.pointerType==='touch'):null;
    let mount=null;
    if(!mapKey){
      if(looseCard)mount=slabSocketAt(pt,top,e.pointerType==='touch');
      else if(plate)mount=sheetSocketAt(plate.dataset.gear,pt,!!dock);
      else if(onCanvas&&!hitPiece)mount=slabSocketAt(pt,top,e.pointerType==='touch');
    }
    if(dock||mapKey||mount){
      const [id,n]=mapKey?mapKey.split('/'):mount?[mount.id,mount.n]:[plate.dataset.gear,dock.dataset.socket];
      e.preventDefault();e.stopImmediatePropagation();
      beginGearDie(id,Number(n),client,e.pointerId,e.timeStamp,!!mapKey,mount,mapKey);return;
    }
    if(['weaponDice','itemDie'].includes(room.phase))return;
    const key=hitPiece?.key||(onCanvas||onSheet?touchTableKey(pt,top,e.pointerType):null);
    const source=key?storedTablePieces.get(key)?.node:e.target.closest('[data-gear],.life-stone,.anger-stud,.packed-item')||(e.target.closest('#stone-cup')?topLifeInCup(client):null);
    if(!source){
      const seat=e.target.closest('.stone-seat');
      if(seat&&!seat.childElementCount&&topLifeInCup()){
        e.preventDefault();e.stopImmediatePropagation();placeLife(Number(topLifeInCup().dataset.index),'rack',client);
      }
      return;
    }
    if(source.disabled)return;
    if(heldDie){
      if(heldDie.id===null&&heldDie.kind==='stock'&&room.bench.intent&&atBenchJoint({x:e.clientX,y:e.clientY})){
        e.preventDefault();e.stopImmediatePropagation();const h=heldDie;clearHand();payBenchDie(h.index);return;
      }
      cancelHand();
    }
    const bagKey=source.classList.contains('packed-item')&&inventoryKeys.find(k=>fittedGear[k].supply===source.dataset.kind);
    if(bagKey&&room.phase==='over')return;
    const id=source.dataset.gear||bagKey;
    const role=bagKey?'bag':id?gearRole(id):source.matches('.life-stone')?'life':'fury';
    if(role==='potion'&&room.phase==='over')return;
    const alreadyLoose=id?room.bench.gear[id]==='table':role==='life'&&room.bench.stones[Number(source.dataset.index)]==='table';
    if(room.bench.throwing.includes(id)||(flight||mode==='attack')&&!alreadyLoose)return;
    e.preventDefault();e.stopImmediatePropagation();audioStart();
    const p={x:e.clientX,y:e.clientY};
    benchGrip={id:e.pointerId,key:id,role,source,start:p,last:p,index:Number(source.dataset.index),samples:[{...p,t:e.timeStamp}]};
    benchGrip.material=role==='life'?'vida'+benchGrip.index:id||null;
    scene.setPointerCapture(e.pointerId);
  },true);
  window.addEventListener('pointermove',e=>{
    const g=benchGrip;if(g?.id!==e.pointerId||g.release)return;
    const p={x:e.clientX,y:e.clientY};if(!g.ghost&&distance(g.start,p)<5)return;
    if(!g.ghost){chosenGear=null;chosenMaterial=null;createHeld(g);if(g.material){woodSound('lift',.68,0,g.key==='greatsword'?1.6:.85);if(g.key)markLegalSlots(g.key);}else benchClickSound();}
    recordDiePoint(g.samples,p,e.timeStamp);followHeld(g,p);
  });
  window.addEventListener('pointerup',e=>{
    const g=benchGrip;if(g?.id!==e.pointerId)return;
    e.preventDefault();const p={x:e.clientX,y:e.clientY};
    const moved=!!g.ghost||distance(g.start,p)>=6;
    if(moved){
      recordDiePoint(g.samples,p,e.timeStamp);
      g.last=p;
      if(g.carriedSlab?.extraction&&(g.role!=='life'||lifeAt(p)==='table')){
        g.release={point:p,time:e.timeStamp,delay:.095};
        return;
      }
      finishBenchRelease(g,p,e.timeStamp);
      return;
    }else benchPieceTap(g,p);
    clearBenchGrip();paintBench();visualDirty=true;
  });
  window.addEventListener('pointercancel',e=>{if(benchGrip?.id===e.pointerId){clearBenchGrip();paintBench();}});
  scene.addEventListener('lostpointercapture',e=>{if(e.target===scene&&benchGrip?.id===e.pointerId&&!benchGrip.release){clearBenchGrip();paintBench();}});
  window.addEventListener('blur',()=>{clearBenchGrip();chosenGear=null;if(room?.bench)paintBench();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearBenchGrip();chosenGear=null;}});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&room?.bench&&(room.bench.intent||chosenGear||chosenMaterial||benchGrip)){
      chosenMaterial=null;clearBenchGrip();clearBenchIntent();room.selected.clear();paintHud();
    }
  });
  scene.addEventListener('click',e=>{
    const p={x:e.clientX,y:e.clientY};
    if(!room?.bench)return;
    const el=e.target.closest('[data-gear],.life-stone,.anger-stud,.packed-item,.empty-hand,.leaf-socket>button,#coupling');
    if(!el)return;
    const socket=e.target.closest('.die-bunk');
    if(socket){
      if(e.detail===0){const r=socket.getBoundingClientRect(),p={x:r.x+r.width/2,y:r.y+r.height/2};
        const id=el.dataset.gear,n=Number(socket.dataset.socket),loose=gearDiceOnTable.get(socketKey(id,n)),start=loose?project(loose.body.position.x,loose.body.position.y,loose.body.position.z):p;
        if(beginGearDie(id,n,start,null,performance.now(),!!loose)){heldDie.keyboard=true;canvas.focus({preventScroll:true});showHeld(tableClient(2.2,1));hint('Flechas para mover el dado · Intro para lanzarlo.','');}}
      return;
    }
    const targetSlot=el.closest('.leaf-socket')?.dataset.slot;
    if((el.matches('.empty-hand')||targetSlot)&&chosenMaterial){
      const id=chosenMaterial;chosenMaterial=null;
      const dest=targetSlot||handSlot(el.closest('.mould')===matZones.active?room.loadout:1-room.loadout,el.classList.contains('right-hand')?1:0);
      if(room.bench.thrownAxes[id]){if(dest===room.bench.axeHomes[id])requestRecovery(id);}
      else if(gearMovable())setCardSlot(id,dest);
      markLegalSlots(null);return;
    }
    if(el.matches('.empty-hand')){
      if(chosenGear&&applyChosenTo(el,p))return;
      if(el.dataset.empty)requestRecovery(el.dataset.empty);return;
    }
    if(el.id==='coupling'){
      if(heldDie?.id===null&&heldDie.kind==='stock'){
        const i=heldDie.index;clearHand();payBenchDie(i);return;
      }
      if(room.selected.size&&['swap','recover','heal'].includes(room.bench.intent))payBenchDie([...room.selected][0]);
      else if(room.bench.intent)benchNote('Coge uno de tus dados de acción y déjalo en la juntura.');
      return;
    }
    // Ratón y tacto ya resolvieron el gesto al liberar la pieza.
    if(e.detail!==0)return;
    if(el.matches('.anger-stud')){const i=Number(el.dataset.index);placeFuryMark(i,!room.furyPins.has(i));return;}
    if(el.matches('.life-stone')){toggleLife(Number(el.dataset.index));return;}
    if(el.matches('.packed-item')&&el.dataset.kind==='pocion-de-curacion'&&room.phase!=='over'){requestPotion();return;}
    const id=el.dataset.gear;if(!id)return;
    const role=gearRole(id);
    if(role==='set')requestSwitch();
    else if(role==='floor'&&room.bench.thrownAxes[id])requestRecovery(id);
    else if(role==='floor'||role==='item'){chosenMaterial=id;markLegalSlots(id);benchNote('Selecciona un hueco compatible del equipo.');}
    else{chosenMaterial=id;markLegalSlots(id);benchNote('Toca un encaje compatible o una losa del patio.');}
  });
}
function makeFittedPiece(id,data){
  const b=document.createElement('div');b.setAttribute('role','group');
  b.className='tool-tile '+(id==='shield'?'shield-piece':id==='armor'?'gambeson-piece':id);b.dataset.gear=id;
  b.innerHTML='<canvas class="carved-face" aria-hidden="true"></canvas><button class="card-handle" type="button"></button><span class="tool-skin"><img alt="" draggable="false"></span><span class="tool-letter"><b></b><small></small></span><span class="die-bunks"></span>';
  b.illustration=b.querySelector('.tool-skin img');b.inscription=b.querySelector('.tool-letter small');
  b.illustration.src=data.supply?assets.supplies[data.supply]:assets.gear[data.art];b.querySelector('b').textContent=data.short;b.querySelector('small').textContent=data.caption;
  for(let i=0;i<data.count;i++){
    const socket=document.createElement('button');socket.type='button';socket.className='die-bunk';socket.dataset.socket=i;
    socket.setAttribute('aria-label','Coger d'+data.sides+' · '+data.name+(data.count>1?' · '+(i+1)+' de '+data.count:''));socket.title=socket.getAttribute('aria-label');
    const die=document.createElement('canvas');die.setAttribute('aria-hidden','true');socket.append(die);b.querySelector('.die-bunks').append(socket);
  }
  b.querySelector('small').dataset.compact=data.count?(data.count>1?data.count:'')+'d'+data.sides:data.caption;
  const cost=data.cost?' · '+data.cost+(data.cost===1?' dado de acción':' dados de acción'):'';
  b.title=data.name+' · '+data.caption+cost;b.firstElementChild.setAttribute('aria-label','Mover '+data.name+cost);return b;
}
function finishBenchArt(){
  makeTimberSkin();
  const observer=new ResizeObserver(queueMountedCards);
  for(const el of Object.values(fittedPieces))observer.observe(el);
  document.fonts.ready.then(()=>{for(const el of Object.values(fittedPieces))el.querySelector('.carved-face').removeAttribute('data-stamp');queueMountedCards();});
  const tex=surface(216,136,(x,y)=>{
    const m=mineral(x*.09,y*.13)*5+mineral(x*.5,y*.48)*5+2.4*Math.sin((x+y)*2)+2*grainRandom();
    return [47+m,58+m,48+m*.8];
  });
  weaponMat.style.setProperty('--lining','url("'+tex.toDataURL('image/png')+'")');
  weaponMat.style.setProperty('--wood','url("'+walnut().toDataURL('image/jpeg',.82)+'")');
}
$('reset').setAttribute('aria-label','Reiniciar encuentro');
$('mat-portrait').querySelector('img').src=assets.hero;
for(const [id,data] of Object.entries(fittedGear)){fittedPieces[id]=makeFittedPiece(id,data);(data.set?matZones.spare:matZones.active).append(fittedPieces[id]);}
function prepararLosetaVida(i){
  const seat=document.createElement('span');seat.className='stone-seat';
  const chip=document.createElement('button');chip.className='life-stone';chip.type='button';chip.dataset.index=i;chip.append(document.createElement('i'));seat.append(chip);$('life-stones').append(seat);lifeNodes.push(chip);lifeSeats.push(seat);
}
for(let i=0;i<heroMax;i++)prepararLosetaVida(i);
for(let i=0;i<3;i++){
  const peg=document.createElement('button');peg.type='button';peg.className='anger-stud';peg.dataset.index=i;
  peg.setAttribute('aria-label','Preparar o retirar la marca de Furia '+(i+1));peg.innerHTML='<i></i>';$('anger-marks').append(peg);
}
$('mat-portrait').onclick=showBench;
$('mat-stance').onclick=()=>{room.exposeReady=!room.exposeReady;paintHud();benchClickSound();};


registerBenchDrag();
