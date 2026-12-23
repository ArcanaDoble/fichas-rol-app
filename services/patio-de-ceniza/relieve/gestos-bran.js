// Las piezas visibles y los puntos táctiles nacen de los mismos encajes.
// Todas las decisiones pasan por el protocolo normal del puesto de Bran.
function crearGestosBran() {
  let table, hand=null, marked=null, hot=null, snapshot='', pending=0, confirming=false;
  const keys=new Map(), slots=new Map(), descensos=new Map();
  const state=()=>table?.roguelite;
  const turn=()=>state()?.phase==='turnos' && table?.active==='bran' && !table.attack;
  const target=()=>table?.pool.find(d=>d.use==='aim')?.target;
  const charge=()=>state()?.furyBoard?.filter(v=>v&&v!=='spent').length??(state()?.prime?.amount||pending);
  const note=text=>direccion.aviso(text);
  const mark=x=>{marked=x;invalidateClassFace();};
  function recibir(a,prev){
    table=a;
    if(!prev||prev.scene.instance!==a.scene.instance||prev.active!==a.active||prev.round!==a.round){
      hand=null;pending=0;marked=null;hot=null;
      descensos.clear();
    }
    for(const d of descensos.values())if(d.wait&&(d.talento?
      state()?.talents?.[d.i]?.spent:state()?.furyBoard?.[d.i]===d.target)){
      d.wait=false; d.t=performance.now();
    }
    if(prev&&prev.roguelite?.potionRev!==state()?.potionRev){
      if(marked?.startsWith('potion')||marked==='cura0')mark(null);
      if(hand?.o.id==='potion'||hand?.o.id==='cura')hand=null;
    }
    if(!turn()||a.attack||!state()?.fury) pending=0;
    if(pending&&target()&&!confirming){
      const amount=pending;
      pending=0;
      void preparar(amount);
    }
    if(marked&&!slots.get(marked))mark(null);
  }
  async function preparar(amount){
    if(!turn()||confirming)return;
    const enemy=target();
    if(amount&&!enemy){
      pending=amount;invalidateClassFace();
      note('Marca al rival con un dado');
      return;
    }
    pending=0;confirming=true;
    try{
      if(await direccion.mandar('rog.prime',{actor:'bran',target:enemy,amount}))
        woodSound('seat',.31,0,.62);
    }finally{confirming=false;invalidateClassFace();}
  }
  async function llevar(o,punto,p){
    if(!p){
      note(o.enemy?'Devuélvelo a la ficha':'Furia al rival');
      return;
    }
    const mesa=tablePoint(p);
    const d={i:o.i,p:mesa,diametro:o.d,t:performance.now(),wait:false};
    descensos.set(o.key,d);
    if(!turn()||state()?.strike){note('Furia en tu turno');return;}
    let rival=punto.actor?.kind==='enemy'?punto.actor.id:null;
    const vuelve=(o.enemy||o.suelta)&&(punto.actor?.id==='bran'||rectHits(weaponMat,p,12));
    if(!rival&&!vuelve){
      const junto=Array.from(slots.values()).find(v=>v.enemy&&distance(v,mesa)<v.d*.79);
      if(junto)rival=junto.enemy;
    }
    const suelo=ground(mesa.x,mesa.y);
    const losa=table.cantera&&!vuelve&&!rival&&valid(suelo)&&!punto.actor&&!overClassSheet(p)?
      dueloFisico.losaLibre(suelo,o.i):null;
    if(!vuelve&&!rival&&!losa){
      note(o.enemy?'Devuélvelo a la ficha':'Furia al rival');
      return;
    }
    if(!losa&&!vuelve&&rival===o.enemy)return;
    d.target=rival;
    d.wait=true;
    try {
      if(await direccion.mandar('rog.placeFury',{actor:'bran',slot:o.i,round:table.round,from:o.enemy||null,target:rival,...(losa?{losa}:{})})){
        woodSound('seat',.34,0,.68);
      }
    } finally {
      if(d.wait){d.t=performance.now();d.wait=false;}
      visualDirty=true;
    }
  }
  function armar(o,punto,p){
    if(state()?.furyBoard){void llevar(o,punto,p);return;}
    if(!turn()||!o.present){note('Furia en tu turno');return;}
    if(punto&&punto.actor?.kind!=='enemy'){
      note('Furia al rival');return;
    }
    if(target()&&punto?.actor?.kind==='enemy'&&punto.actor.id!==target()){
      note('Al rival marcado');return;
    }
    const n=charge()===o.i+1?0:o.i+1;
    void preparar(n);
  }
  function faltaParaFuerza(o,punto){
    if(o.caption!=='Fuerza')return '';
    if(!handWeapons().includes('greatsword'))return 'Empuña el mandoble';
    const rival=punto?.actor?.id;
    if(!target())return 'Marca al rival primero';
    if(punto&&!table.pool.some(d=>d.use==='aim'&&d.target===rival))return 'Al rival marcado';
    return '';
  }
  function talent(o,punto){
    if(state()?.phase==='mesa'&&!state().encounter){
      const lista=state().talentPool||[];
      const next=lista[(lista.indexOf(o.caption)+1)%lista.length];
      if(next)direccion.mandar('rog.prepareTalent',{actor:'bran',slot:o.i,talent:next});
      return;
    }
    if(!turn()||o.used){note(o.used?'Talento gastado':'Espera tu turno');return;}
    const falta=faltaParaFuerza(o,punto);
    if(falta){note(falta);return;}
    if(punto)return mesaRoguelite.usar('talento',o.i,punto);
    else mesaRoguelite.elegirBlanco('talento',o.i);
  }
  function beber(){
    if(cambioDeBran.ocupado())return;
    if(!turn()){note('Bebe en tu turno');return;}
    const bloqueo=cambioDeBran.impedimento(table);
    if(bloqueo){note(bloqueo);return;}
    if(!tallaBran.informe().accion.length){note('Falta un dado de acción');return;}
    mesaRoguelite.gastarDesdeFicha('heal');
  }
  function objeto(o,punto,e){
    if(!o.present)return;
    if(table.attack){
      if(e)regresar(o,e);
      note(o.id==='potion'?'Bebe en tu turno':'Termina el golpe');return;
    }
    if(table.cantera&&o.id==='potion'&&o.peana&&state().potion?.used&&!o.guarda&&(!e||descarteDeBran.contiene(e))){
      const resultado=descarteDeBran.guardar();
      if(e)regresar(o,e,resultado);
      return;
    }
    if(!punto){
      if(o.id==='potion'&&o.peana){
        if(!state().potion.paid)beber();
        else note(state().potion.used?'Devuélvela al cinturón':'Lanza el d4 al mapa');
      }else {
        mark(o.key);
        note(o.id==='potion'&&turn()?'Poción a Bran':'Elige una loseta');
      }
      return;
    }
    if(o.id==='potion'&&o.peana){
      redomaDeBran.recoger(o,e,regresar);return;
    }
    if(o.id==='potion'&&punto.actor?.id==='bran'&&state()?.phase==='turnos'){
      if(!turn()){regresar(o,e);note('Bebe en tu turno');return;}
      redomaDeBran.poner(o,e,regresar);return;
    }
    if(o.id==='potion'&&state()?.potion?.paid){
      regresar(o,e);note('Poción a Bran');return;
    }
    if(!(Number.isInteger(punto.x)&&Number.isInteger(punto.y)||tallaBran.destino(e,o.id)||slotAt(e))||!gearMovable()){
      regresar(o,e);note('Vuelve al cinturón');return;
    }
    const board=tablePoint(e);
    if(!dropCard(o.id,e,{point:board,vx:0,vy:0})){regresar(o,e);note('Vuelve al cinturón');}
  }
  function usar(o,e,mano){
    if(!o||!tallaBran.activa||descensos.get(o.key)?.wait)return;
    const point=e?mesaRoguelite.sobreMesa(e):null;
    const p=e?{x:e.clientX,y:e.clientY}:null;
    if(table?.cantera&&canteraBran.usar(o,point,p,slots,regresar))return;
    if(o.id==='cambio')piezasDirigidas.cambiarConjunto();
    else if(o.id==='exponer')mesaRoguelite.desdeFicha('expose');
    else if(o.id==='inicio')mesaRoguelite.desdeFicha('open');
    else if(o.id==='furia')armar(o,point,p);
    else if(o.id==='cura'){
      if(!p){mark(o.key);note('Lanza el d4 al mapa');}
      else redomaDeBran.soltar(o,p,mano,regresar);
    }
    else if(o.id==='talento'){
      const resultado=talent(o,point);
      if(p)regresar(o,p,resultado);
    }
    else if(o.id==='mirar')tallaBran.enfoque();
    else objeto(o,point,p);
  }
  // Mantener la pieza en el punto de suelta hasta que responda la sala.
  // La confirmación de gasto y el regreso comparten el mismo instante.
  function regresar(o,p,resultado){
    if(reduced.matches&&!resultado)return;
    const d={i:o.i,p:tablePoint(p),diametro:o.d,t:performance.now(),wait:!!resultado,talento:o.id==='talento'};
    descensos.set(o.key,d);
    if(resultado)Promise.resolve(resultado).finally(()=>{
      if(d.wait){d.t=performance.now();d.wait=false;}
      visualDirty=true;
    });
  }
  function inside(e){
    const button=e.target.closest?.('[data-gesto-bran]');
    if(button)return slots.get(button.dataset.gestoBran);
    if(camaraLibre.activa||!(weaponMat.contains(e.target)||e.target===canvas))return;
    const p=tablePoint({x:e.clientX,y:e.clientY});
    let found,dist=Infinity;
    for(const slot of slots.values()){
      const a=slot.rect;
      const touch=e.pointerType==='touch'&&(slot.mobile||slot.id==='cambio');
      const pad=(touch?19:0)/camaraMapa.scale;
      if(Math.abs(p.x-slot.x)>Math.max(a.w/2,pad)||Math.abs(p.y-slot.y)>Math.max(a.h/2,pad))continue;
      const d=Math.hypot(p.x-slot.x,p.y-slot.y);
      if(d<dist){found=slot;dist=d;}
    }
    return found;
  }
  function stop(e){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}
  function start(e){
    if(hand||!table||!tallaBran.activa||!e.isPrimary||e.button!==0||heldDie||benchGrip||drawerGrip)return;
    const o=inside(e);
    if(marked){
      const was=marked;mark(null);
      if(was===o?.key){stop(e);return;}
      if(!o&&e.target===canvas){stop(e);usar(slots.get(was),e);return;}
    }
    if(!o||o.disabled||!keys.get(o.key)?.isConnected)return;
    if(o.id==='potion'&&tallaBran.curacion.recogiendo){stop(e);return;}
    if((o.id==='potion'||o.id==='cura')&&(redomaDeBran.ocupado()||flight)){stop(e);return;}
    if(o.id==='talento'&&o.used&&state()?.phase!=='mesa'){stop(e);note('Talento gastado');return;}
    if(descensos.get(o.key)?.wait||o.id==='potion'&&cambioDeBran.ocupado()){stop(e);return;}
    descensos.delete(o.key);
    hand={o,origin:{x:e.clientX,y:e.clientY},last:{x:e.clientX,y:e.clientY},id:e.pointerId,
      dragged:false,samples:[{x:e.clientX,y:e.clientY,t:performance.now()}]};
    if(e.isTrusted) {
      const node=keys.get(o.key);
      try{node.setPointerCapture(e.pointerId);}catch{}
    }
    stop(e);visualDirty=true;
  }
  function over(e){
    if(hand&&e.pointerId===hand.id){
      const h=hand;
      h.last={x:e.clientX,y:e.clientY};
      if(h.o.id==='cura')recordDiePoint(h.samples,h.last,performance.now());
      if(!h.dragged&&distance(h.last,h.origin)>6){
        h.dragged=true;
        if(h.o.mobile)woodSound('lift',.22,0,.7);
      }
      stop(e);visualDirty=true;return;
    }
    if(!table||!tallaBran.activa||e.pointerType==='touch'||e.buttons)return;
    const key=inside(e)?.key||null;
    if(hot!==key){hot=key;visualDirty=true;}
  }
  // El puntero está capturado por la pieza durante todo el gesto. Comparar
  // la posición de la suelta con su encaje real, no con event.target.
  function enOrigen(o,client){
    const p=tablePoint(client);
    return Math.abs(p.x-o.x)<=o.rect.w*.5&&Math.abs(p.y-o.y)<=o.rect.h*.5;
  }
  function devolverRojo(h){
    if(h?.dragged&&(h.o.id==='furia'||h.o.id==='aporte'))regresar(h.o,h.last);
  }
  function finish(e,cancel){
    if(!hand||hand.id!==e.pointerId)return;
    const h=hand;hand=null;stop(e);visualDirty=true;
    const node=keys.get(h.o.key);
    if(node?.hasPointerCapture(e.pointerId))node.releasePointerCapture(e.pointerId);
    if(cancel){
      if(h.dragged&&(h.o.id==='talento'||h.o.cinto||h.o.peana))regresar(h.o,h.last);
      else devolverRojo(h);
      return;
    }
    if(h.dragged&&!h.o.mobile||!slots.has(h.o.key))return;
    const actual=slots.get(h.o.key);
    if(actual.disabled||actual.enemy!==h.o.enemy)return;
    if(h.dragged&&enOrigen(actual,{x:e.clientX,y:e.clientY})){devolverRojo(h);return;}
    usar(actual,h.dragged?e:null,h);
  }
  function reset(){
    devolverRojo(hand);
    hand=null;hot=null;marked=null;pending=0;visualDirty=true;
  }
  function bind(){
    window.addEventListener('pointerdown',start,true);
    window.addEventListener('pointermove',over,true);
    window.addEventListener('pointerup',e=>finish(e,false),true);
    window.addEventListener('pointercancel',e=>finish(e,true),true);
    window.addEventListener('lostpointercapture',e=>{if(hand?.id===e.pointerId)reset();},true);
    window.addEventListener('blur',reset);
    window.addEventListener('keydown',e=>{if(e.key==='Escape')reset();});
  }
  function sync(props,b,u){
    slots.clear();
    for(const el of props){
      const key=el.id+(el.i??'');
      el.key=key;
      slots.set(key,el);
      let btn=keys.get(key);
      if(!btn){
        btn=document.createElement('button');btn.type='button';
        btn.className='bran-accion';btn.dataset.gestoBran=key;
        btn.addEventListener('click',e=>{stop(e);if(!e.detail){mark(null);usar(slots.get(key));}});
        btn.addEventListener('focus',()=>{hot=key;visualDirty=true;});
        btn.addEventListener('blur',()=>{if(hot===key)hot=null;visualDirty=true;});
        weaponMat.append(btn);keys.set(key,btn);
      }
      const r=el.rect;
      const values=[(r.x-b.x)/u,(r.y-b.y)/u,r.w/u,r.h/u].map(v=>Math.round(v*20)/20+'px');
      const sign=values.join(' ')+el.title+'/'+!!el.disabled;
      if(btn.hidden)btn.hidden=false;
      if(btn.dataset.huella!==sign){
        btn.dataset.huella=sign;
        [btn.style.left,btn.style.top,btn.style.width,btn.style.height]=values;
        btn.title=el.title;
        btn.setAttribute('aria-label',el.title);
        btn.disabled=!!el.disabled;
      }
    }
    for(const [key,btn] of keys)if(!slots.has(key)&&!btn.hidden)btn.hidden=true;
  }
  function montar({b,unit:u,hit,z,t},piezas){
    if(!snapshot){bind();snapshot='ok';}
    const props=[];
    function add(id,rect,title){
      props.push({id,title,rect,x:rect.x+rect.w/2,y:rect.y+rect.h/2});
    }
    const joint=frameRect($('coupling'));
    add('cambio',innerRect(joint,-1.7*u),'Cambiar de conjunto');
    const aviso=frameRect($('mat-action-cradle').firstElementChild);
    if(table?.attack?.to==='bran'){
      const golpe=table.attack;
      const s=areaRiesgoBran(u);
      if(!state()?.furyBoard&&s.w>5*u&&!golpe.guard&&!vozExpuesta())add('exponer',s,'Exponerse · añade un d6 al golpe y gana Furia');
    }else if(direccion.esMaster&&state()?.phase==='mesa')add('inicio',aviso,'Abrir el encuentro');
    for(const o of piezas){
      o.key=o.id+o.i;
      const size=o.peana?o.d:o.id==='furia'?o.d*1.22:o.d*1.125;
      o.rect={x:o.x-size/2,y:o.y-size/2,w:size,h:size};
      o.title=o.caption+(o.used?(o.id==='talento'?' · gastado':' · preparada'):'');
      if(o.id==='talento'&&!o.used)o.title+=' · '+(state()?.phase==='mesa'?'cambiar talento':mesaRoguelite.ayuda(o.caption));
      o.mobile=true;
      if(o.present)props.push(o);
    }
    sync(props,b,u);
    for(const o of props){
      if(o.disabled)continue;
      const alto=o.alto??(o.enemy?.15+o.d/view.tile*.42:z+.046);
      const registrar=()=>hit({type:'insignia',key:o.key,r:volumen.rect(o.rect,alto),target:keys.get(o.key)});
      if(o.terreno)t.enLosas(registrar);
      else registrar();
    }
  }
  function vozExpuesta(){return !!state()?.exposed;}
  function resumen(){
    return {objetos:[...slots.values()].filter(o=>o.mobile).map(o=>o.caption),
      armado:charge(),mano:hand?.o.key||null,seleccion:marked,
      ...(table?.ensayoBotin?{recogiendo:tallaBran.curacion.recogiendo}:{})};
  }
  function pista(){
    const o=hand?.o;
    if(!o)return '';
    if(o.id==='aporte')return table?.cantera?.fase==='fusion'?'Llévalo a un dado de Furia':'Préstalo al atacante';
    if(o.id==='furia'&&table?.cantera?.fase==='fusion')return o.caras===12?'Ya es d12':'Fusiona a d'+(o.caras+4);
    if(o.id==='furia'&&turn()&&table.cantera)return o.enemy?'A la ficha, losa o rival':'Al rival o a una losa';
    if(o.id==='furia')return o.enemy?'Devuélvelo a la ficha':turn()?'Furia al rival':'Furia en tu turno';
    if(o.id==='cambio')return turn()?'Un dado a la funda':'Espera tu turno';
    if(o.id==='talento'){
      if(o.used)return 'Talento gastado';
      if(state()?.phase==='mesa')return 'Toca para cambiar';
      if(!turn())return 'Espera tu turno';
      if(o.caption==='Atletismo')return 'Huellas a Bran';
      if(o.caption==='Supervivencia')return 'A la trampa';
      return faltaParaFuerza(o)||o.caption+' al rival';
    }
    if(o.id==='cura')return 'Lanza el d4 al mapa';
    if(o.id==='potion'){
      if(o.peana&&table?.cantera&&state()?.potion?.used&&!o.guarda)return 'A Descarte o al cinturón';
      if(o.peana)return state()?.potion?.adjusted?'Conservas la Vida ajustada':'Devuélvela al cinturón';
      return turn()?'Poción a Bran':'Bebe en tu turno';
    }
    if(o.mobile)return table.attack?'Termina el golpe':'Déjalo en una loseta';
    return '';
  }
  function descenso(o,now){
    const d=descensos.get(o.key);
    if(!d)return null;
    const ms=d.talento?(o.used?440:242):196;
    const k=d.wait?0:clamp((now-d.t)/ms,0,1);
    // Con movimiento reducido se omite la caída, pero el dado sigue
    // en el destino y fuera de su hueco mientras responde la sala.
    if(!d.wait&&(k>=1||reduced.matches)){descensos.delete(o.key);return null;}
    return {...d,k:k*k*(3-2*k)};
  }
  return {montar,recibir,resumen,pista,charge,descenso,
    get moviendo(){return hand?.dragged&&hand.o.mobile?hand:null;},
    encima:o=>hot===o.key||marked===o.key,apretado:o=>hand?.o.key===o.key};
}
