const folioMesa=(()=>{
  let bridge,table,visible=false,page='sistema',invites={},newSeat=null,rollHold=null,suppress=0,seatSignature='',lastTap=null;
  const seatIds=['bran','puesto2','puesto3','puesto4'];
  const finishes={4:'rust',6:'ivory',8:'jade',10:'amber',12:'lapis',20:'obsidian'};
  const pages=()=>[mesaRoguelite,utilesCanvas,hechizosMesa,repartoMesa];
  const modules=()=>table?pages():[];
  const own=()=>table?.actors.find(a=>a.id===table.seat);
  const isMaster=()=>bridge.role==='master';
  function section(){
    if(!table)return;
    const which=page==='sistema'?table.system:page;
    for(const e of $('folio-contenido').children)e.hidden=e.dataset.hoja!==which;
    for(const b of $('folio-cuerpo').querySelectorAll('[data-pliego]')){
      if(b.dataset.pliego===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
    }
    $('folio-titulo').textContent='Roguelike';
    $('folio-escena').textContent=table.scene.name;
  }
  function abrir(which='sistema'){
    if(!table||(!isMaster()&&!table.scene.published))return;
    if(isMaster()){masterKit.open('mesa',false,which);return;}
    bridge.arm(null);mostrarHoja(which);
  }
  function mostrarHoja(which=page){
    const changed=which!==page||!visible;
    visible=true;page=which;
    $('folio-mesa').dataset.abierto='';$('folio-abrir').setAttribute('aria-expanded','true');
    $('folio-cuerpo').hidden=false;
    if(changed){$('folio-contenido').scrollTop=0;if(isMaster())$('md-mesa').scrollTop=0;}
    section();
  }
  function cerrar(){
    if(visible&&isMaster()&&masterKit.isOpen()){masterKit.close();return;}
    guardarHoja();
  }
  function guardarHoja(){
    visible=false;$('folio-cuerpo').hidden=true;delete $('folio-mesa').dataset.abierto;
    $('folio-abrir').setAttribute('aria-expanded','false');
  }
  function elegirEnMesa(callback,label='Toca una losa o una peana.'){
    cerrar();bridge.arm({op:'folio',label,callback});
  }
  function makeButton(text,fn){
    const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',fn);return b;
  }
  function seatSheet(){
    const a=own(),show=table?.scene.published||isMaster();
    const native=isMaster()||table.seat==='bran';
    const strip=$('puesto-personal');
    strip.hidden=native||!a||!show;
    if(strip.hidden)return;
    $('puesto-nombre').textContent=a.name;$('puesto-retrato').src=a.art;
    $('puesto-sistema').textContent=a.classIdentity||'Aventurero';
    $('puesto-vida').textContent='Vida '+a.hp+' / '+a.maxHp;
    const rack=$('puesto-dados');rack.replaceChildren();
    for(const [i,die] of table.pool.entries()){
      const label='d'+die.sides+(die.value?' · '+die.value:'');
      const b=makeButton(label,()=>{
        if(performance.now()<suppress)return;
        if(!die.value)launchPersonal(i);
        else elegirEnMesa(p=>placePersonal(i,p),'Toca el tablero para lanzarlo o una peana para asignarlo.');
      });
      const img=new Image();img.src=diePicture(die.sides,finishes[die.sides],die.sides===10&&die.value===10?0:die.value||undefined,true);img.alt='';b.prepend(img);
      b.dataset.dadoPuesto=i;b.disabled=!a.controlledBy?.includes('player')&&!isMaster();
      b.title=die.value?label+' · '+({aim:'Asignado',reserve:'Reserva',spent:'Gastado',ready:'En mesa'}[die.use]):'Lanzar d'+die.sides;
      b.setAttribute('aria-label',b.title);rack.append(b);
    }
    const weapon=a.source?.equipment?.[0],faces=Number(/d(20|12|10|8|6|4)\b/i.exec(weapon?.damage||'')?.[1]);
    if(faces){
      const b=makeButton('Arma',()=>castWeapon(faces));
      b.dataset.dadoPuesto='arma';b.title='Lanzar el dado del arma';b.setAttribute('aria-label',b.title);
      const img=new Image();img.src=diePicture(faces,'steel',undefined,true);img.alt='';b.prepend(img);rack.append(b);
    }
  }
  async function castWeapon(sides,gesture){
    const a=own();if(!a||!sides)return;
    const target=table.pool.find(d=>d.use==='aim')?.target;
    if(target&&table.active!==a.id||table.attack){bridge.notice('Termina primero el golpe pendiente.');return;}
    const r=await bridge.tirar([sides],{actor:a.id,gesture});if(!r)return;
    await bridge.command(target?'attack':'free',{...r,actor:a.id,item:0,target,sides});
  }
  function launchPersonal(i,gesture){
    piezasDirigidas.lanzarAccion(Number(i),gesture);
  }
  function placePersonal(i,p){
    if(!p.actor){launchPersonal(i,p.gesture);return;}
    const target=p.actor.id===table.seat&&!table.attack?'reserve':p.actor.id;
    bridge.command('assign',{actor:table.seat,index:Number(i),target});
  }
  function seats(){
    if(!newSeat||table.actors.some(a=>a.id===newSeat)){$('folio-sentar').hidden=true;newSeat=null;}
    const signature=JSON.stringify([isMaster(),table.seat,seatIds.map(id=>{
      const a=table.actors.find(actor=>actor.id===id);
      return [a?.name,a?.controlledBy?.includes('player'),invites[id]];
    })]);
    if(seatSignature===signature)return;
    seatSignature=signature;
    const list=$('folio-jugadores'),expanded=list.querySelector('details[open]')?.dataset.seat;
    list.replaceChildren();
    $('folio-puestos-titulo').textContent=isMaster()?'Puestos de jugador':'Mi puesto';
    for(const [i,seat] of seatIds.entries()){
      if(!isMaster()&&seat!==table.seat)continue;
      const actor=table.actors.find(a=>a.id===seat);
      const row=document.createElement('div');row.className='folio-puesto';
      const title=document.createElement('b');title.textContent=(i+1)+' · '+(actor?.name||'Puesto libre');row.append(title);
      if(isMaster()&&actor){
        const enabled=actor.controlledBy?.includes('player');
        const grant=makeButton(enabled?'Coger el control':'Devolver el control',()=>bridge.command('control',{actor:seat,enabled:!enabled}));
        grant.title=enabled?'El máster moverá esta ficha':'Su jugador volverá a mover esta ficha';
        const controls=document.createElement('details'),heading=document.createElement('summary');heading.textContent='Control de '+actor.name;
        controls.dataset.seat=seat;controls.open=expanded===seat;controls.append(heading,grant);
        const input=document.createElement('input');input.hidden=true;input.readOnly=true;
        input.value=invites[seat]||'';input.setAttribute('aria-label','Invitación de '+actor.name);
        row.append(makeButton('Invitación',()=>{
          input.hidden=!input.hidden;if(input.hidden)return;
          input.focus();input.select();
          if(navigator.clipboard?.writeText)navigator.clipboard.writeText(input.value).then(()=>bridge.notice('Invitación copiada.'),()=>{});
        }));
        if(seat!=='bran')controls.append(makeButton('Renovar invitación',async()=>{if(await bridge.command('puesto.renovar',{seat}))bridge.notice('Se ha renovado la invitación de '+actor.name+'.');}));
        row.append(controls,input);
      }else if(isMaster()&&!actor){
        row.append(makeButton('Preparar',()=>{
          newSeat=seat;$('folio-sentar').hidden=false;$('folio-sentar').elements.name.focus();
        }));
      }
      list.append(row);
    }
  }
  function toqueResuelto(e,el) {
    if(e.pointerType==='touch'||e.pointerType==='pen')lastTap={el,x:e.clientX,y:e.clientY,time:performance.now()};
  }
  function montar(b){
    bridge=b;
    if(isMaster()){
      $('md-folio-host').append($('folio-cuerpo'));
      $('md-heading').parentElement.parentElement.append($('folio-cerrar'));
      $('folio-puestos').insertBefore($('md-acceso'),$('folio-puestos').querySelector('.folio-guia'));
    }
    let press=null;
    // Un toque puede frenar la inercia vertical sin producir el click que activa un separador.
    const touchButton=e=>e.target.closest?.('#folio-abrir,#folio-cerrar,[data-pliego],#puesto-ficha,[data-md-tab],[data-md-entry],:is(#md-bestiario,#md-escena,#md-ronda,#md-acceso) summary,#md-prev,#md-next,#md-shut');
    document.addEventListener('pointerdown',e=>{
      if(!e.isPrimary)return;
      lastTap=null;
      const el=touchButton(e);press=el&&e.pointerType!=='mouse'?{id:e.pointerId,x:e.clientX,y:e.clientY,el}:null;
    },true);
    document.addEventListener('pointerup',e=>{
      const h=press;if(!h||h.id!==e.pointerId)return;press=null;
      if(touchButton(e)!==h.el||Math.hypot(e.clientX-h.x,e.clientY-h.y)>9)return;
      if(e.cancelable)e.preventDefault();
      toqueResuelto(e,h.el);h.el.click();
    },true);
    document.addEventListener('pointercancel',()=>{press=null;},true);
    document.addEventListener('click',e=>{
      if(!e.isTrusted||!e.detail||!lastTap||performance.now()-lastTap.time>650)return;
      // Al abrir o cerrar el libro, el navegador puede enviar este mismo toque a la pieza que acaba de quedar debajo.
      if(lastTap.el===touchButton(e)||Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<14){
        lastTap=null;e.preventDefault();e.stopImmediatePropagation();
      }
    },true);
    const api={role:b.role,mesa:()=>table,esMaster:isMaster,puesto:()=>table?.seat||'bran',seleccion:b.getSelected,
      mandar:b.command,command:b.command,aviso:b.notice,notice:b.notice,abrir,cerrar,elegirEnMesa,toqueResuelto,arm:b.arm,
      celda:e=>b.scenePoint(e.clientX,e.clientY),scenePoint:b.scenePoint,proyectar:project,select:b.select,
      actorEn:e=>peanasDirigidas.actorEn(hitGround(e)),tirar:b.tirar,
      viajar:()=>{if(!isMaster())return;cerrar();masterKit.open('escena');$('md-atlas').open=true;$('md-atlas').scrollIntoView({block:'center'});}};
    for(const module of pages())module.montar(api);
    $('folio-abrir').onclick=()=>visible?cerrar():abrir(page);
    $('folio-cerrar').onclick=()=>{cerrar();$('folio-abrir').focus({preventScroll:true});};
    $('folio-cuerpo').querySelector('nav').onclick=e=>{const p=e.target.closest('[data-pliego]');if(p)abrir(p.dataset.pliego);};
    const form=$('folio-sentar');
    for(const [name,val] of [['s1',8],['s2',6],['s3',4],['damage',6]]){
      const select=form.elements[name];for(const n of [4,6,8,10,12,20])select.add(new Option('d'+n,n));
      select.value=val;
    }
    form.onsubmit=e=>{
      e.preventDefault();if(!newSeat)return;const f=new FormData(form),fields={seat:newSeat,name:f.get('name'),art:f.get('art'),sides:['s1','s2','s3'].map(n=>Number(f.get(n)))};
      for(const k of ['hp','defense','initiative','steps','damage'])fields[k]=Number(f.get(k));
      elegirEnMesa(async p=>{if(await b.command('puesto.abrir',{...fields,x:p.x,y:p.y})){newSeat=null;abrir('puestos');}},'Toca la losa donde entra '+fields.name+'.');
    };
    $('puesto-ficha').onclick=()=>abrir('sistema');
    const rack=$('puesto-dados');
    rack.onpointerdown=e=>{const target=e.target.closest('[data-dado-puesto]');if(!target||target.disabled)return;
      rollHold={id:e.pointerId,x:e.clientX,y:e.clientY,i:target.dataset.dadoPuesto};target.setPointerCapture(e.pointerId);};
    rack.onpointerup=e=>{const h=rollHold;rollHold=null;if(!h||h.id!==e.pointerId)return;
      if(Math.hypot(e.clientX-h.x,e.clientY-h.y)>7){suppress=performance.now()+380;
        if(h.i==='arma'){const sides=Number(/d(20|12|10|8|6|4)\b/i.exec(own()?.source?.equipment?.[0]?.damage||'')?.[1]);
          castWeapon(sides,{point:point(e),vx:(e.clientX-h.x)*4,vy:(e.clientY-h.y)*4});}
        else{
          const gesture={point:point(e),vx:(e.clientX-h.x)*4,vy:(e.clientY-h.y)*4};
          if(!table.pool[h.i]?.value)launchPersonal(h.i,gesture);
          else placePersonal(h.i,{actor:peanasDirigidas.actorEn(hitGround(e)),gesture});
        }}
    };
    rack.onpointercancel=()=>{rollHold=null;};
    document.addEventListener('keydown',e=>{if(visible&&e.key==='Escape'){cerrar();$('folio-abrir').focus({preventScroll:true});}});
  }
  function actualizar(next,links={}){
    const previous=table,changed=previous?.system!==next.system||previous?.scene.instance!==next.scene.instance;
    if(changed&&previous){for(const m of modules())m.salida?.();newSeat=null;rollHold=null;}
    table=next;invites=links;
    $('folio-mesa').hidden=!isMaster()&&!table.scene.published;
    if($('folio-mesa').hidden)cerrar();
    for(const m of modules())m.actualizar(table);
    const magicTab=$('folio-cuerpo').querySelector('[data-pliego="magia"]');
    magicTab.hidden=!isMaster()&&!hechizosMesa.disponible();
    if(page==='magia'&&magicTab.hidden)page='sistema';
    section();seats();seatSheet();
  }
  function entrada(e,tipo){return !!table&&modules().some(m=>m.entrada?.(e,tipo));}
  function cancelar(e){for(const m of modules())m.entrada?.(e,'cancel');}
  return {montar,actualizar,abrir,cerrar,mostrarHoja,guardarHoja,toqueResuelto,entrada,cancelar,
    paso:dt=>modules().forEach(m=>m.paso?.(dt)),dibujar:()=>modules().forEach(m=>m.dibujar?.()),
    resumen:()=>({sistema:table?.system,puesto:table?.seat,abierto:visible,hoja:page,encuentro:mesaRoguelite.resumen?.(),material:utilesCanvas.resumen?.(),magia:hechizosMesa.resumen?.(),barrido:repartoMesa.resumen()}),
    get captura(){return !!table&&modules().some(m=>m.captura?.());}};
})();
