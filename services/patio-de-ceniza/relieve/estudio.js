// Taller óptico de Velada. Cada variante se monta sobre la entidad existente.
// Cambiar de pieza no escribe en la partida, el puesto ni las preferencias.
const estudioVelada = (() => {
  if (!enEstudioVelada) return null;
  const tipo = piezaDeEstudio;
  const params = new URLSearchParams(location.search);
  const receta = {
    ...esculturasVelada.cinto,
    arbol: { titulo: 'Fresno', ...esculturasVelada.fresno, nombres: ['Anterior', 'Ramaje'] },
    pocion: { titulo: 'Poción', ...esculturasVelada.redoma, nombres: ['Anterior', 'Cristal'] },
  }[tipo];
  let eleccion = params.get('pieza') === 'A' ? 0 : 1;
  let modelos, tintas, fallo = false;
  const caja = document.createElement('section');
  caja.id = 'optica-velada';
  caja.dataset.tipo = tipo;
  caja.setAttribute('aria-label', 'Estudio de ' + receta.titulo);
  caja.hidden = true;
  caja.innerHTML = '<div class="ov-regla"><button type="button" class="ov-foco" title="Centrar la pieza" aria-label="Centrar ' + receta.titulo + '">Centrar</button>' +
    receta.nombres.map((name,i) => '<button data-ensayo="' + i + '" type="button" disabled aria-label="' +
      'AB'[i] + ' ' + name + '"><b>' + 'AB'[i] + '</b> <span>' + name + '</span></button>').join('') +
    '<span role="status">Tallando…</span><button type="button" class="ov-lupa" hidden>Comparar</button></div>';
  document.body.append(caja);
  const opciones = [...caja.querySelectorAll('[data-ensayo]')];
  const aviso = caja.querySelector('[role=status]');
  function elegir(i) {
    if (!modelos || i < 0 || i >= opciones.length) return;
    eleccion = i;
    opciones.forEach((op, n) => {
      op.disabled = false;
      op.setAttribute('aria-pressed', String(n === eleccion));
    });
    visualDirty = true;
    lupa?.seleccionar(i);
  }
  opciones.forEach((op,i) => op.onclick = () => elegir(i));
  for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'wheel', 'click', 'dblclick'])
    caja.addEventListener(ev, e => e.stopPropagation());
  window.addEventListener('keydown', e => {
    if (caja.hidden || lupa?.visible || e.repeat || e.ctrlKey || e.metaKey || e.altKey ||
        e.target.closest?.('input,textarea,select,[contenteditable]') || e.code !== 'KeyB') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    elegir((eleccion + 1) % opciones.length);
  }, true);
  const arbol = () => direccion.estado?.scene?.props?.find(a => a.arbol === 'fa-04-arbol-verde-b3');
  const foco = caja.querySelector('.ov-foco');
  function ubicacion(mesa) {
    if (!receta.relieve) return;
    const equipado = mesa.roguelite?.talents?.some(t => t.name === receta.titulo);
    if (foco.disabled === !equipado) return;
    foco.disabled = !equipado;
    foco.textContent = equipado ? 'Centrar' : 'En reserva';
    foco.title = equipado ? 'Centrar ' + receta.titulo : receta.titulo + ' no está equipado en la ficha';
    foco.setAttribute('aria-label', foco.title);
  }
  function enfocar() {
    if (camaraLibre.activa || !camaraMapa || !view.tile) return;
    if (tipo === 'arbol') {
      const a = arbol();
      if (!a) return;
      const mitad = project(a.x + a.dx, a.y + a.dy, a.width * .42);
      const z = Math.min(view.w, view.height) * .63 / (a.width * view.tile);
      camaraMapa.enfocar(z, ground(mitad.x, mitad.y));
    } else {
      const el = receta.relieve ?
        weaponMat.querySelector('[data-gesto-bran^="talento"][aria-label^="'+receta.titulo+'"]:not([hidden])') :
        weaponMat.querySelector('[data-gesto-bran^="'+(receta.id||'potion')+'"]:not([hidden])');
      if (!el) return;
      const rect = frameRect(el);
      const z = Math.min(view.w, view.height) * .32 / Math.max(1,rect.w);
      camaraMapa.enfocar(z, ground(rect.x + rect.w*.5, rect.y + rect.h*.35));
    }
    visualDirty = true;
  }
  foco.onclick = enfocar;
  function esperar() {
    if (document.body.dataset.sala !== 'juego' || !direccion.estado) return;
    clearInterval(primerPlano);
    ubicacion(direccion.estado);
    caja.hidden = false;
    const texto = window.render_game_to_text;
    if (texto) window.render_game_to_text = () => {
      const state = JSON.parse(texto());
      state.estudio = estudioVelada.lectura;
      return JSON.stringify(state);
    };
    abrirSiProcede();
    if (!params.has('natural') && tipo === 'arbol')
      requestAnimationFrame(() => requestAnimationFrame(enfocar));
  }
  const primerPlano = setInterval(esperar, 120);
  esculturasVelada.cargar(receta).then(({modelos:grupos,tintas:images}) => {
    tintas = images;
    modelos = grupos;
    aviso.hidden = true;
    elegir(eleccion);
    abrirSiProcede();
  }).catch(e => {
    fallo = true;
    aviso.textContent = 'Se conserva la versión A';
    console.warn('Estudio de Velada', e);
  });

  let lupa, frasco;
  function partes(i) {
    if (tipo === 'arbol') {
      if (i) return [0,1].map(n => ({ key:'estudio/fresno/' + n, model:modelos[n], image:tintas[n] }));
      const a = arbol();
      if (!a) return [];
      const items = [];
      const agregar = (key, model, origen, giro, image) =>
        items.push({key, model, image: image || deskWalnut});
      arboleda.plant(agregar, {skin:(_,f)=>f()}, a, null, {}, false, true);
      return items.length < 2 ? [] : items;
    }
    frasco ??= crearForjaBran();
    if (!i) return frasco.muestras(receta.id);
    if (tipo === 'pocion')
      return esculturasVelada.muestrasPocion({modelos,tintas});
    return esculturasVelada.muestrasCinto(receta,{modelos,tintas});
  }
  function abrirSiProcede() {
    if (!modelos || caja.hidden || lupa) return;
    const op = caja.querySelector('.ov-lupa');
    lupa = crearContraste({ tipo, receta, partes, elegir, eleccion });
    op.hidden = false;
    op.onclick = () => lupa.abrir();
    if (params.has('lupa')) lupa.abrir();
  }
  return {
    ubicacion,
    get fresnoAnterior() { return tipo === 'arbol' && !eleccion; },
    get pocionAnterior() { return tipo === 'pocion' && !eleccion; },
    anterior: id => receta.id === id && !eleccion,
    get lectura() {
      return {tipo, variante:'ABC'[eleccion], listo:!!modelos, fallo, lupa:lupa?.lectura() || null};
  }};
})();
