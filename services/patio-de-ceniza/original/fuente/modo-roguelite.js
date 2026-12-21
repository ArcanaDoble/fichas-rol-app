const mesaRoguelite = (() => {
  let api, mesa, firma = '', coste = '', talla = null, esperaDado = '', colocando = null, vuelo = false, conjunto = null;
  let respuesta=null, pistaExcedente='';
  const el = id => document.getElementById(id);
  const etapas = {mesa:'Preparar la expedición', iniciativa:'Reservas de ronda', turnos:'Orden de marcha', botin:'Sala superada', campamento:'Campamento', derrota:'La expedición ha caído'};
  const grabados = {
    'Fuerza':'M11 33 Q18 26 19 18 Q20 15 23 18 L24 22 L26 16 Q28 14 30 18 L31 16 Q33 15 34 19 L36 19 Q39 20 37 25 L33 34 Q27 39 21 36 L17 40 Z M20 24 Q26 20 28 24 Q29 26 26 30 M27 16 L25 21 M31 17 L29 22 M35 19 L33 23',
    'Atletismo':'M13 21 Q10 16 14 11 Q16 8 19 9 Q23 11 22 16 L19 24 Q16 27 13 23 Z M14 29 L18 30 L17 34 Q13 36 12 31 Z M27 30 L28 21 Q30 17 33 19 Q38 22 35 28 L31 34 Q27 35 27 30 Z M25 37 L30 39 L27 42 Q23 42 24 39 Z',
    'Intimidación':'M8 20 Q23 9 40 20 L37 22 Q25 18 11 23 Z M12 22 L16 36 L20 21 M22 21 L25 28 L28 21 M30 21 L33 35 L37 22 M15 37 Q25 42 36 36',
    'Supervivencia':'M14 39 Q24 28 34 10 M20 32 Q10 31 12 22 Q20 22 22 28 M24 25 Q15 23 18 15 Q24 16 26 21 M28 17 Q24 11 29 6 Q34 8 32 14 M20 32 Q29 33 32 25 Q26 24 22 28 M26 23 Q35 24 38 17 Q32 15 28 19'
  };
  const sellos = new Map();
  function sello(nombre){
    if(sellos.has(nombre))return sellos.get(nombre);
    const superficie=document.createElement('canvas');superficie.width=superficie.height=88;
    const g=superficie.getContext('2d');g.scale(2,2);g.translate(-2,-2);
    const borde=new Path2D('M17 4 L32 4 L42 15 L42 31 L32 42 L16 42 L6 32 L6 15 Z');
    const cobre=g.createLinearGradient(8,7,36,40);
    cobre.addColorStop(0,'#dbc18c');cobre.addColorStop(.38,'#b39764');cobre.addColorStop(.62,'#917344');cobre.addColorStop(1,'#b39869');
    g.fillStyle=cobre;g.fill(borde);g.strokeStyle='#614c30';g.lineWidth=1.3;g.stroke(borde);
    g.save();g.translate(24,23);g.scale(.86,.86);g.translate(-24,-23);g.strokeStyle='#dfc69a';g.lineWidth=1;g.stroke(borde);g.restore();
    const incisiones=new Path2D(grabados[nombre]);
    g.save();g.translate(4.4,4.2);g.scale(.82,.82);g.lineCap=g.lineJoin='round';g.lineWidth=1.85;
    g.save();g.translate(.2,.9);g.strokeStyle='#ebce91';g.stroke(incisiones);g.restore();
    g.strokeStyle='#4d3524';g.stroke(incisiones);g.restore();
    const url=superficie.toDataURL();sellos.set(nombre,url);return url;
  }
  const ayudas = {
    Fuerza:'Ponla con el dado de acción sobre el rival del mandoble.',
    Atletismo:'Ponla sobre tu peana para ganar tu Movimiento básico otra vez.',
    Intimidación:'Ponla sobre una criatura inferior a Élite para hacerla huir.',
    Supervivencia:'Ponla sobre una trampa revelada para neutralizarla.',
  };

  const estado = () => mesa?.system === 'roguelite' ? mesa.roguelite : null;
  const rol = () => api.esMaster();
  const pieza = id => mesa?.actors.find(a => a.id === id);
  const miId = () => estado()?.seat || api.puesto();
  const misDados = () => {
    return estado()?.dice || [];
  };
  function nodo(tag, clase, value) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (value !== undefined) n.textContent = value;
    return n;
  }
  function boton(text, task, options={}) {
    const b = nodo('button', options.clase || 'rog-pieza', text);
    b.type = 'button'; b.dataset.rogAccion = task;
    if (options.index !== undefined) b.dataset.indice = String(options.index);
    if (options.target) b.dataset.blanco = options.target;
    if (options.title) { b.title = options.title; b.setAttribute('aria-label', options.title); }
    if (options.drag) b.dataset.rogArrastre = options.drag;
    if (options.disabled) b.disabled = true;
    return b;
  }
  function foto(src) { const img = nodo('img'); img.src=src; img.alt=''; img.draggable=false; return img; }
  function cabecera(s) {
    const titulo = etapas[s.phase] || 'Expedición';
    el('rog-sala').textContent = titulo;
    el('rog-etapa').textContent = s.encounter ? 'Sala '+s.encounter+' · Ronda '+mesa.round : '';
    const carril = el('rog-carril'); carril.replaceChildren();
    if (s.phase === 'turnos' || s.phase === 'iniciativa') for(const bloque of s.order) {
      const g=nodo('div','rog-bloque');
      for(const member of bloque) {
        const a=pieza(member.id); if(!a)continue;
        const active = mesa.active === a.id;
        const text = a.name+' · iniciativa '+member.score+(active?' · en turno':member.acted?' · ha actuado':'');
        const pick=rol()&&s.choices.includes(a.id)&&!active&&!mesa.attack;
        const med=boton('', 'turn', {target:a.id,title:text,disabled:!pick,clase:'rog-retrato '+a.kind+(active?' activo':'')+(member.acted?' gastado':'')});
        const info=nodo('span','rog-cifra');info.append(nodo('strong','',member.score),nodo('small','',a.name));
        if (a.art) med.append(foto(a.art));
        med.append(info);g.append(med);
      }
      carril.append(g);
    }
    const espera=(s.pending||[]).map(id=>pieza(id)?.name).filter(Boolean);
    const active=mesa.active&&pieza(mesa.active);
    const indicio=s.phase==='iniciativa'&&espera.length?'Falta la tirada de '+espera.join(', ')+'.':
      s.phase==='turnos'&&active?'Actúa '+active.name+'.':s.status;
    el('rog-pista').textContent=indicio;
  }
  function dibujarFolio() {
    const s=estado();
    if (!s || !el('rog-pliego')) return;
    const gm=rol(), yo=miId(), a=pieza(yo);
    const normal=s.phase==='turnos', actuar=normal&&!!a&&!a.defeated&&mesa.active===yo&&!mesa.attack;
    const pendiente=s.strike;
    cabecera(s);
    const ronda=el('rog-ronda');ronda.replaceChildren();
    if (s.phase==='iniciativa') {
      for(const [id,hand] of Object.entries(s.hands||{})){
        hand.forEach((d,index)=>ronda.append(boton('d'+d.sides+' · '+(pieza(id)?.name||'Ficha'),'reserva',
          {target:id,index,disabled:vuelo,title:(d.value?'Volver a lanzar':'Lanzar')+' d'+d.sides})));
      }
    }
    if (gm && ['mesa','botin','campamento'].includes(s.phase)) ronda.append(boton(s.phase==='mesa'?'Abrir el encuentro':'Entrar en la siguiente sala','open'));
    if (gm && ['botin','campamento'].includes(s.phase)) ronda.append(boton('Viajar a otra sala','viaje'));
    if (s.phase==='botin'&&gm) ronda.append(boton('Llegar al campamento','camp'));
    if(s.phase==='campamento'&&gm&&!s.rested) ronda.append(boton('Descansar juntos · '+s.restCost+' de oro','rest',{disabled:s.gold<s.restCost}));
    if(normal&&(gm||mesa.active===yo)) ronda.append(boton('Ceder turno','pass',{disabled:!!mesa.attack}));
    if(normal&&pendiente?.surplus>0&&(gm||api.puesto()===pendiente.target)){
      ronda.append(boton('Excedente · '+pendiente.surplus,'reaccion',{title:'Usar el excedente del último golpe'}));
    }
    const acciones=el('rog-acciones');acciones.hidden=!normal;
    el('rog-pasos').parentElement.hidden=masterPrototype;
    el('rog-pasos').textContent=s.walk?.base!==undefined?Math.max(0,s.walk.base+s.walk.bonus-s.walk.spent)+' pasos':'';
    const tools=el('rog-herramientas');tools.replaceChildren();
    if(normal) {
      const disponible=misDados().some(d=>d.value&&['ready','reserve'].includes(d.use));
      if(!masterPrototype){
        const estribo=boton('Sprint','sprint',{disabled:!actuar||!disponible,title:'Sprint · gastar un dado para ganar sus pasos'});
        estribo.dataset.rogSprint='';tools.append(estribo);
      }
      if(yo==='bran')tools.append(boton('Cambiar conjunto','loadout',{disabled:!actuar||!disponible}));
      if(yo==='bran'&&['inv0','inv1','inv2'].includes(mesa.material?.gear?.potion?.slot)) {
        const b=boton('Beber poción','heal',{disabled:!actuar||!disponible||vuelo});
        b.prepend(foto(assets.supplies['pocion-de-curacion'])); tools.append(b);
      }
      if(mesa.actors.some(x=>x.kind==='hero'&&x.defeated)) tools.append(boton('Levantar aliado','aid',{disabled:!actuar||!disponible}));
    }
    const extra=pendiente?.origin==='bran'&&!mesa.attack?.autoExtra?pendiente.extras?.[0]:null;
    const golpe=el('rog-golpe-pendiente');golpe.replaceChildren();golpe.hidden=!masterPrototype||!extra;
    if(!golpe.hidden)golpe.append(boton('Lanzar '+(extra.type==='critical'?'Crítico':'Dado pendiente')+' · d'+extra.sides,'extra',{disabled:vuelo}));
    const clase=el('rog-clase');clase.hidden=masterPrototype||!s.talents||yo!=='bran';
    if(!clase.hidden) {
      el('rog-usos').textContent=s.talents.filter(t=>!t.spent).length+' de 3';
      const tallas=el('rog-talentos');tallas.replaceChildren();
      s.talents.forEach((t,i)=>{
        const prep=s.phase==='mesa'&&!s.encounter;
        const b=boton('',prep?'preparar':'talento',{index:i,clase:'rog-talla',disabled:!prep&&(!actuar||t.spent),
          title:t.name+' · '+(prep?'elegir esta copia':t.spent?'gastado':ayudas[t.name]),drag:prep?'':'talento'});
        b.dataset.spent=String(t.spent);b.append(foto(sello(t.name)),nodo('small','',t.name));
        tallas.append(b);
      });
      const elec=el('rog-talla');elec.hidden=talla===null||s.phase!=='mesa';
      if(!elec.hidden) el('rog-eleccion').replaceChildren(...s.talentPool.map(t=>boton(t,'grabar',{target:t,index:talla})));
      el('rog-furia-titulo').hidden=!normal; el('rog-furia').hidden=!normal;
      el('rog-furia-valor').textContent=s.fury+' de 3';
      const brasas=el('rog-furia');brasas.replaceChildren();
      for(let i=0;i<3;i++) {
        const b=boton('', 'furia',{index:i,clase:'rog-talisman',disabled:!actuar||i>=s.fury,title:'Comprometer '+(i+1)+' de Furia',
          drag:'furia'});b.setAttribute('aria-pressed',String(i<(s.prime?.amount||0)));
        if(i<s.fury)b.append(foto(assets.gear.furia));brasas.append(b);
      }
      if(pendiente?.target==='bran'&&!s.exposed&&!pendiente.guard) brasas.append(boton('Exponerse · d6','expose',{disabled:vuelo}));
      if(extra)brasas.append(boton('Lanzar '+(extra.type==='critical'?'Crítico':'Furia')+' · d'+extra.sides,'extra',{disabled:vuelo}));
    }
    const dest=el('rog-destino');dest.replaceChildren();
    if(gm&&['turnos','iniciativa'].includes(s.phase)&&!mesa.attack) dest.append(boton('Dar la sala por superada','finish'));
    dibujarCoste();
  }
  function dibujarCoste() {
    const box=el('rog-coste');if(!box)return;
    box.hidden=!coste; if(box.hidden) return;
    const nombres={sprint:'Sprint',heal:'Poción',aid:'Levantar al aliado',loadout:'Cambio de conjunto'};
    el('rog-coste-titulo').textContent=nombres[coste]+'. Elige el dado que vas a gastar.';
    const mano=el('rog-mano');mano.replaceChildren();
    misDados().forEach((d,i)=>{
      if(!d.value||!['ready','reserve'].includes(d.use))return;
      const b=boton('d'+d.sides+' · '+d.value,'pagar',{index:i,clase:'rog-dado'});
      mano.append(b);
    });
    mano.append(boton('Cogerlo en la mesa','mesaDado'));
  }
  function pintarClase() {
    const s=estado();if(!s||s.phase!=='turnos'||(miId()!=='bran'&&!rol()))return;
    const brasas=el('anger-marks');
    if(brasas) [...brasas.children].forEach((b,i)=>{
      b.classList.toggle('charged',i<s.fury);
      b.disabled=i>=s.fury||mesa.active!=='bran'||!!mesa.attack;
      b.setAttribute('aria-pressed',String(i<(s.prime?.amount||0)));
    });
    const postura=el('mat-stance');if(postura){
      postura.textContent=s.exposed?'Expuesto':'Exponerse';
      postura.disabled=!(s.strike?.target==='bran'&&!s.strike.guard&&!s.exposed);
      postura.setAttribute('aria-pressed',String(s.exposed));
    }
  }
  async function lanzar(sides,op,fields,critical=false) {
    if(vuelo)return; vuelo=true;
    const instancia=mesa.scene.instance;
    api.cerrar();const id=miId();
    try {
      const capture=await api.tirar(sides,{actor:op==='rog.expose'&&rol()?estado().strike.origin:fields.actor||id,critical});
      if(!capture||!estado()||mesa.scene.instance!==instancia)return;
      await api.mandar(op,{...fields,...capture});
    } catch(err) {if(estado())api.aviso(err.message||'La tirada se interrumpió.');}
    finally {vuelo=false;if(estado())dibujarFolio();}
  }
  function cobrar(i) {
    const h=coste||esperaDado;coste=esperaDado='';
    const actor=miId();
    if(h==='sprint')return api.mandar('rog.sprint',{actor,index:i});
    if(h==='heal')return lanzar([4],'rog.heal',{actor,index:i});
    if(h==='loadout')return api.mandar('loadout',{actor:'bran',loadout:conjunto,die:i});
    if(h==='aid'){
      api.aviso('Toca la peana del compañero caído.');
      return api.elegirEnMesa(p=>{if(p?.actor)api.mandar('rog.aid',{actor,index:i,target:p.actor.id});},'Toca la peana del compañero caído.');
    }
  }
  function usar(tipo,i,p) {
    const s=estado(),a=p?.actor,cmd={actor:'bran',slot:i};
    function asentar(op,datos){
      return api.mandar(op,datos).then(ok=>{if(ok)woodSound('seat',.34,0,.62);return ok;});
    }
    if(tipo==='furia'){
      if(!a||a.kind!=='enemy'){api.aviso('Lleva la brasa al rival marcado.');return;}
      return asentar('rog.prime',{actor:'bran',target:a.id,amount:s.prime?.amount===i+1&&s.prime?.target===a.id?0:i+1});
    }
    const nombre=s?.talents[i]?.name;if(!nombre)return;
    if(nombre==='Atletismo'&&a?.id!=='bran'){api.aviso('Pon Atletismo sobre la peana de Bran.');return;}
    if(['Fuerza','Intimidación'].includes(nombre)&&a?.kind!=='enemy'){api.aviso('Pon la talla sobre una criatura.');return;}
    if(nombre==='Supervivencia'&&!Number.isInteger(p?.x)){api.aviso('Pon la talla sobre la losa de la trampa.');return;}
    return asentar('rog.talent',{...cmd,target:a?.id,x:p?.x,y:p?.y});
  }
  function elegirBlanco(tipo,i) {
    api.elegirEnMesa(p=>usar(tipo,i,p),tipo==='furia'?'Lleva la brasa al rival marcado.':ayudas[estado().talents[i].name]);
  }
  function actuar(b) {
    if(!b||b.disabled||!estado())return;
    const task=b.dataset.rogAccion,i=Number(b.dataset.indice),target=b.dataset.blanco,s=estado();
    if(task==='viaje'){api.viajar();return;}
    if(task==='reaccion'){elegirReaccion(s.strike);return;}
    if(['open','finish','camp','rest'].includes(task)){api.mandar('rog.'+task,{});return;}
    if(task==='turn'||task==='pass') {api.mandar(task,{actor:task==='turn'?target:mesa.active});return;}
    if(task==='reserva'){
      const d=s.hands?.[target]?.[i];
      if(d)lanzar([d.sides],'actionDie',{actor:target,index:i,round:mesa.round,roll:d.rollId,fromUse:d.use});
    }else if(task==='preparar'){talla=talla===i?null:i;dibujarFolio();}
    else if(task==='grabar'){talla=null;api.mandar('rog.prepareTalent',{actor:'bran',slot:i,talent:target});dibujarFolio();}
    else if(task==='talento'||task==='furia')elegirBlanco(task,i);
    else if(task==='expose'||task==='extra') {
      if(!s.strike)return;
      const extra=s.strike.extras?.[0];
      if(task==='extra'&&!extra)return;
      lanzar([task==='expose'?6:extra.sides],'rog.'+task,{actor:'bran',anchor:s.strike.anchor,rolled:mesa.attack.rolls.length},task==='extra'&&extra.type==='critical');
    }else if(['heal','aid','sprint','loadout'].includes(task)){
      if(task==='loadout')conjunto=1-(mesa.material?.loadout||0);
      coste=coste===task?'':task;dibujarCoste();
    }
    else if(task==='pagar'){cobrar(i);dibujarCoste();}
    else if(task==='mesaDado'){esperaDado=coste;coste='';api.cerrar();api.aviso('Toca el dado de acción que quieres gastar.');}
  }
  function stockEn(e) {
    const p=point(e);
    const d=projectedRay(p,null,hit=>!!hit.body?.tableDie)?.body?.tableDie;
    if(d?.directedId){
      const index=misDados().findIndex(a=>a.rollId===d.directedId);
      if(index>=0)return index;
    }
    return -1;
  }
  function estadoGolpe(t){
    if(!t?.attack)return null;
    if(['reparto','tirada'].includes(t.barrido?.phase))return t.barrido.phase;
    const s=t.roguelite;
    if(s?.phase==='turnos'&&s.strike?.extras?.length)return 'dados';
    return s?.phase==='turnos'&&s.strike?.surplus>0?'excedente':'defensa';
  }
  function fichaReaccion(){
    const h=estado()?.strike;
    if(estadoGolpe(mesa)!=='excedente')return null;
    const d=pieza(h.target),atacante=pieza(h.origin);if(!d||!atacante)return null;
    const centro=a=>{
      const pos=tokenSupports.get(a.id)?.position,offset=(Math.max(1,a.size||1)-1)/2;
      return pos?api.proyectar(pos.x,pos.y,pos.z):api.proyectar(a.x+offset,a.y+offset);
    };
    const o=centro(d),enemigo=centro(atacante);
    const r=clamp(view.tile*.155,13,24),desplazamiento=(d.size||1)*view.tile*.42+r;
    const w=view.arenaW||view.w;
    const signo=enemigo.x<o.x?1:-1;
    let x=o.x+signo*desplazamiento;if(x-r<6||x+r+6>w)x=o.x-signo*desplazamiento;
    return {h,d,x:clamp(x,r+5,w-r-5),y:clamp(o.y+r,54,view.arenaH-r-15),r};
  }
  function colocarReaccion(h,p){
    if(!h||!p||!Number.isInteger(p.x)||!Number.isInteger(p.y))return;
    const actor=typeof p.actor==='string'?p.actor:p.actor?.id;
    const cmd={actor:h.target,anchor:h.anchor,amount:h.surplus};
    if(actor===h.origin){Object.assign(cmd,{action:'counter',target:actor});}
    else{
      if(actor&&actor!==h.target){api.aviso('Elige al atacante o una losa libre.');return;}
      const d=pieza(h.target);
      Object.assign(cmd,{action:'step',x:actor===h.target?d.x:p.x,y:actor===h.target?d.y:p.y});
    }
    api.mandar('rog.react',cmd).then(ok=>{if(ok)woodSound('seat',.41,0,.72);});
  }
  function elegirReaccion(h){
    if(!h)return;
    api.elegirEnMesa(p=>colocarReaccion(h,p),'Toca al atacante para contraatacar o una losa para reposicionarte.');
  }
  function moverReaccion(e,tipo){
    const coin=fichaReaccion();
    if(!coin||(!rol()&&coin.d.id!==api.puesto())){respuesta=null;return false;}
    const cursor=point(e);
    if(tipo==='down'){
      if(!e.isPrimary||e.button!==0||Math.hypot(cursor.x-coin.x,cursor.y-coin.y)>Math.max(22,coin.r+4))return false;
      respuesta={id:e.pointerId,h:coin.h,desde:cursor,cursor,movida:false};
      canvas.setPointerCapture(e.pointerId);woodSound('lift',.3,0,.72);return true;
    }
    if(!respuesta||respuesta.id!==e.pointerId)return false;
    const held=respuesta;
    if(tipo==='move'){
      held.cursor=cursor;held.movida ||= Math.hypot(cursor.x-held.desde.x,cursor.y-held.desde.y)>6;
      return true;
    }
    if(tipo==='up'||tipo==='cancel'){
      respuesta=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      if(tipo==='up'){
        if(held.movida){const c=api.celda(e);if(c)colocarReaccion(held.h,{...c,actor:api.actorEn(e)});}
        else elegirReaccion(held.h);
      }
      return true;
    }
    return false;
  }
  function entrada(e,tipo) {
    if(moverReaccion(e,tipo))return true;
    if(!estado()||!esperaDado||tipo!=='down')return false;
    const i=stockEn(e);
    if(i<0){api.aviso('Escoge uno de los dados de acción lanzados.');return true;}
    cobrar(i);return true;
  }
  function registrarArrastre() {
    document.addEventListener('pointerdown',e=>{
      const s=estado();
      if(!s||!e.isPrimary||e.button!==0||colocando)return;
      if(esperaDado&&!e.target.closest('#folio-mesa,#folio-cuerpo,#master-kit')){
        if(entrada(e,'down')){e.preventDefault();e.stopImmediatePropagation();}return;
      }
      const b=e.target.closest('[data-rog-arrastre],#anger-marks .anger-stud,#mat-stance');
      if(!b||b.disabled||s.phase!=='turnos')return;
      if(b.id==='mat-stance'){e.preventDefault();e.stopImmediatePropagation();actuar({dataset:{rogAccion:'expose'}});return;}
      const i=Number(b.dataset.indice??b.dataset.index),tipo=b.dataset.rogArrastre||'furia';
      if(!Number.isInteger(i))return;
      colocando={pid:e.pointerId,tipo,i,x:e.clientX,y:e.clientY,movido:false,origen:b,ghost:null};
      document.documentElement.setPointerCapture(e.pointerId);
      e.preventDefault();e.stopImmediatePropagation();
    },true);
    document.addEventListener('pointermove',e=>{
      const g=colocando;if(!g||e.pointerId!==g.pid)return;
      if(!g.movido&&Math.hypot(e.clientX-g.x,e.clientY-g.y)>7) {
        g.movido=true;
        woodSound('lift',.28,0,.65);
        g.ghost=g.origen.cloneNode(true);g.ghost.removeAttribute('id');g.ghost.classList.add('rog-en-mano');g.ghost.setAttribute('aria-hidden','true');
        document.body.append(g.ghost); api.cerrar();
      }
      if(g.ghost){
        g.ghost.style.left=e.clientX+'px';g.ghost.style.top=e.clientY+'px';
        const blanco=api.actorEn(e),celda=api.celda(e),nombre=estado()?.talents?.[g.i]?.name;
        const trampa=celda&&mesa.scene.props.some(p=>p.kind==='hazard'&&p.x===celda.x&&p.y===celda.y&&!p.hidden);
        g.objetivo=g.tipo==='talento'&&nombre==='Supervivencia'?(trampa?celda:null):
          (g.tipo==='talento'&&nombre==='Atletismo'?blanco?.id==='bran':blanco?.kind==='enemy')?blanco:null;
        visualDirty=true;
      }
      e.preventDefault();e.stopImmediatePropagation();
    },true);
    const soltar=(e,cancel)=>{
      const g=colocando;if(!g||e.pointerId!==g.pid)return;
      colocando=null;g.ghost?.remove();visualDirty=true;e.preventDefault();e.stopImmediatePropagation();
      if(cancel||!estado())return;
      if(!g.movido)elegirBlanco(g.tipo,g.i);
      else usar(g.tipo,g.i,{...api.celda(e),actor:api.actorEn(e)});
    };
    document.addEventListener('pointerup',e=>soltar(e,false),true);
    document.addEventListener('pointercancel',e=>soltar(e,true),true);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){esperaDado='';colocando?.ghost?.remove();colocando=null;}});
  }
  function montar(interfaz) {
    api=interfaz;const area=el('rog-pliego');
    area.addEventListener('click',e=>{const b=e.target.closest('[data-rog-accion]');if(!b||b.dataset.rogArrastre&&e.detail>0)return;actuar(b);});
    document.addEventListener('click',e=>{
      if(estado()?.phase!=='turnos')return;
      const b=e.target.closest('#mat-stance,#anger-marks .anger-stud');
      if(!b)return;
      e.preventDefault();e.stopImmediatePropagation();
      if(e.detail===0&&!b.disabled){
        if(b.id==='mat-stance')actuar({dataset:{rogAccion:'expose'}});
        else elegirBlanco('furia',Number(b.dataset.index));
      }
    },true);
    registrarArrastre();
  }
  function actualizar(t) {
    const previo=mesa;mesa=t;const area=el('rog-pliego'),s=estado();
    if(!area)return;
    area.hidden=!s?.phase;if(!s?.phase){salida();return;}
    if(previo?.scene?.instance!==mesa.scene.instance||previo?.active!==mesa.active||previo?.roguelite?.phase!==s.phase){
      coste=esperaDado='';talla=null;
    }
    const ahora=JSON.stringify([s,mesa.active,mesa.round,misDados(),mesa.actors.map(a=>[a.id,a.name,a.defeated]),mesa.material?.gear?.potion?.slot]);
    if(ahora!==firma){firma=ahora;dibujarFolio();}
    const h=s.strike;
    if(s.phase==='turnos'&&h?.surplus>0&&(rol()||h.target===api.puesto())&&pistaExcedente!==h.anchor){
      pistaExcedente=h.anchor;api.aviso('Excedente de '+(pieza(h.target)?.name||'defensa')+'. Lleva la pieza al atacante o a una losa.');
    }
    if(!h?.surplus){respuesta=null;pistaExcedente='';}
    pintarClase();
  }
  function salida(){mesa=null;firma='';coste=esperaDado='';talla=null;colocando?.ghost?.remove();colocando=null;respuesta=null;pistaExcedente='';}
  function pintarReaccion(){
    const coin=fichaReaccion();if(!coin)return;
    const {h,r}=coin,x=respuesta?.movida?respuesta.cursor.x:coin.x,y=respuesta?.movida?respuesta.cursor.y-r*.28:coin.y;
    ctx.save();ctx.translate(x,y);ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#201b14b8';ctx.beginPath();ctx.ellipse(1,respuesta?.movida?8:5,r+1,r*.77,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(0,2,r,r*.84,0,0,Math.PI*2);ctx.fillStyle='#795c36';ctx.fill();
    const metal=ctx.createLinearGradient(-r,-r*.6,r, r);metal.addColorStop(0,'#ebd6a3');metal.addColorStop(.54,'#a78a58');metal.addColorStop(1,'#665031');
    ctx.beginPath();ctx.ellipse(0,0,r,r*.84,0,0,Math.PI*2);ctx.fillStyle=metal;ctx.fill();ctx.strokeStyle='#443520';ctx.lineWidth=1.1;ctx.stroke();
    ctx.beginPath();ctx.ellipse(0,0,r-3,r*.84-2.8,0,0,Math.PI*2);ctx.strokeStyle='#6f562f';ctx.stroke();ctx.fillStyle='#38443b';ctx.fill();
    ctx.font='bold '+Math.round(r*1.16)+'px "Cinzel de clase", Georgia, serif';ctx.fillStyle='#f6e5b9';ctx.fillText(String(h.surplus),0,.5);
    ctx.restore();
  }
  function dibujar(){
    pintarReaccion();
    const a=colocando?.objetivo;if(!a)return;
    const n=Math.max(1,a.size||1),p=api.proyectar(a.x+(n-1)/2,a.y+(n-1)/2);
    const r=view.tile*(a.id ? .445 : .32)*n;
    ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#f2d59a';ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*view.q,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  function cambioConjunto(){
    const s=estado();
    if(!s||!['iniciativa','turnos'].includes(s.phase))return false;
    if(s.phase!=='turnos'||mesa.active!=='bran'||mesa.attack){api.aviso('Espera al turno de Bran.');return true;}
    if(!misDados().some(d=>d.value&&['ready','reserve'].includes(d.use))){api.aviso('El cambio necesita un dado de acción.');return true;}
    conjunto=1-(mesa.material?.loadout||0);esperaDado='loadout';coste='';
    api.aviso('Toca el dado de acción que vas a gastar en cambiar de conjunto.');return true;
  }
  function soltarEnJuntura(h,client){
    if(estado()?.phase!=='turnos'||mesa.active!=='bran'||mesa.attack||h?.kind!=='stock')return false;
    const r=el('coupling')?.getBoundingClientRect();if(!r||client.x<r.left-5||client.x>r.right+5||client.y<r.top-5||client.y>r.bottom+5)return false;
    api.mandar('loadout',{actor:'bran',loadout:1-(mesa.material?.loadout||0),die:h.index});return true;
  }
  function resumen(){const s=estado(),coin=fichaReaccion();return s?{etapa:s.phase,sala:s.encounter,iniciativa:s.order,pendientes:s.pending,pasos:s.walk,talentos:s.talents,furia:s.fury,oro:s.gold,
    excedente:coin?{golpe:coin.h.anchor,valor:coin.h.surplus,dueno:coin.h.target,x:coin.x,y:coin.y}:null}:null;}
  return {montar,actualizar,entrada,dibujar,resumen,salida,cambioConjunto,soltarEnJuntura,estadoGolpe};
})();
