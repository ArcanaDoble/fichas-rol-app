// Banco de foley recortado de Casino Audio, de Kenney (CC0).
// Veinte tomas de 180 ms. Cada contacto usa su propio ataque y su propia cola.
const dieTakes={felt:[0,4],stone:[4,4],dice:[8,5],rub:[13,4],wood:[17,3]};
const dieVoices=new Set(),lastTake={};
let audioCtx,soundOn=true,dieBank,bankLoading,dieBus,noiseSeed=753953;
function varied(){
  noiseSeed=(Math.imul(noiseSeed,1664525)+1013904223)>>>0;
  return noiseSeed/4294967296;
}
function audioStart(){
  if(!soundOn)return;
  try{
    audioCtx ||= new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
    if(audioCtx.state!=='running')audioCtx.resume().catch(()=>{});
    if(!dieBus){
      dieBus=audioCtx.createGain();
      const limiter=audioCtx.createDynamicsCompressor();
      limiter.threshold.value=-7;limiter.knee.value=5;limiter.ratio.value=8;
      limiter.attack.value=.002;limiter.release.value=.08;
      dieBus.connect(limiter).connect(audioCtx.destination);
    }
    if(!dieBank&&!bankLoading){
      const bytes=Uint8Array.from(atob(assets.foley.split(',')[1]),c=>c.charCodeAt(0));
      bankLoading=audioCtx.decodeAudioData(bytes.buffer).then(b=>{dieBank=b;}).catch(()=>{bankLoading=null;});
    }
  }catch{}
}
function diceAudible(){
  return soundOn&&dieBank&&audioCtx?.state==='running'&&!document.hidden;
}
function hushDice(){
  for(const src of dieVoices)src.stop();
  dieVoices.clear();
}
function bindSoundButton(onEnable,onSilence){
  const btn=document.getElementById('audio');
  const silence=()=>{hushDice();onSilence?.();};
  btn.onclick=()=>{
    soundOn=!soundOn;
    const label=soundOn?'Silenciar sonido':'Activar sonido';
    btn.setAttribute('aria-pressed',String(soundOn));btn.setAttribute('aria-label',label);btn.title=label;
    if(soundOn){audioStart();onEnable?.();}else silence();
  };
  document.addEventListener('pointerup',()=>{if(audioCtx&&audioCtx.state!=='running')audioStart();},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();});
}
function soundOfDie(kind,strength,die,other,pan,when,substrate=kind){
  if(!diceAudible()||strength<=0||dieVoices.size>=24)return;
  const [first,count]=dieTakes[kind],last=lastTake[kind];
  const choice=last==null?Math.floor(varied()*count):(last+1+Math.floor(varied()*(count-1)))%count;
  lastTake[kind]=choice;
  const hardness={ivory:.94,amber:.91,rust:1.07,steel:1.16,obsidian:1.08,lapis:1.04,carnelian:1.03,jade:1.02,critical:1.08};
  const toneOf=b=>(hardness[b.dieFinish]||1)/Math.pow(b.dieRadius||1,.26);
  const pitch=other?Math.sqrt(toneOf(die)*toneOf(other)):toneOf(die);
  const rubbing=kind==='rub',force=1-Math.exp(-strength*(rubbing?1.65:1.04));
  const rate=(rubbing?.78+.31*force:.92+.12*force)*pitch*(.94+.12*varied());
  const level=rubbing?.021+.155*force:.025+.91*force**1.15;
  const cut=rubbing?(substrate==='felt'?2100:substrate==='dice'?5400:3900):kind==='felt'?3350:kind==='wood'?5700:kind==='stone'?8700:14000;
  const src=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();
  src.buffer=dieBank;src.playbackRate.value=rate;
  filter.type='lowpass';filter.Q.value=.58;filter.frequency.value=Math.min(18000,cut*(.42+.76*force)*pitch);
  const t=Math.max(audioCtx.currentTime,when??audioCtx.currentTime);
  const duration=(rubbing?.061+.070*force:.158)/rate;
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(level,t+(rubbing?.009:.0006));
  gain.gain.setValueAtTime(level,t+duration*(rubbing?.57:.76));
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  src.connect(filter).connect(gain);
  const stereo=audioCtx.createStereoPanner?.();
  if(stereo){stereo.pan.value=Math.max(-.68,Math.min(.68,pan));gain.connect(stereo).connect(dieBus);}
  else gain.connect(dieBus);
  dieVoices.add(src);
  src.onended=()=>{dieVoices.delete(src);src.disconnect();filter.disconnect();gain.disconnect();stereo?.disconnect();};
  src.start(t,(first+choice)*.18+(rubbing?varied()*.020:0));src.stop(t+duration);
}

