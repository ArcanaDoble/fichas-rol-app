// Plantillas de playtest sobre las losas existentes; no cambian la superficie de la mesa.
const marcasMesa=(()=>{
  const names={rect:'Zona',water:'Agua',wall:'Muro',hazard:'Peligro',stairs:'Escalera',caltrops:'Abrojos',smoke:'Humo',mist:'Niebla'};
  let zones=[],selected=null,sceneId=null,ui=null,command=null,drag=null,ghost=null,gone=null,busy=false,armedHere=false;
  let fogAreas=[],fogRenderer=undefined,fogTime=-Infinity,emptyMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let caltrops=null,waterAreas=[],hazards=[],waterRenderer=undefined,waterTime=-Infinity;
  const masks=new WeakMap();
  const id=(x,y)=>x+','+y;
  const get=()=>zones.find(z=>z.id===selected);
  function actualizar(next){
    const instance=next.scene.instance;
    if(sceneId!==instance){cancel();sceneId=instance;selected=null;gone=null;}
    zones=next.utiles?.areas||[];
    fogAreas=zones.filter(z=>z.kind==='smoke'||z.kind==='mist');
    waterAreas=zones.filter(z=>z.kind==='water');hazards=zones.filter(z=>z.kind==='hazard');
    if(ui&&(!get()||ui.id!==selected))fill();
  }
  function fill(){
    if(!ui)return;const z=get();ui.id=z?.id||null;
    ui.undo.hidden=!gone;ui.details.hidden=!z;
    ui.summary.textContent=z?(z.name||names[z.kind]||'Zona')+' · '+z.cells.length+' casillas':'Sin zona seleccionada';
    if(z){ui.name.value=z.name||'';if(names[z.kind])ui.kind.value=z.kind;ui.facing.value=z.facing||'n';}
    else ui.name.value='';
    ui.facing.hidden=ui.kind.value!=='stairs';
    for(const node of ui.edit)node.disabled=!z;

  }
  function clear(){
    if(selected===null)return;
    selected=null;fill();visualDirty=true;
  }
  const active=()=>Boolean(ui&&!ui.panel.hidden);
  function claims(w){
    return active()&&w.x>=-.5&&w.y>=-.5&&w.x<columns-.5&&w.y<rows-.5;
  }
  function at(w){
    const x=Math.floor(w.x+.5),y=Math.floor(w.y+.5);
    return [...zones].reverse().find(a=>a.id&&a.cells.some(c=>c[0]===x&&c[1]===y));
  }
  function clipped(z,dx,dy){
    const xs=z.cells.map(c=>c[0]),ys=z.cells.map(c=>c[1]);
    return [clamp(dx,-Math.min(...xs),columns-1-Math.max(...xs)),clamp(dy,-Math.min(...ys),rows-1-Math.max(...ys))];
  }
  function begin(e,w){
    if(!claims(w)||e.button!==0||!e.isPrimary)return false;
    canvas.focus({preventScroll:true});
    if(busy)return true;
    const z=at(w);
    if(!z){clear();return true;}
    if(selected!==z.id){selected=z.id;fill();visualDirty=true;}
    drag={id:e.pointerId,z,w,x:e.clientX,y:e.clientY,dx:0,dy:0};
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor='grab';
    return true;
  }
  function move(e,w){
    if(!drag||drag.id!==e.pointerId){
      if(!claims(w)||!e.isPrimary)return false;
      canvas.style.cursor=at(w)?'grab':'default';canvas.title='';return true;
    }
    if(!ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return true;
    const [dx,dy]=clipped(drag.z,Math.round(w.x-drag.w.x),Math.round(w.y-drag.w.y));
    if(dx===drag.dx&&dy===drag.dy)return true;
    drag.dx=dx;drag.dy=dy;
    if(!ghost)utilesCanvas.refreshFloor();
    ghost={...drag.z,cells:drag.z.cells.map(([x,y])=>[x+dx,y+dy])};
    canvas.style.cursor='grabbing';visualDirty=true;return true;
  }
  function endDrag(){
    const d=drag;drag=null;
    if(d&&canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
  }
  function clearGhost(){
    if(!ghost)return;
    ghost=null;utilesCanvas.refreshFloor();visualDirty=true;
  }
  function cancel(e){
    if(e&&e.pointerId!==drag?.id)return;
    endDrag();if(!busy)clearGhost();
  }
  function up(e){
    if(!drag||drag.id!==e.pointerId)return false;
    move(e,hitGround(e));
    const {dx,dy,z}=drag;endDrag();
    if(dx||dy){
      busy=true;command('util.area',{id:z.id,shift:[dx,dy]}).finally(()=>{
        busy=false;clearGhost();if(active())canvas.style.cursor='grab';
      });
    }else clearGhost();
    e.preventDefault();return true;
  }
  async function remove(){
    const z=get();if(!z||busy)return;
    const scene=sceneId;busy=true;
    try{
      if(await command('util.areaRetirar',{id:z.id})&&scene===sceneId){gone=z;clear();fill();}
    }finally{busy=false;}
  }
  async function restore(){
    if(!gone||busy)return;
    const {kind,cells,name,facing,pigment,hidden}=gone,prior=new Set(zones.map(z=>z.id)),scene=sceneId;
    busy=true;
    try{
      if(await command('util.area',{kind,cells,name,facing,pigment,hidden})&&scene===sceneId){
        gone=null;selected=zones.find(z=>!prior.has(z.id))?.id||null;fill();visualDirty=true;
      }
    }finally{busy=false;}
  }
  function key(e){
    if(!active()||armedHere)return false;
    if(e.key==='Escape'){cancel();clear();return true;}
    if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();if(!e.repeat&&!drag)remove();return true;}
    if(e.key.startsWith('Arrow')||e.key==='Enter'){e.preventDefault();return true;}
    return false;
  }
  function mount(send,arm,notice){
    command=send;
    const el=(tag,label)=>{const n=document.createElement(tag);if(label)n.textContent=label;return n;};
    const btn=(name,fn)=>{const b=el('button',name);b.type='button';b.addEventListener('click',fn);return b;};
    const select=(label,items)=>{
      const s=el('select');s.setAttribute('aria-label',label);
      for(const [id,title] of items){const o=el('option',title);o.value=id;s.append(o);}return s;
    };
    const panel=el('section');panel.id='playtest-marks';panel.hidden=true;panel.setAttribute('aria-label','Capa Zonas');
    function toggleLayer(open){
      arm(null);cancel();panel.hidden=!open;toggle.setAttribute('aria-pressed',String(open));
      if(open){fill();canvas.focus({preventScroll:true});}else{clear();toggle.focus();}
    }
    const toggle=btn('Zonas',()=>toggleLayer(panel.hidden));
    toggle.id='marks-open';toggle.setAttribute('aria-pressed','false');
    const title=el('div');title.className='marks-head';
    title.append(el('strong','Capa Zonas'),btn('Cerrar',()=>toggleLayer(false)));
    const form=el('div');form.className='marks-form';
    const kind=select('Tipo de zona',Object.entries(names));
    const shape=select('Forma',['rect','circle','brush'].map((v,i)=>[v,['Rectángulo','Círculo / elipse','Pincel'][i]]));
    const facing=select('Dirección de la escalera',[['n','Norte'],['e','Este'],['s','Sur'],['w','Oeste']]);facing.hidden=true;
    kind.onchange=()=>{facing.hidden=kind.value!=='stairs';};
    const name=el('input');name.placeholder='Nombre (opcional)';name.setAttribute('aria-label','Nombre de zona');name.maxLength=60;
    const summary=el('p');summary.setAttribute('role','status');
    function start(intent){
      const current=get();if(intent!=='replace'&&!current)return;
      const fields=intent==='replace'?{kind:kind.value,name:name.value.trim(),facing:facing.value}:{id:current.id,paint:intent};
      arm({op:'playtest-mark',fields,shape:shape.value});
      notice(intent==='erase'?'Arrastra sobre las casillas que quieres quitar.':'Marca las casillas en el tablero.');
    }
    const add=btn('Marcar zona',()=>start('replace'));add.className='marks-primary';
    const edit=btn('Guardar',async()=>{
      const z=get();if(!z)return;
      if(await command('util.area',{id:z.id,kind:kind.value,name:name.value.trim(),facing:facing.value}))fill();
    });
    const plus=btn('+ Casillas',()=>start('add'));plus.setAttribute('aria-label','Añadir casillas');
    const minus=btn('− Casillas',()=>start('erase'));minus.setAttribute('aria-label','Quitar casillas');
    const borrar=btn('Borrar',()=>{canvas.focus({preventScroll:true});remove();});borrar.title='Supr';
    const undo=btn('Deshacer borrado',()=>{canvas.focus({preventScroll:true});restore();});
    const controls=el('div');controls.className='marks-actions';
    controls.append(add,undo);
    const details=el('div');details.className='marks-actions';details.append(edit,plus,minus,borrar);
    const help=el('p','Clic para seleccionar · Arrastra para mover · Supr para borrar');
    help.className='marks-help';
    form.append(kind,shape,facing,name,controls,details,summary,help);
    const hint=el('p','Arrastra sobre el tablero. Esc para cancelar.');hint.className='marks-drawing';hint.hidden=true;
    panel.append(title,form,hint);document.body.append(toggle,panel);
    panel.dataset.masterUi='';
    ui={panel,form,hint,kind,facing,name,summary,details,edit:[edit,plus,minus,borrar],undo,id:null};
    fill();
    if(assets.marksCaltrops)readImage(assets.marksCaltrops).then(img=>{caltrops=img;if(view.tile)paintFloor();visualDirty=true;}).catch(()=>{});
  }
  function setArm(intent){
    if(!ui)return;
    const drawing=intent?.op==='playtest-mark';armedHere=drawing;ui.form.hidden=drawing;ui.hint.hidden=!drawing;
    if(intent&&!drawing&&active()){cancel();ui.panel.hidden=true;document.getElementById('marks-open').setAttribute('aria-pressed','false');clear();}
    if(drawing)canvas.focus({preventScroll:true});
  }
  function cells(intent,stroke,c){
    if(intent.shape==='brush')return [...(stroke?.cells.values()||(c?[[c.x,c.y]]:[]))];
    const a=stroke?.first||c,b=c||stroke?.last;if(!a||!b)return [];
    const left=Math.min(a.x,b.x),right=Math.max(a.x,b.x),top=Math.min(a.y,b.y),bottom=Math.max(a.y,b.y);
    const out=[];
    for(let x=left;x<=right;x++)for(let y=top;y<=bottom;y++){
      if(intent.shape!=='circle'||((2*x-left-right)/(right-left+1))**2+((2*y-top-bottom)/(bottom-top+1))**2<=1)out.push([x,y]);
    }return out;
  }
  async function complete(intent,stroke,c){
    const mark=cells(intent,stroke,c);if(!mark.length)return;
    const before=new Set(zones.map(z=>z.id)),instance=sceneId;
    if(await command('util.area',{...intent.fields,cells:mark})&&instance===sceneId){
      selected=intent.fields.id||zones.find(z=>!before.has(z.id))?.id||null;fill();visualDirty=true;
    }
  }
  let caltropLayout=null;
  function caltropStencil(g,area){
    if(!caltrops||!sharedCaltrops)return false;
    const span=sharedCaltrops.CALTROPS_TEXTURE_SPAN;
    caltropLayout ||= sharedCaltrops.createCaltropsLayout();
    const keys=new Set(area.cells.map(([x,y])=>id(x,y)));
    const chunks=new Set(area.cells.map(([x,y])=>id(Math.floor(x/span),Math.floor(y/span))));
    g.save();
    for(const chunk of chunks){
      const [tx,ty]=chunk.split(',').map(Number);
      for(const point of caltropLayout){
        const x=tx*span+point.x/256,y=ty*span+point.y/256,size=point.size/256,r=size*.31+.008;
        if(!keys.has(id(Math.floor(x),Math.floor(y))))continue;
        let inside=true;
        for(let cy=Math.floor(y-r);cy<=Math.floor(y+r);cy++)for(let cx=Math.floor(x-r);cx<=Math.floor(x+r);cx++){
          if(!keys.has(id(cx,cy)))inside=false;
        }
        if(!inside)continue;
        g.save();g.translate(x,y);g.rotate(point.angle);g.drawImage(caltrops,-size/2,-size/2,size,size);g.restore();
      }
    }
    g.restore();return true;
  }
  function due(ts,last){return !emptyMotion.matches&&ts-last>=1000/24;}
  function frameDue(ts){
    return fogAreas.length&&fogRenderer!==null&&due(ts,fogTime)||waterAreas.length&&waterRenderer!==null&&due(ts,waterTime);
  }
  function fogTexture(ts){
    if(fogRenderer===null||!assets.marksFog)return null;
    if(!fogRenderer){
      try{
        const c=document.createElement('canvas');c.width=c.height=128;
        const gl=c.getContext('webgl',{preserveDrawingBuffer:true,alpha:true,antialias:false,depth:false});
        if(!gl)throw Error('WebGL');
        const vertex='attribute vec2 a; varying vec2 vTextureCoord,vFilterCoord; void main(){vTextureCoord=a*.5+.5;vFilterCoord=vTextureCoord;gl_Position=vec4(a,0.,1.);}';
        const program=gl.createProgram();
        for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,assets.marksFog.replace('precision mediump float;','precision highp float;')]]){
          const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
          if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('fog');
          gl.attachShader(program,shader);gl.deleteShader(shader);
        }
        gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('fog');
        gl.useProgram(program);
        const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
        const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
        const uniform=n=>gl.getUniformLocation(program,n),tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([11,17,32,255]));
        gl.uniform1i(uniform('uSampler'),0);gl.uniform3f(uniform('color'),0,0,0);
        gl.uniform2f(uniform('dimensions'),1,1);gl.uniform1f(uniform('density'),.65);
        gl.viewport(0,0,128,128);fogRenderer={c,gl,time:uniform('time')};
      }catch{fogRenderer=null;return null;}
    }
    const {c,gl,time}=fogRenderer;
    if(gl.isContextLost()){fogRenderer=null;return null;}
    if(fogTime===-Infinity||due(ts,fogTime)){gl.uniform1f(time,emptyMotion.matches?0:ts*.75);gl.drawArrays(gl.TRIANGLES,0,6);fogTime=ts;}
    return c;
  }
  // Render the stylized current into one small reusable WebGL canvas, just
  // like the fog. Periodic sine fields tile without joins; the board clips it
  // to the painted cells. Nothing is simulated or baked into the map.
  function waterTexture(ts){
    if(waterRenderer===null)return null;
    if(!waterRenderer){
      try{
        const c=document.createElement('canvas');c.width=c.height=160;
        const gl=c.getContext('webgl',{preserveDrawingBuffer:true,alpha:true,antialias:false,depth:false});
        if(!gl)throw Error('WebGL');
        const vertex='attribute vec2 a; varying vec2 uv; void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
        const fragment=`
          precision mediump float;
          varying vec2 uv;
          uniform float tick;
          void main(){
            vec2 p=uv*6.2831853;
            float t=tick;
            float soft=sin(p.x-p.y+t*.41)*.56+sin(p.y*2.+t*.55)*.34;
            float warp=sin(p.x*2.+p.y-t*.92)*.55+sin(p.x-p.y+t*.65)*.34;
            float a=sin(p.y*7.+p.x*2.+warp*2.7-t*1.72);
            float b=sin(p.y*5.-p.x*3.+soft*2.4+t*1.31);
            float line=pow(max(0.,a),12.);
            float breakUp=smoothstep(-.40,.75,b);
            float fine=pow(max(0.,b),16.)*smoothstep(.15,.98,a);
            float gleam=line*breakUp*.62+fine*.26;
            vec3 c=mix(vec3(.09,.32,.36),vec3(.39,.73,.68),gleam);
            float opacity=.11+soft*.049+gleam*.60;
            gl_FragColor=vec4(c*opacity,opacity);
          }`;
        const program=gl.createProgram();
        for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
          const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
          if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('water compile');
          gl.attachShader(program,shader);gl.deleteShader(shader);
        }
        gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('water link');
        gl.useProgram(program);
        const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
        const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
        gl.viewport(0,0,160,160);waterRenderer={c,gl,time:gl.getUniformLocation(program,'tick')};
      }catch{waterRenderer=null;return null;}
    }
    const {c,gl,time}=waterRenderer;
    if(gl.isContextLost()){waterRenderer=null;return null;}
    if(waterTime===-Infinity||due(ts,waterTime)){
      gl.uniform1f(time,emptyMotion.matches?0:ts*.001);gl.drawArrays(gl.TRIANGLES,0,6);waterTime=ts;
    }
    return c;
  }
  emptyMotion.addEventListener('change',()=>{waterTime=-Infinity;visualDirty=true;});
  function mask(area){
    if(masks.has(area))return masks.get(area);
    const p=new Path2D(),xs=area.cells.map(c=>c[0]),ys=area.cells.map(c=>c[1]);
    for(const [x,y] of area.cells)p.rect(x,y,1,1);
    const x=Math.min(...xs),y=Math.min(...ys);
    const m={x,y,w:Math.max(...xs)-x+1,h:Math.max(...ys)-y+1,p};masks.set(area,m);return m;
  }
  function outline(ctx,cells,color,width){
    const keys=new Set(cells.map(([x,y])=>id(x,y)));
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='square';ctx.beginPath();
    for(const [x,y] of cells)
      for(const [dx,dy,a,b,c,d] of [[-1,0,0,0,0,1],[0,-1,0,0,1,0],[1,0,1,0,1,1],[0,1,0,1,1,1]]){
        if(keys.has(id(x+dx,y+dy)))continue;
        ctx.moveTo(x+a,y+b);ctx.lineTo(x+c,y+d);
      }
    ctx.stroke();
  }
  function draw(ctx,transform,intent,stroke,c){
    const z=get();
    if(!fogAreas.length&&!waterAreas.length&&!hazards.length&&!zones.some(v=>v.name)&&!z&&intent?.op!=='playtest-mark')return;
    const s=view.tile;
    ctx.save();ctx.translate(view.left,view.top);ctx.scale(1,view.q);transform(ctx,s);
    const ts=performance.now(),previewArea=ghost||null;
    const visible=list=>previewArea?list.filter(a=>a.id!==previewArea.id):list;
    if(previewArea)utilesCanvas.stencil(ctx,previewArea,s);
    const water=waterAreas.length?waterTexture(ts):null;
    if(water){
      const flow=ctx.createPattern(water,'repeat'),k=3.7/water.width;
      flow.setTransform(new DOMMatrix([k,0,0,k,0,0]));
      ctx.fillStyle=flow;
      for(const area of visible(waterAreas))ctx.fill(mask(area).p);
      if(previewArea?.kind==='water')ctx.fill(mask(previewArea).p);
    }
    for(const area of visible(hazards))acabadoZonas.floor(ctx,area);
    const tex=fogAreas.length?fogTexture(ts):null;
    if(tex){
      const drawFog=area=>{
        const {x,y,w,h,p}=mask(area);
        ctx.save();ctx.clip(p);
        ctx.globalAlpha=area.kind==='mist'?.57:.83;ctx.drawImage(tex,x,y,w,h);ctx.restore();
      };
      for(const area of visible(fogAreas))drawFog(area);
      if(previewArea?.kind==='smoke'||previewArea?.kind==='mist')drawFog(previewArea);
    }
    const draft=intent?.op==='playtest-mark'&&stroke?cells(intent,stroke,c):null;
    if(draft)for(const [x,y] of draft){
      ctx.fillStyle=intent.fields.paint==='erase'?'#d9755e55':'#e5c77951';ctx.fillRect(x,y,1,1);
    }
    const focus=draft||previewArea?.cells||z?.cells;
    if(focus){
      outline(ctx,focus,'#241a12dd',.071);outline(ctx,focus,'#edcf8e',.035);
    }
    ctx.restore();ctx.restore();
    // Name plates stay upright when the map rotates for a narrow screen.
    ctx.save();ctx.textBaseline='middle';ctx.textAlign='center';
    ctx.font='600 '+Math.max(10,s*.15)+'px sans-serif';
    for(const zone of zones.map(a=>a.id===previewArea?.id&&previewArea?previewArea:a)){
      if(!zone.name&&zone.kind!=='smoke'&&zone.kind!=='mist')continue;
      const label=zone.name||names[zone.kind];if(!label)continue;
      const points=zone.cells.map(([x,y])=>project(x,y));
      const bottom=Math.max(...points.map(p=>p.y));
      const row=points.filter(p=>Math.abs(p.y-bottom)<.1).map(p=>p.x).sort((a,b)=>a-b);
      let begin=row[0],end=row[0],best=[begin,end];
      for(const x of row.slice(1)){
        if(x-end<=s*1.05)end=x;else{if(end-begin>best[1]-best[0])best=[begin,end];begin=end=x;}
      }
      if(end-begin>best[1]-best[0])best=[begin,end];
      const h=Math.max(14,s*.18),cx=(best[0]+best[1])*.5,cy=bottom+s*view.q*.44-h/2;
      const w=Math.min(Math.max(s*.95,best[1]-best[0]+s*.85),ctx.measureText(label).width+14);
      ctx.fillStyle='#171a20db';ctx.fillRect(cx-w/2,cy-h/2,w,h);
      ctx.fillStyle='#f3e7d2';ctx.fillText(label,cx,cy,w-8);
    }
    ctx.restore();
  }
  return {actualizar,mount,setArm,clear,active,claims,begin,move,up,cancel,key,moving:id=>id&&id===ghost?.id,complete,draw,caltropStencil,frameDue,
    resumen:()=>({zonas:zones.length,seleccionada:selected,shader:!!fogRenderer,agua:waterRenderer?waterTime:null,capa:active(),materiales:acabadoZonas.ready()})};
})();
