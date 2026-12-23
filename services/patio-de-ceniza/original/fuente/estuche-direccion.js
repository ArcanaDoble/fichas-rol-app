// Los pliegos se anclan al canto. Al sacar un útil se devuelve el gesto a la misma mesa de Bran.
const masterKit = (() => {
  let api, table, tab = 'bestiario', opened = false, closeTimer, selected, specimen;
  let catalog = [], loading, bound = false, gesture, archiveId, lastGrip, ignoreClicksBefore = 0, previewUrl = '', hojas;
  const rendered = new Map();
  const tabs = {bestiario:'Bestiario', escena:'Mapa de la sala', ronda:'Fichas en mesa', mesa:'Partida'};
  const finishes = {4:'rust', 6:'ivory', 8:'jade', 10:'amber', 12:'lapis', 20:'obsidian'};
  const $ = name => document.getElementById('md-' + name);
  const root = () => document.getElementById('master-kit');
  const actors = () => table?.actors || [];
  const current = () => actors().find(a => a.id === api?.getSelected?.()) || actors().find(a => a.id === selected) || actors()[0];
  const capitalize = text => text ? text.charAt(0).toLocaleUpperCase('es') + text.slice(1) : '';
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  function keyChanged(part, data) {
    const key = JSON.stringify(data);
    if (rendered.get(part) === key) return false;
    rendered.set(part,key);
    return true;
  }
  function button(cls, text, key, value) {
    const el = element('button',cls,text);
    el.type = 'button';
    el.dataset[key] = String(value);
    return el;
  }
  function artPath(path) {
    if (typeof path !== 'string' || !/^\/(?:arte|retratos)\/[\w./%-]+$/i.test(path) || path.includes('..')) return '';
    return path;
  }
  function picture(path, cls) {
    const img = element('img',cls);
    img.alt = '';
    img.draggable = false;
    if (path) img.src = path;
    return img;
  }
  function dieArt(sides, critical) {
    if (typeof diePicture !== 'function' || (typeof dieShapes !== 'undefined' && !dieShapes.has(sides))) return null;
    const path = diePicture(sides,critical ? 'critical' : finishes[sides],sides === 10 ? 0 : undefined,true);
    return picture(path,'');
  }
  function sound(kind) {
    if (typeof woodSound === 'function') woodSound(kind,.26,-.64,.45);
  }
  function tell(message) {
    if (!message) return;
    $('table-note').textContent = message;
    api?.notice?.(message);
    const live = document.getElementById('report');
    if (live && !api?.notice) live.textContent = message;
  }
  async function command(op, fields = {}) {
    try { return await api.command(op,fields); }
    catch (error) { tell(error.message || 'La mesa no ha recibido el gesto.'); return false; }
  }
  function imbuePaper() {
    const fiber = document.createElement('canvas');
    fiber.width = fiber.height = 128;
    const ctx = fiber.getContext('2d');
    if (!ctx) return;
    const data = ctx.createImageData(128,128);
    let seed = 4341;
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
        const at = (y * 128 + x) * 4;
        data.data[at] = 141;
        data.data[at+1] = 122;
        data.data[at+2] = 94;
        data.data[at+3] = 5 + (seed >>> 28) + (y % 5 === 0 ? 4 : 0);
      }
    }
    ctx.putImageData(data,0,0);
    root().style.setProperty('--md-paper-grain','url(' + fiber.toDataURL() + ')');
  }
  function preparePage(which, sharedPage) {
    if (!table) return;
    if (which === 'bestiario') {
      paintCatalog();
      if (!catalog.length) loadCatalog();
    } else if (which === 'escena') paintScene();
    else if (which === 'ronda') { paintRound(); paintLog(); }
    else { folioMesa.mostrarHoja(sharedPage); paintAccess(); invitation(); }
  }
  function page(which, sharedPage) {
    tab = which;
    $('heading').textContent = tabs[which];
    $('running-title').textContent = table?.scene.name || 'Cuaderno del máster';
    root().dataset.chapter = which;
    const place = Object.keys(tabs).indexOf(which);
    $('pagination').textContent = ['I','II','III','IV'][place] + ' / IV';
    $('pagination').setAttribute('aria-label','Hoja ' + (place+1) + ' de 4');
    $('prev').disabled = place === 0;
    $('next').disabled = place === Object.keys(tabs).length - 1;
    root().querySelectorAll('[data-md-tab]').forEach(btn => {
      const active = btn.dataset.mdTab === which;
      btn.setAttribute('aria-selected',String(active));
      btn.tabIndex = active ? 0 : -1;
      $(btn.dataset.mdTab).hidden = !active;
      $(btn.dataset.mdTab).inert = !active;
    });
    if (which !== 'mesa') folioMesa.guardarHoja();
    preparePage(which,sharedPage);
  }
  function open(which = tab, keyboard = false, sharedPage) {
    if (!api || api.role !== 'master' || !Object.hasOwn(tabs,which)) return;
    clearTimeout(closeTimer);
    hojas?.cancelar();
    if (!opened) {
      opened = true;
      api.arm(null);
      root().dataset.open = 'true';
      delete root().dataset.closing;
      $('spine').setAttribute('aria-expanded','true');
      $('book').hidden = false;
      $('book').inert = false;
      sound('lift');
    }
    page(which,sharedPage);
    if (keyboard) $('tab-' + tab).focus({preventScroll:true});
  }
  function close(restoreFocus = false) {
    if (!opened) return;
    hojas?.cancelar();
    folioMesa.guardarHoja();
    opened = false;
    root().dataset.open = 'false';
    root().dataset.closing = 'true';
    $('book').inert = true;
    $('spine').setAttribute('aria-expanded','false');
    sound('seat');
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      $('book').hidden = true;
      delete root().dataset.closing;
    },180);
    if (restoreFocus) $('spine').focus({preventScroll:true});
  }
  function inspect(id) {
    if (api?.role !== 'master' || !actors().some(actor => actor.id === id)) return;
    if (id !== selected) {
      $('actor-tools').open = false;
      delete $('actor-form').dataset.dirty;
    }
    selected = id;
    if (api.getSelected?.() !== id) api.select(id);
    open('ronda');
  }
  async function loadCatalog(refresh = false) {
    if (loading) return loading;
    $('catalog').setAttribute('aria-busy','true');
    $('refresh').disabled = true;
    loading = (async () => {
      try {
        const data = await api.getCatalog(refresh);
        const entries = Array.isArray(data) ? data : data?.enemies;
        if (!Array.isArray(entries)) throw new Error('El bestiario no ha llegado a la mesa.');
        catalog = entries;
        specimen = catalog.find(s => s.id === specimen)?.id || catalog[0]?.id;
        rendered.delete('specimens');
        paintCatalog(true);
        if (refresh) tell(catalog.length + ' criaturas en el bestiario.');
      } catch (error) {
        if (!catalog.length) {
          paintCatalog(true);
          $('catalog').textContent = 'El bestiario no ha llegado. Puedes volver a actualizarlo.';
        }
        tell(error.message);
      } finally {
        loading = null;
        $('refresh').disabled = false;
        $('catalog').removeAttribute('aria-busy');
      }
    })();
    return loading;
  }
  function showSpecimen(id) {
    const source = catalog.find(entry => entry.id === id);
    if (!source) return;
    specimen = id;
    const name=capitalize(source.name);
    $('species').textContent = name;
    const image = artPath(source.art);
    const take=$('take-pawn');
    take.disabled=false;take.dataset.mdSource=id;
    take.setAttribute('aria-label','Colocar '+name+' en el mapa');
    if (keyChanged('specimen-art', image)) {
      $('plate-art').style.backgroundImage = image ? 'url("' + image + '")' : '';
      if(image) $('piece-image').setAttribute('src',image); else $('piece-image').removeAttribute('src');
    }
    $('equipment-line').textContent=source.equipment?.find(i=>i.damage)?.name || source.abilities?.[0]?.name || '';
    if (keyChanged('profile',[id,source.stats])) {
      const stats=[];
      for(const [key,label] of [['vida','Vida'],['cd','CD'],['movimiento','Pasos']]){
        const value=source.stats?.[key]?.current ?? source.stats?.[key]?.max;
        if(value==null)continue;
        const group=element('div');
        group.append(element('dt','',label),element('dd','',value));stats.push(group);
      }
      $('profile').replaceChildren(...stats);
    }
    for (const row of $('catalog').querySelectorAll('[data-md-entry]')) row.setAttribute('aria-pressed',String(row.dataset.mdEntry === id));
  }
  function placementNote(){
    const size=$('size').selectedOptions[0].textContent;
    const conditions=[$('hidden').checked?'En secreto':'Visible',$('reinforcement').checked?'Refuerzo':'',size];
    $('placement-note').textContent=conditions.filter(Boolean).join(' · ');
  }
  function paintCatalog(force=false) {
    if (!catalog.length && loading && !force) return;
    const searchable = catalog.length > 6, filter = $('filter');
    $('filter-label').hidden = !searchable;
    const plain = s => s.trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const term = searchable ? plain(filter.value) : '';
    const shown = term ? catalog.filter(s => plain(s.name).includes(term)) : catalog;
    if (keyChanged('specimens',shown.map(s => [s.id,s.name,s.art]))) {
      const choices = shown.map(source => {
        const name=capitalize(source.name), row=button('md-index-entry','', 'mdEntry',source.id);
        row.setAttribute('aria-label','Consultar '+name);
        row.append(element('span','md-index-name',name));
        return row;
      });
      $('catalog').replaceChildren(...choices);
      $('catalog').dataset.many = String(shown.length > 6);
      if (!choices.length) $('catalog').textContent = term ? 'Ninguna criatura coincide.' : 'El bestiario está vacío.';
      if (choices.length && !shown.some(s => s.id === specimen)) specimen = shown[0].id;
    }
    $('specimen').hidden=!shown.length;
    root().querySelector('.md-deployment').hidden=!shown.length;
    if (!shown.length) {
      $('species').textContent = '';
      $('take-pawn').disabled=true;
      delete $('take-pawn').dataset.mdSource;
      return;
    }
    placementNote();
    showSpecimen(specimen);
  }
  function paintScene() {
    const scene = table?.scene;
    if (!scene) return;
    const form = $('map-form');
    if (!form.dataset.dirty) {
      form.elements.name.value = scene.name;
      form.elements.cols.value = scene.cols;
      form.elements.rows.value = scene.rows;
    }
    $('background-clear').hidden = !scene.background;
    $('background-add').textContent = scene.background ? 'Cambiar ilustración' : 'Colocar ilustración';
    const library = table.library || [];
    $('scenario-travel').hidden=!['campamento','botin'].includes(table.roguelite?.phase);
    if (archiveId && !library.some(entry => entry.id === archiveId)) archiveId = null;
    if (keyChanged('archive',[archiveId,library])) {
      $('shelves').replaceChildren(...library.map(entry => {
        const row = button('','', 'mdScenario',entry.id);
        row.setAttribute('aria-pressed',String(archiveId === entry.id));
        row.append(element('b','',entry.name),element('small','',entry.cols + ' × ' + entry.rows + ' · ' + entry.enemies + (entry.enemies === 1 ? ' criatura' : ' criaturas')));
        return row;
      }));
      $('open-scene').hidden = $('scenario-overwrite').hidden = !archiveId;
    }
    if (!$('save-scene').dataset.dirty) $('save-scene').elements.name.value = scene.name || '';
  }
  function setFields(form, values) {
    if (form.dataset.dirty) return;
    for (const input of form.elements) {
      if (input.type === 'checkbox') input.checked = !!values[input.name];
      else if (input.name && values[input.name] != null) input.value = values[input.name];
    }
  }
  function paintRack() {
    const critical = $('critical').checked, sides = api.dieSides || [4,6,8,10,12,20];
    if (!keyChanged('rack',[sides,critical])) return;
    $('dice').replaceChildren(...sides.filter(s => !critical || s <= 8).map(s => {
      const token = button('md-die','', 'mdDie',s), img = dieArt(s,critical);
      token.title = 'Lanzar d' + s + (critical ? ' de Crítico' : '');
      token.setAttribute('aria-label',token.title);
      if (img) token.append(img);
      token.append(element('small','','d' + s));
      return token;
    }));
  }
  function paintRoster(a) {
    $('round').textContent = 'Ronda ' + (table?.round || 1);
    const entries = actors(), active = table?.active;
    if (!keyChanged('roster',[active,a?.id,entries.map(x => [x.id,x.name,x.art,x.hidden,x.hp,x.participating])])) return;
    $('roster').replaceChildren(...entries.map(x => {
      const row = button('','', 'mdActor',x.id), name = element('span');
      row.setAttribute('aria-pressed',String(x.id === a?.id));
      const details = [x.id === active && 'Su turno',x.hidden && 'En secreto',x.participating === false && 'Refuerzo',x.hp === 0 && 'Caído'].filter(Boolean).join(' · ');
      name.append(element('b','',x.name));
      if (details) name.append(element('small','',details));
      row.append(picture(artPath(x.art),''),name);
      return row;
    }));
  }
  const damageSides = gear => Array.from(String(gear?.damage || '').matchAll(/(\d*)\s*d(4|6|8|10|12|20)\b/gi))
    .flatMap(m => Array(Math.min(12,Number(m[1] || 1))).fill(Number(m[2]))).slice(0,12);
  function paintEquipment(a) {
    const gear = a.source?.equipment || [], skills = a.source?.abilities || [];
    if (!keyChanged('armament',[a.id,gear,skills,a.hp,a.hidden,!!table?.attack])) return;
    const weapons = [...gear,...skills].flatMap((entry,index) => {
      const sides = damageSides(entry);
      if (!sides.length) return [];
      const handle = button('md-weapon','', 'mdWeapon',index), desc = element('span');
      handle.disabled = a.hidden || a.hp < 1 || !!table?.attack;
      handle.title = 'Lleva el dado de ' + entry.name + ' al rival';
      const img = dieArt(sides[0],false);
      if (img) handle.append(img);
      desc.append(element('b','',entry.name),element('small','',[entry.damage,entry.range].filter(Boolean).join(' · ')));
      handle.append(desc);
      return [handle];
    });
    $('armament').replaceChildren(...weapons);
    const details = [...gear.filter(i => !damageSides(i).length).map(item => ({item})),...skills.map((item,index) => ({item,index}))];
    $('skills').replaceChildren(...details.map(({item,index}) => {
      const row = element('details','md-skill-line');
      row.append(element('summary','',item.name));
      const text = [item.description && item.description !== '-' && !/^lorem ipsum/i.test(item.description) && item.description,
        item.traits,item.defense && 'Defensa ' + item.defense,item.damage,item.range].filter(Boolean).join(' · ');
      if (text) row.append(element('p','',text));
      if (index != null) {
        const use = button('md-ability','Jugar habilidad','mdSkill',index);
        use.disabled = a.hidden || a.hp < 1;
        row.append(use);
      }
      return row;
    }));
  }
  function paintAttack() {
    const hit = table?.attack, target = actors().find(a => a.id === hit?.to);
    const fase = mesaRoguelite.estadoGolpe(table);
    if (!keyChanged('response',[hit,target?.kind,target?.name,fase])) return;
    const record = $('response');
    record.replaceChildren();
    if (!hit || !target) return;
    const section = element('fieldset');
    section.append(element('legend','',hit.weapon || 'Ataque'),element('p','',target.name + ' recibe presión ' + hit.pressure + ' · Defensa ' + hit.guard));
    if (fase==='defensa'&&target.kind === 'enemy' && !hit.enemyGuard) {
      const dice = element('select');
      dice.id = 'md-guard-die';
      dice.setAttribute('aria-label','Dado de defensa');
      for (const sides of api.dieSides || [4,6,8]) dice.add(new Option('d' + sides,String(sides),false,sides === 6));
      section.append(dice,button('','Defender','mdRespond','guard'));
    }
    const line = element('div','md-tools');
    if(fase==='defensa')line.append(button('','Encajar','mdRespond','resolve'));
    line.append(button('','Retirar golpe','mdRespond','cancel'));
    section.append(line);
    record.append(section);
  }
  function paintRound() {
    const a = current();
    paintRoster(a);
    paintRack();
    if (!a) return;
    if ($('actor-form').dataset.actor !== a.id) {
      $('actor-form').dataset.actor = a.id;
      delete $('actor-form').dataset.dirty;
      $('actor-tools').open = false;
    }
    $('actor-name').textContent = a.name;
    $('actor-cd').textContent = 'CD ' + a.cd;
    $('life-count').textContent = 'Vida ' + a.hp + '/' + a.maxHp;
    $('wounds-count').textContent = 'Heridas ' + (a.maxHp - a.hp);
    $('lifetrack').querySelector('[data-md-life="-1"]').disabled = a.hp < 1;
    $('lifetrack').querySelector('[data-md-life="1"]').disabled = a.hp >= a.maxHp;
    $('visibility').hidden = $('remove').hidden = a.kind === 'hero';
    const blocker = $('actor-form').elements.blocksVision;
    if (blocker) blocker.parentElement.hidden = a.kind === 'hero';
    $('visibility').textContent = a.hidden ? 'Revelar en mesa' : 'Ocultar en mesa';
    $('participate').textContent = a.participating === false ? 'Incorporar a la ronda' : 'Pasar a refuerzos';
    $('call').disabled = !!(table?.attack || a.id === table?.active || a.hidden || !a.hp || a.participating === false);
    $('undo-move').disabled = !a.canUndoMove;
    $('next-turn').disabled = $('next-round').disabled = !!table?.attack;
    setFields($('actor-form'),a);
    paintEquipment(a);
    paintAttack();
  }
  async function invitation() {
    try {
      const address = await api.invite(), url = new URL(address,location.href);
      if (!address || !/^https?:$/.test(url.protocol)) return;
      if (url.href === previewUrl) return;
      previewUrl = url.href;
      $('invitation').value = url.href;
      $('preview').href = url.href;
    } catch { tell('La invitación aún no está disponible.'); }
  }
  function paintAccess() {
    const scene = table?.scene;
    if (scene) {
      $('published').checked = !!scene.published;
      $('vision').checked = !!scene.vision;
      if (document.activeElement !== $('radius')) $('radius').value = scene.radius || 5;
      $('radius').disabled = !scene.vision;
    }
    $('control').checked = !!actors().find(a => a.id === 'bran')?.controlledBy?.includes('player');
  }
  function paintLog() {
    if (keyChanged('log',table?.log)) {
      $('log').replaceChildren(...(table?.log || []).slice(-30).reverse().map(entry => {
        const line = element('li');
        line.append(element('i','','R' + entry.round),document.createTextNode(entry.text || ''));
        return line;
      }));
      if (!$('log').childElementCount) $('log').append(element('li','','Aún no hay anotaciones.'));
    }
  }
  function paint() {
    if (!opened) return;
    $('running-title').textContent=table?.scene.name || 'Cuaderno del máster';
    if (tab === 'ronda') { paintRound(); paintLog(); }
    else if (tab === 'bestiario') paintCatalog();
    else if (tab === 'escena') paintScene();
    else paintAccess();
  }
  function spawnIntent(source) {
    return {op:'spawn',fields:{source:source.id,size:Number($('size').value),hidden:$('hidden').checked,participating:!$('reinforcement').checked},label:'Coloca ' + capitalize(source.name) + ' en una losa'};
  }
  function arm(intent) {
    close();
    api.arm(intent);
    document.getElementById('board')?.focus({preventScroll:true});
  }
  function weaponIntent(index) {
    const a = current();
    if (!a) return;
    const item = [...(a.source?.equipment || []),...(a.source?.abilities || [])][index];
    const sides = damageSides(item);
    if (!item || !sides.length) return;
    return {op:'attack',fields:{actor:a.id,item:Number(index),sides:sides[0]},physical:true,label:'Deja el dado de ' + item.name + ' sobre el rival'};
  }
  function roll(spec, throwGesture) {
    close();
    Promise.resolve(api.physicalRoll({...spec,...throwGesture})).catch(error => tell(error.message));
  }
  function grip(target) {
    if (target.id === 'md-spine') return {type:'spine'};
    if (target.id === 'md-gold') return {type:'gold',intent:{op:'oro',fields:{},label:'Deja la moneda en una losa'}};
    if (target.hasAttribute('data-md-source')) {
      const source = catalog.find(s => s.id === target.dataset.mdSource);
      if (source) { showSpecimen(source.id); return {type:'spawn',intent:spawnIntent(source)}; }
    }
    if (target.hasAttribute('data-md-weapon')) {
      const intent = weaponIntent(target.dataset.mdWeapon);
      if (intent) return {type:'weapon',intent};
    }
    if (target.hasAttribute('data-md-die') && current()) {
      return {type:'die',spec:{op:'free',actor:current().id,sides:Number(target.dataset.mdDie),critical:$('critical').checked}};
    }
    if (target.hasAttribute('data-md-life') && current()) return {type:'life',delta:Number(target.dataset.mdLife),id:current().id};
  }
  function press(e) {
    if (gesture || e.button !== 0 || !e.isPrimary) return;
    const handle = e.target.closest('button');
    if (!handle || handle.disabled) return;
    const pickup = grip(handle);
    if (!pickup) return;
    e.preventDefault();
    const rect = (handle.querySelector('img') || handle).getBoundingClientRect();
    gesture = {...pickup,handle,pointer:e.pointerId,x:e.clientX,y:e.clientY,trail:[{x:e.clientX,y:e.clientY,t:performance.now()}],moving:false,
      sourceWidth:rect.width,sourceHeight:rect.height,sourceX:rect.x+rect.width/2,sourceY:rect.y+rect.height/2};
    if (pickup.type === 'spine') root().dataset.pulling = 'true';
    if (pickup.type === 'life') {
      const from = handle.querySelector('.md-well i'), copy = from.cloneNode();
      const rect = from.getBoundingClientRect();
      copy.className = 'md-held-life';
      Object.assign(copy.style,{width:rect.width+'px',height:rect.height+'px'});
      root().append(copy);
      gesture.copy = copy;
    }
    // El pliego pasa a inert al empezar a arrastrar. La captura pertenece al lomo del cuaderno.
    root().setPointerCapture?.(e.pointerId);
  }
  function raisePiece(g) {
    const pawn = g.type === 'spawn', gold = g.type === 'gold';
    const sides = g.spec?.sides || g.intent?.fields.sides;
    const geo = !pawn && !gold && typeof dieShapes !== 'undefined' && dieShapes.has(sides) && typeof paintDieAt === 'function';
    const minted = gold && typeof renderLootModel === 'function' && lootMeshes.oro;
    let piece;
    if (pawn) piece = picture(artPath(catalog.find(s => s.id === g.intent.fields.source)?.art),'md-held-medal');
    else if (geo || minted) piece = element('canvas','md-held-die');
    else if (gold) piece = picture($('coin-art').src,'md-held-die');
    else piece = dieArt(sides,g.spec?.critical) || element('span','md-held-die','d' + sides);
    piece.className = pawn ? 'md-held-medal' : 'md-held-die';
    piece.setAttribute('aria-hidden','true');
    const tile = typeof view !== 'undefined' && view.tile || 80;
    const width = pawn ? Math.min(200,Math.max(28,tile * .68 * g.intent.fields.size)) : gold ? Math.max(24,tile*.36) : Math.max(26,2 * tile * (typeof dieSize === 'function' ? dieSize(sides) : .25));
    const height = pawn ? width*.86 : width;
    Object.assign(piece.style,{left:'0',top:'0',width:width+'px',height:height+'px'});
    if (geo || minted) {
      g.canvas = piece;
      const pixels = Math.max(64,Math.min(320,Math.ceil(width * Math.min(window.devicePixelRatio||1,2))));
      piece.width = piece.height = pixels;
      if (geo) {
        g.die = {sides,finish:g.spec?.critical ? 'critical' : finishes[sides]};
        g.level = dockedAttitude(sides,sides === 6 ? 5 : sides === 10 ? 0 : sides,view.portrait);
      } else g.mint = {};
    }
    root().append(piece);g.copy = piece;
    let px = g.sourceX, py = g.sourceY, vx = 0, vy = 0, angle = 0, scale = Math.min(1,g.sourceWidth/width), last = performance.now();
    function frame(now) {
      if (gesture !== g) return;
      const dt = Math.min(.035,Math.max(.005,(now-last)/1000)); last = now;
      const dest = g.trail.at(-1), lift = (g.touch ? 13 : 6);
      const damp = Math.exp(-23*dt);
      vx = (vx+(dest.x-px)*620*dt)*damp;
      vy = (vy+(dest.y-lift-py)*620*dt)*damp;
      px += vx*dt; py += vy*dt;
      angle += (Math.max(-11,Math.min(11,vx*.017))-angle)*(1-Math.exp(-16*dt));
      scale += (1-scale)*(1-Math.exp(-12*dt));
      piece.style.transform = 'translate3d('+(px-width/2)+'px,'+(py-height/2)+'px,0) scale('+scale+')'+(pawn?' rotate('+angle+'deg)':'');
      if (geo || minted) {
        const tilt = new C.Quaternion();
        tilt.setFromEuler(Math.max(-.45,Math.min(.45,vy*.00065)),Math.max(-.45,Math.min(.45,-vx*.00065)),angle*.018);
        g.q = geo ? tilt.mult(g.level) : tilt;
        const ctx = piece.getContext('2d'), side = piece.width;
        ctx.clearRect(0,0,side,side);
        if (geo) paintDieAt(ctx,g.die,g.q,{x:side/2,y:side/2},side*.47);
        else ctx.drawImage(renderLootModel('oro',g.q,side,g.mint),0,0);
        g.screen = {x:px,y:py};
      }
      g.frame = requestAnimationFrame(frame);
    }
    frame(performance.now());
  }
  function pull(e) {
    const g = gesture;
    if (!g || e.pointerId !== g.pointer) return;
    const {clientX:x,clientY:y} = e, t = performance.now();
    if (!g.moving && Math.hypot(x-g.x,y-g.y) < 7) return;
    if (!g.moving) {
      g.moving = true;
      if (g.type === 'spine') open();
      else if (g.type !== 'life') close();
      if (['spawn','weapon','die','gold'].includes(g.type)) { g.touch = e.pointerType === 'touch'; raisePiece(g); }
      sound('lift');
    }
    g.trail.push({x,y,t});
    while (g.trail.length > 2 && g.trail[1].t < t-80) g.trail.shift();
    if (g.type === 'spawn' || g.type === 'gold') api.previewPlacement?.(g.intent,x,y);
    if (g.type === 'life' && g.copy) {
      g.copy.style.display = 'block';
      g.copy.style.left = x+'px';
      g.copy.style.top = y+'px';
    }
    e.preventDefault();
  }
  function actorAt(cell, excluded) {
    return actors().find(a => a.id !== excluded && !a.hidden && a.hp > 0 && cell.x >= a.x && cell.y >= a.y &&
      cell.x < a.x + Math.max(1,a.size) && cell.y < a.y + Math.max(1,a.size));
  }
  function release(e, cancelled = false) {
    const g = gesture;
    if (!g || g.pointer !== e.pointerId) return;
    gesture = null;
    if (root().hasPointerCapture?.(e.pointerId)) root().releasePointerCapture(e.pointerId);
    delete root().dataset.pulling;
    if (g.frame) cancelAnimationFrame(g.frame);
    g.copy?.remove();
    if ((g.type === 'spawn' || g.type === 'gold') && g.moving) api.previewPlacement?.(null);
    lastGrip = g.handle;
    ignoreClicksBefore = performance.now() + 360;
    if (cancelled) return;
    folioMesa.toqueResuelto(e,g.handle);
    if (g.type === 'spine') { if (!opened) open(); return; }
    const {clientX:x,clientY:y} = e;
    if (g.type === 'life') {
      const to = document.elementFromPoint(x,y)?.closest('[data-md-life]');
      if (!g.moving || (to && Number(to.dataset.mdLife) === -g.delta)) command('health',{actor:g.id,delta:g.delta});
      return;
    }
    if (!g.moving) {
      if (g.type === 'die') roll(g.spec);
      else arm(g.intent);
      return;
    }
    const cell = api.scenePoint(x,y);
    if (!cell) return;
    if (g.type === 'gold') {
      const q = g.q ? [g.q.x,g.q.y,g.q.z,g.q.w] : [0,0,0,1];
      command('loot',{action:'place',kind:'oro',pose:{x:cell.x,y:cell.y,z:.08,q}});
      return;
    }
    const trail = g.trail, then = trail[0], last = trail.at(-1);
    const duration = Math.max(16,performance.now()-then.t);
    const speed = performance.now()-last.t > 120 ? {x:0,y:0} : {x:(x-then.x)*1000/duration,y:(y-then.y)*1000/duration};
    const thrown = {client:{x,y},velocity:speed};
    if (g.q && typeof tablePoint === 'function') {
      const pointer = tablePoint({x,y}), from = tablePoint(g.screen), z = .43;
      const world = ground(from.x,from.y + z*view.tile*view.lift);
      thrown.gesture = {point:pointer,vx:speed.x,vy:speed.y,models:[{...world,z,q:g.q}]};
    }
    if (g.type === 'die') roll(g.spec,thrown);
    if (g.type === 'spawn') command('spawn',{...g.intent.fields,x:cell.x,y:cell.y});
    if (g.type === 'weapon') {
      const target = actorAt(cell,g.intent.fields.actor);
      if (target) roll({op:'attack',...g.intent.fields,target:target.id},thrown);
      else arm(g.intent);
    }
  }
  async function copyInvitation() {
    await invitation();
    const input = $('invitation');
    if (!input.value) return;
    try {
      if (!navigator.clipboard || !window.isSecureContext) throw new Error();
      await navigator.clipboard.writeText(input.value);
      tell('Invitación copiada.');
    } catch {
      input.focus(); input.select();
      try {
        if (document.execCommand('copy')) { tell('Invitación copiada.'); return; }
      } catch {}
      tell('El enlace está seleccionado para copiarlo.');
    }
  }
  async function placeBackground(file) {
    if (!file) return;
    if (!['image/png','image/jpeg','image/webp','image/avif'].includes(file.type)) { tell('Elige una ilustración PNG, JPG, WebP o AVIF.'); return; }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const maxBytes=12*1024*1024, side=Math.max(img.naturalWidth,img.naturalHeight);
      let blob=file;
      if(side>5376||file.type==='image/avif'||file.size>maxBytes){
        const raster=document.createElement('canvas');
        let scale=Math.min(1,5376/side);
        do{
          raster.width=Math.max(1,Math.round(img.naturalWidth*scale));
          raster.height=Math.max(1,Math.round(img.naturalHeight*scale));
          const ink=raster.getContext('2d');ink.imageSmoothingQuality='high';
          ink.drawImage(img,0,0,raster.width,raster.height);
          blob=await new Promise(resolve=>raster.toBlob(resolve,'image/webp',.93));
          if(!blob)throw Error('No se pudo preparar el mapa.');
          scale*=.85;
        }while(blob.size>maxBytes);
        raster.width=raster.height=1;
      }
      const data=await new Promise((resolve,reject)=>{
        const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);
      });
      return await command('background',{data});
    } catch { tell('No se pudo leer la ilustración del mapa.'); }
    finally { URL.revokeObjectURL(url); $('image').value = ''; }
  }
  function grabKey(e, btn) {
    if (btn.id === 'md-spine') { open(tab,e.detail === 0); return true; }
    const piece = grip(btn);
    if (!piece) return false;
    if (piece.type === 'life') command('health',{actor:piece.id,delta:piece.delta});
    else if (piece.type === 'die') roll(piece.spec);
    else arm(piece.intent);
    return true;
  }
  function tap(e) {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled || btn.type === 'submit') return;
    if (e.detail !== 0 && btn === lastGrip && performance.now() < ignoreClicksBefore) { e.preventDefault(); return; }
    if (btn.dataset.mdEntry) { showSpecimen(btn.dataset.mdEntry); return; }
    if (grabKey(e,btn)) return;
    const ds = btn.dataset, a = current(), actor = a?.id;
    if (ds.mdTab) { hojas.ir(ds.mdTab); return; }
    if (btn.id === 'md-prev' || btn.id === 'md-next') { hojas.avanzar(btn.id === 'md-next'?1:-1); return; }
    if (ds.mdActor) { api.select(ds.mdActor); inspect(ds.mdActor); return; }
    if (ds.mdFog) { arm({op:'fog',fields:{mode:ds.mdFog},label:ds.mdFog === 'hide' ? 'Pinta niebla en las losas' : 'Descubre las losas'}); return; }
    if (ds.mdMapTool) { arm({op:ds.mdMapTool,fields:{},label:ds.mdMapTool === 'measure' ? 'Traza la distancia entre dos losas' : 'Elige la losa que verá el grupo'}); return; }
    if (ds.mdEdge) { arm({op:'edge',fields:{kind:ds.mdEdge},label:btn.textContent + ' en el borde de una losa'}); return; }
    if (ds.mdScenario) {
      archiveId = ds.mdScenario;
      paintScene();
      const entry = table.library.find(scene => scene.id === archiveId);
      if (entry) {
        $('save-scene').elements.name.value = entry.name;
        $('save-scene').dataset.dirty = 'true';
      }
      return;
    }
    if (ds.mdAll) { command('fog',{mode:ds.mdAll,all:true}); return; }
    if (ds.mdSkill != null) { command('ability',{actor,index:Number(ds.mdSkill)}); return; }
    if (ds.mdRespond && table.attack) {
      const {to:actor,rolls:[anchor]}=table.attack;
      if(ds.mdRespond==='guard')roll({op:'guard',actor,anchor,sides:Number($('guard-die').value)});
      else command(ds.mdRespond,{actor,anchor});
      return;
    }
    switch (btn.id) {
      case 'md-shut': close(e.detail === 0); break;
      case 'md-board-rule': close(); reglaTablero.abrir(); break;
      case 'md-place-prop': {
        const prop = $('prop');
        arm({op:'prop',fields:{kind:prop.value},label:prop.selectedOptions[0].textContent + ' · Elige una losa'});
        break;
      }
      case 'md-background-add': $('image').click(); break;
      case 'md-background-clear': command('background',{data:null}); break;
      case 'md-scenario-open': command('scenario',{action:'open',id:archiveId}).then(ok => { if (ok !== false) close(); }); break;
      case 'md-scenario-travel': command('scenario',{action:'travel',id:archiveId}).then(ok => { if (ok !== false) close(); }); break;
      case 'md-scenario-overwrite': {
        const form = $('save-scene');
        if (form.reportValidity()) command('scenario',{action:'save',id:archiveId,name:form.elements.name.value.trim()});
        break;
      }
      case 'md-call': command('turn',{actor}); break;
      case 'md-next-turn': command('pass',{actor:table?.active || 'bran'}); break;
      case 'md-next-round': command('round'); break;
      case 'md-visibility': command('visibility',{actor}); break;
      case 'md-participate': command('participate',{actor,enabled:a.participating === false}); break;
      case 'md-remove': command('remove',{actor}); break;
      case 'md-undo-move': command('undoMove',{actor}); break;
      case 'md-refresh': loadCatalog(true); break;
      case 'md-copy': copyInvitation(); break;
      case 'md-rotate': command('invite',{rotate:true}).then(result => {
        if (result !== false) { invitation(); tell('Se ha emitido una nueva invitación.'); }
      }); break;
    }
  }
  function change(e) {
    const el = e.target;
    switch (el.id) {
      case 'md-size': case 'md-hidden': case 'md-reinforcement': placementNote(); break;
      case 'md-image': placeBackground(el.files[0]); break;
      case 'md-critical': paintRack(); break;
      case 'md-published': command('scene',{published:el.checked}); break;
      case 'md-vision': command('scene',{vision:el.checked}); break;
      case 'md-radius':
        if (el.value && el.reportValidity()) command('scene',{radius:Number(el.value)});
        break;
      case 'md-control': command('control',{actor:'bran',enabled:el.checked}); break;
    }
  }
  async function submit(e) {
    const form = e.target;
    if (form === $('save-scene')) {
      e.preventDefault();
      if (await command('scenario',{action:'save',name:form.elements.name.value.trim()}) !== false) {
        delete form.dataset.dirty; paintScene();
      }
      return;
    }
    if (form !== $('map-form') && form !== $('actor-form')) return;
    e.preventDefault();
    const fields = {};
    for (const input of form.elements) {
      if (input.name) fields[input.name] = input.type === 'checkbox' ? input.checked : input.name === 'name' ? input.value.trim() : Number(input.value);
    }
    const map = form === $('map-form');
    if (!map) fields.actor = current()?.id;
    const result = await command(map ? 'scene' : 'edit',fields);
    if (result !== false) { delete form.dataset.dirty; paint(); }
  }
  function keys(e) {
    if (e.key === 'Escape' && opened) { e.preventDefault(); close(true); return; }
    const ribbon = e.target.closest('[data-md-tab]');
    if (!ribbon || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
    const names = Object.keys(tabs);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? names.length-1 : (names.indexOf(ribbon.dataset.mdTab)+(e.key === 'ArrowLeft' ? names.length-1 : 1))%names.length;
    e.preventDefault();
    hojas.ir(names[next]); $('tab-'+names[next]).focus({preventScroll:true});
  }
  function start(bridge) {
    api = bridge;
    const kit = root();
    if (!kit) return;
    kit.hidden = api.role !== 'master';
    if (kit.hidden) { close(); return; }
    if (!bound) {
      bound = true;
      if (typeof assets !== 'undefined') $('coin-art').src = assets.gold;
      imbuePaper();
      hojas=encuadernarHojas(kit,Object.keys(tabs),{
        actual:()=>tab, abierta:()=>opened, preparar:preparePage, confirmar:page,
        descartar:which=>{if(which==='mesa'&&tab!=='mesa')folioMesa.guardarHoja();},
        sonido:()=>sound('slide')
      });
      kit.addEventListener('pointerdown',press);
      kit.addEventListener('pointermove',pull);
      kit.addEventListener('pointerup',e => release(e));
      kit.addEventListener('pointercancel',e => release(e,true));
      kit.addEventListener('lostpointercapture',e => release(e,true));
      kit.addEventListener('click',tap);
      kit.addEventListener('change',change);
      kit.addEventListener('submit',submit);
      kit.addEventListener('input',e => {
        if (e.target.form) e.target.form.dataset.dirty = 'true';
        if (e.target === $('filter')) paintCatalog();
      });
      kit.addEventListener('contextmenu',e => {
        if (e.target.closest('[data-md-source],[data-md-die],[data-md-weapon],[data-md-life],#md-gold,#md-spine')) e.preventDefault();
      });
      document.addEventListener('keydown',keys);
    }
  }
  function update(snapshot) {
    const next = snapshot?.table || snapshot;
    if (table && table.scene?.instance !== next?.scene?.instance) {
      for (const name of ['map-form','save-scene','actor-form']) delete $(name).dataset.dirty;
      archiveId = null;
    }
    table = next;
    if (selected && !actors().some(a => a.id === selected)) {
      selected = null; delete $('actor-form').dataset.dirty;
    }
    paint();
    if (opened && tab === 'mesa') invitation();
  }
  return {start,update,open,close,inspect,placeBackground,isOpen:() => opened,
    resumen:()=>({abierto:opened,hoja:tab,criatura:catalog.find(c=>c.id===specimen)?.name||null,hojeando:hojas?.enMovimiento()||false})};
})();
