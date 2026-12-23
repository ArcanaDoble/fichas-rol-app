function enemyPracticeGuard(){
  phase('goblinGuard');
  enemyDefends(true,tableGesture(atRest('foe')));
}
function armedStrike(){
  return !fitTable&&canPayWeapon()&&canAttack()&&['turn','pay'].includes(room.phase);
}
function previewDuel(){
  return mode==='drag'&&targetKind!=='attack'&&aim&&inDuel(aim)&&!duel()&&moveCost(aim)<=room.steps+selectedTotal();
}
function previewPlayerAim(tile){
  if(tile&&isEnemy(tile)&&targetKind==='attack'){hint('Embestir · '+selectedTotal()+' de base','Al soltar lanzas el dado de la espada y vuelves a tu casilla.');return;}
  if(room.phase==='pay'){hint('Apunta al goblin','Suelta fuera de su casilla para conservar los dados.');return;}
  if(!tile){hint('Volver al origen','Suelta fuera del tablero para cancelar.');return;}
  const cost=moveCost(tile);
  if(cost>room.steps+selectedTotal()){hint('Fuera de alcance','Te quedan '+stepsText(room.steps)+'.');return;}
  if(!cost){hint(duel()?'Seguir en Duelo':'Elige una casilla','Suelta aquí para quedarte.');return;}
  const sprint=cost>room.steps;
  if(inDuel(tile))hint('Entrar en Duelo · '+stepsText(cost),standardPair()?'Compartiréis casilla.':'Toque en el borde de la base grande.');
  else hint((sprint?'Sprint':'Mover')+' · '+stepsText(cost),sprint?'Se gastarán los dados seleccionados.':'Suelta en la losa para moverte.');
}
function paintPlayerSteps(){
  ctx.save();
  const tile=view.tile,edge=tile*.42,dy=edge*view.q,k=clamp(tile*.10,4,10);
  ctx.strokeStyle='#d9c593a1';ctx.lineWidth=1.3;
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
    const cost=moveCost({x,y});if(room.phase==='pay'||!cost||cost>room.steps||isEnemy({x,y}))continue;
    const p=project(x,y);
    ctx.beginPath();
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const a=p.x+sx*edge,b=p.y+sy*dy;
      ctx.moveTo(a-sx*k,b);ctx.lineTo(a,b);ctx.lineTo(a,b-sy*k);
    }
    ctx.stroke();
  }
  const home=project(hero.home.x,hero.home.y);
  ctx.strokeStyle='#edce95';ctx.lineWidth=2;ctx.setLineDash([4,4]);
  ctx.beginPath();ctx.ellipse(home.x,home.y,tile*.28,tile*.28*view.q,0,0,tau);ctx.stroke();ctx.restore();
}
function paintPlayerDuel(){
  if(!health)return;
  if(duel()&&mode==='idle')return;
  if(mode!=='drag'||!aim)return;
  if(!previewDuel()&&targetKind!=='attack')return;
  const strike=targetKind==='attack',mid=project(foe.x,foe.y,.14);
  const w=view.tile*radius*coinScale('foe'),h=w*view.q;
  ctx.save();
  const label=strike?'Embestir':'Duelo';
  ctx.font='bold 13px Georgia';ctx.textAlign='center';
  const width=ctx.measureText(label).width+16,top=clamp(mid.y-h-22,2,view.height-23);
  const x=clamp(mid.x,width/2+2,view.w-width/2-2);
  ctx.fillStyle='#262820f2';ctx.fillRect(x-width/2,top,width,20);
  ctx.fillStyle=strike?'#ce8b74':'#bfa16b';ctx.fillRect(x-width/2,top+19,width,1);
  ctx.fillStyle='#f4dfab';ctx.fillText(label,x,top+14);ctx.restore();
}
function playerBlowResult(a){
  if(!a||a.blocks==null)return '';
  const hp=a.defender==='hero'?'Pierdes ':'El goblin pierde ';
  return a.blocks?hp+a.blocks+' de vida':'Golpe contenido';
}
function paintPlayerHud(){
  const p=room.phase,a=room.pending;
  if($('player-sheet').open)refreshSheet();
  $('player-round').textContent='Ronda '+room.round+(duel()?' · Duelo':'');
  const pass=$('end-turn'),reverse=room.heroEnded&&['rolling','impact','heroGuard','surplus'].includes(p);
  pass.hidden=fitTable?p==='over':!reverse&&(p!=='turn'||mode==='drag');
  pass.disabled=reverse||mode==='drag'||mode==='attack'||fitTable&&p!=='turn';
  if(fitTable)updateTurnLatch(pass);
  else{
    pass.classList.toggle('reverse',reverse);pass.querySelector('.turn-label').textContent=reverse?'Goblin':'Fin de turno';
    pass.setAttribute('aria-label',reverse?'Turno del goblin':'Pasar turno al goblin');
  }
  $('again').hidden=p!=='over';
  $('scene').dataset.phase=p;
  if(p==='round'||p==='roundEnd')hint(p==='round'?'Echa los dados al patio':'Echa los dados de la siguiente ronda','Arrastra cualquiera de los tres o tócalo y después toca el tablero.');
  if(p==='rolling')hint(room.rollTitle,room.rollDetail);
  if(p==='turn'){
    if(mode==='drag')hint(armedStrike()?'Embiste al goblin':'Suelta en una losa',standardPair()?'Comparte la casilla para entrar en Duelo.':'Mueve toda tu peana hasta una posición libre.');
    else if(room.selected.size)hint((canAttack()?activeSet().weapon+' · ':'Sprint · +')+selectedTotal(),'Embiste con tu ficha. Para hacer Sprint, muévela más allá de sus pasos.');
    else if(duel())hint('',standardPair()?'Compartís casilla.':'Toque por adyacencia a una base grande.');
    else if(room.reserved.size)hint('','Los dados de tu bandeja están en reserva.');
    else if(room.result==='Turno de __HERO__')hint('Reserva en la bandeja · ataca con un dado sobre el goblin','Arrastra tu ficha para moverte o entrar en Duelo.');
    else hint(room.result||'','Toca un retrato para inspeccionar a __HERO__ o preparar un ataque al goblin.');
  }
  if(p==='pay')hint(canPayWeapon()?activeSet().weapon+' · base '+selectedTotal()+(room.furyStake?' · Furia +'+room.furyStake+'d8':''):activeSet().cost===2?'Mandoble · acerca dos dados al goblin':'Acerca al goblin un dado de acción','Puedes sumar más dados antes de atacar.');
  if(p==='heroGuard'&&!fitTable)hint('Presión '+calcPressure(a)+' · '+(room.selected.size?'defensa '+selectedTotal()+' · toca a __HERO__':'toca tus dados y después a __HERO__'),'Toca los dados que gastarás y después a __HERO__ para resolver.');
  if(p==='goblinGuard')hint('El goblin se protege','La daga resta presión al golpe.');
  if(p==='impact')hint(playerBlowResult(a),a.description);
  if(p==='surplus')hint('Excedente '+a.surplus+' · contraataca o muévete','Toca al goblin o una casilla a tu alcance.');
  if(p==='over')hint(health?'__HERO__ ha caído':'Patio despejado','Guarda el botín en tu bolsa o déjalo sobre __HERO__.');
  if(fitTable)paintBench();
}
function mountTurnMarker(button){
  button.innerHTML=`<span class="turn-medal" aria-hidden="true">
    <svg class="sandglass" viewBox="0 0 32 32" fill="none">
      <path class="glass" d="M8 4h16c0 6.6-2.6 9.1-6 12 3.4 2.9 6 5.4 6 12H8c0-6.6 2.6-9.1 6-12-3.4-2.9-6-5.4-6-12Z"/>
      <path class="sand" d="M11 10h10l-5 5zm-.4 16 5.4-5.4 5.4 5.4Z"/>
      <path class="rails" d="M6 3h20M6 29h20"/><path class="grain" d="M16 16.5v2.8"/>
    </svg><span class="turn-label">Fin de turno</span></span>`;
  button.title='Pasar turno · toca el medallón o deslízalo hasta el goblin';
  let press=null;
  function pass(){
    if(button.disabled||button.hidden||room.phase!=='turn')return;
    audioStart();tone('triangle',386,167,.075,.055);tone('sine',890,614,.085,.018,.012);endTurn();
  }
  function clear(){
    press=null;button.classList.remove('carried');button.style.removeProperty('--carry-x');button.style.removeProperty('--carry-y');
  }
  button.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||button.disabled)return;
    e.preventDefault();audioStart();press={x:e.clientX,y:e.clientY,id:e.pointerId,drag:false};button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove',e=>{
    if(press?.id!==e.pointerId)return;
    const dx=e.clientX-press.x,dy=e.clientY-press.y;
    if(Math.hypot(dx,dy)>7)press.drag=true;
    if(press.drag){button.classList.add('carried');button.style.setProperty('--carry-x',dx+'px');button.style.setProperty('--carry-y',dy+'px');}
  });
  button.addEventListener('pointerup',e=>{
    if(press?.id!==e.pointerId)return;
    const p=tablePoint({x:e.clientX,y:e.clientY}),distanceMoved=Math.hypot(e.clientX-press.x,e.clientY-press.y);
    const take=(!press.drag&&distanceMoved<8)||overCoin(p,'foe')||isEnemy(cell(ground(p.x,p.y)));
    clear();if(take)pass();
  });
  for(const evt of ['pointercancel','lostpointercapture'])button.addEventListener(evt,clear);
  window.addEventListener('blur',clear);document.addEventListener('keydown',e=>{if(e.key==='Escape')clear();});
  button.onclick=e=>{if(e.detail===0)pass();};
}
if(playerView){
  document.body.classList.add('jugador');
  $('hint').setAttribute('aria-live','polite');
  $('hint').setAttribute('aria-atomic','true');
  document.querySelector('.brand b').setAttribute('role','heading');
  document.querySelector('.brand b').setAttribute('aria-level','1');
  document.querySelector('.brand b').textContent='Patio de Ceniza';
  document.querySelector('.brand span').id='player-round';
  $('again').textContent='Repetir';
  function touchButton(button,run){
    let press=null;
    button.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.pointerType==='touch'){e.preventDefault();press={id:e.pointerId,x:e.clientX,y:e.clientY};}});
    button.addEventListener('pointercancel',()=>{press=null;});
    button.addEventListener('pointerup',e=>{
      const start=press;press=null;
      if(start?.id===e.pointerId&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<9){e.preventDefault();run();}
    });
    button.addEventListener('click',e=>{if(e.pointerType==='touch'){e.preventDefault();e.stopImmediatePropagation();}},true);
  }
  touchButton($('again'),$('again').onclick);
  if(fitTable){
    touchButton($('reset'),$('reset').onclick);
    touchButton($('mat-portrait'),()=>showBench());
    touchButton($('mat-stance'),()=>$('mat-stance').click());
  }
  setupPlayerBelt(touchButton);
  handBar.addEventListener('focusin',()=>{visualDirty=true;});
  handBar.addEventListener('focusout',()=>{visualDirty=true;});
  const scene=$('scene'),turnToken=document.createElement('div');
  if(fitTable)mountTurnLatch($('end-turn'));else mountTurnMarker($('end-turn'));
  turnToken.id='turn-stone';turnToken.append($('end-turn'),$('again'));
  scene.append($('hint'),$('hand'),bagDock,turnToken);
  if(fitTable)$('action-dice-seats').append(handBar);
  $('dice-label').textContent='Dados de __HERO__';
  document.addEventListener('keydown',e=>{
    if(e.key.toLowerCase()==='i'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!$('player-sheet').open)openSheet();
  });
}
