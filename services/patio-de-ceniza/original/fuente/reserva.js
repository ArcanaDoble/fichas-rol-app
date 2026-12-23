// Cada dado conserva su identidad y su cara, desde el lanzamiento hasta el gasto.
const reserveMotions=new Map();
let reserveHover=false,reservePulse=0;
const defendedOffset=[0,0,0];
function reserveAllowed(h){
  return h?.kind==='stock'&&!room.dice[h.index].spent&&(['turn','pay','heroGuard'].includes(room.phase)||partidaDirigida&&room.dice[h.index].bankKey);
}
let seatMoving=false;
let classTrayMeasurement=null;
const socketForDie=[0,1,2];
function trayLayout(){
  if(fitTable){
    let b;
    if(masterPrototype&&frameLayout){
      if(!classTrayMeasurement){
        const frame=localBox(weaponMat),seat=localBox($('action-dice-seats'));
        classTrayMeasurement={x:seat.x-frame.x,y:seat.y-frame.y,w:seat.w,h:seat.h};
      }
      const a=classTrayMeasurement;
      b={...a,x:a.x+frameLayout.matX+classFrame.x*view.tile,
        y:a.y+frameLayout.matY+classFrame.y*view.tile-classFrame.height*view.tile*view.lift};
    }else b=localBox($('action-dice-seats'));
    return {x:b.x+b.w/2,y:b.y+b.h/2,pitch:b.w/socketForDie.length,w:b.w,h:b.h};
  }
  const pitch=clamp(view.tile*dieSize(8)*1.87,42,76);
  return {x:view.w/2,y:view.gearY,pitch,w:pitch*3+12,h:Math.min(78,Math.max(44,pitch*.86))};
}
function traySlots(){
  const t=trayLayout(),count=socketForDie.length;
  return Array.from({length:count},(_,i)=>({x:t.x+(i-(count-1)/2)*t.pitch,y:t.y}));
}
// Posición relativa al paño, compartida incluso si cada puesto usa una escala distinta.
function reserveAnchor(i){
  return room.dice[i]?.position||{x:((i%3)+.5)/3,y:.5};
}
function reserveLocation(point,d){
  const t=trayLayout(),radius=d.size*view.tile;
  const padX=Math.min(t.w*.49,radius*.9+2),padY=Math.min(t.h*.49,radius*view.q*.82+2);
  return {x:t.x+(point.x-.5)*(t.w-2*padX),y:t.y+(point.y-.5)*(t.h-2*padY)};
}
function reserveDrop(client,d){
  const t=trayLayout(),p=tablePoint(client),corner=reserveLocation({x:0,y:0},d);
  const unit=(v,lo,mid)=>clamp((v-lo)/Math.max(1,(mid-lo)*2),0,1);
  return {x:unit(p.x,corner.x,t.x),y:unit(p.y,corner.y,t.y)};
}
function reserveBed(){
  const t=trayLayout(),r={x:t.x-t.w/2,y:t.y-t.h/2,w:t.w,h:t.h};
  return {mouth:clippedCorners(r,Math.min(t.h*.14,5*view.deskScale)),depth:.038,rim:frameSurfaceHeight()};
}
function reservePoints(){
  if(partidaDirigida)return room.dice.map((d,i)=>reserveLocation(reserveAnchor(i),{size:dieSize(d.s)}));
  const slots=traySlots();return socketForDie.map((n,i)=>({x:slots[n].x,y:slots[n].y-defendedOffset[i]}));}
