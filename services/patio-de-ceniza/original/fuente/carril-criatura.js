// Al tocar una criatura el director encuentra sus dados al alcance, junto a la peana.
const carrilCriatura=(()=>{
  let actorId=null,hold=null,opened=0;
  const aspect={4:'rust',6:'ivory',8:'steel',10:'amber',12:'lapis',20:'obsidian'};
  function close(){actorId=null;hold=null;visualDirty=true;}
  function toggle(a){
    if(a.id===actorId&&performance.now()-opened<550){close();masterKit.inspect(a.id);return;}
    if(a.id===actorId){close();return;}
    actorId=a.id;opened=performance.now();woodSound('seat',.22);visualDirty=true;
  }
  function layout(){
    if(!actorId||!direccion.esMaster||masterKit.isOpen())return null;
    const a=direccion.estado?.actors.find(a=>a.id===actorId);
    if(!a||a.defeated)return null;
    const gear=[...(a.source?.equipment||[]),...(a.source?.abilities||[])];
    const modes=gear.flatMap((item,i)=>{
      const match=String(item.damage||'').match(/(\d*)d(20|12|10|8|6|4)\b/i);
      return match?[{item:i,name:item.name,sides:Number(match[2]),count:Number(match[1]||1)}]:[];
    }).slice(0,3);
    if(!modes.length)modes.push({item:null,name:'Tirada libre',sides:6,count:1});
    const n=Math.max(1,a.size),c=project(a.x+(n-1)/2,a.y+(n-1)/2);
    const s=clamp(view.tile*.39,34,52),w=clamp(Math.max(128,Math.min(186,.98*view.tile+42)),120,view.w-32);
    const h=26+s*modes.length,r=radius*view.tile*a.size;
    // Preferir el canto de madera si ahí caben los dados deja despejadas las peanas vecinas.
    const candidates=[[c.x+r+9,c.y-h/2],[c.x-r-w-9,c.y-h/2],[c.x-w/2,c.y-r*view.q-h-9],[c.x-w/2,c.y+r*view.q+9]];
    let best,least=Infinity;
    for(const [cx,cy] of candidates){
      const x=clamp(cx,4,view.arenaW-w-4),y=clamp(cy,44,Math.max(46,view.arenaH-h-3));
      let cost=Math.hypot(x-cx,y-cy);
      for(const pawn of direccion.estado.actors){
        if(pawn.defeated)continue;
        const half=(Math.max(1,pawn.size)-1)/2,p=project(pawn.x+half,pawn.y+half),pr=view.tile*radius*pawn.size;
        const dx=p.x-clamp(p.x,x-3,x+w+3),dy=(p.y-clamp(p.y,y-3,y+h+3))/view.q;
        cost+=Math.max(0,pr-Math.hypot(dx,dy))*8;
      }
      if(cost<least){best={x,y};least=cost;}
    }
    return {a,modes,s,w,h,...best};
  }
  function textAt(str,x,y,w,size,color){
    ctx.font='600 '+size+'px "Cinzel de clase",Georgia,serif';ctx.fillStyle=color;
    let t=str;while(t.length>1&&ctx.measureText(t).width>w)t=t.slice(0,-1);
    if(t!==str)t=t.slice(0,-1)+'…';ctx.fillText(t,x,y);
  }
  function draw(){
    const r=layout();if(!r)return;
    const {x,y,w,h,s,a,modes}=r;
    ctx.save();ctx.textBaseline='middle';const anim=reduced.matches?1:clamp((performance.now()-opened)/125,0,1);
    ctx.globalAlpha=.4+.6*anim;
    chamfer(ctx,x,y+3,w,h,5);ctx.fillStyle='#2e2318';ctx.fill();
    chamfer(ctx,x,y,w,h,5);ctx.save();ctx.clip();ctx.drawImage(woodenStock(),x,y,w,h);
    paintFelt(ctx,{x:x+3,y:y+3,w:w-6,h:h-6},.88);ctx.restore();
    ctx.strokeStyle='#a98a58';ctx.lineWidth=1;chamfer(ctx,x+.5,y+.5,w-1,h-1,5);ctx.stroke();
    textAt(a.name,x+8,y+13,w-55,12,'#edd5a6');
    ctx.textAlign='right';textAt('Ficha ›',x+w-7,y+13,45,10,'#cfb888');ctx.textAlign='left';
    for(const [i,d] of modes.entries()){
      const sy=y+25+i*s,cy=sy+s/2-1,cx=x+s*.54;
      line(ctx,x+7,sy,x+w-7,sy,'#ba9b633f',1);
      ctx.fillStyle='#20231f';ctx.beginPath();ctx.ellipse(cx,cy+1,s*.36,s*.31,0,0,tau);ctx.fill();
      if(!hold||hold.mode!==i){
        const q=dockedAttitude(d.sides,d.sides===10?0:d.sides,view.portrait);
        paintDieAt(ctx,{sides:d.sides,finish:aspect[d.sides]},q,{x:cx,y:cy},s*.365);
      }
      textAt(d.name,x+s+2,cy-5,w-s-11,clamp(s*.25,10,13),'#eddfc3');
      textAt((d.count>1?d.count:'')+'d'+d.sides,x+s+2,cy+9,w-s-10,10,'#c0ae88');
    }
    ctx.restore();
    if(hold){
      const m=hold.model,sp=project(m.x,m.y,m.z);
      dieShadow(ctx,m.x,m.y,m.z,m.size);paintDieAt(ctx,m,m.q,sp,m.size*view.tile);
    }
  }
  function down(e){
    const r=layout(),p=point(e);if(!r||p.x<r.x||p.x>r.x+r.w||p.y<r.y||p.y>r.y+r.h)return false;
    if(p.y<r.y+25){const id=actorId;close();masterKit.inspect(id);return true;}
    const i=clamp(Math.floor((p.y-r.y-25)/r.s),0,r.modes.length-1),d=r.modes[i];
    const pos={x:r.x+r.s*.54,y:r.y+25+(i+.5)*r.s-1},q=dockedAttitude(d.sides,d.sides===10?0:d.sides,view.portrait);
    const local=pos,size=r.s*.365/view.tile,z=restingHeight({sides:d.sides,size},q),origin=ground(local.x,local.y+z*view.tile*view.lift);
    const model=shapeOf(d.sides,aspect[d.sides],d.sides,q,{...origin,z},size);
    hold={mode:i,spec:d,actor:r.a.id,model,ptr:e.pointerId,start:rawBoardPoint(e.clientX,e.clientY),latest:local,moved:false,samples:[{...local,t:e.timeStamp}]};
    canvas.setPointerCapture(e.pointerId);audioStart();return true;
  }
  function move(e){
    if(!hold||hold.ptr!==e.pointerId)return false;const p=point(e);hold.latest=p;recordDiePoint(hold.samples,p,e.timeStamp);
    hold.moved||=distance(hold.start,rawBoardPoint(e.clientX,e.clientY))>5;visualDirty=true;return true;
  }
  function step(dt){
    if(!hold)return;const m=hold.model,target=ground(hold.latest.x,hold.latest.y+m.z*view.tile*view.lift);
    const z=reduced.matches?.24:.43;
    springAxis(m,'x',target.x,390,32,dt);springAxis(m,'y',target.y,390,32,dt);springAxis(m,'z',z,220,23,dt);
    const tilt=new C.Quaternion();tilt.setFromEuler(clamp(m.vy*.05,-.35,.35),clamp(-m.vx*.055,-.35,.35),0);tilt.mult(m.level,m.q);
  }
  function up(e){
    if(!hold||hold.ptr!==e.pointerId)return false;move(e);
    const h=hold;hold=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    const d=h.spec,f={actor:h.actor,item:d.item??0,sides:d.sides};
    if(!h.moved){
      if(d.item==null)piezasDirigidas.tirar({op:'free',...f});
      else{close();direccion.arm({op:'attack',fields:f,label:'Toca la peana que recibe '+d.name});}
      return true;
    }
    const p=point(e),world=ground(p.x,p.y);if(!valid(world))return true;
    const target=direccion.actorEn(world),gesture={point:p,...dieSwipe(h.samples,e.timeStamp)};
    if(target?.id===h.actor)return true;
    close();piezasDirigidas.tirar({op:target&&d.item!=null?'attack':'free',...f,target:target?.id},gesture);return true;
  }
  function pose(){
    if(!hold)return null;const m=hold.model;
    const q=physicalDieAttitude(m.sides,m.q,view.portrait);
    return {kind:'dice',actor:hold.actor,poses:[{x:m.x,y:m.y,z:m.z,q:[q.x,q.y,q.z,q.w],sides:m.sides,finish:m.finish,size:m.size}]};
  }
  function intercepts(e){const r=layout();if(!r)return false;const p=point(e);return p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;}
  return {toggle,close,draw,down,move,step,up,pose,intercepts,cancelHold(){hold=null;},bounds:layout,get busy(){return !!hold||!!actorId&&performance.now()-opened<160;},
    resumen(){const r=layout(),k=tableMagnification();return r?{actor:r.a.id,...screenPoint(r),w:r.w*k,h:r.h*k,s:r.s*k}:null;}};
})();
