// Tinta sobre las losas. Sólo se dibujan la dirección del ataque, los
// pasos propios y los destinos que aceptan la pieza que se tiene en la mano.
const sendaDeCombate=(()=>{
  let entrada=0,firma='',indicacion=null;
  const pluma=new Image();
  pluma.onload=()=>{visualDirty=true;};
  pluma.src='data:image/svg+xml,'+encodeURIComponent(tintaPluma(80,86));
  const centro=p=>project(p.x,p.y,.1*p.tamano);
  // La curva se aparta de las otras peanas y del dado que espera en el
  // canto del atacante. En vertical la mesa está girada un cuarto de vuelta.
  function camino(a,b,k,otros){
    const alfa=centro(a),beta=centro(b),t=view.tile;
    const angulo=Math.atan2(beta.y-alfa.y,beta.x-alfa.x);
    const perspectiva=Math.hypot(Math.cos(angulo),Math.sin(angulo)/view.q);
    const r=radius*t/perspectiva;
    const l=distance(alfa,beta),inicio=r*a.tamano,fin=l-r*b.tamano;
    ctx.save();ctx.translate(alfa.x,alfa.y);ctx.rotate(angulo);
    const escala=clamp(t/108,.73/camaraMapa.scale,1.52/camaraMapa.scale);
    // El tramo final se posa como una punta de flecha sobre el canto.
    const tip=fin+escala,cola=inicio-2*escala;
    ctx.lineJoin='round';ctx.lineCap='round';
    const ancho=tip-cola;
    if(ancho>24*escala){
      const latigo=Math.min(.29*t,ancho*.17);
      const coste=h=>{
        let total=0;
        const c=Math.cos(angulo),s=Math.sin(angulo);
        for(const v of otros){
          const x=v.x-alfa.x,y=v.y-alfa.y;
          const u=clamp((c*x+s*y-cola)/ancho,0,1);
          const sep=Math.hypot(x*c+y*s-(cola+u*ancho),-x*s+y*c-4*u*(1-u)*h);
          total+=Math.max(0,v.r+5*escala-sep);
        }
        return total;
      };
      const h=coste(latigo)<=coste(-latigo)?latigo:-latigo;
      const X=u=>mix(cola,tip,u),Y=u=>4*u*(1-u)*h;
      const trazo=(color,grosor,desde,hasta)=>{
        ctx.strokeStyle=color;ctx.lineWidth=grosor*escala;
        ctx.beginPath();
        for(let i=0;i<=36;i++){
          const u=mix(desde,hasta,i/36);
          ctx.lineTo(X(u),Y(u));
        }
        ctx.stroke();
      };
      trazo('#280c09cf',6,0,1);
      trazo('#efb767',4.2,0,1);
      trazo('#aa3022',2.45,0,1);
      if(ancho>72*escala){
        // Las plumas miran al blanco. La misma dirección se puede leer
        // con el movimiento reducido o después del primer recorrido.
        for(const u of [.25,.30]){
          ctx.save();ctx.translate(X(u),Y(u));ctx.rotate(Math.atan2(4*h*(1-2*u),ancho));
          ctx.scale(escala,escala);ctx.beginPath();
          ctx.moveTo(-5,-5);ctx.lineTo(0,0);ctx.lineTo(-5,5);
          ctx.strokeStyle='#572016';ctx.lineWidth=4;ctx.stroke();
          ctx.strokeStyle='#ffda91';ctx.lineWidth=1.6;ctx.stroke();ctx.restore();
        }
      }
      if(k<1){
        const v=1-(1-k)**2;
        trazo('#fff5cb',2.4,Math.max(0,v-.123),v);
      }
      ctx.translate(tip,0);ctx.rotate(Math.atan2(-h*4,ancho));
    }else{
      ctx.translate((cola+tip)*.5+4*escala,0);
      const chico=clamp(ancho/(21*escala),.46,.86);
      ctx.scale(chico,chico);
    }
    ctx.scale(escala,escala);
    ctx.beginPath();ctx.moveTo(3,0);ctx.lineTo(-16,-8);ctx.lineTo(-11,0);ctx.lineTo(-16,8);ctx.closePath();
    ctx.strokeStyle='#32150d';ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle='#ffd38f';ctx.lineWidth=1.5;ctx.stroke();
    ctx.fillStyle='#aa3921';ctx.fill();
    ctx.beginPath();ctx.moveTo(3,0);ctx.lineTo(-16,-8);ctx.lineTo(-11,0);ctx.fillStyle='#fc9255';ctx.fill();
    ctx.restore();
  }
  function huella(x,y,z,izq,viva){
    ctx.save();ctx.translate(x,y);ctx.scale(izq?-z:z,z);
    ctx.rotate(.18);
    ctx.beginPath();ctx.moveTo(-2,1);ctx.bezierCurveTo(-3,-1,-5,-7,-1,-8);
    ctx.bezierCurveTo(3,-9,4,-5,3,-2);ctx.lineTo(1,1);ctx.closePath();
    ctx.moveTo(-2,3);ctx.lineTo(1,3);ctx.lineTo(1,6);ctx.quadraticCurveTo(-1,7,-2,6);ctx.closePath();
    ctx.lineJoin='round';ctx.lineWidth=2.2;ctx.strokeStyle='#1f1810';ctx.stroke();
    ctx.fillStyle=viva?'#ffe0a6':'#74563b';ctx.fill();
    ctx.restore();
  }
  function rotulo(x,y,size,texto,tono){
    ctx.save();ctx.font='700 '+size+'px "Cinzel de clase",Georgia,serif';ctx.lineJoin='round';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=Math.max(2,size*.22);
    ctx.strokeStyle='#150c08';ctx.strokeText(texto,x,y);ctx.fillStyle=tono;ctx.fillText(texto,x,y);
    ctx.restore();
  }
  // La misma señal sirve para una casilla compartida y para el perímetro
  // de un Grande. Sólo se graba en destinos legales al levantar la peana.
  const filo=new Path2D('M0 -13L2 -8L1.7 4L5 3L5 5.3L1 6L1 9L2 10L0 12L-2 10L-1 9L-1 6L-5 5.3L-5 3L-1.7 4L-2 -8Z');
  const bisel=new Path2D('M0 -12L-1.65 -8L-1.3 4H0Z');
  const guarda=new Path2D('M-5 4L0 5L5 4M0 9L0 11');
  function cruce(x,y,z,preparado){
    ctx.save();ctx.translate(x,y);ctx.scale(z,z);ctx.lineJoin='round';
    for(const lado of [-1,1]){
      ctx.save();ctx.rotate(lado*.78);
      ctx.lineWidth=3.4;ctx.strokeStyle='#25120c';ctx.stroke(filo);
      ctx.fillStyle=lado<0?'#ab3a24':'#866244';ctx.fill(filo);
      ctx.fillStyle=lado<0?'#ff9b67':preparado?'#fffad1':'#ffe6b4';ctx.fill(bisel);
      ctx.lineWidth=1.5;ctx.strokeStyle='#f9c779';ctx.stroke(guarda);ctx.restore();
    }
    ctx.restore();
  }
  function pasosPosibles(m,escala){
    const origen=m.actors.find(a=>a.id==='bran');
    const alzada=peanasDirigidas.destinos().find(p=>p.id==='bran'),noche=globalThis.velasDeMesa;
    const destino=alzada||noche?.apuntada;
    const inicio=project(origen.x,origen.y,.015);
    const peana=peanasDirigidas.asiento('bran');
    const mano=alzada&&project(peana.x,peana.y,peana.z+.115*peana.tamano);
    // Las marcas son tinta en la piedra y quedan por debajo de la pieza
    // levantada, aunque se esté pasando sobre otra casilla al arrastrar.
    const bajoLaMano=(x,y)=>mano&&Math.hypot(mano.x-x,(mano.y-y)/view.q)<view.tile*.39;
    const s=Math.min(escala,view.tile*.011)*(noche?1.45:1);
    for(const d of m.cantera.destinos||[]){
      const fin=project(d.x,d.y,.018);
      const enCamino=destino?.x===d.x&&destino?.y===d.y;
      const a=Math.atan2(fin.y-inicio.y,fin.x-inicio.x);
      const r=view.tile*(enCamino?.35:.22);
      const x=d.duelo?fin.x-view.tile*.32:fin.x-r*Math.cos(a);
      const y=d.duelo?fin.y+view.tile*view.q*.31:fin.y-r*Math.sin(a)*view.q;
      if(bajoLaMano(x,y))continue;
      if(d.duelos?.length){
        // Deja el centro para la ficha y, si ya está ocupada la casilla,
        // señala el hueco diagonal que se abre para el segundo combatiente.
        ctx.save();ctx.globalAlpha*=enCamino?1:.86;
        cruce(x,y,s*(enCamino?1.12:.9),enCamino);
        ctx.restore();
        continue;
      }
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(a+Math.PI*.5);
      ctx.globalAlpha*=enCamino?1:noche?.82:.59;
      huella(-4*s,0,.7*s,true,true);
      huella(4*s,-5*s,.7*s,false,true);
      ctx.restore();
    }
  }
  // Misma lectura en los dos lados de la peana. La cifra de la espada
  // incluye el ataque base. El escudo sólo recoge lo que has pagado tú.
  function cuenta(dados,valor,escudo,obstaculos,escala){
    if(!dados.length)return;
    const z=escala,tono=escudo?'#b9ebd9':'#ffb48e';
    const radio=16*z;
    let sitio=null;
    for(const d of dados){
      for(let j=0;j<20;j++){
        const a=j*Math.PI/10;
        const x=d.x+Math.cos(a)*(d.r+radio+4*z),y=d.y+Math.sin(a)*(d.r+12*z);
        let coste=(1-Math.sin(a))*.3+(1-(escudo?1:-1)*Math.cos(a))*.5;
        for(const p of obstaculos){
          const sep=Math.hypot(Math.max(0,Math.abs(p.x-x)-10*z),p.y-y);
          coste+=Math.max(0,p.r+12*z-sep)*3;
        }
        const v=screenPoint({x,y});
        if(v.x<24||v.x>innerWidth-24||v.y<95||v.y>innerHeight-16)coste+=500;
        if(!sitio||coste<sitio.coste)sitio={x,y,r:radio,coste};
      }
    }
    obstaculos.push(sitio);
    ctx.save();ctx.translate(sitio.x,sitio.y);ctx.scale(z,z);
    ctx.lineJoin='round';ctx.lineCap='round';
    ctx.translate(valor>=10?-12:-8,0);
    ctx.beginPath();
    if(escudo){
      ctx.moveTo(-7,-6);ctx.lineTo(0,-8);ctx.lineTo(7,-6);
      ctx.quadraticCurveTo(7,4,0,9);ctx.quadraticCurveTo(-7,4,-7,-6);
    }else{
      ctx.rotate(.73);
      ctx.moveTo(0,-11);ctx.lineTo(2.6,-7);ctx.lineTo(2,3);
      ctx.lineTo(5,3);ctx.lineTo(5,5);ctx.lineTo(1,5);
      ctx.lineTo(1,10);ctx.lineTo(-1,10);ctx.lineTo(-1,5);
      ctx.lineTo(-5,5);ctx.lineTo(-5,3);ctx.lineTo(-2,3);ctx.lineTo(-2.6,-7);
    }
    ctx.closePath();ctx.strokeStyle='#1f110b';ctx.lineWidth=4;ctx.stroke();
    ctx.fillStyle=escudo?'#337565':'#ce6844';ctx.fill();
    ctx.strokeStyle=tono;ctx.lineWidth=1.2;ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,escudo?-7:-9);ctx.lineTo(0,escudo?7:2);ctx.stroke();
    ctx.restore();rotulo(sitio.x+9*z,sitio.y,16*z,String(valor),tono);
  }
  // La pluma se posa junto a una cara del grupo. Su sitio depende de los
  // dados ya pagados, la cámara y la postura de las peanas, nunca del ratón.
  function indicar(m, c, dados, obstaculos, camino, z, k, ctx, orbital=false){
    const tirar=c.fase==='riesgo';
    const aptos=dados.filter(d=>d.listo&&d.tipo===(tirar?'arma':'golpe'));
    if(!aptos.length||dueloFisico.arrastre||heldDie||peanasDirigidas.ocupada||
      !tirar&&c.fase!=='defensa'&&c.fase!=='replica'||mesaRoguelite.replicaFisica()?.sujeta)return;
    const verbo=tirar?'Tirar':c.fase==='replica'?'Sin réplica':'Aceptar';
    const luz=!!dueloFisico.foco;
    const size=z*16;
    ctx.save();
    ctx.font='italic bold '+size+'px Georgia,serif';
    const ancho=ctx.measureText(verbo).width, w=ancho+29*z,h=25*z;
    const t=view.tile;
    const zoom=orbital?1:camaraMapa.scale;
    const tablero=orbital?{x:0,y:58,w:view.w,h:view.height-58}:
      {x:view.left,y:view.top,w:view.cols*t,h:view.rows*t*view.q};
    let sitio;
    for(const d of aptos){
      for(const lado of [-1,1])for(const alt of [0,-1,1,-2,2]){
        const x=d.x+lado*(alt?w*.27:d.r+w*.5+5*z);
        const y=d.y+(alt?Math.sign(alt)*(d.r+h*.5+(Math.abs(alt)===2?31:5)*z):-3*z);
        const u=orbital?{x,y}:screenPoint({x,y});
        let coste=Math.abs(alt)*1.6+(lado===(tirar?1:-1)?0:.5);
        if(u.x<w*.5*zoom+6||u.x>innerWidth-w*.5*zoom-6||
          u.y<(orbital?74:innerWidth<620?119:75)||u.y>innerHeight-20)coste+=500;
        if(x-w*.5<tablero.x||x+w*.5>tablero.x+tablero.w||
           y-h*.5<tablero.y||y+h*.5>tablero.y+tablero.h)coste+=55;
        for(const p of obstaculos){
          const dx=Math.max(0,Math.abs(x-p.x)-w*.5),dy=Math.max(0,Math.abs(y-p.y)-h*.5);
          coste+=Math.max(0,1+(p.r-Math.hypot(dx,dy))/z)*4;
        }
        for(const p of camino)if(Math.abs(x-p.x)<w*.5+8*z&&Math.abs(y-p.y)<h*.5+8*z)coste+=6;
        if(!sitio||coste<sitio.coste)sitio={d,lado,x,y,coste};
      }
    }
    const {d,lado,x,y}=sitio;
    const centro=orbital?{x,y}:screenPoint({x,y});
    if(orbital){
      ctx.canvas.style.transform='translate('+(x-90)+'px,'+(y-28)+'px)';
      ctx.setTransform(2,0,0,2,180-x*2,56-y*2);
    }
    indicacion={serie:c.serie,dado:d.id,verbo,centro,ancho:w*zoom,alto:h*zoom,
      atacante:estandarteDeAtaque.agresor(m)};
    const texto=x+lado*12*z;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    ctx.strokeStyle='#1b0e08';ctx.lineWidth=3.4*z;ctx.strokeText(verbo,texto,y);
    ctx.fillStyle=luz?'#ffffdd':'#ffe6ad';ctx.fillText(verbo,texto,y);
    const borde=ctx.createLinearGradient(texto-ancho/2,0,texto+ancho/2,0);
    borde.addColorStop(0,'#e7964400');borde.addColorStop(.5,luz?'#fff9bd':'#eebb69');borde.addColorStop(1,'#e7964400');
    ctx.fillStyle=borde;ctx.fillRect(texto-ancho/2,y+9*z,ancho,(luz?2.3:1.55)*z);
    // Orientar el plumín hacia la cara elegida, incluso si al arrimarse al
    // marco el rótulo ha tenido que ponerse por debajo del grupo.
    const px=x-lado*(w*.5-13*z),py=y-2*z;
    const direccion=Math.atan2(d.y-py,d.x-px);
    const toque=Math.sin(k*Math.PI*4)*(1-k)*5+(luz?2.3:0);
    if(pluma.naturalWidth){
      ctx.translate(px+z*toque*Math.cos(direccion),py+z*toque*Math.sin(direccion));
      ctx.rotate(direccion-Math.atan2(19.5,-18));
      ctx.scale(z,z);ctx.drawImage(pluma,-10,-10.75,20,21.5);
    }
    ctx.restore();
  }
  function tocar(p,serie,tacto){
    const i=indicacion;
    if(!i||i.serie!==serie)return;
    if(Math.abs(p.x-i.centro.x)<=i.ancho/2&&Math.abs(p.y-i.centro.y)<=Math.max(tacto?21:12,i.alto/2))
      return i.dado;
  }
  // En perspectiva, el dado puede cambiar de lado al girar sin que se
  // mueva una sola pieza. Proyectar de nuevo el grupo con la cámara actual.
  let plumin;
  function ocultarOrbita(){
    indicacion=null;
    if(plumin)plumin.hidden=true;
  }
  function enOrbita(piezas,proyectar){
    ocultarOrbita();
    const m=direccion.estado;
    if(!piezas.length||(!m?.cantera&&!dueloFisico.libre)||!$('regla-pliego').hidden)return;
    const obstaculos=[],dados=[];
    for(const o of piezas){
      if(!o.point||!o.radius)continue;
      const {x,y,k}=proyectar(o.point);
      if(k<=0||x<0||x>view.w||y<0||y>view.height)continue;
      const p={x,y,r:o.radius*k};
      obstaculos.push(p);
      if(o.type==='impacto'&&(o.pieza==='arma'||o.pieza==='golpe'))
        dados.push({...p,id:o.key,tipo:o.pieza,listo:true});
    }
    if(!dados.length)return;
    if(!plumin){
      plumin=document.createElement('canvas');
      plumin.id='pluma-orbital';plumin.width=360;plumin.height=112;
      plumin.setAttribute('aria-hidden','true');
      $('scene').append(plumin);
    }
    const g=plumin.getContext('2d');
    g.clearRect(0,0,360,112);
    const fase=m.cantera||{fase:'defensa',serie:m.attack.rolls[0]};
    indicar(m,fase,dados,obstaculos,[],1,1,g,true);
    plumin.hidden=!indicacion;
  }
  function tocarEnOrbita(p,tacto){
    const m=direccion.estado;
    if(plumin&&!plumin.hidden)return tocar(p,m?.cantera?.serie??m?.attack?.rolls[0],tacto);
  }
  function pintar(m){
    if(camaraLibre.activa)return;
    indicacion=null;
    const c=m.cantera||{fase:'defensa',serie:m.attack.rolls[0]};
    const b=peanasDirigidas.asiento(m.attack?.to&&!m.cantera?m.attack.to:'bran');
    if(!b)return;
    const key=c.fase+'-'+m.active;
    if(firma!==key){entrada=performance.now();firma=key;}
    const now=performance.now();
    const k=reduced.matches?1:clamp((now-entrada)/780,0,1);
    const escala=clamp(view.tile/108,.9/camaraMapa.scale,1.38/camaraMapa.scale);
    const guarda=dueloFisico.marcaEscudo();
    if(guarda){
      const obstaculos=m.actors.filter(a=>!a.defeated&&!a.hidden).map(a=>peanasDirigidas.asiento(a.id))
        .filter(Boolean).map(a=>({...centro(a),r:radius*view.tile*a.tamano}));
      cuenta([guarda],'d4',true,[...obstaculos,guarda],escala);
    }
    const rival=estandarteDeAtaque.agresor(m);
    if(rival){
      const origen=peanasDirigidas.asiento(rival);
      const dados=(m.cantera||dueloFisico.libre?[...dueloFisico.piezas.values()]:[]).map(d=>({
        ...tablePoint(d.centro),r:d.r*view.tile,tipo:d.tipo,id:d.id,listo:d.listo
      }));
      for(const d of dueloFisico.sitiosReplica())if(d)
        dados.push({...d,r:d.r*view.tile,tipo:'replica'});
      const otras=m.actors.filter(a=>a.id!==rival&&a.id!==(m.attack?.to||'bran')&&!a.defeated&&!a.hidden)
        .map(a=>peanasDirigidas.asiento(a.id)).filter(Boolean)
        .map(a=>({...centro(a),r:radius*view.tile*a.tamano}));
      const etiquetas=dados.filter(d=>d.tipo==='replica').map(d=>({
        x:d.x,y:d.y-d.r-9*escala,r:14*escala,valor:d.valor
      }));
      if(origen)camino(origen,b,k,[...otras,...dados,...etiquetas]);
      if(origen){
        const estructuras=[b,origen].map(x=>({...centro(x),r:radius*view.tile*x.tamano}));
        const objetos=[...otras,...estructuras,...dados,...etiquetas];
        const tela=estandarteDeAtaque.rect(rival);
        if(tela)for(let i=-2;i<=2;i++)objetos.push({x:tela.x+i*tela.w*.2,y:tela.y,r:tela.h*.56});
        if(m.attack&&(m.attack.to==='bran'||dueloFisico.libre)&&k>.64){
          cuenta(dados.filter(d=>d.tipo==='golpe'),m.attack.pressure,false,objetos,escala);
          cuenta(dados.filter(d=>d.tipo==='defensa'||d.tipo==='replica'),m.attack.guard,true,objetos,escala);
          for(const d of etiquetas)rotulo(d.x,d.y,14*escala,'↶ '+d.valor,'#a4edd7');
        }
        const [p,q]=estructuras;
        const pasos=Array.from({length:10},(_,i)=>({x:mix(p.x,q.x,i/9),y:mix(p.y,q.y,i/9)}));
        if(k>.64)indicar(m,c,dados,objetos,pasos,escala,k,ctx);
      }
      if(k<1)requestAnimationFrame(()=>{visualDirty=true;});
    }
    const propio=c.fase==='bran'||c.fase==='umbral';
    const arrastrando=propio&&peanasDirigidas.ocupada&&peanasDirigidas.destinos().some(p=>p.id==='bran');
    if(arrastrando||globalThis.velasDeMesa?.elegido||c.fase==='replica'&&mesaRoguelite.replicaFisica()?.sujeta)pasosPosibles(m,escala);
    if(propio&&!arrastrando){
      const w=m.roguelite.walk,n=w.base+w.bonus-w.spent;
      const p=centro(b),y=p.y+radius*view.tile*b.tamano*view.q+10*escala;
      const total=Math.min(4,w.base+w.bonus);
      for(let i=0;i<total;i++)huella(p.x+escala*(i-(total-1)/2)*12,y-(i%2)*3*escala,escala,i%2,i<n);
      if(n>total)rotulo(p.x+escala*29,y,13*escala,'+'+(n-total),'#ffdf9b');
    }
    if(c.fase==='fusion'){
      for(const [i,d] of c.dados.entries()){
        if(!d||d===12)continue;
        const el=document.querySelector('[data-gesto-bran="furia'+i+'"]');
        if(!el||el.hidden)continue;
        const caja=el.getBoundingClientRect();
        const p=tablePoint({x:caja.x+caja.width*.5,y:caja.y});
        const s=Math.min(14*escala,Math.max(10/camaraMapa.scale,caja.width*.438/camaraMapa.scale));
        rotulo(p.x,p.y-s*.61,s,'↑d'+(d+4),'#ffdc94');
      }
    }
    if(c.fase==='herida'){
      const r=frameRect($('stone-cup'));
      rotulo(r.x+r.w*.5,r.y-10*escala,13*escala,'Pérdida','#ffca9b');
    }
  }
  return {pintar,tocar,enOrbita,tocarEnOrbita,ocultarOrbita,resumen:()=>indicacion};
})();
