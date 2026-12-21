const hechizosMesa=(()=>{
  const names={mist:'Niebla arcana',barrier:'Barrera rúnica'},guards={critico:'Crítico',perforante:'Perforación',conmocion:'Conmoción',empuje:'Empuje'};
  const focusNames={staff:'Bastón arcano · d8 · Lejano',wand:'Varita · d4 · Intermedio'};
  let api,table,magic,caster=null,chosen=0,die=null,power=false,conserve=false,signature='',drag=null,preview=null;
  const el=id=>document.getElementById(id);
  const data=()=>magic?.magos?.[caster];
  const phase=()=>table?.roguelite?.phase;
  const combat=()=>['turnos','iniciativa'].includes(phase());
  const real=()=>table?.actors?.find(a=>a.id===caster);
  const button=(parent,text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;parent.append(b);return b;};
  const send=(op,v)=>api.mandar('magia.'+op,v);
  function selectBox(parent,label,options,value){
    const l=document.createElement('label');l.textContent=label;const s=document.createElement('select');s.setAttribute('aria-label',label);
    for(const [k,v] of Object.entries(options))s.add(new Option(v,k));s.value=value;l.append(s);parent.append(l);return s;
  }
  function sigil(spell){
    const c=document.createElement('canvas');c.width=96;c.height=66;const g=c.getContext('2d');g.scale(2,2);
    g.lineWidth=1.5;g.strokeStyle=spell==='mist'?'#435b58':'#75552f';g.lineCap='round';g.lineJoin='round';
    if(spell==='mist'){
      for(const [i,shift] of [0,3,-1].entries()){g.beginPath();g.moveTo(4+shift,10+i*6);g.bezierCurveTo(17,2+i*6,22,17+i*6,36+shift,8+i*6);g.quadraticCurveTo(41,4+i*6,43,9+i*6);g.stroke();}
    }else{
      g.beginPath();g.moveTo(24,2);g.lineTo(39,8);g.bezierCurveTo(38,18,35,24,24,31);g.bezierCurveTo(14,24,10,18,9,8);g.closePath();g.stroke();
      g.beginPath();g.moveTo(24,8);g.lineTo(18,16);g.lineTo(24,24);g.lineTo(30,16);g.closePath();g.moveTo(24,8);g.lineTo(24,24);g.stroke();
    }return c;
  }
  function mounted(host){api=host;el('mag-asiento').onchange=e=>{caster=e.target.value;signature='';update(table);};window.addEventListener('blur',clear);}
  function clear(){drag?.ghost?.remove();drag=null;preview=null;}
  function exit(){clear();magic=table=null;signature='';caster=null;die=null;if(el('magia-taller'))el('magia-taller').hidden=true;}
  function update(t){
    if(!t?.magia){exit();return;}table=t;magic=t.magia;
    const ids=Object.keys(magic.magos||{});
    if(!ids.includes(caster))caster=ids.includes(t.seat)?t.seat:ids[0];
    const m=data();
    const state=[t.scene.instance,t.round,phase(),caster,m?.used?.join(),m?.mana,m?.guard].join(':');
    if(signature!==state){clear();chosen=m?.used?.findIndex(u=>!u)??0;if(chosen<0)chosen=0;die=null;power=conserve=false;signature=state;}
    if(die!=null&&!m?.dice.some(d=>d.index===die&&d.use==='ready'&&d.value))die=null;
    if(m?.dice.filter(d=>d.value&&d.use==='ready').length===1)die=m.dice.find(d=>d.value&&d.use==='ready').index;
    if(!drag)render();
  }
  function crear(){
    const seats=['puesto2','puesto3','puesto4'];const free=seats.find(id=>!table.actors.some(a=>a.id===id));
    if(!free){api.aviso('Los cuatro puestos están ocupados.');return;}
    api.elegirEnMesa(async pos=>{
      if(await api.mandar('puesto.abrir',{seat:free,name:'Mago del Patio',classIdentity:'Mago',hp:5,steps:2,initiative:3,defense:5,
        sides:[6,6,4],damage:8,art:'/arte/yerma.webp',x:pos.x,y:pos.y})){caster=free;}
      api.abrir('magia');
    },'Toca una losa libre para sentar al Mago.');
  }
  function render(){
    const root=el('magia-taller');if(!root)return;
    root.hidden=!magic?.disponible;if(root.hidden)return;
    const m=data(),ids=Object.keys(magic.magos||{}),pick=el('mag-asiento');pick.hidden=ids.length<2;pick.replaceChildren();
    ids.forEach(id=>pick.add(new Option(magic.magos[id].name,id)));if(caster)pick.value=caster;
    el('mag-nombre').textContent=m?.name||'El grimorio';
    const list=el('mag-actores');list.replaceChildren();
    if(api.esMaster()&&!combat()&&table.actors.filter(a=>a.kind==='hero').length<4)button(list,'Sentar a un Mago',crear);
    el('mag-juego').hidden=!m;el('mag-prep').hidden=!m||combat();
    if(!m){el('mag-pista').textContent=combat()?'El máster puede sentar a un Mago entre encuentros.':'Coloca su peana en una losa libre. Podrás compartir su puesto con un jugador.';return;}
    const active=phase()==='turnos'&&table.active===caster;
    el('mag-pista').textContent=!combat()?'Prepara las tres copias que llevarás al encuentro.':!m.guard?'Encaja una protección en la Túnica para este encuentro.':
      !active?'Esperando el turno de '+m.name+'.':die==null?'Toca uno de tus dados de acción. Su valor se conserva al levantarlo.':'Lleva la copia a la losa o peana que recibirá el conjuro.';
    el('mag-mana').replaceChildren(document.createTextNode('Maná '+m.mana+' / 3 '));
    for(let i=0;i<3;i++){const s=document.createElement('i');s.className='mag-piedra'+(m.mana>i?' llena':'');s.setAttribute('aria-hidden','true');el('mag-mana').append(s);}
    const hand=el('mag-mano');hand.replaceChildren();
    if(combat())for(const d of m.dice){
      const b=button(hand,'',()=>{die=d.index;render();});b.className='mag-dado';b.disabled=!active||d.use!=='ready'||!d.value;
      b.setAttribute('aria-pressed',String(die===d.index));b.setAttribute('aria-label','Dado de acción d'+d.sides+' de '+d.value);
      const img=document.createElement('img');img.alt='';img.src=diePicture(d.sides,({4:'rust',6:'ivory',8:'jade'})[d.sides]||'steel',d.value||undefined,true);
      b.append(img,document.createTextNode(d.value||'—'));
    }
    const pages=el('mag-paginas');pages.replaceChildren();
    m.slots.forEach((spell,i)=>{
      const b=button(pages,'',()=>{chosen=i;render();});b.className='mag-sello';b.dataset.spell=spell;b.dataset.slot=i;
      b.setAttribute('aria-pressed',String(chosen===i));b.disabled=m.used[i];
      const name=document.createElement('span');name.textContent=names[spell];const tag=document.createElement('small');tag.textContent=m.used[i]?'Gastada':'Copia '+(i+1);
      b.append(sigil(spell),name,tag);
      b.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0||!active||!m.guard||die==null||m.used[i])return;
        drag={id:e.pointerId,i,start:[e.clientX,e.clientY]};b.setPointerCapture(e.pointerId);
      };
      b.onpointermove=e=>{
        if(!drag||drag.id!==e.pointerId)return;
        if(!drag.ghost&&Math.hypot(e.clientX-drag.start[0],e.clientY-drag.start[1])>8){
          chosen=i;const g=drag.ghost=document.createElement('span');g.className='mag-ghost';g.textContent=names[spell];document.body.append(g);api.cerrar();
        }
        if(drag.ghost){drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';preview=api.celda(e);if(preview)preview=esquina(preview);if(typeof visualDirty!=='undefined')visualDirty=true;}
      };
      b.onpointercancel=clear;
      b.onpointerup=e=>{
        if(!drag||drag.id!==e.pointerId)return;
        const placed=!!drag.ghost;clear();
        if(placed){e.preventDefault();const cell=api.celda(e);if(cell)cast({...cell,actor:api.actorEn(e)});else api.abrir('magia');}
      };
    });
    const opts=el('mag-options'),actions=el('mag-acciones');opts.replaceChildren();actions.replaceChildren();
    if(combat()&&!m.guard){
      for(const [k,v] of Object.entries(guards))button(actions,v,()=>send('tunica',{actor:caster,guard:k}));
    }else if(active){
      const option=(label,check,disabled,change)=>{const l=document.createElement('label'),v=document.createElement('input');v.type='checkbox';v.checked=check;v.disabled=disabled;v.onchange=()=>{change(v.checked);render();};l.append(v,document.createTextNode(label));opts.append(l);};
      option((m.slots[chosen]==='mist'?'Extensión 3×3':'Adaptación')+' · 1 Maná',power,m.mana-int(conserve)<1&&!power,v=>power=v);
      if(m.level>=2)option('Conservar copia · 1 Maná',conserve,m.conserved||(m.mana-int(power)<1&&!conserve),v=>conserve=v);
      const aiming=button(actions,m.slots[chosen]==='mist'?'Situar la nube':'Proteger una peana',()=>{
        api.elegirEnMesa(cast,m.slots[chosen]==='mist'?'Toca la esquina superior izquierda de la plantilla.':'Toca al Mago o a un aliado vivo.');
      });aiming.disabled=die==null||m.used[chosen];
    }
    if(!combat()){
      const panel=el('mag-config');panel.replaceChildren();
      const cat=selectBox(panel,'Catalizador',focusNames,m.focus);
      const choices=m.slots.map((s,i)=>selectBox(panel,'Copia '+(i+1),names,s));
      const lvl=api.esMaster()?selectBox(panel,'Nivel de la prueba',Object.fromEntries([1,2,3,4,5,6].map(i=>[i,i])),m.level):null;
      button(panel,'Guardar preparación',()=>send('libro',{actor:caster,level:lvl?Number(lvl.value):m.level,slots:choices.map(s=>s.value),focus:cat.value}));
    }
  }
  function int(x){return x?1:0;}
  function esquina(pos){
    const m=view.portrait?(power?2:1):0;
    return {x:pos.x-m,y:pos.y-m};
  }
  async function cast(pos){
    if(!data()||die==null)return;
    const spell=data().slots[chosen];
    if(spell==='barrier'&&!pos.actor){api.aviso('Toca al Mago o a un aliado.');api.abrir('magia');return;}
    await send('lanzar',{actor:caster,index:die,slot:chosen,spell,encounter:magic.encounter,round:table.round,power,conserve,
      ...(spell==='barrier'?{target:pos.actor.id}:esquina(pos))});
    api.abrir('magia');
  }
  function square(x,y,size=.5){
    return [[x-size,y-size],[x+size,y-size],[x+size,y+size],[x-size,y+size]].map(([a,b])=>api.proyectar(a,b,.006));
  }
  function poly(g,pts){g.beginPath();pts.forEach((v,i)=>i?g.lineTo(v.x,v.y):g.moveTo(v.x,v.y));g.closePath();}
  function draw(){
    if(!table||!magic)return;
    const a=magic.nieblas||[],b=magic.barreras||[];if(!a.length&&!b.length&&!preview)return;
    ctx.save();
    for(const cloud of a)for(const [x,y] of cloud.cells){
      const corners=square(x,y),p=api.proyectar(x,y,.01),s=view.tile;
      ctx.save();poly(ctx,corners);ctx.clip();ctx.fillStyle='#a7bfc13e';ctx.fill();
      for(let i=0;i<5;i++){
        const ang=(x*3+y*2+i*7.3),cx=p.x+s*.36*Math.sin(ang),cy=p.y+s*.21*Math.cos(ang*.53);
        const mist=ctx.createRadialGradient(cx,cy,0,cx,cy,s*.42);mist.addColorStop(0,'#d5e5dd65');mist.addColorStop(1,'#a6c8c300');ctx.fillStyle=mist;ctx.fillRect(cx-s*.44,cy-s*.44,s*.88,s*.88);
      }ctx.restore();
    }
    for(const shield of b){
      const token=table.actors.find(t=>t.id===shield.actor);if(!token)continue;
      const off=(Math.max(1,Math.floor(token.size||1))-1)/2,p=api.proyectar(token.x+off,token.y+off,.045),r=view.tile*(token.size||1)*.49;
      ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,view.q);ctx.lineWidth=2.3;ctx.strokeStyle='#a6d1c0';ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
      ctx.lineWidth=1;ctx.strokeStyle='#d8be83';for(let i=0;i<8;i++){const angle=i*Math.PI/4;ctx.rotate(angle);ctx.beginPath();ctx.moveTo(r-3,-3);ctx.lineTo(r+3,0);ctx.lineTo(r-3,3);ctx.stroke();ctx.rotate(-angle);}ctx.restore();
    }
    if(preview&&data()?.slots[chosen]==='mist'){const size=power?3:2;ctx.fillStyle='#d0e9dd55';ctx.strokeStyle='#f0e1b3';ctx.lineWidth=1.5;for(let dx=0;dx<size;dx++)for(let dy=0;dy<size;dy++){poly(ctx,square(preview.x+dx,preview.y+dy));ctx.fill();ctx.stroke();}}
    ctx.restore();
  }
  return {montar:mounted,actualizar:update,salida:exit,disponible:()=>!!magic?.disponible,dibujar:draw,
    resumen:()=>({magos:Object.keys(magic?.magos||{}),nubes:magic?.nieblas?.length||0,barreras:magic?.barreras?.length||0})};
})();

