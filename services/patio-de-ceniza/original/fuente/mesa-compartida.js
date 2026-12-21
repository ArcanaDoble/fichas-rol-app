// Las casillas se encuadran según la ventana. El tablero de Bran se manipula por separado.
const classFrame={x:0,y:0,height:0,grip:null,body:null,target:null,supported:new Map()};
let frameLayout=null;
const drawer=$('mat-drawer'),drawerLeaf=$('equipment-leaf'),drawerHandle=$('mat-lip');
let drawerTravel=100,drawerProgress=0,drawerAim=false,drawerFrame=0,drawerGrip=null,drawerLoad=0,drawerUpHeight=0;
let drawerInvoker=drawerHandle,focusDrawerFromPortrait=false;
const localCenter=e=>({x:e.clientX,y:e.clientY});

function largeTableScale(w,h){
  const blend=clamp(Math.min((w-2000)/380,(h-1150)/200),0,1);
  return mix(1,clamp(Math.min(w/1440,h/850),1,3.1),blend);
}
// Medidas de la ficha del jugador, con los alojamientos en unidades de casilla.
// Encuadrar más terreno escala la pieza completa, incluidos los puntos de agarre.
function fitSharedFurniture(w,h,cols,screenRows,q){
  const side=w>=621&&h<=535;
  const print=side?{width:309,height:161,pitch:51.33}:w<540?{width:378,height:190,pitch:66.84}:{width:860,height:225,pitch:121.36};
  if(masterPrototype&&print.width<=510)print.height+=18;
  const mapW=(cols+.28)*print.pitch,mapH=(screenRows*q+.30)*print.pitch;
  const gap=print.pitch*(side?.45:.82),margin=side?8:10;
  const header=Math.max(44,44*largeTableScale(w,h));
  const groupW=side?mapW+gap+print.width:Math.max(mapW,print.width);
  // El faldón sobresale del paño y forma parte del encuadre de la ficha.
  const apron=masterPrototype?Math.round(print.pitch*.51+15):0;
  const sheetHeight=print.height+apron;
  const groupH=side?Math.max(mapH,sheetHeight):mapH+gap+sheetHeight;
  const natural=Math.max(1,Math.min(w/1360,h/900));
  const scale=Math.min(natural,Math.max(1,w-2*margin)/groupW,Math.max(1,h-header-margin)/groupH);
  const tile=print.pitch*scale;
  const extraY=Math.max(0,h-header-margin-groupH*scale);
  const startY=header+extraY*(side?.5:.38);
  const left=side?(w-groupW*scale)/2+tile*.14:(w-cols*tile)/2;
  const top=startY+tile*.15+(side?(groupH-mapH)*scale/2:0);
  const matX=side?left+cols*tile+tile*.14+gap*scale:(w-print.width*scale)/2;
  const matY=side?startY+(groupH-sheetHeight)*scale/2:startY+(mapH+gap)*scale+Math.min(extraY*.45,tile*1.5);
  weaponMat.style.width=print.width+'px';weaponMat.style.height=print.height+'px';
  weaponMat.style.setProperty('--apron-height',apron+'px');
  weaponMat.toggleAttribute('data-horizontal',print.width>510);
  return {scale,tile,left,top,matX,matY,arenaW:side?matX-gap*scale/2:w,arenaH:side?h:matY-gap*scale/2};
}
function layoutTableFurniture(){
  const {w,height,furniture}=view,scale=view.deskScale||1;
  const wide=w>=621&&height<=535;
  document.body.classList.toggle('large-table',scale>1.001);
  document.body.style.setProperty('--desk-scale',scale);
  const matW=weaponMat.offsetWidth*scale,matH=weaponMat.offsetHeight*scale;
  const x=furniture?.matX??(wide?w-matW-8:(w-matW)/2);
  const y=furniture?.matY??(wide?(height-matH)/2:height-matH-(w<=620?12:10)*scale);
  frameLayout={width:matW,panelHeight:matH,apron:masterPrototype?$('spent-rail').offsetHeight*scale:0,w,h:height,tile:view.tile,matX:x,matY:y};
  positionClassFrame();
  alignClassFittings();
  layoutDrawer(true);tableLayoutChanged();queueMountedCards();
}

