// La llave y sus graduaciones siguen el marco. Sus zonas de toque conservan el tamaño en pantalla.
const reglaTablero=(()=>{
  const root=$('regla-tablero'),key=$('regla-abrir'),panel=$('regla-pliego'),tools=$('regla-utiles');
  const marks=$('regla-marcas'),file=$('regla-archivo'),axes=['cols','rows'];
  let scene,command,upload,busy=false,scrubbing=null;

  function graduar(axis,value){
    const input=$('regla-'+axis),row=input.parentElement;
    input.value=value;
    row.querySelector('output').value=input.value;
    for(const button of row.querySelectorAll('[data-paso]'))
      button.disabled=Number(input.value)+Number(button.dataset.paso)<2||Number(input.value)+Number(button.dataset.paso)>24;
  }
  function actualizar(next){
    const replaced=scene&&next.instance!==scene.instance;
    scene=next;
    if(replaced)cerrar();
    for(const axis of axes)if(axis!==scrubbing)graduar(axis,scene[axis]);
    $('regla-encaje').hidden=!scene.background;
    for(const b of panel.querySelectorAll('[data-encaje-mapa]'))
      b.setAttribute('aria-pressed',String(b.dataset.encajeMapa===scene.backgroundFit));
    if(camaraMapa)posicionar(camaraMapa.screen);
  }
  function posicionar(projectScreen){
    if(root.hidden||!view.tile)return;
    const start=projectScreen({x:view.left,y:view.top});
    const end=projectScreen({x:view.left+view.tile*view.cols,y:view.top+view.tile*view.q*view.rows});
    const x=end.x-6,y=start.y-view.tile*.045*(camaraMapa?.scale||1);
    key.style.left=x+'px';key.style.top=y+'px';
    if(panel.hidden)return;
    const edge=8,w=panel.offsetWidth,h=panel.offsetHeight;
    let px=x-w,py=y;
    if(end.x+w+2*edge<=view.w){px=end.x+edge;py=start.y;}
    else if(start.x>=w+2*edge){px=start.x-w-edge;py=start.y;}
    else if(end.y+h+2*edge<=view.height)py=end.y+edge;
    else if(start.y>=h+44)py=start.y-h-34;
    panel.style.left=clamp(px,edge,Math.max(edge,view.w-w-edge))+'px';
    panel.style.top=clamp(py,edge,Math.max(edge,view.height-h-edge))+'px';
    if(scrubbing){
      const counts=axes.map(axis=>Number($('regla-'+axis).value));
      if(view.portrait)counts.reverse();
      Object.assign(marks.style,{left:start.x+'px',top:start.y+'px',width:end.x-start.x+'px',height:end.y-start.y+'px'});
      marks.style.setProperty('--paso-x',100/counts[0]+'%');marks.style.setProperty('--paso-y',100/counts[1]+'%');
    }
  }
  function cerrar(refocus=false){
    panel.hidden=marks.hidden=true;scrubbing=null;
    key.setAttribute('aria-expanded','false');
    if(refocus)key.focus({preventScroll:true});
  }
  async function guardar(action){
    if(busy)return;
    busy=true;tools.disabled=true;marks.hidden=true;scrubbing=null;
    try{await action();}
    finally{busy=false;tools.disabled=false;if(scene)actualizar(scene);}
  }
  function abrir(){
    if(!scene||root.hidden)return;
    const grip=key.getBoundingClientRect(),surface=canvas.getBoundingClientRect();
    if(grip.right<surface.left+22||grip.left>surface.right-22||grip.bottom<surface.top+16||grip.top>surface.bottom-22)
      camaraMapa.reset();
    panel.hidden=false;key.setAttribute('aria-expanded','true');actualizar(scene);
    $('regla-cols').focus({preventScroll:true});
  }
  function montar(send,placeBackground){
    command=send;upload=placeBackground;root.hidden=false;
    $('regla-arbol').src=assets.sceneArt.arbol;
    const dial=$('regla-brujula'),ink=dial.getContext('2d');
    compass(ink,dial.width/2,dial.height/2,dial.width*.62);
    root.style.setProperty('--fibra',getComputedStyle($('master-kit')).getPropertyValue('--md-paper-grain'));
    key.addEventListener('click',()=>{
      if(!panel.hidden){cerrar();return;}
      abrir();
    });
    $('regla-cerrar').addEventListener('click',()=>cerrar(true));
    document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!root.contains(e.target))cerrar();},true);
    root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();cerrar(true);}});
    for(const axis of axes){
      const input=$('regla-'+axis);
      input.addEventListener('input',()=>{
        scrubbing=axis;graduar(axis,input.value);marks.hidden=false;posicionar(camaraMapa.screen);
      });
      input.addEventListener('change',()=>guardar(()=>command('scene',{[axis]:Number(input.value)})));
      input.addEventListener('pointerup',()=>{marks.hidden=true;scrubbing=null;});
      input.addEventListener('pointercancel',()=>{marks.hidden=true;scrubbing=null;actualizar(scene);});
      for(const b of input.parentElement.querySelectorAll('[data-paso]'))
        b.addEventListener('click',()=>guardar(()=>command('scene',{[axis]:scene[axis]+Number(b.dataset.paso)})));
    }
    $('regla-bosque').addEventListener('click',()=>guardar(()=>command('background',{preset:'bosque-llano'})));
    $('regla-importar').addEventListener('click',()=>file.click());
    file.addEventListener('change',()=>{
      const art=file.files[0];file.value='';
      if(art)guardar(()=>upload(art));
    });
    $('regla-retirar').addEventListener('click',()=>guardar(()=>command('background',{data:null})));
    for(const b of panel.querySelectorAll('[data-encaje-mapa]'))
      b.addEventListener('click',()=>guardar(()=>command('scene',{backgroundFit:b.dataset.encajeMapa})));
  }
  return {montar,actualizar,posicionar,abrir};
})();
