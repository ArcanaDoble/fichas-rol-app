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
  };
})();

const abrirDetalleInicial = (() => {
  const { channel } = orfebreria;
  let workshop;
  const dialog = document.createElement('dialog');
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
        <small>Arrastra para girar</small>
        <button type="button" class="talla-origen">Centrar</button>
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
  let isCoin = false,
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
  // La lupa acompaña la talla B1, también al compararla con el modelo anterior.
  // El radio normalizado mantiene el encuadre al girar el móvil.
  const radius = (w, h) => Math.min(w * 0.544, h * 0.551);
  const lens = { zoom: 1, x: 0, y: 0 };
  const fingers = new Map();
  let pinch = null;
  mallaDeCofre?.deferWhile(
    () => dialog.open && isChest && (drag || pinch || gate !== Number(openLid))
  );
  const closeUp = () => isChest && usarTallaB1;
  function localPoint(e) {
    const r = sheet.getBoundingClientRect();
    const unit = radius(r.width, r.height);
    return {
      x: (e.clientX - r.left - r.width * 0.5) / unit,
      y: (e.clientY - r.top - r.height * 0.473) / unit,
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
  function lockAt(g, w, h) {
    const pose = escenografiaVelada.arca.pose(aperturaDeCofre(g), attitude);
    const r = radius(w, h);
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
  function medallions() {
    const known = new Set(),
      out = [];
    for (const a of direccion.estado?.actors || []) {
      if (a.hidden || a.defeated || known.has(a.art)) continue;
      const image = peanasDirigidas.imageFor(a);
      if (!image) continue;
      known.add(a.art);
      out.push({
        role: a.kind === 'hero' ? 'hero' : 'foe',
        image,
        name: a.name,
      });
    }
    return out.length
      ? out
      : [{ role: 'hero', image: portraits.hero, name: 'Bran' }];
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
  function resetPose() {
    frame();
    if (isChest) {
      mallaDeCofre?.ensure(true)?.then(queue);
      upright(0.048, -0.29);
      chestTitle();
      return;
    }
    attitude = isCoin
      ? turn(right, -0.16).mult(turn(up, -0.12))
      : turn(down, 0.21)
          .mult(turn(right, -0.08))
          .mult(turn(look, -0.2))
          .mult(sample(index));
    const label = isCoin
      ? samples[coinIndex].name
      : 'd' + sides[index] + ' · ' + names[which(index)];
    el('h2').textContent = label;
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
  function drawCoinAt(g, i, q, x, y, size) {
    const sc = size / radius,
      { role, image } = samples[i];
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
        scale: sc,
      })
    ) {
      paintCoinMesh(g, f, role, false, image);
    }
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
    const r = isChest ? radius(w, h) : Math.min(w * 0.387, h * 0.43),
      cx = w * 0.5,
      cy = h * 0.473;
    ink.save();
    ink.translate(
      cx + lens.x * r + r * lens.zoom * 0.09,
      cy + lens.y * r + r * lens.zoom * 0.47
    );
    ink.scale(lens.zoom, lens.zoom);
    ink.scale(r * 1.12, r * 0.55);
    const shadow = ink.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    shadow.addColorStop(0, '#090905d9');
    shadow.addColorStop(0.52, '#0908068f');
    shadow.addColorStop(1, '#07090500');
    ink.fillStyle = shadow;
    ink.fillRect(-1, -1, 2, 2);
    ink.restore();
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
    } else if (isCoin) drawCoinAt(ink, coinIndex, attitude, cx, cy, r * 0.97);
    else draw(ink, index, attitude, cx, cy, r, true);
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
    el('.talla-pie small').textContent = closeUp()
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
      samples = medallions();
      coinIndex = Math.min(coinIndex, samples.length - 1);
    }
    choices.replaceChildren();
    for (let i = 0; i < (isCoin ? samples.length : 6); i++) {
      const b = document.createElement('button');
      b.type = 'button';
      const mini = document.createElement('canvas');
      mini.width = mini.height = 128;
      const g = mini.getContext('2d');
      if (isCoin) drawCoinAt(g, i, new C.Quaternion(), 64, 64, 54);
      else draw(g, i, sample(i), 64, 64, 59);
      const label = isCoin ? samples[i].name : 'd' + sides[i];
      const text = document.createElement('span');
      text.textContent = label;
      b.title = label;
      b.append(mini, text);
      b.setAttribute(
        'aria-pressed',
        String(i === (isCoin ? coinIndex : index))
      );
      b.addEventListener('click', () => {
        if (isCoin) coinIndex = i;
        else index = i;
        for (const other of choices.children)
          other.setAttribute('aria-pressed', String(other === b));
        resetPose();
      });
      choices.append(b);
    }
    resetPose();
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
  sheet.addEventListener('pointerdown', (e) => {
    if (closeUp() && e.pointerType === 'touch') {
      if (fingers.size === 2) return;
      fingers.set(e.pointerId, localPoint(e));
      sheet.setPointerCapture(e.pointerId);
      if (fingers.size === 2) {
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
    if (!drag && isChest) sheet.style.cursor = atLock(e) ? 'pointer' : '';
    if (drag?.id !== e.pointerId) return;
    if (drag.pan) {
      frame(drag.pan.start.zoom, drag.pan.start, drag.pan.from, localPoint(e));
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
    if (drag?.id === e.pointerId && !drag.arc) rotate(0, 0, drag.rotation);
  });
  sheet.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId || !drag.arc) return;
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
    if (id === -1 && target !== 'bran' && target !== 'cofre') return;
    isCoin = target === 'bran';
    isChest = target === 'cofre';
    if (id !== -1) index = id;
    url.searchParams.delete('talla');
    history.replaceState(null, '', url);
    channel.click();
  };
})();
