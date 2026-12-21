// El puesto que suelta el dado mide ambos cuerpos en el mismo paso del solver.
// El otro interpola esas muestras en el paño de su propia ficha.
const movimientoReserva=(()=>{
  const hz=30;
  let sending=null,playing=null,lastKey=null;
  function sample(s,pieces,r){
    const frame=[];
    for(const [i,id] of s.dice){
      const item=pieces.get(i);
      if(!item||(item.id??null)!==id){sending=null;return;}
      const {position:p,quaternion:q}=item.body;
      frame.push([p.x*s.w/r.w,p.y*s.h/r.h,p.z,q.x,q.y,q.z,q.w].map(v=>Math.round(v*10000)/10000));
    }
    s.frames.push(frame);
    if(s.frames.length>Math.min(16,Math.floor(72/s.dice.length))){s.frames.shift();s.first++;}
  }
  function start(dropped,pieces,r){
    cancel();
    if(!pieces.has(dropped)||pieces.size>32||!r.w||!r.h)return;
    const key=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
    const dice=[...pieces].map(([i,item])=>[i,item.id??null]);
    const packet={kind:'felt',actor:'bran',key,stage:direccion.estado.scene.instance,round:room.round,
      dropped,dice,w:r.w,h:r.h,first:0,frames:[],done:false};
    sending={packet,elapsed:0,ended:0};sample(packet,pieces,r);direccion.movimientoAhora();return key;
  }
  function step(dt,pieces,moving,r){
    if(playing){
      const end=playing.first+playing.frames.length-1;
      playing.cursor=Math.min(end,playing.cursor+dt*hz);
      const die=direccion.estado?.pool[playing.dropped];
      const replaced=die?.placement!==playing.previousPlacement&&die?.placement!==playing.key;
      if(replaced||!matches(playing)||performance.now()-playing.received>1100||
          playing.done&&playing.cursor>=end&&die?.placement===playing.key&&die.feltRest)endPlayback();
      visualDirty=true;
    }
    if(!sending||sending.packet.done)return;
    if(!r||!matches(sending.packet)){sending=null;return;}
    const s=sending,packet=s.packet;s.elapsed+=dt;
    if(s.elapsed>=1/hz||!moving){
      s.elapsed%=1/hz;sample(packet,pieces,r);
      if(!moving){packet.done=true;s.ended=performance.now();}
    }
  }
  function outgoing(){
    if(sending?.packet.done&&performance.now()-sending.ended>360)sending=null;
    return sending?.packet||null;
  }
  function matches(m){
    const table=direccion.estado;
    return table&&m.stage===table.scene.instance&&m.round===table.round&&
      m.dice.every(([i,id])=>table.pool[i]&&(table.pool[i].rollId??null)===id);
  }
  function receive(m){
    if(!matches(m))return;
    if(sending&&!sending.packet.done||heldDie?.kind==='fresh'||heldDie?.kind==='stock')return;
    const same=playing?.key===m.key,die=direccion.estado.pool[m.dropped];
    if(!same&&(lastKey===m.key||die.placement===m.key&&die.feltRest))return;
    if(sending?.packet.done)sending=null;
    lastKey=m.key;
    const cursor=same?Math.max(m.first,playing.cursor):m.first;
    const previousPlacement=same?playing.previousPlacement:die.placement;
    playing={...m,cursor,previousPlacement,received:performance.now()};visualDirty=true;
  }
  function poses(){
    if(!playing)return [];
    const s=playing,pos=s.cursor-s.first,n=Math.floor(pos),f=pos-n;
    const a=s.frames[n],b=s.frames[n+1]||a;
    return s.dice.map(([index,id],j)=>{
      const p=a[j],end=b[j],q=new C.Quaternion(...p.slice(3));
      q.slerp(new C.Quaternion(...end.slice(3)),f,q);
      return {index,id,x:mix(p[0],end[0],f)/s.w,y:mix(p[1],end[1],f)/s.h,z:mix(p[2],end[2],f),q,w:s.w,h:s.h};
    });
  }
  function has(d){
    return playing?.dice.some(([i,id])=>id?id===d.directedId:i===d.index)||false;
  }
  function endPlayback(){if(playing){playing=null;visualDirty=true;}}
  function cancel(){sending=null;endPlayback();}
  return {enCurso:()=>!!playing,start,step,outgoing,receive,poses,has,cancel,endPlayback,reset(){cancel();lastKey=null;}};
})();