// Leemos el movimiento en el punto de contacto antes de que el solver lo frene.
// Una cara puede generar varias ecuaciones en un paso, pero solo un impacto.
function listenToDice(world,surface,unitRadius,panAt){
  const scale=1/Math.sqrt(-world.gravity.z*unitRadius),history=new Map();
  const va=vec(0,0,0),vb=vec(0,0,0);
  let offset=null;
  world.solver.contactSound=(contacts,time,dt)=>{
    const compartido=typeof partidaDirigida!=='undefined'&&partidaDirigida&&!!flight;
    if(!diceAudible()&&!compartido){history.clear();offset=null;return;}
    const hits=new Map(),now=audioCtx?.currentTime??performance.now()/1000;
    if(offset===null||Math.abs(time+offset-now)>.045)offset=now+.008-time;
    const when=Math.min(now+.035,Math.max(now,time+offset));
    for(const c of contacts){
      const {bi:a,bj:b,ni:n}=c;
      if(!c.enabled||(a.sleepState===C.Body.SLEEPING||a.type===C.Body.STATIC)&&(b.sleepState===C.Body.SLEEPING||b.type===C.Body.STATIC))continue;
      const die=a.material===dieMaterial?a:b,other=die===a?b:a;
      if(die.material!==dieMaterial)continue;
      // La carga adherida viaja en reposo respecto a su propia tablilla.
      const ride=die.tableDie?.cardRide;
      if(ride&&(ride.piece.body===other||other.tableDie?.cardRide?.piece===ride.piece))continue;
      a.angularVelocity.cross(c.ri,va);va.vadd(a.velocity,va);
      b.angularVelocity.cross(c.rj,vb);vb.vadd(b.velocity,vb);va.vsub(vb,va);
      const normal=va.dot(n),slip=Math.sqrt(Math.max(0,va.lengthSquared()-normal*normal))*scale;
      const otherShape=c.si.body===other?c.si:c.sj;
      const partner=otherShape.mountedDie?.body||other;
      const key=die.id<partner.id?die.id+'/'+partner.id:partner.id+'/'+die.id;
      let hit=hits.get(key);
      if(!hit){
        const kind=partner.material===dieMaterial?'dice':(other.material===railMaterial||other.material?.name==='tablilla')?'wood':surface;
        hit={die,other:kind==='dice'?partner:null,kind,normal:0,slip:0,pan:panAt(die.position),points:[]};
        hits.set(key,hit);
      }
      hit.points.push(c);
      hit.normal=Math.max(hit.normal,normal*scale);hit.slip=Math.max(hit.slip,slip);
    }
    for(const [key,past] of history)if(time-past.seen>.16)history.delete(key);
    if(!hits.size)return;
    return ()=>emitContacts(hits,time,dt,when,compartido);
  };
  function emitContacts(hits,time,dt,when,compartido){
    for(const [key,h] of hits){
      // El rozamiento necesita presión. Una pieza que acaba de levantarse puede
      // seguir en el listado de contactos un paso más sin transmitir fuerza.
      const force=h.points.reduce((sum,c)=>sum+Math.max(0,c.multiplier),0);
      const mass=h.other?1/(1/h.die.mass+1/h.other.mass):h.die.mass;
      const pressure=force/(-world.gravity.z*mass);
      if(pressure<.022)continue;
      h.normal=Math.min(h.normal,force*dt/mass*scale*1.5);
      h.slip*=Math.min(1,Math.sqrt(pressure));
      const prev=history.get(key)||{seen:-1,tap:-1,brush:-1,normal:0};
      const fresh=time-prev.seen>dt*1.6,threshold=h.kind==='dice'?.064:.10;
      const weight=Math.max(.65,Math.min(1.16,Math.pow(h.other?Math.min(h.die.mass,h.other.mass):h.die.mass,.14)));
      const attack=h.normal>threshold&&(fresh||h.normal>prev.normal*1.48+.055);
      if(attack&&time-prev.tap>.032){
        soundOfDie(h.kind,h.normal*weight,h.die,h.other,h.pan,when);
        if(compartido)direccion.anotarContacto(h.kind,h.normal*weight,h.die,h.other,h.kind);prev.tap=time;
      }
      if(h.slip>.105&&h.slip>h.normal*1.45&&time-prev.brush>.074&&time-prev.tap>.018){
        soundOfDie('rub',Math.min(1.5,h.slip)*weight,h.die,h.other,h.pan,when,h.kind);
        if(compartido)direccion.anotarContacto('rub',Math.min(1.5,h.slip)*weight,h.die,h.other,h.kind);prev.brush=time;
      }
      prev.seen=time;prev.normal=h.normal;history.set(key,prev);
    }
  }
}