function cradleCenter(slot,sides,value,size){
  const offset=dockedCenterOffset(sides,value,view.portrait,view.q),radius=size*view.tile;
  return {x:slot.x+offset.x*radius,y:slot.y+offset.y*radius};
}
function nearestSlot(p){return traySlots().map((s,i)=>({i,d:distance(s,p)})).sort((a,b)=>a.d-b.d)[0].i;}
function seatedFace(i){
  const d=looseDice[i],slot=reservePoints()[i],value=room.dice[i].value,m=reserveMotions.get(i);
  if(partidaDirigida){
    const pocket=reservePocket(slot,d,value);
    const pose=reserveCloth.pose(i)||pocket;
    return {p:project(pose.x,pose.y,pose.z),q:pose.q,scale:pose.scale,pose,pocket};
  }
  const end=fitTable?cradleCenter(slot,d.sides,value,d.size):slot;
  const level=fitTable?dockedAttitude(d.sides,value,view.portrait):d.body.quaternion;
  if(!m)return {p:end,q:level,scale:1};
  const u=clamp(m.t/m.duration,0,1),f=ease(u),arc=reduced.matches?0:Math.sin(Math.PI*u)*Math.min(15,distance(m.p,end)*.16);
  return {p:{x:mix(m.p.x,end.x,f),y:mix(m.p.y,end.y,f)-arc},q:m.q.slerp(level,f,new C.Quaternion()),scale:mix(m.scale,1,f)};
}
function seatPose(i){
  const {p,q,scale,pose}=seatedFace(i),d=looseDice[i];
  if(pose)return pose;
  const z=restingHeight(d,q)+(fitTable?frameSurfaceHeight():0);
  return {...ground(p.x,p.y+z*view.tile*view.lift),z,q,scale};
}
function reserveAt(p){
  if(!partidaDirigida&&!['turn','pay','heroGuard'].includes(room.phase))return null;
  return [...room.reserved].filter(i=>!room.dice[i].spent)
    .map(i=>({i,dist:distance(p,seatedFace(i).p)})).filter(h=>h.dist<=Math.max(22,view.tile*dieSize(8)))
    .sort((a,b)=>a.dist-b.dist)[0]?.i;
}
function overManualReserve(client){
  if(document.body.dataset.mostrador==='libre'||isBagOpen())return false;
  const row=$('action-dice-seats').getBoundingClientRect();
  const cradle=$('mat-action-cradle').getBoundingClientRect();
  const margin=clamp(row.height*.30,12,23);
  if(!row.width||client.x<cradle.left||client.x>cradle.right||
      client.y<row.top-margin||client.y>row.bottom+margin)return false;
  const hit=document.elementFromPoint(client.x,client.y);
  return !!hit&&weaponMat.contains(hit)&&!hit.closest('#mat-purse,#mat-turn-place,#vital-rack,#spent-rail,#class-resource,#mat-drawer,.gear-bay');
}
function overReserve(h,client){
  if(!reserveAllowed(h)||!client)return false;
  if(partidaDirigida)return overManualReserve(client);
  const p=tablePoint(client);
  const t=trayLayout();return Math.abs(p.x-t.x)<=t.w/2+3&&Math.abs(p.y-t.y)<=t.h/2+4;
}
function reserveGrip(h,client){reserveHover=!!h&&overReserve(h,client);}
function stopReserveMotion(i){reserveMotions.delete(i);}
function resetReserveMotions(){if(partidaDirigida)reserveCloth.clear();socketForDie.splice(0,3,0,1,2);seatMoving=false;reserveMotions.clear();defendedOffset.fill(0);reserveHover=false;reservePulse=0;}
function parkPlayerDie(i,h=null,client=h?.latest,gesture=null){
  if(!looseDice[i]||room.dice[i].spent||(!partidaDirigida&&!['turn','pay','heroGuard'].includes(room.phase)))return;
  const die=looseDice[i],m=h?.models[0]||(room.reserved.has(i)?seatPose(i):diePose(die));
  if(client&&partidaDirigida)room.dice[i].position=reserveDrop(client,die);
  if(client&&!partidaDirigida){
    const wanted=nearestSlot(tablePoint(client));
    const occupied=[...room.reserved].filter(j=>j!==i).map(j=>socketForDie[j]);
    const free=[0,1,2].filter(slot=>!occupied.includes(slot));
    const slot=free.sort((a,b)=>Math.abs(a-wanted)-Math.abs(b-wanted))[0];
    const previous=socketForDie[i],other=socketForDie.indexOf(slot);
    socketForDie[other]=previous;socketForDie[i]=slot;
  }
  if(fitTable){die.sheet=null;die.tablePlaced=false;die.body.collisionFilterGroup=1;}
  room.reserved.add(i);
  if(sweepVariant)withdrawPledge(i);
  room.selected.delete(i);
  settlingDice.delete(die);clearSelectionResult();
  if(partidaDirigida)reserveCloth.put(i,h?m:null,gesture);else settleInReserve(i,m);
  if(h){if(!partidaDirigida)clearStockSpace();paintHud();announce('Dado en la bandeja · '+room.dice[i].value);}
}
function settleInReserve(i,m){
  if(partidaDirigida){reserveCloth.put(i,m);return;}
  const p=project(m.x,m.y,m.z),end=reservePoints()[i];
  const q=m.q.clone();
  reserveMotions.set(i,{p,q,...(partidaDirigida?{world:{...m,q}}:{}),scale:m.scale||1,t:0,duration:reduced.matches?.12:clamp(.23+distance(p,end)*.00042,.24,.46)});
  visualDirty=true;
}
function defenseOffset(i){return !fitTable&&room.phase==='heroGuard'&&room.selected.has(i)?Math.min(11,view.tile*.095):0;}
function stepReserve(dt){
  if(partidaDirigida)reserveCloth.step(dt);
  reservePulse=Math.max(0,reservePulse-dt);
  for(let i=0;i<defendedOffset.length;i++){
    const target=defenseOffset(i);
    const delta=target-defendedOffset[i];
    defendedOffset[i]=Math.abs(delta)<.08?target:defendedOffset[i]+delta*(1-Math.exp(-dt*19));
  }
  seatMoving=defendedOffset.some((v,i)=>v!==defenseOffset(i));
  for(const [i,m] of reserveMotions){
    if(!room.reserved.has(i)){reserveMotions.delete(i);continue;}
    m.t+=dt;
    if(m.t>=m.duration){reserveMotions.delete(i);soundOfDie('felt',.38,looseDice[i].body,null,roomDiePan(seatPose(i)));}
  }
}
function markDie(p,r,selected){
  ctx.save();ctx.strokeStyle=selected?'#ffdc89':'#ad9463';ctx.lineWidth=selected?2.1:1;
  ctx.beginPath();ctx.ellipse(p.x,p.y+r*.47,r*1.02,r*.56,0,0,tau);ctx.stroke();ctx.restore();
}
// La bandeja tiene tres cavidades forradas y un canto de madera biselado.
function drawTray(){
  const t=trayLayout(),x=t.x-t.w/2,y=t.y-t.h/2;
  const rect=(a,b,w,h,r)=>{ctx.beginPath();ctx.roundRect(a,b,w,h,r);};
  ctx.save();ctx.shadowColor='#100b08';ctx.shadowBlur=5;ctx.shadowOffsetY=4;
  rect(x,y+2,t.w,t.h,6);ctx.fillStyle='#37271c';ctx.fill();ctx.shadowColor='transparent';
  rect(x,y,t.w,t.h-2,6);ctx.clip();ctx.drawImage(walnut(),x,y,t.w,t.h);
  ctx.fillStyle='#76553e73';ctx.fillRect(x,y,t.w,t.h);
  rect(x+1,y+1,t.w-2,t.h-4,5);ctx.strokeStyle='#af8b60';ctx.stroke();
  const slots=traySlots(),active=reserveHover&&heldDie?nearestSlot(tablePoint(heldDie.latest)):-1;
  slots.forEach((p,i)=>{
    const wellW=t.pitch-4,wellH=t.h-13,l=p.x-wellW/2,top=t.y-wellH/2;
    rect(l,top,wellW,wellH,6);
    const g=ctx.createLinearGradient(0,top,0,top+wellH);
    g.addColorStop(0,'#1c1414');g.addColorStop(.18,'#392426');g.addColorStop(1,'#513332');ctx.fillStyle=g;ctx.fill();
    ctx.strokeStyle=i===active?'#f0c982':'#8b6a50';ctx.lineWidth=i===active?2:1;ctx.stroke();
    rect(l+3,top+3,wellW-6,wellH-6,4);ctx.strokeStyle='#a17c635f';ctx.lineWidth=1;ctx.setLineDash([2,3]);ctx.stroke();ctx.setLineDash([]);
  });
  ctx.restore();
}
function drawClassCradle(g){
  if(partidaDirigida){
    const bed=reserveBed();
    paintClothRecess(g,bed.mouth,bed.depth,reserveFelt);
    return;
  }
  const tray=trayLayout(),pitch=tray.pitch;
  if(!pitch||!tray.h)return;
  const slots=traySlots(),pad=Math.max(1,pitch*.035);
  for(const p of slots){
    // Tres cavidades en el propio paño. El bisel coge luz en su canto inferior.
    const left=p.x-pitch/2+pad,top=p.y-tray.h/2,wide=pitch-2*pad,high=tray.h;
    const lip=g.createLinearGradient(0,top,0,top+high);
    lip.addColorStop(0,'#36392e');lip.addColorStop(.52,'#6c634b');lip.addColorStop(1,'#ae956b');
    const inner=g.createLinearGradient(left,top,left+wide*.3,top+high);
    inner.addColorStop(0,'#18221b');inner.addColorStop(.35,'#273428');inner.addColorStop(1,'#414637');
    g.save();chamfer(g,left,top,wide,high,pitch*.14);
    g.fillStyle=lip;g.fill();
    const rim=Math.max(1,pitch*.028);
    chamfer(g,left+rim,top+rim,wide-2*rim,high-2*rim,pitch*.125);g.fillStyle=inner;g.fill();g.restore();
  }
}
function drawTableReserve(){
  if(!room||room.phase==='over'&&!fitTable)return;
  if(!fitTable)drawTray();
  else if(!partidaDirigida&&reserveHover&&heldDie){
    const t=trayLayout(),p=traySlots()[nearestSlot(tablePoint(heldDie.latest))],pad=Math.max(1,t.pitch*.035);
    ctx.save();chamfer(ctx,p.x-t.pitch/2+pad,p.y-t.h/2,t.pitch-2*pad,t.h,t.pitch*.14);
    ctx.strokeStyle='#e0b97b';ctx.lineWidth=Math.max(1.3,t.pitch*.036);ctx.stroke();ctx.restore();
  }
  if(room.phase==='over')return;
  if(partidaDirigida){reserveCloth.draw(ctx);return;}
  if(['round','roundEnd'].includes(room.phase)){
    if(fitTable&&heldDie?.kind!=='round'){
      const seats=traySlots();
      for(const die of $('dice').querySelectorAll('.piece-model')){
        const index=Number(die.parentElement.dataset.item.slice(5));
        const slot=seats[index],sides=Number(die.dataset.sides);
        const {x,y}=cradleCenter(slot,sides,sides===6?5:sides,dieSize(sides));
        if(tableMagnification()>1){
          const q=dockedAttitude(sides,sides===6?5:sides,view.portrait);
          paintDieAt(ctx,{sides,finish:die.dataset.finish},q,{x,y},view.tile*dieSize(sides));
        }else{
          const side=die.width/view.dpr;
          if(side)ctx.drawImage(die,x-side/2,y-side/2,side,side);
        }
      }
    }
    return;
  }
  const points=reservePoints();
  for(const i of room.reserved){
    if(heldDie?.kind==='stock'&&heldDie.index===i||room.dice[i].spent)continue;
    const d=looseDice[i];if(!d)continue;
    const {p,q,scale}=seatedFace(i),r=view.tile*d.size*scale;
    const m=reserveMotions.get(i),armed=room.selected.has(i),anchor=points[i];
    const v=ground(p.x,p.y+r*.32);
    dieShadow(ctx,v.x,v.y,.14,d.size);
    if(armed&&!m)markDie(anchor,r,true);
    displayDie(ctx,d,q,p,r);
  }
}
function drawFocusedDie(){
  const el=document.activeElement;
  if(!el?.closest('#dice.deployed')||!el.matches(':focus-visible'))return;
  const i=Number(el.dataset.item?.slice(5)),d=looseDice[i];if(!d||room.dice[i].spent)return;
  const pt=room.reserved.has(i)?seatPose(i):diePose(d),p=project(pt.x,pt.y,pt.z);
  ctx.save();ctx.strokeStyle='#ffe6aa';ctx.lineWidth=2;ctx.setLineDash([3,3]);
  const r=Math.max(21,d.size*view.tile+2);ctx.strokeRect(p.x-r,p.y-r,r*2,r*2);ctx.restore();
}
function drawRackDice(){
  if(!view.tile)return;
  document.querySelectorAll('#hand .piece-model').forEach(c=>{
    const s=Number(c.dataset.sides),finish=c.dataset.finish,value=s===6?5:s;
    const r=view.tile*dieSize(s),box=Math.ceil(2*r+4),dpi=view.dpr;
    c.style.width=c.style.height=box+'px';
    c.width=c.height=Math.ceil(box*dpi);
    const g=c.getContext('2d');g.scale(dpi,dpi);
    const inSlot=fitTable&&c.parentElement.classList.contains('in-cradle');
    const q=inSlot?dockedAttitude(s,value,view.portrait):placedAttitude(s,value,view.portrait);
    paintDieAt(g,{sides:s,finish,value},q,{x:box/2,y:box/2},r);
  });
}
