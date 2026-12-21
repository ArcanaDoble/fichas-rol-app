const redFelt={floor:'#613638',shadow:'#210d13',wall:'#8c513c'};
const reserveFelt={lining:[61,77,55],wideLining:true,shadow:'#111912',wall:'#535542',bevel:['#baa071','#806b4e','#45392c']};
const lifeFelt={lining:[93,49,45],shadow:'#251516',wall:'#724b3d'};
const equipmentFelt={lining:[68,56,41],wideLining:true,shadow:'#211913',wall:'#66503b'};
const greenClothEdge=['#65674f','#424638','#22281f'],brownClothEdge=['#6a5e49','#494033','#2a251e'];
const lostLifeDepth=.09,reserveMaxDepth=.094;
const tabletClearance=.012,handPocketDepth=.038,drawerPocketDepth=.046;
const recessProjection=z=>z*view.tile*view.lift;
const dyedLinings=new WeakMap();

function dyedLining(palette){
  if(!feltArt)return wellLining();
  if(!dyedLinings.has(palette)){
    const crop=palette.wideLining?[0,0,feltArt.naturalWidth,feltArt.naturalHeight]:[96,80,144,128];
    dyedLinings.set(palette,dyeFelt(palette.lining,...crop));
  }
  return dyedLinings.get(palette);
}
function paintLinedFloor(g,bounds,texture,shadow){
  const {x,y,width,height}=bounds;
  g.drawImage(texture,x,y,width,height);
  g.save();g.translate(x+width/2,y+height/2);g.scale(width/2,height/2);
  const shade=g.createRadialGradient(-.26,.14,.05,.03,-.17,1.18);
  shade.addColorStop(0,'#edca882b');shade.addColorStop(.43,'#b5975b0a');
  shade.addColorStop(.73,shadow+'49');shade.addColorStop(1,shadow+'ee');
  g.fillStyle=shade;g.fillRect(-1.02,-1.02,2.04,2.04);g.restore();
}

// Sombra que arrojan los cantos sobre el forro. La anchura sale de la profundidad
// real del hueco y su dirección coincide con la luz que reciben los dados.
function shadeRecessFloor(g,floor,depth){
  if(depth<.1)return;
  g.save();trace(g,floor);g.clip();
  const b=cardBox(floor),margin=depth*3+2;
  for(const [dx,dy,alpha] of [[.95,1.40,.13],[.72,1.06,.16],[.48,.74,.19],[.25,.40,.22]]){
    g.beginPath();g.rect(b.x-margin,b.y-margin,b.width+2*margin,b.height+2*margin);
    for(const [i,p] of floor.entries()){
      if(i)g.lineTo(p.x+dx*depth,p.y+dy*depth);else g.moveTo(p.x+dx*depth,p.y+dy*depth);
    }
    g.closePath();g.fillStyle='rgba(17,12,9,'+alpha+')';g.fill('evenodd');
  }
  g.restore();
}

function paintLinedWall(g,[a,b,next,low],depth,texture,palette){
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
  const insetX=(low.x-a.x+next.x-b.x)/2,insetY=(low.y-a.y+next.y-b.y)/2;
  const unit=view.deskScale||1;
  const sampleW=clamp(length*3.2/unit,1,texture.width);
  const sampleH=clamp(depth*5.4/unit,1,texture.height);
  g.save();g.clip();
  // El tejido sigue el canto y la caída de cada pared hacia su fondo.
  g.transform(dx/length,dy/length,insetX/depth,insetY/depth,a.x,a.y);
  g.drawImage(texture,(texture.width-sampleW)*.37,(texture.height-sampleH)*.46,sampleW,sampleH,
    -1,-.3,length+2,depth+.6);
  const shadow=g.createLinearGradient(0,0,0,depth);
  shadow.addColorStop(0,palette.shadow+'cf');
  shadow.addColorStop(.24,palette.shadow+'35');
  shadow.addColorStop(.55,palette.wall+'18');
  shadow.addColorStop(1,palette.shadow+'91');
  g.fillStyle=shadow;g.fillRect(-1,-.3,length+2,depth+.6);g.restore();
}

