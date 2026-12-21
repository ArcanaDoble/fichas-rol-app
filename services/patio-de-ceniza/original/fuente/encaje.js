// El tablero personal usa las mismas tiradas, reserva y estado de combate que el patio.
const weaponMat=$('player-mat');
const fittedPieces={};
const fittedGear={
  axe:{name:'Hacha de mano',short:'Hacha',caption:'d6 · Una mano',art:'hacha',sides:6,count:1,cost:1},
  axe2:{name:'Segunda hacha de mano',short:'Hacha',caption:'d6 · Una mano',art:'hacha',sides:6,count:1,cost:1},
  shield:{name:'Escudo',short:'Escudo',caption:'+1 CD',art:'escudo',set:0,col:2,sides:0,count:0},
  armor:{name:'Armadura acolchada',short:'Armadura acolchada',caption:'CD 6 · Cuerpo',art:'gambeson',kind:'body',count:0},
  glove:{name:'Guante blanco',short:'Guante blanco',caption:'Accesorio',art:'guante',kind:'acc',count:0},
  potion:{name:'Poción de curación',short:'Poción',caption:'Curación · d4',supply:'pocion-de-curacion',kind:'inv',sides:4,count:1,finish:'rust'},
  scroll:{name:'Pergamino',short:'Pergamino',caption:'Consumible',supply:'pergamino',kind:'inv',count:0},
  bandage:{name:'Vendaje',short:'Vendaje',caption:'Consumible',supply:'vendaje',kind:'inv',count:0},
  greatsword:{name:'Mandoble',short:'Mandoble',caption:'2d8 · Dos manos',art:'mandoble',set:1,col:1,sides:8,count:2,cost:2}
};
const matZones={active:$('active-mould'),spare:$('spare-mould')};
let benchGrip=null,chosenGear=null,benchMessage='',benchMessageTimer=0;
let lifePainted=-1;
const airborneAxes=new Map();
const paidOrigins=new Map();
let railSignature='';
function resetBench(){
  clearBenchGrip();chosenGear=null;airborneAxes.clear();
  clearTimeout(benchMessageTimer);benchMessage='';lifePainted=-1;
  paidOrigins.clear();railSignature='';for(const s of seatingCards.values())s.el.removeAttribute('data-seating');seatingCards.clear();
  room.bench={intent:null,target:null,recovered:false,threw:false,changed:false,bleeding:false,lastThrow:null};
  clearGearDice();
  inventoryKeys.forEach((id,i)=>{const kind=fittedGear[id].supply;inventorySlots[i].append(bagButtons[kind]);bagCounts[kind]=1;});
  resetMaterialTable();
  for(const plate of Object.values(fittedPieces))plate.getAnimations().forEach(a=>a.cancel());
}
function clearBenchIntent(){
  if(!room?.bench)return;
  if(sweepVariant)sweep.pledges.clear();
  if(room.bench.intent==='attack')room.selected.clear();
  room.bench.intent=null;room.bench.target=null;room.bench.reinforced=false;room.bench.throwPlan?.clear();chosenGear=null;
  clearTimeout(benchMessageTimer);benchMessage='';
}
function benchNote(message){
  clearTimeout(benchMessageTimer);benchMessage=message;hint(message,'');announce(message);
  const id=encounter;
  benchMessageTimer=setTimeout(()=>{if(id===encounter){benchMessage='';paintHud();}},2600);
}
function benchClickSound(hard=false){
  audioStart();tone('triangle',hard?353:253,hard?109:80,.075,hard?.072:.046);
  tone('sine',hard?890:590,hard?430:300,.067,.024,.015);
}
function benchFreeDice(){return room.dice.map((d,i)=>({d,i})).filter(({d})=>d.value&&!d.spent);}
function benchOwnTurn(){return room.turn==='hero'&&['turn','pay'].includes(room.phase)&&mode==='idle'&&!flight;}
function benchCanAttack(){return health>0&&benchFreeDice().length>0&&handWeapons().some(weaponInReach);}
function benchCounterInReach(){return room.pending.defender==='foe'?baseDistance()<=1:handWeapons().some(()=>baseDistance()<=1);}
function benchImpact(a){
  if(a.canBleed&&a.blocks>0)room.bench.bleeding=true;
  if(a.weapons){room.bench.lastAttack={armas:[...a.weapons],pagados:[...a.paid],base:a.base,dados:[...a.rolls],defensa:a.defense,presion:calcPressure(a),dano:a.blocks,arrojadas:[...(a.thrownWeapons||[])]};}
  if(!a.thrown)return;
  for(const id of a.thrownWeapons){airborneAxes.delete(id);room.bench.thrownAxes[id]=copy(a.targetCell);landThrownAxe(id);}
  room.bench.throwing=[];room.bench.threw=true;clearStockSpace();paintBench();
  room.bench.lastThrow={casilla:copy(a.targetCell),distancia:a.throwDistance,base:a.base,dados:[...a.rolls],presion:calcPressure(a),defensa:a.defense,dano:a.blocks};
}
function floorAxeCentre(id){
  const c=room.bench.thrownAxes[id]||room.pending?.targetCell||foeCell;
  const middle=project(c.x,c.y),s=view.tile;
  const atRight=middle.x+s*.56>view.left+view.cols*s;
  const side=id==='axe2'?-1:1;
  return {x:middle.x+(atRight?-.29:.29)*s*side,y:middle.y+s*view.q*.32};
}
function flyAxeBoard(id,u){
  let flight=airborneAxes.get(id);
  if(!flight){
    const held=mountedCardGeometry(id);if(!held)return;
    flight={pose:snapshotPose(held.piece),piece:flatCard(id)};
    airborneAxes.set(id,flight);room.bench.throwing.push(id);
    fittedPieces[id].dataset.inFlight='true';
  }
  const {piece,pose}=flight,dest=floorAxeCentre(id),p=ground(dest.x,dest.y);
  const t=u*u*(3-2*u),arc=reduced.matches?0:Math.sin(u*Math.PI);
  piece.dim=pose.dim;
  piece.body.position.set(mix(pose.pos.x,p.x,t),mix(pose.pos.y,p.y,t),mix(pose.pos.z,.13,t)+arc*.96);
  const turn=view.portrait?-Math.PI/2:0,angle=id==='axe'?.22:-.20;
  piece.body.quaternion.setFromEuler(arc*.32,arc*.16,turn+(reduced.matches?angle:angle+(id==='axe'?1:-1)*Math.PI*2)*t);
}
function stepThrownHit(dt){
  const a=attack;a.t+=dt;
  if(!a.hit){
    const u=clamp(a.t/.40,0,1);
    for(const id of room.pending.thrownWeapons)flyAxeBoard(id,u);
    if(u===1)impact();
  }else{
    springAxis(a.other,'x',a.end.x,135,14,dt);springAxis(a.other,'y',a.end.y,135,14,dt);fall(a.other,dt,.17);
    if(a.t>=.66){mode='idle';attack=null;mirrorPose();afterBlow();}
  }
}
function canReachAxe(id){
  const p=room.bench.thrownAxes[id];if(!p)return false;
  const s=footprint('hero')-1,h=hero.home;
  return Math.max(0,h.x-p.x,p.x-h.x-s,h.y-p.y,p.y-h.y-s)<=1;
}
function recoverAxe(ids){
  const rects=gearRects();
  for(const id of ids){removeTablePiece(id);room.bench.gear[id]=room.bench.axeHomes[id];delete room.bench.thrownAxes[id];}
  room.bench.recovered=true;clearBenchIntent();room.selected.clear();if(room.phase==='pay')room.phase='turn';
  paintHud();animateGear(rects);tableLayoutChanged();woodSound('seat',.62);benchNote(ids.length===1?'El hacha vuelve a su mano de origen.':'Las hachas vuelven a sus manos.');
}
function recoverableAxes(){return Object.keys(room.bench.thrownAxes).filter(id=>canReachAxe(id)&&slotFits(id,room.bench.axeHomes[id]));}
function requestRecovery(id){
  if(!room.bench.thrownAxes[id])return;
  if(!slotFits(id,room.bench.axeHomes[id])){benchNote('La mano original del hacha está ocupada.');return;}
  if(!canReachAxe(id)){benchNote('Acerca a Bran a la casilla del hacha o a una adyacente.');return;}
  if(room.phase==='over'&&health===0){recoverAxe([id]);return;}
  if(!benchOwnTurn()){benchNote('Podrás recoger el hacha en tu turno.');return;}
  if(!duel()&&!room.bench.recovered){recoverAxe([id]);return;}
  room.bench.recoveryId=id;startBenchIntent('recover');
}
function requestSwitch(){
  if(partidaDirigida){piezasDirigidas.cambiarConjunto();return;}
  if(!currentSetChangeAllowed()){benchNote('Puedes sacar el otro conjunto en tu turno.');return;}
  if(room.phase==='round'){switchBenchKit();return;}
  startBenchIntent('swap');
}
function switchBenchKit(index){
  const rects=gearRects(),turn=room.phase==='turn';
  clearBenchIntent();
  equipSet(1-room.loadout,index);
  if(turn)room.bench.changed=true;
  paintHud();animateGear(rects);tableLayoutChanged();woodSound('seat',.83,0,1.5);
  if(turn)benchNote(activeSet().name+' en las manos · CD '+heroCD()+' · '+freeDiceLine());
}
function startBenchIntent(kind,target){
  if(!benchOwnTurn())return;
  if(!benchFreeDice().length){benchNote('Ya has gastado tus dados de acción.');return;}
  if(kind==='heal'&&(room.heroHP>=heroMax||!bagCounts['pocion-de-curacion'])){
    benchNote(room.heroHP>=heroMax?'Bran tiene toda su Vida.':'La poción ya se ha usado.');return;
  }
  clearBenchIntent();room.selected.clear();room.furyPins.clear();
  chosenGear=null;benchMessage='';room.phase='turn';
  room.bench.intent=kind;room.bench.target=copy(target||foeCell);room.result='';
  paintHud();benchClickSound();
}
function payBenchDie(i,gesture){
  const intent=room.bench.intent,d=room.dice[i];
  if(!intent||!benchOwnTurn()||!d||d.spent||!d.value)return false;
  if(intent==='swap'){switchBenchKit(i);return true;}
  if(intent==='recover'||intent==='heal'){
    if(intent==='recover'&&!recoverableAxes().includes(room.bench.recoveryId)||intent==='heal'&&(!bagCounts['pocion-de-curacion']||room.heroHP>=heroMax)){
      clearBenchIntent();paintHud();return false;
    }
    d.spent=true;room.reserved.delete(i);room.selected.delete(i);
    if(intent==='recover')recoverAxe(recoverableAxes());else{clearBenchIntent();phase('itemDie');}
    return true;
  }
  return false;
}
function drinkPotion(gesture){
  clearBenchIntent();bagCounts['pocion-de-curacion']=Math.max(0,bagCounts['pocion-de-curacion']-1);if(!bagCounts['pocion-de-curacion'])bagButtons['pocion-de-curacion'].remove();
  setBagOpen(false);tableLayoutChanged();
  rollingSocket=socketKey('potion',0);
  rollOnTable('Poción de curación · d4','Recupera Vida hasta el máximo de Bran.',[{sides:4,finish:'rust'}],gesture,(values,dice)=>{
    rollingSocket=null;keepGearResult(socketKey('potion',0),dice[0]);
    const restored=Math.min(values[0],heroMax-room.heroHP);room.heroHP+=restored;phase('turn');benchNote('Bran recupera '+restored+' de Vida.');
  });
}
function atBenchJoint(client){
  return rectHits($('coupling'),client,Math.max(6,(44-$('coupling').offsetWidth)/2));
}
function paintDieRail(){
  const rollingRound=['round','roundEnd'].includes(room.phase)||room.phase==='rolling'&&!room.dice.some(d=>d.value);
  const entries=rollingRound&&!partidaDirigida?[]:room.dice.map((d,i)=>({d,i})).filter(({d,i})=>d.spent
    &&(!sweepVariant||!sweepResultsOnMap().some(r=>r.die===looseDice[i]))
    &&(!partidaDirigida||!repartoMesa.contiene(direccion.estado,looseDice[i]?.directedId)));
  if(partidaDirigida)for(const r of direccion.estado?.rolls||[]){
    if(Number.isFinite(r.trayX))entries.push({i:null,id:r.id,d:{s:r.sides,value:r.value,trayX:r.trayX,trayY:r.trayY,
      finish:piezasDirigidas.dado('mesa:'+r.id)?.finish}});
  }
  if(masterPrototype){spentTray.sync(entries);return;}
  const canPick=partidaDirigida&&piezasDirigidas.controlaMano();
  const signature=canPick+'|'+entries.map(({i,d,id})=>(id??i)+'-'+d.value).join('|');
  if(signature===railSignature&&$('rail-dice').childElementCount===entries.length)return;
  railSignature=signature;
  const existing=new Map([...$('rail-dice').children].map(n=>[n.dataset.dieKey,n]));
  for(const {i,d,id} of entries){
    const key=id?'mesa:'+id:'stock'+i;
    let b=existing.get(key);
    if(!b){
      b=document.createElement('button');b.type='button';b.dataset.dieKey=key;if(i!=null)b.dataset.index=i;
      const im=new Image();im.alt='';im.draggable=false;im.onload=()=>{visualDirty=true;};
      b.append(im);$('rail-dice').append(b);

    }
    b.dataset.state='gastado';b.disabled=!canPick;b.setAttribute('aria-label','d'+d.s+' ('+d.value+') gastado');
    b.title=b.getAttribute('aria-label');b.firstChild.src=diePicture(d.s,d.finish||stockFinish(i),d.value,true);
    const from=paidOrigins.get(i);paidOrigins.delete(i);
    if(from&&!reduced.matches){
      const end=b.getBoundingClientRect(),scale=(view.deskScale||1)*tableMagnification();b.animate([
        {transform:'translate('+(from.x-end.x-end.width/2)/scale+'px,'+(from.y-end.y-end.height/2)/scale+'px) scale(1.45)'},
        {transform:'translate(0,0) scale(1)'}],{duration:280,easing:'cubic-bezier(.22,.71,.37,1)'});
    }
    existing.delete(key);
  }
  for(const el of existing.values())el.remove();
  $('rail-name').textContent='Gastados';
}
function measureBench(w,h,scale){
  if(scale>1){
    weaponMat.style.setProperty('--frame-cut-height',clamp(h/scale*.167+75,167,275)+'px');
  }else weaponMat.style.removeProperty('--frame-cut-height');
  const width=weaponMat.offsetWidth,height=weaponMat.offsetHeight;
  const compact=w<=840||h<=535;
  const onSide=w>=621&&h<=535;
  // La escala es común a terreno y ajuar. Reservar el relieve que proyectan
  // las piezas evita que un patio más amplio haga crecer las armas sobre la vida.
  const profile=d=>d[1]*.83+d[2]*Math.sqrt(1-.83*.83);
  const relief=profile(slabSizes.axe)+profile(slabSizes.vida)+(compact?.56:0);
  const pitch=Math.max(1,(height-(compact?65:66))/relief)*scale;
  return {right:onSide?width+17:0,bottom:onSide?0:(height+20)*scale,pitch};
}
function layoutBench(w,h){
  fitClassHeadings();
  const scene=$('scene').style;
  scene.setProperty('--arena-width',w+'px');scene.setProperty('--arena-right',(view.w-w)+'px');
  scene.setProperty('--arena-middle',(w/2)+'px');
  const s=tableRect(matZones.spare.getBoundingClientRect()),a=tableRect(matZones.active.getBoundingClientRect());
  weaponMat.style.setProperty('--stage-x',((a.x+a.width/2-s.x-s.width/2)*.29)+'px');
  weaponMat.style.setProperty('--stage-y',((a.y+a.height/2-s.y-s.height/2)*.29-4)+'px');
  const tray=trayLayout();
  scene.setProperty('--gear-margin',clamp(Math.min(view.left,(w-tray.w)/2-64),6,w*.2)+'px');
  tableLayoutChanged();
  refreshLifeStones(false);for(const [id,el] of Object.entries(fittedPieces))paintGearSockets(el,id);
}
function fitClassHeadings(){
  const legend=matZones.active.previousElementSibling;
  const first=legend.firstElementChild,cd=$('mat-cd');
  const style=getComputedStyle(first),gap=parseFloat(getComputedStyle(legend).columnGap)||0;
  ctx.save();ctx.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
  const needed=ctx.measureText(first.dataset.full).width+ctx.measureText(cd.textContent).width+2*gap+4;
  const tray=$('tray-engraving');
  // El marco mantiene este ancho aunque cambie la leyenda durante la ronda.
  const textWidth=tray.parentElement.clientWidth-4;
  tray.toggleAttribute('data-short',ctx.measureText('Reserva de defensa').width>textWidth);
  tray.toggleAttribute('data-short-action',ctx.measureText('Dados de acción').width>textWidth);
  tray.toggleAttribute('data-close-values',ctx.measureText('Defensa · 8 + 8 + 8').width>textWidth);
  ctx.restore();
  const short=needed>legend.clientWidth;
  for(const mould of Object.values(matZones)){
    const label=mould.previousElementSibling.firstElementChild;
    label.textContent=short?label.dataset.short:label.dataset.full;
  }
  if(room?.bench)updateActionHeading();
}
function gearRects(){return Object.fromEntries(Object.entries(fittedPieces).map(([key,v])=>[key,v.getBoundingClientRect()]));}
function animateGear(old){
  if(reduced.matches)return;
  for(const [id,el] of Object.entries(fittedPieces)){
    const was=old[id],now=el.getBoundingClientRect();
    if(!was?.width||!now.width)continue;
    const dx=was.x+was.width/2-now.x-now.width/2,dy=was.y+was.height/2-now.y-now.height/2;
    if(Math.hypot(dx,dy)<2)continue;
    const end=mountedCardGeometry(id),start=mountedCardGeometry(id,was);
    if(end&&start)seatCardModel(id,snapshotPose(start.piece));
  }
}
function refreshLifeStones(sound){
  reconcileStones(sound);
}
function freeDiceLine(){
  const free=benchFreeDice().filter(({i})=>!room.selected.has(i));
  return free.length===1?'d'+free[0].d.s+' libre ('+free[0].d.value+')':free.length+' dados libres';
}
function updateActionHeading(){
  const tray=$('tray-engraving');
  const reserved=[...room.reserved].filter(i=>room.dice[i]&&!room.dice[i].spent);
  if(partidaDirigida){
    const resting=reserved.filter(i=>heldDie?.kind!=='stock'||heldDie.index!==i);
    const total=resting.reduce((sum,i)=>sum+room.dice[i].value,0);
    tray.textContent='Defensa '+total+' · '+resting.length+(resting.length===1?' dado':' dados');
    return;
  }
  if(['round','roundEnd'].includes(room.phase))tray.textContent=tray.hasAttribute('data-short-action')?'Dados':'Dados de acción';
  else if(reserved.length){
    const glue=tray.hasAttribute('data-close-values')?'+':' + ';
    tray.textContent='Defensa · '+reserved.map(i=>room.dice[i].value).join(glue);
  }
  else tray.textContent=tray.hasAttribute('data-short')?'Reserva':'Reserva de defensa';
}
function paintBench(){
  if(!room?.bench)return;
  const state=room.bench,intent=state.intent,canAct=benchOwnTurn(),phaseName=room.phase;
  invalidateClassFace();weaponMat.dataset.intent=intent||'';
  $('mat-cd').textContent='CD '+heroCD();
  const joint=$('coupling');const payable=['swap','recover','heal'].includes(intent);joint.parentElement.classList.toggle('await',payable);
  if(!heldDie)joint.parentElement.classList.remove('bench-hover');
  joint.querySelector('span').textContent=payable?'1':'';
  joint.disabled=!payable;joint.setAttribute('aria-label',intent?'Pagar el '+(intent==='swap'?'cambio de conjunto':intent==='recover'?'regreso del hacha':intent==='heal'?'uso de poción':'ataque')+' con un dado de acción':'Juntura de los conjuntos');
  $('mat-stance').disabled=!['round','turn','pay'].includes(phaseName)||room.exposedRound===room.round;
  $('mat-stance').setAttribute('aria-pressed',String(room.exposeReady));$('mat-stance').textContent=room.exposeReady?'Expuesto':'Exponerse';
  paintFittedCards(canAct,phaseName);
  paintDieRail();
  if(lifePainted!==room.heroHP)refreshLifeStones(true);
  [...$('anger-marks').children].forEach((b,i)=>{
    b.classList.toggle('charged',i<room.fury);b.setAttribute('aria-pressed',String(room.furyPins.has(i)));
    b.disabled=i>=room.fury||!canStakeFury();b.title=(room.furyPins.has(i)?'Retirar':'Preparar')+' Furia · '+room.fury+'/3';
  });
  const fresh=['round','roundEnd'].includes(phaseName);
  updateActionHeading();
  if(partidaDirigida){piezasDirigidas.indicarMesa();return;}
  if(benchMessage&&!flight){hint(benchMessage,'');return;}
  if(sweepVariant&&sweepHint())return;
  if(fresh&&guard?.resolved){
    hint(guard.net+' de presión contra CD '+guard.cd+' · '+guard.damage+' de daño. Echa los dados de la siguiente ronda.','');return;
  }
  if(fresh){hint('Coge los dados de Bran y lánzalos al patio.','Desde la ficha, arrastra cualquiera de los tres hasta las losas.');return;}
  if(phaseName==='heroGuard'){guardHint();return;}
  if(phaseName==='weaponDice'){hint('Falta el '+nextWeaponDieText()+'. Cógelo y lánzalo.','La defensa se resuelve al terminar el perfil.');return;}
  if(phaseName==='itemDie'){hint('Lanza el d4 de la poción para curar a Bran.','');return;}
  if(phaseName!=='turn'&&phaseName!=='pay')return;
  if(intent==='swap'){hint('Deja un dado de acción en la juntura para cambiar de conjunto.','Cualquier dado libre sirve.');return;}
  if(intent==='heal'){hint('Deja un dado de acción en la juntura para usar la poción.','');return;}
  if(intent==='recover'){hint('Deja un dado de acción en la juntura para recuperar las hachas a tu alcance.','');return;}
  if(intent==='attack'){hint(pledgeHint(),state.throwPlan?.size?'El hacha arrojada quedará en la casilla del objetivo.':'El arma sigue en la mano. Para arrojar un hacha, deja su tablilla sobre el goblin.');return;}
  if(chosenMaterial||chosenGear){hint('Toca un encaje compatible o una losa del patio.','');return;}
  if(mode==='idle'&&!room.selected.size)hint(handWeapons().length?'Para golpear, deja un dado de acción sobre el goblin.':'Equipa un arma en las manos para atacar.','Después lanza el dado de tu arma.');
}
function drawBenchAim(){
  if(partidaDirigida)return;
  if(sweepVariant||!health||!room?.bench)return;
  const over=heldDie?.kind==='stock'&&room.phase==='turn'&&targetForDie(heldDie.latest);
  if(!over&&room.bench.intent!=='attack')return;
  const p=project(foe.x,foe.y,.065),r=view.tile*radius*coinScale('foe')*1.13;
  ctx.save();ctx.strokeStyle=over&&!eligibleWeapons().length?'#cf8271':over?'#ffe4a5':'#dbb789';
  ctx.lineWidth=over?2.4:1.45;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*view.q,0,0,tau);ctx.stroke();ctx.restore();
}

