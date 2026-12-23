// Una pulsación inspecciona la pieza. Sólo el desplazamiento de la pieza inicia el movimiento.
let playerPress=null;
function clearPlayerPress(){
  const press=playerPress;playerPress=null;
  if(press&&canvas.hasPointerCapture(press.id))canvas.releasePointerCapture(press.id);
}
function playerBoardDown(e){
  if(fitTable&&benchInterceptsBoard())return false;
  if(heldDie||mode==='drag'||room.phase==='surplus'||playerPress)return false;
  const p=point(e),hits=[];
  if(pickableAt(p)!==null)return false;
  for(const role of ['hero','foe']){
    if(role==='foe'&&(!health||!['turn','pay'].includes(room.phase)))continue;
    const body=role==='hero'?hero:foe,center=project(body.x,body.y,.13*coinScale(role)+body.z);
    const d=distance(p,center);
    const base=role==='hero'?hero.home:foeCell;
    if(overCoin(p,role)||d<=22||footprint(role)>1&&insideBase(cell(ground(p.x,p.y)),base,role))hits.push({role,d});
  }
  if(!hits.length)return false;
  hits.sort((a,b)=>a.d-b.d);
  playerPress={id:e.pointerId,role:hits[0].role,start:p,phase:room.phase,canMove:(room.phase==='turn'||armedStrike())&&mode==='idle'};
  canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);audioStart();return true;
}
function movePlayerPress(e){
  const press=playerPress;
  if(press?.id!==e.pointerId||distance(point(e),press.start)<7)return;
  if(press.role==='hero'&&press.canMove&&mode==='idle'&&(room.phase==='turn'||armedStrike())){
    playerPress=null;downPoint=null;startGrab(e.pointerId,ground(press.start.x,press.start.y));
  }else press.moved=true;
}
function endPlayerPress(e){
  if(playerPress?.id!==e.pointerId)return false;
  movePlayerPress(e);
  if(!playerPress)return false;
  const press=playerPress;clearPlayerPress();
  if(press.moved)return true;
  if(fitTable&&press.role==='hero'&&room.phase==='heroGuard')guardHint();
  else if(press.role==='hero'&&room.phase==='heroGuard')heroDefends();
  else if(press.role==='hero')openSheet();
  else if(room.phase===press.phase&&(mode==='idle'||mode==='landing')){
    if(room.phase==='pay')returnTurn();else declareAttack();
  }
  return true;
}
let reverseSheet=false,changingSet=false,inspectPiece='',waitingForSheetPress=false;
function refreshSheet(){
  const kit=activeSet(),saved=[...room.reserved].map(i=>room.dice[i]);
  $('player-sheet').dataset.face=reverseSheet?'back':'front';
  $('front-face').hidden=reverseSheet;$('back-face').hidden=!reverseSheet;
  $('turn-card').textContent=reverseSheet?'Volver a clase':'Ver equipo';
  $('folio-title').textContent=reverseSheet?'Equipo':'Bárbaro';
  $('folio-level').textContent=reverseSheet?'Bárbaro · Nivel I':'Nivel I';
  $('turn-card').setAttribute('aria-expanded',String(reverseSheet));
  $('sheet-life').textContent=room.heroHP+' / '+heroMax;
  [...$('sheet-health').children].forEach((b,i)=>b.classList.toggle('filled',i<room.heroHP));
  $('sheet-steps').textContent=room.steps;$('card-cd').textContent=heroCD();
  [...$('sheet-defense').children].forEach((b,i)=>b.classList.toggle('filled',i<heroCD()));
  [...$('sheet-mobility').children].forEach((b,i)=>b.classList.toggle('filled',i<room.steps));
  $('sheet-reserve').textContent=saved.map(d=>'d'+d.s+' ('+d.value+')').join(' + ');
  $('sheet-reserve').parentElement.hidden=!saved.length;
  $('sheet-position').textContent=duel()?'En Duelo':'';
  $('sheet-move').hidden=room.phase!=='turn'||mode!=='idle';
  $('fury-count').textContent=room.fury+' / 3';
  [...$('fury-marks').children].forEach((b,i)=>{
    b.classList.toggle('charged',i<room.fury);b.disabled=i>=room.fury||!canStakeFury();
    b.setAttribute('aria-pressed',String(room.furyPins.has(i)));
    b.setAttribute('aria-label',(room.furyPins.has(i)?'Retirar':'Preparar')+' Furia, marca '+(i+1));
  });
  $('weapon-portrait').src=assets.gear[kit.art];$('hand-name').textContent=kit.name;
  $('hand-profile').textContent=(kit.profile===1?'d8':'2d8')+' · Cercano'+(room.furyStake?' · Furia +'+room.furyStake+'d8':'');
  $('expose').disabled=!['round','turn','pay'].includes(room.phase)||room.exposedRound===room.round;
  $('expose').setAttribute('aria-pressed',String(room.exposeReady));
  $('risk-fold-label').textContent=room.exposeReady?'Exposición preparada':'Exponerse';
  $('expose').textContent=room.exposeReady?'Exposición preparada · retirar':'Exponerse al próximo ataque';
  $('rage-tip').textContent=room.furyStake?'Al atacar gastarás '+room.furyStake+' de Furia. Toca una marca para retirarla.':room.fury?(canStakeFury()?'Toca una marca o llévala al arma para potenciar tu ataque.':'Furia conservada para tu próximo ataque.'):'Recibe daño, saca un máximo con el arma o elige exponerte.';
  if(!reverseSheet)return;
  const spare=sets[1-room.loadout];
  const pieces=$('equipped-pieces');
  if(pieces.dataset.kit!==kit.art){
    pieces.dataset.kit=kit.art;inspectPiece='';
    pieces.innerHTML=kit.profile===1?gearPiece('espada','Espada','d8 · Cercano')+gearPiece('escudo','Escudo','+1 CD'):gearPiece('mandoble','Mandoble','2d8 · Dos manos');
  }
  const notes={
    espada:'Una mano. Gasta al menos un dado de acción. Fuera de Duelo, un 8 natural activa Crítico y añade otro d8.',
    escudo:'Ocupa una mano. Su +1 a la CD se aplica mientras este conjunto esté activo.',
    mandoble:'Dos manos · Pesada. Compromete al menos dos dados de acción y tira 2d8 de arma. Fuera de Duelo conserva Crítico y Barrido. '+(sweepVariant?'Lanza cada d8 y déjalo sobre el goblin que deba recibirlo.':'En este patio hay un solo objetivo.')
  };
  $('gear-detail').hidden=!inspectPiece;$('gear-detail').textContent=notes[inspectPiece]||'';
  pieces.querySelectorAll('[data-piece]').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.piece===inspectPiece)));
  $('spare-name').textContent=spare.name;$('spare-image').src=assets.gear[spare.art];
  $('spare-cd').textContent='CD '+kit.cd+' → '+spare.cd+' · '+(spare.cost===1?'1 dado de acción al atacar':'2 dados de acción al atacar');
  $('armor-line').textContent='CD '+kit.cd+(kit.cost===1?' con escudo':'');
  $('spare-kit').disabled=!currentSetChangeAllowed()||(room.phase==='turn'&&room.dice.every(d=>d.spent));
  $('pay-kit').hidden=!changingSet||room.phase!=='turn';
  $('kit-dice').replaceChildren();
  if(!$('pay-kit').hidden)room.dice.forEach((d,i)=>{
    if(d.spent)return;
    const btn=document.createElement('button');btn.type='button';btn.dataset.pay=i;
    btn.textContent='d'+d.s+' · '+d.value;btn.setAttribute('aria-label','Gastar d'+d.s+' de valor '+d.value+' para cambiar de conjunto');
    $('kit-dice').append(btn);
  });
}
function sheetIcon(name){
  const paths={
    heart:'<path d="M20.4 4.9a5.4 5.4 0 0 0-7.6 0l-.8.9-.8-.9a5.4 5.4 0 0 0-7.6 7.6L12 21l8.4-8.5a5.4 5.4 0 0 0 0-7.6Z"/>',
    shield:'<path d="M12 2c3 2 6 3.3 9 3.8V12c0 5-4 8.4-9 10-5-1.6-9-5-9-10V5.8C6 5.3 9 4 12 2Z"/>',
    steps:'<path d="M4 18 18 4M10 4h8v8M4 22l13-13"/>',
    fury:'<path d="M13 2c1 5-3 6-1 10 1-2 3-3 3-6 4 4 6 8 4 12a8 8 0 0 1-15-3c0-3 2-6 5-8-1 4 0 5 1 6 0-4 3-6 3-11Z"/>'
  };
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
}
function folioStat(icon,title,id,track,count){
  return '<div class="folio-stat '+icon+'"><div class="stat-key">'+sheetIcon(icon)+'<span>'+title+'</span><strong id="'+id+'"></strong></div><div class="stat-track" id="'+track+'" aria-hidden="true">'+'<i></i>'.repeat(count)+'</div></div>';
}
function gearPiece(art,name,detail){
  return '<button type="button" data-piece="'+art+'" aria-controls="gear-detail" class="grip-card"><img alt="" draggable="false" src="'+assets.gear[art]+'"><div><strong>'+name+'</strong><small>'+detail+'</small></div></button>';
}
function openSheet(){
  if(fitTable){showBench();return;}
  if(!ready||lootGrip||heldDie?.id!=null||mode==='drag'&&!latched&&!keyboard)return;
  clearPlayerPress();cancelHand();cancel();setBagOpen(false);
  const sheet=$('player-sheet');if(sheet.open)return;
  reverseSheet=false;changingSet=false;inspectPiece='';waitingForSheetPress=true;refreshSheet();sheet.showModal();sheet.scrollTop=0;$('sheet-toggle').setAttribute('aria-expanded','true');
}
function sheetDrag(source,target,drop){
  let start=null,dragged=false;
  source.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||source.disabled)return;
    dragged=false;start={x:e.clientX,y:e.clientY};source.setPointerCapture(e.pointerId);
  });
  source.addEventListener('pointermove',e=>{
    if(!start)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(!dragged&&Math.hypot(dx,dy)<7)return;
    dragged=true;source.classList.add('carried');
    source.style.setProperty('--carry-x',dx+'px');source.style.setProperty('--carry-y',dy+'px');
    const r=target.getBoundingClientRect();target.classList.toggle('receives',e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom);
  });
  function finish(e){
    if(!start)return;
    const accept=e.type==='pointerup'&&dragged&&target.classList.contains('receives');
    source.classList.remove('carried');target.classList.remove('receives');start=null;
    if(accept)drop();
  }
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])source.addEventListener(evt,finish);
  source.addEventListener('click',e=>{if(e.detail&&dragged){dragged=false;e.stopImmediatePropagation();e.preventDefault();}},true);
}
function setupPlayerBelt(touchButton){
  const line=document.querySelector('.command-line'),belt=document.createElement('div');
  belt.className='player-belt';
  belt.innerHTML='<button id="sheet-toggle" type="button" aria-label="Abrir ficha de __HERO__" aria-haspopup="dialog" aria-controls="player-sheet" aria-expanded="false"><img alt="" draggable="false"><b>Ficha</b></button>';
  belt.append(bagDock);line.append(belt);
  bagToggle.setAttribute('aria-label','Bolsa de __HERO__');bagToggle.title='Abrir o cerrar la bolsa';
  $('sheet-toggle').querySelector('img').src=assets.hero;
  $('sheet-toggle').onclick=openSheet;
  const sheet=document.createElement('dialog');sheet.id='player-sheet';sheet.setAttribute('aria-labelledby','sheet-name');
  sheet.innerHTML=`<article class="folio">
    <figure class="class-plate">
      <img class="class-art" draggable="false" alt="">
      <figcaption><h2 id="sheet-name" tabindex="-1" autofocus>__HERO__</h2><span id="sheet-position"></span></figcaption>
    </figure>
    <div class="folio-intro">
      <div class="chapter-head"><span id="folio-level" class="engraving">Nivel I</span><h3 id="folio-title">Bárbaro</h3></div>
      <div class="class-pool"><h4 class="section-title">Dados de acción</h4><div class="die-line">${[8,6,4].map(n=>'<div><img src="'+assets.classDice[n]+'" alt=""><b>d'+n+'</b></div>').join('')}</div></div>
      <button id="turn-card" type="button" aria-controls="back-face">Ver equipo</button>
    </div>
    <button id="sheet-close" type="button" aria-label="Cerrar ficha">×</button>
    <div class="folio-body">
      <section id="front-face">
        <h4 class="section-title">Estadísticas</h4>
        <div class="class-stats">
          ${folioStat('heart','Vida','sheet-life','sheet-health',8)}
          ${folioStat('shield','Defensa','card-cd','sheet-defense',7)}
          ${folioStat('steps','Pasos','sheet-steps','sheet-mobility',2)}
        </div>
        <div class="talent"><img class="talent-art" src="${assets.gear.furia}" alt="" draggable="false">
          <div class="rage-line"><h4>${sheetIcon('fury')} Furia</h4><strong id="fury-count"></strong><div id="fury-marks">${'<button type="button"><i></i></button>'.repeat(3)}</div></div>
          <p id="rage-tip"></p>
          <details id="class-fold"><summary id="risk-fold-label">Exponerse</summary><p>Si te expones, el goblin suma un d6 a su ataque. Después ganas 1 de Furia, incluso si detienes el golpe.</p><button type="button" id="expose"></button><p>Cada marca gastada añade un d8 de arma y activa Crítico. Puedes ganar hasta 2 de Furia por ronda.</p></details>
        </div>
        <button type="button" id="weapon-well" class="illustrated" aria-label="Ver equipo en las manos"><img id="weapon-portrait" alt="" draggable="false"><span><small>En las manos</small><strong id="hand-name"></strong><em id="hand-profile"></em></span></button>
        <div class="saved-line"><small>Dados guardados</small><span id="sheet-reserve"></span></div>
      </section>
      <section id="back-face" hidden>
        <h4 class="section-title">En las manos</h4><div id="equipped-pieces"></div><p id="gear-detail" hidden></p>
        <div class="armor illustrated"><img alt="" data-art="gambeson"><span><small>Cuerpo</small><strong>Gambesón</strong><em id="armor-line"></em><em>Neutraliza Conmoción</em></span></div>
        <h4 class="section-title">Conjunto enfundado</h4>
        <button id="spare-kit" class="illustrated" type="button"><img id="spare-image" alt="" draggable="false"><span><strong id="spare-name"></strong><small id="spare-cd"></small></span></button>
        <div id="pay-kit" hidden><p>Elige el dado de acción que gastas para cambiar.</p><div id="kit-dice"></div></div>
      </section>
      <details id="peanas"><summary>Preparar la mesa</summary>
        <button id="sheet-move" type="button">Elegir casilla</button>
        <label>__HERO__<select id="size-hero"></select></label><label>Goblin<select id="size-foe"></select></label>
        <button type="button" id="apply-sizes">Empezar encuentro con estas peanas</button>
      </details>
    </div></article>`;
  document.body.append(sheet);sheet.querySelector('.class-art').src=assets.hero;
  sheet.querySelector('[data-art="gambeson"]').src=assets.gear.gambeson;
  sheet.addEventListener('pointerdown',()=>{waitingForSheetPress=false;},true);
  sheet.addEventListener('click',e=>{
    if(e.detail&&waitingForSheetPress){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  $('equipped-pieces').onclick=e=>{
    const b=e.target.closest('[data-piece]');if(!b)return;
    inspectPiece=inspectPiece===b.dataset.piece?'':b.dataset.piece;refreshSheet();
  };
  let faceAnimation=null,turnNumber=0;
  async function flip(back){
    if(faceAnimation||reverseSheet===back)return;
    const turn=++turnNumber,page=sheet.querySelector('.folio'),direction=back?-1:1;
    const pose=n=>'perspective(750px) rotateY('+n+'deg)';
    try{
      if(!reduced.matches){
        faceAnimation=page.animate([{transform:pose(0)},{transform:pose(direction*78)}],{duration:105,easing:'ease-in',fill:'forwards'});
        await faceAnimation.finished;
      }
      if(turn!==turnNumber||!sheet.open)return;
      reverseSheet=back;changingSet=false;refreshSheet();sheet.scrollTop=0;
      faceAnimation?.cancel();
      if(!reduced.matches){
        faceAnimation=page.animate([{transform:pose(-direction*78)},{transform:pose(0)}],{duration:145,easing:'ease-out'});
        await faceAnimation.finished;
      }
    }catch(error){if(error.name!=='AbortError')throw error;}
    finally{if(turn===turnNumber)faceAnimation=null;}
  }
  sheet.addEventListener('close',()=>{turnNumber++;faceAnimation?.cancel();faceAnimation=null;});
  $('turn-card').onclick=()=>flip(!reverseSheet);$('weapon-well').onclick=()=>flip(true);
  $('expose').onclick=()=>{if(!$('expose').disabled){room.exposeReady=!room.exposeReady;refreshSheet();}};
  function requestKit(){
    if($('spare-kit').disabled)return;
    if(room.phase==='round')equipSet(1-room.loadout);
    else{changingSet=!changingSet;refreshSheet();if(changingSet)$('kit-dice').firstElementChild?.focus({preventScroll:true});}
  }
  $('spare-kit').onclick=requestKit;
  $('kit-dice').onclick=e=>{const b=e.target.closest('[data-pay]');if(b){changingSet=false;equipSet(1-room.loadout,Number(b.dataset.pay));}};
  [...$('fury-marks').children].forEach((button,i)=>{
    button.onclick=()=>placeFuryMark(i,!room.furyPins.has(i));
    sheetDrag(button,$('weapon-well'),()=>placeFuryMark(i,true));
  });
  sheetDrag($('spare-kit'),$('equipped-pieces'),requestKit);
  for(const role of ['hero','foe']){
    const field=$('size-'+role);
    testedSizes.forEach(n=>field.add(new Option(n===.5?'Pequeña · ½ × ½':n+' × '+n,n,false,n===sizes[role])));
  }
  $('apply-sizes').onclick=()=>{
    const url=new URL(location.href);url.searchParams.delete('yerma');url.searchParams.set('jugador',$('size-hero').value);
    url.searchParams.set('goblin',$('size-foe').value);location.assign(url.href);
  };
  $('sheet-close').onclick=()=>sheet.close();
  sheet.addEventListener('close',()=>$('sheet-toggle').setAttribute('aria-expanded','false'));
  let outside=false;
  sheet.addEventListener('pointerdown',e=>{outside=e.target===sheet;});
  sheet.addEventListener('pointerup',e=>{if(outside&&e.target===sheet)sheet.close();outside=false;});
  sheet.addEventListener('pointercancel',()=>{outside=false;});
  sheet.addEventListener('keydown',e=>e.stopPropagation());
  $('sheet-move').onclick=()=>{
    if(mode!=='idle'||room.phase!=='turn')return;
    sheet.close();canvas.focus({preventScroll:true});startGrab(null);latched=true;
    hint('Elige una casilla','Toca una losa libre o acércate al goblin.');
  };
  touchButton($('sheet-toggle'),openSheet);
  touchButton($('sheet-close'),()=>sheet.close());
  touchButton($('sheet-move'),$('sheet-move').onclick);
  touchButton(bagToggle,toggleBag);
  bagToggle.addEventListener('pointerdown',()=>{if(heldDie?.id===null)cancelHand();});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&isBagOpen()&&!lootGrip){e.preventDefault();e.stopImmediatePropagation();setBagOpen(false);bagToggle.focus();}
  },true);
  canvas.setAttribute('aria-label','Tablero de Patio de Ceniza. Arrastra tu ficha a una losa. Las peanas estándar comparten casilla en Duelo. Una estándar entra en Duelo junto al borde de una Grande. Toca al goblin para atacar y tu retrato para abrir la ficha. Con el teclado, Espacio levanta, las flechas apuntan e Intro suelta. A prepara el ataque. Esc cancela.');
}
