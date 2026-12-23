// El árbitro vive en la sala. El navegador anima un paso o un lanzamiento por
// revisión y espera al jugador en cada decisión, incluso tras volver a entrar.
const canteraBran=(()=>{
  let resultadoHasta=0, alertaHasta=0, ultimoCalculo=null, alarma=0, origenFusion=null;
  let mesa=null, reloj=0, firma='', lista, retablo, guia, envio=false;
  const rival=id=>mesa.actors.find(a=>a.id===id);
  const de=a=>a.id==='bran'?'de Bran':'del '+a.name.toLowerCase();
  const c=()=>mesa?.cantera;
  const ocupa=(a,x,y)=>x>=a.x&&x<a.x+Math.max(1,a.size)&&y>=a.y&&y<a.y+Math.max(1,a.size);
  const distancia=(a,b)=>Math.max(0,...['x','y'].map(k=>Math.max(
    a[k]-b[k]-Math.max(1,b.size||1)+1,b[k]-a[k]-Math.max(1,a.size||1)+1)));
  // Un rival sin alumbrar conserva su turno, pero no da su nombre.
  const oculto=a=>!!a&&globalThis.velasDeMesa?.velada(a.id);
  const fin=()=>['victoria','derrota'].includes(c()?.fase);
  const suelo=()=>!flight&&!heldDie&&!benchGrip&&!classFrame.grip&&!peanasDirigidas.ocupada&&!dueloFisico.ocupa;
  function instalar(grupo,libro){
    document.documentElement.dataset.cantera='';
    document.title='Bran · La prueba de Furia';
    grupo.querySelector('button').setAttribute('aria-label','Repetir combate');
    libro.querySelector('span').textContent='Reglas';
    libro.setAttribute('aria-label','Cómo jugar');
    libro.title='Cómo jugar · pausa entre tiradas';
    guia=document.createElement('dialog');
    guia.id='reglas-cantera';
    guia.setAttribute('aria-labelledby','titulo-cantera');
    guia.innerHTML='<header><h2 id="titulo-cantera">La Furia de Bran</h2>'+
      '<form method="dialog"><button aria-label="Volver a la mesa"></button></form></header>'+
      '<section><details id="golpes-cantera"><summary>Últimos golpes</summary><ol></ol></details>'+
      (globalThis.velasDeMesa?.reglas??'')+
      '<details id="reglas-bran"><summary>Cómo jugar</summary>'+
      '<p><b>Exponerse.</b> Una vez por ronda, antes de que tire el rival, puedes prestarle el d4 del cuenco rojo junto a Furia. Arrástralo al atacante o toca su dado de arma para que tire sin él. Aumenta su golpe y luego te lo quedas, incluso si evitas el daño.</p>'+
      '<p><b>Para defenderte.</b> Lleva un dado de Acción a Bran. Cada vez que la presión restante alcance tu CD pierdes una Vida. Para aceptar el ataque, toca uno de sus dados o arrástralo sobre Bran. La pluma indica qué puedes tocar. También puedes pulsar Intro. Si quieres rectificar, toca tu dado de defensa. Si te sobra defensa, devuelve el golpe o muévete con el dado sobrante.</p>'+
      '<p><b>Por cada Vida perdida</b> ganas otro d4. Toca el corazón caído o llévalo al hueco de Pérdida. Conserva hasta tres dados. Si llega uno más, toca el que quieras mejorar. Un d4 pasa a d8 y un d8 a d12.</p>'+
      '<p><b>En tu turno.</b> Mueve a Bran hasta dos casillas, también en diagonal. Deja un dado de Acción sobre un rival adyacente y añade los dados de Furia que quieras. Arrastra el dado de acero del hacha a ese rival para lanzar. Apilar Acciones suma a un solo golpe. Para atacar dos veces, reserva Acción para el segundo lanzamiento. La Furia puede descansar suelta en una losa.</p>'+
      '<p>La Furia se lanza tal cual. Sus máximos se repiten y suman sin generar más Furia. Para cambiar al mandoble, paga un dado en la funda. Pon dos de Acción en una peana o uno en cada rival adyacente para hacer un Barrido.</p>'+
      '<p><b>Duelo.</b> Al levantar a Bran, las espadas cruzadas indican las losas que te dejan en duelo. Comparte losa con un goblin para impedirle usar el arco o la lanza. El ogro ocupa toda su losa. Entras en duelo desde cualquier losa contigua, incluso en diagonal. Con bases mayores cuenta todo el perímetro.</p>'+
      '<p><b>En duelo</b> el hacha conserva sus rasgos. El mandoble cuesta dos dados de Acción y pierde Crítico y Barrido. La Furia sigue repitiendo sus máximos.</p>'+
      '<p><b>La defensa del rival.</b> Si el golpe puede derribarlo y tiene su acción, lanza un solo d4 para defenderse de todo el ataque.</p>'+
      '<p><b>Poción.</b> Lleva el frasco a Bran, paga una Acción y lanza el d4. Toca el frasco para descartarlo o arrástralo al cinturón para rectificar. Puedes volver a lanzar el d4 hasta ceder el turno.</p>'+
      '<p><b>Cede el turno</b> con el pasador de la ficha. La primera mano siempre es 5, 4 y 1. A partir de ahí, se lanza de nuevo cada ronda. Toca la ronda para repasar los golpes.</p>'+
      '</details><form method="dialog"><button>Volver a la mesa</button></form></section>';
    document.body.append(guia);
    guia.addEventListener('click',e=>{
      if(e.target!==guia)return;
      const r=guia.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guia.close();
    });
    libro.onclick=()=>libreta(false);
    const cambio=document.createElement('button');
    cambio.type='button';
    cambio.id='cambiar-cantera';
    cambio.onclick=()=>cambiar();
    grupo.insertBefore(cambio,grupo.firstChild);
    retablo=document.createElement('section');
    retablo.id='cantera';
    retablo.setAttribute('aria-label','Encuentro de Bran');
    retablo.innerHTML='<div id="orden-cantera"></div><div id="aviso-cantera" role="status" aria-live="polite"></div>';
    lista=retablo.firstChild;
    document.body.append(retablo);

  }
  function fraseDeReplica(g){
    const r=g.replica;
    if(!r)return '';
    if(r.perdida!=null)return 'Réplica de Bran · '+r.valor+' contra CD '+r.cd+' · '+rival(g.origen).name+
      (r.perdida?' −'+r.perdida+' Vida':' conserva la Vida');
    if(r.casilla)return 'Réplica · Bran se mueve a '+String.fromCharCode(65+r.casilla[0])+(r.casilla[1]+1);
    return 'Réplica · Bran mantiene la posición';
  }
  function componentes(g){
    const propios=g.origen==='bran';
    const filas=[{nombre:propios?'Acción':'Base',caras:g.acciones?.length?g.acciones.slice():[g.base]}];
    for(const d of g.tirada){
      const critico=d.label==='Crítico';
      const nombre=critico&&d.roja?'Crítico de Furia':d.label==='Hacha de mano'?'Hacha':d.label==='Exponerse'?'Dado prestado':d.label;
      const anterior=filas.at(-1);
      if(nombre===anterior.nombre&&anterior.tipo===d.sides)anterior.caras.push(d.value);
      else filas.push({nombre,caras:[d.value],tipo:d.sides,roja:d.roja||d.label==='Exponerse'||d.label==='Furia'});
    }
    return filas;
  }
  function libreta(abierta){
    const pagina=$('golpes-cantera'),registro=pagina.querySelector('ol');
    const ultimos=c().golpes||[c().ultimo].filter(Boolean);
    registro.replaceChildren();
    pagina.hidden=!ultimos.length;
    const anotar=(padre,etiqueta,contenido,clase)=>{
      const el=document.createElement(etiqueta);
      if(clase)el.className=clase;
      el.textContent=contenido;padre.append(el);
      return el;
    };
    for(const g of [...ultimos].reverse()){
      const ataca=rival(g.origen),destino=rival(g.destino);
      const linea=anotar(registro,'li','',g.origen==='bran'?'propio':'recibido');
      if(ataca.art){
        const figura=anotar(linea,'img','');
        figura.alt='';figura.src=ataca.art;
      }
      const titulo=anotar(linea,'div','','quien');
      anotar(titulo,'small','R'+g.ronda);
      anotar(titulo,'b',ataca.name+' → '+destino.name);
      anotar(titulo,'strong',g.perdida?'−'+g.perdida+' Vida':'Vida intacta',g.perdida?'herida':'cubre');
      const origen=anotar(linea,'div','','origen');
      for(const grupo of componentes(g)){
        const aporte=anotar(origen,'span',grupo.nombre+' ',grupo.roja?'rojo':'');
        if(grupo.tipo)anotar(aporte,'small','d'+grupo.tipo+' ');
        anotar(aporte,'b',grupo.caras.join(' + '));
      }
      const defensa=g.origen==='bran'?'d4 '+de(destino):'Defensa de Bran';
      const detalle=g.coberturas?.length>1?'('+g.coberturas.join(' + ')+')':g.defensa;
      const total=Math.max(0,g.presion-g.defensa);
      const texto=g.defensa?' − '+detalle+' ('+defensa+') = '+total:'';
      const cd=g.cd||destino.cd;
      anotar(linea,'div','Golpe '+g.presion+texto+' · CD '+cd,'neto');
      if(Number.isFinite(g.vida)&&g.perdida){
        const bruto=Math.floor(total/cd);
        const exceso=bruto>g.perdida?' · '+(bruto-g.perdida)+' de exceso':'';
        anotar(linea,'div','Vida '+de(destino)+' · '+(g.vida+g.perdida)+' → '+g.vida+exceso,'vida');
      }
      if(g.replica)anotar(linea,'div',fraseDeReplica(g),'eco');
      if(g.entrada)anotar(linea,'div','Bran gana '+g.entrada+'d4 de Furia'+(g.expuesto&&!g.desborde?' · 1 por exponerse':''),'eco');
    }
    pagina.open=abierta;
    $('reglas-bran').open=!abierta;
    guia.showModal();guia.scrollTop=0;
  }
  function desglosar(g){
    return componentes(g).map(d=>d.nombre+(d.roja?' d'+d.tipo+' ('+d.caras.join(' + ')+')':' '+d.caras.join(' + '))).join(' · ');
  }
  function cambiar(){
    const url=new URL(location.href);
    url.hash='';
    url.searchParams.set('combate',c().combate==='goblins'?'ogro':'goblins');
    url.searchParams.delete('intento');
    location.assign(url.href);
  }
  function encuadrar(b){
    const l=view.left,r=l+view.tile*view.cols;
    const top=view.top-view.tile*.58,foot=b.y+b.h+frameLayout.apron+17*view.deskScale;
    const left=Math.min(l-view.tile*.28,b.x),right=Math.max(r+view.tile*.28,b.x+b.w);
    const reserva=Math.max(retablo?.getBoundingClientRect().bottom||0,
      view.w<=540?129:view.w<=860?107:76)+8;
    const z=Math.min((view.w-16)/(right-left),(view.height-reserva)/(foot-top));
    camaraMapa.enfocar(z,ground((left+right)*.5,(top+foot)*.5-reserva/(2*z)));
  }
  async function aceptar(){
    const actual=direccion.estado;
    const a=actual?.attack;
    if(envio||!a||!suelo()||(actual.cantera?a.to!=='bran':!dueloFisico.libre))return;
    envio=true;
    try{
      const datos={actor:a.to,anchor:a.rolls[0]};
      if(!actual.cantera||a.guard<=a.pressure)await direccion.mandar('resolve',datos);
      else{
        const b=actual.actors.find(t=>t.id==='bran');
        await direccion.mandar('rog.react',{...datos,amount:a.guard-a.pressure,action:'step',x:b.x,y:b.y});
      }
    }finally{envio=false;}
  }
  function inspeccionar(a){
    if(a.defeated)return;
    if(a.id==='bran'){
      if(mesa.attack?.to==='bran'){direccion.aviso('Toca un dado de ataque para aceptar');return;}
      if(c().fase==='bran')direccion.aviso('Te quedan '+Math.max(0,mesa.roguelite.walk.base+mesa.roguelite.walk.bonus-mesa.roguelite.walk.spent)+' pasos');
      return;
    }
    direccion.aviso(a.name+' · Vida '+a.hp+'/'+a.maxHp+' · CD '+a.cd+' · Alcance '+a.alcance);
  }
  async function enviar(op,datos={}){
    if(envio)return;
    envio=true;
    try{return await direccion.mandar('cantera.'+op,{...datos,serie:c().serie});}
    finally{envio=false;}
  }
  function arriesgar(exponer){
    if(c()?.fase!=='riesgo')return;
    woodSound(exponer?'lift':'seat',.3,0,.7);
    return enviar('riesgo',{exponer});
  }
  function fusion(i,p){
    if(c()?.fase!=='fusion'||envio)return;
    if(![4,8].includes(c().dados[i])){direccion.aviso('Elige un d4 o d8');return;}
    origenFusion=p&&tablePoint(p);
    enviar('fusion',{slot:i}).then(ok=>{
      if(!ok)return;
      tone('triangle',270,660,.124,.08);
      tone('sine',780,1090,.18,.04,.05);
    }).finally(()=>{origenFusion=null;});
  }
  function usar(o,punto,p,slots,regresar){
    if(o.id==='furia'&&c().fase==='fusion'){
      if(!p||distance(tablePoint(p),puntoRojo())<view.tile*.32)fusion(o.i);
      else {regresar(o,p);direccion.aviso('Llévalo al d4 de la cazoleta roja');}
      return true;
    }
    if(o.id!=='aporte')return false;
    if(c().fase==='riesgo'){
      const arma=Array.from(dueloFisico.piezas.values()).some(d=>p&&d.tipo==='arma'&&distance(d.centro,p)<Math.max(20,d.r*view.tile*camaraMapa.scale*1.35));
      if(!p||arma||punto?.actor?.id===c().intencion.actor){
        const inicio=p||screenPoint(puntoRojo());
        regresar(o,inicio,arriesgar(true));
      }else{
        regresar(o,p);
        direccion.aviso('Al atacante para exponerte');
      }
    }else if(c().fase==='fusion'){
      const v=p&&tablePoint(p);
      const dado=v&&[...slots.values()].filter(s=>s.id==='furia'&&distance(v,s)<Math.max(s.d,20/camaraMapa.scale)).sort((a,b)=>distance(v,a)-distance(v,b))[0];
      if(dado)fusion(dado.i,p);
      else {if(p)regresar(o,p);direccion.aviso('Toca un dado de Furia');}
    }
    return true;
  }
  function puntoRojo(){
    return dueloFisico.asientoRojo();
  }
  function enCuenco(estado){
    return estado.fase==='riesgo'||estado.fase==='fusion'||(estado.fase==='herida'&&estado.pendientes>0);
  }
  function aporte(piezas,table){
    const espera=table.cantera.fase==='herida';
    if(!enCuenco(table.cantera)&&!dueloFisico.prestado)return;
    piezas.push({...puntoRojo(),id:'aporte',i:3,caras:4,present:true,disabled:espera||!!dueloFisico.prestado,
      caption:espera?'d4 para fusionar · recoge primero la Vida perdida':
        table.cantera.fase==='fusion'?'Fusionar · lleva el d4 a tu reserva':'Exponerse · presta un d4 al atacante'});
  }
  function origen(i){
    const rojo=dueloFisico.origen(i);
    if(rojo)return rojo;
    const p=peanasDirigidas.asiento('bran');
    return p?volumen.mesa({...p,z:p.z+.13*p.tamano}):volumen.pos(puntoRojo().x,puntoRojo().y,.16);
  }
  function titular(a,n){
    const neto=Math.max(0,a.pressure-n);
    const vida=Math.min(rival('bran').hp,Math.floor(neto/heroCD()));
    const rivalAtaca=rival(a.from).name;
    if(n>a.pressure)return 'Defensa '+n+' − '+rivalAtaca+' '+a.pressure+' = '+(n-a.pressure)+' de réplica';
    const diferencia=vida?'−'+vida+' Vida':'Vida intacta';
    return rivalAtaca+' '+a.pressure+' − Defensa '+n+' = '+neto+' · '+diferencia;
  }
  function balance(ultimo){
    const objetivo=rival(ultimo.destino)?.name||'Rival';
    if(ultimo.barrido?.length)return {
      titulo:'Barrido · '+ultimo.barrido.map(t=>rival(t.id)?.name+' −'+t.perdida).join(' · '),
      pista:ultimo.barrido.map(t=>t.presion+' − '+(t.defensa||0)+' de defensa').join('   ·   ')
    };
    const resultado=ultimo.perdida?'−'+ultimo.perdida+' Vida':'CD '+(ultimo.cd||rival(ultimo.destino).cd);
    return {
      titulo:'Bran → '+objetivo+' · Golpe '+ultimo.presion+(ultimo.defensa?' − Defensa '+ultimo.defensa+' = '+Math.max(0,ultimo.presion-ultimo.defensa):'')+' · '+resultado,
      pista:desglosar(ultimo)
    };
  }
  function destino(){
    if(c()?.fase==='bran'&&peanasDirigidas.ocupada)
      return peanasDirigidas.destinos().find(p=>p.id==='bran');
    if(c()?.fase==='replica'){
      const p=mesaRoguelite.replicaFisica()?.cursor;
      if(p){
        const punto=ground(p.x,p.y);
        return {...cell(punto),actor:peanasDirigidas.actorEn(punto)?.id};
      }
    }
  }
  function ruta(){
    const d=destino();
    if(!d)return;
    const b=rival('bran');
    const replica=c().fase==='replica';
    const espacio=String.fromCharCode(65+d.x)+(d.y+1);
    const w=mesa.roguelite.walk;
    const fin=(c().destinos||[]).find(p=>p.x===d.x&&p.y===d.y);
    const quien=mesa.actors.find(a=>!a.defeated&&a.kind==='enemy'&&ocupa(a,d.x,d.y));
    if(replica&&d.actor===mesa.attack.from){
      return {titulo:rival(d.actor).name+' · Réplica',pista:c().contraataque==null?'Fuera del alcance de tu arma.':
        c().contraataque?'Perderá '+c().contraataque+' de Vida.':'El golpe queda por debajo de su CD.'};
    }
    if(d.x===b.x&&d.y===b.y)return {titulo:'Bran · '+espacio,pista:'Suelta aquí para quedarte.'};
    if(c().fase==='umbral')return {titulo:espacio+' · Mover a Bran',pista:fin?'Con la puerta cerrada anda libre.':d.x>=c().velas.puerta.x?'Suéltalo en la puerta para abrirla.':'Hasta ahí no llega.'};
    if(!fin){
      if(quien?.size>=1)return {titulo:quien.name+' · Base '+quien.size+'×'+quien.size,
        pista:'Ocupa toda la base. Deja a Bran en una losa contigua.'};
      const lejos=distancia(d,b)>(replica?mesa.attack.guard-mesa.attack.pressure:w.base+w.bonus-w.spent);
      return {titulo:replica?'Réplica de Bran':'Mover a Bran',pista:lejos?'Faltan pasos para llegar.':'Elige una losa con huellas.'};
    }
    const pasos=n=>n+(n===1?' paso':' pasos');
    const coste=replica?'Desplazamiento de réplica':pasos(w.base+w.bonus-w.spent-fin.pasos)+' después de mover';
    const desde=b.duelos||[],hasta=fin.duelos||[];
    const accion=hasta.length?'Duelo con '+hasta.map(id=>rival(id).name).join(' y '):
      desde.length?'Salir del duelo':'Mover '+pasos(fin.pasos);
    const pesado=hasta.length&&mesa.material.loadout===1;
    return {titulo:espacio+' · '+accion,pista:pesado?coste+' · Sin Crítico ni Barrido.':coste};
  }
  function grupoFuria(indices){
    const rojos=c().dados.filter((n,i)=>n&&indices(i));
    return [...new Set(rojos)].map(n=>{
      const veces=rojos.filter(v=>v===n).length;
      return (veces>1?veces:'')+'d'+n;
    }).join(' + ');
  }
  function elegir(){
    const {fase,intencion:i,pendientes,ultimo}=c();
    const a=rival(mesa.active),b=rival('bran');
    const libres=mesa.pool.filter(d=>d.use==='reserve'||d.use==='ready');
    const ataque=mesa.attack, marcas=mesa.pool.filter(d=>d.use==='aim');
    let titulo='',pista='';
    const camino=ruta();
    if(camino)return camino;
    const noche=globalThis.velasDeMesa?.frase();
    if(noche)return noche;
    if(fase==='riesgo'||fase==='tirada'){
      titulo=a.name+' te ataca · '+i.arma+' · '+i.base+' + '+i.dados+(i.exponer?' + d4':'');
      pista=fase==='riesgo'&&dueloFisico.foco?'Clic para que tire. También puedes arrastrar su dado a Bran.':
        fase==='riesgo'?(c().dados.every(n=>n===12)?'Furia al máximo. Toca su dado para que tire.':'Toca su dado para que tire. Para exponerte, dale el d4 del cuenco rojo.'):
        i.exponer?'El d4 aumenta su golpe. Después será tuyo.':'Lanza contra Bran…';
    }else if(fase==='avance'){
      titulo='Turno del '+a.name.toLowerCase();
      if(ultimo?.origen===a.id&&ultimo.ronda===mesa.round){
        titulo=a.name+' · '+ultimo.presion+' − Defensa '+ultimo.defensa+' · '+(ultimo.perdida?'−'+ultimo.perdida+' Vida':'Vida intacta');
        pista=fraseDeReplica(ultimo)||(ultimo.entrada?'Ganas '+ultimo.entrada+'d4 de Furia':desglosar(ultimo));
      }else pista='Busca su posición…';
    }else if(fase==='herida'){
      const n=c().corazones.length;
      titulo=rival(ultimo.origen).name+' hiere a Bran · −'+n+' Vida'+(ultimo.entrada?' · +'+ultimo.entrada+'d4 de Furia':' · Furia al máximo');
      pista=pendientes?'Toca un corazón. Después fusiona '+(pendientes===1?'el d4 del cuenco.':pendientes+' dados, de uno en uno.'):
        'Toca un corazón o arrástralo a Pérdida'+(n>1?' para recogerlos todos.':'.');
    }else if(fase==='fusion'){
      titulo='Furia llena · '+(pendientes===1?'Fusiona el d4':'Quedan '+pendientes+' fusiones');
      const opciones=[4,8].filter(n=>c().dados.includes(n)).map(n=>'d'+n+' → d'+(n+4));
      pista='Toca el dado que quieres subir o llévale el d4. '+opciones.join(' · ')+'.';
    }else if(fase==='defensa'||fase==='replica'){
      const pre=defensaDeBran.resumen();
      titulo=titular(ataque,ataque.guard+(pre?.dado||0));
      const entrega=dueloFisico.arrastre;
      pista=entrega==='defensa'?'Devuelve tu dado a Acción.':
        entrega==='golpe'?(fase==='replica'?'Sobre Bran renuncias a la réplica.':'Suéltalo sobre Bran para aceptar.'):pre?.dado?'Suelta para defender · CD '+heroCD():
        dueloFisico.foco?(fase==='replica'?'Clic para quedarte y renunciar a la réplica.':
          'Clic para aceptar el golpe o arrastra el dado hasta Bran.'):
        fase==='replica'?(c().contraataque==null?'Fuera de alcance. Lleva tu dado a una losa o toca su ataque para quedarte.':
          c().contraataque?'Dado sobrante al atacante para quitarle '+c().contraataque+' de Vida o a una losa para moverte.':
          'Tu réplica no supera su CD. Mueve el dado a una losa o toca el ataque para quedarte.'):
        !libres.length?'Toca un dado de ataque para aceptar.':
        ataque.guard?'Toca tu dado para retirarlo o el suyo para aceptar.':
        'Acción sobre Bran para defender. Toca un dado del rival para aceptar.';
    }else if(fase==='golpe'){
      const nombre=rival(ataque.to)?.name||'Rival';
      titulo='Bran · '+ataque.weapon+' · Golpe '+ataque.pressure;
      const extra=ataque.rogExtra?.[0],reparto=mesa.barrido;
      if(reparto?.phase==='reparto'){
        const n=reparto.dice.filter(d=>!d.target).length;
        titulo='Barrido · '+reparto.targets.map(id=>rival(id).name+' '+reparto.dice.reduce((s,d)=>s+(d.target===id?d.value:0),0)).join(' · ');
        pista=n===0?'Lleva al menos un dado a cada rival.':n===1?'Lleva el último dado a una peana.':'Reparte los '+n+' dados sueltos entre los rivales.';
      }else if(extra){
        const rojo=ataque.deFuria?.includes(extra.from);
        pista='Tu '+(extra.type==='fury'?'Furia':rojo?'crítico de Furia':'crítico')+' · d'+extra.sides+' se suma al mismo golpe';
      }else if(ataque.autoGuard){
        titulo=nombre+' se defiende · d4 de acero';
        pista='El d4 se resta una vez de tu golpe de '+ataque.pressure+'.';
      }
    }else if(fin()){
      titulo=fase==='victoria'?'Victoria de Bran':'Bran ha caído';
      pista=ultimo?.replica?.perdida?fraseDeReplica(ultimo):ultimo&&ultimo.origen==='bran'?balance(ultimo).titulo:
        ultimo?rival(ultimo.origen).name+' · '+ultimo.presion+' − Defensa '+ultimo.defensa+' · −'+ultimo.perdida+' Vida':'';
    }else{
      const w=mesa.roguelite.walk;
      const pasos=w.base+w.bonus-w.spent;
      const junto=mesa.actors.some(x=>x.kind==='enemy'&&!x.defeated&&distancia(x,b)<=1);
      const mandoble=mesa.material.loadout===1;
      const duelo=!!b.duelos?.length;
      const destinos=mesa.roguelite.furyBoard||[];
      const preparados=[...new Set(destinos.filter(id=>id&&id!=='spent'))];
      const sueltos=grupoFuria(i=>c().sueltas?.[i]);
      titulo=(duelo?'En duelo con '+b.duelos.map(id=>rival(id).name).join(' y '):'Tu turno')+' · '+pasos+(pasos===1?' paso':' pasos');
      if(ultimo?.origen==='bran'&&!marcas.length&&(recoge()||performance.now()<resultadoHasta)){
        ({titulo,pista}=balance(ultimo));
      }else if(mesa.roguelite.potion?.placed&&!c().descarte&&!marcas.length){
        const frasco=mesa.roguelite.potion;
        if(frasco.used)titulo='Bran · +'+frasco.gain+' Vida';
        pista=frasco.used?'Toca el frasco o lleva el d4 a Descarte. Al cinturón para rectificar.':frasco.paid?'Lanza el d4 del frasco.':'Paga con Acción sobre el frasco.';
      }else if(marcas.length){
        const blancos=Array.from(new Set(marcas.map(d=>d.target)));
        const fuerza=blanco=>{
          const accion=marcas.filter(d=>!blanco||d.target===blanco).map(d=>d.value);
          const grupo=grupoFuria(i=>blanco?destinos[i]===blanco:blancos.includes(destinos[i]));
          return accion.join(' + ')+(grupo?' · Furia '+grupo:'');
        };
        if(!mandoble&&blancos.length>1){
          titulo='2 golpes · '+blancos.map(id=>rival(id).name+' '+fuerza(id)).join(' · ');
          pista='Lanza el hacha a uno. El otro conserva sus dados.';
        }else{
          const esBarrido=mandoble&&!duelo&&blancos.length===2;
          titulo=(esBarrido?'Barrido':mandoble&&duelo&&blancos.length>1?'Sin Barrido en duelo':
            rival(blancos[0]).name+' · 1 golpe')+' · Acción '+fuerza();
          const lejos=blancos.map(rival).find(a=>distancia(a,b)>1);
          pista=mandoble&&duelo&&blancos.length>1?'Junta los dados sobre un solo enemigo.':
            lejos?'Acércate al '+lejos.name.toLowerCase()+' o retira sus dados.':
            mandoble&&marcas.length===1&&!mesa.roguelite.strength?'Otro dado de Acción o Fuerza para usar el mandoble.':
            mandoble&&duelo?'Lanza el mandoble sin Crítico ni Barrido. La Furia sí repite.':
            'Lanza el dado del '+(mandoble?'mandoble':'hacha')+' o retira un dado para rectificar.';
        }
      }else if(!libres.length)pista='Puedes moverte o ceder con el pasador de la ficha.';
      else if(preparados.length){
        titulo='Tu Furia → '+preparados.map(id=>rival(id).name+' '+grupoFuria(i=>destinos[i]===id)).join(' · ');
        const cerca=preparados.some(id=>distancia(rival(id),b)<=1);
        pista=!cerca?'Acércate antes de poner el dado de Acción.':
          mandoble&&!mesa.roguelite.strength?'Añade dos dados de Acción para usar el mandoble.':
          'Añade un dado de Acción al rival para atacar.';
      }else if(sueltos)pista='Furia libre ('+sueltos+'). Llévala a un rival para sumarla al golpe.';
      else if(!junto)pista=pasos?'Mueve a Bran junto a un rival.':'Usa Atletismo o cede el turno.';
      else if(duelo)pista=mandoble?'Dos acciones sobre un rival. Sin Crítico ni Barrido.':
        'Lleva un dado de Acción al '+rival(b.duelos[0]).name.toLowerCase()+' para atacar.';
      else pista='Lleva '+(mandoble?'dos dados':'un dado')+' de Acción a un rival adyacente.';
    }
    return {titulo,pista};
  }
  function imprimir(){
    if(!retablo)return;
    const f=c().fase;
    const {titulo,pista}=elegir();
    const nuevo=JSON.stringify([f,titulo,pista,mesa.round,mesa.active,mesa.actors.map(x=>oculto(x)?'?':x.hp)]);
    if(nuevo===firma)return;
    firma=nuevo;
    retablo.dataset.fase=f;
    const alOgro=c().combate==='goblins';
    $('cambiar-cantera').textContent=alOgro?'↔ Ogro':'↔ Goblins';
    $('cambiar-cantera').title='Combate nuevo contra '+(alOgro?'el ogro':'los goblins');
    lista.replaceChildren();
    const ronda=document.createElement(c().ultimo?'button':'b');
    ronda.textContent='Ronda '+mesa.round;
    if(c().ultimo){
      ronda.title='Repasar los últimos golpes';
      ronda.setAttribute('aria-label',ronda.textContent+' · Repasar los últimos golpes');
      ronda.onclick=()=>libreta(true);
    }
    lista.append(ronda);
    for(const a of mesa.actors.slice(1)){
      const reg=document.createElement('span');
      reg.classList.toggle('caido',a.defeated);
      reg.classList.toggle('actual',mesa.active===a.id&&!fin());
      // De quien no se ve no se dice nada. Tampoco que falta alguien.
      if(oculto(a))continue;
      reg.textContent=a.name+' '+a.hp+'/'+a.maxHp+' · CD '+a.cd;
      reg.title=a.name+' · CD '+a.cd+' · '+a.offense+' + '+a.source.equipment[0].damage+' · Alcance '+a.alcance;
      lista.append(reg);
    }
    const texto=$('aviso-cantera');
    const encabezado=document.createElement('strong');
    encabezado.textContent=titulo;
    texto.replaceChildren(encabezado,document.createTextNode(pista));
  }
  function actualizarPista(){
    const f=c()?.fase;
    if(f!=='defensa'&&f!=='replica'&&f!=='bran'&&f!=='riesgo')return;
    const paso=destino();
    const dato=f+'/'+(defensaDeBran.resumen()?.dado||0)+'/'+dueloFisico.arrastre+'/'+dueloFisico.foco?.id+(paso?'/'+paso.x+'/'+paso.y+'/'+paso.actor:'');
    if(ultimoCalculo===dato)return;
    ultimoCalculo=dato;imprimir();
  }
  const recoge=()=>c()?.fase==='bran'&&mesa.rolls.some(r=>r.socket&&!r.mounted&&['Hacha de mano','Mandoble'].includes(r.label));
  const automatico=()=>['avance','tirada'].includes(c()?.fase)||recoge();
  function programar(ms){
    clearTimeout(reloj);
    if(!automatico())return;
    reloj=setTimeout(mover,ms);
  }
  async function mover(){
    if(!automatico())return;
    // También se pueden lanzar los dados desde una vista inclinada.
    // Esperar al final del giro o del agarre, no al cierre de esa cámara.
    if(!tallaBran.activa||document.hidden||envio||guia.open||camaraLibre.ajustando||!suelo()||
       piezasDirigidas.lanzando)return programar(180);
    const serie=c().serie;
    if(c().fase==='avance'||recoge()){
      await enviar(recoge()?'recoger':'avanzar');
      if(c().serie===serie)programar(1100);
    }else{
      const a=c().intencion;
      const ok=piezasDirigidas.tirar({op:'attack',actor:a.actor,target:'bran',item:0,gesture:dueloFisico.lanzamiento(),
        expuesto:a.exponer,alTerminar:()=>{if(c().serie===serie)programar(1250);}});
      if(!ok)programar(1200);
    }
  }
  function recibir(a,prev){
    const antes=prev?.cantera;
    mesa=a;
    globalThis.velasDeMesa?.recibir(a,prev);
    dueloFisico.recibir(a,prev);
    if(a.attack?.autoGuard&&(!prev?.attack?.autoGuard||a.attack.to!==prev.attack.to)){
      alertaHasta=performance.now()+1350;
      setTimeout(()=>{visualDirty=true;},1360);
    }
    if(antes&&c().ultimo?.id!==antes.ultimo?.id&&c().ultimo?.origen==='bran'){
      resultadoHasta=performance.now()+4150;
      clearTimeout(alarma);
      alarma=setTimeout(()=>{imprimir();visualDirty=true;},4180);
    }else if(c()?.fase==='bran'&&antes?.fase==='bran'&&performance.now()<resultadoHasta){
      // Si Bran empieza a preparar otro golpe, mostrar lo que acaba de
      // colocar. Los dados libres del golpe anterior no borran su resultado.
      const colocacion=s=>JSON.stringify([s.roguelite.furyBoard,s.cantera.sueltas]);
      if(colocacion(a)!==colocacion(prev))resultadoHasta=0;
    }
    imprimir();
    if(antes?.serie!==c().serie||antes?.fase!==c().fase)
      programar(c().fase==='avance'&&oculto(rival(mesa.active))?70:recoge()?1650:!antes?265:c().fase==='tirada'?840:
        ['defensa','replica'].includes(antes.fase)?1790:antes.fase==='herida'?650:540);
  }
  function resumen(){
    if(!c())return undefined;
    return {...c(),ronda:mesa.round,
      actores:mesa.actors.map(a=>{
        const p=peanasDirigidas.asiento(a.id)||a;
        return {id:a.id,nombre:a.name,x:a.x,y:a.y,vida:a.hp,cd:a.cd,tamano:p.tamano,base:a.size,duelos:a.duelos,
          asiento:{x:p.x,y:p.y},diametro:2*radius*p.tamano*view.tile*camaraMapa.scale,
          centro:screenPoint(project(p.x,p.y,.13*p.tamano))};
      }),
      fisico:dueloFisico.resumen(),movimiento:mesa.roguelite.walk,
      aporte:enCuenco(c())?screenPoint(puntoRojo()):null,
      guia:guia?.open,...elegir()};
  }
  return {instalar,recibir,encuadrar,repasar:()=>{if(c())imprimir();},usar,origen,aporte,resumen,inspeccionar,arriesgar,aceptar,enviar,actualizarPista,
    puntoDeFusion:()=>origenFusion||puntoRojo(),defensaLista:()=>!document.hidden&&!guia?.open&&performance.now()>=alertaHasta};
})();
