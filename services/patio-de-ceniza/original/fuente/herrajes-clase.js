// El herraje visible y los controles accesibles viajan con la misma tabla.
const carryStrap={from:0,to:0,at:-1000,duration:1};
function strapElevation(now){
  const t=clamp((now-carryStrap.at)/carryStrap.duration,0,1);
  const ease=carryStrap.to?1-(1-t)**3:1-(1-t)**2*Math.cos(t*Math.PI*1.42);
  return mix(carryStrap.from,carryStrap.to,ease);
}
function flexClassStrap(gripped){
  if(masterPrototype)return;
  const now=performance.now();
  carryStrap.from=strapElevation(now);carryStrap.to=gripped?1:0;
  carryStrap.at=now;carryStrap.duration=reduced.matches?1:gripped?135:245;
  visualDirty=true;
}
const drawerStrap={held:false,from:0,at:-1000,releaseAt:-1000,releaseFrom:0};
function drawerRise(now){
  const t=clamp((now-drawerStrap.at)/(reduced.matches?1:130),0,1);
  return mix(drawerStrap.from,1,1-(1-t)**3);
}
function drawerStrapElevation(now){
  if(drawerStrap.held||now<drawerStrap.releaseAt)return drawerRise(now);
  const t=clamp((now-drawerStrap.releaseAt)/(reduced.matches?1:220),0,1);
  // El tirador vuelve al travesaño tras un rebote pequeño.
  const fall=t*t;
  return drawerStrap.releaseFrom*(1-fall)**2*Math.cos(fall*Math.PI);
}
function flexDrawerStrap(held){
  if(drawerStrap.held===held)return;
  const now=performance.now();
  if(held){
    drawerStrap.from=drawerStrapElevation(now);drawerStrap.at=now;
  }else{
    drawerStrap.releaseAt=Math.max(now,drawerStrap.at+(reduced.matches?0:90));
    drawerStrap.releaseFrom=drawerRise(drawerStrap.releaseAt);
  }
  drawerStrap.held=held;visualDirty=true;
}
function classFittingsMoving(){
  const drawerUntil=drawerStrap.held?drawerStrap.at+140:drawerStrap.releaseAt+234;
  return performance.now()<Math.max(carryStrap.at+carryStrap.duration+34,drawerUntil,purseMotionUntil,turnLatch.since+turnLatch.duration+32);
}
// Un rebajo de pulgar tallado en el borde posterior de la ficha.
function paintFingerGrip(g,r,edgeY,unit){
  // El hueco y su labio comparten escala. El área táctil puede crecer por separado.
  const size=48*unit;
  g.save();g.translate(r.x+r.w/2,edgeY+unit);
  g.scale(size/100,size/100);
  const shoulder=new Path2D();
  shoulder.moveTo(-51,0);shoulder.bezierCurveTo(-40,-1,-39,-17,-24,-17);
  shoulder.bezierCurveTo(-10,-18,10,-18,24,-17);shoulder.bezierCurveTo(39,-17,40,-1,51,0);
  shoulder.lineTo(51,3);shoulder.lineTo(-51,3);shoulder.closePath();
  g.save();g.clip(shoulder);paintJoineryStock(g,-52,-19,104,23);
  const bevel=g.createLinearGradient(0,-18,0,3);
  bevel.addColorStop(0,'#dbb4807a');bevel.addColorStop(.22,'#2a1b1338');bevel.addColorStop(1,'#35221626');
  g.fillStyle=bevel;g.fill(shoulder);g.restore();
  const recess=new Path2D();
  recess.moveTo(-35,.35);recess.bezierCurveTo(-30,-12,-15,-12,0,-12);
  recess.bezierCurveTo(15,-12,30,-12,35,.35);recess.bezierCurveTo(27,4,-28,4,-35,.35);recess.closePath();
  g.save();g.clip(recess);paintJoineryStock(g,-35,-13,70,18);
  const cove=g.createLinearGradient(0,-12,0,4);
  cove.addColorStop(0,'#1a100cbf');cove.addColorStop(.28,'#110b08e8');cove.addColorStop(.6,'#27170eae');
  cove.addColorStop(.87,'#c9a27455');cove.addColorStop(1,'#e0bf9066');
  g.fillStyle=cove;g.fill(recess);g.restore();g.restore();
}

