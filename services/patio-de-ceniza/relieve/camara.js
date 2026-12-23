// Dos usos de la cámara. El puesto mantiene la orientación de lectura; la
// órbita conserva su encuadre y trabaja en torno a un punto de la mesa.
const camaraLibre = (() => {
  const button = document.createElement('button'),
    film = document.createElement('canvas'),
    bar = document.createElement('div');
  button.type = 'button';
  button.id = 'orbitar';
  button.title = 'Girar alrededor de la mesa (O)';
  button.setAttribute('aria-label', button.title);
  button.setAttribute('aria-keyshortcuts', 'O');
  button.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.6 9C-2 12.4 4.2 17 12 17s14-4.6 7.4-8M1.5 9.5l3.6-.9-.4 3.4M8 16.7l-4 3.1m12-3.1 4 3.1"/><path d="M7.3 10V5l4.7-2 4.7 2v5L12 12.4zM7.3 5 12 7l4.7-2M12 7v5.3"/></svg><span>Orbitar</span>';
  orfebreria.channel.before(button);
  film.id = 'mesa-en-volumen';
  film.tabIndex = -1;
  film.setAttribute('aria-hidden', 'true');
  film.setAttribute(
    'aria-label',
    'Mesa en tres dimensiones. Arrastra para girar, rueda para acercar, flechas para orientar y Escape para volver. El máster abre su libro con L.'
  );
  bar.id = 'camara-de-mesa';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Cámara de mesa');
  bar.innerHTML = `
    <button type="button" data-do="volver" title="Volver a mi puesto (Esc)" aria-label="Volver a mi puesto">
      <svg viewBox="0 0 24 24"><path d="M10 5 3 12l7 7M4 12h17"/></svg><span>Mi puesto</span></button>
    <div class="objetivos">
      <button type="button" data-do="grupo" title="Ver la mesa completa (0)">Mesa</button>
      <button type="button" data-do="tablero" title="Centrar el tablero">Tablero</button>
      <button type="button" data-do="ficha" title="Ver la ficha y el equipo">Ficha</button>
      <button type="button" data-do="estuche" title="Ver el estuche">Estuche</button>
    </div>
    <div class="rumbo">
      <button type="button" data-do="menos" aria-label="Girar a la izquierda" title="Girar a la izquierda"><svg viewBox="0 0 24 24"><path d="M4 4v7h7M4 11a8 8 0 1 1 1.6 6"/></svg></button>
      <button type="button" data-do="norte" title="Orientar al norte" aria-label="Orientar al norte"><svg viewBox="0 0 24 24"><path d="M12 1 6 21l6-3 6 3z"/><path d="M12 1v17l6 3z" fill="currentColor"/></svg><span>0°</span></button>
      <button type="button" data-do="mas" aria-label="Girar a la derecha" title="Girar a la derecha"><svg viewBox="0 0 24 24"><path d="M20 4v7h-7M20 11a8 8 0 1 0-1.6 6"/></svg></button>
    </div>`;
  film.hidden = bar.hidden = true;
  $('scene').append(film, bar);
  const control = (id) => bar.querySelector('[data-do="' + id + '"]');
  let renderer = null,
    active = false,
    group = null,
    camera = null,
    queued = false,
    drag = null;
  const legacy =
    new URLSearchParams(location.search).get('vista') === 'clasica';
  let disabled = !contextoDeRelieve(film, true),
    enabled = false;
  let yaw = 0,
    tilt = 42,
    focus = 'grupo',
    zoom = 1,
    center = null,
    scale = 0,
    tween = null;
  const fingers = new Map();
  const hand3d = crearManoOrbital({
    film,
    onPlane,
    projected: (p) => projected(p),
    viewpoint: () => camera,
    objects: () => renderer?.hits || [],
    openMap: () => {
      reglaTablero.abrir();
    },
    clearCamera: (id, p) => {
      film.setPointerCapture(id);
      fingers.set(id, p);
      drag = { pan: false };
    },
  });
  const degrees = Math.PI / 180;
  const wrap = (d) => ((d % 360) + 360) % 360;
  const lens = (k) =>
    Math.min(0.11, (0.41 * k) / Math.max(view.height, 0.72 * view.w));
  const projected = (p, c = camera) => {
    const x = p.x - c.x,
      y = p.y - c.y,
      z = p.z - c.z;
    const side = x * c.rx + y * c.ry,
      down = y * c.rx - x * c.ry;
    const k = c.k / (1 - (down * c.lift + z * c.q) * (c.invD || 0));
    return { x: c.cx + side * k, y: c.cy + (down * c.q - z * c.lift) * k, k };
  };
  function onPlane(x, y, z, c = camera) {
    // Intersección del rayo de la cámara con el plano de trabajo a la altura z.
    const u = (x - c.cx) / c.k,
      v = (y - c.cy) / c.k,
      invD = c.invD || 0;
    const t = (z - c.z + c.lift * v) / (c.q + c.lift * v * invD),
      w = 1 - t * invD;
    const f = c.q * v * w + c.lift * t;
    return vec(c.x + c.rx * u * w - c.ry * f, c.y + c.ry * u * w + c.rx * f, z);
  }
  function selected() {
    const a = focus === 'grupo' ? group.tapa : group[focus] || group.grupo;
    if (focus !== 'ficha' || drawerProgress < 0.01) return a;
    const d = volumen.rect(frameRect(drawer), a.z - 0.04);
    const x = Math.min(a.x, d.x),
      y = Math.min(a.y, d.y);
    return {
      ...a,
      x,
      y,
      w: Math.max(a.x + a.w, d.x + d.w) - x,
      h: Math.max(a.y + a.h, d.y + d.h) - y,
    };
  }
  // La casilla de la esquina ya no es el extremo de la pieza. Enmarcar
  // también los cantos y las alas curvas que sostienen los instrumentos.
  function incluirBastidor(corners,rx,ry) {
    if (!canteria?.huecos) return;
    const {cols, rows} = view;
    const {rim} = tallerNogal;
    const incluir = (x,y) => corners.push({u:x*rx+y*ry,v:y*rx-x*ry});
    for(const i of [-1,1]) for(const j of [-1,1])
      incluir(i*(.5*cols+rim),j*(.5*rows+rim));
    const {norte,sur}=relojeriaDeMesa.reparto();
    for(const {centro,escala,largo} of [...norte,...sur]) {
      const lado=centro.y<0?-1:1;
      const y=centro.y-.5*rows+lado*(.14*rim+.25*escala);
      for(const i of [-1,1]) incluir(centro.x-.5*cols+i*(.5*largo+.1*escala),y);
    }
  }
  function easeFromHere(ms = 340) {
    if (!camera || reduced.matches || renderer?.software) return;
    tween = { from: camera, at: performance.now(), ms };
  }
  function moveTo(name, reset = true, ms = 340) {
    if (!group) return;
    if (ms) easeFromHere(ms);
    else tween = null;
    focus = group[name] ? name : 'grupo';
    const a = selected();
    const full = focus === 'grupo';
    center = vec(a.x + a.w / 2, a.y + a.h / 2, full ? -0.14 : a.z);
    const rx = Math.cos(yaw * degrees),
      ry = -Math.sin(yaw * degrees);
    const q = Math.sin(tilt * degrees),
      lift = Math.cos(tilt * degrees);
    const extents = {
      x: (view.w - 34) / 2,
      y: (view.height - (view.w < 680 ? 152 : 105)) / 2,
    };
    const corners = [];
    const trim = full ? 0.58 * clamp(Math.min(a.w, a.h) / 11, 0.67, 1.42) : 0;
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        for (const cut of full ? [0, trim] : [0]) {
          const x = i * ((a.w + (full ? 0.13 : 0.47)) / 2 - cut),
            y = j * ((a.h + (full ? 0.13 : 0.52)) / 2 - trim + cut);
          corners.push({ u: x * rx + y * ry, v: y * rx - x * ry });
        }
    if(focus==='tablero')incluirBastidor(corners,rx,ry);
    // Resolver las esquinas de la cara próxima, que crece con la perspectiva.
    scale = Infinity;
    for (const { u, v } of corners)
      for (const z of full ? [-0.55, 0.14] : [-0.22, 0.31]) {
        const k = Math.min(
          extents.x / Math.abs(u),
          extents.y / Math.abs(v * q - z * lift)
        );
        const d = Math.max(0, v * lift + z * q);
        scale = Math.min(
          scale,
          Math.max(k / (1 + lens(1) * d * k), k * (1 - 0.11 * d))
        );
      }
    scale = Math.max(2, scale);
    if (full) {
      // Repartir el margen que deja el larguero lejano entre ambos cantos.
      const depths = corners.flatMap(({ v }) =>
        [-0.55, 0.14].map(
          (z) => (v * q - z * lift) / (1 - lens(scale) * (v * lift + z * q))
        )
      );
      const offset = (Math.max(...depths) + Math.min(...depths)) / (2 * q);
      center.x -= ry * offset;
      center.y += rx * offset;
      scale *= Math.min(
        1.09,
        (2 * extents.y) / ((Math.max(...depths) - Math.min(...depths)) * scale)
      );
    }
    if (reset) zoom = 1;
    updateButtons();
    queue();
  }
  function updateButtons() {
    control('ficha').hidden = !group?.ficha;
    for (const b of bar.querySelectorAll('.objetivos button'))
      b.setAttribute('aria-pressed', String(b.dataset.do === focus));
  }
  // Reservar el espacio de la hoja sin cambiar ni el objetivo, ni el zoom,
  // ni la posición guardados. La proyección se resuelve en las cuatro
  // esquinas porque el canto cercano crece con la perspectiva.
  function fitAtlas(area, az, el) {
    const rx = Math.cos(az),
      ry = -Math.sin(az),
      q = Math.sin(el),
      lift = Math.cos(el);
    const bx = view.cols / 2,
      by = view.rows / 2,
      rim = tallerNogal.rim + 0.105;
    const corners = [];
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const x = i * (bx + rim),
          y = j * (by + rim);
        corners.push({ u: x * rx + y * ry, v: y * rx - x * ry });
      }
    incluirBastidor(corners,rx,ry);
    let k = Math.min(
      ...corners.map((p) =>
        Math.min(
          area.w / (2 * Math.abs(p.u) + 0.12),
          area.h / (2 * Math.abs(p.v * q) + 0.36)
        )
      )
    );
    const x = area.x + area.w * 0.5 - view.w * 0.5,
      y = area.y + area.h * 0.5 - view.height * 0.5;
    let dx = x,
      dy = y,
      origin,
      invD;
    for (let i = 0; i < 5; i++) {
      invD = Math.min(0.07, lens(k) * 0.76);
      const v = dy / (k * q + dy * lift * invD),
        u = (dx * (1 - v * lift * invD)) / k;
      origin = vec(bx - rx * u + ry * v, by - ry * u - rx * v, 0);
      const camera = { ...origin, rx, ry, q, lift, k, invD, cx: 0, cy: 0 };
      const samples = [];
      for (const p of corners)
        for (const z of [-0.21, 0.26]) {
          samples.push(
            projected(
              vec(bx + rx * p.u - ry * p.v, by + ry * p.u + rx * p.v, z),
              camera
            )
          );
        }
      const xs = samples.map((p) => p.x),
        ys = samples.map((p) => p.y);
      const l = Math.min(...xs),
        r = Math.max(...xs),
        t = Math.min(...ys),
        b = Math.max(...ys);
      dx += x - (l + r) * 0.5;
      dy += y - (t + b) * 0.5;
      if (i < 4)
        k *= clamp(Math.min(area.w / (r - l), area.h / (b - t)), 0.5, 1.3);
    }
    return { k, origin, invD };
  }
  function draw() {
    if (!enabled || !group) return;
    const w = view.w,
      h = view.height;
    const dpr = ritmoDelPatio.fit(renderer, w, h);
    if (miradaDeMesa.vista) {
      camera = miradaDeMesa.camara(w, h, dpr);
      renderer.draw(camera);
      miradaDeMesa.mostrar();
      practicaDoble?.point(null);
      return;
    }
    if (!active) {
      // El plano al que apuntan los contactos accesibles es exactamente el
      // mismo que ve la cámara en el puesto, incluido el desplazamiento CAD.
      const b = camaraMapa.table({ x: w / 2, y: h / 2 });
      const origin = volumen.pos(b.x, b.y);
      const k = view.tile * camaraMapa.scale;
      const halfW = w / (k * 2),
        halfH = h / (k * 2);
      const span = Math.max(2.3, Math.max(halfW, halfH / view.q) + 1.2);
      const light = { x: origin.x, y: origin.y, span };
      camera = {
        width: Math.round(w * dpr),
        height: Math.round(h * dpr),
        cx: w / 2,
        cy: h / 2,
        ...origin,
        k,
        q: view.q,
        lift: view.lift,
        rx: 1,
        ry: 0,
        halfW,
        halfH,
        light,
        eye: vec(0, view.lift, view.q),
      };
      renderer.draw(camera);
      brujulaDeMesa.sincronizar();
      cuadernoDelPatio.place(projected);
      farolDeMesa.position((p) => projected(p));
      globalThis.sitiosDeMesa?.position((p) => projected(p));
      globalThis.lunaDeDados?.position?.((p) => projected(p));
      globalThis.velasDeMesa?.colocar((p) => projected(p));
      instrumentosDeCanto.position(projected, hand3d.pick);
      compuertas.position((p) => projected(p), hand3d.pick);
      practicaDoble?.point(projected);
      reglaDeCanto.position((p) => projected(p));
      return;
    }
    if (!center) return;
    let k = scale * zoom,
      az = yaw * degrees,
      el = tilt * degrees,
      invD = lens(k);
    const dy = view.w < 680 ? 42 : 19;
    let origin = vec(
      center.x - (Math.sin(az) * dy) / (k * Math.sin(el)),
      center.y - (Math.cos(az) * dy) / (k * Math.sin(el)),
      center.z
    );
    const atlas = brujulaDeMesa.orbitAtlas();
    if (atlas) {
      el = Math.max(el, 43 * degrees);
      ({ k, origin, invD } = fitAtlas(atlas.area, az, el));
    }
    if (tween) {
      const { from, at, ms } = tween;
      const u = ease(clamp((performance.now() - at) / ms, 0, 1));
      if (u < 1) {
        const a = Math.atan2(-from.ry, from.rx);
        az = a + Math.atan2(Math.sin(az - a), Math.cos(az - a)) * u;
        el = mix(Math.asin(from.q), el, u);
        k = Math.exp(mix(Math.log(from.k), Math.log(k), u));
        invD = mix(from.invD || 0, invD, u);
        origin = vec(
          mix(from.x, origin.x, u),
          mix(from.y, origin.y, u),
          mix(from.z, origin.z, u)
        );
        queue();
      } else tween = null;
    }
    const rx = Math.cos(az),
      ry = -Math.sin(az),
      q = Math.sin(el),
      lift = Math.cos(el);
    const halfW = w / (k * 2),
      halfH = h / (k * 2);
    const a = group.tapa;
    const span = Math.min(
      Math.max(a.w, a.h) * 0.64,
      Math.max(3, Math.hypot(halfW, halfH / q) + 1.4)
    );
    const light =
      span < Math.max(a.w, a.h) * 0.63
        ? {
            x: atlas ? view.cols * 0.5 : center.x,
            y: atlas ? view.rows * 0.5 : center.y,
            span,
          }
        : { x: a.x + a.w / 2, y: a.y + a.h / 2, span };
    const cambioDeVista = !camera || camera.k!==k || camera.rx!==rx || camera.ry!==ry ||
      camera.q!==q || camera.x!==origin.x || camera.y!==origin.y || camera.z!==origin.z;
    camera = {
      width: Math.round(w * dpr),
      height: Math.round(h * dpr),
      cx: w / 2,
      cy: h / 2,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      rx,
      ry,
      q,
      lift,
      k,
      halfW,
      halfH,
      light,
      invD,
      eye: vec(-ry * lift, rx * lift, q),
      alDibujar: orientarPluma,
    };
    if (!$('regla-pliego').hidden)
      anclarPliego($('regla-pliego'), $('regla-abrir'));
    if (cambioDeVista || drag || tween) sendaDeCombate.ocultarOrbita();
    renderer.draw(camera);
    farolDeMesa.position((p) => projected(p));
    globalThis.sitiosDeMesa?.position((p) => projected(p));
    globalThis.lunaDeDados?.position?.((p) => projected(p));
    globalThis.velasDeMesa?.colocar((p) => projected(p));
    instrumentosDeCanto.position(projected, hand3d.pick);
    compuertas.position((p) => projected(p), hand3d.pick);
    practicaDoble?.point(projected);
    reglaDeCanto.position((p) => projected(p));
    control('norte').querySelector('span').textContent =
      wrap(Math.round(az / degrees)) + '°';
    control('norte').querySelector('svg').style.transform =
      'rotate(' + az + 'rad)';
  }
  function orientarPluma(vista) {
    if (active && camera === vista && !drag && !tween)
      sendaDeCombate.enOrbita(renderer.hits, projected);
  }
  function queue() {
    if (!active || queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (active) draw();
    });
  }
  function receive(items) {
    api.imprimiendo = true;
    try {
      const before = group;
      group = renderer.update(items, api.reserva);
      if (active && !miradaDeMesa.vista) {
        if (
          !before ||
          before.tablero.w !== group.tablero.w ||
          before.tablero.h !== group.tablero.h
        ) {
          moveTo(focus);
        } else if (!group[focus]) moveTo('grupo');
        else if (Boolean(before.ficha) !== Boolean(group.ficha))
          updateButtons();
      }
      draw();
    } catch (error) {
      console.error('Cámara del Patio', error);
      fallback();
    } finally {
      api.imprimiendo = false;
    }
  }
  function fallback() {
    practicaDoble?.point(null);
    miradaDeMesa.cerrar();
    cuadernoDelPatio.reset();
    compuertas.reset();
    disabled = true;
    enabled = false;
    if (replicaDeBran.pendiente()) paintDieRail();
    if (typeof atrilDeMapa !== 'undefined') atrilDeMapa.reset();
    leave();
    instrumentosDeCanto.reset();
    muestrario.alPerderVolumen();
    film.hidden = true;
    button.hidden = true;
    delete document.body.dataset.volumen;
    requestAnimationFrame(() => {
      if (view.tile && disabled) {
        // Si el primer cuadro de emergencia se pintó antes de regenerar
        // tiledFloor, su copia opaca todavía contiene sólo la madera.
        lastFloorPatch = '';
        floorView = null;
        paintFloor();
      }
      visualDirty = true;
    });
  }
  function prepare() {
    api.reserva = [];
    const renderable =
      !disabled &&
      (active || !legacy) &&
      ready &&
      !!direccion.estado &&
      !!deskWalnut;
    if (!renderable || (enabled && renderer)) {
      enabled = renderable;
      film.hidden = !enabled;
      return;
    }
    if (!renderer) {
      try {
        renderer = crearEscenaPatio(film);
      } catch (e) {
        console.warn('Cámara del Patio', e);
      }
      if (!renderer) {
        fallback();
        return;
      }
    }
    enabled = true;
    film.hidden = false;
    document.body.dataset.volumen = 'true';
    // Al reconectar, el encuentro puede llegar antes que la madera de la mesa.
    // Entregar el dado al 3D antes del primer dibujo de la bandeja.
    if (replicaDeBran.pendiente()) paintDieRail();
  }
  function fondo() {
    if (film.nextSibling !== actors) actors.before(film);
  }
  function drawKeyboardFocus() {
    const node = document.activeElement;
    if (
      !node ||
      node === pointerFittingFocus ||
      !weaponMat.contains(node) ||
      !node.matches(':focus-visible')
    )
      return;
    const r = frameRect(node);
    ctx.save();
    rectPath(ctx, innerRect(r, 1), 3);
    ctx.lineWidth = 3.25 / camaraMapa.scale;
    ctx.strokeStyle = '#352715';
    ctx.stroke();
    ctx.lineWidth = 1.6 / camaraMapa.scale;
    ctx.strokeStyle = '#ffe2a4';
    ctx.stroke();
    ctx.restore();
  }
  function open() {
    if (
      active ||
      !ready ||
      document.body.dataset.sala !== 'juego' ||
      heldDie ||
      benchGrip ||
      peanasDirigidas.ocupada ||
      drawerGrip
    )
      return;
    if (!$('regla-pliego').hidden) $('regla-cerrar').click();
    $('visor-mapa').open = false;
    if (disabled) return;
    cuadernoDelPatio.reset();
    active = true;
    document.body.dataset.orbita = 'activa';
    film.tabIndex = 0;
    film.removeAttribute('aria-hidden');
    bar.hidden = film.hidden = false;
    button.setAttribute('aria-pressed', 'true');
    yaw = -18;
    tilt = 39;
    group = null;
    center = null;
    focus = 'grupo';
    film.focus({ preventScroll: true });
    visualDirty = true;
    render();
  }
  function leave() {
    if (!active) return;
    hand3d.cancel();
    dueloFisico.enfocarEnOrbita(null);
    sendaDeCombate.ocultarOrbita();
    if (!$('regla-pliego').hidden) $('regla-cerrar').click();
    active = false;
    drag = null;
    tween = null;
    fingers.clear();
    film.tabIndex = -1;
    delete film.dataset.drag;
    delete document.body.dataset.orbita;
    bar.hidden = true;
    button.setAttribute('aria-pressed', 'false');
    if (legacy) {
      film.hidden = true;
      enabled = false;
      delete document.body.dataset.volumen;
    }
    camera = null;
    center = null;
    group = null;
    visualDirty = true;
    canvas.focus({ preventScroll: true });
    film.setAttribute('aria-hidden', 'true');
  }
  function zoomBy(factor, x = view.w / 2, y = view.height / 2) {
    if (!camera || !$('regla-pliego').hidden) return;
    tween = null;
    const a = onPlane(x, y, center.z),
      c = camera;
    const next = clamp(
      zoom * factor,
      0.48,
      Math.max(3, (view.tile * 6) / scale)
    );
    const k = scale * next,
      dy = view.w < 680 ? 42 : 19;
    const b = onPlane(x, y, center.z, {
      ...c,
      k,
      invD: lens(k),
      x: center.x + (c.ry * dy) / (k * c.q),
      y: center.y - (c.rx * dy) / (k * c.q),
    });
    center.x += a.x - b.x;
    center.y += a.y - b.y;
    zoom = next;
    limitCenter();
    queue();
  }
  function limitCenter() {
    const r = group.tapa;
    center.x = clamp(center.x, r.x, r.x + r.w);
    center.y = clamp(center.y, r.y, r.y + r.h);
  }
  function tiltBy(a, b, gradual = false) {
    if (gradual) easeFromHere(205);
    else tween = null;
    yaw = wrap(yaw + a);
    tilt = clamp(tilt + b, 17, 84);
    // Las flechas de la vista Tablero conservan el encuadre completo.
    // El zoom, el desplazamiento y el giro libre siguen en manos del usuario.
    if (!drag && canteria?.huecos && focus==='tablero' && zoom===1 &&
        center?.x===view.cols/2 && center.y===view.rows/2)
      moveTo(focus,false,gradual?205:0);
    else queue();
  }
  function reset() {
    yaw = -18;
    tilt = 39;
    moveTo('grupo');
  }
  button.addEventListener('click', () => (active ? leave() : open()));
  bar.addEventListener('click', (e) => {
    const action = e.target.closest('button')?.dataset.do;
    if (!action) return;
    if (action === 'volver') {
      leave();
      return;
    }
    if (action === 'grupo') reset();
    else if (action === 'menos' || action === 'mas')
      tiltBy(action === 'mas' ? 45 : -45, 0, true);
    else if (action === 'norte') tiltBy(-yaw, 0, true);
    else moveTo(action);
    film.focus({ preventScroll: true });
  });
  const pointOf = (e) => rawBoardPoint(e.clientX, e.clientY);
  function pair() {
    const [a, b] = fingers.values();
    return {
      x: (a.x + b.x) * 0.5,
      y: (a.y + b.y) * 0.5,
      d: distance(a, b),
      angle: Math.atan2(b.y - a.y, b.x - a.x),
    };
  }
  function pan(a, b) {
    tween = null;
    const p = onPlane(a.x, a.y, 0),
      q = onPlane(b.x, b.y, 0);
    center.x += p.x - q.x;
    center.y += p.y - q.y;
    limitCenter();
    queue();
  }
  film.addEventListener('contextmenu', (e) => e.preventDefault());
  film.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (hand3d.busy) return;
      const p = pointOf(e);
      zoomBy(Math.exp(clamp(-e.deltaY * 0.0017, -1, 1)), p.x, p.y);
    },
    { passive: false }
  );
  film.addEventListener('pointerdown', (e) => {
    if (!camera || e.button > 2) return;
    e.preventDefault();
    film.focus({ preventScroll: true });
    const p = pointOf(e);
    film.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, p);
    drag = { pan: e.shiftKey || e.button === 1 };
    film.dataset.drag = 'true';
  });
  film.addEventListener('pointermove', (e) => {
    if (!camera || !fingers.has(e.pointerId) || !drag) return;
    const a = fingers.get(e.pointerId),
      b = pointOf(e),
      first = fingers.size === 2 ? pair() : null;
    fingers.set(e.pointerId, b);
    if (first) {
      const next = pair();
      zoomBy(next.d / Math.max(1, first.d), first.x, first.y);
      pan(first, next);
      tiltBy((next.angle - first.angle) / degrees, 0);
    } else if (drag.pan) pan(a, b);
    else
      tiltBy(
        ((b.x - a.x) * 280) / Math.max(490, view.w),
        ((a.y - b.y) * 117) / Math.max(520, view.height)
      );
  });
  function up(e) {
    fingers.delete(e.pointerId);
    if (!fingers.size) {
      const girando = !!drag;
      drag = null;
      delete film.dataset.drag;
      if (girando) queue();
    }
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    film.addEventListener(name, up);
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.target.closest?.('input,textarea,select,[contenteditable=true]') ||
        document.querySelector('dialog[open]')
      )
        return;
      if (active && (!$('regla-pliego').hidden || masterKit.isOpen())) return;
      if (
        enabled &&
        direccion.esMaster &&
        e.key.toLowerCase() === 'l' &&
        !e.repeat &&
        !masterKit.isOpen() &&
        $('regla-pliego').hidden &&
        !peanasDirigidas.ocupada &&
        !heldDie &&
        !benchGrip &&
        !hand3d.busy
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        masterKit.open(undefined, true);
        return;
      }
      if (
        active &&
        e.key === 'Escape' &&
        (carrilCriatura.bounds() || direccion.herramienta?.())
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        hand3d.cancel();
        carrilCriatura.close();
        direccion.arm(null);
        return;
      }
      if (e.key.toLowerCase() === 'o' && !e.repeat) {
        e.preventDefault();
        e.stopImmediatePropagation();
        button.click();
        return;
      }
      if (!active) return;
      const keys = {
        Escape: leave,
        0: reset,
        '+': () => zoomBy(1.25),
        '=': () => zoomBy(1.25),
        '-': () => zoomBy(0.8),
        ArrowLeft: () => tiltBy(e.shiftKey ? -45 : -10, 0),
        ArrowRight: () => tiltBy(e.shiftKey ? 45 : 10, 0),
        ArrowUp: () => tiltBy(0, 5),
        ArrowDown: () => tiltBy(0, -5),
        Home: () => tiltBy(-yaw, 0),
      };
      const action = keys[e.key];
      if (action) {
        e.preventDefault();
        e.stopImmediatePropagation();
        action();
      }
    },
    true
  );
  film.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    fallback();
  });
  film.addEventListener('webglcontextrestored', () => {
    renderer = null;
    disabled = false;
    button.hidden = false;
    visualDirty = true;
  });
  new MutationObserver(() => {
    if (
      active &&
      !masterKit.isOpen() &&
      $('master-kit').contains(document.activeElement)
    )
      film.focus({ preventScroll: true });
  }).observe($('master-kit'), {
    attributes: true,
    attributeFilter: ['data-open'],
  });
  window.addEventListener('resize', () => {
    if (active) group = null;
  });
  const reporting = summary;
  summary = function () {
    const state = JSON.parse(reporting());
    state.relieve.farol = enabled && group ? farolDeMesa.summary() : null;
    state.relieve.velas = enabled && group ? globalThis.velasDeMesa?.resumen() : undefined;
    state.relieve.cuaderno = enabled && group ? cuadernoDelPatio.centro : null;
    state.relieve.instrumentos =
      enabled && group ? instrumentosDeCanto.summary() : null;
    state.relieve.puertas = enabled && group ? compuertas.summary() : [];
    state.relieve.cofres = enabled && group ? compuertas.summary(true) : [];
    state.relieve.escenografia =
      enabled && group ? cajonDePaisaje.summary() : null;
    state.relieve.mesa3d = enabled && group ? renderer.stats() : null;
    state.relieve.mirada = miradaDeMesa.resumen();
    state.relieve.nota = enabled && !active ? vozDeMesa.resumen() : null;
    state.relieve.aceptar = enabled && dueloFisico.libre
      ? sendaDeCombate.resumen() : null;
    state.relieve.orbita =
      active && camera
        ? {
            giro: wrap(Math.round(Math.atan2(-camera.ry, camera.rx) / degrees)),
            altura: Math.round(Math.asin(camera.q) / degrees),
            foco: focus,
            aumento: zoom,
            encuadrando: queued || !!tween,
            celdas: state.cells.map((a) => ({
              x: a.x,
              y: a.y,
              screen: projected(volumen.mesa(a)),
            })),
            ...renderer.stats(),
            objetos: renderer.hits.map((h) => {
              const m =
                h.point || vec(h.r.x + h.r.w / 2, h.r.y + h.r.h / 2, h.r.z);
              return { tipo: h.type, id: h.key, pieza: h.pieza, screen: projected(m) };
            }),
          }
        : null;
    return JSON.stringify(state);
  };
  if (disabled) button.hidden = true;
  window.addEventListener('blur', hand3d.cancel);
  const api = {
    imprimiendo: false,
    reserva: [],
    preparar: prepare,
    fondo,
    foco: drawKeyboardFocus,
    recibir: receive,
    interactuar: hand3d.handle,
    liberar: hand3d.cancel,
    get manoOcupada() {
      return hand3d.busy;
    },
    get ajustando() {
      return active && (!camera || !!drag || !!tween || hand3d.busy);
    },
    get eje() {
      return camera && { x: camera.rx, y: camera.ry };
    },
    get activa() {
      return active;
    },
    get volumen() {
      return enabled;
    },
    brisa() {
      // Las corrientes, la brea y la bruma comparten el reloj del shader.
      if (enabled && camera && group && !visualDirty && relieveDeZonas.takesAir)
        renderer.draw(camera, true);
    },
    get compatible() {
      return !disabled && !legacy;
    },
    desdeCuaderno: hand3d.desdeCuaderno,
    piezaEn(e) {
      if (!enabled || !camera || active || miradaDeMesa.vista) return;
      const local = rawBoardPoint(e.clientX, e.clientY);
      return hand3d.pick(local)?.obj || null;
    },
    puntoEnMano(x, y, z) {
      if (!camera) return;
      const local = rawBoardPoint(x, y);
      const p = onPlane(local.x, local.y, z);
      return { p, k: projected(p).k };
    },
    pliego: () =>
      muestrario.frame(camera, onPlane) ||
      (typeof atrilDeMapa !== 'undefined'
        ? atrilDeMapa.frame(camera, onPlane, projected)
        : null),
    get mapa() {
      const b = renderer?.hits.find((h) => h.type === 'mapa')?.r;
      return active && camera && b
        ? projected(vec(b.x + 0.5 * b.w, b.y + b.h, b.z))
        : null;
    },
  };
  return api;
})();
