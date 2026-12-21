// La lectura del Barrido sucede en las peanas y en las caras físicas del patio.
function addSweepActors(items){
  const other=sweep.foes[1-sweep.active];
  if(other.hp){
    const p=sweepOtherPose(),topZ=.14*sizes.foe;
    paintUnderClassFrame({topZ,draw:()=>shadow(p,1,'otherFoe')});
    addTablePawn(items,p,'foe',1,portraits.foe,'otherFoe',0,false);
  }
}
function sweepPlate(r,fill,edge,cut=4){
  const {x,y,w,h}=r;ctx.beginPath();ctx.moveTo(x+cut,y);ctx.lineTo(x+w-cut,y);
  ctx.lineTo(x+w,y+cut);ctx.lineTo(x+w,y+h-cut);ctx.lineTo(x+w-cut,y+h);ctx.lineTo(x+cut,y+h);
  ctx.lineTo(x,y+h-cut);ctx.lineTo(x,y+cut);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1;ctx.stroke();}
}
function inkSweep(text,x,y,size,color,align='center'){
  ctx.font='600 '+size+'px "Cinzel de clase", Georgia, serif';ctx.textAlign=align;ctx.textBaseline='middle';
  ctx.fillStyle=color;ctx.fillText(text,x,y);
}
function paintSweepTokens(){
  const carrying=heldDie?.kind==='strike'||heldDie?.kind==='stock'&&benchOwnTurn();
  const hovered=carrying?sweepFoeAt(sweepTargetAt(tablePoint(heldDie.latest))):null;
  const markedIds=sweep.attack?sweep.attack.results.map(r=>sweepRecipient(r,sweep.attack.results,freeSweepCriticals)):[...sweep.pledges.values()];
  const eligible=carrying?sweepEligible():[];
  for(const f of sweep.foes){
    const hp=f.id===sweep.active?health:f.hp;
    const outcome=['turn','roundEnd','over'].includes(room.phase)?sweep.last.find(g=>g.id===f.id):null;
    if(!hp&&!outcome)continue;
    const p=sweepTokenPoint(f),r=view.tile*radius*sizes.foe,h=r*view.q;
    const marked=markedIds.includes(f.id),hot=hovered?.id===f.id&&eligible.includes(f.id);
    ctx.save();ctx.lineWidth=hot?3:marked?2:1.5;ctx.strokeStyle=f.color;
    if(hp){ctx.beginPath();ctx.ellipse(p.x,p.y+1,r+2,h+2,0,marked||hot?0:.08*Math.PI,marked||hot?tau:.92*Math.PI);ctx.stroke();}
    if(hp&&(hot||sweep.pulse?.id===f.id)){
      const t=sweep.pulse?.id===f.id?sweep.pulse.age/.34:0;
      ctx.save();ctx.globalAlpha=hot?.85:1-t;ctx.strokeStyle='#f5dea3';ctx.lineWidth=hot?2:1.6;
      ctx.beginPath();ctx.ellipse(p.x,p.y+1,r+4+t*6,h+4+t*5,0,0,tau);ctx.stroke();ctx.restore();
    }
    const font=clamp(view.tile*.109,11,16),label=f.name+'  '+hp+'/5';
    ctx.font='600 '+font+'px "Cinzel de clase", Georgia, serif';
    const w=ctx.measureText(label).width+15,lh=font+7;
    const x=clamp(p.x-w/2,view.left+2,view.left+view.cols*view.tile-w-2),y=clamp(p.y-h-lh-4,view.top+1,view.top+view.rows*view.tile*view.q-lh);
    sweepPlate({x,y,w,h:lh},'#272923f2',marked||hot?f.color:'#736851',3);
    inkSweep(label,x+w/2,y+lh/2+1,font,'#f2e5c9');
    if(outcome){
      const detail=outcome.damage?'−'+outcome.damage+' Vida':'Sin daño';
      ctx.font='bold '+font+'px Georgia';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#292720';
      ctx.strokeText(detail,p.x,p.y+h+11);ctx.fillStyle=outcome.damage?'#f4c29c':'#e2dcc4';ctx.fillText(detail,p.x,p.y+h+11);
    }
    ctx.restore();
  }
}
function paintSweep(){
  paintSweepTokens();
  if(!sweep.attack)return;
  const offered=sweep.attack.offeredCritical;
  for(const r of sweep.attack.results){
    const loose=r.origin!=='Acción'&&r.target==null&&sweepStrikeId(r,freeSweepCriticals)===r.id;
    if((!loose&&r.id!==offered)||heldModelFor(r.die))continue;
    const v=diePose(r.die),p=project(v.x,v.y),rad=Math.max(9,view.tile*r.die.size*1.22);
    ctx.save();ctx.lineWidth=1.5;ctx.strokeStyle='#e0c799bc';
    for(const start of [.14,1.14]){
      ctx.beginPath();ctx.ellipse(p.x,p.y+1,rad,rad*view.q,0,start*Math.PI,(start+.64)*Math.PI);ctx.stroke();
    }
    ctx.restore();
  }
}
function stepSweep(dt){
  if(sweep.attack?.impactAt!=null&&elapsed>=sweep.attack.impactAt)startSweepImpact();
  if(sweep.pulse&&(sweep.pulse.age+=dt)>=.34)sweep.pulse=null;
}
function sweepMoving(){return sweep&&(!!sweep.pulse||sweep.attack?.impactAt!=null);}
if(sweepVariant)canvas.addEventListener('keydown',e=>{
  if(!ready||!sweep||e.altKey||e.ctrlKey||e.metaKey||heldDie?.id!=null)return;
  const number=['1','2'].includes(e.key),a=sweep.attack;
  if(a&&['ArrowLeft','ArrowRight'].includes(e.key)&&(!heldDie||heldDie.kind==='strike')){
    const roots=sweepLooseResults();if(!roots.length)return;
    const sign=e.key==='ArrowRight'?1:-1,old=roots.findIndex(r=>r.id===heldDie?.index);
    if(heldDie)cancelHand();
    if(!sweep.attack)return;
    const r=roots[(old<0?(sign===1?0:roots.length-1):(old+sign+roots.length)%roots.length)];
    const p=screenOfDie(r.die),bounds=canvas.getBoundingClientRect();
    pick('golpe'+r.id,{x:p.x+bounds.left,y:p.y+bounds.top},null,true);
    if(heldDie){heldDie.keyboard=true;announce(r.origin+' · '+r.value+'. Pulsa 1 para Mella o 2 para Bronce.');}
  }else if(a&&number&&heldDie?.kind==='strike'){
    const h=heldDie,f=sweep.foes[Number(e.key)-1],p=sweepTokenPoint(f),bounds=canvas.getBoundingClientRect();
    clearHand();placeSweepResult(h,{x:p.x+bounds.left,y:p.y+bounds.top});
  }else if(!heldDie&&room.phase==='turn'&&benchOwnTurn()&&number){
    const f=sweep.foes[Number(e.key)-1];if(f.hp){focusSweepFoe(f.id);benchNote('Siguiente dado de acción sobre '+f.name+'.');}
  }else return;
  e.preventDefault();e.stopImmediatePropagation();
},true);