function clippedCorners(r,cut){
  const {x,y,w,h}=r,k=Math.min(cut,w*.15,h*.18);
  return [[x+k,y],[x+w-k,y],[x+w,y+k],[x+w,y+h-k],[x+w-k,y+h],[x+k,y+h],[x,y+h-k],[x,y+k]]
    .map(([x,y])=>({x,y}));
}
function paintRecess(g,mouth,depth,palette,bevel,clothEdge){
  const [lit,mid,dark]=clothEdge||palette.bevel||['#b28d60','#725133','#3e2c20'];
  const lining=palette.lining&&dyedLining(palette);
  const n=mouth.length;
  const center=mouth.reduce((p,v)=>({x:p.x+v.x/n,y:p.y+v.y/n}),{x:0,y:0});
  const outer=mouth.map(p=>{
    const x=p.x-center.x,y=p.y-center.y,k=bevel/Math.max(1,Math.hypot(x,y));
    return {x:p.x+x*k,y:p.y+y*k};
  });
  const floor=mouth.map(p=>({x:mix(center.x,p.x,.98),y:mix(center.y,p.y,.98)+depth}));
  g.save();
  trace(g,outer);g.fillStyle='#352418';g.fill();
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=mouth[i],b=mouth[j],dx=(a.x+b.x)/2-center.x,dy=(a.y+b.y)/2-center.y;
    trace(g,[outer[i],outer[j],b,a]);
    const gleam=clamp((dx*.34+dy*.94)/Math.max(1,Math.hypot(dx,dy))*.5+.5,0,1);
    g.fillStyle=gleam>.66?lit:gleam>.33?mid:dark;
    g.fill();
  }
  if(lining){
    const {x,y,width,height}=cardBox(outer);
    g.save();trace(g,outer);g.clip();
    const material=clothEdge?(feltArt||lining):woodenStock();
    g.globalAlpha=.22;g.drawImage(material,x,y,width,height);
    g.restore();
  }
  trace(g,mouth);g.clip();
  g.fillStyle=palette.shadow;g.fill();
  trace(g,floor);
  const bounds=cardBox(floor);
  g.save();g.clip();
  if(lining)paintLinedFloor(g,bounds,lining,palette.shadow);
  else{
    const mat=g.createLinearGradient(center.x,center.y-depth,center.x,center.y+depth*2.7);
    mat.addColorStop(0,palette.shadow);mat.addColorStop(.48,palette.floor);mat.addColorStop(1,palette.shadow);
    g.fillStyle=mat;g.fill();
    g.globalAlpha=.22;g.drawImage(wellLining(),bounds.x,bounds.y,bounds.width,bounds.height);
  }
  shadeRecessFloor(g,floor,depth);
  g.restore();
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=mouth[i],b=mouth[j],low=floor[i],next=floor[j];
    if((b.x-a.x)*(low.y-a.y)-(b.y-a.y)*(low.x-a.x)<=.01)continue;
    const face=[a,b,next,low];
    trace(g,face);
    if(lining){
      paintLinedWall(g,face,depth,lining,palette);
    }else{
      const top=(a.y+b.y)/2;
      const wall=g.createLinearGradient(0,top,0,top+Math.max(1,depth));
      wall.addColorStop(0,palette.wall);wall.addColorStop(.77,'#38271c');wall.addColorStop(1,palette.shadow);
      g.fillStyle=wall;g.fill();
    }
  }
  trace(g,mouth);g.strokeStyle='#18120fd9';g.lineWidth=Math.max(.65,bevel*.65);g.stroke();
  g.restore();
}
function paintClothRecess(g,mouth,depth,lining,edge=greenClothEdge){
  paintRecess(g,mouth,recessProjection(depth),lining,.8*(view.deskScale||1),edge);
}
function recessRect(g,r,depth,palette,bevel=1.7){
  if(r.w<3||r.h<3)return;
  paintRecess(g,clippedCorners(r,r.h*.10),depth,palette,bevel);
}
function paintWoodMount(g,r,height,unit){
  const radius=unit*4;
  const front=g.createLinearGradient(0,r.y+r.h-1,0,r.y+r.h+height);
  front.addColorStop(0,'#9e7950');front.addColorStop(.31,'#64452f');front.addColorStop(1,'#261a14');
  colourRect(g,{...r,y:r.y+height},front,radius);
  g.save();rectPath(g,r,radius);g.clip();
  g.drawImage(woodenStock(),r.x,r.y,r.w,r.h);colourRect(g,r,'#36282048');
  g.restore();
  rectPath(g,innerRect(r,unit*.65),radius);
  g.lineWidth=unit;g.strokeStyle='#ad8b58a8';g.stroke();
}

