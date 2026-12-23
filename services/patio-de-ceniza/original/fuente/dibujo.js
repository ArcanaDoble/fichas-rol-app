function diamond(g,x,y,r,col){
  g.fillStyle=col;g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();g.fill();
}
function targetCell(p,enemy=false){
  const c=project(p.x,p.y),s=view.tile,h=s*view.q,x=c.x-s/2,y=c.y-h/2;
  const lift=reduced.matches?0:Math.max(2,s*.032),ratio=view.dpr;
  ctx.save();
  ctx.fillStyle='#3b3b2e';ctx.fillRect(x+1,y+1,s-1,h+1);
  if(fitTable){
    const {x:ox,y:oy,k}=floorView;
    ctx.drawImage(tiledFloor,(x+1-ox)/k,(y+1-oy)/k,(s-2)/k,(h-2)/k,x+1,y+1-lift,s-2,h-2);
    if(partidaDirigida&&cartografiaDirigida.ilustrado){
      // Reutiliza el recorte de suelo ya compuesto para que la losa levantada conserve mapa, niebla y relieve.
      const at=screenPoint({x:x+1,y:y+1}),v=groundViewport,zoom=tableMagnification();
      ctx.drawImage(stageGround,(at.x-v.x)*v.dpi,(at.y-v.y)*v.dpi,(s-2)*zoom*v.dpi,(h-2)*zoom*v.dpi,x+1,y+1-lift,s-2,h-2);
    }
  }else ctx.drawImage(backdrop,(x+1)*ratio,(y+1)*ratio,(s-2)*ratio,(h-2)*ratio,x+1,y+1-lift,s-2,h-2);
  ctx.fillStyle=enemy?'#df774733':'#edcd862b';ctx.fillRect(x+1,y+1-lift,s-2,h-2);
  ctx.lineWidth=Math.max(1.3,s*.014);ctx.strokeStyle=enemy?'#e9a083':'#e6cb91';
  ctx.strokeRect(x+1,y+1-lift,s-2,h-2);ctx.restore();
}
function paintDestination(anchor,size=1,enemy=false){
  const span=Math.max(1,size);
  if(!valid(anchor)||!valid({x:anchor.x+span-1,y:anchor.y+span-1}))return;
  for(let y=0;y<span;y++)for(let x=0;x<span;x++)targetCell({x:anchor.x+x,y:anchor.y+y},enemy);
}
function shadow(body,alpha,key=body===hero?'hero':'foe'){
  const k=body.tamano??coinScale(body===hero?'hero':'foe');
  if(fitTable)body=pawnDrawPose(body,key);
  const s=view.tile,p=project(body.x,body.y),z=body.z;
  ctx.save();ctx.globalAlpha=alpha;
  ctx.translate(p.x+(z*.18+.027)*s,p.y+(z*.15+.04)*s);
  ctx.scale(s*k*(radius+.09+z*.16),s*k*(radius+.06+z*.12)*view.q);
  const shade=ctx.createRadialGradient(0,0,.25,0,0,1);
  shade.addColorStop(0,'rgba(5,7,7,'+(.7-z*.24)+')');shade.addColorStop(.61,'rgba(5,7,7,.39)');shade.addColorStop(1,'rgba(5,7,7,0)');
  ctx.fillStyle=shade;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
}
function faceSpace(body){
  const l=oriented(body.leanX,body.leanY);
  const gripBias=(body.enMano||body===hero&&mode==='drag')&&!reduced.matches?.11:0;
  const contact=body.grip||grip;
  const grabX=keyboard?0:clamp(contact.x/view.tile,-.42,.42);
  const grabY=keyboard?0:clamp(contact.y/view.tile,-.42,.42);
  const tx=clamp(l.y+gripBias*(1+grabY*3),-.46,.46),ty=clamp(-l.x-gripBias*(.7+grabX*3),-.46,.46);
  const sx=Math.sin(tx),cx=Math.cos(tx),sy=Math.sin(ty),cy=Math.cos(ty);
  const s=view.tile*(body.tamano??coinScale(body===hero?'hero':'foe')),q=view.q,h=view.lift;
  // Columns of a rotated 3-D basis projected through the same orthographic camera as the board.
  const size=s/view.tile;
  return {o:{...project(body.x,body.y,body.z),z:body.z},a:{x:s*cy,y:s*h*sy,z:-size*sy},
    b:{x:s*sy*sx,y:s*(q*cx-h*cy*sx),z:size*cy*sx},
    up:{x:s*sy*cx,y:s*(-q*sx-h*cy*cx),z:size*cy*cx}};
}
const restingTokens={};
// Escalones de resolución para conservar el grabado sin rehacerlo en cada paso del zoom.
function tableTextureDpi(w,h,budget){
  const density=(view.dpr||1)*2**Math.ceil(Math.log2(tableMagnification()));
  return Math.min(density,Math.sqrt(budget/Math.max(1,w*h)),4096/Math.max(1,w,h));
}
function drawCoin(body,role,alpha,portrait=portraits[role],key=role,marks=0,face=null){
  if(alpha<=.002)return;
  const struck=feedback?.actor?feedback.actor===key:feedback?.role===role&&(role!=='foe'||body===foe);
  const flash=struck&&feedback.blocks>0&&damageAge<.145;
  if(fitTable&&!face)body=pawnDrawPose(body,key);
  const f=face||faceSpace(body);
  ctx.save();ctx.globalAlpha=alpha;
  if(!face&&!partidaDirigida&&key===role&&room?.turn===role&&room.phase!=='roundEnd'&&room.phase!=='over'){
    drawTurnFlag(turnFlagPlacement(f,body.tamano??coinScale(role)));
  }
  if(fitTable&&!flash&&!body.enMano&&!body.leanX&&!body.leanY&&!(role==='hero'&&mode==='drag')){
    const s=view.tile*(body.tamano??coinScale(role)),extent=Math.ceil(s*.62+3);
    const dpi=tableTextureDpi(2*extent,2*extent,1024*1024);
    let stamp=restingTokens[key];
    if(!stamp||stamp.tileSize!==s||stamp.dpi!==dpi||stamp.portrait!==portrait||stamp.pitch!==view.q||stamp.marks!==marks){
      const tile=document.createElement('canvas');tile.width=tile.height=Math.ceil(extent*2*dpi);
      const ink=tile.getContext('2d');ink.scale(dpi,dpi);
      paintCoinMesh(ink,{...f,o:{x:extent,y:extent}},role,false,portrait,marks);
      stamp=restingTokens[key]={tile,tileSize:s,dpi,portrait,pitch:view.q,marks};
    }
    ctx.drawImage(stamp.tile,f.o.x-extent,f.o.y-extent,stamp.tile.width/dpi,stamp.tile.height/dpi);
  }else paintCoinMesh(ctx,f,role,flash,fitTable?paintedRelief.pawn(portrait,f):portrait,marks);
  ctx.restore();
}
function lifeArc(){
  const p=project(foe.x,foe.y),r=view.tile*coinScale('foe')*(radius+.077);
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,view.q);ctx.lineCap='butt';
  for(let i=0;i<5;i++){
    const a=.23*Math.PI+i*.108*Math.PI;
    ctx.beginPath();ctx.arc(0,0,r,a,a+.09*Math.PI);ctx.lineWidth=Math.max(4,view.tile*.052);ctx.strokeStyle='#332825';ctx.stroke();
    ctx.lineWidth=Math.max(2.2,view.tile*.029);ctx.strokeStyle=i<health?'#e6a28a':'#67544c';ctx.stroke();
  }
  ctx.restore();
}
function impactFX(){
  for(const p of particles){
    const pos=project(p.x,p.y,p.z),v=oriented(p.vx,p.vy),len=(1-p.age/p.life)*view.tile*.033;
    ctx.globalAlpha=Math.max(0,1-p.age/p.life);
    line(ctx,pos.x,pos.y,pos.x-v.x*len,pos.y-(v.y*view.q-p.vz*view.lift)*len,'#ffe1a0',Math.max(1,view.tile*.013));
  }
  ctx.globalAlpha=1;
  if(feedback&&damageAge<.99)drawDamageNumber();
}
function drawDamageNumber(){
  const t=damageAge,s=view.tile,p=project(feedback.position.x,feedback.position.y,.72);
  const size=clamp(s*.51,34,82),quiet=reduced.matches;
  const lift=quiet?.04:.06+.22*(1-Math.exp(-5*t));
  const pop=quiet?1:t<.105?mix(.76,1.17,ease(t/.105)):t<.23?mix(1.17,1,ease((t-.105)/.125)):1;
  const horizontal=oriented(impactDirection.x,impactDirection.y).x;
  ctx.save();ctx.translate(p.x-s*horizontal*.30,p.y-s*(lift+.09));ctx.rotate(quiet?0:-.075);
  ctx.scale(pop,pop);ctx.globalAlpha=clamp((.99-t)/.24,0,1);
  ctx.font=size+'px "Pirata One"';ctx.textAlign='left';ctx.textBaseline='alphabetic';
  if(feedback.blocks===0){
    ctx.font='700 '+Math.max(15,size*.47)+'px Cinzel,Georgia';ctx.textAlign='center';ctx.lineJoin='round';
    ctx.lineWidth=3;ctx.strokeStyle='#21342e';ctx.fillStyle='#e0e7d2';ctx.strokeText('Contenido',0,0);ctx.fillText('Contenido',0,0);ctx.restore();return;
  }
  const digit=String(feedback.blocks),m=ctx.measureText(digit),y=m.actualBoundingBoxAscent*.40;
  const minus=size*.28,gap=size*.056,left=-(minus+gap+m.width)*.5,digitX=left+minus+gap;
  const minusY=y-m.actualBoundingBoxAscent*.48;
  function glyph(color,stroke){
    polygon(ctx,[[left,minusY+size*.012],[left+minus*.20,minusY-size*.055],
      [left+minus,minusY-size*.055],[left+minus*.81,minusY+size*.022]]);
    ctx.fillStyle=color;
    if(stroke){ctx.stroke();ctx.strokeText(digit,digitX,y);}
    ctx.fill();ctx.fillText(digit,digitX,y);
  }
  ctx.lineJoin='round';ctx.lineWidth=Math.max(2,size*.060);ctx.strokeStyle='#331d19';
  ctx.save();ctx.translate(size*.024,size*.065);glyph('#8e3627',true);ctx.restore();
  ctx.strokeStyle='#643124';ctx.lineWidth=Math.max(1.4,size*.038);
  const ink=ctx.createLinearGradient(0,y-m.actualBoundingBoxAscent,0,y);
  ink.addColorStop(0,'#fff4cd');ink.addColorStop(.62,'#f6cf98');ink.addColorStop(1,'#e09863');
  glyph(ink,true);ctx.restore();
}
// En 4K, componer un lienzo transparente que cubre toda la ventana cuesta más que
// la simulación de dados. La cámara, los controles y los cuerpos siguen en píxeles de mesa.
function actorViewport(){
  const minDpi=partidaDirigida&&cartografiaDirigida.ilustrado?1:0;
  // El zoom puede redibujar el fondo de 4K en cada fotograma. Reducimos solo
  // la resolución de ese lienzo durante la rueda, no la geometría ni los controles.
  const wheel=camaraMapa?.wheelActive();
  const density=(w,h)=>Math.min(view.dpr,wheel?Math.sqrt(3200000/(w*h)):Math.max(minDpi,Math.sqrt(4200000/(w*h))));
  if(tableMagnification()!==1||camaraMapa?.offset.x||camaraMapa?.offset.y)return {x:0,y:0,w:view.w,h:view.height,dpi:density(view.w,view.height)};
  const s=view.tile,pad=s*.65;
  let left=view.left-pad,top=view.top-s,right=view.left+s*view.cols+pad,bottom=view.top+s*view.rows*view.q+pad;
  function extend(x,y,r){
    left=Math.min(left,x-r);right=Math.max(right,x+r);top=Math.min(top,y-r);bottom=Math.max(bottom,y+r);
  }
  if(frameLayout){
    const bounds=[frameRect(weaponMat),frameRect(drawer),frameRect($('mat-grab'))];
    if(masterPrototype)bounds.push(frameRect($('spent-rail')));
    for(const r of bounds){extend(r.x,r.y,16);extend(r.x+r.w,r.y+r.h,28);}
  }
  if(partidaDirigida){
    const r=bancoDados.box();extend(r.x,r.y,18);extend(r.x+r.w,r.y+r.h,s*.24);
  }
  function include(body,r){
    if(body){const p=project(body.x,body.y,body.z);extend(p.x,p.y,r);}
  }
  for(const d of flight?.dice||[])include(d.body.position,d.size*s+12);
  for(const d of enemyDice)if(d.pressureLeft)include(diePose(d),d.size*s+52);
  if(guard){const p=markerPoint();extend(p.x,p.y,markerSize()+36);}
  for(const m of heldDie?.models||[]){include(m,m.size*s);include({x:m.x,y:m.y,z:0},m.size*s*1.8);}
  for(const d of settlingDice.values())include(d,(d.size+.1)*s);
  for(const m of reserveMotions.values())if(m.p)extend(m.p.x,m.p.y,s*.45);
  for(const item of groundLoot)include(item.body.position,s*.6);
  for(const piece of tablePieces.values())if(!piece.hidden)include(piece.body.position,s*Math.hypot(...piece.dim)*.65);
  for(const die of gearOnMap())if(!die.sheet)include(die.body.position,s*die.size*1.7);
  if(partidaDirigida){const rack=carrilCriatura.bounds();if(rack){extend(rack.x,rack.y,7);extend(rack.x+rack.w,rack.y+rack.h,7);}}
  include(hero,s*coinScale('hero')*.8);if(health||fracture)include(foe,s*coinScale('foe')*.9);
  if(fracture||mode==='attack'||damageAge<1.3){top-=s*1.8;bottom+=s;left-=s;right+=s;}
  const step=64,x=clamp(Math.floor(left/step)*step,0,view.w-1),y=clamp(Math.floor(top/step)*step,0,view.height-1);
  const w=clamp(Math.ceil(right/step)*step,x+1,view.w)-x,h=clamp(Math.ceil(bottom/step)*step,y+1,view.height)-y;
  return {x,y,w,h,dpi:density(w,h)};
}
const stageGround=document.createElement('canvas');
let groundViewport;
let lastActorViewport='',lastFloorPatch='',classInView=true;
function classIntersectsView(){
  if(!camaraMapa||tableMagnification()===1&&!camaraMapa.offset.x&&!camaraMapa.offset.y)return true;
  const a=camaraMapa.table({x:0,y:0}),b=camaraMapa.table({x:view.w,y:view.height});
  const pad=Math.max(12*(view.deskScale||1),view.tile*.18);
  const parts=[weaponMat,drawer,$('mat-grab')];
  if(masterPrototype)parts.push($('spent-rail'));
  return parts.some(el=>{
    const r=localBox(el);
    return r.x+r.w+pad>a.x&&r.x-pad<b.x&&r.y+r.h+pad>a.y&&r.y-pad<b.y;
  });
}
function prepareActorCanvas(){
  const a=actorViewport(),key=[a.x,a.y,a.w,a.h,a.dpi].join('/');
  groundViewport=a;
  if(key!==lastActorViewport){
    if(!actors.isConnected){
      actors.setAttribute('aria-hidden','true');
      actors.style.cssText='position:absolute;pointer-events:none;z-index:-1;';
      canvas.before(actors);
    }
    if(actors.width!==Math.ceil(a.w*a.dpi))actors.width=Math.ceil(a.w*a.dpi);
    if(actors.height!==Math.ceil(a.h*a.dpi))actors.height=Math.ceil(a.h*a.dpi);
    actors.style.left=a.x+'px';actors.style.top=a.y+'px';actors.style.width=a.w+'px';actors.style.height=a.h+'px';
    lastActorViewport=key;
  }
  const cameraKey=camaraMapa?[camaraMapa.scale,camaraMapa.offset.x,camaraMapa.offset.y].join('/'):'base';
  const patchKey=key+'/'+cameraKey+'/'+view.w+'/'+view.height+'/'+floorView.x+'/'+floorView.y+'/'+floorView.k+'/'+floorView.stamp+'/'+tableFieldSize;
  if(lastFloorPatch!==patchKey){
    if(stageGround.width!==actors.width)stageGround.width=actors.width;
    if(stageGround.height!==actors.height)stageGround.height=actors.height;
    const ink=stageGround.getContext('2d',{alpha:false});
    ink.setTransform(a.dpi,0,0,a.dpi,-a.x*a.dpi,-a.y*a.dpi);
    if(camaraMapa)camaraMapa.projectContext(ink);
    if(deskWalnut&&camaraMapa&&(camaraMapa.scale!==1||camaraMapa.offset.x||camaraMapa.offset.y))paintDirectedTable(ink);
    else ink.drawImage(backdrop,0,0,view.w,view.height);
    ink.drawImage(tiledFloor,floorView.x,floorView.y,tiledFloor.width*floorView.k,tiledFloor.height*floorView.k);
    if(partidaDirigida&&cartografiaDirigida.ilustrado)cartografiaDirigida.lamina(ink);
    lastFloorPatch=patchKey;
  }
  // Un blit opaco evita mezclar los ocho millones de píxeles de un monitor 4K.
  ctx.resetTransform();ctx.drawImage(stageGround,0,0);
  if(shake>0)ctx.drawImage(stageGround,Math.sin(damageAge*119)*3.1*shake*a.dpi,Math.sin(damageAge*91)*2.2*shake*a.dpi);
  ctx.setTransform(a.dpi,0,0,a.dpi,-a.x*a.dpi,-a.y*a.dpi);
  if(camaraMapa)camaraMapa.projectContext(ctx);
}
function render(){
  const {w,height:h,dpr}=view;if(!w||!h)return;
  if(fitTable){paintFramePlacement();classInView=classIntersectsView();prepareActorCanvas();}
  else{ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);}
  paintScene();
  if(partidaDirigida)carrilCriatura.draw();
  if(heldDie?.models&&!partidaDirigida)paintInHand();
}
// El rótulo del encuentro pertenece al canto del mapa. El texto del DOM sigue disponible al lector de pantalla.
function paintTableNote(){
  const title=$('hint-title'),text=title.textContent;
  if(!text)return;
  const r=localBox(title),a=camaraMapa.screen(r),k=camaraMapa.scale;
  if(!r.w||a.y+r.h*k<0||a.y>view.height||a.x+r.w*k<0||a.x>view.w)return;
  if(masterPrototype&&a.y<rawBoardPoint(0,document.querySelector('.mast').getBoundingClientRect().bottom).y+3)return;
  const style=getComputedStyle(title),lineHeight=parseFloat(style.lineHeight)||parseFloat(style.fontSize)*1.25;
  ctx.save();ctx.font=style.fontStyle+' '+style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=style.color;
  const lines=[];let current='';
  for(const word of text.split(/\s+/)){
    const candidate=current?current+' '+word:word;
    if(current&&ctx.measureText(candidate).width>r.w){lines.push(current);current=word;}else current=candidate;
  }
  lines.push(current);
  const y=r.y+(r.h-(lines.length-1)*lineHeight)/2;
  for(const [i,line] of lines.entries())ctx.fillText(line,r.x+r.w/2,y+i*lineHeight,r.w);
  ctx.restore();
}
// En proyección ortográfica dos sólidos convexos separados tienen el mismo
// orden en toda su silueta común. Medimos la altura de ambos en un rayo interior.
function projectedSolid(vertices,faces,center){
  const points=vertices.map(p=>({...project(p.x,p.y,p.z),z:p.z}));
  return screenSolid(points,faces,{...project(center.x,center.y,center.z),z:center.z});
}
function screenSolid(points,faces,center){
  const planes=[];
  for(const face of faces){
    const [a,b,c]=face.slice(0,3).map(i=>points[i]);
    const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y,det=bx*cy-by*cx;
    if(Math.abs(det)<1e-7)continue;
    const dx=((b.z-a.z)*cy-(c.z-a.z)*by)/det,dy=(bx*(c.z-a.z)-cx*(b.z-a.z))/det;
    if(a.z+dx*(center.x-a.x)+dy*(center.y-a.y)>center.z)planes.push({a,dx,dy});
  }
  // Las caras visibles acotan el sólido por arriba en cada rayo de cámara.
  return {outline:convexContour(points),planes};
}
function slabSolid(piece){
  const [w,h,t]=piece.dim;
  const outline=masterPrototype&&!piece.key.startsWith('vida')?tabletProfile(w,h):
    [{x:-w/2,y:-h/2},{x:w/2,y:-h/2},{x:w/2,y:h/2},{x:-w/2,y:h/2}];
  const n=outline.length,ids=outline.map((_,i)=>i);
  const vertices=[-t/2,t/2].flatMap(z=>outline.map(p=>piece.body.pointToWorldFrame(vec(p.x,p.y,z))));
  const faces=[ids,ids.map(i=>i+n),...ids.map(i=>[i,(i+1)%n,(i+1)%n+n,i+n])];
  return projectedSolid(vertices,faces,piece.body.position);
}
function dieSolid(item){
  const mesh=dieShapes.get(item.sides),p=item.diePose;
  const q=physicalDieAttitude(item.sides,p.q,view.portrait);
  const vertices=mesh.vertices.map(v=>{
    const d=q.vmult(v).scale(item.radius);
    return vec(p.x+d.x,p.y+(view.portrait?-d.y:d.y),p.z+d.z);
  });
  return projectedSolid(vertices,mesh.faces,p);
}
// Perfil convexo de la misma peana que se pinta, con su inclinación y retroceso.
const pawnRim=circle.filter((_,i)=>i<segments&&i%2===0);
const pawnBands=[coinProfile[0],coinProfile[1],coinProfile[3],coinProfile[4]];
const pawnFaces=(()=>{
  const n=pawnRim.length,last=(pawnBands.length-1)*n,row=pawnRim.map((_,i)=>i);
  const faces=[row,row.map(i=>last+i)];
  for(let k=0;k<last;k+=n)for(const i of row){
    const j=(i+1)%n;faces.push([k+i,k+j,k+j+n,k+i+n]);
  }
  return faces;
})();
function pawnSolid(f){
  function point(x,y,z){
    return {x:f.o.x+x*f.a.x+y*f.b.x+z*f.up.x,y:f.o.y+x*f.a.y+y*f.b.y+z*f.up.y,
      z:f.o.z+x*f.a.z+y*f.b.z+z*f.up.z};
  }
  const vertices=pawnBands.flatMap(([z,w])=>pawnRim.map(n=>point(n.x*w*radius,n.y*w*radius,z)));
  return screenSolid(vertices,pawnFaces,point(0,0,.08));
}
function addTablePawn(items,body,role,alpha,portrait,key,marks,turn){
  if(fitTable)body=pawnDrawPose(body,key);
  const face=faceSpace(body),size=body.tamano??coinScale(role);
  const depth=face.o.y+2*body.z*view.tile*view.lift,topZ=body.z+.155*size;
  const pawn={pawnFace:face,size,depth,topZ,draw:()=>drawCoin(body,role,alpha,portrait,key,marks,face)};
  if(turn){
    const flag=turnFlagPlacement(face,size),cuts=[];
    items.push({flag,pawn,cuts,depth,topZ,draw:()=>drawTurnFlag(flag,cuts)});
  }
  items.push(pawn);
}
function clipHalfPlane(polygon,side){
  if(!polygon.length)return polygon;
  const cut=[];let prev=polygon.at(-1),before=side(prev);
  for(const p of polygon){
    const after=side(p);
    if((before<0)!==(after<0)){
      const t=before/(before-after);
      cut.push({x:mix(prev.x,p.x,t),y:mix(prev.y,p.y,t)});
    }
    if(after>=0)cut.push(p);
    prev=p;before=after;
  }
  return cut;
}
function sharedSilhouette(a,b){
  let polygon=a;
  for(let i=0;i<b.length&&polygon.length;i++){
    const start=b[i],end=b[(i+1)%b.length],dx=end.x-start.x,dy=end.y-start.y;
    polygon=clipHalfPlane(polygon,p=>dx*(p.y-start.y)-dy*(p.x-start.x));
  }
  if(polygon.length<3)return null;
  let x=0,y=0;for(const p of polygon){x+=p.x;y+=p.y;}
  return {x:x/polygon.length,y:y/polygon.length};
}
function surfaceZ({a,dx,dy},p){return a.z+dx*(p.x-a.x)+dy*(p.y-a.y);}
function sceneVolume(item){
  if(item.pawnFace)return {item,center:item.pawnFace.o,bound:(radius+.17)*item.size*view.tile,mesh:()=>pawnSolid(item.pawnFace)};
  const p=item.diePose||item.slab?.body.position;
  if(!p)return null;
  return {item,center:project(p.x,p.y,p.z),bound:view.tile*(item.radius??Math.hypot(...item.slab.dim)/2),
    mesh:item.slab?()=>slabSolid(item.slab):()=>dieSolid(item)};
}
function nearInScreen(a,b){
  const span=a.bound+b.bound;
  return Math.abs(a.center.x-b.center.x)<=span&&Math.abs(a.center.y-b.center.y)<=span;
}
function orderTableScene(items){
  items.sort((a,b)=>a.depth===b.depth?0:a.depth-b.depth);
  const volumes=items.map(sceneVolume).filter(Boolean),before=new Map();
  const geometry=v=>v.solid||=v.mesh();
  function precedes(back,near){
    if(!before.has(near))before.set(near,[]);
    before.get(near).push(back);
  }
  for(let i=0;i<volumes.length;i++)for(let j=i+1;j<volumes.length;j++){
    const a=volumes[i],b=volumes[j];
    if(!nearInScreen(a,b)||a.item.slab&&b.item.slab)continue;
    if(a.item.diePose&&b.item.diePose&&!a.item.die?.isSample&&!b.item.die?.isSample)continue;
    const left=geometry(a),right=geometry(b),ray=sharedSilhouette(left.outline,right.outline);
    if(!ray)continue;
    const front=s=>Math.min(...s.planes.map(plane=>surfaceZ(plane,ray)));
    if(front(left)>front(right))precedes(b.item,a.item);else precedes(a.item,b.item);
  }
  for(const entry of items){
    if(!entry.flag)continue;
    const f=entry.flag,cos=Math.cos(f.lean),sin=Math.sin(f.lean),bounds=turnFlagBounds;
    function corner(u,v){
      const x=u*f.dim*f.side,y=v*f.dim*f.height;
      return {x:f.x+x*cos-y*sin,y:f.y+x*sin+y*cos};
    }
    const r=bounds.x+bounds.w,d=bounds.y+bounds.h;
    const corners=[corner(bounds.x,bounds.y),corner(r,bounds.y),corner(r,d),corner(bounds.x,d)];
    const center=corner(bounds.x+bounds.w/2,bounds.y+bounds.h/2);
    const box={center,bound:Math.hypot(bounds.w,bounds.h)*f.dim/2};
    const outline=f.side<0?corners.reverse():corners;
    for(const v of volumes){
      if(v.item===entry.pawn||!nearInScreen(box,v))continue;
      const solid=geometry(v);
      if(!sharedSilhouette(solid.outline,outline))continue;
      precedes(v.item,entry);
      // El mástil puede pasar por detrás de una pieza y sobresalir por encima en el mismo fotograma.
      const flagZ=p=>f.z+((p.x-f.x)*sin-(p.y-f.y)*cos)/(view.lift*view.tile);
      let cut=solid.outline;
      for(const plane of solid.planes)cut=clipHalfPlane(cut,p=>surfaceZ(plane,p)-flagZ(p));
      if(cut.length>=3)entry.cuts.push(cut);
    }
    if(before.has(entry)){
      const owner=volumes.find(v=>v.item===entry.pawn);
      entry.cuts.push(geometry(owner).outline);
    }
  }
  if(!before.size)return items;
  const ordered=[],seen=new Set();
  function add(item){
    if(seen.has(item))return;
    seen.add(item);
    for(const back of before.get(item)||[])add(back);
    ordered.push(item);
  }
  items.forEach(add);return ordered;
}
function paintScene(){
  ctx.save();
  if(shake>0){ctx.translate(Math.sin(damageAge*119)*3.1*shake,Math.sin(damageAge*91)*2.2*shake);}
  if(!fitTable)ctx.drawImage(backdrop,0,0,view.w,view.height);
  if(partidaDirigida)paintTableNote();
  if(playerView&&!partidaDirigida){
    for(const role of ['hero','foe']){
      if(footprint(role)<=1||role==='foe'&&!health)continue;
      const a=role==='hero'?hero.home:foeCell,c=baseCenter(a,role),p=project(c.x,c.y);
      const half=view.tile*footprint(role)/2,dy=half*view.q;
      ctx.save();ctx.fillStyle=role==='hero'?'#b7954d12':'#ab655127';ctx.fillRect(p.x-half,p.y-dy,2*half,2*dy);
      ctx.strokeStyle=role==='hero'?'#d8bd80':'#c48a70';ctx.lineWidth=2;
      for(const x of [-1,1])for(const y of [-1,1]){
        const u=p.x+x*(half-2),v=p.y+y*(dy-2);
        ctx.beginPath();ctx.moveTo(u-x*view.tile*.21,v);ctx.lineTo(u,v);ctx.lineTo(u,v-y*view.tile*.17);ctx.stroke();
      }
      ctx.restore();
    }
    if(mode==='drag')paintPlayerSteps();
  }
  if(partidaDirigida)direccion.dibujarSuelo();
  else if(mode==='drag'&&aim&&(targetKind==='attack'||legalBase(aim))){
    const attack=targetKind==='attack';
    paintDestination(aim,footprint(attack?'foe':'hero'),attack);
  }
  else if(room.phase==='surplus'&&room.cursor)targetCell(room.cursor);
  if(!playerView&&mode==='drag'&&aim&&isEnemy(aim)){
    const pos=project(foe.x,foe.y,.15),r=view.tile*coinScale('foe')*radius*1.09;
    ctx.beginPath();ctx.ellipse(pos.x,pos.y,r,r*view.q,0,0,tau);ctx.strokeStyle=targetKind==='attack'?'#ffb294':'#b8a277';ctx.lineWidth=2;ctx.stroke();
  }
  const classVisible=(!partidaDirigida||document.body.dataset.mostrador!=='libre');
  const furniture=[];
  if(fitTable&&classVisible&&classInView){paintClassFrame();drawTableReserve();paintClassContents(furniture);}
  for(const debris of fractures){
    ctx.save();ctx.globalAlpha=debris.opacity;debris.parts.forEach(s=>shardShadow(s,debris));ctx.restore();
  }
  if(health>0&&!partidaDirigida){
    if(fitTable)paintUnderClassFrame({topZ:foe.z+.14*sizes.foe,draw:()=>shadow(foe,1)});
    else shadow(foe,1);
  }
  if(!partidaDirigida&&(!fitTable||room.heroHP>0)){
    if(fitTable)paintUnderClassFrame({topZ:hero.z+.14*sizes.hero,draw:()=>shadow(hero,1)});
    else shadow(hero,1);
  }
  for(const item of groundLoot){
    const p=item.body.position;dieShadow(ctx,p.x,p.y,p.z,item.spec.width*.47);
  }
  if(fracture||groundLoot.length||fitTable){
    const items=groundLoot.map(item=>{
      const p=item.body.position;
      return {depth:project(p.x,p.y).y+p.z*view.lift*view.tile,topZ:p.z+item.spec.width*.18,draw:()=>paintLoot(item)};
    });
    items.unshift(...furniture);
    if(fitTable){
      if(partidaDirigida)direccion.agregarActores(items);
      if(partidaDirigida)bancoDados.drawOnTable(items);
      if(sweepVariant)addSweepActors(items);
      drawDice(items);
      if(partidaDirigida&&heldDie?.models)addHeldDice(items);
      for(const piece of tablePieces.values())if(!piece.hidden){
        const p=piece.body.position,carry=benchGrip?.carriedSlab;
        const opening=masterPrototype&&carry?.model===piece?carry.extraction?.pocket:null;
        const topZ=p.z+piece.dim[2]/2;
        if(!opening)items.push({depth:-Infinity,topZ,draw:()=>paintSlabShadow(piece)});
        items.push({slab:piece,depth:project(p.x,p.y).y+p.z*view.tile*view.lift,topZ:opening?undefined:topZ,
          draw:shadows=>opening?paintPocketPiece(piece,opening,undefined,shadows):drawTablePiece(piece,ctx,null,true,shadows)});
      }
      for(const {piece} of airborneAxes.values()){
        const p=piece.body.position;items.push({slab:piece,depth:project(p.x,p.y).y+p.z*view.tile*view.lift,topZ:p.z+piece.dim[2]/2,draw:shadows=>drawTablePiece(piece,ctx,null,true,shadows)});
      }
      if(health>0&&!partidaDirigida)addTablePawn(items,foe,'foe',1,portraits.foe,'foe',0,room.turn==='foe'&&room.phase!=='roundEnd'&&room.phase!=='over');
    }
    for(const debris of fractures){
      const anchor=project(debris.origin.x,debris.origin.y),size=view.tile*debris.scale;
      debris.parts.forEach((s,i)=>items.push({depth:anchor.y+(s.y*view.q+s.z*view.lift)*size,topZ:(s.z+halfThickness)*debris.scale,draw:()=>{
        ctx.save();ctx.globalAlpha=debris.opacity;drawShard(s,i,debris);ctx.restore();
      }}));
    }
    if(!partidaDirigida&&(!fitTable||room.heroHP>0))addTablePawn(items,hero,'hero',1,portraits.hero,'hero',0,room.turn==='hero'&&room.phase!=='roundEnd'&&room.phase!=='over');
    const ordered=orderTableScene(items);
    if(partidaDirigida)paintDirectedPieces(ordered);
    else ordered.forEach(item=>fitTable?paintUnderClassFrame(item):item.draw());
  }else if(health>0){
    if(!playerView)lifeArc();
    const order=hero.z>foe.z+.23||(foe.z<=hero.z+.23&&project(hero.x,hero.y).y>=project(foe.x,foe.y).y)?['foe','hero']:['hero','foe'];
    for(const role of order)drawCoin(role==='hero'?hero:foe,role,1);
  }else drawCoin(hero,'hero',1);
  impactFX();paintMarks();if(!fitTable)drawDice();
  if(fitTable&&classVisible){drawBenchAim();paintGuard();if(sweepVariant)paintUnderClassFrame({topZ:.03,draw:paintSweep});}
  if(playerView&&!masterPrototype&&room.furyNotice){
    const notice=room.furyNotice,age=elapsed-notice.at;
    if(age<1.15){
      const h=project(hero.x,hero.y,hero.z),r=view.tile*radius*coinScale('hero');
      const beside=fitTable&&guard?.resolved,other=project(foe.x,foe.y);
      const x=beside?clamp(h.x+(h.x<=other.x?-1:1)*(r+32),view.left+34,view.left+view.cols*view.tile-34):h.x;
      const text='+'+notice.gain+' Furia',y=h.y+(beside?2:r*view.q+15)-(reduced.matches?0:age*7);
      ctx.save();ctx.globalAlpha=Math.min(1,(1.15-age)*4);ctx.font='bold 14px Georgia';ctx.textAlign='center';ctx.lineWidth=3;
      ctx.strokeStyle='#33271f';ctx.strokeText(text,x,y);ctx.fillStyle='#f4bc84';ctx.fillText(text,x,y);ctx.restore();
    }else room.furyNotice=null;
  }
  if(playerView){if(!fitTable)drawTableReserve();drawFocusedDie();}
  if(playerView&&!partidaDirigida&&(mode==='drag'||duel()&&mode==='idle'))paintPlayerDuel();
  if(partidaDirigida)direccion.dibujarGesto();
  if(masterPrototype&&document.body.dataset.mostrador==='bran')spentTray.paintHeld();
  if(heldDie?.models&&!partidaDirigida)for(const m of heldDie.models)dieShadow(ctx,m.x,m.y,m.z,m.size);
  ctx.restore();
}
function frame(ts){
  const delta=lastFrame?Math.min(ts-lastFrame,50):0;lastFrame=ts;
  camaraMapa?.flushWheel(ts);
  if(fitTable)paintedRelief.step(delta);
  const goldMoving=lootMoving();
  const pawnMoving=mode==='drag'?!pawnInHandAt(hero,destination):mode!=='idle';
  const moving=(sweepVariant&&sweepMoving())||(fitTable&&(benchSimActive||guardInMotion()||seatingCards.size||seatDiceMotions.size))||(playerView&&(reserveMotions.size>0||reservePulse>0||seatMoving||!masterPrototype&&room?.furyNotice))||goldMoving||pawnMoving||damageAge<1.5||Boolean(fracture)||Boolean(flight)||!!heldDie||!!handlingTable||settlingDice.size>0;
  const fittingsMoving=partidaDirigida&&reserveCloth.active()||fitTable&&classFittingsMoving()||masterPrototype&&spentTray.moving();
  if(moving||visualDirty||fittingsMoving||partidaDirigida&&bancoDados.enMovimiento()||partidaDirigida&&(direccion.enMovimiento()||marcasMesa.frameDue(ts))){
    const holding=fracture?.settled && fracture.restTime<debrisHold && mode==='idle' && damageAge>=1.5;
    stepTime(delta);
    if(!holding||visualDirty||sweepVariant&&sweepMoving()||fittingsMoving||goldMoving||fitTable&&benchSimActive||!fracture||fracture.restTime>=debrisHold)render();
    visualDirty=false;
  }
  requestAnimationFrame(frame);
}
function summary(){
  return JSON.stringify({mode,ready,axes:'Casillas desde (0,0), x hacia el este e y hacia el sur. Pantalla en píxeles desde la esquina superior izquierda del canvas.',...(partidaDirigida?{direccion:direccion.resumen(),piezasDirigidas:piezasDirigidas.resumen()}:{}),...(partidaDirigida?{bancoDados:bancoDados.summary()}:{}),
    hand:{kind:heldDie?.kind||null,pose:heldDie?.models?.map(m=>({x:m.x,y:m.y,z:m.z,q:[m.q.x,m.q.y,m.q.z,m.q.w],scale:m.scale}))||[],settling:settlingDice.size,lastResult:lastCastDie?{value:lastCastDie.value,sides:lastCastDie.sides,screen:tableScreen(diePose(lastCastDie).x,diePose(lastCastDie).y,diePose(lastCastDie).z)}:null,items:[...document.querySelectorAll('[data-item]:enabled')].map(b=>b.dataset.item),flight:flight?{settled:flight.landed,dice:flight.dice.map(d=>({sides:d.sides,value:d.value||null,x:d.body.position.x,y:d.body.position.y,z:d.body.position.z}))}:null},stockOnBoard:visibleStock().map(d=>({index:d.index,value:d.value,screen:tableScreen(diePose(d).x,diePose(d).y,diePose(d).z)})),duelMark:playerView?null:duelMark(),sheetOpen:playerView&&$('player-sheet').open,layout:view.portrait?'vertical':'horizontal',size:[view.cols,view.rows],peanas:sizes,distancia:baseDistance(),bandeja:playerView?traySlots().map((slot,i)=>{const pose=partidaDirigida&&!room.dice[i]?.value&&reserveCloth.pose(i);return pose?tableScreen(pose.x,pose.y,pose.z):screenPoint(slot);}):[],hero:{cell:hero.home,x:hero.x,y:hero.y,height:hero.z,screen:tableScreen(hero.x,hero.y,hero.z+.13*coinScale('hero'))},
    reserve:playerView?[...room.reserved].map(i=>({index:i,value:room.dice[i].value,...(partidaDirigida?reserveCloth.state(i):{}),screen:screenPoint(seatedFace(i).p)})):[],room:{clase:playerView?'Bárbaro':'Guerrera',vidaMax:heroMax,cd:heroCD(),conjunto:room.loadout,furia:room.fury,furiaPreparada:room.furyStake,furiaGanada:room.furyGained,expuesto:room.exposeReady,reserved:[...room.reserved],phase:room.phase,round:room.round,turn:room.turn,duel:duel(),moves:room.steps,heroHP:room.heroHP,tech:room.tech,dice:room.dice,selected:[...room.selected],foeAction:room.foeAction,pending:room.pending,result:room.result,targetKind},foe:{cell:foeCell,health,opacity:health>0?1:0,screen:tableScreen(foe.x,foe.y,.13*coinScale('foe'))},aim,hit:!!attack?.hit,damageAge,encounter,
    loot:lootSummary(),...(masterPrototype?{gastados:spentTray.summary()}:{}),...(sweepVariant?{barrido:sweepSummary()}:{}),...(fitTable?{mesa:{...benchSummary(),defensa:guardSummary()}}:{}),
    fracture:fracture?{time:fracture.t,count:fracture.parts.length,settled:fracture.settled,opacity:fracture.opacity,restTime:fracture.restTime,heights:fracture.parts.map(s=>s.z)}:null,
    cells:Array.from({length:columns*rows},(_,i)=>{const x=i%columns,y=Math.floor(i/columns);return {x,y,screen:tableScreen(x,y)};})});
}
async function init(){
  await loadDieArt();
  if(fitTable){
    if(masterPrototype)prepareManualSheet();
    prepareTableDice();
    await Promise.all([lifeSeal.decode(),swordSample?.texture.decode(), ...Object.values(fittedPieces).map(el=>el.querySelector('.tool-skin img').decode())]);
    await Promise.all([prepareClassWoodwork(),!masterPrototype&&preparePursePiece(),readImage(assets.turnShoe).then(img=>{turnLatch.shoe=img;}),
      partidaDirigida&&readImage(assets.tableWalnut).then(img=>{deskWalnut=img;}),document.fonts.load('600 24px "Cinzel de clase"')]);
    finishBenchArt();
  }
  reset();metalFaces.hero=makeBezel(false);metalFaces.foe=makeBezel(true);
  await Promise.all([document.fonts.load('42px "Pirata One"','1'),
    loadLootModels(),
    ...['hero','foe'].map(async role=>applyPortrait(role,await readImage(assets[role]),role==='hero'?'branPawn':'goblinPawn'))]);
  resize();if(fitTable)new ResizeObserver(resize).observe($('player-mat'));prepareFractureMaterials();new ResizeObserver(resize).observe(canvas);ready=true;
  window.advanceTime=ms=>{stepTime(clamp(ms,0,30000));render();};
  window.render_game_to_text=summary;
  if(fitTable){mountClassFittings();if(!partidaDirigida)startTablePractice();}
  if(partidaDirigida){bancoDados.start();await direccion.iniciar();}
  if(sweepVariant)canvas.setAttribute('aria-label','Patio de Ceniza. Barrido contra Mella y Bronce. Con el tablero enfocado, 1 o 2 elige rival para el siguiente dado. Cuando caigan los dados del mandoble, usa las flechas izquierda y derecha para coger uno y 1 o 2 para dejarlo sobre un goblin. El último dado resuelve el golpe.');
  requestAnimationFrame(frame);
}
init().catch(error=>{console.error('Patio de Ceniza',error);hint('Error al cargar el patio','Vuelve a abrir el archivo del prototipo.');});
