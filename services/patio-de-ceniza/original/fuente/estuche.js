const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),mix=(a,b,t)=>a+(b-a)*t,tau=2*Math.PI;
const board=document.getElementById('case'),ctx=board.getContext('2d'),rollButton=document.getElementById('roll');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),qView=.835,lift=Math.sqrt(1-qView*qView),eye=vec(0,lift,qView);
// La cámara ve también la altura de la pieza junto al borde del fondo.
const backRail=.12+2*lift/qView;
const groups=[
  {name:'d10',material:'Ámbar',pieces:[[10,'amber',8]]},
  {name:'d12',material:'Lapislázuli',pieces:[[12,'lapis',12]]},
  {name:'d20',material:'Obsidiana',pieces:[[20,'obsidian',20]]},
  {name:'d100',material:'Ámbar y cornalina',pieces:[[10,'carnelian',7,'tens'],[10,'amber',3,'units']]},
  {name:'d4',material:'Cobre',pieces:[[4,'rust',4]]},
  {name:'d6',material:'Hueso',pieces:[[6,'ivory',5]]},
  {name:'d8',material:'Jade',pieces:[[8,'jade',8]]},
  {name:'d8',material:'Acero',pieces:[[8,'steel',6]]}
];
const world=diceWorld(32,true);
const dice=[],walls=[],layout={},back=document.createElement('canvas'),entries=[];
listenToDice(world,'felt',1,p=>(2*p.x*layout.unit/layout.w-1)*.72);
bindSoundButton();
let inMotion=false,quietTime=0;
let felt,hand=null,selected=2,lastTime=0,carry=0,dirty=true,shot=null,ready=false;
function readImage(src){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src;});}
function screen(p){return {x:p.x*layout.unit,y:(p.y*qView-p.z*lift)*layout.unit};}
function point(e){const r=board.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
function floorHeight(d){return -Math.min(...d.body.shapes[0].vertices.map(v=>d.body.quaternion.vmult(v).z));}
function plane(pos,n){
  const b=new C.Body({mass:0,shape:new C.Plane(),position:pos,material:n.z?floorMaterial:railMaterial});b.quaternion.setFromVectors(up,n);world.addBody(b);return b;
}
function createPieces(){
  plane(vec(0,0,0),up);
  walls.push(plane(vec(0,0,0),vec(1,0,0)),plane(vec(1,0,0),vec(-1,0,0)),plane(vec(0,0,0),vec(0,1,0)),plane(vec(0,1,0),vec(0,-1,0)));
  groups.forEach((group,groupId)=>group.pieces.forEach(([sides,finish,shown,marks],i)=>{
    const r=group.pieces.length===2?.70:sides===4?.94:1,body=diceBody(sides,finish,r,1);
    body.quaternion.copy(placedAttitude(sides,shown,false,marks));world.addBody(body);
    dice.push({sides,finish,r,body,groupId,i,marks:marks||'normal',value:shown});
  }));
}
function settle(d){
  const b=d.body;d.value=reading(d).value;
  b.velocity.setZero();b.angularVelocity.setZero();b.aabbNeedsUpdate=true;b.sleep();
}
function ordered(faceReader=false){
  releaseHand(true);shot=null;inMotion=false;quietTime=0;
  for(const d of dice){
    const dock=entries[d.groupId],offset=groups[d.groupId].pieces.length===2?(d.i?1:-1)*layout.unit*.79:0;
    if(faceReader&&d.sides!==6)d.body.quaternion.copy(placedAttitude(d.sides,reading(d).value,false,d.marks));
    d.body.position.set((dock.x+offset)/layout.unit,dock.y/(layout.unit*qView),floorHeight(d));settle(d);
  }
  dirty=true;
}
function resize(){
  const rect=board.getBoundingClientRect(),w=rect.width,h=rect.height,dpr=Math.min(2,devicePixelRatio||1);
  if(w===layout.w&&h===layout.h&&layout.dpr===dpr)return;
  const cols=w<560&&h>w?2:4,rows=groups.length/cols,inset=Math.min(21,w*.027,h*.046),cw=(w-2*inset)/cols,ch=(h-2*inset)/rows;
  Object.assign(layout,{w,h,dpr,cols,rows,inset,cw,ch,unit:Math.min(cw*.30,ch*.31,82)});
  board.width=back.width=Math.round(w*dpr);board.height=back.height=Math.round(h*dpr);
  const pad=.12;walls[0].position.x=pad;walls[1].position.x=w/layout.unit-pad;
  walls[2].position.y=backRail;walls[3].position.y=h/(layout.unit*qView)-pad;walls.forEach(b=>b.aabbNeedsUpdate=true);
  entries.length=0;groups.forEach((g,i)=>entries.push({x:inset+cw*(i%cols+.5),y:inset+ch*(Math.floor(i/cols)+.533),label:inset+ch*(Math.floor(i/cols)+.797)}));
  paintCloth();ordered();status();
}
function paintCloth(){
  const g=back.getContext('2d'),{w,h,dpr,inset,cw,ch,cols}=layout;g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle=g.createPattern(felt,'repeat');g.fillRect(0,0,w,h);
  const vignette=g.createRadialGradient(w*.46,h*.43,0,w*.5,h*.5,Math.hypot(w,h)*.54);
  vignette.addColorStop(0,'rgba(165,111,84,.13)');vignette.addColorStop(.7,'rgba(30,12,10,.04)');vignette.addColorStop(1,'rgba(14,7,5,.55)');g.fillStyle=vignette;g.fillRect(0,0,w,h);
  g.strokeStyle='#bc966558';g.lineWidth=1;g.setLineDash([3,4]);g.strokeRect(6.5,6.5,w-13,h-13);g.setLineDash([]);
  for(let i=0;i<groups.length;i++){
    const a=entries[i],y=a.label,fs=clamp(ch*.096,13,22);
    g.textAlign='center';g.textBaseline='middle';g.font='bold '+fs+'px Georgia,serif';g.fillStyle='#efdab5';g.fillText(groups[i].name,a.x,y);
    const half=g.measureText(groups[i].name).width*.5+8;
    g.strokeStyle='#c5925e88';for(const sign of [-1,1]){g.beginPath();g.moveTo(a.x+sign*half,y);g.lineTo(a.x+sign*(half+Math.min(18,cw*.075)),y);g.stroke();}
    g.fillStyle='#d5bca1';g.font=clamp(ch*.071,10,15)+'px Georgia,serif';g.fillText(groups[i].material,a.x,y+fs*1.05);
    if(i%cols){
      const x=inset+(i%cols)*cw,mid=inset+(Math.floor(i/cols)+.48)*ch;
      const seam=g.createLinearGradient(0,mid-ch*.39,0,mid+ch*.39);seam.addColorStop(0,'#120b0900');seam.addColorStop(.4,'#24151288');seam.addColorStop(1,'#120b0900');
      g.fillStyle=seam;g.fillRect(x-1,mid-ch*.39,1,ch*.78);
    }
  }
}
function stockShadow(d){
  const p=d.body.position,s=d.r*layout.unit,b=screen({x:p.x,y:p.y,z:0}),air=Math.max(0,p.z-floorHeight(d));
  ctx.save();ctx.translate(b.x+s*.13+air*layout.unit*.23,b.y+s*.12+air*layout.unit*.14);
  ctx.scale(s*(1.10+air*.16),s*qView*(.82+air*.17));const shade=ctx.createRadialGradient(0,0,0,0,0,1.18);
  shade.addColorStop(0,'rgba(10,6,5,'+clamp(.65-air*.23,.18,.65)+')');shade.addColorStop(.58,'rgba(12,7,7,.25)');shade.addColorStop(1,'rgba(10,6,5,0)');ctx.fillStyle=shade;ctx.fillRect(-1.2,-1.2,2.4,2.4);ctx.restore();
}
function renderPiece(d){
  const p=screen(d.body.position),s=d.r*layout.unit*(hand?.d===d?1.055:1),rot=d.body.quaternion;
  const stampKey=[layout.dpr,s,rot.x,rot.y,rot.z,rot.w].join('/');
  if(d.stamp?.key!==stampKey){
    const pad=Math.ceil(s+2),tile=d.stamp?.tile||document.createElement('canvas'),px=Math.ceil(2*pad*layout.dpr);
    if(tile.width!==px||tile.height!==px){tile.width=tile.height=px;}
    const g=tile.getContext('2d');g.setTransform(layout.dpr,0,0,layout.dpr,0,0);g.clearRect(0,0,2*pad+1,2*pad+1);
    drawPoly(g,d.sides,rot,s,pad,pad,d.finish,v=>({x:v.x*s,y:(v.y*qView-v.z*lift)*s}),eye,d.marks);
    d.stamp={key:stampKey,pad,tile};
  }
  const t=d.stamp;ctx.drawImage(t.tile,p.x-t.pad,p.y-t.pad,t.tile.width/layout.dpr,t.tile.height/layout.dpr);
}
function draw(){
  ctx.setTransform(layout.dpr,0,0,layout.dpr,0,0);ctx.drawImage(back,0,0,layout.w,layout.h);
  dice.forEach(stockShadow);
  [...dice].sort((a,b)=>(a.body.position.y-b.body.position.y)*lift+(a.body.position.z-b.body.position.z)*qView).forEach(renderPiece);
  dirty=false;
}
const hint='Coge un dado. Suelta despacio para colocarlo o con impulso para tirarlo.';
function status(msg){
  document.getElementById('item').textContent=groups[selected].name+' · '+groups[selected].material;
  document.getElementById('readout').textContent=msg||hint;rollButton.textContent='Tirar '+groups[selected].name;rollButton.disabled=!ready||!!shot||!!hand;
}
function resultOf(groupId){
  const parts=dice.filter(d=>d.groupId===groupId),v=parts[0].value;
  if(parts.length===2){const total=v*10+parts[1].value||100;return printFace(v,'tens')+' y '+parts[1].value+' en unidades. Resultado '+total+'.';}
  return 'Resultado '+(parts[0].sides===10&&v===0?10:v)+'.';
}
function toss(groupId,vx=0,vy,flick=false){
  if(shot)return;
  audioStart();
  const parts=dice.filter(d=>d.groupId===groupId);selected=groupId;
  parts.forEach((d,i)=>{
    const b=d.body;b.wakeUp();
    if(flick){
      const launch=throwVelocity(vx,vy,1.70,20);
      b.velocity.set(launch.x,launch.y,1.3+launch.speed*.065+i*.22);
      b.angularVelocity.x-=b.velocity.y*.65;b.angularVelocity.y+=b.velocity.x*.65;
    }else{
      const forward=vy??(b.position.y<layout.h/(2*layout.unit*qView)?4.2:-4.2);
      b.velocity.set(vx+(Math.random()-.5)*1.1,forward+(Math.random()-.5)*1.1,5+i*.25+Math.random());
      b.angularVelocity.set(5+Math.random()*8,(Math.random()-.5)*17,(Math.random()-.5)*16);
    }
  });
  shot={groupId};inMotion=true;quietTime=0;dirty=true;status(parts.length===2?'Rodando las decenas y las unidades…':'Rodando…');
}
function which(p){
  return [...dice].reverse().map(d=>({d,dist:Math.hypot(p.x-screen(d.body.position).x,p.y-screen(d.body.position).y)}))
    .filter(o=>o.dist<Math.max(22,layout.unit*o.d.r)).sort((a,b)=>a.dist-b.dist)[0]?.d;
}
function take(d,p,id,t=performance.now()){
  if(!d||shot||hand)return;const b=d.body;selected=d.groupId;b.wakeUp();
  audioStart();
  hand={d,id,start:p,p,from:b.position.clone(),q:b.quaternion.clone(),samples:[{...p,t}],moved:false};
  inMotion=true;quietTime=0;dirty=true;status(id==='key'?'Flechas para mover. Espacio para dejarlo.':'Suelta despacio para colocarlo o con impulso para tirarlo.');
}
function moveHand(p,t=performance.now()){
  const h=hand;if(!h)return;
  recordDiePoint(h.samples,p,t);h.p=p;h.moved||=Math.hypot(p.x-h.start.x,p.y-h.start.y)>6;
}
function releaseHand(cancel=false,t=performance.now()){
  const h=hand;if(!h)return;hand=null;const d=h.d,b=d.body;
  if(typeof h.id==='number'&&board.hasPointerCapture(h.id))board.releasePointerCapture(h.id);
  const placed=h.moved&&!cancel;
  const swipe=dieSwipe(h.samples,t),vx=swipe.vx/layout.unit,vy=swipe.vy/(layout.unit*qView);
  const launch=placed&&h.id!=='key'&&Math.hypot(vx,vy)>3.4;
  if(cancel||(!placed&&b.position.z<h.from.z+.045*d.r)){b.quaternion.copy(h.q);b.position.copy(h.from);b.velocity.setZero();b.angularVelocity.setZero();b.aabbNeedsUpdate=true;}
  if(launch)toss(d.groupId,vx,vy,true);
  else{
    status(d.groupId===3?'Las decenas se leen en cornalina y las unidades en ámbar. 00 y 0 dan 100.':d.groupId===0?'El 0 vale 10 cuando tiras este dado por separado.':hint);
  }
  dirty=true;
}
function advance(dt){
  if(!inMotion)return;
  if(hand){
    const h=hand,b=h.d.body,r=h.d.r,k=1-Math.exp(-dt*36),calm=reduced.matches;
    const gx=clamp(h.from.x+(h.p.x-h.start.x)/layout.unit,.12+r,layout.w/layout.unit-.12-r);
    const gy=clamp(h.from.y+(h.p.y-h.start.y)/(layout.unit*qView),Math.min(h.from.y,backRail+r),layout.h/(layout.unit*qView)-.12-r);
    const dx=gx-b.position.x,dy=gy-b.position.y;
    const gain=Math.min(25,18/Math.max(.01,Math.hypot(dx,dy)));
    b.wakeUp();b.velocity.x=mix(b.velocity.x,dx*gain,k);b.velocity.y=mix(b.velocity.y,dy*gain,k);
    b.velocity.z=mix(b.velocity.z,(h.from.z+r*(calm?.22:.44)-b.position.z)*18,k)-world.gravity.z*dt;
    const tilt=new C.Quaternion();tilt.setFromEuler(clamp(dy*.17,-.28,.28)*(calm?.25:1),clamp(-dx*.17,-.28,.28)*(calm?.25:1),0);
    const error=tilt.mult(h.q).mult(b.quaternion.conjugate()),turn=(error.w<0?-1:1)*30;
    for(const axis of ['x','y','z'])b.angularVelocity[axis]=mix(b.angularVelocity[axis],error[axis]*turn,k);
  }
  world.step(dt);dirty=true;
  if(hand)return;
  const quiet=dice.every(({body:b})=>b.sleepState===C.Body.SLEEPING||b.velocity.lengthSquared()<.012&&b.angularVelocity.lengthSquared()<.016);
  quietTime=quiet?quietTime+dt:0;
  if(quietTime>.22){
    dice.forEach(settle);inMotion=false;quietTime=0;
    if(shot){const id=shot.groupId;shot=null;status(resultOf(id));}
  }
}
function step(ms){
  carry+=ms/1000;while(carry>=1/120){advance(1/120);carry-=1/120;}
}
function frame(t){
  const ms=lastTime?Math.min(50,t-lastTime):0;lastTime=t;
  if(inMotion)step(ms*(reduced.matches&&shot?2:1));if(dirty)draw();requestAnimationFrame(frame);
}
board.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||shot)return;
  const p=point(e),d=which(p);if(!d)return;e.preventDefault();board.focus({preventScroll:true});take(d,p,e.pointerId,e.timeStamp);board.setPointerCapture(e.pointerId);
});
board.addEventListener('pointermove',e=>{
  const p=point(e);if(hand?.id===e.pointerId)moveHand(p,e.timeStamp);
  board.style.cursor=hand?'grabbing':which(p)&&!shot?'grab':'default';
});
board.addEventListener('pointerup',e=>{if(hand?.id===e.pointerId){moveHand(point(e),e.timeStamp);releaseHand(false,e.timeStamp);}});
for(const ev of ['pointercancel','lostpointercapture'])board.addEventListener(ev,e=>{if(hand?.id===e.pointerId)releaseHand(true);});
window.addEventListener('blur',()=>releaseHand(true));
board.addEventListener('keydown',e=>{
  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},dir=arrows[e.key];
  if(shot)return;
  if(dir){e.preventDefault();if(hand?.id==='key')moveHand({x:hand.p.x+dir[0]*layout.unit,y:hand.p.y+dir[1]*layout.unit});else{selected=(selected+(dir[0]||dir[1]*layout.cols)+groups.length)%groups.length;status();}return;}
  if(e.key==='Escape'){releaseHand(true);return;}
  if(e.key===' '){e.preventDefault();if(e.repeat)return;if(hand)releaseHand();else{const d=dice.find(x=>x.groupId===selected);take(d,screen(d.body.position),'key');}}
  if(e.key==='Enter'&&!hand){e.preventDefault();toss(selected);}
});
rollButton.onclick=()=>{if(!hand)toss(selected);};
document.getElementById('reset').onclick=()=>{ordered(true);status(hint);};
async function start(){
  await Promise.all([loadDieArt(),readImage(assets.felt).then(img=>felt=img),document.fonts.ready]);
  createPieces();resize();new ResizeObserver(resize).observe(board);ready=true;draw();status();requestAnimationFrame(frame);
  window.render_game_to_text=()=>JSON.stringify({ready,selected,hand:hand?.d.groupId??null,rolling:shot?.groupId??null,result:document.getElementById('readout').textContent,
    axes:'Origen arriba a la izquierda del lienzo, coordenadas de pantalla en píxeles.',
    pieces:dice.map(d=>({group:d.groupId,sides:d.sides,finish:d.finish,marks:d.marks,value:d.value,center:screen(d.body.position),z:d.body.position.z})),cols:layout.cols});
  window.advanceTime=ms=>{step(clamp(ms,0,20000));draw();};
}
start().catch(e=>{document.getElementById('readout').textContent='No se pudo abrir el estuche.';console.error(e);});
