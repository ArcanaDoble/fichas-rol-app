// La tapa se abre al reunir físicamente frasco y coste. Del cuello sale el
// mismo tetraedro de ámbar que, al soltarlo, entra en la simulación de mesa.
function crearCuracionBran(rotX,pieza) {
  let uso=null, apertura=null, lado=null, vuelta=null;
  const suave=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
  const cuerpo=vec(.008,.021,.325), direccionCuello=vec(.4934,-.8561,.15438);
  const local=z=>cuerpo.vadd(direccionCuello.scale(z));
  const primerContacto=480, salto=310, intervalo=69;
  const bran=s=>s.actors.find(x=>x.id==='bran');
  const apoyo=a=>volumen.mesa(tokenSupports.get('bran')?.position||a);
  const escala=.588;
  // El frasco y el dado se apoyan fuera de la moneda, incluso en las
  // esquinas. Se conserva el mismo lado aunque el pago desplace otros dados.
  function asiento(table,actor){
    const c=table.cantera?volumen.mesa(peanasDirigidas.asiento(actor.id)||actor):apoyo(actor);
    const sello=[table.scene.instance,actor.x,actor.y,columns,rows].join('/');
    if(lado?.sello!==sello){
      const otros=table.actors.filter(a=>a.id!=='bran'&&!a.hidden&&!a.defeated);
      const alcance=1;
      const sitios=[[-1,0],[1,0],[0,1],[0,-1]];
      let mejor=-Infinity;
      for(const [j,[x,y]] of sitios.entries()){
        const desde={x:x*.701+y*.236,y:y*.701-x*.236};
        const hasta={x:x*.68-y*.426,y:y*.68+x*.426};
        let nota=-.05*j;
        for(const v of [desde,hasta]){
          const px=actor.x+v.x,py=actor.y+v.y;
          const libre=Math.min(px+.5,py+.5,columns-.5-px,rows-.5-py);
          nota+=Math.min(.33,libre)*5;
          for(const a of otros)nota-=3*Math.max(0,alcance-Math.hypot(px-a.x,py-a.y));
        }
        if(nota>mejor){mejor=nota;lado={sello,desde,hasta};}
      }
    }
    const punto=(v,z)=>{
      const {x,y}=oriented(v.x,v.y);
      const p=vec(c.x+x,c.y+y,0);
      p.z=relieveLosas.at(p,.22)+z;
      return p;
    };
    return {frasco:punto(lado.desde,escala*cuerpo.z+.009),dado:punto(lado.hasta,.091),centro:c};
  }
  // El servidor comparte las posturas en el plano del mapa. Mantener el
  // mismo asiento en vertical y apaisado evita que la cara tape el frasco.
  function limite(table) {
    const a=bran(table);
    if(!a||!table.roguelite?.potion?.placed||table.cantera?.descarte)return null;
    asiento(table,a);
    return {x:a.x+lado.desde.x,y:a.y+lado.desde.y,r:.246};
  }
  function piezas(table,lista) {
    const p=table?.roguelite?.potion;
    if(!p?.placed)return;
    const a=bran(table);
    if(!a||a.hidden)return;
    const i=Number(p.slot[3]);
    const bolsillo=lista.find(o=>o.cinto&&o.i===i);
    if(bolsillo?.id==='potion')bolsillo.present=false;
    const sitios=asiento(table,a);
    const junto=(id,i,v,d,caption)=>({id,i,...volumen.screen(v),d:view.tile*d,alto:v.z,
      caption,present:true,peana:sitios});
    if(table.cantera?.descarte){
      const {frasco,dado,tam}=descarteDeBran.encaje;
      lista.push({...junto('potion',i,frasco,tam,'Devolver al cinturón y rectificar la cura'),guarda:true});
      if(!p.adjusted&&!redomaDeBran.enVuelo)lista.push({...junto('cura',0,dado,tam,'Volver a tirar la curación'),
        guarda:true,q:dockedAttitude(4,table.cantera.descarte.valor,view.portrait)});
      return;
    }
    lista.push(junto('potion',i,sitios.frasco,.495,p.used?'Frasco vacío · devolver al cinturón':
      p.paid?'Poción · devolver al cinturón':'Poción · deja aquí un dado de Acción'));
    if(redomaDeBran.lista(p)&&!redomaDeBran.enVuelo){
      const dado=junto('cura',0,sitios.dado,.49,'D4 de curación · arrastra al mapa');
      dado.q=dockedAttitude(4,4,view.portrait);
      lista.push(dado);
    }
  }
  // Solo en el ensayo de reparto. Al recibir la confirmación, el mismo
  // ejemplar pasa del borde de la peana al encaje actual del cinturón.
  let espera=null, entrega=null;
  function entregar(id,mandar){
    espera=id;
    visualDirty=true;
    return mandar().finally(()=>{espera=null;visualDirty=true;});
  }
  function juntoABran(table){
    const ficha=bran(table);
    if(!ficha||ficha.hidden)return null;
    const c=apoyo(ficha);
    // El tapón queda delante del retrato y por debajo del banderín.
    return vec(c.x,c.y+.074,(c.z||0)+.196);
  }
  function salida(id,tabla) {
    return espera===id?juntoABran(tabla):null;
  }
  function trayecto(o,now){
    if(!entrega || o.id!=='potion' || o.peana)return;
    const t=(now-entrega.t)/614;
    if(t>=1||reduced.matches){entrega=null;return;}
    const r=suave((t-.155)/.775);
    const golpe=Math.sin(Math.min(1,t/.196)*Math.PI);
    const arco=4*r*(1-r);
    const sentar=Math.sin(clamp((t-.93)/.07,0,1)*Math.PI);
    if(t>.125&&!entrega.suena){
      entrega.suena=true;
      tone('sine',828,662,.1,.036);
      tone('sine',1318,1154,.075,.016,.018);
    }
    if(t>.919&&!entrega.termina){
      entrega.termina=true;
      woodSound('seat',.23,0,.94);
    }
    return {r,arco,golpe,sentar,desde:entrega.desde};
  }
  function llegada(a,prev){
    const id=a.material?.gear?.potion?.itemId;
    if(!a.ensayoBotin||!id||a.roguelite?.potion?.placed||!prev||
       prev.scene.instance!==a.scene.instance||reduced.matches){entrega=null;return;}
    if(id===prev.material?.gear?.potion?.itemId)return;
    // Unirse con el frasco ya puesto o recuperar una partida no repite la entrega.
    const desde=juntoABran(a);
    if(desde&&prev.utiles?.items.some(p=>p.id===id&&!p.bearer)){
      entrega={desde,t:performance.now()};
      visualDirty=true;
    }
  }
  function recibir(a,prev) {
    llegada(a,prev);
    const p=a.roguelite?.potion, antes=prev?.roguelite?.potion;
    if(a.cantera)descarteDeBran.recibir(a,prev,antes?.used&&a.cantera.descarte&&!prev.cantera?.descarte?
      asiento(prev,bran(prev)).frasco:null);
    if(!prev||a.scene.instance!==prev.scene?.instance||a.round!==prev.round||reduced.matches){
      uso=apertura=lado=vuelta=null;return;
    }
    if(!p?.placed)lado=null;
    if(antes?.placed&&!p&&a.active==='bran'&&prev.active==='bran'&&/^inv[0-2]$/.test(a.material?.gear?.potion?.slot)){
      vuelta={inicio:performance.now(),llena:antes.used,abierta:!!antes.paid};
    }else if(p?.placed)vuelta=null;
    if(!redomaDeBran.lista(p))apertura=null;
    else if(!redomaDeBran.lista(antes))apertura={inicio:performance.now()+(antes?.placed?0:175),sonido:0};
    const heroe=bran(a), previo=bran(prev);
    if(!p?.used||!heroe||!previo||heroe.hidden||p.adjusted){uso=null;return;}
    if(p.result===antes?.result)return;
    const piedras=Object.entries(a.material.stones||{})
      .filter(([i,p])=>p?.slot==='life'&&prev.material.stones?.[i]?.slot!=='life')
      .map(([i])=>({id:'vida'+i,desde:lifeNodes[i]&&lifePocket(lifeNodes[i])}))
      .sort((a,b)=>(b.desde?.tier||0)-(a.desde?.tier||0));
    // Si es una repetición sólo vuelven al paño las piedras que faltaban.
    const duracion=Math.max(895,primerContacto+salto+(piedras.length-1)*intervalo+35);
    uso={inicio:performance.now(),cantidad:p.gain,sonido:0,piedras,duracion,
      repetido:!!antes?.used,vertical:view.portrait};
  }
  // La sala y el lector de pantalla ya conocen el resultado. La cifra
  // grabada acompaña a las piedras y cambia cuando llegan a su encaje.
  function pendientes(now=performance.now()){
    if(!uso||reduced.matches||uso.vertical!==view.portrait)return 0;
    const tiempo=now-uso.inicio-primerContacto;
    return uso.piedras.reduce((n,p,i)=>n+Number(!!p.desde&&tiempo-i*intervalo<salto*.76),0);
  }
  function rotulo(el){
    if(el.id!=='life-count'&&el.id!=='lost-life-caption')return;
    const n=pendientes();
    if(n)return el.textContent.trim().replace(/\d+/,x=>String(Number(x)+(el.id==='life-count'?-n:n)));
  }
  function devolver(id,centro) {
    if(!uso||reduced.matches||uso.vertical!==view.portrait)return;
    const i=uso.piedras.findIndex(p=>p.id===id);
    if(i===-1)return;
    const piedra=uso.piedras[i];
    if(benchGrip?.material===id||seatingCards.has(id)||tablePieces.has(id))piedra.desde=null;
    if(!piedra.desde)return;
    const ms=performance.now()-uso.inicio-primerContacto-i*intervalo;
    if(ms>=salto)return;
    const origen=volumen.mesa(piecePocketPose(piedra.desde));
    const k=ms/salto;
    // Salir vertical, salvar el labio de madera y entrar recta en Vida.
    const alto=Math.max(origen.z,centro.z,frameSurfaceHeight())+.091;
    const u=suave((k-.19)/.59);
    const vuelo=4*u*(1-u);
    centro.x=mix(origen.x,centro.x,u);
    centro.y=mix(origen.y,centro.y,u)-.038*vuelo;
    centro.z=mix(mix(origen.z,alto,suave(k/.22)),centro.z,suave((k-.76)/.24))+.052*vuelo;
  }
  // Al rectificar, el vidrio recupera el color mientras la pieza se
  // asienta en el mismo hueco físico. El tapón vuelve por el eje del cuello.
  function rellenar(base,basis,now){
    if(!vuelta)return null;
    const k=(now-vuelta.inicio)/355;
    if(k>=1||reduced.matches){vuelta=null;return null;}
    const trago={vacia:vuelta.llena?1-suave(k/.81):0,abierta:vuelta.abierta,partes:[]};
    if(trago.abierta&&k>.33){
      const f=1-suave((k-.33)/.67);
      const tap=base.vadd(volumen.matrix(local(.447+.53*f),basis));
      const m=volumen.compose(basis,volumen.spin(f*.9,1-f*.98));
      trago.partes.push({corcho:true,base:tap.vsub(volumen.matrix(local(.447),m)),basis:m});
    }
    return trago;
  }
  function resumen(now=performance.now()){
    if(!uso||reduced.matches)return null;
    const dt=now-uso.inicio;
    if(dt>=uso.duracion)return null;
    return {vida:uso.cantidad,piedras:uso.piedras.length,porEncajar:pendientes(now),
      fase:uso.repetido?'repetir':dt<196?'alzar':dt<603?'verter':'recoger'};
  }
  function desplazar(o,centro,gestos,now,alto){
    const mano=gestos.moviendo;
    const sujeta=mano?.o.key===o.key;
    const cae=gestos.descenso(o,now);
    const k=cae?.k??(sujeta?0:1);
    const punto=cae?.p||(sujeta&&tablePoint(mano.last));
    if(punto){
      const desde=volumen.pos(punto.x,punto.y,alto);
      centro.x=mix(desde.x,centro.x,k);
      centro.y=mix(desde.y,centro.y,k);
      centro.z=mix(alto,centro.z,k)+.28*k*(1-k);
    }
    return {k,animando:!!cae&&!cae.wait,dim:cae?.diametro||o.d};
  }
  function montar(t,lista,table,now,gestos,die) {
    if(table?.cantera?.descarte){
      uso=apertura=null;
      return descarteDeBran.montar(t,pieza,cuerpo,gestos,lista,die,now,table.cantera.descarte);
    }
    const o=lista.find(v=>v.id==='potion'&&v.peana);
    if(!o){uso=apertura=null;return false;}
    const p=table.roguelite.potion;
    if(uso&&(now-uso.inicio>=uso.duracion||uso.vertical!==view.portrait||reduced.matches))uso=null;
    const {centro,frasco,dado}=o.peana;
    const giro=Math.atan2(centro.y-frasco.y,centro.x-frasco.x);
    const origen=frasco.clone();
    const arrastre=desplazar(o,origen,gestos,now,.654);
    const k=arrastre.k,alzado=1-k;
    const abrir=apertura?now-apertura.inicio:Infinity;
    const descorche=redomaDeBran.lista(p)?suave(abrir/156):p.used||redomaDeBran.enVuelo?1:0;
    const ms=uso?now-uso.inicio:Infinity;
    const servir=uso&&!uso.repetido?suave(ms/247)*(1-suave((ms-490)/324))*k:0;
    const tono=p.used?uso?.repetido?1:suave((ms-211)/260):0;
    const d=mix(arrastre.dim/view.tile*1.125,escala,k);
    const oferta=cambioDeBran.frasco&&!p.paid ? .081 : gestos.encima(o) ? .031 : 0;
    origen.z+=k*oferta+.414*servir+.045*Math.sin(descorche*Math.PI);
    const yaw=giro+1.049;
    const angulo=mix(-.16,mix(.12,yaw,servir),k);
    const basis=volumen.compose(volumen.spin(angulo,d),rotX(.122*alzado+.98*servir));
    const base=origen.vsub(volumen.matrix(cuerpo,basis));
    const boca=base.vadd(volumen.matrix(local(.424),basis));
    const partes=[];
    if(descorche>0&&abrir<370){
      const u=clamp(abrir/365,0,1);
      const tap=base.vadd(volumen.matrix(local(.445+.427*descorche),basis));
      tap.z+=.73*u*(1-u)-.232*u*u;
      const giroTapon=volumen.compose(volumen.spin(.12+1.15*u,d*(1-.98*suave((u-.48)/.52))),rotX(-2.85*u));
      partes.push({corcho:true,base:tap.vsub(volumen.matrix(local(.445),giroTapon)),basis:giroTapon});
    }
    const altura=relieveLosas.at(centro,.41);
    if(uso&&!uso.repetido&&k===1)for(let i=0;i<3;i++){
      const u=(ms-208-54*i)/272;
      if(u<0||u>=1)continue;
      const a=giro-.44+.06*i;
      // Las gotas alcanzan el canto de la moneda sin tapar la cara.
      const punto=vec(mix(boca.x,centro.x-.356*Math.cos(a),u),
        mix(boca.y,centro.y-.356*Math.sin(a),u),mix(boca.z,altura+.147,u*u));
      partes.push({base:punto,basis:volumen.compose(volumen.spin(.1,i===1?.087:.121),rotX(-.27)),luz:suave((u-.44)/.5)});
    }
    t.sobreDecorado(()=>pieza(t,'potion',base,basis,o,{abierta:descorche>0,vacia:tono,partes}));
    let animada=arrastre.animando;
    const cura=lista.find(v=>v.id==='cura');
    if(cura){
      const s=dado.clone();
      const mover=desplazar(cura,s,gestos,now,.51);
      const enMano=1-mover.k;
      const u=enMano?1:clamp((abrir-122)/388,0,1);
      const w=suave(u);
      const radio=mix(dieSize(4),.263,mover.k)*(.105+.895*suave(u*1.56));
      const b=4*u*(1-u);
      s.x=mix(boca.x,s.x,w)-.063*b;
      s.y=mix(boca.y,s.y,w);
      s.z=mix(boca.z,s.z,w)+.38*b+(gestos.encima(cura)?.041:0)+.044*Math.sin(Math.PI*clamp((abrir-510)/123,0,1));
      const q=u>=1?cura.q:new C.Quaternion().setFromAxisAngle(up,(w-1)*2.87).mult(cura.q);
      if(u>0)t.sobreDecorado(()=>die({sides:4,finish:'amber'},{q},radio,{point:s,passive:true}));
      animada=animada||mover.animando;
    }
    if(apertura){
      if(abrir>640||reduced.matches)apertura=null;
      else if(abrir>502&&apertura.sonido<2){
        apertura.sonido=2;woodSound('seat',.31,0,1.12);
      }else if(abrir>59&&!apertura.sonido){
        apertura.sonido=1;tone('sine',390,952,.103,.071);tone('triangle',1520,1898,.066,.029,.022);
      }
    }
    if(uso){
      if(ms>=primerContacto+salto&&uso.sonido<2){
        uso.sonido=2;woodSound('seat',.31,0,.98);
      }else if(ms>=primerContacto&&!uso.sonido){
        uso.sonido=1;tone('sine',536,854,.128,.071);tone('sine',873,1230,.1,.041,.086);
      }
    }
    return animada||!!apertura||!!uso;
  }
  return {recibir,piezas,resumen,devolver,montar,rotulo,pendientes,rellenar,limite,
    entregar,salida,trayecto,get recogiendo(){return !!entrega&&performance.now()-entrega.t<614&&!reduced.matches;}};
}
