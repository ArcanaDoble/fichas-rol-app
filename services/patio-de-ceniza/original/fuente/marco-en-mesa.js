// El paño, la madera y las inscripciones se imprimen en la misma escena que los cuerpos.
// El árbol accesible proporciona la disposición y las acciones de teclado y tacto.
const panelTextures=new Map();
const classCloth={tint:[48,61,47],light:['#b4a37617','#1b251410','#111b146c']};
const drawerCloth={tint:[61,57,42],light:['#c39b5716','#31271812','#1b17116c']};
const clothTextures=new WeakMap();
let drawerOpaqueMask=null;
let feltArt,strapArt,strapFeet,drawerBail,bailShadow,bailEdge,branPrint,frameDirt=0;
let pointerFittingFocus=null;
let portraitWindow=null;
function invalidateClassFace(){frameDirt++;visualDirty=true;}
async function prepareClassWoodwork(){
  const style=getComputedStyle(drawer);
  const cssImage=key=>readImage(style.getPropertyValue(key).trim().replace(/^url\(["']?|["']?\)$/g,''));
  if(masterPrototype){
    [feltArt,drawerBail]=await Promise.all([cssImage('--wool'),cssImage('--bail')]);
    bailShadow=document.createElement('canvas');bailShadow.width=drawerBail.width;bailShadow.height=drawerBail.height;
    const shadow=bailShadow.getContext('2d');shadow.drawImage(drawerBail,0,0);
    shadow.globalCompositeOperation='source-in';shadow.fillStyle='#1c1008';shadow.fillRect(0,0,bailShadow.width,bailShadow.height);
    bailEdge=bailShadow.cloneNode();const edge=bailEdge.getContext('2d');
    edge.drawImage(drawerBail,0,0);edge.globalCompositeOperation='source-atop';
    edge.fillStyle='#39241895';edge.fillRect(0,0,bailEdge.width,bailEdge.height);
  }else{
    const svg=$('mat-grab').querySelector('svg').cloneNode(true);
    svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
    svg.setAttribute('width','220');svg.setAttribute('height','55');
    svg.querySelector('foreignObject')?.remove();svg.querySelector('.asa-al-foco')?.remove();
    const feet=svg.cloneNode(true);
    feet.querySelector('.asa-cuero').remove();
    svg.querySelector('.asa-sombra').remove();
    svg.querySelectorAll(':scope > use').forEach(el=>el.remove());
    const svgImage=node=>readImage('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(node)));
    [feltArt,strapArt,strapFeet]=await Promise.all([cssImage('--wool'),svgImage(svg),svgImage(feet)]);
  }
  const photo=$('mat-portrait').querySelector('img');await photo.decode();
  branPrint=photo;paintedRelief.initialize($('mat-portrait'));invalidateClassFace();
  for(const event of ['focusin','focusout'])weaponMat.addEventListener(event,()=>{visualDirty=true;});
  for(const handle of masterPrototype?[drawerHandle,$('mat-grab')]:[drawerHandle]){
    handle.addEventListener('pointerdown',()=>{pointerFittingFocus=handle;visualDirty=true;},true);
    handle.addEventListener('blur',()=>{if(pointerFittingFocus===handle)pointerFittingFocus=null;});
  }
  document.addEventListener('keydown',()=>{
    if(pointerFittingFocus){pointerFittingFocus=null;visualDirty=true;}
  },true);
}
function frameRect(el){return localBox(el);}
function rectPath(g,r,cut=0){chamfer(g,r.x,r.y,r.w,r.h,Math.min(cut,r.w/3,r.h/3));}
function colourRect(g,r,colour,cut=0){rectPath(g,r,cut);g.fillStyle=colour;g.fill();}
function innerRect(r,d){return {x:r.x+d,y:r.y+d,w:Math.max(.1,r.w-2*d),h:Math.max(.1,r.h-2*d)};}
function dyeFelt(tint,x,y,width,height){
  const c=document.createElement('canvas');c.width=width;c.height=height;
  const g=c.getContext('2d');
  g.drawImage(feltArt,x,y,width,height,0,0,width,height);
  const image=g.getImageData(0,0,width,height),pixels=image.data;
  for(let i=0;i<pixels.length;i+=4){
    const nap=(pixels[i]*.21+pixels[i+1]*.72+pixels[i+2]*.07-50)*2.8;
    for(let channel=0;channel<3;channel++)pixels[i+channel]=tint[channel]+nap;
  }
  g.putImageData(image,0,0);return c;
}
function paintFelt(g,r,unit){
  g.save();rectPath(g,r,unit*2);g.clip();
  g.fillStyle='#344238';g.fillRect(r.x,r.y,r.w,r.h);
  const pitch=122*unit;
  g.globalAlpha=.48;
  for(let y=r.y;y<r.y+r.h;y+=pitch)for(let x=r.x;x<r.x+r.w;x+=pitch*1.5)g.drawImage(feltArt,x,y,pitch*1.5,pitch);
  g.globalAlpha=1;const wash=g.createLinearGradient(r.x,r.y,r.x+r.w*.32,r.y+r.h);
  wash.addColorStop(0,'#0c211b27');wash.addColorStop(.56,'#24372d24');wash.addColorStop(1,'#141f1ac2');
  g.fillStyle=wash;g.fillRect(r.x,r.y,r.w,r.h);
  const lip=g.createLinearGradient(0,r.y,0,r.y+8*unit);
  lip.addColorStop(0,'#161a14b8');lip.addColorStop(1,'#17231c00');
  g.fillStyle=lip;g.fillRect(r.x,r.y,r.w,8*unit);g.restore();
}
function paintDyedFelt(g,r,unit,finish){
  if(!clothTextures.has(finish))clothTextures.set(finish,dyeFelt(finish.tint,0,0,feltArt.naturalWidth,feltArt.naturalHeight));
  const texture=clothTextures.get(finish);
  const w=texture.width*unit/2.65,h=texture.height*unit/2.65;
  g.save();rectPath(g,r,unit*2);g.clip();
  // Refleja el tejido en las uniones para mantener la trama continua.
  for(let y=r.y,row=0;y<r.y+r.h;y+=h,row++){
    for(let x=r.x,col=0;x<r.x+r.w;x+=w,col++){
      const flipX=col%2,flipY=row%2;
      g.save();g.translate(x+flipX*w,y+flipY*h);g.scale(flipX?-1:1,flipY?-1:1);
      g.drawImage(texture,0,0,w,h);g.restore();
    }
  }
  const light=g.createLinearGradient(r.x,r.y,r.x+r.w,r.y+r.h);
  light.addColorStop(0,finish.light[0]);light.addColorStop(.46,finish.light[1]);light.addColorStop(1,finish.light[2]);
  g.fillStyle=light;g.fillRect(r.x,r.y,r.w,r.h);
  const lip=g.createLinearGradient(0,r.y,0,r.y+r.h);
  lip.addColorStop(0,'#0f160fa8');lip.addColorStop(.065,'#0f160f00');
  lip.addColorStop(.94,'#0f160f00');lip.addColorStop(1,'#0f160f8c');
  g.fillStyle=lip;g.fillRect(r.x,r.y,r.w,r.h);g.restore();
}
function paintWoodGrain(g,r,unit){
  const wood=woodenStock(),sampleH=Math.min(145,Math.max(2,r.h*2.5/unit));
  g.drawImage(wood,0,80,wood.width,sampleH,r.x,r.y,r.w,r.h);
}
const frameCorner=6;
// El listón frontal se ensancha para alojar los dados. Este perfil se usa también
// para el canto, la sombra y la oclusión de las piezas que pasan por debajo.
function classFrameOutline(r,unit){
  const outline=clippedCorners(r,frameCorner*unit);
  if(!masterPrototype)return outline;
  const rail=frameRect($('spent-rail')),y=r.y+r.h,front=rail.y+rail.h,reach=front-y;
  if(reach<unit||rail.w<1)return outline;
  const left=rail.x,right=left+rail.w;
  const sweep=Math.min(reach*.42,(outline[4].x-right)*.88),corner=Math.min(5*unit,reach*.15);
  const shoulder=[[sweep,0],[sweep*.5,reach*.035],[sweep*.2,reach*.13],[0,reach*.34],[0,reach-corner],[-corner,reach]];
  // El canto continúa desde Gastados hasta el pasador. La misma silueta da
  // la veta, el bisel, la sombra y el sólido de la ficha.
  const seat=frameRect($('mat-turn-place'));
  const shelf=clamp(seat.y+seat.h-y+2*unit,0,reach-corner);
  const end=seat.x-3*unit,lip=Math.min(shelf*.70,end-outline[5].x);
  outline.splice(5,0,...shoulder.map(([x,h])=>({x:right+x,y:y+h})),
    {x:left+corner,y:front},{x:left,y:front-corner},
    {x:left,y:y+shelf+corner},{x:left-corner,y:y+shelf},
    {x:end+corner,y:y+shelf},{x:end,y:y+shelf-corner},
    {x:end,y:y+shelf*.46},{x:end-lip*.2,y:y+shelf*.17},
    {x:end-lip*.54,y:y+shelf*.035},{x:end-lip,y});
  return outline;
}
function timberFacet(g,face,wood=paintTabletTimber){
  const [a,b,c,d]=face,length=distance(a,b),pad=Math.max(distance(a,d),distance(b,c));
  g.save();trace(g,face);g.clip();g.translate(a.x,a.y);g.rotate(Math.atan2(b.y-a.y,b.x-a.x));
  wood(g,-pad,-pad,length+2*pad,2*pad,true);g.restore();
}
function paintWalnutRim(g,r,opening,unit,cut,wood=paintTabletTimber,profile=null){
  const outer=clippedCorners(r,cut),inner=clippedCorners(opening,cut*.48);
  const between=t=>outer.map((p,i)=>({x:mix(p.x,inner[i].x,t),y:mix(p.y,inner[i].y,t)}));
  const crest=between(.31),groove=between(.70);
  trace(g,outer);g.fillStyle='#4c3323';g.fill();
  for(let i=0;i<outer.length;i++){
    const j=(i+1)%outer.length,a=outer[i],b=outer[j];
    if(i===4&&profile?.length>8){
      const front=profile.slice(4,-2),face=[...front,inner[j],inner[i]];
      const bounds=cardBox(face);
      g.save();trace(g,face);g.clip();
      paintJoineryStock(g,bounds.x,bounds.y,bounds.width,bounds.height);
      // El bisel sigue la silueta, incluso por los hombros.
      g.beginPath();front.forEach((p,n)=>n?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));
      g.lineJoin='round';g.strokeStyle='#27180ec9';g.lineWidth=3.4*unit;g.stroke();
      g.strokeStyle='#bd915fbb';g.lineWidth=1.45*unit;g.stroke();
      line(g,inner[i].x,inner[i].y,inner[j].x,inner[j].y,'#302015bd',unit*1.25);
      g.restore();continue;
    }
    const length=Math.max(.01,distance(a,b)),light=((b.x-a.x)*.8-(b.y-a.y)*.6)/length;
    timberFacet(g,[a,b,inner[j],inner[i]],wood);
    trace(g,[a,b,inner[j],inner[i]]);g.fillStyle='#28181047';g.fill();
    trace(g,[a,b,crest[j],crest[i]]);
    g.fillStyle=light>0?'rgba(221,178,119,'+(.15+.37*light)+')':'rgba(30,18,13,'+(.10-.49*light)+')';g.fill();
    trace(g,[groove[i],groove[j],inner[j],inner[i]]);
    g.fillStyle=light>0?'rgba(24,16,11,'+(.24+.43*light)+')':'rgba(193,140,86,'+(.12-.20*light)+')';g.fill();
    line(g,groove[i].x,groove[i].y,groove[j].x,groove[j].y,'#2d1c13a3',unit*.48);
  }
  if(profile?.length>8){
    const sides=[...crest.slice(5),...crest.slice(0,5)];
    g.beginPath();sides.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));
  }else trace(g,crest);
  g.strokeStyle='#d7ac7358';g.lineWidth=unit*.50;g.stroke();
}
function paintWalnutThickness(g,r,depth,unit,cut=frameCorner*unit,wood=paintTabletTimber,top=clippedCorners(r,cut)){
  for(let i=3;i<top.length-2;i++){
    const a=top[i],b=top[i+1],bottom=p=>({x:p.x,y:p.y+depth});
    const dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;
    if(Math.abs(dx)<.001)continue;
    const face=[a,b,bottom(b),bottom(a)];
    timberFacet(g,face,wood);
    const finish=g.createLinearGradient(a.x,a.y,a.x-depth*dy*dx/len2,a.y+depth*dx*dx/len2);
    finish.addColorStop(0,i===3?'#2f1b135c':'#c195603d');
    finish.addColorStop(.34,'#2c1c1372');finish.addColorStop(1,'#140e0bdc');
    trace(g,face);g.fillStyle=finish;g.fill();
    if(depth>2.5*unit)line(g,a.x,a.y+depth*.68,b.x,b.y+depth*.68,'#21150faa',unit*.58);
  }
}
function paintFeltJoint(g,r,unit,cut){
  g.save();rectPath(g,r,cut);g.clip();
  g.strokeStyle='#110e0bc1';g.lineWidth=1.6*unit;g.stroke();g.restore();
}
function printFrame(g,el,options={}){
  const r=frameRect(el);if(r.w<1||r.h<1)return;
  const st=getComputedStyle(el),fontSize=(parseFloat(st.fontSize)||12)*(view.deskScale||1);
  const text=options.text??el.textContent.trim();if(!text)return;
  g.save();g.font=st.fontStyle+' '+st.fontWeight+' '+fontSize+'px '+st.fontFamily;
  g.fillStyle=options.color||st.color;g.textBaseline='middle';g.textAlign=options.align||'left';
  const x=g.textAlign==='center'?r.x+r.w/2:g.textAlign==='right'?r.x+r.w:r.x;
  g.fillText(text,x,r.y+r.h*.53,r.w);g.restore();
}
function drawBed(g,el,padding=0){
  const unit=view.deskScale||1,r=innerRect(frameRect(el),padding);if(r.w<2||r.h<2)return;
  const active=el.classList.contains('fits-piece'),cut=Math.min(4*unit,r.h*.1);
  if(masterPrototype){
    const pocket=equipmentBedPocket(el);
    paintClothRecess(g,piecePocketMouth(pocket),pocket.depth,equipmentFelt,pocket.drawer?brownClothEdge:greenClothEdge);
    if(active){rectPath(g,r,cut);g.strokeStyle='#dcb782';g.lineWidth=unit;g.stroke();}
    return;
  }
  colourRect(g,r,active?'#cbaa73':'#756245',cut);
  const inner=innerRect(r,unit),shadow=g.createLinearGradient(0,inner.y,0,inner.y+inner.h);
  shadow.addColorStop(0,'#17130f');shadow.addColorStop(.15,'#322820');shadow.addColorStop(.85,'#483c2d');shadow.addColorStop(1,'#5b4933');
  colourRect(g,inner,shadow,cut);g.save();rectPath(g,inner,cut);g.clip();g.globalAlpha=.17;g.drawImage(woodenStock(),inner.x,inner.y,inner.w,inner.h);g.restore();
}
function paintBrassInlay(g,x,y,r,visible=1){
  const brass=turnLatch.shoe;
  if(!brass||r<=0)return;
  g.save();g.clip();g.globalAlpha=visible;
  g.drawImage(brass,brass.naturalWidth*.29,brass.naturalHeight*.10,brass.naturalWidth*.17,brass.naturalHeight*.71,
    x-r,y-r,r*2,r*2);g.restore();
}
function paintLegend(g,el){
  const r=frameRect(el),label=el.firstElementChild,s=frameRect(label),cd=el.querySelector('b');
  printFrame(g,label);if(cd)printFrame(g,cd,{align:'right'});
  const unit=view.deskScale||1,gap=5*unit;
  const start=s.x+s.w+gap,end=cd?frameRect(cd).x-gap:r.x+r.w-2*unit;
  if(end>start+gap)line(g,start,r.y+r.h*.53,end,r.y+r.h*.53,'#b29d745b',unit);
}
// La retratística del catálogo se imprime sobre el propio paño. El borde llega
// al bisel y se pierde hacia las manos; el recorte óptico conserva el gesto.
function cutPortraitWindow(g,surface,frame,corner){
  portraitWindow=null;
  const el=$('mat-portrait'),r=frameRect(el),unit=view.deskScale||1;
  const compact=getComputedStyle(el).getPropertyValue('--portrait-compact').trim()==='1';
  const tallPrint=compact&&masterPrototype;
  const x=surface.x+unit,y=surface.y+unit;
  const w=r.x+r.w-x+(compact?5:13)*unit;
  const identity=frameRect(el.parentElement);
  const h=compact&&!tallPrint?r.y+r.h-y+2*unit:Math.min(surface.h-2*unit,identity.y+identity.h-y+unit);
  if(w<=0||h<=0)return;
  const dpi=tableTextureDpi(w,h,1024*1024),paper=document.createElement('canvas');
  paper.width=Math.ceil(w*dpi);paper.height=Math.ceil(h*dpi);
  const ink=paper.getContext('2d');ink.scale(dpi,dpi);
  const k=Math.max(w/branPrint.naturalWidth,h/branPrint.naturalHeight);
  const iw=branPrint.naturalWidth*k,ih=branPrint.naturalHeight*k;
  ink.fillRect(0,0,w,h);
  ink.globalCompositeOperation='destination-in';
  const side=ink.createLinearGradient(0,0,w,0);
  side.addColorStop(0,'#000');side.addColorStop(tallPrint ? .49 : .64,'#000');
  side.addColorStop(.84,tallPrint?'#0006':'#000b');side.addColorStop(1,'transparent');
  ink.fillStyle=side;ink.fillRect(0,0,w,h);
  const foot=ink.createLinearGradient(0,0,0,h);
  foot.addColorStop(0,'#000');foot.addColorStop(tallPrint ? .39 : .48,'#000');
  foot.addColorStop(.80,tallPrint?'#0005':'#000a');foot.addColorStop(1,'transparent');
  ink.fillStyle=foot;ink.fillRect(0,0,w,h);
  // El fundido perfora sólo el paño. La tinta y las inscripciones impresas
  // después quedan siempre por encima del retrato al mirar desde un lado.
  g.save();g.globalCompositeOperation='destination-out';g.drawImage(paper,x,y,w,h);g.restore();
  portraitWindow={dx:x-frame.x,dy:y-frame.y,w,h,iw,ih,corner,backW:surface.w-2*unit,backH:surface.h-2*unit};
}
function printPortraitUnderFrame(frame){
  if(!portraitWindow)return;
  const {dx,dy,w,h,iw,ih,corner,backW,backH}=portraitWindow;
  const x=frame.x+dx,y=frame.y+dy;
  ctx.save();
  rectPath(ctx,{x,y,w,h},0);ctx.clip();
  // Sólo la esquina externa de la lámina puede coincidir con el bisel curvo.
  if(corner){rectPath(ctx,{x,y,w:backW,h:backH},corner);ctx.clip();}
  ctx.drawImage(paintedRelief.portrait(branPrint),x+(w-iw)*.33,y+(h-ih)*.045,iw,ih);
  ctx.restore();
}
function paintClassSurface(g,r,profile){
  const unit=view.deskScale||1,edge=Math.max(3,unit*4);
  const cut=masterPrototype?frameCorner*unit:edge*1.5;
  g.save();if(profile)trace(g,profile);else rectPath(g,r,cut);g.clip();
  const inner=frameRect(weaponMat.querySelector('.mat-surface')),backing=innerRect(inner,unit);
  if(masterPrototype){
    paintWalnutRim(g,r,backing,unit,cut,paintTabletTimber,profile);
    paintDyedFelt(g,backing,unit,classCloth);
    g.save();rectPath(g,backing,cut*.48);g.clip();cutPortraitWindow(g,inner,r,cut*.48);g.restore();
    paintFeltJoint(g,backing,unit,cut*.48);
  }else{
    g.drawImage(woodenStock(),r.x,r.y,r.w,r.h);colourRect(g,r,'#2b1d1670');
    rectPath(g,innerRect(r,unit*.7),edge);g.strokeStyle='#b59868';g.lineWidth=unit*1.3;g.stroke();
    paintFelt(g,backing,unit);cutPortraitWindow(g,inner,r,0);
  }
  const portrait=$('mat-portrait');
  const name=portrait.querySelector('span'),align=getComputedStyle(name).textAlign==='left'?'left':'center';
  printFrame(g,portrait.querySelector('.class-name'),{align});
  printFrame(g,name,{align});printFrame(g,$('mat-stance'),{align:'center'});
  weaponMat.querySelectorAll('.bay-legend').forEach(el=>paintLegend(g,el));
  for(const mould of Object.values(matZones)){
    const beds=masterPrototype?equipmentBeds(mould):mould.querySelector('[data-gear="greatsword"]')?[mould]:mould.querySelectorAll('.empty-hand');
    for(const el of beds){
      drawBed(g,el);
      if(el!==mould&&!el.disabled)printFrame(g,el,{align:'center',text:el.textContent});
    }
  }
  const joint=$('coupling'),j=frameRect(joint),jx=j.x+j.w/2,jy=j.y+j.h/2;
  const rim=Math.min(j.w*.38,j.h*.19);
  diamond(g,jx,jy,rim,joint.disabled?'#766b4e':'#dbb675');
  if(masterPrototype)paintBrassInlay(g,jx,jy,rim,joint.disabled?.60:.95);
  diamond(g,jx,jy,Math.min(j.w*.28,j.h*.14),'#394033');
  if(!joint.disabled)printFrame(g,joint,{align:'center'});
  weaponMat.querySelectorAll('.mat-joint > i').forEach(el=>{
    const b=frameRect(el),x=b.x+b.w/2,y=b.y+b.h/2,r=b.w*.45;
    floorDisc(g,x,y,r,'#b09a71');
    if(masterPrototype)paintBrassInlay(g,x,y,r,.89);
  });
  drawClassCradle(g);
  if(masterPrototype)spentTray.paintWell(g);
  const res=frameRect(weaponMat.querySelector('.mat-resources'));
  if(res.w>1)line(g,res.x,res.y,res.x+res.w,res.y,'#ab96663d',unit);
  weaponMat.querySelectorAll('.mat-resources .engraved-name').forEach(el=>printFrame(g,el));
  printFrame(g,$('life-count'),{align:'center'});
  if(masterPrototype)paintManualResources(g);
  else for(const el of [...lifeSeats,$('stone-cup'),$('rail-dice')])drawBed(g,el);
  for(const el of masterPrototype?[]:$('anger-marks').children){
    const b=frameRect(el.querySelector('i')||el),colour=el.classList.contains('charged')?'#bc5941':'#645b48';
    diamond(g,b.x+b.w/2,b.y+b.h/2,Math.min(b.w,b.h)*.5,colour);
    diamond(g,b.x+b.w*.55,b.y+b.h*.46,Math.min(b.w,b.h)*.25,el.classList.contains('charged')?'#e6a764':'#746a54');
  }
  g.restore();
}
function paintDrawerSurface(g,r){
  const unit=view.deskScale||1,cut=unit*(masterPrototype?4:2),liner=innerRect(r,4.5*unit);
  g.save();rectPath(g,r,cut);g.clip();
  if(masterPrototype){
    paintWalnutRim(g,r,liner,unit,cut);
    paintDyedFelt(g,liner,unit,drawerCloth);paintFeltJoint(g,liner,unit,cut*.48);
  }else{
    g.drawImage(woodenStock(),r.x,r.y,r.w,r.h);
    rectPath(g,innerRect(r,unit),cut);g.strokeStyle='#be9a665c';g.lineWidth=unit;g.stroke();
    colourRect(g,innerRect(r,3*unit),'#241c14',cut);paintFelt(g,liner,unit);
  }
  g.restore();
  for(const el of drawerLeaf.querySelectorAll('h3'))printFrame(g,el);
  if(masterPrototype){
    const coin=purse.querySelector('img'),box=frameRect(purse),side=Math.min(box.h*1.08,box.w*.50);
    if(coin.complete&&coin.naturalWidth)g.drawImage(coin,box.x,box.y,side,side);
    printFrame(g,purse,{align:'right',text:String(bagCounts.oro||0),color:'#e8ca91'});
  }
  for(const el of drawerLeaf.querySelectorAll('[data-slot]')){
    drawBed(g,el);const b=frameRect(el);
    const pocket=innerRect(b,2.5*unit);
    if(!masterPrototype&&el.dataset.slot!=='body'){
      const leather=g.createLinearGradient(pocket.x,pocket.y,pocket.x+pocket.w*.2,pocket.y+pocket.h);
      leather.addColorStop(0,'#271c18');leather.addColorStop(.68,'#4c3429');leather.addColorStop(1,'#38271f');
      colourRect(g,pocket,leather,3*unit);
      if(pocket.w>13*unit&&pocket.h>13*unit){
        g.save();rectPath(g,innerRect(pocket,3*unit),2.5*unit);g.setLineDash([2.2*unit,2.5*unit]);
        g.strokeStyle='#9873588c';g.lineWidth=unit*.75;g.stroke();g.restore();
      }
    }
    if(!masterPrototype&&!el.querySelector('[data-gear]')){
      const rad=Math.min(b.w,b.h)*.105,x=b.x+b.w/2,y=b.y+b.h/2;
      floorDisc(g,x,y+unit,rad,'#7b6447');floorDisc(g,x,y,rad,'#29251c');
    }
  }
}
// La lengüeta nace del canto del cajón. Los hombros dejan ver la mesa.
function drawerFrontGeometry(face,handle,unit){
  const axis=drawer.dataset.axis,side=axis!=='up',span=side?face.h:face.w,depth=side?face.w:face.h;
  const rail=drawerRailBounds(face);
  const pad=2*unit,foot=depth-(side?rail.w:rail.h),mid=span/2;
  const half=Math.min(span/2-pad,(side?handle.h:handle.w)*.5),bevel=Math.min(5*unit,half*.12);
  const outer=Math.min(depth,foot+pad);
  const top=[[0,outer],[pad,foot],[mid-half,foot],[mid-half+bevel,pad+bevel],
    [mid-half+2*bevel,pad],[mid+half-2*bevel,pad],[mid+half-bevel,pad+bevel],
    [mid+half,foot],[span-pad,foot],[span,outer]];
  const toTable=([s,t])=>({
    x:axis==='right'?face.x+face.w-t:axis==='left'?face.x+t:face.x+s,
    y:axis==='right'?face.y+s:axis==='left'?face.y+face.h-s:face.y+t
  });
  const bottom=masterPrototype?[[span,depth],[0,depth]]:
    [[span,depth-pad],[span-pad,depth],[pad,depth],[0,depth-pad]];
  return {axis,top,bottom,span,depth,mid,half,toTable};
}
function paintDrawerFront(g,face,handle,unit,bounds){
  const {axis,top,bottom,span,depth,mid,half,toTable}=drawerFrontGeometry(face,handle,unit);
  g.save();
  if(axis==='right'){g.translate(face.x+face.w,face.y);g.rotate(Math.PI/2);}
  else if(axis==='left'){g.translate(face.x,face.y+face.h);g.rotate(-Math.PI/2);}
  else g.translate(face.x,face.y);
  // En los hombros vacíos del tirador debe seguir viéndose la mesa, incluso
  // si debajo hay una ficha. Reutiliza la silueta para todas las piezas.
  const back=axis==='up'?bounds.h:bounds.w;
  const mask=visibleTablePath();
  for(const [i,{x,y}] of [...top,[span,back],[0,back]].map(toTable).entries()){
    if(i===0)mask.moveTo(x,y);else mask.lineTo(x,y);
  }
  mask.closePath();drawerOpaqueMask=mask;
  g.beginPath();top.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
  for(const [x,y] of bottom)g.lineTo(x,y);
  g.closePath();
  g.clip();
  if(masterPrototype)paintJoineryStock(g,mid-half,0,2*half,depth);
  else g.drawImage(woodenStock(),0,0,span,depth);
  const lacquer=g.createLinearGradient(0,0,0,depth);
  lacquer.addColorStop(0,'#d4b78e6a');lacquer.addColorStop(.15,'#492f2052');
  lacquer.addColorStop(.72,'#3a25183a');lacquer.addColorStop(1,'#291b13ac');
  g.fillStyle=lacquer;g.fillRect(0,0,span,depth);
  const bevelLine=masterPrototype?top.slice(2,-2):top;
  g.beginPath();bevelLine.forEach(([x,y],i)=>i?g.lineTo(x,y+unit):g.moveTo(x,y+unit));
  g.strokeStyle=masterPrototype?'#d3ac798f':'#b09264';g.lineWidth=unit*(masterPrototype?1:1.5);g.stroke();
  if(!masterPrototype){
    line(g,0,depth-2.8*unit,span,depth-2.8*unit,'#b8996c94',unit);
    line(g,0,depth-unit,span,depth-unit,'#281e16',1.8*unit);
  }
  g.restore();
}
function paintDrawerMouth(frame,unit){
  const d=frameRect(drawer),axis=drawer.dataset.axis;
  let r={x:d.x,y:frame.y-2*unit,w:d.w,h:3.5*unit};
  if(axis!=='up')r={x:axis==='right'?frame.x+frame.w-1.5*unit:frame.x-2*unit,y:d.y,w:3.5*unit,h:d.h};
  if(masterPrototype){
    const finish=axis==='up'?ctx.createLinearGradient(0,r.y,0,r.y+r.h):
      ctx.createLinearGradient(axis==='right'?r.x+r.w:r.x,0,axis==='right'?r.x:r.x+r.w,0);
    finish.addColorStop(0,'#18110e');finish.addColorStop(.38,'#2e1f16');
    finish.addColorStop(.76,'#8e6745');finish.addColorStop(1,'#5b3b27');
    colourRect(ctx,r,finish,unit);return;
  }
  colourRect(ctx,r,'#302319',unit);
  if(axis==='up')line(ctx,r.x+unit,r.y+r.h,r.x+r.w-unit,r.y+r.h,'#bc9b6ca8',unit);
  else{
    const x=axis==='right'?r.x:r.x+r.w;
    line(ctx,x,r.y+unit,x,r.y+r.h-unit,'#bc9b6ca8',unit);
  }
}
function surfacePrint(name,el,paint,extra=0,underprint=null){
  const r=frameRect(el);if(r.w<1||r.h<1)return;
  const h=r.h+extra,dpi=tableTextureDpi(r.w,h,3500000),stamp=[Math.round(r.w*10),Math.round(h*10),dpi,frameDirt].join('/');
  let rec=panelTextures.get(name);
  if(!rec||rec.stamp!==stamp){
    const c=rec?.c||document.createElement('canvas');c.width=Math.max(1,Math.ceil(r.w*dpi));c.height=Math.max(1,Math.ceil(h*dpi));
    const g=c.getContext('2d');g.setTransform(dpi,0,0,dpi,-r.x*dpi,-r.y*dpi);paint(g,r);
    panelTextures.set(name,rec={c,stamp});
  }
  if(underprint)underprint(r);
  ctx.drawImage(rec.c,r.x,r.y,r.w,h);
}

function paintClassFrame(){
  if(!frameLayout||!branPrint)return;
  const r=frameRect(weaponMat),unit=view.deskScale||1;
  const profile=masterPrototype?classFrameOutline(r,unit):null;
  const depth=Math.max(1,view.tile*.11*view.lift),lift=Math.max(0,frameSurfaceHeight()-.11)*view.tile*view.lift;
  ctx.save();ctx.fillStyle='#11140ec2';ctx.shadowColor='#0c100dd9';ctx.shadowBlur=(3+lift*.43)*unit;
  ctx.shadowOffsetY=lift*.7+1.2*unit;ctx.translate(0,depth);
  if(profile)trace(ctx,profile);else rectPath(ctx,r,unit*4);ctx.fill();ctx.restore();
  const d=frameRect(drawer);ctx.save();rectPath(ctx,d,unit*2);ctx.clip();
  if(!drawerLeaf.hidden&&drawerProgress>.001)surfacePrint('drawer',drawerLeaf,paintDrawerSurface);
  const h=frameRect(drawerHandle),vertical=drawer.dataset.axis!=='up';
  paintDrawerFront(ctx,frameRect(drawerHandle.parentElement),h,unit,d);
  ctx.restore();
  ctx.save();ctx.translate(h.x+h.w/2,h.y+h.h/2);if(vertical)ctx.rotate(drawer.dataset.axis==='right'?Math.PI/2:-Math.PI/2);
  const a=drawerHandle.querySelector('.drawer-escutcheon');
  const name=drawerHandle.querySelector('.drawer-name'),text=name.textContent;
  const length=vertical?h.h:h.w,gap=Math.min(8*unit,length*.05),bh=a.offsetHeight*unit;
  ctx.font='600 '+parseFloat(getComputedStyle(name).fontSize)*unit+'px "Cinzel de clase",Georgia,serif';
  const ink=ctx.measureText(text);
  const fittingWidth=masterPrototype?Math.min(a.offsetWidth*unit,bh*2.15):a.offsetWidth*unit;
  const bw=Math.max(unit,Math.min(fittingWidth,length-9*unit-gap-ink.width));
  const left=-(bw+gap+ink.width)/2;
  if(masterPrototype)paintHingedBail(left,bw);
  else paintDrawerStrap(left,bw,bh);
  ctx.fillStyle='#f0d7a9';ctx.textBaseline='alphabetic';
  ctx.fillText(text,left+bw+gap,(ink.actualBoundingBoxAscent-ink.actualBoundingBoxDescent)/2);
  ctx.restore();
  if(masterPrototype)paintWalnutThickness(ctx,r,depth,unit,frameCorner*unit,paintTabletTimber,profile);
  else{
    const shade=ctx.createLinearGradient(0,r.y+r.h-1,0,r.y+r.h+depth);
    shade.addColorStop(0,'#99764a');shade.addColorStop(.35,'#59422a');shade.addColorStop(1,'#2a2118');
    colourRect(ctx,{...r,y:r.y+depth},shade,4*unit);
  }
  surfacePrint('frame',weaponMat,(g,box)=>paintClassSurface(g,box,profile),frameLayout.apron,printPortraitUnderFrame);
  if(!masterPrototype)paintClassPurse();
  paintTurnLatch();
  const grab=$('mat-grab');
  if(!masterPrototype)paintClassCarryStrap(frameRect(grab.querySelector('svg')));
  if(seatDiceMotions.size)paintSeatingGear();
}
function paintClassContents(items){
  if(!frameLayout||!branPrint)return;
  const frame=frameRect(weaponMat),cut=frameRect(drawer);
  const life=lifeNodes.map((el,i)=>['vida'+i,el]);
  if(masterPrototype)life.sort((a,b)=>(Number(a[1].dataset.cupTier)||0)-(Number(b[1].dataset.cupTier)||0));
  for(const [id,node] of [...Object.entries(fittedPieces),...life]){
    if(!weaponMat.contains(node)||tablePieces.has(id)||airborneAxes.has(id)||node.dataset.lifted==='true'||node.hasAttribute('data-cup-covered'))continue;
    const inDrawer=drawerLeaf.contains(node);if(inDrawer&&(drawerLeaf.hidden||drawerProgress<.001))continue;
    const m=mountedCardGeometry(id);if(!m)continue;
    items.push({depth:-Infinity,slab:m.piece,draw:shadows=>{
      ctx.save();
      if(inDrawer){
        ctx.beginPath();ctx.rect(cut.x,cut.y,cut.w,cut.h);ctx.clip();
        const outside=visibleTablePath();outside.rect(frame.x,frame.y,frame.w,frame.h);ctx.clip(outside,'evenodd');
      }
      if(m.pocket){
        const move=seatingCards.get(id);
        paintPocketPiece(m.piece,move?move.opening:m.pocket,m.corners,shadows);
      }else drawTablePiece(m.piece,ctx,m.corners,true,shadows);
      ctx.restore();
    }});
  }
  items.push({depth:-Infinity,draw:()=>paintClassFittings(frame)});
}
function paintClassFittings(frame){
  if(masterPrototype)spentTray.paint();
  else for(const img of $('rail-dice').querySelectorAll('img'))if(img.complete&&img.naturalWidth){
    if(partidaDirigida&&heldDie?.key===img.parentElement.dataset.dieKey)continue;
    const r=frameRect(img),fit=Math.min(r.w/img.naturalWidth,r.h/img.naturalHeight);
    const w=img.naturalWidth*fit,h=img.naturalHeight*fit;
    ctx.drawImage(img,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h);
  }
  paintDrawerMouth(frame,view.deskScale||1);
  if(masterPrototype)paintFingerGrip(ctx,frameRect($('mat-grab')),frame.y,view.deskScale||1);
  const focus=document.activeElement;
  if(focus&&weaponMat.contains(focus)&&focus.matches(':focus-visible')&&focus!==pointerFittingFocus){
    const r=frameRect(focus);ctx.save();rectPath(ctx,innerRect(r,1),3);ctx.strokeStyle='#f1ce8f';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
  }
}
function paintSlabShadow(piece,receiver=null){
  const body=piece.body,position=body.position,at=project(position.x,position.y,position.z);
  const frame=frameRect(weaponMat),leaf=frameRect(drawer),contains=r=>at.x>=r.x&&at.x<=r.x+r.w&&at.y>=r.y&&at.y<=r.y+r.h;
  let surface=0;
  if(contains(frame)&&position.z>=frameSurfaceHeight()-.01)surface=frameSurfaceHeight();
  else if(drawerProgress&&contains(leaf)&&position.z>=classFrame.height+.065)surface=classFrame.height+.07;
  if(receiver!==null)surface=receiver;
  const air=Math.max(0,position.z-piece.dim[2]/2-surface),tile=view.tile;
  const [w,h,t]=piece.dim;
  const outline=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{
    const v=body.pointToWorldFrame(vec(x*w/2,y*h/2,-t/2));
    const s=project(v.x,v.y,surface);
    return [s.x+1+air*tile*.46,s.y+1+air*tile*.43*view.q];
  });
  ctx.save();ctx.shadowColor='#16130f7a';ctx.shadowBlur=Math.min(10,1+air*tile*.16);
  ctx.fillStyle='rgba(17,16,12,'+(.30/(1+air*2))+')';polygon(ctx,outline);ctx.fill();ctx.restore();
}
function visibleTablePath(){
  const a=camaraMapa?camaraMapa.table({x:0,y:0}):{x:0,y:0};
  const b=camaraMapa?camaraMapa.table({x:view.w,y:view.height}):{x:view.w,y:view.height};
  const path=new Path2D();path.rect(a.x-2,a.y-2,b.x-a.x+4,b.y-a.y+4);return path;
}
function paintUnderClassFrame(piece){
  if(!classInView||!frameLayout||!branPrint||partidaDirigida&&document.body.dataset.mostrador==='libre'||piece.topZ===undefined||piece.topZ>frameSurfaceHeight()-.032){piece.draw(piece.cardShadows);return;}
  const r=frameRect(weaponMat),outside=visibleTablePath();
  ctx.save();
  if(masterPrototype){
    classFrameOutline(r,view.deskScale).forEach((p,i)=>i?outside.lineTo(p.x,p.y):outside.moveTo(p.x,p.y));outside.closePath();
  }else outside.rect(r.x,r.y,r.w,r.h);
  ctx.clip(outside,'evenodd');
  if(drawerOpaqueMask&&piece.topZ<frameSurfaceHeight()-.065)ctx.clip(drawerOpaqueMask,'evenodd');
  piece.draw(piece.cardShadows);ctx.restore();
}