function positionClassFrame(){
  if(!frameLayout)return;
  weaponMat.style.left=frameLayout.matX+'px';weaponMat.style.top=frameLayout.matY+'px';
  classFrame.paintPending=true;paintFramePlacement();
}
function paintFramePlacement(){
  if(classFrame.paintPending){
    classFrame.paintPending=false;
    const dx=classFrame.x*view.tile,dy=(classFrame.y-classFrame.height*view.lift)*view.tile;
    weaponMat.style.translate=dx+'px '+dy+'px';
    if(isBagOpen())alignOpenPurse();
    weaponMat.toggleAttribute('data-relocated',Math.abs(classFrame.x)+Math.abs(classFrame.y)>.012);
  }
  if(classFrame.checkDrawer){classFrame.checkDrawer=false;layoutDrawerAfterMove();}
}
function frameSurfaceHeight(){return .11+classFrame.height;}
function seatSurfaceHeight(node){return (drawerLeaf.contains(node)?.07:.11)+classFrame.height;}
function tableRoomBounds(){
  const limits=partidaDirigida?bancoDados.workspace():{left:0,top:0,right:view.w,bottom:view.height};
  const a=ground(limits.left,limits.top),b=ground(limits.right,limits.bottom);
  return {minX:Math.min(a.x,b.x),maxX:Math.max(a.x,b.x),minY:Math.min(a.y,b.y),maxY:Math.max(a.y,b.y)};
}
function frameRestCenter(x,y){
  const l=frameLayout;
  return ground(l.matX+l.width/2+x*view.tile,l.matY+l.panelHeight/2+y*view.tile+.11*view.tile*view.lift);
}
function frameDestination(x,y){
  const b=frameLayout;
  if(masterPrototype){
    const w=bancoDados.workspace();
    return bancoDados.limitSheet(clamp(x,(w.left-b.matX)/b.tile,(w.right-b.width-b.matX)/b.tile),
      clamp(y,(w.top-b.matY)/b.tile,(w.bottom-b.panelHeight-b.apron-b.matY)/b.tile));
  }
  const left=clamp(x,(-b.width*.75-b.matX)/b.tile,(b.w-b.matX-46)/b.tile);
  const top=clamp(y,(22-b.matY)/b.tile,(b.h-b.matY-43)/b.tile);
  return partidaDirigida?bancoDados.limitSheet(left,top):{x:left,y:top};
}
function shiftFrame(x,y,height){
  classFrame.target={...frameDestination(x,y),height,time:0};
  if(classFrame.body)classFrame.body.wakeUp();
  benchSimActive=true;visualDirty=true;
}
function followFrame(){
  const g=classFrame.grip;
  if(g?.moved)shiftFrame(g.goal.x,g.goal.y,reduced.matches?.055:.185);
}
function restFrameAt(x,y,home=false){
  shiftFrame(x,y,0);classFrame.target.released=true;classFrame.target.home=home;
}
function braceDrawer(){
  const frame=classFrame.body;if(!frame||classFrame.target)return;
  const handle=localBox(drawerHandle.parentElement),axis=drawer.dataset.axis;
  const box=tableRect(drawer.getBoundingClientRect()),scale=drawerAxisScale(box,getComputedStyle(drawer),axis);
  const distance=drawerTravel*(1-drawerProgress)*scale;
  const dx=axis==='left'?-distance:axis==='right'?distance:0,dy=axis==='up'?-distance:0;
  const x=Math.min(handle.x,handle.x+dx),y=Math.min(handle.y,handle.y+dy);
  const width=handle.w+Math.abs(dx),height=handle.h+Math.abs(dy);
  let lift=classFrame.height;
  for(const [role,body] of tokenSupports){
    if(!body.collisionResponse)continue;
    const p=project(body.position.x,body.position.y,classFrame.height),radiusPx=radius*(body.tableSize??coinScale(role==='otherFoe'?'foe':role))*view.tile;
    const nearX=p.x-clamp(p.x,x,x+width),nearY=(p.y-clamp(p.y,y,y+height))/view.q;
    if(nearX*nearX+nearY*nearY>radiusPx*radiusPx)continue;
    if(body.aabbNeedsUpdate)body.updateAABB();
    lift=Math.max(lift,body.aabb.upperBound.z+.025);
  }
  classFrame.brace={x:frame.position.x,y:frame.position.y,height:lift,end:0};
  frame.wakeUp();benchSimActive=true;
}
function steadyDrawer(dt){
  const grip=classFrame.brace,b=classFrame.body;if(!grip||!b)return;
  if(classFrame.target||classFrame.grip){classFrame.brace=null;return;}
  if(!drawerFrame&&!drawerGrip){grip.end+=dt;if(grip.end>.10){classFrame.brace=null;return;}}
  b.force.x+=b.mass*((grip.x-b.position.x)*58-b.velocity.x)*47;
  b.force.y+=b.mass*((grip.y-b.position.y)*58-b.velocity.y)*47;
  if(grip.height>.012){
    const vz=clamp((grip.height+.055-b.position.z)*48,-2.5,4.0);
    b.force.z+=b.mass*((vz-b.velocity.z)*54-commonWorld.gravity.z);
  }
}
function driveClassFrame(dt){
  steadyDrawer(dt);
  const b=classFrame.body,t=classFrame.target;
  if(!b||!t)return;
  t.time+=dt;
  const goal=frameRestCenter(t.x,t.y),dx=goal.x-b.position.x,dy=goal.y-b.position.y;
  // Tirar del marco aplica una fuerza amortiguada. El solver resuelve el choque
  // y el peso sobre las piezas; la vista lee después la posición alcanzada.
  const k=34,gain=Math.min(k,12/(Math.hypot(dx,dy)||1));
  const speed=(1-Math.exp(-dt*k))/dt;
  b.force.x+=b.mass*(dx*gain-b.velocity.x)*speed;
  b.force.y+=b.mass*(dy*gain-b.velocity.y)*speed;
  if(!t.released){
    const vz=clamp((t.height+.055-b.position.z)*29,-2.7,3.2);
    b.force.z+=b.mass*((vz-b.velocity.z)*speed-commonWorld.gravity.z);
  }else if((Math.hypot(dx,dy)<.003&&Math.hypot(b.velocity.x,b.velocity.y)<.045)||t.time>.55){
    if(t.home&&Math.hypot(dx,dy)<.025){
      // La muesca de origen del teclado recoge los últimos milímetros.
      b.position.x=goal.x;b.position.y=goal.y;b.aabbNeedsUpdate=true;
      b.force.x=0;b.force.y=0;b.velocity.x=0;b.velocity.y=0;
    }
    classFrame.target=null;classFrame.checkDrawer=true;
  }
}
function readFrameBody(){
  const b=classFrame.body,l=frameLayout;
  if(!b||!l)return;
  const at=project(b.position.x,b.position.y,.11);
  const z=Math.max(0,b.position.z-.055);
  let x=(at.x-l.matX-l.width/2)/view.tile,y=(at.y-l.matY-l.panelHeight/2)/view.tile;
  if(partidaDirigida&&document.body.dataset.mostrador!=='libre'){
    const stop=bancoDados.limitSheet(x,y,z);
    // Incluso un roce menor que el umbral de repintado debe dejar el cuerpo
    // fuera del estuche antes del siguiente barrido.
    const lockX=Math.abs(x-stop.x)>1e-10,lockY=Math.abs(y-stop.y)>1e-10;
    if(lockX||lockY){
      x=stop.x;y=stop.y;
      const center=frameRestCenter(x,y);
      if(view.portrait?lockY:lockX){b.position.x=center.x;b.velocity.x=b.force.x=0;}
      if(view.portrait?lockX:lockY){b.position.y=center.y;b.velocity.y=b.force.y=0;}
      b.aabbNeedsUpdate=true;
    }
  }
  if(Math.abs(classFrame.x-x)+Math.abs(classFrame.y-y)+Math.abs(classFrame.height-z)<.00012)return;
  const dx=(x-classFrame.x)*view.tile;
  const dy=(y-classFrame.y-(z-classFrame.height)*view.lift)*view.tile;
  classFrame.x=x;classFrame.y=y;classFrame.height=z;classFrame.paintPending=true;
  // El paño y su hoja siguen el cuerpo en unidades de mundo. El proxy accesible
  // se mueve al pintar el fotograma, una vez después de todos los subpasos.
  for(const r of [sheetBounds,sheetLeafBounds])if(r){r.x+=dx;r.y+=dy;}
  for(const piece of sheetGearBodies.values())if(piece.sheetRect){piece.sheetRect.x+=dx;piece.sheetRect.y+=dy;}
  visualDirty=true;
}
function frameEligibleTarget(e){
  if(e.target.closest('#mat-grab'))return true;
  if(e.target.closest('button,.tool-tile,.life-stone,.anger-stud,#stone-cup,.leaf-socket,#mat-drawer,#mat-action-cradle,#spent-rail'))return false;
  return !!e.target.closest('#player-mat');
}
weaponMat.addEventListener('pointerdown',e=>{
  if(!ready||e.button!==0||!e.isPrimary||heldDie||benchGrip||!frameEligibleTarget(e))return;
  const top=projectedRay(tablePoint(localCenter(e)),null,r=>!r.body.tableWall&&r.body.collisionResponse);
  if((top?.body.tableDie||top?.body.tableKey&&!top.body.sheetName)&&!e.target.closest('#mat-grab'))return;
  classFrame.grip={id:e.pointerId,start:localCenter(e),ox:classFrame.x,oy:classFrame.y,goal:{x:classFrame.x,y:classFrame.y},moved:false};
  flexClassStrap(true);
  weaponMat.setPointerCapture(e.pointerId);e.preventDefault();e.stopPropagation();
  $('mat-grab').focus({preventScroll:true});
});
weaponMat.addEventListener('pointermove',e=>{
  const g=classFrame.grip;if(!g||e.pointerId!==g.id)return;
  const dx=e.clientX-g.start.x,dy=e.clientY-g.start.y;
  if(!g.moved&&Math.hypot(dx,dy)<4)return;
  if(!g.moved){g.moved=true;weaponMat.dataset.lifting='';audioStart();woodSound('lift',.63,0,1.8);}
  const pitch=view.tile*tableMagnification();
  g.goal={x:g.ox+dx/pitch,y:g.oy+dy/pitch};followFrame();e.preventDefault();
});
function releaseClassFrame(e,cancelled=false){
  const g=classFrame.grip;if(!g||e.pointerId!==g.id)return;
  classFrame.grip=null;flexClassStrap(false);delete weaponMat.dataset.lifting;
  if(weaponMat.hasPointerCapture(g.id))weaponMat.releasePointerCapture(g.id);
  if(!g.moved)return;
  if(cancelled)restFrameAt(g.ox,g.oy);
  else{restFrameAt(g.goal.x,g.goal.y);woodSound('set',.74,0,1.8);}
  followFrame();e.preventDefault();
}
weaponMat.addEventListener('pointerup',e=>releaseClassFrame(e));
weaponMat.addEventListener('pointercancel',e=>releaseClassFrame(e,true));
weaponMat.addEventListener('lostpointercapture',e=>{if(e.target===weaponMat)releaseClassFrame(e,true);});
$('mat-grab').addEventListener('keydown',e=>{
  const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
  if(!dir&&e.key!=='Home')return;e.preventDefault();e.stopPropagation();
  const step=e.shiftKey?.50:.16;
  if(dir)restFrameAt(classFrame.x+step*dir[0],classFrame.y+step*dir[1]);
  else restFrameAt(0,0,true);
  followFrame();
});

