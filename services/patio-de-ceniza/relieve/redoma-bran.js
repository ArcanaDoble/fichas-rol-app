// En mano, sobre la peana, pagada y lanzada son gestos distintos. Sólo
// cambia el estado cuando lo reconoce la sala, también si juegan dos puestos.
const redomaDeBran=(()=>{
  let vuelo=null, pendiente=null;
  const mesa=()=>direccion.estado;
  const actual=()=>mesa()?.roguelite?.potion;
  const lista=p=>!!(p?.placed&&p.paid&&!p.used);
  const origen=t=>({actor:'bran',round:t.round,potionRev:t.roguelite.potionRev||0});
  const ocupado=()=>!!(vuelo||pendiente);
  const aviso=s=>direccion.aviso(s);
  function pedir(action,campos) {
    if(ocupado())return false;
    const t=mesa();
    const solicitud={...origen(t),action,...campos};
    pendiente=solicitud;
    return direccion.mandar('rog.potion',solicitud).then(ok=>{
      if(ok&&action!=='pay')woodSound('seat',.31,0,action==='return'?.86:1.04);
      return ok;
    }).finally(()=>{if(pendiente===solicitud)pendiente=null;visualDirty=true;});
  }
  function pagar(index) {
    const d=mesa()?.pool[index];
    if(!d?.rollId||actual()?.paid)return false;
    return pedir('pay',{index,payment:d.rollId});
  }
  function poner(o,client,regresar) {
    if(ocupado())return regresar(o,client);
    const bloqueo=cambioDeBran.impedimento(mesa());
    if(bloqueo){regresar(o,client);aviso(bloqueo);return;}
    regresar(o,client,pedir('place',{slot:'inv'+o.i}));
  }
  function recoger(o,client,regresar) {
    if(ocupado())return regresar(o,client);
    const dest=tallaBran.destino(client,'potion')||slotAt(client);
    if(!/^inv[0-2]$/.test(dest)){
      regresar(o,client);aviso('Devuélvela al cinturón');return;
    }
    regresar(o,client,pedir('return',{slot:dest}));
  }
  // Soltar despacio en la peana inicia la repetición desde su canto.
  // El impulso del jugador siempre se conserva si ya lanzó el dado.
  function salida(gesto,t) {
    if(Math.hypot(gesto.vx,gesto.vy)>=view.tile*.95)return gesto;
    const a=t.actors.find(x=>x.id==='bran');
    const hasta=ground(gesto.point.x,gesto.point.y);
    if(!a||distance(hasta,a)>.52)return gesto;
    const frasco=tallaBran.curacion.limite(t);
    // Al acercar la cámara a la ficha parte del mapa queda bajo la barra
    // superior. Busca una salida despejada dentro del encuadre del lanzador.
    // Sólo se orienta el impulso inicial. Cannon sigue resolviendo el bote.
    const marco=canvas.getBoundingClientRect();
    const obstaculos=t.actors.filter(v=>!v.hidden&&v.id!=='bran'&&!v.defeated);
    if(frasco)obstaculos.push(frasco);
    for(const d of resultDice()){
      if(d.body&&d.directedId!==t.roguelite.potion.result)obstaculos.push(d.body.position);
    }
    let mejor=-Infinity,dir;
    for(let i=0;i<16;i++){
      const x=Math.cos(i*Math.PI/8),y=Math.sin(i*Math.PI/8);
      const c={x:a.x+x,y:a.y+y};
      if(!valid(c))continue;
      const px=a.x+1.4*x,py=a.y+1.4*y;
      const p=tableScreen(px,py,.15),u=p.x+marco.left,v=p.y+marco.top;
      const borde=Math.min(px+.5,py+.5,columns-.5-px,rows-.5-py);
      const visible=Math.min(u,innerWidth-u,v-48,innerHeight-v)/view.tile;
      let nota=Math.min(1,visible)+Math.min(.6,borde);
      for(const obs of obstaculos)nota-=3*Math.max(0,.82-distance(c,obs));
      if(nota>mejor){mejor=nota;dir=oriented(x,y);}
    }
    if(!dir)return gesto;
    return {...gesto,vx:dir.x*view.tile*1.94,vy:dir.y*view.tile*view.q*1.94};
  }
  function lanzar(gesto,repetir=false) {
    const p=actual();
    if(ocupado()||flight||!p||(!repetir&&!lista(p)))return false;
    if(repetir&&p.adjusted){aviso('Vida ajustada');return false;}
    const intento={...origen(mesa()),op:'rog.heal',sides:4,finish:'amber',roll:p.result};
    vuelo=intento;
    const terminar=()=>{if(vuelo===intento)vuelo=null;visualDirty=true;};
    if(piezasDirigidas.tirar({...intento,cancelar:terminar,alTerminar:terminar},salida(gesto,mesa()))===true)return true;
    terminar();
    return false;
  }
  function soltar(o,client,mano,regresar) {
    const point=tablePoint(client);
    if(!valid(ground(point.x,point.y))||overClassSheet(client)){
      regresar(o,client);aviso('Lanza el d4 al mapa');return;
    }
    const v=mano?.dragged?tableSwipe(mano.samples,performance.now()):{vx:0,vy:0};
    const centro=ground(point.x,point.y+view.tile*view.lift*.51);
    // Mismo tamaño, orientación y velocidad en la mano y al entrar en Cannon.
    const models=[{...centro,z:.51,q:o.q}];
    if(!lanzar({point,...v,models},!!o.guarda))regresar(o,client);
  }
  function repetir(h,gesto,client) {
    const p=actual();
    if(!p?.result||p.result!==h.source?.directedId||p.adjusted||mesa().attack)return false;
    // Un traslado despacio conserva la cara. Soltarlo en Bran también permite
    // repetir con ratón, sin tener que imprimir velocidad a la muñeca.
    const bran=mesaRoguelite.sobreMesa({clientX:client.x,clientY:client.y}).actor?.id==='bran';
    if(!bran&&Math.hypot(gesto.vx,gesto.vy)<view.tile*.95)return false;
    return lanzar(gesto,true);
  }
  function resumen(){
    const t=mesa(),p=t?.roguelite?.potion;
    if(!p)return null;
    const fase=vuelo?'lanzando':t.cantera?.descarte?'descarte':p.used?'vacia':lista(p)?'d4':p.placed?'pago':'frasco';
    return {fase,pagada:!!p.paid,peana:p.placed,vida:p.gain,ajustada:p.adjusted,resultado:p.result};
  }
  return {lista,pagar,poner,recoger,soltar,repetir,ocupado,resumen,
    get enVuelo(){return !!vuelo;},
    get anterior(){return vuelo?.roll;}};
})();
