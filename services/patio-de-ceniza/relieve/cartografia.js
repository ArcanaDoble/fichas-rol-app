// Tanto la impresión en lienzo como el muestreo en tridimensional usan la
// misma caja en unidades del mapa antes de orientarla para cada puesto.
function encajeIlustracion(imagen, scene) {
  let width = columns,
    height = rows;
  if (
    scene.backgroundNative &&
    ['contain', 'cover'].includes(scene.backgroundFit)
  ) {
    const sx = columns / imagen.width,
      sy = rows / imagen.height;
    const k =
      scene.backgroundFit === 'cover' ? Math.max(sx, sy) : Math.min(sx, sy);
    width = imagen.width * k;
    height = imagen.height * k;
  }
  return { imagen, width, height };
}

// En las láminas la hendidura sigue el corte de cada losa sin duplicar la imagen.
// Todas las distancias se expresan en unidades de tablero, incluida la vista vertical.
function juntasDeMapa(g, s, cols, rows) {
  if (reglaDeCanto.preview) return;
  g.save();
  g.beginPath();
  g.rect(0, 0, cols * s, rows * s);
  g.clip();
  const seams = new Path2D();
  for (let col = 0; col <= cols; col++) {
    seams.moveTo(col * s, 0);
    seams.lineTo(col * s, rows * s);
  }
  for (let row = 0; row <= rows; row++) {
    seams.moveTo(0, row * s);
    seams.lineTo(cols * s, row * s);
  }
  for (const [displacement, width, tint] of [
    [0.012, 0.009, '#fff2be55'],
    [-0.011, 0.019, '#111a1938'],
    [0, 0.013, '#1c1a17ab'],
  ]) {
    g.save();
    g.translate(displacement * s, displacement * s);
    g.strokeStyle = tint;
    g.lineWidth = width * s;
    g.stroke(seams);
    g.restore();
  }
  for (let j = 1; j < rows; j++)
    for (let i = 1; i < cols; i++) {
      const x = i * s,
        y = j * s;
      diamond(g, x, y, s * 0.028, '#28221b91');
      diamond(g, x, y, s * 0.017, '#eee0aba8');
    }
  g.restore();
}

// Cada losa conserva una única altura, compartida por su mármol, las marcas,
// los biseles y la sombra. La textura del mapa no se recorta ni se estira.
const relieveLosas = (() => {
  const stride = ladoMaximo,
    level = 0.0625;
  const heights = new Uint8Array(stride * stride),
    wanted = new Uint8Array(heights.length);
  const signal = new Uint8Array(4 * heights.length);
  let version = 0,
    stamp = '',
    last = 0,
    moving = false,
    collecting = false;
  function mark(a, n = 1, enemy = false) {
    n = Math.max(1, Math.floor(n));
    if (!a || !valid(a) || !valid({ x: a.x + n - 1, y: a.y + n - 1 })) return;
    const c = volumen.mesa({ x: a.x + (n - 1) * 0.5, y: a.y + (n - 1) * 0.5 });
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const k = (c.y - n * 0.5 + j) * stride + (c.x - n * 0.5 + i),
          u = 4 * k;
        const span = n + (enemy ? 32 : 0);
        if (
          signal[u + 1] !== i ||
          signal[u + 2] !== j ||
          signal[u + 3] !== span
        )
          version++;
        signal[u + 1] = i;
        signal[u + 2] = j;
        signal[u + 3] = span;
        wanted[k] = 255;
      }
  }
  function begin(items, targets, preview) {
    const key = [
      direccion.estado?.scene?.instance,
      view.cols,
      view.rows,
      view.portrait,
      preview,
    ].join('/');
    if (stamp !== key) {
      heights.fill(0);
      signal.fill(0);
      version++;
      stamp = key;
    }
    wanted.fill(0);
    collecting = !preview;
    if (preview) return;
    for (const a of targets) mark(a, a.size);
    if (muestrario.point) mark(muestrario.point);
    // Los gestos del cuaderno usan las mismas alturas, aunque no haya
    // rótulos ni zonas que requieran actualizar la tinta de toda la mesa.
    const b = direccion.destinoDeHerramienta?.();
    if (b)
      mark(
        b,
        b.intent?.op === 'spawn' ? b.intent.fields?.size : 1,
        b.intent?.op === 'attack'
      );
    for (const item of items)
      if (item.pawnFace && item.body.grip && !item.body.enMano) {
        const a = direccion.estado.actors.find((a) => a.id === item.key);
        if (a) mark(a, a.size);
      }
  }
  function finish() {
    collecting = false;
    // Un dibujo lento también debe alcanzar el tope a tiempo. En el primer
    // fotograma se descuenta el tiempo en reposo anterior al gesto.
    const now = performance.now(),
      dt = clamp(now - last, 1, moving ? 180 : 25);
    last = now;
    moving = false;
    let changed = false;
    const rise = 1 - Math.exp(-dt / 32),
      fall = 1 - Math.exp(-dt / 45);
    for (let i = 0; i < heights.length; i++) {
      const a = heights[i],
        b = wanted[i];
      if (a === b) continue;
      const k = b ? rise : fall;
      let next = reduced.matches ? b : Math.round(mix(a, b, k));
      if (next === a) next += Math.sign(b - a);
      heights[i] = signal[4 * i] = next;
      if (next !== b) moving = true;
      changed = true;
    }
    if (changed) version++;
  }
  function at(p, footprint = 0) {
    if (p.x < 0 || p.y < 0 || p.x >= view.cols || p.y >= view.rows) return 0;
    const guia = canteria?.guia;
    if (guia) {
      // La peana sigue siendo redonda sobre los peldaños provisionales.
      const cell = { x: p.x / guia.x, y: p.y / guia.y };
      return relieveDeZonas.at(cell, footprint / Math.min(guia.x, guia.y));
    }
    return (
      (heights[Math.floor(p.x) + stride * Math.floor(p.y)] * level) / 255 +
      relieveDeZonas.at(p, footprint) +
      (globalThis.velasDeMesa?.cota(p) ?? 0)
    );
  }
  function contact(p) {
    const height = at(p);
    return height ? vec(p.x, p.y, p.z + height) : p;
  }
  return {
    begin,
    finish,
    signal,
    stride,
    level,
    at,
    contact,
    add: (a, n, enemy) => {
      if (collecting) mark(a, n, enemy);
    },
    get moving() {
      return moving;
    },
    get version() {
      return version;
    },
    summary: () =>
      Array.from(heights.entries())
        .filter(([, h]) => h)
        .map(([i, h]) => ({
          col: i % stride,
          fila: Math.floor(i / stride),
          altura: (h * level) / 255,
        })),
  };
})();

