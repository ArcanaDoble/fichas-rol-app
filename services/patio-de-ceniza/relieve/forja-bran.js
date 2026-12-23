// Las matrices originales siguen disponibles en la lupa y durante la carga.
// En los cuatro talentos cambian los motivos y se comparten el bronce y el jade.
function crearForjaBran() {
  const troqueles=new Map();
  const vuelos=new Map();
  const fusiones=new Map();
  const giros=new Map();
  const curacion=crearCuracionBran(rotX,pieza);
  const alturas=new Map();
  const tiempos=new Map();
  let tiempoGiro=-1e4;
  function troquel(name) {
    if(troqueles.has(name))return troqueles.get(name);
    const raw=atob(matricesBran[name]);
    const a=Uint8Array.from(raw,c=>c.charCodeAt(0)),src=new DataView(a.buffer);
    const n=src.getUint16(0,true);
    const v=(i)=>src.getInt16(2+i*2,true)/4096;
    const pts=Array.from({length:n},(_,i)=>vec(v(i*3),v(i*3+1),v(i*3+2)));
    const f=2+6*n, dst=new Float32Array(((a.length-f)/7)*27);
    let at=0;
    for(let i=f;i<a.length;i+=7) {
      const vs=[0,2,4].map(k=>pts[src.getUint16(i+k,true)]);
      const normal=vs[1].vsub(vs[0]).cross(vs[2].vsub(vs[0]));
      if(normal.normalize()<1e-8)continue;
      const m=a[i+6], x=m%4, y=Math.floor(m/4);
      const ix=Math.abs(normal.x),iy=Math.abs(normal.y),iz=Math.abs(normal.z);
      const axis=ix>iy&&ix>iz?1:0, edge=iz<Math.max(ix,iy);
      const surface=[1,2,3,13].includes(m)?37:8;
      for(const p of vs){
        const scale=m===15?1.1:.692;
        const u=(x+.5+clamp((axis?p.y:p.x)*scale,-.445,.445))/4;
        const w=(y+.5+clamp((edge?p.z:p.y)*scale,-.445,.445))/4;
        dst.set([p.x,p.y,p.z,normal.x,normal.y,normal.z,u,w,surface],at);
        at+=9;
      }
    }
    const model=dst.subarray(0,at);
    troqueles.set(name,model);
    return model;
  }
  let original;
  function pigmentos(){
    const stock=document.createElement('canvas'),s=128;
    stock.width=stock.height=s*4;
    const g=stock.getContext('2d');
    let seed=23;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    matricesBran.paleta.forEach((code,i)=>{
      const x=i%4*s,y=(i>>2)*s;
      g.save();g.translate(x,y);
      g.fillStyle='#'+code;g.fillRect(0,0,s,s);
      g.beginPath();g.rect(0,0,s,s);g.clip();
      const crimson=i>=4&&i<=6;
      if(crimson){
        // Inclusiones minerales en la pasta de granate.
        for(let l=0;l<13;l++){
          g.lineWidth=1+rand()*11;
          g.strokeStyle=l%3?'#37040c25':'#ff967523';
          let y=rand()*s;
          g.beginPath();g.moveTo(-2,y);
          for(let a=0;a<15;a++)g.lineTo(a*11,y+=(rand()-.47)*17);
          g.stroke();
        }
      }
      if(i===15){
        // Verdín que se acumula al pie del listel de bronce.
        const oxido=g.createRadialGradient(57,49,6,64,64,56);
        oxido.addColorStop(0,'#4776647a');oxido.addColorStop(.71,'#14312991');
        oxido.addColorStop(.93,'#0b1815db');oxido.addColorStop(1,'#0c0907');
        g.fillStyle=oxido;g.fillRect(0,0,s,s);
      }
      if([1,2,3,7,9,13].includes(i)){
        for(let l=0;l<63;l++){
          const x=rand()*s,y=rand()*s,h=.2+rand()*.65;
          line(g,x,y,x+2+rand()*19,y-1+rand()*3,l%3?'#1e100825':'#f9d79350',h);
        }
      }
      if([10,11,12].includes(i)){
        for(let k=0;k<s;k+=2){
          g.strokeStyle=k%3?'#300a0016':'#fffbdd35';g.lineWidth=.92;
          line(g,0,k,s,k-8,g.strokeStyle,.94);
        }
      }
      const c=g.getImageData(x,y,s,s);
      for(let j=0;j<c.data.length;j+=4){
        const pore=rand()<.023?-.25:0;
        const patina=1+(rand()-.5)*.212+pore;
        for(let channel=0;channel<3;channel++)c.data[j+channel]*=patina;
      }
      g.putImageData(c,x,y);g.restore();
    });
    return stock;
  }
  const {grabados}=esculturasVelada;
  function atlas(o){
    original??=pigmentos();
    const activo=o.id==='furia'&&o.used;
    const gastado=o.id==='talento'&&o.used;
    if(!activo&&!gastado)return original;
    const c=document.createElement('canvas');c.width=c.height=original.width;
    const g=c.getContext('2d');g.drawImage(original,0,0);
    if(gastado){
      g.globalCompositeOperation='multiply';
      g.fillStyle='#59453a';g.fillRect(0,0,c.width,c.height);
    }else{
      g.globalCompositeOperation='screen';
      g.fillStyle='#ec401072';g.fillRect(0,128,384,128);
    }
    return c;
  }
  function rotX(a) {
    const c=Math.cos(a),s=Math.sin(a);
    return [1,0,0,0,c,s,0,-s,c];
  }
  function rotY(a) {
    const c=Math.cos(a),s=Math.sin(a);
    return [c,0,s,0,1,0,-s,0,c];
  }
  function nivel(o) {
    return o.id==='talento'?.095:o.id==='furia'?.45:o.id==='potion'?.376:o.id==='bandage'?.31:.137;
  }
  function pieza(t,name,base,basis,o={},trago=null) {
    if(name==='potion'&&esculturasVelada.pocion(t,base,basis,trago))return;
    const sello=o.id==='talento'&&grabados[o.caption];
    if(esculturasVelada.tallar(t,sello||name,base,basis))return;
    const burn=o.used?'gastado':'vivo';
    const mark=o.id==='talento'&&o.used?'talento/'+burn:o.id==='furia'&&o.used?'cargado':'normal';
    const color=t.skin('tallas-bran/'+mark,()=>atlas(o));
    const mesh=t.mesh('talla-bran/'+name,troquel(name));
    t.add(mesh,color,base,basis);
    if(sello&&matricesBran[sello]){
      const figura=t.mesh('talla-bran/'+sello,troquel(sello));
      t.add(figura,color,base,basis);
    }
  }
  function recibir(a,prev) {
    const now=performance.now(),has=!!prev&&a.scene.instance===prev.scene.instance;
    if(!has) {
      vuelos.clear();fusiones.clear();giros.clear();alturas.clear();tiempos.clear();tiempoGiro=-1e4;
    }else{
      (a.roguelite?.talents||[]).forEach(({name,spent},i)=>{
        const anterior=prev.roguelite?.talents?.[i];
        if(anterior?.name!==name||reduced.matches)giros.delete(i);
        else if(!!anterior.spent!==!!spent)giros.set(i,{t:now,sonido:false});
      });
      const k=prev.roguelite?.fury||0, fin=a.roguelite?.fury||0;
      if(k<fin&&!a.roguelite?.furyBoard&&!reduced.matches) {
        for(let i=k;i<fin;i++)vuelos.set(i,now+130*(i-k));
      }
      if(a.cantera){
        let j=0;
        a.cantera.dados.forEach((v,i)=>{
          const antes=prev.cantera?.dados[i]||0;
          if(!v||reduced.matches){vuelos.delete(i);fusiones.delete(i);}
          else if(antes&&v>antes&&prev.cantera.fase==='fusion'){
            // El d4 pendiente llega al dado elegido. Sólo después del
            // contacto cambia la talla que descansa en ese mismo hueco.
            vuelos.delete(i);
            fusiones.set(i,{antes,t:now,origen:canteraBran.puntoDeFusion()});
          }else if(v>antes)vuelos.set(i,now+100*j++);
        });
        // El cuenco es el cuarto apoyo físico, no un cuarto dado disponible.
        // Un d4 sobrante llega con la herida y espera allí hasta la fusión.
        if(!a.cantera.pendientes||reduced.matches)vuelos.delete(3);
        else if(a.cantera.pendientes>prev.cantera?.pendientes)vuelos.set(3,now+100*j);
        else if(prev.cantera?.fase==='fusion')vuelos.delete(3);
      }else for(const i of vuelos.keys())if(i>=fin)vuelos.delete(i);
      if(a.material?.loadout!==prev.material?.loadout)tiempoGiro=now;
    }
  }
  function fundir(t,o,now,die,fin,d){
    const f=fusiones.get(o.i);
    const desde=volumen.pos(f.origen.x,f.origen.y,.29);
    const duracion=distance(f.origen,o)>view.tile*.67?345:105;
    const fase=(now-f.t)/duracion;
    const salto=clamp((now-f.t-duracion)/382,0,1);
    if(salto>=1||reduced.matches){
      fusiones.delete(o.i);
      return false;
    }
    const rojo=(n,p,size,giro=0)=>{
      const q=new C.Quaternion().setFromEuler(giro*.32,giro,0).mult(dockedAttitude(n,n,false));
      t.sobreDecorado(()=>die({sides:n,finish:'critical'},{q},size,{point:p,direct:true,passive:true}));
    };
    if(fase<1){
      const k=clamp(fase,0,1),v=k*k*(3-2*k);
      const p=vec(mix(desde.x,fin.x,v),mix(desde.y,fin.y,v),
        mix(desde.z,fin.z+d*.14,v)+.53*Math.sin(Math.PI*k));
      rojo(f.antes,fin,d*(f.antes===4?.698:.632));
      rojo(4,p,mix(.272,d*.33,v),-Math.PI*(1-v));
    }else{
      const k=Math.sin(Math.PI*salto)*(1-salto);
      const p=fin.clone();
      p.z+=d*2.7*k;
      rojo(o.caras,p,d*(.632+.46*k),1.36*k);
      if(!f.impacto){woodSound('seat',.3,0,.92);f.impacto=true;}
    }
    return true;
  }
  function moverPieza(t,o,h,gestos,now,die) {
    const mano=gestos.moviendo;
    const sujeta=mano?.o.key===o.key,alta=gestos.encima(o),activa=gestos.apretado(o);
    const talent=o.id==='talento', furia=o.id==='furia';
    if(furia&&!o.home)o.used=o.i<gestos.charge();
    const name=talent?'talento':o.id;
    const cae=gestos.descenso(o,now);
    const viaje=!sujeta&&!cae&&curacion.trayecto(o,now);
    const tam=(cae?mix(cae.diametro,o.d,cae.k):o.d)/view.tile*(furia?.872:talent?1.035:o.id==='potion'?1.125:1.04);
    const d=viaje?mix(.575,tam,viaje.r):tam;
    const alt=nivel(o)*d;
    const size=o.caras?d*(o.caras===4?.698:.632):0;
    const cara=o.caras&&dockedAttitude(o.caras,o.caras,false);
    const k=cara?restingHeight({sides:o.caras,size},cara):furia?d*.495:0;
    const plano=h-.003;
    const dado=furia||o.id==='aporte';
    const piso=dado?o.terreno?.z??(plano-(o.fondo??.023)):h+(o.elevacion||0);
    const start=o.terreno?volumen.mesa(o.terreno):volumen.pos(o.x,o.y,cara?plano:piso+alt);
    start.z=piso+k+(dado?0:.0025);
    if(dado){
      if(sujeta||o.enemy||o.suelta){vuelos.delete(o.i);fusiones.delete(o.i);}
      if(fusiones.has(o.i)&&fundir(t,o,now,die,start,d))return true;
    }
    let angulo=0, balanceo=0,alabeo=0,animada=false;
    const prior=alturas.get(o.key)||0;
    const bebida=o.id==='potion'&&cambioDeBran.frasco;
    const top=dado||talent&&o.used?0:activa?-.006:talent&&vozDeMesa.sugiere(o)?.082:
      bebida?.128:alta?.045:0;
    const dt=Math.max(.004,Math.min(.11,(now-(tiempos.get(o.key)??now-20))*.001));
    let dh=reduced.matches?top:prior+(top-prior)*(1-Math.exp(-dt*27));
    if(Math.abs(dh-top)<.0008)dh=top;else animada=true;
    alturas.set(o.key,dh);tiempos.set(o.key,now);
    if(sujeta){
      const p=tablePoint(mano.last);
      const held=Math.max(h+.215,.48);
      start.copy(volumen.pos(p.x,p.y,held+(cara?k:alt)));
      start.z=held+k;
      balanceo=.122;angulo=-.16;
    }else if(cae){
      const a=cae.k,r=1-a;
      const altura=mix(Math.max(h+.215,.48),piso,a)+4*a*r*.09;
      const meta=dado?volumen.screen(start):o;
      start.copy(volumen.pos(mix(cae.p.x,meta.x,a),mix(cae.p.y,meta.y,a),altura+(cara?k:alt)));
      start.z=altura+k+(dado?0:.0025);
      balanceo=.122*r;angulo=-.16*r+(o.enemy?-.22*a:0);
      alabeo=(furia?.62:.19)*Math.sin(Math.PI*a);
      animada=!cae.wait;
    }else if(viaje){
      const {desde,r,arco,golpe,sentar}=viaje;
      const hacia=start.x>desde.x?1:-1;
      start.x=mix(desde.x,start.x,r)+.24*arco*hacia;
      start.y=mix(desde.y,start.y,r);
      start.z=mix(desde.z,start.z,r)+.84*arco+.103*golpe+.022*sentar;
      angulo=-hacia*(.28*arco+.082*golpe);
      balanceo=.28*arco;
      alabeo=-.33*hacia*arco;
      animada=true;
    }else if(dado&&vuelos.has(o.i)){
      const age=now-vuelos.get(o.i);
      if(age<0)return true;
      const fly=clamp(age/452,0,1);
      const origin=frameRect($('stone-cup'));
      const a=o.caras?canteraBran.origen(o.i):volumen.pos(origin.x+origin.w*.5,origin.y+origin.h*.5,h+.02);
      const r=1-fly;
      start.x+=(a.x-start.x)*r;
      start.y+=(a.y-start.y)*r;
      const rest=clamp((age-452)/178,0,1);
      if(o.caras)start.z=mix(a.z,start.z,fly);
      start.z+=d*(2.18*4*fly*r+.25*4*rest*(1-rest));
      angulo=-1.05*r;
      balanceo=-Math.PI*2*r;
      alabeo=Math.PI*1.5*r;
      if(age>630)vuelos.delete(o.i);
      else animada=true;
    }else{
      start.z+=dh;
      if(o.used&&furia)angulo=-.22;
      balanceo=dh*2;
    }
    if(talent&&esculturasVelada.disponible(grabados[o.caption])){
      // El borde siempre pasa por encima del paño. La altura de reposo
      // del dorso incluye la altura máxima del relieve oculto.
      const giro=giros.get(o.i);
      let a=o.used?1:0;
      if(giro){
        const dt=now-giro.t;
        const k=reduced.matches?1:clamp(dt/440,0,1);
        const vuelta=k*k*(3-2*k);
        a=o.used?vuelta:1-vuelta;
        if(k===1)giros.delete(o.i);
        else animada=true;
        if(!reduced.matches&&!giro.sonido&&k>.92&&dt<485){
          giro.sonido=true;
          tone('triangle',563,219,.048,.045);
          tone('sine',2350,1944,.13,.024,.004);
        }
      }
      const theta=a*Math.PI;
      alabeo=theta;
      start.x-=d*.065*Math.sin(theta);
      start.z+=d*(.065*(1-Math.cos(theta))+.574*Math.sin(theta));
    }
    if(o.caras){
      const giro=new C.Quaternion().setFromEuler(balanceo,alabeo,angulo);
      const q=giro.mult(cara);
      const vestir=()=>die({sides:o.caras,finish:'critical'},{q},size,{point:start,direct:true,passive:true});
      if(sujeta||cae||vuelos.has(o.i))t.sobreDecorado(vestir);
      else vestir();
      return animada;
    }
    let basis=volumen.spin(angulo,d);
    if(balanceo)basis=volumen.compose(basis,rotX(balanceo));
    if(alabeo)basis=volumen.compose(basis,rotY(alabeo));
    if(o.id==='potion'&&!sujeta&&!cae){
      // Al acercar el dado el frasco se aparta de su encaje y deja sitio
      // para el pago. Si se retira, vuelve al mismo hueco.
      const apartar=clamp((dh-.045)/.083,0,1);
      if(apartar>0){
        // En vertical o con el zoom al borde, girar la trayectoria hacia
        // dentro. El frasco conserva la distancia al dado y no se corta.
        const ancho=d*view.tile*tableMagnification();
        const lateral=clamp(screenPoint(o).x/ancho-.76,-.757,.757);
        start.x-=apartar*lateral*d;
        start.y-=apartar*Math.sqrt(1.02-lateral*lateral)*d;
      }
    }
    const trago=o.id==='potion'?curacion.rellenar(start,basis,now):null;
    if(trago)animada=true;
    if(sujeta||cae||viaje||bebida||talent&&giros.has(o.i)||o.elevacion>0||drawerProgress>0&&o.cinto)t.sobreDecorado(()=>pieza(t,name,start,basis,o,trago));
    else pieza(t,name,start,basis,o,trago);
    return animada;
  }
  let redibujo=false;
  function animar(){
    if(redibujo)return;
    redibujo=true;
    requestAnimationFrame(()=>{redibujo=false;visualDirty=true;});
  }
  function montar({t,z,unit:u,b,die},piezas,table,gestos){
    if(!matricesBran.paleta)return;
    const now=performance.now();
    const h=z+.003;
    let animada=false;
    for(const o of piezas){
      if(!o.present||o.peana)continue;
      const colocar=()=>moverPieza(t,o,h,gestos,now,die);
      if(o.terreno?t.enLosas(colocar):colocar())animada=true;
    }
    if(curacion.montar(t,piezas,table,now,gestos,die))animada=true;
    const joint=frameRect($('coupling'));
    const par={key:'cambio'};
    const d=Math.min(joint.w*.84,18.3*u)/view.tile;
    if(d>0){
      const p=volumen.pos(joint.x+joint.w*.5,joint.y+joint.h*.5,h+.08*d);
      const giro=reduced.matches?1:clamp((now-tiempoGiro)/340,0,1);
      const g=gestos.apretado(par);
      const avance=g?-.14:gestos.encima(par)?.18:0;
      if(giro<1)animada=true;
      p.z=h+(g?.002:.011);
      pieza(t,'cambio',p,volumen.spin(avance+Math.PI*(1-(1-giro)**3),d));
    }
    if(animada)animar();
  }
  function enMesa(t,id,p,m,d){
    const base=p.vadd(volumen.matrix(vec(0,0,-d/2),m));
    pieza(t,id,base,volumen.compose(m,volumen.spin(0,.448)));
  }
  function muestras(id='potion'){
    const image=atlas({});
    const capas=esculturasVelada.cinto[id]?.relieve?['talento',id]:[id];
    return capas.map(name=>({key:'anterior/'+name,model:troquel(name),image}));
  }
  return {montar,recibir,enMesa,muestras,curacion};
}
