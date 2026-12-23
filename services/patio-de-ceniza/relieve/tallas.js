// Esta edición conserva el mismo motor, incluidas las piezas que se pueden
// extraer y los planos que ocultan la parte hundida de cada dado.
const orfebreria = (() => {
  let pitch = 0.79;
  // El visor de una pieza necesita un segundo contexto. La cámara de mesa
  // ya talla los dados, las monedas y todas las losas en el suyo.
  let workshop;
  function expositor() {
    if (workshop !== undefined) return workshop;
    try {
      workshop = crearTallerDeRelieve();
    } catch (e) {
      console.warn('Se conserva el dibujo del Patio.', e);
      workshop = null;
    }
    return workshop;
  }
  if (new URLSearchParams(location.search).get('vista') === 'clasica')
    expositor();
  const drawOriginal = drawPoly,
    coinOriginal = paintCoinMesh,
    tilesOriginal = paintTiles;
  const woodOriginal = paintDirectedTable,
    originalSummary = summary;
  const placeOriginal = fitSharedFurniture;
  fitSharedFurniture = function (w, h, cols, rows, q) {
    const layout = placeOriginal(w, h, cols, rows, q);
    if (w < 880 || h <= 535 || !layout) return layout;
    const s = layout.tile;
    // El estuche completo necesita espacio para tres dados y los tiradores.
    // Repartir el hueco disponible a ambos lados antes de llevarlo bajo la ficha.
    const available = w - (cols + 0.455) * s - layout.left;
    if (available < 3.26 * s) {
      const shift = Math.min(layout.left - 1.08 * s, 3.26 * s - available);
      if (shift > 0 && available + shift >= 2.71 * s) {
        layout.left -= shift;
        layout.matX = Math.max(14, layout.matX - shift * 0.65);
      }
    }
    return layout;
  };
  const coinSwitch = cunosDeMesa.comparador ? document.createElement('button') : null;
  const channel = document.createElement('button');
  channel.type = 'button';
  channel.id = 'tallas';
  channel.title = 'Examinar dados, peanas y cofre en 3D';
  channel.setAttribute('aria-label', channel.title);
  channel.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"><path d="M12 2 22 8 20 18 12 22 4 18 2 8Z M12 2 5 16 19 16Z M2 8 5 16 12 22 19 16 22 8 M2 8 12 6 22 8"/></svg><span>Tallas</span>';
  const bar = $('visor-mapa');
  bar.before(channel);
  if (canteria?.button) channel.before(canteria.button);
  const tilt = document.createElement('label');
  tilt.id = 'angulo';
  tilt.innerHTML =
    'Inclinación <output></output><input id="inclinacion" type="range" min="40" max="61" step="1" value="52">';
  bar.querySelector('.visor-controles').append(tilt);
  const navigate = document.createElement('div');
  navigate.id = 'vistas-patio';
  navigate.innerHTML =
    '<button type="button">Tablero</button><button type="button">Ficha</button><button type="button">Estuche</button>';
  bar.querySelector('.visor-controles').append(navigate);
  function focusPiece(item) {
    const r =
      item === 2
        ? bancoDados.box()
        : item === 1
          ? localBox(weaponMat)
          : {
              x: view.left - 0.31 * view.tile,
              y: view.top - 0.465 * view.tile,
              w: (view.cols + 0.62) * view.tile,
              h: (view.rows * view.q + 0.79) * view.tile,
            };
    const bottom =
      item === 1 && masterPrototype
        ? frameLayout.apron
        : item === 2
          ? view.tile * 0.22 * view.lift
          : 0;
    const zoom = Math.min(
      (view.w - (item === 0 ? Math.min(view.w * 0.1, 122) : 30)) / r.w,
      (view.height - (item === 0 ? 131 : 110)) / (r.h + bottom)
    );
    camaraMapa.enfocar(zoom, ground(r.x + r.w / 2, r.y + (r.h + bottom) / 2));
    bar.open = false;
    canvas.focus({ preventScroll: true });
  }
  Array.from(navigate.children).forEach(
    (b, i) => (b.onclick = () => focusPiece(i))
  );
  bar.addEventListener('toggle', () => {
    navigate.children[1].hidden = document.body.dataset.mostrador === 'libre';
  });
  const quick = document.createElement('button');
  quick.id = 'ver-estuche';
  quick.type = 'button';
  quick.textContent = 'Estuche';
  function chestVisible(box) {
    const p = camaraMapa.screen(box);
    return (
      p.x >= -1 &&
      p.x + box.w * camaraMapa.scale <= view.w + 1 &&
      p.y >= -1 &&
      p.y + box.h * camaraMapa.scale <= view.height + 1
    );
  }
  quick.onclick = () => {
    if (chestVisible(bancoDados.box())) camaraMapa.reset();
    else focusPiece(2);
  };
  $('scene').append(quick);
  const present = render;
  render = function () {
    present();
    if (!view.tile) return;
    const box = bancoDados.box();
    const outside =
      box.y + box.h > view.height && document.body.dataset.sala === 'juego';
    if (quick.hidden === outside) quick.hidden = !outside;
    const title = chestVisible(box) ? 'Volver' : 'Estuche';
    if (quick.textContent !== title) quick.textContent = title;
  };
  const meter = tilt.querySelector('output'),
    input = tilt.querySelector('input');
  let tiltFrame = 0;
  function setPitch(angle) {
    input.value = clamp(angle, 40, 61);
    meter.textContent = input.value + '°';
    if (tiltFrame) return;
    tiltFrame = requestAnimationFrame(() => {
      tiltFrame = 0;
      if (heldDie || benchGrip || peanasDirigidas.ocupada || flight) {
        input.value = Math.round((Math.asin(pitch) * 180) / Math.PI);
        meter.textContent = input.value + '°';
        return;
      }
      const next = Math.sin((+input.value * Math.PI) / 180);
      if (pitch === next) return;
      pitch = next;
      tabletFeet.clear();
      tabletFaces.clear();
      facePixels = 0;
      if (ready) {
        resize();
        visualDirty = true;
      }
    });
  }
  pitch = Math.sin((+input.value * Math.PI) / 180);
  meter.textContent = input.value + '°';
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') e.stopPropagation();
  });
  input.addEventListener('input', () => setPitch(+input.value));
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!e.altKey || !ready) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setPitch(+input.value - Math.sign(e.deltaY) * 3);
    },
    { passive: false, capture: true }
  );
  let tiltDrag = null;
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (
      e.button !== 2 ||
      e.pointerType !== 'mouse' ||
      !ready ||
      heldDie ||
      benchGrip ||
      flight
    )
      return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    tiltDrag = { id: e.pointerId, y: e.clientY, start: +input.value };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId === tiltDrag?.id)
      setPitch(tiltDrag.start + (tiltDrag.y - e.clientY) * 0.1);
  });
  canvas.addEventListener('lostpointercapture', () => {
    tiltDrag = null;
  });
  if (workshop) {
    drawPoly = function (
      g,
      sides,
      q,
      size,
      cx,
      cy,
      finish,
      projectPoint,
      eye,
      marks = 'normal',
      above = null
    ) {
      if (!workshop.die(g, sides, q, size, cx, cy, finish, eye, marks, above))
        drawOriginal(...arguments);
    };
    paintCoinMesh = function (
      g,
      f,
      role,
      flash,
      portrait = portraits[role],
      marks = 0
    ) {
      if (!workshop.coin(g, f, role, flash, portrait, marks))
        coinOriginal(g, f, role, flash, portrait, marks);
    };
    paintTiles = function (g, x, y, step) {
      tilesOriginal(...arguments);
      workshop.slabs(g, x, y, step);
    };
  }
  const ambient = shadow;
  shadow = function (body, alpha, key) {
    if (camaraLibre.volumen) return;
    const k = body.tamano ?? 1;
    const { x, y, z } = pawnDrawPose(body, key),
      p = project(x, y),
      s = view.tile * k;
    ambient(body, alpha, key);
    ctx.save();
    ctx.translate(
      p.x + view.tile * z * 0.43,
      p.y + view.tile * view.q * z * 0.35
    );
    ctx.scale(s, s * view.q);
    const pixel = s * tableMagnification() * view.dpr;
    const height = Math.max(0, z / k);
    ctx.globalAlpha = alpha / (1 + height * 4);
    ctx.shadowColor = '#080a09a6';
    ctx.shadowBlur = Math.min(48, pixel * (0.029 + height * 0.18));
    ctx.fillStyle = '#0a0c0b89';
    ctx.beginPath();
    ctx.arc(0.063, 0.048, 0.431, 0, tau);
    ctx.fill();
    if (direccion.estado?.active === key && alpha === 1) {
      ctx.shadowBlur = Math.min(35, pixel * 0.046);
      ctx.strokeStyle = '#14131080';
      ctx.fillStyle = '#14131057';
      ctx.lineWidth = 0.034;
      ctx.beginPath();
      ctx.moveTo(0, -0.34);
      ctx.lineTo(0.48, 0.05);
      ctx.stroke();
      polygon(ctx, [
        [0.47, 0.05],
        [0.79, 0.09],
        [0.67, 0.029],
        [0.67, -0.053],
        [0.34, -0.065],
      ]);
      ctx.fill();
    }
    ctx.restore();
  };
  // La medida del texto sigue el pie de la tablilla al cambiar de elevación.
  const printOriginal = letterTablet;
  letterTablet = function (
    g,
    id,
    w,
    h,
    foot,
    caption,
    left = 0,
    top = h * foot.artEnd
  ) {
    const base = (252 * h) / (1000 * slabSizes[id][1] * view.q);
    const sy = Math.min(1, ((h - top) * 0.9) / base);
    g.save();
    g.translate(0, top);
    g.scale(1, sy);
    printOriginal(g, id, w, h, foot, caption, left, 0);
    g.restore();
  };
  paintDirectedTable = function (g) {
    woodOriginal(g);
    if (!view.tile) return;
    const { w, height: h, left, top, tile, cols, rows, q } = view;
    const cx = left + tile * cols * 0.36,
      cy = top + tile * rows * q * 0.35;
    const glow = g.createRadialGradient(
      cx,
      cy,
      0,
      cx,
      cy,
      Math.max(w, h) * 0.69
    );
    glow.addColorStop(0, '#ffd3a534');
    glow.addColorStop(0.41, '#cd895b0c');
    glow.addColorStop(0.75, '#160d0a6b');
    glow.addColorStop(1, '#0c090997');
    const ws = bancoDados.workspace();
    g.save();
    g.fillStyle = glow;
    g.fillRect(
      ws.left - w,
      ws.top - h,
      ws.right - ws.left + w * 2,
      ws.bottom - ws.top + h * 2
    );
    g.restore();
  };
  summary = function () {
    const state = JSON.parse(originalSummary());
    state.relieve = {
      webgl: camaraLibre.volumen || !!workshop?.active(),
      grados: +input.value,
      losas: canteria?.state,
      peanas: cunosDeMesa.estado,
      acabadoPeana: cunosDeMesa.acabado,
      gemas: cunosDeMesa.gemas,
      cofre: mallaDeCofre?.current?.hasp ? 'B1' : undefined,
      detalle:
        document.querySelector('#pruebas-talla[open] h2')?.textContent || null,
    };
    return JSON.stringify(state);
  };
  return {
    get pitch() {
      return pitch;
    },
    tilesOriginal,
    expositor,
    channel,
    coinSwitch,
    // La cabecera sólo cambia si se ve una pieza que admite el grabado.
    // La lupa conserva su comparador independiente para probar tamaños.
    compararGrandes(items) {
      const shown = items.some(p => p.pawnFace && p.portrait && p.role === 'foe' &&
        p.body.grande && p.alpha !== 0 && !p.preview);
      if (shown === coinSwitch.isConnected) return;
      channel.toggleAttribute('data-monedas', shown);
      if (shown) channel.before(coinSwitch);
      else coinSwitch.remove();
    },
  };
})();

