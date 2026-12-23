// Los útiles usan el mapa físico, la proyección de la sala y las ilustraciones de la Forja.
const utilesCanvas = (() => {
  const names = {weapons:'Arma',objects:'Objeto',armor:'Armadura',accessories:'Accesorio',abilities:'Habilidad'};
  const kinds = {rect:'Zona rectangular',circle:'Zona circular',hazard:'Terreno peligroso',smoke:'Humo',tar:'Brea',stairs:'Escalera',water:'Agua',wall:'Muro',caltrops:'Abrojos',mist:'Niebla'};
  const inks = {ochre:'#d5b470',rust:'#bb765b',moss:'#92a875',chalk:'#dbd1b7'};
  const paints = {smoke:'#a7aba5',tar:'#342c26',stairs:'#d7b98a',hazard:'#c36a5a',water:'#65aaba',wall:'#c0b49a',mist:'#afacd2',caltrops:'#898685'};
  const snapshots = new Map(), bodies = new Map(), illustrations = new Map();
  const treeImages=new Map();
  const branches=new Map();
  let treeEdit=null,paintScheduled=false;
  let api, table, gm=false, page='forge', pageIndex=0, pocket='', chosen=null, modelKey='', floorKey='', active=null;
  let grip=null, bookGrip=null, cursor=null, anchor=null, suppressUntil=0, suppressedNode=null, surfaceDirty=false, shortTap=null;
  let pending=false, pressTimer=0, holdReady=false, floorVersion=0;
  const root=()=>document.getElementById('md-utiles');
  const el=id=>document.getElementById('ut-'+id);
  const tools=()=>table?.utiles || {items:[],areas:[]};
  const pieces=()=>tools().items || [];
  const own=()=>api?.puesto?.() || table?.seat || 'bran';
  const map=()=>table?.scene;
  const pos=(x,y,z=0)=>api.proyectar(x,y,z);
  const cellName=p=>String.fromCharCode(65+p.x)+(p.y+1);
  const word=s=>String(s||'').toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const actorName=id=>table?.actors?.find(a=>a.id===id)?.name || '';
  function say(msg){el('message').textContent=msg;api?.aviso?.(msg);}
  function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',action);return b;}
  function note(box,str){const n=document.createElement('p');n.className='ut-empty';n.textContent=str;box.append(n);}
  function article(card,type,id,caption){
    const b=document.createElement('button');b.className='ut-tile';b.type='button';b.dataset.utPiece=type;b.dataset.key=id;
    b.setAttribute('aria-label',(type==='source'?'Colocar ':'Mover ')+card.name);
    if(card.art){const i=new Image();i.src='/utiles/forja/'+card.art;i.alt='';i.loading='lazy';i.draggable=false;b.append(i);}
    else{const i=document.createElement('i');i.className='ut-monogram';i.textContent=card.name[0];i.ariaHidden='true';b.append(i);}
    const label=document.createElement('span'),title=document.createElement('span'),detail=document.createElement('span');
    title.className='ut-name';title.textContent=card.name;detail.className='ut-minor';detail.textContent=caption;
    label.append(title,detail);b.append(label);return b;
  }
  function book(which){
    page=gm?which:'items';
    root().querySelector('.ut-indice').hidden=!gm;
    for(const [id,val] of [['forge','forge'],['areas','areas'],['items','items']])el(id).hidden=page!==val;
    for(const btn of root().querySelectorAll('[data-ut-page]')){
      btn.hidden=!gm && btn.dataset.utPage!=='items';btn.setAttribute('aria-pressed',btn.dataset.utPage===page);
      if(btn.dataset.utPage==='items')btn.textContent=gm?'En la mesa':'Mi alforja';
    }
    if(page==='forge')catalog();
    if(page==='items')inventory();
    if(page==='areas')patterns();
    updatePending();
  }
  function catalog(){
    if(!gm)return;
    const query=word(el('search').value.trim()),family=el('family').value;
    const rows=(tools().catalog||[]).filter(c=>(!family||c.category===family)&&(!query||word([c.name,c.rarity,c.stat,names[c.category]].join(' ')).includes(query)));
    rows.sort((a,b)=>Number(!!b.art)-Number(!!a.art)||a.name.localeCompare(b.name,'es'));
    const count=Math.ceil(rows.length/6);pageIndex=Math.min(pageIndex,Math.max(0,count-1));
    const box=el('catalog');box.replaceChildren();
    if(!rows.length)note(box,'Ninguna pieza coincide con la búsqueda.');
    for(const row of rows.slice(pageIndex*6,pageIndex*6+6))box.append(article(row,'source',row.key,names[row.category]));
    el('count').textContent=count?(pageIndex+1)+' / '+count+' · '+rows.length+' piezas':'0 piezas';
    el('prev').disabled=pageIndex===0;el('next').disabled=pageIndex+1>=count;
  }
  function inventory(){
    const actors=table?.actors||[],list=pieces();
    if(!gm)pocket=own();else if(!actors.some(a=>a.id===pocket))pocket=actors[0]?.id||'';
    el('pocket-label').hidden=!gm;el('pocket-title').hidden=gm;
    if(gm){const select=el('pocket');select.replaceChildren(...actors.map(a=>new Option(a.name,a.id)));select.value=pocket;}
    for(const [name,entries] of [['owned',list.filter(i=>i.bearer===pocket)],['ground',list.filter(i=>!i.bearer)]]){
      const box=el(name);box.replaceChildren();
      if(!entries.length)note(box,name==='owned'?'La alforja está vacía.':'Ninguna pieza a la vista.');
      for(const item of entries){
        const where=item.bearer?names[item.card.category]:cellName(item)+(item.hidden?' · en secreto':'');
        const b=article(item.card,'item',item.id,where);b.setAttribute('aria-pressed',String(chosen===item.id));box.append(b);
      }
    }
    const item=list.find(i=>i.id===chosen),box=el('item-actions');box.replaceChildren();box.hidden=!item;
    if(!item)return;
    box.append(button('Llevar '+item.card.name,()=>arm({type:'item',id:item.id})));
    if(!gm&&!item.bearer)box.append(button('Guardar en mi alforja',()=>send('util.mover',{id:item.id,bearer:own()})));
    if(gm&&!item.bearer)box.append(button(item.hidden?'Revelar':'Ocultar',()=>send('util.mover',{id:item.id,x:item.x,y:item.y,dx:item.dx,dy:item.dy,hidden:!item.hidden})));
    if(gm)box.append(button('Retirar de la sala',()=>send('util.retirar',{id:item.id})));
  }
  function patterns(){
    treeShelf();
    const laid=el('laid');laid.replaceChildren();
    for(const a of tools().areas||[]){
      const wrap=document.createElement('div'),line=document.createElement('span'),actions=document.createElement('div');
      wrap.className='ut-row';actions.className='ut-row-actions';
      line.textContent=kinds[a.kind]+' · '+cellName({x:a.from[0],y:a.from[1]})+'–'+cellName({x:a.to[0],y:a.to[1]})+(a.hidden?' · en secreto':'');
      actions.append(button('Recolocar',()=>arm({type:'area',kind:a.kind,id:a.id,hidden:a.hidden,pigment:a.pigment,facing:a.facing})),
        button(a.hidden?'Revelar':'Ocultar',()=>send('util.area',{id:a.id,kind:a.kind,pigment:a.pigment,facing:a.facing,hidden:!a.hidden,from:{x:a.from[0],y:a.from[1]},to:{x:a.to[0],y:a.to[1]}})),
        button('Levantar',()=>send('util.areaRetirar',{id:a.id})));
      wrap.append(line,actions);laid.append(wrap);
    }
    const surface=tools().surface;
    if(surface&&!surfaceDirty){const form=el('surface').querySelector('form');for(const [k,v] of Object.entries(surface))if(form.elements[k])form.elements[k].value=v;}
  }
  function sound(kind){if(typeof woodSound==='function')woodSound(kind,kind==='slide'?.16:.52,0,.75);}
  function updatePending(){
    const n=el('pending');n.hidden=!active;
    if(active)n.firstElementChild.textContent=hint();
  }
  function hint(){
    if(active?.type==='tree')return 'Deja el tronco en una losa libre. La copa puede cubrir una peana.';
    if(active?.type==='area')return anchor?'Marca el otro extremo de la plantilla.':'Marca los dos extremos de la plantilla.';
    return 'Deja la tablilla sobre una losa o en una peana.';
  }
  function clear(){
    if(grip?.pointer!=null && typeof canvas!=='undefined' && canvas.hasPointerCapture(grip.pointer))canvas.releasePointerCapture(grip.pointer);
    active=null;grip=null;anchor=null;cursor=null;bookGrip=null;holdReady=false;clearTimeout(pressTimer);
    if(root())updatePending();
    visualDirty=true;
  }
  function arm(intent,close=true){
    clear();active=intent;updatePending();say(hint());sound('lift');
    if(close){api.cerrar();queueMicrotask(()=>canvas.focus({preventScroll:true}));}
    visualDirty=true;
  }
  async function send(op,fields){
    if(pending)return;
    pending=true;
    try{
      if(await api.mandar(op,fields)===false)return;
      sound('seat');
      if(op==='util.arbol')say(fields.name+' · '+cellName(fields));
      if(op==='util.area')say((kinds[fields.kind]||'Plantilla')+' · '+cellName(fields.from)+'–'+cellName(fields.to));
      if(op==='util.crear'||op==='util.mover')say(fields.bearer?'Entregado a '+actorName(fields.bearer)+'.':'Pieza en '+cellName(fields)+'.');
    }
    catch(err){say(err?.message||'La mesa no ha aceptado la pieza.');}
    finally{pending=false;}
  }
  function materialFor(node){
    if(node.closest('#ut-tree-grip'))return treeTool();
    const area=node.closest('[data-ut-stencil]');
    if(area)return {type:'area',kind:area.dataset.utStencil,pigment:el('pigment').value,facing:el('facing').value,hidden:el('area-secret').checked};
    const b=node.closest('[data-ut-piece]');if(!b)return null;
    return b.dataset.utPiece==='source'?{type:'source',key:b.dataset.key,hidden:el('secret').checked}:{type:'item',id:b.dataset.key};
  }
  function worldAt(e,cell){
    const world=hitGround(e);
    return {x:cell.x,y:cell.y,dx:Math.max(-.43,Math.min(.43,world.x-cell.x)),dy:Math.max(-.43,Math.min(.43,world.y-cell.y))};
  }
  function place(intent,end,event){
    if(!end){say('La pieza vuelve a su sitio.');clear();return;}
    if(intent.type==='tree'){
      const fields={...intent,...(event?worldAt(event,end):end)};delete fields.type;
      clear();send('util.arbol',fields);return;
    }
    if(intent.type==='area'){
      if(!anchor){anchor={...end};cursor=end;updatePending();say(hint());visualDirty=true;return;}
      const spec={from:anchor,to:end,kind:intent.kind,pigment:intent.pigment,facing:intent.facing,hidden:intent.hidden};
      if(intent.id)spec.id=intent.id;
      clear();send('util.area',spec);return;
    }
    const actor=event?api.actorEn(event):(table.actors||[]).slice().reverse().find(a=>end.x>=a.x&&end.y>=a.y&&end.x<a.x+Math.max(1,a.size)&&end.y<a.y+Math.max(1,a.size));
    const item=intent.type==='item'?pieces().find(v=>v.id===intent.id):null;
    const base=intent.type==='source'?{key:intent.key}:{id:intent.id};
    let dest=event?worldAt(event,end):{x:end.x,y:end.y};
    if(actor&&(gm||actor.id===own()||item?.bearer===own()))dest={bearer:actor.id};
    else if(gm)dest.hidden=intent.hidden??item?.hidden??false;
    clear();send(intent.type==='source'?'util.crear':'util.mover',{...base,...dest});
  }
  function gripStart(intent,e,cell,fromBoard){
    grip={pointer:e.pointerId,x:e.clientX,y:e.clientY,start:cell,moved:false,fromBoard};
    if(intent.type==='area'&&!anchor)grip.first=true;
    cursor=cell;
    if(canvas.isConnected)try{canvas.setPointerCapture(e.pointerId);}catch(_){}
    visualDirty=true;
  }
  function entrada(e,tipo){
    if(!api||!table||(!gm&&!map()?.published)||bookGrip)return false;
    if(tipo==='cancel'&&grip){clear();return true;}
    if(tipo==='down'){
      if(e.button!==undefined&&e.button!==0||grip||!e.isPrimary && e.isPrimary!==undefined)return false;
      const cell=api.celda(e);
      if(!active){
        const item=hit(e),tree=!item&&gm&&!api.actorEn(e)?hitTree(e,cell):null;
        if(!item&&!tree)return false;
        active=item?{type:'item',id:item.id}:{type:'tree',id:tree.id,model:tree.arbol,name:tree.name,width:tree.width,
          height:tree.height,angle:tree.angle,trunk:tree.trunk,vision:tree.vision,snap:tree.snap,hidden:tree.hidden};
        sound('lift');gripStart(active,e,cell,true);return true;
      }
      if(!cell)return false;
      gripStart(active,e,cell,false);return true;
    }
    if(!grip||e.pointerId!==grip.pointer)return false;
    if(tipo==='move'){
      const c=api.celda(e);if(Math.hypot(e.clientX-grip.x,e.clientY-grip.y)>5)grip.moved=true;
      if(c)cursor=c;
      if(active.type==='area'&&grip.first&&grip.moved&&!anchor)anchor=grip.start;
      if(active.type!=='area'&&c)grip.world=worldAt(e,c);
      visualDirty=true;return true;
    }
    if(tipo==='up'){
      const current=grip,intent=active,end=api.celda(e);grip=null;
      if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      if(current.fromBoard&&!current.moved){
        chosen=intent.id;cursor=end;updatePending();say(hint());return true;
      }
      if(intent.type==='area'&&current.first&&!anchor&&end&&current.start&&(end.x!==current.start.x||end.y!==current.start.y))anchor=current.start;
      place(intent,end,e);return true;
    }
    return false;
  }
  function key(e){
    if(!active||!table||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape','Enter',' '].includes(e.key))return;
    if(e.key!=='Escape'&&e.target!==canvas)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.key==='Escape'){clear();say('Útil guardado.');return;}
    if(!cursor){const a=table.actors.find(v=>v.id===own())||table.actors[0];cursor={x:a?.x??0,y:a?.y??0};}
    if(e.key==='Enter'||e.key===' '){place(active,{...cursor},null);return;}
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    const x=view.portrait?-delta[1]:delta[0],y=view.portrait?-delta[0]:delta[1];
    cursor={x:Math.max(0,Math.min(map().cols-1,cursor.x+x)),y:Math.max(0,Math.min(map().rows-1,cursor.y+y))};say(cellName(cursor));visualDirty=true;
  }
  function bookDown(e){
    if(e.button!==0||!e.isPrimary)return;
    const btn=e.target.closest('button,summary');
    if(btn&&e.pointerType!=='mouse')shortTap={id:e.pointerId,btn,x:e.clientX,y:e.clientY};
    const intent=materialFor(e.target);if(!intent)return;
    bookGrip={intent,id:e.pointerId,x:e.clientX,y:e.clientY,moving:false};holdReady=e.pointerType!=='touch';
    clearTimeout(pressTimer);pressTimer=setTimeout(()=>{holdReady=true;},170);
  }
  function bookMove(e){
    const g=bookGrip;if(!g||e.pointerId!==g.id)return;
    if(!g.moving){
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(Math.hypot(dx,dy)<8||!holdReady && Math.abs(dx)<Math.abs(dy)*1.15)return;
      g.moving=true;active=g.intent;anchor=null;cursor=null;
      sound('lift');api.cerrar();say(hint());
    }
    const c=api.celda(e);cursor=c;
    if(active.type==='area'&&c&&!anchor)anchor=c;
    if(c)g.world=worldAt(e,c);visualDirty=true;
    if(e.cancelable)e.preventDefault();
  }
  function bookUp(e,cancel=false){
    const g=bookGrip,tap=shortTap;
    if(tap?.id===e.pointerId){
      shortTap=null;
      if(!cancel&&!g?.moving&&Math.hypot(tap.x-e.clientX,tap.y-e.clientY)<8&&tap.btn.isConnected){
        bookGrip=null;clearTimeout(pressTimer);api.toqueResuelto(e,tap.btn);tap.btn.click();suppressedNode=tap.btn;suppressUntil=performance.now()+440;return;
      }
    }
    if(!g||e.pointerId!==g.id)return;
    clearTimeout(pressTimer);bookGrip=null;
    if(!g.moving)return;
    suppressedNode=tap?.btn||null;suppressUntil=performance.now()+450;e.stopPropagation();
    if(cancel){clear();return;}
    const cell=api.celda(e);
    // Un sello arrastrado del índice toma este punto como primera esquina.
    if(g.intent.type==='area'){anchor=cell;cursor=cell;if(cell){say(hint());canvas.focus({preventScroll:true});}else clear();return;}
    place(g.intent,cell,e);
  }
  function montar(host){
    api=host;gm=api.esMaster();page=gm?'forge':'items';
    if(!root())return;
    root().addEventListener('click',e=>{
      if(e.detail!==0&&performance.now()<suppressUntil&&suppressedNode?.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}
    },true);
    const st=el('stencils');
    for(const [kind,title] of Object.entries(kinds)){
      const b=document.createElement('button');b.type='button';b.className='ut-stencil';b.dataset.utStencil=kind;
      const shape=document.createElement('i');shape.ariaHidden='true';b.append(shape,document.createTextNode(title));st.append(b);
    }
    root().addEventListener('click',e=>{
      const tab=e.target.closest('[data-ut-page]');if(tab){clear();book(tab.dataset.utPage);return;}
      const intent=materialFor(e.target);if(!intent)return;
      if(intent.type==='item'&&gm){chosen=intent.id;inventory();el('item-actions').scrollIntoView({block:'nearest'});}
      else arm(intent);
    });
    root().addEventListener('pointerdown',bookDown);
    window.addEventListener('pointermove',bookMove,{capture:true,passive:false});
    window.addEventListener('pointerup',e=>bookUp(e),true);
    window.addEventListener('pointercancel',e=>bookUp(e,true),true);
    window.addEventListener('blur',clear);document.addEventListener('keydown',key,true);
    for(const id of ['family','search'])el(id).addEventListener(id==='search'?'input':'change',()=>{pageIndex=0;catalog();});
    el('prev').onclick=()=>{pageIndex--;catalog();};el('next').onclick=()=>{pageIndex++;catalog();};
    el('cancel').onclick=()=>{clear();say('Útil guardado.');};
    el('pocket').onchange=e=>{pocket=e.target.value;chosen=null;inventory();};
    el('tree-model').onchange=()=>treeForm(null);
    el('tree-trunk').oninput=()=>{el('tree-ratio').textContent=el('tree-trunk').value+' %';};
    el('tree-new').onclick=()=>treeForm(null);
    el('tree-apply').onclick=()=>{
      const tree=map()?.props.find(p=>p.id===treeEdit);if(!tree)return;
      const spec=treeTool();delete spec.type;send('util.arbol',{...spec,x:tree.x,y:tree.y,dx:tree.dx,dy:tree.dy});
    };
    const form=el('surface').querySelector('form');
    form.addEventListener('input',()=>{surfaceDirty=true;});
    form.onsubmit=e=>{e.preventDefault();const spec=Object.fromEntries(new FormData(form));for(const k of ['ambient','strength','thickness'])spec[k]=Number(spec[k]);
      surfaceDirty=false;send('util.apariencia',spec);};
    book(page);
  }
  function actualizar(next){
    if(!api||!next)return;
    if(table&&table.scene.instance!==next.scene.instance){clear();chosen=null;surfaceDirty=false;pocket='';treeEdit=null;}
    table=next;
    if(active?.type==='item'&&!pieces().some(v=>v.id===active.id))clear();
    const branchList=tools().branches||[],seen=new Set(branchList.map(p=>p.key));
    for(const key of branches.keys())if(!seen.has(key))branches.delete(key);
    for(const tile of branchList)if(!branches.has(tile.key)){
      branches.set(tile.key,null);const image=new Image();
      image.onload=()=>{if(branches.has(tile.key)){branches.set(tile.key,image);repaintTrees();}};image.src=tile.image;
    }
    const mark=JSON.stringify([tools().areas,tools().surface,tools().under,branchList.map(p=>[p.key,p.x,p.y,p.under])]);
    if(mark!==floorKey){floorKey=mark;floorVersion++;if(view.tile)paintFloor();visualDirty=true;}
    for(const item of pieces())if(!item.bearer)artImage(item.card);
    syncBodies();
    const fingerprint=JSON.stringify([map()?.instance,map()?.published,table.seat,tools().catalog?.length,pieces(),tools().areas,tools().surface,map()?.props,table.actors?.map(a=>[a.id,a.name])]);
    if(modelKey!==fingerprint){modelKey=fingerprint;book(page);}
  }
  function artImage(card){
    if(!card?.art)return null;
    if(!illustrations.has(card.art)){
      illustrations.set(card.art,null);
      const im=new Image();im.onload=()=>{illustrations.set(card.art,im);snapshots.delete(card.key);visualDirty=true;};im.src='/utiles/forja/'+card.art;
    }
    return illustrations.get(card.art);
  }
  function texture(card){
    if(snapshots.has(card.key))return snapshots.get(card.key);
    const t=document.createElement('canvas');t.width=176;t.height=203;
    const g=t.getContext('2d');g.drawImage(woodenStock(),0,0,t.width,t.height);
    g.fillStyle='#3e3329';g.fillRect(7,7,162,151);
    const art=artImage(card);
    if(art){const ratio=Math.min(160/art.width,149/art.height),w=art.width*ratio,h=art.height*ratio;g.drawImage(art,88-w/2,82.5-h/2,w,h);}
    else{g.textAlign='center';g.fillStyle='#c2a478';g.font='58px Georgia';g.fillText(card.name[0],88,103);}
    g.strokeStyle='#ae9260';g.lineWidth=2;g.strokeRect(6,6,164,153);g.strokeRect(2,2,172,198);
    g.textAlign='center';g.fillStyle='#f2deb3';g.font='600 15px Cinzel,Georgia,serif';
    const words=card.name.split(' ');let lines=[''];
    for(const w of words){const i=lines.length-1,candidate=(lines[i]+' '+w).trim();
      if(lines[i]&&g.measureText(candidate).width>153&&lines.length<2)lines.push(w);else lines[i]=candidate;}
    lines.forEach((line,i)=>g.fillText(line,88,lines.length===1?185:176+i*17,153));
    snapshots.set(card.key,t);return t;
  }
  function positions(){
    const taken=new Map(),result=[];
    for(const item of pieces())if(!item.bearer){
      const idx=taken.get(item.x+','+item.y)||0;taken.set(item.x+','+item.y,idx+1);
      const f=idx?Math.min(.24,.13*Math.ceil(idx/2))*(idx%2?1:-1):0;
      const x=item.x+Math.max(-.43,Math.min(.43,(item.dx||0)+f)),y=item.y+(item.dy||0);
      result.push({item,x,y,z:.043,angle:((parseInt(item.id.slice(-2),16)%17)-8)*.009});
    }
    return result;
  }
  function syncBodies(){
    const all=positions(),ids=new Set(all.map(p=>p.item.id));
    for(const [id,b] of bodies)if(!ids.has(id)){removeBody(b);bodies.delete(id);}
    for(const p of all){
      let b=bodies.get(p.item.id);
      if(!b){b=new C.Body({mass:0,type:C.Body.KINEMATIC,material:woodMaterial,shape:new C.Box(vec(.275,.323,.04)),collisionFilterGroup:4});
        b.addEventListener('collide',ev=>{const speed=Math.abs(ev.contact?.getImpactVelocityAlongNormal?.()||0);if(speed>1.5)woodSound('contact',Math.min(.8,speed*.085));});
        b.position.set(p.x,p.y,p.z);bodies.set(p.item.id,b);}
      if(b.world!==dieWorld()){removeBody(b);dieWorld().addBody(b);}
      b.tableGoal=p;
    }
  }
  function paso(dt){
    const carried=active?.type==='item'?active.id:null,drag=grip?.world||bookGrip?.world;
    for(const [id,b] of bodies){
      const base=b.tableGoal;if(!base)continue;
      const held=drag&&id===carried;
      const x=held ? drag.x+drag.dx : base.x, y=held ? drag.y+drag.dy : base.y, z=held ? .31 : base.z;
      const dp=b.position,d=Math.hypot(x-dp.x,y-dp.y,z-dp.z);
      if(d>.001){const t=Math.min(1,dt*(held?24:20));dp.set(dp.x+(x-dp.x)*t,dp.y+(y-dp.y)*t,dp.z+(z-dp.z)*t);b.aabbNeedsUpdate=true;visualDirty=true;}
      const angle=base.angle+(view.portrait?-Math.PI/2:0);
      if(b.utAngle!==angle){b.utAngle=angle;b.quaternion.setFromEuler(0,0,angle);b.aabbNeedsUpdate=true;}
    }
  }
  function hit(e){
    const m=point(e);
    let best=null,min=Infinity;
    for(const p of positions()){const s=pos(p.x,p.y,p.z),r=Math.max(11,view.tile*.30),h=Math.max(12,view.tile*.36*view.q);
      const d=Math.max(Math.abs(m.x-s.x)/r,Math.abs(m.y-s.y)/h);if(d<=1&&d<=min){best=p.item;min=d;}}
    return best;
  }
  function hitTree(e,cell){
    if(!cell||page!=='areas')return null;
    const w=hitGround(e);
    for(const tree of map()?.props||[]){
      if(!tree.arbol)continue;
      const foot=tronco(tree);
      if(Math.hypot(w.x-foot.x,w.y-foot.y)<=Math.max(.22,foot.w*.48))return tree;
    }
    return null;
  }
  function drawCard(g,card,x,y,z,angle,secret){
    const p=pos(x,y,z),floor=pos(x,y,0),w=view.tile*.55,h=view.tile*.65*view.q;
    g.save();g.translate(floor.x+view.tile*.025,floor.y+view.tile*.035);g.rotate(angle);g.fillStyle=z>.12?'#11140e55':'#17171086';g.fillRect(-w*.51,-h*.46,w*1.03,h*1.03);g.restore();
    g.save();g.translate(p.x,p.y);g.rotate(angle);g.fillStyle='#43311e';g.fillRect(-w/2,-h/2,w,h+view.tile*.035);
    g.drawImage(texture(card),-w/2,-h/2,w,h);
    if(secret){g.setLineDash([w*.09,w*.05]);g.lineWidth=Math.max(1,w*.027);g.strokeStyle='#c3c7b8';g.strokeRect(-w*.48,-h*.47,w*.96,h*.94);}
    g.restore();
  }
  function agregarActores(arr){
    if(!api||!table)return;
    for(const [id,b] of bodies){
      const p=b.position,ref=b.tableGoal;if(!ref)continue;
      arr.push({depth:pos(p.x,p.y).y+p.z*view.tile*view.lift,topZ:p.z+.04,draw:()=>drawCard(ctx,ref.item.card,p.x,p.y,p.z,ref.angle,ref.item.hidden)});
    }
  }
  function footprint(kind,start,end){
    const out=[],x1=Math.min(start.x,end.x),x2=Math.max(start.x,end.x),y1=Math.min(start.y,end.y),y2=Math.max(start.y,end.y);
    for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
      if(kind==='circle'&&((2*x-x1-x2)/(x2-x1+1))**2+((2*y-y1-y2)/(y2-y1+1))**2>1)continue;out.push([x,y]);}
    return out;
  }
  function stencil(g,area,s){
    if(area.kind==='caltrops'&&marcasMesa.caltropStencil(g,area))return;
    if(acabadoZonas.floor(g,area))return;
    const color=paints[area.kind]||inks[area.pigment],keys=new Set(area.cells.map(c=>c[0]+','+c[1]));
    g.save();g.lineCap='square';g.lineWidth=Math.max(1.1/s,.021);g.strokeStyle=color;g.fillStyle=color;
    for(const [x,y] of area.cells){
      g.globalAlpha=area.kind==='tar'?.48:.19;g.fillRect(x,y,1,1);
      g.globalAlpha=area.hidden?.45:.78;g.beginPath();
      for(const [dx,dy,ax,ay,bx,by] of [[0,-1,0,0,1,0],[0,1,0,1,1,1],[-1,0,0,0,0,1],[1,0,1,0,1,1]])if(!keys.has((x+dx)+','+(y+dy))){g.moveTo(x+ax,y+ay);g.lineTo(x+bx,y+by);}
      if(area.hidden)g.setLineDash([.1,.06]);g.stroke();g.setLineDash([]);
      if(area.kind==='tar'){
        g.globalAlpha=area.kind==='smoke'?.25:.57;
        const t=((x*53+y*17)%11)/100;for(const [ox,oy,r] of [[.27,.36,.18],[.51,.49,.26],[.72,.57,.14]]){
          g.beginPath();g.ellipse(x+ox+t,y+oy-t,r,r*.72,-.3,0,Math.PI*2);g.fill();}
      }
    }
    g.restore();
  }
  function suelo(g,s){
    const scene=map();if(!scene)return;
    const state=tools(),f=state.surface;
    g.save();if(view.portrait)g.transform(0,-1,-1,0,view.cols*s,view.rows*s);g.scale(s,s);
    if(f?.ambient){g.fillStyle='rgba(15,17,23,'+(f.ambient/100)+')';g.fillRect(0,0,scene.cols,scene.rows);}
    if(f?.strength){
      g.save();g.globalAlpha=f.strength/100;g.strokeStyle=inks[f.pigment];g.lineWidth=f.thickness/s;
      if(f.stroke!=='solid')g.setLineDash(f.stroke==='dash'?[.14,.08]:[.035,.07]);g.beginPath();
      for(let i=0;i<=scene.cols;i++){g.moveTo(i,0);g.lineTo(i,scene.rows);}
      for(let i=0;i<=scene.rows;i++){g.moveTo(0,i);g.lineTo(scene.cols,i);}g.stroke();g.restore();
    }
    for(const a of state.areas||[])if(a.kind!=='hazard'&&!marcasMesa.moving(a.id))stencil(g,a,s);
    for(const tile of state.branches||[]){
      const im=branches.get(tile.key);if(im){g.globalAlpha=tile.under ? .38 : 1;g.drawImage(im,tile.x,tile.y,1,1);}
    }
    g.restore();
  }
  function dibujar(){
    if(!active||!cursor)return;
    if(active.type==='tree'){
      const p=pos(cursor.x,cursor.y,.08),model=tools().trees?.find(t=>t.key===active.model);if(!model)return;
      const image=treeImage(model.art);if(!image)return;
      const w=Math.min(active.width,active.height/model.ratio)*view.tile,h=w*model.ratio;
      ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,view.q);ctx.rotate(view.portrait?-Math.PI/2-active.angle*Math.PI/180:active.angle*Math.PI/180);
      ctx.globalAlpha=.7;ctx.drawImage(image,-w/2,-h/2,w,h);ctx.globalAlpha=1;ctx.beginPath();ctx.arc(0,0,Math.max(2,view.tile*.05),0,2*Math.PI);ctx.fillStyle='#e6c78b';ctx.fill();ctx.restore();
    }else if(active.type==='area'){
      const cells=footprint(active.kind,anchor||cursor,cursor);ctx.save();
      for(const [x,y] of cells){const p=pos(x,y);ctx.fillStyle='#dbbd6b38';ctx.fillRect(p.x-view.tile*.5,p.y-view.tile*view.q*.5,view.tile,view.tile*view.q);}
      const start=pos((anchor||cursor).x,(anchor||cursor).y);ctx.fillStyle='#e2bd6c';ctx.beginPath();ctx.arc(start.x,start.y,Math.max(3,view.tile*.055),0,2*Math.PI);ctx.fill();ctx.restore();
    }else if(active.type==='source'||!grip&&!bookGrip?.moving){
      const card=active.type==='source'?tools().catalog?.find(c=>c.key===active.key):pieces().find(i=>i.id===active.id)?.card;
      if(card)drawCard(ctx,card,cursor.x,cursor.y,.28,-.055,false);
    }
  }
  function resumen(){return {herramienta:active?.type||null,esquina:anchor,piezas:pieces().length,plantillas:(tools().areas||[]).length,
    catalogo:tools().catalog?.length??0,apoyos:bodies.size};}
  function treeTool(){
    const fields={type:'tree',model:el('tree-model').value,name:el('tree-name').value,
      width:Number(el('tree-w').value),height:Number(el('tree-h').value),angle:Number(el('tree-angle').value),
      trunk:Number(el('tree-trunk').value)/100,hidden:el('tree-hidden').checked,vision:el('tree-vision').value,snap:el('tree-snap').checked};
    if(treeEdit)fields.id=treeEdit;
    return fields;
  }
  function treeForm(tree){
    treeEdit=tree?.id||null;
    const list=tools().trees||[],select=el('tree-model');
    if(tree)select.value=tree.arbol;
    const record=list.find(t=>t.key===select.value);if(!record)return;
    el('tree-name').value=tree?.name||record.name;el('tree-image').src='/utiles/forja/'+record.art;
    el('tree-w').value=tree?.width??2;el('tree-h').value=tree?.height??2;el('tree-angle').value=tree?.angle??0;
    el('tree-trunk').value=Math.round(100*(tree?.trunk??.35));el('tree-ratio').textContent=el('tree-trunk').value+' %';
    el('tree-hidden').checked=tree?.hidden??false;el('tree-snap').checked=tree?.snap??true;el('tree-vision').value=tree?.vision??'canopy';
    el('tree-grip').lastElementChild.textContent=tree?'Replantar':'Plantar';
    el('tree-grip').setAttribute('aria-label',(tree?'Replantar ':'Plantar ')+record.name);
    el('tree-edit').hidden=!tree;
  }
  function treeShelf(){
    if(!gm)return;
    const list=tools().trees||[],select=el('tree-model');
    if(list.length!==select.length){select.replaceChildren(...list.map(t=>new Option(t.name,t.key)));treeForm(null);}
    const box=el('tree-list');box.replaceChildren();
    const trees=map()?.props.filter(p=>p.arbol)||[];
    if(treeEdit&&!trees.some(p=>p.id===treeEdit))treeForm(null);
    for(const p of trees){
      const row=document.createElement('div'),actions=document.createElement('div');row.className='ut-row';actions.className='ut-row-actions';
      row.append(document.createTextNode(p.name+' · '+cellName(p)+(p.hidden?' · en secreto':'')));
      actions.append(button('Tallar',()=>{treeForm(p);const carving=el('woods').querySelector('.ut-carving');carving.open=true;carving.querySelector('summary').focus({preventScroll:true});carving.scrollIntoView({block:'nearest'});}),
        button(p.hidden?'Revelar':'Ocultar',()=>send('util.arbol',{...p,model:p.arbol,hidden:!p.hidden})),
        button('Levantar',()=>send('util.arbolRetirar',{id:p.id})));
      row.append(actions);box.append(row);
    }
  }
  function treeImage(art){
    if(!treeImages.has(art)){
      treeImages.set(art,null);const im=new Image();
      im.onload=()=>{treeImages.set(art,im);repaintTrees();};
      im.onerror=()=>treeImages.set(art,false);im.src='/utiles/forja/'+art;
    }
    return treeImages.get(art);
  }
  function repaintTrees(){
    if(paintScheduled)return;
    paintScheduled=true;requestAnimationFrame(()=>{paintScheduled=false;floorVersion++;if(view.tile)paintFloor();visualDirty=true;});
  }
  function arbol(g,p){
    const im=treeImage(p.art);if(!im)return im===null;
    const width=Math.min(p.width,p.height/p.ratio),height=width*p.ratio;
    const scene=map()||{cols:columns,rows};g.save();g.beginPath();g.rect(-p.x-.5,-p.y-.5,scene.cols,scene.rows);g.clip();
    g.translate(p.dx,p.dy);g.rotate(p.angle*Math.PI/180);
    if(tools().under?.includes(p.id))g.globalAlpha=.38;
    g.drawImage(im,-width/2,-height/2,width,height);
    if(p.hidden&&gm){g.setLineDash([.09,.07]);g.strokeStyle='#bbae87';g.lineWidth=.024;g.strokeRect(-width/2,-height/2,width,height);}
    g.restore();return true;
  }
  function tronco(p){
    const width=Math.min(p.width,p.height/p.ratio),diameter=Math.min(width,width*p.ratio)*p.trunk;
    return {x:p.x+p.dx,y:p.y+p.dy,w:diameter,h:diameter,angle:0};
  }
  return {montar,actualizar,entrada,paso,suelo,arbol,tronco,agregarActores,dibujar,resumen,salida:clear,refreshFloor:repaintTrees,stencil,get version(){return floorVersion;}};
})();
