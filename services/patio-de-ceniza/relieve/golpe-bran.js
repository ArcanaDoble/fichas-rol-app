// La sala es dueña de la tirada, la pérdida de Vida y las caras. El instante
// en que las dos peanas se tocan da la entrada al sonido y la lectura en la ficha.
function crearGolpeBran(){
  const pausa=145;
  let ultimo=null,herida=null,rival=null,peso=0,aporte=null,pendiente=false,alarma=0;
  function reiniciar(){
    if(alarma){clearTimeout(alarma);alarma=0;}
    ultimo=null;herida=null;rival=null;peso=0;aporte=null;
  }
  function recibir(a,prev){
    const r=a.roguelite;
    if(!prev||a.scene.instance!==prev.scene.instance||!r?.furyBoard||prev.round!==a.round){
      reiniciar();return;
    }
    const now=performance.now(),final=r.furyResult;
    const golpe=a.attack?.from==='bran'?a.attack:null;
    const ancla=golpe?.rolls[0]||final?.anchor;
    if(!ancla||a.attack&&!golpe){reiniciar();return;}
    if(final&&!golpe&&prev.roguelite?.furyResult?.anchor===ancla&&!herida)return;
    if(ancla!==ultimo){reiniciar();ultimo=ancla;}
    const id=golpe?.to||final?.target;
    const actual=a.actors.find(x=>x.id===id);
    if(!actual){reiniciar();return;}
    const asiento=peanasDirigidas.asiento?.(id);
    const escala=asiento?.tamano||actual.size||1;
    if(!rival)rival=asiento||{x:actual.x+(escala-1)/2,y:actual.y+(escala-1)/2,z:0};
    peso=golpe?.pressure??final?.pressure;
    const caras=golpe?golpe.rolls.map(k=>a.rolls.find(x=>x.id===k)).filter(Boolean):final.dice;
    const n=caras.length,ultima=caras[n-1];
    if(ultima&&n!==aporte?.n&&['Furia','Crítico'].includes(ultima.type||ultima.label))
      aporte={n,valor:ultima.value,t:now};
    if(!final||golpe||herida||prev.roguelite?.furyResult?.anchor===final.anchor)return;

    const golpeFisico=peanasDirigidas.golpe();
    const enlazado=golpeFisico?.from==='bran'&&golpeFisico.to===id&&!golpeFisico.hit;
    const perdida=Math.max(0,final.lost);
    const desenlace=actual.defeated?'derrota':perdida?'herida':'bloqueo';
    herida={id,ancla,escala,desenlace,perdida,inicio:null,previo:0,dir:{x:1,y:0}};
    // Una actualización agrupada puede traer el resultado sin la embestida.
    // Nunca se vuelve a crear un golpe antiguo al recargar la misma sala.
    if(!enlazado||reduced.matches)herida.inicio=now;
    otra();
  }
  function otra(){
    if(pendiente)return;
    pendiente=true;
    requestAnimationFrame(()=>{pendiente=false;visualDirty=true;});
  }
  const edad=now=>herida?.inicio==null?-1:Math.max(0,now-herida.inicio);
  const acabar=()=>herida.desenlace==='bloqueo'?1740:2350;
  // El indicador es parte del paño. Después del retroceso basta con
  // despertar la mesa una vez para recuperar el recuento de Acción.
  function montar(){
    if(!herida)return;
    const ms=edad(performance.now());
    if(ms<0||ms>=acabar())return;
    if(!reduced.matches&&ms<525)otra();
    else if(!alarma)alarma=setTimeout(()=>{alarma=0;visualDirty=true;},Math.ceil(acabar()-ms));
  }
  // Este gancho se llama durante el propio paso de las peanas. Sólo la
  // fractura espera. La simulación, el reloj y los demás puestos continúan.
  function contener(h){
    if(!herida||h.from!=='bran'||herida.id!==h.to||reduced.matches)return false;
    herida.previo=h.lunge?clamp(h.t/blowContactTime,0,1):1;
    herida.dir=h.dir;
    rival={...h.end,z:0};
    if(herida.previo<1)return false;
    const now=performance.now();
    if(herida.inicio==null){
      herida.inicio=now;
      h.tocado=true;
      if(herida.desenlace==='bloqueo'){
        tone('sine',1480,1320,.104,.091);
        tone('sine',2316,2208,.215,.041,.008);
        tone('triangle',445,122,.085,.078,.012);
      }else strikeSound();
    }
    return herida.desenlace==='derrota'&&edad(now)<pausa;
  }
  function resumen(){
    if(!rival)return null;
    const now=performance.now(),ms=edad(now);
    if(herida&&ms>=acabar())return null;
    const fin=ms>=0;
    const fase=!herida?'tirada':!fin?'aproximación':
      reduced.matches?'reposo':herida.desenlace==='derrota'&&ms<pausa?'pausa':
      ms<430?(herida.perdida?'contacto':'rebote'):'reposo';
    return {presion:peso,aporte:aporte&&now-aporte.t<1000?aporte.valor:null,
      vidaPerdida:fin?herida.perdida:null,desenlace:fin?herida.desenlace:null,fase};
  }
  // El canto cercano se alza y el opuesto sigue apoyado. No se altera ni el
  // cuerpo de colisión, ni la casilla compartida, ni la proyección del retrato.
  function peana(id,b){
    if(id!==herida?.id||b.enMano||reduced.matches||herida.desenlace==='derrota')return b;
    const ms=edad(performance.now());
    if(ms<0||ms>525)return b;
    const bloquea=!herida.perdida, t=ms*.001;
    const fuerza=bloquea?.32:Math.min(1.25,.78+.14*herida.perdida);
    const onda=Math.sin(t*(bloquea?32:22))*Math.exp(-t*8.15)*(1-t/.525);
    const k=onda*fuerza, avance=k*.245, inclinacion=-k*.485;
    const {dir,escala}=herida;
    return {...b,x:b.x+dir.x*avance,y:b.y+dir.y*avance,
      leanX:b.leanX+inclinacion*dir.x,leanY:b.leanY+inclinacion*dir.y,
      z:b.z+radius*escala*Math.abs(Math.sin(inclinacion))};
  }
  // El dado ya se leyó. Si quedó SOBRE el retrato, rodará fuera de su canto
  // conservando la cara. Emitir el apoyo una vez con la tirada para que
  // todos los puestos conserven la misma posición, también después de recargar.
  const apoyos=new WeakMap();
  function apoyar(mando,dados,mesa,op,frasco=null){
    const cura=op==='rog.heal';
    if(mando.actor!=='bran'||!cura&&(!mesa.roguelite?.furyBoard||
       (op!=='attack'&&op!=='rog.extra')))return;
    const id=cura?'bran':mando.target||mesa.attack?.to,peon=mesa.actors.find(a=>a.id===id);
    if(!peon||peon.defeated||peon.hidden)return;
    const asiento=peanasDirigidas.asiento?.(id);
    const n=asiento?.tamano||peon.size||1,c=asiento||{x:peon.x+(n-1)/2,y:peon.y+(n-1)/2};
    const radios=mesa.actors.filter(a=>!a.defeated&&!a.hidden).map(a=>{
      const puesto=peanasDirigidas.asiento?.(a.id);
      if(puesto)return {...puesto,r:radius*puesto.tamano};
      const s=a.size||1;
      return {x:a.x+(s-1)/2,y:a.y+(s-1)/2,r:radius*s};
    });
    if(frasco)radios.push(frasco);
    for(const d of new Set([...gearOnMap(),...visibleStock(),...resultDice()])){
      if(!dados.includes(d)&&d.body)radios.push({...copy(d.body.position),r:d.size});
    }
    const huecos=mando.poses.map((p,i)=>({...p,r:dados[i].size}));
    for(const [i,p] of mando.poses.entries()){
      const d=dados[i],r=d.size,h=restingHeight(d,d.body.quaternion);
      if(p.sheet||p.chest)continue;
      const solapa=frasco&&distance(frasco,p)<r+frasco.r+.016;
      if(!solapa&&(distance(c,p)>radius*n+.025||(!cura&&p.z<h+.042)))continue;
      const eje=distance(p,c)>.08?Math.atan2(p.y-c.y,p.x-c.x):.56;
      const separado=({x,y})=>!mesa.scene.edges.some(e=>{
        if(e.kind==='door'&&e.open)return false;
        const horizontal=e.axis==='h',u=horizontal?x:y,v=horizontal?y:x;
        const a=horizontal?e.x:e.y,b=(horizontal?e.y:e.x)-.5;
        const u0=horizontal?c.x:c.y,v0=horizontal?c.y:c.x;
        const k=clamp((b-v0)/(v-v0||.00001),0,1);
        return Math.abs(mix(v0,v,k)-b)<r+.06&&Math.abs(mix(u0,u,k)-a)<.54+r;
      });
      for(let j=0;j<20;j++){
        const a=eje+(j%2?1:-1)*Math.ceil(j/2)*Math.PI/10;
        const ranura=radius*n+r+.135;
        const b={x:c.x+ranura*Math.cos(a),y:c.y+ranura*Math.sin(a),z:h+.002};
        if(distance(boardDiePosition(b,d),b)>.001||!separado(b))continue;
        if(radios.some(v=>distance(b,v)<r+v.r+.04)||
           huecos.some((v,k)=>k!==i&&distance(b,v)<r+v.r+.03))continue;
        if(mesa.scene.props.some(o=>!o.hidden&&distance(b,o)<.38+r)||
           Math.abs(relieveLosas.at(volumen.mesa(b),r))>.02)continue;
        if(!reduced.matches)apoyos.set(d,{desde:{...p},hasta:b,instante:performance.now()});
        Object.assign(p,b);Object.assign(huecos[i],b);
        break;
      }
    }
  }
  function deslizar(d,p){
    const salida=apoyos.get(d);
    if(!salida)return p;
    const now=performance.now();
    if(heldModelFor(d)||now-salida.instante>1800||reduced.matches){
      apoyos.delete(d);return p;
    }
    if(distance(p,salida.hasta)>.08)return p;
    salida.inicio??=now;
    const ms=now-salida.inicio;
    if(ms>374){apoyos.delete(d);return p;}
    otra();
    const u=clamp(ms/294,0,1),k=1-(1-u)**1.5;
    const {desde}=salida;
    return {...p,x:mix(desde.x,p.x,k),y:mix(desde.y,p.y,k),
      z:mix(desde.z,p.z,u*u)+u*(1-u)*.255+.03*Math.sin(Math.PI*clamp((ms-294)/80,0,1))};
  }
  // Usar el dado físico del arma, con su orientación y su cara confirmada.
  // El rebote termina en la postura de la sala. Cogerlo interrumpe el gesto.
  function dado(d,p,r){
    if(!herida||d.directedId!==herida.ancla||!p?.q||reduced.matches||
        herida.desenlace!=='bloqueo'||herida.apartado)return deslizar(d,p);
    const ms=edad(performance.now());
    if(ms>=475){apoyos.delete(d);return p;}
    if(heldModelFor(d)||d.sheet||d.inSpent||d.chestAnchor||d.marker||!valid(p)){
      herida.apartado=true;return p;
    }
    const dx=p.x-rival.x,dy=p.y-rival.y,dist=Math.hypot(dx,dy);
    if(dist>2.65)return p;
    const lado=dist>.16?{x:dx/dist,y:dy/dist}:{x:herida.dir.y,y:herida.dir.x};
    const borde=radius*herida.escala+.45*r;
    const ida=ms<0, u=ida?clamp((herida.previo-.14)/.86,0,1):clamp(ms/375,0,1);
    const k=ida?u*u:(1-u)**2;
    const arco=4*u*(1-u),bote=ms<375?0:Math.sin(Math.PI*(ms-375)/100);
    const fuerza=ida?.12:.29;
    const giro=new C.Quaternion();
    giro.setFromAxisAngle(vec(-lado.y,lado.x,0),-(.67*k+arco*(ida?-.44:1.04)));
    const base=ida&&apoyos.get(d)?.desde||p;
    return {...p,x:mix(base.x,rival.x+lado.x*borde,k),
      y:mix(base.y,rival.y+lado.y*borde,k),
      z:mix(base.z,.134*herida.escala+.65*r,k)+arco*fuerza+.033*bote,
      q:giro.mult(p.q,new C.Quaternion())};
  }
  return {recibir,resumen,contener,peana,apoyar,dado,montar};
}
