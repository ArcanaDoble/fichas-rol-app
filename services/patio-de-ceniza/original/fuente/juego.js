const $ = id => document.getElementById(id);
const playerView = document.body.hasAttribute('data-jugador') || /(?:^|\/)Jugador\.html$/i.test(location.pathname) || new URLSearchParams(location.search).get('vista')==='jugador';
const fitTable = document.body.hasAttribute('data-encaje');
const partidaDirigida = document.body.hasAttribute('data-direccion');
const masterPrototype = partidaDirigida && !/\/Jugador\.html$/i.test(location.pathname);
document.body.toggleAttribute('data-ficha-manual',masterPrototype);
const sweepVariant = fitTable && !partidaDirigida && new URLSearchParams(location.search).get('prueba') === 'barrido';
const canvas = $('board');
let camaraMapa=null;
const tableMagnification=()=>camaraMapa?.scale||1;
const screenPoint=p=>camaraMapa?camaraMapa.screen(p):p;
// #board conserva toda la superficie táctil. El dibujo móvil ocupa sólo las losas visibles.
const actors=fitTable?document.createElement('canvas'):canvas;
const ctx = actors.getContext('2d',{alpha:false});
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t*t*(3-2*t);
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const copy = p => ({x:p.x,y:p.y});
const radius = .423;
const foeCell = {x:4, y:1};
let impactDirection={x:1,y:0};
const hero = {}, foe = {};
const view = {};
let mode, pointer, keyboard, destination, aim, attack, health, elapsed, fracture, shake, damageAge;
let particles = [], hover = false, encounter = 0, lastFrame = 0;
let clockAccum = 0, ready = false, visualDirty = true, audioNoise;
const portraits = {};
const backdrop = document.createElement('canvas');
const layer = backdrop.getContext('2d');
const resting = () => ({z:0,vx:0,vy:0,vz:0,leanX:0,leanY:0});
const valid = p => p.x >= -.5 && p.x < columns-.5 && p.y >= -.5 && p.y < rows-.5;
const cell = p => ({x:Math.round(p.x),y:Math.round(p.y)});
const isEnemy = p => health > 0 && insideBase(p,foeCell,'foe');
const announce = text => { $('report').textContent = text; };
function hint(title,detail) {
  if($('hint-title').textContent!==title){$('hint-title').textContent=title;visualDirty=true;}
  if($('hint-detail').textContent!==detail)$('hint-detail').textContent=detail;
}