// La anilla gira sobre sus goznes. En un cajón lateral, la altura sigue
// proyectándose hacia arriba en pantalla aunque cambie la dirección de apertura.
function paintHingedBail(left,w){
  const axis=drawer.dataset.axis,side=axis!=='up';
  const pull=drawerStrapElevation(performance.now())*(reduced.matches?.12:1);
  const angle=.12+pull*.68,depth=side?1:view.q;
  const height=w*drawerBail.height/drawerBail.width*1.06,pivot=height*.13;
  const lift=view.lift*Math.sin(angle),tilt=side?0:-lift;
  const shear=side?(axis==='left'?1:-1)*lift:0;
  const y=-(height*.5-pivot)*(depth*Math.cos(.12)-(side?0:view.lift*Math.sin(.12)));
  ctx.save();ctx.translate(left,y);
  for(const x of [w*.076,w*.922]){
    ctx.beginPath();ctx.ellipse(x,0,w*.078,w*.094,0,0,tau);
    ctx.fillStyle='#503a28';ctx.fill();ctx.strokeStyle='#ae8a596e';ctx.lineWidth=w*.014;ctx.stroke();
  }
  ctx.save();ctx.translate(w*.018,height*.10);ctx.scale(1,depth*Math.cos(angle));
  ctx.globalAlpha=.36;ctx.drawImage(bailShadow,0,-pivot,w,height);ctx.restore();
  const thickness=w*.027,fallX=side?(axis==='right'?1:-1):0,fallY=side?0:1;
  ctx.save();ctx.translate(fallX*thickness,fallY*thickness);
  ctx.transform(1,0,shear,depth*Math.cos(angle)+tilt,0,0);
  ctx.drawImage(bailEdge,0,-pivot,w,height);ctx.restore();
  ctx.save();ctx.transform(1,0,shear,depth*Math.cos(angle)+tilt,0,0);
  ctx.drawImage(drawerBail,0,-pivot,w,height);ctx.restore();
  // Los casquillos siguen atornillados mientras gira el cuerpo de la anilla.
  const sw=drawerBail.width,sh=drawerBail.height;
  for(const u of [0,.833])ctx.drawImage(drawerBail,u*sw,0,sw*.167,sh*.23,u*w,-pivot*depth,w*.167,height*.23*depth);
  ctx.restore();
}
function paintLeatherBand(r,h){
  if(Math.abs(h)<.08)ctx.drawImage(strapArt,r.x,r.y,r.w,r.h);
  else{
    // Cada extremo sigue clavado. Cizallar tiras contiguas curva el cuero sin romper la costura.
    const slices=12,sw=strapArt.width/slices,dw=r.w/slices;
    const offset=u=>-h*Math.sin(Math.PI*clamp((u-.12)/.76,0,1))**2;
    for(let i=0;i<slices;i++){
      const a=offset(i/slices),b=offset((i+1)/slices);
      ctx.save();ctx.transform(1,(b-a)/dw,0,1,r.x+i*dw,r.y+a);
      ctx.drawImage(strapArt,i*sw,0,sw,strapArt.height,0,0,dw+.12,r.h);ctx.restore();
    }
  }
}
function paintClassCarryStrap(r){
  const lift=strapElevation(performance.now()),h=r.h*lift*(reduced.matches?.12:.46);
  ctx.save();
  if(Math.abs(h)>=.08){
    ctx.fillStyle='#21170f54';ctx.beginPath();ctx.ellipse(r.x+r.w*.50,r.y+r.h*.69,r.w*.36,r.h*.13,0,0,tau);ctx.fill();
  }
  paintLeatherBand(r,h);
  ctx.drawImage(strapFeet,r.x,r.y,r.w,r.h);ctx.restore();
}

