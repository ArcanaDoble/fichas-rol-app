// El pergamino, las puertas y la niebla se componen en la misma tabla fija que las losas.
const cartografiaDirigida=(()=>{
  let scene=null,stamp='',version=0,master=false,background=null,loading=null,retry=null;
  let editor=null,selected=null,grip=null,submit=null;
  const emblems={};
  const nomaArt=new Map();
  function repaint(){
    version++;
    if(view.tile){paintFloor();visualDirty=true;}
  }
  function cargar(ref,leer){
    const controller=new AbortController();
    loading=controller;
    leer(ref,controller.signal).then(img=>{
      if(!controller.signal.aborted){background=img;if(master)vineta(img);repaint();}
    }).catch(()=>{
      if(!controller.signal.aborted)retry=setTimeout(()=>cargar(ref,leer),2500);
    });
  }
  function vineta(img){
    const canvas=$('regla-vineta'),g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    g.clearRect(0,0,w,h);
    if(!img)return;
    const scale=Math.max(w/img.width,h/img.height);
    g.imageSmoothingQuality='high';
    g.drawImage(img,(w-img.width*scale)*.5,(h-img.height*scale)*.42,img.width*scale,img.height*scale);
  }
  function actualizar(next,esMaster,leer){
    const s=next.scene,{background:art,...terrain}=s,old=scene?.background;
    const key=JSON.stringify([terrain,esMaster,next.utiles?.areas,next.utiles?.surface,next.magia?.nieblas]);
    if(key===stamp&&art===old)return;
    const sameTable=scene?.instance===s.instance;
    if(!sameTable){cancelPiece();selected=null;}
    scene=s;stamp=key;master=esMaster;terrenoMesa.actualizar(s,esMaster);
    if(editor){editor.button.hidden=!s.nomaPieces?.length;if(!s.nomaPieces?.some(p=>p.id===selected))editor.panel.hidden=true;}
    if(s.background!==old){
      loading?.abort();clearTimeout(retry);
      if(!esMaster||!sameTable||!s.background)background=null;
      if(esMaster&&!background)vineta(null);
      if(s.background)cargar(s.background,leer);
    }
    for(const [id,src] of Object.entries(assets.sceneArt||{}))if(!(id in emblems)){
      emblems[id]=null;readImage(src).then(img=>{emblems[id]=img;repaint();}).catch(()=>{});
    }
    const refs=new Set((esMaster?s.nomaPieces||[]:[]).map(p=>p.art).filter(Boolean));
    for(const [ref,entry] of nomaArt)if(!refs.has(ref)){entry.controller.abort();nomaArt.delete(ref);}
    for(const ref of refs)if(!nomaArt.has(ref)){
      const entry={controller:new AbortController(),img:null};
      nomaArt.set(ref,entry);
      leer(ref,entry.controller.signal).then(img=>{
        if(!entry.controller.signal.aborted){entry.img=img;repaint();}
      }).catch(()=>{});
    }
    repaint();
  }
  function coordinates(g,s){
    g.save();if(view.portrait)g.transform(0,-1,-1,0,view.cols*s,view.rows*s);
    g.scale(s,s);
  }
  function lamina(g){
    const {tile:s,cols,rows:screenRows}=view,w=cols*s,h=screenRows*s;
    g.save();g.translate(view.left,view.top);g.scale(1,view.q);
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    coordinates(g,s);g.beginPath();g.rect(0,0,columns,rows);g.clip();
    let width=columns,height=rows;
    if(scene.backgroundNative&&['contain','cover'].includes(scene.backgroundFit)){
      const scales=[columns/background.width,rows/background.height];
      const k=scene.backgroundFit==='cover'?Math.max(...scales):Math.min(...scales);
      width=background.width*k;height=background.height*k;
    }
    g.drawImage(background,(columns-width)/2,(rows-height)/2,width,height);g.restore();
    const groove=s*.009;
    for(let c=1;c<cols;c++)line(g,c*s,0,c*s,h,'#211d1880',groove);
    for(let r=1;r<screenRows;r++)line(g,0,r*s,w,r*s,'#211d1880',groove);
    for(let r=1;r<screenRows;r++)for(let c=1;c<cols;c++){
      const x=c*s,y=r*s,arm=.055*s,ink='#ecdfb68a';
      line(g,x-arm,y,x+arm,y,ink,groove);line(g,x,y-arm,x,y+arm,ink,groove);
    }
    relieve(g,s);g.restore();
  }
  function miniature(g,p){
    g.save();g.translate(p.x+.5,p.y+.5);
    if(p.kind==='tree' && p.arbol && utilesCanvas.arbol?.(g,p)){g.restore();return;}
    if(p.kind==='tree'||p.kind==='hazard'){
      const img=emblems[p.kind==='tree'?'arbol':'abrojos'],w=p.kind==='tree'?.95:.7;
      if(img){g.shadowColor='#151410a0';g.shadowOffsetY=2;g.shadowBlur=3;g.drawImage(img,-w/2,-w/2,w,w);}
    }else if(p.kind==='light'){
      const halo=g.createRadialGradient(0,-.04,.04,0,0,.72);
      halo.addColorStop(0,'#ffc56891');halo.addColorStop(1,'#c99c4800');g.fillStyle=halo;g.fillRect(-.72,-.72,1.44,1.44);
      g.rotate(-.08);chamfer(g,-.255,-.235,.51,.52,.047);g.fillStyle='#39291d';g.fill();
      chamfer(g,-.253,-.26,.506,.5,.044);g.fillStyle='#a38859';g.fill();
      if(emblems.antorcha){g.save();chamfer(g,-.234,-.24,.468,.462,.038);g.clip();g.drawImage(emblems.antorcha,-.235,-.241,.47,.465);g.restore();}
    }else if(p.kind==='chest'){
      g.rotate(-.08);g.fillStyle='#211c16';g.fillRect(-.295,-.19,.59,.43);
      const lid=g.createLinearGradient(0,-.2,0,.18);lid.addColorStop(0,'#ba9060');lid.addColorStop(.27,'#89623e');lid.addColorStop(1,'#433021');g.fillStyle=lid;
      g.fillRect(-.28,-.21,.56,.36);g.fillStyle='#a98d60';for(const x of [-.21,.16])g.fillRect(x,-.21,.045,.36);
      g.fillStyle='#3e3427';g.fillRect(-.28,.015,.56,.022);g.fillStyle='#d8b978';g.fillRect(-.045,-.03,.09,.09);
    }
    g.restore();
  }
  function boundary(g,e){
    g.save();g.translate(e.x,e.y);if(e.axis==='v')g.rotate(Math.PI/2);
    const door=e.kind==='door';if(door&&e.open)g.rotate(-.93);
    const start=door?.06:0,end=door?.94:1;
    g.lineCap='butt';line(g,start,.025,end,.025,'#171914b8',.115);
    line(g,start,0,end,0,door?'#58361f':'#53554b',.086);
    line(g,start,-.026,end,-.026,door?'#bd9c62':'#a19d86',.018);
    const n=door?3:5;for(let i=0;i<n;i++){const x=start+(i+.5)*(end-start)/n;line(g,x,-.033,x,.032,door?'#4b3524':'#373c35',.014);}
    if(door){floorDisc(g,start,0,.048,'#b69960');floorDisc(g,end-.08,0,.028,'#e3c385');}
    g.restore();
  }
  function nomaLayer(g,p){
    const {w,h}=p;
    g.save();g.translate(p.x+w/2,p.y+h/2);g.rotate(p.rotation*Math.PI/180);
    if(p.kind==='zone'){
      g.beginPath();
      if(p.circle)g.ellipse(0,0,w/2,h/2,0,0,Math.PI*2);else g.rect(-w/2,-h/2,w,h);
      g.globalAlpha=p.opacity;g.fillStyle=p.color;g.fill();
      g.globalAlpha=Math.min(1,p.opacity+.22);g.strokeStyle=p.color;g.lineWidth=.022;g.stroke();
      if(p.name){
        g.clip();g.globalAlpha=.9;g.fillStyle='#ffede0';g.textAlign='center';g.textBaseline='middle';
        g.font='600 '+Math.min(.18,h*.28)+'px sans-serif';g.fillText(p.name,0,0,w*.94);
      }
    }else{
      const img=nomaArt.get(p.art)?.img;
      if(img){
        g.save();
        if(p.circle){
          g.beginPath();g.ellipse(0,.045,w*.52,h*.52,0,0,Math.PI*2);
          g.fillStyle='#382820';g.fill();g.strokeStyle='#c1a17c';g.lineWidth=.025;g.stroke();
          g.beginPath();g.ellipse(0,0,w*.48,h*.48,0,0,Math.PI*2);g.clip();
        }
        const scale=(p.contain?Math.min:Math.max)(w/img.width,h/img.height);
        g.drawImage(img,-img.width*scale/2,-img.height*scale/2,img.width*scale,img.height*scale);
        g.restore();
      }
      if(p.life!==null&&p.life!==undefined){
        const bw=Math.min(3,w*.83),by=h/2+.025;
        g.fillStyle='#27212b';g.fillRect(-bw/2,by,bw,.048);
        g.fillStyle='#e99bad';g.fillRect(-bw/2,by,bw*p.life,.048);
      }
    }
    g.restore();
  }
  function relieve(g,s){
    if(!scene)return;utilesCanvas.suelo?.(g,s);coordinates(g,s);terrenoMesa.pintar(g);
    if(master&&scene.nomaPieces?.length){
      g.save();g.beginPath();g.rect(0,0,columns,rows);g.clip();
      for(const kind of ['zone','obstacle','token'])for(const p of scene.nomaPieces)if(p.kind===kind)nomaLayer(g,p);
      g.restore();
    }
    for(const p of scene.props)miniature(g,p);
    for(const e of scene.edges)boundary(g,e);
    if(scene.fog.length){
      const fog=new Set(scene.fog.map(([x,y])=>x+','+y));
      for(const [x,y] of scene.fog){
        g.fillStyle=master?'#191b23aa':'#20232a';g.fillRect(x,y,1.004,1.004);
        if(master){g.save();g.beginPath();g.rect(x,y,1,1);g.clip();for(let k=-3;k<=5;k++)line(g,x+k*.28,y,x+k*.28+1,y+1,'#b3ada422',.012);g.restore();}
        for(const [dx,dy,x1,y1,x2,y2] of [[0,-1,0,0,1,0],[0,1,0,1,1,1],[-1,0,0,0,0,1],[1,0,1,0,1,1]]){
          if(!fog.has((x+dx)+','+(y+dy)))line(g,x+x1,y+y1,x+x2,y+y2,'#aaa08c88',.028);
        }
      }
    }
    g.restore();
  }

  function editorPiece(){
    return scene?.nomaPieces?.find(p=>p.id===selected);
  }
  function showPiece(p,focus=false){
    if(!editor||!p)return;
    selected=p.id;
    editor.panel.hidden=false;
    editor.list.replaceChildren(...scene.nomaPieces.map(item=>{
      const option=document.createElement('option');
      option.value=item.id;option.textContent=item.name||'Pieza sin nombre';return option;
    }));
    editor.list.value=p.id;
    for(const [key,input] of Object.entries(editor.fields))input.value=p[key];
    editor.role.textContent=p.kind==='zone'?'Zona':p.kind==='obstacle'?'Pieza de escenario':'Ficha';
    if(focus)editor.list.focus();
    visualDirty=true;
  }
  function mountEditor(command){
    submit=command;
    const button=document.createElement('button');button.type='button';button.id='noma-piezas-abrir';
    button.textContent='Piezas';button.hidden=true;
    const panel=document.createElement('form');panel.id='noma-piezas-editor';panel.hidden=true;
    panel.setAttribute('aria-label','Editar pieza del mapa');
    const heading=document.createElement('div');heading.className='pieza-header';
    const list=document.createElement('select');list.setAttribute('aria-label','Pieza');
    const close=document.createElement('button');close.type='button';close.textContent='Cerrar';
    close.addEventListener('click',()=>{selected=null;panel.hidden=true;button.focus();visualDirty=true;});
    heading.append(list,close);
    const role=document.createElement('p');role.className='pieza-role';
    const body=document.createElement('div');body.className='pieza-fields';
    const fields={};
    for(const [key,label] of [['name','Nombre'],['x','Columna (desde 0)'],['y','Fila (desde 0)'],
        ['w','Ancho'],['h','Alto'],['rotation','Giro (grados)']]){
      const group=document.createElement('label'),input=document.createElement('input');
      input.type=key==='name'?'text':'number';if(key==='name')input.maxLength=70;else{input.step='any';input.required=true;}
      group.append(label,input);body.append(group);fields[key]=input;
    }
    const save=document.createElement('button');save.type='submit';save.textContent='Guardar pieza';
    panel.append(heading,role,body,save);document.body.append(button,panel);
    editor={button,panel,list,fields,role};
    button.addEventListener('click',()=>showPiece(editorPiece()||scene?.nomaPieces?.[0],true));
    list.addEventListener('change',()=>showPiece(scene?.nomaPieces?.find(p=>p.id===list.value)));
    panel.addEventListener('submit',async e=>{
      e.preventDefault();const p=editorPiece();if(!p)return;
      const fieldsToSave=Object.fromEntries(Object.entries(fields).map(([k,input])=>[k,k==='name'?input.value:input.valueAsNumber]));
      save.disabled=true;
      try{if(await submit('noma-piece',{piece:p.id,...fieldsToSave})&&selected===p.id)showPiece(editorPiece());}
      finally{save.disabled=false;}
    });
  }
  function hitPiece(w){
    if(!master||!scene)return null;
    const all=scene.nomaPieces||[];
    return [...all.filter(p=>p.kind!=='zone').reverse(),...all.filter(p=>p.kind==='zone').reverse()].find(p=>{
      const dx=w.x+.5-p.x-p.w/2,dy=w.y+.5-p.y-p.h/2,t=p.rotation*Math.PI/180;
      const x=(dx*Math.cos(t)+dy*Math.sin(t))/(p.w/2),y=(dy*Math.cos(t)-dx*Math.sin(t))/(p.h/2);
      return p.circle?x*x+y*y<=1:Math.abs(x)<=1&&Math.abs(y)<=1;
    });
  }
  function beginPiece(p,e){
    showPiece(p);
    const w=hitGround(e);grip={p,id:e.pointerId,x0:e.clientX,y0:e.clientY,dx:p.x-w.x,dy:p.y-w.y,next:null};
    canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';visualDirty=true;
  }
  function dragPiece(e){
    if(grip?.id!==e.pointerId)return false;
    if(!grip.next&&Math.hypot(e.clientX-grip.x0,e.clientY-grip.y0)<5)return true;
    const w=hitGround(e),p=grip.p;
    const x=clamp(Math.round(w.x+grip.dx),0,Math.max(0,columns-p.w));
    const y=clamp(Math.round(w.y+grip.dy),0,Math.max(0,rows-p.h));
    grip.next={...p,x,y};visualDirty=true;return true;
  }
  function cancelPiece(){
    if(!grip)return;const {id}=grip;grip=null;
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    canvas.style.cursor='grab';visualDirty=true;
  }
  function dropPiece(e){
    if(grip?.id!==e.pointerId)return false;
    const {p,next}=grip;cancelPiece();
    if(next&&(p.x!==next.x||p.y!==next.y))submit('noma-piece',{piece:p.id,x:next.x,y:next.y}).then(ok=>{
      if(ok&&selected===p.id)showPiece(editorPiece());
    });
    return true;
  }
  function outlinePiece(){
    if(!master)return;
    const p=grip?.next||editorPiece();if(!p)return;
    ctx.save();ctx.translate(view.left,view.top);ctx.scale(1,view.q);coordinates(ctx,view.tile);
    ctx.translate(p.x+p.w/2,p.y+p.h/2);ctx.rotate(p.rotation*Math.PI/180);
    ctx.beginPath();
    if(p.circle)ctx.ellipse(0,0,p.w/2,p.h/2,0,0,Math.PI*2);else ctx.rect(-p.w/2,-p.h/2,p.w,p.h);
    if(grip?.next){
      ctx.fillStyle='#dbc58742';ctx.fill();
    }
    ctx.lineWidth=.024;ctx.strokeStyle='#edcd83';ctx.setLineDash([.09,.06]);ctx.stroke();ctx.restore();ctx.restore();
  }
  return {actualizar,lamina,relieve,coordinates,clearSelection(){if(editor){selected=null;editor.panel.hidden=true;visualDirty=true;}},mountEditor,hitPiece,beginPiece,dragPiece,dropPiece,cancelPiece,outlinePiece,get ilustrado(){return !!background;},get version(){return version;}};
})();
