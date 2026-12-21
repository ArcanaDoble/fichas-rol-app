// Una lámina de nogal con ilustración incrustada se usa en la ficha y en su cuerpo rígido.
let timberTexture,woodDragAt=-1;
const woodEvents={lift:0,slide:0,set:0,seat:0,contact:0};
function woodSound(kind,energy=.5,pan=0,weight=1){
  if(!soundOn||document.hidden||energy<.035)return;
  audioStart();
  if(!diceAudible())return;
  const slide=kind==='slide',lift=kind==='lift',seat=kind==='seat';
  const t=audioCtx.currentTime;
  if(slide&&t-woodDragAt<.083)return;
  if(slide)woodDragAt=t;
  woodEvents[kind]++;
  const voice={dieRadius:clamp(weight*1.35,.62,2.8),dieFinish:'ivory'};
  if(slide||lift)soundOfDie('rub',Math.min(1,energy)*(slide?.79:.64),voice,null,pan,undefined,'wood');
  if(!slide){
    soundOfDie('wood',clamp(energy*(lift?.23:seat?.75:1),.085,1.35),voice,null,pan,t+(lift?.012:0),'wood');
    if(seat)soundOfDie('wood',energy*.19,voice,null,pan,t+.031,'wood');
  }
}
function woodenStock(){
  if(timberTexture)return timberTexture;
  const c=surface(480,244,(x,y)=>{
    const bend=7*Math.sin(x*.013+y*.021)+5*mineral(x*.009,y*.016);
    const fiber=y+bend,ring=.5+.5*Math.cos(fiber*.41+mineral(x*.009,y*.026)*8);
    const band=mineral(x*.016,fiber*.18),grain=mineral(x*.19,fiber*1.04);
    const k=26*band+14*grain+12*ring-16*ring**9;
    return [91+k*1.28,58+k*.94,33+k*.66];
  });
  timberTexture=c;return c;
}
function makeTimberSkin(){
  document.body.style.setProperty('--tablet-wood','url("'+woodenStock().toDataURL('image/jpeg',.9)+'")');
  document.body.style.setProperty('--life-seal','url("'+lifeSeal.src+'")');
}
const tabletCorner=.042;
function tabletOutline({x,y,w,h},cutX,cutY=cutX){
  return [{x:x+cutX,y},{x:x+w-cutX,y},{x:x+w,y:y+cutY},{x:x+w,y:y+h-cutY},
    {x:x+w-cutX,y:y+h},{x:x+cutX,y:y+h},{x,y:y+h-cutY},{x,y:y+cutY}];
}
function tabletProfile(w,h){
  return tabletOutline({x:-w/2,y:-h/2,w,h},tabletCorner);
}
function solidPrism(outline,depth){
  const count=outline.length,indices=outline.map((_,i)=>i);
  const vertices=[-depth/2,depth/2].flatMap(z=>outline.map(p=>vec(p.x,p.y,z)));
  const faces=[[...indices].reverse(),indices.map(i=>i+count),
    ...indices.map(i=>[i,(i+1)%count,(i+1)%count+count,i+count])];
  return new C.ConvexPolyhedron({vertices,faces});
}
function tabletBodyShape([w,h,t],inset=0){
  return solidPrism(tabletProfile(w,h),t-inset);
}
function paintTabletTimber(g,x,y,w,h,edge=false){
  const wood=swordSample.texture,sw=wood.naturalWidth,sh=wood.naturalHeight;
  g.drawImage(wood,sw*.07,sh*(edge?.76:.11),sw*.58,sh*(edge?.069:.78),x,y,w,h);
}
function slabCorners(piece){
  const b=piece.body,d=piece.dim;
  return [[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([x,y])=>[-1,1].map(z=>{
    const v=b.pointToWorldFrame(vec(x*d[0]/2,y*d[1]/2,z*d[2]/2));
    return project(v.x,v.y,v.z);
  }));
}
function cutTabletSides(v,[w,h]){
  const outline=tabletProfile(w,h);
  const projectFace=(p,i)=>{
    const a=v[i],b=v[i+2],d=v[i+6],u=p.x/w+.5,k=p.y/h+.5;
    return {x:a.x+(b.x-a.x)*u+(d.x-a.x)*k,y:a.y+(b.y-a.y)*u+(d.y-a.y)*k};
  };
  const bottom=outline.map(p=>projectFace(p,0)),top=outline.map(p=>projectFace(p,1));
  return outline.map((a,i)=>{
    const j=(i+1)%outline.length,b=outline[j];
    return {face:[bottom[i],bottom[j],top[j],top[i]],direction:vec(b.y-a.y,a.x-b.x,0).unit()};
  });
}
function drawTablePiece(piece,ink=ctx,corners=null,showSockets=true,shadows){
  if(piece.hidden&&!corners||!piece.body)return;
  const b=piece.body,d=piece.dim,red=piece.key.startsWith('vida');let v=corners||slabCorners(piece);
  if(!corners&&piece.landing){
    const k=clamp(1-(elapsed-piece.landing.at)/.18,0,1)**2;
    v=v.map((p,i)=>({x:p.x+piece.landing.offset[i].x*k,y:p.y+piece.landing.offset[i].y*k}));
    if(!k)piece.landing=null;
  }
  const eye=dieEye();
  const carved=masterPrototype&&!red;
  const faces=carved?cutTabletSides(v,d):[
    [[0,2,3,1],[0,-1,0]],[[2,4,5,3],[1,0,0]],[[4,6,7,5],[0,1,0]],[[6,0,1,7],[-1,0,0]]
  ].map(([ids,dir])=>({face:ids.map(i=>v[i]),direction:vec(...dir)}));
  for(const {face,direction} of faces){
    const normal=b.vectorToWorldFrame(direction);
    if(normal.dot(eye)<=.001)continue;
    const light=.64+.24*normal.dot(vec(-.44,-.32,.74));
    const [a,c,e,f]=face;
    trace(ink,face);
    if(red){
      ink.fillStyle='rgb('+[152,68,50].map(x=>Math.round(x*light)).join(',')+')';ink.fill();
      if(masterPrototype&&lifeSeal.naturalWidth){
        ink.save();ink.clip();
        ink.transform(c.x-a.x,c.y-a.y,f.x-a.x,f.y-a.y,a.x,a.y);
        const w=lifeSeal.naturalWidth,h=lifeSeal.naturalHeight;
        ink.drawImage(lifeSeal,w*.04,h*.91,w*.92,h*.06,0,0,1,1);
        ink.fillStyle='rgba(55,18,12,'+(1-light)+')';ink.fillRect(0,0,1,1);
        ink.restore();
      }
      ink.strokeStyle='#713a34';ink.lineWidth=Math.max(.5,view.tile*.007);
      ink.beginPath();ink.moveTo((a.x+f.x)/2,(a.y+f.y)/2);ink.lineTo((c.x+e.x)/2,(c.y+e.y)/2);ink.stroke();
      continue;
    }
    ink.fillStyle='#483323';ink.fill();
    ink.save();ink.clip();
    ink.transform(c.x-a.x,c.y-a.y,f.x-a.x,f.y-a.y,a.x,a.y);
    if(carved)paintTabletTimber(ink,0,0,1,1,true);
    else{
      const endGrain=direction.x!==0;
      ink.drawImage(woodenStock(),endGrain?82:19,endGrain?124:89,endGrain?170:385,endGrain?22:28,0,0,1,1);
    }
    ink.fillStyle='rgba(29,20,14,'+(1-light*.94)+')';ink.fillRect(0,0,1,1);
    if(carved){
      // La testa se oscurece hacia la mesa; la veta sigue visible al levantar la pieza.
      const shade=ink.createLinearGradient(0,0,0,1);
      shade.addColorStop(0,'#1e1511a3');shade.addColorStop(.48,'#2b1e152b');shade.addColorStop(1,'#b88b5e26');
      ink.fillStyle=shade;ink.fillRect(0,0,1,1);
    }else{
      ink.fillStyle='#21170f8a';ink.fillRect(0,0,1,.16);
      ink.fillStyle='rgba(218,176,126,'+(.13+light*.18)+')';ink.fillRect(0,.82,1,.18);
    }
    ink.restore();
  }
  const faceUp=b.vectorToWorldFrame(up).dot(eye)>=0,indices=faceUp?(view.portrait?[7,5,3,1]:[1,3,5,7]):(view.portrait?[4,6,0,2]:[2,0,6,4]),pts=indices.map(i=>v[i]);
  paintTabletSurface(ink,piece,pts,faceUp);
  if(shadows){
    const outline=carved?faces.map(({face})=>face[faceUp?3:0]):pts;
    ink.save();trace(ink,outline);ink.clip();
    for(const shadow of shadows)paintDieOnPlane(ink,shadow);
    ink.restore();
  }
  if(faceUp&&showSockets)drawSlabDice(piece,ink,corners||piece.landing&&v);
  // El botón accesible sigue la proyección del mismo sólido.
  const node=piece.node;
  if(!corners&&node?.parentElement===$('loose-gear')){
    const xx=v.map(p=>p.x),yy=v.map(p=>p.y);
    const bounds=[Math.min(...xx),Math.min(...yy),Math.max(...xx)-Math.min(...xx),Math.max(...yy)-Math.min(...yy)];
    if(!piece.nodeBounds||bounds.some((n,i)=>Math.abs(n-piece.nodeBounds[i])>.08)){
      [node.style.left,node.style.top,node.style.width,node.style.height]=bounds.map(n=>n+'px');piece.nodeBounds=bounds;
    }
    if(document.activeElement===node&&node.matches(':focus-visible')){
      ink.save();ink.strokeStyle='#ffdd9c';ink.lineWidth=2;ink.beginPath();pts.forEach((p,i)=>i?ink.lineTo(p.x,p.y):ink.moveTo(p.x,p.y));ink.closePath();ink.stroke();ink.restore();
    }
  }
}

function boxDistance(p,r){return Math.hypot(Math.max(r.left-p.x,0,p.x-r.right),Math.max(r.top-p.y,0,p.y-r.bottom));}
const tabletFeet=new Map();
function tabletFootprint(id){
  if(tabletFeet.has(id))return tabletFeet.get(id);
  const [width,depth,thickness]=slabSizes[id],projection=depth*view.q;
  const {sides,count}=fittedGear[id];
  // La inscripción y los dados comparten un pie de nogal, bajo el cuadro.
  const handArt=handTablet[0];
  const foot={artEnd:fittedGear[id].kind?1-.299/projection:handArt/projection,socketStart:1,centers:[]};
  if(count){
    const size=gearDieSize(id),value=sides===6?5:sides;
    const bounds={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
    for(const portrait of [false,true]){
      // Medir la talla y el dado ya asentado en los ejes de lectura de la tablilla.
      const q=dockedAttitude(sides,value,portrait);
      const elevation=restingHeight({sides,size},q)-Math.min(thickness*.36,size*.26);
      function measure(x,y,z){
        const sx=portrait?-y:x,sy=(portrait?-x:y)*view.q-z*view.lift;
        bounds.left=Math.min(bounds.left,sx);bounds.right=Math.max(bounds.right,sx);
        bounds.top=Math.min(bounds.top,sy);bounds.bottom=Math.max(bounds.bottom,sy);
      }
      for(const vertex of dieShapes.get(sides).vertices){
        const v=q.vmult(vertex).scale(size);measure(v.x,v.y,v.z+elevation);
      }
      for(const p of pocketOutline(sides,portrait))measure(p.x*size*1.065,p.y*size*1.065,0);
    }
    const height=bounds.bottom-bounds.top,widthOfDie=bounds.right-bounds.left;
    const rail=Math.max(sides===4?.299:.322,height+.05);
    const centerY=projection-(rail-height)/2-bounds.bottom;
    const step=widthOfDie+.035;
    const firstX=width-.035-bounds.right-(count-1)*step;
    if(slabSizes[id]===twoHandTablet){
      // El centro visible del dado queda por encima del rebaje de la tablilla.
      for(const [u,v] of swordSample.seats.slice(0,count))foot.centers.push({
        u:u-(bounds.left+bounds.right)/(2*width),v:v-(bounds.top+bounds.bottom)/(2*projection)
      });
    }else{
      foot.artEnd=1-rail/projection;
      foot.socketStart=(firstX+bounds.left-.025)/width;
      for(let n=0;n<count;n++)foot.centers.push({u:(firstX+n*step)/width,v:centerY/projection});
    }
  }
  tabletFeet.set(id,foot);return foot;
}
const pocketShapes=new Map();
function pocketOutline(sides,portrait=view.portrait){
  const key=sides+'/'+portrait;
  if(pocketShapes.has(key))return pocketShapes.get(key);
  const q=dockedAttitude(sides,sides===6?5:sides===10?0:sides,portrait),pts=dieShapes.get(sides).vertices.map(v=>q.vmult(v));
  const poly=convexContour(pts);pocketShapes.set(key,poly);return poly;
}
function convexContour(points){
  const sorted=points.map(({x,y})=>({x,y})).sort((a,b)=>a.x-b.x||a.y-b.y);
  function half(seq){
    const part=[];
    for(const p of seq){
      while(part.length>1){
        const b=part.at(-1),a=part.at(-2);
        if((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)>1e-6)break;
        part.pop();
      }
      part.push(p);
    }part.pop();return part;
  }
  return half(sorted).concat(half([...sorted].reverse()));
}
function socketMount(piece,n){
  const id=piece.key,data=fittedGear[id],die=physicalGearDie(id,n),value=die.value||data.sides;
  const [w,h,t]=piece.dim;
  const size=die.size;
  const {u,v}=tabletFootprint(id).centers[n];
  const level=dockedAttitude(die.sides,value,view.portrait),face=new C.Quaternion();
  if(view.portrait)face.setFromAxisAngle(up,Math.PI/2);
  const orientation=face.mult(level),inset=Math.min(t*.36,size*.26);
  const surface=vec((u-.5)*w,(v-.5)*h*(view.portrait?-1:1),t/2);
  const local=surface.clone();local.z+=restingHeight({sides:data.sides,size},level)-inset;
  return {id,n,size,value,finish:die.finish,sides:die.sides,orientation,face,local,surface,inset,u,v};
}
function slabSocket(piece,n,corners=null){
  const id=piece?.key;if(!fittedGear[id]?.count||n>=gearSocketCount(id)||piece.body.vectorToWorldFrame(up).dot(dieEye())<.075)return null;
  const m=socketMount(piece,n),body=piece.body,world=body.pointToWorldFrame(m.local),top=body.pointToWorldFrame(m.surface);
  const q=body.quaternion.mult(m.orientation),normal=body.vectorToWorldFrame(up);
  let radius=m.size*view.tile,surface=project(top.x,top.y,top.z);
  if(corners){
    const indices=view.portrait?[7,5,3,1]:[1,3,5,7],a=corners[indices[0]],b=corners[indices[1]],c=corners[indices[3]];
    surface={x:a.x+(b.x-a.x)*m.u+(c.x-a.x)*m.v,y:a.y+(b.y-a.y)*m.u+(c.y-a.y)*m.v};
    const natural=slabCorners(piece),sx=distance(a,b)/Math.max(.01,distance(natural[indices[0]],natural[indices[1]]));
    const sy=distance(a,c)/Math.max(.01,distance(natural[indices[0]],natural[indices[3]]));
    radius*=Math.max(.001,Math.min(sx,sy));
  }
  const axisZ=oriented(normal.x,normal.y),dz=(m.local.z-m.surface.z)/m.size;
  const screen={x:surface.x+axisZ.x*dz*radius,y:surface.y+(axisZ.y*view.q-normal.z*view.lift)*dz*radius};
  return {...m,body,world,q,screen,radius,surfaceScreen:surface};
}
// El render y la mano comparten incluso la pose intermedia si se recoge el dado al entrar.
function gearSeatingPose(s,key){
  const motion=seatDiceMotions.get(key);
  if(!motion)return s;
  const t=clamp((elapsed-motion.at)/.16,0,1);
  if(t===1){seatDiceMotions.delete(key);return s;}
  const ease=1-(1-t)**3,arc=Math.sin(Math.PI*t)*s.size*.16;
  const from=project(motion.from.x,motion.from.y,motion.from.z);
  const screen={x:mix(from.x,s.screen.x,ease),y:mix(from.y,s.screen.y,ease)-arc*view.tile*view.lift};
  const z=mix(motion.from.z,s.world.z,ease)+arc,xy=ground(screen.x,screen.y+z*view.tile*view.lift);
  return {...s,screen,world:vec(xy.x,xy.y,z),q:motion.q.slerp(s.q,ease)};
}
function pocketPoints(s,scale=1,z=0){
  const points=pocketOutline(s.sides),surface=s.surfaceScreen,cardTurn=s.body.quaternion.mult(s.face);
  return points.map(p=>{
    const v=cardTurn.vmult(vec(p.x*scale,p.y*scale,z)),a=oriented(v.x,v.y);
    return {x:surface.x+a.x*s.radius,y:surface.y+(a.y*view.q-v.z*view.lift)*s.radius};
  });
}
let socketLining;
function wellLining(){
  // El fondo de cada rebaje conserva la veta oscura de la tablilla.
  socketLining ||= surface(86,72,(x,y)=>{
    const nap=7*mineral(x*.05+y*.06,y*.35)+5*mineral(x*.1,y*.77)+2*mineral(x*.8,y*1.3);
    return [48+nap*1.14,37+nap*.96,28+nap*.72];
  });
  return socketLining;
}
function wellPlane(ink,s,depth=0){
  const normal=s.body.vectorToWorldFrame(up),right=s.body.vectorToWorldFrame(vec(1,0,0));
  const down=s.body.vectorToWorldFrame(vec(0,view.portrait?-1:1,0)),r=s.radius;
  const x=oriented(right.x,right.y),y=oriented(down.x,down.y),z=oriented(normal.x,normal.y);
  ink.transform(x.x*r,(x.y*view.q-right.z*view.lift)*r,y.x*r,(y.y*view.q-down.z*view.lift)*r,
    s.surfaceScreen.x+z.x*depth*r,s.surfaceScreen.y+(z.y*view.q-normal.z*view.lift)*depth*r);
}
function drawSocketWell(ink,s,present){
  if(slabSizes[s.id]===twoHandTablet){swordSample.paintWell(ink,s);return;}
  const lip=pocketPoints(s,1.065),mouth=pocketPoints(s,1),sink=-s.inset/s.size;
  const floor=pocketPoints(s,.90,sink),c=s.surfaceScreen,r=s.radius;
  ink.save();trace(ink,lip);
  const edge=ink.createLinearGradient(c.x-r*.65,c.y-r*.65,c.x+r*.64,c.y+r*.76);
  edge.addColorStop(0,'#d5b37b');edge.addColorStop(.32,'#a3865d');
  edge.addColorStop(.62,'#705536');edge.addColorStop(1,'#423325');
  ink.fillStyle=edge;ink.fill();
  ink.strokeStyle='#33251b';ink.lineWidth=clamp(r*.039,.5,1.1);ink.lineJoin='round';ink.stroke();
  // Cada faceta del bisel responde a la luz de la mesa cuando gira el arma.
  for(let i=0;i<mouth.length;i++){
    const j=(i+1)%mouth.length,a=mouth[i],b=mouth[j],dx=(a.x+b.x)*.5-c.x,dy=(a.y+b.y)*.5-c.y;
    const side=clamp((dx*.53+dy*.85)/Math.max(.01,Math.hypot(dx,dy))*.5+.5,0,1);
    const tone=Math.round(side*44);
    trace(ink,[a,b,floor[j],floor[i]]);ink.fillStyle='rgb('+(46+tone)+','+(32+Math.round(tone*.78))+','+(25+Math.round(tone*.51))+')';ink.fill();
  }
  ink.save();trace(ink,floor);ink.clip();wellPlane(ink,s,sink);
  ink.drawImage(wellLining(),-1.12,-1.12,2.24,2.24);
  const shade=ink.createRadialGradient(.16,.24,.12,.04,.08,1.10);
  shade.addColorStop(0,'rgba(44,28,17,.04)');shade.addColorStop(.56,'rgba(36,24,16,.13)');shade.addColorStop(1,'rgba(14,12,10,.83)');
  ink.fillStyle=shade;ink.fillRect(-1.18,-1.18,2.36,2.36);
  if(!present&&r>=9){
    ink.scale(1/48,1/48);ink.font='600 25px Georgia';ink.textAlign='center';ink.textBaseline='middle';
    ink.fillStyle='#201914';ink.fillText('d'+s.sides,0,-.6);
    ink.fillStyle='#ae916c';ink.fillText('d'+s.sides,0,1.2);
  }
  ink.restore();
  ink.restore();
}
// El tablero conserva una suela continua. La capa superior se recorta en torno
// a los perfiles poligonales para que un dado pueda descansar dentro del rebaje.
function cutSocketDeck(piece,mounts){
  const body=piece.body,[w,h,t]=piece.dim,depth=Math.min(...mounts.map(m=>m.inset)),z=t/2;
  const base=body.shapes[0];
  for(const shape of piece.deckShapes||[])body.removeShape(shape);
  if(masterPrototype){
    body.removeShape(base);body.addShape(tabletBodyShape(piece.dim,depth),vec(0,0,-depth/2));
  }else{
    base.halfExtents.z=(t-depth)/2;base.updateConvexPolyhedronRepresentation();base.updateBoundingSphereRadius();
    body.shapeOffsets[0].z=-depth/2;
  }
  const holes=mounts.map(m=>pocketOutline(m.sides).map(p=>{
    const v=m.face.vmult(vec(p.x*m.size,p.y*m.size,0));return {x:m.surface.x+v.x,y:m.surface.y+v.y};
  }));
  piece.deckShapes=fillSocketDeck(body,{left:-w/2,right:w/2,top:-h/2,bottom:h/2},holes,z,depth,
    masterPrototype?tabletProfile(w,h):null);
}
function fillSocketDeck(body,{left,right,top,bottom},holes,z,depth,outline=null){
  const patches=[];
  function boundsAt(poly,x){
    const ys=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length];
      if(x<Math.min(a.x,b.x)-1e-8||x>Math.max(a.x,b.x)+1e-8)continue;
      if(Math.abs(a.x-b.x)<1e-9){ys.push(a.y,b.y);continue;}
      ys.push(mix(a.y,b.y,clamp((x-a.x)/(b.x-a.x),0,1)));
    }
    return ys.length?[Math.min(...ys),Math.max(...ys)]:null;
  }
  function plank(left,right){
    const [x0,lo0,hi0]=left,[x1,lo1,hi1]=right;
    if(x1-x0<.0001||Math.max(hi0-lo0,hi1-lo1)<.0001)return;
    if(Math.abs(lo0-lo1)<.0001&&Math.abs(hi0-hi1)<.0001){
      const shape=new C.Box(vec((x1-x0)/2,(hi0-lo0)/2,depth/2));body.addShape(shape,vec((x1+x0)/2,(hi0+lo0)/2,z-depth/2));patches.push(shape);return;
    }
    const poly=[[x0,lo0],[x1,lo1]];
    if(hi1-lo1>.0001)poly.push([x1,hi1]);
    if(hi0-lo0>.0001)poly.push([x0,hi0]);
    const cx=(x0+x1)/2,cy=(lo0+lo1+hi0+hi1)/4;
    const shape=solidPrism(poly.map(([x,y])=>({x:x-cx,y:y-cy})),depth);
    body.addShape(shape,vec(cx,cy,z-depth/2));patches.push(shape);
  }
  const values=[left,right,...(outline||[]).map(p=>p.x),...holes.flat().map(p=>p.x)].sort((a,b)=>a-b);
  for(let i=1;i<values.length;i++){
    const l=values[i-1],r=values[i];if(r-l<.0001)continue;
    const across=holes.map(poly=>({poly,b:boundsAt(poly,(l+r)/2)})).filter(c=>c.b).sort((a,b)=>a.b[0]-b.b[0]);
    const [lt,lb]=outline?boundsAt(outline,l):[top,bottom];
    const [rt,rb]=outline?boundsAt(outline,r):[top,bottom];
    let l0=lt,r0=rt;
    for(const {poly} of across){
      const a=boundsAt(poly,l),b=boundsAt(poly,r);if(!a||!b)continue;
      plank([l,l0,a[0]],[r,r0,b[0]]);l0=a[1];r0=b[1];
    }
    plank([l,l0,lb],[r,r0,rb]);
  }
  return patches;
}
// Una miniatura encajada presta su propia forma de colisión a la tablilla.
// Al extraerla, esa forma vuelve al cuerpo que se agarra y se lanza.
function releaseMountedShape(die){
  const shape=die.body.shapes[0],owner=shape.body;
  if(owner&&owner!==die.body){
    owner.removeShape(shape);
    // Al retirar el dado inferior, despierta la pila que descansaba en su cara.
    if(owner.world)for(const b of owner.world.bodies){
      if(b.tableSupport?.shape!==shape)continue;
      b.tableSupport=null;b.wakeUp();
      if(partidaDirigida&&heldDie?.source===die&&b.tableDie)piezasDirigidas.contactoDePieza(b.tableDie);
    }
    const host=storedTablePieces.get(owner.tableKey);
    if(host)host.socketStamp=null;
  }
  shape.body=die.body;shape.mountedDie=null;
}
function syncMountedColliders(piece){
  const id=piece.key,slots=gearSocketCount(id);if(!slots)return;
  const dice=Array.from({length:slots},(_,n)=>filledGearSocket(id,n)?physicalGearDie(id,n):null);
  const geometry=piece.dim.join('/')+'/'+view.portrait+'/'+view.q;
  const signature=geometry+'/'+dice.map(d=>d?d.key+'='+d.value:'-').join(',');
  if(signature===piece.socketStamp)return;
  const body=piece.body;
  for(const d of piece.seatedDice||[])if(d.body.shapes[0].body===body)releaseMountedShape(d);
  piece.seatedDice=[];
  const mounts=Array.from({length:slots},(_,n)=>socketMount(piece,n));
  if(piece.deckSignature!==geometry){cutSocketDeck(piece,mounts);piece.deckSignature=geometry;}
  for(let n=0;n<slots;n++){
    const die=dice[n];if(!die)continue;
    const m=mounts[n];
    releaseMountedShape(die);
    const shape=die.body.shapes[0];
    body.addShape(shape,m.local,m.orientation);shape.mountedDie=die;piece.seatedDice.push(die);
  }
  piece.socketStamp=signature;
  body.mass=piece.baseMass+piece.seatedDice.reduce((sum,d)=>sum+d.body.mass,0);
  body.updateMassProperties();body.aabbNeedsUpdate=true;body.wakeUp();
}
// La geometría visible tiene prioridad sobre las áreas táctiles generosas cuando se solapan.
function touchOnMountedDie(p,s){
  const mesh=dieShapes.get(s.sides),vertices=mesh.vertices.map(v=>{
    const t=s.q.vmult(v),a=oriented(t.x,t.y);
    return {x:s.screen.x+a.x*s.radius,y:s.screen.y+(a.y*view.q-t.z*view.lift)*s.radius};
  });
  return mesh.faces.some(face=>{
    let side=0;
    for(let i=0;i<face.length;i++){
      const a=vertices[face[i]],b=vertices[face[(i+1)%face.length]];
      const cross=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
      if(Math.abs(cross)<.001)continue;
      const sign=Math.sign(cross);if(side&&side!==sign)return false;side=sign;
    }
    return side!==0;
  });
}
function sheetSocketAt(id,p,withinTarget){
  const slots=gearSocketCount(id);
  if(!slots)return null;
  const m=mountedCardGeometry(id);if(!m)return null;
  let over=null,nearest=null,bestGap=Infinity;const eye=dieEye();
  for(let n=0;n<slots;n++){
    if(!filledGearSocket(id,n))continue;
    const s=slabSocket(m.piece,n,m.corners);if(!s)continue;
    if(touchOnMountedDie(p,s)&&(!over||s.world.dot(eye)>over.world.dot(eye)))over=s;
    const gap=distance(p,s.screen);
    if(gap<bestGap){bestGap=gap;nearest=s;}
  }
  return over||(withinTarget?nearest:null);
}
function slabSocketAt(p,top,touch){
  if(top?.body.tableDie||top?.body.tableRole)return null;
  const pieces=top?.body.tableKey?[tablePieces.get(top.body.tableKey)]:[...tablePieces.values()];
  let best=null,dist=Infinity;
  for(const piece of pieces){
    if(!piece||piece.hidden||piece.provisional)continue;
    for(let n=0;n<gearSocketCount(piece.key);n++){
      if(!filledGearSocket(piece.key,n))continue;
      const s=slabSocket(piece,n);if(!s)continue;
      const gap=distance(p,s.screen);
      if(gap<dist&&gap<=Math.max(touch?11:6,s.radius*1.10)){dist=gap;best=s;}
    }
  }
  return best;
}
function drawSlabDice(piece,ink,corners){
  const id=piece.key,slots=gearSocketCount(id);
  if(!slots)return;
  const seated=[],eye=dieEye();
  for(let n=0;n<slots;n++){
    const s=slabSocket(piece,n,corners);if(!s)continue;
    const present=filledGearSocket(id,n);drawSocketWell(ink,s,present);
    if(present)seated.push(s);
  }
  seated.sort((a,b)=>a.world.dot(eye)-b.world.dot(eye));
  for(const s of seated){
    const key=socketKey(id,s.n),d=physicalGearDie(id,s.n),pose=gearSeatingPose(s,key);
    const {screen:p,q,radius:r}=pose;
    ink.save();
    ink.save();wellPlane(ink,s);ink.fillStyle='#160e095e';ink.beginPath();
    ink.ellipse(.045,.08,.75,.54,0,0,tau);ink.fill();ink.restore();
    if(pose===s&&ink===ctx&&piece.body.sleepState===C.Body.SLEEPING)displayDie(ink,d,q,p,r);
    else paintDieAt(ink,d,q,p,r);
    ink.restore();
  }
}
