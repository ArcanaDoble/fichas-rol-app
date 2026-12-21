function areaRiesgoBran(u){
  const original=frameRect($('lost-life-caption'));
  if(original.w>5*u)return original;
  const r=frameRect($('mat-portrait'));
  const w=Math.min(r.w*.442,90*u);
  return {x:r.x+r.w-w-5*u,y:r.y+r.h-21*u,w,h:16*u};
}

// Las medidas del paño están en coordenadas de la ficha. Solo el modelo
// de su relieve se convierte en casillas. La imprenta no depende del zoom.
function crearHerrajesBran() {
  let table;
  const forja=crearForjaBran();
  const gestos=crearGestosBran();
  const font = '"Cinzel de clase", Georgia, serif';
  const compact = () => !weaponMat.hasAttribute('data-horizontal');
  const voz = () => table?.roguelite || {};
  const metal = (g,y,h) => {
    const s=g.createLinearGradient(0,y,0,y+h);
    for(const [p,c] of [[0,'#80512f'],[.12,'#ffecb3'],[.33,'#cea368'],[.65,'#84603a'],[.9,'#ebc585'],[1,'#67422a']])s.addColorStop(p,c);
    return s;
  };
  function cinta(g,x,y,w,h,cut,fill,stroke,width=1) {
    chamfer(g,x,y,w,h,cut);
    if(fill){g.fillStyle=fill;g.fill();}
    if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke();}
  }
  function letras(g,text,x,y,size,color,ancho,align='center',peso=650){
    g.save();
    g.font=peso+' '+size+'px '+font;g.textAlign=align;g.textBaseline='middle';
    g.fillStyle='#160b07cb';g.fillText(text,x,y+size*.088,ancho);
    g.fillStyle=color;g.fillText(text,x,y,ancho);g.restore();
  }
  function diamante(g,x,y,w,h,fill) {
    g.beginPath();g.moveTo(x,y-h);g.lineTo(x+w,y);g.lineTo(x,y+h);g.lineTo(x-w,y);g.closePath();g.fillStyle=fill;g.fill();
  }
  // Sello de la casa de Bran. Incisiones simétricas en el paño de la mano.
  function sello() {
    const marca=new Path2D('M0 .24 L.15 .123 L.121 .382 L0 .49 L-.121 .382 L-.15 .123Z M0 -.8 L.125 -.513 L0 -.08 L-.125 -.513Z');
    const perfil=new Path2D(
      'M.052 -.016 L.276 -.558 L.412 -.5 L.851 -.98 L.739 -.247 L.954 .13 L.704 .086 L.721 .406 L.503 .354 L.108 .928 L.043 .63 L.41 .106 L.334 .538 L.447 .207 L.583 .225 L.532 -.095 L.685 -.041 L.535 -.254 L.658 -.727 L.404 -.343 L.307 -.407 Z '+
      'M.115 .001 L.48 -.215 L.394 .014 L.237 .061 Z M.438 .605 L.695 .484 L.255 .961 Z'
    );
    marca.addPath(perfil);marca.addPath(perfil,new DOMMatrix().scaleSelf(-1,1));
    return marca;
  }
  function titulo(g,r,label,value,main,right) {
    const h=r.h,w=r.w,y=h*.49,u=Math.min(h/19,w/149);
    if(w<3||h<2)return;
    const marfil='#f1e2bb',suave='#d2c19a';
    g.save();
    g.translate(r.x,r.y);
    if(main){
      letras(g,label,2*u,y,13.6*u,marfil,w*.55,'left');
      const a=w-49*u;
      // Escudo repujado en la misma línea. La cifra conserva su columna.
      g.save();g.translate(a,y-.38*u);g.scale(u,u);
      const sello=new Path2D('M0 -6Q3 -4 5.1 -4.7L4.55 .44Q4.02 3.9 0 6.1Q-4.02 3.9 -4.55 .44L-5.1 -4.7Q-3 -4 0 -6Z');
      g.fillStyle='#8c633e';g.fill(sello);g.fillStyle='#d9bb80';
      g.fill(new Path2D('M0 -6Q-2.9 -4 -5.1 -4.7L-4.55 .44Q-4.02 3.9 0 6.1Z'));
      g.strokeStyle='#e3c696';g.lineWidth=.74;g.stroke(sello);g.restore();
      letras(g,value,w-2*u,y,13.4*u,'#e5c992',39*u,'right');
    }else if(right){
      letras(g,label,2*u,y,13.3*u,marfil,w*.49,'left');
      if(value&&!/^0 libres/.test(value))letras(g,value,w-2*u,y,12*u,suave,w*.47,'right');
    }else{
      letras(g,label,w*.5,y,13.4*u,suave,w*.9);
    }
    g.restore();
  }
  function perfil(r,u){
    if(!masterPrototype)return;
    const a=clippedCorners(r,frameCorner*u);
    const rail=frameRect($('spent-rail')),seat=frameRect($('mat-turn-place'));
    const y=r.y+r.h,fly=rail.y+rail.h-y,edge=seat.x-3*u,lim=seat.y+seat.h-y+2*u;
    if(fly<u||rail.w<1||edge<=r.x)return;
    if(compact()){
      const x=r.x+r.w,s=8*u;
      a.splice(5,0,{x:x-s,y:y+3*u},{x:x-s,y:y+fly-5*u},{x:x-s-5*u,y:frontY()},
        {x:r.x+s+5*u,y:frontY()},{x:r.x+s,y:y+fly-5*u},{x:r.x+s,y:y+3*u});
      function frontY(){return y+fly;}
      return a;
    }
    const corner=5*u,l=rail.x,right=l+rail.w,start=r.x+32*u;
    const end=edge-15*u;
    const shoulder=Math.min(fly*.42,(a[4].x-right)*.88);
    const points=[[right+shoulder,0],[right+shoulder*.5,fly*.035],[right+shoulder*.2,fly*.13],
       [right,fly*.34],[right,fly-corner],[right-corner,fly],[l+corner,fly],[l,fly-corner],
       [l,lim+corner],[l-corner,lim],[edge+6*u,lim],[edge+u,lim+1*u],[end+5*u,fly-8*u],
       [end-3*u,fly],[start+corner,fly],[start,fly-corner],[start,fly*.4],
       [start-2*u,fly*.23],[start-8*u,fly*.095],[start-16*u,fly*.025],[start-24*u,0]];
    a.splice(5,0,...points.map(([x,h])=>({x,y:y+h})));
    return a;
  }
  function centros(b,u){
    const vita=frameRect($('vital-rack'));
    const cup=frameRect($('stone-cup'));
    const x= compact()?cup.x+cup.w+3*u:Math.max(vita.x+vita.w+5*u,b.x+b.w*.734);
    const w=b.x+b.w-x-(compact()?8:16)*u;
    const y=vita.y+vita.h*.5;
    const d=Math.min(w/(table?.cantera?(compact()?7.04:6.42):compact()?4.85:5.25),(compact()?19.4:27.5)*u);
    return {x,w,y,d,slots:Array.from({length:3},(_,i)=>({x:x+w-d*(.68+1.24*(2-i)),y}))};
  }
  // Entre la Vida y la Furia hay una única cazoleta de paso. El nombre
  // separa el d4 que se puede prestar de los tres que sí pertenecen a Bran.
  function cazoleta(b,u){
    const {x,y,d}=centros(b,u);
    const radio=d*.66;
    return {tipo:'aporte',x:x+.065*d,y:y-radio*.94,w:radio*2,h:radio*1.88,fondo:.025};
  }
  function apoyoRiesgo(){
    const c=cazoleta(frameRect(weaponMat),view.deskScale||1);
    return {x:c.x+c.w*.5,y:c.y+c.h*.49,d:c.w*.773,cazoleta:true,fondo:c.fondo};
  }
  function canalFuria(b,u){
    const {slots,d,y}=centros(b,u),r=d*.615;
    return {x:slots[0].x-d*.74,y:y-r,w:slots[2].x-slots[0].x+1.48*d,h:2*r};
  }
  function grabado(g,b,u,outline) {
    g.save();trace(g,outline);g.clip();
    const {x,y,w,d,slots}=centros(b,u);
    const inicio=table?.cantera?x+d*1.43:x;
    const space=slots[0].x-d*.75-inicio;
    if(space>0){
      if(table?.cantera)letras(g,'Furia',inicio+space*.5,y,(compact()?10:13.6)*u,'#e3ce9e',space*.87);
      else letras(g,'Furia',slots[0].x-d*.98,y,(compact()?9.6:13.6)*u,'#e3ce9e',space*.96,'right');
    }
    const join=frameRect($('coupling')),jx=join.x+join.w*.5,jy=join.y+join.h*.5;
    const k=Math.min(join.w*.47,10.4*u);
    // La sombra que recoge el único eje del mecanismo bajo su corona.
    g.save();g.translate(jx,jy);g.scale(k,k*.85);
    const occlusion=g.createRadialGradient(0,.15,.46,0,.15,1.35);
    occlusion.addColorStop(0,'#0a0806eb');occlusion.addColorStop(1,'#0a080600');
    g.fillStyle=occlusion;g.fillRect(-1.6,-1.3,3.2,3.2);g.restore();
    for(const c of cajeras(b,u)){
      if(c.titulo)letras(g,c.titulo,c.x+c.w*.5,c.top,10.8*u,'#e4cda2',c.w*.89);
      const contorno=c.forma;
      g.save();trace(g,contorno);
      const orla=g.createLinearGradient(0,c.y,0,c.y+c.h);
      orla.addColorStop(0,'#160d07');orla.addColorStop(.65,'#563424');orla.addColorStop(1,'#b48654');
      const prestamo=c.tipo==='aporte';
      g.lineWidth=prestamo?2.1*u:c.tipo==='furia'?.86*u:1.75*u;
      g.strokeStyle=prestamo?metal(g,c.y,c.h):orla;g.stroke();g.clip();
      paintDyedFelt(g,{x:c.x-u,y:c.y-u,w:c.w+2*u,h:c.h+2*u},u,c.tipo==='talento'?classCloth:drawerCloth);
      if(prestamo){
        const x=c.x+c.w*.5,y=c.y+c.h*.5;
        const paño=g.createRadialGradient(x,y,0,x,y,c.w*.5);
        paño.addColorStop(0,'#42120e99');paño.addColorStop(.7,'#591e17b5');paño.addColorStop(1,'#180804fa');
        g.fillStyle=paño;g.fillRect(c.x,c.y,c.w,c.h);
        g.translate(x,y);g.scale(c.w*.364,c.h*.364);
        g.fillStyle='#edb77b54';g.fill(sello());
        g.restore();continue;
      }
      // Sombra de contacto de la pared del hueco y del descanso de cada pieza.
      const sombra=g.createLinearGradient(0,c.y,0,c.y+c.h);
      sombra.addColorStop(0,'#0b0704d8');sombra.addColorStop(.28,'#0a07053a');
      sombra.addColorStop(.73,'#130d0a33');sombra.addColorStop(1,'#120b0778');
      g.fillStyle=sombra;g.fillRect(c.x,c.y,c.w,c.h);
      for(let i=0;i<3;i++){
        const cx=c.x+(i+.5)*c.w/3,k=c.w/6.2,cy=c.y+c.h*.49;
        const shade=g.createRadialGradient(cx,cy,0,cx,cy,k);
        shade.addColorStop(.1,'#090704ba');shade.addColorStop(.81,'#06040254');shade.addColorStop(1,'#10080300');
        g.fillStyle=shade;g.fillRect(cx-k,cy-k,k*2,k*2);
      }
      g.restore();
    }
    g.restore();
    if(frameRect($('lost-life-caption')).w<5*u&&table?.attack?.to==='bran'&&!table.attack.guard&&!voz().exposed&&!voz().furyBoard)
      avisoRiesgo(g,areaRiesgoBran(u));
  }
  function contorno(x,y,w,h,r){
    const path=[];
    // Cuartos de círculo tangentes a ambas paredes, también al orbitar.
    for(const [cx,cy,a] of [[x+w-r,y+r,-1],[x+w-r,y+h-r,0],[x+r,y+h-r,1],[x+r,y+r,2]]){
      for(let n=0;n<=5;n++){
        const t=(a+n/5)*Math.PI*.5;
        path.push({x:cx+r*Math.cos(t),y:cy+r*Math.sin(t)});
      }
    }
    return path;
  }
  function cajeras(b,u){
    const {p0,p1,foot,reach}=dimension(b,u),ancho=(p1-p0)*.5;
    const top=foot+11*u,margin=compact()?3.4*u:4.7*u;
    const y=foot+(compact()?5.7:19)*u;
    const h=foot+reach-(compact()?4:6.5)*u-y;
    const huecos=[];
    for(const j of [0,1]){
      const x=p0+ancho*j+margin,w=ancho-2*margin;
      huecos.push({tipo:j?'talento':'cinto',titulo:compact()?null:j?'Talentos':'Cinturón',
        x,y,w,h,top,forma:contorno(x,y,w,h,Math.min(h*.31,11*u)),fondo:Math.min(.03,h/view.tile*.076)});
    }
    const c=canalFuria(b,u);
    huecos.push({tipo:'furia',...c,forma:contorno(c.x,c.y,c.w,c.h,c.h*.39),fondo:.023});
    if(table?.cantera){
      const v=cazoleta(b,u);
      huecos.push({...v,forma:contorno(v.x,v.y,v.w,v.h,v.h*.49)});
    }
    return huecos;
  }
  function huecos(holes,b){
    for(const h of cajeras(b,view.deskScale||1)){
      if(h.h>0&&h.w>0)holes.push({path:volumen.local(h.forma,b),depth:h.fondo});
    }
  }
  function avisoRiesgo(g,r){
    const h=r.h,y=r.y+h/2;
    g.save();
    letras(g,'Exponerse',r.x+r.w/2,y,h*.699,'#ddbc94',r.w*.86);
    g.restore();
  }
  function dimension(b,u) {
    const rail=frameRect($('spent-rail'));
    const foot=b.y+b.h;
    return {p0:b.x+(compact()?11:39)*u,p1:compact()?rail.x-3*u:frameRect($('mat-turn-place')).x-26*u,
      foot,reach:compact()?51*u:rail.y+rail.h-foot};
  }
  // Tres sitios independientes sobre la mitad trasera de la peana. El
  // centro queda libre para marcar y la mitad delantera para la Acción.
  function asientoRojo(id,i){
    return dueloFisico.rojo(id,i,table);
  }
  function impulso(a,extra){
    if(extra.type!=='fury'||!Number.isInteger(extra.slot)||!table?.roguelite?.furyBoard)return {};
    const p=asientoRojo(extra.sobre||a.to,extra.slot);
    if(!p)return {};
    // Impulso corto hacia el espacio visible de juego, lejos del rótulo
    // superior. Sale del propio encaje y conserva los choques del simulador.
    const lado=(p.x-view.left)<(view.cols-1.8)*view.tile?1:-1;
    const fila=(p.y-view.top)/(view.tile*view.q);
    const vx=(extra.slot===0?-.63:extra.slot===1?.92:1.75)*lado;
    const vy=(fila>view.rows-1.1?-.7:1)*(extra.slot===0?1.82:extra.slot===1?1.65:1.23);
    return {finish:'critical',furySlot:extra.slot,gesture:{point:{x:p.x,y:p.y},
      vx:vx*view.tile,vy:vy*view.tile*view.q}};
  }
  function disposicion(b,u){
    const pozos=cajeras(b,u);
    const huecos=[];
    for(const j of [0,1]){
      const pozo=pozos[j],x=pozo.x,ancho=pozo.w;
      for(let i=0;i<3;i++){
        const info=j?voz().talents?.[i]:null;
        const id=j?'talento':inventoryKeys.find(k=>room.bench.gear[k]==='inv'+i);
        const d=Math.min(ancho/3.53,39*u,pozo.h*(j?.849:.813));
        const o={id:id||'hueco',i,d,x:x+ancho*(i+.5)/3,y:pozo.y+pozo.h*.462,elevacion:-pozo.fondo*.69,caption:info?.name||fittedGear[id]?.short,
          used:info?.spent,present:j?!!info:!!id};
        if(!j){
          o.cinto={x:o.x,y:o.y,d:ancho/3};
          if(drawerProgress>0&&!drawerLeaf.hidden){
            const r=frameRect(slotNode('inv'+i));
            const q=clamp((drawerProgress-.15)/.85,0,1);
            const s=q*q*(3-2*q);
            o.x=mix(o.x,r.x+r.w/2,s);o.y=mix(o.y,r.y+r.h*.5,s);
            o.elevacion=.36*Math.sin(Math.PI*s)-.052*s;
            o.d=mix(d,.422*view.tile,s);
          }
        }
        huecos.push(o);
      }
    }
    const {d,slots}=centros(b,u);
    const rojos=voz().furyBoard;
    slots.forEach((v,i)=>{
      const o={...v,id:'furia',i,d,caption:'Furia '+(i+1),present:i<(voz().fury||0),used:i<(voz().prime?.amount||0)};
      if(rojos){
        const enTirada=rojos[i]==='spent';
        const golpe=voz().strike;
        const extra=enTirada&&golpe?.extras.find(e=>e.type==='fury'&&e.slot===i);
        const espera=extra&&piezasDirigidas.dadoFuria!==i;
        const rival=espera?(extra.sobre||golpe.target):enTirada?null:rojos[i];
        const asiento=rival&&asientoRojo(rival,i);
        o.home={...v,d};
        if(table?.cantera){
          o.caras=table.cantera.dados[i]||extra?.sides;
          o.caption=o.caras?'Furia d'+o.caras:'Hueco de Furia';
          const suelta=table.cantera.sueltas?.[i];
          if(!enTirada&&!rival&&suelta)Object.assign(o,dueloFisico.apoyar(suelta,o.caras),{suelta:true});
        }
        o.present=!enTirada||!!espera;
        o.disabled=enTirada;
        if(asiento)Object.assign(o,asiento,{enemy:rival,used:true});
        o.caption+=' · '+(table?.cantera?.fase==='fusion'?(o.caras===12?'al máximo':'fusionar a d'+(o.caras+4)):
          asiento?'arrástralo a tu ficha para recuperarlo':'arrastra al rival');
      }
      huecos.push(o);
    });
    if(table?.cantera)canteraBran.aporte(huecos,table);
    return huecos;
  }
  function destino(client,id){
    if(!inventoryKeys.includes(id))return null;
    const p=tablePoint(client);
    for (const o of disposicion(frameRect(weaponMat),view.deskScale||1)){
      if(!o.cinto)continue;
      const {x,y,d}=o.cinto;
      if(Math.abs(x-p.x)<=d*.5&&Math.abs(y-p.y)<=d*.606){
        if(!o.present||id===o.id)return 'inv'+o.i;
        const libre=[0,1,2].find(i=>slotFits(id,'inv'+i));
        if(libre!=null)return 'inv'+libre;
      }
    }
    return null;
  }
  function rotularEquipo(g,u){
    for(const i of [0,1,2]){
      const r=frameRect(slotNode('inv'+i));
      const k=inventoryKeys.find(id=>room.bench.gear[id]==='inv'+i);
      if(!k||k==='potion'&&table?.roguelite?.potion?.placed)continue;
      letras(g,fittedGear[k].short,r.x+r.w/2,r.y+r.h/2+view.tile*.37,10.5*u,'#f1d8ae',r.w*.94);
    }
  }
  function recibir(a,prev){table=a;gestos.recibir(a,prev);forja.recibir(a,prev);}
  return {
    recibir,titulo,sello,grabado,perfil,rotularEquipo,destino,enMesa:forja.enMesa,impulso,apoyoRiesgo,
    huecoFuria:i=>centros(frameRect(weaponMat),view.deskScale).slots[i],
    huecoCinto:()=>cajeras(frameRect(weaponMat),view.deskScale||1)[0],
    sobreFuria(client){
      const {x,y,w,h}=canalFuria(frameRect(weaponMat),view.deskScale);
      const p=tablePoint(client);
      return p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h;
    },
    riesgo(g,el){
      if(voz().furyBoard||el.id!=='lost-life-caption'||table?.attack?.to!=='bran'||table.attack.guard||voz().exposed)return false;
      const r=frameRect(el);
      if(!r.w)return false;
      avisoRiesgo(g,r);
      return true;
    },
    firma:()=> (voz().talents||[]).map(t=>t.name+'/'+t.spent).join(','),
    resumen:()=>({...gestos.resumen(),curacion:forja.curacion.resumen(),pocion:redomaDeBran.resumen()}),pista:gestos.pista,
    curacion:forja.curacion,
    montar(args){
      const piezas=disposicion(args.b,args.unit);
      if(table?.cantera)descarteDeBran.preparar(args,table);
      forja.curacion.piezas(table,piezas);
      gestos.montar(args,piezas);
      forja.montar(args,piezas,table,gestos);
    },huecos,
  };
}
