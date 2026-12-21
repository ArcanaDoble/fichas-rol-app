// Proyección de la tirada real sobre la mesa de Bran. Las caras se leen
// en Cannon y las confirma la sala. El asiento de lectura no vuelve a tirar.
const dueloFisico=(()=>{
  let mesa=null, inicio=0, mano=null, bloqueado=false, escucha=false;
  let desdeRojo=null, ataque=null, defensas=[], pendientes=[], rivales=[], trayecto=null;
  const enMesa=new Map(), posicion=new Map(), calor=new Map();
  // El mismo encaje conserva el dado cuando se da la vuelta para mostrar
  // el excedente. La interacción de réplica sigue a cargo de su controlador.
  let replicas=[];
  let escudo=null,foco=null;
  let tiradaLibre=null;
  const libre=()=>!!tiradaLibre&&camaraLibre.volumen&&!direccion.enHerramienta&&
    !document.documentElement.hasAttribute('data-guia-bran');
  const serie=()=>c()?.serie??tiradaLibre;
  const confirmarDado=v=>v?.tipo==='arma'&&c()?.fase==='riesgo'||v?.tipo==='golpe'&&(!!ataque||libre());
  function enfocarEnOrbita(id){iluminar(enMesa.get(id));}
  function iluminar(v){
    const pieza=confirmarDado(v)&&!bloqueado?v:null;
    if(foco?.id===pieza?.id)return;
    foco=pieza;
    for(const superficie of [canvas,$('mesa-en-volumen')]){
      if(foco)superficie.dataset.golpe=foco.tipo;
      else delete superficie.dataset.golpe;
    }
    visualDirty=true;
  }
  const c=()=>mesa?.cantera;
  const ficha=id=>peanasDirigidas.asiento(id);
  const aLienzo=p=>project(p.x,p.y,p.z||0);
  const alarma=()=>requestAnimationFrame(()=>{visualDirty=true;});
  const curso=(t,d)=>reduced.matches?1:clamp((performance.now()-t)/d,0,1);
  const desliz=k=>k*k*(3-2*k);
  const piso=(d,q,p)=>restingHeight(d,q)+(p?relieveLosas.at(volumen.mesa(p),d.size*.75):0);
  const talon=(p,r)=>boardDiePosition(p,{size:r});
  const volcar=(p,q)=>({...p,q:feltAttitude(q.sides,q.cara,false)});
  function peanas(id,estado=mesa){
    const obstaculos=estado.actors.filter(a=>a.id!==id&&!a.defeated&&!a.hidden).map(a=>{
      const p=ficha(a.id);
      return p&&{...p,r:radius*p.tamano+.035};
    }).filter(Boolean);
    for(const a of estado.scene.props)if(!a.hidden&&a.kind==='tree')obstaculos.push({...a,r:.55});
    return obstaculos;
  }
  function solape(p,r,vecinos){
    let total=0;
    for(const v of vecinos){
      const diferencia=oriented(p.x-v.x,p.y-v.y);
      const hueco=Math.hypot(diferencia.x,diferencia.y*view.q);
      total+=Math.max(0,(r+v.r)*.94+.021-hueco);
    }
    return total;
  }
  function colocados(estado,accion=-1,furia=-1){
    const puntos=[];
    estado.pool.forEach((p,j)=>{
      if(p.use!=='aim'||j===accion)return;
      const d=piezasDirigidas.dado('mesa:'+p.rollId);
      if(d?.body)puntos.push({...copy(d.body.position),r:d.size});
    });
    estado.cantera?.sueltas?.forEach((p,j)=>{
      if(p&&j!==furia)puntos.push({...p,r:.21});
    });
    return puntos;
  }
  // El punto de suelta manda. Sólo si ya está ocupado, buscar el apoyo
  // libre más próximo y guardarlo en la sala, sin marcar un nuevo blanco.
  function losaLibre(p,i){
    const r=.21;
    const vecinos=[...peanas(),...colocados(mesa,-1,i)];
    mesa.roguelite.furyBoard.forEach((id,j)=>{
      if(!id||id==='spent'||j===i)return;
      const centro=rojo(id,j)?.terreno;
      if(centro)vecinos.push({...centro,r});
    });
    let mejor=talon(p,r),min=solape(mejor,r,vecinos)*24;
    if(!min)return mejor;
    for(let n=1;n<=12&&n*.06<=min;n++){
      for(let j=0;j<32;j++){
        const a=j*Math.PI/16;
        const v=talon({x:p.x+.06*n*Math.cos(a),y:p.y+.06*n*Math.sin(a)},r);
        const fuera=Math.round(v.x)!==Math.round(p.x)||Math.round(v.y)!==Math.round(p.y);
        const coste=.06*n+(fuera?.14:0)+solape(v,r,vecinos)*24;
        if(coste<min){min=coste;mejor=v;}
      }
    }
    return mejor;
  }
  // Una reserva por golpe en las coordenadas del mapa. Los dos lados se
  // eligen con la misma función en las esquinas y en las casillas de duelo.
  function arrimar(id,radios,preferido,ocupado=[],estado=mesa){
    const base=ficha(id);
    if(!base)return [];
    const obstaculos=peanas(id,estado);
    // Reservar el paso del ataque y la cara superior del estandarte.
    // Nunca se dibujan las flechas encima de una cara que hay que tocar.
    const agresor=estandarteDeAtaque.agresor(estado);
    if(agresor){
      const a=ficha(agresor),b=ficha('bran');
      if(a&&b){
        const n=Math.ceil(distance(a,b)/.19);
        for(let i=1;i<n;i++)obstaculos.push({x:mix(a.x,b.x,i/n),y:mix(a.y,b.y,i/n),r:.115});
        estandarteDeAtaque.reservar(a,obstaculos);
      }
    }
    const lista=[],giro=oriented(Math.cos(preferido),Math.sin(preferido));
    const preferencia=Math.atan2(giro.y,giro.x);
    for(const [i,r] of radios.entries()){
      const proximo=preferencia+(i%2?-1:1)*Math.ceil(i*.5)*.76;
      let mejor=null;
      const vecinos=[...obstaculos,...lista,...ocupado];
      const sep=radius*base.tamano+r+.05;
      // En un duelo de seis dados o al tocar un borde, abrir una segunda
      // fila conserva las caras y el espacio para sacar cada dado a mano.
      for(const extra of [0,.16,.32,.49,.68]){
        if(mejor&&mejor.coste<extra*1.35)break;
        for(let j=0;j<52;j++){
          const a=proximo+Math.PI*2*j/52;
          const previsto={x:base.x+(sep+extra)*Math.cos(a),y:base.y+(sep+extra)*Math.sin(a)};
          const p=talon(previsto,r);
          let coste=extra*1.35+distance(previsto,p)*4+(1-Math.cos(a-proximo))*.36;
          if(mejor&&mejor.coste<=coste)continue;
          coste+=Math.max(0,sep-distance(p,base)-.016)*20;
          coste+=solape(p,r,vecinos)*24;
          if(!mejor||coste<mejor.coste)mejor={...p,r,coste};
        }
      }
      lista.push(mejor);
    }
    return lista;
  }
  const centrosRojos=new Map();
  // El centro de selección y el de dibujo comparten el apoyo de la losa.
  // Una cara de un d4 queda bastante más baja que la de un d12.
  function apoyar(p,caras=4,d=view.tile*.335,aporte=false){
    const size=d/view.tile*(aporte?1.04:.872)*(caras===4?.698:.632);
    const fondo=relieveLosas.at(volumen.mesa(p),size*.75);
    const z=fondo+piso({sides:caras,size},dockedAttitude(caras,caras,false));
    return {...project(p.x,p.y,z),d,terreno:{x:p.x,y:p.y,z:fondo},alto:z};
  }
  function rojo(id,i,estado=mesa){
    const destino=estado.roguelite.furyBoard;
    const enVuelo=estado.roguelite.strike?.extras||[];
    const indices=[0,1,2].filter(j=>j===i||destino[j]===id||
      enVuelo.some(d=>d.slot===j&&(d.sobre||estado.attack?.to)===id));
    const marcas=colocados(estado);
    const base=ficha(id);
    if(!base)return null;
    const clave=[...indices,view.portrait,base.x,base.y,base.tamano,view.q,
      ...marcas.flatMap(d=>[Math.round(d.x*128),Math.round(d.y*128)])].join('/');
    let previa=centrosRojos.get(id);
    if(previa?.clave!==clave){
      previa={clave,sitios:arrimar(id,indices.map(()=>.213),-Math.PI/2,marcas,estado)};
      centrosRojos.set(id,previa);
    }
    const p=previa.sitios[indices.indexOf(i)];
    if(!p)return null;
    if(estado.cantera)return apoyar(p,estado.cantera.dados[i]||enVuelo.find(d=>d.slot===i)?.sides||4);
    // El granate tallado de la lección anterior apoya en el relieve de
    // las garras de cobre. Conserva su forma, sin asignarle una cara.
    const d=.31*view.tile;
    const z=relieveLosas.at(volumen.mesa(p),.146);
    const alto=z+.495*.872*d/view.tile;
    return {...project(p.x,p.y,alto),d,alto,terreno:{x:p.x,y:p.y,z}};
  }
  function accion(d,actor,i){
    return arrimar(actor.id,[d.size],Math.PI*.42,colocados(mesa,i))[0];
  }
  function asientoRojo(){
    if(c()?.fase==='tirada'&&c().intencion?.exponer){
      const p=rivales.at(-1);
      if(p)return apoyar(p,4,p.size*view.tile/(1.04*.698),true);
    }
    return tallaBran.apoyoRiesgo();
  }
  function prepararRival(){
    const a=c().intencion;
    const [,cantidad,caras]=a.dados.match(/(\d+)d(\d+)/);
    const tipos=new Array(+cantidad).fill(+caras);
    if(a.exponer)tipos.push(4);
    // Reservar el espacio de la aportación desde el principio. El arquero
    // conserva su propio d8 mientras el d4 cruza la mesa.
    const extras=a.exponer?tipos:[...tipos,4];
    const slots=arrimar(a.actor,extras.map(dieSize),Math.PI*.73);
    return tipos.map((sides,i)=>{
      const d={sides,size:dieSize(sides),finish:sides===4?'critical':'rust'};
      const q=dockedAttitude(sides,sides,false);
      return {...slots[i],...d,z:piso(d,q,slots[i]),cara:q,id:'arma'+i,rojo:sides===4};
    });
  }
  function lanzamiento(){
    const a=c().intencion,objetivo=ficha('bran');
    const salida=ficha(a.actor);
    const vec=oriented(objetivo.x-salida.x,objetivo.y-salida.y);
    const k=1.44+(.46/Math.max(.5,distance(salida,objetivo)));
    return {
      point:aLienzo({...salida,z:0}),vx:view.tile*vec.x*k,vy:view.tile*view.q*vec.y*k,
      modelosRival:true,models:rivales.map(d=>({x:d.x,y:d.y,z:Math.max(.29,d.z),
        q:feltAttitude(d.sides,d.cara,false)}))
    };
  }
  // La defensa de la criatura tiene una sola salida, junto a su peana.
  // El d4 azul sólo se presenta una vez que Bran ha acabado sus críticos.
  function prepararEscudo(a){
    if(!a?.autoGuard){escudo=null;return;}
    if(escudo?.id===a.rolls[0]&&escudo.actor===a.to)return;
    const size=dieSize(4);
    const dados=a.rolls.map(id=>piezasDirigidas.dado('mesa:'+id)).filter(Boolean)
      .map(d=>({...copy(d.body.position),r:d.size}));
    const p=arrimar(a.to,[size],.12*Math.PI,dados)[0];
    if(!p)return;
    const q=dockedAttitude(4,4,false);
    escudo={...p,id:a.rolls[0],actor:a.to,sides:4,finish:'steel',size,q,
      z:piso({sides:4,size},q,p),inicio:performance.now()};
  }
  function salidaEscudo(){
    if(!escudo)return;
    const e=escudo;
    const b=ficha('bran');
    const v=oriented(b.x-e.x,b.y-e.y);
    const k=2/Math.max(.35,Math.hypot(v.x,v.y));
    return {point:project(e.x,e.y),vx:view.tile*v.x*k,vy:view.tile*view.q*v.y*k,
      models:[{x:e.x,y:e.y,z:.35,q:feltAttitude(4,e.q,false)}]};
  }
  function marcaEscudo(){
    if(!escudo||flight||piezasDirigidas.lanzando||curso(escudo.inicio,310)<1)return;
    return {...aLienzo(escudo),r:escudo.size*view.tile};
  }
  function dadosDeAtaque(a){
    const filas=a.rolls.map(id=>mesa.rolls.find(r=>r.id===id)).filter(Boolean);
    const sitios=arrimar('bran',filas.map(r=>dieSize(r.sides)),Math.PI*.78);
    return filas.map((roll,i)=>{
      const d=piezasDirigidas.dado('mesa:'+roll.id);
      const size=dieSize(roll.sides);
      const cara=dockedAttitude(roll.sides,roll.value,false);
      const p=sitios[i];
      const desde=d&&{x:d.body.position.x,y:d.body.position.y,z:d.body.position.z,q:feltAttitude(roll.sides,d.body.quaternion,true)};
      return {...p,id:roll.id,sides:roll.sides,finish:roll.label==='Exponerse'?'critical':'rust',
        rojo:roll.label==='Exponerse',size,valor:roll.value,cara,z:piso({sides:roll.sides,size},cara,p),
        desde,t:performance.now()+i*72};
    });
  }
  // Tomar la pose de la mano antes que la bandeja. Los dados se pagan al
  // resolver y descansan al otro lado de Bran mientras se puede rectificar.
  function pagar(sig,ant,choque){
    if(!sig.cantera)return false;
    const listado=sig.cantera.defensas||[];
    const queda=[];
    for(const i of listado){
      const p=sig.pool[i],id=p.rollId;
      if(replicaDeBran.retiene(id))continue;
      const previo=defensas.find(d=>d.id===id);
      if(previo){queda.push(previo);continue;}
      const d=looseDice[i],insertar=choque?.d&&choque.d===d;
      const cara=dockedAttitude(p.sides,p.value,false);
      const size=dieSize(p.sides);
      queda.push({i,id,sides:p.sides,size,valor:p.value,finish:d?.finish||stockFinish(i),
        z:piso({sides:p.sides,size},cara),cara,t:performance.now(),
        desde:insertar?{...choque.desde,q:feltAttitude(p.sides,choque.q,true)}:null});
    }
    for(const d of defensas){
      if(listado.includes(d.i)||!d.pose||d.id!==sig.pool[d.i]?.rollId)continue;
      if(sig.pool[d.i].use==='spent')spentTray.arrive(d.i,looseDice[d.i],volcar(d.pose,d),0);
      else if(sig.pool[d.i].use==='reserve')posicion.set(d.id,volcar(d.pose,d));
    }
    defensas=queda;
    return !!choque&&listado.some(i=>looseDice[i]===choque.d);
  }
  function retorno(id){
    const p=posicion.get(id);
    posicion.delete(id);
    return p;
  }
  const retenido=id=>!!id&&(defensas.some(d=>d.id===id)||!!ataque?.piezas.some(d=>d.id===id));
  const enBandeja=lista=>defensas.length?lista.filter(({i,id})=>!retenido(id??looseDice[i]?.directedId)):lista;
  function situarDefensa(){
    const grupo=replicaDeBran.resumen();
    const orden=c().defensas||[];
    const radios=orden.map(i=>dieSize(mesa.pool[i].sides));
    const ubicaciones=arrimar('bran',radios,Math.PI*.23,ataque.piezas);
    for(const d of defensas){
      Object.assign(d,ubicaciones[orden.indexOf(d.i)]);
      d.z=piso(d,d.cara,d);
    }
    replicas=grupo.map(d=>{
      const sitio=ubicaciones[orden.indexOf(d.indice)];
      if(!sitio)return null;
      const cara=dockedAttitude(d.caras,d.valor,false);
      return {...sitio,i:d.indice,valor:d.valor,z:piso({sides:d.caras,size:sitio.r},cara,sitio)};
    });
  }
  function sitiosReplica(){
    return replicas.map(d=>d&&{...aLienzo(d),i:d.i,valor:d.valor,r:d.r,z:d.z});
  }
  function quitarReplica(h,origen,coin){
    if(!ataque||h.anchor!==ataque.id||!coin.sitios?.length)return;
    const d=coin.sitios.filter(Boolean).sort((a,b)=>distance(a,origen)-distance(b,origen))[0];
    if(d)confirmar('retirar',{index:d.i,anchor:h.anchor});
  }
  // En mesa compartida ya existe el dado. Sólo puede recogerlo quien
  // controla a la víctima o el máster. Los demás ven el estandarte.
  function recibirLibre(a){
    const propio=a.attack&&a.actors.find(t=>t.id===a.attack.to&&t.kind==='hero');
    const ancla=propio&&direccion.puedeMover(propio)&&
      mesaRoguelite.estadoGolpe(a)==='defensa'&&estandarteDeAtaque.agresor(a)?a.attack.rolls[0]:null;
    mesa=a;
    if(tiradaLibre===ancla)return;
    tiradaLibre=ancla;enMesa.clear();mano=null;iluminar(null);
    if(ancla&&!escucha){escucha=true;montarGestos();}
  }
  function dadoLibre(d,pos,r){
    const id=d.directedId;
    if(!mesa.attack.rolls.includes(id)||flight||piezasDirigidas.lanzando)return 0;
    if(mano?.pieza.id===id&&mano.movido){
      const xy=tablePoint(mano.ultimo);
      const alzada=volumen.mesa({...ground(xy.x,xy.y+view.tile*view.lift*.32),z:.4});
      pos.set(alzada.x,alzada.y,alzada.z);
    }
    enMesa.set(id,{id,tipo:'golpe',r,listo:true,punto:pos,centro:screenPoint(volumen.screen(pos))});
    return foco?.id===id?1:foco?.tipo==='golpe'?.56:.19;
  }
  function recibir(a,prev){
    tiradaLibre=null;
    const ahora=performance.now();
    const antes=prev?.cantera;
    centrosRojos.clear();
    mesa=a;
    if(!antes){
      enMesa.clear();calor.clear();posicion.clear();mano=null;ataque=null;desdeRojo=null;trayecto=null;
    }
    if(!antes||c().fase!==antes.fase||a.active!==prev.active){
      inicio=ahora;enMesa.clear();mano=null;iluminar(null);
    }
    const golpe=a.attack?.to==='bran'?a.attack:null;
    if(golpe){
      if(ataque?.id!==golpe.rolls[0]){
        ataque={id:golpe.rolls[0],piezas:dadosDeAtaque(golpe)};
        if(!antes)ataque.piezas.forEach(p=>p.desde=null);
      }
      situarDefensa();
    }else if(ataque){
      const sale=ataque.piezas.find(p=>p.rojo);
      const hueco=c().dados.findIndex((v,i)=>v>antes.dados[i]);
      desdeRojo=sale?{p:volumen.mesa(sale),i:hueco<0&&c().pendientes?3:hueco}:null;
      trayecto={piezas:ataque.piezas,t:ahora};
      ataque=null;
      replicas=[];
    }
    rivales=c().intencion?prepararRival():[];
    prepararEscudo(a.attack);
    pendientes=c().corazones||[];
    if(pendientes.length&&antes?.fase!=='herida'){
      const sitios=arrimar('bran',pendientes.map(()=>.192),Math.PI*.51);
      pendientes.forEach((i,j)=>{
        const id='vida'+i;
        calor.set(id,{id,j,t:antes?ahora+j*70:ahora-1000,desde:ficha('bran'),to:sitios[j],modo:'cae'});
      });
    }else if(antes?.fase==='herida'&&!pendientes.length){
      for(const cor of calor.values()){
        cor.modo='recoger';cor.t=ahora+cor.j*35;cor.desde=cor.ahora||cor.to;
      }
    }
    if(!escucha){escucha=true;montarGestos();}
    visualDirty=true;
  }
  function camino(desde,hasta,k,alto){
    const u=desliz(k),z=mix(desde.z||0,hasta.z||0,u)+alto*Math.sin(k*Math.PI);
    return {x:mix(desde.x,hasta.x,u),y:mix(desde.y,hasta.y,u),z};
  }
  function poner(t,die,p,tipo,origen,k){
    const enMano=mano?.pieza.id===p.id&&mano.movido;
    let q=p.cara,destino=p;
    if(enMano){
      const xy=tablePoint(mano.ultimo);
      destino={...ground(xy.x,xy.y+view.tile*view.lift*.32),z:.4};
      q=new C.Quaternion().setFromEuler(-.13,.14,-.07).mult(q);
    }else if(origen&&k<1){
      destino=camino(origen,p,k,.21);
      if(origen.q)q=origen.q.slerp(q,desliz(k),new C.Quaternion());
      alarma();
    }else if(p.retorno){
      const u=curso(p.retorno.t,215);
      if(u===1)delete p.retorno;
      else {destino=camino(p.retorno,p,u,.105);alarma();}
    }
    const pos=volumen.mesa(destino);
    p.pose={x:destino.x,y:destino.y,z:destino.z};
    const llamado=confirmarDado({tipo})&&!enMano;
    const focoPropio=foco?.id===p.id;
    const signal=llamado?(focoPropio?(mano?1.26:1):foco?.tipo===tipo?.56:.19):0;
    const pintar=()=>die(p,{q},p.size,{point:pos,direct:true,passive:true,signal});
    if(enMano)t.sobreDecorado(pintar);else pintar();
    enMesa.set(p.id,{id:p.id,tipo,i:p.i,r:p.size,valor:p.valor,caras:p.sides,rojo:p.rojo,punto:pos,
      listo:(llamado||tipo==='defensa')&&(!origen||k===1),
      centro:screenPoint(volumen.screen(pos)),p});
  }
  function montar(t,die){
    if(libre()){enMesa.clear();return;}
    if(!c())return;
    enMesa.clear();
    const lanzando=flight||piezasDirigidas.lanzando;
    if(rivales.length&&!lanzando){
      const origen=ficha(c().intencion.actor);
      for(const [i,p] of rivales.entries()){
        if(p.rojo)continue;
        poner(t,die,p,'arma',{...origen,z:.22},curso(inicio+50*i,364));
      }
    }
    if(ataque){
      for(const p of ataque.piezas)poner(t,die,p,'golpe',p.desde,curso(p.t,448));
      for(const p of defensas)poner(t,die,p,'defensa',p.desde,curso(p.t,286));
    }
    if(escudo&&!lanzando){
      const e=escudo,k=curso(e.inicio,310);
      const pos=camino({...ficha(e.actor),z:.18},e,k,.27);
      die(e,{q:e.q},e.size*(.6+.4*k),{point:volumen.mesa(pos),direct:true,passive:true});
      if(k<1)alarma();
    }
    if(trayecto){
      // La tirada se recoge hacia la peana. El d4 prestado vuelve por el
      // recorrido de la reserva de Furia, sin dejar una segunda copia.
      const k=curso(trayecto.t,315);
      if(k===1)trayecto=null;
      else{
        const b=ficha('bran');
        for(const p of trayecto.piezas)if(!p.rojo){
          const paso=camino(p,{...b,z:0},k,.053);
          die(p,{q:p.cara},p.size*(1-k*k),{point:volumen.mesa(paso),direct:true,passive:true});
        }
        alarma();
      }
    }
    canteraBran.actualizarPista();
  }
  // Tomamos la propia pieza de Vida. La simulación ya la descontó, pero
  // su último recorrido hasta Pérdida sigue en manos del jugador.
  function corazon(id,at,m,dim){
    const cor=calor.get(id);
    if(!cor)return false;
    const mover=mano?.pieza.tipo==='vida'&&mano.movido;
    const alzar=cor.modo==='recoger';
    const k=curso(cor.t,alzar?415:610);
    if(alzar&&k===1){calor.delete(id);return false;}
    const destino=volumen.mesa({...cor.to,z:.028});
    let p;
    if(mover){
      const aqui=tablePoint(mano.ultimo);
      p=volumen.pos(aqui.x+cor.j*.08*view.tile,aqui.y-cor.j*.05*view.tile,.445+cor.j*.031);
    }else if(alzar){
      p=camino(cor.desde,at,k,.52);
    }else if(cor.retorno){
      const a=curso(cor.retorno.t,245);
      p=camino(cor.retorno,destino,a,.065);
      if(a===1)cor.retorno=null;
    }else{
      const desde=volumen.mesa({...cor.desde,z:.22});
      const t=clamp((k-.15)*1.44,0,1);
      p=camino(desde,destino,t,.47);
      if(t===1)p.z+=.044*Math.sin(Math.PI*(k-.845)/.155);
    }
    if(k<1||cor.retorno)alarma();
    if(!alzar&&k>.81&&!cor.apoyo){
      cor.apoyo=true;
      if(k<1&&!reduced.matches)woodSound('seat',.31,0,.62);
    }
    const escala=alzar?mix(1.38,1,k):1.38;
    const vuelo=alzar?k:1-k;
    const angulo=mover?-.18:(cor.j%2===0?-.14:.2)*(alzar?1-k:1);
    const u=.63*Math.sin(vuelo*Math.PI),a=Math.cos(u),b=Math.sin(u);
    const giro=volumen.compose(volumen.spin(angulo,escala),[1,0,0,0,a,b,0,-b,a]);
    m.splice(0,9,...giro);
    at.set(p.x,p.y,Math.max(dim[2]*.5,p.z));
    cor.ahora={x:at.x,y:at.y,z:at.z};
    if(!alzar&&k>.37)enMesa.set(id,{id,tipo:'vida',listo:k===1&&!cor.retorno,punto:at,centro:screenPoint(volumen.screen(at)),r:.19,p:cor});
    return true;
  }
  function elegir(e){
    if(!(c()?tallaBran.activa:libre())||heldDie||benchGrip||peanasDirigidas.ocupada)return null;
    // El rayo 3D ya ha tenido en cuenta qué pieza está delante. Repetir
    // la búsqueda en la vista plana podría llevarse el dado de al lado.
    if(camaraLibre.activa){
      const elegida=enMesa.get(e.piezaGolpe);
      return elegida?.listo?elegida:null;
    }
    if(libre()&&e.target!==canvas)return null;
    const p={x:e.clientX,y:e.clientY},tacto=e.pointerType==='touch';
    let d0=Infinity,pieza;
    for(const v of enMesa.values()){
      if((v.tipo==='arma'||v.tipo==='golpe')&&!v.listo)continue;
      const d=distance(p,v.centro);
      const radio=Math.max(tacto?21:10,view.tile*camaraMapa.scale*v.r*1.03);
      if(d<radio&&d<d0){pieza=v;d0=d;}
    }
    if(pieza&&replicas.length)for(const v of sitiosReplica())if(v&&distance(screenPoint(v),p)<d0)return null;
    if(pieza)return pieza;
    // El plumín y el verbo junto a la tirada son una extensión del
    // mismo dado. Las caras físicas y el excedente tienen prioridad.
    if(e.target===canvas){
      const indicada=enMesa.get(sendaDeCombate.tocar(p,serie(),tacto));
      if(indicada?.listo)return indicada;
    }
    if(c()?.fase==='riesgo'&&e.target===canvas){
      const q=tablePoint(p),a=peanasDirigidas.actorEn(ground(q.x,q.y));
      if(a?.id===c().intencion.actor)return {id:'rival',tipo:'arma',centro:p};
    }
    return null;
  }
  function parar(e){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}
  function coger(e){
    if(mano||e.button!==0||!e.isPrimary||e.target.closest?.('dialog,#duelo-bran,.mast'))return;
    const pieza=elegir(e);
    if(!pieza)return;
    parar(e);
    if(bloqueado)return;
    const p={x:e.clientX,y:e.clientY};
    iluminar(pieza);
    mano={id:e.pointerId,pieza,origen:p,ultimo:p,movido:false,serie:serie()};
    try{canvas.setPointerCapture(mano.id);}catch{}
    visualDirty=true;
  }
  function mover(e){
    if(!mano){
      if(camaraLibre.activa)return;
      if(!e.buttons&&e.pointerType!=='touch'&&e.target===canvas) iluminar(elegir(e));
      else if(foco)iluminar(null);
      return;
    }
    if(e.pointerId!==mano.id)return;
    parar(e);
    mano.ultimo={x:e.clientX,y:e.clientY};
    if(!mano.movido&&distance(mano.origen,mano.ultimo)>6){
      mano.movido=true;woodSound('lift',.18,0,.58);
      if(foco)canvas.dataset.golpe='llevar';
    }
    visualDirty=true;
  }
  function dejar(e,cancelar=false){
    if(!mano||e.pointerId!==mano.id)return;
    parar(e);
    const h=mano,{pieza:v}=h;
    mano=null;iluminar(null);
    if(canvas.hasPointerCapture(h.id))canvas.releasePointerCapture(h.id);
    visualDirty=true;
    const p={x:e.clientX,y:e.clientY},q=tablePoint(p);
    const a=peanasDirigidas.actorEn(ground(q.x,q.y));
    const tap=!h.movido;
    if(!cancelar&&h.serie===serie()){
      if(v.tipo==='vida'){
        const r=frameRect($('stone-cup'));
        const cerca=q.x>=r.x-view.tile*.27&&q.x<=r.x+r.w+view.tile*.94&&
          q.y>=r.y-view.tile*.3&&q.y<=r.y+r.h+view.tile*.3;
        if(tap||cerca)return confirmar('perdida',{anchor:c().ultimo.id});
        direccion.aviso('Llévala a Pérdida');
      }else if(v.tipo==='defensa'){
        if(tap||overClassSheet(p))return confirmar('retirar',{index:v.i,anchor:ataque.id});
        direccion.aviso('Devuelve tu dado a Acción');
      }else if(tap||a?.id===(libre()?mesa.attack.to:'bran')){
        if(v.tipo==='arma'&&c().fase==='riesgo')return canteraBran.arriesgar(false);
        if(v.tipo==='golpe'&&(ataque||libre()))return canteraBran.aceptar();
      }
    }
    if(v.tipo==='vida'){
      for(const cor of calor.values())cor.retorno={...cor.ahora,t:performance.now()};
    }else if(v.p?.pose)v.p.retorno={...v.p.pose,t:performance.now()};
  }
  async function confirmar(op,datos){
    if(bloqueado)return;
    bloqueado=true;
    try{
      if(await canteraBran.enviar(op,datos))woodSound('seat',.36,0,.71);
    }finally{bloqueado=false;visualDirty=true;}
  }
  function montarGestos(){
    const pluma=encodeURIComponent(tintaPluma(30,32));
    for(const superficie of [canvas,$('mesa-en-volumen')]){
      superficie.style.setProperty('--pluma-golpe','url("data:image/svg+xml,'+pluma+'") 2 30, pointer');
      superficie.addEventListener('pointerleave',()=>{if(!mano)iluminar(null);});
    }
    window.addEventListener('wheel',()=>iluminar(null),{passive:true});
    window.addEventListener('pointerdown',coger,true);
    window.addEventListener('pointermove',mover,true);
    window.addEventListener('pointerup',e=>dejar(e),true);
    window.addEventListener('pointercancel',e=>dejar(e,true),true);
    window.addEventListener('blur',()=>{mano=null;iluminar(null);visualDirty=true;});
    window.addEventListener('keydown',e=>{
      if((!c()&&!libre())||document.querySelector('dialog[open]')||camaraLibre.activa||e.target.closest?.('input,textarea,button,select,[contenteditable=true]'))return;
      if(e.key==='Escape'&&mano){dejar({pointerId:mano.id,clientX:mano.ultimo.x,clientY:mano.ultimo.y,stopImmediatePropagation(){}},true);parar(e);return;}
      if(!c()||e.repeat||mano||heldDie||benchGrip||peanasDirigidas.ocupada)return;
      if(e.key==='Enter'||e.key===' '){
        if(c().fase==='riesgo')canteraBran.arriesgar(false);
        else if(ataque)canteraBran.aceptar();
        else if(c().fase==='herida')confirmar('perdida',{anchor:c().ultimo.id});
        else return;
        parar(e);
      }else if(e.key==='Backspace'&&ataque&&c().defensas?.length){
        parar(e);confirmar('retirar',{index:c().defensas.at(-1),anchor:ataque.id});
      }
    },true);
  }
  function resumen(){
    const r=frameRect($('stone-cup'));
    return {centros:[...enMesa.values()].map(({p,punto,...v})=>v),
      replicas:sitiosReplica().filter(Boolean).map(d=>({i:d.i,valor:d.valor,centro:screenPoint(d)})),
      guarda:escudo?{actor:escudo.actor,centro:screenPoint(aLienzo(escudo))}:null,
      descarte:descarteDeBran.resumen(),
      perdida:screenPoint({x:r.x+r.w*.5,y:r.y+r.h*.5}),
      estandarte:estandarteDeAtaque.resumen(mesa),
      foco:foco?.id,gesto:sendaDeCombate.resumen(),mano:mano?.pieza.tipo,impactos:huellasDeCombate.resumen()};
  }
  return {recibir,recibirLibre,dadoLibre,pagar,retorno,enBandeja,retenido,montar,corazon,rojo,accion,apoyar,losaLibre,lanzamiento,asientoRojo,resumen,sitiosReplica,quitarReplica,salidaEscudo,marcaEscudo,
    enfocarEnOrbita,
    get libre(){return libre();},
    traslada:id=>calor.has(id),
    origen:i=>desdeRojo?.i===i?desdeRojo.p:null,
    get ocupa(){return !!mano||bloqueado;},
    get prestado(){return c()?.fase==='tirada'&&c().intencion?.exponer&&!flight&&!piezasDirigidas.lanzando;},
    get arrastre(){return mano?.pieza.tipo;},
    get foco(){return foco;},
    get piezas(){return enMesa;}};
})();
