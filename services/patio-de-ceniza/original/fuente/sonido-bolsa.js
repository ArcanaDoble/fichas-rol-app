// Tomas de RPG Audio de Kenney (CC0), editadas en cinco celdas de medio segundo.
const bagTakes={cuero:0,pliegue:1,caida:2,moneda:3,monedas:4};
const bagVoices=new Set();
let bagBankReady,leatherTake=0;

function stopBagSounds(lidOnly=false){
  for(const voice of bagVoices){
    if(lidOnly&&!voice.lid)continue;
    bagVoices.delete(voice);
    if(!voice.source)continue;
    const now=audioCtx.currentTime;
    voice.gain.gain.setTargetAtTime(0,now,.004);
    voice.source.stop(now+.018);
  }
}

function playBagSound(kind,delay=0,level=.68){
  if(!soundOn||document.hidden)return;
  audioStart();
  if(!audioCtx||!dieBus)return;
  const start=audioCtx.currentTime+delay;
  const voice={lid:kind!=='moneda'&&kind!=='monedas'};
  bagVoices.add(voice);
  if(!bagBankReady){
    const data=Uint8Array.from(atob(assets.bagFoley.split(',')[1]),c=>c.charCodeAt(0));
    bagBankReady=audioCtx.decodeAudioData(data.buffer).catch(()=>{bagBankReady=null;return null;});
  }
  bagBankReady.then(buffer=>{
    if(!bagVoices.has(voice))return;
    if(!buffer||!soundOn||document.hidden||audioCtx.currentTime>start+.15){bagVoices.delete(voice);return;}
    const src=audioCtx.createBufferSource(),gain=audioCtx.createGain();
    voice.source=src;voice.gain=gain;src.buffer=buffer;
    src.playbackRate.value=.965+Math.random()*.07;gain.gain.value=level;
    src.connect(gain).connect(dieBus);
    src.onended=()=>{bagVoices.delete(voice);src.disconnect();gain.disconnect();};
    src.start(Math.max(start,audioCtx.currentTime),bagTakes[kind]*.5,.4);
  });
}

function soundBagLid(open,flap){
  stopBagSounds(true);
  if(!soundOn||document.hidden)return;
  if(open){
    playBagSound(leatherTake++%2?'pliegue':'cuero',reduced.matches?0:.032);
    return;
  }
  // La transición se acorta si el jugador suelta la pieza a media apertura.
  const fall=flap.getAnimations().find(a=>a.transitionProperty==='--bag-tip');
  const timing=fall?.effect.getComputedTiming();
  const contact=timing?(timing.delay+timing.activeDuration*.72)/1000:0;
  playBagSound('caida',contact,.66);
}
