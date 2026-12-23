const isGM=!location.pathname.toLowerCase().endsWith('/jugador.html');
document.body.dataset.role=isGM?'master':'player';
const stage=$('stage'), board=$('board'), selectedOutline=$('squares');
const geom={left:.30,top:.24,w:6.60,h:4.04}, artCache=new Map(), tokenCache=new Map();
const clean=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const cap=s=>s?s[0].toLocaleUpperCase('es')+s.slice(1):'';
const sizeName=n=>n===.5?'½ casilla':n+' × '+n;
const pieceBy=id=>table?.actors.find(a=>a.id===id);
const myPiece=()=>pieceBy(selected)||pieceBy('bran');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let table, revision=0, credentials, inviteURL='', catalog=[], selected, intent=null, drag=null;
let working=false, checking=false, updateNumber=0, pollTimer, noticeTimer, readyArt=false, painting=false;
let cell={x:0,y:0}, openAdjust=false, selectedFree=6, useCritical=false, lastHint='', connectionLost=false;
const newlyRolled=new Set(), shownRolls=new Set(), rolling=new Map();
function notice(msg){$('notice').textContent=msg;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,4100);}
function guide(msg){lastHint=msg;$('hint').textContent=msg;}
function position(x,y){
  return {left:100*(geom.left+x)/geom.w+'%',top:100*(geom.top+y*view.q)/geom.h+'%'};
}
function worldPoint(x,y){
  const r=stage.getBoundingClientRect();return {x:(x-r.left)/r.width*geom.w-geom.left,y:((y-r.top)/r.height*geom.h-geom.top)/view.q};
}
function onBoard(x,y){return x>=0&&x<columns&&y>=0&&y<view.rows;}
function byPosition(p){
  return [...table.actors].reverse().find(a=>{const n=Math.max(1,a.size);return p.x>=a.x&&p.x<a.x+n&&p.y>=a.y&&p.y<a.y+n;});
}
function boardPoint(a){const half=Math.max(a.size,1)/2;return {x:a.x+half,y:a.y+half};}
function paintBoard(){
  const r=stage.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,1.65);
  if(!r.width||!r.height)return;
  const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
  if(board.width===w&&board.height===h&&painting)return;
  board.width=w;board.height=h;ctx.setTransform(w/geom.w,0,0,h/geom.h,0,0);
  ctx.save();ctx.scale(1/128,1/128);paintTiles(ctx,geom.left*128,geom.top*128,128);ctx.restore();
  if(!painting)document.body.style.setProperty('--nogal','url("'+walnut().toDataURL('image/jpeg',.82)+'")');
  painting=true;
}
function portraitStamp(a){
  const role=a.kind==='hero'?'hero':'foe',key=role+a.art;
  if(tokenCache.has(key))return tokenCache.get(key);
  if(a.art&&!artCache.has(a.art)){
    artCache.set(a.art,null);
    readImage(a.art).then(img=>{artCache.set(a.art,portraitMedallion(img,a.kind==='hero'?.06:.5));tokenCache.delete(key);if(!drag&&table)paintPawns();}).catch(()=>{});
  }
  const tile=document.createElement('canvas');tile.width=256;tile.height=232;
  const ink=tile.getContext('2d'),s=280;
  portraits[role]=artCache.get(a.art);metalFaces[role]||=makeBezel(role==='foe');
  paintCoinMesh(ink,{o:{x:128,y:123},a:{x:s,y:0},b:{x:0,y:s*view.q},up:{x:0,y:-s*.48}},role,false);
  const image=tile.toDataURL();tokenCache.set(key,image);return image;
}
function paintPawns(){
  const list=$('pawns'), existing=new Map([...list.children].map(el=>[el.dataset.pawn,el]));
  for(const a of table.actors){
    let el=existing.get(a.id);
    if(!el){el=document.createElement('button');el.className='pawn';el.dataset.pawn=a.id;el.innerHTML='<img alt=""><span class="pawn-name"></span>';list.append(el);}
    existing.delete(a.id);
    const name=a.name+(a.hidden?' · En secreto':'')+(a.defeated?' · Caído':'');
    el.setAttribute('aria-label',name);el.classList.toggle('selected',a.id===selected);el.dataset.secret=!!a.hidden;el.dataset.dead=!!a.defeated;el.dataset.active=a.id===table.active;
    el.lastElementChild.textContent=name;
    const p=boardPoint(a);Object.assign(el.style,position(p.x,p.y),{width:100*.95*a.size/geom.w+'%',zIndex:String(1+Math.floor(a.y*3)+(selected===a.id?1:0))});
    const src=portraitStamp(a);if(el.firstElementChild.getAttribute('src')!==src)el.firstElementChild.src=src;
  }for(const el of existing.values())el.remove();
}
const finishFor=(sides,kind)=>kind==='hero'?({8:'jade',6:'ivory',4:'rust',10:'amber',12:'lapis',20:'obsidian'}[sides]):({4:'rust',6:'steel',8:'steel',10:'amber',12:'lapis',20:'obsidian'}[sides]);
const faceValue=(s,v)=>s===10?v%10:v;
function dieURL(s,finish,value){return readyArt?diePicture(s,finish,faceValue(s,value??s),true):'';}
function dieImg(s,finish,value){const url=dieURL(s,finish,value);return url?'<img alt="" src="'+url+'">':'<span>d'+s+'</span>';}
function readRoll(r){return r.name+' · '+r.label+' · d'+r.sides+' = '+r.value;}
function paintRolls(){
  const tray=$('table-dice'), prior=new Map([...tray.children].map(el=>[el.dataset.roll,el]));
  const dice=table.rolls.slice(-6), counts={};
  for(const r of dice){
    const owner=pieceBy(r.actor);
    const index=counts[r.actor]||0;counts[r.actor]=index+1;
    const center=owner?boardPoint(owner):{x:3,y:1.8};
    const x=r.x??clamp(center.x+.52+index%3*.40,.24,5.74),y=r.y??clamp(center.y+.42+Math.floor(index/3)*.45,.22,3.75);
    const finish=r.critical?'critical':r.label==='Acción'?finishFor(r.sides,'hero'):finishFor(r.sides,'enemy');
    let el=prior.get(r.id);prior.delete(r.id);
    if(!el){el=document.createElement('button');el.className='table-die';el.dataset.roll=r.id;tray.append(el);}
    Object.assign(el.style,position(x,y));el.title=readRoll(r);el.setAttribute('aria-label',el.title);
    if(readyArt&&!el.firstChild){
      el.innerHTML=dieImg(r.sides,finish,r.value);
      if(newlyRolled.has(r.id)&&!reduced.matches)rollAnimation(el,r,finish);
    }
  }
  for(const [id,el] of prior){rolling.delete(id);el.remove();}
  newlyRolled.clear();
}
function rollAnimation(el,r,finish){
  const tile=document.createElement('canvas');tile.width=tile.height=96;tile.setAttribute('aria-hidden','true');
  el.append(tile);el.firstElementChild.hidden=true;tile.style.cssText='display:block;width:clamp(28px,4vw,55px);height:auto';
  const g=tile.getContext('2d'),goal=dockedAttitude(r.sides,faceValue(r.sides,r.value)),eye=vec(0,.558,.83),axis=unit(vec(1,.55,.27));
  const animation={age:0,draw(dt){
    this.age+=dt;const t=Math.min(1,this.age/540),remain=1-t;
    const q=new C.Quaternion().setFromAxisAngle(axis,remain*remain*6.8).mult(goal),s=41;
    g.clearRect(0,0,96,96);drawPoly(g,r.sides,q,s,48,48,finish,v=>({x:v.x*s,y:(v.y*eye.z-v.z*eye.y)*s}),eye);
    tile.style.transform='translate('+(-remain*28)+'%,'+(-Math.abs(Math.sin(t*Math.PI*2))*remain*43)+'%)';
    if(t===1){tile.remove();el.firstElementChild.hidden=false;rolling.delete(r.id);}
  }};
  rolling.set(r.id,animation);animation.draw(0);
  let last=performance.now();function frame(now){if(!rolling.has(r.id))return;animation.draw(now-last);last=now;if(rolling.has(r.id))requestAnimationFrame(frame);}requestAnimationFrame(frame);
}
function highlight(p,size=1){
  selectedOutline.replaceChildren();if(!p||!onBoard(p.x,p.y))return;
  const s=Math.max(1,size),x=Math.floor(p.x),y=Math.floor(p.y),mark=document.createElement('i');mark.className='square';
  Object.assign(mark.style,position(x,y),{width:100*s/geom.w+'%',height:100*s*view.q/geom.h+'%'});if(x+s>6||y+s>4)mark.classList.add('bad');selectedOutline.append(mark);
}
function selectActor(id){
  if(!pieceBy(id))return;if(selected!==id){openAdjust=false;$('inspector').replaceChildren();}
  selected=id;intent=null;paintUI();
}
function hintText(){
  if(intent?.type==='spawn')return 'Elige una losa para '+cap(catalog.find(m=>m.id===intent.id)?.name)+($('conceal').checked?' · Solo la verás tú.':'.');
  if(intent?.type==='move')return 'Toca la losa donde quieres dejar a '+pieceBy(intent.id)?.name+'.';
  if(intent?.type==='weapon')return 'Toca a quien recibe el golpe de '+pieceBy(intent.id)?.name+'.';
  if(intent?.type==='pool')return 'Pon el dado sobre un rival, sobre Bran para defender o en la reserva.';
  if(table.attack)return pieceBy(table.attack.from)?.name+' → '+pieceBy(table.attack.to)?.name+' · '+table.attack.weapon;
  return table.note==='El Patio está dispuesto.'?(isGM?'Coge una ficha para moverla. Tócala para ver sus dados y su equipo.':'Coge los dados de acción de Bran y suéltalos en el Patio.'):table.note;
}
function paintCatalog(){
  $('catalog').innerHTML=catalog.map(m=>'<button class="beast" data-source="'+clean(m.id)+'" aria-label="Colocar '+clean(cap(m.name))+'" aria-pressed="'+(intent?.type==='spawn'&&intent.id===m.id)+'">'+(m.art?'<img src="'+clean(m.art)+'" alt="">':'')+'<strong>'+clean(cap(m.name))+'</strong></button>').join('');
}
function sizes(current){return [.5,1,2,3,4].map(x=>'<option value="'+x+'" '+(x===current?'selected':'')+'>'+sizeName(x)+'</option>').join('');}
function freeDice(){
  return '<div class="free-row"><label>Dado libre <select id="free-size">'+[4,6,8,10,12,20].map(s=>'<option value="'+s+'" '+(selectedFree===s?'selected':'')+'>d'+s+'</option>').join('')+'</select></label> <label><input type="checkbox" id="free-crit" '+(useCritical?'checked ':'')+(selectedFree>8?'disabled':'')+'> Crítico</label> <button data-do="free">Lanzar dado</button></div>';
}
function ruleDetails(a){
  const gear=a.source.equipment||[],skills=a.source.abilities||[];
  const describe=m=>{const info=[m.damage,m.range,m.cost?'Coste '+m.cost:null,m.defense?'CD '+m.defense:null,m.traits,m.description==='-'?'':m.description].filter(Boolean);return '<p><b>'+clean(m.name)+'</b>'+(info.length?' · '+clean(info.join(' · ')):'')+'</p>';};
  const sourceName=cap(a.source.name);
  const abilities=skills.map((m,i)=>'<div class="rule-ability">'+(m.art?'<img src="'+clean(m.art)+'" alt="">':'')+'<div>'+describe(m)+(isGM?'<button data-do="ability" data-index="'+i+'" '+(a.hidden||a.defeated?'disabled ':'')+'aria-label="Anunciar '+clean(m.name)+'">Anunciar habilidad</button>':'')+'</div></div>').join('');
  return '<p class="statline">'+clean(sourceName)+' · Movimiento '+a.steps+' · Iniciativa '+a.initiative+' · Ofensiva '+a.offense+(a.source.threat?' · Amenaza '+clean(a.source.threat):'')+'</p>'+gear.map(describe).join('')+abilities;
}
function adjustForm(a){
  return '<form id="adjust"><label>Nombre<input name="name" required maxlength="44" value="'+clean(a.name)+'"></label><label>Peana<select name="size">'+sizes(a.size)+'</select></label>'+
    [['maxHp','Vida máxima'],['cd','CD'],['steps','Movimiento'],['offense','Ofensiva'],['initiative','Iniciativa']].map(([k,label])=>'<label>'+label+'<input type="number" name="'+k+'" value="'+a[k]+'" min="'+(['maxHp','cd'].includes(k)?1:0)+'" max="99" required></label>').join('')+'<button>Guardar ficha</button></form>';
}
function heroDice(a){
  if(a.kind!=='hero')return '';
  return '<div class="rack" aria-label="Dados de acción">'+table.pool.map((d,i)=>'<button data-pool="'+i+'" class="'+(d.use==='spent'?'spent':d.use==='aim'?'armed':d.use==='reserve'?'held':'')+'" '+(d.use==='spent'?'disabled ':'')+'aria-label="'+clean('Dado de acción d'+d.sides+(d.value?', '+d.value:' por lanzar')+(d.use==='reserve'?', reservado':d.use==='aim'?', asignado':''))+'" title="d'+d.sides+(d.value?' · '+d.value:' · Lanzar la mano')+'">'+dieImg(d.sides,finishFor(d.sides,'hero'),d.value||d.sides)+'</button>').join('')+'<button data-do="reserve" class="socket" title="Deja aquí un dado sin usar">Reserva'+(table.pool.some(d=>d.use==='reserve')?' · '+table.pool.filter(d=>d.use==='reserve').length:'')+'</button></div>';
}
function paintInspector(){
  const a=myPiece();if(!a)return;
  const panel=$('inspector'),was=!!panel.querySelector('.more[open]'), draft=panel.querySelector('#adjust');
  if(draft&&panel.contains(document.activeElement))return;
  const allowed=isGM||a.kind==='hero';
  let body='<div class="character"><div class="portrait"></div><div class="character-content"><div class="section-name"><h2>'+clean(a.name)+'</h2><span>'+clean(a.hidden?'Detrás de la pantalla':a.defeated?'Caído':a.id===table.active?'Tiene el turno':a.kind==='hero'?'Bárbaro':'En el Patio')+'</span></div>';
  if(allowed){
    body+='<div class="life-line">'+(isGM?'<button data-do="hurt" aria-label="Quitar una vida">−</button>':'')+'<strong><img src="/arte/vida.webp" alt="">Vida '+a.hp+' / '+a.maxHp+'</strong>'+(isGM?'<button data-do="heal" aria-label="Recuperar una vida">+</button>':'')+'<span class="statline">CD '+a.cd+(a.kind==='enemy'?' · Ofensiva '+a.offense:'')+'</span></div>'+heroDice(a);
    const items=[...(a.source.equipment||[]),...(a.source.abilities||[])];
    body+='<div class="tools">'+items.map((m,i)=>{const d=/\d*\s*d(4|6|8|10|12|20)\b/i.exec(m.damage||'');return d?'<button class="weapon" data-weapon="'+i+'" '+(a.defeated||a.hidden||table.attack?'disabled ':'')+'aria-label="Atacar con '+clean(m.name)+'">'+dieImg(+d[1],finishFor(+d[1],'enemy'))+'<span>'+clean(m.name)+'</span></button>':'';}).join('')+
      (isGM&&a.kind==='enemy'?'<button data-do="visibility">'+(a.hidden?'Revelar ficha':'Ocultar ficha')+'</button>':'')+(isGM&&a.id!==table.active&&!a.hidden&&!a.defeated?'<button data-do="turn">Dar el turno</button>':'')+'</div>';
  }else body+='<p class="statline">Ficha del máster</p>';
  body+='</div></div>';
  if(allowed)body+='<details class="more" '+(was||openAdjust?'open':'')+'><summary>'+ (isGM?'Reglas, dados y ajustes':'Equipo y tiradas libres')+'</summary><div class="more-inner">'+ruleDetails(a)+freeDice()+'<div class="tools"><button data-do="pickmove">Elegir casilla</button>'+(isGM?'<button data-do="adjust">Ajustar ficha</button>':'')+(isGM&&a.kind==='enemy'?'<button data-do="remove">Retirar del Patio</button>':'')+'</div>'+(openAdjust&&isGM?adjustForm(a):'')+'</div></details>';
  panel.innerHTML=body;if(a.art)panel.querySelector('.portrait').style.backgroundImage='url("'+a.art+'")';
}
function paintUI(){
  if(!table||drag)return;
  if(!pieceBy(selected))selected=isGM?(table.actors.find(a=>a.kind==='enemy')?.id||'bran'):'bran';
  $('round').textContent='Ronda '+table.round;$('active').textContent=pieceBy(table.active)?.name||'Sin turno';
  paintPawns();paintRolls();paintInspector();
  if(isGM){
    $('roster-list').innerHTML=table.actors.map(a=>'<button data-focus="'+clean(a.id)+'">'+clean(a.name)+(a.hidden?' · Oculta':'')+'</button>').join('');
    for(const el of $('catalog').children)el.setAttribute('aria-pressed',intent?.type==='spawn'&&el.dataset.source===intent.id?'true':'false');
  }
  const hit=table.attack, strike=$('strike');strike.hidden=!hit;
  if(hit){
    const def=pieceBy(hit.to);
    strike.innerHTML='<h3>'+clean(pieceBy(hit.from)?.name)+' → '+clean(def?.name)+'</h3><p class="strike-text">'+clean(hit.weapon)+' · Presión '+hit.pressure+' · Defensa '+hit.guard+'</p>'+
      '<div class="tools">'+(isGM&&def?.kind==='enemy'&&!hit.enemyGuard?'<label>Defensa <select id="guard-size">'+[4,6,8,10,12,20].map(s=>'<option value="'+s+'">d'+s+'</option>').join('')+'</select></label><button data-do="guard">Lanzar defensa</button>':'')+
      (isGM||hit.to==='bran'?'<button class="brass" data-do="resolve">Resolver golpe</button>':'')+(isGM?'<button data-do="cancel">Retirar golpe</button>':'')+'</div>';
  }
  $('round-tools').hidden=!isGM&&table.active!=='bran';$('abort').hidden=!intent;
  guide(hintText());if(!intent)highlight(null);
}
function setIntent(action){intent=action;highlight(null);paintUI();}
function endpoint(){return '/api/salas/'+encodeURIComponent(credentials.id);}
async function request(path,method='GET',body){
  const headers={};if(credentials?.key)headers.Authorization='Bearer '+credentials.key;
  const args={method,headers,cache:'no-store'};
  if(body!==undefined){headers['Content-Type']='application/json';args.body=JSON.stringify(body);}
  const res=await fetch(path,args);if(res.status===204)return null;
  const data=await res.json();if(!res.ok){const e=new Error(data.error||'La mesa no está disponible.');e.status=res.status;throw e;}return data;
}
function receive(data){
  if(!data||data.rev<revision)return;if((data.role==='master')!==isGM)throw Error('Abre el enlace de tu puesto en la mesa.');
  const fresh=!table;revision=data.rev;table=data.table;
  for(const r of table.rolls){if(!fresh&&!shownRolls.has(r.id))newlyRolled.add(r.id);shownRolls.add(r.id);}
  if(isGM&&data.invitation){const url=new URL('/Jugador.html',location.href);
    if(['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&data.lan)url.hostname=data.lan;
    url.hash=new URLSearchParams({s:credentials.id,k:data.invitation});inviteURL=url.href;
  }
  if(data.chosen)selected=data.chosen;
  if(!drag)paintUI();
}
async function poll(force=false){
  if(!credentials||working||checking&&!force)return;checking=true;
  try{const data=await request(endpoint()+(force?'':'?despues='+revision));receive(data);if(connectionLost){connectionLost=false;notice('La mesa vuelve a estar conectada.');}}
  catch(e){if(!connectionLost){connectionLost=true;notice(e.status?e.message:'Reconectando con la mesa…');}}
  finally{checking=false;}
}
function command(op,params={}){
  if(working||!table)return Promise.resolve(false);
  working=true;const event=Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-');
  const payload={op,actor:myPiece()?.id||'bran',...params,rev:revision,event};const before=++updateNumber;
  return (async()=>{
    try{let data;
      try{data=await request(endpoint(),'POST',payload);}catch(e){if(e.status)throw e;data=await request(endpoint(),'POST',payload);}
      intent=null;receive(data);return true;
    }catch(e){notice(e.message||'No se ha podido contactar con la mesa.');if(e.status===409){const latest=await request(endpoint());receive(latest);}return false;}
    finally{if(before===updateNumber)working=false;}
  })();
}
async function loadCatalog(refresh=false){
  const btn=$('refresh');btn.disabled=true;
  try{const data=await request(endpoint()+'/bestiario',refresh?'POST':'GET',refresh?{}:undefined);catalog=data.enemies;paintCatalog();if(refresh)notice('Bestiario actualizado · '+catalog.length+' criaturas.');}
  catch(e){notice(e.message||'No se pudo consultar el bestiario.');}finally{btn.disabled=false;}
}
function spawnAt(id,p){
  return command('spawn',{source:id,size:Number($('spawn-size').value),hidden:$('conceal').checked,x:Math.floor(p.x),y:Math.floor(p.y)});
}
function usePool(index,target){
  const d=table.pool[index];if(!d||d.use==='spent')return;
  if(!d.value)return command('pool',{actor:'bran'});
  if(target==='reserve'&&d.use==='reserve')target='ready';
  return command('assign',{actor:'bran',index,target});
}
function weaponAt(id,index,target){
  return command('attack',{actor:id,item:index,target});
}
function gesture(a,p,target){
  if(!a||!onBoard(p.x,p.y))return;
  if(a.type==='spawn')return spawnAt(a.id,p);
  if(a.type==='move')return command('move',{actor:a.id,x:Math.floor(p.x),y:Math.floor(p.y)});
  if(a.type==='weapon'){
    const marked=a.id==='bran'?[...new Set(table.pool.filter(d=>d.use==='aim').map(d=>d.target))]:[];
    const to=target?.id||(marked.length===1?marked[0]:null);
    if(to&&to!==a.id)return weaponAt(a.id,a.index,to);
    setIntent(a);return notice('Toca la ficha que recibe el golpe.');
  }
  if(a.type==='pool'){
    if(!table.pool[a.index].value)return command('pool',{actor:'bran'});
    if(target)return usePool(a.index,target.id);
    setIntent(a);return notice('Elige una ficha o el hueco de reserva.');
  }
}
function stopIntent(){intent=null;highlight(null);paintUI();}
function tokenUnder(x,y,p){
  const hit=document.elementFromPoint(x,y)?.closest('[data-pawn]');return hit?pieceBy(hit.dataset.pawn):byPosition(p);
}
function controlClick(el){
  if(el.dataset.source){setIntent({type:'spawn',id:el.dataset.source});if(matchMedia('(max-width:780px)').matches)stage.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});return;}
  if(el.dataset.pawn){
    const a=pieceBy(el.dataset.pawn);if(intent){gesture(intent,boardPoint(a),a);return;}selectActor(a.id);return;
  }
  if(el.dataset.pool!==undefined){
    const index=Number(el.dataset.pool);if(!table.pool[index].value)return command('pool',{actor:'bran'});
    setIntent({type:'pool',index});return;
  }
  if(el.dataset.weapon!==undefined){setIntent({type:'weapon',id:selected,index:Number(el.dataset.weapon)});return;}
  if(el.dataset.roll){const r=table.rolls.find(d=>d.id===el.dataset.roll);if(r)notice(readRoll(r));return;}
  if(el.dataset.focus){selectActor(el.dataset.focus);stage.scrollIntoView({block:'nearest'});return;}
  const op=el.dataset.do,a=myPiece();
  if(op==='hurt'||op==='heal')return command('health',{delta:op==='heal'?1:-1});
  if(op==='adjust'){openAdjust=!openAdjust;paintInspector();return;}
  if(op==='free')return command('free',{sides:selectedFree,critical:useCritical&&selectedFree<=8});
  if(op==='pickmove'){setIntent({type:'move',id:a.id});stage.scrollIntoView({block:'nearest'});return;}
  if(op==='reserve'){
    if(intent?.type==='pool')return usePool(intent.index,'reserve');
    return notice('Coge uno de los dados de acción y déjalo aquí para defender.');
  }
  if(op==='guard')return command('guard',{sides:Number($('guard-size').value)});
  if(op==='ability')return command('ability',{index:Number(el.dataset.index)});
  if(op==='pass'||op==='resolve'||op==='cancel'||op==='round')return command(op,{actor:'bran'});
  if(op)return command(op);
}
function targetAction(el){
  if(!el||el.disabled)return null;
  if(el.dataset.source)return {type:'spawn',id:el.dataset.source};
  if(el.dataset.pawn)return intent?{type:'target'}:{type:'move',id:el.dataset.pawn};
  if(el.dataset.roll)return {type:'roll',id:el.dataset.roll};
  if(el.dataset.weapon!==undefined)return {type:'weapon',id:selected,index:Number(el.dataset.weapon)};
  if(el.dataset.pool!==undefined)return {type:'pool',index:Number(el.dataset.pool)};
  if(el===board)return {type:'target'};
  return null;
}
function begin(e){
  if(!table||working||drag||!e.isPrimary||e.button!==0)return;
  const el=e.target.closest('[data-source],[data-pawn],[data-roll],[data-pool],[data-weapon],#board'),act=targetAction(el);
  if(!act)return;
  if(el!==board)el.focus({preventScroll:true});
  drag={el,act,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,capture:e.currentTarget};e.currentTarget.setPointerCapture(e.pointerId);
  e.preventDefault();
}
function lift(e){
  if(!drag||e.pointerId!==drag.id)return;
  const d=drag,p=worldPoint(e.clientX,e.clientY);
  if(!d.moved&&Math.hypot(d.x-e.clientX,d.y-e.clientY)<6)return;
  if(!d.moved){
    d.moved=true;
    if(d.act.type==='move'&&!isGM&&d.act.id!=='bran')return;
    if(d.act.type!=='target'){
      const source=d.el.querySelector('img'),ghost=$('ghost');
      if(source){
        const rect=(d.act.type==='spawn'?d.el:source).getBoundingClientRect();
        const s=d.act.type==='spawn'?stage.clientWidth/geom.w*.78:Number(rect.width);
        ghost.className=d.act.type==='spawn'?'beast-ghost':'';ghost.replaceChildren(source.cloneNode());
        ghost.style.width=Math.max(30,s)+'px';ghost.style.height=Math.max(30,s*(d.act.type==='move'?.9:1))+'px';ghost.hidden=false;
        d.el.style.opacity='.45';
      }
    }
  }
  if(d.act.type==='move'&&!isGM&&d.act.id!=='bran')return;
  $('ghost').style.transform='translate('+e.clientX+'px,'+e.clientY+'px) translate(-50%,-63%) rotate(-3deg)';
  if(onBoard(p.x,p.y))highlight(p,d.act.type==='spawn'?Number($('spawn-size').value):d.act.type==='move'?pieceBy(d.act.id)?.size:1);else highlight(null);
  if(e.pointerType==='touch'&&d.act.type==='spawn'&&e.clientY<85&&scrollY>0)scrollBy(0,-23);
  e.preventDefault();
}
function cleanupDrag(){
  if(!drag)return null;const d=drag;drag=null;
  if(d.capture.hasPointerCapture(d.id))d.capture.releasePointerCapture(d.id);
  d.el.style.opacity='';$('ghost').hidden=true;highlight(null);return d;
}
function release(e){
  if(!drag||drag.id!==e.pointerId)return;
  const d=cleanupDrag(),p=worldPoint(e.clientX,e.clientY);
  suppressedClickUntil=performance.now()+550;
  if(working)return;
  if(d.act.type==='target'){
    if(intent&&onBoard(p.x,p.y))gesture(intent,p,tokenUnder(e.clientX,e.clientY,p));
    else if(!intent&&d.el.dataset.pawn)selectActor(d.el.dataset.pawn);
  }else if(!d.moved)controlClick(d.el);
  else if(d.act.type==='pool'&&document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-do="reserve"]'))usePool(d.act.index,'reserve');
  else if(d.act.type==='roll'&&onBoard(p.x,p.y))command('putdie',{actor:'bran',roll:d.act.id,x:p.x,y:p.y});
  else if(d.act.type==='move'&&!isGM&&d.act.id!=='bran'){selectActor(d.act.id);}
  else if(onBoard(p.x,p.y))gesture(d.act,p,tokenUnder(e.clientX,e.clientY,p));
  else paintUI();
}
let suppressedClickUntil=0;
const game=$('game');
game.addEventListener('pointerdown',begin);game.addEventListener('pointermove',lift);game.addEventListener('pointerup',release);
function cancelDrag(){if(cleanupDrag())paintUI();}
game.addEventListener('pointercancel',cancelDrag);game.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)cancelDrag();});
let touchControl=null, lastTouchAction=null;
game.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-do],[data-focus]');
  if(e.pointerType==='touch'&&e.isPrimary&&el&&!el.disabled)touchControl={id:e.pointerId,x:e.clientX,y:e.clientY,el};
});
game.addEventListener('pointercancel',()=>{touchControl=null;});
game.addEventListener('pointerup',e=>{
  const t=touchControl;touchControl=null;
  if(!t||e.pointerId!==t.id||Math.hypot(e.clientX-t.x,e.clientY-t.y)>9)return;
  const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-do],[data-focus]');
  if(!el||el.disabled||el!==t.el)return;
  lastTouchAction={control:el.dataset.do||el.dataset.focus,at:performance.now()};controlClick(el);
});
game.addEventListener('click',e=>{
  const button=e.target.closest('[data-do],[data-source],[data-pawn],[data-pool],[data-weapon],[data-focus],[data-roll]');
  if(!table||!button||button.disabled)return;
  if(e.detail&&lastTouchAction&&lastTouchAction.control===(button.dataset.do||button.dataset.focus)&&performance.now()-lastTouchAction.at<650)return;
  if(e.detail&&performance.now()<suppressedClickUntil&&targetAction(button))return;
  controlClick(button);
});
game.addEventListener('change',e=>{
  if(e.target.id==='free-size'){selectedFree=Number(e.target.value);if(selectedFree>8)useCritical=false;paintInspector();}
  if(e.target.id==='free-crit')useCritical=e.target.checked;
  if(e.target.id==='conceal'&&intent)paintUI();
});
game.addEventListener('submit',async e=>{
  if(e.target.id!=='adjust')return;e.preventDefault();
  const values=Object.fromEntries(new FormData(e.target));for(const key of Object.keys(values))if(key!=='name')values[key]=Number(values[key]);
  if(await command('edit',values)){openAdjust=false;e.target.querySelector(':focus')?.blur();paintInspector();}
});
board.addEventListener('keydown',e=>{
  const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(moves[e.key]){e.preventDefault();const [x,y]=moves[e.key];cell={x:clamp(cell.x+x,0,5),y:clamp(cell.y+y,0,3)};highlight(cell);guide('Casilla '+String.fromCharCode(65+cell.x)+(cell.y+1)+'. '+hintText());}
  if(e.key==='Enter'||e.key===' '){e.preventDefault();const target=byPosition(cell);if(intent)gesture(intent,cell,target);else if(target)selectActor(target.id);}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){cancelDrag();if(table)stopIntent();$('invite').hidden=true;}});
