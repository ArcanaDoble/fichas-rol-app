// La defensa y la réplica comparten un único dado del puesto. El cuerpo
// conserva su tirada de origen. Sólo gira la cara que se ve sobre la losa.
const replicaDeBran=(()=>{
  let ancla=null, dados=[], entrega=null, alzado=0, ultimo=0, vuelta=null;
  const pendiente=()=>dados.length>0;
  const activa=()=>pendiente() && tallaBran.activa;
  const retiene=id=>activa() && dados.some(d=>d.id===id);
  const enBandeja=lista=>activa()?lista.filter(({i,id})=>!retiene(id??looseDice[i]?.directedId)):lista;

  function recibir(sig,ant,choque){
    if(!tallaBran.ensayo)return false;
    const golpe=sig.attack;
    const siguiente=golpe?.to==='bran' ? golpe.rolls[0] : null;
    const sobran=golpe?.guard-golpe?.pressure;
    const lista=siguiente && sobran>0 && !golpe.rogExtra?.length ? golpe.reactionDice||[] : [];
    const ahora=performance.now();
    const nuevos=[];
    let robo=false;
    for(const entry of lista){
      const i=sig.pool.findIndex(d=>d.rollId===entry.id && d.use==='spent');
      const p=sig.pool[i];
      if(!p||entry.value<1||entry.value>p.value)continue;
      const previo=ancla===siguiente && dados.find(d=>d.id===entry.id&&d.valor===entry.value);
      if(previo){nuevos.push({...previo,i});continue;}
      const salida=choque && choque.d===looseDice[i] && ant?.pool[i]?.rollId===entry.id ? choque : null;
      nuevos.push({id:entry.id,i,valor:entry.value,original:p.value,caras:p.sides,
        desde:salida?.desde,q:salida?.q,inicio:ahora,toco:!salida,pose:null});
      if(salida)robo=true;
    }
    // En salas anteriores al registro de la tirada mantenemos el control previo.
    if(nuevos.reduce((total,d)=>total+d.valor,0)!==sobran)nuevos.length=0;
    for(const viejo of dados){
      if(nuevos.some(d=>d.id===viejo.id))continue;
      const d=looseDice[viejo.i],p=sig.pool[viejo.i];
      if(viejo.pose&&p?.use==='spent'&&p.rollId===viejo.id&&d?.directedId===viejo.id){
        spentTray.arrive(viejo.i,d,viejo.pose,0);
      }
    }
    if(ancla!==siguiente||!nuevos.length){entrega=null;vuelta=null;alzado=0;}
    ancla=siguiente;dados=nuevos;
    return robo && !!dados.length;
  }

  function entregar(h,cursor){
    const token=activa()&&h.anchor===ancla ? {cursor} : null;
    entrega=token;
    return ()=>{if(entrega===token){entrega=null;visualDirty=true;}};
  }
  function explicar(valor){
    if(dados.length===1)return 'El *'+dados[0].original+'* ha girado al *'+valor+'*. Arrastra ese mismo dado al duende para contraatacar o a una loseta para moverte.';
    return 'Te quedan *'+valor+'*. Arrastra '+(dados.length?'cualquiera de los dados junto a Bran':'el excedente')+' al duende para contraatacar o a una loseta para moverte.';
  }
  function radio(d){return d.size||dieSize(d.sides);}
  function centro(c,i){
    if(c.sitios?.[i])return c.sitios[i];
    const desfase=i-(dados.length-1)/2;
    return {x:c.x,y:c.y+desfase*view.tile*.43};
  }
  function tocar(cursor,c){
    if(entrega)return false;
    if(!activa())return Math.hypot(cursor.x-c.x,cursor.y-c.y)<=Math.max(22,c.r+4);
    return dados.some((d,i)=>{
      const p=centro(c,i);
      return Math.hypot(cursor.x-p.x,cursor.y-p.y)<=Math.max(22,view.tile*.234);
    });
  }
  function montar(t,die){
    if(!activa())return;
    const c=mesaRoguelite.replicaFisica();
    if(!c||c.h.anchor!==ancla)return;
    const ahora=performance.now();
    const cursor=c.cursor||entrega?.cursor;
    if(cursor)vuelta={...cursor,t:ahora};
    const tramo=reduced.matches||!vuelta?1:clamp((ahora-vuelta.t)/245,0,1);
    if(tramo===1)vuelta=null;
    const hacia=cursor||(vuelta?{x:mix(vuelta.x,c.x,ease(tramo)),y:mix(vuelta.y,c.y,ease(tramo))}:c);
    const agarrado=c.sujeta||!!entrega;
    const meta=agarrado?1:0;
    const dt=clamp(ahora-ultimo,4,50);ultimo=ahora;
    alzado=reduced.matches?meta:mix(alzado,meta,1-Math.exp(-dt*.032));
    if(Math.abs(meta-alzado)<.002)alzado=meta;
    let animar=alzado!==meta||(!cursor&&!!vuelta);
    for(const [i,pieza] of dados.entries()){
      const d=looseDice[pieza.i];
      if(!d||d.directedId!==pieza.id)continue;
      const base=centro(hacia,i);
      const r=radio(d);
      const u=cursor||!pieza.desde||reduced.matches?1:clamp((ahora-pieza.inicio)/470,0,1);
      const cara=dockedAttitude(d.sides,pieza.valor,false,d.marks||'normal');
      const apoyo=c.sitios?.[i]?.z??(restingHeight(d,cara)+.01);
      const arriba=apoyo+.25*alzado+(cursor?0:.18*Math.sin(Math.PI*tramo));
      const pos=volumen.pos(base.x,base.y-alzado*r*view.tile*.29,arriba);
      let q=cara;
      if(u<1){
        const a=volumen.mesa(pieza.desde);
        const v=u*u*(3-2*u);
        // Primero absorbe el impacto en la peana. El giro termina al apoyar
        // la cara útil sobre el tablero y se oye un único toque de fieltro.
        const giro=clamp((u-.12)/.81,0,1);
        q=feltAttitude(d.sides,pieza.q,true).slerp(cara,giro*giro*(3-2*giro),new C.Quaternion());
        pos.x=mix(a.x,pos.x,v);pos.y=mix(a.y,pos.y,v);
        pos.z=mix(a.z,arriba,v)+.29*Math.sin(Math.PI*u);
        animar=true;
      }
      if(!pieza.toco&&u>=.94){
        pieza.toco=true;
        if(!reduced.matches&&!agarrado)soundOfDie('dice',.49,d.body,d.body,roomDiePan(d.body.position));
      }
      const pt=volumen.screen(pos);
      pieza.pose={...ground(pt.x,pt.y+pos.z*view.tile*view.lift),z:pos.z,q:feltAttitude(d.sides,q,false)};
      const vestir=()=>die(d,{q},r,{point:pos,direct:true,passive:true});
      const colocar=()=>agarrado||u<1||vuelta?t.sobreDecorado(vestir):vestir();
      if(c.sitios?.[i])t.enLosas(colocar);
      else colocar();
    }
    if(animar)requestAnimationFrame(()=>{visualDirty=true;});
  }
  function resumen(){
    return dados.map(({i,caras,original,valor,toco})=>({indice:i,caras,original,valor,apoyado:toco}));
  }
  return {pendiente,activa,retiene,enBandeja,recibir,entregar,explicar,tocar,montar,resumen,
    get entregando(){return !!entrega;}};
})();
