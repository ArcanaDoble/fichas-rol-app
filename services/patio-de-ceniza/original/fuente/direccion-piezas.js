// La sala guarda qué pieza es y qué cara salió. La mesa que lanza lee esa
// cara del cuerpo de Cannon después de asentarse, igual que en la práctica.
const piezasDirigidas=(()=>{
  const porId=new Map(),porEnviar=new Map(),asentamientos=new Map(),pendientes=new Set();
  const soltandoEnPano=new Map();
  const monedas=new Map(),recogidas=new Map(),soltandoOro=new Map();
  let otraMoneda=null;
  let mesa=null,lanzamiento=null,materialAplicado=null,choque=null,esperaDefensa=null;
  let ultimoPasoAutomatico=null,cambioLocal=null;
  const entidad=id=>mesa?.actors.find(a=>a.id===id);
  const puedeBran=()=>!!entidad('bran')&&(direccion.esMaster||mesa?.seat==='bran'&&entidad('bran').controlledBy?.includes('player'));
  const controlaMano=()=>!!mesa&&(direccion.esMaster||!!entidad(mesa.seat)&&direccion.puedeMover(entidad(mesa.seat)));
  const lanzandoAccion=i=>lanzamiento?.op==='actionDie'&&lanzamiento.index===i;
  const caras=[4,6,8,10,12,20],acabados={4:'rust',6:'ivory',8:'jade',10:'amber',12:'lapis',20:'obsidian'};
  const aviso=texto=>{direccion.aviso(texto);return false;};
  const entero=(s,v)=>s===10&&v===0?10:v;
  const igual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const apoyo=a=>Math.max(1,Math.floor(a.size||1));
  const centro=a=>({x:a.x+(apoyo(a)-1)/2,y:a.y+(apoyo(a)-1)/2});
  function alcance(a,b){
    return Math.max(0,b.x-a.x-apoyo(a)+1,a.x-b.x-apoyo(b)+1,b.y-a.y-apoyo(a)+1,a.y-b.y-apoyo(b)+1);
  }
  function orientacion(d,q){return physicalDieAttitude(d.sides,q,view.portrait);}
  function pose(d,p=d.body.position,q=d.body.quaternion){
    const r=orientacion(d,q);
    const chest=d.chestAnchor&&bancoDados.anchor(p);
    const sheet=!chest&&markerAnchor(d,p,true);
    return {x:p.x,y:p.y,z:p.z,q:[r.x,r.y,r.z,r.w],...(sheet?{sheet}:chest?{chest}:{})};
  }
  function aplicarPose(d,p){
    const b=d.body;
    d.cardRide=null;d.marker=p.sheet||null;d.onWood=!!p.chest||!!d.marker||!valid(p);d.sheet=null;d.markerPending=!!d.marker;
    d.tablePlaced=true;b.collisionFilterMask=d.onWood?~2:-1;
    d.chestAnchor=p.chest||null;d.chestBase=d.chestAnchor?bancoDados.location(d.chestAnchor):null;
    b.position.set(d.chestBase?.x??p.x,d.chestBase?.y??p.y,p.z);
    if(d.marker&&restoreMarker(d,d.marker)){d.markerPending=false;d.markerLayout=markerLayout(d.marker);}
    b.quaternion.copy(orientacion(d,new C.Quaternion(...p.q)));
    b.previousPosition.copy(b.position);b.interpolatedPosition.copy(b.position);
    b.previousQuaternion.copy(b.quaternion);b.interpolatedQuaternion.copy(b.quaternion);
    b.velocity.setZero();b.angularVelocity.setZero();b.force.setZero();b.torque.setZero();
    b.angularFactor.set(0,0,1);b.aabbNeedsUpdate=true;b.updateInertiaWorld(true);b.tableSupport=null;
    if(b.position.z>restingHeight(d,b.quaternion)+.026)b.wakeUp();
    else b.sleep();
    settlingDice.delete(d);d.stamp=null;
  }
  function sacar(d){
    if(!d)return;
    if(heldModelFor(d))clearHand();
    settlingDice.delete(d);tableDiceBodies.delete(d);removeBody(d.body);
    if(d.key&&gearDiceOnTable.get(d.key)===d)gearDiceOnTable.delete(d.key);
  }
  function accion(r){return (r.label==='Acción'||r.label==='Reserva personal')&&r.actor===(direccion.esMaster?'bran':mesa?.seat);}
  function acabado(r){return r.finish|| (r.critical?'critical':r.socket?fittedGear[r.socket.split('/')[0]]?.finish||'steel':accion(r)?stockFinish(mesa.pool.findIndex(d=>d.rollId===r.id)):acabados[r.sides]||'steel');}
  function crear(r,i){
    const gear=r.socket?.split('/');
    let d=gear&&fittedGear[gear[0]]?physicalGearDie(gear[0],Number(gear[1])):null;
    if(!d){
      const size=dieSize(r.sides),finish=acabado(r);
      d={sides:r.sides,finish,size,body:diceBody(r.sides,finish,size,.34)};
    }
    if(!r.pose){
      const q=dockedAttitude(r.sides,r.sides===10&&r.value===10?0:r.value,view.portrait);
      const c=centro(entidad(r.actor)||{x:2,y:1});
      d.body.position.set(clamp(c.x+((i%3)-1)*.53,0,columns-1),clamp(c.y+.67+Math.floor(i%6/3)*.53,0,rows-1),restingHeight(d,q));d.body.quaternion.copy(q);
    }
    return d;
  }
  function identificar(d,r){
    d.directedId=r.id;d.value=r.value;d.use=r.label;d.pressureLeft=r.value;d.resultKey='mesa:'+r.id;
    if(accion(r)){delete d.owner;d.index=mesa.pool.findIndex(p=>p.rollId===r.id);}
    else{delete d.index;d.owner={id:r.actor,name:entidad(r.actor)?.name||r.name};}
    if(r.socket){d.key=r.socket;d.body.tableGear=r.socket;}
  }
  function atracar(d,r){
    if(!gearDiceOnTable.has(d.key))return;
    const v=diePose(d),[id,n]=r.mounted.split('/');
    if(id===d.key.split('/')[0]&&fittedGear[id]){
      seatGearDie({socketKey:d.key,source:d,models:[{...v,q:v.q.clone()}]}, {id,n:Number(n)});
    }else removeGearResult(d.key);
  }
  function actualizarDados(ant,sig,priorAnchors=room.dice.map(d=>d.position)){
    // Un arma conserva su dado físico desenganche tras desenganche. Las
    // entradas anteriores del libro de tiradas no crean piezas adicionales.
    const ultimos=new Map(),pool=new Set(sig.pool.map(d=>d.rollId));
    for(const r of sig.rolls)if(r.socket)ultimos.set(r.socket,r.id);
    const visibles=sig.rolls.filter(r=>(!accion(r)||pool.has(r.id))&&(!r.socket||r.id===ultimos.get(r.socket)));
    const vivos=new Set(visibles.map(r=>r.id)),antes=new Map((ant?.rolls||[]).map(r=>[r.id,r]));
    for(const [id,d] of porId)if(!vivos.has(id)){
      if(ant&&sig.discarded?.includes(id)&&!ant.discarded?.includes(id))bancoDados.remoteDiscard(d);
      if(!lanzamiento?.dados?.includes(d))sacar(d);
      porId.delete(id);pendientes.delete(id);
    }
    for(const [i,r] of visibles.entries()){
      if(!caras.includes(r.sides))continue;
      let d=porId.get(r.id);
      const local=porEnviar.get(r.castKey);
      if(!d){
        const modelo=local?.dados.shift();
        d=modelo||crear(r,i);porId.set(r.id,d);
      }
      identificar(d,r);
      d.inSpent=Number.isFinite(r.trayX);
      if(local?.colocada&&!asentamientos.has('dado:'+r.id))asentamientos.set('dado:'+r.id,{d,t:0,p:local.colocada});
      const previo=antes.get(r.id),cambio=!previo||!igual(r.pose,previo.pose)||r.mounted!==previo.mounted;
      if(lanzamiento?.dados?.includes(d)&&r.castKey!==lanzamiento.clave||heldModelFor(d)){pendientes.add(r.id);continue;}
      if(d.inSpent&&!spentTray.isDeparting(r.id)){
        d.chestAnchor=d.chestBase=null;d.cardRide=null;d.marker=null;d.markerPending=false;d.sheet=null;
        if(r.socket&&!gearDiceOnTable.has(r.socket))keepGearResult(r.socket,d);
        removeBody(d.body);tableDiceBodies.delete(d);settlingDice.delete(d);continue;
      }
      if(r.mounted){d.chestAnchor=d.chestBase=null;d.cardRide=null;atracar(d,r);continue;}
      if(r.pose&&(cambio||pendientes.has(r.id))&&!asentamientos.has('dado:'+r.id)){
        if(settlingDice.has(d)){pendientes.add(r.id);continue;}
        aplicarPose(d,r.pose);
      }
      pendientes.delete(r.id);
      if(r.socket&&!gearDiceOnTable.has(r.socket))keepGearResult(r.socket,d);
    }
    looseDice=sig.pool.map(p=>porId.get(p.rollId));
    // Una cara en la niebla puede faltar aunque la mano siga numerada.
    for(let i=0;i<looseDice.length;i++)if(!looseDice[i])delete looseDice[i];
    for(const i of [...room.reserved]){
      if(!sig.pool[i]||ant&&ant.pool[i]?.rollId!==sig.pool[i].rollId){
        room.reserved.delete(i);stopReserveMotion(i);
      }
    }
    const settled=sig.pool.some((p,i)=>p.feltRest&&!igual(p.feltRest,ant?.pool[i]?.feltRest));
    for(const [i,p] of sig.pool.entries()){
      const d=looseDice[i],previous=ant?.pool[i];
      const pendiente=soltandoEnPano.get(i);
      const local=pendiente&&pendiente.round===sig.round&&pendiente.roll===(p.rollId??null);
      const newRest=!local&&p.feltRest&&settled;
      const newPosition=!local&&p.position&&(!priorAnchors[i]||distance(p.position,priorAnchors[i])>.0001);
      if(!d){
        room.reserved.delete(i);room.selected.delete(i);stopReserveMotion(i);
        if(!p.value&&!p.bankKey&&!(heldDie?.kind==='fresh'&&heldDie.index===i)&&(newRest||newPosition)){
          reserveCloth.applyRest(i,true);
        }
        continue;
      }
      if(masterPrototype&&p.use==='spent'&&previous?.rollId===p.rollId&&previous.use!=='spent'&&!repartoMesa.contiene(sig,p.rollId)){
        const impact=choque?.d===d;
        const start=impact?choque.destino:room.reserved.has(i)?seatPose(i):diePose(d);
        spentTray.arrive(i,d,start,impact?.22:0);
      }
      if(p.use==='reserve'||p.use==='spent'&&!spentTray.isDeparting(p.rollId)){d.chestAnchor=d.chestBase=null;d.cardRide=null;d.sheet=null;d.marker=null;d.markerPending=false;}
      if(p.use==='reserve'){
        if(!room.reserved.has(i)){
          const origin=(masterPrototype&&spentTray.originFor(d))||bancoDados.originFor(p.placement);
          parkPlayerDie(i);if(origin&&!p.feltRest)settleInReserve(i,origin);
        }else if(heldDie?.source!==d&&(newRest||newPosition)){
          reserveCloth.applyRest(i,false);
        }
      }else{room.reserved.delete(i);stopReserveMotion(i);}
      if(p.use==='aim')room.selected.add(i);else room.selected.delete(i);
      if(p.use==='spent'&&!spentTray.isDeparting(p.rollId)&&!repartoMesa.contiene(sig,p.rollId)){removeBody(d.body);tableDiceBodies.delete(d);}
    }
  }
  function aplicarTablilla(key,estado){
    const piedra=key.startsWith('vida'),slot=estado.slot??'table',p=estado.pose;
    const nodo=piedra?lifeNodes[Number(key.slice(4))]:fittedPieces[key];
    if(nodo){nodo.hidden=!!estado.concealed;nodo.inert=!!estado.concealed;}
    if(piedra)room.bench.stones[Number(key.slice(4))]=slot==='life'?(estado.lifeIndex??Number(key.slice(4))):slot;
    else{
      room.bench.gear[key]=slot;
      if(isAxe(key)&&handSet(slot)>=0)room.bench.axeHomes[key]=slot;
      const suministro=fittedGear[key]?.supply;
      if(suministro){
        const dentro=slot.startsWith('inv');
        bagCounts[suministro]=dentro?1:0;
        if(dentro)inventorySlots[Number(slot[3])]?.append(bagButtons[suministro]);else bagButtons[suministro].remove();
      }
    }
    if(slot!=='table'||estado.concealed){removeTablePiece(key);return;}
    if(!p)return;
    const piece=addTablePiece(key,p,p.z??.09),b=piece.body;
    b.position.set(p.x,p.y,p.z??piece.dim[2]/2+.005);
    if(p.q)b.quaternion.set(...p.q);else b.quaternion.setFromEuler(0,0,p.angle||0);
    b.velocity.setZero();b.angularVelocity.setZero();b.localPieceDrop=false;b.updateAABB();
    if(b.aabb.lowerBound.z>.026)b.wakeUp();
    else b.sleep();
    piece.hidden=false;piece.provisional=false;
  }
  function cargarMaterial(mat,forzar=false){
    if(!mat||!room?.bench?.gear)return;
    let sucio=false;
    if(!cambioLocal&&Number.isInteger(mat.loadout)&&mat.loadout!==room.loadout){room.loadout=mat.loadout;sucio=true;}
    for(const [grupo,lista] of [['gear',mat.gear||{}],['stones',mat.stones||{}]]){
      for(const [id,estado] of Object.entries(lista)){
        if(!estado)continue;
        const key=grupo==='stones'?'vida'+id:id;
        if(benchGrip?.material===key||asentamientos.has(key))continue;
        if(!forzar&&igual(estado,materialAplicado?.[grupo]?.[id]))continue;
        aplicarTablilla(key,estado);sucio=true;
      }
    }
    materialAplicado=mat;
    if(sucio){tableLayoutChanged();reconcileStones(false);}
  }
  function dejarEscenario(){
    if(heldDie)clearHand();
    if(benchGrip)clearBenchGrip();
    if(lootGrip)cancelLootGrip(false);
    for(const item of monedas.values())borrarOro(item);
    monedas.clear();recogidas.clear();soltandoOro.clear();otraMoneda=null;cambioLocal=null;bagCounts.oro=0;
    if(flight){
      for(const d of flight.dice)removeBody(d.body);
      flight=null;
    }
    lanzamiento?.cancelar?.();lanzamiento=null;choque=null;esperaDefensa=null;
    for(const d of porId.values())sacar(d);
    for(const k of [...tablePieces.keys()])removeTablePiece(k);
    porId.clear();porEnviar.clear();asentamientos.clear();pendientes.clear();
    soltandoEnPano.clear();clearGearDice();resetReserveMotions();room.reserved.clear();room.selected.clear();
    looseDice=[];materialAplicado=null;
    setBagOpen(false,false);
    tableLayoutChanged();
  }
  function actualizar(ant,sig){
    if(!sig||!room?.bench?.gear)return;
    if(ant&&(ant.scene?.instance!==sig.scene?.instance||ant.material&&!sig.material)){
      dejarEscenario();ant=null;
    }
    mesa=sig;
    if(!ant||ant.round!==sig.round){
      resetReserveMotions();room.reserved.clear();room.selected.clear();clearBenchIntent();
    }
    room.round=sig.round;room.turn=sig.active==='bran'?'hero':'foe';room.heroEnded=sig.active!=='bran';
    const bran=entidad('bran');
    if(bran&&sig.material){
      if(bran.maxHp!==heroMax)adaptarVida(bran.maxHp);
      room.heroHP=bran.hp;room.steps=bran.steps??room.steps;
    }
    const priorAnchors=room.dice.map(d=>d.position);
    room.dice=sig.pool.map(p=>({s:p.sides,value:p.value,spent:p.use==='spent',position:p.position,feltRest:p.feltRest,bankKey:p.bankKey,finish:p.finish}));
    room.phase=sig.pool.some(p=>!p.bankKey&&p.value)?'turn':'round';
    room.pending=null;room.result=sig.note||'';
    const golpe=ant?.attack;
    const parada=golpe?.to==='bran'&&(!sig.attack||sig.attack.to==='bran'&&sig.attack.guard>golpe.guard);
    if(parada){
      const i=sig.pool.findIndex((p,i)=>p.use==='spent'&&ant.pool[i]?.use!=='spent'),d=looseDice[i];
      if(d){
        const v=esperaDefensa?.i===i?esperaDefensa.pose:room.reserved.has(i)?seatPose(i):diePose(d);
        const cuerpo=tokenSupports.get('bran')?.position||centro(bran);
        const contra=golpe.rolls.map(id=>porId.get(id)).filter(Boolean);
        const diana=contra.sort((a,b)=>distance(a.body.position,cuerpo)-distance(b.body.position,cuerpo))[0];
        choque={d,desde:{x:v.x,y:v.y,z:v.z},q:v.q.clone(),destino:diana?.body.position.clone()||{...cuerpo,z:.18},diana,t:0,toco:false,valor:d.value};
        esperaDefensa=null;
      }
    }
    actualizarDados(ant,sig,priorAnchors);if(sig.material)cargarMaterial(sig.material);cargarOro(ant?.loot,sig.loot);
    visualDirty=true;paintHud();
  }
  function resultados(){
    const loose=[...porId.values()].filter(d=>d!==heldDie?.source&&(spentTray.isDeparting(d.directedId)||
      !d.inSpent&&!d.key&&(d.index==null||repartoMesa.contiene(mesa,d.directedId))));
    for(const pending of porEnviar.values())if(pending.colocada)loose.push(...pending.dados);
    return loose;
  }
  function suelto(d){
    if(!d?.directedId||!mesa||lanzamiento||mesa.attack||d.inSpent||d.sweepSeated)return null;
    const r=mesa.rolls.find(r=>r.id===d.directedId);
    if(!r||r.mounted||r.trayX!=null||!direccion.esMaster&&r.actor!==mesa.seat)return null;
    const pool=mesa.pool.find(p=>p.rollId===r.id);
    return pool&&(pool.use!=='ready'||pool.talentCost)?null:r;
  }
  function soltarPunado(h,client,gesture){
    const center=ground(gesture.point.x,gesture.point.y);
    if(!valid(center)||overClassSheet(client)||bancoDados.at(gesture.point)||flight||lanzamiento){
      h.id=null;h.releasing=false;heldDie=h;bancoDados.prepareHandful(h,false);return;
    }
    const models=h.models,dice=models.map(m=>m.piece),clave=claveSuministro();
    const actor=direccion.esMaster?'bran':mesa.seat;
    const job=lanzamiento={op:'handful',actor,clave,sockets:[],dados:dice};
    const round=mesa.round,placed=Math.hypot(gesture.vx,gesture.vy)<view.tile*.95;
    function publish(positions){
      if(lanzamiento!==job)return;
      const entries=models.map((m,i)=>{
        const d=m.piece,r=m.originRoll;
        return {...(r?{roll:r.id,previousCast:r.castKey,previousPose:r.pose}:{specimen:d.bankEntry.key}),
          pose:positions[i],value:entero(d.sides,d.value)};
      });
      porEnviar.set(clave,{dados:models.filter(m=>!m.originRoll).map(m=>m.piece)});
      direccion.mandar('handful',{actor,round,placed,castKey:clave,dice:entries}).then(ok=>{
        if(lanzamiento!==job)return;
        lanzamiento=null;porEnviar.delete(clave);
        for(const [i,d] of dice.entries()){
          const current=mesa.rolls.find(r=>r.id===d.directedId);
          if(!ok){
            if(current){identificar(d,current);if(current.pose)aplicarPose(d,current.pose);}
            else sacar(d);
          }else if(placed&&current)asentamientos.set('dado:'+current.id,{d,t:0,p:positions[i],actor:current.actor});
        }
        visualDirty=true;paintHud();direccion.movimientoAhora();
      });
    }
    if(!placed){
      fling(dice.map(d=>({sides:d.sides,finish:d.finish,gearDie:d})),gesture,()=>publish(dice.map(d=>pose(d))),0);
    }else{
      // Deja espacio entre los dados y conserva el puñado dentro del marco.
      const offsets=models.map(m=>({x:m.dx*1.48,y:m.dy*1.48}));
      const axis=k=>clamp(center[k],-.20-Math.min(...offsets.map(v=>v[k])),
        (k==='x'?columns:rows)-.80-Math.max(...offsets.map(v=>v[k])));
      const x=axis('x'),y=axis('y');
      const positions=models.map((m,i)=>{
        const d=m.piece,at=tableClient(x+offsets[i].x,y+offsets[i].y);
        const rest=placeActionDie({source:d,models:[m]},at,false);
        return pose(d,rest);
      });
      publish(positions);
    }
    direccion.movimientoAhora();visualDirty=true;
  }
  function dadosEnTransito(){return lanzamiento?.dados||[];}
  function adaptarVida(max){
    if(!Number.isInteger(max)||max<1||max>99)return;
    heroMax=max;
    while(lifeNodes.length<max)prepararLosetaVida(lifeNodes.length);
    while(lifeNodes.length>max){
      const id='vida'+(lifeNodes.length-1);removeTablePiece(id);
      const pieza=storedTablePieces.get(id);if(pieza)removeBody(pieza.body);storedTablePieces.delete(id);
      lifeNodes.pop().remove();lifeSeats.pop().remove();
    }
    room.bench.stones.length=max;
    const seatWidth=masterPrototype?'--life-cell':'--slab-vida-w';
    Object.assign($('life-stones').style,{display:max<=8?'':'grid',gridTemplateColumns:max<=8?'':'repeat(8,var('+seatWidth+'))'});
    // Las ampliaciones de Vida se apilan en los ocho encajes del soporte.
    lifeSeats.forEach((asiento,i)=>{
      asiento.style.gridColumn=max<=8?'':String(i%8+1);
      asiento.style.gridRow=max<=8?'':'1';
      asiento.style.translate=max<=8?'':'0 -'+Math.min(4,Math.floor(i/8))*1.5+'px';
    });
    lifePainted=-1;tableLayoutChanged();
  }
  function dado(key){return porId.get(key.slice(5));}
  function tiradaDe(item){
    return Array.from(String(item?.damage||'').matchAll(/(\d*)\s*d(20|12|10|8|6|4)\b/gi)).flatMap(m=>Array(Math.min(12,Number(m[1])||1)).fill(Number(m[2]))).slice(0,12);
  }
  function tirar(opts,gesto){
    if(!mesa||flight||lanzamiento)return aviso('Espera a que los dados se asienten.');
    const a=entidad(opts.actor||'bran'),op=opts.op;
    const anchor=op==='guard'?opts.anchor??mesa.attack?.rolls[0]:null;
    if(!a||!direccion.puedeMover(a))return aviso('Esta ficha está bajo el control del máster.');
    if(op==='actionDie'&&mesa.attack)return aviso('Termina el golpe antes de volver a lanzar ese dado.');
    if(op==='attack'){
      const blanco=entidad(opts.target);
      if(mesa.attack||!blanco||a.defeated||blanco.defeated||a.hidden||blanco.hidden)return aviso('El golpe necesita dos fichas reveladas y en pie.');
      if(a.id==='bran'){
        opts={...opts,gear:opts.gear||equippedWeapon()};
        if(!opts.gear||!handWeapons().includes(opts.gear))return aviso('Equipa el arma en una mano de Bran.');
        if(alcance(a,blanco)>1)return aviso('Fuera de alcance. Acerca la peana de Bran al objetivo.');
        const cost=fittedGear[opts.gear].cost-(opts.gear==='greatsword'&&mesa.roguelite?.strength===blanco.id?1:0);
        const barrido=opts.gear==='greatsword'&&repartoMesa.permiteLanzar(mesa,blanco.id);
        if(!barrido&&mesa.pool.filter(p=>p.use==='aim'&&p.target===blanco.id).length<cost)return aviso(cost===2?'Deja dos dados de acción sobre uno o dos rivales al alcance del Mandoble.':'Deja primero un dado de acción sobre el rival.');
      }
    }
    if(op==='guard'&&(!mesa.attack||mesa.attack.rolls[0]!==anchor||mesa.attack.to!==a.id||mesa.attack.enemyGuard))return aviso('La ficha no tiene una defensa pendiente.');
    const gear=opts.gear,perfil=fittedGear[gear];
    let sockets=opts.sockets||[];
    if(op==='attack'&&gear)sockets=Array.from({length:gearSocketCount(gear)},(_,i)=>socketKey(gear,i));
    let sides;
    if(op==='attack'&&!gear){
      const lista=[...(a.source?.equipment||[]),...(a.source?.abilities||[])];
      sides=tiradaDe(lista[opts.item??0]);if(!sides.length&&Array.isArray(opts.sides))sides=opts.sides;
    }else sides=gear?sockets.map(()=>perfil.sides):Array.isArray(opts.sides)?opts.sides:[opts.sides||4];
    if(!sides?.length||sides.some(s=>!caras.includes(s)))return aviso('Este efecto se resuelve con una tirada libre del estuche.');
    const specs=sides.map((sides,i)=>{
      const key=sockets[i],data=key?physicalGearDice.get(key)||physicalGearDie(gear,Number(key.split('/')[1])):null;
      const finish=data?.finish||opts.finish||(opts.critical?'critical':acabados[sides]);
      if(key){settlingDice.delete(data);tableDiceBodies.delete(data);removeGearResult(key);}
      return {sides,finish,gearDie:data||undefined,owner:op==='actionDie'?null:{id:a.id,name:a.name}};
    });
    const origen=op==='attack'?entidad(opts.target):a;
    const impulso=gesto||opts.gesture||(opts.client?{point:tablePoint(opts.client),vx:opts.velocity?.x||0,vy:opts.velocity?.y||0}:tableGesture(centro(origen)));
    const clave=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,10);
    const job=lanzamiento={op,actor:a.id,index:opts.index,clave,sockets,dados:null,privado:!!opts.privado,cancelar:opts.cancelar};
    const previas=new Map();
    for(const d of [...visibleStock(),...resultados(),...gearOnMap()]){
      if(d.directedId&&d.directedId!==opts.roll&&!sockets.includes(d.key))previas.set(d,pose(d));
    }
    fling(specs,impulso,(values,dados)=>{
      if(lanzamiento!==job)return;
      const mando={actor:a.id,faces:values.map((v,i)=>entero(sides[i],v)),poses:dados.map(d=>pose(d)),castKey:clave};
      if(sockets.length)mando.sockets=sockets;
      if(gear)mando.gear=gear;
      if(op==='attack')Object.assign(mando,{target:opts.target,item:opts.item??0});
      if(op==='free'||op==='guard')mando.sides=sides[0];
      if(op==='guard')mando.anchor=anchor;
      if(op==='actionDie')Object.assign(mando,{index:opts.index,round:opts.round,roll:opts.roll,fromUse:opts.fromUse});
      if(op==='rog.extra')Object.assign(mando,{anchor:opts.anchor,rolled:opts.rolled});
      if(opts.critical)mando.critical=true;
      const contactos=[];
      for(const [d,antes] of previas){
        if(porId.get(d.directedId)!==d||heldDie?.source===d)continue;
        const despues=pose(d);
        if(Math.hypot(antes.x-despues.x,antes.y-despues.y,antes.z-despues.z)>.022||despues.q.some((n,i)=>Math.abs(n-antes.q[i])>.035)){
          contactos.push({roll:d.directedId,pose:despues});
        }
      }
      if(contactos.length)mando.contacts=contactos.slice(0,12);
      porEnviar.set(clave,{dados:[...dados]});
      if(opts.recibir){opts.recibir(mando);lanzamiento=null;}
      const done=opts.recibir?new Promise(res=>setTimeout(res,1500)):direccion.mandar(op,mando);
      Promise.resolve(done).catch(()=>{}).finally(()=>{
        porEnviar.delete(clave);
        if(lanzamiento===job)lanzamiento=null;
        // Un arma vuelve a quedar disponible si se anuló el ataque mientras volaba.
        if(!mesa?.rolls.some(r=>r.castKey===clave))for(const d of dados)if(!d.directedId||!porId.has(d.directedId))sacar(d);
        tableLayoutChanged();paintHud();
      });
    },['attack','guard','rog.extra','actionDie'].includes(op)?0:undefined);
    job.dados=flight.dice;
    for(const d of job.dados){if(op==='actionDie')d.index=opts.index;else d.owner={id:a.id,name:a.name};}
    paintHud();tableLayoutChanged();return true;
  }
  function lanzarAccion(i,gesto){
    const p=mesa?.pool[i];
    if(!p||!controlaMano())return false;
    return tirar({op:'actionDie',actor:direccion.esMaster?'bran':mesa.seat,index:i,sides:p.sides,finish:stockFinish(i),
      round:mesa.round,roll:p.rollId||null,fromUse:p.use},gesto);
  }
  function tirarReglamento(caras,options={}){
    return new Promise(resolve=>{
      if(!tirar({...options,op:'reglamento',sides:caras,recibir:resolve,cancelar:()=>resolve(null)}))resolve(null);
    });
  }
  function planos(die,actor,index){
    const c=centro(actor),r=Math.max(.34,actor.size*.39)+die.size+.06;
    const a=1.05+(index-1)*.72;
    return boardDiePosition({x:c.x+r*Math.cos(a),y:c.y+r*Math.sin(a)},die);
  }
  function resolverActor(client){
    if(rectHits(weaponMat,client)||drawerPointHits(client))return null;
    const p=tablePoint(client),a=direccion.actorEn(ground(p.x,p.y));
    return typeof a==='string'?entidad(a):a;
  }
  function etiquetaDados(h){
    return h.source?.owner?h.source.owner.name+' · '+h.source.use+' · d'+h.source.sides+' = '+h.source.value:'';
  }
  function verificar(promesa){
    Promise.resolve(promesa).then(ok=>{
      if(ok!==false||!mesa)return;
      asentamientos.clear();actualizar(null,mesa);
    }).catch(()=>{});
  }
  function indicarDado(i){direccion.aviso((entidad(mesa.seat)?.name||'Bran')+' · d'+room.dice[i].s+' = '+room.dice[i].value+'. Llévalo a una peana o a la reserva.');}
  function indicarAgarre(h,client){
    if(h.kind==='fresh'){hint('Dado de acción · d'+room.dice[h.index].s,overClassSheet(client)?'Déjalo sobre la ficha para conservar la cara.':'Suéltalo sobre el tablero para lanzarlo.');return;}
    if(h.kind==='result'){hint(etiquetaDados(h),'Conserva su resultado al moverlo.');return;}
    const a=resolverActor(client);
    if(h.kind==='stock'){
      if(masterPrototype&&spentTray.hit(client,h)){hint('Gastar el dado','Suéltalo en la bandeja.');return;}
      const defensa=mesa?.attack?.to==='bran'&&a?.id==='bran';
      hint(defensa?'Defender a Bran · '+h.source.value:overReserve(h,client)?'Reservar este dado':a?.kind==='enemy'?'Marcar a '+a.name:'Dado de acción · '+h.source.value,defensa?'Suelta el dado sobre su peana.':'');return;
    }
    if(h.kind==='gear')hint(fittedGear[h.gear].name+' · d'+h.source.sides,'');
  }
  function reservar(h,client,gesture){
    if(!puedeBran())return aviso('La mano de Bran está bajo el control del máster.');
    if(mesa.attack)return aviso('Lleva el dado a Bran para defender este golpe.');
    const position=client?reserveDrop(client,h.source||h.models[0]):reserveAnchor(h.index);
    const i=h.index,fresh=h.kind==='fresh';
    const placement={round:mesa.round,roll:fresh?null:h.source.directedId};
    soltandoEnPano.set(i,placement);
    if(fresh){
      room.dice[i].position=position;
      reserveCloth.put(i,h.models[0],gesture,true);
    }else parkPlayerDie(i,h,client,gesture);
    const event=reserveCloth.broadcast(i);
    verificar(direccion.mandar('assign',{actor:'bran',index:i,...placement,target:'reserve',position},event).then(ok=>{
      if(soltandoEnPano.get(i)!==placement)return true;
      soltandoEnPano.delete(i);
      if(ok)reserveCloth.remember();else movimientoReserva.cancel();
      return ok;
    }));return true;
  }
  function colocarNuevo(h,client,bankKey=null){
    const source=h.source||h.models[0];
    const d=bankKey?source:{sides:source.sides,size:source.size,finish:source.finish,value:source.value,
      body:diceBody(source.sides,source.finish,source.size,.34)};
    const rest=placeActionDie({...h,source:d},client,!bancoDados.at(tablePoint(client))&&overClassSheet(client));
    if(!rest)return Promise.resolve(false);
    if(bankKey)return publicarSuministro(d,rest);
    const p=pose(d,rest),castKey=claveSuministro();
    porEnviar.set(castKey,{dados:[d],colocada:p,index:h.index});
    return direccion.mandar('actionDie',{actor:direccion.esMaster?'bran':mesa.seat,round:mesa.round,index:h.index,
      roll:null,fromUse:mesa.pool[h.index].use,faces:[entero(d.sides,d.value)],poses:[p],castKey}).then(ok=>{
      porEnviar.delete(castKey);if(!ok)sacar(d);visualDirty=true;return ok;
    });
  }
  function claveSuministro(){return globalThis.crypto?.randomUUID?.()||'dado-'+Date.now().toString(36)+Math.random().toString(36).slice(2);}
  function publicarSuministro(d,rest=d.body.position){
    const p=pose(d,rest),castKey=claveSuministro();
    porEnviar.set(castKey,{dados:[d],colocada:p});
    return direccion.mandar('lend',{actor:direccion.esMaster?'bran':mesa.seat,specimen:d.bankEntry.key,value:entero(d.sides,d.value),
      target:'ready',pose:p,castKey}).then(ok=>{
      porEnviar.delete(castKey);if(!ok)sacar(d);visualDirty=true;return ok;
    });
  }
  function llevar(h,client){
    const onSheet=!bancoDados.at(tablePoint(client))&&overClassSheet(client);
    if(!onSheet&&!withinTable(client)){if(h.fromBoard)setDown(h,null,true);return;}
    const rest=placeActionDie(h,client,onSheet);
    if(!rest)return;
    const d=h.source,actor=mesa.seat||'bran',cmd={actor,roll:d.directedId,pose:pose(d,rest)};
    if(!cmd.roll)return;
    const listo=h.kind==='stock'&&mesa.pool[h.index]?.use!=='ready';
    if(listo&&mesa.pool[h.index].use==='spent')verificar(spentTray.departing(cmd.roll,direccion.mandar('tray',{...cmd,fromUse:'spent',target:'ready'})));
    else if(listo)verificar(direccion.mandar('assign',{actor,index:h.index,roll:cmd.roll,target:'ready',pose:cmd.pose}));
    else verificar(spentTray.departing(cmd.roll,direccion.mandar('putdie',d.inSpent?{...cmd,trayX:null}:cmd)));
    asentamientos.set('dado:'+cmd.roll,{d,t:0,p:cmd.pose});
  }
  function soltar(h,client,gesto){
    if(!mesa)return true;
    if(bancoDados.returnLoan(h,gesto))return true;
    if(bancoDados.at(gesto.point)){
      if(bancoDados.area(gesto.point)==='discard'){client=bancoDados.restClient();gesto={...gesto,point:tablePoint(client)};}
      if(h.kind==='fresh')colocarNuevo(h,client);
      else if(h.kind==='gear')soltarArma(h,client,{...gesto,vx:0,vy:0});
      else if(h.source?.directedId)llevar(h,client);
      return true;
    }
    if(repartoMesa.soltar(h,client))return true;
    const onSheet=overClassSheet(client);
    const onMap=!onSheet&&valid(ground(gesto.point.x,gesto.point.y));
    if(h.kind==='fresh'){
      if(overManualReserve(client))reservar(h,client,gesto);
      else if(onMap)lanzarAccion(h.index,gesto);
      else if(onSheet&&!spentTray.hit(client,h))colocarNuevo(h,client);
      return true;
    }
    if((h.kind==='result'||h.kind==='gear')&&(masterPrototype?spentTray.hit(client,h):rectHits($('spent-rail'),client))){
      const d=h.source,{x,y}=masterPrototype?spentTray.coordinates(client):{x:.5,y:.5};
      if(d.directedId&&masterPrototype)spentTray.deposit(h,client,gesto,true);
      else if(d.directedId)verificar(direccion.mandar('putdie',{actor:'bran',roll:d.directedId,trayX:x,trayY:y}));
      else if(h.kind==='gear')verificar(direccion.mandar('free',{actor:'bran',gear:h.gear,sockets:[h.socketKey],
        faces:[entero(d.sides,d.value)],sides:d.sides,placed:true,trayX:x,trayY:y}));
      return true;
    }
    if(h.kind==='gear'){soltarArma(h,client,gesto);return true;}
    if(h.kind==='result'){llevar(h,client);return true;}
    if(h.kind!=='stock')return true;
    if(!controlaMano())return true;
    const spent=mesa.pool[h.index]?.use==='spent';
    if(!masterPrototype&&rectHits($('spent-rail'),client)){
      verificar(direccion.mandar('tray',{actor:mesa.seat,roll:h.source.directedId,target:'spent',fromUse:mesa.pool[h.index].use,x:.5}));return true;
    }
    if(masterPrototype&&spentTray.hit(client,h)){spentTray.deposit(h,client,gesto);return true;}
    if(spent){
      if(overManualReserve(client)){
        verificar(direccion.mandar('tray',{actor:mesa.seat||'bran',roll:h.source.directedId,target:'reserve',fromUse:'spent',position:reserveDrop(client,h.source)}));
      }else if(onSheet)llevar(h,client);
      else if(onMap){
        if(Math.hypot(gesto.vx,gesto.vy)>=view.tile*.95)lanzarAccion(h.index,gesto);
        else llevar(h,client);
      }
      return true;
    }
    if(onMap&&!resolverActor(client)&&Math.hypot(gesto.vx,gesto.vy)>=view.tile*.95&&!mesa.attack){
      lanzarAccion(h.index,gesto);return true;
    }
    if(!direccion.esMaster&&mesa.seat!=='bran'){
      const a=resolverActor(client),owner=mesa.seat;
      if(!a){llevar(h,client);return true;}
      const target=a.id===owner&&!mesa.attack?'reserve':a.id;
      verificar(direccion.mandar('assign',{actor:owner,index:h.index,target}));return true;
    }
    if(mesaRoguelite.soltarEnJuntura(h,client))return true;
    if(document.elementsFromPoint(client.x,client.y).some(n=>n.closest('[data-rog-sprint]'))){
      verificar(direccion.mandar('rog.sprint',{actor:'bran',index:h.index}));return true;
    }
    if(overReserve(h,client)){reservar(h,client,gesto);return true;}
    const a=resolverActor(client),d=h.source;
    if(a&&!a.defeated&&!a.hidden){
      const defensa=mesa.attack?.to==='bran'&&a.id==='bran';
      if(defensa||a.kind==='enemy'&&!mesa.attack&&mesa.active==='bran'){
        if(!defensa&&alcance(entidad('bran'),a)>1){aviso('Fuera de alcance. Acerca a Bran antes de comprometer el dado.');return true;}
        const p=planos(d,a,h.index);d.sheet=null;d.tablePlaced=true;
        if(defensa)esperaDefensa={i:h.index,pose:{...h.models[0],q:h.models[0].q.clone()}};
        const rest=placeActionDie(h,client,false,{...p,z:0});
        if(rest){
          const assigned=pose(d,rest);
          asentamientos.set('dado:'+d.directedId,{d,t:0,p:assigned});
          verificar(direccion.mandar('assign',{actor:'bran',index:h.index,target:a.id,pose:assigned}));
        }
        return true;
      }
    }
    if(mesa.attack&&mesa.pool[h.index]?.use!=='ready'){aviso('Suelta el dado sobre Bran para defender su peana.');return true;}
    llevar(h,client);return true;
  }
  function soltarArma(h,client,gesto){
    const onSheet=overClassSheet(client);
    if(!mesa||!puedeBran()||(!onSheet&&!withinTable(client)))return;
    if(repartoMesa.soltar(h,client))return;
    const seat=!bancoDados.at(gesto.point)&&compatibleMountAt(h,client),d=h.source;
    if(seat){
      seatGearDie(h,seat);
      if(d.directedId)verificar(direccion.mandar('putdie',{actor:'bran',roll:d.directedId,socket:h.gear+'/'+seat.n}));
      return;
    }
    const rival=resolverActor(client),marca=mesa.pool.find(p=>p.use==='aim'&&(!rival||p.target===rival.id));
    if(!bancoDados.at(gesto.point)&&marca&&h.gear!=='potion'&&!onSheet){
      tirar({op:'attack',actor:'bran',gear:h.gear,target:marca.target,item:0},gesto);return;
    }
    if(onSheet||Math.hypot(gesto.vx,gesto.vy)<view.tile*.52){
      removeGearResult(h.socketKey);
      const rest=placeActionDie(h,client,onSheet);
      if(!rest)return;
      keepGearResult(h.socketKey,d);
      const p=pose(d,rest);
      if(d.directedId)verificar(direccion.mandar('putdie',{actor:'bran',roll:d.directedId,socket:null,pose:p,...(d.inSpent?{trayX:null}:{})}));
      else{
        const clave='reposo-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
        porEnviar.set(clave,{dados:[d],colocada:p});
        direccion.mandar('free',{actor:'bran',gear:h.gear,sockets:[h.socketKey],poses:[p],faces:[entero(d.sides,d.value)],sides:d.sides,castKey:clave,placed:true}).then(ok=>{
          porEnviar.delete(clave);
          if(!ok){removeGearResult(h.socketKey);paintHud();}
        });return;
      }
      asentamientos.set('dado:'+d.directedId,{d,t:0,p});return;
    }
    tirar({op:'free',actor:'bran',gear:h.gear,sockets:[h.socketKey],sides:d.sides},gesto);
  }
  function poseTabla(b){
    const p=b.position,q=b.quaternion;
    return {x:p.x,y:p.y,z:p.z,q:[q.x,q.y,q.z,q.w]};
  }
  function borrarOro(item){
    if(lootGrip?.item===item)cancelLootGrip(false);
    removeBody(item.body);item.button.remove();
    const i=groundLoot.indexOf(item);if(i>=0)groundLoot.splice(i,1);
    visualDirty=true;
  }
  function alinearOro(item,p){
    const b=item.body;b.position.set(p.x,p.y,p.z);b.quaternion.set(...p.q);
    b.previousPosition.copy(b.position);b.interpolatedPosition.copy(b.position);
    b.previousQuaternion.copy(b.quaternion);b.interpolatedQuaternion.copy(b.quaternion);
    b.velocity.setZero();b.angularVelocity.setZero();b.aabbNeedsUpdate=true;
    if(p.z>.045)b.wakeUp();else b.sleep();
    visualDirty=true;
  }
  function cargarOro(prev,estado){
    if(!estado)return;
    const ids=new Set(estado.coins.map(c=>c.id));
    for(const [id,item] of monedas){
      if(ids.has(id)||soltandoOro.has(id))continue;
      const gesto=recogidas.get(id);
      if(gesto&&estado.gold>(prev?.gold??0))collectLoot(item,gesto.keyboard,gesto.destino,gesto.origen,true);
      else borrarOro(item);
      monedas.delete(id);recogidas.delete(id);asentamientos.delete('oro:'+id);
    }
    for(const coin of estado.coins){
      if(!lootWorld)prepareLootWorld();
      let item=monedas.get(coin.id);
      if(!item){
        item=putLoot('oro',coin.pose,coin.pose.z);item.directedId=coin.id;monedas.set(coin.id,item);
        alinearOro(item,coin.pose);
      }else if(!asentamientos.has('oro:'+coin.id)&&lootGrip?.item!==item&&otraMoneda?.id!==coin.id&&!igual(prev?.coins.find(c=>c.id===coin.id)?.pose,coin.pose)){
        alinearOro(item,coin.pose);
      }
    }
    bagCounts.oro=estado.gold;refreshPurse();
  }
  const nuevaMoneda=()=>globalThis.crypto?.randomUUID?.()||'oro-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
  function enviarOro(action,id,item){
    const p=poseTabla(item.body);
    const cmd={actor:'bran',kind:'oro',action,id,pose:p};
    asentamientos.set('oro:'+id,{coin:item,t:0,p});
    if(action!=='move')soltandoOro.set(id,item);
    return direccion.mandar('loot',cmd).then(ok=>{
      soltandoOro.delete(id);
      if(!ok){
        asentamientos.delete('oro:'+id);
        const coin=mesa?.loot?.coins.find(c=>c.id===id);
        if(coin)alinearOro(item,coin.pose);
        else{borrarOro(item);monedas.delete(id);}
      }
      if(ok&&!mesa?.loot?.coins.some(c=>c.id===id)){borrarOro(item);monedas.delete(id);asentamientos.delete('oro:'+id);}
      return ok;
    });
  }
  function soltarOro(c){
    if(!c||!direccion.esMaster||!mesa||!valid(c))return false;
    if(!lootWorld)prepareLootWorld();
    const id=nuevaMoneda(),item=putLoot('oro',c,.22);
    item.directedId=id;monedas.set(id,item);
    item.body.quaternion.setFromEuler(.07,.11,Math.random()*Math.PI*2);
    item.body.wakeUp();audioStart();return enviarOro('place',id,item);
  }
  function retirarOro(p,swipe,provisional){
    if(!mesa||!puedeBran()||!bagCounts.oro){if(provisional)borrarOro(provisional);return false;}
    if(!lootWorld)prepareLootWorld();
    const id=nuevaMoneda(),item=provisional||putLoot('oro',p,p.z??.40);
    item.directedId=id;monedas.set(id,item);
    releaseLootBody(item,p,swipe,!!provisional);return enviarOro('withdraw',id,item);
  }
  function moverOro(item){if(item?.directedId&&puedeBran())return enviarOro('move',item.directedId,item);}
  function contactoOro(item){
    if(!lanzamiento&&!heldDie&&!benchGrip&&!asentamientos.size||lootGrip?.item===item||otraMoneda?.id===item.directedId)return;
    const key='oro:'+item.directedId;
    if(asentamientos.has(key))return;
    const previa=mesa?.loot?.coins.find(c=>c.id===item.directedId);
    if(previa)asentamientos.set(key,{coin:item,t:0,p:previa.pose});
  }
  function guardarOro(item,keyboard,destino,origen){
    const id=item.directedId;if(!id||!puedeBran()||recogidas.has(id))return;
    recogidas.set(id,{keyboard,destino,origen});
    direccion.mandar('loot',{actor:'bran',action:'pocket',id}).then(ok=>{
      recogidas.delete(id);if(!ok){setBagOpen(false);cargarOro(null,mesa?.loot);}
    });
  }
  function oroRemoto(m){
    const nuevo=m?.kind==='coin'?m.poses[0]:null;
    if(otraMoneda&&otraMoneda.id!==nuevo?.id&&!asentamientos.has('oro:'+otraMoneda.id)){
      const item=monedas.get(otraMoneda.id),acordada=mesa?.loot?.coins.find(c=>c.id===otraMoneda.id);
      if(item&&acordada&&!lootGrip)alinearOro(item,acordada.pose);
    }
    otraMoneda=nuevo;
    const item=nuevo&&monedas.get(nuevo.id);
    if(item&&lootGrip?.item!==item)alinearOro(item,nuevo);
  }
  function datosPieza(key){
    const piedra=key.startsWith('vida'),indice=piedra?Number(key.slice(4)):null;
    const lugar=piedra?room.bench.stones[indice]:room.bench.gear[key];
    const cmd=piedra?{actor:'bran',index:indice,slot:Number.isInteger(lugar)?'life':lugar,lifeIndex:Number.isInteger(lugar)?lugar:undefined}:{actor:'bran',key,slot:lugar};
    const tabla=tablePieces.get(key);
    if(lugar==='table'&&tabla){cmd.slot=null;cmd.pose=poseTabla(tabla.body);}
    return {op:piedra?'stone':'gear',cmd};
  }
  function publicarPieza(key){
    if(!mesa)return;
    const {op,cmd}=datosPieza(key);
    if(cmd.pose)asentamientos.set(key,{t:0,p:cmd.pose});else asentamientos.delete(key);
    Promise.resolve(direccion.mandar(op,cmd)).then(ok=>{
      if(ok===false&&mesa){asentamientos.delete(key);cargarMaterial(mesa.material,true);paintHud();}
    }).catch(()=>{});
  }
  function contactoDePieza(d){
    const id=d.directedId,key='dado:'+id;
    if(!mesa||!id||d.inSpent||porId.get(id)!==d||asentamientos.has(key)||heldDie?.source===d)return;
    const roll=mesa.rolls.find(r=>r.id===id);
    if(!roll||roll.mounted||mesa.pool.some(p=>p.rollId===id&&p.use!=='ready')||repartoMesa.contiene(mesa,id))return;
    const actor=direccion.esMaster?(entidad('bran')?'bran':mesa.active):mesa.seat;
    if(actor)asentamientos.set(key,{d,t:0,p:roll.pose||pose(d),actor});
  }
  function contactoEntreDados(a,b){
    if(!mesa||!a||!b||(!a.sheet&&!b.sheet&&!a.chestAnchor&&!b.chestAnchor))return;
    if(heldDie?.source===a||asentamientos.has('dado:'+a.directedId))contactoDePieza(b);
    if(heldDie?.source===b||asentamientos.has('dado:'+b.directedId))contactoDePieza(a);
  }
  function siguientePasoAutomatico(){
    const a=mesa?.attack;
    if(!a||flight||lanzamiento||heldDie||benchGrip)return null;
    const anchor=a.rolls[0],extra=a.autoExtra&&a.rogExtra?.[0];
    const key=extra?anchor+'/'+a.rolls.length:anchor;
    if(key===ultimoPasoAutomatico)return null;
    if(extra){
      const die=porId.get(extra.from||anchor);
      return {key,op:'rog.extra',actor:a.from,anchor,rolled:a.rolls.length,sides:extra.sides,
        critical:extra.type==='critical',gesture:die?tableGesture(die.body.position):undefined};
    }
    if(a.autoGuard)return {key,op:'guard',actor:a.to,anchor,sides:4};
    if(a.autoClose)return {key,op:'resolve',actor:a.to,anchor};
    return null;
  }
  function paso(dt){
    if(!mesa)return;
    const automatico=siguientePasoAutomatico();
    if(automatico){
      const {key,op,...fields}=automatico;
      ultimoPasoAutomatico=key;
      if(op==='resolve')direccion.mandar(op,fields);
      else tirar({op,...fields});
    }
    if(pendientes.size&&!heldDie&&!lanzamiento)actualizarDados(mesa,mesa);
    if(choque){
      choque.t+=dt;visualDirty=true;
      if(!choque.toco&&choque.t>.22){
        choque.toco=true;soundOfDie('dice',.87,choque.d.body,choque.diana?.body||choque.d.body,roomDiePan(choque.destino));
      }
      if(choque.t>.54)choque=null;
    }
    for(const [key,v] of asentamientos){
      v.t+=dt;
      const b=v.coin?.body||v.d?.body||tablePieces.get(key)?.body;
      if(!b||v.d&&porId.get(v.d.directedId)!==v.d){asentamientos.delete(key);continue;}
      if(v.d&&(v.d.cardRide||settlingDice.has(v.d)||heldDie?.source===v.d))continue;
      if(v.t<.22||b.sleepState!==C.Body.SLEEPING&&v.t<3)continue;
      asentamientos.delete(key);
      const p=v.d?pose(v.d):poseTabla(b);
      if(v.d&&(heldModelFor(v.d)||lanzamiento?.dados?.includes(v.d)))continue;
      if((v.p.sheet?.edge?.key||v.p.sheet?.key)===(p.sheet?.edge?.key||p.sheet?.key)&&Math.hypot(v.p.x-p.x,v.p.y-p.y,v.p.z-p.z)<.01&&p.q.every((x,i)=>Math.abs(x-v.p.q[i])<.018))continue;
      if(v.coin){
        if(monedas.get(v.coin.directedId)===v.coin)direccion.mandar('loot',{actor:'bran',action:'move',id:v.coin.directedId,pose:p});
      }else if(v.d)direccion.mandar('putdie',{actor:v.actor||mesa.seat||'bran',roll:v.d.directedId,pose:p});
      else{const {op,cmd}=datosPieza(key);if(cmd.pose)direccion.mandar(op,cmd);}
    }
  }
  function movimiento(){
    if(!mesa)return null;
    if(lootGrip?.item?.directedId&&mesa.loot?.coins.some(c=>c.id===lootGrip.item.directedId)){
      const item=lootGrip.item;return {kind:'coin',actor:'bran',poses:[{id:item.directedId,...poseTabla(item.body)}]};
    }
    const datos=(d,p,q,index)=>({...pose(d,p,q),chest:bancoDados.anchor(p)||undefined,sides:d.sides,finish:d.finish,size:d.size,value:d.value||0,index,id:d.directedId,socket:d.key});
    if(heldDie?.models?.length){
      const h=heldDie,source=h.source;
      // El actor del gesto es quien lo mueve. El rollId conserva el propietario
      // del resultado incluso cuando Bran acerca un dado rival con la mano.
      return {kind:'dice',actor:direccion.esMaster?(h.gathering?'bran':source?.owner?.id||'bran'):mesa.seat,
        poses:h.models.map(m=>datos(m.piece||source||m,m,m.q,m.piece?m.piece.index:h.kind==='stock'||h.kind==='fresh'?h.index:undefined))};
    }
    if(flight?.dice.some(d=>d.bankEntry)&&!lanzamiento){
      return {kind:'dice',actor:direccion.esMaster?'bran':mesa.seat,poses:flight.dice.map(d=>datos(d,d.body.position,d.body.quaternion))};
    }
    if(lanzamiento?.dados&&!lanzamiento.privado){
      const {actor,op,clave,dados,index}=lanzamiento;
      if(op==='handful')return {kind:'dice',actor,cast:clave,poses:dados.map(d=>datos(d,d.body.position,d.body.quaternion,d.index))};
      return {kind:'dice',actor,poses:dados.map(d=>({
        ...datos(d,d.body.position,d.body.quaternion,op==='actionDie'?index:undefined),id:'tirada/'+clave
      }))};
    }
    for(const [d,m] of settlingDice)if(m.drop&&(d.directedId||d.key)){
      const p=diePose(d);
      const actor=direccion.esMaster?(d.owner?.id||mesa.seat):mesa.seat;
      return {kind:'dice',actor,poses:[datos(d,p,p.q,d.index)]};
    }
    return null;
  }
  function pintarPasador(b){
    const propia=mesa?.active==='bran';
    b.hidden=false;b.disabled=!mesa||!!mesa.attack||!propia&&!direccion.esMaster||!puedeBran()&&propia;
    b.textContent=propia||direccion.esMaster?'Ceder turno':'Cedido';
    b.title=b.disabled&&mesa?.attack?'Resuelve el golpe sobre la peana':propia?'Ceder el turno de Bran':mesa?'Turno de '+(entidad(mesa.active)?.name||'la mesa'):'Conectando la mesa';
    b.setAttribute('aria-label',b.title);
    if(!turnLatch.hold&&turnLatch.stop!==(propia?0:1))settleTurnLatch(propia?0:1);
  }
  function pasar(){if(mesa&&!lanzamiento)direccion.mandar('pass',{actor:direccion.esMaster?(mesa.active||'bran'):'bran'});}
  function cambiarConjunto(){
    if(!puedeBran()||cambioLocal||mesaRoguelite.cambioConjunto())return;
    // Al soltar, el hueco de destino ya debe estar debajo de la carta y de su carga.
    const loadout=1-room.loadout;
    const cambio=direccion.mandar('loadout',{actor:'bran',loadout});
    cambioLocal=cambio;room.loadout=loadout;paintHud();tableLayoutChanged();
    cambio.finally(()=>{
      if(cambioLocal!==cambio)return;
      cambioLocal=null;
      if(mesa?.material){cargarMaterial(mesa.material);paintHud();}
    });
  }
  function indicarMesa(){
    if(!mesa)return;
    if(repartoMesa.indicacion(mesa))return;
    const a=mesa.attack;
    if(a){const defensor=entidad(a.to),n=Math.max(0,a.pressure-a.guard);
      const fase=mesaRoguelite.estadoGolpe(mesa);
      if(fase==='reparto'||fase==='tirada'){hint('Barrido',fase==='reparto'?'Deja cada dado sobre uno de los rivales.':'Lanza los dados del mandoble.');return;}
      if(fase==='dados'){hint('El golpe sigue en mesa','Termina de lanzar los dados adicionales.');return;}
      if(fase==='excedente'){
        const dueno=direccion.esMaster||mesa.seat===a.to;
        hint((defensor?.name||'Defensor')+' · Excedente '+(a.guard-a.pressure),dueno?'Lleva la pieza al atacante o a una losa. Aún puedes añadir defensa.':'El defensor decide su reacción.');return;
      }
      hint((defensor?.name||'Defensor')+' · '+n+' de presión',defensor?.kind==='hero'?'Lleva un dado de acción a su peana para defender, o tócala para encajar.':'El máster puede lanzar la defensa o tocar la peana para encajar.');return;
    }
    if(heldDie||lanzamiento||benchGrip)return;
    if(mesa.active==='bran'){
      const marca=mesa.pool.find(p=>p.use==='aim');
      if(marca){hint(entidad(marca.target)?.name||'Objetivo','Lanza el dado de un arma equipada.');return;}
      if(!mesa.pool.some(p=>!p.bankKey&&p.value)){hint('Dados de acción de Bran','Coge un dado de la ficha y lánzalo al patio.');return;}
      hint('Turno de Bran','Deja un dado sobre el rival para atacar o en la bandeja para reservar.');return;
    }
    hint(entidad(mesa.active)?.name||'Patio de Ceniza',mesa.active?'Turno del máster.':'');
  }
  function pintarDefensa(){
    if(mesa?.attack&&(!mesa.barrido||mesa.barrido.phase==='defensa')){
      const a=mesa.attack,defensor=entidad(a.to);
      const rotulos=[];
      for(const id of a.rolls){
        const d=porId.get(id);if(!d||heldDie?.source===d)continue;
        const v=diePose(d),p=project(v.x,v.y,v.z);
        guardTag((d.owner?.name||'')+' · '+d.value,{x:p.x,y:p.y-d.size*view.tile-8},'#dfc5a4',rotulos);
      }
      const fase=mesaRoguelite.estadoGolpe(mesa);
      if(defensor&&(fase==='defensa'||fase==='excedente')){
        const c=tokenSupports.get(a.to)?.position||centro(defensor),n=Math.max(0,a.pressure-a.guard);
        const pt=project(c.x,c.y,c.z||0),r=view.tile*radius*defensor.size;
        guardTag(fase==='excedente'?'Excedente '+(a.guard-a.pressure):n?'Presión '+n:'Parado',{x:pt.x,y:pt.y-r*view.q-12},n?'#f1c398':'#d5e0be',rotulos);
      }
    }
    if(!choque)return;
    const {d,desde,destino,q,t}=choque,u=Math.min(1,t/.22),p={x:mix(desde.x,destino.x,ease(u)),y:mix(desde.y,destino.y,ease(u)),z:mix(desde.z,destino.z,ease(u))+(reduced.matches?0:Math.sin(Math.PI*u)*.38)};
    const pt=project(p.x,p.y,p.z),r=view.tile*d.size;
    ctx.save();ctx.globalAlpha=1-Math.min(1,Math.max(0,t-.22)/.32);
    if(u<1){dieShadow(ctx,p.x,p.y,p.z,d.size);displayDie(ctx,d,q,pt,r);}
    else{
      const e=(t-.22)/.32;ctx.strokeStyle='#ead1a6';ctx.lineWidth=Math.max(1,r*.07);ctx.beginPath();
      for(let i=0;i<6;i++){const a=i*Math.PI/3+.18,dx=Math.cos(a),dy=Math.sin(a);
        ctx.moveTo(pt.x+dx*r*(.5+e),pt.y+dy*r*(.5+e)*view.q);ctx.lineTo(pt.x+dx*r*(.73+e),pt.y+dy*r*(.73+e)*view.q);}
      ctx.stroke();guardTag('−'+choque.valor,{x:pt.x,y:pt.y-r*(.7+e)},'#e5dcb1',[]);
    }
    ctx.restore();
  }
  function resumen(){
    const encajes={};
    for(const id of Object.keys(fittedGear))for(let n=0;n<gearSocketCount(id);n++){
      const s=gearMount(id,n);
      if(s)encajes[socketKey(id,n)]=screenPoint(s.screen);
    }
    const dados=[...porId].map(([id,d])=>{
      const r=mesa?.rolls.find(r=>r.id===id),enBandeja=d.index!=null&&room.reserved.has(d.index);
      const v=enBandeja?seatPose(d.index):diePose(d);
      return {id,actor:d.owner?.id||'bran',caras:d.sides,valor:d.value,caraSuperior:entero(d.sides,reading(d).value),
        encaje:d.key||null,en:r?.mounted|| (enBandeja?'reserva':mesa?.pool[d.index]?.use||'mesa'),screen:encajes[r?.mounted]||tableScreen(v.x,v.y,v.z)};
    });
    return {lanzando:lanzamiento?.op||null,mano:mesa?.pool||[],dados,encajes,equipo:room?.bench?.gear||{}};
  }
  return {actualizar,colocarNuevo,publicarSuministro,suelto,soltarPunado,tirar,tirarReglamento,paso,movimiento,resumen,resultados,dadosEnTransito,dado,indicarDado,indicarAgarre,indicarMesa,pintarDefensa,reservar,soltar,soltarArma,publicarPieza,contactoDePieza,contactoEntreDados,siguientePasoAutomatico,cambiarConjunto,pintarPasador,pasar,controlaBran:puedeBran,soltarOro,retirarOro,moverOro,guardarOro,oroRemoto,contactoOro,
    colocandoInicial:i=>[...porEnviar.values()].some(entry=>entry.index===i),enVuelo:key=>lanzamiento?.sockets.includes(key),controlaMano,lanzarAccion,lanzandoAccion};
})();