// La sombra circular de la peana descubre una luna de nácar. El juego con
// WebGL la integra en el material de la piedra. Aquí queda la estampa de reserva.
paintDestination = function (anchor, size = 1, enemy = false) {
  const n = Math.max(1, size);
  if (!valid(anchor) || !valid({ x: anchor.x + n - 1, y: anchor.y + n - 1 }))
    return;
  if (camaraLibre.volumen) {
    relieveLosas.add(anchor, n, enemy);
    return;
  }
  const c = project(anchor.x + (n - 1) / 2, anchor.y + (n - 1) / 2),
    s = view.tile * n;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(s, s * view.q);
  ctx.beginPath();
  ctx.arc(0, 0, 0.406, 0, tau);
  ctx.clip();
  ctx.beginPath();
  ctx.rect(-0.5, -0.5, 1, 1);
  ctx.arc(0.063, -0.104, 0.406, 0, tau);
  ctx.clip('evenodd');
  ctx.fillStyle = tallerNogal.blend(
    ctx,
    -0.4,
    -0.14,
    0.28,
    0.38,
    enemy
      ? ['#882e2859', '#ffd8bd', '#ac373d66']
      : ['#4ba2a657', '#d2f3eda8', '#f4f9e7', '#56a5a966']
  );
  ctx.fillRect(-0.5, -0.5, 1, 1);
  ctx.restore();
};
targetCell = (p, enemy = false) => paintDestination(p, 1, enemy);

