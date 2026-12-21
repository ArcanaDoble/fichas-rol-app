// Los dados de cada encaje conservan su procedencia en la mano, en el patio y durante el ataque.
const gearDiceOnTable=new Map(),physicalGearDice=new Map(),seatDiceMotions=new Map(),seatOrder=new Map();
function gearSocketCount(id){return fittedGear[id]?.count||0;}
function socketKey(id,n){return seatOrder.get(id)?.[n]||id+'/'+n;}
// El calibre pertenece al dado y se conserva al llevarlo de la ficha a la mesa.
function gearDieSize(id){return {4:.092,6:.135,8:.145}[fittedGear[id].sides];}
function physicalGearDie(id,n){
  const key=socketKey(id,n);if(physicalGearDice.has(key))return physicalGearDice.get(key);
  const profile=fittedGear[id],sides=profile.sides,finish=profile.finish||'steel';
  const size=gearDieSize(id);
  const body=diceBody(sides,finish,size,.34),value=sides===6?5:sides;
  body.quaternion.copy(dockedAttitude(sides,value,view.portrait));
  const d={body,sides,finish,size,key,value};body.tableGear=key;physicalGearDice.set(key,d);return d;
}
let rollingSocket=null;
function tableClient(x,y){const p=tableScreen(x,y),r=canvas.getBoundingClientRect();return {x:p.x+r.x,y:p.y+r.y};}
function clearGearDice(){
  for(const d of gearDiceOnTable.values())removeBody(d.body);
  gearDiceOnTable.clear();physicalGearDice.clear();seatDiceMotions.clear();seatOrder.clear();rollingSocket=null;
}
function weaponInReach(id){
  if(handSet(room.bench.gear[id])!==room.loadout)return false;
  return baseDistance()<=1||isAxe(id)&&room.bench.throwPlan?.has(id);
}
function rangeNotice(){
  if(!handWeapons().length)return 'Necesitas un arma en las manos.';
  const n=baseDistance();
  return handWeapons().some(isAxe)?'Fuera de alcance · '+n+' casillas. Acércate o deja la tablilla del hacha sobre el goblin para arrojarla.':'Fuera de alcance · '+n+' casillas. El mandoble alcanza 1.';
}
function eligibleWeapons(){return handWeapons().filter(weaponInReach);}
function planAxeThrow(id,target){
  if(sweepVariant){const rival=sweepFoeAt(target);if(!rival)return false;focusSweepFoe(rival.id);}
  if(!benchOwnTurn()||!benchFreeDice().length){benchNote('Deja un dado de acción sobre el goblin durante tu turno para atacar.');return true;}
  const b=room.bench;
  if(b.intent!=='attack'){clearBenchIntent();room.selected.clear();b.intent='attack';}
  b.target=copy(target);b.throwPlan??=new Set();
  if(b.throwPlan.has(id))b.throwPlan.delete(id);else b.throwPlan.add(id);
  if(!b.throwPlan.size&&!room.selected.size)clearBenchIntent();
  paintHud();benchClickSound();benchNote(b.throwPlan?.has(id)?'Arrojar '+(id==='axe2'?'la segunda hacha':'el hacha')+' · '+(room.selected.size?'lanza su d6.':'deja un dado de acción sobre el goblin.'):'Lanzamiento retirado. El hacha sigue en la mano.');
  return true;
}
function targetForDie(client){
  const p=tablePoint(client);
  if(sweepVariant)return sweepTargetAt(p);
  if(!health||overCoin(p,'hero')&&(!overCoin(p,'foe')||distance(p,project(hero.x,hero.y))<distance(p,project(foe.x,foe.y))))return null;
  return targetOnGoblin(client);
}
function pledgeAction(i,target,h,under=null){
  if(!benchOwnTurn()||room.dice[i]?.spent)return false;
  if(sweepVariant&&!prepareSweepPledge(i,target)){if(h.fromBoard&&!room.reserved.has(i))setDown(h,null,true);return false;}
  const legal=eligibleWeapons();
  if(!legal.length){if(h.fromBoard&&!room.reserved.has(i))setDown(h,null,true);benchNote(rangeNotice());return false;}
  if(legal.every(id=>fittedGear[id].cost>benchFreeDice().length)){benchNote('El mandoble necesita dos dados de acción disponibles.');return false;}
  if(room.bench.intent!=='attack'){room.selected.clear();clearBenchIntent();}
  room.bench.intent='attack';room.bench.target=copy(target);
  if(sweepVariant)sweep.pledges.set(i,sweep.active);
  room.bench.reinforced=!!under;
  if(under){
    const base=under.body;base.updateAABB();
    placeActionDie(h,h.latest,false,{x:base.position.x,y:base.position.y,z:base.aabb.upperBound.z});
  }else stageAttackDie(i,h);
  room.selected.add(i);room.result='';benchMessage='';room.phase='turn';
  paintHud();announce(pledgeHint());return true;
}
function withdrawPledge(i){
  if(sweepVariant)sweep.pledges.delete(i);
  if(room.bench.intent!=='attack'||!room.selected.delete(i))return;
  if(!room.selected.size)clearBenchIntent();
}
function pledgeHint(){
  const n=room.selected.size,legal=eligibleWeapons(),total=selectedTotal();
  if(sweepVariant&&legal.includes('greatsword')&&n)return sweepPledgeHint();
  if(!legal.length)return rangeNotice();
  if(!n)return 'Lanzamiento preparado · deja un dado de acción sobre el goblin.';
  if(room.bench.throwPlan?.size)return room.bench.throwPlan.size===2&&n===2?'Arrojar las dos hachas · lanza sus dos d6.':'Lanzamiento preparado · lanza el d6 del hacha marcada para arrojarla.';
  if(legal.length===2&&n===2&&room.bench.reinforced)return 'Una mano · '+total+' de base. Lanza el d6 del hacha que elijas.';
  if(legal.length===2&&n===2)return 'Dos hachas · '+total+' de base. Lanza un d6 de cada mano.';
  if(legal[0]==='greatsword')return n<2?'Mandoble · falta otro dado de acción sobre el goblin.':'Mandoble · '+total+' de base. Lanza sus dos d8, uno a uno.';
  return total+' de base · golpea lanzando el d6 '+(legal.length>1?'de la mano que elijas.':'del hacha.');
}
function pledgedUnderHand(h,p){
  if(room.bench.intent!=='attack'||eligibleWeapons().length!==2)return null;
  const hit=projectedRay(p,h.source?.body,r=>r.body.collisionResponse&&!r.body.tableWall);
  for(const i of room.selected){
    if(i===h.index)continue;
    const d=looseDice[i],v=diePose(d),center=project(v.x,v.y,v.z);
    const within=distance(p,center)<=Math.max(8,d.size*view.tile*.84);
    if(hit?.body===d.body||within&&!hit?.body.tableRole&&!hit?.body.tableKey){
      h.stackAim={d,center};return d;
    }
  }
  // La pieza inferior puede desplazarse bajo la mano antes de soltar.
  const aim=h.stackAim;
  if(aim&&room.selected.has(aim.d.index)&&distance(p,aim.center)<=Math.max(8,aim.d.size*view.tile*.84))return aim.d;
  h.stackAim=null;return null;
}
function benchAcceptDie(h,client,gesture){
  if(h.kind==='strike'){placeSweepResult(h,client);return true;}
  if(h.kind==='gear'){releaseGearDie(h,client,gesture);return true;}
  if(!['stock','result'].includes(h.kind))return false;
  if(room.phase==='heroGuard'&&guardTarget(tablePoint(client))&&!rectHits(weaponMat,client)){
    if(h.kind==='stock'){offerGuardDie(h.index,h);return true;}
    if(h.source?.owner){setDown(h,null,true);finishGuard();return true;}
  }
  const onSheet=rectHits(weaponMat,client),p=tablePoint(client);
  if(h.kind==='stock'&&['swap','heal','recover'].includes(room.bench.intent)&&atBenchJoint(client)){
    paidOrigins.set(h.index,{...client});payBenchDie(h.index,gesture);return true;
  }
  if(h.kind==='stock'&&benchOwnTurn()&&!onSheet){
    const under=pledgedUnderHand(h,p);
    if(under){pledgeAction(h.index,room.bench.target,h,under);return true;}
    const target=targetForDie(client);
    if(target){pledgeAction(h.index,target,h);return true;}
  }
  if(h.kind==='stock'&&overReserve(h,client)){withdrawPledge(h.index);return false;}
  if(withinTable(client)){
    if(h.kind==='stock')withdrawPledge(h.index);
    return placeActionDie(h,client,onSheet);
  }
  if(h.fromBoard&&!room.reserved.has(h.index))setDown(h,null,true);
  return true;
}
function benchDieMessage(h,p){
  if(h.kind==='strike'){
    const f=!rectHits(weaponMat,p)&&sweepFoeAt(sweepTargetAt(tablePoint(p)));
    const values=h.models.map(m=>m.value).join(' + ');
    const results=sweep.attack.results,origin=results[sweepStrikeId(results[h.index],freeSweepCriticals)].origin;
    const label=(h.models.length>1?origin+' y crítico':origin)+' · '+values;
    if(h.id===null)hint(label+' · Toca la peana que lo recibirá.','');
    else hint(f?label+' · '+(sweepEligible().includes(f.id)?'Suelta sobre '+f.name+'.':f.name+' está fuera de alcance.'):
      label+' · Elige una peana.','');return true;
  }
  if(h.kind==='gear'){
    const seat=compatibleMountAt(h,p);
    if(seat)hint('Suelta para encajar el dado en '+fittedGear[seat.id].short.toLowerCase()+'.','');
    else if(room.phase==='itemDie')hint('Curación · lanza el d4 de la poción.','');
    else if(room.bench.intent==='attack'&&handSet(room.bench.gear[h.gear])!==room.loadout)hint('Esa pieza está fuera de las manos de Bran.','');
    else if(room.bench.intent==='attack'&&room.selected.size<fittedGear[h.gear]?.cost)hint('Falta un dado de acción sobre el goblin.','');
    else if(room.bench.intent==='attack'&&room.selected.size)hint((room.bench.throwPlan?.has(h.gear)?'Arrojar ':'Golpe de ')+fittedGear[h.gear].short.toLowerCase()+' · suelta el dado en las losas.','');
    else if(room.phase==='weaponDice'||flight?.gearParts)hint('Lanza el dado que falta para resolver el ataque.','');
    else hint('Tirada libre · suelta el dado en el patio.','');
    return true;
  }
  if(h.kind!=='stock')return false;
  if(room.phase==='heroGuard'){hint(guardTarget(tablePoint(p))?'Suelta sobre Bran para parar '+room.dice[h.index].value+' de presión.':'Lleva tu dado de acción hasta Bran para defender.','');return true;}
  if(benchOwnTurn()&&pledgedUnderHand(h,tablePoint(p))){hint('Apílalos para reforzar el ataque de una sola mano.','');return true;}
  if(targetForDie(p)&&benchOwnTurn()){
    if(sweepVariant){const f=sweepFoeAt(targetForDie(p));hint(f.name+' · '+(baseDistance(hero.home,f.cell)<=1?'suelta para comprometer el '+room.dice[h.index].value+'.':'fuera de alcance.'),'');return true;}
    hint(eligibleWeapons().length?'Suelta sobre el goblin para comprometer el '+room.dice[h.index].value+'.':rangeNotice(),'');return true;
  }
  if(['swap','heal','recover'].includes(room.bench.intent)&&atBenchJoint(p)){
    hint('Suelta el dado en la juntura.','');return true;
  }
  return false;
}
function gearOnMap(){return [...gearDiceOnTable.values()].filter(d=>!d.inSpent&&d!==heldDie?.source);}
function socketAway(key){
  return gearDiceOnTable.has(key)||rollingSocket===key||heldDie?.socketKey===key||
    (['rolling','weaponDice'].includes(room.phase)&&!!room.pending?.parts?.some(p=>p.key===key&&p.rolled));
}
function filledGearSocket(id,n){
  if(n<0||n>=gearSocketCount(id))return false;
  const key=socketKey(id,n);
  if(partidaDirigida&&(piezasDirigidas.enVuelo(key)||direccion.ocultarDado({key})))return false;
  return !socketAway(key);
}
function paintGearSockets(el,id){
  const data=fittedGear[id],support=sheetGearBodies.get(id);
  if(support?.body.world)syncMountedColliders(support);
  for(const dock of el.querySelectorAll('.die-bunk')){
    const n=Number(dock.dataset.socket),key=socketKey(id,n);
    const away=!filledGearSocket(id,n);
    const wanted=['rolling','weaponDice'].includes(room.phase)&&room.pending?.parts?
      room.pending.parts.some(p=>p.key===key&&!p.rolled):
      room.phase==='itemDie'?id==='potion':room.bench.intent==='attack'&&weaponInReach(id)&&room.selected.size>=data.cost;
    dock.dataset.away=String(away);dock.dataset.ready=String(!!wanted&&!away);
    dock.dataset.hasDie=away?'':String(physicalGearDie(id,n).value);
    dock.setAttribute('aria-disabled',String(away&&!gearDiceOnTable.has(key)));
    dock.style.pointerEvents=away?'none':'';

  }
}
function nextWeaponDieText(){
  const next=room.pending?.parts.find(p=>!p.rolled);
  return next?'d'+next.sides+' de '+fittedGear[next.id].short.toLowerCase():'';
}
function gearMount(id,n){
  if(!fittedPieces[id])return null;
  const tablePiece=tablePieces.get(id);
  if(tablePiece&&!tablePiece.hidden)return slabSocket(tablePiece,n);
  const sheet=typeof mountedCardGeometry==='function'&&mountedCardGeometry(id);
  return sheet&&slabSocket(sheet.piece,n,sheet.corners);
}
function beginGearDie(id,n,client,pointer,time,fromBoard=false,mount=null,mapKey=null){
  if(heldDie||flight&&!flight.gearParts||mode!=='idle')return false;
  const key=mapKey||socketKey(id,n);
  if(mapKey&&seatOrder.has(id))n=seatOrder.get(id).indexOf(key);
  const dock=fittedPieces[id]?.querySelector('[data-socket="'+n+'"]');
  const source=gearDiceOnTable.get(key),a=room.pending;
  if((!fromBoard&&!filledGearSocket(id,n))||fromBoard!==!!source)return false;
  if(!fromBoard)mount=mount||gearMount(id,n);
  if((room.phase==='weaponDice'||flight?.gearParts)&&!a.parts.some(p=>p.key===key&&!p.rolled)){benchNote('Queda el '+nextWeaponDieText()+'.');return false;}
  if(room.phase==='itemDie'&&id!=='potion')return false;
  if(!flight?.gearParts&&!['round','roundEnd','turn','pay','weaponDice','itemDie','over'].includes(room.phase))return false;
  const r=dock?.getBoundingClientRect()||{x:client.x,y:client.y,width:0,height:0},p=tablePoint(client);
  const d=source||physicalGearDie(id,n),{sides,size,finish}=d;
  const seated=mount&&gearSeatingPose(mount,key);
  seatDiceMotions.delete(key);
  const q=seated?.q||d.body.quaternion;
  const home=tablePoint({x:r.x+r.width/2,y:r.y+r.height/2});
  const loose=source&&diePose(source);
  const pos=seated?.world||loose||{...ground(home.x,home.y),z:restingHeight(d,q)};
  const m=shapeOf(sides,finish,d.value,q,pos,size);
  if(loose){m.q.copy(loose.q);settlingDice.delete(source);}
  m.floor=restingHeight(m,q);m.dx=m.dy=0;
  const b=d.body,base=project(m.x,m.y),center=project(m.x,m.y,m.z);
  const h=heldDie={key,kind:'gear',gear:id,slot:n,socketKey:key,index:-1,id:pointer,start:client,latest:client,moved:false,samples:[{...client,t:time}],source:d,fromBoard,models:[m],
    original:{pos:b.position.clone(),q:b.quaternion.clone(),vel:b.velocity.clone(),spin:b.angularVelocity.clone(),group:b.collisionFilterGroup,mask:b.collisionFilterMask,world:b.world},
    surfaceGrip:{x:p.x-center.x,y:p.y-center.y},grab:{x:p.x-base.x,y:p.y-base.y},gripBias:{x:clamp((p.x-center.x)/(view.tile*size),-.8,.8),y:clamp((p.y-center.y)/(view.tile*size),-.8,.8)}};
  releaseMountedShape(d);
  handSprite.hidden=false;canvas.classList.add('holding-die');document.body.dataset.held='gear';visualDirty=true;audioStart();if(fittedPieces[id]){paintGearSockets(fittedPieces[id],id);paintMountedCard(fittedPieces[id],id);}if(!partidaDirigida)paintInHand();
  if(pointer!=null)handBar.setPointerCapture(pointer);
  return true;
}
function removeGearResult(key){
  const d=gearDiceOnTable.get(key);
  if(!d)return;
  removeBody(d.body);tableDiceBodies.delete(d);gearDiceOnTable.delete(key);if(lastCastDie===d)lastCastDie=null;
}
function keepGearResult(key,d){
  if(lastCastDie===d)lastCastDie=null;
  d.body.tableGear=key;d.body.angularFactor.set(0,0,1);d.tablePlaced=true;
  gearDiceOnTable.set(key,d);physicalGearDice.set(key,d);visualDirty=true;
}
function compatibleMountAt(h,client){
  const p=tablePoint(client),id=h.gear;
  const table=tablePieces.get(id),node=fittedPieces[id];
  if(!table&&(!rectHits(weaponMat,client)||!weaponMat.contains(node)))return null;
  const ray=projectedRay(p,h.source?.body,r=>r.body.collisionResponse&&!r.body.tableWall);
  if(ray?.body.tableKey&&ray.body.tableKey!==id)return null;
  const inside=table?ray?.body===table.body:rectHits(node,client);
  let best=null,bestGap=Infinity;
  for(let n=0;n<gearSocketCount(id);n++){
    const candidate=socketKey(id,n);
    if(candidate!==h.socketKey&&!gearDiceOnTable.has(candidate))continue;
    const s=gearMount(id,n);if(!s)continue;
    const gap=distance(p,s.screen);
    // La placa reconoce su dado incluso si el dedo tapa el borde del receptáculo.
    if((!inside||partidaDirigida)&&gap>Math.max(11,s.radius*1.34))continue;
    if(gap<bestGap){best={id,n};bestGap=gap;}
  }
  return best;
}
function seatGearDie(h,seat){
  const key=h.socketKey,m=h.models[0],base=h.source;
  if(socketKey(seat.id,seat.n)!==key){
    const order=seatOrder.get(seat.id)||Array.from({length:fittedGear[seat.id].count},(_,i)=>seat.id+'/'+i);
    const from=order.indexOf(key);
    if(from>=0){[order[from],order[seat.n]]=[order[seat.n],order[from]];seatOrder.set(seat.id,order);}
  }
  removeGearResult(key);base.sheet=null;
  if(!reduced.matches){
    seatDiceMotions.set(key,{id:seat.id,at:elapsed,from:vec(m.x,m.y,m.z),q:m.q.clone()});
  }
  const b=base.body;b.velocity.setZero();b.angularVelocity.setZero();b.sleep();
  benchSimActive=true;visualDirty=true;tableLayoutChanged();woodSound('seat',.36,roomDiePan(m),.56);
  paintHud();
}
function paintSeatingGear(){
  for(const [key,m] of seatDiceMotions){
    if(elapsed-m.at>=.16)seatDiceMotions.delete(key);
    else benchSimActive=true;
  }
}
function looseGearAtPointer(p,hit,touch){
  if(hit?.body.tableGear)return hit.body.tableGear;
  if(hit?.body.tableDie||hit?.body.tableRole||hit?.body.tableKey)return null;
  let best=null,nearest=Infinity;
  for(const [key,d] of gearDiceOnTable){
    const v=diePose(d),gap=distance(p,project(v.x,v.y,v.z));
    if(gap<nearest&&gap<Math.max(touch?14:7,d.size*view.tile*.90)){nearest=gap;best=key;}
  }
  return best;
}
function releaseGearDie(h,client,gesture){
  if(partidaDirigida){piezasDirigidas.soltarArma(h,client,gesture);return;}
  const {gear:id,slot:n,socketKey:key}=h;
  const data=fittedGear[id],p=tablePoint(client);
  const onSheet=rectHits(weaponMat,client),locked=room.phase==='weaponDice'||flight?.gearParts||room.phase==='itemDie';
  const seat=!locked&&compatibleMountAt(h,client);
  if(seat){seatGearDie(h,seat);return;}
  if(!withinTable(client)){paintHud();return;}
  const battlefield=!onSheet&&valid(ground(p.x,p.y));
  if(!battlefield&&(locked||room.bench.intent)){
    if(!locked){
      removeGearResult(key);placeActionDie(h,client,onSheet);keepGearResult(key,h.source);
    }
    paintHud();return;
  }
  if(room.phase==='itemDie'&&id==='potion'){
    removeGearResult(key);gesture.gearDie=h.source;drinkPotion(gesture);return;
  }
  if(room.phase==='weaponDice'||flight?.gearParts){
    const part=room.pending?.parts?.find(p=>p.key===key&&!p.rolled);
    if(part)castAttackPart(part.id,part.slot,gesture);return;
  }
  if(room.bench.intent==='attack'&&room.selected.size){
    if(!weaponInReach(id)){benchNote(handSet(room.bench.gear[id])!==room.loadout?'Elige el dado de un arma que tengas en las manos.':rangeNotice());return;}
    if(room.selected.size<fittedGear[id].cost){benchNote('Falta otro dado de acción sobre el goblin.');return;}
    startDiceAttack(id,n,gesture);return;
  }
  if(!['round','roundEnd','turn','pay','over'].includes(room.phase)||room.bench.intent)return;
  if(Math.hypot(gesture.vx,gesture.vy)<view.tile*.52){
    removeGearResult(key);placeActionDie(h,client,onSheet);keepGearResult(key,h.source);paintHud();return;
  }
  const previous=room.phase;
  removeGearResult(key);rollingSocket=key;
  rollOnTable('Tirada libre · '+data.short,'Puedes recoger el dado donde se detenga.',
    [{sides:data.sides,finish:data.finish||'steel',gearDie:h.source}],gesture,(values,dice)=>{
    rollingSocket=null;keepGearResult(key,dice[0]);phase(previous);
    benchNote('Tirada libre · '+values[0]);
  });
}
function attackPartsForWeapon(id){
  const count=gearSocketCount(id);
  return Array.from({length:count},(_,slot)=>{
    const data=fittedGear[id];
    return {id,slot,key:socketKey(id,slot),sides:data.sides,finish:data.finish||'steel',rolled:false};
  });
}
function startDiceAttack(id,n,gesture){
  if(!benchOwnTurn()||room.bench.intent!=='attack'||!room.selected.size)return;
  const paid=[...room.selected],legal=eligibleWeapons();
  if(!legal.includes(id)||paid.some(i=>room.dice[i].spent)||paid.length<fittedGear[id].cost)return;
  if(sweepVariant&&id==='greatsword'&&!validSweepDeclaration(paid))return;
  if(sweepVariant)sweep.last=[];
  const weapons=legal.length===2&&paid.length===2&&!room.bench.reinforced?legal:[id];
  const parts=weapons.flatMap(attackPartsForWeapon);
  const target=copy(room.bench.target),thrownWeapons=weapons.filter(gear=>room.bench.throwPlan?.has(gear)),thrown=thrownWeapons.length>0,origin=hero.home,hs=footprint('hero')-1;
  const a=room.pending={attacker:'hero',defender:'foe',paid,base:selectedTotal(),rolls:[],weapons,parts,gear:id,weaponName:weapons.length===2?'Dos hachas':fittedGear[id].name,
    fury:room.furyStake,critical:weapons.includes('greatsword')&&!duel()||room.furyStake>0,thrown,thrownWeapons,canBleed:weapons.some(gear=>isAxe(gear)&&(duel()||thrownWeapons.includes(gear))),targetCell:target,
    throwDistance:thrown?Math.max(0,origin.x-target.x,target.x-origin.x-hs,origin.y-target.y,target.y-origin.y-hs):0};
  if(sweepVariant&&id==='greatsword')captureSweepAttack(a);
  if(sweepVariant&&sweepInDuel())a.critical=a.fury>0;
  for(const i of paid){const die=looseDice[i],pt=project(die.body.position.x,die.body.position.y,die.body.position.z);paidOrigins.set(i,pt);room.dice[i].spent=true;room.reserved.delete(i);}
  room.fury-=a.fury;room.furyPins.clear();room.selected.clear();clearBenchIntent();castAttackPart(id,n,gesture);
}
function castAttackPart(id,n,gesture){
  const a=room.pending,key=socketKey(id,n),part=a?.parts?.find(p=>p.key===key&&!p.rolled);
  if(!part||flight&&!flight.gearParts)return;
  part.rolled=true;const data=fittedGear[id];
  const spec={sides:part.sides,finish:part.finish,gearDie:physicalGearDie(id,n)};removeGearResult(key);rollingSocket=key;
  if(flight){
    flight.dice.push(...launchDiceInWorld(flight.world,[spec],gesture));flight.gearParts.push(part);flight.quiet=0;paintHud();return;
  }
  const batch=[part];
  rollOnTable(data.short+' · d'+data.sides,'', [spec],gesture,(results,dice)=>{
    batch.forEach((p,i)=>{
      a.rolls.push(results[i]);p.value=results[i];keepGearResult(p.key,dice[i]);
      if(a.tableSweep)p.resultId=addSweepResult(dice[i],'Mandoble');
      if(p.value===p.sides)a.weaponMaximum=true;
    });rollingSocket=null;
    if(a.parts.some(p=>!p.rolled)){phase('weaponDice');return;}
    const bonus=Array.from({length:a.fury},()=>({sides:fittedGear[a.gear].sides,finish:'rust',origin:'Furia'}));
    if(a.critical)for(const p of a.parts)if(p.value===p.sides)bonus.push(criticalDie(p.sides,p.resultId));
    function extras(specs){
      if(!specs.length){resolvePlayerAttack();return;}
      const origins=[...new Set(specs.map(s=>s.origin))];
      rollOnTable(origins.join(' y ')+' · '+specs.length+'d'+specs[0].sides,
        a.tableSweep?(origins.includes('Furia')?'El dado de Furia también se lleva a una peana.':freeSweepCriticals?'Deja el dado rojo de Crítico sobre el goblin que elijas.':'El dado de Crítico acompaña al que lo ha generado.'):'Se suman a la misma Presión.',specs,tableGesture(),(values,dice)=>{
        a.rolls.push(...values);const again=[];
        values.forEach((v,i)=>{
          const spec=specs[i],id=a.tableSweep?addSweepResult(dice[i],spec.origin,null,spec.root):null;
          if(v===spec.sides){a.weaponMaximum=true;if(a.critical)again.push(criticalDie(spec.sides,spec.root??id));}
        });
        if(dice.includes(lastCastDie))lastCastDie=null;extras(again);
      },0);
    }
    extras(bonus);
  },0);
  flight.gearParts=batch;
}
function gearAttackSummary(){
  return {objetivo:room.bench.intent==='attack'?room.bench.target:null,comprometidos:[...room.selected],reforzado:room.bench.intent==='attack'&&!!room.bench.reinforced,manos:handWeapons(),enMano:heldDie?.socketKey||null,
    pendientes:room.pending?.parts?.filter(p=>!p.rolled).map(p=>p.key)||[],sobreMesa:[...gearDiceOnTable].map(([id,d])=>({id,valor:d.value,screen:tableScreen(d.body.position.x,d.body.position.y,d.body.position.z)})),
    monturas:Object.fromEntries(Object.keys(fittedGear).filter(id=>fittedGear[id].count).map(id=>[id,Array.from({length:gearSocketCount(id)},(_,n)=>filledGearSocket(id,n)?socketKey(id,n):null)])),
    encajesEnMesa:[...tablePieces.values()].flatMap(p=>Array.from({length:gearSocketCount(p.key)},(_,n)=>slabSocket(p,n)).filter(s=>s&&filledGearSocket(s.id,s.n)).map(s=>({id:socketKey(s.id,s.n),screen:screenPoint(s.screen)}))),
    arrojadizasPreparadas:[...(room.bench.throwPlan||[])],hachasEnSuelo:{...room.bench.thrownAxes},ultimo:room.bench.lastAttack};
}
