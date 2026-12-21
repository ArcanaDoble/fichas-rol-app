// En cada cubeta, x e y siguen el paño y z se mide desde su fondo.
// El poliedro, su masa, los materiales y el solver son los mismos que en el mapa.
function clothWell(pieces,outline,lip){
  const world=diceWorld(22,true),walls=[];
  let width=0,depth=0;
  function fit(w,h){
    if(w<=0||h<=0||Math.abs(width-w)+Math.abs(depth-h)<.001)return;
    for(const wall of walls)world.removeBody(wall);
    walls.length=0;
    for(const item of pieces.values())if(width&&depth){
      const b=item.body;b.position.x*=w/width;b.position.y*=h/depth;b.aabbNeedsUpdate=true;b.wakeUp();
    }
    width=w;depth=h;
    function box(x,y,z,sx,sy,sz,angle,material){
      const b=new C.Body({mass:0,material,position:vec(x,y,z),shape:new C.Box(vec(sx,sy,sz))});
      b.quaternion.setFromEuler(0,0,angle);world.addBody(b);walls.push(b);
    }
    box(w/2,h/2,-.12,w/2,h/2,.12,0,floorMaterial);
    const loop=outline(w,h),t=.035;
    for(const [i,a] of loop.entries()){
      const b=loop[(i+1)%loop.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      if(len<.0001)continue;
      box((a.x+b.x)/2+t*dy/len,(a.y+b.y)/2-t*dx/len,.8,len/2+.004,t,1.2,Math.atan2(dy,dx),railMaterial);
    }
  }
  function prepare(item){
    const b=item.body;
    const level=dockedAttitude(item.sides,item.value,false);
    item.faceAxis=level.conjugate().vmult(up);b.quaternion.copy(level);
    b.linearDamping=.40;b.angularDamping=.50;b.sleepTimeLimit=.24;b.sleepSpeedLimit=.082;
    b.addEventListener('collide',e=>{
      const speed=Math.abs(e.contact.getImpactVelocityAlongNormal());
      if(speed>.85)soundOfDie(e.body.mass?'dice':'felt',Math.min(.78,speed*.15),b,e.body,0);
    });
  }
  function drop(item,x,y,vx=0,vy=0,height=lip+.16,settleOnFelt=false){
    const b=item.body,r=item.size;
    const fitAxis=(v,span)=>clamp(v,Math.min(r,span/2),Math.max(span/2,span-r));
    const at={x:fitAxis(x,width),y:fitAxis(y,depth)};
    let support=0,neighbour=null;
    for(const other of pieces.values()){
      if(other===item||other.body.world!==world)continue;
      const limit=(r+other.size)*.84;
      if(distance(at,other.body.position)>limit)continue;
      other.body.updateAABB();
      if(other.body.aabb.upperBound.z>support){support=other.body.aabb.upperBound.z;neighbour=other;}
    }
    b.position.set(at.x,at.y,Math.max(height,support+.018)+restingHeight(item,b.quaternion));
    b.velocity.set(clamp(vx,-2.6,2.6),clamp(vy,-2.6,2.6),reduced.matches?0:-.52);
    if(neighbour&&settleOnFelt){
      // Si la mano apunta a otro dado, deja que llegue a tocarlo antes de separar las bases.
      const p=neighbour.body.position;
      const alongX=Math.min(p.x,width-p.x)>=Math.min(p.y,depth-p.y);
      const sign=(alongX?at.x-p.x:at.y-p.y)>=0?1:-1;
      item.separation=alongX?vec(sign,0,0):vec(0,sign,0);
      b.position.x=fitAxis(p.x+item.separation.x*r*.32,width);
      b.position.y=fitAxis(p.y+item.separation.y*r*.32,depth);
      b.velocity.x*=.10;b.velocity.y*=.10;
      item.contactPeer=neighbour;
    }else if(neighbour){
      // Una suelta exactamente coaxial sobre dos caras planas sería una pila
      // perfecta. El pequeño desplazamiento del agarre deja que el golpe la rompa.
      const p=neighbour.body.position,dx=at.x-p.x,dy=at.y-p.y;
      let ax=dx,ay=dy;
      if(Math.hypot(ax,ay)<r*.23){
        ax=at.x>width/2?-1:1;ay=at.y>depth/2?-.42:.42;
      }
      const len=Math.hypot(ax,ay);
      b.position.x=fitAxis(at.x+ax/len*r*.25,width);b.position.y=fitAxis(at.y+ay/len*r*.25,depth);
      b.velocity.x+=ax/len*.74;b.velocity.y+=ay/len*.74;
      // En el contacto el otro dado recibe el empuje en el paño.
      item.contactPeer=neighbour;
    }else item.contactPeer=null;
    b.angularVelocity.set(-b.velocity.y*.65,b.velocity.x*.65,b.velocity.x*.37);
    b.aabbNeedsUpdate=true;b.wakeUp();visualDirty=true;
  }
  function step(dt){
    for(const item of pieces.values()){
      const b=item.body,peer=item.contactPeer;
      if(item.separation&&peer&&(peer.body.world!==world||b.sleepState===C.Body.SLEEPING||
          distance(b.position,peer.body.position)>item.size+peer.size)){
        item.contactPeer=null;item.separation=null;
      }
      if(b.world!==world||b.sleepState===C.Body.SLEEPING)continue;
      // La cara jugada vuelve a descansar sobre su base tras el balanceo.
      const axis=b.quaternion.vmult(item.faceAxis),gain=dt*95,drag=Math.exp(-dt*9);
      b.angularVelocity.x=b.angularVelocity.x*drag+axis.y*gain;
      b.angularVelocity.y=b.angularVelocity.y*drag-axis.x*gain;
    }
    world.step(dt);
    const pushed=new Set();
    for(const c of world.contacts){
      for(const b of [c.bi,c.bj]){
        const item=b.clothItem,peer=item?.contactPeer;
        if(!peer||peer.body!==(b===c.bi?c.bj:c.bi))continue;
        if(item.separation){
          if(pushed.has(b))continue;
          pushed.add(b);
          const n=item.separation,other=peer.body;
          const separation=(b.position.x-other.position.x)*n.x+(b.position.y-other.position.y)*n.y;
          if(separation<(item.size+peer.size)*.66){
            // La cara plana del d6 puede sostener por completo al d4. Mientras compartan
            // contacto, compensa la fricción hasta que cada uno encuentre apoyo en el paño.
            const speed=(b.velocity.x-other.velocity.x)*n.x+(b.velocity.y-other.velocity.y)*n.y;
            const impulse=Math.max(0,2.1-speed)/(b.invMass+other.invMass);
            if(impulse){other.wakeUp();other.applyImpulse(n.scale(-impulse));b.applyImpulse(n.scale(impulse));}
            continue;
          }
          item.contactPeer=null;item.separation=null;continue;
        }
        item.contactPeer=null;
        const dx=peer.body.position.x-b.position.x,dy=peer.body.position.y-b.position.y,len=Math.max(.001,Math.hypot(dx,dy));
        peer.body.wakeUp();peer.body.applyImpulse(vec(dx/len*.53*peer.body.mass,dy/len*.53*peer.body.mass,0));
      }
    }
  }
  // Las caras que miran a la luz también reciben sombra de un dado vecino.
  function shadeFaces(g,item,screen,casters=pieces.values()){
    const b=item.body,p=b.position,r=item.size,mesh=dieShapes.get(item.sides);
    const light=vec(.40,.38,-1),eye=vec(0,view.lift,view.q);
    const projectFace=v=>({x:screen.x+v.x*view.tile,y:screen.y+(v.y*view.q-v.z*view.lift)*view.tile});
    let vertices;
    for(const other of casters){
      if(other===item)continue;
      const delta=other.body.position.vsub(p);
      if(delta.z+other.size < -r||Math.hypot(delta.x,delta.y)>r+other.size+Math.max(0,delta.z+r+other.size)*.60)continue;
      vertices||=mesh.vertices.map(v=>b.quaternion.vmult(v).scale(r));
      const caster=dieShapes.get(other.sides).vertices.map(v=>other.body.quaternion.vmult(v).scale(other.size).vadd(delta));
      for(const [i,face] of mesh.faces.entries()){
        const n=b.quaternion.vmult(mesh.normals[i]),slope=n.dot(light);
        if(n.dot(eye)<.02||slope>-.08)continue;
        const plane=n.dot(vertices[face[0]]),footprint=[];
        for(const v of caster){
          const t=(plane-n.dot(v))/slope;
          if(t>=0)footprint.push(projectFace(v.addScaledVector(t,light)));
        }
        if(footprint.length<3)continue;
        g.save();trace(g,face.map(j=>projectFace(vertices[j])));g.clip();
        trace(g,convexContour(footprint));g.fillStyle='rgba(19,16,12,.31)';g.fill();
        g.restore();
      }
    }
  }
  return {world,fit,prepare,drop,step,shadeFaces};
}
const quarterTurnBack=new C.Quaternion().setFromAxisAngle(up,Math.PI/2);
function feltAttitude(sides,q,toLocal){
  if(!view.portrait)return q;
  return toLocal?tetraMirrorTurn.mult(physicalDieAttitude(sides,q,true)):
    physicalDieAttitude(sides,quarterTurnBack.mult(q),true);
}

// Silueta del dado proyectada desde una luz ancha, arriba a la izquierda.
// La penumbra se abre conforme aumenta la distancia al plano receptor.
function shadowBedHeight(m){
  const upper=frameSurfaceHeight();
  let height=0;
  const foot=project(m.x,m.y,upper);
  const contains=(r,p)=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;
  if(document.body.dataset.mostrador!=='libre'&&contains(frameRect(weaponMat),foot)){
    height=upper;
    const t=trayLayout();
    if(Math.abs(foot.x-t.x)<=t.w/2&&Math.abs(foot.y-t.y)<=t.h/2)height-=reserveBed().depth;
  }else if(masterPrototype&&contains(frameRect($('rail-dice')),foot))height=upper-spentTray.depth;
  else if(drawerProgress&&contains(frameRect(drawer),foot))height=classFrame.height+.07;
  return m.z>=height?height:0;
}

// La luz sigue la cara visible de la carta incluso entre dos pasos sin contacto.
// El tablero recibe la parte que rebasa el canto, antes de pintar la propia carta.
function paintDirectedPieces(ordered){
  const cards=ordered.filter(item=>item.slab);
  const light=oriented(.40,.38);
  for(const [i,item] of ordered.entries())item.paintIndex=i;
  for(const item of ordered){
    if(!item.die)continue;
    const {die,diePose:pose,radius,support}=item;
    const attitude=feltAttitude(die.sides,pose.q,true);
    let first=item,overCard=false,bedSupport=support;
    for(const card of cards){
      const {body,dim}=card.slab,p=body.position;
      const dx=pose.x-p.x,dy=pose.y-p.y,dz=pose.z-p.z;
      const reach=Math.hypot(...dim)/2;
      if(Math.hypot(dx,dy)>reach+radius*2+.9*Math.max(0,dz+reach))continue;
      let n=body.vectorToWorldFrame(up);
      if(n.dot(dieEye())<0)n=n.negate();
      if(n.z<.18||dx*n.x+dy*n.y+dz*n.z<dim[2]/2-.002)continue;
      const height=p.z+(dim[2]/2-dx*n.x-dy*n.y)/n.z;
      // Descarta también las cartas vecinas cuya superficie queda fuera del haz.
      const travel=(pose.z-height)/(1-(n.x*light.x+n.y*light.y)/n.z);
      if(n.z>.75&&travel>=0){
        const hit=body.pointToLocalFrame(vec(pose.x+light.x*travel,pose.y+light.y*travel,pose.z-travel));
        const spread=(radius*1.8+travel*.35)/n.z;
        if(Math.abs(hit.x)>dim[0]/2+spread||Math.abs(hit.y)>dim[1]/2+spread)continue;
      }
      const slope=oriented(-n.x/n.z,-n.y/n.z);
      (card.cardShadows||=[]).push({die,pose,attitude,height,slope,radius});
      overCard=true;
      if(bedSupport?.body===body)bedSupport=null;
      if(card.paintIndex<first.paintIndex)first=card;
    }
    // El estuche ya ha recibido la sombra de su muestra, tallada en el encaje.
    if(die.isSample)continue;
    // En una junta el contacto puede alternar entre el bastidor y una loseta
    // enrasada. Ambos proyectan la parte exterior sobre el mismo paño.
    const onFrame=overCard&&bedSupport?.body===classFrame.body;
    const height=bedSupport&&!onFrame?Math.max(0,bedSupport.body.position.z+bedSupport.height):shadowBedHeight(pose);
    (first.bedShadows||=[]).push({topZ:item.topZ,draw:()=>{
      const base=project(pose.x,pose.y,height),gap=Math.max(0,pose.z-height);
      if(overCard)drawFeltShadow(ctx,die,attitude,base,gap,radius);
      else castDieOnFelt(ctx,die,attitude,base,gap);
    }});
  }
  for(const item of ordered){
    item.bedShadows?.forEach(paintUnderClassFrame);
    paintUnderClassFrame(item);
  }
}
function paintDieOnPlane(g,{die,pose,attitude,height,slope,radius}){
  drawFeltShadow(g,die,attitude,project(pose.x,pose.y,height),pose.z-height,radius,slope);
}
const feltShadows=new WeakMap();
function castDieOnFelt(g,die,q,base,z){
  if(die.body?.sleepState!==C.Body.SLEEPING){drawFeltShadow(g,die,q,base,z);return;}
  const radius=Math.ceil(view.tile*(die.size*2+Math.max(z,0)*.75)+5);
  const dpi=tableTextureDpi(radius*2,radius*2,256*256);
  const key=[q.x,q.y,q.z,q.w,z,view.q,view.tile,dpi].join('/');
  let saved=feltShadows.get(die);
  if(!saved||key!==saved.key){
    const tile=document.createElement('canvas');tile.width=tile.height=Math.ceil(radius*2*dpi);
    const cg=tile.getContext('2d');cg.scale(dpi,dpi);
    drawFeltShadow(cg,die,q,{x:radius,y:radius},z);
    saved={tile,key};feltShadows.set(die,saved);
  }
  g.drawImage(saved.tile,base.x-radius,base.y-radius,saved.tile.width/dpi,saved.tile.height/dpi);
}
function drawFeltShadow(g,die,q,base,z,size=die.size,slope=null){
  const tile=view.tile;
  const points=dieShapes.get(die.sides).vertices.map(v=>q.vmult(v).scale(size));
  const sx=slope?.x||0,sy=slope?.y||0;
  const gap=Math.max(0,z+Math.min(...points.map(v=>v.z-sx*v.x-sy*v.y)));
  g.save();
  const pixelScale=Math.abs(g.getTransform().a)||1;
  for(const [dx,dy,alpha] of [[.28,.30,.095],[.51,.34,.105],[.36,.49,.115],[.40,.38,.17]]){
    const incidence=1+sx*dx+sy*dy;
    if(incidence<=.02)continue;
    const poly=convexContour(points.map(v=>{
      const travel=Math.max(0,(z+v.z-sx*v.x-sy*v.y)/incidence);
      const x=v.x+travel*dx,y=v.y+travel*dy;
      return {x:base.x+x*tile,y:base.y+(y*view.q-(sx*x+sy*y)*view.lift)*tile};
    }));
    trace(g,poly);g.fillStyle='rgba(13,12,9,'+(alpha/(1+gap*1.8))+')';
    g.shadowBlur=Math.min(18,(size*.13+gap*.21)*tile*pixelScale);
    g.shadowColor='rgba(13,12,9,.24)';g.fill();
  }
  g.shadowColor='transparent';g.shadowBlur=0;
  const radius=Math.max(1,size*tile*(.86+gap*.40));
  g.translate(base.x,base.y);g.scale(radius,radius*view.q);
  const ao=g.createRadialGradient(0,0,.08,0,0,1.12);
  ao.addColorStop(0,'rgba(8,12,9,'+(.48/(1+gap*12))+')');ao.addColorStop(1,'rgba(8,12,9,0)');
  g.fillStyle=ao;g.fillRect(-1.12,-1.12,2.24,2.24);g.restore();
}
