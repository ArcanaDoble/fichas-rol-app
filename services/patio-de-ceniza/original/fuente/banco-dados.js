// El cajón abierto expone la escala completa. Cada encaje y su dado comparten la misma geometría.
const bancoDados=(()=>{
  const grades=[4,6,8,10,12,20];
  const materials={4:'rust',6:'ivory',8:'jade',10:'amber',12:'lapis',20:'obsidian'};
  const byFamily=[
    {id:'accion',name:'Acción',cloth:reserveFelt,edge:greenClothEdge},
    {id:'arma',name:'Arma',finish:'steel',cloth:{lining:[55,64,68],wideLining:true,shadow:'#151b20',wall:'#536066'},edge:['#71746a','#505651','#2b302d']},
    {id:'critico',name:'Crítico',finish:'critical',cloth:{...lifeFelt,wideLining:true},edge:['#926d58','#654c42','#342421']},
    {id:'mesa',name:'Mesa',cloth:equipmentFelt,edge:brownClothEdge},
  ].map(f=>({...f,dice:grades.map(sides=>({key:f.id+'/d'+sides,family:f.id,name:f.name,sides,finish:f.finish||materials[sides]}))}));
  const specimens=new Map(),departures=new Map(),discards=[];
  const chestSize={w:3.96,h:3.28},chestRim=.22,chestDepth=.088;
  const chestBevel=()=>view.tile*.052;
  let drawer=byFamily[0],instance,grip,transition,woodwork,insert;
  let position={x:0,y:0},lift=0,liftVelocity=0,chassis=null,chestKey='';
  const shelfBodies=new Set();
  const parkedBodies=new Map();
  let contactRegions=[],dragTarget=null;
  const label=d=>'d'+d.sides+(d.family==='mesa'?' de mesa':' de '+d.name);
  const initialFace=sides=>sides===6?5:sides===10?0:sides;
  const consumed=new Set();
  function newDie(entry){
    const {sides,finish}=entry,size=dieSize(sides);
    return {sides,finish,size,value:initialFace(sides),bankEntry:entry,body:diceBody(sides,finish,size,.34)};
  }
  function grab(die,client,id,time,pose){
    if(heldDie||flight||benchGrip)return false;
    const start=tablePoint(client),bottom=project(pose.x,pose.y);
    const m=shapeOf(die.sides,die.finish,die.value,pose.q,pose,die.size);
    m.dx=m.dy=0;m.floor=restingHeight(die,pose.q);
    const face=project(m.x,m.y,m.z),radius=view.tile*m.size;
    heldDie={kind:'bank',key:die.bankEntry.key,source:die,start:client,latest:client,id,fromBoard:true,moved:false,
      grab:{x:start.x-bottom.x,y:start.y-bottom.y},
      gripBias:{x:clamp((start.x-face.x)/radius,-.8,.8),y:clamp((start.y-face.y)/radius,-.8,.8)},
      samples:[{...client,t:time}],models:[m]};
    if(id!=null)handBar.setPointerCapture(id);
    canvas.classList.add('holding-die');document.body.dataset.held='banco';
    audioStart();woodSound('lift',.23,0,.55);visualDirty=true;
    indicar(heldDie,client);return true;
  }
  function recoger(e,topDie){
    if(heldDie||flight||!direccion.estado)return false;
    if(topDie&&!topDie.isSample)return false;
    return takeFromChest(e);
  }
  function indicar(h,client){
    const d=h.source;
    const dest=area(tablePoint(client));
    hint(label(d.bankEntry),dest==='discard'?'Suéltalo en la boca de descarte.':dest?'Déjalo reposar en el estuche.':'Suéltalo para apoyarlo o lánzalo con un gesto rápido.');
  }
  function prepareHandful(h,touch){
    if(!h.source||h.strikeModels||(!h.gathering&&h.kind!=='bank'&&!piezasDirigidas.suelto(h.source)))return false;
    if(!h.gathering){
      h.gathering=new Map([[h.source,h.models[0]]]);
      h.models[0].piece=h.source;
      h.models[0].originRoll=piezasDirigidas.suelto(h.source)||null;
      h.grab.y+=Math.max(h.source.size*view.tile,(touch?18:8)/tableMagnification());
    }
    hint(h.models.length===1?'Dado en la mano':h.models.length+' dados en la mano',
      'Toca otro dado para añadirlo. Toca el tablero para apoyarlos o arrastra para lanzar.');
    direccion.movimientoAhora();return true;
  }
  function continueHandful(h,e,pt){
    if(!h.gathering)return false;
    const r=box(),client={x:e.clientX,y:e.clientY},onChest=hits(r,pt);
    const hit=projectedRay(pt,null,hit=>!hit.body.tableWall&&hit.body.collisionResponse);
    const loose=hit?.body.tableDie,roll=piezasDirigidas.suelto(loose);
    const slot=onChest&&!transition&&(!loose||loose.isSample)&&chestSlots(r).find(s=>hits(s.zone,pt));
    if(onChest&&!slot&&!roll){
      const handle=shelfHandles(r).find(s=>hits(s.r,pt));
      if(handle){changeDrawer(handle.family);return true;}
    }
    if(slot||roll){
      if(h.models.length>=12){direccion.aviso('Lanza primero los doce dados de la mano.');return true;}
      const d=slot?newDie(slot.d.bankEntry):loose;
      if(heldModelFor(d))return true;
      const pos=slot?slot.p:diePose(d),m=shapeOf(d.sides,d.finish,d.value,pos.q,pos,d.size);
      m.piece=d;m.originRoll=roll||null;m.floor=restingHeight(d,m.q);
      if(slot){slot.d.refill=elapsed;markDieExtraction(m,slot.p);}
      else settlingDice.delete(d);
      h.models.push(m);
      h.gathering.set(d,m);
      const cols=Math.ceil(Math.sqrt(h.models.length)),rows=Math.ceil(h.models.length/cols);
      h.models.forEach((v,i)=>{
        const row=Math.floor(i/cols),width=Math.min(cols,h.models.length-row*cols);
        const offset=oriented((i%cols-(width-1)/2)*.40,(row-(rows-1)/2)*.39);
        v.dx=offset.x;v.dy=offset.y;
      });
      audioStart();woodSound('lift',.23,0,.55);
    }else if(!onChest&&!overClassSheet(client)&&valid(ground(pt.x,pt.y))){
      h.releasing=true;
    }else if(h.models.length===1)return false;
    else{direccion.aviso('Lleva el puñado al tablero para soltarlo.');return true;}
    h.start=client;h.latest=client;h.samples=[{...client,t:e.timeStamp}];h.moved=false;
    h.id=e.pointerId;handBar.setPointerCapture(e.pointerId);visualDirty=true;return true;
  }
  function entersChute(gesture){
    const p=gesture.point,b=compartments().discard;
    if(hits(b,p))return true;
    const speed=Math.hypot(gesture.vx,gesture.vy),s=view.tile;
    if(speed<s*1.6)return false;
    const t=Math.min(.14,s*.55/speed);
    return hits(innerRect(b,s*.04),{x:p.x+gesture.vx*t,y:p.y+gesture.vy*t});
  }
  function chuteCenter(){
    return screenCenter(compartments().discard,chestRim+lift);
  }
  function consume(d,model){
    const dest=chuteCenter(),rim=chestRim+lift,world=dieWorld();
    const body=diceBody(d.sides,d.finish,d.size,.34);
    // El conducto está fuera del mapa. Su caída usa la gravedad de la mesa,
    // pero no pertenece al grupo de dados que el marco devuelve al tablero.
    body.collisionFilterGroup=0;body.collisionFilterMask=0;
    body.position.set(model.x,model.y,model.z);body.quaternion.copy(model.q);
    const vertical=clamp(model.vz||0,-1,.3),g=Math.abs(world.gravity.z);
    const clearance=Math.max(.01,model.z-rim-restingHeight(d,model.q));
    const entryTime=(vertical+Math.sqrt(vertical*vertical+2*g*clearance))/g;
    body.velocity.z=vertical;
    body.angularVelocity.set(3.2,model.roll||.8,1.1);world.addBody(body);
    discards.push({d:{sides:d.sides,size:d.size,finish:d.finish},body,t:0,entryTime,
      offset:{x:model.x-dest.x,y:model.y-dest.y}});
    woodSound('set',.32,0,.62);visualDirty=true;
  }
  function returnLoan(h,gesture){
    if(!entersChute(gesture))return false;
    const roll=direccion.estado?.rolls.find(r=>r.id===h.source?.directedId);
    const loan=roll&&(roll.bankKey||direccion.estado.pool.find(p=>p.rollId===roll.id)?.bankKey);
    const loose=roll&&!roll.socket&&!roll.mounted&&['Tirada libre','Crítico'].includes(roll.label);
    if(!loan&&!loose){
      direccion.aviso('El dado de la ficha queda en Reposo.');
      return false;
    }
    if(direccion.estado.attack){direccion.aviso('Termina el golpe antes de descartar el dado.');return false;}
    if(!direccion.esMaster&&roll.actor!==direccion.estado.seat){
      direccion.aviso('Ese dado pertenece a otro puesto.');return false;
    }
    consumed.add(roll.id);
    consume(h.source,h.models[0]);
    direccion.mandar('recall',{actor:roll.actor,roll:roll.id}).finally(()=>{consumed.delete(roll.id);visualDirty=true;});
    return true;
  }
  function soltar(h,client,gesture){
    const d=h.source,zone=area(gesture.point);
    if(entersChute(gesture)){consume(d,h.models[0]);return;}
    const actor=direccion.esMaster?'bran':direccion.estado.seat;
    const spent=!zone&&masterPrototype&&spentTray.hit(client,h);
    const playerSpent=!zone&&!masterPrototype&&actor==='bran'&&rectHits($('spent-rail'),client);
    if(spent||playerSpent||!zone&&overManualReserve(client)&&actor==='bran'){
      const event=globalThis.crypto?.randomUUID?.()||'estuche-'+Date.now()+'-'+Math.random().toString(36).slice(2);
      departures.set(event,{...h.models[0],q:h.models[0].q.clone()});
      direccion.mandar('lend',{actor,specimen:d.bankEntry.key,value:d.sides===10&&!d.value?10:d.value,
        ...(playerSpent?{target:'spent',x:.5,y:.5}:spent?{target:'spent',...spentTray.coordinates(client)}:{position:reserveDrop(client,d)})},event)
        .then(ok=>{if(ok&&!spent&&!playerSpent)reserveCloth.remember();}).finally(()=>departures.delete(event));
    }else if(!zone&&!overClassSheet(client)&&valid(ground(gesture.point.x,gesture.point.y))&&Math.hypot(gesture.vx,gesture.vy)>=view.tile*.95){
      const scene=instance;
      fling([{sides:d.sides,finish:d.finish,gearDie:d}],gesture,()=>{
        if(scene===instance)piezasDirigidas.publicarSuministro(d);
      },0);
    }else if(zone||withinTable(client))piezasDirigidas.colocarNuevo(h,client,d.bankEntry.key);
    visualDirty=true;
  }
  function nuevaMesa(next){
    if(instance===next)return;
    if(heldDie?.kind==='bank')clearHand();
    if(flight?.dice.some(d=>d.bankEntry)){
      flight.dice.forEach(d=>removeBody(d.body));flight=null;
    }
    for(const body of shelfBodies)removeBody(body);
    discards.forEach(v=>removeBody(v.body));
    shelfBodies.clear();removeBody(chassis);chassis=null;departures.clear();consumed.clear();discards.length=0;
    for(const d of specimens.values())delete d.refill;
    position={x:0,y:0};lift=liftVelocity=0;grip=transition=dragTarget=null;instance=next;tableLayoutChanged();
  }
  function box(){
    const {w,height,tile:s,portrait}=view;
    const rail=view.left+view.cols*s+s*.29,space=w-rail-s*.09;
    const side=portrait||w<630||height<530||space<2.70*s;
    const width=Math.min(chestSize.w*s,side?w-s*.16:space),h=chestSize.h*s*view.q;
    const x=side?(w-width)/2:rail;
    const sheetBottom=frameLayout?frameLayout.matY+frameLayout.panelHeight+frameLayout.apron:height;
    const y=side?Math.max(view.top+view.rows*s*view.q,sheetBottom)+s*.44:view.top+s*.24;
    return {x:x+position.x*s,y:y+position.y*s-recessProjection(lift),w:width,h};
  }
  function workspace(){
    const {tile:s,w,height}=view;
    const r=box(),baseX=r.x-position.x*s,baseY=r.y-position.y*s+recessProjection(lift);
    return {left:-s*.9,top:-s*.48,right:Math.max(w+s*1.25,baseX+r.w+s*.80),
      bottom:Math.max(height+s*.87,baseY+r.h+s*.72)};
  }
  const hits=(r,p)=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;
  function specimen(entry){
    let d=specimens.get(entry.key);
    if(!d){d=newDie(entry);d.isSample=true;d.body.tableDie=d;specimens.set(entry.key,d);}
    return d;
  }
  function compartments(r=box()){
    const pad=view.tile*.085,split=r.w*.708;
    const y=r.y+r.h*.704,h=r.h*.223;
    return {rest:{x:r.x+pad,y,w:split-pad*1.6,h},discard:{x:r.x+split+pad*.28,y,w:r.w-split-pad*1.28,h}};
  }
  function area(p){
    const r=box();
    if(!hits(r,p))return null;
    return hits(compartments(r).discard,p)?'discard':'chest';
  }
  function anchor(p){
    const r=box(),at=project(p.x,p.y,chestRim+lift);
    return hits(r,at)?{u:(at.x-r.x)/r.w,v:(at.y-r.y)/r.h}:null;
  }
  function location(a){
    const r=box();
    return ground(r.x+r.w*a.u,r.y+r.h*a.v+recessProjection(chestRim+lift));
  }
  function follow(d){
    const target=location(d.chestAnchor),last=d.chestBase;
    if(last&&(Math.abs(last.x-target.x)+Math.abs(last.y-target.y)>.0001)){
      const b=d.body;
      b.position.x+=target.x-last.x;b.position.y+=target.y-last.y;
      b.previousPosition.copy(b.position);b.interpolatedPosition.copy(b.position);b.aabbNeedsUpdate=true;b.wakeUp();
    }
    d.chestBase=target;
  }
  function trayBox(r){
    const s=view.tile;
    return {x:r.x+r.w*.275,y:r.y+s*.080,w:r.w*.725-s*.080,h:r.h*.69-s*.16};
  }
  function chestSlots(r=box()){
    const tray=innerRect(trayBox(r),view.tile*.065),w=tray.w/3,h=tray.h/2;
    return drawer.dice.map((entry,i)=>{
      const d=specimen(entry),zone={x:tray.x+i%3*w,y:tray.y+Math.floor(i/3)*h,w,h};
      const value=dieShapes.get(d.sides).values.includes(d.value)?d.value:initialFace(d.sides);
      const p=diePocket({x:zone.x+w/2,y:zone.y+h*.48},d,value,chestRim+lift,chestDepth);
      return {d,p,zone};
    });
  }
  function shelfHandles(r){
    const s=view.tile,w=r.w*.275-s*.14,h=(r.h*.69-s*.39)/byFamily.length;
    return byFamily.map((family,i)=>({family,r:{x:r.x+s*.065,y:r.y+s*.29+i*h,w,h:h-s*.024}}));
  }
  function engrave(g,text,x,y,size,color){
    g.save();g.font='600 '+size+'px "Cinzel de clase", Georgia, serif';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#160f0c';g.fillText(text,x,y+size*.09);g.fillStyle=color;g.fillText(text,x,y);g.restore();
  }
  function brassPull(g,x,y,w,s,open){
    const rise=(open?.055:.031)*s,end=w*.48;
    g.save();g.translate(x,y);
    for(const dx of [-end,end]){
      g.beginPath();g.ellipse(dx,0,s*.035,s*.027,0,0,tau);
      g.fillStyle='#33271a';g.fill();g.strokeStyle='#ac8958';g.lineWidth=s*.008;g.stroke();
    }
    const metal=g.createLinearGradient(0,-s*.014,0,rise+s*.025);
    metal.addColorStop(0,'#84623d');metal.addColorStop(.38,'#d7b379');metal.addColorStop(.7,'#96713e');metal.addColorStop(1,'#674828');
    g.beginPath();g.moveTo(-end,0);g.bezierCurveTo(-end,rise*1.35,end,rise*1.35,end,0);
    g.lineCap='round';g.lineWidth=s*.039;g.strokeStyle='#281d12';g.shadowColor='#160f09';g.shadowBlur=s*.015;g.shadowOffsetY=s*.023;g.stroke();
    g.shadowColor='transparent';g.lineWidth=s*.024;g.strokeStyle=metal;g.stroke();g.restore();
  }
  function drawerFront(g,b,family,s){
    const open=family===drawer,drop=s*(open?.027:.012);
    const face={...b,x:b.x+(open?s*.026:0),y:b.y+drop,h:b.h-drop};
    colourRect(g,b,'#231811',s*.035);
    const panel=innerRect(face,s*.022);
    paintWalnutRim(g,face,panel,s/145,s*.035,paintJoineryStock);
    g.save();rectPath(g,panel,s*.017);g.clip();
    const wood=woodenStock(),row=byFamily.indexOf(family);
    g.drawImage(wood,wood.width*.13,row*wood.height*.20,wood.width*.73,wood.height*.30,panel.x,panel.y,panel.w,panel.h);g.restore();
    colourRect(g,face,open?'#bd8b4930':'#160f0c50',s*.03);
    const mid=b.x+b.w/2;
    engrave(g,family.name,mid,face.y+face.h*.34,s*.125,open?'#fff0c8':'#d6c3a0');
    brassPull(g,mid,face.y+face.h*.65,b.w*.38,s,open);
    if(open){
      const lip=innerRect(face,s*.021);
      line(g,lip.x,lip.y+s*.035,lip.x,lip.y+lip.h-s*.035,'#c7a674a3',s*.014);
    }
  }
  function paintHousing(g,r){
    const s=view.tile,tray=trayBox(r),depth=recessProjection(chestRim);
    const unit=s/120,cut=chestBevel();
    const panel=innerRect(r,s*.032);
    paintWalnutThickness(g,r,depth,unit,cut,paintJoineryStock);
    paintWalnutRim(g,r,panel,unit,cut,paintJoineryStock);
    g.save();rectPath(g,panel,cut*.48);g.clip();paintJoineryStock(g,panel.x,panel.y,panel.w,panel.h);g.restore();
    // La caja abierta deja ver el fondo al retirar la bandeja.
    colourRect(g,tray,'#251e18',s*.045);
    const well=g.createLinearGradient(tray.x,0,tray.x+tray.w,0);
    well.addColorStop(0,'#181410');well.addColorStop(.65,'#30271d');well.addColorStop(1,'#493724');
    colourRect(g,innerRect(tray,s*.014),well,s*.035);
    const bays=compartments(r);
    paintClothRecess(g,clippedCorners(bays.rest,s*.056),chestDepth,equipmentFelt,brownClothEdge);
    const chute={...lifeFelt,lining:[52,36,32],shadow:'#160f0c'};
    paintClothRecess(g,clippedCorners(bays.discard,s*.095),.28,chute,brownClothEdge);
    for(const [bay,title] of [[bays.rest,'Reposo'],[bays.discard,'Descarte']])
      engrave(g,title,bay.x+bay.w/2,r.y+r.h*.962,s*.105,'#cfb793');
    for(const {family,r:b} of shelfHandles(r))drawerFront(g,b,family,s);
    engrave(g,'Dados',r.x+r.w*.136,r.y+s*.156,s*.125,'#ddb98b');
  }
  function paintInsert(g,r,slots){
    const s=view.tile,tray=trayBox(r),lining=innerRect(tray,s*.034);
    paintWoodMount(g,innerRect(tray,s*.009),s*.013,s*.006);
    g.save();rectPath(g,lining,s*.042);g.clip();
    paintLinedFloor(g,{x:lining.x,y:lining.y,width:lining.w,height:lining.h},dyedLining(drawer.cloth),drawer.cloth.shadow);
    g.restore();
    for(const {d,p,zone} of slots){
      paintClothRecess(g,p.mouth,p.depth,drawer.cloth,drawer.edge);
      const x=zone.x+zone.w/2,y=zone.y+zone.h*.84;
      engrave(g,'D'+d.sides,x,y,s*.112,'#dfcfab');
    }
  }
  function finishLayer(r,height,dpi,paint){
    const paper=document.createElement('canvas');
    paper.width=Math.ceil(r.w*dpi);paper.height=Math.ceil(height*dpi);
    const g=paper.getContext('2d');g.scale(dpi,dpi);g.translate(-r.x,-r.y);paint(g);
    return paper;
  }
  function paintChest(r,slots){
    const s=view.tile,tray=trayBox(r),h=r.h+recessProjection(chestRim)+2;
    const dpi=tableTextureDpi(r.w,h,1500000);
    const surfaceKey=[r.w,r.h,view.portrait,drawer.id,dpi,!!feltArt].join('/');
    if(woodwork?.key!==surfaceKey){
      woodwork={key:surfaceKey,image:finishLayer(r,h,dpi,g=>paintHousing(g,r))};
    }
    const key=surfaceKey+'/'+slots.map(({d})=>d.value).join('/');
    if(insert?.key!==key)insert={key,image:finishLayer(tray,tray.h,dpi,g=>paintInsert(g,r,slots))};
    ctx.save();ctx.shadowColor='#170e0bc4';
    const pixelScale=Math.abs(ctx.getTransform().a);
    ctx.shadowBlur=pixelScale*s*(.09+lift*.21);
    ctx.shadowOffsetX=pixelScale*s*lift*.40;
    ctx.shadowOffsetY=pixelScale*(s*.054+recessProjection(lift)+s*view.q*lift*.38);
    ctx.drawImage(woodwork.image,r.x,r.y,woodwork.image.width/dpi,woodwork.image.height/dpi);ctx.restore();
    ctx.save();rectPath(ctx,tray,s*.036);ctx.clip();
    if(transition){
      const t=clamp(transition.age/.38,0,1);
      ctx.translate(-tray.w*ease(t<.5?t*2:2-2*t),0);
    }
    ctx.drawImage(insert.image,tray.x,tray.y,insert.image.width/dpi,insert.image.height/dpi);
    for(const slot of slots){
      const pose=samplePose(slot);if(!pose)continue;
      paintSampleShadow(ctx,slot,pose);
      if(transition)paintPocketDie(ctx,slot.d,pose,slot.p);
    }
    ctx.restore();
  }
  function samplePose({d,p}){
    const age=d.refill==null?1:elapsed-d.refill;
    if(age<.18)return null;
    return age<.43?{...p,z:p.z-(1-ease((age-.18)/.25))*chestDepth}:p;
  }
  function paintSampleShadow(g,{d,p,zone},pose){
    const dpi=tableTextureDpi(zone.w,zone.h,256*256);
    function ink(layer){
      const at=project(p.x,p.y,p.rim),z=pose.z-p.rim,q=feltAttitude(d.sides,pose.q,true);
      // Solo el interior recibe la sombra profunda. El paño exterior llega al labio.
      layer.save();trace(layer,p.mouth);layer.rect(zone.x,zone.y,zone.w,zone.h);layer.clip('evenodd');
      layer.globalAlpha*=.60;drawFeltShadow(layer,d,q,at,z);layer.restore();
      layer.save();trace(layer,p.mouth);layer.clip();
      drawFeltShadow(layer,d,q,{x:at.x,y:at.y+recessProjection(p.depth)},z+p.depth);layer.restore();
    }
    if(pose!==p){ink(g);return;}
    const key=[view.tile,view.portrait,zone.w,zone.h,d.value,dpi].join('/');
    if(d.pocketShade?.key!==key)d.pocketShade={key,image:finishLayer(zone,zone.h,dpi,ink)};
    const {image}=d.pocketShade;
    g.drawImage(image,zone.x,zone.y,image.width/dpi,image.height/dpi);
  }
  function drawOnTable(items){
    const r=box(),a=camaraMapa.table({x:0,y:0}),b=camaraMapa.table({x:view.w,y:view.height});
    if(r.x>b.x||r.x+r.w<a.x||r.y>b.y||r.y+r.h+view.tile*.25<a.y)return;
    const slots=chestSlots(r);
    items.push({depth:-Infinity,topZ:chestRim+lift,draw:()=>paintChest(r,slots)});
    if(!transition)for(const slot of slots){
      const {d,p}=slot,pose=samplePose(slot);
      if(!pose)continue;
      items.push({die:d,diePose:pose,sides:d.sides,radius:d.size,topZ:pose.z+d.size,
        depth:project(p.x,p.y).y+pose.z*view.tile*view.lift,
        draw:()=>paintPocketDie(ctx,d,pose,p)});
    }
    for(const v of discards){
      const b=compartments(r).discard,rim=chestRim+lift,p=v.body.position;
      items.push({depth:Infinity,draw:()=>{
        ctx.save();ctx.globalAlpha=clamp((p.z-rim+.58)/.44,0,1);
        paintPocketDie(ctx,v.d,{...p,q:v.body.quaternion},{mouth:clippedCorners(b,view.tile*.095),rim});ctx.restore();
      }});
    }
  }
  function changeDrawer(family){
    if(heldDie&&!heldDie.gathering||family===drawer||transition)return;
    if(reduced.matches)drawer=family;
    else transition={family,age:0,changed:false};
    audioStart();woodSound('slide',.41,0,1);announce('Cajón de '+family.name);visualDirty=true;
  }
  function takeFromChest(e){
    const p=point(e),r=box();
    if(!hits(r,p))return false;
    e.preventDefault();e.stopImmediatePropagation();
    if(transition)return true;
    const pick=chestSlots(r).find(({zone})=>hits(zone,p));
    if(pick){
      const client={x:e.clientX,y:e.clientY},d=newDie(pick.d.bankEntry);
      if(grab(d,client,e.pointerId,e.timeStamp,pick.p)){
        pick.d.refill=elapsed;
        liftDieFromPocket(heldDie,pick.p);
      }
      return true;
    }
    const handle=shelfHandles(r).find(h=>hits(h.r,p));
    if(handle){
      grip={id:e.pointerId,start:p,family:handle.family,original:drawer};
    }else{
      grip={id:e.pointerId,start:p,position:{...position}};
      dragTarget={...position,anchor:chestOffset()};
    }
    canvas.setPointerCapture(e.pointerId);audioStart();woodSound('lift',.32);
    canvas.style.cursor='grabbing';return true;
  }
  function moveChest(e){
    if(grip?.id!==e.pointerId)return;
    const p=point(e),s=view.tile;
    if(grip.family){
      const travel=(p.x-grip.start.x)/s;
      if(Math.abs(travel)>.045)grip.dragged=true;
      if(!reduced.matches&&grip.family!==grip.original&&grip.dragged){
        transition={family:grip.family,age:clamp(travel/.95,0,1)*.38,manual:true};
        drawer=transition.age>=.19?grip.family:grip.original;
        visualDirty=true;
      }
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    const r=box(),b=workspace();
    const homeX=r.x-position.x*s,homeY=r.y-position.y*s+recessProjection(lift);
    const next={
      x:clamp(grip.position.x+(p.x-grip.start.x)/s,(b.left-homeX+.06*s)/s,(b.right-homeX-r.w-.06*s)/s),
      y:clamp(grip.position.y+(p.y-grip.start.y)/s,(b.top-homeY+.06*s)/s,(b.bottom-homeY-r.h-.20*s)/s),
    };
    Object.assign(dragTarget,next);
    visualDirty=true;e.preventDefault();e.stopImmediatePropagation();
  }
  // Desplazamiento de la cara visible, en píxeles de mesa y antes de la cámara.
  function chestOffset(){
    return {x:position.x*view.tile,y:position.y*view.tile-recessProjection(lift)};
  }
  function relativeCenter(){
    const r=box();
    return {x:r.x+r.w/2-sheetBounds.x,y:r.y+r.h/2-sheetBounds.y};
  }
  function frontProfile(rect,cut,depth){
    const points=clippedCorners(rect,cut);
    for(let i=3;i<=6;i++)points[i].y+=depth;
    return points;
  }
  function fitSheet(frame,leaf){
    const unit=view.deskScale||1,depth=Math.max(1,recessProjection(.11));
    const parts=[frontProfile(frame,frameCorner*unit,depth)];
    // La prolongación cóncava se divide por los mismos hombros tallados en el nogal.
    const front=classFrameOutline(frame,unit).slice(4,-2),base=frame.y+frame.h+depth;
    for(let i=1;i<front.length;i++){
      const a=front[i-1],b=front[i];
      if(a.x-b.x>.001&&Math.max(a.y,b.y)+depth>base+.001)
        parts.push([{x:b.x,y:base},{x:a.x,y:base},{x:a.x,y:a.y+depth},{x:b.x,y:b.y+depth}]);
    }
    if(leaf?.w>0&&leaf.h>0){
      let deck=clippedCorners(sheetLeafBounds,unit*(masterPrototype?4:2));
      for(const side of [p=>p.x-leaf.x,p=>leaf.x+leaf.w-p.x,p=>p.y-leaf.y,p=>leaf.y+leaf.h-p.y])
        deck=clipHalfPlane(deck,side);
      if(deck.length>=3)parts.push(deck);
    }
    // El listón y la lengüeta son dos piezas convexas del mismo frente.
    // Conservar sus hombros libres permite arrimar el estuche al bisel visible.
    const lip=drawerFrontGeometry(localBox(drawerHandle.parentElement),localBox(drawerHandle),unit);
    const rail=[...lip.top.slice(0,2),...lip.top.slice(-2),...lip.bottom];
    parts.push(rail.map(lip.toTable),lip.top.slice(2,-2).map(lip.toTable));
    const r=box(),chest=frontProfile({x:-r.w/2,y:-r.h/2,w:r.w,h:r.h},chestBevel(),recessProjection(chestRim));
    // Con el estuche de canto contra la ficha basta barrer su centro contra
    // estas regiones convexas. Los biseles y ambas caras frontales están incluidos.
    contactRegions=parts.map(part=>{
      const hull=convexContour(part.flatMap(a=>chest.map(b=>({x:a.x-frame.x-b.x,y:a.y-frame.y-b.y}))));
      return hull.map((a,i)=>{
        const b=hull[(i+1)%hull.length],length=distance(a,b);
        const nx=(b.y-a.y)/length,ny=(a.x-b.x)/length;
        return {nx,ny,limit:nx*a.x+ny*a.y+.001*view.tile};
      });
    });
    separateChest(relativeCenter());
  }
  function crossing(region,from,dx,dy){
    let enter=-Infinity,leave=Infinity,normal=null;
    for(const face of region){
      const room=face.limit-face.nx*from.x-face.ny*from.y,speed=face.nx*dx+face.ny*dy;
      if(Math.abs(speed)<1e-10){if(room<=0)return null;continue;}
      const t=room/speed;
      if(speed>0)leave=Math.min(leave,t);
      else if(t>enter){enter=t;normal=face;}
      if(enter>=leave)return null;
    }
    return {enter,leave,normal};
  }
  function separateChest(from){
    // Un cambio de huella o el redondeo de un apoyo pueden dejar el centro
    // dentro del contorno. El barrido de entrada requiere un origen libre.
    if(!contactRegions.some(region=>region.every(f=>f.nx*from.x+f.ny*from.y<f.limit)))return;
    const s=view.tile,bounds=workspace(),r=box(),exits=[];
    for(const axis of ['x','y']){
      const intervals=contactRegions.map(region=>crossing(region,from,axis==='x'?1:0,axis==='y'?1:0))
        .filter(Boolean).sort((a,b)=>a.enter-b.enter);
      let start=0,end=-Infinity;
      for(const {enter,leave} of intervals){
        if(enter>end){if(start<0&&end>0)break;start=enter;}
        end=Math.max(end,leave);
      }
      if(start>=0||end<=0)continue;
      for(const shift of [start-.03,end+.03]){
        const next=(axis==='x'?r.x:r.y+recessProjection(lift))+shift;
        if(axis==='x'?next>=bounds.left&&next+r.w<=bounds.right:next>=bounds.top&&next+r.h<=bounds.bottom)
          exits.push({axis,shift});
      }
    }
    exits.sort((a,b)=>Math.abs(a.shift)-Math.abs(b.shift));
    if(exits.length){
      position[exits[0].axis]+=exits[0].shift/s;
      if(dragTarget)dragTarget.anchor=chestOffset();
      visualDirty=true;
    }
  }
  function slideChest(from,dx,dy,woodFriction=false){
    if(!sheetBounds||document.body.dataset.mostrador==='libre')return {x:dx,y:dy};
    const p={...from};
    for(let pass=0;pass<3&&Math.abs(dx)+Math.abs(dy)>.00001;pass++){
      let first=1,normal=null;
      for(const region of contactRegions){
        const hit=crossing(region,p,dx,dy);
        if(hit&&hit.leave>0&&hit.enter>=-1e-7&&hit.enter<first){first=Math.max(0,hit.enter);normal=hit.normal;}
      }
      const travel=normal?Math.max(0,first-.0001/Math.hypot(dx,dy)):first;
      p.x+=dx*travel;p.y+=dy*travel;
      if(!normal)break;
      const into=dx*normal.nx+dy*normal.ny;
      dx=(dx-into*normal.nx)*(1-first);dy=(dy-into*normal.ny)*(1-first);
      // En un bisel, la presión frontal no debe convertirse en un patinazo
      // lateral. En un tramo recto la mano puede seguir libremente el canto.
      if(woodFriction&&Math.min(Math.abs(normal.nx),Math.abs(normal.ny))>.05){
        const along=Math.hypot(dx,dy);
        const slip=along?Math.max(0,1-Math.abs(into)*(1-first)/along):0;
        dx*=slip;dy*=slip;
      }
    }
    return {x:p.x-from.x,y:p.y-from.y};
  }
  function limitSheet(x,y,height=classFrame.height){
    if(!sheetBounds)return {x,y};
    const s=view.tile,rise=recessProjection(height-classFrame.height);
    const delta=slideChest(relativeCenter(),(classFrame.x-x)*s,(classFrame.y-y)*s+rise,true);
    return {x:classFrame.x-delta.x/s,y:classFrame.y+(rise-delta.y)/s};
  }
  function moveHousing(dt,nextLift){
    const s=view.tile,current=chestOffset(),rise=recessProjection(nextLift-lift);
    const from=sheetBounds?relativeCenter():{x:0,y:0};
    let dx=0,dy=-rise;
    if(dragTarget){
      const a=dragTarget.anchor,ax=a.x-current.x,ay=a.y-current.y;
      const wx=dragTarget.x*s-a.x,wy=dragTarget.y*s-recessProjection(nextLift)-a.y;
      // Mientras el ratón presiona, resuelve el destino desde el último punto
      // libre. Reaplicar la fuerza desde el bisel en cada evento lo hacía vibrar.
      const goal=slideChest({x:from.x+ax,y:from.y+ay},wx,wy,true);
      dx=ax+goal.x;dy=ay+goal.y;
      if(Math.hypot(goal.x-wx,goal.y-wy)<.001)dragTarget.anchor=current;
    }
    const speed=Math.min(1,18*s*dt/(Math.hypot(dx,dy)||1));
    const delta=slideChest(from,dx*speed,dy*speed);
    position.x+=delta.x/s;position.y+=(delta.y+rise)/s;lift=nextLift;
    if(!grip?.position&&nextLift===0&&speed===1)dragTarget=null;
    if(Math.abs(delta.x)+Math.abs(delta.y)+Math.abs(rise)>.00001)visualDirty=true;
  }
  function releaseChest(e){
    if(grip?.id!==e.pointerId)return;
    const handle=grip;grip=null;
    if(e.type==='pointercancel')dragTarget=null;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    canvas.style.cursor='grab';visualDirty=true;
    if(handle.family){
      const commit=e.type==='pointerup'&&(!handle.dragged||(point(e).x-handle.start.x)>.16*view.tile);
      if(transition?.manual){
        if(commit){transition.manual=false;transition.changed=drawer===handle.family;woodSound('slide',.4);announce('Cajón de '+handle.family.name);}
        else{drawer=handle.original;transition=null;}
      }else if(commit)changeDrawer(handle.family);
    }else woodSound('set',.34);
  }
  function advanceChest(dt){
    const target=grip?.position ? .145 : 0;
    const error=target-lift;
    let next=target;
    if(Math.abs(error)+Math.abs(liftVelocity)>.0005){
      liftVelocity+=(error*250-liftVelocity*26)*dt;
      next=Math.max(0,lift+liftVelocity*dt);
    }else liftVelocity=0;
    const movingHousing=dragTarget||next!==lift;
    if((movingHousing||classFrame.target)&&sheetBounds&&!supportsDirty)separateChest(relativeCenter());
    if(frameLayout&&movingHousing)moveHousing(dt,next);
    for(let i=discards.length-1;i>=0;i--){
      const v=discards[i];v.t+=dt;
      // La boca recoge el impulso lateral y guía el dado en vertical bajo el labio.
      const dest=chuteCenter(),remaining=Math.max(0,1-v.t/v.entryTime)**2;
      v.body.position.x=dest.x+v.offset.x*remaining;
      v.body.position.y=dest.y+v.offset.y*remaining;
      if(v.body.position.z<chestRim+lift-.60||v.t>1){removeBody(v.body);discards.splice(i,1);}
    }
    if(!transition||transition.manual)return;
    transition.age+=dt;
    if(!transition.changed&&transition.age>=.19){
      drawer=transition.family;transition.changed=true;
    }
    if(transition.age>=.38)transition=null;
    visualDirty=true;
  }
  function screenCenter(r,z){
    return ground(r.x+r.w/2,r.y+r.h/2+recessProjection(z));
  }
  function boardBody(name){
    const b=new C.Body({type:C.Body.KINEMATIC,material:woodMaterial,collisionFilterGroup:16,collisionFilterMask:1});
    b.tableRole=name;return b;
  }
  function moveBoardBody(world,body,center,dt){
    if(!body.world){
      body.position.set(center.x,center.y,lift);world.addBody(body);
    }
    body.velocity.set((center.x-body.position.x)/dt,(center.y-body.position.y)/dt,(lift-body.position.z)/dt);
    body.aabbNeedsUpdate=true;
  }
  function physics(world,dt){
    if(!view.tile)return;
    const r=box(),slots=chestSlots(),center=screenCenter(r,chestRim+lift),s=view.tile;
    const base={...r,y:r.y+recessProjection(lift)};
    const signature=[view.portrait,drawer.id,!!transition,r.w/s,r.h/(s*view.q),...slots.map(({d})=>d.value)].join('/');
    if(!chassis||chassis.world!==world||signature!==chestKey){
      removeBody(chassis);chassis=boardBody('Estuche');
      const floor=chestRim-chestDepth;
      const perimeter=convexContour(pocketOnFrame(clippedCorners(base,chestBevel()),chestRim,0,center).mouth);
      chassis.addShape(solidPrism(perimeter,floor),vec(0,0,floor/2));
      const wells=transition?[]:slots.map(({p})=>pocketOnFrame(p.mouth,p.rim,p.depth,center).mouth);
      for(const basin of Object.values(compartments(base))){
        wells.push(pocketOnFrame(clippedCorners(basin,s*.056),chestRim,chestDepth,center).mouth);
      }
      fillSocketDeck(chassis,cardBox(perimeter),wells,chestRim,chestDepth,perimeter);
      chestKey=signature;
    }
    moveBoardBody(world,chassis,center,dt);
    const wanted=new Set();
    for(const slot of slots){
      const {d,p}=slot;
      if(elapsed-d.refill<.43||transition)continue;
      const b=d.body;
      if(b.type!==C.Body.KINEMATIC){
        b.type=C.Body.KINEMATIC;b.collisionFilterGroup=8;b.collisionFilterMask=1;b.updateMassProperties();
      }
      b.position.set(p.x,p.y,p.z);b.quaternion.copy(p.q);b.velocity.setZero();b.angularVelocity.setZero();b.aabbNeedsUpdate=true;
      if(!b.world)world.addBody(b);
      wanted.add(b);
    }
    for(const b of shelfBodies)if(!wanted.has(b)&&b.type===C.Body.KINEMATIC)removeBody(b);
    shelfBodies.clear();for(const b of wanted)shelfBodies.add(b);
    if(!masterPrototype)return;
    if(!classFrame.body||document.body.dataset.mostrador==='libre'){
      for(const b of parkedBodies.values())removeBody(b);
      parkedBodies.clear();return;
    }
    tallarReserva(classFrame.body);
    const present=new Set();
    for(const i of room.reserved){
      const d=looseDice[i];
      if(!d||heldDie?.source===d||piezasDirigidas.lanzandoAccion(i)||direccion.ocultarDado(d))continue;
      syncParkedDie(world,d,seatPose(i),present);
    }
    for(const [d,b] of parkedBodies)if(!present.has(d)){removeBody(b);parkedBodies.delete(d);}
  }
  function syncParkedDie(world,d,pose,present){
    let b=parkedBodies.get(d);
    if(!b){
      b=new C.Body({type:C.Body.KINEMATIC,material:dieMaterial,collisionFilterGroup:8,collisionFilterMask:1});
      const {vertices,faces}=d.body.shapes[0];
      b.addShape(new C.ConvexPolyhedron({vertices:vertices.map(v=>v.clone()),faces:faces.map(f=>[...f])}));
      b.tableRole='Dado en el paño';
      b.addEventListener('collide',e=>reserveCloth.impactFromTable(d.index,e.contact,b,e.body));
      parkedBodies.set(d,b);
    }
    b.position.set(pose.x,pose.y,pose.z);b.quaternion.copy(pose.q);b.aabbNeedsUpdate=true;
    if(b.world!==world){removeBody(b);world.addBody(b);}
    present.add(d);
  }
  function tallarReserva(frame){
    const origin=frameRestCenter(classFrame.x,classFrame.y);
    const half=frame.shapes[0].halfExtents,depth=reserveMaxDepth,top=.055;
    const bed=reserveBed();
    const pockets=[pocketOnFrame(bed.mouth,bed.rim,bed.depth,origin)].concat(frame.equipmentWells||[])
      .filter(p=>p.mouth.every(v=>Math.abs(v.x)<=half.x&&Math.abs(v.y)<=half.y));
    const holes=pockets.map(p=>p.mouth);
    const key=[half.x,half.y,...pockets.map(p=>p.depth),...holes.flatMap(h=>h.flatMap(p=>[p.x,p.y]))]
      .map(n=>Math.round(n*10000)).join('/');
    if(key===frame.reserveDeckKey)return;
    frame.reserveDeckKey=key;
    for(const shape of frame.reserveDeck||[])frame.removeShape(shape);
    // Los dados y las tablillas comparten la superficie recortada del mismo cuerpo.
    const shapes=fillSocketDeck(frame,{left:-half.x,right:half.x,top:-half.y,bottom:half.y},holes,top,depth);
    for(let i=0;i<holes.length;i++){
      const rise=depth-pockets[i].depth;
      if(rise<.0001)continue;
      const r=cardBox(holes[i]);
      const floor=new C.Box(vec(r.width/2,r.height/2,rise/2));
      frame.addShape(floor,vec(r.x+r.width/2,r.y+r.height/2,top-depth+rise/2));
      shapes.push(floor);
    }
    frame.reserveDeck=shapes;
  }
  function start(){
    canvas.addEventListener('pointermove',moveChest,true);
    for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,releaseChest,true);
    visualDirty=true;
  }
  function summary(){
    const r=box();
    return {estuche:{cambiando:!!transition,...screenPoint(r),ancho:r.w*tableMagnification(),alto:r.h*tableMagnification(),
        cajones:shelfHandles(r).map(({family,r:b})=>({id:family.id,screen:screenPoint({x:b.x+b.w/2,y:b.y+b.h/2})})),
        reposo:bayCenter('rest'),descarte:bayCenter('discard'),
        muestras:chestSlots().map(({d,p})=>({id:d.bankEntry.key,screen:tableScreen(p.x,p.y,p.z)}))},familia:drawer.id,
      consumiendo:discards.length};
  }
  function remoteDiscard(d){
    if(consumed.has(d.directedId))return;
    consume(d,{...chuteCenter(),z:chestRim+lift+restingHeight(d,d.body.quaternion)+.22,q:d.body.quaternion});
  }
  function restClient(){
    const at=bayCenter('rest'),r=canvas.getBoundingClientRect();return {x:r.x+at.x,y:r.y+at.y};
  }
  function bayCenter(key){
    const b=compartments()[key];return screenPoint({x:b.x+b.w/2,y:b.y+b.h/2});
  }
  return {start,recoger,soltar,returnLoan,indicar,prepareHandful,continueHandful,nuevaMesa,anchor,location,area,follow,limitSheet,remoteDiscard,restClient,height:()=>chestRim+lift,
    originFor:event=>departures.get(event),oculto:id=>consumed.has(id),
    drawOnTable,box,workspace,at:p=>!!area(p),paso:advanceChest,physics,tallarReserva,fitSheet,
    enMovimiento:()=>!!transition||!!grip||!!dragTarget||lift>.0001||discards.length>0||[...specimens.values()].some(d=>elapsed-d.refill<.45),summary};
})();
