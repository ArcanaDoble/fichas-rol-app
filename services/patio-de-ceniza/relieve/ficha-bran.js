// Una impresión, una tirada y un solo juego de coordenadas por puesto.
const tallaBran = (() => {
  const opciones = new URLSearchParams(location.search);
  const ensayo = opciones.get('ficha') === 'bran';
  const duelo = ensayo && opciones.has('duelo');
  const primero=params=>['furia','retirar','riesgo'].includes(params.get('guia'))||
    (!params.has('guia')&&params.get('inicio')==='ataque');
  const inicio=params=>!params.has('guia')&&params.get('inicio')==='cura'?'cura':primero(params)?'ataque':'defensa';
  const apertura=()=>opciones.has('combate')?{op:'cantera-bran',combate:opciones.get('combate')}:
    opciones.get('furia')==='herida'?{op:'defensa-de-bran'}:
    {op:'furia-de-bran',inicio:inicio(opciones)};
  let repitiendo=false, guia=null;
  if (ensayo) document.documentElement.dataset.ensayo = 'bran';
  const herrajes = crearHerrajesBran();
  const golpe = crearGolpeBran();
  let mesa = null, previa = null;
  const activa = () => ensayo && document.body.dataset.mostrador === 'bran' && camaraLibre.volumen;
  const estado = () => mesa?.roguelite;
  const furia = () => estado()?.fury || 0;
  const carga = () => estado()?.furyBoard?.filter(v=>v&&v!=='spent').length ?? (estado()?.prime?.amount||0);
  const dados = () => (mesa?.pool || []).filter(d=>!d.bankKey);
  // El dedo puede cubrir el dado completo. La ficha libre y el arma de al lado
  // conservan prioridad sobre la tolerancia de la cazoleta.
  function encaje(e,plate,p){
    if(camaraLibre.activa||heldDie||drawerProgress>0||!plate)return null;
    const id=plate.dataset.gear;
    if(!['axe','greatsword'].includes(id))return null;
    const r=frameRect(plate);
    if(p.x<r.x||p.x>r.x+r.w||p.y<r.y||p.y>r.y+r.h)return null;
    let best=null,dist=Math.min((e.pointerType==='touch'?22:14)/camaraMapa.scale,r.w*.46);
    for(let i=0;i<gearSocketCount(id);i++){
      if(!filledGearSocket(id,i))continue;
      const m=gearMount(id,i);
      if(!m)continue;
      const gap=distance(m.screen,p);
      if(gap<dist){best=m;dist=gap;}
    }
    return best;
  }
  function dadoEn(e){
    if(camaraLibre.activa)return -1;
    let best=-1, d=Infinity;
    for (const [i,die] of (mesa?.pool||[]).entries()){
      if(die.use!=='reserve'||!die.value||die.bankKey||!room.reserved.has(i))continue;
      if(transitoDeDados.ocupado(die.rollId))continue;
      const pos=seatPose(i);
      if(!pos)continue;
      const c=tableScreen(pos.x,pos.y,pos.z);
      const dist=Math.hypot(e.clientX-c.x,e.clientY-c.y);
      if(dist<d&&dist<Math.max(e.pointerType==='touch'?22:13,view.tile*.213*camaraMapa.scale)){
        best=i;d=dist;
      }
    }
    return best;
  }
  function lectura(){
    const a = dados();
    const lanzados = a.some(d=>d.value);
    const libres = a.filter(d=>d.value && (d.use==='ready'||d.use==='reserve'));
    return {libres,lanzados};
  }
  function cuenta(){
    const defensa=defensaDeBran.leyenda();
    if(defensa)return defensa;
    // Mantener la suma en el paño y mostrar a su lado únicamente la
    // Vida descontada por la sala. Cero conserva el rebote sin rótulos.
    const resultado=!mesa?.attack&&mesa?.active==='bran'?golpe.resumen():null;
    const n=mesa?.attack?.from==='bran'?mesa.attack.pressure:resultado?.presion;
    if(resultado?.vidaPerdida)return 'Golpe '+n+' · −'+resultado.vidaPerdida+' Vida';
    return n!=null?'Golpe '+n:'';
  }
  function accion(){
    const {libres,lanzados} = lectura();
    const txt = !lanzados ? 'Dados de acción' : 'Acción · '+(cuenta()||libres.length+(libres.length===1?' libre':' libres'));
    const el = $('tray-engraving');
    if(el.textContent !== txt) el.textContent = txt;
  }
  function recibir(table,prev) {
    if(!ensayo){
      if(!table.cantera)dueloFisico.recibirLibre(table);
      return;
    }
    mesa = table;
    if(document.body.dataset.mostrador!=='bran')return;
    if(!prev) {
      document.title='Bran · Velada';
      $('coupling').title='Cambiar de conjunto';
      if(duelo&&direccion.esMaster) instalarDuelo();
      if(opciones.has('detalle')){
        const encuadrar=()=>{
          if(!frameLayout||!activa())return;
          if(guia?.abierta)guia.encuadrar();
          else if(!previa)enfoque();
        };
        requestAnimationFrame(()=>requestAnimationFrame(encuadrar));
      }
      const original=window.render_game_to_text;
      if(original)window.render_game_to_text=()=>{
        const s=JSON.parse(original());
        if(activa()) s.bran={...informe(),...herrajes.resumen(),guia:guia?.lectura(),cantera:canteraBran.resumen()};
        return JSON.stringify(s);
      };
    }
    defensaDeBran.recibir(table,prev);
    herrajes.recibir(table,prev);
    estudioVelada?.ubicacion(table);
    golpe.recibir(table,prev);
    if(typeof huellasDeCombate!=='undefined')huellasDeCombate.recibir(table,prev);
    if(table.cantera)canteraBran.recibir(table,prev);
    else dueloFisico.recibirLibre(table);
    if(activa())accion();
    guia?.recibir(table,prev);
    invalidateClassFace();
  }
  async function repetir(leccion){
    if(repitiendo||!duelo||!direccion.esMaster||heldDie||classFrame.grip||benchGrip)return;
    repitiendo=true;
    try {
      const siguiente=new URL(location.href);
      if(typeof leccion==='string'){
        siguiente.searchParams.set('guia',leccion);
        siguiente.searchParams.set('detalle','1');
      }
      if(opciones.has('movil')){
        const sala=new URLSearchParams(location.hash.slice(1));
        const modo=inicio(siguiente.searchParams);
        const entrada=modo==='defensa'?'':'?inicio='+modo;
        const r=await fetch('/api/salas/'+encodeURIComponent(sala.get('s'))+'/otra-defensa'+entrada,{
          method:'POST',headers:{Authorization:'Bearer '+sala.get('k')},
        });
        if(!r.ok)throw Error();
        const nueva=await r.json();
        siguiente.hash=new URLSearchParams({s:nueva.id,k:nueva.key}).toString();
      }else siguiente.hash='';
      siguiente.searchParams.set('intento',String(Number(opciones.get('intento')||1)+1));
      location.assign(siguiente.href);
    }catch{repitiendo=false;guia?.fallo();direccion.aviso('No se pudo repetir el duelo. Conservas tu mesa actual.');}
  }
  function instalarDuelo(){
    if($('duelo-bran'))return;
    const grupo=document.createElement('div');
    grupo.id='duelo-bran';
    grupo.setAttribute('role','group');
    grupo.setAttribute('aria-label','Prueba de Bran');
    grupo.innerHTML='<button type="button" title="Repetir el duelo en otra mesa (Mayús + R)" aria-label="Repetir duelo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8a8.6 8.6 0 1 1-1 6M5 2v6h6"/><path d="m10 12 2-2 2 2-2 2z"/></svg><span>Repetir</span></button>'+
      '<button type="button" title="Alternar la ficha y la mesa (F)" aria-label="Acercar la ficha"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h20v14H2zm8 0v14m4-9h5m-5 4h3"/><path d="m4 12 2-3 2 3-2 3z"/></svg><span>Ficha</span></button>';
    grupo.firstElementChild.onclick=repetir;
    grupo.lastElementChild.onclick=enfoque;
    const abrir=document.createElement('button');
    abrir.type='button';
    abrir.setAttribute('aria-label','Abrir tutorial de Bran');
    abrir.title='Tutorial paso a paso';
    abrir.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5Q8 3 12 7Q16 3 22 5V19Q16 17 12 21Q8 17 2 19ZM12 7V21"/><path d="M5 9L9 10M5 13L9 14M15 10L19 9M15 14L19 13"/></svg><span>Tutorial</span>';
    grupo.insertBefore(abrir,grupo.lastElementChild);
    abrir.onclick=()=>repetir('furia');
    document.querySelector('.mast').append(grupo);
    document.documentElement.dataset.dueloBran='';
    if(mesa.cantera)return canteraBran.instalar(grupo,abrir,repetir);
    if(opciones.has('guia'))guia=crearGuiaBran({nombre:opciones.get('guia'),directa:!!estado()?.furyBoard,repetir,volver:()=>{
      if(!previa)enfoque();
    }});
  }
  function cerca(c) {
    document.documentElement.toggleAttribute('data-bran-cerca',c);
    const tecla=$('duelo-bran')?.lastElementChild;
    if(tecla){
      tecla.querySelector('span').textContent=c?'Mesa':'Ficha';
      tecla.setAttribute('aria-label',c?'Ver toda la mesa':'Acercar la ficha');
    }
  }
  function informe(){
    const a=lectura();
    return {clase:'Bárbaro',vida:mesa?.actors.find(a=>a.id==='bran')?.hp,furia:furia(),preparada:carga(),turno:mesa?.active,
      talentos:estado()?.talents,golpe:estado()?.strike,reaccion:replicaDeBran.resumen(),pasos:estado()?.walk,cd:heroCD(),
      rojos:estado()?.furyBoard,resultado:estado()?.furyResult,impacto:golpe.resumen(),cuenta:cuenta(),defensa:defensaDeBran.resumen(),cambio:cambioDeBran.resumen(),
      fase:estado()?.phase,accion:a.libres.map(d=>d.value),lanzados:a.lanzados,conjunto:mesa?.material?.loadout||0,
      aceptar:dueloFisico.libre?sendaDeCombate.resumen():undefined};
  }
  function firma(){
    if(!activa())return '';
    return ['bran',heroCD(),room.loadout,cambioDeBran.leyenda(),cuenta(),furia(),carga(),estado()?.phase,estado()?.exposed,mesa?.attack?.to,mesa?.attack?.pressure,mesa?.attack?.guard,$('tray-engraving').textContent,view.portrait,herrajes.firma()].join('/');
  }
  function enfoque(){
    if(!activa()||camaraLibre.activa||heldDie||classFrame.grip||!frameLayout)return;
    const c=camaraMapa;
    if(previa){
      const {scale,target}=previa;
      previa=null;
      cerca(false);
      c.enfocar(scale,target);
      return;
    }
    cerca(true);
    previa={scale:c.scale,target:c.scale===1&&!c.offset.x&&!c.offset.y?null:c.resumen().centro};
    acercar();
  }
  function acercar(){
    const b=frameRect(weaponMat),c=camaraMapa;
    if(mesa?.cantera)return canteraBran.encuadrar(b);
    const hero=mesa?.actors.find(a=>a.id==='bran');
    // Al invitado le llega sólo su asiento, sin los parámetros de la guía.
    // Usar el estado de la mesa para que quepan también la peana y sus rojos.
    const rival=mesa?.actors.find(a=>a.kind==='enemy'&&a.hp!==0);
    if(estado()?.furyBoard&&hero&&rival){
      const alumno=project(hero.x,hero.y,.13),enemigo=project(rival.x,rival.y,.13);
      const inferior=b.y+b.h+frameLayout.apron+9*view.deskScale;
      const superior=Math.min(b.y-48*view.deskScale,Math.min(alumno.y,enemigo.y)-view.tile*.85);
      const izquierda=Math.min(b.x,alumno.x-view.tile*.76,enemigo.x-view.tile*.6);
      const derecha=Math.max(b.x+b.w,alumno.x+view.tile*.72,enemigo.x+view.tile*.67);
      const z=Math.min((view.w-18)/(derecha-izquierda),(view.height-51)/(inferior-superior));
      c.enfocar(z,ground((izquierda+derecha)/2,inferior-view.height/(2*z)));
      return;
    }
    const top=hero?project(hero.x,hero.y,.13).y-view.tile*.55:0;
    const dueloZoom=duelo&&top>0?(view.height-59)/(b.y+b.h+frameLayout.apron-top):Infinity;
    const lateral=view.furniture?.side;
    const limite=b.x+b.w;
    const lado=hero?project(hero.x,hero.y).x:0;
    const z=lateral? Math.min((view.w-16)/(limite-lado+view.tile*1.27),(view.height-72)/(b.h+frameLayout.apron+6*view.deskScale)):Math.min(view.w*.952/b.w,(view.height-92)/(b.h+frameLayout.apron+50*view.deskScale),Math.max(1.05,dueloZoom));
    const offset=view.height/(2*z);
    c.enfocar(z,ground(lateral?limite-(view.w/2-19)/z:b.x+b.w/2,b.y+b.h+frameLayout.apron-offset+(lateral?11/z:2)));
  }
  // El mueble ya está colocado. Antes de pintar, fijar juntos el apoyo
  // de los dados, su zona táctil y la línea entre ambas peanas.
  function reencuadrar(){
    if(previa&&!guia?.abierta&&activa()&&frameLayout&&!camaraLibre.activa&&!heldDie&&!classFrame.grip)
      acercar();
  }
  if(ensayo) window.addEventListener('keydown',e=>{
    if(!activa()||e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target.closest?.('input,textarea,select,dialog,[contenteditable=true]'))return;
    if(guia?.abierta&&['0','f'].includes(e.key.toLowerCase())){
      e.preventDefault();e.stopImmediatePropagation();guia.encuadrar();return;
    }
    if(e.key==='0'){previa=null;cerca(false);}
    if(duelo&&direccion.esMaster&&e.shiftKey&&e.key.toLowerCase()==='r'&&!heldDie&&!classFrame.grip){
      e.preventDefault();e.stopImmediatePropagation();
      void repetir();
      return;
    }
    if(e.key.toLowerCase()!=='f'||camaraLibre.activa)return;
    e.preventDefault();e.stopImmediatePropagation();enfoque();
  },true);
  function leyenda(g,el){
    const c=el.parentElement;
    if(!c.matches('.gear-bay,#mat-action-cradle'))return false;
    const main=c.matches('.gear-bay:not(.sheath)');
    const {libres,lanzados}=lectura();
    const right=c.id==='mat-action-cradle';
    const group=main?'En mano':right?'Acción':cambioDeBran.leyenda();
    const value=main?'CD '+heroCD():right?cuenta()||
      (estado()?.phase==='mesa'&&direccion.esMaster?'Comenzar':lanzados?(libres.length+(libres.length===1?' libre':' libres')):'Sin lanzar'):'';
    const [izq,der]=right&&value.includes(' · −')?value.split(' · '):[group,value];
    herrajes.titulo(g,frameRect(el),izq,der,main,right);
    return true;
  }
  return {
    ensayo,duelo,apertura,reencuadrar,pista:herrajes.pista,
    get activa(){return activa();}, recibir, accion, firma, informe, leyenda, enfoque, dadoEn,encaje,
    impulso:herrajes.impulso,huecoFuria:herrajes.huecoFuria,sobreFuria:herrajes.sobreFuria,apoyoRiesgo:herrajes.apoyoRiesgo,
    huecoCinto:herrajes.huecoCinto,
    sello:herrajes.sello, grabado:herrajes.grabado, riesgo:herrajes.riesgo,
    impacto:golpe,curacion:herrajes.curacion,
    montar(args){accion();herrajes.montar(args);},
    huecos:herrajes.huecos, enMesa:herrajes.enMesa, destino:herrajes.destino, rotularEquipo:herrajes.rotularEquipo,
    perfil:(r,u)=>activa()?herrajes.perfil(r,u):null,
  };
})();
