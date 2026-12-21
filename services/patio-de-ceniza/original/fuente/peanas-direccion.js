// Cada retrato viaja en una peana de la mesa original. El ancla es la esquina de su huella.
const peanasDirigidas=(()=>{
  const pieces=new Map(),art=new Map(),scenery=new Map();
  let grabbed=null,foreign=null,terrainStamp='',wallWorld=null,rails=[],active=false,blow=null;
  function station(a,all){
    const half=(Math.max(1,a.size)-1)/2,p={x:a.x+half,y:a.y+half};
    const rival=a.size<=1&&all.find(b=>b.id!==a.id&&!b.defeated&&!!b.hidden===!!a.hidden&&b.x===a.x&&b.y===a.y&&b.size<=1);
    if(rival){const n=a.kind==='hero'?-1:1;p.x+=n*.29;p.y-=n*.22;}
    return p;
  }
  function imageFor(a){
    if(a.art==='/arte/bran.webp')return portraits.hero;
    if(!art.has(a.art)){
      art.set(a.art,null);readImage(a.art).then(img=>{
        art.set(a.art,portraitMedallion(img,.36,a.art));visualDirty=true;
      }).catch(()=>{});
    }
    return art.get(a.art);
  }
  function beginBlow(prev,t){
    if(!prev)return;
    const lastSeen=new Set(prev.log.map(e=>e.id));
    const newest=t.log.findLastIndex(e=>lastSeen.has(e.id));
    const event=t.log.slice(newest+1).findLast(e=>e.impact);
    if(!event)return;
    const {from,to,blocks}=event.impact,source=pieces.get(from),target=pieces.get(to);
    if(!source||!target||source.actor.defeated||target.actor.defeated)return;
    if(blow&&!blow.hit)finishBlow(blow,prev);
    const origin=copy(source.body),end=copy(target.body),gap=distance(origin,end);
    const dir=gap>.001?{x:(end.x-origin.x)/gap,y:(end.y-origin.y)/gap}:{x:1,y:0};
    const scale=source.actor.size,separation=.86*radius*(scale+target.actor.size);
    const lunge=!reduced.matches&&gap>separation&&gap<=Math.SQRT2+separation*.4;
    blow={from,to,blocks,source:{...source.body},origin,end,dir,scale,separation,t:0,hit:false,lunge};
  }
  function fracturePiece(a,b,t,dir){
    if(grabbed?.id===a.id)cancelar();
    const share=direccion.esMaster&&t.scene.published&&!a.hidden&&!t.scene.vision&&!t.scene.fog?.length;
    beginFracture(dir,b,a.size,imageFor(a),a.kind==='hero'?'hero':'foe',share);
  }
  function finishBlow(h,t){
    h.hit=true;
    const target=pieces.get(h.to);if(!target)return;
    const {actor:a,body:b}=target;
    impactDirection=h.dir;
    feedback={actor:a.id,role:a.kind==='hero'?'hero':'foe',blocks:h.blocks,position:copy(b),scale:a.size};
    damageAge=0;shake=reduced.matches?0:h.blocks?1:.3;
    if(a.defeated)fracturePiece(a,b,t,h.dir);
    if(h.blocks)strikeSound();else{tone('triangle',750,260,.14,.11);tone('sine',1130,525,.12,.045);}
  }
  function bracedForBlow(id){return blow?.to===id&&!blow.hit;}
  function actualizar(prev,t){
    if(!prev){cancelar();pieces.clear();foreign=null;terrainStamp='';blow=null;}
    beginBlow(prev,t);
    const ids=new Set(t.actors.map(a=>a.id));
    for(const [id,p] of pieces)if(!ids.has(id)){if(grabbed?.id===id)cancelar();pieces.delete(id);delete restingTokens[id];}
    for(const a of t.actors){
      const home=station(a,t.actors),old=pieces.get(a.id);
      const b=old?.body||(a.id==='bran'?hero:{});
      if(!old){Object.assign(b,resting(),home);pieces.set(a.id,{body:b});}
      if(old&&!old.actor.defeated&&a.defeated&&!bracedForBlow(a.id)){
        const hit=prev.attack;
        const source=pieces.get(hit?.to===a.id?hit.from:hit?.from===a.id?hit.to:prev.active)?.body;
        const len=source?distance(b,source):0;
        const direction=len>.001?{x:(b.x-source.x)/len,y:(b.y-source.y)/len}:{x:.7,y:-.35};
        fracturePiece(a,b,t,direction);strikeSound();
      }
      if(old&&Number.isFinite(a.hp)&&old.actor.hp>a.hp&&!bracedForBlow(a.id)){
        feedback={role:a.kind==='hero'?'hero':'foe',blocks:old.actor.hp-a.hp,position:home,scale:a.size};damageAge=0;shake=.6;
      }
      b.tamano=a.size;
      const piece=pieces.get(a.id);piece.actor=a;
      if(!piece.pending)piece.home=home;
      if(a.id==='bran'){hero.home={x:a.x,y:a.y};sizes.hero=a.size;}
      imageFor(a);
    }
    referencia();active=true;visualDirty=true;
  }
  function referencia(){
    const selected=pieces.get(direccion.seleccion),enemy=selected?.actor.kind==='enemy'?selected:[...pieces.values()].find(p=>p.actor.kind==='enemy'&&!p.actor.defeated);
    if(enemy){Object.assign(foeCell,{x:enemy.actor.x,y:enemy.actor.y});Object.assign(foe,enemy.body);sizes.foe=enemy.actor.size;health=enemy.actor.defeated?0:enemy.actor.hp??1;}
    else health=0;
  }
  function findAt(world){
    const pt=project(world.x,world.y);
    return [...pieces.values()].filter(p=>!p.actor.defeated).map(p=>{
      const pos=project(p.body.x,p.body.y,p.body.z+.065*p.actor.size);
      const r=Math.max(13/camaraMapa.scale,view.tile*radius*p.actor.size);
      return {p,d:Math.hypot((pt.x-pos.x)/r,(pt.y-pos.y)/(r*view.q))};
    }).filter(hit=>hit.d<=1.15).sort((a,b)=>a.d-b.d)[0]?.p.actor||null;
  }
  function start(a,e){
    const p=pieces.get(a.id),m=point(e),w=ground(m.x,m.y);
    const center=project(p.body.x,p.body.y,p.body.z);
    p.body.grip={x:m.x-center.x,y:m.y-center.y};
    grabbed={id:a.id,ptr:e.pointerId,start:rawBoardPoint(e.clientX,e.clientY),pt:m,offset:{x:p.body.x-w.x,y:p.body.y-w.y},target:copy(p.body),drag:false};
    canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});audioStart();visualDirty=true;
  }
  function mover(e){
    const h=grabbed;if(!h||e.pointerId!==h.ptr)return false;
    const p=pieces.get(h.id);h.pt=point(e);
    if(!h.drag&&distance(rawBoardPoint(e.clientX,e.clientY),h.start)>4){
      if(!direccion.puedeMover(p.actor))return true;
      h.drag=true;p.body.enMano=true;p.localDrag=true;liftPawn(p.body);canvas.style.cursor='grabbing';
    }
    if(h.drag){
      const world=ground(h.pt.x,h.pt.y),x=clamp(world.x+h.offset.x,-.5,columns-.5),y=clamp(world.y+h.offset.y,-.5,rows-.5);
      if(h.target.x!==x||h.target.y!==y){h.target={x,y};visualDirty=true;}
    }
    return true;
  }
  function anchor(point,a){
    const half=(Math.max(1,a.size)-1)/2;
    return cell({x:point.x-half,y:point.y-half});
  }
  function destinos(){
    const result=[];
    if(grabbed?.drag){
      const a=pieces.get(grabbed.id).actor;
      result.push({...anchor(grabbed.target,a),size:a.size,id:a.id});
    }
    for(const motion of foreign||[]){
      const p=pieces.get(motion.actor);
      if(motion.kind!=='pawn'||!p||p.actor.defeated||grabbed?.id===motion.actor)continue;
      const at=anchor(motion.poses[0],p.actor),span=Math.max(1,p.actor.size);
      if(!direccion.esMaster&&direccion.estado.scene.fog?.some(([x,y])=>x>=at.x&&x<at.x+span&&y>=at.y&&y<at.y+span))continue;
      result.push({...at,size:p.actor.size,id:motion.actor});
    }
    return result;
  }
  function cancelar(){
    if(!grabbed)return;
    const h=grabbed;grabbed=null;const p=pieces.get(h.id);
    if(p){
      p.body.enMano=false;delete p.body.grip;
      if(h.drag){p.body.vz=Math.min(p.body.vz,-.2);active=true;}
    }
    if(canvas.hasPointerCapture(h.ptr))canvas.releasePointerCapture(h.ptr);canvas.style.cursor='grab';visualDirty=true;
  }
  function soltar(e){
    const h=grabbed;if(!h||e.pointerId!==h.ptr)return;
    mover(e);const p=pieces.get(h.id);cancelar();
    if(!p)return;
    if(!h.drag){direccion.inspeccionar(p.actor.id);return;}
    const a=p.actor,dst=anchor(h.target,a),w=Math.max(1,a.size);
    if(dst.x<0||dst.y<0||dst.x+w>columns||dst.y+w>rows)return;
    const duel=a.size<=1&&[...pieces.values()].some(b=>b.actor.id!==a.id&&!b.actor.defeated&&!!b.actor.hidden===!!a.hidden&&b.actor.kind!==a.kind&&b.actor.size<=1&&b.actor.x===dst.x&&b.actor.y===dst.y);
    const pending={...a,...dst};p.pending=pending;
    p.home=station(pending,[...pieces.values()].map(v=>v.actor));
    direccion.mandar('move',{actor:a.id,...dst,duel}).then(()=>{
      if(pieces.get(a.id)!==p||p.pending!==pending)return;
      p.pending=null;p.home=station(p.actor,[...pieces.values()].map(v=>v.actor));active=true;visualDirty=true;
    });
  }
  function paso(dt){
    active=false;
    if(blow){
      blow.t+=dt;
      if(!blow.hit&&(!blow.lunge||blow.t>=blowContactTime))finishBlow(blow,direccion.estado);
      if(!blow.lunge||placeBlowSource(blow,blow.separation))blow=null;
      visualDirty=true;
    }
    for(const [id,p] of pieces){
      if(p.actor.defeated)continue;
      const b=p.body,h=grabbed?.drag&&grabbed.id===id?grabbed:null;
      const r=!h&&foreign?.find(m=>m.kind==='pawn'&&m.actor===id)?.poses[0];
      const target=h?h.target:r||p.home;
      b.enMano=!!(h||r);
      if(!b.enMano&&!b.z&&!b.vx&&!b.vy&&b.x===target.x&&b.y===target.y){p.localDrag=false;continue;}
      if(!stepPawn(b,target,b.enMano,dt,r?.z))active=true;
      else if(!b.enMano)p.localDrag=false;
    }
  }
  function material(world,dt,t){
    if(!t)return;
    if(wallWorld!==world){scenery.clear();terrainStamp='';wallWorld=world;rails=world.bodies.filter(b=>b.tableWall).slice(0,4);}
    const scene=t.scene,stamp=JSON.stringify([scene.cols,scene.rows,scene.edges,scene.props]);
    if(terrainStamp!==stamp){
      terrainStamp=stamp;for(const b of scenery.values())world.removeBody(b);scenery.clear();
      if(rails.length===4){rails[1].position.x=columns-.52;rails[3].position.y=rows-.52;for(const b of rails)b.aabbNeedsUpdate=true;}
      const fixed=(key,x,y,w,h,z)=>{
        const b=new C.Body({mass:0,shape:new C.Box(vec(w/2,h/2,z/2)),position:vec(x,y,z/2),material:railMaterial});
        world.addBody(b);scenery.set(key,b);
      };
      scene.edges.forEach((e,i)=>{if(e.kind==='door'&&e.open)return;const h=e.axis==='h';fixed('e'+i,e.x-(h?0:.5),e.y-(h?.5:0),h?1:.07,h?.07:1,.13);});
      scene.props.forEach((p,i)=>{
        if(p.hidden)return;
        if(p.kind==='tree'&&p.arbol){
          const trunk=utilesCanvas.tronco(p),r=trunk.w/2;
          const body=new C.Body({mass:0,shape:new C.Cylinder(r,r,.30,16),position:vec(trunk.x,trunk.y,.15),material:woodMaterial});
          body.quaternion.setFromAxisAngle(vec(1,0,0),Math.PI/2);world.addBody(body);scenery.set('p'+i,body);
        }else if(p.kind==='chest'||p.kind==='tree')fixed('p'+i,p.x,p.y,p.kind==='tree'?.23:.55,.29,.18);
      });
    }
    for(const [id,b] of tokenSupports)if(!pieces.has(id)||pieces.get(id).actor.defeated&&!bracedForBlow(id)||pieces.get(id).actor.size!==b.tableSize){
      world.removeBody(b);tokenSupports.delete(id);
    }
    for(const [id,p] of pieces){
      if(p.actor.defeated&&!bracedForBlow(id))continue;
      const m=p.body,s=p.actor.size;
      let b=tokenSupports.get(id);
      if(!b){b=new C.Body({mass:0,type:C.Body.KINEMATIC,shape:new C.Cylinder(radius*s*.94,radius*s,.14*s,24),position:vec(m.x,m.y,m.z+.07*s),material:railMaterial});
        b.tableRole=id;b.tableSize=s;b.quaternion.setFromAxisAngle(vec(1,0,0),Math.PI/2);world.addBody(b);tokenSupports.set(id,b);}
      b.collisionResponse=!p.actor.hidden;b.collisionFilterMask=p.actor.hidden?0:-1;
      b.localPawn=!!p.localDrag;
      movePawnSupport(b,m,s,dt);
    }
  }
  function agregar(items){
    const selected=direccion.seleccion,turn=direccion.estado?.active;
    for(const [id,p] of pieces){
      const a=p.actor;if(a.defeated&&!bracedForBlow(id))continue;
      const b=blow?.from===id&&blow.lunge&&!p.body.enMano?blow.source:p.body;
      paintUnderClassFrame({topZ:b.z+.01,draw:()=>shadow(b,a.hidden?.48:1,id)});
      const marks=(id===selected?pawnMark.selected:0)|(a.hidden?pawnMark.hidden:0);
      addTablePawn(items,b,a.kind==='hero'?'hero':'foe',a.hidden?.58:1,imageFor(a),id,marks,id===turn&&!a.hidden&&!a.defeated);
    }
  }
  return {actualizar,referencia,actorEn:findAt,start,mover,soltar,cancelar,paso,material,agregar,
    get ocupada(){return !!grabbed;},
    get activa(){
      if(active||blow)return true;
      return !!grabbed?.drag&&!pawnInHandAt(pieces.get(grabbed.id).body,grabbed.target);
    },
    golpe(){return blow?{from:blow.from,to:blow.to,hit:blow.hit}:null;},
    destinos,
    remoto(g){foreign=g;},movimiento(){if(!grabbed?.drag)return null;const b=pieces.get(grabbed.id).body;return {actor:grabbed.id,kind:'pawn',poses:[{x:b.x,y:b.y,z:b.z}]};},
    resumen(){return [...pieces].map(([id,p])=>({id,x:p.body.x,y:p.body.y,z:p.body.z,tamano:p.actor.size,enMano:!!p.body.enMano}));}};
})();