// La caja de la brújula muerde el listón norte. La placa y la aguja se
// reutilizan como piel del herraje en el recorrido alrededor de la mesa.
const brujulaDeMesa = (() => {
  const key = $('regla-abrir'),
    pliego = $('regla-pliego'),
    base = document.createElement('canvas'),
    needle = document.createElement('canvas');
  const W = 178,
    H = 50,
    dial = { x: 26, y: 25, r: 22 };
  const { blend, brass, rivet } = tallerNogal;
  let stamp = '';
  function ink(sheet) {
    sheet.width = W * 4;
    sheet.height = H * 4;
    const g = sheet.getContext('2d');
    g.scale(4, 4);
    return g;
  }
  // La regleta usa el canto interior de la madera. El instrumento se pliega
  // en esa regleta, con el limbo y el eje torneados sobre el primer alojamiento.
  const plate = [
    [19, 12],
    [39, 12],
    [48, 7],
    [151, 7],
    [158, 12],
    [166, 13],
    [174, 21],
    [174, 31],
    [166, 39],
    [158, 40],
    [151, 45],
    [48, 45],
    [39, 40],
    [19, 40],
  ];
  const enamel =
    'M36 15 H44 L50 10.4 H150 L157.5 16 V36 L150 41.6 H50 L44 37 H36Z';
  const display = [
    [107, 17.1],
    [110.2, 14],
    [148.3, 14],
    [153.4, 18.3],
    [153.4, 33.7],
    [148.3, 38],
    [110.2, 38],
    [107, 34.9],
  ];
  function body(g) {
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const p = new Path2D();
    for (const a of plate) p.lineTo(...a);
    p.closePath();
    g.strokeStyle = '#1f1008';
    g.lineWidth = 1.6;
    g.stroke(p);
    g.clip(p);
    g.fillStyle = '#522d18';
    g.fill(p);
    if (deskWalnut) paintJoineryStock(g, 16, 5, 160, 43);
    g.fillStyle = blend(g, 44, 7, 44, 46, [
      '#ffcf803d',
      '#613a2080',
      '#150c0879',
      '#110a05a1',
      '#9d6c3a9c',
    ]);
    g.fillRect(0, 0, W, H);
    g.strokeStyle = blend(g, 0, 10, 167, 47, brass);
    g.lineWidth = 2.3;
    g.stroke(p);
    const bar = new Path2D(enamel);
    g.strokeStyle = '#1a0d04';
    g.lineWidth = 3.64;
    g.stroke(bar);
    g.fillStyle = blend(g, 56, 10, 58, 43, [
      '#0d1919',
      '#29423a',
      '#203930',
      '#12221f',
    ]);
    g.fill(bar);
    g.strokeStyle = blend(g, 40, 34, 136, 18, brass);
    g.lineWidth = 1.01;
    g.stroke(bar);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '600 16.8px "Cinzel de clase",Georgia,serif';
    g.fillStyle = '#140d06';
    g.fillText('Mapa', 76.8, 27.75, 50);
    g.fillStyle = blend(g, 68, 16, 70, 37, ['#d5a967', '#fff1c1', '#e6c480']);
    g.fillText('Mapa', 76.8, 26.65, 50);
    const window = new Path2D();
    for (const a of display) window.lineTo(...a);
    window.closePath();
    g.strokeStyle = '#090c0a';
    g.lineWidth = 3.6;
    g.stroke(window);
    g.strokeStyle = blend(g, 105, 14, 150, 38, brass);
    g.lineWidth = 2.24;
    g.stroke(window);
    g.save();
    g.clip(window);
    g.fillStyle = blend(g, 112, 14, 112, 38, [
      [0, '#614226'],
      [0.11, '#aa8758'],
      [0.32, '#dec18d'],
      [0.55, '#eed5a2'],
      [0.87, '#d7b783'],
      [1, '#8e683b'],
    ]);
    g.fillRect(106, 14, 50, 24);
    for (let i = 0; i < 33; i++) {
      const n = 14 + mineral(i, 94) * 24;
      line(g, 107, n, 154, n, '#91562920', 0.16);
    }
    const size = reglaDeCanto.size;
    g.font = 'bold 13.8px Georgia,serif';
    g.fillStyle = '#f8eaca';
    g.fillText(size, 129.6, 27.26, 40);
    g.fillStyle = '#292618';
    g.fillText(size, 129.6, 26.2, 40);
    g.restore();
    // Una sola espiga en el extremo de la llave. La guarda de la derecha
    // prolonga la silueta del propio listón y cubre la testa de la madera.
    const tip = new Path2D(
      'M155.3 11 L165 13L173.1 21V31L165 39L155.3 41 L159.4 36.2V15.8Z'
    );
    g.fillStyle = blend(g, 155, 11, 166, 42, brass);
    g.fill(tip);
    const inset = new Path2D(
      'M161.3 16.3L165 17.6L170.6 22.2V29.8L165 34.4L161.3 35.8Z'
    );
    g.fillStyle = '#3d2c19';
    g.fill(inset);
    g.strokeStyle = '#876438';
    g.lineWidth = 0.8;
    g.stroke(inset);
    rivet(g, 165.2, 26, 3.54, true);
    g.restore();
    g.save();
    g.translate(dial.x, dial.y);
    floorDisc(g, 0, 0, 23.5, '#130d07');
    floorDisc(g, 0, 0, 22.9, blend(g, -18, -17, 13, 16, brass));
    for (let i = 0; i < 80; i++) {
      g.save();
      g.rotate((i * tau) / 80);
      line(g, 0, -22.3, 0, -20, '#462c1dd1', 0.58);
      g.restore();
    }
    floorDisc(g, 0, 0, 20, '#1c130a');
    ring(g, 19, '#e0c58d', 1.22);
    floorDisc(
      g,
      0,
      0,
      17.8,
      blend(g, -10, -15, 14, 16, ['#18221f', '#32463e', '#162520'])
    );
    for (let j = 0; j < 32; j++) {
      g.save();
      g.rotate((j * tau) / 32);
      line(
        g,
        0,
        -17.4,
        0,
        j % 4 ? -15.7 : -13.6,
        '#eed899',
        j % 4 ? 0.53 : 1.04
      );
      g.restore();
    }
    for (let j = 0; j < 8; j++) {
      g.save();
      g.rotate((j * tau) / 8);
      polygon(g, [
        [-3, -2],
        [0, j % 2 ? -8 : -13],
        [3, -2],
      ]);
      g.fillStyle = '#bba47291';
      g.fill();
      g.restore();
    }
    g.restore();
  }
  let angle = 0.36,
    from = 0.36,
    to = 0.36,
    since = 0,
    over = false,
    raf = 0;
  function turn(now) {
    const t = reduced.matches ? 1 : clamp((now - since) / 315, 0, 1);
    angle = mix(from, to, 1 - (1 - t) ** 3 * Math.cos(t * 5.7));
    visualDirty = true;
    raf = t >= 1 ? 0 : requestAnimationFrame(turn);
  }
  function follow(inside = over) {
    over = inside;
    const goal = !pliego.hidden
      ? Math.PI
      : over || key.matches(':focus-visible')
        ? 0
        : 0.36;
    if (goal === to) return;
    from = angle;
    to = goal;
    since = performance.now();
    if (!raf) raf = requestAnimationFrame(turn);
  }
  key.addEventListener('pointerenter', () => follow(true));
  for (const name of ['pointerleave', 'blur'])
    key.addEventListener(name, () => follow(false));
  key.addEventListener('focus', () => follow());
  new MutationObserver(() => {
    follow();
    visualDirty = true;
  }).observe(key, { attributes: true, attributeFilter: ['aria-expanded'] });
  function pointer(g) {
    g.save();
    g.translate(dial.x, dial.y);
    g.rotate(0.36);
    for (let j = 0; j < 2; j++) {
      g.rotate(Math.PI);
      polygon(g, [
        [-4, 0],
        [0, -17],
        [4, 0],
        [0, 2],
      ]);
      g.strokeStyle = '#18120b';
      g.lineWidth = 1.1;
      g.stroke();
      g.fillStyle = j ? '#fbe5a9' : '#c3683c';
      g.fill();
      polygon(g, [
        [0, 0],
        [0, -17],
        [4, 0],
      ]);
      g.fillStyle = j ? '#b2935a' : '#773719';
      g.fill();
    }
    rivet(g, 0, 0, 3.4);
    g.restore();
  }
  function update() {
    const next = [reglaDeCanto.size, !!deskWalnut, document.fonts.status].join(
      '/'
    );
    if (stamp === next) return;
    stamp = next;
    body(ink(base));
    pointer(ink(needle));
    key.title = 'Cartografía · ' + columns + ' × ' + rows + ' (M)';
  }
  function rect() {
    if (canteria?.controls && camaraLibre.volumen) {
      const alojamiento = relojeriaDeMesa.cajaMapa();
      if (alojamiento) return alojamiento;
    }
    const s = view.tile,
      u = clamp(s / 131, 0.78, 1.34);
    const zoom = camaraLibre.activa ? 1 : Math.max(1, camaraMapa?.scale || 1);
    const w = Math.min(
        W * u,
        (view.cols + 0.14) * s,
        view.w <= 620 ? Math.max(92, view.w - 187) : Infinity,
        Math.min(308, Math.max(128, view.w * 0.37)) / zoom
      ),
      h = w * (H / W) * view.q;
    const end = view.left + view.cols * s;
    // Comparar en la misma proyección que usa la chapa. El canto puede
    // llegar a la cabecera incluso con la losa original lejos de ella.
    let stop = end - Math.max(0.54, 1.61 * tallerNogal.rim) * s;
    const seam =
      view.top -
      0.021 * s * view.q -
      s * view.lift * (tallerNogal.height + 0.012);
    const tool =
      $('consultar-vision')?.hidden === false
        ? $('consultar-vision')
        : $('orbitar')?.hidden
          ? $('tallas')
          : $('orbitar');
    const screen = camaraMapa?.screen || ((p) => p);
    const inverse = camaraMapa?.table || ((p) => p);
    if (
      !camaraLibre.activa &&
      // Si toda la placa ha salido por la derecha al ampliar, se debe
      // quedar junto a su esquina, sin saltar al extremo opuesto del mapa.
      screen({ x: stop - w, y: seam }).x < view.w &&
      screen({ x: 0, y: seam - h * 1.16 }).y < 54 &&
      screen({ x: 0, y: seam + 0.2 * h }).y > -3
    ) {
      for (const node of [tool, $('folio-abrir')]) {
        const b = node?.getBoundingClientRect();
        if (!b?.width || b.top > 60) continue;
        const edge = rawBoardPoint(b.left - 10, b.bottom);
        if (screen({ x: 0, y: seam - h * 1.16 }).y < edge.y + 5)
          stop = Math.min(stop, inverse(edge).x);
      }
    }
    const pad = 0.48 * s;
    const min = view.w <= 620 ? 75 : 0;
    const x = Math.max(
      min,
      Math.min(
        end - w,
        Math.max(view.left + Math.min(pad, (view.cols * s - w) * 0.5), stop - w)
      )
    );
    return {
      x,
      y:
        view.top -
        h -
        0.021 * s * view.q -
        s * view.lift * (tallerNogal.height + 0.012),
      w,
      h,
    };
  }
  // El bastidor tiene su propio punto de apoyo al abrir el atlas. La rueda
  // sigue cambiando la escala. En el último tramo se amplía respecto al
  // gozne para que el pliego siga entero y los pasadores sigan en el nogal.
  function encajarCanto(k, projectScreen) {
    const carta = encuadre();
    if (!carta?.flap) return;
    // Al calcar la ilustración el punto bajo la rueda debe permanecer quieto.
    // Si el canto sale del área de trabajo, el estuche se apoya en el lateral.
    if (pliego.hasAttribute('data-paisaje') && k > carta.scale * 1.025) return;
    const { left, top, tile, cols, rows, q, height, w } = view;
    const { rim } = tallerNogal;
    const p = projectScreen({ x: left + (cols + rim) * tile, y: top });
    const right = w - carta.width - 18 - 12;
    const width = (cols + 2 * rim) * tile * k;
    const reference = carta.x - 12;
    const x = clamp(
      reference + width * (1 - carta.scale / k) * 0.5,
      Math.min(right, width + 15),
      right
    );
    const extent = rows * q * tile * k;
    const safeTop = 52 + rim * tile * k * q;
    const lower = Math.max(
      105 + Math.min(115, extent * 0.5) - extent,
      Math.min(safeTop, height - safeTop - extent)
    );
    const y = clamp(
      p.y,
      lower,
      Math.max(
        lower,
        Math.min(height - 90, height - 18 - Math.min(extent, height * 0.46))
      )
    );
    if (Math.abs(x - p.x) + Math.abs(y - p.y) < 0.001) return;
    const off = camaraMapa.offset;
    off.x += x - p.x;
    off.y += y - p.y;
    // Los contactos HTML y los cuerpos de la cámara comparten el ajuste.
    $('material-de-mesa').style.transform =
      'matrix(' + [k, 0, 0, k, off.x, off.y].join(',') + ')';
  }
  function place(button, projectScreen) {
    update();
    const r = rect(),
      k = camaraMapa?.scale || 1;
    if (!pliego.hidden) encajarCanto(k, projectScreen);
    situarContacto(button,r,projectScreen,k);
  }
  function situarContacto(button,r,projectScreen,k) {
    const p = projectScreen(r);
    const w = r.w * k,
      h = r.h * k;
    Object.assign(button.style, {
      left: p.x + 'px',
      top: p.y + h + (canteria?.controls ? Math.max(0,44-h)*.5 : 0) + 'px',
      width: w + 'px',
      height: Math.max(h, 44) + 'px',
    });
    button.style.setProperty('--instrumento', h + 'px');
  }
  function encuadre() {
    if (
      pliego.hidden ||
      $('regla-tablero').hidden ||
      !view.tile ||
      !camaraLibre.volumen ||
      camaraLibre.activa
    )
      return null;
    const { w, height: h, left, top, tile, rows, cols, q } = view;
    const lado = h <= 535 && w >= 464;
    const pw = pliego.offsetWidth,
      ph = pliego.offsetHeight;
    // En media pantalla la caja puede ocupar más de la mitad del mapa.
    // Elegir el eje que conserva el mayor tamaño de loseta en el ensayo.
    const stackChest = practicaDoble && pliego.hasAttribute('data-botin') &&
      (h - ph - 150) / (rows * q) > (w - pw - 92) / cols;
    const abajo = !lado && (stackChest || w <= 680 || (w <= 920 && left < 43));
    if (pliego.hasAttribute('data-plegado')) {
      // Solo reservar la sección ocupada por el canto. En vertical queda
      // bajo el tablero y en apaisado al alcance del pulgar derecho.
      const side = pw < ph;
      const areaX = side ? w - pw - 19 : w;
      const areaY = side ? h : h - ph - 22;
      const start = w <= 480 ? 74 : 58;
      const rim = tallerNogal.rim;
      const k = clamp(
        Math.min(
          (areaX - 26) / ((cols + 2 * rim) * tile),
          (areaY - start - 22) / ((rows + 2 * rim) * tile * q)
        ),
        0.18,
        3
      );
      const ox = (areaX - cols * tile * k) / 2;
      const oy = start + (areaY - start - rows * q * tile * k) / 2;
      return {
        x: side ? w - pw - 12 : (w - pw) * 0.5,
        y: side
          ? Math.max(8, Math.min(h - ph - 16, (h - ph + 44) * 0.5))
          : h - ph - 17,
        scale: k,
        offset: { x: ox - left * k, y: oy - top * k },
      };
    }
    if (!lado && !abajo) {
      const border = tallerNogal.rim * tile;
      const minLeft = w > 900 ? 119 : 62;
      const gap = 12;
      const maxRight = w - pw - 18;
      const k = Math.min(
        1,
        (maxRight - gap - minLeft) / (cols * tile + 2 * border)
      );
      const screenW = cols * tile * k;
      const tray = Math.min(
        3.96 * tile,
        w - left - cols * tile - border - tile * 0.167
      );
      const shelf =
        tray < tile * 2.7
          ? 0
          : Math.max(
              left + cols * tile + border + tile * 0.077,
              frameLayout
                ? frameLayout.matX + frameLayout.width + tile * 0.18
                : 0
            ) +
            tray -
            left;
      const margin = frameLayout ? Math.max(0, left - frameLayout.matX) : 0;
      const ox = Math.max(
        minLeft,
        margin * k + 14,
        Math.min(
          left,
          maxRight - gap - screenW - border * k,
          w - 11 - shelf * k
        )
      );
      const oy = top + Math.min(6, (1 - k) * 90);
      const x = Math.min(maxRight, ox + screenW + border * k + gap);
      const y = clamp(oy - border * k, 105, h - ph - 15);
      return {
        x,
        y,
        scale: k,
        offset: { x: ox - left * k, y: oy - top * k },
        flap: true,
        width: pw,
        height: ph,
      };
    }
    const y = lado
      ? clamp((h + 30 - ph) * 0.5, 8, Math.max(8, h - ph - 15))
      : h - ph - 17;
    const x = lado ? w - pw - 13 : (w - pw) * 0.5;
    const areaX = lado ? x - 7 : w,
      areaY = lado ? h : y;
    const cw = tile * cols,
      ch = tile * rows * q;
    // Los dos cilindros tienen un radio físico y un blanco táctil de 44 px.
    // El margen contempla también el saliente de la cantonera opuesta.
    const compact =
      !lado &&
      h < 720 &&
      (pliego.hasAttribute('data-paisaje') || !$('regla-escala').hidden);
    const k = clamp(
      Math.min(
        (areaX - (compact ? 58 : 78)) / cw,
        (areaY - (compact ? 104 : 133)) / ch
      ),
      0.18,
      lado ? 1.18 : 1.26
    );
    const ox = (compact ? 0 : 12) + (areaX - cw * k) * 0.5;
    const oy = Math.max(
      compact ? 68 : 79,
      (compact ? 18 : 24) + (areaY - ch * k) * 0.5
    );
    return { x, y, scale: k, offset: { x: ox - left * k, y: oy - top * k } };
  }
  function orbitAtlas() {
    if (pliego.hidden || $('regla-tablero').hidden || !camaraLibre.activa)
      return null;
    const w = pliego.offsetWidth,
      h = pliego.offsetHeight;
    const top = view.w < 680 ? 102 : 60;
    const side = pliego.hasAttribute('data-plegado')
      ? w < h
      : view.w - w >
        Math.max(164, Math.min(372, (view.height - top - h) * 0.75));
    const x = side ? view.w - w - 17 : (view.w - w) * 0.5;
    const y = side
      ? clamp(
          (view.height - h + top) * 0.5,
          top,
          Math.max(7, view.height - h - 16)
        )
      : Math.max(7, view.height - h - 14);
    return {
      x,
      y,
      area: {
        x: 14,
        y: top,
        w: Math.max(94, (side ? x - 15 : view.w) - 28),
        h: Math.max(96, (side ? view.height : y) - top - 18),
      },
    };
  }
  function bind(panel, button) {
    const edge = 7,
      box = button.getBoundingClientRect(),
      surface = canvas.getBoundingClientRect();
    const w = panel.offsetWidth,
      h = panel.offsetHeight;
    const mount = camaraLibre.mapa;
    const anchor = mount?.x ?? box.left - surface.left + box.width * 0.495;
    const place = orbitAtlas() || encuadre();
    const rail =
      place?.flap &&
      camaraMapa.screen({
        x: view.left + (view.cols + tallerNogal.rim) * view.tile,
        y: view.top - tallerNogal.rim * view.tile * view.q,
      });
    const loose =
      rail &&
      panel.hasAttribute('data-paisaje') &&
      camaraMapa.scale > place.scale * 1.025 &&
      (rail.x + 12 > view.w - w - 12 ||
        rail.x < 165 ||
        rail.y > view.height - 85);
    const x = loose
      ? view.w - w - 18
      : rail
        ? rail.x + 12
        : (place?.x ??
          clamp(anchor - w * 0.24, edge, Math.max(edge, view.w - w - edge)));
    const top = mount?.y ?? box.bottom - surface.top - 2;
    const back = mount?.y ?? box.top - surface.top;
    const above = top + h > view.height - edge && back >= h + edge;
    const y = loose
      ? clamp(105, 12, view.height - h - 15)
      : rail
        ? clamp(
            rail.y,
            Math.min(105, view.height - h - 15),
            view.height - h - 15
          )
        : (place?.y ??
          clamp(
            above ? back - h : top,
            edge,
            Math.max(edge, view.height - h - edge)
          ));
    panel.toggleAttribute('data-arriba', !place && above);
    panel.toggleAttribute('data-al-lado', !!place?.flap);
    panel.toggleAttribute('data-suelto', !!loose);
    panel.style.setProperty('--bisagra', clamp(anchor - x, 43, w - 43) + 'px');
    panel.style.top = y + 'px';
    panel.style.left = x + 'px';
  }
  key.replaceChildren(base, needle);
  $('regla-cerrar').setAttribute('aria-label', 'Cerrar mapa');
  $('regla-cerrar').title = 'Cerrar mapa · Esc';
  new MutationObserver(() => camaraMapa?.actualizarAtlas()).observe(pliego, {
    attributes: true,
    attributeFilter: ['hidden'],
  });
  new ResizeObserver(() => {
    if (!pliego.hidden) camaraMapa?.actualizarAtlas(true);
  }).observe(pliego);
  key.setAttribute('aria-keyshortcuts', 'M');
  key.setAttribute(
    'aria-label',
    'Mapa · Abrir cartografía y ajustar las losetas'
  );
  base.setAttribute('aria-hidden', 'true');
  needle.setAttribute('aria-hidden', 'true');
  pliego.querySelector('header').title =
    'Arrastra hacia arriba para guardar la carta';
  const binding = document.createElement('div');
  binding.id = 'regla-gozne';
  binding.setAttribute('aria-hidden', 'true');
  pliego.prepend(binding);
  let pulling = null;
  pliego.querySelector('header').addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.button !== 0) return;
    pulling = { y: e.clientY, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  });
  pliego.querySelector('header').addEventListener('pointerup', (e) => {
    if (e.pointerId === pulling?.id && pulling.y - e.clientY > 35)
      $('regla-cerrar').click();
    pulling = null;
  });
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        e.key?.toLowerCase() !== 'm' ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.repeat ||
        !$('regla-tablero') ||
        $('regla-tablero').hidden ||
        document.body.dataset.sala !== 'juego' ||
        document.querySelector('dialog[open]') ||
        e.target.closest?.(
          'input:not([type=range]),textarea,select,[contenteditable=true]'
        ) ||
        (!pliego.contains(e.target) && e.target.closest?.('input[type=range]'))
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      key.click();
    },
    true
  );
  return {
    rect,
    encuadre,
    orbitAtlas,
    base,
    needle,
    plate,
    display,
    get stamp() {
      return stamp;
    },
    dial,
    W,
    H,
    place,
    sincronizar() {
      // El primer encuadre puede preceder a WebGL y la tecla B cambia
      // el herraje sin redimensionar la ventana. Ajustar sólo el contacto.
      if (canteria?.huecos && !$('regla-tablero').hidden)
        situarContacto(key,rect(),camaraMapa.screen,camaraMapa.scale);
    },
    bind,
    update,
    follow,
    get angle() {
      return angle;
    },
  };
})();
function asentarBrujula(key, projectScreen) {
  brujulaDeMesa.place(key, projectScreen);
}
function anclarPliego(panel, key) {
  brujulaDeMesa.bind(panel, key);
}

