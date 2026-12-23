// La propia pieza recibe el coste. El dado sigue sobre la funda o junto
// al frasco hasta que la sala confirma el cambio o el pago de la cura.
const cambioDeBran=(()=>{
  let pago=null, fase='', altura=0, ultimo=0;
  const enFunda=id=>handSet(room.bench?.gear?.[id])===1-room.loadout;
  const enMano=id=>handSet(room.bench?.gear?.[id])===room.loadout;
  const cdPrevista=()=>heroCD()+Number(enFunda('shield'))-Number(enMano('shield'));
  const porCobrar=id=>!!pago&&id===pago.id;
  const ocupado=()=>!!pago||redomaDeBran.ocupado()||mesaRoguelite.consultaFicha().vuelo;
  const devolver=()=>{pago=null;fase='';altura=0;visualDirty=true;};

  function elegible(h,mesa){
    if(!tallaBran.activa||h?.kind!=='stock'||!h.source||!mesa?.material||mesa.active!=='bran'||
      mesa.roguelite?.phase!=='turnos'||mesa.attack||ocupado()||drawerProgress>.04)return false;
    const d=mesa.pool[h.index];
    return !!d?.value&&d.rollId===h.source.directedId&&['ready','reserve'].includes(d.use);
  }
  function destino(client){
    const funda=$('spare-mould').parentElement;
    // El puntero y las cajas DOM comparten coordenadas de cliente con zoom.
    // No ampliar hacia la tela de Acción, contigua en escritorio.
    if(!client)return '';
    if((rectHits(funda,client)||rectHits($('coupling'),client,5))&&Object.keys(room.bench.gear).some(enFunda))return 'funda';
    const botella=weaponMat.querySelector('[data-gesto-bran^="potion"]:not([hidden])');
    const pocion=direccion.estado.roguelite?.potion;
    if(!botella||pocion?.paid)return '';
    if(rectHits(botella,client,4))return 'pocion';
    const junto=pocion?.placed&&mesaRoguelite.sobreMesa({clientX:client.x,clientY:client.y}).actor;
    return junto?.id==='bran'?'pocion':'';
  }
  function impedimento(mesa){
    const bran=mesa.actors.find(a=>a.id==='bran');
    if(!bran||bran.hp>=bran.maxHp)return 'Vida completa';
    if(bran.status?.some(s=>s.toLowerCase()==='envenenado'))return 'Envenenado';
    return '';
  }
  function actualizar(){
    const h=heldDie;
    const tomando=h?.moved&&!h.release&&elegible(h,direccion.estado);
    const sitio=tomando?destino(h.latest):'';
    fase=pago?(pago.frasco?'pagoFrasco':'pago'):sitio==='pocion'?'pocion':
      sitio==='funda'?'sobre':tomando&&Object.keys(room.bench.gear).some(enFunda)?'libre':'';
    const ahora=performance.now(),dt=clamp(ahora-ultimo,4,50);ultimo=ahora;
    const tope=fase==='sobre'||fase==='pago'?1:0;
    altura=reduced.matches?0:mix(altura,tope,1-Math.exp(-dt*.025));
    if(Math.abs(tope-altura)<.004)altura=tope;
    else if(!reduced.matches)requestAnimationFrame(()=>{visualDirty=true;});
  }
  function relieve(id){
    if(!altura||!enFunda(id)||tablePieces.has(id)||seatingCards.has(id))return 0;
    return altura*.061;
  }
  function leyenda(){
    if(fase==='libre')return 'Cambiar · 1 dado';
    if(fase==='sobre'||fase==='pago')return 'Empuñar · CD '+cdPrevista();
    return 'En la funda';
  }
  function cobrar(h,client,mesa,api){
    if(!elegible(h,mesa))return false;
    const sitio=destino(client);
    if(!sitio)return false;
    const frasco=sitio==='pocion';
    const bloqueo=frasco&&impedimento(mesa);
    if(bloqueo){api.aviso(bloqueo);return true;}
    const m=h.models[0];
    const entrega={id:h.source.directedId,d:h.source,frasco,origen:{x:m.x,y:m.y,z:m.z,q:m.q.clone()}};
    pago=entrega;visualDirty=true;
    const coste=frasco?redomaDeBran.pagar(h.index):
      api.mandar('loadout',{actor:'bran',loadout:1-mesa.material.loadout,die:h.index,roll:entrega.id});
    Promise.resolve(coste).finally(()=>{if(pago===entrega)devolver();});
    return true;
  }
  function enVuelo(die){
    if(!pago||!tallaBran.activa)return;
    const {d,origen}=pago;
    die(d,origen,d.size,{passive:true});
  }
  function preparar(sig,ant){
    if(!tallaBran.activa||!sig.material||!ant?.material||
       sig.material.loadout===ant.material.loadout||sig.scene?.instance!==ant.scene?.instance)return null;
    const poses=[];
    if(!reduced.matches)for(const id of Object.keys(fittedPieces)){
      if(!(enFunda(id)||enMano(id))||tablePieces.has(id)||benchGrip?.material===id)continue;
      const slot=mountedCardGeometry(id);
      if(!slot)continue;
      const pose=snapshotPose(slot.piece,slot.pocket);
      pose.pos.z+=relieve(id);
      poses.push({id,pose,entra:enFunda(id)});
    }
    return poses;
  }
  function montar(poses){
    if(!poses)return;
    devolver();
    for(const {id,pose,entra} of poses){
      if(!mountedCardGeometry(id))continue;
      seatCardModel(id,pose);
      const trayecto=seatingCards.get(id)?.path;
      if(!trayecto)continue;
      // Las tablillas salientes pasan bajo las entrantes. Sus dados siguen
      // en las mismas cavidades y las dos alturas evitan que se atraviesen.
      trayecto.height+=entra?.33:.035;
      trayecto.raise=.115;
      trayecto.slide=.235;
      trayecto.duration=.475;
    }
    woodSound('seat',.56,0,1.25);
  }
  return {actualizar,relieve,leyenda,cobrar,preparar,montar,porCobrar,enVuelo,impedimento,ocupado,
    get sobre(){return fase==='sobre';},
    get frasco(){return fase==='pocion'||fase==='pagoFrasco';},
    pista:()=>fase==='pocion'?impedimento(direccion.estado)||'Paga la poción':'',
    get pagando(){return !!pago;},
    salida:id=>porCobrar(id)?pago.origen:null,
    resumen:()=>({fase,pideDado:mesaRoguelite.consultaFicha().pago||null,cdPrevista:cdPrevista(),
      enVuelo:[...seatingCards.keys()].filter(k=>enFunda(k)||enMano(k))})};
})();