const abrirDetalleInicial = (() => {
  const { channel, coinSwitch } = orfebreria;
  const trial = cunosDeMesa.prueba;
  const finishes = {
    cobre: ['A', 'Cobre'], patina: ['D', 'Pátina'],
    liso: ['1', 'Liso'], sierra: ['2', 'Paisaje'], nombre: ['3', 'Nombre'],
    vida: ['4', 'Vida'], completa: ['5', 'Conjunto'],
  };
  const isPlain = () => trial || cunosDeMesa.plain(samples[coinIndex]?.role, samples[coinIndex]?.image);
  const finishName = key => cunosDeMesa.bestiario ? finishes[key][1] : finishes[key].join(' · ');
  const finishLabel = () => finishName(cunosDeMesa.acabado);
  const other = { patina:'cobre', cobre:'patina' };
  const changeLabel = () => 'Ver ' + finishName(cunosDeMesa.bestiario
    ? cunosDeMesa.next() : other[cunosDeMesa.acabado]);
  function showFinish() {
    if (!coinSwitch) return;
    const [letter, name] = finishes[cunosDeMesa.acabado];
    coinSwitch.querySelector('b').textContent = letter;
    coinSwitch.querySelector('span').textContent = name;
    coinSwitch.title = finishLabel() + ' — ' + changeLabel() + ' (B)';
    coinSwitch.setAttribute('aria-label',coinSwitch.title);
    coinSwitch.dataset.acabado = cunosDeMesa.acabado;
  }
  if (coinSwitch) {
    if (!cunosDeMesa.bestiario) channel.dataset.monedas = '';
    coinSwitch.type = 'button';
    coinSwitch.id = 'muestra-moneda';
    coinSwitch.setAttribute('aria-keyshortcuts','B');
    coinSwitch.innerHTML = '<b></b><span></span><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M2 7h15l-4-4M18 13H3l4 4"/></svg>';
    if (!cunosDeMesa.bestiario) channel.before(coinSwitch);
    showFinish();
  }
  let workshop;
  const dialog = document.createElement('dialog');
  if (trial) dialog.dataset.monedas = '';
  if (cunosDeMesa.bestiario) dialog.dataset.bestiario = '';
  dialog.id = 'pruebas-talla';
  dialog.setAttribute('aria-labelledby', 'talla-nombre');
  dialog.innerHTML = `
    <div class="talla-bisel">
      <div class="talla-cabecera">
        <div class="talla-lista" role="group" aria-label="Piezas">
          <button type="button" data-pieza="dados">Dados</button>
          <button type="button" data-pieza="peanas">Peanas</button>
          <button type="button" data-pieza="cofre">Cofre</button>
        </div>
        <button type="button" id="talla-jefe" hidden aria-controls="talla-superficie" aria-pressed="false"
          aria-keyshortcuts="J" aria-label="Probar el grabado de jefe" title="Probar el grabado de jefe sin cambiar la mesa (J)">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6l5 4 4-7 4 7 5-4-2 11H5Z M5 20h14"/>
            <path fill="currentColor" d="M12 9l2 3-2 2-2-2Z"/></svg><span>Jefe</span>
        </button>
        <button type="button" id="talla-escala" hidden aria-controls="talla-superficie" aria-pressed="false" title="Comparar tamaños sin cambiar la mesa">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 3h14l2 2v14l-2 2H5l-2-2V5Z M9 3v18m6-18v18M3 9h18M3 15h18"/>
            <path fill="currentColor" d="M3 9h12v12H5l-2-2Z" opacity=".5"/></svg>
          <span>Tamaños</span>
        </button>
        <button type="button" class="talla-cerrar" aria-label="Cerrar" title="Volver a la mesa (Esc)">×</button>
      </div>
      <div id="talla-superficie">
        <canvas tabindex="0" aria-label="Gira la pieza arrastrando o usando las flechas"></canvas>
        <h2 id="talla-nombre" aria-live="polite"></h2>
      </div>
      <div class="talla-eleccion" role="group" aria-label="Muestrario"></div>
      <div class="talla-pie">
        <label>Acabado <select aria-label="Acabado de los dados">
          <option value="accion">Material propio</option>
          <option value="arma">Acero</option>
          <option value="critico">Granate</option>
        </select></label>
        <button type="button" id="talla-cuno" hidden title="Comparar la misma pose (B)" aria-controls="talla-superficie" aria-keyshortcuts="B">
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 1v22M9 6q-8 6 0 12ZM15 6l3 6-3 6" fill="currentColor"/></svg>
          <span>Ver con gemas</span>
        </button>
        <small>Arrastra para girar</small>
        <button type="button" id="talla-vuelta" hidden title="Dar la vuelta a la ficha (V)" aria-controls="talla-superficie" aria-keyshortcuts="V">
          <svg aria-hidden="true" viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M5 9c-9 5 1 9 10 7 8-1 9-5 4-7m0-3v4l4 1"/></svg>
          Voltear
        </button>
        <button type="button" class="talla-origen">
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M1 12h5m12 0h5M12 1v5m0 12v5M12 9l2 3-2 3-2-3Z" fill="currentColor"/></svg>
          Centrar
        </button>
      </div>
    </div>`;
  document.body.append(dialog);
  const el = (sel) => dialog.querySelector(sel);
  const sheet = el('canvas'),
    ink = sheet.getContext('2d'),
    modeButtons = dialog.querySelectorAll('[data-pieza]');
  const choices = el('.talla-eleccion'),
    family = el('select');
  const sides = [4, 6, 8, 10, 12, 20],
    stone = ['rust', 'ivory', 'jade', 'amber', 'lapis', 'obsidian'];
  const names = {
    rust: 'Cobre',
    ivory: 'Hueso',
    jade: 'Jade',
    amber: 'Ámbar',
    lapis: 'Lapislázuli',
    obsidian: 'Obsidiana',
    steel: 'Acero',
    critical: 'Granate',
  };
  const which = (i) =>
    family.value === 'critico'
      ? 'critical'
      : family.value === 'arma'
        ? 'steel'
        : stone[i];
  const sample = (i) =>
    dockedAttitude(sides[i], sides[i] === 6 ? 5 : sides[i]).clone();
  const turn = (axis, angle) =>
    new C.Quaternion().setFromAxisAngle(axis, angle);
  const look = vec(0, 0.6, 0.8);
  const right = vec(1, 0, 0),
    down = look.cross(right);
  let isCoin = trial,
    isChest = false,
    index = 2,
    coinIndex = 0,
    attitude,
    drag = null,
    queued = false;
  let samples = [];
  let gate = 0,
    openLid = false,
    lastFrame = 0,
    tries = 0;
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let lock = null;
  // La lupa conserva el mismo encuadre al cambiar de modelo.
  // El radio normalizado mantiene el encuadre al girar el móvil.
  const lensRadius = (w, h) => isChest
    ? Math.min(w * 0.544, h * 0.551)
    : Math.min(w * 0.387, h * 0.43);
  // Sólo en Tamaños. Mantener la relación física de los diámetros aun
  // cuando el visor deba reencuadrar las dos piezas en un teléfono.
  function coinFrame(w, h) {
    const cy = .473*h;
    const ratio = trial && isCoin && sizing && portraits.hero
      ? cunosDeMesa.size(.5) / cunosDeMesa.size(sizing.cells) : 0;
    if (!ratio) return { r: lensRadius(w,h), cx:w*.5, cy };
    const r = Math.min(.418*w/(1+ratio), .418*h);
    // En un teléfono alto, aprovechar el paño en vertical si ambas piezas
    // ganan al menos un 10 %. Dibujo, giro y tacto usan el mismo encuadre.
    const center = (h - 46) * .5, gap = 20;
    const vertical = Math.min(.414*w, (center-gap-5)/(1+ratio));
    if (cunosDeMesa.bestiario && vertical > 1.1*r) {
      const mateR = vertical*ratio;
      return { r: vertical, cx:w*.5, cy:center-mateR-gap,
        mateX:w*.5, mateY:center+vertical+gap, mateR };
    }
    const halfGap = Math.min(.032*w, .14*r);
    return { r, cx: w*.5 + r*ratio+halfGap, cy, mateX:w*.5-r-halfGap, mateY:cy, mateR:r*ratio };
  }
  const lens = { zoom: 1, x: 0, y: 0 };
  const fingers = new Map();
  let pinch = null;
  mallaDeCofre?.deferWhile(
    () => dialog.open && isChest && (drag || pinch || gate !== Number(openLid))
  );
  const closeUp = () => isCoin || (isChest && usarTallaB1);
  function localPoint(e) {
    const r = sheet.getBoundingClientRect();
    const { r: unit, cx, cy } = coinFrame(r.width, r.height);
    return {
      x: (e.clientX - r.left - cx) / unit,
      y: (e.clientY - r.top - cy) / unit,
    };
  }
  function frame(amount = 1, start = lens, from = lens, to = from) {
    const z = clamp(amount, 1, 3.75);
    const shift = (a) =>
      clamp(to[a] - ((from[a] - start[a]) * z) / start.zoom, 1 - z, z - 1);
    const x = shift('x'),
      y = shift('y');
    Object.assign(lens, { zoom: z, x, y });
    sheet.parentElement.toggleAttribute('data-lupa', z > 1.03);
    queue();
  }
  function centerAndSpread() {
    const [a, b] = fingers.values();
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      span: Math.max(0.075, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }
  // Los cuarenta dientes del aro coinciden con el paso de las escamas.
  // Sólo gira el metal exterior. El retrato sigue sujeto al fondo del cuño.
  const notch = 2 * Math.PI / 40;
  let ringAngle = 0, winding = null;
  const hasRing = () =>
    isCoin && detailed && !isPlain() && samples[coinIndex]?.cells >= 1 && !cunosDeMesa.anterior;
  const frontDepth = .35;
  const onBand = (hit) => !!hit && hit.r >= .315 && hit.r <= .436;

  const ringPoint = e => hasRing() ? facePoint(e, .041) : null;
  function facePoint(e, z) {
    // Invertir la proyección a la altura de la pieza que se pueda tocar.
    // Con la pieza de canto o del revés sólo se inclina la ficha entera.
    const a = attitude.vmult(right), b = attitude.vmult(vec(0, 1, 0));
    const k = attitude.vmult(up), depth = k.dot(look);
    if (depth < frontDepth) return null;
    const p = localPoint(e), scale = radius / (.97 * lens.zoom);
    const u = (p.x - lens.x) * scale - k.x * z;
    const v = (p.y - lens.y) * scale - k.dot(down) * z;
    const x = (u * b.dot(down) - v * b.x) / depth;
    const y = (v * a.x - u * a.dot(down)) / depth;
    return { r: Math.hypot(x, y), angle: Math.atan2(y, x), arc: Math.atan2(x, y) };
  }
  function windTo(angle) {
    const end = Math.round(angle / notch) * notch;
    winding = quiet.matches || Math.abs(end - ringAngle) < .001
      ? null
      : { start: performance.now(), from: ringAngle, end };
    if (!winding) ringAngle = end;
    queue();
  }
  function rewind() {
    winding = null;
    ringAngle = 0;
  }
  function lockAt(g, w, h) {
    const pose = escenografiaVelada.arca.pose(aperturaDeCofre(g), attitude);
    const r = lensRadius(w, h);
    const k = (r * lens.zoom) / pose.radius;
    const project = (v) => ({
      x: 0.5 * w + lens.x * r + v.x * k,
      y: 0.473 * h + lens.y * r + v.dot(down) * k,
    });
    return {
      ...project(pose.lock),
      tip: pose.tip && project(pose.tip),
      keyhole: pose.keyhole && project(pose.keyhole),
      face: pose.top.vmult(vec(0, 1, 0)).dot(look) > -0.15,
      r: Math.max(24, k * 0.036),
    };
  }
  function atLock(e) {
    if (!isChest || !lock?.face) return false;
    const r = sheet.getBoundingClientRect();
    // Seguir el perfil proyectado, también con la lupa o la pieza de lado.
    const x = e.clientX - r.left,
      y = e.clientY - r.top;
    if (Math.hypot(x - lock.x, y - lock.y) <= lock.r) return true;
    if (!lock.tip) return false;
    const over = (a, b) => {
      const u = b.x - a.x,
        v = b.y - a.y;
      const t = clamp(
        ((x - a.x) * u + (y - a.y) * v) / (u * u + v * v || 1),
        0,
        1
      );
      return (
        Math.hypot(x - a.x - t * u, y - a.y - t * v) <=
        Math.max(23, lock.r * 0.65)
      );
    };
    return (
      over(lock, lock.tip) || !!(lock.keyhole && over(lock.tip, lock.keyhole))
    );
  }
  function openChest(yes) {
    if (yes !== openLid)
      woodSound(yes ? 'lift' : 'set', yes ? 0.38 : 0.14, 0, 0.81);
    openLid = yes;
    lastFrame = performance.now();
    const b = el('#talla-tapa');
    b.textContent = openLid ? 'Cerrar cofre' : 'Abrir cofre';
    b.setAttribute('aria-expanded', String(openLid));
    queue();
  }
  const measures = [0.5, 1, 2, 3, 4];
  const measureLabel = (cells) => cells === 0.5 ? '½' : cells + '×' + cells;
  const scaleCoin = el('#talla-escala');
  const chief = el('#talla-jefe');
  const tryChief = new URLSearchParams(location.search).get('jefe') === '1';
  let sizing = null;
  let gallery, choseActor = false;
  const inStudio = trial && new URLSearchParams(location.search).get('combate') === 'ogro';
  function openStudio() {
    if (!inStudio || gallery) return;
    gallery = [];
    cunosDeMesa.gallery().then((items) => {
      gallery = items.filter(Boolean);
      updateCoins();
    });
  }
  // El ensayo en la lupa nunca emite una orden a la partida.
  const rehearsal = new Map();
  const decorations = new Map();
  const leaderOf = piece => decorations.get(piece.id ?? piece.key) ?? (tryChief || !!piece.boss);
  function sampleOf(piece) {
    if (!cunosDeMesa.bestiario || piece.role !== 'foe') return piece;
    const hp = rehearsal.get(piece.id ?? piece.key);
    // El segundo boceto muestra el distintivo de un jefe sólo en la lupa.
    const boss = cunosDeMesa.acabado === 'sierra' || leaderOf(piece);
    return { ...piece, boss, hp: Number.isFinite(piece.hp) ? (hp ?? piece.hp) : undefined };
  }
  function trialBand() {
    if (!cunosDeMesa.bestiario || !isCoin || !detailed) return null;
    const piece = samples[coinIndex];
    if (piece?.role !== 'foe') return null;
    return cunosDeMesa.ribbon(piece.cells, sampleOf(piece));
  }
  function touchLife(e) {
    const plate = trialBand();
    if (!plate?.count || turning) return null;
    const hit = facePoint(e, .108 - .08);
    if (!hit || hit.r < .307 || hit.r > .464) return null;
    return cunosDeMesa.lifeAt(plate, hit.arc);
  }
  function rehearse(hp) {
    const piece = samples[coinIndex];
    rehearsal.set(piece.id ?? piece.key, hp);
    woodSound('seat', .14, 0, .35);
    showCoin();
  }
  function medallions() {
    const known = new Set(),
      out = [];
    for (const a of (miradaDeMesa.vista || direccion.estado)?.actors || []) {
      // Un mismo retrato puede pertenecer a dos rivales con vidas y cantos
      // distintos. En la lupa cada uno conserva su propio ensayo.
      const key = cunosDeMesa.bestiario && a.kind === 'enemy' && a.id
        ? 'rival/' + a.id : [a.art, a.kind, a.size].join('/');
      if (a.hidden || a.defeated || known.has(key)) continue;
      const image = peanasDirigidas.imageFor(a);
      if (!image) continue;
      known.add(key);
      out.push({
        key, cells: a.size, id: a.id, hp: a.hp, maxHp: a.maxHp, boss: cunosDeMesa.jefe(a),
        role: a.kind === 'hero' ? 'hero' : 'foe',
        image,
        name: a.name,
        label: a.size >= 1 ? a.name + ' · ' + measureLabel(a.size) : a.name,
      });
    }
    if (!out.length) out.push({role: 'hero', image: portraits.hero, name: 'Bran', cells: 0.5});
    if (inStudio) {
      for (const piece of gallery || []) {
        if (!out.some(a => cunosDeMesa.mold(a.image) === cunosDeMesa.mold(piece.image)))
          out.push(piece);
      }
      const order = [3,8,4,5,6];
      out.sort((a,b) => order.indexOf(cunosDeMesa.mold(a.image)) - order.indexOf(cunosDeMesa.mold(b.image)));
    }
    if (!sizing) return out;
    // La lupa sólo usa retratos visibles. No se crea un actor ni se reubica
    // al original y se puede cotejar la misma pose incluso del revés.
    const actor = out.find((a) => a.key === sizing.key) ||
      out.find((a) => a.role === 'foe') || out[0];
    return measures.map((cells) => ({...actor, cells, label: measureLabel(cells)}));
  }
  // El eje pertenece a la pantalla. La cara que mira al usuario sigue
  // la mano incluso tras pasar por el cenit o dar la vuelta a la pieza.
  // Partir siempre del agarre hace que desandar el gesto restaure la pose.
  function rotate(dx, dy, start = attitude) {
    const length = Math.hypot(dx, dy);
    if (length > 1e-8) {
      const axis = vec(
        -dy / length,
        (down.y * dx) / length,
        (down.z * dx) / length
      );
      attitude = turn(axis, length).mult(start);
      attitude.normalize();
    } else attitude = start;
    queue();
  }
  function upright(tip, twist) {
    attitude = turn(right, tip).mult(turn(up, twist));
    queue();
  }
  function chestTitle() {
    const name = compararTalla
      ? mallaDeCofre.current
        ? 'Talla B1'
        : 'Anterior'
      : compararAcabado
        ? mallaDeCofre.patina
          ? 'Pátina'
          : 'Inicial'
        : mallaDeCofre?.current
          ? 'Blender'
          : 'Original';
    el('h2').textContent = compararCofre ? 'Cofre · ' + name : 'Cofre';
  }
  if (compararCofre) {
    const compare = document.createElement('button');
    compare.type = 'button';
    compare.id = 'talla-modelo';
    compare.setAttribute('aria-controls', 'talla-superficie');
    el('.talla-pie small').before(compare);
    // Alternar sobre la misma pose, incluso a mitad de abrir la tapa.
    // refresh() reiniciaría el giro y el cierre.
    function showModel() {
      compare.textContent = compararTalla
        ? mallaDeCofre.current
          ? 'Ver anterior'
          : 'Ver B1'
        : compararAcabado
          ? mallaDeCofre.patina
            ? 'Ver inicial'
            : 'Ver pátina'
          : mallaDeCofre.current
            ? 'Ver original'
            : 'Ver Blender';
      compare.title = compare.textContent + ' con el mismo ángulo y apertura';
      if (isChest) {
        chestTitle();
        queue();
      }
    }
    async function prepareModel() {
      compare.disabled = true;
      compare.textContent = 'Cargando…';
      compare.title = 'Cargando el cofre de Blender';
      try {
        await mallaDeCofre.load();
        compare.onclick = () => {
          mallaDeCofre.toggle();
          showModel();
        };
        showModel();
      } catch {
        compare.textContent = 'Reintentar';
        compare.title = 'Volver a cargar el cofre de Blender';
        compare.onclick = prepareModel;
      } finally {
        compare.disabled = false;
      }
    }
    prepareModel();
  }
  // La carga del retrato y la de los dos metales son independientes. Lleguen
  // en el orden que lleguen se respeta la cámara que ya tiene el jugador.
  const compareCoin = el('#talla-cuno');
  const flipCoin = el('#talla-vuelta');
  let turning = null;
  let detailed = false;
  const requests = new WeakSet();
  function prepareCoins() {
    if (!workshop) return;
    for (const piece of samples) {
      if (cunosDeMesa.ready(piece)) continue;
      const request = cunosDeMesa.load(piece);
      if (requests.has(request)) continue;
      requests.add(request);
      request.then(updateCoins).catch(() => { /* Queda el aro original si falla la descarga. */ });
    }
  }
  const hint = el('.talla-pie small');
  let canWind = false;
  function gripHint(front) {
    canWind = front;
    sheet.removeAttribute('data-aro');
    if (trialBand()?.count) {
      hint.innerHTML = 'Toca el esmalte para probar Vida<span> · Arrastra para girar</span>';
    } else if (front) {
      hint.innerHTML = 'Gira el aro<span> · Arrastra el retrato para inclinar</span>';
    } else {
      hint.textContent = matchMedia('(pointer:coarse)').matches
        ? 'Arrastra para girar · Separa dos dedos para acercar'
        : 'Arrastra para girar · Rueda para acercar';
    }
  }
  function showCoin() {
    const { name, role, cells, image } = samples[coinIndex];
    detailed = !!workshop && cunosDeMesa.ready(samples[coinIndex]);
    const old = cunosDeMesa.anterior;
    if (isPlain()) {
      const landscape = cunosDeMesa.acabado === 'sierra' ||
        (cunosDeMesa.acabado === 'completa' && leaderOf(samples[coinIndex]));
      const finish = !detailed ? 'Preparando'
        : cunosDeMesa.bestiario && role === 'hero' ? finishes.patina.join(' · ')
        : cunosDeMesa.bestiario && cells < 1 ? (landscape ? 'Paisaje' : 'Liso')
        : finishLabel();
      const band = trialBand();
      const test = samples[coinIndex].muestra || rehearsal.has(samples[coinIndex].id ?? samples[coinIndex].key);
      const life = band?.count ? [(test ? 'Ensayo ' : '') + band.hp + '/' + band.max] : [];
      el('h2').textContent = [name, measureLabel(cells), finish, ...life].join(' · ');
      compareCoin.querySelector('span').textContent = changeLabel();
    } else {
      const label = old || !detailed ? 'Anterior' : role === 'hero' ? 'Alas' : 'Fauce';
      el('h2').textContent = name + ' · ' + (sizing || cells >= 1 ? measureLabel(cells) : label);
      compareCoin.querySelector('span').textContent = cunosDeMesa.legacy
        ? old ? 'Ver talla' : 'Ver anterior'
        : cunosDeMesa.gemas ? 'Ver sin gemas' : 'Ver con gemas';
    }
    chief.hidden = !cunosDeMesa.bestiario || !detailed || role !== 'foe' ||
      cunosDeMesa.acabado !== 'completa';
    chief.setAttribute('aria-pressed',String(leaderOf(samples[coinIndex])));
    scaleCoin.hidden = !detailed || old;
    scaleCoin.setAttribute('aria-pressed', String(!!sizing));
    scaleCoin.querySelector('span').textContent = sizing ? 'Fichas' : 'Tamaños';
    scaleCoin.title = sizing ? 'Volver a las fichas de la mesa' : 'Comparar tamaños sin cambiar la mesa';
    scaleCoin.setAttribute('aria-label', scaleCoin.title);
    choices.dataset.escala = String(!!sizing);
    flipCoin.hidden = !detailed;
    compareCoin.hidden = !detailed || (cunosDeMesa.bestiario && (role === 'hero' || cells < 1)) || (!isPlain() && !cunosDeMesa.legacy && cells >= 1);
    if (!hasRing()) rewind();
    gripHint(hasRing() && attitude.vmult(up).dot(look) >= frontDepth);
    sheet.setAttribute('aria-label', [
      'Arrastra o usa las flechas para inclinar la pieza.',
      trial && sizing ? 'Bran sirve de referencia de media casilla.' : '',
      hasRing() ? 'Gira el aro con el dedo o con Mayús y las flechas laterales.' : '',
      !compareCoin.hidden ? (cunosDeMesa.bestiario ? 'B cambia el acabado. Del 1 al 5 para elegirlo.' : 'B compara los modelos.') : '',
      trialBand()?.count ? 'Toca el esmalte o usa Re Pág y Av Pág para ensayar la vida sin afectar a la mesa.' : '',
      'V da la vuelta. Acerca con la rueda, dos dedos o las teclas más y menos.'
    ].filter(Boolean).join(' '));
    queue();
  }
  function updateCoins() {
    if (!isCoin || !dialog.open) return;
    const chosen = samples[coinIndex]?.key;
    const focused = choices.contains(document.activeElement);
    samples = medallions();
    prepareCoins();
    coinIndex = sizing ? measures.indexOf(sizing.cells)
      : inStudio && !choseActor ? 0
      : Math.max(0, samples.findIndex((s) => s.key === chosen));
    buttons();
    if (focused) choices.children[coinIndex]?.focus({ preventScroll: true });
    showCoin();
  }
  chief.onclick = () => {
    const piece = samples[coinIndex];
    decorations.set(piece.id ?? piece.key,!leaderOf(piece));
    woodSound('seat', .14, 0, .35);
    updateCoins();
  };
  scaleCoin.onclick = () => {
    const { key, cells } = samples[coinIndex];
    choseActor = true;
    sizing = sizing ? null : { key, cells };
    if (trial) frame();
    updateCoins();
  };
  cunosDeMesa.retratos.addEventListener('cambio', updateCoins);
  function changeFinish(index) {
    cunosDeMesa.compare(isPlain(),index);
    showFinish();
    updateCoins();
  }
  compareCoin.onclick = () => changeFinish();
  if (coinSwitch) {
    coinSwitch.onclick = compareCoin.onclick;
    window.addEventListener('keydown', (e) => {
      if (!coinSwitch.isConnected || e.key.toLowerCase() !== 'b' || e.repeat || e.altKey || e.ctrlKey || e.metaKey ||
          e.defaultPrevented || document.querySelector('dialog[open]') ||
          e.target.closest?.('input,textarea,select,[contenteditable]') || enEstudioVelada) return;
      e.preventDefault();
      coinSwitch.click();
    });
  }
  flipCoin.onclick = () => {
    if (drag || pinch) return;
    turning = { start: performance.now(), from: attitude };
    queue();
  };
  dialog.addEventListener('keydown', (e) => {
    if (!isCoin || !detailed || e.altKey || e.ctrlKey || e.metaKey) return;
    if (cunosDeMesa.bestiario && !compareCoin.hidden && /^[1-5]$/.test(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) changeFinish(Number(e.key)-1);
      return;
    }
    const band = trialBand();
    if (band?.count && (e.key === 'PageDown' || e.key === 'PageUp')) {
      e.preventDefault();
      e.stopPropagation();
      rehearse(clamp(band.hp + (e.key === 'PageDown' ? -1 : 1),0,band.max));
      return;
    }
    const button = { b: compareCoin, v: flipCoin, j: chief }[e.key.toLowerCase()];
    if (!button || button.hidden) return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) button.click();
  });
  function resetPose() {
    turning = null;
    rewind();
    frame();
    if (isChest) {
      mallaDeCofre?.ensure(true)?.then(queue);
      upright(0.048, -0.29);
      chestTitle();
      return;
    }
    attitude = isCoin
      ? cunosDeMesa.bestiario
        ? turn(right, .125).mult(turn(up, -.016))
        : turn(right, trial ? .132 : -.16).mult(turn(up, -.12))
      : turn(down, 0.21)
          .mult(turn(right, -0.08))
          .mult(turn(look, -0.2))
          .mult(sample(index));
    if (isCoin) return showCoin();
    el('h2').textContent = 'd' + sides[index] + ' · ' + names[which(index)];
    queue();
  }
  function draw(g, i, q, x, y, size, large = false) {
    const type = sides[i],
      finish = which(i);
    if (
      !workshop?.die(
        g,
        type,
        q,
        size,
        x,
        y,
        finish,
        look,
        'normal',
        null,
        large
      )
    ) {
      drawPoly(
        g,
        type,
        q,
        size,
        x,
        y,
        finish,
        (v) => ({ x: v.x * size, y: (v.y * look.z - v.z * look.y) * size }),
        look
      );
    }
  }
  function drawCoinAt(g, piece, q, x, y, size, ring = 0) {
    const { role, image, cells } = piece;
    const sc = size / radius;
    function axis(v) {
      const a = q.vmult(v);
      return { x: a.x * sc, y: a.dot(down) * sc, z: (a.z * sc) / view.tile };
    }
    const f = {
      o: { x, y },
      a: axis(right),
      b: axis(vec(0, 1, 0)),
      up: axis(up),
    };
    f.o.x -= f.up.x * 0.08;
    f.o.y -= f.up.y * 0.08;
    if (
      !workshop?.coin(g, f, role, false, image, 0, {
        eye: look,
        basis: workshop.matrix(q),
        ring,
        cells,
        piece: sampleOf(piece),
        scale: sc,
      })
    ) {
      paintCoinMesh(g, f, role, false, image);
    }
  }
  function shadowAt(x, y, r) {
    ink.save();
    ink.translate(x + r*.09, y + r*.47);
    ink.scale(r * 1.12, r * 0.55);
    const shadow = ink.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    shadow.addColorStop(0, '#090905d9');
    shadow.addColorStop(0.52, '#0908068f');
    shadow.addColorStop(1, '#07090500');
    ink.fillStyle = shadow;
    ink.fillRect(-1, -1, 2, 2);
    ink.restore();
  }
  function drawStage() {
    queued = false;
    if (!dialog.open) return;
    workshop = orfebreria.expositor();
    const rect = sheet.getBoundingClientRect(),
      dpr = Math.min(2, devicePixelRatio || 1);
    const w = rect.width,
      h = rect.height;
    if (!w || !h) return;
    const a = Math.round(w * dpr),
      b = Math.round(h * dpr);
    if (sheet.width !== a) sheet.width = a;
    if (sheet.height !== b) sheet.height = b;
    ink.setTransform(dpr, 0, 0, dpr, 0, 0);
    ink.clearRect(0, 0, w, h);
    const {r,cx,cy,mateR,mateX,mateY} = coinFrame(w,h);
    if (cunosDeMesa.bestiario) {
      // En columna cada nombre pertenece a la ficha justo encima.
      const label = el('#talla-nombre').style;
      const stacked = mateR && mateY !== cy;
      label.top = stacked ? ((cy+r + mateY-mateR)/2) + 'px' : '';
      label.bottom = stacked ? 'auto' : '';
      label.transform = stacked ? 'translateY(-50%)' : '';
    }
    const px = cx + lens.x*r, py = cy + lens.y*r;
    shadowAt(px,py,r*lens.zoom);
    if (isChest) {
      const now = performance.now();
      const destination = openLid ? 1 : 0;
      const step = Math.min(74, now - lastFrame) / tiempoDeCofre();
      lastFrame = now;
      const byHand = !!drag?.arc;
      const previous = gate;
      // Al sujetar el cierre, su propia bisagra libera el saliente sin
      // levantar aún la tapa. Soltar o cancelar devuelve el control al gesto.
      const lifting = byHand && drag.release && !drag.pulled;
      if (lifting) gate = Math.min(soltarAldaba, gate + step);
      else if (!byHand)
        gate = quiet.matches
          ? destination
          : clamp(gate + (openLid ? step : -step), 0, 1);
      if (!byHand && previous !== gate && gate === destination)
        woodSound('seat', openLid ? 0.12 : 0.35, 0, 0.95);
      lock = lockAt(gate, w, h);
      const progress = aperturaDeCofre(gate);
      const loaded = workshop?.coffer(
        ink,
        attitude,
        look,
        cx,
        cy,
        r,
        progress,
        lens
      );
      if (
        (lifting && gate < soltarAldaba) ||
        (!byHand && gate !== destination) ||
        (!loaded && tries++ < 80)
      )
        queue();
    } else if (isCoin) {
      if (turning) {
        const t = quiet.matches ? 1 : clamp((performance.now() - turning.start) / 480, 0, 1);
        const angle = Math.PI * t * t * (3 - 2 * t);
        attitude = turning.from.mult(turn(vec(0, 1, 0), angle));
        if (t < 1) queue();
        else turning = null;
      }
      if (winding) {
        const t = quiet.matches ? 1 : clamp((performance.now() - winding.start) / 210, 0, 1);
        ringAngle = mix(winding.from, winding.end, 1 - (1 - t) ** 3);
        if (t < 1) queue();
        else winding = null;
      }
      const front = hasRing() && attitude.vmult(up).dot(look) >= frontDepth;
      if (front !== canWind) gripHint(front);
      if (mateR) {
        const x = px + (mateX-cx)*lens.zoom;
        const y = py + (mateY-cy)*lens.zoom;
        const s = mateR*lens.zoom;
        if (x + 1.25*s > 0 && y - 1.25*s < h) {
          shadowAt(x,y,s);
          drawCoinAt(ink, {role:'hero',image:portraits.hero,cells:.5}, attitude, x,y,s*.97);
          if (lens.zoom <= 1.03) {
            ink.save();
            ink.font = '600 ' + clamp(w*.033,11,16) + 'px "Cinzel de clase", Georgia, serif';
            ink.textAlign = 'center';
            ink.fillStyle = '#e6cb99';
            ink.fillText('Bran · ½', Math.max(x,39), Math.min(y+s+20, h-(mateY === cy ? 38 : 17)));
            ink.restore();
          }
        }
      }
      drawCoinAt(ink, samples[coinIndex], attitude, px, py, r * .97 * lens.zoom, ringAngle);
    } else draw(ink, index, attitude, cx, cy, r, true);
  }
  function queue() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(drawStage);
    }
  }
  function refresh() {
    const kind = isChest ? 'cofre' : isCoin ? 'peanas' : 'dados';
    dialog.dataset.familia = kind;
    drag = null;
    pinch = null;
    fingers.clear();
    lock = null;
    sheet.style.removeProperty('cursor');
    sheet.removeAttribute('data-aro');
    hint.textContent = closeUp()
      ? matchMedia('(pointer:coarse)').matches
        ? 'Separa dos dedos para acercar'
        : 'Rueda para acercar · Tira del cierre'
      : isChest
        ? 'Gira el cofre o tira del cierre'
        : 'Arrastra para girar';
    sheet.setAttribute(
      'aria-label',
      closeUp()
        ? 'Gira con las flechas. Tira del cierre o pulsa Intro. Acerca con la rueda, dos dedos o las teclas más y menos. Cero restaura la escala.'
        : isChest
          ? 'Gira el cofre con las flechas. Tira del cierre o pulsa Intro para abrir o cerrar.'
          : 'Gira la pieza arrastrando o usando las flechas'
    );
    modeButtons.forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.pieza === kind))
    );
    family.parentElement.hidden = isCoin || isChest;
    chief.hidden = true;
    scaleCoin.hidden = true;
    if (isChest) {
      choices.innerHTML = `
        <button type="button" id="talla-cenital">Desde arriba</button>
        <button type="button" id="talla-frente">De frente</button>
        <button type="button" id="talla-tapa" aria-expanded="false" aria-controls="talla-superficie">Abrir cofre</button>`;
      openLid = false;
      gate = 0;
      tries = 0;
      const face = (angle) => {
        frame();
        upright(angle, 0);
      };
      el('#talla-cenital').onclick = () => face(-Math.asin(look.y));
      el('#talla-frente').onclick = () => face(Math.acos(look.y) - 0.039);
      el('#talla-tapa').onclick = () => openChest(!openLid);
      return resetPose();
    }
    if (isCoin) {
      openStudio();
      samples = medallions();
      coinIndex = sizing ? measures.indexOf(sizing.cells) : Math.min(coinIndex, samples.length - 1);
      workshop = orfebreria.expositor();
      prepareCoins();
    }
    buttons();
    resetPose();
  }
  function buttons() {
    choices.replaceChildren();
    for (let i = 0; i < (isCoin ? samples.length : 6); i++) {
      const b = document.createElement('button');
      b.type = 'button';
      const mini = document.createElement('canvas');
      mini.width = mini.height = 128;
      const g = mini.getContext('2d');
      if (isCoin) {
        // Sólo en Tamaños. Las cinco miniaturas descansan en la misma línea.
        // Comprimir la escala para que aún se lea el retrato de la más pequeña.
        const r = sizing ? 35 + 6 * i : 54;
        const y = sizing ? 64 + (59 - r) * look.z : 64;
        drawCoinAt(g, samples[i], new C.Quaternion(), 64, y, r);
      } else draw(g, i, sample(i), 64, 64, 59);
      const label = isCoin ? inStudio && !sizing ? samples[i].name : samples[i].label || samples[i].name : 'd' + sides[i];
      const text = document.createElement('span');
      text.textContent = label;
      b.title = label;
      b.append(mini, text);
      b.setAttribute(
        'aria-pressed',
        String(i === (isCoin ? coinIndex : index))
      );
      b.addEventListener('click', () => {
        if (isCoin) {
          choseActor = true;
          coinIndex = i;
        }
        else index = i;
        for (const other of choices.children)
          other.setAttribute('aria-pressed', String(other === b));
        if (isCoin && sizing) {
          sizing.cells = samples[i].cells;
          if (trial) frame();
          showCoin();
        } else resetPose();
      });
      choices.append(b);
    }
  }
  channel.addEventListener('click', () => {
    if (!ready || document.body.dataset.sala !== 'juego') return;
    const showChest = !!orfebreria.expositor();
    el('[data-pieza="cofre"]').hidden = !showChest;
    if (!showChest) isChest = false;
    dialog.style.setProperty('--lana', 'url("/velada/nogal-de-mesa.webp")');
    dialog.showModal();
    refresh();
    sheet.focus({ preventScroll: true });
  });
  for (const b of modeButtons)
    b.addEventListener('click', () => {
      isCoin = b.dataset.pieza === 'peanas';
      isChest = b.dataset.pieza === 'cofre';
      refresh();
    });
  family.addEventListener('change', refresh);
  el('.talla-cerrar').addEventListener('click', () => dialog.close());
  el('.talla-origen').addEventListener('click', resetPose);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    rehearsal.clear();
    decorations.clear();
    drag = null;
    channel.focus({ preventScroll: true });
  });
  sheet.addEventListener(
    'wheel',
    (e) => {
      if (!closeUp() || e.ctrlKey || e.metaKey || drag) return;
      e.preventDefault();
      e.stopPropagation();
      const delta =
        e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 200 : 1);
      frame(lens.zoom * Math.exp(-delta * 0.0019), lens, localPoint(e));
    },
    { passive: false }
  );
  sheet.addEventListener('contextmenu', (e) => {
    if (closeUp() && lens.zoom > 1) e.preventDefault();
  });
  // En la lupa los dedos ya mueven la ficha mediante Pointer Events. Si
  // Chromium intenta continuar el arrastre, a veces se come el toque
  // siguiente en Centrar. Los botones mantienen su clic nativo.
  sheet.addEventListener('touchstart', (e) => {
    if (isCoin && e.cancelable) e.preventDefault();
  }, { passive: false });
  sheet.addEventListener('pointerdown', (e) => {
    turning = null;
    if (closeUp() && e.pointerType === 'touch') {
      if (fingers.size === 2) return;
      fingers.set(e.pointerId, localPoint(e));
      sheet.setPointerCapture(e.pointerId);
      if (fingers.size === 2) {
        if (drag?.ring) ringAngle = drag.ring.origin;
        pinch = { start: { ...lens }, from: centerAndSpread() };
        drag = null;
        sheet.style.cursor = '';
        return;
      }
    }
    const pan = closeUp() && lens.zoom > 1 && (e.button === 2 || e.shiftKey);
    if (!e.isPrimary || (e.button !== 0 && !pan)) return;
    sheet.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, rotation: attitude };
    sheet.style.cursor = 'grabbing';
    if (pan) {
      drag.pan = { start: { ...lens }, from: localPoint(e) };
      return;
    }
    const hit = ringPoint(e);
    if (onBand(hit)) {
      winding = null;
      drag.ring = { origin: ringAngle, last: hit.angle, time: e.timeStamp, speed: 0 };
      return;
    }
    if (atLock(e)) {
      const { width, height } = sheet.getBoundingClientRect();
      drag.arc = Array.from({ length: 49 }, (_, i) =>
        lockAt(i / 48, width, height)
      );
      drag.from = lock;
      if (lock.tip && gate === 0 && !quiet.matches) {
        lastFrame = performance.now();
        drag.release = true;
        queue();
      }
    }
  });
  sheet.addEventListener('pointermove', (e) => {
    if (fingers.has(e.pointerId)) {
      fingers.set(e.pointerId, localPoint(e));
      if (pinch) {
        const to = centerAndSpread();
        frame(
          (pinch.start.zoom * to.span) / pinch.from.span,
          pinch.start,
          pinch.from,
          to
        );
        return;
      }
    }
    if (!drag && isCoin && cunosDeMesa.bestiario && e.pointerType === 'mouse')
      sheet.style.cursor = touchLife(e) === null ? '' : 'pointer';
    if (!drag && isChest) sheet.style.cursor = atLock(e) ? 'pointer' : '';
    if (!drag && isCoin && canWind && e.pointerType === 'mouse')
      sheet.toggleAttribute('data-aro', onBand(ringPoint(e)));
    if (drag?.id !== e.pointerId) return;
    if (Math.hypot(e.clientX-drag.x, e.clientY-drag.y) > 6) drag.moved = true;
    if (drag.pan) {
      frame(drag.pan.start.zoom, drag.pan.start, drag.pan.from, localPoint(e));
      return;
    }
    if (drag.ring) {
      const hit = ringPoint(e);
      if (!hit) return;
      const spin = drag.ring;
      if (hit.r < .13) {
        spin.last = null;
        spin.speed = 0;
        return;
      }
      // Ángulo relativo para que atravesar el oeste no provoque un salto.
      const d = hit.angle - (spin.last ?? hit.angle);
      const delta = Math.atan2(Math.sin(d), Math.cos(d));
      ringAngle += delta;
      spin.speed = delta / Math.max(8, e.timeStamp - spin.time);
      spin.time = e.timeStamp;
      spin.last = hit.angle;
      queue();
      return;
    }
    if (drag.arc) {
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.pulled && Math.hypot(dx, dy) < 5) return;
      drag.pulled = true;
      // La mano sigue el arco real proyectado por el cierre de la tapa.
      // Así se puede agarrar incluso si se ha girado el modelo de costado.
      const x = drag.from.x + dx,
        y = drag.from.y + dy;
      let distance = Infinity,
        current = gate;
      for (let i = 1; i < drag.arc.length; i++) {
        const a = drag.arc[i - 1],
          b = drag.arc[i],
          u = b.x - a.x,
          v = b.y - a.y;
        const t = clamp(
          ((x - a.x) * u + (y - a.y) * v) / (u * u + v * v || 1),
          0,
          1
        );
        const d = (x - a.x - t * u) ** 2 + (y - a.y - t * v) ** 2;
        if (d < distance) {
          distance = d;
          current = (i - 1 + t) / (drag.arc.length - 1);
        }
      }
      gate = current;
      queue();
      return;
    }
    const k =
      3.8 / (Math.min(sheet.clientWidth, sheet.clientHeight) * lens.zoom);
    rotate((e.clientX - drag.x) * k, (e.clientY - drag.y) * k, drag.rotation);
  });
  sheet.addEventListener('pointercancel', (e) => {
    if (drag?.id !== e.pointerId) return;
    if (drag.ring) ringAngle = drag.ring.origin;
    if (!drag.arc) rotate(0, 0, drag.rotation);
  });
  sheet.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return;
    if (drag.ring) {
      const coast = quiet.matches || e.timeStamp - drag.ring.time > 65
        ? 0 : clamp(drag.ring.speed * 55, -.62, .62);
      windTo(ringAngle + coast);
      if (Math.abs(ringAngle - drag.ring.origin) > notch / 2)
        woodSound('seat', .14, 0, .35);
      return;
    }
    if (!drag.pan && !drag.moved && Math.hypot(e.clientX-drag.x, e.clientY-drag.y) <= 6) {
      const hp = touchLife(e);
      if (hp !== null) {
        attitude = drag.rotation;
        rehearse(hp);
      }
    }
    if (!drag.arc) return;
    const next = drag.pulled ? gate > 0.5 : !openLid;
    drag = null;
    sheet.style.cursor = '';
    openChest(next);
  });
  sheet.addEventListener('lostpointercapture', (e) => {
    if (fingers.delete(e.pointerId) && pinch) {
      pinch = null;
      // Al levantar un dedo el otro queda en reposo. Así el pellizco no
      // abre una tapa ni provoca un tirón en el último fotograma.
      queue();
    }
    if (drag?.id !== e.pointerId) return;
    const interrupted = !!drag.arc;
    drag = null;
    sheet.style.cursor = '';
    sheet.removeAttribute('data-aro');
    if (interrupted) queue();
  });
  sheet.addEventListener('keydown', (e) => {
    if (
      closeUp() &&
      !e.ctrlKey &&
      !e.metaKey &&
      ['+', '=', '-', '0'].includes(e.key)
    ) {
      e.preventDefault();
      e.stopPropagation();
      if (!drag)
        frame(
          e.key === '0' ? 1 : lens.zoom * (e.key === '-' ? 0.8 : 1.25),
          lens,
          { x: 0, y: 0 }
        );
      return;
    }
    if (isChest && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat && !drag) openChest(!openLid);
      return;
    }
    if (!e.key.startsWith('Arrow')) return;
    if (hasRing() && e.shiftKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      e.stopPropagation();
      if (!drag) windTo((winding?.end ?? ringAngle) + (e.key === 'ArrowRight' ? notch : -notch));
      return;
    }
    turning = null;
    e.preventDefault();
    e.stopPropagation();
    rotate(
      0.18 * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')),
      0.18 * ((e.key === 'ArrowDown') - (e.key === 'ArrowUp'))
    );
  });
  new ResizeObserver(queue).observe(sheet);
  return () => {
    const url = new URL(location.href);
    const target = url.searchParams.get('talla');
    if (!target || document.body.dataset.sala !== 'juego') return;
    const id = sides.findIndex((n) => target === 'd' + n);
    if (id === -1 && target !== 'bran' && target !== 'peanas' && target !== 'cofre') return;
    isCoin = target === 'bran' || target === 'peanas';
    isChest = target === 'cofre';
    if (id !== -1) index = id;
    const cells = Number(url.searchParams.get('huella'));
    if (isCoin && measures.includes(cells)) {
      sizing = { cells };
      url.searchParams.delete('huella');
    }
    url.searchParams.delete('talla');
    history.replaceState(null, '', url);
    channel.click();
  };
})();