function ajustarNotaMapa(r) {
  if ($('hint-title').textContent === 'Dados de acción de Bran') {
    r.w = 0;
    return;
  }
  if (canteria?.controls && relojeriaDeMesa.sitioParaNota(r)) return;
  const key = brujulaDeMesa.rect();
  r.y = Math.min(
    r.y,
    view.top -
      (tallerNogal.rim * view.q + tallerNogal.height * view.lift) * view.tile -
      r.h -
      5
  );
  if (r.y + r.h <= key.y || r.y >= key.y + key.h) return;
  r.x = Math.max(r.x, view.left + 0.16 * view.tile);
  r.w = Math.max(1, Math.min(r.w, key.x - r.x - 4));
  if (view.w < 620) r.y = Math.min(r.y, view.top - r.h - 10);
}

// El máster puede medir desde los cantos. El gesto no envía cambios a la sala
// hasta que se suelta la guía y usa la misma validación que los dos reguladores.
const reglaDeCanto = (() => {
  const root = $('regla-tablero'),
    panel = $('regla-pliego'),
    sheet = $('regla-utiles');
  const axes = ['cols', 'rows'];
  const names = { cols: 'Columnas', rows: 'Filas' };
  const tabs = new Map();
  let hand = null,
    mark = null;
  const input = (axis) => $('regla-' + axis);
  const number = (axis) => Number(input(axis).value);
  const open = () =>
    !root.hidden && !panel.hidden && !panel.hasAttribute('data-paisaje');
  function preview(axis, n) {
    const box = input(axis);
    if (n === Number(box.value)) return;
    box.value = n;
    box.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function finish(cancel, e) {
    if (!hand || (e && e.pointerId !== hand.id)) return;
    const { tab, id, axis, was } = hand;
    hand = null;
    delete root.dataset.ajustando;
    if (tab.hasPointerCapture(id)) tab.releasePointerCapture(id);
    const box = input(axis);
    if (cancel || was === number(axis) || sheet.disabled) {
      box.value = was;
      box.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }));
    } else box.dispatchEvent(new Event('change', { bubbles: true }));
    mark = null;
    visualDirty = true;
  }
  function bind(axis) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = 'canto-' + axis;
    tab.className = 'ajuste-canto';
    tab.setAttribute('role', 'slider');
    tab.setAttribute('aria-valuemin', '2');
    tab.setAttribute('aria-valuemax', String(ladoMaximo));
    tab.setAttribute('aria-label', names[axis] + ' del tablero');
    tab.title =
      names[axis] +
      ' · Arrastra hacia fuera para añadir y hacia dentro para quitar';
    root.append(tab);
    tab.hidden = true;
    const data = { tab, axis };
    tabs.set(axis, data);
    for (const kind of ['pointerenter', 'pointerleave', 'focus', 'blur']) {
      tab.addEventListener(kind, () => {
        visualDirty = true;
      });
    }
    tab.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0 || hand || sheet.disabled || !data.dir)
        return;
      e.preventDefault();
      e.stopPropagation();
      tab.setPointerCapture(e.pointerId);
      hand = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        axis,
        tab,
        dir: data.dir,
        was: number(axis),
      };
      root.dataset.ajustando = axis;
      visualDirty = true;
    });
    tab.addEventListener('pointermove', (e) => {
      if (hand?.id !== e.pointerId) return;
      e.preventDefault();
      const { x, y, dir, was } = hand;
      const travel = (e.clientX - x) * dir.x + (e.clientY - y) * dir.y;
      const next = clamp(was + Math.round(travel / dir.step), 2, ladoMaximo);
      preview(axis, next);
    });
    tab.addEventListener('pointerup', (e) => finish(false, e));
    for (const ev of ['pointercancel', 'lostpointercapture'])
      tab.addEventListener(ev, (e) => finish(true, e));
    tab.addEventListener('keydown', (e) => {
      if (sheet.disabled) return;
      const n = number(axis);
      const next = {
        ArrowDown: n - 1,
        ArrowLeft: n - 1,
        ArrowUp: n + 1,
        ArrowRight: n + 1,
        Home: 2,
        End: ladoMaximo,
      }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      e.stopPropagation();
      if (n !== clamp(next, 2, ladoMaximo)) {
        preview(axis, clamp(next, 2, ladoMaximo));
        input(axis).dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    input(axis).addEventListener('input', () => {
      mark = axis;
      visualDirty = true;
    });
    for (const ev of ['change', 'pointercancel', 'pointerup'])
      input(axis).addEventListener(ev, () => {
        mark = null;
        visualDirty = true;
      });
  }
  axes.forEach(bind);
  // El servidor inhabilita el fieldset mientras guarda. Recobrar el foco
  // permite varios pasos con las flechas y cerrar el atlas tras elegir mapa.
  let lastFocus = null;
  sheet.addEventListener('focusin', (e) => {
    lastFocus = e.target;
  });
  new MutationObserver(() => {
    if (
      open() &&
      !sheet.disabled &&
      document.activeElement === document.body &&
      lastFocus
    )
      (lastFocus.disabled ? input('cols') : lastFocus).focus({
        preventScroll: true,
      });
  }).observe(sheet, { attributes: true, attributeFilter: ['disabled'] });
  document.addEventListener(
    'keydown',
    (e) => {
      if (
        e.key !== 'Escape' ||
        !open() ||
        document.querySelector('dialog[open]')
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (hand) finish(true);
      else $('regla-cerrar').click();
    },
    true
  );
  window.addEventListener('blur', () => finish(true));
  new MutationObserver(() => {
    if (!open()) {
      finish(true);
      mark = null;
      lastFocus = null;
      for (const { tab } of tabs.values()) tab.hidden = true;
      if (
        panel.hidden &&
        camaraLibre.activa &&
        panel.contains(document.activeElement)
      )
        $('mesa-en-volumen').focus({ preventScroll: true });
    }
    visualDirty = true;
  }).observe(panel, {
    attributes: true,
    attributeFilter: ['hidden', 'data-paisaje'],
  });
  // El sentido de giro en pantalla cambia con la cámara. La indicación,
  // el cursor y el gesto parten del mismo eje proyectado.
  const rumbo = [
    'la derecha', 'abajo y a la derecha', 'abajo', 'abajo y a la izquierda',
    'la izquierda', 'arriba y a la izquierda', 'arriba', 'arriba y a la derecha',
  ];
  function position(project) {
    if (!open()) return;
    for (const data of tabs.values()) {
      const { tab, box: r, axis, horizontal } = data;
      if (!r) continue;
      const center = vec(r.x + 0.5 * r.w, r.y + 0.5 * r.h, r.z);
      const p = project(center);
      const q = project(center.vadd(horizontal ? vec(-1, 0, 0) : vec(0, 1, 0)));
      const len = Math.max(0.1, distance(p, q));
      data.dir = {
        x: (q.x - p.x) / len,
        y: (q.y - p.y) / len,
        step: clamp(0.24 * len, 9, 23),
      };
      const { x, y } = data.dir;
      const lateral = Math.abs(x) > Math.abs(y);
      const giro = (8 + Math.round((4 * Math.atan2(y, x)) / Math.PI)) % 8;
      if (data.rumbo !== giro) {
        data.rumbo = giro;
        tab.title = names[axis] + ' · Arrastra hacia ' + rumbo[giro] +
          ' para añadir y en sentido contrario para quitar';
      }
      tab.setAttribute('aria-orientation', lateral ? 'horizontal' : 'vertical');
      const points = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ].map(([u, v]) => project(vec(r.x + u * r.w, r.y + v * r.h, r.z)));
      const size = (axis) =>
        Math.max(
          44,
          Math.max(...points.map((a) => a[axis])) -
            Math.min(...points.map((a) => a[axis]))
        );
      tab.hidden =
        !camaraLibre.volumen ||
        p.k <= 0 ||
        p.x < -20 ||
        p.x > view.w + 20 ||
        p.y < -20 ||
        p.y > view.height + 20;
      tab.style.cssText =
        'left:' +
        p.x +
        'px;top:' +
        p.y +
        'px;width:' +
        size('x') +
        'px;height:' +
        size('y') +
        'px;cursor:' +
        (lateral ? 'ew' : 'ns') +
        '-resize';
      tab.setAttribute('aria-valuenow', number(axis));
      tab.disabled = sheet.disabled;
    }
  }
  // Correderas del bastidor. El tornillo gira alrededor de su propio eje,
  // mientras el contador de marfil sigue mirando hacia el puesto de lectura.
  function wheel(poly) {
    const profile = [
      [0, 0.405],
      [0.075, 0.405, 4],
      [0.081, 0.472, 19],
      [0.148, 0.485, 19],
      [0.163, 0.516, 4],
      [0.163, 0.544],
      [0.207, 0.563],
      [0.214, 0.597],
      [0.204, 0.621, 4],
      [0.177, 0.641, 19],
      [0.178, 0.978, 40],
      [0.21, 1.008],
      [0.21, 1.057],
      [0.16, 1.079, 4],
      [0.14, 1.121],
      [0.167, 1.137],
      [0.148, 1.174],
      [0.125, 1.192, 4],
      [0.125, 1.223],
      [0.09, 1.254],
      [0, 1.281],
    ];
    for (const sign of [-1, 1]) {
      const transform = (v) => vec(sign * v.z, v.x, v.y);
      farolDeMesa.lathe(
        (pts, n, uv, k) => poly(pts.map(transform), n.map(transform), uv, k),
        profile,
        19,
        32
      );
      for (let j = 0; j < 20; j++) {
        const a = (tau * j) / 20;
        const p = (x) =>
          vec(x * sign, Math.cos(a) * 0.177, Math.sin(a) * 0.177);
        volumen.tube(poly, [p(0.637), p(0.978)], 0.0114, 19, 6);
      }
    }
  }
  function bezel(poly) {
    farolDeMesa.lathe(
      poly,
      [
        [0, -0.045],
        [0.408, -0.045],
        [0.46, -0.026, 4],
        [0.475, -0.002],
        [0.475, 0.031],
        [0.453, 0.052],
        [0.438, 0.055, 4],
        [0.417, 0.075],
        [0.392, 0.075],
        [0.368, 0.061, 4],
        [0.365, 0.044, 19],
        [0, 0.044, 4],
      ],
      19,
      64
    );
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * tau;
      const at = (r) => vec(Math.cos(a) * r, Math.sin(a) * r, 0.075);
      volumen.tube(poly, [at(0.39), at(0.419)], 0.0065, 4, 5);
    }
  }
  function marks(g, n, hor, hot) {
    const { blend } = tallerNogal;
    g.save();
    g.fillStyle = blend(
      g,
      0,
      0,
      14,
      256,
      hot
        ? ['#57391c', '#dba958', '#ffdf94', '#e8b169', '#88582b']
        : ['#715333', '#dbbb7b', '#f4e3b2', '#e1bf88', '#957041']
    );
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 130; i++) {
      const x = 256 * mineral(i, 13),
        y = 256 * mineral(i, 21);
      line(
        g,
        x,
        y,
        x + 12 + mineral(i, 58) * 118,
        y - 0.85,
        i % 2 ? '#6c4a2321' : '#fff4cd40',
        0.72
      );
    }
    g.translate(128, 128);
    g.strokeStyle = '#8155278f';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, 118, 0, tau);
    g.stroke();
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.font = 'bold 162px Georgia, serif';
    g.fillStyle = '#ffedcd';
    g.fillText(String(n), 0, 13, hor ? 144 : 159);
    g.fillStyle = hot ? '#532317' : '#23291f';
    g.fillText(String(n), 0, 8, hor ? 144 : 159);
    if (!hor) g.rotate(Math.PI / 2);
    for (const sign of [1, -1]) {
      g.save();
      g.scale(sign, 1);
      polygon(g, [
        [84, -20],
        [109, 0],
        [84, 20],
        [90, 0],
      ]);
      g.fillStyle = '#704522';
      g.fill();
      g.restore();
    }
    g.restore();
  }
  function add(t) {
    if (!open()) return;
    const { tile, cols, rows, portrait } = view;
    const { hardware, ringPath, spin, panel, plane, box, tube } = volumen;
    for (const data of tabs.values()) {
      const { axis, tab } = data;
      const hor = (axis === 'cols') !== portrait;
      data.horizontal = hor;
      const held = hand?.axis === axis;
      const hot = held || tab.matches(':hover,:focus-visible') || mark === axis;
      if (canteria?.controls) {
        const d = relojeriaDeMesa.reparto().sur[hor ? 0 : 1];
        if (d) {
          data.box = relojeriaDeMesa.rueda(t, d, hor, number(axis), hot, held);
          continue;
        }
      }
      const length = hor ? rows : cols;
      const fit = brujulaDeMesa.encuadre();
      const pitch = tile * (fit?.scale || 1);
      const k = clamp(
        (fit ? 32 : 37) / pitch,
        0.255,
        Math.min(length * 0.273, fit ? 2.45 : 1.16)
      );
      const d = 0.047 + k * (hor ? 0.5 : 0.566);
      const x = hor ? -d : cols * 0.5;
      const y = hor ? rows * 0.5 : rows + d;
      const h = tallerNogal.height + 0.069 * k;
      const z = h + k * (held ? 0.256 : hot ? 0.211 : 0.189);
      const axle = z + k * 0.034;
      const n = number(axis);
      const w = k * (hor ? 1 : 2.79),
        l = k * (hor ? 2.79 : 1);
      data.box = { x: x - w * 0.5, y: y - l * 0.5, w, h: l, z };
      const spinAxis = hor ? Math.PI / 2 : 0;
      const axisAt = spin(spinAxis, k);
      const anchor = vec(x, y, h);
      const block = vec(x, y, z),
        dial = vec(x, y, axle);
      const wood = t.skin(deskWalnut, () => deskWalnut);
      const outline = box(2.78, 0.677, 0.139, -1.39, -0.3385);
      const board = t.mesh('soporte-rodillo/' + k, (poly) => {
        const uv = (p) => ({ x: (p.x + 1.4) * 0.3, y: 0.52 + p.y * 0.29 });
        plane(poly, [outline], 0, uv, 10);
        volumen.border(
          poly,
          outline,
          [
            [0, 0],
            [0.016, -0.024, 19],
            [0.012, -0.055, 4],
            [0, -0.114 / k - 0.057, 10],
          ],
          10,
          false,
          uv
        );
        const frame = volumen.offset(outline, -0.054);
        tube(
          poly,
          [...frame, frame[0]].map((p) => vec(p.x, p.y, 0.001)),
          0.012,
          19,
          7
        );
        for (const sign of [-1, 1]) {
          const hole = vec(1.151 * sign, 0, 0);
          tube(poly, [hole, vec(hole.x, 0, 0.178)], 0.129, 4, 13);
        }
      });
      t.add(board, wood, anchor, axisAt, { brass: true });
      const turn = (!reduced.matches ? n * 0.114 : 0) + (held ? 0.31 : 0);
      const m = axisAt;
      const twisted = [
        ...m.slice(0, 3),
        ...volumen.matrix(vec(0, Math.cos(turn), Math.sin(turn)), m).toArray(),
        ...volumen.matrix(vec(0, -Math.sin(turn), Math.cos(turn)), m).toArray(),
      ];
      hardware(t, 'cilindro-de-canto', block, wheel, { basis: twisted });
      hardware(t, 'contador-de-canto', dial, bezel, { basis: axisAt });
      const print = t.surface(
        'regla/' + axis,
        [n, hor, hot].join('/'),
        256,
        256,
        (g) => marks(g, n, hor, hot),
        1
      );
      const face = t.mesh('marfil-de-canto', (poly) => {
        plane(
          poly,
          [ringPath(0, 0, 0.369, 64)],
          0.051,
          (p) => ({ x: 0.5 + p.x / 0.74, y: 0.5 + p.y / 0.74 }),
          13
        );
      });
      t.add(face, print, dial, spin(0, k));
    }
    if (!canteria?.guia && mark && !$('regla-marcas').hidden) {
      const nx = number(portrait ? 'rows' : 'cols'),
        ny = number(portrait ? 'cols' : 'rows');
      const tex = t.surface(
        'escala',
        [cols, rows, nx, ny].join('/'),
        cols * 154,
        rows * 154,
        (g) => {
          const w = cols * 154,
            h = rows * 154;
          g.fillStyle = 'rgba(36,26,13,.24)';
          g.fillRect(0, 0, w, h);
          g.beginPath();
          for (let i = 1; i < nx; i++) {
            g.moveTo((i * w) / nx, 0);
            g.lineTo((i * w) / nx, h);
          }
          for (let i = 1; i < ny; i++) {
            g.moveTo(0, (i * h) / ny);
            g.lineTo(w, (i * h) / ny);
          }
          g.strokeStyle = '#231609cd';
          g.lineWidth = 5;
          g.stroke();
          g.strokeStyle = '#ffe0a2';
          g.lineWidth = 2.45;
          g.stroke();
        },
        1
      );
      const model = t.mesh('regla/' + cols + '/' + rows, (poly) =>
        volumen.plane(
          poly,
          [volumen.box(cols, rows)],
          0.004,
          (v) => ({ x: v.x / cols, y: v.y / rows }),
          16
        )
      );
      t.add(model, tex, vec(0, 0, 0), undefined, { noShadow: true });
    }
  }
  function project(p) {
    if (!api.preview) return { p, scale: 1 };
    const { cols, rows, portrait } = view;
    const rx = cols / number(portrait ? 'rows' : 'cols'),
      ry = rows / number(portrait ? 'cols' : 'rows');
    const x = portrait ? cols - (cols - p.x) * rx : p.x * rx,
      y = portrait ? rows - (rows - p.y) * ry : p.y * ry;
    if (x < 0 || x > cols || y < 0 || y > rows)
      return { p, scale: 1, blocked: true };
    return { p: vec(x, y, p.z), scale: Math.min(1, rx, ry) };
  }
  const api = {
    position,
    add,
    project,
    get preview() {
      return !!mark && open() && !$('regla-marcas').hidden;
    },
    get divisiones() {
      const cols = number(view.portrait ? 'rows' : 'cols');
      const rows = number(view.portrait ? 'cols' : 'rows');
      return { cols, rows, x: view.cols / cols, y: view.rows / rows };
    },
    get size() {
      return this.preview
        ? number('cols') + '×' + number('rows')
        : columns + '×' + rows;
    },
  };
  return api;
})();
