// El Patio se distribuye como un HTML autónomo. Mantener intacta la copia
// original y montar los materiales en el mismo cierre que la simulación.
const { readFileSync, statSync } = require('node:fs');
const path = require('node:path');
const { minerales, laminas, estudio } = require('./texturas.json');
const chestPath = path.join(__dirname, 'cofre-tallado.bin');

// Sólo el HTML común. La ficha de cada puesto y sus credenciales viajan
// después, por la API de la sala. Cualquier cambio de fuente invalida la copia.
let montaje;
function revision(file) {
  const { size, mtimeMs } = statSync(file);
  return size + '/' + mtimeMs;
}
function directedRelief(page, { external = false } = {}) {
  // La caja anterior se puede dibujar aunque falte la exportación de Blender.
  const chest = statSync(chestPath, { throwIfNoEntry: false });
  const chestVersion = chest ? chest.size + '-' + chest.mtimeMs : null;
  if (
    montaje?.page === page &&
    montaje.chestVersion === chestVersion &&
    montaje.external === external &&
    montaje.files.every(([file, rev]) => revision(file) === rev)
  )
    return montaje.html;
  const files = [];
  function read(file, encoding = 'utf8') {
    files.push([file, revision(file)]);
    return readFileSync(file, encoding);
  }
  const chestUrl = !chestVersion
    ? null
    : external
      ? '/velada/cofre-tallado.bin?v=' + chestVersion
      : 'data:application/octet-stream;base64,' + readFileSync(chestPath, 'base64');
  let walnut = '/velada/nogal-de-mesa.webp';
  const source = (file) =>
    read(path.join(__dirname, file)).replaceAll(
      '/velada/nogal-de-mesa.webp',
      walnut
    );
  // La versión autónoma incluye todos los materiales. El navegador carga
  // sólo los que se ven y puede reutilizarlos entre puestos de una misma mesa.
  const stones = Object.fromEntries(
    minerales.map((name) => {
      const file = path.join(__dirname, name + '.webp');
      if (!external)
        return [name, 'data:image/webp;base64,' + read(file, 'base64')];
      const stamp = revision(file);
      files.push([file, stamp]);
      return [
        name,
        '/velada/texturas/' + name + '.webp?v=' + stamp.replace('/', '-'),
      ];
    })
  );
  const sculptures = {};
  let tapiz = '';
  for (const name of estudio) {
    const file = path.join(__dirname, 'estudio', name);
    if (!statSync(file, { throwIfNoEntry: false })) continue;
    if (external) {
      const stamp = revision(file);
      files.push([file, stamp]);
      sculptures[name] = '/velada/estudio/' + name + '?v=' + stamp.replace('/', '-');
    } else {
      const mime = name.endsWith('.bin') ? 'application/octet-stream' : 'image/webp';
      sculptures[name] = 'data:' + mime + ';base64,' + read(file, 'base64');
    }
    // El tapiz es fondo de la lupa. Se incluye una vez en la hoja de
    // estilo, sin repetir sus bytes en el catálogo de mallas del HTML.
    if (name === 'tapiz.webp') {
      tapiz = sculptures[name];
      delete sculptures[name];
    }
  }
  let html = read(page);
  if (external) {
    // Sólo separar las imágenes de la lista pública que coinciden byte a
    // byte con la edición del Patio. Si cambia un grabado, la versión
    // incrustada sigue siendo la referencia hasta su siguiente revisión.
    const prints = new Map();
    for (const name of laminas) {
      const file = path.join(path.dirname(page), 'arte', name);
      const copy = read(file, 'base64');
      const stamp = files[files.length - 1][1];
      const url = '/velada/laminas/' + name + '?v=' + stamp.replace('/', '-');
      if (name === 'nogal-de-mesa.webp') walnut = url;
      prints.set(copy, url);
    }
    html = html.replace(
      /data:image\/webp;base64,([A-Za-z0-9+/=]+)/g,
      (original, body) => prints.get(body) || original
    );
  }
  function insert(anchor, replacement) {
    if (!html.includes(anchor))
      throw new Error('Cambió el punto de montaje del Patio: ' + anchor);
    html = html.replace(anchor, () => replacement);
  }
  function section(start, end, body) {
    const from = html.indexOf(start),
      to = html.indexOf(end, from);
    if (from < 0 || to < 0)
      throw new Error('Cambió el bloque del Patio ' + start);
    html = html.slice(0, from) + body + html.slice(to);
  }
  insert('<title>', '<title>Velada · ');
  const maxSide = 26;
  for (const axis of ['cols', 'rows']) {
    for (const key of [`name="${axis}"`, `id="regla-${axis}" type="range"`])
      insert(`${key} min="2" max="24"`, `${key} min="2" max="${maxSide}"`);
  }
  insert(
    '</head>',
    '<style>' + source('tallas.css') + source('mesa.css') + source('ficha-bran.css') + source('guia-bran.css') +
      source('estudio.css').replace('/velada/estudio/tapiz.webp', tapiz) + source('cantera-bran.css') + source('velas.css') + source('sitios.css') + source('codice.css') + source('cartas.css') + source('luna.css') + '</style></head>'
  );
  // El Patio llamaba masterPrototype a dos cosas distintas. El mueble
  // profundo y su bandeja sí se comparten. La dirección de sala, nunca.
  insert('const masterPrototype = partidaDirigida &&',
    'const dirigeVelada = partidaDirigida &&');
  insert("document.body.toggleAttribute('data-ficha-manual',masterPrototype);",
    "const masterPrototype=dirigeVelada||(partidaDirigida&&new URLSearchParams(location.search).get('ficha')==='bran');document.body.toggleAttribute('data-ficha-manual',masterPrototype);");
  insert('<option value=".5">½ casilla</option><option value="1" selected>1 × 1</option>'+
    [2,3,4].map(n=>`<option value="${n}">${n} × ${n}</option>`).join(''),
    '<option value=".5" selected>Normal · ½</option>'+
    [1,2,3,4].map(n=>`<option value="${n}">Grande · ${n} × ${n}</option>`).join(''));
  // El sello de jefe sólo decide la taracea del canto. El tamaño de la
  // criatura y el turno de iniciativa siguen siendo elecciones independientes.
  insert(' Como refuerzo</label>', ' Como refuerzo</label>' +
    '<label class="md-check" id="md-sello" hidden><input id="md-boss" type="checkbox"> Jefe</label>');
  // El bloque inicial incluye las ilustraciones y el motor de física.
  // Separarlo antes de montar los adaptadores evita copiarlo en cada inserción.
  const entry = html.indexOf('let camaraMapa=null;');
  if (entry < 0) throw new Error('No se encuentra la cámara del Patio');
  const portada = html.slice(0, entry);
  html = html.slice(entry);
  insert(
    'Number(button.dataset.paso)>24',
    'Number(button.dataset.paso)>Number(input.max)'
  );
  // El servidor decide qué parte de cada zona ve este puesto. El volumen se
  // construye exclusivamente a partir de esa proyección, incluidos los cambios.
  // Sólo las tintas impresas en la piedra invalidan la imagen del tablero.
  // Río, Turquesa y los demás relieves tienen su propia capa y su propia firma.
  insert(
    'JSON.stringify([terrain,esMaster,next.utiles?.areas,next.utiles?.surface,next.magia?.nieblas])',
    'JSON.stringify([terrain,esMaster,relieveDeZonas.enPlano(next.utiles?.areas),next.utiles?.surface,next.magia?.nieblas])'
  );
  insert(
    'JSON.stringify([tools().areas,tools().surface,tools().under,branchList.map(',
    'JSON.stringify([relieveDeZonas.enPlano(tools().areas),tools().surface,tools().under,branchList.map('
  );
  // La consulta del máster y la cámara del invitado sólo necesitan el
  // recorte enviado a ese puesto. Conservar la impresión en la vista 2D.
  section(
    'const branchList=tools().branches||[],seen=',
    'const mark=JSON.stringify([relieveDeZonas.enPlano(tools().areas)',
    'const branchList=tools().branches||[];visibleBranches(branchList);\n    '
  );
  insert(
    'function treeImage(art){',
    `let branchSource=null;
  function visibleBranches(list){
    if(list===branchSource)return branches;
    branchSource=list;
    const seen=new Set(list.map(p=>p.key));
    for(const key of branches.keys())if(!seen.has(key))branches.delete(key);
    for(const tile of list)if(!branches.has(tile.key)){
      const image=new Image();
      branches.set(tile.key,null);
      image.onload=()=>{
        if(!branches.has(tile.key))return;
        branches.set(tile.key,image);
        if(camaraLibre.volumen)visualDirty=true;else repaintTrees();
      };
      image.src=tile.image;
    }
    return branches;
  }
  function treeImage(art){`
  );
  insert(
    'for(const tile of state.branches||[]){',
    'if(!camaraLibre.volumen)for(const tile of state.branches||[]){'
  );
  // El visor usa la misma lectura que recibe el puesto. No sustituir table,
  // credentials o revision de la sesión, ni crear un segundo cliente de juego.
  insert(
    'async function leerMapa(ref,signal){',
    'async function leerMapa(ref,signal,key=credentials.key){'
  );
  insert(
    "headers:{Authorization:'Bearer '+credentials.key},cache:'no-store',signal",
    "headers:{Authorization:'Bearer '+key},cache:'no-store',signal"
  );
  insert(
    'const state=tools(),f=state.surface;',
    'const state=miradaDeMesa.vista?.utiles||tools(),f=state.surface;'
  );
  insert(
    'cartografiaDirigida.actualizar(table,master,leerMapa);',
    'miradaDeMesa.recibir(table,master,leerMapa);'
  );
  insert(
    'if(!ghost)utilesCanvas.refreshFloor();',
    'if(!ghost&&!camaraLibre.compatible)utilesCanvas.refreshFloor();'
  );
  insert(
    'ghost=null;utilesCanvas.refreshFloor();',
    'ghost=null;if(!camaraLibre.compatible)utilesCanvas.refreshFloor();'
  );
  insert(
    'if(floorView?.stamp!==stamp){',
    'if(!camaraLibre.compatible&&floorView?.stamp!==stamp){'
  );
  insert(
    'function stencil(g,area,s){',
    'function stencil(g,area,s,overlay=false){if(!overlay&&camaraLibre.volumen&&relieveDeZonas.handles(area.kind))return;if(muestrasDeSuelo.flat(g,area))return;'
  );
  insert(
    'function frameDue(ts){',
    'function frameDue(ts){if(camaraLibre.volumen)return false;'
  );
  insert(
    'const a=magic.nieblas||[],b=magic.barreras||[];',
    'const a=camaraLibre.volumen?[]:magic.nieblas||[],b=magic.barreras||[];'
  );
  insert(
    'function draw(ctx,transform,intent,stroke,c){',
    `function draw(ctx,transform,intent,stroke,c){
      if(camaraLibre.volumen){relieveDeZonas.print(ctx,transform);return;}`
  );
  insert(
    'const mark=cells(intent,stroke,c);if(!mark.length)return;',
    `const mark=cells(intent,stroke,c);if(!mark.length)return;
      const release=relieveDeZonas.hold(intent,mark,sceneId);`
  );
  insert(
    "if(await command('util.area',{...intent.fields,cells:mark})&&instance===sceneId)",
    `const erase=intent.fields.paint==='erase';
    const op=erase?'util.areaGoma':'util.area';
    if(await command(op,{...intent.fields,cells:mark}).finally(release)&&instance===sceneId)`
  );
  // El servidor decide el orden de las capas incluso al borrar varias en
  // un trazo. La clave del último gesto sólo viaja al puesto del máster.
  insert(
    'zones=next.utiles?.areas||[];',
    `zones=next.utiles?.areas||[];
    gone=next.utiles?.undoArea;
    if(ui)ui.undo.hidden=!gone;
    muestrasDeSuelo.trim(sceneId,zones);`
  );
  insert('gone=z;clear();fill();', 'clear();fill();');
  section(
    'if(!gone||busy)return;',
    'function key(e){',
    `
    if(!gone||busy)return;
    const instance=sceneId,prior=new Set(zones.map(z=>z.id));busy=true;
    try {
      if(await command('util.areaDeshacer',{key:gone})&&instance===sceneId){
        selected=zones.find(z=>!prior.has(z.id))?.id||get()?.id||null;
        fill();visualDirty=true;
      }
    } finally {busy=false;}
  }
  `
  );
  insert(
    'selected=intent.fields.id||zones.find(z=>!before.has(z.id))?.id||null;',
    'selected=zones.find(z=>z.id===intent.fields.id||!before.has(z.id))?.id||null;'
  );
  insert(
    'return {actualizar,mount,setArm,clear,active,claims,begin,move,up,cancel,key,moving:',
    'return {cells,grab:()=>ghost,focus:()=>active()?get():null,actualizar,mount,setArm,clear,active,claims,begin,move,up,cancel,key,moving:'
  );
  // La botonera táctil y las muestras usan la misma herramienta de pintado
  // que el formulario accesible. Sólo se envía la orden al terminar el trazo.
  insert(
    'for(const node of ui.edit)node.disabled=!z;',
    'for(const node of ui.edit)node.disabled=!z;muestrario.sync(z);'
  );
  // El primer toque elige la superficie superior. Otro toque en la
  // misma coordenada pasa a la siguiente, sin cambiar el orden de la sala.
  insert(
    'const z=at(w);',
    'const z=muestrario.pickLayer(w,zones,get())||at(w);'
  );
  insert(
    'drag={id:e.pointerId,z,w,x:e.clientX,y:e.clientY,dx:0,dy:0};',
    `drag={id:e.pointerId,z,w,x:e.clientX,y:e.clientY,dx:0,dy:0,
      cycle:muestrario.touchCell()};`
  );
  insert(
    'const [dx,dy]=clipped(drag.z,',
    'muestrario.binHover(e,true); const [dx,dy]=clipped(drag.z,'
  );
  insert(
    'endDrag();if(!busy)clearGhost();',
    'endDrag();muestrario.binHover(null,false);if(!busy)clearGhost();'
  );
  insert(
    'const {dx,dy,z}=drag;endDrag();',
    `const {dx,dy,z,cycle}=drag;
    const slot=muestrario.putAway(e,!!ghost||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>=5);
    endDrag();
    if(slot){clearGhost();if(slot==='remove')remove();e.preventDefault();return true;}
    if(!ghost && !dx && !dy && cycle)muestrario.nextLayer();`
  );
  insert(
    "const add=btn('Marcar zona',()=>start('replace'));",
    "const add=btn('Marcar zona',()=>get()&&muestrario.installed?clear():start('replace'));"
  );
  insert(
    'ui={panel,form,hint,kind,facing,name,summary,details,edit:[edit,plus,minus,borrar],undo,id:null};',
    `ui={panel,form,hint,kind,facing,name,summary,details,edit:[edit,plus,minus,borrar],undo,id:null};
    function selectLayer(id) {
      if(!active()||busy||drag||armedHere||!zones.some(z=>z.id===id))return;
      selected=id;fill();visualDirty=true;
    }
    muestrario.mount(ui,{start,get,clear,arm,cancel,remove,restore,notice,toggle,toggleLayer,controls,help,title,shape,add,names,selectLayer});`
  );
  insert(
    "const fields=intent==='replace'?{kind:kind.value,name:name.value.trim(),facing:facing.value}",
    "const fields=intent==='replace'?muestrario.paint({kind:kind.value,name:name.value.trim(),facing:facing.value})"
  );
  insert(
    "command('util.area',{id:z.id,kind:kind.value,name:name.value.trim(),facing:facing.value})",
    "command('util.area',muestrario.paint({id:z.id,kind:kind.value,name:name.value.trim(),facing:facing.value}))"
  );
  insert(
    "notice(intent==='erase'?",
    "if(!muestrario.installed)notice(intent==='erase'?"
  );
  insert(
    "if(armed)hint(armed.label||'Marca una losa','');",
    "if(armed?.op==='playtest-mark'&&muestrario.installed)hint('','');else if(armed)hint(armed.label||'Marca una losa','');"
  );
  insert(
    'if(drawing)canvas.focus({preventScroll:true});',
    'muestrario.drawing(intent);if(drawing)canvas.focus({preventScroll:true});'
  );
  insert(
    'if(open){fill();canvas.focus({preventScroll:true});}else{clear();toggle.focus();}',
    'if(open){fill();canvas.focus({preventScroll:true});}else{clear();toggle.focus();}muestrario.toggle(open);'
  );
  insert(
    'if(ui&&(!get()||ui.id!==selected))fill();',
    'if(ui&&muestrario.needsSync(get(),ui.id,selected))fill();'
  );
  insert(
    "+z.cells.length+' casillas':'Sin zona seleccionada'",
    "+z.cells.length+(z.cells.length===1?' casilla':' casillas'):'Sin zona seleccionada'"
  );
  // El Patio imprime el paño en varias pasadas. La cámara libre puede imprimir
  // cada cara en su propia textura manteniendo los originales y su tipografía.
  insert(
    "const ctx = actors.getContext('2d',{alpha:false});",
    "let ctx = actors.getContext('2d',{alpha:true});"
  );
  insert(
    'let camaraMapa=null;',
    `let camaraMapa=null;
    for (const type of ['pointerdown','pointermove','pointerup','pointercancel','click']) {
      window.addEventListener(type, event=>{
        if (event.isTrusted && camaraLibre.activa) camaraLibre.interactuar(event);
      }, {capture:true,passive:false});
    }`
  );
  insert('if(replaying)return;', 'if(replaying||camaraLibre.activa)return;');
  // El toque rápido se reproduce durante pointerup, demasiado tarde para
  // capturar el puntero. Terminarlo en la moneda que recibió el agarre.
  insert(
    'const owner=delayed&&heldDie?.id===id?handBar:passed&&captureOwner(id,passed.target);',
    `const coinOwner=delayed&&(fondoCompartido.buttonFor(id)||(lootGrip?.id===id&&lootGrip.button));
    const owner=coinOwner||(delayed&&heldDie?.id===id?handBar:passed&&captureOwner(id,passed.target));`
  );
  // La pinza también puede comenzar en el gozne. Al segundo dedo la
  // cámara cancela el toque y se queda con los dos puntos de contacto.
  insert(
    "if(e.pointerType!=='touch'||!physicalTarget(e.target))return;",
    "if(e.pointerType!=='touch'||!(physicalTarget(e.target)||e.target.matches?.('.tapa-de-mesa,.cerrojo-de-mesa')))return;"
  );
  // En Escena una losa vacía desplaza el plano. La silueta se reserva para
  // la mano, incluso si hay una peana en la misma casilla.
  insert(
    'const wood=e.button===0&&e.target===canvas',
    'const wood=cajonDePaisaje.pan(e)||e.button===0&&e.target===canvas'
  );
  insert(
    'if(!panel.hidden&&!root.contains(e.target))cerrar();',
    'if(!panel.hidden&&!root.contains(e.target)&&!(cajonDePaisaje.editando&&(e.target===canvas||e.target===$("mesa-en-volumen"))))cerrar();'
  );
  insert('q=.83;', 'q=orfebreria.pitch;');
  // En un teléfono apaisado la ficha cabe al lado del tablero incluso
  // por debajo de 621 px. Tirador, cajón y paño usan el mismo eje.
  insert(
    'const side=w>=621&&h<=535;',
    'const side=h<=535&&(w>=621||(w>=420&&w>h*1.12));'
  );
  insert(
    'return {scale,tile,left,top,matX,matY,arenaW:side?',
    'return {side,scale,tile,left,top,matX,matY,arenaW:side?'
  );
  insert(
    'const wide=w>=621&&height<=535;',
    'const wide=furniture?.side??(w>=621&&height<=535);'
  );
  insert(
    'const wide=view.w>=621&&view.height<=535;',
    'const wide=view.furniture?.side??(view.w>=621&&view.height<=535);'
  );
  // El tirador de Equipo sobresale hacia el mapa en horizontal. Reservar
  // su carrera y mantener la fila de controles fuera del faldón de la ficha.
  insert(
    'const gap=print.pitch*(side?.45:.82)',
    'const gap=print.pitch*(side?1.13:.82)'
  );
  insert(
    'const mapW=(cols+.28)*print.pitch,mapH=(screenRows*q+.30)*print.pitch;',
    'const rail=tallerNogal.widthFor(cols,screenRows);const mapW=(cols+2*(rail-.048))*print.pitch,mapH=(screenRows*q+2*(rail-.058))*print.pitch;'
  );
  insert(
    'const left=side?(w-groupW*scale)/2+tile*.14:',
    'const left=side?(w-groupW*scale)/2+tile*(rail-.048):'
  );
  insert('const top=startY+tile*.15+', 'const top=startY+tile*(rail-.058)+');
  insert(
    'const matX=side?left+cols*tile+tile*.14+',
    'const matX=side?left+cols*tile+tile*(rail-.048)+'
  );
  insert(
    'margin=side?8:10;',
    'margin=side?8:10;const edgeRoom=w>900&&masterPrototype?48:margin;'
  );
  insert('Math.max(1,w-2*margin)/groupW', 'Math.max(1,w-2*edgeRoom)/groupW');
  insert(
    'const header=Math.max(44,44*largeTableScale(w,h));',
    `const apaisado=canteria?.huecos&&side&&h<=425&&w>=500;
    document.body.toggleAttribute('data-mandos-laterales',!!apaisado);
    const header=apaisado?53:w<=620?87:side?66:Math.max(52,44*largeTableScale(w,h));
    const foot=apaisado?15:w<=900||side?56:margin;`
  );
  insert(
    'Math.max(1,h-header-margin)/groupH',
    'Math.max(1,h-header-foot)/groupH'
  );
  insert('h-header-margin-groupH*scale', 'h-header-foot-groupH*scale');
  // Reservar el saliente real por encima y por debajo de las coordenadas.
  insert(
    'const scale=Math.min(natural,Math.max(1,w-2*edgeRoom)/groupW,Math.max(1,h-header-foot)/groupH);',
    `const tope=Math.min(natural,Math.max(1,w-2*edgeRoom)/groupW,Math.max(1,h-header-foot)/groupH);
    const {scale,arriba,abajo}=relojeriaDeMesa.encaje(w,h,cols,q,rail,print.pitch,tope,groupH,h-header-foot,side,!direccion.esMaster);`
  );
  insert('h-header-foot-groupH*scale','h-header-foot-groupH*scale-arriba-abajo');
  insert('const startY=header+extraY*(side?.5:.38);','const startY=header+arriba+extraY*(side?.5:.38);');
  insert('startY+(mapH+gap)*scale+', 'startY+(mapH+gap)*scale+abajo+');
  // El fotograma que redimensiona la mesa debe usar el encuadre definitivo
  // tanto en WebGL como en la capa que dibuja el recorrido del golpe.
  insert('if(camaraMapa)camaraMapa.resized();',
    'if(camaraMapa){camaraMapa.resized();if(ready)tallaBran.reencuadrar();}');
  insert(
    'return {table:inverse,screen:forward,projectContext,',
    'return {enfocar:layout,actualizarAtlas:(keep)=>{const a=brujulaDeMesa.encuadre();if(keep&&a&&preAtlas&&scale>preAtlas.auto*1.025&&$("regla-pliego").hasAttribute("data-paisaje"))present();else if(preAtlas||a)layout()},table:inverse,screen:forward,projectContext,'
  );
  // En pantallas estrechas queda un espacio propio para el pliego. El mismo
  // cambio de cámara se aplica a la escena, los contactos y las coordenadas.
  insert(
    'function layout(next=scale,target=focus){',
    'let preAtlas=null,preLibro=null;function layout(next=scale,target=focus){'
  );
  insert(
    'if(grip.right<surface.left+22||grip.left>surface.right-22||grip.bottom<surface.top+16||grip.top>surface.bottom-22)',
    'if(!camaraLibre.volumen&&(grip.right<surface.left+22||grip.left>surface.right-22||grip.bottom<surface.top+16||grip.top>surface.bottom-22))'
  );
  insert(
    'place(next,target,measure());present();',
    `
    const carta=brujulaDeMesa.encuadre();
    if(carta&&preAtlas&&arguments.length>0&&target){place(next,target,measure());present();return;}
    if(carta){
      measure();
      preAtlas||={scale,focus};preAtlas.auto=carta.scale;
      scale=carta.scale;
      offset=carta.offset;
      focus=ground((view.w/2-offset.x)/scale,(view.height/2-offset.y)/scale);
    }else{
      if(preAtlas){next=preAtlas.scale;target=preAtlas.focus;preAtlas=null;}
      // El libro abierto aparta la mesa en vez de taparla y la devuelve al cerrarse.
      const lado=globalThis.sitiosDeMesa?.corre;
      if(preLibro){next=preLibro.scale;target=preLibro.focus;if(!lado)preLibro=null;}
      else if(lado)preLibro={scale:next,focus:target};
      place(next,target,measure());
      if(lado){({scale,offset}=globalThis.sitiosDeMesa.apartar(scale,offset));focus=ground((view.w/2-offset.x)/scale,(view.height/2-offset.y)/scale);}
    }
    present();`
  );
  insert(
    'const demand=s*Math.min(devicePixelRatio||1,2);',
    'const demand=s*Math.min((devicePixelRatio||1)*2.1,3);'
  );
  insert(
    'const handArt=handTablet[0];',
    'const handArt=Math.min(handTablet[0],projection-.31);'
  );
  insert(
    'const y=side?Math.max(view.top+view.rows*s*view.q,sheetBottom)+s*.44:view.top+s*.24;',
    `let y=side?Math.max((w<=900||height<=535)?height+14:0,Math.max(view.top+view.rows*s*view.q,sheetBottom)+s*.44):Math.max(104,view.top+s*.24);
    if(!side&&!position.x&&!position.y&&!grip&&!$('regla-pliego').hidden){
      const map=brujulaDeMesa.encuadre();
      if(map?.flap) {
        const row=(map.y+map.height+20-map.offset.y)/map.scale;
        const shelf=(map.x-map.offset.x+(map.width-width*map.scale)*.5)/map.scale;
        const frameRight=frameLayout?frameLayout.matX+frameLayout.width+classFrame.x*s+s*.18:0;
        const right=frameLayout&&row+h>frameLayout.matY+classFrame.y*s-s*.23?frameRight:0;
        return {x:Math.max(right,x,shelf),y:Math.max(y,row)-recessProjection(lift),w:width,h};
      }
    }`
  );
  // El paralaje es propio del agarre de la peana. Los textos y las láminas
  // de las tarjetas viajan rígidamente fijados a su tabla.
  insert("paintedRelief.initialize($('mat-portrait'));", '');
  insert('paintedRelief.portrait(branPrint)', 'branPrint');
  insert('paintedRelief.sword(image,yaw,pitch)', 'image');
  // El canto del modelo mide 0,86 de diámetro. Dos peanas normales caben
  // en diagonal sin cambiar talla, cilindro ni radio de agarre al trabarse.
  // El mismo óleo puede seguir en memoria al ocultar o herir a una criatura.
  // Si el puesto cambia, actualizar también las piezas visibles en la lupa.
  insert('piezasDirigidas.actualizar(prev,table);masterKit.update(table);',
    `piezasDirigidas.actualizar(prev,table);masterKit.update(table);
    if(cunosDeMesa.bestiario && document.getElementById('pruebas-talla')?.open)
      cunosDeMesa.retratos.dispatchEvent(new Event('cambio'));`);
  insert('art.set(a.art,portraitMedallion(img,.36,a.art));',
    "art.set(a.art,cunosDeMesa.portrait(img,a.art));cunosDeMesa.retratos.dispatchEvent(new Event('cambio'));");
  insert("const face=portraitMedallion(img,playerView&&role==='hero'?.06:.5,artKey);",
    "const face=cunosDeMesa.estampas&&role==='hero'&&artKey==='branPawn'?cunosDeMesa.portrait(img,artKey):portraitMedallion(img,playerView&&role==='hero'?.06:.5,artKey);");
  section('  function station(a,all){','  function imageFor(a){',source('asiento-duelo.js')+'\n');
  insert('h.target={x,y};visualDirty=true;', 'h.target={x,y};h.encaje=hacerSitio(p.actor,h.target);visualDirty=true;');
  insert('const target=h?h.target:r||p.home;',
    `const par=grabbed?.drag?grabbed.encaje:entrando;
      const target=h?(par?.mano||h.target):r||(par?.rival===id?par.hueco:p.home);`);
  insert('stepPawn(b,target,b.enMano,dt,r?.z)', 'stepPawn(b,target,b.enMano,dt,h?.encaje?.alzada??r?.z)');
  insert('pawnInHandAt(pieces.get(grabbed.id).body,grabbed.target)',
    'pawnInHandAt(pieces.get(grabbed.id).body,grabbed.encaje?.mano||grabbed.target,grabbed.encaje?.alzada)');
  insert('const duel=a.size<=1&&[...pieces.values()]', 'const duel=a.size<1&&[...pieces.values()]');
  insert('b.actor.size<=1&&b.actor.x===dst.x', 'b.actor.size<1&&b.actor.x===dst.x');
  // La IA ya entrega las losas legales. Si se apunta al centro de un
  // grande, devolver la pieza a su asiento sin saltar al interior de la base.
  insert('const pending={...a,...dst};p.pending=pending;',
    `const pasos=direccion.estado?.cantera?.destinos;
    if(pasos&&a.id==='bran'&&!pasos.some(d=>d.x===dst.x&&d.y===dst.y)){if(dst.x!==a.x||dst.y!==a.y)globalThis.velasDeMesa?.fuera(dst);return;}
    const pending={...a,...dst};p.pending=pending;
    if(duel&&h.encaje)entrando={...h.encaje,pending};`);
  insert('if(pieces.get(a.id)!==p||p.pending!==pending)return;',
    'if(entrando?.pending===pending)entrando=null;if(pieces.get(a.id)!==p||p.pending!==pending)return;');
  insert("const take=$('take-pawn');", `const take=$('take-pawn');
    if(cunosDeMesa.bestiario && $('boss').dataset.specimen!==id){
      $('sello').hidden=false;
      $('boss').dataset.specimen=id;
      $('boss').checked=cunosDeMesa.jefe(source);
      placementNote();
    }`);
  insert("$('reinforcement').checked?'Refuerzo':'',size",
    "$('reinforcement').checked?'Refuerzo':'',$('boss').checked?'Jefe':'',size");
  insert("case 'md-size': case 'md-hidden':", "case 'md-boss': case 'md-size': case 'md-hidden':");
  insert("participating:!$('reinforcement').checked", "participating:!$('reinforcement').checked," +
    "...(cunosDeMesa.bestiario?{boss:$('boss').checked}:{})");
  insert('b.tamano=a.size;', 'b.tamano=cunosDeMesa.size(a.size);b.grande=a.size>=1;');
  insert('sizes.hero=a.size;', 'sizes.hero=b.tamano;');
  insert('sizes.foe=enemy.actor.size;', 'sizes.foe=enemy.body.tamano;');
  insert('position:copy(b),scale:a.size', 'position:copy(b),scale:b.tamano');
  insert('position:home,scale:a.size', 'position:home,scale:b.tamano');
  insert('!t.actors.find(a=>a.id===\'bran\')?.duel;', '!t.actors.find(a=>a.id===\'bran\')?.duelos?.length;');
  insert('specimen = id;',
    `if($('size').dataset.especie!==id){
      $('size').dataset.especie=id;
      $('size').value=source.base>=1?String(source.base):'.5';
      placementNote();
    }
    specimen = id;`);
  insert('tamano:a.size,secreta:a.hidden||false', 'tamano:a.size,duelos:a.duelos,secreta:a.hidden||false');
  insert('const scale=source.actor.size,separation=.86*radius*(scale+target.actor.size);',
    'const scale=Math.min(1.04,source.body.tamano),separation=cantoEn(source.body,dir)+cantoEn(target.body,dir);');
  insert('beginFracture(dir,b,a.size,imageFor(a)', 'beginFracture(dir,b,b.tamano||a.size,imageFor(a)');
  insert('p.body.z+.065*p.actor.size','p.body.z+.065*p.body.tamano');
  insert('const r=Math.max(13/camaraMapa.scale,view.tile*radius*p.actor.size);',
    `const dedo=matchMedia('(any-pointer: coarse)').matches?21:13;
      const r=Math.max(dedo/camaraMapa.scale,view.tile*radius*p.body.tamano);
      if(p.body.grande){
        const canto=project(p.body.x,p.body.y,p.body.z);
        const borde=Math.max(Math.abs(pt.x-canto.x),Math.abs(pt.y-canto.y)/view.q);
        if(borde<=view.tile*p.actor.size*.5)return {p,d:borde/r};
      }`);
  insert('pieces.get(id).actor.size!==b.tableSize','pieces.get(id).body.tamano!==b.tableSize');
  insert('const m=p.body,s=p.actor.size;', 'const m=p.body,s=m.tamano;');
  insert('tamano:p.actor.size,enMano:', 'tamano:p.body.tamano,enMano:');
  insert('return {actualizar,referencia,actorEn:findAt,start,',
    `function asiento(id){
      const p=pieces.get(id);
      if(!p)return null;
      const b=p.body;
      return {x:b.x,y:b.y,z:b.z,tamano:b.tamano};
    }
    return {imageFor,station,asiento,perfilGarra,actualizar,referencia,actorEn:w=>globalThis.sitiosDeMesa?.en(w)||findAt(w),start,`);
  insert('const c=centro(actor),r=Math.max(.34,actor.size*.39)+die.size+.06;',
    'const c=peanasDirigidas.asiento(actor.id)||centro(actor),r=(c.tamano||actor.size)*.41+die.size+.06;');
  insert('function planos(die,actor,index){',
    "function planos(die,actor,index){if(mesa?.cantera&&actor.id!=='bran')return dueloFisico.accion(die,actor,index);");
  insert(
    'arr.push({depth:pos(p.x,p.y).y+p.z*view.tile*view.lift,topZ:p.z+.04,',
    'arr.push({utensilio:{id,p,ref,paper:texture(ref.item.card)},depth:pos(p.x,p.y).y+p.z*view.tile*view.lift,topZ:p.z+.04,'
  );
  // El servidor ya ha confirmado la casilla cuando la tablilla sigue en viaje.
  // Mantener la simulación en marcha hasta que termine el último acercamiento.
  insert(
    'const all=positions(),ids=new Set(all.map(p=>p.item.id));',
    'utilesEnViaje=true;const all=positions(),ids=new Set(all.map(p=>p.item.id));'
  );
  // Compartir sólo el cálculo del desplazamiento cuando coinciden varias
  // piezas. El visor aporta la lista filtrada de ese puesto, sin sus cuerpos.
  insert('function positions(){', 'function positions(items=pieces()){');
  insert(
    'const item=hit(e),tree=',
    `const a=e.piezaDelRelieve===undefined?camaraLibre.piezaEn(e):undefined;
    const picked=a===undefined?e.piezaDelRelieve:a?.type==='util'?a.key:null;
    const item=picked===undefined?hit(e):pieces().find(p=>!p.bearer&&p.id===picked),tree=`
  );
  // El contacto en una losa concurrida corresponde al objeto visible.
  // Si el rayo ya se ha resuelto en órbita, el botón de destino lo recibe.
  insert(
    'const cast=p=>projectedRay(p,null,h=>!h.body.tableWall&&h.body.collisionResponse);',
    `if(e.piezaDelRelieve!==undefined)return;
    const object=camaraLibre.piezaEn(e);
    if(object!==undefined){
      const piece=object?.loot;
      if(piece&&beginLootGrip(piece.button,piece.kind,piece,e))e.stopImmediatePropagation();
      return;
    }
    const cast=p=>projectedRay(p,null,h=>!h.body.tableWall&&h.body.collisionResponse);`
  );
  insert(
    'for(const item of pieces())if(!item.bearer){',
    'for(const item of items)if(!item.bearer){'
  );
  insert(
    'function texture(card){',
    'let utilesEnViaje=false;function texture(card){'
  );
  insert(
    "else{const i=document.createElement('i');i.className='ut-monogram';i.textContent=card.name[0];i.ariaHidden='true';b.append(i);}",
    'else b.append(sellosDeForja.small(card));'
  );
  insert(
    "else{g.textAlign='center';g.fillStyle='#c2a478';g.font='58px Georgia';g.fillText(card.name[0],88,103);}",
    "else if(!card.art||illustrations.get(card.art)===false) sellosDeForja.ink(card,g,8,8,160,149,()=>snapshots.delete(card.key));else {g.fillStyle='#bc9968';g.font='58px Georgia';g.textAlign='center';g.fillText(card.name[0],88,103);}"
  );
  insert(
    "const im=new Image();im.onload=()=>{illustrations.set(card.art,im);snapshots.delete(card.key);visualDirty=true;};im.src='/utiles/forja/'+card.art;",
    `const im=new Image();
    const resolve=art=>{
      illustrations.set(card.art,art);
      snapshots.delete(card.key);
      for(const entry of tools().catalog||[])if(entry.art===card.art)snapshots.delete(entry.key);
      visualDirty=true;
    };
    im.onload=()=>resolve(im);im.onerror=()=>resolve(false);
    im.src='/utiles/forja/'+card.art;`
  );
  insert(
    "const carried=active?.type==='item'?active.id:null,drag=",
    "utilesEnViaje=false;const carried=active?.type==='item'?active.id:null,drag="
  );
  insert(
    'if(d>.001){const t=Math.min(1,dt*(held?24:20));',
    'if(d>.001){utilesEnViaje=true;const t=Math.min(1,dt*(held?24:20));'
  );
  insert(
    'return {montar,actualizar,entrada,paso,suelo,arbol,tronco,',
    'return {treeImage,visibleBranches,texture,positions,enViaje:()=>utilesEnViaje,montar,actualizar,entrada,paso,suelo,arbol,tronco,'
  );
  // El depósito se autoriza de nuevo en el servidor con la visión del puesto.
  // Un invitado puede aportar sin controlar la bolsa ni mover oro ajeno.
  insert(
    "return partidaDirigida?kind==='oro'&&piezasDirigidas.controlaBran():",
    "return partidaDirigida?kind==='oro'&&(piezasDirigidas.controlaBran()||fondoCompartido.canDeposit()):"
  );
  insert(
    'purse.disabled=!bagCounts.oro;',
    'purse.disabled=!bagCounts.oro||fondoCompartido.personal();'
  );
  insert(
    'function contactoOro(item){',
    'function contactoOro(item){if(fondoCompartido.personal())return;'
  );
  insert(
    'bindLoot(button,kind,item);',
    `if(kind==='oro'&&fondoCompartido.personal()){
      button.title='Recoger para el fondo común';
      button.setAttribute('aria-label',button.title);
      body.type=C.Body.KINEMATIC;body.updateMassProperties();
    }
    bindLoot(button,kind,item);`
  );
  insert(
    'const start={x:e.clientX,y:e.clientY},where=hitGround(e);',
    `if(fondoCompartido.personal())return fondoCompartido.touch(button,item,e);
    const start={x:e.clientX,y:e.clientY},where=hitGround(e);`
  );
  insert(
    'if(item)collectLoot(item,true);else',
    `if(fondoCompartido.personal()){if(item)fondoCompartido.deposit(item);return;}
    if(item)collectLoot(item,true);else`
  );
  insert(
    'section();seats();seatSheet();',
    'section();seats();seatSheet();fondoCompartido.refresh(table);'
  );
  // La lámina accesible y la talla orbital desembocan en el mismo gesto.
  insert(
    "$('puesto-ficha').onclick=()=>abrir('sistema');",
    "$('puesto-ficha').onclick=()=>abrir('material');"
  );
  insert(
    "$('puesto-retrato').src=a.art;",
    "if($('puesto-retrato').getAttribute('src')!==a.art)$('puesto-retrato').src=a.art;"
  );
  insert('newSeat=null,rollHold=null,suppress=0,', 'newSeat=null,suppress=0,');
  insert(
    'newSeat=null;rollHold=null;',
    'newSeat=null;asientoDeJugador.cancel();'
  );
  insert(
    "const rack=$('puesto-dados');rack.replaceChildren();",
    "if(!asientoDeJugador.refresh(table,a))return;const rack=$('puesto-dados');rack.replaceChildren();"
  );
  insert(
    "const b=makeButton('Arma',()=>castWeapon(faces));",
    "const b=makeButton('Arma',()=>{if(performance.now()>=suppress)castWeapon(faces)});"
  );
  section(
    "rack.onpointerdown=e=>{const target=e.target.closest('[data-dado-puesto]');",
    "document.addEventListener('keydown',e=>{if(visible&&e.key==='Escape')",
    `asientoDeJugador.bind((h,e)=>{
       const gesture={point:point(e),vx:(e.clientX-h.x)*4,vy:(e.clientY-h.y)*4};
       if(h.key==='arma'){
         const sides=Number(/d(20|12|10|8|6|4)\\b/i.exec(own()?.source?.equipment?.[0]?.damage||'')?.[1]);
         castWeapon(sides,gesture);
       }else if(!table.pool[h.key]?.value)launchPersonal(h.key,gesture);
       else placePersonal(h.key,{actor:peanasDirigidas.actorEn(hitGround(e)),gesture});
    },(skip=true)=>{suppress=skip?performance.now()+380:0;});
    `
  );
  insert(
    'if(!r.w||a.y+r.h*k<0||a.y>view.height||a.x+r.w*k<0||a.x>view.w)return;',
    `if(!r.w||a.y+r.h*k<0||a.y>view.height||a.x+r.w*k<0||a.x>view.w)return;
    if(fondoCompartido.personal() && (r.w*k<92 || a.y<rawBoardPoint(0,document.querySelector('.mast').getBoundingClientRect().bottom).y+3))return;`
  );
  // El jugador puede acercar el hallazgo a su retrato. La confirmación
  // sustituye el rótulo de la clase solo después de aceptarla la sala.
  insert(
    "if(op==='util.crear'||op==='util.mover')say(fields.bearer?",
    "if(op==='util.mover'&&fields.bearer&&((direccion.estado?.ensayoBotin&&direccion.estado.material?.gear?.potion?.itemId===fields.id)||asientoDeJugador.receipt(fields.id)))return; if(op==='util.crear'||op==='util.mover')say(fields.bearer?"
  );
  insert(
    'active=null;grip=null;anchor=null;cursor=null;bookGrip=null;',
    "if(active?.type==='item')utilesEnViaje=true;asientoDeJugador.drop();active=null;grip=null;anchor=null;cursor=null;bookGrip=null;"
  );
  insert(
    "if(active.type!=='area'&&c)grip.world=worldAt(e,c);",
    `if(active.type!=='area'&&c)grip.world=worldAt(e,c);
     if(!gm&&grip.moved&&grip.fromBoard&&active.type==='item')asientoDeJugador.carry(active.id,e);`
  );
  insert(
    'if(current.fromBoard&&!current.moved){',
    `if(!gm&&current.fromBoard&&current.moved&&intent.type==='item'&&!pending&&
       asientoDeJugador.keep(intent.id,e,()=>send('util.mover',{id:intent.id,bearer:own()}))){
      clear();return true;
    }
    if(current.fromBoard&&!current.moved){`
  );
  insert(
    "clear();send(intent.type==='source'?'util.crear':'util.mover',{...base,...dest});",
    `const deposit=gm && event && !dest.bearer && piezaAlCofre(dest,intent,item);
    clear();
    if(deposit)send('chest',deposit);
    else if(dest.bearer==='bran'&&direccion.estado?.ensayoBotin&&tallaBran.activa&&
      piezasDeBotin.get(item?.key)?.mesh==='pocion-de-curacion')
      tallaBran.curacion.entregar(item.id,()=>send('util.mover',{...base,...dest}));
    else send(intent.type==='source'?'util.crear':'util.mover',{...base,...dest});`
  );
  insert(
    "function moverOro(item){if(item?.directedId&&puedeBran())return enviarOro('move',item.directedId,item);}",
    `function moverOro(item){
      if(!item?.directedId||!puedeBran())return;
      const source=cofreBajoPieza(item.body.position), id=item.directedId;
      if(!source)return enviarOro('move',id,item);
      const coin=mesa.loot.coins.find(c=>c.id===id);
      if(!coin)return enviarOro('move',id,item);
      asentamientos.delete('oro:'+id);
      return direccion.mandar('chest',{source,instance:mesa.scene.instance,key:'oro',action:'put',id})
        .then(ok=>{if(!ok&&monedas.get(id)===item)alinearOro(item,coin.pose);return ok;});
    }`
  );
  insert(
    'enMovimiento:()=>peanasDirigidas.activa||',
    'enMovimiento:()=>utilesCanvas.enViaje()||peanasDirigidas.activa||'
  );
  insert(
    'const b=compartments(r).discard,rim=chestRim+lift,p=v.body.position;',
    'const b=compartments(r).discard,rim=chestRim+lift,p=v.body.position; if(camaraLibre.volumen){items.push({consumido:{d:v.d,p,q:v.body.quaternion,rim}});continue;}'
  );
  insert(
    'const rail=view.left+view.cols*s+s*.29,space=',
    'const rail=view.left+view.cols*s+s*(tallerNogal.rim+.077),space='
  );
  insert(
    'd,value,chestRim+lift,chestDepth);',
    'd,value,chestRim+lift,d.sides===4?.029:chestDepth);'
  );
  insert(
    '-(1-ease((age-.18)/.25))*chestDepth',
    '-(1-ease((age-.18)/.25))*p.depth'
  );
  insert(
    'const face=faceSpace(body),size=',
    'const face=relievePeanas.pose(body,key),size='
  );
  insert(
    'const pawn={pawnFace:face,size,',
    'const pawn={pawnFace:face,body,role,alpha,portrait,key,marks,turn,size,'
  );
  insert(
    'let stamp=restingTokens[key];',
    'let stamp=restingTokens[key]; const focus=relievePeanas.foco(f); if(stamp?.focus!==focus)stamp=null;'
  );
  insert(
    'stamp=restingTokens[key]={tile,tileSize:s',
    'stamp=restingTokens[key]={tile,focus,tileSize:s'
  );
  insert('fitTable?paintedRelief.pawn(portrait,f):portrait', 'portrait');
  insert(
    'if(fitTable)paintedRelief.step(delta);',
    'if(fitTable){relievePeanas.step(delta);transitoDeDados.step();}'
  );
  insert(
    'face.width=face.height=384;',
    'face.width=face.height=Math.min(768,Math.min(img.width,img.height));'
  );
  insert('side,side,0,0,384,384);', 'side,side,0,0,face.width,face.height);');
  insert(
    'return {start,recoger,soltar,returnLoan,',
    'return {trayBox,compartments,shelfHandles,paintHousing,paintInsert,chestSlots,samplePose,chestRim,chestBevel,get transition(){return transition;},get drawer(){return drawer;},start,recoger,soltar,returnLoan,'
  );
  // Las piedras de la colección comparten la bandeja, la mano y el descarte del estuche.
  insert('get drawer(){return drawer;},start,', 'get drawer(){return drawer;},cambiar:changeDrawer,familias:byFamily,start,');
  insert("engrave(g,'Dados',r.x", "engrave(g,coleccionDeDados.titulo(drawer),r.x");
  insert("engrave(g,'D'+d.sides,x,y", "if(!drawer.piedra)engrave(g,'D'+d.sides,x,y");
  insert('const age=d.refill==null?1:', 'if(coleccionDeDados.falta(d))return null; const age=d.refill==null?1:');
  insert('if(elapsed-d.refill<.43||transition)continue;', 'if(elapsed-d.refill<.43||transition||coleccionDeDados.falta(d))continue;');
  insert('const pick=chestSlots(r).find(({zone})=>hits(zone,p));', 'const pick=chestSlots(r).find(({zone})=>hits(zone,p)); if(pick&&coleccionDeDados.falta(pick.d))return true;');
  insert('chestSlots(r).find(s=>hits(s.zone,pt));', 'chestSlots(r).find(s=>hits(s.zone,pt)&&!coleccionDeDados.falta(s.d));');
  insert('function prepareHandful(h,touch){', 'function prepareHandful(h,touch){ if(coleccionDeDados.activa&&coleccionDeDados.devolver(h))return true;');
  insert('function returnLoan(h,gesture){', `function returnLoan(h,gesture){
    if(coleccionDeDados.guardar(h,gesture,trayBox(box()),id=>{consumed.add(id);visualDirty=true;return()=>{consumed.delete(id);visualDirty=true;};}))return true;`);
  insert('const d=h.source,zone=area(gesture.point);', 'const d=h.source,zone=area(gesture.point); if(coleccionDeDados.regalar(h,client))return;');
  insert(":'Dado de acción · '+h.source.value,", ":coleccionDeDados.nombre(h)||'Dado de acción · '+h.source.value,");
  insert('const dest=area(tablePoint(client));', 'if(coleccionDeDados.indicar(h,client))return; const dest=area(tablePoint(client));');
  // La luna ocupa el sitio de la caja: mismos dados, mismas órdenes, otra forma.
  insert('get drawer(){return drawer;},cambiar:', 'get drawer(){return drawer;},muestra:specimen,cambiar:');
  insert('  function box(){', '  function box(){ if(lunaDeDados.activa)return lunaDeDados.caja();');
  insert('  function workspace(){', '  function workspace(){ if(lunaDeDados.activa)return lunaDeDados.terreno();');
  insert('  function compartments(r=box()){', '  function compartments(r=box()){ if(lunaDeDados.activa)return lunaDeDados.bocas();');
  insert('  function area(p){', "  function area(p){ if(lunaDeDados.activa)return lunaDeDados.contiene(p,.04)?'discard':null;");
  insert('  function chestSlots(r=box()){', '  function chestSlots(r=box()){ if(lunaDeDados.activa)return lunaDeDados.huecos(specimen);');
  insert('  function shelfHandles(r){', '  function shelfHandles(r){ if(lunaDeDados.activa)return [];');
  insert('  function entersChute(gesture){', '  function entersChute(gesture){ if(lunaDeDados.activa)return lunaDeDados.recibe(gesture);');
  insert('  function changeDrawer(family){', '  function changeDrawer(family){ if(lunaDeDados.activa){lunaDeDados.elegir(family?.id);return;}');
  insert('  function takeFromChest(e){', '  function takeFromChest(e){ if(lunaDeDados.activa)return lunaDeDados.recoger(e,{muestra:specimen,nuevo:newDie,coger:(d,c,id,t,p)=>{const ok=grab(d,c,id,t,p);if(ok)liftDieFromPocket(heldDie,p);return ok;}});');
  insert('  function drawOnTable(items){', '  function drawOnTable(items){ if(lunaDeDados.activa){for(const v of discards)items.push({consumido:{d:v.d,p:v.body.position,q:v.body.quaternion,rim:chestRim+lift}});return;}');
  insert('  function fitSheet(frame,leaf){', '  function fitSheet(frame,leaf){ if(lunaDeDados.activa){contactRegions=[];return;}');
  insert('  function consume(d,model){', '  function consume(d,model){ lunaDeDados.guardado?.();');
  insert('    const r=box(),slots=chestSlots(),center=screenCenter(r,chestRim+lift),s=view.tile;', '    caja:{ if(lunaDeDados.activa){removeBody(chassis);chassis=null;break caja;} const r=box(),slots=chestSlots(),center=screenCenter(r,chestRim+lift),s=view.tile;');
  insert('shelfBodies.clear();for(const b of wanted)shelfBodies.add(b);', 'shelfBodies.clear();for(const b of wanted)shelfBodies.add(b); }');
  insert('onChest=hits(r,pt);', 'onChest=lunaDeDados.activa?lunaDeDados.contiene(pt):hits(r,pt);');
  insert("dest==='discard'?'Suéltalo en la boca de descarte.'", "dest==='discard'?(lunaDeDados.activa?'Suéltalo aquí para guardarlo.':'Suéltalo en la boca de descarte.')");
  insert("direccion.aviso('El dado de la ficha queda en Reposo.');", "direccion.aviso(lunaDeDados.activa?'Ese dado es de la ficha y se queda en la mesa.':'El dado de la ficha queda en Reposo.');");
  // El pie del estuche es un mando: la madera libre de alrededor sigue moviendo la cámara.
  insert('usaInstrumento:e=>!!armed||', 'usaInstrumento:e=>!!armed||coleccionDeDados.toca(e)||');
  // Los objetos que ya proyectan sombra en la mesa se retiran de la lámina.
  // El visor de sobremesa puede mantener la ilustración a resolución de origen.
  // Ambos recorridos comparten el encaje del Patio, la niebla y las mismas zonas.
  insert('function lamina(g){', 'function lamina(g,soloMarcas=false){');
  insert(
    "return await command('background',{data});",
    "escalaDelPlano.busy('Colocando…');const ok=await command('background',{data});if(ok)escalaDelPlano.image(direccion.estado?.scene,img,true);return ok;"
  );
  insert(
    'await img.decode();',
    "escalaDelPlano.busy('Leyendo…');await img.decode();"
  );
  insert(
    'const maxBytes=12*1024*1024, side=',
    "escalaDelPlano.busy('Preparando…');const maxBytes=12*1024*1024, side="
  );
  insert(
    "blob=await new Promise(resolve=>raster.toBlob(resolve,'image/webp',.93));",
    'blob=await escalaDelPlano.encode(raster,maxBytes);'
  );
  insert(
    "URL.revokeObjectURL(url); $('image').value = '';",
    "escalaDelPlano.busy(null);URL.revokeObjectURL(url); $('image').value = '';"
  );
  insert(
    'if(master)vineta(img);repaint();',
    'if(master){vineta(img);escalaDelPlano.image(scene,img);}repaint();'
  );
  insert(
    "$('regla-encaje').hidden=!scene.background;",
    "$('regla-encaje').hidden=!scene.background;escalaDelPlano.update(scene);"
  );
  insert(
    'command=send;upload=placeBackground;root.hidden=false;',
    "command=send;upload=placeBackground;root.hidden=false;escalaDelPlano.bind(fields=>guardar(()=>command('scene',fields)));"
  );
  section(
    'let width=columns,height=rows;',
    'g.drawImage(background,(columns-width)/2,',
    'const {width,height}=encajeIlustracion(background,scene);if(!soloMarcas)'
  );
  insert(
    'return {actualizar,lamina,relieve,coordinates,',
    'return {get papel(){return background&&encajeIlustracion(background,scene);},grabados:emblems,editando:()=>!!grip||!!editorPiece(),actualizar,lamina,relieve,niebla,coordinates,'
  );
  insert(
    'for(const p of scene.props)miniature(g,p);',
    'for(const p of scene.props)if(!escenografiaVelada.raised(p))miniature(g,p);'
  );
  insert(
    'for(const e of scene.edges)boundary(g,e);',
    'for(const e of scene.edges)if(!escenografiaVelada.raised(e))boundary(g,e);'
  );
  section(
    'const groove=s*.009;',
    'relieve(g,s);g.restore();',
    'juntasDeMapa(g,s,cols,screenRows);'
  );
  section(
    'key.style.left=x+',
    'if(panel.hidden)return;',
    'asentarBrujula(key,projectScreen);'
  );
  insert(
    "panel.style.top=clamp(py,edge,Math.max(edge,view.height-h-edge))+'px';",
    "panel.style.top=clamp(py,edge,Math.max(edge,view.height-h-edge))+'px'; anclarPliego(panel,key);"
  );
  insert(
    'if(r.x>b.x||r.x+r.w<a.x||r.y>b.y||r.y+r.h+view.tile*.25<a.y)return;',
    'if(!camaraLibre.volumen&&(r.x>b.x||r.x+r.w<a.x||r.y>b.y||r.y+r.h+view.tile*.25<a.y))return;'
  );
  insert(
    'classInView=classIntersectsView();prepareActorCanvas();',
    'camaraLibre.preparar();classInView=camaraLibre.volumen||classIntersectsView();prepareActorCanvas();'
  );
  // El nuevo rótulo puede ir encima del herraje, incluso cuando hay
  // veintiséis filas y el recorte de los peones empieza en otra banda.
  insert(
    'const step=64,x=clamp(Math.floor(left/step)*step,0,view.w-1)',
    'if(canteria?.controls&&camaraLibre.volumen&&!camaraLibre.activa)top=Math.min(top,38);const step=64,x=clamp(Math.floor(left/step)*step,0,view.w-1)'
  );
  insert(
    'const cameraKey=camaraMapa?',
    `if(camaraLibre.volumen){
      camaraLibre.fondo();
      ctx.resetTransform();ctx.clearRect(0,0,actors.width,actors.height);
      ctx.setTransform(a.dpi,0,0,a.dpi,-a.x*a.dpi,-a.y*a.dpi);
      camaraMapa.projectContext(ctx);return;
    }
    const cameraKey=camaraMapa?`
  );
  // Los apoyos se toman de la simulación local, nunca de una segunda partida.
  insert(
    'if(remote)for(const [index,item] of remote)add(index,item);',
    'if(remote)for(const [index,item] of remote)add(index,item); if(camaraLibre.volumen){camaraLibre.reserva=visible;return;}'
  );
  insert(
    'return {depth:rim,sync,arrive,step,',
    'return {mouth,visible:r=>{fitWell(r);return [...pieces.values()].filter(item=>!carried(item)&&(!item.flight||item.flight.t>=0));},depth:rim,sync,arrive,step,anticipar,'
  );
  // Mantener la física de la cubeta entre el fin del agarre y la respuesta
  // de la sala. El contrato de tray, putdie y lend sigue siendo el original.
  // En perspectiva el puntero ya está reproyectado sobre la ficha. Consultar
  // elementFromPoint con esas coordenadas daría el lienzo que cubre la mesa.
  insert(
    "const row=$('action-dice-seats').getBoundingClientRect();",
    `if(camaraLibre.activa){
      const t=trayLayout(),p=tablePoint(client);
      return t.w>0&&t.h>0&&Math.abs(p.x-t.x)<=t.w/2&&Math.abs(p.y-t.y)<=t.h/2;
    }
    const row=$('action-dice-seats').getBoundingClientRect();`
  );
  insert(
    "if(partidaDirigida&&(kind==='fresh'||kind==='stock')&&(!piezasDirigidas.controlaMano()",
    `if(partidaDirigida&&((kind==='stock'&&transitoDeDados.ocupado(looseDice[Number(key.slice(5))]?.directedId))||
      (kind==='fresh'&&transitoDeDados.rebounding(Number(key.slice(5))))))return;
    if(partidaDirigida&&(kind==='fresh'||kind==='stock')&&(!piezasDirigidas.controlaMano()`
  );
  insert(
    'else if(onSheet&&!spentTray.hit(client,h))colocarNuevo(h,client);',
    'else if(masterPrototype&&spentTray.hit(client,h))transitoDeDados.unrolled(h);else if(onSheet&&!spentTray.hit(client,h))colocarNuevo(h,client);'
  );
  insert(
    'async function deposit(h,client,gesture,loose=false){',
    `
    function anticipar(h,entry,byEvent=false){
      if(pieces.has(entry.id))return;
      if(byEvent)deliveries.set(entry.id,entry);
      try{
        transitoDeDados.begin(entry.id,h,entry,(i,detail,id)=>{
          const item=add(i,detail,id);
          pieces.set(id,item);
          return item;
        },byEvent);
      }finally{if(byEvent)deliveries.delete(entry.id);}
    }
    async function deposit(h,client,gesture,loose=false){let accepted=false;`
  );
  // El relieve recorta la boca exacta de las dos bandejas y tapiza cada cara.
  insert(
    'if(masterPrototype)spentTray.paintWell(g);',
    'if(masterPrototype&&!camaraLibre.volumen)spentTray.paintWell(g);'
  );
  insert('drawClassCradle(g);', 'if(!camaraLibre.volumen)drawClassCradle(g);');
  insert(
    "if(h.kind==='fresh'){hint('Dado de acción",
    "if(h.kind==='fresh'){if(masterPrototype&&spentTray.hit(client,h)){hint('Lanza primero','Este dado aún no tiene una tirada.');return;}hint('Dado de acción"
  );
  insert(
    'const ok=loose?await direccion.mandar(',
    'if(!item)anticipar(h,entry);const ok=loose?await direccion.mandar('
  );
  insert(
    "size=piezasDirigidas.dado('mesa:'+id)?.size||dieSize(d.s),body=diceBody",
    "size=d.size||piezasDirigidas.dado('mesa:'+id)?.size||dieSize(d.s),body=diceBody"
  );
  section(
    "else if(h.kind==='gear')verificar(direccion.mandar('free',{actor:'bran',gear:h.gear,sockets:[h.socketKey],",
    'return true;',
    `else if(h.kind==='gear'){
        const event=claveSuministro();
        if(masterPrototype)spentTray.anticipar(h,{id:event,x,y,from:h.models[0]},true);
        verificar(direccion.mandar('free',{actor:'bran',gear:h.gear,sockets:[h.socketKey],
          faces:[entero(d.sides,d.value)],sides:d.sides,placed:true,trayX:x,trayY:y,castKey:event})
          .finally(()=>transitoDeDados.finish(event)));
      }`
  );
  insert(
    'if(deliveries.get(entry.id)===entry)deliveries.delete(entry.id);',
    'if(deliveries.get(entry.id)===entry){deliveries.delete(entry.id);transitoDeDados.finish(entry.id,accepted);}'
  );
  insert(
    'if(!ok&&item&&deliveries.get(entry.id)===entry)',
    'accepted=ok;if(!ok&&item&&deliveries.get(entry.id)===entry)'
  );
  insert(
    "const spent=mesa.pool[h.index]?.use==='spent';",
    "const spent=mesa.pool[h.index]?.use==='spent'||(!!h.pocket&&transitoDeDados.puedeRecoger(h.source.directedId));"
  );
  insert(
    "await change(entry.id,'spent',entry.x,entry.y);",
    "item&&transitoDeDados.puedeRecoger(entry.id)?await direccion.mandar('tray',{actor:'bran',roll:entry.id,fromUse:'spent',target:'spent',x:entry.x,y:entry.y}):await change(entry.id,'spent',entry.x,entry.y);"
  );
  insert(
    "direccion.mandar('lend',{actor,specimen:d.bankEntry.key,value:d.sides===10",
    "if(spent)spentTray.anticipar(h,{id:event,...spentTray.coordinates(client),from:departures.get(event)},true);direccion.mandar('lend',{actor,specimen:d.bankEntry.key,value:d.sides===10"
  );
  insert(
    'finally(()=>departures.delete(event));',
    'finally(()=>{departures.delete(event);transitoDeDados.finish(event);});'
  );
  insert(
    'if(!pieces.has(id))pieces.set(id,add(i,d,id));',
    'transitoDeDados.bind(pieces,id,i);if(!pieces.has(id))pieces.set(id,add(i,d,id));'
  );
  insert(
    'for(const [id,item] of pieces)if(!live.has(id)){',
    'for(const [id,item] of pieces)if(!live.has(id)&&!transitoDeDados.pendiente(id)){'
  );
  insert(
    'const item=pieces.get(id);if(item)take(item,null);',
    'const item=pieces.get(body.clothItem.id);if(item)take(item,null);'
  );
  insert(
    'const carried=item=>departures.has(item.id)||',
    'const carried=item=>transitoDeDados.haciaReserva(item.id)||departures.has(item.id)||'
  );
  insert(
    'function take(item,event){',
    'function take(item,event){if(item.button.disabled||transitoDeDados.ocupado(item.id))return false;'
  );
  insert(
    'return bancoDados.oculto(d?.directedId)||',
    'return (transitoDeDados.pendiente(d?.directedId)&&!transitoDeDados.haciaReserva(d?.directedId))||transitoDeDados.socketBusy(d?.key)||bancoDados.oculto(d?.directedId)||'
  );
  insert(
    'if(!room.reserved.has(i)||looseDice[i]?.directedId!==item.id||',
    'if((!room.reserved.has(i)||transitoDeDados.pendiente(item.id))&&!transitoDeDados.haciaReserva(item.id)||looseDice[i]?.directedId!==item.id||'
  );
  insert(
    'for(const i of room.reserved)if(!pieces.has(i)&&looseDice[i]&&heldDie?.source',
    'for(const i of room.reserved)if(!pieces.has(i)&&looseDice[i]&&!transitoDeDados.pendiente(looseDice[i].directedId)&&heldDie?.source'
  );
  insert(
    "verificar(direccion.mandar('tray',{actor:mesa.seat||'bran',roll:h.source.directedId,target:'reserve',fromUse:'spent',position:reserveDrop(client,h.source)}));",
    "const point=reserveDrop(client,h.source);verificar(transitoDeDados.toReserve(h,point,gesto,()=>direccion.mandar('tray',{actor:mesa.seat||'bran',roll:h.source.directedId,target:'reserve',fromUse:'spent',position:point})));"
  );
  insert(
    "const resting=reserved.filter(i=>heldDie?.kind!=='stock'||heldDie.index!==i);",
    'const resting=transitoDeDados.resting(reserved);'
  );
  insert(
    'reserveLocation(rest||reserveAnchor(i),die)',
    'reserveLocation(rest||transitoDeDados.haciaReserva(die.directedId)?.point||reserveAnchor(i),die)'
  );
  insert(
    'parkPlayerDie(i);if(origin&&!p.feltRest)settleInReserve(i,origin);',
    'if(transitoDeDados.haciaReserva(p.rollId)&&reserveCloth.model(i)?.id===p.rollId)room.reserved.add(i);else{parkPlayerDie(i);if(origin&&!p.feltRest)settleInReserve(i,origin);}'
  );
  insert(
    'spentTray.paintHeld();',
    'if(!camaraLibre.volumen)spentTray.paintHeld();'
  );
  insert(
    'ctx.save();ctx.globalAlpha=debris.opacity;debris.parts.forEach(s=>shardShadow(s,debris));',
    'if(camaraLibre.volumen)continue;ctx.save();ctx.globalAlpha=debris.opacity;debris.parts.forEach(s=>shardShadow(s,debris));'
  );
  insert(
    'const p=item.body.position;dieShadow(ctx,p.x,p.y,p.z,item.spec.width*.47);',
    'const p=item.body.position;if(!camaraLibre.volumen)dieShadow(ctx,p.x,p.y,p.z,item.spec.width*.47);'
  );
  insert(
    'brassPull(g,mid,face.y+',
    'if(!camaraLibre.imprimiendo)brassPull(g,mid,face.y+'
  );
  insert(
    'const ordered=orderTableScene(items);',
    `if(camaraLibre.volumen){
      camaraLibre.recibir(items);
      if(camaraLibre.activa){ctx.restore();return;}
    }
    const ordered=camaraLibre.volumen?[]:orderTableScene(items);`
  );
  insert(
    'if(partidaDirigida)paintTableNote();',
    'if(partidaDirigida&&!camaraLibre.activa){if(camaraLibre.volumen)vozDeMesa.pintar();else paintTableNote();}'
  );
  // Sólo los avisos de juego se escriben en la madera. Una avería de
  // conexión sigue siendo información de la aplicación.
  insert('function aviso(msg){',
    "function aviso(msg,sistema=false){if(!sistema&&vozDeMesa.decir(msg)){announce(msg);return;}");
  insert("offline=true;aviso('Se ha perdido la conexión con la mesa. Reconectando…');",
    "offline=true;aviso('Se ha perdido la conexión con la mesa. Reconectando…',true);");
  insert('else aviso(err.message);try{receive(await request(endpoint()));}',
    'else aviso(err.message,!err.status||err.status>=500);try{receive(await request(endpoint()));}');
  insert('bancoDados.nuevaMesa(table.scene.instance);',
    'bancoDados.nuevaMesa(table.scene.instance);vozDeMesa.recibir(table,prev);');
  insert('get seleccion(){return selection;},get esMaster(){return master;}',
    'get seleccion(){return selection;},get enHerramienta(){return !!armed;},get esMaster(){return master;}');
  insert(
    'if(partidaDirigida)paintDirectedPieces(ordered);',
    'if(partidaDirigida&&camaraLibre.volumen)camaraLibre.foco();else if(partidaDirigida)paintDirectedPieces(ordered);'
  );
  insert(
    'const r=localBox(title),a=camaraMapa.screen(r),k=camaraMapa.scale;',
    'const r=localBox(title); ajustarNotaMapa(r);const a=camaraMapa.screen(r),k=camaraMapa.scale;'
  );
  insert(
    'paintClassFrame();drawTableReserve();paintClassContents(furniture);',
    'if(!camaraLibre.volumen)paintClassFrame();drawTableReserve();paintClassContents(furniture);'
  );
  insert(
    'if(partidaDirigida)direccion.dibujarSuelo();',
    'if(partidaDirigida&&!camaraLibre.volumen)direccion.dibujarSuelo();'
  );
  insert(
    'if(partidaDirigida)carrilCriatura.draw();',
    'if(partidaDirigida&&!camaraLibre.volumen)carrilCriatura.draw();'
  );
  insert(
    'w=clamp(Math.max(128,Math.min(186,.98*view.tile+42)),120,view.w-32);',
    'w=apoyoCriatura.ancho(clamp(Math.max(128,Math.min(186,.98*view.tile+42)),120,view.w-32));'
  );
  insert(
    'for(const [cx,cy] of candidates){',
    'apoyoCriatura.ajustar(candidates,w,h);for(const [cx,cy] of candidates){'
  );
  insert(
    'let cost=Math.hypot(x-cx,y-cy);',
    'let cost=Math.hypot(x-cx,y-cy)+apoyoCriatura.coste(x,y,w,h);'
  );
  insert(
    'return {toggle,close,draw,down,move,step,up,pose,',
    'return {acabados:aspect,get tomado(){return hold;},toggle,close,draw,down,move,step,up,pose,'
  );
  insert(
    'const anim=reduced.matches?1:clamp((performance.now()-opened)/125',
    'const anim=camaraLibre.imprimiendo||reduced.matches?1:clamp((performance.now()-opened)/125'
  );
  insert(
    'if(!hold||hold.mode!==i){',
    'if(!camaraLibre.imprimiendo&&(!hold||hold.mode!==i)){'
  );
  insert(
    'const m=hold.model,sp=project(',
    'if(camaraLibre.imprimiendo)return;const m=hold.model,sp=project('
  );
  // Los gestos nacidos en el libro conservan su propia captura de puntero.
  insert(
    'return {start,update,open,close,inspect,placeBackground,',
    'return {get enMano(){return gesture?.moving?gesture:null;},catalogo:()=>catalog.map(c=>({id:c.id,nombre:c.name,arte:artPath(c.art)})),cargar:()=>loadCatalog(),empunar:press,start,update,open,close,inspect,placeBackground,'
  );
  insert("textAt('Ficha ›',", "textAt(globalThis.cartasDelMaster?'Carta ›':'Ficha ›',");
  // En el códice, tocar un medallón es mirarlo; sacarlo a la mesa es arrastrarlo.
  insert("if (g.type === 'die') roll(g.spec);", "if (g.handle.dataset.mdEntry) return;if (g.type === 'die') roll(g.spec);");
  insert(
    'api.previewPlacement?.(g.intent,x,y);',
    '{const at=camaraLibre.desdeCuaderno({x,y});api.previewPlacement?.(g.intent,at.x,at.y);}'
  );
  insert(
    'const cell = api.scenePoint(x,y);',
    'const dest=camaraLibre.desdeCuaderno({x,y});const cell=api.scenePoint(dest.x,dest.y);'
  );
  insert(
    'const thrown = {client:{x,y},velocity:speed};',
    `if(camaraLibre.activa && (speed.x||speed.y)){
      const source=camaraLibre.desdeCuaderno(then);
      speed.x=(dest.x-source.x)*1000/duration;
      speed.y=(dest.y-source.y)*1000/duration;
    }
    const thrown={client:dest,velocity:speed};`
  );
  insert(
    'const pointer = tablePoint({x,y}), from = tablePoint(g.screen), z = .43;',
    'const z=.43,pointer=tablePoint(dest),from=tablePoint(camaraLibre.desdeCuaderno(g.screen,z));'
  );
  insert(
    "piece.style.transform = 'translate3d('+(px-width/2)",
    `if(camaraLibre.activa){
      const last=g.dibujado;
      if(!last||Math.hypot(last.x-px,last.y-py)>.045||Math.abs(last.angle-angle)>.04||
        Math.abs(last.vx-vx)+Math.abs(last.vy-vy)>1.5){
        g.dibujado={x:px,y:py,angle,vx,vy};
        visualDirty=true;
      }
      g.screen={x:px,y:py};
    }
    piece.style.transform = 'translate3d('+(px-width/2)`
  );
  insert(
    'g.copy?.remove();',
    'g.copy?.remove();if(camaraLibre.activa)visualDirty=true;'
  );
  // El cordel es privado. La pluma sigue el envío original del máster y la
  // visibilidad de cada invitado. Cada gesto necesita su propio reloj.
  insert("lastPing='',pinSince=0;", "lastPing='',pinSince=0,rulerSince=0;");
  insert(
    'ruler=result;pinSince=performance.now();',
    'ruler=result;rulerSince=performance.now();'
  );
  insert(
    "if(ruler&&(armed?.op==='measure'||elapsed<2500))",
    "if(ruler&&(armed?.op==='measure'||performance.now()-rulerSince<2500))"
  );
  insert(
    'folioMesa.dibujar();',
    'folioMesa.dibujar();if(camaraLibre.volumen)return;'
  );
  insert('function finishTool(e){', 'function finishTool(e,pointed){');
  insert(
    "if(op==='playtest-mark'){arm(null);marcasMesa.complete(intent,h,c);return;}",
    `if(op==='playtest-mark'){
      if(muestrario.collect(intent,h,c)){preview=null;visualDirty=true;return;}
      arm(null);marcasMesa.complete(intent,h,c);return;
    }`
  );
  insert(
    'if(sceneId!==instance){cancel();sceneId=instance;selected=null;gone=null;}',
    'if(sceneId!==instance){if(armedHere)muestrario.cancel();cancel();sceneId=instance;selected=null;gone=null;}'
  );
  insert(
    'const intent=armed,c=scenePoint(e.clientX,e.clientY),h=toolStroke;',
    'const intent=armed,c=pointed||scenePoint(e.clientX,e.clientY),h=toolStroke;'
  );
  insert(
    'if(h&&c){ruler={a:h.first,b:c};',
    'if(h&&c){ruler={a:h.origin||h.first,b:c};'
  );
  insert(
    'return {iniciar,paso,arm,rotulos,mandar,',
    `return {
      leerMapa,previewPlacement,scenePoint,getCatalog,seleccionar:select,instrumento:()=>armed?.op,
      puestos:()=>master?Object.keys(links):[],
      abrirPuesto(id){
        if(!master||!table?.practiceSeats||!table.scene.published||!Object.hasOwn(links,id))return;
        // Sin opener, el navegador no entrega a la pestaña invitada una
        // copia del sessionStorage del máster. Usar la invitación vigente.
        window.open(links[id],'_blank','noopener,noreferrer');
      },
      async mirar(id,signal){
        if(!master||!Object.hasOwn(links,id))throw Error('Puesto cerrado');
        const key=new URLSearchParams(new URL(links[id]).hash.slice(1)).get('k');
        if(!key)throw Error('Falta el puesto');
        const response=await fetch(endpoint()+'?lamina=ref',{signal,cache:'no-store',headers:{Authorization:'Bearer '+key}});
        if(!response.ok)throw Error('El puesto no está disponible');
        const data=await response.json();
        if(data.role!=='player'||(data.table?.seat||'bran')!==id)throw Error('El puesto ha cambiado');
        return {table:data.table,imagen:(ref,abort)=>leerMapa(ref,abort,key)};
      },
    senales:()=>{
      const now=performance.now();
      if(ruler&&armed?.op!=='measure'&&now-rulerSince>=2500)ruler=null;
      if(ping&&now-pinSince>=1700)ping=null;
      return {ruler,ping,preview,elapsed:now-pinSince};
    },
    apuntar:(c,confirm=false)=>{
      if(!['measure','ping'].includes(armed?.op)||toolStroke)return;
      preview=c?{x:c.x,y:c.y,intent:armed}:null;
      if(c&&ruler)ruler.b=c;
      if(c&&confirm){
        toolStroke={first:c,origin:ruler?.a,cells:new Map()};
        finishTool({pointerId:-1},c);
      }
      visualDirty=true;
    },
    pincelDeZona:(p,release=false)=>{
      if(armed?.op!=='playtest-mark'||!master)return;
      if(p&&valid(p)){
        if(!toolStroke)toolStroke={first:p,last:p,cells:new Map(),id:-1};
        lineCells(toolStroke.last,p,toolStroke.cells);
        toolStroke.last=p;preview={...p,intent:armed};
      }
      if(release){
        if(p&&toolStroke)finishTool({pointerId:-1},p);
        else arm(null);
      }
      visualDirty=true;
    },
    herramienta:()=>!!armed,
    destinoDeHerramienta:()=>!['playtest-mark','measure','ping'].includes(armed?.op)?preview:null,
    pintando:()=>armed?.op==='playtest-mark'&&!!toolStroke,
    trazoDeZona:()=>armed?.op==='playtest-mark'?muestrario.trazo(armed,toolStroke,preview):null,
    impresionActiva:()=>armed?.op==='fog'&&!!toolStroke,
    iniciar,paso,arm,rotulos,mandar,`
  );
  insert(
    'const w=hitGround(e),c=cell(w),dx=w.x-c.x,dy=w.y-c.y;',
    'return cantoDePunto(hitGround(e));}\n  function cantoDePunto(w){const c=cell(w),dx=w.x-c.x,dy=w.y-c.y;'
  );
  insert(
    'iniciar,paso,arm,rotulos,mandar,',
    'cantoDePunto,iniciar,paso,arm,rotulos,mandar,'
  );
  insert(
    'const density=(view.dpr||1)*2**Math.ceil(Math.log2(tableMagnification()));',
    'const density=camaraLibre.imprimiendo?Math.max(3,2/(view.deskScale||1)):(view.dpr||1)*2**Math.ceil(Math.log2(tableMagnification()));'
  );
  insert(
    'const target=Math.max(w,h)*Math.min(devicePixelRatio||1,2)*tableMagnification();',
    'const target=camaraLibre.imprimiendo?480:Math.max(w,h)*Math.min(devicePixelRatio||1,2)*tableMagnification();'
  );
  insert('view.dpr===dpr&&', 'view.dpr===dpr&&view.q===q&&');
  insert(
    'const key=[view.portrait,dpi,s,q.x',
    'const key=[view.q,view.portrait,dpi,s,q.x'
  );
  insert(
    "new URL('/Jugador.html',location.href)",
    "new URL('/velada/Jugador.html',location.href)"
  );
  // La invitación lleva la colección mientras esté de prueba.
  insert("new URL('/velada/Jugador.html',location.href)",
    "new URL('/velada/Jugador.html'+(q=>q.length?'?'+q.join('&'):'')(['sitios','coleccion','luna','centro'].flatMap(k=>{const v=new URLSearchParams(location.search).get(k);return v==null?[]:[k+'='+encodeURIComponent(v)];})),location.href)");
  insert(
    "if(['127.0.0.1','localhost','[::1]'].includes(url.hostname)&&data.lan)url.hostname=data.lan;",
    ''
  );
  // En la prueba a dos vistas el máster dispone de toda la superficie de
  // dirección. El puesto de Bran mantiene su ficha y sus reglas de jugador.
  insert(
    'const direccion=(()=>{',
    source('practica.js') + '\nconst direccion=(()=>{'
  );
  insert(
    "const sheet=table.system==='roguelite'&&(master||table.seat==='bran')?'bran':'libre';",
    "const sheet=table.system==='roguelite'&&(master ? !practicaDoble : table.seat==='bran')?'bran':'libre';"
  );
  insert(
    "document.querySelector('.brand b').textContent=name;",
    "document.querySelector('.brand b').textContent=practicaDoble ? (master?'Máster':'Bran') : name;"
  );
  insert(
    'if(master)reglaTablero.actualizar(table.scene);',
    'if(master)reglaTablero.actualizar(table.scene);practicaDoble?.receive(table);tallaBran.recibir(table,prev);'
  );
  // El enlace de prácticas abre una sala nueva sin tomar ni sustituir
  // las credenciales guardadas de la partida. Recargar conserva el puesto.
  insert(
    "const ref=new URLSearchParams(location.hash.slice(1));let id=ref.get('s'),key=ref.get('k');",
    `const escenario=new URLSearchParams(location.search).get('escena');
    const practica=master&&(escenario==='paso'||escenario==='grupo');
    const ref=new URLSearchParams(location.hash.slice(1));let id=ref.get('s'),key=ref.get('k');`
  );
  insert(
    "const prev=sessionStorage.getItem('patio-direccion');",
    "const prev=practica?null:sessionStorage.getItem('patio-direccion');"
  );
  insert(
    "else ({id,key}=await request('/api/salas','POST',{}));",
    "else ({id,key}=await request('/api/salas','POST',practica?{op:escenario==='grupo'?'grupo-del-fresno':'paso-del-fresno'}:{}));"
  );
  insert(
    "receive(data);if(master)sessionStorage.setItem('patio-direccion',JSON.stringify(credentials));",
    "receive(data);if(master&&!practica)sessionStorage.setItem('patio-direccion',JSON.stringify(credentials));"
  );
  // El taller de Bran se monta sobre los mismos huecos y las mismas piezas
  // físicas del Patio. El dibujo clásico conserva sus rótulos.
  insert('const master=masterPrototype;', 'const master=dirigeVelada;');
  insert("el('rog-pasos').parentElement.hidden=masterPrototype;",
    "el('rog-pasos').parentElement.hidden=dirigeVelada;");
  section('const disponible=misDados().some(d=>', "const estribo=boton('Sprint'",
    "const disponible=misDados().some(d=>d.value&&['ready','reserve'].includes(d.use));if(!dirigeVelada){");
  insert('if(master)cmd.fichaManual=true;',
    "if(master&&!(tallaBran.activa&&['resolve','attack'].includes(op)))cmd.fichaManual=true;");
  // La defensa ya entrega la pose al pagar. Cuando el cuerpo termina de
  // rodar puede estar en Gastados o incluso estar tirando el siguiente rival.
  insert("asentamientos.set('dado:'+d.directedId,{d,t:0,p:assigned});",
    "if(!defensa||!mesa.cantera)asentamientos.set('dado:'+d.directedId,{d,t:0,p:assigned});");
  insert("const p=v.d?pose(v.d):poseTabla(b);",
    "if(v.d&&mesa?.cantera&&mesa.cantera.fase!=='bran')continue;const p=v.d?pose(v.d):poseTabla(b);");
  // El dueño de esta sala de prueba sigue siendo el máster para que pueda
  // lanzar dados de rivales, pero sólo levanta su peana durante su turno.
  insert('if(!direccion.puedeMover(p.actor))return true;',
    "if(direccion.estado?.cantera&&(p.actor.id!=='bran'||!['bran','umbral'].includes(direccion.estado.cantera.fase))){if(!h.avisado){h.avisado=true;globalThis.velasDeMesa?.porque(p.actor);}return true;}if(!direccion.puedeMover(p.actor))return true;");
  insert('if(table.attack?.to===id&&(master||puedeMover(a))){',
    'if(table.cantera){if(!globalThis.velasDeMesa?.elegir(a))canteraBran.inspeccionar(a);return;}if(table.attack?.to===id&&(master||puedeMover(a))){');
  // El reparto se cuenta en la madera para que las etiquetas de peana
  // no tapen las caras que todavía hay que repartir.
  insert("guardTag(a.name+' · '+n,{x:p.x,y:p.y+r*view.q+8},color[i],usados);",
    "if(!mesa.cantera)guardTag(a.name+' · '+n,{x:p.x,y:p.y+r*view.q+8},color[i],usados);");
  insert("const limit=(v,min,max)=>min>max?(min+max)/2:clamp(v,min,max);",
    "if(document.documentElement.hasAttribute('data-cantera'))top-=Math.max(100,view.height*.2)/scale;const limit=(v,min,max)=>min>max?(min+max)/2:clamp(v,min,max);");
  // Lo que nadie ha descubierto enseña el reverso de la losa, la misma carta
  // del cielo en reposo, durante los arrastres y en la noche de velas.
  section("const fog=new Set(scene.fog.map(([x,y])=>x+','+y));", 'function editorPiece(){',
    `niebla(g,scene.fog,!master);
    }
    g.restore();
  }
  const niebla=(g,cells,ajena)=>cartaDelCielo.losas(g,cells,ajena,columns,rows);
  `);
  // Una vela por jugador. Los rivales que nadie alumbra siguen en la sala,
  // pero ni se dibujan ni se pueden tocar. Fuera de ese ensayo no cambia nada.
  insert('const a=p.actor;if(a.defeated&&!bracedForBlow(id))continue;',
    'const a=p.actor;if((a.defeated&&!bracedForBlow(id))||globalThis.velasDeMesa?.velada(id))continue;');
  insert('return [...pieces.values()].filter(p=>!p.actor.defeated).map(p=>{',
    'return [...pieces.values()].filter(p=>!p.actor.defeated&&!globalThis.velasDeMesa?.velada(p.actor.id)).map(p=>{');
  // El estuche se recoge: en esa mesa no se dibuja ni se abre por accidente.
  insert('if(!hits(r,p))return false;', 'if(globalThis.velasDeMesa||!hits(r,p))return false;');
  // La carta de la luz está encima de la del escudo y se coge ella.
  insert('if(!ready||e.button!==0||!e.isPrimary||benchGrip)return;',
    "if(!ready||e.button!==0||!e.isPrimary||benchGrip||e.target.closest?.('.luz-contacto'))return;");
  // El mismo dado pasa del borde de la peana al lanzamiento físico. El
  // acabado granate es visual y no marca el dado como crítico.
  insert('const job=lanzamiento={op,actor:a.id,index:opts.index,clave,',
    'const job=lanzamiento={op,actor:a.id,index:opts.index,furySlot:opts.furySlot,clave,');
  insert('critical:extra.type===\'critical\',gesture:die?tableGesture(die.body.position):undefined};',
    "critical:extra.type==='critical',gesture:die?tableGesture(die.body.position):undefined,...tallaBran.impulso(a,extra)};");
  insert('enVuelo:key=>lanzamiento?.sockets.includes(key),controlaMano,',
    'get lanzando(){return lanzamiento?.op||null;},get dadoFuria(){return lanzamiento?.furySlot;},enVuelo:key=>lanzamiento?.sockets.includes(key),controlaMano,');
  insert('const visibles=sig.rolls.filter(r=>(!accion(r)',
    'const visibles=sig.rolls.filter(r=>r.id!==sig.cantera?.descarte?.id&&(!accion(r)');
  // El d4 del frasco sigue el mismo vuelo, rebotes y contactos que un dado
  // de arma. Para repetirlo se retira la cara previa hasta cerrar la entrega.
  insert("if(op==='rog.extra')Object.assign(mando,{anchor:opts.anchor,rolled:opts.rolled});",
    `if(op==='rog.extra')Object.assign(mando,{anchor:opts.anchor,rolled:opts.rolled});
      if(op==='rog.heal')Object.assign(mando,{round:opts.round,potionRev:opts.potionRev,result:opts.roll||null});`);
  insert("['attack','guard','rog.extra','actionDie'].includes(op)?0:undefined",
    "['attack','guard','rog.extra','actionDie','rog.heal'].includes(op)?0:undefined");
  insert("if(lanzamiento===job)lanzamiento=null;",
    "if(lanzamiento===job)lanzamiento=null;opts.alTerminar?.();");
  // El dado que ya descansa al lado de Bran sólo tiene un punto de agarre.
  // En móvil el radio táctil del antiguo punto de caída alcanzaba su peana.
  insert("const loose=[...porId.values()].filter(d=>d!==heldDie?.source&&",
    "const loose=[...porId.values()].filter(d=>d!==heldDie?.source&&!(mesa?.cantera&&dueloFisico.retenido(d.directedId))&&d.directedId!==redomaDeBran.anterior&&");
  insert("function contactoDePieza(d){",
    "function contactoDePieza(d){if(mesa?.cantera&&dueloFisico.retenido(d.directedId))return;");
  insert("if(h.kind==='result'){llevar(h,client);return true;}",
    `if(h.kind==='result'){
      if(onMap&&tallaBran.activa&&redomaDeBran.repetir(h,gesto,client))return true;
      llevar(h,client);return true;
    }`);
  insert("if(onMap&&!resolverActor(client)&&Math.hypot(gesto.vx,gesto.vy)>=view.tile*.95&&!mesa.attack){",
    `if(onMap&&tallaBran.activa&&mesaRoguelite.soltarEnJuntura(h,client))return true;
    if(onMap&&!resolverActor(client)&&Math.hypot(gesto.vx,gesto.vy)>=view.tile*.95&&!mesa.attack){`);
  insert("if(h==='heal')return lanzar([4],'rog.heal',{actor,index:i});",
    "if(h==='heal')return tallaBran.activa?redomaDeBran.pagar(i):lanzar([4],'rog.heal',{actor,index:i});");
  insert('function acabado(r){return r.finish||',
    "function acabado(r){if(tallaBran.ensayo&&r.label==='Furia')return 'critical';return r.finish||");
  insert('const finish=data?.finish||opts.finish||',
    "const finish=data?.finish||(opts.expuesto&&i===specCount-1?'critical':opts.gesture?.modelosRival?'rust':null)||opts.finish||");
  insert('const specs=sides.map((sides,i)=>{',
    'const specCount=sides.length;const specs=sides.map((sides,i)=>{');
  insert('function pintarDefensa(){',
    "function pintarDefensa(){if(tallaBran.activa&&mesa?.roguelite?.furyBoard&&(mesa.cantera||mesa.attack?.from==='bran'))return;");
  insert("if(a.autoGuard)return {key,op:'guard',actor:a.to,anchor,sides:4};",
    `if(a.autoGuard){
      if(mesa.cantera&&!canteraBran.defensaLista(a))return null;
      return {key,op:'guard',actor:a.to,anchor,sides:4,...(mesa.cantera?{finish:'steel',gesture:dueloFisico.salidaEscudo()}:{})};
    }`);
  // El contacto es el único reloj del resultado. La breve pausa antes de la
  // fractura conserva el apoyo de la peana sin congelar el mundo de Cannon.
  insert('if(!blow.hit&&(!blow.lunge||blow.t>=blowContactTime))finishBlow(blow,direccion.estado);',
    `if(!blow.hit){
        const espera=tallaBran.activa&&tallaBran.impacto.contener(blow);
        if(espera)blow.t=blowContactTime;
        else if(!blow.lunge||blow.t>=blowContactTime)finishBlow(blow,direccion.estado);
      }`);
  insert('if(!blow.lunge||placeBlowSource(blow,blow.separation))blow=null;',
    'if(terminarEmbestida(blow))blow=null;');
  insert('if(a.defeated)fracturePiece(a,b,t,h.dir);',
    'if(a.defeated)fracturePiece(a,b,t,h.dir);if(h.tocado)return;');
  insert('if(opts.critical)mando.critical=true;',
    'if(opts.critical)mando.critical=true;if(tallaBran.activa)tallaBran.impacto.apoyar(mando,dados,mesa,op,op==="rog.heal"?tallaBran.curacion.limite(mesa):null);');
  insert('const b=blow?.from===id&&blow.lunge&&!p.body.enMano?blow.source:p.body;',
    'const b=blow?.from===id&&blow.lunge&&!p.body.enMano?blow.source:tallaBran.activa?tallaBran.impacto.peana(id,p.body):p.body;');
  // En el ensayo la Furia se mueve directamente en la ficha. El libro
  // anterior no debe seguir ofreciendo cantidades ni la postura Exponerse.
  insert("el('rog-furia-titulo').hidden=!normal; el('rog-furia').hidden=!normal;",
    "el('rog-furia-titulo').hidden=el('rog-furia').hidden=!normal||!!s.furyBoard;");
  insert("const postura=el('mat-stance');if(postura){",
    "const postura=el('mat-stance');if(postura){if(s.furyBoard){postura.hidden=true;return;}");
  insert("const brasas=el('anger-marks');",
    "const brasas=el('anger-marks');if(brasas&&s.furyBoard)brasas.hidden=true;");
  insert('function stockEn(e) {',
    'function stockEn(e) {if(tallaBran.activa){if(cambioDeBran.ocupado())return -1;const i=tallaBran.dadoEn(e);if(i>=0)return i;}');
  insert('function cambioConjunto(){','function cambioConjunto(){if(tallaBran.activa&&cambioDeBran.ocupado())return true;');
  insert('function colocarReaccion(h,p){','function colocarReaccion(h,p){if(replicaDeBran.entregando)return;');
  insert('if(dock||mapKey||mount){',
    "if(tallaBran.activa&&!mapKey&&!mount&&onSheet&&!looseCard&&!topDie)mount=tallaBran.encaje(e,plate,pt);if(dock||mapKey||mount){");
  // La simulación arrastra el sólido del cinturón también sobre la mesa.
  insert('const drawerTablet=[.66,1.156,.080];',
    "const drawerTablet=[.66,1.156,.080];const cintoBran=new URLSearchParams(location.search).get('ficha')==='bran';");
  insert('potion:drawerTablet,bandage:drawerTablet,scroll:drawerTablet,',
    'potion:cintoBran?[.365,.454,.287]:drawerTablet,bandage:cintoBran?[.398,.384,.283]:drawerTablet,scroll:cintoBran?[.41,.42,.099]:drawerTablet,');
  insert('const slot=slotAt(client),where=room.bench.gear[id],data=fittedGear[id];',
    'const slot=(tallaBran.activa&&tallaBran.destino(client,id))||slotAt(client),where=room.bench.gear[id],data=fittedGear[id];');
  // El d6 de Exponerse cae desde el atacante. La decisión es del defensor.
  insert('await api.mandar(op,{...fields,...capture});',
    "await api.mandar(op,op==='rog.expose'?{...capture,...fields}:{...fields,...capture});");
  insert('url.hash=new URLSearchParams({s:credentials.id,k:data.invitation}).toString();',
    "if(tallaBran.ensayo)url.searchParams.set('ficha','bran');url.hash=new URLSearchParams({s:credentials.id,k:data.invitation}).toString();");
  insert("weaponMat.querySelectorAll('.mat-resources .engraved-name').forEach(el=>printFrame(g,el));",
    "weaponMat.querySelectorAll('.mat-resources .engraved-name').forEach(el=>{if(!tallaBran.activa||!tallaBran.riesgo(g,el))printFrame(g,el,{text:tallaBran.activa?tallaBran.curacion.rotulo(el):undefined});});");
  insert("printFrame(g,$('life-count'),{align:'center'});",
    "printFrame(g,$('life-count'),{align:'center',text:tallaBran.activa?tallaBran.curacion.rotulo($('life-count')):undefined});");
  insert('function paintLegend(g,el){',
    'function paintLegend(g,el){if(tallaBran.activa&&tallaBran.leyenda(g,el))return;');
  insert("const joint=$('coupling'),j=frameRect(joint),jx=j.x+j.w/2,jy=j.y+j.h/2;",
    "if(!tallaBran.activa){const joint=$('coupling'),j=frameRect(joint),jx=j.x+j.w/2,jy=j.y+j.h/2;");
  insert('if(!camaraLibre.volumen)drawClassCradle(g);','}if(!camaraLibre.volumen)drawClassCradle(g);');
  insert('function updateActionHeading(){',
    "function updateActionHeading(){if(tallaBran.activa){tallaBran.accion();return;}");
  insert('function classFrameOutline(r,unit){',
    'function classFrameOutline(r,unit){const talla=tallaBran.perfil(r,unit);if(talla)return talla;');
  insert('const print=side?{width:309,height:161,pitch:51.33}:w<540?',
    'const print=side?{width:309,height:161,pitch:51.33}:tallaBran.ensayo&&w>=450&&w<770?{width:450,height:208,pitch:72}:w<540?');
  insert('const apron=masterPrototype?Math.round(print.pitch*.51+15):0;',
    'const apron=masterPrototype?(tallaBran.ensayo&&print.width<=510?80:Math.round(print.pitch*.51+15)):0;');
  // El dado sigue gastado a efectos de reglas. Hasta terminar la réplica sólo
  // puede tener un cuerpo visible, tanto en el arrastre como al reconectar.
  insert('actualizarDados(ant,sig,priorAnchors);',
    `if(replicaDeBran.recibir(sig,ant,choque))choque=null;
    if(sig.cantera&&dueloFisico.pagar(sig,ant,choque))choque=null;
    const juegoAnterior=cambioDeBran.preparar(sig,ant);
    if(tallaBran.ensayo)tallaBran.curacion.recibir(sig,ant);
    actualizarDados(ant,sig,priorAnchors);`);
  const finInventario=html.match(/cargarOro\(ant\?\.loot,sig\.loot\);\s*visualDirty=true;paintHud\(\);/)?.[0];
  if (!finInventario) throw new Error('Cambió el cierre de la actualización de la ficha.');
  insert(finInventario,finInventario+'cambioDeBran.montar(juegoAnterior);');
  insert('const start=impact?choque.destino:room.reserved.has(i)?seatPose(i):diePose(d);',
    'const start=cambioDeBran.salida(p.rollId) || (impact?choque.destino:room.reserved.has(i)?seatPose(i):diePose(d));');
  insert('function soltarEnJuntura(h,client){',
    'function soltarEnJuntura(h,client){if(tallaBran.activa)return cambioDeBran.cobrar(h,client,mesa,api);');
  insert("$('dice-label').textContent=fresh?",
    "$('dice-label').textContent=tallaBran.ensayo?'Dados de acción de Bran':fresh?");
  insert("if(!fresh)b.title=b.getAttribute('aria-label')+' · Reservado para defensa';",
    "if(!fresh)b.title=b.getAttribute('aria-label')+(tallaBran.ensayo?' · Dado de acción':' · Reservado para defensa');");
  insert("overReserve(h,client)?'Reservar este dado'",
    "overReserve(h,client)?(tallaBran.ensayo?'Devolver a Acción':'Reservar este dado')");
  insert('spentTray.arrive(i,d,start,impact?.22:0);',
    'if(!replicaDeBran.retiene(p.rollId)&&!dueloFisico.retenido(p.rollId))spentTray.arrive(i,d,start,impact?.22:0);');
  insert('spentTray.sync(entries);',
    'spentTray.sync(dueloFisico.enBandeja(replicaDeBran.enBandeja(entries)));');
  insert('const origin=(masterPrototype&&spentTray.originFor(d))||bancoDados.originFor(p.placement);',
    'const origin=dueloFisico.retorno(p.rollId)||(masterPrototype&&spentTray.originFor(d))||bancoDados.originFor(p.placement);');
  // La peana que ya recibe los dados resuelve también la defensa al tocarla.
  // La predicción usa exactamente la misma prueba de contacto que el gesto.
  insert('function indicarAgarre(h,client){',
    "function indicarAgarre(h,client){if(tallaBran.activa&&h.kind==='stock'&&defensaDeBran.agarrar(h,resolverActor(client)))return;");
  insert("verificar(direccion.mandar('assign',{actor:'bran',index:h.index,target:a.id,pose:assigned}));",
    "const asignar=direccion.mandar('assign',{actor:'bran',index:h.index,target:a.id,pose:assigned});verificar(defensa&&tallaBran.activa?defensaDeBran.confirmar(h,asignar):asignar);");
  insert("if(e.key==='Enter'&&selection){e.preventDefault();if(master)masterKit.inspect(selection);else inspeccionar(selection);return;}",
    "if(e.key==='Enter'&&selection){e.preventDefault();if(master&&!(selection==='bran'&&defensaDeBran.pendiente()))masterKit.inspect(selection);else if(!e.repeat)inspeccionar(selection);return;}");
  insert("if(mesa?.attack&&(!mesa.barrido||mesa.barrido.phase==='defensa')){",
    "if(mesa?.attack&&!(tallaBran.activa&&mesa.attack.to==='bran')&&(!mesa.barrido||mesa.barrido.phase==='defensa')){");
  insert('if(bancoDados.returnLoan(h,gesto))return true;',
    "if(mesa.cantera&&descarteDeBran.soltar(h,client))return true;\n    if(bancoDados.returnLoan(h,gesto))return true;\n    if(tallaBran.activa&&h.kind==='stock'&&defensaDeBran.devolver(h,client,resolverActor(client)))return true;");
  insert("aviso('Lleva la pieza de excedente al atacante o a una losa.');",
    "aviso(replicaDeBran.activa()?'Tu dado al rival o a una loseta':'Lleva la pieza de excedente al atacante o a una losa.');");
  insert("api.aviso('Toca el dado de acción que vas a gastar en cambiar de conjunto.');",
    "api.aviso(tallaBran.activa?'Elige el dado del cambio':'Toca el dado de acción que vas a gastar en cambiar de conjunto.');");
  insert('length<cost)return aviso(cost===2?',
    'length<cost)return tallaBran.activa?vozDeMesa.faltaAccion(opts.gear,blanco.id):aviso(cost===2?');
  insert("ctx.stroke();guardTag('−'+choque.valor,", "ctx.stroke();if(!tallaBran.activa)guardTag('−'+choque.valor,");
  // El barrido puede producir dos cifras distintas en un mismo fotograma.
  // Compartimos la tipografía, el trazo y las tintas de la mesa original.
  insert('if(feedback&&damageAge<.99)drawDamageNumber();',
    `if(camaraLibre.volumen&&(direccion.estado?.cantera&&tallaBran.activa||
        direccion.estado?.attack&&estandarteDeAtaque.agresor(direccion.estado)))
      sendaDeCombate.pintar(direccion.estado);
    if(tallaBran.activa)huellasDeCombate.pintar();else if(feedback&&damageAge<.99)drawDamageNumber();`);
  insert('function drawDamageNumber(){','function drawDamageNumber(marca=null,edad=damageAge){');
  insert('const t=damageAge,s=view.tile,p=project(feedback.position.x,feedback.position.y,.72);',
    `const t=edad,s=view.tile,f=marca||feedback,p=project(f.position.x,f.position.y,marca?.altura??.72);`);
  insert('const size=clamp(s*.51,34,82),quiet=reduced.matches;',
    'const size=marca?clamp(s*.41,25/camaraMapa.scale,66/camaraMapa.scale):clamp(s*.51,34,82),quiet=reduced.matches;');
  insert('const horizontal=oriented(impactDirection.x,impactDirection.y).x;',
    'const horizontal=marca?marca.lado:oriented(impactDirection.x,impactDirection.y).x;');
  insert('if(feedback.blocks===0){','if(f.blocks===0){');
  insert('const digit=String(feedback.blocks),m=ctx.measureText(digit)', 'const digit=String(f.blocks),m=ctx.measureText(digit)');
  // La animación solicita fotogramas sólo mientras quedan cifras visibles.
  insert('pawnMoving||damageAge<1.5||Boolean(fracture)',
    'pawnMoving||damageAge<(tallaBran.activa&&!fracture ? .16 : 1.5)||Boolean(fracture)');
  insert('function pintarReaccion(){', 'function pintarReaccion(){if(replicaDeBran.activa())return;');
  insert("if(defensor&&(fase==='defensa'||fase==='excedente')){",
    "if(defensor&&(fase==='defensa'||(fase==='excedente'&&!replicaDeBran.activa()))){");
  insert("dueno?'Lleva la pieza al atacante o a una losa. Aún puedes añadir defensa.'",
    "dueno?(replicaDeBran.activa()?'Arrastra tu dado al atacante o a una losa.':'Lleva la pieza al atacante o a una losa. Aún puedes añadir defensa.')");
  insert("pistaExcedente=h.anchor;api.aviso('Excedente de '",
    "pistaExcedente=h.anchor;if(!replicaDeBran.activa())api.aviso('Excedente de '");
  insert('Math.hypot(cursor.x-coin.x,cursor.y-coin.y)>Math.max(22,coin.r+4)',
    '!replicaDeBran.tocar(cursor,coin)');
  insert('if(held.movida){const c=api.celda(e);if(c)colocarReaccion(held.h,{...c,actor:api.actorEn(e)});}',
    `if(mesa?.cantera&&coin.sitios&&(!held.movida||overClassSheet({x:e.clientX,y:e.clientY}))){
          dueloFisico.quitarReplica(held.h,held.desde,coin);
        }else if(held.movida){const c=api.celda(e);if(c)colocarReaccion(held.h,{...c,actor:api.actorEn(e),cursor});}`);
  insert("api.mandar('rog.react',cmd).then(ok=>{if(ok)woodSound('seat',.41,0,.72);});",
    `if(cmd.action==='counter'&&mesa.cantera&&mesa.cantera.contraataque==null){
      api.aviso('Fuera de alcance · elige una losa');
      return;
    }
    if(cmd.action==='step'&&replicaDeBran.activa()){
      const origen=pieza(h.target);
      if(origen&&Math.max(Math.abs(cmd.x-origen.x),Math.abs(cmd.y-origen.y))>h.surplus){
        api.aviso('Hasta '+h.surplus+(h.surplus===1?' loseta':' losetas'));
        return;
      }
    }
    const entrega=replicaDeBran.entregar(h,p.cursor);
    api.mandar('rog.react',cmd).then(ok=>{if(ok)woodSound('seat',.41,0,.72);}).finally(entrega);`);
  insert('let x=o.x+signo*desplazamiento;if(x-r<6||x+r+6>w)x=o.x-signo*desplazamiento;',
    `if(mesa?.cantera&&replicaDeBran.activa()){
      const sitios=dueloFisico.sitiosReplica();
      if(sitios[0])return {h,d,x:sitios[0].x,y:sitios[0].y,r,sitios};
    }
    const gap=desplazamiento+(replicaDeBran.activa()?Math.max(r*.52,view.tile*.25-r):0);
    let x=o.x+signo*gap;if(x-r<6||x+r+6>w)x=o.x-signo*gap;`);
  insert('return {montar,actualizar,entrada,dibujar,resumen,salida,cambioConjunto,soltarEnJuntura,estadoGolpe};',
    `return {montar,actualizar,entrada,dibujar,resumen,salida,cambioConjunto,soltarEnJuntura,estadoGolpe,
      sello,usar,elegirBlanco,incision:nombre=>grabados[nombre],ayuda:nombre=>ayudas[nombre],
      desdeFicha(task,i=0,talent=''){actuar({dataset:{rogAccion:task,indice:i,blanco:talent}});},
      consultaFicha:()=>({pago:esperaDado,vuelo,reaccion:fichaReaccion()}),
      replicaFisica:()=>{
        const c=fichaReaccion();
        return c&&{...c,sujeta:!!respuesta,cursor:respuesta?.movida?respuesta.cursor:null};
      },
      gastarDesdeFicha(task){esperaDado=task;coste='';api.aviso('Elige un dado de acción');},
      sobreMesa(e){return {...api.celda(e),actor:api.actorEn(e)};}
    };`);
  insert("practica?{op:escenario==='grupo'?'grupo-del-fresno':'paso-del-fresno'}:{}",
    "tallaBran.duelo?tallaBran.apertura():practica?{op:escenario==='grupo'?'grupo-del-fresno':'paso-del-fresno'}:{}");
  insert('const prev=practica?null:sessionStorage.getItem(\'patio-direccion\');',
    "const prev=practica||tallaBran.ensayo?null:sessionStorage.getItem('patio-direccion');");
  insert("if(master&&!practica)sessionStorage.setItem('patio-direccion',JSON.stringify(credentials));",
    "if(master&&!practica&&!tallaBran.ensayo)sessionStorage.setItem('patio-direccion',JSON.stringify(credentials));");
  // Las invitaciones de la primera maqueta tenían una ruta común.
  insert(
    "if(data.role!==(master?'master':'player'))throw Error('Abre el enlace correspondiente",
    "if(master&&data.role==='player'){location.replace('/velada/Jugador.html'+(tallaBran.ensayo?'?ficha=bran':'')+location.hash);return;}\n" +
      "if(data.role!==(master?'master':'player'))throw Error('Abre el enlace correspondiente"
  );
  insert(
    'const r=await fetch(url,args);if(r.status===204)return null;',
    "const latencyStart=performance.now();const r=await fetch(url,args);if(url.includes('?despues='))ritmoDelPatio.response(performance.now()-latencyStart);if(r.status===204)return null;"
  );
  insert(
    'init().catch(error=>',
    [
      `const piedrasDeMesa=${JSON.stringify(stones)};`,
      `const ladoMaximo=${maxSide};`,
      `const perfilTallado=${source('loseta.json')};`,
      source('canteria.js'),
      `const troquelMarco=${source('guarnicion.json')};`,
      source('moldura.js'),
      `const troquelMandos=${source('mandos.json')};`,
      source('relojeria.js'),
      source('arqueta.js').replace("'/velada/cofre-tallado.bin'", JSON.stringify(chestUrl)),
      source('velas.js'),
      source('centro.js'),
      source('dragon.js'),
      source('canteras.js'),
      source('parajes.js'),
      source('terrenos.js'),
      `const catalogoEsculturas=${JSON.stringify(sculptures)};`,
      source('esculturas.js'),
      source('pigmentos.js'),
      source('materiales.js'),
      source('peanas.js'),
      source('coleccion.js'),
      source('ebanisteria.js'),
      source('escala.js'),
      source('cartografia.js'),
      source('tallas.js'),
      source('rendimiento.js'),
      source('camara-gl.js'),
      source('geometria.js'),
      source('farol.js'),
      source('entregas.js'),
      source('instrumentos.js'),
      source('brasa.js'),
      source('compuertas.js'),
      source('atril.js'),
      source('herbario.js'),
      source('robles.js'),
      source('ensambles.js'),
      source('luminarias.js'),
      source('escenografia.js'),
      source('plano.js'),
      source('torno.js'),
      source('fichero.js'),
      source('reparto.js'),
      source('asiento.js'),
      source('alijo.js'),
      source('colocacion.js'),
      source('plegar.js'),
      source('paisaje.js'),
      source('lente.js'),
      source('zonas.js'),
      source('muestrario.js'),
      source('tiradores.js'),
      source('luna.js'),
      source('mobiliario.js'),
      source('cuaderno.js'),
      source('sitios.js'),
      source('codice.js'),
      source('naipes.js'),
      source('cartas.js'),
      source('estandarte.js'),
      source('escena.js'),
      source('manipular.js'),
      source('camara.js'),
      source('jugadores.js'),
      `const matricesBran=${source('talla-bran.json')};`,
      source('redoma-bran.js'),
      source('descarte-bran.js'),
      source('curacion-bran.js'),
      source('forja-bran.js'),
      source('golpe-bran.js'),
      source('gestos-bran.js'),
      source('herrajes-bran.js'),
      source('guia-bran.js'),
      source('huellas-combate.js'),
      source('duelo-fisico.js'),
      source('senda-combate.js'),
      source('cantera-bran.js'),
      source('ficha-bran.js'),
      source('replica.js'),
      source('cambio-bran.js'),
      source('defensa-bran.js'),
      source('voz-mesa.js'),
      source('contraste.js'),
      source('estudio.js'),
      'coleccionDeDados.start();lunaDeDados.start?.();',
      'init().then(abrirDetalleInicial).catch(error=>',
    ].join('\n')
  );
  montaje = { page, external, chestVersion, files, html: portada + html };
  return montaje.html;
}

module.exports = { directedRelief };
