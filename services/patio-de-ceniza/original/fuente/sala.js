// Sala cerrada de práctica. Las coordenadas reglamentarias son enteras incluso en Duelo.
let room, feedback=null, previewKind='', targetKind='', latched=false, downPoint=null;
const [initialHero,initialGoblin]=placement();
const lootPractice=!playerView&&new URLSearchParams(location.search).get('botin')==='mesa';
if(lootPractice)canvas.setAttribute('aria-label',canvas.getAttribute('aria-label')+' Antes de tirar los dados, Intro derrota al goblin para probar el botín.');
const gap=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const stepsText=n=>n+' '+(n===1?'paso':'pasos');
const duel=()=>inDuel();
function freshDice(){return (playerView?[8,6,4]:[8,6,6]).map(s=>({s,value:0,spent:false}));}
function newRoom(){
  if(fitTable)clearEnemyRolls();
  if(playerView)resetReserveMotions();
  resetLoot();
  room={reserved:new Set(),phase:'round',round:1,dice:freshDice(),selected:new Set(),steps:2,tech:playerView?0:1,
    loadout:0,fury:0,furyPins:new Set(),get furyStake(){return this.furyPins.size;},furyGained:0,exposeReady:false,exposedRound:0,
    heroHP:heroMax,foeAction:true,turn:'hero',pending:null,result:'',resultDetail:'',foeFirst:false,heroEnded:false};
  if(sweepVariant)resetSweep();
  if(fitTable)resetBench();
  releaseContactTable();flight=null;lastCastDie=null;settlingDice.clear();looseDice=[];clearHand();feedback=null;previewKind='';targetKind='';latched=false;
}
function atRest(role){
  const home=role==='hero'?hero.home:foeCell;
  if(sweepVariant&&sweep&&role==='hero'&&standardPair()){
    const rival=sweepDuelFoe();if(rival)return duelSeat(role,rival.id===sweep.active?foeCell:rival.cell);
  }
  if(!duel()||!standardPair())return baseCenter(home,role);
  return duelSeat(role);
}
function duelSeat(role,anchor=foeCell){
  const sign=role==='hero'?-1:1, offset=oriented(sign*(playerView?.33:.215),-sign*(playerView?.22:.17));
  const margin=Math.max(sizes.hero,sizes.foe)*radius;
  const mx=Math.abs(offset.x)+margin,my=Math.abs(offset.y)+margin+.08;
  return {x:clamp(anchor.x,-.5+mx,columns-.5-mx)+offset.x,y:clamp(anchor.y,-.5+my,rows-.5-my)+offset.y};
}
function coinScale(role){
  if(playerView)return sizes[role];
  if(mode==='attack'&&attack)return attack.scale;
  return duel() && !(role==='hero'&&mode==='drag')?.65:1;
}
function mirrorPose(){
  const pos=atRest('hero');
  Object.assign(hero,resting(),pos);Object.assign(foe,resting(),atRest('foe'));
  visualDirty=true;
}
function phase(name){
  if(fitTable&&room.phase!==name){benchMessage='';clearTimeout(benchMessageTimer);}
  if(name!=='goblinGuard')room.swapHand=null;
  room.phase=name;visualDirty=true;paintHud();
}
function selectedTotal(){return [...room.selected].reduce((v,i)=>v+room.dice[i].value,0);}
function info(title,detail){hint(title,detail);announce(title+'. '+detail);}
function calcPressure(a){return Math.max(0,a.base+a.rolls.reduce((n,v)=>n+v,0)-(a.throwDistance||0));}
function pressureLine(a){
  if(a.sweepPortion)return a.sweepPortion.values.join(" + ")+" = "+calcPressure(a)+" de Presión sobre "+a.sweepPortion.name;
  const name=a.weaponName||(a.attacker==='hero'?(playerView?activeSet().weapon:'Espada'):'Daga');
  const prefix=a.attacker==='hero'?a.paid.map(i=>room.dice[i].value).join(' + '):'3 de Base';
  return prefix+' + '+name+' ('+a.rolls.join(' + ')+')'+(a.throwDistance?' − '+a.throwDistance+' por distancia':'')+' = '+calcPressure(a)+' de Presión';
}
function paintHud(){
  const p=room.phase,a=room.pending;
  $('round-title').textContent=(sweepVariant?'Barrido en el Patio · Ronda ':'Sala del goblin · Ronda ')+room.round+(duel()?' · Duelo':'');
  $('hero-vitals').textContent='Vida '+room.heroHP+'/'+heroMax+' · CD '+heroCD()+' · Pasos '+room.steps;
  $('foe-vitals').textContent='Vida '+health+'/5 · CD 5 · '+(room.foeAction?'Acción libre':'Acción gastada');
  [...$('life').children].forEach((el,i)=>el.classList.toggle('empty',i>=health));
  $('life').setAttribute('aria-label',health+' de 5 de Vida');
  $('end-turn').hidden=p!=='turn';$('end-turn').disabled=mode==='drag'||mode==='attack';
  $('again').hidden=p!=='over';
  refreshPurse();
  paintHand();
  if(playerView){paintPlayerHud();if(partidaDirigida)direccion.rotulos();return;}
  switch(p){
    case 'round':
      if(lootPractice)info('Botín de un golpe','Toca la ficha del goblin para derrotarlo. Si quieres jugar el combate, lanza los dados.');
      else info('Echa tus tres dados','Coge un dado de la reserva y suéltalo sobre el tablero para tirar los tres.');
      break;
    case 'roundEnd':info('Prepara la ronda '+(room.round+1),'Echa de nuevo los tres dados. '+(room.resultDetail||room.result));break;
    case 'rolling':info(room.rollTitle,room.rollDetail);break;
    case 'turn':
      hint(room.selected.size?'Preparados · '+selectedTotal()+' de acción':room.result||'Turno de __HERO__',
        room.selected.size?(canAttack()?'Lanza el d8 de la espada o embiste al goblin.':'Arrastra un dado a una losa para hacer Sprint.'):
        room.resultDetail||'Lleva un dado al goblin para preparar la espada, o mueve a __HERO__ por las losas.');break;
    case 'pay':info('Espada · '+(duel()?'Toque':'Cercano'),room.selected.size?'Lanza el d8 de acero de la bandeja. Puedes añadir otro dado antes de soltarlo.':'Aparta uno o más dados de tu reserva. Después lanza el d8 de la espada.');break;
    case 'goblinGuard':info(calcPressure(a)+' de Presión · '+(room.foeAction?'responde el goblin':'acción del goblin gastada'),
      pressureLine(a)+'. '+(room.foeAction?'Lanza su d4 para defender o toca al goblin para encajar.':'Toca al goblin para resolver el golpe.'));break;
    case 'heroGuard':info('__HERO__ recibe '+calcPressure(a)+' de Presión',pressureLine(a)+'. Pon dados sobre __HERO__ para defender o toca su ficha para encajar.');break;
    case 'surplus':info('Excedente defensivo · '+a.surplus,'Toca al atacante para contraatacar o una losa para reposicionar al defensor.');break;
    case 'impact':hint(a.counter?'Contraataque':'Resolución',a.description);break;
    case 'over':info(health?'__HERO__ ha caído':'Patio despejado',health?(room.resultDetail||room.result):lootHint());break;
  }
}
function returnTurn(){
  if(fitTable)clearBenchIntent();
  if(playerView&&room.phase==='pay'){room.selected.clear();room.furyPins.clear();}
  room.move=null;room.result='';room.resultDetail='';phase('turn');
}
function canAttack(){if(fitTable)return benchCanAttack();return health>0 && baseDistance()<=1 && room.dice.some(d=>!d.spent);}
function canTryLoot(){return lootPractice&&room.phase==='round'&&!heldDie;}
function strikeForLoot(){
  audioStart();
  room.pending={attacker:'hero',defender:'foe',blocks:health,practiceLoot:true,description:'__HERO__ embiste al goblin.'};
  phase('impact');launchBlow(room.pending);
}
function canEnter(){return standardPair()&&!duel()&&moveCost(foeCell)<=room.steps;}
function commitMove(next){
  const cost=moveCost(next);if(!legalBase(next)||cost>room.steps){returnTurn();return;}
  if(fitTable)clearBenchIntent();
  if(sweepVariant){const entering=sweepFoeAt(next);if(entering)focusSweepFoe(entering.id);}
  room.steps-=cost;room.move=null;room.phase='turn';
  beginLanding(next);clearStockSpace();
  room.result=duel()?'En Duelo · '+(playerView?stepsText(cost):'dados intactos'):'Movimiento · '+stepsText(cost);room.resultDetail='';
  paintHud();announce(room.result);
}
function declareAttack(){
  if(fitTable){benchNote(benchCanAttack()?'Deja un dado de acción sobre el goblin.':rangeNotice());return;}
  if(!canAttack()){room.result='Ataque fuera de alcance o sin dados';room.resultDetail='';phase('turn');return;}
  phase('pay');
}
function commitAttack(gesture){
  if(fitTable){benchNote(room.bench.intent==='attack'?pledgeHint():'Deja un dado de acción sobre el goblin.');return;}
  if(!['turn','pay'].includes(room.phase)||!canAttack()||!canPayWeapon())return;
  const paid=[...room.selected];if(paid.some(i=>room.dice[i].spent))return;
  room.pending={attacker:'hero',defender:'foe',paid,base:selectedTotal(),rolls:[],fury:room.furyStake};
  room.fury-=room.furyStake;room.furyPins.clear();
  paid.forEach(i=>{room.dice[i].spent=true;room.reserved.delete(i);});room.selected.clear();
  castWeapon(gesture,'hero',resolvePlayerAttack);
}
function resolvePlayerAttack(){
  if(sweepVariant&&room.pending.tableSweep){finishSweepRolls();return;}
  if(room.foeAction&&calcPressure(room.pending)>=health*5)enemyPracticeGuard();else resolveBlow(0);
}
function enemyDefends(active,gesture){
  if(room.phase!=='goblinGuard'||(active&&!room.foeAction))return;
  if(!active){resolveBlow(0);return;}
  room.foeAction=false;
  if(fitTable)clearEnemyRolls();
  const spec={sides:4,finish:'rust',...(fitTable?enemyRollSource('Defensa'): {})};
  rollOnTable('Defensa del goblin','La daga resta su resultado a la Presión.',[spec],gesture,(values,dice)=>{
    if(fitTable)keepEnemyRoll(dice);
    resolveBlow(values[0]);
  },0);
}
function heroDefends(){
  if(room.phase!=='heroGuard')return;
  const defense=selectedTotal();for(const i of room.selected){room.dice[i].spent=true;room.reserved.delete(i);}
  room.selected.clear();resolveBlow(defense);
}
function resolveBlow(defense){
  const a=room.pending,pressure=calcPressure(a),cd=a.defender==='hero'?heroCD():5;
  const result=pressureAgainst(pressure,defense,cd,a.defender==='hero'?room.heroHP:health);
  a.defense=defense;a.surplus=result.surplus;a.net=result.net;a.blocks=result.damage;
  a.description=(a.counter?'Excedente '+pressure:pressureLine(a))+' · Defensa '+defense+' → '+a.net+' contra CD '+cd+' · '+a.blocks+' de Vida.';
  const name=a.defender==='hero'?'__HERO__':'Goblin';
  room.result=a.blocks?name+' pierde '+a.blocks+(a.blocks===1?' bloque de Vida':' bloques de Vida'):'Golpe contenido';
  room.resultDetail=a.description;
  if(sweepVariant&&a.sweepPortion)recordSweepPortion(a);
  phase('impact');launchBlow(a);
}
function afterBlow(){
  const a=room.pending;recordFury(a);
  if(sweepVariant){saveSweepFoe();if(a.sweepPortion)collectSweepDice(a.sweepPortion.id);}
  if(room.heroHP===0||(!health&&(!sweepVariant||!sweep.foes.some(f=>f.hp)))){if(sweepVariant)endSweepBattle();phase('over');return;}
  if(sweepVariant&&!health){finishExchange();return;}
  if(a.surplus>0&&!a.counter){room.cursor=null;phase('surplus');if(playerView&&a.defender==='foe'){if(fitTable&&!benchCounterInReach())finishExchange();else doCounter();}return;}
  finishExchange();
}
function finishExchange(){
  room.pending=null;
  if(sweepVariant&&finishSweepExchange())return;
  if(room.turn==='foe'&&!room.heroEnded){room.turn='hero';phase('turn');}
  else phase(room.turn==='hero'?'turn':'roundEnd');
}
function doCounter(){
  if(room.phase!=='surplus'||baseDistance()>1)return;
  if(fitTable&&!benchCounterInReach())return;
  const a=room.pending;
  room.pending={attacker:a.defender,defender:a.attacker,base:a.surplus,rolls:[],paid:[],counter:true};resolveBlow(0);
}
function relocate(p){
  if(room.phase!=='surplus'||!valid(p))return;
  const a=room.pending,origin=a.defender==='hero'?hero.home:foeCell;
  if(moveCost(p,a.defender)>a.surplus){announce('Fuera del alcance de reposición.');return;}
  Object.assign(origin,copy(p));mirrorPose();clearStockSpace();
  room.result='Excedente '+a.surplus+' · reposición completada.';room.resultDetail='';finishExchange();
}
function sprintTo(next){
  if(room.phase!=='turn'||!room.selected.size||!valid(next)||fitTable&&room.bench.intent)return;
  if(moveCost(next)>room.steps+selectedTotal()||!moveCost(next))return;
  bankSprint();commitMove(next);
}
function bankSprint(){
  if(room.phase!=='turn'||!room.selected.size||fitTable&&room.bench.intent)return;
  const n=selectedTotal();room.steps+=n;
  for(const i of room.selected){room.dice[i].spent=true;room.reserved.delete(i);}
  room.selected.clear();room.result='Sprint · +'+stepsText(n);room.resultDetail='';paintHud();
}
function endTurn(){
  if(partidaDirigida){piezasDirigidas.pasar();return;}
  if(room.phase!=='turn'||mode==='drag'||mode==='attack')return;
  clearHand();
  if(mode==='landing'){mode='idle';mirrorPose();}
  if(fitTable)clearBenchIntent();
  room.heroEnded=true;room.selected.clear();room.furyPins.clear();
  if(room.foeFirst){phase('roundEnd');return;}
  if(sweepVariant)startSweepEnemyTurns();else enemyTurn();
}
function enemyTurn(){
  if(partidaDirigida)return;
  room.turn='foe';room.resultDetail='';
  // La daga alcanza desde Cercano. El goblin se aproxima hasta tres casillas si es necesario.
  if(!fitTable||!room.bench.bleeding)approachHero();
  mirrorPose();clearStockSpace();
  if(!room.foeAction){room.result='El goblin gastó su acción principal en defensa.';finishExchange();return;}
  if(baseDistance()>1){room.result='El goblin se acerca y queda fuera de alcance.';finishExchange();return;}
  room.foeAction=false;room.pending={attacker:'foe',defender:'hero',base:3,paid:[],rolls:[]};
  if(fitTable)clearEnemyRolls();
  if(playerView&&room.exposeReady&&room.exposedRound!==room.round){
    room.pending.exposed=true;room.exposedRound=room.round;room.exposeReady=false;
  }
  castWeapon(tableGesture(atRest('foe')),'foe',()=>{
    if(fitTable)beginGuard(room.pending);
    else if(room.dice.some(d=>!d.spent))phase('heroGuard');else resolveBlow(0);
  });
}
function castRound(gesture){
  if(partidaDirigida)return;
  if(!['round','roundEnd'].includes(room.phase))return;
  if(fitTable)clearEnemyRolls();
  if(room.phase==='roundEnd'){
    if(fitTable){clearBenchIntent();room.bench.recovered=false;}
    room.round++;room.lastDefense='';room.reserved.clear();if(playerView)resetReserveMotions();room.steps=2;room.tech=playerView?0:Math.min(2,room.tech+1);room.furyGained=0;room.furyPins.clear();room.exposeReady=false;room.dice=freshDice();
    if(sweepVariant)refreshSweepRound();
    room.foeAction=true;room.heroEnded=false;room.turn='hero';room.pending=null;room.selected.clear();
  }
  looseDice=[];settlingDice.clear();
  rollOnTable(playerView?'Tirada de ronda · d8, d6 y d4':'Tirada de ronda · 1d8 y 2d6','Las caras que queden arriba serán tu reserva.',room.dice.map((d,i)=>({sides:d.s,finish:stockFinish(i)})),gesture,(values,dice)=>{
    if(playerView&&!reduced.matches)reservePulse=1.25;
    looseDice=dice.map((d,index)=>fitTable?Object.assign(d,{index,tablePlaced:true}):{...d,index});
    if(!fitTable)clearStockSpace();
    values.forEach((v,i)=>room.dice[i].value=v);
    if(!playerView&&room.round===1)room.foeFirst=3+Math.max(...values)<8;
    room.result='Turno de __HERO__';room.resultDetail='';
    if(room.foeFirst)enemyTurn();else phase('turn');
    if(fitTable&&guardPractice&&room.round===1&&room.phase==='turn'){
      if(new URLSearchParams(location.search).get('postura')==='expuesto')room.exposeReady=true;
      room.dice.forEach((d,i)=>parkPlayerDie(i));endTurn();
    }
  });
}
$('end-turn').onclick=endTurn;