// El vientre de la correa deja su huella en el nogal. Los pies de latón
// permanecen atornillados en el mismo punto al tirar de la tira.
function paintDrawerStrap(left,w,h){
  const unit=view.deskScale||1,lift=drawerStrapElevation(performance.now());
  const bandH=Math.min(h*.90,w*.31);
  const r={x:left,y:-bandH*.50,w,h:bandH};
  const travel=reduced.matches?2*unit:Math.min(w*.19,h*.63);
  const arch=-bandH*.08+travel*lift*(1+drawerLoad*.12);
  const shadow=Math.max(0,lift);
  ctx.save();
  ctx.translate(left+w*(.5+shadow*.016),bandH*(.20+shadow*.15));
  ctx.scale(w*.45,bandH*(.19+shadow*.095));
  const shade=ctx.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'#160d08bf');shade.addColorStop(.5,'#21130c7a');shade.addColorStop(1,'#21130c00');
  ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
  paintLeatherBand(r,arch);
  const end=w*.18,source=strapFeet.naturalWidth*.18;
  ctx.drawImage(strapFeet,0,0,source,strapFeet.naturalHeight,left,r.y,end,bandH);
  ctx.drawImage(strapFeet,strapFeet.naturalWidth-source,0,source,strapFeet.naturalHeight,left+w-end,r.y,end,bandH);
}

function mountClassFittings(){
  if(!masterPrototype)weaponMat.append(bagDock);
  weaponMat.append($('turn-stone'));
  if(masterPrototype)$('mat-grab').title='Mover la ficha de Bran · arrastra por la hendidura o usa las flechas. Inicio la devuelve a su sitio.';
  weaponMat.classList.add('printed-class');
  alignClassFittings();
  visualDirty=true;
}
function alignClassFittings(){
  if(!weaponMat.classList.contains('printed-class'))return;
  const frame=tableRect(weaponMat.getBoundingClientRect()),scale=view.deskScale||1;
  if(masterPrototype){
    const portrait=frameRect($('mat-portrait')),grab=$('mat-grab');
    grab.style.setProperty('--carry-center',((portrait.x+portrait.w/2-frame.left)/scale-weaponMat.clientLeft)+'px');
  }
  for(const [el,seat] of [[bagDock,$('mat-purse')],[$('turn-stone'),$('mat-turn-place')]]){
    if(!seat)continue;
    const r=tableRect(seat.getBoundingClientRect());
    el.style.left=((r.left-frame.left)/scale-weaponMat.clientLeft)+'px';
    el.style.top=((r.top-frame.top)/scale-weaponMat.clientTop)+'px';
    el.style.width=r.width/scale+'px';el.style.height=r.height/scale+'px';
  }
  alignOpenPurse();
}
function alignOpenPurse(){
  if(bagDock.parentElement!==weaponMat)return;
  const r=tableRect(bagDock.getBoundingClientRect()),scale=view.deskScale||1;
  const scene=new DOMRect(0,0,view.w,view.height);
  const w=inventory.offsetWidth,h=inventory.offsetHeight;
  if(!w||!h||!r.width)return;
  const margin=7*scale,half=w*scale/2;
  const x=clamp(r.left+r.width/2,scene.left+half+margin,scene.right-half-margin);
  // La tapa gira por encima del forro. Si la mesa llega al borde, la boca queda al alcance.
  const y=clamp(r.top+r.height*.48-h*scale,scene.top+h*.81*scale+margin,scene.bottom-h*scale-margin);
  inventory.style.left=(x-half-r.left)/scale+'px';inventory.style.top=(y-r.top)/scale+'px';
  const icon=tableRect(bagToggle.querySelector('.belt-bag').getBoundingClientRect());
  inventory.style.setProperty('--packed-x',((r.left+r.width/2-x)/scale)+'px');
  inventory.style.setProperty('--packed-y',((r.top+r.height/2+icon.height/2-y-h*scale)/scale)+'px');
  inventory.style.setProperty('--bag-fold',(icon.width/(w*scale))+','+(icon.height/(h*scale)));
}

