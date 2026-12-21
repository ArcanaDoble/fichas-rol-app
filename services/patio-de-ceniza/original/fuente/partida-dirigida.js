const direccion=(()=>{
  const master=masterPrototype;
  let table=null,revision=0,credentials=null,selection='bran',invitation='',links={},armed=null,toolStroke=null,preview=null;
  let polling=false,writing=0,chain=Promise.resolve(),noticeTimer=0,offline=false,denied=false;
  let peer=null,peerTarget=null,lastPeer=0,gestureBusy=false,sentGesture=false,telemetryTimer=0;
  let ruler=null,ping=null,lastPing='',pinSince=0;
  let knocks=[],knockId=Math.floor(Date.now()*1000),heardCount=0;
  const heard=new Set();
  const gestures=new Map();
  function anotarContacto(kind,energy,body,other,substrate){
    if(energy<.10||!flight?.dice.some(d=>d.body===body||d.body===other))return;
    knocks.push({id:++knockId,kind,substrate,energy:Math.min(3,energy),x:body.position.x,y:body.position.y,at:performance.now()});
    if(knocks.length>12)knocks.shift();
  }
  const geometry=()=>canvas.getBoundingClientRect();
  const endpoint=()=>'/api/salas/'+encodeURIComponent(credentials.id);
  function aviso(msg){
    const status=$('sala-aviso');status.textContent=msg;status.hidden=false;clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>{status.hidden=true;},4100);announce(msg);
  }
  function rotulos(){
    if(!table)return;
    const a=table.actors.find(a=>a.id===table.active),name=table.scene.name;
    document.querySelector('.brand b').textContent=name;
    if($('player-round'))$('player-round').textContent=table.round?'Ronda '+table.round+(a?' · '+a.name:''):'';
    document.title=name+' · '+(master?'Máster':table.actors.find(t=>t.id===table.seat)?.name||'Jugador');
    if(armed)hint(armed.label||'Marca una losa','');
    else if(!master&&table.seat!=='bran'){hint(a?'Turno de '+a.name:name,'');}
    else if(table.attack){const from=table.actors.find(a=>a.id===table.attack.from),to=table.actors.find(a=>a.id===table.attack.to);hint((from?.name||'')+' ataca a '+(to?.name||''),'');}
    else if(typeof piezasDirigidas.indicarMesa==='function')piezasDirigidas.indicarMesa();else hint('','');
  }
  function cover(msg){
    document.body.dataset.sala='espera';$('sala-conexion').textContent=msg;$('sala-conexion').hidden=false;
    $('scene').inert=true;
  }
  async function request(url,method='GET',body){
    const headers={};if(credentials?.key)headers.Authorization='Bearer '+credentials.key;
    if(credentials&&url.split('?')[0]===endpoint())url+=(url.includes('?')?'&':'?')+'lamina=ref';
    const args={method,headers,cache:'no-store'};
    if(body!==undefined){headers['Content-Type']='application/json';args.body=JSON.stringify(body);}
    const r=await fetch(url,args);if(r.status===204)return null;
    const data=await r.json();if(!r.ok){const err=new Error(data.error||'No se pudo comunicar con la mesa.');err.status=r.status;throw err;}return data;
  }
  async function leerMapa(ref,signal){
    if(ref.startsWith('data:image/'))return readImage(ref);
    const r=await fetch(endpoint()+'/mapa?v='+encodeURIComponent(ref),{
      headers:{Authorization:'Bearer '+credentials.key},cache:'no-store',signal
    });
    if(!r.ok)throw Error('No se pudo leer el mapa.');
    const url=URL.createObjectURL(await r.blob());
    try{return await readImage(url);}finally{URL.revokeObjectURL(url);}
  }
  function receive(data){
    if(!data)return;
    if(data.role!==(master?'master':'player'))throw new Error(master?'Este es un enlace de jugador. Ábrelo en el puesto de jugador.':'Este enlace corresponde al puesto de máster.');
    if(data.rev<revision)return;
    if(data.invitation){
      const url=new URL('/Jugador.html',location.href);if(['127.0.0.1','localhost','[::1]'].includes(url.hostname)&&data.lan)url.hostname=data.lan;
      url.hash=new URLSearchParams({s:credentials.id,k:data.invitation}).toString();invitation=url.href;
      links={bran:invitation};
      for(const [id,key] of Object.entries(data.invitations||{})){url.hash=new URLSearchParams({s:credentials.id,k:key});links[id]=url.href;}
    }
    const prev=table;table={seat:'bran',system:'roguelite',...data.table};revision=data.rev;
    bancoDados.nuevaMesa(table.scene.instance);
    if(prev&&prev.scene.instance!==table.scene.instance){camaraMapa.stop();camaraMapa.reset();cancelar();clearGrab();clearFractures();remote([]);ruler=ping=null;knocks=[];heard.clear();}
    const open=master||table.scene.published;
    if(!open){cover('El máster está preparando la mesa.');cancelar();movimientoReserva.reset();remote([]);}
    else{$('scene').inert=false;$('sala-conexion').hidden=true;document.body.dataset.sala='juego';}
    if(!table.actors.some(a=>a.id===selection))selection=table.actors[0]?.id||null;
    if([...gestures.values()].some(g=>!gestoEnCurso(g.target)))remote([...gestures.values()].map(g=>g.target));
    const sheet=table.system==='roguelite'&&(master||table.seat==='bran')?'bran':'libre';
    const mapped=table.scene.backgroundFit?'ilustrado':'piedra';
    const changed=columns!==table.cols||rows!==table.rows||document.body.dataset.mostrador!==sheet||document.body.dataset.cartografia!==mapped;
    document.body.dataset.cartografia=mapped;
    document.body.dataset.sistema=table.system;document.body.dataset.mostrador=sheet;weaponMat.inert=sheet==='libre';
    if(!prev||prev.scene.instance!==table.scene.instance)selection=master?'bran':table.seat;
    columns=table.cols;rows=table.rows;if(changed)resize();
    peanasDirigidas.actualizar(prev?.scene.instance===table.scene.instance?prev:null,table);
    piezasDirigidas.actualizar(prev,table);masterKit.update(table);
    if(table.roguelite||!open)folioMesa.actualizar(table,links);else $('folio-mesa').hidden=true;
    marcasMesa.actualizar(table);cartografiaDirigida.actualizar(table,master,leerMapa);rotulos();visualDirty=true;
    if(master)reglaTablero.actualizar(table.scene);
    if(prev&&!prev.scene.published&&open){clearTimeout(telemetryTimer);telemetryTimer=setTimeout(telemetry,85);}
  }
  function failure(err){
    if(err.status===403){denied=true;cancelar();peer=peerTarget=null;cover(err.message);table=null;return;}
    if(!offline){offline=true;aviso('Se ha perdido la conexión con la mesa. Reconectando…');}
  }
  async function poll(){
    if(!credentials||polling||writing||denied)return;polling=true;
    try{const data=await request(endpoint()+'?despues='+revision);if(data)receive(data);offline=false;}
    catch(e){failure(e);}finally{polling=false;}
  }
  function mandar(op,fields={},event=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)){
    if(!credentials||!table||denied)return Promise.resolve(false);
    const instance=table.scene.instance;
    const task=async()=>{
      writing++;
      try{
        if(table?.scene.instance!==instance)throw Error('La mesa ha cambiado de escenario.');
        const cmd={...fields,op,event,rev:revision};
        if(master)cmd.fichaManual=true;
        let data;
        try{data=await request(endpoint(),'POST',cmd);}catch(err){
          if(err.status&&err.status!==409)throw err;
          if(err.status===409){receive(await request(endpoint()));if(table.scene.instance!==instance)throw Error('La mesa ha cambiado de escenario.');cmd.rev=revision;}
          data=await request(endpoint(),'POST',cmd);
        }
        if(op==='spawn'&&data.chosen)selection=data.chosen;
        receive(data);offline=false;return true;
      }catch(err){if(err.status===403)failure(err);else aviso(err.message);try{receive(await request(endpoint()));}catch(_){}return false;}
      finally{writing--;}
    };
    chain=chain.then(task,task);return chain;
  }
  function select(id){if(!table?.actors.some(a=>a.id===id))return;selection=id;peanasDirigidas.referencia();visualDirty=true;}
  function scenePoint(x,y){
    if(typeof x==='object'){y=x.y??x.clientY;x=x.x??x.clientX;}
    const p=tablePoint({x,y}),w=ground(p.x,p.y);
    return valid(w)?cell(w):null;
  }
  function edgeAt(e){
    const w=hitGround(e),c=cell(w),dx=w.x-c.x,dy=w.y-c.y;
    return Math.abs(dx)>Math.abs(dy)?{x:c.x+(dx>0?1:0),y:c.y,axis:'v'}:{x:c.x,y:c.y+(dy>0?1:0),axis:'h'};
  }
  function previewPlacement(intent,x,y){const c=intent?scenePoint(x,y):null;preview=c?{...c,intent}:null;visualDirty=true;return c;}
  function arm(intent){armed=intent;marcasMesa.setArm(intent);preview=null;toolStroke=null;ruler=null;carrilCriatura.close();canvas.style.cursor=intent?'crosshair':'';rotulos();visualDirty=true;}
  function lineCells(a,b,set){
    const steps=Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y),1);
    for(let i=0;i<=steps;i++){const x=Math.round(mix(a.x,b.x,i/steps)),y=Math.round(mix(a.y,b.y,i/steps));set.set(x+','+y,[x,y]);}
  }
  function finishTool(e){
    const intent=armed,c=scenePoint(e.clientX,e.clientY),h=toolStroke;toolStroke=null;if(!intent)return;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(!c&&!h?.cells.size)return;
    const f={...intent.fields},op=intent.op;
    if(op==='playtest-mark'){arm(null);marcasMesa.complete(intent,h,c);return;}
    if(op==='folio'){arm(null);if(c)intent.callback({...c,actor:peanasDirigidas.actorEn(hitGround(e))});return;}
    if(op==='oro'){if(c)piezasDirigidas.soltarOro(c);arm(null);return;}
    if(op==='measure'){
      if(h&&c){ruler={a:h.first,b:c};if(h.first.x===c.x&&h.first.y===c.y){ruler={a:h.origin||h.first,b:c};if(!h.origin)return;}
        const result=ruler;arm(null);ruler=result;pinSince=performance.now();visualDirty=true;}
      return;
    }
    if(op==='ping'){
      arm(null);if(!c)return;ping=c;pinSince=performance.now();
      request(endpoint()+'/gestos','POST',{kind:'ping',...c}).then(v=>{if(v.visible===false)aviso('Bran todavía no ve esa losa.');}).catch(err=>aviso(err.message));visualDirty=true;return;
    }
    if(op==='fog'){if(h?.cells.size)f.cells=[...h.cells.values()];else f.cells=[[c.x,c.y]];}
    else if(op==='edge')Object.assign(f,edgeAt(e));
    else if(op==='attack'||op==='target'){
      const a=peanasDirigidas.actorEn(hitGround(e));if(!a){aviso('Elige la peana que recibe el golpe.');return;}
      piezasDirigidas.tirar({...f,op:'attack',target:a.id});arm(null);return;
    }else Object.assign(f,c);
    mandar(op,f);
    if(!['fog','edge','prop'].includes(op))arm(null);
  }
  function puedeMover(a){return master||!!(table?.scene.published&&a.id===table.seat&&a.controlledBy?.includes('player'));}
  function inspeccionar(id){
    select(id);const a=table?.actors.find(x=>x.id===id);if(!a)return;
    if(table.attack?.to===id&&(master||puedeMover(a))){
      const fase=mesaRoguelite.estadoGolpe(table);
      if(fase==='defensa')mandar('resolve',{actor:id,anchor:table.attack.rolls[0]});
      else if(fase==='excedente')aviso('Lleva la pieza de excedente al atacante o a una losa.');
      else aviso(fase==='reparto'?'Reparte los dados del Barrido entre los rivales.':'Termina de lanzar los dados del golpe.');
      return;
    }
    if(!master&&table.seat===id&&id!=='bran'){folioMesa.abrir();return;}
    if(master){if(a.kind==='enemy'){carrilCriatura.toggle(a);return;}masterKit.inspect(id);return;}
    if(id==='bran'){toggleMatDrawer(!drawerAim);return;}
    aviso(a.name);
  }
  function bajar(e){
    if(!table||(!master&&!table.scene.published))return;
    canvas.dataset.input='pointer';
    if(armed){
      const p=scenePoint(e.clientX,e.clientY);if(!p)return;
      audioStart();toolStroke={id:e.pointerId,cells:new Map(),first:p,last:p,origin:ruler?.a};lineCells(p,p,toolStroke.cells);
      if(armed.op==='measure')ruler={a:toolStroke.origin||p,b:p};
      previewPlacement(armed,e.clientX,e.clientY);canvas.setPointerCapture(e.pointerId);e.preventDefault();return;
    }
    if(marcasMesa.begin(e,hitGround(e))){cartografiaDirigida.clearSelection();carrilCriatura.close();e.preventDefault();return;}
    if(carrilCriatura.down(e)){e.preventDefault();return;}
    const pt=point(e);
    if((heldDie||benchInterceptsBoard()||canPickTableObject(pt))&&boardAction(e)){e.preventDefault();return;}
    const a=peanasDirigidas.actorEn(hitGround(e));if(a){marcasMesa.clear();cartografiaDirigida.clearSelection();if(a.id!==selection)carrilCriatura.close();select(a.id);peanasDirigidas.start(a,e);e.preventDefault();}
    else {carrilCriatura.close();const w=hitGround(e);const piece=cartografiaDirigida.hitPiece(w);if(piece){cartografiaDirigida.beginPiece(piece,e);e.preventDefault();}else cartografiaDirigida.clearSelection();}
  }
  function mover(e){
    if(armed){const c=previewPlacement(armed,e.clientX,e.clientY);if(toolStroke&&c){lineCells(toolStroke.last,c,toolStroke.cells);toolStroke.last=c;}if(armed.op==='measure'&&ruler&&c)ruler.b=c;return;}
    if(marcasMesa.move(e,hitGround(e)))return;
    if(carrilCriatura.move(e))return;
    if(cartografiaDirigida.dragPiece(e)||peanasDirigidas.mover(e))return;
    if(!table||!e.isPrimary)return;
    const a=peanasDirigidas.actorEn(hitGround(e));
    const estuche=bancoDados.at(point(e));
    canvas.style.cursor=a||cartografiaDirigida.hitPiece(hitGround(e))||estuche||canPickTableObject(point(e))?'grab':'default';
    canvas.title=a?a.name+(a.hidden?' · En secreto':''):'';
  }
  function soltar(e){if(marcasMesa.up(e))return;if(armed&&toolStroke?.id===e.pointerId){finishTool(e);return;}if(carrilCriatura.up(e)||cartografiaDirigida.dropPiece(e))return;peanasDirigidas.soltar(e);}
  function cancelar(){
    marcasMesa.cancel();peanasDirigidas.cancelar();cartografiaDirigida.cancelPiece();
    if(camaraMapa.cancelling){toolStroke=null;preview=null;ruler=null;carrilCriatura.cancelHold();visualDirty=true;return;}
    arm(null);
  }
  function tecla(e){
    if(!table)return;
    if(camaraMapa.key(e))return;
    delete canvas.dataset.input;
    if(marcasMesa.key(e))return;
    if(e.key==='Escape'){if(heldDie?.gathering)cancelHand();cancelar();return;}
    if(armed&&e.key==='Enter'&&preview){const p=camaraMapa.screen(project(preview.x,preview.y)),r=geometry();finishTool({clientX:p.x+r.left,clientY:p.y+r.top,pointerId:-1});e.preventDefault();return;}
    const allowed=table.actors.filter(a=>!a.defeated&&(master||puedeMover(a))),i=allowed.findIndex(a=>a.id===selection);
    if((e.key==='['||e.key===']')&&allowed.length){const a=allowed[(i+(e.key===']'?1:allowed.length-1)+allowed.length)%allowed.length];select(a.id);aviso(a.name);return;}
    const steps={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(armed&&steps[e.key]){const [dx,dy]=steps[e.key],p=preview||{x:0,y:0},v=oriented(dx,dy);preview={x:clamp(p.x+v.x,0,columns-1),y:clamp(p.y+v.y,0,rows-1),intent:armed};visualDirty=true;e.preventDefault();return;}
    if(e.key==='Enter'&&selection){e.preventDefault();if(master)masterKit.inspect(selection);else inspeccionar(selection);return;}
    if(steps[e.key]&&allowed[i]){const [dx,dy]=steps[e.key],v=oriented(dx,dy),a=allowed[i];e.preventDefault();mandar('move',{actor:a.id,x:a.x+v.x,y:a.y+v.y,duel:true});}
  }
  function remoteSounds(m){
    if(m.kind==='dice')for(const sound of m.sounds||[]){
      const id=(m.sender||m.actor)+'/'+sound.id;
      if(heard.has(id))continue;heard.add(id);heardCount++;
      if(heard.size>100)heard.delete(heard.values().next().value);
      const body={dieFinish:m.poses[0].finish,dieRadius:1},pan=2*project(sound.x,sound.y).x/view.w-1;
      soundOfDie(sound.kind,sound.energy,body,sound.substrate==='dice'?body:null,pan,undefined,sound.substrate);
    }
  }
  function gestoEnCurso(m){
    if(!table?.actors.some(a=>a.id===m.actor))return false;
    if(m.cast&&table.rolls.some(r=>r.castKey===m.cast))return false;
    const id=m.kind==='dice'&&m.poses[0]?.id;
    return !id||!id.startsWith('tirada/')||!table.rolls.some(r=>id==='tirada/'+r.castKey);
  }
  function remote(motions){
    const visible=(motions||[]).filter(gestoEnCurso),keep=new Set();
    const was=gestures.size;
    for(const m of visible){
      const key=m.sender||m.actor,old=gestures.get(key);keep.add(key);remoteSounds(m);
      const same=old&&old.shown.actor===m.actor&&old.shown.kind===m.kind&&old.shown.poses.length===m.poses.length&&
        old.shown.poses.every((p,i)=>p.id===m.poses[i].id&&p.socket===m.poses[i].socket&&p.index===m.poses[i].index);
      gestures.set(key,{target:m,shown:same?old.shown:structuredCloneSafe(m)});
    }
    for(const id of gestures.keys())if(!keep.has(id))gestures.delete(id);
    peerTarget=visible[0]||null;peer=peerTarget?gestures.get(peerTarget.sender||peerTarget.actor).shown:null;
    if(was||visible.length){
      lastPeer=performance.now();peanasDirigidas.remoto([...gestures.values()].map(g=>g.shown));
      piezasDirigidas.oroRemoto?.([...gestures.values()].find(g=>g.shown.kind==='coin')?.shown||null);visualDirty=true;
    }
  }
  function structuredCloneSafe(m){return {...m,poses:m.poses.map(p=>({...p,q:p.q?.slice()}))};}
  function movimientoAhora(){clearTimeout(telemetryTimer);telemetryTimer=setTimeout(telemetry,0);}
  async function telemetry(){
    if(gestureBusy||!table||denied||document.hidden||(!master&&!table.scene.published))return;
    gestureBusy=true;let gesture=null;
    try{
      gesture=movimientoReserva.outgoing()||peanasDirigidas.movimiento()||carrilCriatura.pose()||piezasDirigidas.movimiento();
      knocks=knocks.filter(k=>performance.now()-k.at<240);
      if(gesture?.kind==='dice'&&flight&&knocks.length)gesture.sounds=knocks.slice(-6);
      const msg=gesture||(sentGesture?{kind:'release'}:null);
      const stage=table.scene.instance;
      const data=await request(endpoint()+'/gestos',msg?'POST':'GET',msg||undefined);if(table?.scene.instance!==stage||!master&&!table.scene.published)return;
      sentGesture=!!gesture;
      if(data.felt)movimientoReserva.receive(data.felt);
      else if(data.motions?.some(m=>m.kind==='dice'&&m.actor==='bran'))movimientoReserva.endPlayback();
      remote(data.motions||(data.motion?[data.motion]:[]));
      if(data.ping&&data.ping.id!==lastPing){lastPing=data.ping.id;ping=data.ping;pinSince=performance.now();visualDirty=true;announce('El máster señala una losa.');}
    }catch(_){if(performance.now()-lastPeer>1100)remote(null);}
    finally{gestureBusy=false;clearTimeout(telemetryTimer);telemetryTimer=setTimeout(telemetry,gesture?.kind==='felt'||movimientoReserva.enCurso()?45:gesture||peer?82:180);}
  }
  function paso(dt){
    for(const g of gestures.values())for(const [i,p] of g.shown.poses.entries()){
      const goal=g.target.poses[i],t=1-Math.exp(-25*dt);
      const target=goal.chest?{...goal,...bancoDados.location(goal.chest)}:goal;
      for(const k of ['x','y','z'])p[k]=mix(p[k],target[k],t);
      if(p.q&&goal.q){const old=new C.Quaternion(...p.q),end=new C.Quaternion(...goal.q);old.slerp(end,t,old);p.q=[old.x,old.y,old.z,old.w];}
    }
    if(peer?.kind==='coin')piezasDirigidas.oroRemoto?.(peer);
    peanasDirigidas.paso(dt);carrilCriatura.step(dt);folioMesa.paso(dt);
  }
  function agregarActores(items){
    peanasDirigidas.agregar(items);
    if(table?.scene.published||master)utilesCanvas.agregarActores?.(items);
    for(const g of gestures.values())if(g.shown.kind==='dice')for(const p of g.shown.poses){
      const screen=project(p.x,p.y,p.z),s=p.size*view.tile,q=physicalDieAttitude(p.sides,new C.Quaternion(...p.q),view.portrait);
      items.push({die:p,diePose:{...p,q},sides:p.sides,radius:p.size,depth:project(p.x,p.y).y+p.z*view.tile*view.lift,topZ:p.z+p.size,draw:()=>{
        paintDieAt(ctx,p,q,screen,s);
      }});
    }
  }
  function ocultarDado(d){return bancoDados.oculto(d?.directedId)||movimientoReserva.has(d)||[...gestures.values()].some(g=>g.shown.kind==='dice'&&g.shown.poses.some(p=>(p.id&&p.id===d.directedId)||(p.socket&&p.socket===d.key)||(g.shown.actor===table?.seat&&p.index!=null&&p.index===d.index)));}
  function dibujarSuelo(){
    cartografiaDirigida.outlinePiece();
    marcasMesa.draw(ctx,cartografiaDirigida.coordinates,armed,toolStroke,preview);
    for(const dest of peanasDirigidas.destinos())paintDestination(dest,dest.size);
    if(preview&&armed?.op!=='playtest-mark')paintDestination(preview,preview.intent?.op==='spawn'?preview.intent.fields?.size:1,preview.intent?.op==='attack');
    if(toolStroke&&armed?.op==='fog')for(const [x,y] of toolStroke.cells.values()){const p=project(x,y),s=view.tile;ctx.fillStyle=armed.fields?.mode==='hide'?'#20212d88':'#e8d19d40';ctx.fillRect(p.x-s*.49,p.y-s*.49*view.q,s*.98,s*.98*view.q);}
  }
  function dibujarGesto(){
    folioMesa.dibujar();
    const elapsed=performance.now()-pinSince;
    if(ruler&&(armed?.op==='measure'||elapsed<2500)){
      const a=project(ruler.a.x,ruler.a.y),b=project(ruler.b.x,ruler.b.y),n=Math.max(Math.abs(ruler.b.x-ruler.a.x),Math.abs(ruler.b.y-ruler.a.y));
      ctx.save();ctx.lineCap='round';line(ctx,a.x,a.y,b.x,b.y,'#31271d',4);line(ctx,a.x,a.y,b.x,b.y,'#dfc88d',2);
      for(const v of [a,b]){floorDisc(ctx,v.x,v.y,4,'#3e3225');floorDisc(ctx,v.x,v.y,2.5,'#f6da96');}
      ctx.font='600 13px "Cinzel de clase",Georgia';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#29241e';ctx.fillStyle='#f5deb0';
      const label=n+(n===1?' casilla':' casillas');ctx.strokeText(label,(a.x+b.x)/2,(a.y+b.y)/2-10);ctx.fillText(label,(a.x+b.x)/2,(a.y+b.y)/2-10);ctx.restore();
    }else if(ruler)ruler=null;
    if(ping&&elapsed<1700){
      const p=project(ping.x,ping.y),t=elapsed/1700;ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,view.q);ctx.globalAlpha=Math.min(1,(1-t)*2);
      for(const k of [0,.25]){const r=view.tile*(.15+.37*((t+k)%1));ring(ctx,r,'#e2c887',2);}
      diamond(ctx,0,0,4,'#f5d993');ctx.restore();
    }else if(ping)ping=null;
  }
  const getCatalog=async(refresh=false)=>(await request(endpoint()+'/bestiario',refresh?'POST':'GET',refresh?{}:undefined)).enemies;
  async function iniciar(){
    try{
      const ref=new URLSearchParams(location.hash.slice(1));let id=ref.get('s'),key=ref.get('k');
      if(master&&location.pathname==='/patio'){
        id=document.body.dataset.previewRoom;key=document.body.dataset.previewKey;
        delete document.body.dataset.previewRoom;delete document.body.dataset.previewKey;
      }
      if(!id&&!key&&master){
        const prev=sessionStorage.getItem('patio-direccion');
        if(prev)({id,key}=JSON.parse(prev));
        else ({id,key}=await request('/api/salas','POST',{}));
        history.replaceState(null,'',location.pathname+location.search+'#'+new URLSearchParams({s:id,k:key}));
      }
      if(!id||!key)throw Error('Abre la invitación del máster para entrar en la mesa.');
      credentials={id,key};
      const data=await request(endpoint());
      if(data.role!==(master?'master':'player'))throw Error('Abre el enlace correspondiente a tu puesto.');
      document.body.dataset.puesto=data.role;
      $('reset').hidden=true;$('reset').disabled=true;$('reset').style.setProperty('display','none','important');
      masterKit.start({role:data.role,command:mandar,arm,getCatalog,notice:aviso,invite:()=>invitation,getSelected:()=>selection,select,scenePoint,
        previewPlacement,physicalRoll:(opts,gesture)=>piezasDirigidas.tirar(opts,gesture),dieSides:[4,6,8,10,12,20]});
      if(master){reglaTablero.montar(mandar,masterKit.placeBackground);cartografiaDirigida.mountEditor(mandar);marcasMesa.mount(mandar,arm,aviso);}
      folioMesa.montar({role:data.role,command:mandar,notice:aviso,arm,getSelected:()=>selection,select,scenePoint,tirar:piezasDirigidas.tirarReglamento});
      for(const [event,tipo] of [['pointerdown','down'],['pointermove','move'],['pointerup','up'],['pointercancel','cancel']]){
        window.addEventListener(event,e=>{
          if(!armed&&!marcasMesa.active()&&table&&(master||table.scene.published)&&e.target===canvas&&folioMesa.entrada(e,tipo)){
            if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();visualDirty=true;
          }
        },{capture:true});
      }
      receive(data);if(master)sessionStorage.setItem('patio-direccion',JSON.stringify(credentials));
      canvas.setAttribute('aria-label','Tablero de la sala. Separa dos dedos o gira la rueda para acercarte. Dos dedos o el botón central desplazan la vista.'+
        (master?' También puedes arrastrar la madera vacía. El estuche de dados reposa en la mesa.':'')+
        ' Arrastra una peana para moverla. Con el teclado, + y − acercan y alejan, 0 recupera el encuadre y Mayús con flechas recorre la vista. Los corchetes eligen ficha, las flechas la mueven e Intro la inspecciona.');
      canvas.addEventListener('pointercancel',cancelar);canvas.addEventListener('lostpointercapture',e=>{marcasMesa.cancel(e);if(peanasDirigidas.ocupada)peanasDirigidas.cancelar();});
      window.addEventListener('blur',cancelar);
      setInterval(()=>{if(!document.hidden)poll();},470);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden){poll();clearTimeout(telemetryTimer);telemetry();}});
      telemetryTimer=setTimeout(telemetry,100);
    }catch(err){cover(err.message||'No se pudo abrir la mesa.');}
  }
  return {iniciar,paso,arm,rotulos,mandar,movimientoAhora,aviso,bajar,mover,soltar,tecla,puedeMover,inspeccionar,agregarActores,dibujarSuelo,dibujarGesto,ocultarDado,anotarContacto,
    enMovimiento:()=>peanasDirigidas.activa||carrilCriatura.busy||piezasDirigidas.siguientePasoAutomatico()||!!peer||!!ping||!!ruler,sincronizarSoportes:(w,dt)=>peanasDirigidas.material(w,dt,table),
    actorEn:peanasDirigidas.actorEn,usaInstrumento:e=>!!armed||marcasMesa.claims(hitGround(e))||carrilCriatura.intercepts(e),get estado(){return table;},get seleccion(){return selection;},get esMaster(){return master;},
    resumen:()=>({marcas:marcasMesa.resumen(),rol:master?'master':'player',revision,camara:camaraMapa.resumen(),destinos:peanasDirigidas.destinos(),folio:folioMesa.resumen(),cuaderno:master?masterKit.resumen():null,escena:table?.scene.name,publicada:table?.scene.published,ronda:table?.round,activa:table?.active,
      actores:table?.actors.map(a=>({id:a.id,nombre:a.name,x:a.x,y:a.y,tamano:a.size,secreta:a.hidden||false})),peanas:peanasDirigidas.resumen(),golpe:peanasDirigidas.golpe(),gestoRemoto:peer?.kind||null,contactosOidos:heardCount,carril:carrilCriatura.resumen(),senal:ping,medida:ruler,herramienta:armed?.op||null,mostrandoCuaderno:masterKit.isOpen()})};
})();
