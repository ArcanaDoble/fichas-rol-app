// Encuentro del taller. La ficha que recibe un ataque sigue siendo la misma
// durante toda su defensa, el impacto y un posible contraataque.
let sweep=null;
const freeSweepCriticals=params.get('criticos')!=='vinculados';
// Posición de ensayo reproducible. Las siguientes rondas vuelven a la tirada física.
function startCriticalPractice(){
  function lay(d,value,x,y){
    d.value=value;const b=d.body;
    b.quaternion.copy(dockedAttitude(d.sides,value,view.portrait));
    b.position.set(x,y,restingHeight(d,b.quaternion));b.velocity.setZero();b.angularVelocity.setZero();
    b.aabbNeedsUpdate=true;b.sleep();return d;
  }
  function loose(spec){
    const size=dieSize(spec.sides);
    return {...spec,size,body:diceBody(spec.sides,spec.finish,size,.34)};
  }
  looseDice=room.dice.map((attr,i)=>{
    attr.value=[3,2,4][i];
    const d=loose({sides:attr.s,finish:stockFinish(i),index:i});return lay(d,attr.value,.2+i*.57,2.7);
  });
  phase('turn');
  for(const i of [0,1]){
    const d=looseDice[i],p=diePose(d);
    pledgeAction(i,sweep.foes[0].cell,{source:d,models:[shapeOf(d.sides,d.finish,d.value,p.q,p,d.size)]});
  }
  parkPlayerDie(2);stopReserveMotion(2);
  const paid=[...room.selected],parts=attackPartsForWeapon('greatsword');
  const a=room.pending={attacker:'hero',defender:'foe',paid,base:selectedTotal(),rolls:[],parts,gear:'greatsword',
    weapons:['greatsword'],weaponName:'Mandoble',weaponMaximum:true,critical:true,fury:0};
  captureSweepAttack(a);
  for(const i of paid)room.dice[i].spent=true;
  clearBenchIntent();
  for(const p of parts){
    const d=physicalGearDie(p.id,p.slot);releaseMountedShape(d);
    lay(d,p.slot===0?8:4,p.slot===0?1:2.7,p.slot===0?1.6:2.8);keepGearResult(p.key,d);
    p.rolled=true;p.value=d.value;a.rolls.push(d.value);
    p.resultId=addSweepResult(d,'Mandoble',p.slot===0?0:null);
    if(p.slot===0)seatSweepResult(sweep.attack.results[p.resultId],0);
  }
  const critical=lay(loose(criticalDie(8,parts[0].resultId)),3,1.5,1.4);
  a.rolls.push(critical.value);
  const id=addSweepResult(critical,critical.origin,0,critical.root);
  if(freeSweepCriticals)seatSweepResult(sweep.attack.results[id],0);
  for(const r of sweep.attack.results)settlingDice.delete(r.die);
  sweep.attack.practice=true;finishSweepRolls();
}
function resetSweep(){
  if(sweep)endSweepBattle();
  const foes=[
    {id:0,name:'Mella',color:'#e8b187',hp:2,cell:{x:1,y:1}},
    {id:1,name:'Bronce',color:'#a5c9ba',hp:5,cell:{x:3,y:1}}
  ];
  for(const f of foes){
    f.action=true;f.bleeding=false;f.owner={id:'goblin-'+f.name.toLowerCase(),name:'Goblin '+f.name};
  }
  sweep={foes,active:0,pledges:new Map(),attack:null,pulse:null,sequence:null,enemyQueue:null,last:[]};
  Object.assign(foeCell,foes[0].cell);health=foes[0].hp;
}
function saveSweepFoe(){
  const f=sweep.foes[sweep.active];
  f.hp=health;f.action=room.foeAction;f.bleeding=!!room.bench?.bleeding;Object.assign(f.cell,foeCell);
}
function focusSweepFoe(id){
  if(id===sweep.active)return;
  saveSweepFoe();const f=sweep.foes[id];sweep.active=id;
  health=f.hp;room.foeAction=f.action;room.bench.bleeding=f.bleeding;Object.assign(foeCell,f.cell);
  // Al cambiar de interlocutor las dos peanas no se han movido. Sus cuerpos
  // de colisión conservan la posición y los dados apoyados sobre ellas.
  const currentBody=tokenSupports.get('foe'),otherBody=tokenSupports.get('otherFoe');
  if(currentBody&&otherBody){
    otherBody.tableRole='foe';currentBody.tableRole='otherFoe';
    tokenSupports.set('foe',otherBody);tokenSupports.set('otherFoe',currentBody);
  }
  Object.assign(foe,resting(),atRest('foe'));visualDirty=true;
}
function sweepFoeAt(tile,only){
  if(!sweep||!tile)return null;
  return sweep.foes.find(f=>(only===undefined||f.id===only)&&(f.id===sweep.active?health:f.hp)>0
    &&insideBase(tile,f.id===sweep.active?foeCell:f.cell,'foe'))||null;
}
function sweepDuelFoe(){
  return sweep.foes.find(f=>(f.id===sweep.active?health:f.hp)>0
    &&baseDistance(hero.home,f.id===sweep.active?foeCell:f.cell)===(standardPair()?0:1));
}
function sweepInDuel(){return !!sweepDuelFoe();}
function sweepOtherPose(){
  const other=sweep.foes[1-sweep.active];
  const pos=standardPair()&&other.hp&&baseDistance(hero.home,other.cell)===0?duelSeat('foe',other.cell):baseCenter(other.cell,'foe');
  return {...resting(),...pos};
}
function sweepTokenPoint(f){
  const p=f.id===sweep.active?foe:sweepOtherPose();
  return project(p.x,p.y,p.z+.12*sizes.foe);
}
function sweepTargetAt(p){
  const near=sweep.foes.filter(f=>(f.id===sweep.active?health:f.hp)>0)
    .map(f=>({f,d:distance(p,sweepTokenPoint(f))})).sort((a,b)=>a.d-b.d)[0];
  if(near&&near.d<=Math.max(19,view.tile*radius*sizes.foe)){
    if(overCoin(p,'hero')&&distance(p,project(hero.x,hero.y,.12*sizes.hero))<near.d)return null;
    return copy(near.f.id===sweep.active?foeCell:near.f.cell);
  }
  if(overCoin(p,'hero'))return null;
  const f=sweepFoeAt(cell(ground(p.x,p.y)));return f?copy(f.id===sweep.active?foeCell:f.cell):null;
}
function prepareSweepPledge(i,tile){
  const f=sweepFoeAt(tile);if(!f)return false;
  const sword=handWeapons().includes('greatsword');
  if(sword&&baseDistance(hero.home,f.cell)>1){benchNote(f.name+' está fuera de alcance. Acerca a Bran a una casilla.');return false;}
  if(sword&&sweep.pledges.size>=2&&!sweep.pledges.has(i)){benchNote('Los dos dados del mandoble ya están comprometidos. Puedes reservar este.');return false;}
  const duelFoe=sword?sweepDuelFoe():null;
  if(duelFoe&&duelFoe.id!==f.id){benchNote('Bran está en Duelo con '+duelFoe.name+'.');return false;}
  const other=[...sweep.pledges].some(([j,id])=>j!==i&&id!==f.id&&room.selected.has(j));
  if(other&&(!sword||sweepInDuel())){benchNote(sword?'En Duelo, el mandoble golpea a un solo enemigo.':'Este ataque tiene un solo objetivo.');return false;}
  focusSweepFoe(f.id);return true;
}
function sweepPledgeHint(){
  if(room.selected.size<2)return 'Deja un segundo dado de acción en una peana.';
  return 'Lanza los dos d8 del mandoble desde su carril.';
}
function sweepEligible(){
  const duelFoe=sweepDuelFoe();
  return sweep.foes.filter(f=>(f.id===sweep.active?health:f.hp)>0&&baseDistance(hero.home,f.cell)<=1&&(!duelFoe||duelFoe.id===f.id)).map(f=>f.id);
}
function validSweepDeclaration(paid){
  if(paid.length!==2||paid.some(i=>!sweepEligible().includes(sweep.pledges.get(i)))){
    benchNote('El mandoble necesita dos dados de acción en peanas a su alcance.');return false;
  }
  return true;
}
function captureSweepAttack(a){
  a.tableSweep=true;
  sweep.attack={results:[],rollsDone:false,impactAt:null,offeredCritical:null};
  for(const i of a.paid)addSweepResult(looseDice[i],'Acción',sweep.pledges.get(i));
}
function addSweepResult(die,origin,target=null,root=null){
  const results=sweep.attack.results,r={id:results.length,die,origin,target,root,value:die.value};
  results.push(r);
  if(origin==='Acción')holdSweepSeat(die);
  if(root!=null&&!freeSweepCriticals){
    const parent=results[root].die;
    const foeId=sweepRecipient(r,results,freeSweepCriticals);
    seatSweepResult(r,foeId,null,foeId==null?{...parent.body.position,r:parent.size}:null);
    if(heldDie?.strikeModels?.has(parent))joinSweepGrip(heldDie,r);
  }
  return r.id;
}
function sweepLooseResults(){
  return sweep?.attack?.results.filter(r=>r.origin!=='Acción'&&sweepStrikeId(r,freeSweepCriticals)===r.id)||[];
}
function sweepResultsOnMap(){return sweep?.attack?.results||sweep?.sequence?.results||[];}
function sweepPieces(){return sweepResultsOnMap().map(r=>r.die);}
function beginSweepGrip(h){
  const results=sweep.attack.results,id=sweepStrikeId(results[h.index],freeSweepCriticals);
  h.strikeModels=new Map([[h.source,h.models[0]]]);
  for(const r of results)if(r.die!==h.source&&sweepStrikeId(r,freeSweepCriticals)===id)joinSweepGrip(h,r);
}
function joinSweepGrip(h,r){
  const d=r.die,v=diePose(d),level=settlingDice.get(d)?.level||d.body.quaternion;
  const m=shapeOf(d.sides,d.finish,r.value,level,v,d.size);
  m.q=v.q.clone();m.scale=v.scale;m.floor=restingHeight(d,level);
  // Un pequeño abanico deja las dos caras a la vista a un lado del dedo.
  const n=h.models.length-1,side=tablePoint(h.latest).x<view.w/2?1:-1;
  const angle=(side===1?-.4:Math.PI+.4)+n%6*tau/6;
  const gap=(2*Math.max(d.size,h.source.size)+.055)*(1+Math.floor(n/6));
  const offset=oriented(Math.cos(angle)*gap,Math.sin(angle)*gap);
  m.dx=offset.x;m.dy=offset.y;
  settlingDice.delete(d);removeBody(d.body);tableDiceBodies.delete(d);
  h.models.push(m);h.strikeModels.set(d,m);
}
function returnSweepGrip(h){
  for(const [d,m] of h.strikeModels){
    m.level=d.body.quaternion.clone();m.floor=d.body.position.z;m.vz=Math.min(0,m.vz);
    settlingDice.set(d,m);
  }
  visualDirty=true;
}
function holdSweepSeat(d){
  if(d.sweepSeated)return;
  d.sweepSeated=true;
  const b=d.body;b.type=C.Body.KINEMATIC;b.updateMassProperties();
  b.velocity.setZero();b.angularVelocity.setZero();b.force.setZero();b.torque.setZero();
}
function freeSweepSeat(d){
  if(!d.sweepSeated)return;
  d.sweepSeated=false;d.body.type=C.Body.DYNAMIC;d.body.updateMassProperties();
  d.body.aabbNeedsUpdate=true;d.body.wakeUp();
}
function sweepResultAt(p,touch,top){
  const results=sweep.attack.results.filter(r=>r.origin!=='Acción');
  const exact=results.find(r=>r.die.body===top?.body);
  if(exact)return exact;
  if(top?.body.tableKey||top?.body.sheetName||top?.body.tableDie||top?.body.tableRole)return null;
  let nearest=null,dist=Infinity;
  for(const r of results){
    const gap=distance(p,screenOfDie(r.die));
    if(gap<=Math.max(touch?22:10,view.tile*r.die.size)&&gap<dist){dist=gap;nearest=r;}
  }
  return nearest;
}
function seatSweepResult(r,id,model=null,looseCenter=null){
  const d=r.die,v=diePose(d),base=looseCenter||(id===sweep.active?atRest('foe'):sweepOtherPose());
  const hand={source:d,models:[model||shapeOf(d.sides,d.finish,r.value,v.q,v,d.size)]};
  const obstacles=[...new Set([...sweepPieces(),...visibleStock(),...gearOnMap(),...resultDice()])]
    .filter(other=>other!==d).map(other=>({...other.body.position,r:other.size}));
  for(const f of sweep.foes)if(f.hp&&f.id!==id)obstacles.push({...((f.id===sweep.active)?atRest('foe'):sweepOtherPose()),r:radius*coinScale('foe')});
  obstacles.push({...atRest('hero'),r:radius*coinScale('hero')});
  const side=project(base.x,base.y).x<project(hero.x,hero.y).x?-1:1;
  const outward=oriented(side,.55),start=Math.atan2(outward.y,outward.x);
  const rim=(looseCenter?looseCenter.r:radius*coinScale('foe'))+d.size+.055;
  let goal=base,best=-Infinity;
  // Se ocupa primero el canto exterior. Si ya está lleno, el siguiente círculo.
  search:for(let ring=0;ring<=Math.min(5,1+Math.ceil(obstacles.length/8));ring++){
    const radiusNow=rim+ring*(d.size*2+.07),steps=Math.max(12,Math.ceil(tau*radiusNow/(d.size*1.6)));
    for(let i=0;i<steps;i++){
      const angle=start+(i%2?1:-1)*Math.ceil(i/2)*tau/steps;
      const p={x:base.x+Math.cos(angle)*radiusNow,y:base.y+Math.sin(angle)*radiusNow};
      if(p.x<-.13||p.y<-.13||p.x>columns-.87||p.y>rows-.87)continue;
      const roomLeft=obstacles.reduce((min,o)=>Math.min(min,distance(o,p)-o.r-d.size),1);
      if(roomLeft>best){goal=p;best=roomLeft;}
      if(roomLeft>.045){goal=p;break search;}
    }
  }
  if(id==null)freeSweepSeat(d);else holdSweepSeat(d);
  removeBody(d.body);tableDiceBodies.delete(d);d.body.velocity.setZero();d.body.angularVelocity.setZero();
  setDown(hand,goal);
}
function placeSweepResult(h,client){
  const a=sweep.attack,picked=a?.results[h.index];if(!picked||picked.die!==h.source)return;
  const root=a.results[sweepStrikeId(picked,freeSweepCriticals)];
  const family=a.results.filter(r=>r!==picked&&sweepStrikeId(r,freeSweepCriticals)===root.id);
  const p=tablePoint(client),onSheet=rectHits(weaponMat,client)||drawerPointHits(client);
  const f=!onSheet&&sweepFoeAt(sweepTargetAt(p));
  if(f&&sweepEligible().includes(f.id)){
    a.practice=false;a.offeredCritical=null;
    root.target=f.id;seatSweepResult(picked,f.id,h.models[0]);
    for(const r of family)seatSweepResult(r,f.id,h.strikeModels.get(r.die));
    sweep.pulse={id:f.id,age:0};benchMessage='';
    soundOfDie('stone',.36,picked.die.body,null,roomDiePan(picked.die.body.position));
    announce(picked.origin+' · '+picked.value+' sobre '+f.name+'.');
  }else if(!f&&!onSheet&&!overCoin(p,'hero')&&valid(ground(p.x,p.y))){
    a.practice=false;a.offeredCritical=null;
    root.target=null;freeSweepSeat(picked.die);placeActionDie(h,client,false);benchMessage='';
    for(const r of family)seatSweepResult(r,null,h.strikeModels.get(r.die),{...picked.die.body.position,r:picked.die.size});
  }else{
    returnSweepGrip(h);
    benchNote(f?(sweepInDuel()?'En Duelo, lleva el dado a '+sweepDuelFoe().name+'.':f.name+' está fuera de alcance.'):'Deja el dado en las losas o sobre una peana enemiga.');
  }
  trySweepImpact();paintHud();
}
function finishSweepRolls(){
  const a=sweep.attack,last=a.results.at(-1);
  // Si los dos golpes ya estaban colocados antes de que aterrizara el crítico,
  // la siguiente colocación del jugador decide el impacto, a su propio ritmo.
  if(last?.origin==='Crítico'&&!freeSweepCriticals&&sweepReady(sweepEligible(),a.results,freeSweepCriticals))a.offeredCritical=last.id;
  a.rollsDone=true;trySweepImpact();phase('strikeDice');
}
function trySweepImpact(){
  const a=sweep.attack;if(!a)return;
  const ready=a.rollsDone&&a.offeredCritical==null&&heldDie?.kind!=='strike'&&sweepReady(sweepEligible(),a.results,freeSweepCriticals);
  a.impactAt=ready?elapsed+(reduced.matches?.06:.29):null;
  visualDirty=true;
}
function startSweepImpact(){
  const a=sweep.attack,groups=sweepGroups(sweepEligible(),a.results,freeSweepCriticals)
    .map(g=>({id:g.id,pressure:g.pressure,values:g.dice.map(r=>r.value)}));
  recordFury(room.pending);clearEnemyRolls();
  sweep.sequence={groups,index:0,results:a.results};sweep.attack=null;benchMessage='';
  nextSweepPortion();
}
function collectSweepDice(id){
  const seq=sweep.sequence;if(!seq)return;
  const rect=canvas.getBoundingClientRect();
  seq.results=seq.results.filter(r=>{
    if(sweepRecipient(r,seq.results,freeSweepCriticals)!==id)return true;
    if(r.origin==='Acción'){
      const p=screenOfDie(r.die);paidOrigins.set(r.die.index,{x:p.x+rect.left,y:p.y+rect.top});
    }
    freeSweepSeat(r.die);return false;
  });
}
function nextSweepPortion(){
  const seq=sweep.sequence,g=seq.groups[seq.index++],f=sweep.foes[g.id];focusSweepFoe(f.id);
  room.pending={attacker:'hero',defender:'foe',paid:[],base:g.pressure,rolls:[],weaponName:'Mandoble',
    sweepPortion:{id:f.id,name:f.name,values:g.values},furyResolved:true};
  if(room.foeAction&&g.pressure>=health*5){
    room.foeAction=false;saveSweepFoe();
    rollOnTable(f.name+' se defiende · d4',g.pressure+' de Presión contra CD 5.',
      [{sides:4,finish:'rust',...enemyRollSource('Defensa')}],tableGesture(atRest('foe')),(values,dice)=>{
        keepEnemyRoll(dice);resolveBlow(values[0]);
      });
  }else resolveBlow(0);
}
function recordSweepPortion(a){
  sweep.last.push({id:sweep.active,name:a.sweepPortion.name,values:[...a.sweepPortion.values],
    pressure:calcPressure(a),defense:a.defense,cd:5,damage:a.blocks,life:health-a.blocks});
}
function sweepRecap(){
  return sweep.last.map(g=>g.name+(g.damage?' pierde '+g.damage+' de Vida':' contiene el golpe')).join('   /   ');
}
function finishSweepExchange(){
  saveSweepFoe();
  if(sweep.sequence){
    if(sweep.sequence.index<sweep.sequence.groups.length){nextSweepPortion();return true;}
    sweep.sequence=null;room.result=sweepRecap();room.resultDetail='';
  }
  if(sweep.enemyQueue){nextSweepEnemy();return true;}
  if(!health){const live=sweep.foes.find(f=>f.hp);if(live)focusSweepFoe(live.id);}
  return false;
}
function startSweepEnemyTurns(){
  saveSweepFoe();sweep.enemyQueue=sweep.foes.filter(f=>f.hp>0).map(f=>f.id);
  nextSweepEnemy();
}
function nextSweepEnemy(){
  const queue=sweep.enemyQueue;
  while(queue.length){
    const f=sweep.foes[queue.shift()];if(!f.hp)continue;
    focusSweepFoe(f.id);enemyTurn();return;
  }
  sweep.enemyQueue=null;const alive=sweep.foes.find(f=>f.hp>0);
  if(alive&&!health)focusSweepFoe(alive.id);
  phase('roundEnd');
}
function refreshSweepRound(){
  saveSweepFoe();for(const f of sweep.foes)f.action=true;
  sweep.last=[];sweep.pledges.clear();sweep.enemyQueue=null;
}
function endSweepBattle(){
  for(const d of sweepPieces())freeSweepSeat(d);
  sweep.pulse=null;sweep.attack=null;sweep.sequence=null;sweep.enemyQueue=null;
}
function sweepHint(){
  const p=room.phase;
  if(p==='round'){hint('Barrido · lanza los tres dados de Bran.','Mella está herido. Bronce tiene sus cinco bloques de vida.');return true;}
  if(sweep.attack&&(p==='weaponDice'||p==='strikeDice')){
    const waiting=sweepLooseResults().filter(r=>r.target==null);
    if(sweep.attack.impactAt!=null){hint('','');return true;}
    if(sweep.attack.practice){hint('Lleva el dado rojo de Crítico de Mella a Bronce.','');return true;}
    if(sweep.attack.offeredCritical!=null){
      hint('Lleva el dado de Crítico a '+sweepEligible().map(id=>sweep.foes[id].name).join(' o a ')+'.','');return true;
    }
    if(p==='weaponDice')hint(waiting.length?'Lleva el d8 a un goblin o lanza el otro.':'Lanza el segundo d8 del mandoble.','');
    else hint(waiting.length===1?'Lleva el último dado al goblin que quieras golpear.':'Coge cada dado que ha caído y déjalo sobre un goblin.','');
    return true;
  }
  if(p==='turn'&&room.bench.intent==='attack'&&handWeapons().includes('greatsword')){
    hint(sweepPledgeHint(),'');return true;
  }
  if(p==='turn'&&!room.bench.intent&&!room.selected.size&&handWeapons().includes('greatsword')&&mode==='idle'){
    if(sweep.last.length){hint(sweepRecap(),'Puedes guardar el dado libre para defenderte y ceder el turno.');}
    else if(sweepInDuel())hint('En Duelo · deja dos dados sobre un goblin para atacar.','El mandoble conserva su coste y pierde Barrido.');
    else hint('Deja dos dados de acción sobre los goblins a los que quieras sumar su valor.','Después lanza los dos d8 del mandoble.');
    return true;
  }
  if(p==='over'&&sweep.last.length){
    hint(room.heroHP?'Patio despejado':'Bran ha caído',sweepRecap());return true;
  }
  return false;
}
function sweepBoardDown(e){
  if(mode==='idle'&&!heldDie&&!flight&&room.phase==='turn'){
    const tile=sweepTargetAt(point(e)),f=sweepFoeAt(tile);
    if(f&&!canPickTableObject(point(e))){focusSweepFoe(f.id);paintHud();benchNote(f.owner.name+' · Vida '+health+'/5 · CD 5 · '+(room.foeAction?'acción disponible':'acción gastada'));e.preventDefault();return true;}
  }
  return false;
}
function sweepSummary(){
  const a=sweep.attack,results=a?.results||[];
  return {goblins:sweep.foes.map(f=>({id:f.id,nombre:f.name,vida:f.id===sweep.active?health:f.hp,accion:f.id===sweep.active?room.foeAction:f.action,cd:5,screen:sweepTokenPoint(f)})),
    alcance:sweepEligible(),marcados:[...new Set(sweep.pledges.values())],actual:sweep.active,tiradaCompleta:!!a?.rollsDone,
    criticos:freeSweepCriticals?'libres':'vinculados',enMano:heldDie?.kind==='strike'?heldDie.index:null,
    resultados:results.map(r=>({id:r.id,origen:r.origin,caras:r.die.sides,valor:r.value,material:r.die.finish,
      caraSuperior:reading({sides:r.die.sides,body:{quaternion:(heldModelFor(r.die)||diePose(r.die)).q}}).value,
      objetivo:sweepRecipient(r,results,freeSweepCriticals),raiz:r.root,
      movible:r.origin!=='Acción',screen:screenOfDie(r.die)})),ultimo:sweep.last};
}
