// Una sola proyección para la madera, las losas y todo lo apoyado sobre ellas.
// El lienzo y las zonas de contacto accesibles reciben la misma matriz.
camaraMapa=(()=>{
  const bar=$('visor-mapa'),menos=bar.querySelector('[data-vista=menos]'),mas=bar.querySelector('[data-vista=mas]'),fit=bar.querySelector('[data-vista=encajar]');
  const material=document.createElement('div');
  material.id='material-de-mesa';
  canvas.after(material);
  material.append($('hint'),lootLayer,$('loose-gear'),weaponMat);
  let scale=1,focus=null,frame=null,offset={x:0,y:0},minimum=1,maximum=4;
  let pinch=null,mouse=null,pending=null,passed=null,replaying=false,cancelling=false;
  const fingers=new Map(),captures=new Map(),cameraClicks=new Set(),wheelSteps=[];
  let wheelUntil=0;
  const wheelActive=()=>wheelUntil!==0;
  const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const center=r=>({x:r.x+r.w/2,y:r.y+r.h/2});
  const forward=p=>({x:p.x*scale+offset.x,y:p.y*scale+offset.y});
  const inverse=p=>({x:(p.x-offset.x)/scale,y:(p.y-offset.y)/scale});
  const physicalTarget=t=>t===canvas||material.contains(t);
  function measure(){
    frame={x:0,y:0,w:view.w,h:view.height};
    let {left,top,right,bottom}=bancoDados.workspace();
    if(frameLayout&&document.body.dataset.mostrador!=='libre'){
      const parts=[weaponMat,drawer,$('mat-grab')];
      if(masterPrototype)parts.push($('spent-rail'));
      for(const node of parts){
        const r=localBox(node);left=Math.min(left,r.x);top=Math.min(top,r.y);
        right=Math.max(right,r.x+r.w);bottom=Math.max(bottom,r.y+r.h);
      }
    }
    maximum=clamp(180/view.tile,3,32);
    minimum=clamp(Math.min(view.w/(right-left),view.height/(bottom-top)),.48,.83);
    return {left,top,right,bottom};
  }
  function place(next,target,{left,top,right,bottom}){
    const c=center(frame);
    scale=clamp(next,minimum,maximum);
    const p=target?project(target.x,target.y):c;
    const limit=(v,min,max)=>min>max?(min+max)/2:clamp(v,min,max);
    offset=scale===1&&!target?{x:0,y:0}:
      {x:limit(c.x-p.x*scale,view.w-right*scale,-left*scale),y:limit(c.y-p.y*scale,view.height-bottom*scale,-top*scale)};
    const f=inverse(c);focus=scale===1&&!offset.x&&!offset.y?null:ground(f.x,f.y);
  }
  function present(){
    material.style.transform='matrix('+[scale,0,0,scale,offset.x,offset.y].join(',')+')';
    reglaTablero.posicionar(forward);
    fit.textContent=Math.round(scale*100)+' %';menos.disabled=scale<=minimum+.0001;mas.disabled=scale>=maximum-.0001;
    visualDirty=true;
  }
  function layout(next=scale,target=focus){
    if(!view.tile)return;
    place(next,target,measure());present();
  }
  function change(next,from,to=from,bounds=null){
    if(!frame)return;
    const old=inverse(from),c=center(frame),k=clamp(next,minimum,maximum);
    const target=ground(old.x+(c.x-to.x)/k,old.y+(c.y-to.y)/k);
    if(bounds)place(k,target,bounds);else layout(k,target);
  }
  function reset(){stopWheel();layout(1,null);}
  function stopWheel(){wheelSteps.length=0;if(wheelUntil){wheelUntil=0;visualDirty=true;}}
  function flushWheel(now=performance.now()){
    if(wheelUntil&&now>=wheelUntil){wheelUntil=0;visualDirty=true;}
    if(!wheelSteps.length||!frame||!view.tile)return;
    const bounds=measure(),rect=canvas.getBoundingClientRect();
    const priorScale=scale,priorOffset=offset;
    for(const {x,y,factor} of wheelSteps){
      const p={x:x-rect.left,y:y-rect.top};
      change(scale*factor,p,p,bounds);
    }
    wheelSteps.length=0;
    if(scale!==priorScale||offset.x!==priorOffset.x||offset.y!==priorOffset.y){
      wheelUntil=now+145;present();
    }
  }
  function projectContext(g){g.transform(scale,0,0,scale,offset.x,offset.y);}
  function consume(e){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}
  function allowed(){return document.body.dataset.sala==='juego';}
  function pair(){
    const [a,b]=[...fingers.values()];
    return {at:mid(a,b),distance:Math.max(1,distance(a,b))};
  }
  function beginPinch(){
    const start=pair();
    return {distance:start.distance,anchor:inverse(start.at),scale};
  }
  function capture(id){try{canvas.setPointerCapture(id);}catch{}}
  function release(id){if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}
  function clearPending(){if(pending)clearTimeout(pending.timer);pending=null;}
  function passDown(){
    if(!pending)return;
    const {event:ev,target}=pending;clearPending();passed={id:ev.pointerId,target};
    replaying=true;
    try{target.dispatchEvent(new PointerEvent('pointerdown',ev));}finally{replaying=false;}
  }
  function captureOwner(id,target){
    for(let el=target;el;el=el.parentElement)if(el.hasPointerCapture(id))return el;
    for(const el of [captures.get(id),handBar,canvas])if(el?.hasPointerCapture(id))return el;
    return target;
  }
  function cancelFirst({id,target}){
    cancelling=true;
    try{
      const owner=captureOwner(id,target);
      owner.dispatchEvent(new PointerEvent('pointercancel',{pointerId:id,pointerType:'touch',isPrimary:true,bubbles:true}));
      if(owner.hasPointerCapture(id))owner.releasePointerCapture(id);
    }finally{cancelling=false;passed=null;}
  }
  function down(e){
    if(replaying)return;
    cameraClicks.delete(e.pointerId);
    if(!allowed())return;
    flushWheel();
    const p=rawBoardPoint(e.clientX,e.clientY);
    if(e.pointerType==='mouse'){
      const at=inverse(p);
      const wood=e.button===0&&e.target===canvas&&!heldDie&&!benchInterceptsBoard()&&
        !direccion.usaInstrumento(e)&&!bancoDados.at(at)&&!valid(ground(at.x,at.y))&&!canPickTableObject(at)&&
        !projectedRay(at,null,h=>tablePieces.has(h.body.tableKey));
      if((e.button!==1&&!wood)||!physicalTarget(e.target))return;
      consume(e);mouse={id:e.pointerId,p};capture(e.pointerId);canvas.style.cursor='grabbing';return;
    }
    if(e.pointerType!=='touch'||!physicalTarget(e.target))return;
    if(!fingers.size){
      if(!e.isPrimary){consume(e);return;}
    }
    fingers.set(e.pointerId,p);consume(e);
    if(fingers.size===1){
      // La captura táctil implícita de una tecla se resolvería antes del gesto diferido.
      // El control que recoja la pieza pedirá la captura al recibir su pointerdown.
      if(e.target.hasPointerCapture(e.pointerId))e.target.releasePointerCapture(e.pointerId);
      // Cuando ya se sostiene un dado, el siguiente toque lo deposita. Esperar
      // a levantar el dedo permite recorrer otra zona con dos dedos sin gastarlo.
      const placing=heldDie?.id===null;
      pending={event:e,target:e.target,at:p,placing,timer:placing?null:setTimeout(passDown,130)};return;
    }
    clearPending();if(passed!==null)cancelFirst(passed);
    for(const id of fingers.keys())cameraClicks.add(id);
    if(fingers.size===2){pinch=beginPinch();for(const id of fingers.keys())capture(id);}
  }
  function move(e){
    if(replaying||cancelling)return;
    const id=e.pointerId,p=rawBoardPoint(e.clientX,e.clientY);
    if(mouse?.id===id){change(scale,mouse.p,p);mouse.p=p;consume(e);return;}
    if(!fingers.has(id))return;
    fingers.set(id,p);
    if(pinch){
      if(fingers.size===2&&pinch.anchor){
        // Los dedos llegan en eventos separados. La escala se mide siempre
        // desde el mismo agarre, también después de tocar uno de los límites.
        const now=pair(),k=clamp(pinch.scale*now.distance/pinch.distance,minimum,maximum),c=center(frame);
        layout(k,ground(pinch.anchor.x+(c.x-now.at.x)/k,pinch.anchor.y+(c.y-now.at.y)/k));
      }
      consume(e);return;
    }
    if(pending&&(!pending.placing||heldDie?.gathering)&&distance(pending.at,p)>=4)passDown();
    if(pending)consume(e);
  }
  function end(e){
    if(replaying||cancelling)return;
    const id=e.pointerId;
    if(mouse?.id===id){mouse=null;release(id);canvas.style.cursor='';consume(e);return;}
    if(!fingers.has(id))return;
    if(pinch){
      fingers.delete(id);release(id);consume(e);
      if(!fingers.size)pinch=null;
      else pinch=fingers.size===2?beginPinch():{};
      return;
    }
    const delayed=!!pending&&e.type==='pointerup';
    if(delayed)passDown();else clearPending();
    // Un toque corto reproduce el agarre durante pointerup, cuando el navegador
    // ya no acepta una captura nueva. Completa ese gesto en la mano que lo inició.
    const owner=delayed&&heldDie?.id===id?handBar:passed&&captureOwner(id,passed.target);
    passed=null;fingers.delete(id);
    if(delayed&&owner&&e.target!==owner){
      consume(e);owner.dispatchEvent(new PointerEvent('pointerup',e));
    }
  }
  function stop(){
    stopWheel();clearPending();pinch=null;
    if(mouse){release(mouse.id);mouse=null;canvas.style.cursor='';}
    for(const id of fingers.keys())release(id);
    fingers.clear();passed=null;
  }
  window.addEventListener('pointerdown',down,{capture:true,passive:false});
  window.addEventListener('gotpointercapture',e=>captures.set(e.pointerId,e.target),true);
  window.addEventListener('lostpointercapture',e=>{if(captures.get(e.pointerId)===e.target)captures.delete(e.pointerId);},true);
  window.addEventListener('click',e=>{if(cameraClicks.delete(e.pointerId))consume(e);},true);
  window.addEventListener('pointermove',move,{capture:true,passive:false});
  for(const name of ['pointerup','pointercancel'])window.addEventListener(name,end,{capture:true,passive:false});
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  $('scene').addEventListener('wheel',e=>{
    if(!frame||!allowed()||!physicalTarget(e.target)||!e.deltaY)return;
    consume(e);
    if(fingers.size||e.buttons||heldDie?.id!=null||peanasDirigidas.ocupada)return;
    const unit=e.deltaMode===1?16:e.deltaMode===2?frame.h:1;
    wheelSteps.push({x:e.clientX,y:e.clientY,factor:Math.exp(-clamp(e.deltaY*unit,-320,320)*.0028)});
  },{passive:false});
  function button(action){
    if(!frame)return;
    if(action==='encajar'){reset();return;}
    flushWheel();change(scale*Math.pow(1.5,action==='mas'?1:-1),center(frame));
  }
  bar.addEventListener('click',e=>{
    const b=e.target.closest('[data-vista]');if(!b)return;
    button(b.dataset.vista);
    if(b===fit){bar.open=false;bar.querySelector('summary').focus({preventScroll:true});}
  });
  window.addEventListener('pointerdown',e=>{if(bar.open&&!bar.contains(e.target))bar.open=false;},true);
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&bar.open){
      bar.open=false;bar.querySelector('summary').focus({preventScroll:true});e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  function key(e){
    if(!allowed()||e.ctrlKey||e.metaKey||e.altKey)return false;
    const action={'+':'mas','=':'mas','-':'menos','0':'encajar'}[e.key];
    if(action){button(action);e.preventDefault();return true;}
    if(!e.shiftKey||!e.key.startsWith('Arrow'))return false;
    flushWheel();
    const c=center(frame),dx=({'ArrowLeft':1,'ArrowRight':-1}[e.key]||0)*frame.w*.24,dy=({'ArrowUp':1,'ArrowDown':-1}[e.key]||0)*frame.h*.24;
    change(scale,c,{x:c.x+dx,y:c.y+dy});e.preventDefault();return true;
  }
  material.addEventListener('keydown',e=>{
    if(!e.target.closest('input,textarea,select,[contenteditable=true]')&&key(e))e.stopPropagation();
  },true);
  bar.addEventListener('keydown',e=>{if(key(e))e.stopPropagation();});
  function carryAtEdge(dt){
    if(!frame||pinch)return;
    const pointer=heldDie?.moved&&!heldDie.release?heldDie.latest:benchGrip?.carriedSlab&&!benchGrip.release?benchGrip.last:null;
    if(!pointer)return;
    const p=rawBoardPoint(pointer.x,pointer.y),edge=30;
    const axis=(v,size)=>v<edge?clamp((edge-v)/edge,0,1):v>size-edge?-clamp((v-size+edge)/edge,0,1):0;
    const x=axis(p.x,frame.w),y=axis(p.y,frame.h);
    if(x||y){const c=center(frame),speed=330*dt;change(scale,c,{x:c.x+x*speed,y:c.y+y*speed});}
  }
  return {table:inverse,screen:forward,projectContext,resized:()=>{stopWheel();layout();},reset,stop,key,carryAtEdge,flushWheel,wheelActive,get offset(){return offset;},get scale(){return scale;},get cancelling(){return cancelling;},
    resumen:()=>({aumento:scale,maximo:maximum,centro:focus||(frame&&ground(frame.w/2,frame.h/2)),marco:frame})};
})();