let foldedPurseArt,purseMotionUntil=0;
async function preparePursePiece(){
  const [pouch,lid]=await Promise.all([readImage(assets.bagBody),readImage(assets.bagLid)]);
  const c=document.createElement('canvas');c.width=256;c.height=134;
  const ink=c.getContext('2d');
  ink.drawImage(pouch,0,c.height*.154,c.width,c.height*.78);
  ink.drawImage(lid,6,3,c.width-12,c.height-12);
  foldedPurseArt=c;
}
function paintClassPurse(){
  if(!foldedPurseArt||!weaponMat.contains(bagDock))return;
  const shifting=performance.now()<purseMotionUntil;
  if(isBagOpen()&&!shifting)return;
  const belt=bagToggle.querySelector('.belt-bag'),r=frameRect(belt);
  if(r.w<1||r.h<1)return;
  ctx.save();
  if(shifting)ctx.globalAlpha=Number(getComputedStyle(belt).opacity);
  ctx.shadowColor='#17110bbb';ctx.shadowBlur=1.5*(view.deskScale||1);ctx.shadowOffsetY=2*(view.deskScale||1);
  ctx.drawImage(foldedPurseArt,r.x,r.y,r.w,r.h);ctx.restore();
}

// El pasador marca de quién es el turno. El contacto usa el mismo asiento que su dibujo.
const turnLatch={from:0,stop:0,since:-1000,duration:0,hold:null,shoe:null};
function turnLatchPosition(now=performance.now()){
  if(turnLatch.hold)return turnLatch.hold.fraction;
  const t=clamp((now-turnLatch.since)/Math.max(1,turnLatch.duration),0,1);
  return mix(turnLatch.from,turnLatch.stop,1-(1-t)**3);
}
function settleTurnLatch(stop,from=turnLatchPosition()){
  turnLatch.from=from;turnLatch.stop=stop;turnLatch.since=performance.now();
  turnLatch.duration=reduced.matches?0:Math.max(75,190*Math.abs(stop-from));
  visualDirty=true;
}
function updateTurnLatch(button){
  if(partidaDirigida){piezasDirigidas.pintarPasador(button);return;}
  const away=room.turn==='foe'||room.heroEnded;
  const stop=away?1:0;
  if(button.disabled&&turnLatch.hold)cancelTurnLatch(button);
  if(!turnLatch.hold&&stop!==turnLatch.stop)settleTurnLatch(stop);
  button.textContent=room.phase==='roundEnd'?'Cedido':away?'Goblin':'Ceder turno';
  button.title=away?(room.phase==='roundEnd'?'Turno cedido':'Turno del goblin'):'Ceder turno al goblin · toca o desliza el pasador hacia la derecha';
  button.setAttribute('aria-label',button.title);visualDirty=true;
}
function latchGeometry(width,height,scale){
  if(masterPrototype){
    const w=Math.min(width-2*scale,146*scale),h=Math.min(height-2*scale,w*.30,34*scale);
    const inset=w*.13,bolt=w*.28,travel=w-2*inset-bolt-h*.07;
    return {w,h,inset,travel,bolt};
  }
  const gap=Math.min(4*scale,width*.04),w=Math.min(width-2*gap,94*scale);
  const h=Math.min(w*.29,height*.50,24*scale);
  const bolt=Math.min(w*.43,h*1.36),inset=h*.16;
  return {w,h,bolt,inset,travel:w-bolt-2*inset};
}
function cancelTurnLatch(button){
  const held=turnLatch.hold;if(!held)return;
  turnLatch.hold=null;settleTurnLatch(turnLatch.stop,held.fraction);
  if(button.hasPointerCapture(held.id))button.releasePointerCapture(held.id);
}
function mountTurnLatch(button){
  button.textContent='Ceder turno';
  function pass(){
    if(button.disabled||button.hidden||!partidaDirigida&&room.phase!=='turn')return;
    audioStart();woodSound('seat',.5,0,.65);endTurn();
  }
  button.addEventListener('pointerdown',e=>{
    if(button.disabled||turnLatch.hold||e.button!==0||!e.isPrimary)return;
    const r=button.getBoundingClientRect(),m=latchGeometry(r.width,r.height,(view.deskScale||1)*tableMagnification());
    const start=turnLatchPosition();
    turnLatch.hold={id:e.pointerId,x:e.clientX,y:e.clientY,travel:m.travel,start,moved:false,fraction:start};
    button.setPointerCapture(e.pointerId);e.preventDefault();audioStart();visualDirty=true;
  });
  function track(e){
    const g=turnLatch.hold;
    if(!g||g.id!==e.pointerId)return;
    const dx=e.clientX-g.x;
    if(Math.hypot(dx,e.clientY-g.y)>6)g.moved=true;
    if(g.moved){g.fraction=clamp(g.start+dx/g.travel,0,1);visualDirty=true;}
    return g;
  }
  button.addEventListener('pointermove',track);
  button.addEventListener('pointerup',e=>{
    const g=track(e);if(!g)return;
    const r=button.getBoundingClientRect(),dx=e.clientX-g.x;
    const inside=e.clientY>=r.top-3&&e.clientY<=r.bottom+3&&e.clientX>=r.left-2&&e.clientX<=r.right+7;
    const reachedStop=turnLatch.stop===0
      ?dx>6&&(g.fraction>=.88||e.clientX>=r.right-r.width*.14)
      :dx< -6&&(g.fraction<=.12||e.clientX<=r.left+r.width*.14);
    const p=tablePoint({x:e.clientX,y:e.clientY});
    const enemy=g.moved&&(overCoin(p,'foe')||isEnemy(cell(ground(p.x,p.y))));
    const handed=inside&&(!g.moved||reachedStop)||enemy;
    cancelTurnLatch(button);if(handed)pass();e.preventDefault();
  });
  for(const type of ['lostpointercapture','pointercancel'])button.addEventListener(type,()=>cancelTurnLatch(button));
  window.addEventListener('blur',()=>cancelTurnLatch(button));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')cancelTurnLatch(button);});
  button.onclick=e=>{if(e.detail===0)pass();};
}
// El taco y la caja comparten el perfil fresado. El nombre se graba debajo,
// fuera de la carrera, como el de la cubeta de Gastados.
function paintTimberTurnSlide(r,m,label,fraction,pressed,disabled,focused){
  const g=ctx,w=m.w,h=m.h,left=m.inset,width=w-2*left;
  const top=h*.11,depth=h*.38,cut=depth*.23;
  g.save();
  g.translate(r.x+(r.w-w)/2,r.y+(r.h-h)/2);
  g.lineWidth=Math.max(.55,h*.036);
  chamfer(g,left,top,width,depth,cut);
  g.strokeStyle=focused?'#edd3a0':'#a88357';g.stroke();
  g.save();g.clip();
  paintJoineryStock(g,left,top,width,depth);
  const cove=g.createLinearGradient(0,top,0,top+depth);
  cove.addColorStop(0,'#1b100cf2');cove.addColorStop(.32,'#21160fcb');
  cove.addColorStop(.78,'#33201480');cove.addColorStop(1,'#67432955');
  g.fillStyle=cove;g.fillRect(left,top,width,depth);

  const gap=h*.035,x=left+gap+fraction*m.travel,y=top+gap+(pressed?h*.023:0);
  const faceH=depth-gap*2,faceCut=cut-gap*.5;
  chamfer(g,x+h*.027,y+h*.045,m.bolt,faceH,faceCut);
  g.fillStyle='#24160f';g.fill();
  chamfer(g,x,y,m.bolt,faceH,faceCut);g.clip();
  paintJoineryStock(g,x,y,m.bolt,faceH);
  const polish=g.createLinearGradient(0,y,0,y+faceH);
  polish.addColorStop(0,'#f3d09eb0');polish.addColorStop(.20,'#dab18449');
  polish.addColorStop(.48,'#bb95674a');polish.addColorStop(.8,'#895b3540');polish.addColorStop(1,'#432a1bdc');
  g.fillStyle=polish;g.fillRect(x,y,m.bolt,faceH);
  // Una cucharada de gubia deja sitio a la yema del pulgar.
  const cx=x+m.bolt*.5,cy=y+faceH*.5;
  g.beginPath();g.ellipse(cx,cy,m.bolt*.33,faceH*.31,-.045,0,tau);g.clip();
  const hollow=g.createLinearGradient(0,cy-faceH*.31,0,cy+faceH*.31);
  hollow.addColorStop(0,'#2d190fdc');hollow.addColorStop(.33,'#4729199c');
  hollow.addColorStop(.78,'#9b683a3a');hollow.addColorStop(1,'#e1ba859c');
  g.fillStyle=hollow;g.fillRect(x,y,m.bolt,faceH);
  g.restore();

  g.textAlign='center';g.textBaseline='middle';
  g.font='600 '+h*.387+'px "Cinzel de clase",Georgia,serif';
  g.fillStyle='#26190f';g.fillText(label,w/2,h*.816,w*.91);
  g.fillStyle=disabled?'#af9f80':'#e6d3ae';g.fillText(label,w/2,h*.787,w*.91);
  g.restore();
}
function paintTurnLatch(){
  const pass=$('end-turn'),again=$('again'),button=pass.hidden?again:pass;
  if(button.hidden||!weaponMat.contains(button)||!masterPrototype&&!turnLatch.shoe)return;
  const r=frameRect(button),s=view.deskScale||1,m=latchGeometry(r.w,r.h,s);
  if(m.travel<1||r.h<3)return;
  const {w,h,bolt,inset,travel}=m;
  const label=button===again?'Repetir':button.textContent;
  if(masterPrototype){
    paintTimberTurnSlide(r,m,label,button===again?0:turnLatchPosition(),!!turnLatch.hold,button.disabled,button.matches(':focus-visible'));return;
  }
  const fontSize=(w<76*s?9.5:11.5)*s;
  ctx.save();
  ctx.font='600 '+fontSize+'px "Cinzel de clase",Georgia,serif';
  const rows=ctx.measureText('Ceder turno').width>w-2*s?2:1;
  const lines=label==='Ceder turno'&&rows===2?['Ceder','turno']:[label];
  const lineHeight=fontSize*1.03;
  const block=h+3*s+lineHeight*rows;
  const x=r.x+(r.w-w)/2,y=r.y+(r.h-block)/2;
  const offset=button===again?0:turnLatchPosition();
  // Caja de nogal con el canal fresado en una sola pieza. El fondo del canal
  // se ve a ambos lados del pulgar de latón mientras se desplaza.
  const cut=Math.min(h*.26,4*s);
  chamfer(ctx,x,y+.9*s,w,h+1.5*s,cut);ctx.fillStyle='#211b15';ctx.fill();
  ctx.save();chamfer(ctx,x,y,w,h,cut);ctx.clip();
  ctx.drawImage(woodenStock(),x,y,w,h);
  const edge=ctx.createLinearGradient(0,y,0,y+h);edge.addColorStop(0,'#bca07488');edge.addColorStop(.16,'#25190d15');edge.addColorStop(.86,'#46331e22');edge.addColorStop(1,'#271b1399');
  ctx.fillStyle=edge;ctx.fillRect(x,y,w,h);ctx.restore();
  const bed={x:x+inset*.65,y:y+h*.20,w:w-inset*1.3,h:h*.61};
  const recess=ctx.createLinearGradient(0,bed.y,0,bed.y+bed.h);
  recess.addColorStop(0,'#1a1713');recess.addColorStop(.55,'#31291c');recess.addColorStop(1,'#51422d');
  colourRect(ctx,bed,recess,cut*.55);
  line(ctx,bed.x+cut,bed.y+bed.h,bed.x+bed.w-cut,bed.y+bed.h,'#bd9e6888',s*.8);
  if(offset<.84&&button===pass){
    // Una flecha tallada en el tope libre indica el sentido de entrega.
    const tip=x+w-inset*2.9,cy=bed.y+bed.h*.5,mark=h*.15;
    ctx.beginPath();ctx.moveTo(tip-mark,cy-mark);ctx.lineTo(tip,cy);ctx.lineTo(tip-mark,cy+mark);
    ctx.strokeStyle=button.disabled?'#958363':'#e2c598';ctx.lineWidth=Math.max(1,s)*1.15;ctx.lineJoin='round';ctx.stroke();
  }
  const capX=x+inset+offset*travel,capH=h*.95;
  const depressed=turnLatch.hold ? .7*s : 0;
  ctx.shadowColor='#100d0bcb';ctx.shadowOffsetY=1.25*s;ctx.shadowBlur=1.2*s;
  ctx.drawImage(turnLatch.shoe,capX,y-h*.04+depressed,bolt,capH);ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  ctx.textAlign='center';ctx.textBaseline='top';
  ctx.fillStyle=button.disabled?'#c4b79b':'#f3dfb6';
  lines.forEach((text,i)=>ctx.fillText(text,r.x+r.w/2,y+h+3*s+i*lineHeight));
  ctx.restore();
}
