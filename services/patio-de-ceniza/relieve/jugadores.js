// Visor del máster. Consulta el mapa de un puesto sin sustituir el estado que
// arbitra la sala, mover su cámara ni transferir el control de una sola pieza.
const miradaDeMesa = (() => {
  const page = document.createElement('dialog');
  let seat = '',
    projected = null,
    floor = null,
    request = null,
    waiting = false,
    source = null;
  const eye = `<svg viewBox="0 0 36 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"><path d="M1.5 14Q18 -3 34.5 14Q18 31 1.5 14Z"/><circle cx="18" cy="14" r="7.2"/><path d="M4 10Q18 -4 32 10M5 19Q18 31 31 19" stroke-width=".93"/><path fill="currentColor" stroke="none" d="M18 7.7l1.5 4.7 4 1.6-4 1.4-1.5 4.9-1.6-4.9-4-1.4 4-1.6zM18 .2l2.2 2-2.2 2-2.2-2zm0 23.6 2.2 2-2.2 2-2.2-2z"/></svg>`;
  const button = document.createElement('button');
  button.id = 'consultar-vision';
  button.type = 'button';
  button.innerHTML = eye + '<span>Visión</span>';
  button.title = 'Ver el tablero desde cada puesto (G)';
  button.setAttribute('aria-keyshortcuts', 'G');
  button.setAttribute('aria-label', 'Visión de los jugadores');
  button.setAttribute('aria-haspopup', 'dialog');
  button.dataset.masterUi = '';
  page.id = 'mirada-puesto';
  page.setAttribute('aria-label', 'Visión de los jugadores');
  page.dataset.masterUi = '';
  page.innerHTML = `
    <div id="campo-visor" aria-hidden="true"></div>
    <div id="optica-puesto">
      <div class="ocular" aria-hidden="true">${eye}</div>
      <div id="puestos-visor" role="group" aria-label="Cambiar de puesto"></div>
      <button id="mirada-volver" type="button" title="Volver al puesto del máster (Esc)" aria-label="Volver al máster">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 4 2 11l7 7M3.5 11h11a6 6 0 0 1 0 12" /></svg>
      <span>Volver</span></button>
    </div>
    <div id="pie-visor"><span id="vision-alcance" role="status"></span>
      <button type="button" id="vision-jugar" hidden disabled>
        <span>Jugar como <b></b></span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="M10 5H5L3 7v12l2 2h12l2-2v-5M10 14 21 3m-7 0h7v7"/></svg>
      </button>
      <button type="button" id="vision-menos" aria-label="Alejar">−</button>
      <button type="button" id="vision-centrar" title="Encuadrar todo el tablero" aria-label="Encuadrar">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/><path d="m12 7 4 5-4 5-4-5z"/></svg></button>
      <button type="button" id="vision-mas" aria-label="Acercar">+</button>
    </div>`;
  if (direccion.esMaster) {
    $('orbitar').before(button);
    document.body.append(page);
    const book = document.createElement('button');
    book.type = 'button';
    book.id = 'md-consultar-vision';
    book.innerHTML = eye + 'Ver como jugador';
    book.addEventListener('click', () => abrir(true));
    $('md-vision')?.closest('fieldset')?.append(book);
  }
  const slots = page.querySelector('#puestos-visor');
  const foot = page.querySelector('#vision-alcance');
  const play = page.querySelector('#vision-jugar');
  play.addEventListener('click', () => {
    if (!waiting && page.open && (projected?.seat || 'bran') === seat)
      direccion.abrirPuesto(seat);
  });
  const field = page.querySelector('#campo-visor');
  const ids = () =>
    direccion
      .puestos()
      .filter((id) => direccion.estado?.actors.some((a) => a.id === id));
  const refresh = () => {
    const active = ids();
    play.hidden = !direccion.estado?.practiceSeats;
    for (const node of [...slots.children])
      if (!active.includes(node.dataset.puesto)) node.remove();
    for (const id of active) {
      const actor = direccion.estado.actors.find((a) => a.id === id);
      let label = [...slots.children].find((n) => n.dataset.puesto === id);
      if (!label) {
        label = document.createElement('button');
        label.type = 'button';
        label.dataset.puesto = id;
        label.addEventListener('click', () => elegir(id));
        slots.append(label);
      }
      label.textContent = actor.name;
      label.title = 'Ver desde ' + actor.name;
      label.setAttribute('aria-pressed', String(seat === id));
      if (seat === id) {
        if (!play.hidden) {
          play.querySelector('b').textContent = actor.name;
          play.title =
            'Abrir el puesto de ' +
            actor.name +
            ' en otra pestaña de esta mesa de prácticas';
          play.setAttribute('aria-label', play.title);
        }
        if (page.open)
          label.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  };
  function cubrir(message) {
    waiting = true;
    play.disabled = true;
    page.setAttribute('data-cubierto', '');
    foot.textContent = message;
  }
  async function elegir(id, update = false) {
    if (!page.open || !id) return;
    request?.abort();
    seat = id;
    refresh();
    if (!update || !projected) cubrir('Consultando el puesto…');
    const req = (request = new AbortController());
    try {
      const data = await direccion.mirar(id, req.signal);
      if (req.signal.aborted || request !== req || !page.open) return;
      const scene = data.table?.scene,
        base = direccion.estado?.scene;
      if (!scene?.published || !base?.published) {
        cubrir('Escenario sin publicar');
        return;
      }
      if (
        scene.cols !== base.cols ||
        scene.rows !== base.rows ||
        scene.instance !== base.instance
      ) {
        cubrir('Cambiando de mapa…');
        return;
      }
      projected = data.table;
      // Tanto las monedas como las cartas vienen de la misma lectura que
      // la niebla. Nunca se reutiliza el contenido del puesto del máster.
      floor = {
        items: utilesCanvas.positions(projected.utiles?.items || []),
        coins: (projected.loot?.coins || [])
          .map(({ id, pose }) => ({ ...pose, id }))
          .filter(
            (p) =>
              p.x >= -0.5 &&
              p.x < scene.cols - 0.5 &&
              p.y >= -0.5 &&
              p.y < scene.rows - 0.5
          ),
      };
      cartografiaDirigida.actualizar(projected, false, data.imagen);
      waiting = false;
      play.disabled = false;
      foot.textContent = scene.vision
        ? 'Alcance · ' +
          scene.radius +
          (scene.radius === 1 ? ' casilla' : ' casillas')
        : 'Sin límite de alcance';
      visualDirty = true;
    } catch (err) {
      if (!req.signal.aborted && page.open) cubrir('Puesto sin conexión');
    }
  }
  // Basta una lectura por cambio de la sala. El visor no inicia un segundo
  // bucle de sondeo, no escribe órdenes ni guarda enlaces de los jugadores.
  function recibir(table, master, read) {
    if (!page.open) {
      cartografiaDirigida.actualizar(table, master, read);
      return;
    }
    if (!ids().includes(seat)) {
      cerrar();
      return;
    }
    if (!table.scene.published || table.scene.instance !== source) {
      source = table.scene.instance;
      reset();
      cubrir('Actualizando la mesa…');
    }
    elegir(seat, true);
  }
  function abrir(fromBook = false) {
    if (
      !direccion.esMaster ||
      !camaraLibre.volumen ||
      !direccion.estado ||
      page.open ||
      muestrario.pendiente ||
      document.querySelector('dialog[open]') ||
      camaraLibre.manoOcupada ||
      peanasDirigidas.ocupada ||
      heldDie ||
      benchGrip ||
      drawerGrip ||
      reglaDeCanto.preview
    )
      return;
    const available = ids();
    if (!available.length) return;
    if (masterKit.isOpen()) masterKit.close();
    if (!$('regla-pliego').hidden) $('regla-cerrar').click();
    if (document.body.hasAttribute('data-muestrario')) $('marks-open').click();
    if (direccion.herramienta()) direccion.arm(null);
    if (fromBook && !camaraLibre.activa) button.focus({ preventScroll: true });
    source = direccion.estado.scene.instance;
    reset();
    cubrir('Consultando el puesto…');
    page.showModal();
    document.body.dataset.mirada = '';
    const current = available.find((id) => id === direccion.seleccion);
    elegir(current || available[0]);
    slots.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
  }
  function cerrar() {
    if (!page.open) return;
    request?.abort();
    request = projected = floor = source = null;
    pointers.clear();
    seat = '';
    waiting = false;
    page.close();
    delete document.body.dataset.mirada;
    if (direccion.estado)
      cartografiaDirigida.actualizar(
        direccion.estado,
        true,
        direccion.leerMapa
      );
    visualDirty = true;
  }
  function peanas() {
    const visible = [];
    // Los cuerpos del máster pueden estar en pleno gesto remoto. Sólo se
    // consultan posiciones ya conocidas por el puesto seleccionado.
    for (const a of projected.actors) {
      if (a.defeated) continue;
      const body = {
        ...resting(),
        ...peanasDirigidas.station(a, projected.actors),
        tamano: cunosDeMesa.size(a.size),
        grande: a.size >= 1,
      };
      visible.push({
        body,
        pawnFace: faceSpace(body),
        role: a.kind === 'hero' ? 'hero' : 'foe',
        key: a.id,
        size: body.tamano,
        portrait: peanasDirigidas.imageFor(a),
        alpha: 1,
        turn: projected.active === a.id,
      });
    }
    return visible;
  }
  let x = 0,
    y = 0,
    zoom = 1,
    k = 1,
    q = 1,
    portrait;
  const pointers = new Map();
  function reset() {
    x = view.cols / 2;
    y = view.rows / 2;
    zoom = 1;
    portrait = view.portrait;
    visualDirty = true;
  }
  function camara(w, h, dpr) {
    if (view.portrait !== portrait) reset();
    q = view.portrait ? Math.max(0.92, view.q) : view.q;
    const lift = Math.sqrt(1 - q * q);
    const pad = h < 470 ? 94 : 128;
    k =
      zoom *
      Math.min(
        (w - 18) / (view.cols + 0.65),
        (h - pad) / (view.rows * q + 0.66)
      );
    k = Math.max(k, 2);
    const halfW = w / (k * 2),
      halfH = h / (k * 2);
    x = clamp(
      x,
      Math.min(view.cols / 2, halfW - 0.25),
      Math.max(view.cols / 2, view.cols - halfW + 0.25)
    );
    const sy = Math.max(0.15, (h - pad) / (k * q * 2) - 0.32);
    y = clamp(
      y,
      Math.min(view.rows / 2, sy),
      Math.max(view.rows / 2, view.rows - sy)
    );
    return {
      width: Math.round(w * dpr),
      height: Math.round(h * dpr),
      cx: w / 2,
      cy: h / 2 + 6,
      x,
      y,
      z: 0,
      k,
      q,
      lift,
      rx: 1,
      ry: 0,
      halfW,
      halfH,
      eye: vec(0, lift, q),
      light: { x, y, span: Math.max(2.3, Math.max(halfW, halfH / q) + 1.2) },
    };
  }
  function scale(amount, px = view.w / 2, py = view.height / 2 + 6) {
    const next = clamp(zoom * amount, 1, 7);
    x += ((px - view.w / 2) * (1 - zoom / next)) / k;
    y += ((py - view.height / 2 - 6) * (1 - zoom / next)) / (k * q);
    zoom = next;
    visualDirty = true;
  }
  function pair() {
    const [a, b] = pointers.values();
    return b
      ? {
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
          d: Math.hypot(a.x - b.x, a.y - b.y),
        }
      : a;
  }
  field.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || pointers.size >= 2) return;
    field.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  field.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const p = pair();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const n = pair();
    x -= (n.x - p.x) / k;
    y -= (n.y - p.y) / (k * q);
    if (p.d > 1 && n.d > 1) scale(n.d / p.d, n.x, n.y);
    visualDirty = true;
  });
  field.addEventListener('lostpointercapture', (e) =>
    pointers.delete(e.pointerId)
  );
  field.addEventListener('dblclick', reset);
  page.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      scale(
        Math.exp(-clamp(e.deltaY, -150, 150) * 0.002),
        e.clientX,
        e.clientY
      );
    },
    { passive: false }
  );
  button.addEventListener('click', () => abrir());
  page.addEventListener('cancel', (e) => {
    e.preventDefault();
    cerrar();
  });
  page.querySelector('#mirada-volver').addEventListener('click', cerrar);
  page.querySelector('#vision-centrar').addEventListener('click', reset);
  page
    .querySelector('#vision-mas')
    .addEventListener('click', () => scale(1.38));
  page
    .querySelector('#vision-menos')
    .addEventListener('click', () => scale(1 / 1.38));
  window.addEventListener(
    'keydown',
    (e) => {
      if (!direccion.esMaster || e.altKey || e.ctrlKey || e.metaKey) return;
      const key = e.key.toLowerCase();
      if (!page.open) {
        if (
          key !== 'g' ||
          e.repeat ||
          e.target.closest?.('input,textarea,select,[contenteditable=true]') ||
          document.querySelector('dialog[open]') ||
          !camaraLibre.volumen
        )
          return;
        e.preventDefault();
        e.stopImmediatePropagation();
        abrir();
        return;
      }
      e.stopImmediatePropagation();
      if (['escape', 'g'].includes(key)) {
        if (!e.repeat) cerrar();
      } else if (key === '0') reset();
      else if (key === '+' || key === '=') scale(1.25);
      else if (key === '-') scale(0.8);
      else if (['arrowright', 'arrowleft'].includes(key)) {
        const a = ids(),
          id =
            a[
              (a.indexOf(seat) + (key === 'arrowleft' ? -1 : 1) + a.length) %
                a.length
            ];
        elegir(id);
        slots
          .querySelector('[aria-pressed=true]')
          ?.focus({ preventScroll: true });
      } else return;
      e.preventDefault();
    },
    true
  );
  return {
    recibir,
    cerrar,
    camara,
    peanas,
    get vista() {
      return page.open ? projected : null;
    },
    get suelo() {
      return page.open && !waiting ? floor : null;
    },
    mostrar() {
      if (!waiting && page.open) page.removeAttribute('data-cubierto');
    },
    resumen() {
      return page.open
        ? {
            puesto: seat,
            esperando: waiting,
            zoom,
            visibles: waiting ? [] : projected?.actors.map((a) => a.id),
            ocultas: waiting ? null : projected?.scene.fog.length,
            suelo:
              waiting || !floor
                ? null
                : { piezas: floor.items.length, monedas: floor.coins.length },
          }
        : null;
    },
  };
})();