$('abort').onclick=stopIntent;$('to-book').onclick=()=>document.querySelector('.screen').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
$('refresh').onclick=()=>loadCatalog(true);
$('share').onclick=()=>{const panel=$('invite');panel.hidden=!panel.hidden;$('invite-url').value=inviteURL;$('open-player').href=inviteURL;};
$('close-share').onclick=()=>{$('invite').hidden=true;$('share').focus();};
$('copy').onclick=async()=>{const field=$('invite-url');field.select();let copied=false;try{if(navigator.clipboard){await navigator.clipboard.writeText(inviteURL);copied=true;}else copied=document.execCommand('copy');}catch{}notice(copied?'Enlace del jugador copiado.':'El enlace está seleccionado para copiarlo.');};
new ResizeObserver(paintBoard).observe(stage);
window.render_game_to_text=()=>JSON.stringify({puesto:isGM?'máster':'jugador',coordenadas:'x hacia la derecha, y hacia abajo, origen en la losa superior izquierda',seleccion:selected,gesto:intent?.type||null,acabado:'fractura',rev:revision,mesa:table?{ronda:table.round,turno:table.active,fichas:table.actors.map(({id,name,x,y,hp,hidden})=>({id,name,x,y,hp,hidden})),ataque:table.attack,dados:table.rolls.map(({id,name,sides,value,critical})=>({id,name,sides,value,critical})),mano:table.pool}:null});
window.advanceTime=ms=>{for(const f of rolling.values())f.draw(ms);};
async function start(){
  $('role-name').textContent=isGM?'Mesa de dirección':'Mesa de Bran';paintBoard();
  const images=loadDieArt().then(()=>{readyArt=true;if(table)paintUI();}).catch(()=>notice('No se han podido cargar las caras de los dados.'));
  try{
    const ref=new URLSearchParams(location.hash.slice(1));let id=ref.get('s'),key=ref.get('k');
    if(!id&&!key&&isGM){
      const previous=sessionStorage.getItem('patio-direccion');
      if(previous){({id,key}=JSON.parse(previous));}
      else{({id,key}=await request('/api/salas','POST',{}));}
      history.replaceState(null,'',location.pathname+'#'+new URLSearchParams({s:id,k:key}));
    }
    if(!id||!key)throw Error('Abre la invitación que te ha dado el máster.');
    credentials={id,key};receive(await request(endpoint()));
    if(isGM){
      sessionStorage.setItem('patio-direccion',JSON.stringify(credentials));
      for(const element of document.querySelectorAll('.master'))element.hidden=false;
      await loadCatalog();
    }else for(const element of document.querySelectorAll('.master'))element.hidden=true;
    pollTimer=setInterval(()=>{if(!document.hidden)poll();},550);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll(true);});
    await images;
  }catch(e){guide(e.message);$('active').textContent='Sin conexión';}
}
start();