function lifePocket(node){
  if(!masterPrototype)return null;
  const holder=node.parentElement;
  if(holder?.classList.contains('stone-seat'))return {holder,depth:slabSizes.vida[2],tier:0};
  if(holder===$('stone-cup'))return {holder,column:Number(node.dataset.cupColumn)||0,
    depth:lostLifeDepth,tier:Number(node.dataset.cupTier)||0};
  return null;
}
function lifePocketBox(pocket){
  const r=frameRect(pocket.holder),unit=view.deskScale||1;
  if(pocket.column===undefined)return innerRect(r,.7*unit);
  const span=r.w/2;
  return {x:r.x+span*pocket.column+unit*2.6,y:r.y+unit*3.8,w:span-unit*5.2,h:r.h-unit*7.6};
}
function lifePocketMouth(pocket){
  const r=lifePocketBox(pocket);
  return clippedCorners(r,r.h*.10);
}
function equipmentBeds(mould){
  return mould.querySelector(':scope > [data-gear="greatsword"]')?[mould]:[...mould.querySelectorAll('.empty-hand')];
}
function equipmentPocket(holder,id){
  const dim=slabSizes[id],drawer=drawerLeaf.contains(holder);
  return {holder,dim,depth:drawer?drawerPocketDepth:handPocketDepth,drawer};
}
function equipmentBedPocket(holder){
  const slot=holder.dataset.slot;
  const piece=holder.querySelector(':scope > [data-gear]')?.dataset.gear||holder.dataset.occupied;
  const shape=slot==='body'?'armor':slot?.startsWith('acc')?'glove':slot?'potion':'axe';
  return equipmentPocket(holder,piece||shape);
}
function mountedPocket(id,node){
  if(id.startsWith('vida'))return lifePocket(node);
  const slot=room.bench.gear[id];
  const holder=id==='greatsword'&&handSet(slot)>=0?node.parentElement:slotNode(slot);
  return holder?equipmentPocket(holder,id):null;
}
function tabletPocketBox(pocket){
  const r=frameRect(pocket.holder),[w,h,t]=pocket.dim;
  const width=(w+2*tabletClearance)*view.tile,height=(h+2*tabletClearance)*view.tile*view.q;
  const midY=r.y+r.h/2+recessProjection(t-pocket.depth)/2;
  return {x:r.x+(r.w-width)/2,y:midY-height/2,w:width,h:height};
}
function piecePocketMouth(pocket){
  if(!pocket.dim)return lifePocketMouth(pocket);
  const cut=tabletCorner*view.tile;
  return tabletOutline(tabletPocketBox(pocket),cut,cut*view.q);
}
function piecePocketHeight(pocket){
  return pocket.dim?seatSurfaceHeight(pocket.holder):frameSurfaceHeight();
}
function piecePocketPose(pocket){
  const r=pocket.dim?tabletPocketBox(pocket):lifePocketBox(pocket),top=piecePocketHeight(pocket);
  const t=pocket.dim?pocket.dim[2]:slabSizes.vida[2];
  const center=ground(r.x+r.w/2,r.y+r.h/2+recessProjection(top));
  return vec(center.x,center.y,top-pocket.depth+((pocket.tier||0)+.5)*t);
}
function paintPocketPiece(piece,pocket,corners=slabCorners(piece),shadows){
  if(!pocket){drawTablePiece(piece,ctx,corners,true,shadows);return;}
  const plane=piecePocketHeight(pocket),thickness=piece.dim[2],low=piece.body.position.z-thickness/2;
  const ratio=clamp((plane-low)/thickness,0,1);
  if(low>plane-pocket.depth+.001){
    ctx.save();trace(ctx,piecePocketMouth(pocket));ctx.clip();
    paintSlabShadow(piece,plane-pocket.depth);ctx.restore();
  }
  if(ratio>0){
    ctx.save();trace(ctx,piecePocketMouth(pocket));ctx.clip();
    drawTablePiece(piece,ctx,corners,ratio>=1,ratio>=1?shadows:undefined);ctx.restore();
  }
  if(ratio>=1)return;
  const exposed=ratio>0?corners.map((p,i)=>i%2?p:({
    x:mix(p.x,corners[i+1].x,ratio),y:mix(p.y,corners[i+1].y,ratio),
  })):corners;
  drawTablePiece(piece,ctx,exposed,true,shadows);
}
function paintManualResources(g){
  const visible=new Set();
  for(const seat of lifeSeats){
    const pocket={holder:seat,depth:slabSizes.vida[2]};
    const r=lifePocketBox(pocket),key=Math.round(r.x);
    if(visible.has(key))continue;
    visible.add(key);
    paintClothRecess(g,lifePocketMouth(pocket),pocket.depth,lifeFelt);
  }
  for(const column of [0,1]){
    const pocket={holder:$('stone-cup'),column,depth:lostLifeDepth};
    paintClothRecess(g,lifePocketMouth(pocket),pocket.depth,lifeFelt);
  }
}

