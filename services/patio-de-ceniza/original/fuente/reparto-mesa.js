// Las peanas declaradas conservan los dados reales que les entrega Bran.
const repartoMesa=(()=>{
  let api=null,mesa=null,arrastre=null,lanzando=false;
  const color=['#ecc398','#c4dbc4'];
  function montar(host){api=host;}
  function actualizar(t){mesa=t;if(!t.barrido)arrastre=null;}
  function contiene(t,id){return !!id&&!!t?.barrido?.dice.some(d=>d.id===id);}
  function permiteLanzar(t,blanco){
    const destinos=new Set(t?.pool.filter(d=>d.use==='aim').map(d=>d.target));
    return destinos.size===2&&destinos.has(blanco)&&!t.actors.find(a=>a.id==='bran')?.duel;
  }
  function extra(){
    const golpe=mesa?.barrido,peca=mesa?.roguelite?.strike?.extras?.[0];
    if(!golpe||golpe.phase!=='tirada'||!peca||mesa.attack?.autoExtra||lanzando||flight)return null;
    const dado=piezasDirigidas.dado('mesa:'+(peca.from||golpe.id));
    if(!dado)return null;
    const p=diePose(dado),origen=api.proyectar(p.x,p.y,p.z);
    const r=clamp(view.tile*.22,16,27);
    const x=clamp(origen.x+(origen.x<view.w*.55?1:-1)*(r+.25*view.tile+6),r+4,view.w-r-4);
    const y=clamp(origen.y-.24*view.tile,r+5,view.height-r-5);
    return {x,y,r,origen,peca,anchor:golpe.id,rolled:mesa.attack.rolls.length};
  }
  async function lanzar(g,p){
    if(lanzando||!mesa?.barrido||mesa.barrido.id!==g.anchor)return;
    lanzando=true;visualDirty=true;
    try{
      const v={point:p,vx:clamp((p.x-g.x)*4,-5*view.tile,5*view.tile),vy:clamp((p.y-g.y)*4,-5*view.tile,5*view.tile)};
      if(Math.hypot(v.vx,v.vy)<view.tile*.6){v.vx=view.tile*.45;v.vy=-view.tile*1.8;}
      const roll=await api.tirar([g.peca.sides],{actor:'bran',critical:g.peca.type==='critical',gesture:v});
      if(roll&&mesa?.barrido?.id===g.anchor)await api.mandar('rog.extra',{...roll,actor:'bran',anchor:g.anchor,rolled:g.rolled});
    }finally{lanzando=false;visualDirty=true;}
  }
  function entrada(e,tipo){
    if(tipo==='cancel'){const active=!!arrastre;arrastre=null;return active;}
    if(!api||!mesa?.barrido||!api.esMaster()&&api.puesto()!=='bran')return false;
    const p=tablePoint({x:e.clientX,y:e.clientY});
    if(tipo==='down'){
      const g=extra();if(!g||Math.hypot(p.x-g.x,p.y-g.y)>g.r+6)return false;
      arrastre={...g,id:e.pointerId,p};canvas.setPointerCapture(e.pointerId);audioStart();return true;
    }
    if(!arrastre||arrastre.id!==e.pointerId)return false;
    if(tipo==='move'){arrastre.p=p;return true;}
    if(tipo==='up'){
      const g=arrastre;arrastre=null;
      if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      lanzar(g,p);return true;
    }
    return false;
  }
  function soltar(h,client){
    const golpe=mesa?.barrido,d=h.source,k=d?.directedId;
    if(!golpe||!contiene(mesa,k))return false;
    if(!golpe.canPlace){api.aviso(golpe.phase==='tirada'?'Espera a que se asiente el dado adicional.':golpe.phase==='defensa'?'Este rival ya está resolviendo el golpe.':'Bran está colocando sus dados.');return true;}
    const e={clientX:client.x,clientY:client.y},rival=api.actorEn(e),celda=api.celda(e);
    if(!celda||rival&&!golpe.targets.includes(rival.id)){
      api.aviso('Deja el dado sobre una de las dos peanas o en una losa libre.');return true;
    }
    const pantalla=tablePoint(client),p=ground(pantalla.x,pantalla.y);
    const q=physicalDieAttitude(d.sides,d.body.quaternion,view.portrait);
    const pose={x:p.x,y:p.y,z:restingHeight(d,d.body.quaternion),q:[q.x,q.y,q.z,q.w]};
    api.mandar('barrido.colocar',{actor:golpe.actor,anchor:golpe.id,roll:k,target:rival?.id||null,pose});
    return true;
  }
  function indicacion(t){
    const b=t?.barrido;if(!b||b.phase==='defensa')return false;
    const extra=t.roguelite?.strike?.extras?.[0]?.type;
    hint('Barrido',b.phase==='tirada'?(extra==='critical'?'Rodando el dado de Crítico.':'Rodando el dado de Furia.'):'Lleva cada dado a la peana que recibirá su valor.');
    return true;
  }
  function dibujar(){
    const b=mesa?.barrido;if(!b||!api)return;
    if(b.phase!=='defensa'){
      const usados=[];
      b.targets.forEach((id,i)=>{
        const a=mesa.actors.find(a=>a.id===id);if(!a)return;
        const c=(Math.max(1,Math.floor(a.size))-1)/2,p=api.proyectar(a.x+c,a.y+c,.035);
        const n=b.dice.filter(d=>d.target===id).reduce((s,d)=>s+d.value,0);
        const r=view.tile*(.43*a.size+.045);
        ctx.save();ctx.strokeStyle=color[i];ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*view.q,0,.08*Math.PI,.94*Math.PI);ctx.stroke();ctx.restore();
        guardTag(a.name+' · '+n,{x:p.x,y:p.y+r*view.q+8},color[i],usados);
      });
    }
    const g=arrastre||extra();
    if(!g)return;
    const p=arrastre?.p||g,s=g.peca.sides,fin=g.peca.type==='critical'?'critical':'rust';
    ctx.save();ctx.strokeStyle='#c7a971';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(g.origen.x,g.origen.y);
    ctx.lineTo(p.x,p.y);ctx.stroke();ctx.restore();
    const q=dockedAttitude(s,s,view.portrait);
    paintDieAt(ctx,{sides:s,finish:fin,value:s,size:.23},q,p,g.r);
  }
  function resumen(){
    const b=mesa?.barrido;if(!b)return null;
    const g=extra();return {...b,extra:g?{x:g.x,y:g.y,caras:g.peca.sides,origen:g.peca.from||null}:null};
  }
  return {montar,actualizar,entrada,dibujar,contiene,permiteLanzar,soltar,indicacion,resumen,salida(){arrastre=null;}};
})();

