// Las lecciones observan la partida. No resuelven tiradas ni suplantan gestos.
// Cada capítulo parte de la misma posición en una sala de ensayo independiente.
function crearGuiaBran({nombre,repetir,volver,directa}) {
  const temas=[
    ['furia','La Furia'],
    ['defensa','Defenderse'],
    ['reaccion','El excedente'],
    ['equipo','El cinturón'],
    directa?['retirar','Recuperar un dado']:['riesgo','Exponerse'],
  ];
  const indice=Math.max(0,temas.findIndex(([id])=>id===(directa&&nombre==='riesgo'?'retirar':nombre)));
  const [capitulo,titulo]=temas[indice];
  const raiz=document.documentElement;
  raiz.dataset.guiaBran=capitulo;
  document.title=titulo+' · Tutorial de Bran';
  const cab=document.createElement('section');
  cab.id='guia-bran';
  cab.setAttribute('aria-label','Tutorial de Bran');
  const icono=d=>'<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
  const boton=(id,nombre,d)=>'<button type="button" data-guia="'+id+'" title="'+nombre+'" aria-label="'+nombre+'">'+icono(d)+'</button>';
  cab.innerHTML='<div class="guia-linea">'+
    '<div class="guia-orden"><b>'+['I','II','III','IV','V'][indice]+'</b><strong>'+titulo+'</strong><span id="guia-cuenta"></span></div>'+
    '<nav aria-label="Lecciones de Bran">'+boton('anterior','Lección anterior','M15 5l-7 7 7 7')+
    boton('repetir','Repetir esta lección','M4 10a8.3 8.3 0 1 1 1 7M4 4v6h6')+
    boton('centrar','Centrar la mesa','M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M9 12l3-3 3 3-3 3z')+
    boton('saltar','Siguiente lección','M9 5l7 7-7 7')+
    boton('salir','Seguir sin guía','M6 6l12 12M6 18 18 6')+'</nav></div>'+
    '<div class="guia-pie"><p id="guia-paso" role="status" aria-live="polite" aria-atomic="true"></p><button type="button" data-guia="seguir" hidden></button></div>';
  document.body.append(cab);
  const tecla=id=>cab.querySelector('[data-guia="'+id+'"]');
  const seguir=tecla('seguir');
  tecla('anterior').disabled=!indice;
  tecla('saltar').disabled=indice===temas.length-1;
  const pluma=plumaVelada();
  const hilo=document.createElementNS('http://www.w3.org/2000/svg','svg');
  hilo.setAttribute('id','trazo-bran');
  hilo.setAttribute('aria-hidden','true');
  hilo.innerHTML='<path class="trazo-sombra"/><path class="trazo-tinta"/><path class="trazo-punta"/>';
  document.body.append(hilo);
  const movimiento=matchMedia('(prefers-reduced-motion: reduce)');
  let mesa=null,abierta=true,fase='',objetivo='',destino='',ultimo='',falloRed=false;
  let mano=false, t0=0,proximo='',observador,pendiente=false,raf=0,espera=0;
  let tiro=false,primerEncuadre=true,resultadoDefensa='',cambioHecho=false;
  const grupo=new AbortController();
  const evento=(tipo,fn)=>window.addEventListener(tipo,fn,{capture:true,passive:true,signal:grupo.signal});
  function ir(i){
    if(i===temas.length){salir();return;}
    if(!temas[i]||pendiente)return;
    pendiente=true;
    repetir(temas[i][0]);
    setTimeout(()=>{pendiente=false;},1000);
  }
  function salir(){
    if(!abierta)return;
    abierta=false;grupo.abort();observador?.disconnect();
    cancelAnimationFrame(raf);clearTimeout(espera);
    cab.remove();pluma.remove();hilo.remove();
    delete raiz.dataset.guiaBran;
    const url=new URL(location.href);
    url.searchParams.delete('guia');
    history.replaceState(history.state,'',url);
    document.title='Bran · Velada';
    volver();
  }
  tecla('repetir').onclick=()=>ir(indice);
  tecla('saltar').onclick=()=>ir(indice+1);
  tecla('anterior').onclick=()=>ir(indice-1);
  tecla('salir').onclick=salir;
  tecla('centrar').onclick=encuadrar;
  seguir.onclick=()=>ir(proximo==='repite'?indice:indice+1);
  function paso(id,n,total,texto,desde='',a='',opcion=''){
    const firma=[id,n,texto,desde,a,opcion].join('/');
    if(firma===ultimo)return;
    ultimo=firma;
    fase=id;objetivo=desde;destino=a;proximo=opcion;t0=performance.now();
    cab.dataset.paso=id;
    $('guia-cuenta').textContent=opcion==='sigue'?'Hecho':n?'Paso '+n+' de '+total:'';
    const contenido=$('guia-paso');
    // La negrita se reserva a la acción y al valor que debe buscar el jugador.
    contenido.replaceChildren(...texto.split('*').map((s,i)=>{
      if(!(i%2))return document.createTextNode(s);
      const b=document.createElement('b');b.textContent=s;return b;
    }));
    seguir.hidden=!opcion;
    seguir.textContent=opcion==='repite'?'Reintentar':indice===temas.length-1?'Jugar libre':'Siguiente';
    cab.toggleAttribute('data-logrado',opcion==='sigue');
    if(!desde){pluma.hidden=true;hilo.style.display='none';}
  }
  const hecho=texto=>paso('fin',0,0,texto,'','','sigue');
  const desvio=texto=>paso('otra-jugada',0,0,texto,'','','repite');
  const esperaDado=texto=>paso('tirada',0,0,texto);
  let colocado=false;
  function dadosRojos(r,golpe,marca,dado,vuelo){
    if(golpe?.to==='bran')return paso('encajar',0,0,'Toca la *peana de Bran* para resolver el golpe. La Furia ya está en la ficha.','bran');
    const puestos=r.furyBoard.map((id,i)=>id&&id!=='spent'?i:-1).filter(i=>i>=0);
    const libre=r.furyBoard.indexOf(null);
    const fin=r.furyResult;
    if(fin){
      const rojos=fin.dice.filter(d=>d.type==='Furia');
      if(!rojos.length)return desvio('El ataque salió sin Furia. Coloca los rojos sobre el duende antes de lanzar el dado del arma.');
      if(tallaBran.informe().impacto?.vidaPerdida===null)return esperaDado('El golpe alcanza *'+fin.pressure+' de presión*.');
      const suma=lista=>lista.reduce((v,d)=>v+d.value,0);
      const critico=suma(fin.dice.filter(d=>d.type==='Crítico'));
      const arma=fin.pressure-fin.base-suma(rojos)-critico;
      const valores=fin.base+' de Acción + '+arma+' del hacha + *'+suma(rojos)+' de Furia*'+(critico?' + '+critico+' de crítico':'');
      return hecho(valores+' = '+fin.pressure+' de presión. '+(fin.lost?'El duende pierde *'+fin.lost+' de Vida*.':'El duende conserva su Vida.'));
    }
    if(vuelo||golpe?.from==='bran'||r.strike?.origin==='bran'||piezasDirigidas.dadosEnTransito().length){
      if(golpe?.from==='bran'){
        const quedan=r.strike?.extras?.filter(e=>e.type==='fury').length||0;
        const texto=quedan?'Sigue los dados rojos. Cada uno se convierte en un *d6* del hacha.':'Mira cómo se resuelve el golpe.';
        return esperaDado('*'+golpe.pressure+' de presión*. '+texto);
      }
      return esperaDado('Espera a que se detengan los dados.');
    }
    if(capitulo==='retirar'){
      if(puestos.length){
        colocado=true;
        const i=puestos[0];
        return paso('retirar',2,2,'Antes de lanzar puedes cambiar de idea. Arrastra el *rojo de la peana* de vuelta a su hueco en la ficha.','furia'+i,'hueco'+i);
      }
      if(colocado)return hecho('Los *tres dados* vuelven a estar libres. Combínalos como quieras en este mismo duelo.');
      if(libre<0)return desvio('Ya has lanzado todos los dados rojos.');
      return paso('poner',1,2,'Arrastra *un dado rojo* hasta el duende. Esta vez vamos a recuperarlo antes de tirar.','furia'+libre,'duende');
    }
    if(!puestos.length&&libre<0)return desvio('Los dados de Furia ya se han gastado en esta ronda.');
    if(!puestos.length)return paso('rojo',1,4,'La *Furia* ya es tuya. Arrastra un *dado rojo* de la ficha hasta la peana del *duende*.','furia'+libre,'duende');
    if(puestos.length===1&&libre>=0)return paso('sumar',2,4,'Ahora arrastra *otro rojo* al mismo duende. Mira cómo se quedan los dos en su peana.','furia'+(libre===1&&r.furyBoard[2]===null?2:libre),'duende');
    if(!marca){
      const n=dado(4);
      if(!n)return desvio('Te has quedado sin dados de Acción. Vuelve a probar con una mano nueva.');
      return paso('marcar',3,4,'Arrastra el *'+n+' de Acción* al duende. Este dado cuenta para el ataque y deja marcado al rival.','dado'+n,'duende');
    }
    if(mesa.material?.loadout===1)return desvio('Has sacado el mandoble. Para probar el hacha, repite esta lección.');
    return paso('lanzar',4,4,'Arrastra el *dado pequeño del hacha* al duende. Observa cómo saltan los *'+puestos.length+' rojos* de su peana.','hacha','duende');
  }
  function leer(){
    if(!mesa||!abierta)return;
    if(falloRed)return desvio('No se pudo repetir. Tu mesa sigue aquí.');
    if(camaraLibre.activa)return paso('orbita',0,0,'Pulsa *O* para volver a la mesa y seguir con la pluma.');
    const {attack:golpe,roguelite:r,active:turno}=mesa;
    if(!r)return;
    const {pago,vuelo}=mesaRoguelite.consultaFicha();
    const salud=mesa.actors.find(a=>a.id==='bran')?.hp;
    const amenaza=golpe?.to==='bran';
    const defensa=golpe?.guard||0;
    const marca=mesa.pool.find(d=>d.use==='aim'&&!d.bankKey);
    const libres=mesa.pool.filter(d=>!d.bankKey&&['ready','reserve'].includes(d.use)&&d.value);
    const dado=n=>libres.some(d=>d.value===n)?n:libres[libres.length-1]?.value;
    if(drawerProgress>.03)return paso('cajon',0,0,'Aquí están la armadura y los accesorios. Pulsa *Equipo* para cerrar el cajón.','cajon');
    if(amenaza&&r.strike?.surplus>0){
      if(capitulo!=='reaccion') return desvio('Has superado la presión. Lleva tu reacción al duende o repite para seguir esta lección.');
      const cd=mesa.actors.find(a=>a.id===r.strike.origin)?.cd;
      const sobra=r.strike.surplus;
      if(sobra===2&&cd===4&&libres.some(d=>d.value===2)){
        const entrada=replicaDeBran.resumen()[0];
        const pista=entrada?'El *'+entrada.original+'* gira al *2*. ':'Te quedan *2*. ';
        return paso('respuesta',3,3,pista+'Arrástralo a una loseta o añade el *2 de Acción* a Bran para alcanzar la *CD 4* del duende.','respuesta','paso-libre');
      }
      return paso('respuesta',3,3,replicaDeBran.explicar(r.strike.surplus),'respuesta','duende');
    }
    if(!amenaza&&turno!=='bran'&&r.phase==='turnos'&&!golpe&&!tiro&&!r.furyResult)return esperaDado('El duende termina su turno…');
    if(r.furyBoard&&(capitulo==='furia'||capitulo==='retirar'))return dadosRojos(r,golpe,marca,dado,vuelo);
    if(capitulo==='furia'){
      if(amenaza){
        if(defensa||r.exposed)return desvio('Has cambiado la defensa. Para ver nacer la Furia vamos a encajar el golpe entero.');
        return paso('encajar',1,4,'Toca la *peana de Bran* para recibir el golpe. Fíjate en el corazón que se levanta.','bran');
      }
      if(tiro||golpe?.from==='bran'||golpe?.to&&golpe.to!=='bran'||r.strike?.origin==='bran'){
        if(r.strike?.extras?.length||vuelo||piezasDirigidas.dadosEnTransito().length)return esperaDado('Sigue la tirada. La Furia añade un dado del arma que llevas en la mano.');
        return hecho('Has convertido una herida en un dado extra de ataque. Te quedan *'+libres.length+' dados* para actuar o defenderte.');
      }
      if(!r.fury)return desvio('No queda Furia. Reinicia para probar el ataque potenciado.');
      if(!marca){
        const n=dado(4);
        if(!n)return desvio('Ya has gastado los dados. Repite para marcar al duende.');
        return paso('marcar',2,4,'Quedan *'+salud+' de Vida* y ganas *1 Furia*. Arrastra el *'+n+'* de Acción al *duende*.','dado'+n,'duende');
      }
      if(!r.prime?.amount)return paso('furia',3,4,'Duende marcado. Toca el *dado rojo de Furia* junto a la Vida para potenciar tu ataque.','furia0');
      return paso('lanzar',4,4,'Arrastra el *dado pequeño del hacha* al duende. La Furia añade otro dado del mismo tipo.','hacha','duende');
    }
    if(capitulo==='defensa'){
      if(amenaza){
        if(!defensa&&!r.exposed)return paso('defensa',1,3,'Arrastra el *2* a la *peana de Bran*. Mira el último corazón antes de soltar.','dado2','bran');
        if(defensa!==2||r.exposed)return desvio('Esa es otra defensa válida. Repite para probar cuánto ahorras usando solo el 2.');
        return paso('sin-dano',2,3,'Quedan *6 de presión* frente a *CD 7*. Toca la *peana de Bran* para cerrar la defensa.','bran');
      }
      if(salud<8||(!r.furyBoard&&r.fury))return desvio('Has recibido daño. Para evitarlo basta llevar el 2 hasta Bran antes de resolver.');
      if(mesa.material?.loadout===1){
        cambioHecho=true;
        const libre=libres.length===1?' Te queda el *'+libres[0].value+'* de Acción.':'';
        return hecho('Has empuñado el mandoble. Sin escudo, tu CD queda en *'+heroCD()+'*.'+libre);
      }
      if(cambioHecho)return hecho('Has vuelto a equipar el escudo. Tu CD vuelve a *'+heroCD()+'*.');
      if(!libres.length)return desvio('Te has quedado sin dados para cambiar de conjunto.');
      if(pago==='loadout')return paso('coste',3,3,'Toca el *'+dado(4)+'* para pagar el cambio. Fíjate en las manos de Bran y en su CD.','dado'+dado(4));
      return paso('conjunto',3,3,'Arrastra el *'+dado(4)+'* sobre el *mandoble* de la funda. Antes de soltarlo, mira qué pasa con la CD.','dado'+dado(4),'funda');
    }
    if(capitulo==='reaccion'){
      if(!amenaza){
        if(resultadoDefensa)return hecho(resultadoDefensa);
        if(salud<8||libres.length>1)return desvio('Has resuelto el golpe sin excedente. Esta vez juega el 6 y el 4 antes de confirmar.');
        return hecho('Has terminado la defensa. Puedes repetirla para probar otra salida.');
      }
      if(!defensa)return paso('cubrir',1,3,'Vamos a superar la presión. Arrastra el *6* de Acción a la *peana de Bran*.','dado6','bran');
      if(defensa!==6&&defensa!==4)return desvio('Con esa combinación no tendremos el mismo excedente. Prueba con el 6 y el 4.');
      const n=defensa===6?4:6;
      return paso('exceso',2,3,'Arrastra también el *'+n+'* a Bran. Faltan *'+(8-defensa)+'* para cubrir el golpe. Fíjate en la cara del dado al caer.','dado'+n,'bran');
    }
    if(capitulo==='equipo'){
      if(amenaza){
        if(defensa)return desvio('Para usar la poción necesitamos una herida. Prueba sin gastar dados.');
        return paso('herida',1,5,'Toca la *peana de Bran* para recibir el golpe. Después usaremos la poción.','bran');
      }
      if(!r.talents?.[1]?.spent)return paso('pasos',2,5,'Arrastra las *huellas* a Bran. Fíjate en cómo vuelve el talento al gastarlo.','talento1','bran');
      const frasco=r.potion;
      const slot=frasco?.slot||mesa.material?.gear?.potion?.slot;
      const pieza='potion'+Number(slot?.[3]);
      if(vuelo||redomaDeBran.enVuelo)return esperaDado('Espera a que repose el *d4 de curación*.');
      if(tallaBran.curacion.resumen())return esperaDado('Sigue la gota hasta el borde de la peana y el corazón hasta *Vida*.');
      if(frasco?.adjusted)return hecho('Se ha ajustado la *Vida* a *'+salud+'*. Si devuelves el frasco al *cinturón*, Bran conservará esa Vida.');
      if(frasco?.used)return hecho('Bran tiene *'+salud+' de Vida*. Para repetir, lleva el *d4* a Bran. Para rectificar, devuelve el *frasco* al cinturón y el dado a *Acción*.');
      if(!/^inv[0-2]$/.test(slot))return desvio('La poción está fuera del cinturón. Recógela o repite la lección.');
      if(!frasco?.placed)return paso('pocion',3,5,'Arrastra la *poción roja* del cinturón a la *peana de Bran*.',pieza,'bran');
      if(frasco.paid)return paso('lanzar-cura',5,5,'Coge el *d4 de ámbar* que sale del frasco y *lánzalo* al mapa.','cura0','tirada-libre');
      if(!libres.length)return desvio('Recupera un dado de Gastados. Puedes devolverlo a Acción.');
      if(pago==='heal')return paso('pagar',4,5,'Toca el *'+dado(2)+'* de Acción para pagar la poción.','dado'+dado(2));
      return paso('pagar',4,5,'Lleva el *'+dado(2)+' de Acción* al frasco junto a Bran para pagar la cura.','dado'+dado(2),pieza);
    }
    if(!amenaza)return r.fury>=2?hecho('Has ganado Furia por exponerte y por la herida. Prueba ahora tus propias combinaciones.'):desvio('Esta vez la idea es exponerse antes de resolver el golpe.');
    if(defensa&&!r.exposed)return desvio('Para exponerte debes hacerlo antes de gastar dados.');
    if(vuelo)return esperaDado('Observa el d6 que se añade al ataque del duende.');
    if(!r.exposed)return paso('exponer',1,2,'Pulsa *Exponerse*. El duende sumará un d6 a su golpe. Al resolverlo, ganarás una Furia extra.','exponer');
    return paso('riesgo',2,2,'La presión ha subido a *'+golpe.pressure+'*. Toca a *Bran* y fíjate en los dados rojos.','bran');
  }
  // Las posiciones de dados, peanas y sellos usan la misma transformación
  // que la entrada de la mesa. La pluma nunca participa en el hit-test.
  function ancla(id){
    if(!id)return null;
    if(id==='bran')return tableScreen(hero.x,hero.y,hero.z+.13*coinScale('hero'));
    if(id==='duende')return tableScreen(foe.x,foe.y,.13*coinScale('foe'));
    if(id==='tirada-libre')return view.portrait
      ?tableScreen(hero.x-1,hero.y-1,0)
      :tableScreen(Math.min(columns-1,hero.x+2),Math.max(0,hero.y-.84),0);
    if(id==='paso-libre')return view.portrait
      ?tableScreen(hero.x-1,hero.y-1,0)
      :tableScreen(hero.x,hero.y+1,0);
    if(id.startsWith('hueco'))return screenPoint(tallaBran.huecoFuria(Number(id.slice(5))));
    if(id==='respuesta'){
      const c=mesaRoguelite.consultaFicha().reaccion;
      return c&&screenPoint(c);
    }
    if(id==='funda'){
      const r=$('spare-mould').getBoundingClientRect();
      return {x:r.x+r.width*.43,y:r.y+r.height*.54};
    }
    if(id.startsWith('dado')){
      const i=mesa.pool.findIndex(d=>!d.bankKey&&d.value===Number(id.slice(4))&&['reserve','ready'].includes(d.use));
      if(i<0)return null;
      // Durante un agarre el dado ya no ocupa el paño, aunque el servidor
      // todavía lo considera libre. La cara lógica no tiene cuerpo físico.
      const fisico=looseDice[i];
      if(!fisico?.body||heldDie?.kind==='stock'&&heldDie.index===i)return null;
      const p=room.reserved.has(i)?seatPose(i):diePose(fisico);
      return p&&tableScreen(p.x,p.y,p.z);
    }
    if(id==='hacha'){
      const s=gearMount('axe',0);
      return s&&screenPoint(s.screen);
    }
    const el=id==='cajon'?$('mat-lip'):weaponMat.querySelector('[data-gesto-bran="'+id+'"]:not([hidden])');
    if(!el)return null;
    const r=el.getBoundingClientRect();
    return r.width?{x:r.x+r.width*.5,y:r.y+r.height*.5}:null;
  }
  let ultimaRuta='',actual=null,meta=null;
  function linea(origen,fin){
    const ver=origen&&fin&&!mano;
    hilo.style.display=ver?'block':'none';
    if(!ver)return;
    const dx=fin.x-origen.x,dy=fin.y-origen.y;
    const l=Math.hypot(dx,dy);
    if(l<62){hilo.style.display='none';return;}
    const r=Math.min(l*.23,Math.max(20,view.tile*camaraMapa.scale*.37));
    const margen=objetivo==='respuesta'?Math.min(l*.32,Math.max(16,view.tile*camaraMapa.scale*.24)):16;
    const a=origen.x+dx/l*margen,b=origen.y+dy/l*margen;
    const c=fin.x-dx/l*r,d=fin.y-dy/l*r;
    const f=clamp(l*.13,12,72)*(a>view.w*.5?-1:1);
    const cx=(a+c)*.5-f*dy/l,cy=(b+d)*.5+f*dx/l;
    const linea='M'+Math.round(a)+' '+Math.round(b)+'Q'+Math.round(cx)+' '+Math.round(cy)+' '+Math.round(c)+' '+Math.round(d);
    if(ultimaRuta===linea)return;
    ultimaRuta=linea;
    const theta=Math.atan2(d-cy,c-cx);
    hilo.children[0].setAttribute('d',linea);
    hilo.children[1].setAttribute('d',linea);
    hilo.children[2].setAttribute('d','M-10 -4L1 0L-10 4L-7 0Z');
    hilo.children[2].setAttribute('transform','translate('+c+' '+d+') rotate('+(theta*180/Math.PI)+')');
  }
  function senalar(){
    // El servidor decide el resultado. No señalar otra vez el hueco vacío
    // si aún no ha respondido al gesto anterior.
    if(cambioDeBran.pagando||replicaDeBran.entregando||redomaDeBran.ocupado()){
      actual=meta=null;pluma.hidden=true;linea();return;
    }
    actual=mano?null:ancla(objetivo);meta=ancla(destino);
    let at=mano?meta:actual;
    if(!at||!Number.isFinite(at.x+at.y)){pluma.hidden=true;linea();return;}
    const perdido=at.x<2||at.x>innerWidth-2||at.y<cab.offsetHeight-3||at.y>innerHeight-2;
    if(perdido&&!mano){
      const r=tecla('centrar').getBoundingClientRect();
      at={x:r.left+r.width/2,y:r.bottom+4};
    }
    linea(perdido?null:actual,meta);
    const destinoMapa=mano&&meta;
    const r=destinoMapa||objetivo==='bran'?Math.min(45,view.tile*camaraMapa.scale*.34):
      objetivo==='respuesta'?Math.max(12,view.tile*camaraMapa.scale*.2):12;
    const izq=at.x>view.w-61||objetivo==='bran'||destinoMapa&&destino==='bran'||!mano&&objetivo==='respuesta'&&meta?.x>at.x;
    const abajo=at.y<cab.offsetHeight+55;
    const flotar=movimiento.matches?0:1.75*Math.cos((performance.now()-t0)/240);
    const escala=view.w<=570?.79:.98;
    const x=Math.round(at.x+(izq?-1:1)*(r+flotar)-2);
    const y=Math.round(at.y+(abajo?1:-1)*(r*.62+flotar)-41);
    pluma.hidden=false;
    pluma.style.transform='translate('+x+'px,'+y+'px) scale('+(izq?-escala:escala)+','+(abajo?-escala:escala)+')';
  }
  function encuadrar(){
    if(!abierta||!frameLayout||!mesa||!tallaBran.activa||camaraLibre.activa||heldDie||classFrame.grip||benchGrip)return;
    const b=frameRect(weaponMat);
    // Reservar el alto de la explicación antes del primer agarre. Al pasar
    // de una a dos líneas la cámara no debe moverse debajo del puntero.
    const pie=cab.querySelector('.guia-pie');
    const lineas=view.w<370?4:view.w<560?3:2;
    const altoGuia=parseFloat(getComputedStyle(cab).lineHeight)*lineas+3;
    const arriba=cab.getBoundingClientRect().bottom+7+Math.max(0,altoGuia-pie.offsetHeight);
    const inferior=b.y+b.h+frameLayout.apron+8*view.deskScale;
    const bran=project(hero.x,hero.y,.14),duende=project(foe.x,foe.y,.14);
    const superior=Math.min(b.y-5*view.deskScale,Math.min(bran.y,duende.y)-view.tile*.67);
    const izquierda=Math.min(b.x,bran.x-1.23*view.tile,duende.x-.58*view.tile);
    const derecha=Math.max(b.x+b.w,bran.x+.55*view.tile,duende.x+.55*view.tile);
    const z=Math.min((view.w-16)/(derecha-izquierda),(view.height-arriba)/(inferior-superior));
    if(!Number.isFinite(z)||z<=0)return;
    camaraMapa.enfocar(z,ground((izquierda+derecha)/2,inferior-view.height/(2*z)));
    primerEncuadre=false;
    visualDirty=true;
  }
  function latir(){
    if(!abierta)return;
    if(!document.hidden&&mesa&&frameLayout&&tallaBran.activa){
      leer();
      if(primerEncuadre)encuadrar();
      senalar();
    }
    espera=setTimeout(()=>{raf=requestAnimationFrame(latir);},mano?50:98);
  }
  function recibir(a,prev){
    if(!abierta)return;
    mesa=a;
    if(capitulo==='reaccion'&&prev?.attack?.to==='bran'&&!a.attack){
      const valor=prev.roguelite?.strike?.surplus;
      const antes=prev.actors.find(x=>x.id==='bran'),ahora=a.actors.find(x=>x.id==='bran');
      const id=prev.attack.from;
      const dano=prev.actors.find(x=>x.id===id)?.hp-a.actors.find(x=>x.id===id)?.hp;
      if(valor>0&&antes&&ahora){
        const pasos=Math.max(Math.abs(antes.x-ahora.x),Math.abs(antes.y-ahora.y));
        if(pasos)resultadoDefensa='Bran se ha movido *'+pasos+(pasos===1?' loseta':' losetas')+'* sin gastar pasos de su turno.';
        else if(dano>0)resultadoDefensa='Con *'+valor+' de excedente* le has quitado *'+dano+' de Vida* al duende.';
        else resultadoDefensa='Bran sigue en su loseta. El duende no pierde Vida.';
        const libres=a.pool.filter(d=>d.value&&!d.bankKey&&['ready','reserve'].includes(d.use));
        if(libres.length===1)resultadoDefensa+=' Te queda el *'+libres[0].value+'* de Acción.';
      }
    }
    if(a.roguelite?.strike?.origin==='bran'||prev?.roguelite?.prime?.amount&&a.pool.some(d=>d.use==='spent'&&d.value===4)&&!a.pool.some(d=>d.use==='aim'))tiro=true;
  }
  function lectura(){
    return abierta?{capitulo,paso:fase,origen:actual,destino:meta}:null;
  }
  function soltar(){mano=false;}
  evento('pointerdown',e=>{if(!cab.contains(e.target)&&e.isPrimary&&e.button===0){mano=true;senalar();}});
  evento('pointerup',soltar);evento('pointercancel',soltar);evento('blur',soltar);
  evento('resize',()=>{primerEncuadre=true;});
  observador=new ResizeObserver(()=>{primerEncuadre=true;});
  observador.observe(cab);
  raf=requestAnimationFrame(latir);
  return {recibir,encuadrar,lectura,get abierta(){return abierta;},fallo(){falloRed=true;}};
}
