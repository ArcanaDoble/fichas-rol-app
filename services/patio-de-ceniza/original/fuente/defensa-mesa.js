// El resultado pertenece al dado físico. La presión que le queda pertenece a este intercambio.
const enemyDice=[];
const patioFoe={id:'goblin-del-patio',name:document.querySelector('.foe-panel .name')?.textContent.trim()||'Goblin'};
const guardPractice=new URLSearchParams(location.search).get('prueba')==='defensa';
let guard=null,pressureGrip=null;

function enemyRollSource(use){return {owner:sweepVariant?sweep.foes[sweep.active].owner:patioFoe,use};}
function keepEnemyRoll(dice){
  for(const d of dice){
    d.resultKey='rival'+enemyDice.length;d.pressureLeft=d.value;enemyDice.push(d);
  }
}
function clearEnemyRolls(){
  cancelPressureGrip();
  for(const d of enemyDice){settlingDice.delete(d);tableDiceBodies.delete(d);removeBody(d.body);}
  enemyDice.length=0;guard=null;
}
function enemyDieAvailable(d){return d.pressureLeft>0&&guard?.strike?.target!==d;}
function describeEnemyDie(d){
  const title=d.owner.name+' · '+d.use+' · d'+d.sides+' · resultado '+d.value;
  hint(title+(d.pressureLeft<d.value?' · quedan '+d.pressureLeft:''),'Puedes mover este dado conservando la cara que sacó.');
  if($('report').textContent!==title)announce(title);
}
function startTablePractice(){
  if(sweepVariant&&params.get('ensayo')==='critico'&&room.phase==='round')startCriticalPractice();
  if(guardPractice&&room.phase==='round')castRound(tableGesture(atRest('hero')));
}
function guardTarget(p){
  if(overCoin(p,'hero'))return true;
  return footprint('hero')>1&&insideBase(cell(ground(p.x,p.y)),hero.home,'hero')&&!overCoin(p,'foe');
}
function screenOfDie(d){
  const m=heldModelFor(d)||diePose(d);
  return project(m.x,m.y,m.z);
}
function guardHome(){
  if(guard.home&&guard.portrait===view.portrait)return guard.home;
  const h=atRest('hero'),f=atRest('foe'),p=project(h.x,h.y),other=project(f.x,f.y);
  const s=view.tile,dist=radius*coinScale('hero')+.59;
  const pads=[[.06,1],[-.89,.45],[.92,.39],[-.43,-.9],[.45,-.89]];
  let best=null,score=-Infinity;
  for(const [i,[dx,dy]] of pads.entries()){
    const x=p.x+dx*s*dist,y=p.y+dy*s*dist*view.q;
    const edge=Math.min(x-view.left,view.left+view.cols*s-x,y-view.top,view.top+view.rows*s*view.q-y);
    let rank=Math.min(0,edge-clamp(s*.36,22,46))*8+Math.min(0,Math.hypot(x-other.x,y-other.y)-s*(radius*coinScale('foe')+.45))*4-i;
    for(const d of enemyDice){
      const b=d.body.position,seat=project(b.x,b.y,b.z);
      rank+=Math.min(0,Math.hypot(x-seat.x,y-seat.y)-Math.max(48,s*.90))*5;
    }
    if(rank>score){best={x,y};score=rank;}
  }
  guard.home=ground(best.x,best.y);guard.portrait=view.portrait;return guard.home;
}
function markerSize(){return clamp(view.tile*.32,17,43);}
function markerPoint(){
  if(pressureGrip)return pressureGrip.point;
  let pos=guard.marker||guardHome();
  if(guard.resolved&&!guard.marker){
    const h=atRest('hero'),t=ease(Math.min(1,guard.flip*1.45)),start=guard.release||pos;
    const dx=pos.x-h.x,dy=pos.y-h.y,length=Math.hypot(dx,dy)||1,close=radius*coinScale('hero')+.19;
    pos={x:mix(start.x,h.x+dx/length*close,t),y:mix(start.y,h.y+dy/length*close,t)};
  }else if(!guard.resolved&&guard.release&&guard.finishAt!==null){
    pos=guard.release;
  }else if(guard.settling){
    const f=ease(guard.settling.t);
    pos={x:mix(guard.settling.from.x,pos.x,f),y:mix(guard.settling.from.y,pos.y,f)};
  }
  return project(pos.x,pos.y,markerSize()/view.tile*.56);
}
function beginGuard(a){
  guard={attack:a,baseLeft:a.base,offered:[],queue:[],strike:null,excess:[],splinters:[],
    total:0,age:0,finishAt:null,resolved:false,flip:1,marker:null};
  const h=atRest('hero'),f=atRest('foe'),p=project(h.x,h.y),enemy=project(f.x,f.y);
  const toward=Math.atan2((enemy.y-p.y)/view.q,enemy.x-p.x);
  for(const [i,d] of enemyDice.entries()){
    const angle=toward-.98-Math.floor(i/2)*.77+(i%2)*1.96;
    const dist=radius*coinScale('hero')+.42+Math.floor(i/4)*.55,m=diePose(d);
    const goal=ground(p.x+Math.cos(angle)*view.tile*dist,p.y+Math.sin(angle)*view.tile*dist*view.q);
    const model=shapeOf(d.sides,d.finish,d.value,m.q,m,d.size);
    setDown({source:d,models:[model]},goal);
  }
  room.selected.clear();phase('heroGuard');announce(guardBreakdown()+'. '+guardInstruction());
  if(room.dice.every(d=>d.spent))guard.finishAt=.95;
}
function guardBreakdown(){
  const a=guard.attack;
  return enemyRollSource('Daga').owner.name+' · base '+a.base+' + '+a.rolls.join(' + ')+' = '+calcPressure(a)+' de presión';
}
function guardInstruction(){
  if(room.dice.every(d=>d.spent))return guard.offered.length?'Se resuelve el choque de los dados.':'El golpe llega a Bran. Se compara la presión con su CD.';
  if(guard.offered.length&&guard.total>=calcPressure(guard.attack)){
    return guard.total>calcPressure(guard.attack)?'Añade otro dado o toca el excedente para contraatacar o moverte.':'Golpe parado. Añade otro dado para ganar excedente o toca el cero para terminar.';
  }
  return guard.offered.length?'Añade otro dado o acerca el de presión a Bran para resolver.':'Lleva un dado tuyo a Bran para parar, o el de presión para encajar.';
}
function guardHint(){
  if(!guard)return;
  hint(guardInstruction(),guardBreakdown()+'. También puedes tocar el dado de presión.');
}
function offerGuardDie(i,h){
  const d=looseDice[i];
  if(room.phase!=='heroGuard'||!guard||guard.finishAt!==null||!d||room.dice[i].spent)return false;
  const m=h?.models?.[0]||(room.reserved.has(i)?seatPose(i):diePose(d));
  const job={d,i,q:m.q.clone(),left:d.value,from:{x:m.x,y:m.y,z:m.z}};
  guard.offered.push(i);guard.total+=d.value;guard.queue.push(job);
  room.dice[i].spent=true;room.reserved.delete(i);room.selected.delete(i);
  stopReserveMotion(i);settlingDice.delete(d);tableDiceBodies.delete(d);removeBody(d.body);
  if(room.dice.every(d=>d.spent))guard.finishAt=guard.age+.55;
  paintHud();announce('Bran opone '+d.value+' a '+calcPressure(guard.attack)+' de presión.');
  visualDirty=true;return true;
}
function finishGuard(){
  if(!guard||guard.resolved||room.phase!=='heroGuard')return;
  guard.finishAt=guard.age;visualDirty=true;
}
function startGuardStrike(job){
  const target=enemyDice.find(d=>d.pressureLeft>0);
  if(!target&&guard.baseLeft===0){
    const h=atRest('hero'),p=project(h.x,h.y),s=view.tile;
    const pos=ground(p.x-s*(radius*coinScale('hero')+.36),p.y+(guard.excess.length-.45)*s*.44);
    job.rest={...safeDieSpot(pos,job.d),z:restingHeight(job.d,job.q)};guard.excess.push(job);return;
  }
  guard.strike={job,target,age:0,hit:false,point:null,amount:Math.min(job.left,target?target.pressureLeft:guard.baseLeft)};
}
function strikeDestination(strike){
  if(strike.target){const m=diePose(strike.target);return {x:m.x,y:m.y,z:m.z};}
  const p=markerPoint(),z=markerSize()/view.tile*.56;
  return {...ground(p.x,p.y+z*view.tile*view.lift),z};
}
function strikePose(strike){
  const from=strike.job.from,to=strike.point||strikeDestination(strike);
  const t=clamp(strike.age/(reduced.matches?.085:.245),0,1),f=t*t*(2-t);
  return {x:mix(from.x,to.x,f),y:mix(from.y,to.y,f),z:mix(from.z,to.z,f)+(reduced.matches?0:Math.sin(t*Math.PI)*.34)};
}
function chipDie(d,q,pos){
  const tile=document.createElement('canvas');tile.width=tile.height=100;
  paintDieAt(tile.getContext('2d'),d,q,{x:50,y:50},45);
  guard.splinters.push({tile,pos,size:d.size,age:0});
}
function meetDice(strike){
  const {job,target,amount}=strike,hit=strike.point=strikeDestination(strike);
  strike.hit=true;job.left-=amount;
  if(target){
    target.pressureLeft-=amount;
    if(target.pressureLeft===0){
      chipDie(target,diePose(target).q,hit);settlingDice.delete(target);tableDiceBodies.delete(target);removeBody(target.body);
    }else{
      const dx=hit.x-job.from.x,dy=hit.y-job.from.y,len=Math.hypot(dx,dy)||1;
      target.body.velocity.set(dx/len*.65,dy/len*.65,.24);target.body.wakeUp();benchSimActive=true;
    }
  }else guard.baseLeft-=amount;
  if(job.left===0)chipDie(job.d,job.q,hit);
  soundOfDie('dice',.69+Math.min(amount,8)*.12,job.d.body,target?.body||job.d.body,roomDiePan(hit));
  const left=Math.max(0,guard.baseLeft+enemyDice.reduce((n,d)=>n+d.pressureLeft,0));
  announce('Choque de '+amount+'. Quedan '+left+' de presión.');
}
function stepGuard(dt){
  if(!guard)return;
  const g=guard;g.age+=dt;
  if(g.settling){g.settling.t+=dt/(reduced.matches?.09:.28);if(g.settling.t>=1)g.settling=null;}
  for(const chip of g.splinters)chip.age+=dt;
  if(g.splinters.length)g.splinters=g.splinters.filter(c=>c.age<.55);
  if(g.resolved){g.flip=Math.min(1,g.flip+dt/(reduced.matches?.15:.58));return;}
  if(!g.strike&&g.queue.length)startGuardStrike(g.queue.shift());
  const s=g.strike;
  if(s){
    s.age+=dt;
    if(!s.hit&&s.age>=(reduced.matches?.085:.245))meetDice(s);
    if(s.age>=(reduced.matches?.17:.47)){
      g.strike=null;
      if(s.job.left){s.job.from=s.point;startGuardStrike(s.job);}
      if(!g.strike&&!g.queue.length&&!heldDie)guardHint();
    }
  }
  if(g.finishAt!==null&&g.age>=g.finishAt&&!g.strike&&!g.queue.length&&!pressureGrip&&!heldDie){
    g.resolved=true;g.flip=0;g.cd=heroCD();resolveBlow(g.total);
    g.damage=g.attack.blocks;g.net=g.attack.net;g.surplus=g.attack.surplus;
    visualDirty=true;
  }
}
function guardInMotion(){
  return !!guard&&(!!pressureGrip||!!guard.settling||!!guard.strike||guard.queue.length>0||guard.splinters.length>0||
    (guard.resolved?guard.flip<1:guard.finishAt!==null));
}
function cancelPressureGrip(){
  const grip=pressureGrip;pressureGrip=null;
  if(grip?.moved&&guard){
    const from=ground(grip.point.x,grip.point.y+markerSize()*.56*view.lift);
    guard.settling={from,t:0};
  }
  if(grip&&canvas.hasPointerCapture(grip.id))canvas.releasePointerCapture(grip.id);
  if(grip){canvas.classList.remove('holding-die');visualDirty=true;}
}
function beginPressureGrip(e,p){
  if(!guard||pressureGrip||e.target!==canvas||!(room.phase==='heroGuard'||guard.resolved)||!guard.resolved&&guard.finishAt!==null)return false;
  const center=markerPoint(),radius=Math.max(22,markerSize());
  if(distance(center,p)>radius||!guard.resolved&&guard.strike&&!guard.strike.target)return false;
  // Cuando una pieza real está encima del contador se coge la más próxima al dedo.
  const real=[...visibleStock(),...resultDice()].some(d=>distance(p,screenOfDie(d))+3<distance(center,p));
  if(real)return false;
  pressureGrip={id:e.pointerId,start:p,point:center,offset:{x:center.x-p.x,y:center.y-p.y},moved:false};
  canvas.setPointerCapture(e.pointerId);canvas.classList.add('holding-die');audioStart();visualDirty=true;return true;
}
function trackPressure(e){
  const grip=pressureGrip;if(grip?.id!==e.pointerId)return false;
  const p=point(e);grip.moved||=distance(grip.start,p)>5;
  if(grip.moved)grip.point={x:p.x+grip.offset.x,y:p.y+grip.offset.y};
  visualDirty=true;return true;
}
canvas.addEventListener('pointermove',e=>{if(trackPressure(e))e.stopImmediatePropagation();},true);
canvas.addEventListener('pointerup',e=>{
  if(!trackPressure(e))return;
  const grip=pressureGrip,p=point(e),take=!grip.moved||guardTarget(p);
  cancelPressureGrip();e.preventDefault();e.stopImmediatePropagation();
  if(!guard)return;
  if(guard.resolved&&grip.moved&&valid(ground(p.x,p.y))){
    const z=markerSize()/view.tile*.56;guard.marker=ground(p.x,p.y+z*view.tile*view.lift);
  }else if(!guard.resolved&&take){
    if(grip.moved)guard.release=ground(grip.point.x,grip.point.y+markerSize()*.56*view.lift);
    finishGuard();
  }
},true);
for(const type of ['lostpointercapture','pointercancel'])canvas.addEventListener(type,e=>{if(pressureGrip?.id===e.pointerId)cancelPressureGrip();});
window.addEventListener('blur',cancelPressureGrip);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pressureGrip)cancelPressureGrip();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelPressureGrip();});