function showBench(){toggleMatDrawer(!drawerAim);}
function benchSummary(){
  return {...materialSummary(),mesaCompartida:sharedTableSummary(),activo:activeSet().name.toLowerCase(),ataque:gearAttackSummary(),hacha:room.bench.thrownAxes.axe||(room.bench.gear.axe==='table'?'mesa':'encajada'),intent:room.bench.intent,
    ultimoLanzamiento:room.bench.lastThrow,sangrado:room.bench.bleeding,disponibles:benchFreeDice().filter(({i})=>!room.selected.has(i)).map(v=>({i:v.i,caras:v.d.s,valor:v.d.value})),
    pociones:bagCounts['pocion-de-curacion'],dadosDeArma:activeSet().profile,perdidas:heroMax-room.heroHP};
}

// El calibre se expresa en el espacio del tablero. La escala del escritorio ya la
// aplica el marco a sus hijos, por lo que sólo se tiene en cuenta una vez.
function syncBenchDimensions(){
  const unit=view.tile/(view.deskScale||1);
  const style=weaponMat.style;
  style.setProperty('--action-pool-w',Math.max(86,unit*(masterPrototype?2.14:1.65))+'px');
  style.setProperty('--action-pool-h',Math.max(29,unit*.56)+'px');
  if(masterPrototype){
    style.setProperty('--life-thickness',slabSizes.vida[2]*unit*view.lift+'px');
    style.setProperty('--cup-depth',lostLifeDepth*unit*view.lift+'px');
  }
  const projected={};
  for(const [key,[width,depth,height]] of Object.entries(slabSizes)){
    const w=width*unit,h=(depth*view.q+(masterPrototype&&key==='vida'?0:height*view.lift))*unit;
    style.setProperty('--slab-'+key+'-w',w+'px');
    style.setProperty('--slab-'+key+'-h',h+'px');
    projected[key]={w,h};
  }
  const piece=projected.armor;
  const heading=$('drawer-armor'),type=getComputedStyle(heading);
  ctx.save();ctx.font=type.fontWeight+' '+type.fontSize+' '+type.fontFamily;
  const legendWidth=Math.ceil(ctx.measureText(heading.textContent).width);
  ctx.restore();
  // Armadura necesita más sitio para su rótulo cuando las tablillas son pequeñas.
  // Este hombro pertenece solo a su columna, no se repite entre todos los huecos.
  const slot=piece.w+4,gap=6,legendExtra=Math.max(0,legendWidth-slot);
  const widthFor=count=>Math.ceil(count*slot+(count-1)*gap+legendExtra+20);
  const labelHeight=parseFloat(type.lineHeight)+parseFloat(type.marginBottom);
  const height=2*(piece.h+4+labelHeight)+23;
  style.setProperty('--drawer-slot-gap',gap+'px');
  style.setProperty('--drawer-legend-extra',legendExtra+'px');
  style.setProperty('--drawer-body-width',widthFor(3)+'px');
  style.setProperty('--drawer-row-width',widthFor(6)+'px');
  style.setProperty('--drawer-row-height',Math.ceil(piece.h+4+labelHeight+18)+'px');
  style.setProperty('--drawer-body-height',Math.ceil(height)+'px');
}

const directionLink=document.getElementById('dirigir');
if(directionLink&&/^https?:$/.test(location.protocol)){
  const director=new URL('/Master.html',location.href);director.port='4182';
  directionLink.href=director.href;directionLink.hidden=false;
}