function clearGrab(){
  const id=pointer; pointer=null; keyboard=false;
  if(id!=null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  canvas.style.cursor=hover?'grab':'default';
}
function reset(){
  if(playerView)clearPlayerPress();
  clearGrab();
  Object.assign(foeCell,initialGoblin);
  Object.assign(hero,resting(),initialHero,{home:copy(initialHero)});
  Object.assign(foe,resting(),foeCell);
  health=5;mode='idle';destination=null;attack=null;aim=null;
  elapsed=0;clearFractures();shake=0;damageAge=10;particles=[];encounter++;visualDirty=true;
  newRoom();mirrorPose();paintHud();
  if(fitTable&&ready&&!partidaDirigida)startTablePractice();
}
function oriented(x,y){return view.portrait?{x:-y,y:-x}:{x,y};}
function project(x,y,z=0){
  let c=view.portrait?rows-1-y:x, r=view.portrait?columns-1-x:y;
  return {x:view.left+(c+.5)*view.tile, y:view.top+(r+.5)*view.tile*view.q-z*view.tile*view.lift};
}
function ground(sx,sy){
  const c=(sx-view.left)/view.tile-.5, r=(sy-view.top)/(view.tile*view.q)-.5;
  return view.portrait?{x:columns-1-r,y:rows-1-c}:{x:c,y:r};
}
function resize(){
  const w=canvas.clientWidth, h=canvas.clientHeight;
  if(!w||!h)return;
  const shortPhone=fitTable&&w<=620&&h<660;
  // En un plano ilustrado el norte y los rótulos conservan su orientación en ambos puestos.
  const portrait=window.innerWidth<601 && window.innerHeight>window.innerWidth&&!shortPhone&&document.body.dataset.cartografia!=='ilustrado', compact=h<350 && !portrait;
  const cols=portrait?rows:columns,screenRows=portrait?columns:rows,q=.83;
  const showSheet=document.body.dataset.mostrador!=='libre';
  const furniture=partidaDirigida&&showSheet?fitSharedFurniture(w,h,cols,screenRows,q):null;
  const deskScale=furniture?.scale??(fitTable?largeTableScale(w,h):1);
  const bench=fitTable&&!partidaDirigida?measureBench(w,h,deskScale):{right:0,bottom:partidaDirigida?85:0};
  const arenaW=furniture?.arenaW??w-bench.right,arenaH=furniture?.arenaH??h-bench.bottom;
  const nativeDpr=Math.min(devicePixelRatio||1,2);
  const dpr=fitTable?Math.min(nativeDpr,Math.max(1,Math.sqrt(4200000/Math.max(1,w*h)))):nativeDpr;
  if(view.w===w&&view.height===h&&view.dpr===dpr&&view.portrait===portrait&&view.arenaW===arenaW&&view.arenaH===arenaH&&view.cols===(portrait?rows:columns)&&view.rows===(portrait?columns:rows))return;
  if(view.portrait!==undefined&&portrait!==view.portrait)reorientRoomDice();
  const boardWidth=arenaW;
  const topRoom=fitTable?(shortPhone?55:h<460?51:67):playerView?(h<490&&!portrait?48:72):compact?15:clamp(h*.18,76,138), bottomRoom=fitTable?(shortPhone?51:h<460?53:73):playerView?(h<490&&!portrait?58:86):compact?16:clamp(h*.08,26,60);
  const topGap=topRoom*deskScale,bottomGap=bottomRoom*deskScale;
  const tile=furniture?.tile??Math.max(1,Math.min(bench.pitch??Infinity,(boardWidth*(shortPhone?.91:portrait?(playerView?.91:.895):.72))/cols,(arenaH-topGap-bottomGap)/(screenRows*q),(portrait?140:174)*deskScale));
  Object.assign(view,{w,height:h,arenaW,arenaH,q,portrait,cols,rows:screenRows,tile,deskScale,furniture,lift:Math.sqrt(1-q*q),
    left:furniture?.left??(boardWidth-cols*tile)/2,top:furniture?.top??topGap+(arenaH-topGap-bottomGap-screenRows*tile*q)/2});
  view.dpr=dpr;
  if(playerView){
    const style=$('scene').style;
    const bottom=view.top+view.tile*screenRows*q;
    const gearY=view.gearY=Math.min(arenaH-Math.max(28*deskScale,view.tile*dieSize(8)+4*deskScale),bottom+Math.max(37*deskScale,view.tile*.36));
    style.setProperty('--gear-y',gearY+'px');
    style.setProperty('--note-y',Math.max(39*deskScale,view.top-12*deskScale)+'px');
    const tray=trayLayout();
    style.setProperty('--gear-margin',Math.max(6,Math.min(view.left,(w-tray.w)/2-70))+'px');
    style.setProperty('--pitch',tray.pitch+'px');
    style.setProperty('--weapon-y',(view.top-Math.max(20,view.tile*.25)-gearY)+'px');
    style.setProperty('--weapon-x',(view.tile*view.cols*.38)+'px');
    if(fitTable){
      syncBenchDimensions();
      invalidateClassFace();layoutBench(arenaW,arenaH);
    }
    drawRackDice();
    if(fitTable)layoutTableFurniture();
  }
  canvas.width=fitTable?1:Math.round(w*dpr);canvas.height=fitTable?1:Math.round(h*dpr);
  if(!fitTable){backdrop.width=canvas.width;backdrop.height=canvas.height;layer.setTransform(dpr,0,0,dpr,0,0);}
  if(camaraMapa)camaraMapa.resized();
  paintFloor();visualDirty=true;
  if(mode==='idle'&&room&&!partidaDirigida)mirrorPose();
  if(ready)render();
}
function tone(type,from,to,duration,volume,delay=0){
  if(!soundOn||audioCtx?.state!=='running') return;
  const t=audioCtx.currentTime+delay, osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.006);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(gain).connect(audioCtx.destination);osc.start(t);osc.stop(t+duration+.01);
}
function strikeSound(){
  tone('sine',145,38,.23,.28);tone('triangle',590,115,.115,.11);
  if(!soundOn||audioCtx?.state!=='running')return;
  if(!audioNoise){
    audioNoise=audioCtx.createBuffer(1,Math.ceil(audioCtx.sampleRate*.15),audioCtx.sampleRate);
    const data=audioNoise.getChannelData(0);for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
  }
  const src=audioCtx.createBufferSource(),g=audioCtx.createGain(),f=audioCtx.createBiquadFilter(),t=audioCtx.currentTime;
  src.buffer=audioNoise;f.type='lowpass';f.frequency.setValueAtTime(2100,t);f.frequency.exponentialRampToValueAtTime(120,t+.14);
  g.gain.setValueAtTime(.20,t);g.gain.exponentialRampToValueAtTime(.0001,t+.14);
  src.connect(f).connect(g).connect(audioCtx.destination);src.start();src.stop(t+.15);
}
let tokenGrabOffset={x:0,y:0};
function liftPawn(body){
  audioStart();tone('sine',340,500,.065,.065);body.vz=1.85;
}
function startGrab(id,contact=null){
  if(mode!=='idle'||(room.phase!=='turn'&&!(playerView&&armedStrike())))return;
  pointer=id;keyboard=id===null;latched=false;destination=atRest('hero');aim=copy(hero.home);
  tokenGrabOffset=contact?{x:contact.x-hero.x,y:contact.y-hero.y}:{x:0,y:0};
  liftPawn(hero);mode='drag';canvas.style.cursor='grabbing';targetKind='move';previewKind='';
  paintHud();if(playerView)return;hint('Ficha en el aire',keyboard?'Flechas para apuntar · Intro para soltar · D para entrar en Duelo.':'Suelta en los anillos para entrar en Duelo o en el retrato para atacar.');
}
function beginLanding(target){
  clearGrab();latched=false;hero.home=copy(target);destination=atRest('hero');
  aim=null;mode='landing';hero.vz=Math.min(hero.vz,-.2);visualDirty=true;
}
function cancel(){
  if(mode==='drag'){beginLanding(hero.home);paintHud();}
}
function aimAt(p,spot){
  visualDirty=true;
  destination={x:clamp(p.x,-1,columns),y:clamp(p.y,-1,rows)};
  if(playerView){
    const under=cell(p),half=(footprint('hero')-1)/2;
    if(sweepVariant){const other=sweepFoeAt(under);if(other)focusSweepFoe(other.id);}
    const center=spot?{x:p.x-tokenGrabOffset.x,y:p.y-tokenGrabOffset.y}:p;
    const anchor=spot?cell({x:center.x-half,y:center.y-half}):under;
    if(spot)destination=center;
    const foeHit=health&&(isEnemy(under)||(spot&&overCoin(spot,'foe')));
    targetKind=foeHit&&armedStrike()?'attack':'move';
    aim=valid(p)?(targetKind==='attack'?copy(foeCell):foeHit&&!standardPair()?nearestContact(p):anchor):null;
    if(!spot&&aim)destination=baseCenter(aim,'hero');
    if(foeHit&&!standardPair()&&targetKind==='move'&&aim)destination=baseCenter(aim,'hero');
    if(standardPair()&&previewDuel())destination=duelSeat('hero');
    previewPlayerAim(aim);return;
  }
  const mark=spot&&health>0&&overDuelMark(spot);
  const portrait=spot&&!mark&&health>0&&overCoin(spot,'foe');
  aim=portrait||mark?copy(foeCell):valid(p)?cell(p):null;
  targetKind=aim&&isEnemy(aim)&&(!spot||portrait)?'attack':'move';
  const dist=aim?gap(hero.home,aim):0;
  const label=!aim?'Fuera del tablero':targetKind==='attack'?(canAttack()?'Atacar desde aquí':'Ataque no disponible'):
    dist>room.steps?(room.selected.size&&dist<=room.steps+selectedTotal()?'Sprint · '+stepsText(dist):'Sin movimiento suficiente'):isEnemy(aim)&&!duel()?'Entrar en Duelo':dist?'Mover · '+stepsText(dist):'Volver al origen';
  if(label!==previewKind){previewKind=label;hint(label,targetKind==='attack'?'El alcance se mide desde la casilla de __HERO__.':'Suelta para elegir el destino.');}
}
function drop(p,kind){
  if(mode!=='drag')return;
  const next=aim?copy(aim):!playerView&&valid(p)?cell(p):null;beginLanding(hero.home);
  if(!next){paintHud();return;}
  if(playerView&&kind==='attack'&&armedStrike()){
    commitAttack(tableGesture(foeCell));return;
  }
  if(playerView&&room.phase==='pay'){paintHud();return;}
  if(playerView&&!legalBase(next)){paintHud();return;}
  if(isEnemy(next)&&standardPair()){
    if(playerView&&duel()){paintHud();return;}
    if(kind==='attack'||duel()){declareAttack();return;}
    if(canEnter()){commitMove(next);return;}
  }
  if(!moveCost(next)){paintHud();return;}
  if(moveCost(next)>room.steps&&room.selected.size&&moveCost(next)<=room.steps+selectedTotal()){sprintTo(next);return;}
  if(moveCost(next)>room.steps){room.result='Destino fuera del movimiento disponible';room.resultDetail='';paintHud();return;}
  commitMove(next);
}
function launchBlow(a){
  const source=a.attacker==='hero'?hero:foe,other=a.defender==='hero'?hero:foe;
  const origin=atRest(a.attacker),end=atRest(a.defender);
  const dx=end.x-origin.x,dy=end.y-origin.y,len=Math.hypot(dx,dy)||1;
  Object.assign(source,resting(),origin);Object.assign(other,resting(),end);
  const scale=coinScale(a.attacker);attack={source,other,origin,end,scale,dir:{x:dx/len,y:dy/len},t:0,hit:false};
  mode='attack';aim=null;
}
function impact(){
  const a=room.pending,d=attack.dir,victim=attack.other;
  impactDirection=copy(d);attack.hit=true;damageAge=0;
  feedback={role:a.defender,blocks:a.blocks,position:copy(attack.end),scale:coinScale(a.defender)};
  if(a.defender==='hero')room.heroHP-=a.blocks;else health-=a.blocks;
  if(fitTable)benchImpact(a);
  shake=reduced.matches?0:(a.blocks?1:.3);
  victim.vx=d.x*(a.blocks?3.6:1);victim.vy=d.y*(a.blocks?3.6:1);victim.vz=.9;victim.z=.028;
  if(playerView&&a.defender==='hero')room.lastDefense='Presión '+calcPressure(a)+' − defensa '+a.defense+' · Vida '+room.heroHP+'/'+heroMax;
  if(a.blocks)strikeSound();else{tone('triangle',750,260,.14,.11);tone('sine',1130,525,.12,.045);}
  if(health===0){
    beginFracture(d,attack.end,coinScale('foe'));
    dropRoomLoot(attack.end,a.practiceLoot);
  }else if(fitTable&&room.heroHP===0){
    beginFracture(d,attack.end,coinScale('hero'),portraits.hero,'hero');
  }
  if(!reduced.matches){
    const count=a.blocks?15:6;
    for(let i=0;i<count;i++){const angle=i*2.39996,speed=.7+(i%5)*.63;
      particles.push({x:attack.end.x-d.x*.30*attack.scale,y:attack.end.y-d.y*.30*attack.scale,z:.16,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,vz:1+(i%4)*.78,life:.28+.045*(i%6),age:0});}
  }
  paintHud();announce(playerView?playerBlowResult(a):a.description);
}
function springAxis(body,axis,goal,k,c,dt){
  const v='v'+axis;body[v]+=((goal-body[axis])*k-body[v]*c)*dt;body[axis]+=body[v]*dt;
}
function fall(body,dt,rebound){
  if(body.z===0 && body.vz===0)return;
  body.vz-=17*dt;body.z+=body.vz*dt;
  if(body.z<=0){body.z=0;body.vz=body.vz<-.85?-body.vz*rebound:0;}
}
const blowContactTime=.255;
function placeBlowSource(a,separation){
  const b=a.source,d=a.dir;
  const t=a.t,back={x:a.origin.x-d.x*.25*a.scale,y:a.origin.y-d.y*.25*a.scale};
  const hit={x:a.end.x-d.x*separation,y:a.end.y-d.y*separation};
  if(t<.16){const u=ease(t/.16);b.x=mix(a.origin.x,back.x,u);b.y=mix(a.origin.y,back.y,u);b.z=.70*u;}
  else if(t<blowContactTime){const u=((t-.16)/.095)**2;b.x=mix(back.x,hit.x,u);b.y=mix(back.y,hit.y,u);b.z=mix(.70,.065,u);}
  else{
    const u=clamp((t-.33)/.29,0,1);
    b.x=mix(hit.x,a.origin.x,ease(u));b.y=mix(hit.y,a.origin.y,ease(u));b.z=.065*(1-u)+Math.sin(Math.PI*u)*.30;
    if(u===1)return true;
  }
  b.leanX=d.x*(t<blowContactTime?-.25:.10);b.leanY=d.y*(t<blowContactTime?-.25:.10);
  return false;
}
function attackStep(dt){
  if(fitTable&&room.pending?.thrown){stepThrownHit(dt);return;}
  const a=attack;
  a.t+=dt*(reduced.matches?1.9:1);
  if(!a.hit&&a.t>=blowContactTime)impact();
  const separation=playerView?.86*radius*(sizes.hero+sizes.foe):.75*a.scale;
  if(placeBlowSource(a,separation)){mode='idle';attack=null;mirrorPose();afterBlow();return;}
  if(a.t>.32){
    springAxis(a.other,'x',a.end.x,135,14,dt);springAxis(a.other,'y',a.end.y,135,14,dt);fall(a.other,dt,.17);
  }
}
const pawnLift=()=>reduced.matches?.24:.48;
function pawnInHandAt(body,target,lift=pawnLift()){
  return body.x===target.x&&body.y===target.y&&body.z===lift&&
    !body.vx&&!body.vy&&!body.vz&&!body.leanX&&!body.leanY;
}
// Una peana conserva su peso, su punto de agarre y su caída en cualquier puesto.
function stepPawn(body,target,held,dt,lift=pawnLift()){
  if(held&&pawnInHandAt(body,target,lift))return true;
  springAxis(body,'x',target.x,held?330:220,held?29:24,dt);
  springAxis(body,'y',target.y,held?330:220,held?29:24,dt);
  if(held)springAxis(body,'z',lift,250,24,dt);
  else{
    const before=body.z;fall(body,dt,reduced.matches?0:.22);
    if(before>0&&body.z===0)tone('sine',135,57,.10,.065);
    if(body.z===0&&Math.hypot(body.vx,body.vy)<.07&&distance(body,target)<.012){
      Object.assign(body,resting(),copy(target));return true;
    }
  }
  const k=1-Math.exp(-16*dt);
  body.leanX=mix(body.leanX,clamp(body.vx*.06,-.42,.42),k);
  body.leanY=mix(body.leanY,clamp(body.vy*.06,-.42,.42),k);
  if(held){
    // Apaga el muelle al llegar a una fracción de píxel, conservando el agarre.
    const tolerance=.20/Math.max(1,view.tile*tableMagnification()*Math.max(1,body.tamano??1));
    if(Math.hypot(body.x-target.x,body.y-target.y,body.z-lift,body.leanX,body.leanY)<tolerance&&
       Math.hypot(body.vx,body.vy,body.vz)<.015){
      Object.assign(body,resting(),copy(target),{z:lift});return true;
    }
  }
  return false;
}
function update(dt){
  if(partidaDirigida)direccion.paso(dt);
  stepDice(dt);animateGrip(dt);if(playerView)stepReserve(dt);stepLoot(dt);
  if(partidaDirigida)bancoDados.paso(dt);
  if(fitTable)stepMaterialWorld(dt);elapsed+=dt;damageAge+=dt;shake=Math.max(0,shake-dt*6.9);
  if(partidaDirigida){camaraMapa.carryAtEdge(dt);finishReleasedDie(dt);}
  if(masterPrototype){spentTray.step(dt);finishReleasedSlab(dt);}
  stepFractures(dt);
  if(partidaDirigida){piezasDirigidas.paso(dt);return;}
  if(fitTable)stepGuard(dt);
  if(mode==='drag' || mode==='landing'){
    const held=mode==='drag';
    if(stepPawn(hero,destination,held,dt)&&!held){mode='idle';paintHud();}
  }else if(mode==='attack')attackStep(dt);
  else if(fitTable&&hero.z>0){fall(hero,dt,reduced.matches?0:.22);visualDirty=true;}
  if(mode!=='attack'){
    const pos=playerView&&standardPair()&&previewDuel()?duelSeat('foe'):atRest('foe');springAxis(foe,'x',pos.x,170,22,dt);springAxis(foe,'y',pos.y,170,22,dt);fall(foe,dt,.18);
    foe.leanX=clamp(foe.vx*.10,-.5,.5);foe.leanY=clamp(foe.vy*.10,-.5,.5);
  }
  if(sweepVariant)stepSweep(dt);
  for(const p of particles){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=10*dt;}
  particles=particles.filter(p=>p.age<p.life);
}
function stepTime(ms){
  clockAccum+=ms/1000;
  const dt=1/120;while(clockAccum+1e-9>=dt){update(dt);clockAccum-=dt;}
}
function rawBoardPoint(x,y){const b=canvas.getBoundingClientRect();return {x:x-b.left,y:y-b.top};}
function tableScreen(x,y,z=0){return screenPoint(project(x,y,z));}
function point(e){return tablePoint({x:e.clientX,y:e.clientY});}
function overCoin(p,role){
  const b=role==='hero'?hero:foe,c=project(b.x,b.y,.13*coinScale(role)),r=Math.max(16/(partidaDirigida?camaraMapa.scale:1),view.tile*radius*coinScale(role));
  return ((p.x-c.x)/r)**2+((p.y-c.y)/(r*view.q+2))**2<=1;
}
let grip={x:0,y:0};
function hitGround(e){const p=point(e);return ground(p.x,p.y);}
canvas.addEventListener('pointerdown',e=>{
  if(!ready||e.button!==0||!e.isPrimary)return;
  if(partidaDirigida){direccion.bajar(e);return;}
  if(sweepVariant&&sweepBoardDown(e))return;
  const p=point(e);canvas.dataset.input='pointer';
  if(playerView&&playerBoardDown(e)){e.preventDefault();return;}
  if(!(playerView&&mode==='drag')&&boardAction(e)){e.preventDefault();return;}
  if(mode==='drag'&&latched){e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(e.pointerId);downPoint=null;return;}
  if(mode!=='idle'||room.phase!=='turn'||!overCoin(p,'hero'))return;
  e.preventDefault();canvas.focus({preventScroll:true});downPoint=p;
  const c=project(hero.x,hero.y);grip={x:p.x-c.x,y:p.y-c.y};
  canvas.setPointerCapture(e.pointerId);startGrab(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(partidaDirigida){direccion.mover(e);return;}
  if(playerView)movePlayerPress(e);
  if(mode==='drag' && (pointer===e.pointerId||(latched&&pointer==null&&e.isPrimary)))aimAt(hitGround(e),point(e));
  else if(e.isPrimary && mode==='idle'){
    const p=point(e);
    hover=canPickTableObject(p)||fitTable&&guard&&distance(p,markerPoint())<=Math.max(22,markerSize())||room.phase==='turn'&&overCoin(p,'hero');
    canvas.style.cursor=(canTryLoot()||playerView&&room.phase==='turn')&&overCoin(p,'foe')?'pointer':hover?'grab':playerView&&overCoin(p,'hero')?'pointer':'default';
  }
});
canvas.addEventListener('pointerup',e=>{
  if(partidaDirigida){direccion.soltar(e);return;}
  if(playerView&&endPlayerPress(e))return;
  if(mode!=='drag'||pointer!==e.pointerId)return;
  if(!latched&&downPoint&&distance(point(e),downPoint)<5){
    clearGrab();keyboard=false;latched=true;downPoint=null;canvas.style.cursor='grabbing';
    if(playerView)paintPlayerHud();else hint('Elige un destino','Toca o haz clic en una losa o en el retrato del goblin.');return;
  }
  const p=hitGround(e);aimAt(p,point(e));
  drop(p,targetKind);
});
for(const name of ['lostpointercapture','pointercancel'])canvas.addEventListener(name,e=>{if(playerView&&playerPress?.id===e.pointerId)playerPress=null;if(e.pointerId===pointer)cancel();});
canvas.addEventListener('pointerleave',()=>{hover=false;});
window.addEventListener('blur',()=>{if(playerView)clearPlayerPress();cancel();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(playerView)clearPlayerPress();cancel();}lastFrame=0;});
canvas.addEventListener('blur',()=>{if(keyboard||latched)cancel();});
canvas.addEventListener('keydown',e=>{
  if(partidaDirigida){direccion.tecla(e);return;}
  delete canvas.dataset.input;
  if(playerView&&e.key.toLowerCase()==='a'&&!heldDie&&mode==='idle'&&room.phase==='turn'){
    e.preventDefault();if(!e.repeat)declareAttack();return;
  }
  if(handleCarriedKey(e)){e.preventDefault();e.stopPropagation();return;}
  if(e.key==='Escape'){cancel();cancelHand();if(room.phase==='pay')returnTurn();return;}
  if(e.key.toLowerCase()==='d'&&keyboard&&isEnemy(aim||{})&&canEnter()){e.preventDefault();drop(foeCell,'move');return;}
  if(e.key.toLowerCase()==='c'&&room.phase==='surplus'){e.preventDefault();doCounter();return;}
  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const activate=e.key===' '||e.key==='Enter';
  if(e.key==='Enter'&&canTryLoot()){e.preventDefault();if(!e.repeat)strikeForLoot();return;}
  if(activate&&room.phase==='goblinGuard'){e.preventDefault();enemyDefends(false);return;}
  if(activate&&room.phase==='heroGuard'){e.preventDefault();if(!e.repeat){if(fitTable)finishGuard();else heroDefends();}return;}
  if(room.phase==='surplus'){
    room.cursor||=copy(room.pending.defender==='hero'?hero.home:foeCell);
    if(activate){e.preventDefault();relocate(room.cursor);}
    else if(arrows[e.key]){e.preventDefault();const d=oriented(...arrows[e.key]),c={x:room.cursor.x+d.x,y:room.cursor.y+d.y};if(valid(c)){room.cursor=c;visualDirty=true;}}
    return;
  }
  if(activate){e.preventDefault();if(e.repeat)return;
    if(mode==='idle'&&(room.phase==='turn'||playerView&&armedStrike())){startGrab(null);destination=atRest('hero');}
    else if(mode==='drag'&&keyboard)drop(destination,targetKind);return;
  }
  if(!keyboard||!arrows[e.key])return;
  e.preventDefault();const d=oriented(...arrows[e.key]),next={x:(aim||hero.home).x+d.x,y:(aim||hero.home).y+d.y};if(valid(next))aimAt(next,null);
});
document.addEventListener('keydown',e=>{
  if(partidaDirigida)return;
  if(e.key.toLowerCase()==='s'&&!e.repeat&&room.phase==='turn'&&room.selected.size&&mode==='idle'){e.preventDefault();bankSprint();}
  if(e.key==='Escape'){cancelHand();if(room.phase==='pay')returnTurn();}
});
document.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()==='f'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    if(document.fullscreenElement)document.exitFullscreen?.()?.catch(()=>{});
    else document.documentElement.requestFullscreen?.()?.catch(()=>{});
  }
});
$('reset').onclick=$('again').onclick=()=>{reset();canvas.focus({preventScroll:true});};
bindSoundButton(()=>tone('sine',380,540,.10,.05),()=>stopBagSounds());
let fileRole='hero';
for(const role of ['hero','foe'])$('change-'+role).onclick=()=>{fileRole=role;$('portrait-file').value='';$('portrait-file').click();};
function readImage(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=url;});}
function applyPortrait(role,img,artKey){
  const face=portraitMedallion(img,playerView&&role==='hero'?.06:.5,artKey);
  portraits[role]=face;$(role+'-thumb').src=face.toDataURL('image/jpeg',.85);visualDirty=true;
}
$('portrait-file').onchange=async e=>{
  const file=e.target.files[0], role=fileRole;if(!file)return;
  const url=URL.createObjectURL(file);
  try{applyPortrait(role,await readImage(url));announce('Retrato actualizado.');}
  catch{hint('Retrato ilegible','Elige una imagen PNG, JPEG o WebP.');}
  finally{URL.revokeObjectURL(url);}
};
