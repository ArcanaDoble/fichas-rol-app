// Un único emplazamiento por carta y por loseta, también cuando viven sobre las losas.
let chosenMaterial=null;
const lifeNodes=[],lifeSeats=[];
const inventoryKeys=['potion','bandage','scroll'];
function handSlot(set,side){return 'h'+set+side;}
function handSet(slot){return /^h[01][01]$/.test(slot)?Number(slot[1]):-1;}
function occupiedHand(slot,ignore){
  if(handSet(slot)<0)return null;
  return Object.keys(fittedGear).find(id=>id!==ignore&&(room.bench.gear[id]===slot||
    id==='greatsword'&&handSet(room.bench.gear[id])===handSet(slot)))||null;
}
function handWeapons(){return Object.keys(fittedGear).filter(id=>fittedGear[id].cost&&handSet(room.bench.gear[id])===room.loadout).sort((a,b)=>room.bench.gear[a].localeCompare(room.bench.gear[b]));}
function equippedWeapon(){return handWeapons()[0]||null;}
function isAxe(id){return fittedGear[id]?.art==='hacha';}
function equippedShield(){return handSet(room.bench.gear.shield)===room.loadout;}
function benchDefense(){return (room.bench.gear.armor==='body'?6:5)+(equippedShield()?1:0);}
function setData(){
  const id=equippedWeapon();
  if(!id)return {name:equippedShield()?'Escudo':'Manos libres',weapon:'Sin arma',art:'',sides:6,profile:0,cost:1,cd:benchDefense()};
  return {...sets[id==='greatsword'?1:0],name:isAxe(id)?(handWeapons().length===2?'Dos hachas':equippedShield()?'Hacha y escudo':'Hacha de mano'):'Mandoble',cd:benchDefense()};
}
function resetMaterialTable(){
  resetPhysicalSpace();chosenMaterial=null;
  for(const k of Object.keys(woodEvents))woodEvents[k]=0;
  const twin=params.get('armas')==='doble';
  if(sweepVariant||params.get('armas')==='mandoble'||swordWorkshop&&!params.has('armas'))room.loadout=1;
  Object.assign(room.bench,{gear:{axe:'h00',axe2:twin?'h01':'absent',shield:twin?'absent':'h01',greatsword:'h10',armor:'body',glove:'acc0',potion:'inv0',bandage:'inv1',scroll:'inv2'},
    thrownAxes:{},axeHomes:{axe:'h00',axe2:'h01'},throwing:[],lastAttack:null,recoveryId:null,stones:Array.from({length:heroMax},(_,i)=>i),resumeLife:null});
  for(const el of Object.values(fittedPieces)){el.removeAttribute('data-board');el.style.removeProperty('grid-column');}
}
function slotNode(slot){
  if(handSet(slot)>=0){
    const zone=handSet(slot)===room.loadout?matZones.active:matZones.spare;
    return zone.querySelector(slot[2]==='0'?'.left-hand':'.right-hand');
  }
  return $('equipment-leaf').querySelector('[data-slot="'+slot+'"]');
}
function slotAt(client){
  for(const [which,mould] of Object.entries(matZones)){
    if(!rectHits(mould,client,2))continue;
    const r=mould.getBoundingClientRect(),side=client.x>=r.x+r.width/2?1:0;
    return handSlot(which==='active'?room.loadout:1-room.loadout,side);
  }
  for(const node of $('equipment-leaf').querySelectorAll('[data-slot]'))if(rectHits(node,client))return node.dataset.slot;
  return null;
}
function slotFits(id,slot){
  if(!slot)return false;
  const data=fittedGear[id],gear=room.bench.gear;
  if(handSet(slot)>=0){
    if(data.kind||occupiedHand(slot,id))return false;
    return id!=='greatsword'||![0,1].some(side=>occupiedHand(handSlot(handSet(slot),side),id));
  }
  if(!data.kind||!slot.startsWith(data.kind))return false;
  return !Object.keys(gear).some(k=>k!==id&&gear[k]===slot);
}
function clearMaterialIntent(){
  chosenMaterial=null;
  if(room.bench.intent||room.phase==='pay'){clearBenchIntent();room.selected.clear();room.furyPins.clear();if(room.phase==='pay')room.phase='turn';}
}
function markLegalSlots(key){
  invalidateClassFace();
  for(const el of [...document.querySelectorAll('.empty-hand'),...$('equipment-leaf').querySelectorAll('[data-slot]')]){
    if(partidaDirigida&&el.classList.contains('empty-hand'))continue;
    const slot=el.dataset.slot||handSlot(el.closest('.mould')===matZones.active?room.loadout:1-room.loadout,el.classList.contains('right-hand')?1:0);
    el.classList.toggle('fits-piece',!!key&&slotFits(key,slot));
  }
}
function gearMovable(){return (!partidaDirigida||piezasDirigidas.controlaBran())&&!flight&&mode!=='attack'&&!['weaponDice','itemDie','rolling','impact','goblinGuard','heroGuard','surplus'].includes(room.phase);}
function withinTable(client){
  const p=tablePoint(client);
  if(partidaDirigida){
    const r=bancoDados.workspace();
    return p.x>=r.left&&p.x<=r.right&&p.y>=r.top&&p.y<=r.bottom;
  }
  return (p.x>=0&&p.y>=0&&p.x<=view.w&&p.y<=view.height)||!!(camaraMapa&&frameLayout&&rectHits(weaponMat,client));
}
function seatWoodenPiece(el,from){
  if(el.dataset.gear||benchGrip?.carriedSlab||reduced.matches||!from?.width)return;
  const key='vida'+el.dataset.index;
  const old=mountedCardGeometry(key,from);
  if(old)seatCardModel(key,{pos:old.pos.clone(),q:old.q.clone(),dim:old.piece.dim});
}
function setCardSlot(id,slot){
  if(partidaDirigida&&!piezasDirigidas.controlaBran())return false;
  if(!slotFits(id,slot))return false;
  const from=(benchGrip?.ghost||fittedPieces[id]).getBoundingClientRect();
  clearMaterialIntent();removeTablePiece(id);
  const data=fittedGear[id],old=room.bench.gear[id];
  if(id==='greatsword')slot=handSlot(handSet(slot),0);
  room.bench.gear[id]=slot;
  if(isAxe(id)){room.bench.axeHomes[id]=slot;delete room.bench.thrownAxes[id];}
  if(data.supply){
    if(old==='table')bagCounts[data.supply]++;
    inventorySlots[Number(slot[3])].append(bagButtons[data.supply]);
  }
  woodSound('seat',.74,0,id==='greatsword'?1.6:1);paintHud();tableLayoutChanged();seatWoodenPiece(fittedPieces[id],from);
  if(partidaDirigida)piezasDirigidas.publicarPieza(id);
  return true;
}
function dropCard(id,client,gesture){
  if(partidaDirigida&&!piezasDirigidas.controlaBran())return false;
  const slot=slotAt(client),where=room.bench.gear[id],data=fittedGear[id];
  if(slot){
    if(room.bench.thrownAxes[id]){
      if(slot!==room.bench.axeHomes[id]||!slotFits(id,slot)){benchNote('El hacha arrojada vuelve a su mano de origen.');return false;}
      requestRecovery(id);return true;
    }
    if(handSet(where)>=0&&handSet(slot)>=0&&handSet(slot)!==handSet(where)&&(room.phase==='turn'||id==='greatsword'||occupiedHand(slot,id))){
      if(handSet(slot)===room.loadout||handSet(where)===room.loadout){requestSwitch();return true;}
    }
    if(gearMovable()&&slotFits(id,slot))return setCardSlot(id,slot);
    // Un lecho que no recibe la pieza sigue siendo una superficie sobre la que apoyarla.
    if(!gesture||!gearMovable()){
      benchNote('Esta pieza necesita '+(data.kind==='acc'?'un hueco de accesorio libre.':data.kind==='body'?'el hueco de armadura.':data.supply?'un hueco libre de inventario.':id==='greatsword'?'las dos manos libres.':'una mano libre.'));
      return false;
    }
  }
  if(!partidaDirigida&&id==='potion'&&where!=='table'&&(rectHits($('vital-rack'),client)||overCoin(tablePoint(client),'hero'))){requestPotion();return true;}
  const board=tablePoint(client);
  if(!partidaDirigida&&isAxe(id)&&handSet(where)===room.loadout&&!rectHits(weaponMat,client)){
    const target=targetOnGoblin(client);
    if(target)return planAxeThrow(id,target);
  }
  if(!withinTable(client)||where!=='table'&&!gearMovable())return false;
  if(room.bench.thrownAxes[id]){
    // El arma arrojada permanece en su casilla reglamentaria hasta recuperarla.
    if(!isSameCell(cell(ground(board.x,board.y)),room.bench.thrownAxes[id])){benchNote('Recoge el hacha en su mano antes de cambiarla de casilla.');return false;}
  }
  clearMaterialIntent();
  if(data.supply&&where!=='table')bagCounts[data.supply]=Math.max(0,bagCounts[data.supply]-1);
  room.bench.gear[id]='table';
  dropTablePiece(id,board,gesture);paintHud();tableLayoutChanged();
  if(partidaDirigida)piezasDirigidas.publicarPieza(id);
  return true;
}
function isSameCell(a,b){return a.x===b.x&&a.y===b.y;}
function landThrownAxe(id){
  room.bench.axeHomes[id]=room.bench.gear[id];room.bench.gear[id]='table';
  const where=floorAxeCentre(id),r=ground(where.x,where.y);
  const piece=addTablePiece(id,r,.13);
  piece.body.quaternion.setFromEuler(0,0,(view.portrait?-Math.PI/2:0)+(id==='axe'?.22:-.20));
  tableLayoutChanged();piece.body.velocity.set(0,0,-.5);piece.body.wakeUp();woodSound('set',.55,roomDiePan(piece.body.position));
}
function syncConsumables(){
  for(const key of inventoryKeys){
    const gear=room.bench.gear,kind=fittedGear[key].supply,bag=bagButtons[kind];
    if(!bagCounts[kind]){if(gear[key].startsWith('inv'))gear[key]='absent';continue;}
    const n=inventorySlots.indexOf(bag.parentElement);
    if(n>=0&&gear[key]!=='table')gear[key]='inv'+n;
  }
}
function paintFittedCards(canAct,phaseName){
  const state=room.bench;if(!state.gear)return;
  syncConsumables();
  for(const [id,el] of Object.entries(fittedPieces)){
    const data=fittedGear[id],slot=state.gear[id],set=handSet(slot),active=set===room.loadout;
    const flying=state.throwing.includes(id),map=slot==='table';el.dataset.inFlight=String(flying);
    const parent=map?$('loose-gear'):set>=0?(active?matZones.active:matZones.spare):slot==='absent'?null:slotNode(slot);
    if(!parent){el.remove();continue;}
    if(el.parentElement!==parent)parent.append(el);
    el.dataset.board=String(map&&!flying);
    if(!map){el.style.cssText='';if(set>=0)el.style.gridColumn=id==='greatsword'?'1 / -1':String(1+Number(slot[2]));}
    el.dataset.chosen=String(chosenGear===id||chosenMaterial===id);el.dataset.await=String(!map&&state.intent==='swap'&&set>=0&&!active);
    el.dataset.armed=String(active&&canAct&&canPayWeapon());
    const label=el.querySelector('.tool-letter small');
    const showCost=active&&data.cost&&state.intent==='attack';
    if(data.count){
      const profile=(data.count>1?data.count:'')+'d'+data.sides;
      label.textContent=showCost?data.cost+' de acción · '+profile:data.caption;
      label.dataset.compact=showCost?data.cost+' DA · '+profile:profile;
    }
    el.dataset.thrown=String(!!room.bench.throwPlan?.has(id));
    paintGearSockets(el,id);paintMountedCard(el,id);
    el.setAttribute('aria-label',data.name+' · '+(map?'en el patio':set>=0?active?'en las manos':'en la funda':data.caption));
  }
  for(const [which,area] of Object.entries(matZones))for(const b of area.querySelectorAll('.empty-hand')){
    const slot=handSlot(which==='active'?room.loadout:1-room.loadout,b.classList.contains('right-hand')?1:0);
    const axe=Object.keys(state.thrownAxes).find(id=>slot===state.axeHomes[id]&&!occupiedHand(slot));
    b.dataset.occupied=occupiedHand(slot)||'';
    b.disabled=!!b.dataset.occupied;b.dataset.empty=axe||'';b.querySelector('span').textContent=axe?'Hacha arrojada':slot[2]==='0'?'Mano I':'Mano II';
  }
}
function lifeChangeAllowed(){return !flight&&mode!=='attack'&&!['impact','rolling','weaponDice','itemDie'].includes(room.phase);}
function lifeAt(client){
  if(rectHits($('stone-cup'),client,3))return 'cup';
  if(rectHits($('vital-rack'),client,3))return 'rack';
  return withinTable(client)?'table':null;
}
function placeLife(i,dest,client,gesture){
  if(partidaDirigida&&!piezasDirigidas.controlaBran())return false;
  if(!dest||!lifeChangeAllowed()&&!(dest==='table'&&room.bench.stones[i]==='table'))return false;
  const state=room.bench,list=state.stones,old=list[i],on=Number.isInteger(old);
  const modelFrom=masterPrototype&&dest!=='table'&&!benchGrip?.carriedSlab?snapshotLife('vida'+i):null;
  const from=(benchGrip?.ghost||lifeNodes[i]).getBoundingClientRect();let next=dest;
  if(dest==='rack'){
    next=lifeSeats.findIndex((b,n)=>rectHits(b,client,1)&&!list.includes(n));
    if(on&&next<0)return true;
    if(next<0)next=lifeSeats.findIndex((_,n)=>!list.includes(n));
    if(next<0)return false;
  }
  if(dest==='table')dropTablePiece('vida'+i,tablePoint(client),gesture);
  else removeTablePiece('vida'+i);
  list[i]=next;const before=room.heroHP;room.heroHP=list.filter(Number.isInteger).length;
  if(!partidaDirigida&&room.heroHP===0&&before>0&&health>0&&room.phase!=='over'){
    state.resumeLife=room.phase==='pay'?'turn':room.phase;
    clearMaterialIntent();room.phase='over';
  }else if(!partidaDirigida&&before===0&&room.heroHP>0&&health>0&&room.phase==='over'){
    room.phase=state.resumeLife||'roundEnd';state.resumeLife=null;
  }
  if(before!==room.heroHP)announce('Vida de Bran · '+room.heroHP+' de '+heroMax);
  if(dest!=='table')woodSound(dest==='cup'?'set':'seat',.45,0,.6);
  chosenMaterial=null;reconcileStones(false);paintHud();
  if(modelFrom)seatCardModel('vida'+i,modelFrom);
  else if(!masterPrototype&&dest!=='table')seatWoodenPiece(lifeNodes[i],from);
  if(partidaDirigida)piezasDirigidas.publicarPieza('vida'+i);
  return true;
}
function toggleLife(i){
  const old=room.bench.stones[i],target=Number.isInteger(old)?'cup':'rack';placeLife(i,target,{x:-1,y:-1});
}
function reconcileStones(sound){
  if(!room?.bench.stones||!lifeSeats.length)return;
  const list=room.bench.stones,hp=clamp(room.heroHP,0,heroMax);
  let n=list.filter(Number.isInteger).length;
  while(n>hp){const i=list.findLastIndex(Number.isInteger);list[i]='cup';n--;}
  while(n<hp){let i=list.indexOf('cup');if(i<0)i=list.indexOf('table');if(i<0)break;
    removeTablePiece('vida'+i);list[i]=lifeSeats.findIndex((_,s)=>!list.includes(s));n++;}
  const cup=$('stone-cup'),groundLayer=$('loose-gear');
  const moves=[];
  let lost=0;
  for(const [i,place] of list.entries()){
    const el=lifeNodes[i],seated=Number.isInteger(place),parent=seated?lifeSeats[place]:place==='cup'?cup:groundLayer;
    if(el.parentElement!==parent){
      const old=el.getBoundingClientRect();
      if(masterPrototype&&sound&&place!=='table'&&benchGrip?.source!==el){
        const pose=snapshotLife('vida'+i);
        if(pose)moves.push([i,pose]);
      }
      parent.append(el);el.style.cssText='';
      if(!masterPrototype&&sound&&place!=='table')seatWoodenPiece(el,old);
      if(masterPrototype){
        delete el.dataset.cupColumn;
        delete el.dataset.cupTier;
        el.removeAttribute('data-cup-top');
        el.removeAttribute('data-cup-covered');
        el.tabIndex=0;
      }
    }
    el.dataset.lost=String(!seated);el.dataset.board=String(place==='table');
    if(place==='cup'){
      el.style.setProperty('--fan',((i%3)-1)+'');
      lost++;
    }
    el.setAttribute('aria-label','Vida '+(i+1)+(seated?' encajada · retirar':place==='cup'?' en la cazoleta · devolver':' en el mapa · devolver'));
  }
  $('life-count').textContent=hp+'/'+heroMax;
  if(masterPrototype){
    packLostLife(cup);
    for(const [index,pose] of moves)seatCardModel('vida'+index,pose);
    $('lost-life-caption').querySelector('b').textContent=lost;
    cup.setAttribute('aria-label',lost+' de '+heroMax+' losetas en Vida perdida');
  }
  if(sound&&lifePainted>=0&&hp!==lifePainted)woodSound('seat',.47,0,.65);
  lifePainted=hp;
}
function packLostLife(cup){
  const columns=[[],[]];
  for(const el of cup.children){
    const col=el.dataset.cupColumn!==undefined?Number(el.dataset.cupColumn):columns[0].length<=columns[1].length?0:1;
    el.dataset.cupColumn=col;
    columns[col].push(el);
  }
  for(const pile of columns){
    const under=Math.max(0,pile.length-4);
    pile.forEach((el,i)=>{
      const tier=Math.max(0,i-under),top=i===pile.length-1;
      el.dataset.cupTier=tier;el.style.setProperty('--cup-tier',tier);
      el.toggleAttribute('data-cup-covered',i<under);
      el.toggleAttribute('data-cup-top',top);
      el.tabIndex=top?0:-1;
    });
  }
  tableLayoutChanged();invalidateClassFace();
}
function topLifeInCup(client){
  const cup=$('stone-cup');
  if(!masterPrototype||!client)return cup.lastElementChild;
  const r=cup.getBoundingClientRect(),col=client.x<r.x+r.width/2?0:1;
  return cup.querySelector('[data-cup-top][data-cup-column="'+col+'"]')||cup.lastElementChild;
}
function materialSummary(){
  const b=room.bench;
  return {equipo:{...b.gear},desplegada:!$('equipment-leaf').hidden,losetas:[...b.stones],piezas:[...tablePieces.values()].filter(p=>!p.provisional).map(p=>({
    id:p.key,x:p.body.position.x,y:p.body.position.y,z:p.body.position.z,dimensiones:[...p.dim],alto:p.dim[2],sobreFicha:restsOnClassFrame(p.body),screen:tableScreen(p.body.position.x,p.body.position.y,p.body.position.z),quieta:p.body.sleepState===C.Body.SLEEPING})),
    apoyos:looseDice.filter(d=>!room.dice[d.index]?.spent).map(d=>({indice:d.index,z:d.body.position.z,superficie:d.sheet?'ficha personal':d.tablePlaced?'mesa':null})),madera:{...woodEvents}};
}