function guardTag(text,p,color,used,otherY=p.y){
  const font=clamp(view.tile*.127,11.5,18);
  ctx.save();ctx.font='600 '+font+'px "Cinzel de clase",Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
  const width=ctx.measureText(text).width+13,height=font+7;
  const x=clamp(p.x,width/2+2,view.w-width/2-2);
  const onMap=x>=view.left&&x<=view.left+view.cols*view.tile&&otherY>=view.top&&p.y<=view.top+view.rows*view.tile*view.q;
  const low=(onMap?view.top:0)+height/2+2,high=(onMap?view.top+view.rows*view.tile*view.q:view.height)-height/2-2;
  let y=clamp(p.y,low,high),cost=Infinity;
  for(const py of [p.y,otherY,p.y-height,otherY+height,p.y-2*height,otherY+2*height]){
    const candidate=clamp(py,low,high);
    const overlaps=used.reduce((n,r)=>n+(Math.abs(x-r.x)<(width+r.width)/2+1&&Math.abs(candidate-r.y)<(height+r.height)/2+1?1:0),0);
    const value=overlaps*1000+Math.abs(p.y-candidate);
    if(value<cost){cost=value;y=candidate;if(!value)break;}
  }
  used.push({x,y,width,height});
  if(otherY!==p.y&&y<p.y-height*.65){
    const line=ctx.createLinearGradient(0,y+height/2,0,p.y+height*.55);
    line.addColorStop(0,'#d7b487a8');line.addColorStop(1,'#d7b48755');
    ctx.beginPath();ctx.moveTo(x,y+height/2);ctx.lineTo(p.x,p.y+height*.55);
    ctx.strokeStyle=line;ctx.lineWidth=1;ctx.stroke();
  }
  const back=ctx.createLinearGradient(x-width/2,0,x+width/2,0);
  back.addColorStop(0,'rgba(26,27,22,0)');back.addColorStop(.12,'rgba(26,27,22,.91)');back.addColorStop(.88,'rgba(26,27,22,.91)');back.addColorStop(1,'rgba(26,27,22,0)');
  ctx.fillStyle=back;ctx.fillRect(x-width/2,y-height/2,width,height);
  ctx.fillStyle=color;ctx.fillText(text,x,y+.5);ctx.restore();
}
function paintPressureDie(used){
  const g=guard,p=markerPoint(),size=markerSize(),done=g.resolved;
  const residue=g.baseLeft+enemyDice.reduce((n,d)=>n+d.pressureLeft,0),excess=Math.max(0,g.total-calcPressure(g.attack));
  const showResult=done&&g.flip>=.45;
  const value=showResult?g.damage:residue||excess;
  const text=showResult?(g.damage?'Daño':'Sin daño'):residue?'Presión · base '+g.baseLeft:excess?'Excedente':'Parado';
  const turn=done&&!reduced.matches?ease(g.flip)*Math.PI/2:0;
  const tilt=new C.Quaternion().setFromEuler(turn,0,-.13),pose=tilt.mult(dockedAttitude(6,1,view.portrait));
  const xy=ground(p.x,p.y+size*.32*view.lift),lift=(pressureGrip?.moved ? .16 : 0)+(done&&!reduced.matches?Math.sin(Math.PI*g.flip)*.18:0);
  const center={x:p.x,y:p.y-lift*view.tile*view.lift};
  used.push({...center,width:size*1.68,height:size*1.68});
  dieShadow(ctx,xy.x,xy.y,lift+.10,size/view.tile);
  const proj=v=>{const a=oriented(v.x,v.y);return {x:a.x*size,y:(a.y*view.q-v.z*view.lift)*size};};
  const finish=showResult?(g.damage?'rust':'jade'):'rust';
  paintDieAt(ctx,{sides:6,finish},pose,center,size,'presion');
  const mesh=dieShapes.get(6),top=mesh.normals.reduce((best,n,i)=>pose.vmult(n).z>pose.vmult(mesh.normals[best]).z?i:best,0);
  const face=proj(pose.vmult(mesh.normals[top]).scale(.54));
  ctx.save();ctx.translate(center.x+face.x,center.y+face.y);ctx.rotate(-.13);ctx.scale(1,view.q);
  inkNumber(ctx,String(value??0),0,0,size*(String(value??0).length>1?.74:.92));ctx.restore();
  guardTag(text,{x:center.x,y:center.y+size*.82+8},showResult&&!g.damage?'#c6d5b1':'#f1c398',used);
}
function paintGuard(){
  if(partidaDirigida){piezasDirigidas.pintarDefensa();return;}
  if(!guard&&!enemyDice.length)return;
  const used=['hero','foe'].filter(role=>role==='hero'||health).map(role=>{
    const token=role==='hero'?hero:foe,p=project(token.x,token.y,token.z+.13*coinScale(role));
    const r=view.tile*radius*coinScale(role)*.85;
    return {...p,width:r*2,height:r*2*view.q};
  });
  for(const d of enemyDice)if(d.pressureLeft){
    const p=screenOfDie(d),size=view.tile*d.size;used.push({...p,width:1.65*size,height:1.55*size});
  }
  if(guard){
    paintPressureDie(used);
    if(!guard.resolved){
      for(const job of guard.excess){
        const m=job.rest,p=project(m.x,m.y,m.z);dieShadow(ctx,m.x,m.y,m.z,job.d.size);
        displayDie(ctx,job.d,job.q,p,view.tile*job.d.size);
        guardTag('Bran +'+job.left,{x:p.x,y:p.y+job.d.size*view.tile+6},'#cce3be',used);
      }
      const s=guard.strike;
      if(s&&(!s.hit||s.job.left)){
        const m=strikePose(s),p=project(m.x,m.y,m.z);
        dieShadow(ctx,m.x,m.y,m.z,s.job.d.size);displayDie(ctx,s.job.d,s.job.q,p,view.tile*s.job.d.size);
        guardTag('Bran · '+(s.hit?s.job.left:s.job.d.value),{x:p.x,y:p.y-s.job.d.size*view.tile-9},'#e3d4a4',used);
      }
    }
    for(const c of guard.splinters){
      const t=c.age/.55,center=project(c.pos.x,c.pos.y,c.pos.z),r=view.tile*c.size;
      ctx.save();ctx.globalAlpha=1-t*t;
      if(reduced.matches){ctx.drawImage(c.tile,center.x-r,center.y-r,r*2,r*2);}
      else for(let k=0;k<5;k++){
        const a=k*tau/5+.31,b=a+tau/5,mid=(a+b)/2;
        ctx.save();ctx.translate(center.x+Math.cos(mid)*r*t*.98,center.y+Math.sin(mid)*r*t*.69-r*Math.sin(Math.PI*t)*.56);
        ctx.rotate(Math.sin(mid)*t*.51);ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r*1.2,a,b);ctx.closePath();ctx.clip();
        ctx.drawImage(c.tile,-r,-r,2*r,2*r);ctx.restore();
      }
      ctx.restore();
    }
  }
  for(const d of enemyDice){
    if(!d.pressureLeft||d.sheet?.drawer&&drawerLeaf.hidden)continue;
    const p=screenOfDie(d),delta=d.pressureLeft===d.value?'':' → '+d.pressureLeft;
    const space=d.size*view.tile+9;
    const role=d.finish==='critical'?' · Crítico':'';
    guardTag(d.owner.name+role+' · '+d.value+delta,{x:p.x,y:p.y-space},'#f4c3a0',used,p.y+space);
  }
}
function guardSummary(){
  const dice=enemyDice.map(d=>({id:d.resultKey,propietario:d.owner.name,origen:d.use,caras:d.sides,material:d.finish,resultado:d.value,resta:d.pressureLeft,screen:screenPoint(screenOfDie(d))}));
  if(!guard)return {dados:dice};
  return {dados:dice,base:guard.attack.base,baseRestante:guard.baseLeft,presion:calcPressure(guard.attack),defensa:guard.total,
    usados:[...guard.offered],choque:guard.strike?.amount||0,astillas:guard.splinters.length,excedente:Math.max(0,guard.total-calcPressure(guard.attack)),
    dadoDelGolpe:screenPoint(markerPoint()),resuelto:guard.resolved,neto:guard.net??null,dano:guard.damage??null};
}
