const reserveCloth=(()=>{
  const pieces=new Map();
  const depth=.038;
  const well=clothWell(pieces,(w,h)=>clippedCorners({x:0,y:0,w,h},.045),depth);
  let writeAfterRest=false,lastWidth=0,lastHeight=0;
  function bounds(){
    const t=trayLayout(),tile=view.tile;
    return {left:t.x-t.w/2,top:t.y-t.h/2,w:t.w/tile,h:t.h/(tile*view.q)};
  }
  function fit(r){
    if(Math.abs(r.w-lastWidth)+Math.abs(r.h-lastHeight)<.001)return;
    const sleeping=[...pieces].filter(([,item])=>item.body.sleepState===C.Body.SLEEPING);
    lastWidth=r.w;lastHeight=r.h;well.fit(r.w,r.h);
    if(writeAfterRest)return;
    for(const [i,item] of sleeping){
      const die=room.dice[i];
      if(die&&(die.feltRest||item.fresh&&!die.position))put(i,null,null,item.fresh);
    }
  }
  function localPoint(p,r){return {x:(p.x-r.left)/view.tile,y:(p.y-r.top)/(view.tile*view.q)};}
  function remove(i){
    const item=pieces.get(i);if(!item)return;
    if(item.body.world)well.world.removeBody(item.body);
    pieces.delete(i);
  }
  function worldPose(item,r=bounds()){
    const p=item.body.position,bed=reserveBed(),z=bed.rim-depth+p.z;
    const xy=ground(r.left+p.x*view.tile,r.top+p.y*view.q*view.tile+recessProjection(bed.rim));
    return {...xy,z,q:feltAttitude(item.sides,item.body.quaternion,false),scale:1};
  }
  // Redimensiona el espacio libre entre dados. Un grupo que se toca conserva
  // su separación en casillas aunque el paño del teléfono sea más estrecho.
  function restPoint(i,rest,r,peers=null){
    const target={x:rest.x*r.w,y:rest.y*r.h};
    if(!rest.w||!rest.h)return target;
    for(const [axis,span] of [['x','w'],['y','h']]){
      const source=rest[span],dest=r[span];
      if(Math.abs(source-dest)<.001)continue;
      const bands=[];
      for(const [j,die] of room.dice.entries()){
        const p=peers?peers.get(j):die.feltRest;
        if(!p||p.w!==rest.w||p.h!==rest.h||!peers&&j!==i&&die.value&&direccion.estado?.pool[j]?.use!=='reserve')continue;
        const center=p[axis]*source,outer=dieSize(die.s);
        bands.push([Math.max(0,center-outer),Math.min(source,center+outer)]);
      }
      if(bands.length<2)continue;
      bands.sort((a,b)=>a[0]-b[0]);
      const occupied=[];
      for(const [lo,hi] of bands){
        const prev=occupied[occupied.length-1];
        if(prev&&lo<=prev[1])prev[1]=Math.max(prev[1],hi);
        else occupied.push([lo,hi]);
      }
      const used=occupied.reduce((sum,[lo,hi])=>sum+hi-lo,0);
      if(!used)continue;
      if(source-used<.0001){
        if(dest>source)target[axis]=rest[axis]*source+(dest-source)/2;
        continue;
      }
      const blockScale=Math.min(1,dest/used),gapScale=Math.max(0,dest-used)/(source-used);
      const point=rest[axis]*source;
      const solid=occupied.reduce((sum,[lo,hi])=>sum+clamp(point-lo,0,hi-lo),0);
      target[axis]=solid*blockScale+(point-solid)*gapScale;
    }
    return target;
  }
  function put(i,from=null,gesture=null,fresh=false){
    const data=room.dice[i];
    const die=fresh?{sides:data.s,value:data.s===6?5:data.s,size:dieSize(data.s),finish:stockFinish(i)}:looseDice[i];
    if(!die||!view.tile)return;
    remove(i);
    const r=bounds();if(r.w<=0||r.h<=0)return;
    fit(r);
    const item={sides:die.sides,value:die.value,size:die.size,body:diceBody(die.sides,die.finish,die.size,.34),id:die.directedId,finish:die.finish,fresh};
    const b=item.body;b.clothItem=item;well.prepare(item);
    pieces.set(i,item);well.world.addBody(b);
    const rest=!from&&data.feltRest;
    const home=fresh&&!data.position&&!rest;
    const target=rest?.space==='cloth'?restPoint(i,rest,r):
      localPoint(home?traySlots()[i]:reserveLocation(rest||reserveAnchor(i),die),r);
    if(home&&!from){
      b.position.set(target.x,target.y,restingHeight(item,b.quaternion));b.aabbNeedsUpdate=true;b.sleep();
      item.initialRest=restPose(item,r);return;
    }
    if(rest){
      const turn=new C.Quaternion().setFromAxisAngle(up,rest.yaw);
      turn.mult(b.quaternion,b.quaternion);
      b.position.set(target.x,target.y,restingHeight(item,b.quaternion)+rest.lift);
      b.aabbNeedsUpdate=true;b.sleep();return;
    }
    const floor=frameSurfaceHeight()-depth;
    let height=depth+.20;
    const v=gesture||{vx:0,vy:0};
    if(from){
      // Conserva el giro de la mano cuando muestra el resultado ya registrado.
      // En una entrada remota, el dado puede proceder de una pose antigua del mapa.
      const q=feltAttitude(item.sides,from.q,true);
      if(q.vmult(item.faceAxis).z>.55)b.quaternion.copy(q);
      height=clamp(from.z-floor-restingHeight(item,b.quaternion),.045,1.15);
      const foot=localPoint(project(from.x,from.y,frameSurfaceHeight()),r);
      if(distance(foot,target)<die.size*.65){target.x=foot.x;target.y=foot.y;}
    }
    const hit=gesture?.point&&dieAt(gesture.point,i);
    if(hit!=null){const p=pieces.get(hit).body.position;target.x=p.x;target.y=p.y;}
    well.drop(item,target.x,target.y,clamp(v.vx/view.tile*.16,-1.2,1.2),
      clamp(v.vy/(view.tile*view.q)*.16,-1.2,1.2),height,true);
  }
  function applyRest(i,fresh){
    const item=pieces.get(i),rest=room.dice[i].feltRest;
    if(rest?.space==='cloth'&&item?.fresh===fresh&&item.body.sleepState===C.Body.SLEEPING){
      const r=bounds(),target=restPoint(i,rest,r),pose=restPose(item,r);
      if(distance(item.body.position,target)<.001&&Math.abs(rest.lift-pose.lift)<.001&&Math.abs(rest.yaw-pose.yaw)<.001&&
          item.body.quaternion.vmult(item.faceAxis).z>.998)return;
    }
    put(i,null,null,fresh);
  }
  function active(){return [...pieces.values()].some(item=>item.body.sleepState!==C.Body.SLEEPING);}
  function remember(){writeAfterRest=true;visualDirty=true;}
  function impactFromTable(i,contact,b,other){
    const item=pieces.get(i);
    if(!item||!other.mass||other.type!==C.Body.DYNAMIC)return;
    const speed=Math.abs(contact.getImpactVelocityAlongNormal());
    if(speed<.32)return;
    const sign=contact.bi===b?-1:1,normal=oriented(contact.ni.x*sign,contact.ni.y*sign);
    const mass=Math.min(item.body.mass,other.mass);
    item.body.wakeUp();item.body.applyImpulse(vec(normal.x*speed*mass*.62,normal.y*speed*mass*.62,0));
    if(piezasDirigidas.controlaBran())remember();
  }
  function restPose(item,r){
    const b=item.body,p=b.position;
    const delta=b.quaternion.mult(dockedAttitude(item.sides,item.value,false).conjugate());
    const round=v=>Math.round(v*10000)/10000;
    return {space:'cloth',w:round(r.w),h:round(r.h),x:round(clamp(p.x/r.w,0,1)),y:round(clamp(p.y/r.h,0,1)),
      yaw:round(2*Math.atan2(delta.z,delta.w)),lift:round(clamp(p.z-restingHeight(item,b.quaternion),0,2))};
  }
  function sameRest(a,b){
    return a&&b&&a.space===b.space&&a.w===b.w&&a.h===b.h&&['x','y','yaw','lift'].every(k=>Math.abs(a[k]-b[k])<.00015);
  }
  function snapshot(){
    const r=bounds(),changes=[];
    for(const [i,item] of pieces){
      const die=room.dice[i],entry=direccion.estado?.pool[i];
      if(!die||!entry)continue;
      if(item.fresh?(entry.value||entry.use!=='ready'):entry.use!=='reserve'||entry.rollId!==item.id)continue;
      const rest=restPose(item,r);
      if(sameRest(rest,entry.feltRest||item.initialRest))continue;
      const identity=item.fresh?{index:i,round:room.round}:{roll:item.id};
      changes.push({...identity,placement:entry.placement||null,previous:entry.feltRest||null,rest});
    }
    if(changes.length)direccion.mandar('feltrest',{actor:'bran',changes});
  }
  function step(dt){
    const fresh=i=>room.dice[i]&&!room.dice[i].value&&!room.dice[i].bankKey&&i<3&&
      !(heldDie?.kind==='fresh'&&heldDie.index===i)&&!piezasDirigidas.lanzandoAccion(i)&&!piezasDirigidas.colocandoInicial(i);
    for(const [i,item] of pieces){
      if(item.fresh){
        if(!fresh(i))remove(i);
      }else if(!room.reserved.has(i)||looseDice[i]?.directedId!==item.id||heldDie?.source===looseDice[i]||piezasDirigidas.lanzandoAccion(i))remove(i);
    }
    room.dice.forEach((d,i)=>{
      if(fresh(i)&&!pieces.has(i))put(i,null,null,true);
    });
    for(const i of room.reserved)if(!pieces.has(i)&&looseDice[i]&&heldDie?.source!==looseDice[i]&&!piezasDirigidas.lanzandoAccion(i))put(i);
    if(!pieces.size){movimientoReserva.step(dt,pieces,false);writeAfterRest=false;return;}
    const r=bounds();if(!r.w||!r.h)return;
    fit(r);
    let moving=active();
    if(moving&&!movimientoReserva.enCurso()){well.step(dt);moving=active();visualDirty=true;}
    movimientoReserva.step(dt,pieces,moving,r);
    if(writeAfterRest&&!moving&&!heldDie){writeAfterRest=false;snapshot();}
  }
  function shadow(g,item){
    const r=bounds(),p=item.body.position;
    castDieOnFelt(g,item,item.body.quaternion,{x:r.left+p.x*view.tile,y:r.top+(p.y*view.q+depth*view.lift)*view.tile},p.z);
  }
  function remoteItems(r){
    const poses=movimientoReserva.poses(),items=new Map();
    const peers=new Map(poses.map(p=>[p.index,p]));
    for(const p of poses){
      const d=room.dice[p.index];
      if(!d||(direccion.estado.pool[p.index]?.rollId??null)!==p.id)continue;
      const at=restPoint(p.index,p,r,peers),sides=d.s;
      items.set(p.index,{sides,size:dieSize(sides),finish:stockFinish(p.index),value:d.value||(sides===6?5:sides),
        body:{position:vec(at.x,at.y,p.z),quaternion:p.q},remote:true});
    }
    return items;
  }
  function draw(g){
    const bed=reserveBed(),r=bounds(),visible=[];
    const remote=movimientoReserva.enCurso()?remoteItems(r):null;
    function add(index,item){
      const pose=worldPose(item,r);
      visible.push({index,item,pose,depth:oriented(pose.x,pose.y).y*view.lift+pose.z*view.q});
    }
    for(const [index,item] of pieces){
      if(heldDie?.index===index&&['stock','fresh'].includes(heldDie.kind)||piezasDirigidas.lanzandoAccion(index)||
          direccion.ocultarDado(item.fresh?{index}:looseDice[index]||{index}))continue;
      add(index,item);
    }
    if(remote)for(const [index,item] of remote)add(index,item);
    g.save();trace(g,bed.mouth);g.clip();
    for(const {item} of visible)shadow(g,item);
    g.restore();
    const casters=visible.map(v=>v.item);
    for(const {item,pose} of visible.sort((a,b)=>a.depth-b.depth)){
      paintPocketDie(g,item,pose,bed);
      well.shadeFaces(g,item,project(pose.x,pose.y,pose.z),casters);
    }
  }
  function dieAt(p,ignore=null){
    let nearest=null,limit=Infinity;
    for(const [i,item] of pieces){
      if(i===ignore)continue;
      const pose=worldPose(item),dist=distance(project(pose.x,pose.y,pose.z),p);
      if(dist<(ignore==null?Math.max(18,item.size*view.tile):item.size*view.tile*.85)&&dist<limit){nearest=i;limit=dist;}
    }
    return nearest;
  }
  return {broadcast:i=>movimientoReserva.start(i,pieces,bounds()),put,applyRest,remove,step,remember,draw,dieAt,impactFromTable,model:i=>pieces.get(i),active:()=>writeAfterRest||active(),
    state(i){const item=pieces.get(i);if(!item)return {};
      const p=item.body.position;
      return {x:p.x,y:p.y,z:p.z,size:item.size,atRest:item.body.sleepState===C.Body.SLEEPING,face:reading(item,false).value};
    },
    pose:i=>pieces.has(i)?worldPose(pieces.get(i)):null,clear(){for(const i of pieces.keys())remove(i);writeAfterRest=false;movimientoReserva.reset();}};
})();