const diePocketContours=new Map();
function diePocketContour(d,q,depth,value){
  const key=[d.sides,view.portrait,value,Math.round(depth/d.size*1000)].join('/');
  if(diePocketContours.has(key))return diePocketContours.get(key);
  const hull=collisionHull(d.sides);
  const vertices=hull.vertices.map(v=>q.vmult(v));
  const cut=Math.min(...vertices.map(v=>v.z))+depth/d.size;
  const section=vertices.filter(v=>v.z<=cut+1e-6);
  for(const face of hull.faces){
    for(let i=0;i<face.length;i++){
      const a=vertices[face[i]],b=vertices[face[(i+1)%face.length]];
      if((a.z<cut)===(b.z<cut))continue;
      const t=(cut-a.z)/(b.z-a.z);
      section.push(vec(mix(a.x,b.x,t),mix(a.y,b.y,t),cut));
    }
  }
  const contour=convexContour(section.map(v=>oriented(v.x,v.y)));
  diePocketContours.set(key,contour);return contour;
}
function diePocket(slot,d,value,rim,depth){
  const q=dockedAttitude(d.sides,value,view.portrait);
  const r=d.size*view.tile,clearance=Math.max(.9,r*.052);
  const outline=diePocketContour(d,q,depth,value);
  const mouth=outline.map(v=>{
    const k=r+clearance/Math.max(.12,Math.hypot(v.x,v.y));
    return {x:slot.x+v.x*k,y:slot.y+v.y*k*view.q};
  });
  const center=ground(slot.x,slot.y+recessProjection(rim));
  return {...center,z:rim-depth+restingHeight(d,q),q,mouth,depth,rim,scale:1};
}
function reservePocket(slot,d,value){
  const bed=reserveBed(),q=dockedAttitude(d.sides,d.sides===10&&value===10?0:value,view.portrait);
  const center=ground(slot.x,slot.y+recessProjection(bed.rim));
  return {...bed,...center,q,z:bed.rim-bed.depth+restingHeight(d,q),scale:1};
}
function lowerDieIntoPocket(from,end,t,d){
  // El cambio de orientación se hace sobre la boca. El último tramo
  // es en vertical y conserva la misma sección que se talló para la base.
  const level=clamp(t/.65,0,1);
  const q=from.q.slerp(end.q,ease(level),new C.Quaternion());
  const clearance=end.rim+restingHeight(d,q)+.018;
  if(t<.20)return {x:from.x,y:from.y,z:mix(from.z,Math.max(from.z,clearance),ease(t/.20)),q:from.q,scale:from.scale||1};
  if(t<.65){
    const f=ease((t-.20)/.45);
    return {x:mix(from.x,end.x,f),y:mix(from.y,end.y,f),z:Math.max(clearance,mix(from.z,clearance,f)),q,scale:mix(from.scale||1,1,f)};
  }
  return {...end,z:mix(clearance,end.z,ease((t-.65)/.35))};
}
function paintPocketDie(g,d,p,pocket){
  const r=d.size*view.tile*(p.scale||1),at=project(p.x,p.y,p.z);
  const below=p.z-restingHeight(d,p.q)<pocket.rim-.0001;
  if(!below){displayDie(g,d,p.q,at,r);return;}
  g.save();trace(g,pocket.mouth);g.clip();displayDie(g,d,p.q,at,r);g.restore();
  displayDie(g,d,p.q,at,r,(pocket.rim-p.z)/d.size);
}
function prepareManualSheet(){
  if(!masterPrototype)return;
  $('mat-purse').remove();
  weaponMat.append($('spent-rail'),weaponMat.querySelector('.mat-implements'));
  drawerLeaf.querySelector('.inventory-well').append(purse);
  $('mat-stance').hidden=true;
  $('anger-rack').hidden=true;
  $('lost-life-caption').hidden=false;
  $('class-resource').remove();
}
