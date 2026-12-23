// Una sola línea de guía pertenece al mueble. El texto y el lector de
// pantalla comparten el gesto, pero ninguna capa intercepta el puntero.
const vozDeMesa=(()=>{
  let aviso=null, vencimiento=0, pagina=0, impresa=null;
  const guia=()=>document.documentElement.hasAttribute('data-guia-bran');
  const escena=()=>direccion.estado?.scene.instance;
  // La simulación conserva las explicaciones completas para el lector de
  // pantalla. En la madera sólo hace falta indicar el siguiente gesto.
  const breves=new Map([
    ['El cambio necesita un dado de acción.','Falta un dado de acción'],
    ['Toca el dado de acción que quieres gastar.','Elige un dado de pago'],
    ['Escoge uno de los dados de acción lanzados.','Elige un dado lanzado'],
    ['Fuera de alcance. Acerca la peana de Bran al objetivo.','Acerca a Bran'],
    ['Equipa el arma en una mano de Bran.','Empuña el arma'],
    ['Termina el golpe antes de volver a lanzar ese dado.','Termina el golpe'],
    ['Pon Atletismo sobre la peana de Bran.','Huellas a Bran'],
  ]);
  function retirar(){
    if(!aviso)return;
    clearTimeout(vencimiento);clearTimeout(pagina);
    aviso=null;impresa=null;visualDirty=true;
  }
  function decir(texto){
    if(!camaraLibre.volumen||!direccion.estado||!texto||camaraLibre.activa||
      document.querySelector('dialog[open]'))return false;
    retirar();
    if(tallaBran.activa)texto=breves.get(texto)||texto;
    aviso={texto,escena:escena(),t:performance.now()};
    vencimiento=setTimeout(retirar,clamp(1700+texto.length*32,2550,5400));
    visualDirty=true;
    return true;
  }
  window.addEventListener('pointerdown',retirar,true);
  window.addEventListener('keydown',retirar,true);
  function recibir(a,prev){
    if(!aviso)return;
    if(a.scene.instance!==aviso.escena||a.round!==prev?.round||a.active!==prev?.active||
       a.pool?.some((d,i)=>d.rollId!==prev?.pool?.[i]?.rollId||d.use!==prev?.pool?.[i]?.use)||
       a.attack?.rolls[0]!==prev?.attack?.rolls[0]||a.attack?.guard!==prev?.attack?.guard||
       a.roguelite?.strength!==prev?.roguelite?.strength)
      retirar();
  }
  // El arma sigue sus reglas normales. La pista sólo ofrece una talla que
  // el puesto conserva y puede usar sobre el mismo objetivo que el dado.
  function arma(id,blanco){
    const mesa=direccion.estado;
    if(mesa.attack)return {texto:'Termina el golpe'};
    if(mesa.active!=='bran')return {texto:'Espera tu turno'};
    if(!handWeapons().includes(id))return {texto:'Un dado a la funda'};
    const marcas=mesa.pool.filter(d=>d.use==='aim');
    const objetivo=blanco||marcas[0]?.target;
    if(!objetivo)return {texto:'Marca al rival primero'};
    if(id==='greatsword'&&!repartoMesa.permiteLanzar(mesa,objetivo)){
      const reglas=mesa.roguelite;
      const coste=fittedGear[id].cost-Number(reglas?.strength===objetivo);
      if(marcas.filter(d=>d.target===objetivo).length<coste){
        const indice=reglas?.talents?.findIndex(t=>t.name==='Fuerza'&&!t.spent)??-1;
        if(indice<0)return {texto:'Falta otro dado'};
        const libre=mesa.pool.some(d=>d.value&&!d.bankKey&&['ready','reserve'].includes(d.use));
        return {texto:libre?'Otro dado o Fuerza':'Fuerza al rival',talento:indice};
      }
    }
    return {texto:'Al rival marcado'};
  }
  function faltaAccion(id,blanco){
    const pista=arma(id,blanco);
    direccion.aviso(pista.texto);
    if(aviso)aviso.talento=pista.talento;
    return false;
  }
  function sugiere(o){
    if(o.used||o.caption!=='Fuerza'||guia())return false;
    if(aviso)return aviso.talento===o.i;
    const h=heldDie;
    return h?.kind==='gear'&&h.gear==='greatsword'&&!h.release&&arma(h.gear).talento===o.i;
  }
  function equipo(g){
    if(g.release)return '';
    const pieza=fittedGear[g.material];
    if(!tallaBran.activa)return pieza?.name||'Vida';
    if(g.role==='life'){
      const enFicha=Number.isInteger(room.bench.stones[g.index]);
      const destino=g.ghost&&lifeAt(g.last);
      if(destino==='rack')return enFicha?'Vuelve a su sitio':'Recuperas 1 de Vida';
      if(enFicha&&destino)return 'Pierdes 1 de Vida';
      return enFicha?'Retira un corazón':'Devuélvelo a Vida';
    }
    if(!pieza)return '';
    const origen=room.bench.gear[g.material];
    if(!gearMovable()&&origen!=='table')return 'Termina el golpe';
    if(g.ghost){
      const destino=tallaBran.destino(g.last,g.material)||slotAt(g.last);
      if(handSet(destino)>=0&&handSet(origen)>=0&&handSet(destino)!==handSet(origen)){
        const mesa=direccion.estado;
        if(mesa.attack||mesa.active!=='bran')return 'Espera tu turno';
        if(mesa.roguelite?.phase==='turnos')return 'Paga con un dado';
      }
      const mismo=destino===origen||g.material==='greatsword'&&handSet(destino)===handSet(origen);
      if(destino&&!mismo&&slotFits(g.material,destino))return pieza.supply?'Suelta para guardar':'Suelta para equipar';
    }
    if(pieza.supply)return 'Al cinto o a la mesa';
    if(pieza.kind==='body'&&origen==='table')return 'Al hueco de Armadura';
    if(pieza.kind==='acc'&&origen==='table')return 'A un hueco libre';
    if(pieza.kind)return 'Al hueco o a la mesa';
    if(g.material==='greatsword')return 'Ocupa dos manos';
    return 'A la mano o a la mesa';
  }
  function frase(title){
    if(aviso)return aviso.texto;
    if(guia())return '';
    const h=heldDie,mesa=direccion.estado;
    if(mesa?.cantera&&!h&&!benchGrip&&!peanasDirigidas.ocupada&&!tallaBran.pista())return '';
    if(h&&!h.release){
      if(h.kind==='fresh'){
        if(h.moved&&masterPrototype&&spentTray.hit(h.latest,h))return 'Lanza primero el d'+room.dice[h.index].s;
        return h.moved&&overClassSheet(h.latest)?'Déjalo en la ficha':'Lanza el d'+room.dice[h.index].s+' en el mapa';
      }
      if(h.kind==='stock'&&tallaBran.activa){
        const d=mesa.pool[h.index];
        if(d?.use==='spent')return mesa.attack?'Termina el golpe':'Vuelve a Acción';
        if(defensaDeBran.pendiente()&&d?.value)
          return h.moved&&h.defensa?h.defensa.texto:'Lleva el '+d.value+' a Bran';
        if(cambioDeBran.sobre)return 'Suelta para cambiar';
        if(cambioDeBran.frasco)return cambioDeBran.pista();
        if(d?.use==='aim')return 'Devuélvelo a Acción';
        if(mesa.roguelite?.potion?.placed&&!mesa.roguelite.potion.paid)return 'Dado al frasco';
        if(!h.moved&&d)return mesa.active==='bran'?'Al rival o a la funda':'Espera tu turno';
      }
      if(h.kind==='gear'&&tallaBran.activa&&h.gear!=='potion')return arma(h.gear).texto;
      const frasco=mesa.roguelite?.potion;
      if(h.kind==='result'&&frasco?.result&&h.source?.directedId===frasco.result&&!frasco.adjusted)
        return mesa?.cantera?'A Descarte o a Bran para repetir':'A Bran para repetir';
      return title;
    }
    if(tallaBran.activa){
      const objeto=tallaBran.pista();
      if(objeto)return objeto;
      if(replicaDeBran.activa()&&mesaRoguelite.replicaFisica()?.sujeta)
        return mesa?.cantera&&mesa.cantera.contraataque==null?'A una losa o a Acción':'Al rival o a una loseta';
      if(peanasDirigidas.ocupada&&direccion.seleccion==='bran'&&defensaDeBran.pendiente()){
        const n=defensaDeBran.resumen().amenaza;
        return mesa?.cantera?'Toca el dado del ataque':n?'Al tocar, pierdes '+n+' de Vida':'Toca para parar';
      }
    }
    if(benchGrip?.material)return equipo(benchGrip);
    if(peanasDirigidas.ocupada)return mesa.actors.find(a=>a.id===direccion.seleccion)?.name||'';
    // Los instrumentos armados conservan su instrucción hasta su uso.
    return direccion.enHerramienta?title:'';
  }

  // Los bordes de la pieza son los mismos que usa el herraje 3D. Si al
  // acercarse queda fuera de campo, buscamos madera junto al tirador de
  // Equipo. Nunca se fija el texto al borde de la ventana.
  function madera(title){
    const k=camaraMapa.scale;
    const top=rawBoardPoint(0,($('guia-bran')||document.querySelector('.mast')).getBoundingClientRect().bottom).y;
    const hueco=localBox(title);
    ajustarNotaMapa(hueco);
    const huecos=[];
    function proponer(zona,izq,der,y,h){
      const mitad=(izq+der)*.5;
      const ancho=2*Math.min((der-izq)*.5,mitad-7,view.w-7-mitad);
      const alto=Math.min(h,2*(y-top),2*(view.height-4-y));
      if(ancho<(zona==='cinto'?76:92)||alto<12.5)return;
      const p=camaraMapa.table({x:mitad,y});
      huecos.push({zona,x:p.x,y:p.y,w:ancho/k,h:alto/k});
    }
    const a=camaraMapa.screen(hueco);
    if(hueco.w>0)proponer('norte',a.x,a.x+hueco.w*k,a.y+hueco.h*k*.5,hueco.altoLibre||27*k);
    if(!frameLayout||document.body.dataset.mostrador==='libre')return huecos;
    const b=frameRect(weaponMat),tirador=frameRect(drawerHandle);
    const inicio=camaraMapa.screen(b),ancho=b.w*k;
    const piso=inicio.y-6*k;
    if(drawerProgress>.04){
      // Cuando Equipo cubre el tirador, la veta visible a ambos lados del
      // cajón sigue libre. Dejar intactos los huecos y las piezas del mapa.
      if(drawer.dataset.axis==='up'&&!drawerLeaf.hidden){
        const cajon=frameRect(drawerLeaf),origen=camaraMapa.screen(cajon);
        const canto=camaraMapa.screen(volumen.screen(vec(0,view.rows+tallerNogal.rim,0))).y+12*k;
        const techo=Math.max(canto,piso-52*k,origen.y);
        const y=(techo+piso)/2,h=piso-techo;
        proponer('equipo',origen.x+cajon.w*k+10*k,inicio.x+ancho-6*k,y,h);
        proponer('equipo',inicio.x+6*k,origen.x-10*k,y,h);
      }
      // En vertical el cajón puede ocupar todo el ancho. Las tres piezas
      // han subido con él, dejando libre el cuero del cinturón.
      if(!huecos.length&&drawerProgress>.96&&tallaBran.activa){
        const c=tallaBran.huecoCinto(),p=camaraMapa.screen(c);
        proponer('cinto',p.x+4,p.x+c.w*k-4,p.y+c.h*k*.51,c.h*k*.99);
      }
      return huecos;
    }
    if(view.furniture?.side){
      proponer('ficha',inicio.x+ancho*.2,inicio.x+ancho*.94,piso-15*k,26*k);
      return huecos;
    }
    const sur=relojeriaDeMesa.reparto().sur, tile=view.tile*k;
    const derecho=sur[sur.length-1],izquierdo=sur[0];
    const debajo=camaraMapa.screen(volumen.screen(izquierdo.centro)).y+
      .326*izquierdo.escala*tile*view.q+10*k;
    const fin=camaraMapa.screen(tirador).y-4*k;
    if(fin-debajo>25)
      proponer('sur',inicio.x+ancho*.14,inicio.x+ancho*.86,(debajo+fin)*.5,fin-debajo);
    const canto=camaraMapa.screen(volumen.screen(vec(0,view.rows+tallerNogal.rim,0))).y+12*k;
    const t=camaraMapa.screen(tirador),techo=Math.max(canto,piso-51*k);
    const y=(techo+piso)/2,h=piso-techo;
    const x0=camaraMapa.screen(volumen.screen(izquierdo.centro)).x-izquierdo.largo*tile*.5;
    const x1=camaraMapa.screen(volumen.screen(derecho.centro)).x+derecho.largo*tile*.5;
    proponer('ficha',Math.max(x1+16*k,t.x+tirador.w*k+10*k),inicio.x+ancho-6*k,y,h);
    proponer('retrato',inicio.x+9*k,Math.min(x0-16*k,t.x-10*k),y,h);
    // En formato compacto la anchura útil se recupera justo debajo de
    // Medir. Dejar libre la muesca de madera desde la que se alza la ficha.
    const bajo=Math.max(debajo-7*k,t.y-4*k);
    const maxY=piso-4*k;
    proponer('tirador',inicio.x+2*k,t.x-5*k,(bajo+maxY)/2,maxY-bajo);
    return huecos;
  }
  function repartir(texto,w){
    let fila='';
    const lineas=[];
    for(const palabra of texto.split(/\s+/)){
      const opcion=fila?fila+' '+palabra:palabra;
      if(fila&&ctx.measureText(opcion).width>w){lineas.push(fila);fila=palabra;}
      else fila=opcion;
    }
    if(fila)lineas.push(fila);
    // En el flanco del cajón, evitar dejar una sola palabra en otra línea
    // o separar la preposición de su destino. Sólo para pistas cortas.
    if(lineas.length===2){
      let mejor=Infinity;
      const palabras=texto.split(/\s+/);
      for(let i=1;i<palabras.length;i++){
        const a=palabras.slice(0,i).join(' '),b=palabras.slice(i).join(' ');
        const l=ctx.measureText(a).width,r=ctx.measureText(b).width;
        if(Math.max(l,r)>w)continue;
        const corte=/\b(a|al|la|el|un|en|de|o|y|para|con)$/i.test(a);
        const coste=Math.abs(l-r)+(corte?w:0);
        if(coste<mejor){mejor=coste;lineas[0]=a;lineas[1]=b;}
      }
    }
    return lineas;
  }
  function pintar(){
    impresa=null;
    const title=$('hint-title'),texto=frase(title.textContent);
    if(!texto)return;
    const espacios=madera(title);
    if(!espacios.length)return;
    const style=getComputedStyle(title),k=camaraMapa.scale;
    const grande=clamp(parseFloat(style.fontSize)*k,view.w<560?14:15,23)/k;
    const minimo=Math.min(grande,13/k);
    ctx.save();
    let mejor=null;
    for(const r of espacios){
      for(const size of [grande,(grande+minimo)/2,minimo]){
        const font='italic '+style.fontWeight+' '+size+'px '+style.fontFamily;
        ctx.font=font;
        const lineas=repartir(texto,r.w);
        const maxima=Math.max(1,Math.floor(r.h/(size*1.12)));
        if(lineas.length>maxima&&mejor&&lineas.length/maxima>=mejor.lineas.length/mejor.maxima)continue;
        mejor={r,font,size,lineas,maxima};
        if(lineas.length<=maxima)break;
      }
      if(mejor.lineas.length<=mejor.maxima)break;
    }
    const {r,font,size,lineas,maxima}=mejor;
    ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';
    // Si sólo hay una línea disponible, mostrar la ayuda completa por
    // tramos en el mismo sitio. El lector de pantalla recibe el texto entero.
    const bloques=Math.ceil(lineas.length/maxima);
    const edad=aviso?performance.now()-aviso.t:0;
    // Un pequeño ajuste evita partir una consigna corta en dos.
    const cabe=ctx.measureText(texto).width<=r.w*1.14;
    const inicio=bloques>1&&aviso&&!cabe?Math.min(bloques-1,Math.floor(edad/1580))*maxima:0;
    const visibles=cabe||(!aviso&&bloques>1)?[texto]:lineas.slice(inicio,inicio+maxima);
    const y=r.y-(visibles.length-1)*size*.57;
    impresa={ancla:r.zona,texto:visibles.join(' '),aviso:!!aviso,
      centro:camaraMapa.screen({x:r.x,y:r.y})};
    for(let i=0;i<visibles.length;i++){
      const texto=visibles[i],v=y+i*size*1.14;
      ctx.fillStyle='#160b07';ctx.fillText(texto,r.x,v+1.3/k,r.w);
      ctx.fillStyle=aviso?'#ffdda0':style.color;ctx.fillText(texto,r.x,v,r.w);
    }
    ctx.restore();
    if(aviso){
      clearTimeout(pagina);
      if(!cabe&&inicio+maxima<lineas.length)
        pagina=setTimeout(()=>{visualDirty=true;},(1+inicio/maxima)*1580-edad+1);
    }
  }
  return {decir,recibir,pintar,retirar,faltaAccion,sugiere,resumen:()=>impresa};
})();
