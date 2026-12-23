// El mapa es un conjunto de losas y materiales, no una imagen aplanada.
const terrenoMesa=(()=>{
  const swatches={
    stone:{label:'Piedra',top:'#757d71',mid:'#505951',low:'#273334',light:'#bdbaa0'},
    wood:{label:'Madera',top:'#9f6842',mid:'#71492f',low:'#35221b',light:'#d7aa74'},
    soil:{label:'Tierra',top:'#69644a',mid:'#4d4934',low:'#302b23',light:'#a39b68'},
    water:{label:'Agua',top:'#426c68',mid:'#234647',low:'#182e33',light:'#87a99b'},
    rock:{label:'Roca maciza',top:'#898178',mid:'#605c58',low:'#292625',light:'#c5b39a'},
  };
  let scene=null,tiles=new Map(),ui=null,selected=null,command=null;
  const key=(x,y)=>x+','+y;
  const current=()=>scene?.terrainZones?.find(z=>z.id===selected);
  function actualizar(next,master){
    if(scene?.instance!==next.instance) selected=null;
    scene=next; tiles=new Map();
    for(const z of scene.terrainZones||[]) for(const [x,y] of z.cells)tiles.set(key(x,y),z);
    if(ui){
      if(!master)ui.panel.hidden=true;
      if(selected&&!current()){selected=null;fields();}
    }
  }
  function randomFor(x,y,salt=0){
    let h=Math.imul(x+241,374761393)^Math.imul(y+1789,668265263)^Math.imul(salt+64,1442695041);
    return ()=>{h=(Math.imul(h,1664525)+1013904223)|0;return (h>>>0)/4294967296;};
  }
  function poly(g,points){
    g.beginPath();g.moveTo(...points[0]);for(const pt of points.slice(1))g.lineTo(...pt);g.closePath();
  }
  function shade(g,x,y,w,h,m){
    const t=g.createLinearGradient(x,y,x+w*.75,y+h);
    t.addColorStop(0,m.top);t.addColorStop(.58,m.mid);t.addColorStop(1,m.low);return t;
  }
  function grain(g,r,m,count=72){
    for(let i=0;i<count;i++){
      const x=r(),y=r(),w=.004+r()*.046;
      g.fillStyle=(i%3===0?m.light:m.low)+(i%3===0?'32':'42');
      g.fillRect(x,y,w,.004+r()*.012);
    }
  }
  function stone(g,r,m,rock){
    const ec=rock?.11:.019, n=()=>r()*(rock?.1:.095);
    const points=[[ec,.11+n()],[.07+n(),ec],[.77+n(),ec+n()],[1-ec,.10+n()],
        [1-ec-n(),.80+n()],[.83+n(),1-ec],[.13+n(),1-ec-n()],[ec,.84-n()]];
    const lift=rock?.155:.046;
    g.save();g.translate(.024,lift*.75);poly(g,points);g.fillStyle='#100c07a8';g.fill();g.restore();
    g.save();g.translate(0,-lift*.34);
    poly(g,points);g.fillStyle=shade(g,0,0,1,1,m);g.fill();
    g.save();g.clip();grain(g,r,m,124);
    for(let i=0;i<5;i++){
      const x=r(),y=r(),far=.10+r()*.27;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+far*.38,y+far*.23);g.lineTo(x+far*.62,y+far*.2);g.lineTo(x+far,y+far*.47);
      g.lineWidth=i===0?.016:.007;g.strokeStyle=m.low+(rock?'80':'64');g.stroke();
    }
    if(rock){
      const p=[.38+r()*.2,.36+r()*.15];
      [[points[0],points[1],points[2],p],[p,points[2],points[3],points[4]],[p,points[4],points[5],points[6]]].forEach((facet,i)=>{
        poly(g,facet);g.fillStyle=i===0?'#ead9b82f':i===1?'#392f2c46':'#1f1b1b66';g.fill();
      });
    }
    g.restore();
    for(let i=0;i<points.length;i++){
      const p=points[i],q=points[(i+1)%points.length];
      line(g,...p,...q,i<3||i===7?m.light+'87':m.low+'bf',rock?.024:.014);
    }
    g.restore();
  }
  function timber(g,r,m,x,y,neighbors){
    for(let i=0;i<3;i++){
      const y0=i/3,h=1/3;
      const board=g.createLinearGradient(0,y0,0,y0+h);
      board.addColorStop(0,m.top);board.addColorStop(.24,i%2?m.mid:'#825536');board.addColorStop(.82,m.mid);board.addColorStop(1,m.low);
      g.fillStyle=board;g.fillRect(0,y0,1,h-.012);
      line(g,0,y0+.018,1,y0+.018,m.light+'85',.014);
      line(g,0,y0+h-.014,1,y0+h-.014,m.low,.021);
      for(let j=0;j<7;j++){
        const s=y0+.03+r()*(h-.078),k=r()*.046;
        g.beginPath();g.moveTo(0,s);g.bezierCurveTo(.36,s+k,.66,s-k,1,s+k*.7);
        g.lineWidth=.004+r()*.008;g.strokeStyle=(j%3?m.low+'65':m.light+'44');g.stroke();
      }
      if((x+y+i)%3===0||!neighbors[3]){
        line(g,.024,y0+.024,.024,y0+h-.035,m.low+'bb',.021);
        for(const y1 of [y0+.07,y0+h-.066]){
          g.beginPath();g.ellipse(.067,y1,.016,.018,0,0,Math.PI*2);g.fillStyle=m.low;g.fill();
          line(g,.057,y1-.008,.073,y1-.008,m.light+'a0',.007);
        }
      }
      if(r()>.55){
        g.beginPath();g.ellipse(.28+r()*.45,y0+h*.55,.077,.034,.07,0,Math.PI*2);
        g.strokeStyle=m.low+'78';g.lineWidth=.011;g.stroke();
      }
    }
  }
  function liquid(g,r,m,neighbors,x,y){
    // Luz a escala de tablero: una zona conectada no cambia de color en cada junta.
    const gl=g.createLinearGradient(-x,-y,(scene?.cols||10)-x,(scene?.rows||8)-y);
    gl.addColorStop(0,m.top);gl.addColorStop(.56,m.mid);gl.addColorStop(1,m.low);
    g.fillStyle=gl;g.fillRect(0,0,1.008,1.008);
    for(let i=0;i<18;i++){
      const a=r(),b=r(),w=.07+r()*.28, crest=.018+r()*.064;
      g.beginPath();g.moveTo(a-w*.65,b);g.bezierCurveTo(a-w*.1,b-crest,a+w*.24,b+crest*.48,a+w*.7,b-crest*.14);
      g.lineWidth=i%4===0?.015:.006;g.strokeStyle=i%4===0?m.light+'73':m.light+'27';g.stroke();
      if(i%4===0)line(g,a-.045,b-.014,a+.014,b-.021,'#d7cba95c',.009);
    }
    const banks=[[0,0,1,0,0,.12],[1,0,1,1,-.12,0],[1,1,0,1,0,-.12],[0,1,0,0,.12,0]];
    banks.forEach(([a,b,c,d,dx,dy],i)=>{
      if(neighbors[i])return;
      const grad=g.createLinearGradient(a,b,a+dx,b+dy);grad.addColorStop(0,'#101719de');grad.addColorStop(1,'#10171900');
      poly(g,[[a,b],[c,d],[c+dx,d+dy],[a+dx,b+dy]]);g.fillStyle=grad;g.fill();
      line(g,a+dx*.23,b+dy*.23,c+dx*.23,d+dy*.23,'#9b9a766c',.018);
      for(let k=0;k<8;k++){
        const t=r(),u=.2+r()*.52;
        g.beginPath();g.ellipse(a+(c-a)*t+dx*u,b+(d-b)*t+dy*u,.008+r()*.02,.008,.1,0,Math.PI*2);
        g.fillStyle=k%2?'#b8c5a46f':'#9c83665f';g.fill();
      }
    });
  }
  function materialFace(g,id,x,y,neighbors=[false,false,false,false]){
    const m=swatches[id],r=randomFor(x,y,id.length);
    g.save();g.beginPath();g.rect(0,0,1.003,1.003);g.clip();
    if(id==='water')liquid(g,r,m,neighbors,x,y);
    else if(id==='wood')timber(g,r,m,x,y,neighbors);
    else {
      g.fillStyle=id==='stone'?'#313d37':m.low;g.fillRect(0,0,1.003,1.003);
      if(id==='soil'){
        g.fillStyle=shade(g,0,0,1,1,m);g.fillRect(.007,.007,.986,.986);
        grain(g,r,m,235);
        for(let i=0;i<24;i++){
          const a=r(),b=r(),n=.006+r()*.029;
          poly(g,[[a-n,b],[a,b-n*.75],[a+n,b-n*.15],[a+n*.35,b+n*.5]]);
          g.fillStyle=i%3?m.low+'ba':m.light+'66';g.fill();
        }
      }else stone(g,r,m,id==='rock');
    }
    g.restore();
  }
  function pintar(g){
    for(const [k,z] of tiles){
      const [x,y]=k.split(',').map(Number);if(!swatches[z.material])continue;
      const neighbors=[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy])=>tiles.get(key(x+dx,y+dy))?.material===z.material);
      g.save();g.translate(x,y);materialFace(g,z.material,x,y,neighbors);g.restore();
    }
  }
  function sample(id){
    const c=document.createElement('canvas');c.width=128;c.height=88;c.setAttribute('aria-hidden','true');
    const g=c.getContext('2d');g.scale(128,88);materialFace(g,id,2,3);return c;
  }
  function calculate(intent,h,c){
    if(intent.shape==='brush')return h?.cells?.size?[...h.cells.values()]:c?[[c.x,c.y]]:[];
    const start=h?.first||c,end=c||h?.last;if(!start||!end)return [];
    const x0=Math.min(start.x,end.x),y0=Math.min(start.y,end.y),x1=Math.max(start.x,end.x),y1=Math.max(start.y,end.y);
    const cells=[];
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
      if(intent.shape!=='ellipse'||((2*x-x0-x1)/(x1-x0+1))**2+((2*y-y0-y1)/(y1-y0+1))**2<=1)cells.push([x,y]);
    }
    return cells;
  }
  function outline(ctx,transform,intent,h,c){
    const draft=intent?.op==='terrain-zone'?calculate(intent,h,c):null;
    const z=current();
    if(!draft?.length&&(!z||!ui||ui.panel.hidden))return;
    const cells=draft?.length?draft:z.cells, set=new Set(cells.map(p=>key(...p)));
    ctx.save();ctx.translate(view.left,view.top);ctx.scale(1,view.q);transform(ctx,view.tile);
    for(const [x,y] of cells){
      if(draft?.length){ctx.fillStyle=intent.fields.action==='erase'?'#f68e7255':'#eacf8477';ctx.fillRect(x+.02,y+.02,.96,.96);}
      for(const [dx,dy,x1,y1,x2,y2] of [[0,-1,0,0,1,0],[1,0,1,0,1,1],[0,1,0,1,1,1],[-1,0,0,0,0,1]]){
        if(!set.has(key(x+dx,y+dy)))line(ctx,x+x1,y+y1,x+x2,y+y2,'#f3d795',.031);
      }
    }
    ctx.restore();ctx.restore();
  }
  function syncSelection(p){
    selected=p?.id||null;fields();visualDirty=true;
  }
  function selectAt(w){
    if(!ui||ui.panel.hidden)return false;
    const p=tiles.get(key(Math.floor(w.x+.5),Math.floor(w.y+.5)));
    syncSelection(p);return !!p;
  }
  function fields(){
    const z=current();
    ui.selection.textContent=z?z.cells.length+(z.cells.length===1?' losa seleccionada':' losas seleccionadas'):'Sin zona seleccionada';
    for(const b of ui.edit)b.hidden=!z;
    if(z){ui.name.value=z.name;ui.material.value=z.material;}
    else{ui.name.value='';}
  }
  function mount(send,arm){
    command=send;
    const button=document.createElement('button');button.id='terrain-open';button.type='button';button.textContent='Construir';
    const panel=document.createElement('section');panel.id='terrain-panel';panel.hidden=true;panel.setAttribute('aria-label','Construir mapa');
    const el=(tag,name)=>{const n=document.createElement(tag);if(name)n.textContent=name;return n;};
    const btn=(name,fn)=>{const b=el('button',name);b.type='button';b.addEventListener('click',fn);return b;};
    const title=el('strong','Taller de terreno');
    const close=btn('Cerrar',()=>{arm(null);panel.hidden=true;syncSelection(null);button.focus();});
    const head=el('div');head.className='terrain-head';head.append(title,close);
    function chooser(label,items){
      const group=el('fieldset');group.className='terrain-choices';const legend=el('legend',label);group.append(legend);
      const well=el('div');well.className='terrain-well';group.append(well);
      const entries=new Map();
      for(const [id,title,face] of items){
        const label=el('label');label.className='terrain-vignette';
        const radio=el('input');radio.type='radio';radio.name='terrain-'+groupLabel(group);
        radio.value=id;radio.checked=entries.size===0;entries.set(id,radio);
        label.append(radio,face,el('span',title));well.append(label);
      }
      return {group,focus:()=>{const r=[...entries.values()].find(r=>r.checked);r?.focus();},
        get value(){return [...entries].find(([,r])=>r.checked)?.[0];},
        set value(id){if(entries.has(id))entries.get(id).checked=true;}};
    }
    function groupLabel(group){return group.firstChild.textContent.toLowerCase();}
    const material=chooser('Material',Object.entries(swatches).map(([id,m])=>[id,m.label,sample(id)]));
    material.group.classList.add('terrain-samples');
    const name=el('input');name.placeholder='Nombre de la zona';name.setAttribute('aria-label','Nombre de zona');name.maxLength=60;
    const shapeGlyph=(shape)=>{
      const el=document.createElement('span');el.setAttribute('aria-hidden','true');el.className='terrain-shape';
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.4');
      const elements=shape==='rect'?[['rect',{x:3,y:5,width:18,height:14,rx:1}]]:shape==='ellipse'?[['ellipse',{cx:12,cy:12,rx:9,ry:7}]]:
        [['path',{d:'M7 17l3-6 7-6 2 2-6 7-6 3z M6 18l-2 2'}]];
      for(const [tag,attrs] of elements){
        const node=document.createElementNS(svg.namespaceURI,tag);
        for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
        svg.append(node);
      }
      el.append(svg);return el;
    };
    const brush=chooser('Forma',[['rect','Rect\u00e1ngulo'],['ellipse','Elipse'],['brush','Pincel']].map(([id,label])=>[id,label,shapeGlyph(id)]));
    brush.group.classList.add('terrain-shapes');
    const selection=el('p','Sin zona seleccionada');selection.setAttribute('role','status');
    const palette=el('div');palette.className='terrain-actions';
    function paint(action){
      const z=current();if(action!=='create'&&!z)return;
      const fields={action,zone:z?.id,name:name.value.trim()||swatches[material.value].label,material:material.value};
      arm({op:'terrain-zone',fields,shape:brush.value});
    }
    const add=btn('Dibujar zona',()=>paint('create'));
    const extend=btn('A\u00f1adir losas',()=>paint('paint'));
    const erase=btn('Quitar losas',()=>paint('erase'));
    const save=btn('Aplicar ajustes',async()=>{
      const z=current();if(!z)return;
      if(await command('terrain-zone',{action:'edit',zone:z.id,name:name.value.trim()||z.name,material:material.value}))fields();
    });
    const raise=btn('Traer al frente',async()=>{const z=current();if(z)await command('terrain-zone',{action:'raise',zone:z.id});});
    const remove=btn('Retirar zona',async()=>{
      const z=current();if(!z||remove.dataset.confirm!==z.id){
        if(z){remove.dataset.confirm=z.id;remove.textContent='Confirmar retirada';}return;
      }
      if(await command('terrain-zone',{action:'remove',zone:z.id}))syncSelection(null);
      delete remove.dataset.confirm;remove.textContent='Retirar zona';
    });
    palette.append(add,extend,erase,save,raise,remove);
    const moves=el('div');moves.className='terrain-actions';
    const arrows=[['\u2190','Mover zona a la izquierda',-1,0],['\u2192','Mover zona a la derecha',1,0],['\u2191','Subir zona',0,-1],['\u2193','Bajar zona',0,1]].map(([symbol,label,dx,dy])=>{
      const b=btn(symbol,async()=>{const z=current();if(z)await command('terrain-zone',{action:'move',zone:z.id,dx,dy});});
      b.setAttribute('aria-label',label);return b;
    });
    moves.append(...arrows);
    const note=el('p','Selecciona en la mesa. Pulsa fuera para soltar.');
    note.className='terrain-note';
    const normal=el('div');normal.className='terrain-tools';
    const edit=el('div');edit.className='terrain-selected-tools';
    edit.append(selection,moves,note);
    normal.append(material.group,brush.group,name,palette,edit);
    const instruction=el('p','Arrastra sobre la mesa.');
    const drawing=el('div');drawing.className='terrain-drawing';drawing.hidden=true;
    drawing.append(instruction,btn('Cancelar trazo',()=>arm(null)));
    panel.append(head,normal,drawing);
    document.body.append(button,panel);
    add.className='terrain-primary';
    ui={panel,material,name,selection,remove,drawing,normal,instruction,edit:[extend,erase,save,raise,remove,...arrows]};
    fields();
    button.addEventListener('click',()=>{panel.hidden=!panel.hidden;if(panel.hidden){arm(null);syncSelection(null);}else material.focus();});
  }
  async function complete(intent,h,c){
    const cells=calculate(intent,h,c);if(!cells.length)return;
    const before=new Set((scene?.terrainZones||[]).map(z=>z.id)),instance=scene?.instance;
    if(await command('terrain-zone',{...intent.fields,cells})&&scene?.instance===instance){
      const z=intent.fields.action==='create'?scene.terrainZones.find(z=>!before.has(z.id)):current();
      if(ui&&!ui.panel.hidden)syncSelection(z);
    }
  }
  function setArm(intent){
    if(!ui)return;
    const drawing=intent?.op==='terrain-zone';
    ui.drawing.hidden=!drawing;ui.normal.hidden=drawing;
    ui.panel.classList.toggle('is-drawing',drawing);
    if(drawing)ui.instruction.textContent=intent.fields.action==='erase'?'Arrastra para quitar losas.':'Arrastra para marcar las losas.';
  }
  return {actualizar,mount,pintar,outline,selectAt,complete,setArm,
    clear:()=>{if(ui)syncSelection(null);},active:()=>!!ui&&!ui.panel.hidden};
})();
