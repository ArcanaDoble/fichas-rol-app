const stockFinish=i=>room?.dice?.[i]?.finish||(i===0?'jade':playerView&&i===2?'rust':'ivory');
const handSprite=$('hand-sprite');
function clearHand(){
  const reservedGrip=partidaDirigida&&heldDie?.kind==='stock'&&room.reserved.has(heldDie.index);
  if(fitTable&&heldDie?.kind==='gear')releaseGearGrip(heldDie);
  const models=heldDie?.gathering||heldDie?.strikeModels;
  if(models)releaseGripProxies(models);
  heldDie?.releasePocket?.();heldDie=null;
  if(handSprite)handSprite.hidden=true;
  canvas.classList.remove('holding-die');
  document.body.classList.remove('holding-stock');
  delete document.body.dataset.held;
  if(reservedGrip){updateActionHeading();invalidateClassFace();}
  if(playerView&&room){reserveGrip(null,null);}
  visualDirty=true;
}
function tableGesture(origin){
  const p=origin?project(origin.x,origin.y):project(2.25,1.15);
  return {point:p,vx:view.tile*.65,vy:-view.tile*2.3};
}
function rollOnTable(title,detail,specs,gesture,done,hold){
  room.rollTitle=title;room.rollDetail=detail;phase('rolling');
  fling(specs,gesture||tableGesture(),done,hold);
}
function castWeapon(gesture,role,done){
  const a=room.pending,heroic=role==='hero',sides=heroic?(fitTable?activeSet().sides:8):4;
  const critical=heroic?((!fitTable||activeSet().art!=='hacha')&&!duel()||a.fury>0):duel(),name=heroic&&playerView?activeSet().weapon:heroic?'Espada':'Daga';
  function cast(g,count,first){
    const specs=Array.from({length:count},(_,i)=>first?
      {sides,finish:heroic&&!(playerView&&i>=activeSet().profile)?'steel':'rust'}:criticalDie(sides));
    if(first&&a.exposed)specs.push({sides:6,finish:'ivory'});
    if(fitTable&&!heroic)specs.forEach((spec,i)=>Object.assign(spec,enemyRollSource(i>=count?'Exposición':first?'Daga':'Crítico')));
    const extra=!first;
    rollOnTable(extra?'Crítico · '+(count>1?count:'')+'d'+sides:name+' · '+(count>1?count:'')+'d'+sides+(first&&a.exposed?' + d6':''),extra?'Se conserva el '+sides+' y se suma esta tirada.':heroic?'El dado de acero se suma a los dados que has comprometido.':'La daga del goblin suma 3 de Base.',
      specs,g,(values,dice)=>{
        a.rolls.push(...values);
        if(fitTable&&!heroic)keepEnemyRoll(dice);
        const maxima=values.slice(0,count).filter(v=>v===sides).length;
        if(heroic&&maxima)a.weaponMaximum=true;
        if(maxima&&critical)cast(tableGesture(),maxima,false);
        else{
          if(fitTable&&heroic&&dice.includes(lastCastDie))lastCastDie=null;
          done();
        }
      },0);
  }
  cast(gesture,heroic&&playerView?activeSet().profile+a.fury:1,true);
}
function handItem(key,sides,finish,value,label,enabled,selected=false,spent=false){
  const b=document.createElement('button');b.type='button';b.className='table-die'+(spent?' spent':'');
  b.dataset.item=key;b.setAttribute('aria-label',label);b.title=label;b.disabled=!enabled;
  if(key.startsWith('stock'))b.setAttribute('aria-pressed',selected);
  if(playerView){
    if(key==='sword'||key==='guard'||(partidaDirigida?getAction(key)==='fresh':['round','roundEnd'].includes(room.phase))){
      const count=key==='sword'?activeSet().profile+room.furyStake:1;
      for(let n=0;n<count;n++){
        const c=document.createElement('canvas');c.className='piece-model';c.dataset.sides=sides;c.dataset.finish=key==='sword'&&n>=activeSet().profile?'rust':finish;c.setAttribute('aria-hidden','true');
        if(count>1){c.style.setProperty('--fan',(n-(count-1)/2)+'');c.classList.add('weapon-fan');}
        b.append(c);
      }
    }
    return b;
  }
  const img=document.createElement('img');img.draggable=false;img.alt='';img.src=diePicture(sides,finish,value);
  const caption=document.createElement('span');caption.textContent=key==='sword'?'Espada':key==='guard'?'Daga':'d'+sides;
  b.append(img,caption);return b;
}
function paintHand(){
  const rack=$('dice'),tools=$('implements'),p=room.phase,a=room.pending;
  const focus=document.activeElement?.dataset.item;
  rack.replaceChildren();tools.replaceChildren();
  $('scene').classList.toggle('casting',p==='rolling');
  const fresh=p==='round'||p==='roundEnd',adjust=p==='goblinGuard'&&room.tech>0;
  $('dice-label').textContent=fresh?(partidaDirigida?'Dados de acción':'Puñado de ronda'):p==='heroGuard'?'Defensa de __HERO__':'Reserva de __HERO__';
  room.dice.forEach((d,i)=>{
    if(fresh&&d.bankKey&&d.spent)return;
    const paid=!!a?.paid?.includes(i),canUse=fresh||((['turn','pay','heroGuard'].includes(p)||adjust)&&!d.spent);
    if(playerView&&!fresh&&(!canUse||d.spent))return;
    const unrolled=partidaDirigida?!d.value:fresh&&!d.bankKey;
    const b=handItem('stock'+i,d.s,stockFinish(i),unrolled?0:d.value,
      unrolled?(partidaDirigida?'Lanzar d'+d.s:'Echar la reserva de ronda'):('Dado '+(i+1)+' · d'+d.s+' · '+d.value+(d.spent?' gastado':'')),(canUse||(paid&&adjust&&room.swapHand!=null))&&mode!=='drag',room.selected.has(i)||room.swapHand===i,!fresh&&d.spent);
    if(!playerView&&!fresh&&looseDice[i]&&!d.spent&&!room.selected.has(i)){
      b.classList.add('on-felt');
      const value=document.createElement('b');value.className='ledger-value';value.textContent=d.value;b.append(value);
    }
    if(fresh===false&&p==='rolling'&&!d.value)b.classList.add('empty-seat');
    if(room.selected.has(i))b.style.order=1;
    if(paid&&adjust){b.dataset.paid=String(i);b.classList.add('committed');b.style.order=1;}
    if(fitTable&&(unrolled||room.reserved.has(i))){
      b.classList.add('in-cradle');
      b.style.setProperty('--seat',unrolled?i:socketForDie[i]);
      const pose=partidaDirigida&&reserveCloth.pose(i);
      if(pose){
        const die=reserveCloth.model(i),t=trayLayout(),p=project(pose.x,pose.y,pose.z);
        Object.assign(b.style,{left:(50+100*(p.x-t.x)/t.w)+'%',top:(50+100*(p.y-t.y)/t.h)+'%',
          width:(200*die.size*view.tile/t.w)+'%',height:(200*die.size*view.tile/t.h)+'%',transform:'translate(-50%,-50%)'});
      }
      if(!fresh)b.title=b.getAttribute('aria-label')+' · Reservado para defensa';
    }
    rack.append(b);
  });
  if(p==='pay'||(p==='turn'&&room.selected.size&&canAttack())){
    tools.append(handItem('sword',fitTable?activeSet().sides:8,'steel',0,'Lanzar el perfil de '+(playerView?activeSet().weapon:'Espada'),canPayWeapon()&&mode!=='drag'));
  }else if(p==='goblinGuard'&&room.foeAction){
    tools.append(handItem('guard',4,'rust',0,'Lanzar el d4 de defensa del goblin',true));
  }
  $('hand-note').textContent=p==='goblinGuard'&&room.tech&&room.dice.some(d=>!d.spent)?
    (room.swapHand!=null?'Ajuste · toca el dado comprometido que quieres devolver.':'Ajuste · pon un dado libre sobre uno gastado en este ataque.'):'';
  if(playerView){
    rack.classList.toggle('deployed',!fresh);
    drawRackDice();
  }
  if(focus){const b=document.querySelector('[data-item="'+focus+'"]');if(b&&!b.disabled)b.focus({preventScroll:true});}
}
function tablePoint(client){const p=rawBoardPoint(client.x,client.y);return camaraMapa?camaraMapa.table(p):p;}
function tableSwipe(samples,time){
  const v=dieSwipe(samples,time);
  if(!partidaDirigida||camaraMapa.scale===1)return v;
  const k=camaraMapa.scale;
  return {vx:v.vx/k,vy:v.vy/k};
}
function getAction(key){
  if(sweepVariant&&key.startsWith('golpe'))return 'strike';
  if(key==='result'||key.startsWith('rival')||key.startsWith('mesa:'))return 'result';
  if(key==='sword'||key==='guard')return key;
  if(partidaDirigida)return room.dice[Number(key.slice(5))]?.value?'stock':'fresh';
  return ['round','roundEnd'].includes(room.phase)?'round':'stock';
}
function pick(key,start,id,fromBoard=false,t=performance.now(),pocket=null){
  const item=document.querySelector('[data-item="'+key+'"]'),kind=getAction(key);
  if(partidaDirigida&&(kind==='fresh'||kind==='stock')&&(!piezasDirigidas.controlaMano()||kind==='stock'&&!looseDice[Number(key.slice(5))]))return;
  if(flight&&kind!=='strike'||heldDie?.id!=null||(!fromBoard&&(!item||item.disabled)))return;
  clearHand();
  heldDie={key,kind,index:kind==='result'?-1:Number(key.slice(5)),id,start,latest:start,pocket,moved:false,samples:[{...start,t}]};
  if(kind==='strike')sweep.attack.impactAt=null;
  if(partidaDirigida&&(kind==='stock'||kind==='fresh'))movimientoReserva.cancel();
  inputModels(heldDie,fromBoard,item);
  if(kind==='fresh')reserveCloth.remove(heldDie.index);
  if(kind==='strike')beginSweepGrip(heldDie);
  if(playerView&&kind==='stock')stopReserveMotion(heldDie.index);
  if(partidaDirigida&&kind==='stock'&&room.reserved.has(heldDie.index)){updateActionHeading();invalidateClassFace();}
  document.body.dataset.held=kind==='round'?'round':key;
  document.body.classList.toggle('holding-stock',kind==='stock'&&room.phase==='turn');
  canvas.classList.add('holding-die');handSprite.hidden=false;visualDirty=true;audioStart();
  if(playerView&&kind==='stock'){
    reservePulse=0;reserveGrip(heldDie,start);
    if(reserveAllowed(heldDie)&&fromBoard)soundOfDie('rub',.16,heldDie.source.body,null,roomDiePan(heldDie.models[0]),undefined,'stone');
  }
  if(!partidaDirigida)paintInHand();
  if(fitTable&&heldDie.source?.owner)describeEnemyDie(heldDie.source);
  else if(heldDie.source?.finish==='critical'){
    messageHeld(heldDie,start);announce('Crítico · '+heldDie.source.value);
  }
}
function showHeld(p){
  if(heldDie){heldDie.latest=p;if(playerView)reserveGrip(heldDie,p);visualDirty=true;}
}
function clearSelectionResult(){room.result='';room.resultDetail='';}
function toggleStock(i){
  if(room.dice[i].spent)return;
  if(sweepVariant&&room.bench.intent==='attack'){
    if(room.selected.has(i)){withdrawPledge(i);paintHud();}
    else benchNote('Lleva el dado hasta la peana que quieres marcar.');
    return;
  }
  if(room.selected.has(i))room.selected.delete(i);else room.selected.add(i);
  if(fitTable&&room.bench.intent==='attack'&&!room.selected.size)clearBenchIntent();
  clearStockSpace();clearSelectionResult();paintHud();
}
function stageAttackDie(i,h){
  const die=looseDice[i];
  if(!die||!h)return;
  const enemy=atRest('foe'),own=atRest('hero');
  const dir=Math.atan2(enemy.y-own.y,enemy.x-own.x)+[0,-.82,.82][i];
  room.reserved.delete(i);
  const rim=fitTable?radius*coinScale('foe')+die.size+.035:.84;
  setDown(h,{x:enemy.x+Math.cos(dir)*rim,y:enemy.y+Math.sin(dir)*rim});
}
function tapStock(i,h=null){
  if(partidaDirigida){piezasDirigidas.indicarDado(i);return;}
  if(fitTable&&room.phase==='heroGuard'){offerGuardDie(i,h);return;}
  if(room.phase!=='goblinGuard'){
    if(playerView&&room.phase==='turn'&&room.reserved.has(i)){
      const die=looseDice[i],v=seatPose(i);
      room.reserved.delete(i);setDown({source:die,models:[shapeOf(die.sides,die.finish,die.value,v.q,v,die.size)]},v);
    }
    if(playerView&&room.phase==='pay'&&!room.selected.has(i)){
      if(!h&&looseDice[i]){
        const d=looseDice[i],v=room.reserved.has(i)?seatPose(i):diePose(d);
        h={source:d,models:[shapeOf(d.sides,d.finish,d.value,v.q,v,d.size)]};
      }
      stageAttackDie(i,h);
    }
    toggleStock(i);return;
  }
  if(room.dice[i].spent){
    if(room.swapHand!=null)swapStock(room.swapHand,i);
  }else if(room.tech){room.swapHand=room.swapHand===i?null:i;paintHud();}
}
function swapStock(i,other){
  const a=room.pending;
  if(room.phase!=='goblinGuard'||!room.tech||room.dice[i].spent||!a.paid.includes(other))return false;
  a.paid=a.paid.map(n=>n===other?i:n);
  room.dice[other].spent=false;room.dice[i].spent=true;room.tech--;room.swapHand=null;clearStockSpace();
  a.base=a.paid.reduce((sum,n)=>sum+room.dice[n].value,0);paintHud();return true;
}
function placeStock(h,p){
  const i=h.index,atHero=overCoin(p,'hero'),atFoe=health&&(overCoin(p,'foe')||footprint('foe')>1&&isEnemy(cell(ground(p.x,p.y))))&&(!atHero||distance(p,project(foe.x,foe.y))<distance(p,project(hero.x,hero.y)));
  if(h.kind==='stock'){
    if(room.dice[i].spent)return;
    if(!playerView&&room.phase==='heroGuard'&&atHero){room.selected.add(i);heroDefends();return;}
    if(['turn','pay'].includes(room.phase)){
      if(atFoe&&canAttack()){if(playerView)stageAttackDie(i,h);room.selected.add(i);declareAttack();return;}
      if(!playerView&&atHero){room.selected.add(i);clearSelectionResult();paintHud();return;}
    }
  }
  if(valid(ground(p.x,p.y))&&h.source){
    const paid=h.kind==='stock'&&room.selected.delete(i);
    const destination=playerView&&!h.moved?ground(p.x,p.y):gripTarget(h,p);
    setDown(h,destination);
    if(playerView&&paid&&room.phase==='pay'&&!room.selected.size)returnTurn();
    return;
  }
  if(h.fromBoard)setDown(h,null,true);
}
function commitHand(h,client,gesture){
  const p=tablePoint(client),over=document.elementFromPoint(client.x,client.y);
  gesture.models=h.models;
  if(partidaDirigida&&h.gathering&&h.models.length>1){
    piezasDirigidas.soltarPunado(h,client,gesture);return;
  }
  if(partidaDirigida&&h.kind==='bank'){bancoDados.soltar(h,client,gesture);return;}
  if(partidaDirigida&&piezasDirigidas.soltar(h,client,gesture))return;
  if(fitTable&&benchAcceptDie(h,client,gesture))return;
  if(playerView&&overReserve(h,client)){parkPlayerDie(h.index,h,client);return;}
  if(playerView&&h.kind==='stock'&&room.reserved.has(h.index)){
    if(over!==canvas||!valid(ground(p.x,p.y))){settleInReserve(h.index,h.models[0]);return;}
    room.reserved.delete(h.index);room.selected.delete(h.index);
  }
  if(h.kind==='stock'&&room.phase==='turn'&&over?.closest('.hero-panel')){
    room.selected.add(h.index);bankSprint();return;
  }
  if(h.kind==='stock'&&room.phase==='goblinGuard'){
    const target=over?.closest('[data-paid]');
    if(target&&swapStock(h.index,Number(target.dataset.paid)))return;
  }
  if(p.x<0||p.y<0||p.x>view.w||p.y>view.height){if(h.fromBoard)setDown(h,null,true);return;}
  if(h.kind==='round'){
    if((!playerView||valid(ground(p.x,p.y)))&&(!fitTable||!rectHits(weaponMat,client)&&!drawerPointHits(client)))castRound(gesture);
    return;
  }
  else if(h.kind==='sword')commitAttack(gesture);
  else if(h.kind==='guard')enemyDefends(true,gesture);
  else placeStock(h,p);
}
function messageHeld(h,p){
  if(partidaDirigida&&h.kind==='bank'){bancoDados.indicar(h,p);return;}
  if(partidaDirigida){piezasDirigidas.indicarAgarre(h,p);return;}
  if(fitTable&&h.source?.owner){describeEnemyDie(h.source);return;}
  if(fitTable&&benchDieMessage(h,p))return;
  if(playerView&&reserveAllowed(h)){
    if(reserveHover){hint('Suelta en la bandeja','Se conserva la cara que sacaste.');return;}
    if(room.phase==='heroGuard'){hint('Elige tu defensa','Toca los dados que quieras gastar y después a __HERO__.');return;}
  }
  if(h.kind==='result'){hint((h.source.finish==='critical'?'Crítico':'Dado de '+(h.source.sides===4?'la daga':'la espada'))+' · '+h.source.value,'Suelta en una losa para dejarlo ahí.');return;}
  if(h.kind!=='stock')return;
  const pt=tablePoint(p),tile=cell(ground(pt.x,pt.y));
  if(room.phase==='heroGuard')hint('Proteger a __HERO__','Suelta sobre __HERO__ para defender. En una losa libre se conserva el dado.');
  if(room.phase==='turn'&&document.elementFromPoint(p.x,p.y)?.closest('.hero-panel')){hint('Sprint','Suelta para sumar el valor de los dados a los pasos de __HERO__.');return;}
  if(room.phase!=='turn'||!valid(tile))return;
  if(overCoin(pt,'foe')&&canAttack())hint('Preparar espada','Suelta el dado para comprometer su valor en el ataque.');
  else if(overCoin(pt,'hero')&&!playerView)hint('Apartar dado','Se conserva el valor visible.');
  else hint('Colocar dado','Puedes dejarlo en la losa, llevarlo al goblin o ponerlo sobre los pasos de __HERO__ para hacer Sprint.');
}
const handBar=$('hand');
function beginHandPick(e){
  const b=e.target.closest('[data-item]');if(!b||b.disabled||!e.isPrimary||e.button!==0||heldDie?.id!=null)return;
  const cradle=fitTable&&b.classList.contains('in-cradle');
  if(partidaDirigida&&cradle&&reserveCloth.dieAt(tablePoint({x:e.clientX,y:e.clientY}))!==Number(b.dataset.item.slice(5)))return;
  const seated=cradle&&getAction(b.dataset.item)==='stock';
  e.preventDefault();pick(b.dataset.item,{x:e.clientX,y:e.clientY},e.pointerId,seated,e.timeStamp);
  if(heldDie)handBar.setPointerCapture(e.pointerId);
}
handBar.addEventListener('pointerdown',beginHandPick);
handBar.addEventListener('pointermove',e=>{
  const h=heldDie;if(!h||h.id!==e.pointerId)return;
  const p={x:e.clientX,y:e.clientY};
  h.moved||=distance(p,h.start)>6;h.latest=p;
  recordDiePoint(h.samples,p,e.timeStamp);showHeld(p);
  if(h.moved)messageHeld(h,p);
});
handBar.addEventListener('pointerup',e=>{
  const h=heldDie;if(!h||h.id!==e.pointerId)return;
  const client={x:e.clientX,y:e.clientY},p=tablePoint(client);h.id=null;
  if(!h.releasing&&!h.moved&&distance(h.start,client)<7){
    if(partidaDirigida&&h.fromBoard&&bancoDados.prepareHandful(h,e.pointerType==='touch'))return;
    if(playerView&&h.kind==='stock'&&['heroGuard','pay'].includes(room.phase)&&!(fitTable&&(room.bench.intent||room.phase==='heroGuard'))){
      clearHand();tapStock(h.index,h);return;
    }
    if(h.fromBoard){
      h.start={...client};
      if(partidaDirigida&&h.kind==='bank'){bancoDados.indicar(h,client);return;}
      if(fitTable&&h.source?.owner){describeEnemyDie(h.source);return;}
      if(h.kind==='strike'){benchDieMessage(h,client);return;}
      if(h.source?.finish==='critical'){messageHeld(h,client);return;}
      if(fitTable&&room.phase==='heroGuard'&&h.kind==='stock'){hint('Lleva el dado hasta Bran para parar el golpe.','');return;}
      hint('Dado en la mano',playerView&&h.kind==='stock'?'Toca la bandeja para guardar el dado, o una losa para dejarlo.':'Toca una losa para dejarlo. Esc lo devuelve a su sitio.');return;
    }
    if(h.kind==='stock'){clearHand();tapStock(h.index);return;}
    hint('Dado en la mano','Toca el tablero para soltarlo. Esc devuelve el dado a la reserva.');return;
  }
  recordDiePoint(h.samples,client,e.timeStamp);
  if(masterPrototype&&h.models.some(m=>m.extraction)){
    h.release={client,time:e.timeStamp,delay:.080};
    h.latest=client;h.moved=true;return;
  }
  const g={point:p,...tableSwipe(h.samples,e.timeStamp)};clearHand();commitHand(h,client,g);if(!flight)paintHud();
});
function finishReleasedDie(dt){
  const h=heldDie,release=h?.release;
  if(!release||h.models.some(m=>m.extraction))return;
  release.delay-=dt;
  if(release.delay>0)return;
  const g={point:tablePoint(release.client),...tableSwipe(h.samples,release.time)};
  clearHand();commitHand(h,release.client,g);if(!flight)paintHud();
}
function cancelHand(){
  if(!heldDie)return;
  const h=heldDie;clearHand();
  if(h.gathering&&h.models.length>1){paintHud();return;}
  if(h.pocket||partidaDirigida&&h.kind==='bank'){paintHud();return;}
  if(playerView&&h.kind==='stock'&&room.reserved.has(h.index))settleInReserve(h.index,h.models[0]);
  else if(h.kind==='strike')returnSweepGrip(h);
  else if(h.fromBoard&&h.kind!=='gear')setDown(h,null,true);
  if(h.kind==='strike')trySweepImpact();
  paintHud();
}
window.addEventListener('pointermove',e=>{
  if(heldDie&&heldDie.id===null&&!heldDie.release&&e.isPrimary&&e.pointerType==='mouse')showHeld({x:e.clientX,y:e.clientY});
});
handBar.addEventListener('pointercancel',cancelHand);
handBar.addEventListener('lostpointercapture',e=>{if(e.target===handBar&&heldDie?.id===e.pointerId)cancelHand();});
window.addEventListener('blur',cancelHand);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelHand();});
handBar.addEventListener('click',e=>{
  const b=e.target.closest('[data-item]');if(!b||b.disabled||e.detail!==0)return;
  const key=b.dataset.item,kind=getAction(key);
  if(partidaDirigida&&(kind==='stock'||kind==='fresh')){piezasDirigidas.lanzarAccion(Number(key.slice(5)),tableGesture());return;}
  if(kind==='stock'){
    const i=Number(key.slice(5));
    if(fitTable&&benchOwnTurn()){
      if(['swap','recover','heal'].includes(room.bench.intent)&&payBenchDie(i))return;
      const d=looseDice[i];if(!d)return;
      if(room.bench.intent==='attack'&&room.selected.has(i)){withdrawPledge(i);paintHud();return;}
      const v=room.reserved.has(i)?seatPose(i):diePose(d);
      pledgeAction(i,foeCell,{source:d,fromBoard:true,models:[shapeOf(d.sides,d.finish,d.value,v.q,v,d.size)]});return;
    }
    tapStock(i);
  }else if(kind==='round')castRound(tableGesture());
  else if(kind==='sword')commitAttack(tableGesture());
  else enemyDefends(true,tableGesture());
});
function pickableAt(p){
  if(flight||mode==='attack'||mode==='drag'||heldDie?.id!=null||!room)return null;
  const hits=resultDice().map(d=>{const v=diePose(d);return {d,dist:distance(p,project(v.x,v.y,v.z))};})
    .filter(({d,dist})=>dist<=Math.max(20/(partidaDirigida?camaraMapa.scale:1),d.size*view.tile*.95)&&(d.owner?enemyDieAvailable(d):!overCoin(p,'hero')&&!overCoin(p,'foe')))
    .sort((a,b)=>a.dist-b.dist);
  if(hits.length)return hits[0].d.resultKey||'result';
  if(playerView){const parked=reserveAt(p);if(parked!=null)return 'stock'+parked;}
  const index=stockAt(p);
  if(index!=null&&!room.dice[index].spent&&(fitTable&&looseDice[index].tablePlaced||!overCoin(p,'hero')&&!overCoin(p,'foe')))return 'stock'+index;
  return null;
}
function canPickTableObject(p){return pickableAt(p)!==null;}
handBar.addEventListener('keydown',e=>{
  const b=e.target.closest('[data-item^="stock"]');
  if(e.code!=='Space'||e.repeat||!b||b.disabled||!['turn','pay','heroGuard','goblinGuard'].includes(room.phase))return;
  const i=Number(b.dataset.item.slice(5)),d=looseDice[i];
  if(!d||room.dice[i].spent)return;
  const parked=playerView&&room.reserved.has(i),v=parked?seatPose(i):diePose(d),center=tableScreen(v.x,v.y,v.z),r=canvas.getBoundingClientRect();
  e.preventDefault();pick(b.dataset.item,{x:center.x+r.x,y:center.y+r.y},null,true);
  if(heldDie){heldDie.keyboard=true;canvas.focus({preventScroll:true});hint('Dado en la mano',playerView&&reserveAllowed(heldDie)?'R para reservar · flechas para mover · Intro para soltar.':'Flechas para mover · Intro para soltar · Esc para devolver.');}
});
function handleCarriedKey(e){
  const h=heldDie;if(!h?.keyboard)return false;
  const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(playerView&&e.key.toLowerCase()==='r'&&reserveAllowed(h)){
    clearHand();if(partidaDirigida)piezasDirigidas.reservar(h);else parkPlayerDie(h.index,h);canvas.focus({preventScroll:true});return true;
  }
  if(e.key==='Escape'){cancelHand();return true;}
  if(e.key==='Enter'||e.key===' '){
    const p=h.latest;clearHand();commitHand(h,p,{point:tablePoint(p),vx:0,vy:0});paintHud();return true;
  }
  if(directions[e.key]){
    const [dx,dy]=directions[e.key],local=tablePoint(h.latest),g=ground(local.x,local.y);
    const d=oriented(dx,dy),pos=tableScreen(clamp(Math.round(g.x)+d.x,0,columns-1),clamp(Math.round(g.y)+d.y,0,rows-1)),r=canvas.getBoundingClientRect();
    showHeld({x:pos.x+r.x,y:pos.y+r.y});return true;
  }
  return false;
}
function boardAction(e){
  const p=point(e);
  if(fitTable&&benchBoardTap(e))return true;
  if(heldDie?.id==null&&heldDie){
    const h=heldDie;clearHand();
    if(!partidaDirigida&&playerView&&h.kind==='stock'&&room.phase==='turn'&&distance(h.start,{x:e.clientX,y:e.clientY})<9){
      if(room.reserved.has(h.index)){room.reserved.delete(h.index);setDown(h,h.models[0]);}
      toggleStock(h.index);return true;
    }
    commitHand(h,{x:e.clientX,y:e.clientY},{point:p,vx:view.tile*.4,vy:-view.tile*2.1});return true;
  }
  const atHero=overCoin(p,'hero'),atFoe=health&&(overCoin(p,'foe')||footprint('foe')>1&&isEnemy(cell(ground(p.x,p.y))))&&(!atHero||distance(p,project(foe.x,foe.y))<distance(p,project(hero.x,hero.y)));
  if(atFoe&&canTryLoot()){strikeForLoot();return true;}
  if(room.phase==='goblinGuard'&&atFoe){enemyDefends(false);return true;}
  if(!fitTable&&room.phase==='heroGuard'&&atHero){heroDefends();return true;}
  const key=pickableAt(p);
  if(key){
    pick(key,{x:e.clientX,y:e.clientY},e.pointerId,true,e.timeStamp);
    if(heldDie){handBar.setPointerCapture(e.pointerId);return true;}
  }
  if(room.phase==='pay'&&atHero){returnTurn();return true;}
  if(room.phase==='surplus'){
    const a=room.pending;
    if((a.attacker==='hero'?atHero:atFoe)&&baseDistance()<=1)doCounter();
    else if(playerView){
      const origin=a.defender==='hero'?hero.home:foeCell;
      const half=(footprint(a.defender)-1)/2,g=ground(p.x,p.y);
      relocate(overCoin(p,a.defender)?origin:cell({x:g.x-half,y:g.y-half}));
    }else relocate(cell(ground(p.x,p.y)));
    return true;
  }
  return false;
}
function duelMark(){
  const f=project(foe.x,foe.y),s=view.tile;
  return {x:f.x+s*.34,y:f.y+s*view.q*.34};
}
function overDuelMark(p){return canEnter()&&distance(p,duelMark())<clamp(view.tile*.19,15,24);}
function paintMarks(){
  const mark=mode==='drag'&&canEnter()&&health;
  if(mark&&!playerView){
    const p=duelMark(),r=clamp(view.tile*.14,12,19);
    ctx.save();ctx.beginPath();ctx.arc(p.x,p.y,r,0,tau);ctx.fillStyle='#282c20ed';ctx.fill();ctx.strokeStyle='#d8bb7b';ctx.lineWidth=1.4;ctx.stroke();
    for(const n of [-1,1]){ctx.beginPath();ctx.ellipse(p.x+n*r*.24,p.y,r*.35,r*.28,0,0,tau);ctx.stroke();}ctx.restore();
  }
  let role;if(room.phase==='goblinGuard')role='foe';else if(room.phase==='heroGuard')role='hero';
  if(role){
    const body=role==='hero'?hero:foe,p=project(body.x,body.y),r=view.tile*radius*coinScale(role)*1.16;
    const meeting=fitTable&&role==='hero'&&(heldDie?.kind==='stock'||heldDie?.source?.owner||pressureGrip);
    ctx.save();ctx.strokeStyle=meeting?'#ffe9a7':role==='hero'?'#e2ca90':'#edac85';ctx.lineWidth=meeting?3:2;
    ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*view.q,0,0,tau);ctx.stroke();ctx.restore();
  }
}
