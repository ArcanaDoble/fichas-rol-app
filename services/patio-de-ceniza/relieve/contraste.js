// Dos esculturas, una cámara. Este visor se crea sólo al entrar por Estudio.
// La mesa conserva el estado (incluso el ataque en curso) mientras se inspecciona.
function crearContraste({ tipo, receta, partes, elegir, eleccion }) {
  const box = document.createElement('dialog');
  box.id = 'lupa-velada';
  box.setAttribute('aria-label', 'Comparación de ' + receta.titulo);
  const ficha='ficha=bran&duelo=1&detalle=1';
  const links = receta.relieve ? {
    pergamino: ['Cinturón', ficha],
    ...Object.fromEntries(Object.entries(esculturasVelada.grabados).map(([nombre,id])=>[id,[nombre,ficha]])),
  } : {
    arbol: ['Fresno', 'escena=paso'],
    pocion: ['Poción', ficha],
    vendaje: ['Vendaje', ficha],
    pergamino: ['Pergamino', ficha],
    fuerza: ['Talentos', ficha],
    reaccion: ['Reacción', ficha+'&guia=reaccion']
  };
  const nav = Object.keys(links).map(key => {
    const [label, url] = links[key];
    return key === tipo ? '<strong aria-current="page">' + label + '</strong>' :
      '<a href="?' + url + (key === 'reaccion' ? '' : '&estudio=' + key + '&lupa=1') + '">' + label + '</a>';
  }).join('');
  const pruebas = receta.nombres.map((name,i) => '<figure><canvas aria-label="' + name +
    '"></canvas><figcaption><button data-poner="' + i + '"><b>' + 'ABC'[i] +
    '</b> ' + name + '</button></figcaption></figure>').join('');
  box.innerHTML = '<header><span>Velada</span><nav>' + nav + '</nav>' +
    '<button data-volver>Ver en mesa</button></header>' +
    '<div class="ov-muestras">' + pruebas + '</div>' +
    '<p role="status" hidden></p><footer><button data-reset>Vista inicial</button>' +
    (receta.relieve?'<button data-cara>Reverso</button>':'<span>Arrastra para girar · Rueda o pellizca para acercar</span>') +
    '<button data-modo></button></footer>';
  document.body.append(box);
  const planos = [...box.querySelectorAll('canvas')];
  const botones = [...box.querySelectorAll('[data-poner]')];
  const modo = box.querySelector('[data-modo]');
  const cara = box.querySelector('[data-cara]');
  const aviso = box.querySelector('p');
  let yaw = 0, pitch = 0, escala = 1, solo = false;
  let request = 0, espera, disponible = false, inicios = 0;
  let contacto;
  const dedos = new Map();
  const base = receta.relieve ? { pitch:1.04, yaw:.035, limite:.59, centro:.072, apoyo:.404 } : {
    arbol: { pitch:.36, yaw:-.38, limite:.702, centro:.447, apoyo:.157 },
    pocion: { pitch:1.27, yaw:.05, limite:.63, centro:.308, apoyo:.30 },
    vendaje: { pitch:.87, yaw:-.09, limite:.681, centro:.245, apoyo:.30 },
    pergamino: { pitch:1.08, yaw:.02, limite:.676, centro:.114, apoyo:.33 },
  }[tipo];
  function iniciar() {
    ({ yaw, pitch } = base);
    escala = 1;
    pintar();
  }
  function orientar(x,y) {
    yaw += x;
    pitch = clamp(pitch + y, cara ? -1.57 : .055, 1.57);
    pintar();
  }
  function zoom(x) {
    escala = clamp(x, .73, 2.7);
    pintar();
  }
  function pintar() {
    if (!box.open || request) return;
    request = requestAnimationFrame(dibujar);
  }
  const estrecha = () => box.clientWidth < 610 && box.clientHeight > box.clientWidth;
  function dibujar() {
    request = 0;
    if (!box.open) return;
    if(cara)cara.textContent=pitch<0?'Anverso':'Reverso';
    const taller = orfebreria.expositor();
    const esUno = solo || estrecha();
    const uno = esUno ? 1 : planos.length;
    const zona = box.querySelector('.ov-muestras');
    const lado = Math.floor(Math.max(80, Math.min(
      (zona.clientWidth - (uno - 1) * 12) / uno, zona.clientHeight - 54
    )));
    box.style.setProperty('--diametro',lado+'px');
    box.toggleAttribute('data-una',esUno);
    // Al girar el móvil se conserva la cámara. En vertical sólo cabe una
    // pieza y el primer toque siempre debe mostrar la otra.
    modo.textContent = estrecha() ? 'Siguiente pieza' : solo ? 'Ver juntas' :
      lado >= zona.clientHeight - 55 ? 'Ver una' : 'Ampliar una';
    disponible = true;
    for (let i=0;i<planos.length;i++) {
      const c=planos[i];
      c.parentElement.hidden = esUno && i !== eleccion;
      if (c.parentElement.hidden) continue;
      const ratio = Math.min(2,devicePixelRatio,1440/lado);
      const n = Math.round(lado * ratio);
      if (c.width !== n) c.width = c.height = n;
      const g = c.getContext('2d');
      g.setTransform(n/lado,0,0,n/lado,0,0);
      g.clearRect(0,0,lado,lado);
      const figuras = partes(i);
      if (!figuras.length || !taller) {
        disponible = false;
        continue;
      }
      const centro = base.centro;
      const mitad = base.limite / escala;
      const cx = lado*.5, cy = lado*.494;
      const u = cx / mitad;
      // Sombra de contacto en el terciopelo, a la altura del pie de cada talla.
      const y = cy + u * centro * Math.cos(pitch);
      const radio = u*base.apoyo;
      g.save();
      g.translate(cx+radio*.13,y+radio*.09);
      g.scale(radio*1.63,radio*(.36+Math.abs(Math.sin(pitch))));
      const sombra=g.createRadialGradient(0,0,0,0,0,1);
      sombra.addColorStop(0,'rgba(6,5,3,.92)');
      sombra.addColorStop(.43,'rgba(3,2,1,.69)');
      sombra.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=sombra;
      g.fillRect(-1,-1,2,2);
      g.restore();
      if (figuras[0].dibujar)
        figuras[0].dibujar(g,{lado,pitch,yaw,cx,cy,mitad});
      else taller.muestra(g,figuras,{lado,pitch,yaw,cx,cy,mitad,centro});
    }
    clearTimeout(espera);
    aviso.hidden = disponible;
    if (!disponible) {
      const retry = !!taller && performance.now()-inicios < 6500;
      aviso.textContent=retry ? 'Preparando las tallas…' : 'Esta vista necesita las dos piezas. Puedes volver a la mesa.';
      if (retry) espera = setTimeout(pintar,150);
    }
  }
  function seleccionar(i) {
    eleccion = i;
    botones.forEach((op,n) => op.setAttribute('aria-pressed',String(i===n)));
    pintar();
  }
  function siguiente() { elegir((eleccion + 1) % planos.length); }
  function abrir() {
    if (box.open) return;
    inicios = performance.now();
    box.showModal();
    box.focus({preventScroll:true});
    seleccionar(eleccion);
    iniciar();
  }
  function cerrar() {
    box.close();
    clearTimeout(espera);
    dedos.clear();
    visualDirty = true;
  }
  function posicion() {
    const [a,b] = [...dedos.values()];
    return !b ? a : {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  for(const canvas of planos) {
    canvas.onpointerdown = e => {
      if(e.button!==0) return;
      canvas.setPointerCapture(e.pointerId);
      dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});
      contacto = posicion();
    };
    canvas.onpointermove = e => {
      if (!dedos.has(e.pointerId)) return;
      dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});
      const p=posicion();
      if(p.d && contacto.d) zoom(escala*p.d/contacto.d);
      else orientar((contacto.x-p.x)*5/canvas.clientWidth,(p.y-contacto.y)*2/canvas.clientWidth);
      contacto = p;
    };
    canvas.onpointercancel = canvas.onlostpointercapture = canvas.onpointerup = e => {
      dedos.delete(e.pointerId);
      contacto = posicion();
    };
    canvas.onwheel=e=>{
      e.preventDefault();
      zoom(escala*Math.exp(-.0014*e.deltaY));
    };
    canvas.ondblclick=iniciar;
  }
  modo.onclick=()=> {
    if (estrecha()) return siguiente();
    solo = !solo;
    pintar();
  };
  box.querySelector('[data-reset]').onclick=iniciar;
  if(cara)cara.onclick=()=>{ pitch=pitch<0?base.pitch:-base.pitch; pintar(); };
  box.querySelector('[data-volver]').onclick=cerrar;
  botones.forEach((op,i)=>op.onclick=()=>elegir(i));
  for (const ev of ['pointerdown','pointermove','pointerup','wheel','click','dblclick'])
    box.addEventListener(ev,e=>e.stopPropagation());
  box.oncancel=e=>{e.preventDefault();cerrar();};
  window.addEventListener('keydown',e=>{
    if (!box.open || e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    const gestos={ArrowLeft:()=>orientar(.16,0),ArrowRight:()=>orientar(-.16,0),
      ArrowUp:()=>orientar(0,.12),ArrowDown:()=>orientar(0,-.12),
      KeyB:siguiente,Digit1:()=>elegir(0),Digit2:()=>elegir(1),Home:iniciar,
      Escape:cerrar,Equal:()=>zoom(escala*1.13),Minus:()=>zoom(escala/1.13)};
    if (gestos[e.code]) {e.preventDefault();gestos[e.code]();}
  },true);
  new ResizeObserver(pintar).observe(box);
  return {abrir,seleccionar,get visible(){return box.open;},
    lectura:()=>box.open?{yaw,pitch,escala,disponible}:null};
}