function drawerPointHits(p,extra=0){
  p=tablePoint(p);extra/=tableMagnification();
  const r=tableRect(drawer.getBoundingClientRect());
  const hit=b=>p.x>=b.x-extra&&p.x<=b.x+b.w+extra&&p.y>=b.y-extra&&p.y<=b.y+b.h+extra;
  const box=localBox;
  if(!r.width||!hit({x:r.x,y:r.y,w:r.width,h:r.height}))return false;
  return hit(box(drawerHandle))||hit(drawerRailBounds(box(drawerHandle.parentElement)))||!drawerLeaf.hidden&&hit(box(drawerLeaf));
}
function drawerRailBounds(rect){
  const {x,y,w,h}=rect,axis=drawer.dataset.axis;
  const depth=Math.min(axis==='up'?h:w,(masterPrototype?1:9)*(view.deskScale||1));
  if(axis==='up')return {x,y:y+h-depth,w,h:depth};
  return {x:axis==='left'?x+w-depth:x,y,w:depth,h};
}
function drawerAxisScale(box,style,axis){
  const side=axis==='up'?'height':'width';
  return box[side]/(parseFloat(style[side])||box[side]||1)||1;
}
function layoutDrawer(force=false){
  if(drawerGrip||!force&&(drawerAim||drawerProgress>0||drawerFrame))return;
  const mat=tableRect(weaponMat.getBoundingClientRect()),screen=new DOMRect(0,0,view.w,view.height),style=getComputedStyle(weaponMat);
  const scaleX=drawerAxisScale(mat,style,'right'),scaleY=drawerAxisScale(mat,style,'up');
  const wide=view.w>=621&&view.height<=535;
  const room={left:(mat.left-screen.left)/scaleX,right:(screen.right-mat.right)/scaleX,up:(mat.top-screen.top)/scaleY};
  const largerSide=room.left>room.right?'left':'right';
  const axes=wide?['left','right','up']:['up',largerSide,largerSide==='left'?'right':'left'];
  const chrome=(parseFloat(getComputedStyle(drawer).getPropertyValue('--drawer-front'))||36)+6;
  const leafWidth=parseFloat(style.getPropertyValue('--drawer-body-width'))||180;
  const leafHeight=parseFloat(style.getPropertyValue('--drawer-body-height'))||130;
  const rowWidth=parseFloat(style.getPropertyValue('--drawer-row-width'))||2*leafWidth;
  const rowHeight=parseFloat(style.getPropertyValue('--drawer-row-height'))||leafHeight/2+7;
  // Una bandeja corta detrás de las armas deja libre el centro del patio.
  const singleAbove=rowWidth<=Math.min(mat.width/scaleX+4,screen.width/scaleX-8);
  // Deja un pequeño vuelo en ambos extremos antes de duplicar el recorrido
  // lateral de la bandeja y adentrarla en el centro del mapa.
  const sideSpan=Math.min(screen.height/scaleY-8,mat.height/scaleY+20);
  const singleSide=sideSpan<leafHeight;
  const sideWidth=singleSide?rowWidth:leafWidth,sideHeight=singleSide?rowHeight:leafHeight;
  const lateralFits=sideHeight<=sideSpan;
  const need={up:(singleAbove?rowHeight:leafHeight)+chrome,left:sideWidth+chrome,right:sideWidth+chrome};
  const allowed=lateralFits?axes:['up'];
  const axis=allowed.find(a=>room[a]>=need[a])||
    allowed.reduce((best,a)=>room[a]/need[a]>room[best]/need[best]?a:best);
  const up=axis==='up',single=up?singleAbove:singleSide;
  drawer.dataset.axis=axis;drawer.toggleAttribute('data-single-row',single);
  drawerTravel=up?(single?rowHeight:leafHeight):sideWidth;
  drawer.style.setProperty('--drawer-side-height',sideHeight+'px');
  drawDrawer();
  const gear=tableRect(matZones.active.getBoundingClientRect()),r=tableRect(drawer.getBoundingClientRect());
  const start=up?'left':'top',end=up?'right':'bottom',span=up?r.width:r.height,unit=up?scaleX:scaleY;
  const anchor=up?gear.left-9*unit:gear.top+(gear.height-span)/2;
  const inset=Math.min(5*unit,(mat[end]-mat[start]-span)/2);
  const seated=clamp(anchor,mat[start]+inset,mat[end]-span-inset);
  const origin=clamp(seated,screen[start]+4*unit,Math.max(screen[start]+4*unit,screen[end]-span-4*unit));
  drawer.style.setProperty('--drawer-cross',((origin-mat[start])/unit-(up?weaponMat.clientLeft:weaponMat.clientTop))+'px');
}
function layoutDrawerAfterMove(){
  layoutDrawer();
  tableLayoutChanged();
}
function measureDrawerLeaf(){
  drawerUpHeight=Math.max(1,drawerLeaf.offsetHeight,drawerLeaf.scrollHeight);
  return drawerUpHeight;
}
function drawDrawer(){
  const up=drawer.dataset.axis==='up',length='calc(var(--drawer-front,36px) + var(--drawer-open) + var(--drawer-border,2px))';
  drawer.style.setProperty('--drawer-run',drawerTravel+'px');
  drawer.style.setProperty('--drawer-open',drawerTravel*drawerProgress+'px');
  drawer.style.setProperty('--drawer-progress',drawerProgress);
  drawer.style[up?'height':'width']=length;drawer.style[up?'width':'height']='';
}
function placeDrawer(fraction){
  const value=clamp(fraction,0,1);if(drawerProgress===value)return;
  drawerProgress=value;if(drawerAim&&!drawerGrip&&value>0)drawerLeaf.inert=false;
  drawDrawer();tableLayoutChanged();
}
function setDrawerLoad(value){
  const load=clamp(value,0,1);if(drawerLoad===load)return;
  drawerLoad=load;drawer.style.setProperty('--drawer-load',load);visualDirty=true;
}
function uncoverDrawer(){
  if(!drawerLeaf.hidden)return;
  drawerLeaf.hidden=false;
  if(drawer.dataset.axis==='up'){drawerTravel=measureDrawerLeaf();drawDrawer();}
  queueMountedCards();
}
function setDrawerLabels(open){
  drawerHandle.setAttribute('aria-expanded',String(open));
  drawerHandle.setAttribute('aria-label',open?'Cerrar el cajón de equipo':'Abrir el cajón de equipo');
  drawerHandle.title=open?'Empuja el asa para guardar el equipo':'Tira del asa para ver el equipo';
  const portrait=$('mat-portrait');
  portrait.setAttribute('aria-expanded',String(open));portrait.setAttribute('aria-controls','equipment-leaf');
  portrait.setAttribute('aria-label',open?'Bran · cerrar el cajón de equipo':'Bran · abrir el cajón de equipo');
  portrait.title=open?'Bran · cerrar el equipo':'Bran · ver equipo';
}
function stopDrawer(){
  if(drawerFrame)cancelAnimationFrame(drawerFrame);
  drawerFrame=0;
}
function toggleMatDrawer(open,animate=true,{speed=0,fromGrip=false,pressedAt=-Infinity}={}){
  if(open&&isBagOpen()&&!benchGrip&&!lootGrip)setBagOpen(false);
  if(drawerGrip){
    const id=drawerGrip.id;drawerGrip=null;
    flexDrawerStrap(false);
    if(drawerHandle.hasPointerCapture(id))drawerHandle.releasePointerCapture(id);
  }
  if(open&&!drawerProgress&&!fromGrip)layoutDrawerAfterMove();
  stopDrawer();drawerAim=!!open;setDrawerLabels(drawerAim);
  if(animate&&drawerProgress!==Number(open)&&!classFrame.brace)braceDrawer();
  if(open)drawerInvoker=document.activeElement===$('mat-portrait')?$('mat-portrait'):drawerHandle;
  else{focusDrawerFromPortrait=false;if(drawerLeaf.contains(document.activeElement))drawerInvoker.focus({preventScroll:true});}
  drawerLeaf.inert=!open||drawerProgress===0;uncoverDrawer();
  const start=drawerProgress,goal=open?1:0,delta=start-goal;
  const load=drawerLoad,omega=open?29:32;
  const velocity=Math.sign(-delta)*clamp(speed*Math.sign(-delta),0,Math.abs(delta)*omega*.82);
  const t0=Math.max(performance.now(),pressedAt+75),sound=animate&&(fromGrip||Math.abs(delta)>.02);
  drawer.dataset.motion='settling';
  if(sound&&!fromGrip){audioStart();woodSound('slide',open?.42:.32,0,1.2);}
  function finish(){
    placeDrawer(goal);drawerFrame=0;setDrawerLoad(0);drawer.dataset.motion='idle';
    drawerLeaf.hidden=!open;drawerLeaf.inert=!open;tableLayoutChanged();
    if(open&&focusDrawerFromPortrait){
      focusDrawerFromPortrait=false;
      if(document.activeElement===$('mat-portrait')){
        const first=drawerLeaf.querySelector('.card-handle:not(:disabled)')||drawerLeaf.querySelector('button:not(:disabled)');
        (first||drawerHandle).focus({preventScroll:true});
      }
    }
    if(sound&&!open)woodSound('set',.32,0,1.2);
    if(!open)layoutDrawerAfterMove();
  }
  if(reduced.matches||!animate||Math.abs(delta)<.0001){finish();return;}
  function settle(now){
    const t=Math.max(0,(now-t0)/1000);
    const offset=(delta+(velocity+omega*delta)*t)*Math.exp(-omega*t);
    if(Math.abs(offset)*drawerTravel<.18||t>.47){finish();return;}
    setDrawerLoad(load*Math.max(0,1-t/.13)**2);
    placeDrawer(goal+offset);drawerFrame=requestAnimationFrame(settle);
  }
  drawerFrame=requestAnimationFrame(settle);
}
function drawerInput(e,g){
  const dx=e.clientX-g.start.x,dy=e.clientY-g.start.y;
  return g.axis==='up'?[-dy,dx]:[g.axis==='left'?-dx:dx,dy];
}
function trackDrawer(e,g){
  const [along,cross]=drawerInput(e,g);
  g.strayed||=Math.abs(cross)>12;
  if(!g.moved&&Math.abs(along)<4)return;
  g.moved=true;
  const local=along/g.scale,dist=Math.abs(local);
  // En el tope, los primeros milímetros tensan el cuero. Una vez tenso
  // el frente recorre exactamente la distancia que marca la mano.
  const atStop=g.startFraction<.003||g.startFraction>.997;
  const u=atStop?clamp((dist-4)/16,0,1):1;
  const raw=g.startFraction+local*u*u*(3-2*u)/drawerTravel;
  const excess=Math.abs(raw-clamp(raw,0,1))*drawerTravel;
  if(!g.sliding&&clamp(raw,0,1)!==g.startFraction){
    g.sliding=true;braceDrawer();uncoverDrawer();drawerLeaf.inert=true;
    audioStart();woodSound('slide',.39,0,1.2);
  }
  setDrawerLoad(.27+.34*Math.min(1,dist/14)+Math.min(.39,excess/18));
  placeDrawer(raw);
  const now=e.timeStamp,dt=now-g.lastTime;
  if(dt>0&&along!==g.lastDistance){
    const sample=(along-g.lastDistance)/Math.max(6,dt);
    g.speed=dt>90?sample:mix(g.speed,sample,.6);
    g.lastTime=now;g.lastDistance=along;
  }
  g.farthest=g.was?Math.min(g.farthest,along):Math.max(g.farthest,along);
}
drawerHandle.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||drawerGrip||heldDie||benchGrip||classFrame.grip)return;
  stopDrawer();
  const axis=drawer.dataset.axis,scale=drawerAxisScale(drawer.getBoundingClientRect(),getComputedStyle(drawer),axis);
  drawerGrip={id:e.pointerId,axis,scale,start:localCenter(e),startFraction:drawerProgress,was:drawerAim,moved:false,sliding:false,strayed:false,
    pressedAt:performance.now(),
    lastTime:e.timeStamp,lastDistance:0,speed:0,farthest:0};
  flexDrawerStrap(true);
  drawer.dataset.motion='held';setDrawerLoad(reduced.matches?0:.27);
  drawerHandle.focus({preventScroll:true});drawerHandle.setPointerCapture(e.pointerId);e.preventDefault();
});
drawerHandle.addEventListener('pointermove',e=>{
  const g=drawerGrip;if(!g||e.pointerId!==g.id)return;
  trackDrawer(e,g);e.preventDefault();
});
function releaseDrawer(e,cancelled=false){
  const g=drawerGrip;if(!g||g.id!==e.pointerId)return;
  if(!cancelled&&Number.isFinite(e.clientX))trackDrawer(e,g);
  drawerGrip=null;flexDrawerStrap(false);
  if(drawerHandle.hasPointerCapture(g.id))drawerHandle.releasePointerCapture(g.id);
  let goal=g.was,speed=0;
  if(!cancelled&&g.moved){
    const span=drawerTravel*g.scale,along=g.lastDistance;
    speed=e.timeStamp-g.lastTime<95?g.speed:0;
    const detent=clamp(span*.14,16,30),retreat=Math.abs(g.farthest-along);
    if(Math.abs(speed)>.42&&Math.abs(along)>9)goal=speed>0;
    else if(retreat<detent&&Math.abs(along)>=detent)goal=along>0;
    else goal=drawerProgress>=.5;
    speed=speed*1000/span;
  }else if(!cancelled&&!g.strayed)goal=!g.was;
  toggleMatDrawer(goal,true,{speed,fromGrip:g.sliding,pressedAt:g.moved||cancelled?-Infinity:g.pressedAt});e.preventDefault();
}
drawerHandle.addEventListener('pointerup',e=>releaseDrawer(e));
drawerHandle.addEventListener('pointercancel',e=>releaseDrawer(e,true));
drawerHandle.addEventListener('lostpointercapture',e=>{if(e.target===drawerHandle)releaseDrawer(e,true);});
function activateDrawerHandle(open){
  const pressedAt=performance.now();
  flexDrawerStrap(true);flexDrawerStrap(false);
  toggleMatDrawer(open,true,{pressedAt});
}
drawerHandle.addEventListener('click',e=>{
  if(!e.detail&&!e.pointerType&&!drawerGrip)activateDrawerHandle(!drawerAim);
});
drawer.addEventListener('keydown',e=>{
  if(benchGrip||heldDie)return;
  if(e.key==='Escape'){
    if(drawerGrip)releaseDrawer({pointerId:drawerGrip.id,preventDefault(){}},true);
    else if(drawerAim){toggleMatDrawer(false);drawerInvoker.focus({preventScroll:true});}
    else return;
  }else{
    if(e.target!==drawerHandle||drawerGrip)return;
    const keys=drawer.dataset.axis==='up'?['ArrowUp','ArrowDown']:drawer.dataset.axis==='right'?['ArrowRight','ArrowLeft']:['ArrowLeft','ArrowRight'];
    if(e.key==='End'||e.key===keys[0]){if(!drawerAim)activateDrawerHandle(true);}
    else if(e.key==='Home'||e.key===keys[1]){if(drawerAim)activateDrawerHandle(false);}
    else return;
  }
  e.preventDefault();e.stopPropagation();
});
$('mat-portrait').setAttribute('aria-controls','equipment-leaf');
$('mat-portrait').addEventListener('click',e=>{focusDrawerFromPortrait=!drawerAim&&!e.detail&&!e.pointerType;},true);
drawer.dataset.motion='idle';drawerLeaf.inert=drawerLeaf.hidden;

window.addEventListener('blur',()=>{
  if(classFrame.grip)releaseClassFrame({pointerId:classFrame.grip.id,preventDefault(){}},true);
  if(drawerGrip)releaseDrawer({pointerId:drawerGrip.id,preventDefault(){}},true);
});
function sharedTableSummary(){
  const r=localBox(weaponMat),h=localBox(drawerHandle),f=localBox($('mat-grab'));
  const k=tableMagnification(),offset=screenPoint({x:0,y:0});
  const center=b=>screenPoint({x:b.x+b.w/2,y:b.y+b.h/2});
  return {patioFijo:true,zoom:k,encuadre:[offset.x,offset.y],marco:{...screenPoint(r),w:r.w*k,h:r.h*k},agarre:center(f),elevacion:classFrame.height,
    abierta:drawerAim,cajon:drawerProgress,direccion:drawer.dataset.axis,asa:center(h)};
}
