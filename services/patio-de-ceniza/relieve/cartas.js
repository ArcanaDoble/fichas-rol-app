// El máster juega con cartas. Cada criatura lleva su ficha dentro: al acercar
// la carta al tablero la ficha se suelta, la carta vuelve sola a su sitio y se
// queda con el hueco mientras la criatura siga en la mesa. Por detrás se lee
// lo que sabe hacer. De prueba con ?cartas=1. Usa las órdenes de siempre.
globalThis.cartasDelMaster = (() => {
  if (
    !new URLSearchParams(location.search).has('cartas') ||
    !direccion.esMaster
  )
    return null;
  const { W, H, DISCO, LADO, BORDE } = naipes,
    D = DISCO.r * 2;
  document.body.dataset.cartas = '';
  const el = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x != null) e.textContent = x;
    return e;
  };
  const nom = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
  const suave = (t) => 1 - (1 - t) ** 3,
    balanza = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  // El primer sonido abre el audio y puede tardar: nunca antes que el gesto.
  const suena = (...a) =>
    setTimeout(() => {
      audioStart();
      woodSound(...a);
    }, 0);
  // Si la mesa no responde, la carta y la ficha vuelven a su sitio.
  const pedirle = (op, campos) =>
    Promise.resolve(direccion.mandar(op, campos)).catch(() => false);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms)),
    cuadros = () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const capa = el('div'),
    aire = el('div');
  capa.id = 'cartas';
  aire.id = 'cartas-en-mano';
  capa.dataset.masterUi = aire.dataset.masterUi = '';
  $('scene').append(capa, aire);
  document.documentElement.style.setProperty(
    '--corte-naipe',
    `polygon(${naipes.corte})`
  );

  // ---- Imágenes. Se dibujan a tamaño de lectura; reducirlas por mitades evita
  // los dientes de sierra que dejan algunos navegadores al encoger de golpe.
  const nitidez = () => clamp(devicePixelRatio * 1.3, 1.7, 2.6);
  function copiar(origen, w, h = (w * origen.height) / origen.width) {
    const q = naipes.lienzo(Math.max(16, w), Math.max(16, h)),
      g = q.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(origen, 0, 0, q.width, q.height);
    return q;
  }
  function reducir(origen, ancho) {
    let q = origen;
    while (q.width > ancho * 2) q = copiar(q, q.width >> 1);
    return copiar(q, ancho);
  }
  // La carta tal como está ahora: entera, o con el hueco y la vida que le
  // queda. `como` pide una cara concreta sin mirar la mesa.
  function cara(c, como) {
    const fuera = como ? [] : enJuego(c.id),
      solo = fuera.length === 1 ? fuera[0] : null;
    const n =
      como === 'llena'
        ? 0
        : como === 'hueca'
          ? 1
          : Math.max(fuera.length, sacando === c.id ? 1 : 0);
    const vida = solo?.hp ?? c.vida,
      herida = !!solo && solo.hp < solo.maxHp,
      clave = [n, n ? vida : '', herida, nitidez()].join();
    if (!c.caras) c.caras = new Map();
    if (!c.caras.has(clave)) {
      if (c.caras.size > 5) c.caras.delete(c.caras.keys().next().value);
      c.caras.set(
        clave,
        naipes.frente(c, nitidez(), n ? { fuera: n, vida, herida } : {})
      );
    }
    return { clave, img: c.caras.get(clave) };
  }
  const fotoDe = (c) => (c.foto ||= copiar(c.img, 640));
  const dorsoDe = (c) => (c.dorso ||= naipes.reverso(c, nitidez()));
  // Pintar una carta cuesta. Se adelanta a ratos libres para que repartir,
  // voltear o coger respondan en el mismo instante.
  const ocioso = () =>
    new Promise((r) =>
      globalThis.requestIdleCallback
        ? requestIdleCallback(r, { timeout: 240 })
        : setTimeout(r, 50)
    );
  async function adelantar(lista) {
    for (const hace of [
      ...lista.map((c) => () => cara(c)),
      () => anilla(),
      () => anilla(true),
      ...lista.flatMap((c) => [
        () => dorsoDe(c),
        () => cara(c, 'llena'),
        () => cara(c, 'hueca'),
        () => fotoDe(c),
      ]),
    ]) {
      await ocioso();
      if (!gesto && !vivos.size) hace();
    }
  }
  const anilla = (cobre = false) =>
    (anilla[cobre] ||= naipes.canto(nitidez(), cobre));

  // ---- El mazo y las cartas repartidas
  let fauna = [],
    sacando = null,
    hoja = 0,
    repartidas = false;
  const recuerdo = 'velada-cartas';
  try {
    repartidas = sessionStorage.getItem(recuerdo) === '1';
  } catch {
    /* sin memoria */
  }
  const enJuego = (id) =>
    (direccion.estado?.actors || []).filter(
      (a) => a.source?.id === id && !a.defeated
    );
  const mazo = el('button', 'mazo'),
    puestas = new Map();
  mazo.type = 'button';
  mazo.append(el('canvas'));
  capa.append(mazo);
  // Las cartas miran de frente, como la ficha de Bran: así la pintura no se
  // aplasta. El mazo queda debajo, donde no pisa el farol ni la campana.
  const lampara = () => {
    const f = farolDeMesa.home;
    if (!f) return null;
    const q = volumen.screen(vec(f.p.x, f.p.y, f.p.z + 0.47 * f.k)),
      r = f.k * 0.54 * view.tile;
    return { x: q.x - r, y: q.y - r };
  };
  function plan() {
    const w = view.w,
      h = view.height,
      movil = w <= 620;
    if (movil) {
      const S = Math.min(88, (w - 34) / 4) / W;
      return {
        movil,
        mazo: { x: 42, y: h - 34, s: 62 / W, r: -0.05, q: 1 },
        sitios: [0, 1, 2, 3].map((i) => ({
          x: w / 2 + (i - 1.5) * (S * W + 7),
          y: h - 74 - S * H * 0.5,
          s: S,
          r: (i - 1.5) * 0.03,
          q: 1,
        })),
      };
    }
    const y0 = Math.max(56, view.top - 0.5 * view.tile),
      libre = Math.min(h * 0.72, h - 210) - y0,
      ancho = (b) => clamp(Math.min((b - 30) / 2, (libre - 14) / 4.1), 62, 168),
      madera = view.left - 0.64 * view.tile,
      luz = lampara(),
      // Con el tablero pequeño el farol queda al lado: se le deja su sitio.
      borde =
        luz && luz.y < y0 + 3 * ancho(madera) + 11 && luz.x > 160
          ? Math.min(madera, luz.x)
          : madera,
      cw = ancho(borde),
      ch = cw * 1.5,
      x0 = borde / 2,
      dx = cw / 2 + 5,
      giros = [-0.026, 0.02, 0.016, -0.03],
      m = cw * 0.74;
    return {
      movil,
      mazo: {
        x: x0 - dx + (cw - m) * 0.12,
        y: y0 + 2 * ch + 24 + m * 0.75,
        s: m / W,
        r: -0.05,
        q: 1,
      },
      sitios: [0, 1, 2, 3].map((i) => ({
        x: x0 + (i & 1 ? dx : -dx),
        y: y0 + ch / 2 + (i >> 1) * (ch + 11),
        s: cw / W,
        r: giros[i],
        q: 1,
      })),
    };
  }
  const coloca = (e, p) =>
    (e.style.transform = `translate3d(${p.x}px,${p.y}px,0) rotate(${p.r}rad) scale(${p.s},${p.s * p.q})`);
  const sitioDe = (c) => {
    const i = fauna.indexOf(c) - hoja * 4,
      p = plan();
    return repartidas && i >= 0 && i < 4 ? p.sitios[i] : p.mazo;
  };
  let ultimo = '';
  function ordenar(forzar) {
    const p = plan(),
      oculto =
        camaraLibre.activa ||
        !!brujulaDeMesa.encuadre() ||
        document.body.hasAttribute('data-mirada'),
      clave = [
        view.w,
        view.height,
        Math.round(lampara()?.x ?? 0),
        view.left,
        view.top,
        view.tile,
        repartidas,
        hoja,
        fauna.length,
        oculto,
      ].join();
    capa.hidden = oculto;
    if (clave === ultimo && !forzar) return;
    ultimo = clave;
    capa.toggleAttribute('data-movil', p.movil);
    coloca(mazo, p.mazo);
    const fino = Math.max(1, devicePixelRatio) * 1.35,
      chica = p.sitios[0].s * W * fino,
      ancho = p.mazo.s * W * fino;
    if (Math.abs((mazo.dataset.ancho || 0) - ancho) > 3) {
      mazo.dataset.ancho = ancho;
      mazo
        .querySelector('canvas')
        .replaceWith(
          naipes.cartulina(
            reducir(naipes.mazo('Criaturas', nitidez()), ancho),
            ancho,
            8,
            3.6
          )
        );
    }
    mazo.setAttribute(
      'aria-label',
      repartidas
        ? 'Recoger las cartas de criatura'
        : 'Repartir las cartas de criatura'
    );
    const vistas = repartidas ? fauna.slice(hoja * 4, hoja * 4 + 4) : [];
    for (const [id, e] of puestas)
      if (!vistas.some((c) => c.id === id)) {
        coloca(e, p.mazo);
        e.style.opacity = '0';
        puestas.delete(id);
        setTimeout(() => e.remove(), 340);
      }
    vistas.forEach((c, i) => {
      let e = puestas.get(c.id);
      if (!e) {
        e = el('button', 'carta');
        e.type = 'button';
        e.dataset.carta = c.id;
        e.append(el('canvas', 'carta-pinta'), el('canvas', 'carta-anilla'));
        coloca(e, p.mazo);
        capa.append(e);
        puestas.set(c.id, e);
        e.getBoundingClientRect();
        e.style.transitionDelay = i * 65 + 'ms';
        setTimeout(() => (e.style.transitionDelay = ''), 620);
      }
      if (e.dataset.ancho !== String(chica)) {
        e.dataset.ancho = chica;
        e.dataset.cara = '';
        const a = reducir(anilla(), ((D + 2 * BORDE) * chica) / W);
        a.className = 'carta-anilla';
        e.lastChild.replaceWith(a);
      }
      coloca(e, p.sitios[i]);
    });
    marcar();
  }
  function marcar() {
    for (const [id, e] of puestas) {
      const c = fauna.find((f) => f.id === id),
        { clave, img } = cara(c),
        n = Math.max(enJuego(id).length, sacando === id ? 1 : 0);
      if (e.dataset.cara === clave) continue;
      const ancho = Number(e.dataset.ancho),
        nueva = naipes.cartulina(reducir(img, ancho), ancho);
      nueva.className = 'carta-pinta';
      e.firstChild.replaceWith(nueva);
      e.dataset.cara = clave;
      e.dataset.fuera = n || '';
      e.setAttribute(
        'aria-label',
        `${c.nombre}. Vida ${c.vida}, CD ${c.cd}.${n ? (n > 1 ? ` ${n} en la mesa.` : ' En la mesa.') : ''} Tócala para leerla o llévala al tablero`
      );
    }
  }
  mazo.addEventListener('click', () => {
    const hojas = Math.ceil(fauna.length / 4);
    soltarLectura(true);
    if (repartidas && hoja + 1 < hojas) hoja++;
    else {
      repartidas = !repartidas;
      hoja = 0;
    }
    try {
      sessionStorage.setItem(recuerdo, repartidas ? '1' : '');
    } catch {
      /* sin memoria */
    }
    ordenar(true);
    suena('slide', 0.3, -0.3, 0.5);
    adelantar(fauna.slice(hoja * 4 + 4, hoja * 4 + 8));
  });

  // ---- Lo que se mueve. Varias pistas a la vez: una carta puede volver a su
  // sitio mientras la ficha sigue en la mano.
  const vivos = new Set();
  let cuadro = 0;
  const pedir = () => {
    if (!cuadro) cuadro = requestAnimationFrame(paso);
  };
  function paso() {
    cuadro = 0;
    const ahora = performance.now();
    for (const o of vivos) {
      for (const p of [...o.pistas]) {
        const t = clamp((ahora - p.t0) / p.ms, 0, 1),
          k = p.curva(t);
        for (const c in p.meta) o[c] = mix(p.de[c], p.meta[c], k);
        if (t >= 1) {
          o.pistas.splice(o.pistas.indexOf(p), 1);
          p.r();
        }
      }
      o.sigue?.();
      o.pinta();
      if (!o.pistas.length && !o.sigue) vivos.delete(o);
    }
    if (vivos.size) pedir();
  }
  function mover(o, meta, ms, curva = suave) {
    if (reduced.matches) ms = 1;
    return new Promise((r) => {
      const de = {};
      for (const k in meta) {
        de[k] = o[k];
        o.pistas = o.pistas.filter(
          (p) =>
            !(k in p.meta) ||
            (delete p.meta[k], Object.keys(p.meta).length || (p.r(), 0))
        );
      }
      o.pistas.push({
        de,
        meta: { ...meta },
        t0: performance.now(),
        ms,
        curva,
        r,
      });
      vivos.add(o);
      pedir();
    });
  }
  const quitar = (o) => {
    vivos.delete(o);
    o.e.remove();
  };

  // La carta en el aire: dos caras y un canto. `k` es su tamaño de lectura, y
  // ahí el texto se compone a su medida para que salga nítido.
  const enTinta = (img) => naipes.cartulina(img, W * nitidez(), 0);
  // Bajo el rótulo de la escena, sin taparlo.
  const techo = () => (view.w > 620 ? 46 : 12);
  const lectora = () =>
    Math.min(1.4, (view.height - techo() - 14) / H, (view.w - 24) / W);
  function levantar(c, sitio, como) {
    const k = lectora(),
      e = el('div', 'carta-viva'),
      sombra = el('i', 'carta-sombra'),
      hojaV = el('div', 'carta-hoja'),
      frente = el('div', 'carta-frente'),
      luz = el('i', 'carta-luz'),
      brillo = el('i', 'carta-brillo'),
      a = copiar(anilla(), anilla().width);
    e.style.setProperty('--k', k);
    a.className = 'carta-anilla';
    luz.append(brillo);
    frente.append(enTinta(cara(c, como).img), luz, a);
    hojaV.append(el('i', 'carta-filo'), el('i', 'carta-filo otro'), frente);
    e.append(sombra, hojaV);
    aire.append(e);
    const v = {
      c,
      e,
      k,
      hoja: hojaV,
      frente,
      x: sitio.x,
      y: sitio.y,
      s: sitio.s,
      q: sitio.q,
      r: sitio.r,
      giro: 0,
      alza: 0,
      ix: 0,
      iy: 0,
      marca: 0,
      pistas: [],
    };
    v.pinta = () => {
      e.style.transform = `translate3d(${v.x}px,${v.y}px,0) rotate(${v.r}rad) scale(${v.s / k},${(v.s * v.q) / k})`;
      hojaV.style.transform = `rotateX(${v.ix}deg) rotateY(${v.iy + v.giro * 180}deg)`;
      sombra.style.transform = `translate(${(9 + v.alza * 24) * k}px,${(13 + v.alza * 40) * k}px) scaleX(${Math.max(0.1, Math.abs(Math.cos(v.giro * Math.PI)))})`;
      sombra.style.opacity = 0.74 - v.alza * 0.16;
      a.style.opacity = v.marca;
      brillo.style.transform = `translateX(${(v.iy * 2.4 - v.ix * 1.4) * k}px) skewX(-18deg)`;
      brillo.style.opacity = clamp(
        (Math.abs(v.iy) + Math.abs(v.ix)) / 26,
        0,
        0.75
      );
    };
    v.pinta();
    return v;
  }
  const disco = (p) => {
    const s = p.s,
      dx = (DISCO.x - W / 2) * s,
      dy = (DISCO.y - H / 2) * s * p.q,
      c = Math.cos(p.r),
      n = Math.sin(p.r);
    return {
      x: p.x + dx * c - dy * n,
      y: p.y + dx * n + dy * c,
      d: D * s,
      q: p.q,
      r: p.r,
    };
  };

  // La ficha suelta. Su retrato pasa del encuadre de la carta al del tablero.
  function ficha(c, desde, z = 0) {
    const e = el('div', 'pieza'),
      sombra = el('i', 'pieza-sombra'),
      pie = el('i', 'pieza-pie'),
      rostro = el('div', 'pieza-rostro'),
      a = copiar(anilla(), anilla().width),
      metal = copiar(anilla(true), anilla(true).width),
      K = nitidez(),
      foto = copiar(fotoDe(c), 640),
      entonada = naipes.lienzo(D * K, D * K),
      [mx, my, lado] = c.marco,
      { x, y } = naipes.preparar(c).pintura;
    entonada
      .getContext('2d')
      .drawImage(
        cara(c, 'llena').img,
        -(DISCO.x - DISCO.r) * K,
        -(DISCO.y - DISCO.r) * K
      );
    a.className = metal.className = 'pieza-aro';
    foto.className = 'pieza-foto';
    entonada.className = 'pieza-tono';
    rostro.append(foto, entonada);
    e.append(sombra, pie, rostro, a, metal);
    aire.append(e);
    const de = { l: LADO, x: x - DISCO.x + DISCO.r, y: y - DISCO.y + DISCO.r },
      a1 = { l: D / lado, x: (-mx * D) / lado, y: (-my * D) / lado };
    const f = {
      c,
      e,
      x: desde.x,
      y: desde.y,
      d: desde.d,
      q: desde.q,
      r: desde.r,
      z,
      alza: 0,
      ox: 0,
      oy: 0,
      ancla: 1,
      pistas: [],
    };
    f.pinta = () => {
      const l = mix(de.l, a1.l, f.z);
      e.style.transform = `translate3d(${f.x}px,${f.y}px,0) rotate(${f.r}rad) scale(${f.d / D},${(f.d * f.q) / D})`;
      foto.style.transform = `translate(${mix(de.x, a1.x, f.z)}px,${mix(de.y, a1.y, f.z)}px) scale(${l / 640})`;
      entonada.style.opacity = 1 - clamp(f.z * 2.2, 0, 1);
      sombra.style.transform = `translate(${6 + f.alza * 26}px,${10 + f.alza * 48}px)`;
      sombra.style.opacity = 0.7 - f.alza * 0.2;
      metal.style.opacity = clamp(f.z * 1.6 - 0.6, 0, 1);
      pie.style.opacity = f.z > 0.05 ? 1 : 0;
    };
    f.pinta();
    return f;
  }

  // ---- Coger, llevar y posar
  let gesto = null;
  const ladrillo = (c) => {
    const n = Number($('md-size').value),
      b = c.dato.base ?? 1;
    return Number.isFinite(b) ? b : n;
  };
  const orden = (c) => ({
    op: 'spawn',
    fields: {
      source: c.id,
      size: ladrillo(c),
      hidden: $('md-hidden').checked,
      participating: true,
    },
    label: 'Coloca a ' + c.nombre,
  });
  const enTablero = (x, y) => {
    const p = camaraMapa.table({ x, y }),
      a = 0.3 * view.tile;
    return (
      p.x > view.left - a &&
      p.x < view.left + view.cols * view.tile + a &&
      p.y > view.top - a &&
      p.y < view.top + view.rows * view.tile * view.q + a
    );
  };
  const centro = (celda, n) => {
    const c = Math.max(1, n);
    return camaraMapa.screen(
      project(celda.x + (c - 1) / 2, celda.y + (c - 1) / 2)
    );
  };
  const diametro = (n) =>
    Math.max(0.64, n * 1.04) * 0.822 * view.tile * camaraMapa.scale;
  capa.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.carta');
    if (!b || e.button || !e.isPrimary || gesto || sacando) return;
    const c = fauna.find((f) => f.id === b.dataset.carta);
    b.setPointerCapture(e.pointerId);
    gesto = {
      id: e.pointerId,
      b,
      c,
      sitio: sitioDe(c),
      dedo: e.pointerType === 'touch' ? 26 : 0,
      x: e.clientX,
      y: e.clientY,
      x0: e.clientX,
      y0: e.clientY,
      px: e.clientX,
      py: e.clientY,
    };
  });
  // Todo va pegado a la mano; sólo la inclinación tiene inercia.
  function inclinar(v, g) {
    const vx = g.x - g.px,
      vy = g.y - g.py;
    g.px = g.x;
    g.py = g.y;
    v.iy = mix(v.iy, clamp(vx * 1.7, -26, 26), 0.24);
    v.ix = mix(v.ix, clamp(-vy * 1.4, -20, 20), 0.24);
    v.r = mix(v.r, clamp(vx * 0.004, -0.12, 0.12), 0.2);
  }
  capa.addEventListener('pointermove', (e) => {
    const g = gesto;
    if (!g || g.id !== e.pointerId) return;
    g.x = e.clientX;
    g.y = e.clientY;
    if (!g.viva && !g.ficha) {
      if (Math.hypot(g.x - g.x0, g.y - g.y0) < 7) return;
      soltarLectura(true);
      const v = (g.viva = levantar(g.c, g.sitio, 'llena')),
        dx = g.x0 - v.x,
        dy = g.y0 - v.y;
      g.b.classList.add('ausente');
      v.ancla = 0;
      v.sigue = () => {
        inclinar(v, g);
        v.x = g.x - dx * (1 - v.ancla);
        v.y = g.y - dy * (1 - v.ancla);
      };
      mover(v, { s: g.sitio.s * 1.3, q: 1, alza: 1, marca: 1 }, 190);
      mover(v, { ancla: 1 }, 220);
      suena('lift', 0.26, 0, 0.7);
    }
    const dentro = enTablero(g.x, g.y);
    if (dentro && !g.ficha) sacar(g);
    if (g.ficha) {
      const f = g.ficha;
      if (dentro !== g.dentro)
        mover(
          f,
          dentro
            ? { d: diametro(ladrillo(g.c)) * 1.1, q: view.q }
            : { d: diametro(ladrillo(g.c)) * 1.22, q: 1 },
          160
        );
      direccion.previewPlacement(dentro ? orden(g.c) : null, g.x, g.y - g.dedo);
    }
    g.dentro = dentro;
    pedir();
  });
  // La ficha salta de su hueco a la mano y la carta se vuelve a casa sin ella.
  function sacar(g) {
    const v = g.viva,
      { c } = g,
      o = disco(v),
      f = (g.ficha = ficha(c, o));
    sacando = c.id;
    g.viva = null;
    f.dx = o.x - g.x;
    f.dy = o.y - (g.y - g.dedo);
    f.ancla = 0;
    f.sigue = () => {
      f.r = mix(f.r, clamp((g.x - g.px) * 0.004, -0.14, 0.14), 0.22);
      g.px = g.x;
      f.x = g.x + f.dx * (1 - f.ancla);
      f.y = g.y - g.dedo + f.dy * (1 - f.ancla);
    };
    mover(f, { ancla: 1 }, 170);
    mover(f, { alza: 1 }, 150);
    mover(f, { z: 1 }, 230, balanza);
    suena('set', 0.24, 0, 1.7);
    v.frente.firstChild.replaceWith(enTinta(cara(c).img));
    v.sigue = null;
    v.marca = 0;
    recoger(v, g.b, g.sitio);
  }
  async function recoger(v, b, sitio, ms = 330) {
    await mover(v, { ...sitio, alza: 0, ix: 0, iy: 0, marca: 0, giro: 0 }, ms);
    marcar();
    b?.classList.remove('ausente');
    quitar(v);
  }
  // Al hueco otra vez, con su golpe seco.
  async function devolver(f, ms = 290) {
    const c = f.c,
      casa = sitioDe(c),
      hueco = disco(casa),
      cerca = puestas.has(c.id);
    f.sigue = null;
    await mover(f, { ...hueco, z: 0, alza: 0 }, ms, balanza);
    suena('set', 0.34, -0.5, 1.4);
    sacando = null;
    marcar();
    await cuadros();
    if (!cerca) {
      f.e.style.opacity = '0';
      await espera(120);
    }
    quitar(f);
  }
  async function soltar(e, cancelado) {
    const g = gesto;
    if (!g || g.id !== e.pointerId) return;
    gesto = null;
    if (!g.viva && !g.ficha) {
      if (!cancelado) leer(g.c, enJuego(g.c.id)[0], e.timeStamp);
      return;
    }
    direccion.previewPlacement(null);
    if (!g.ficha) {
      g.viva.sigue = null;
      recoger(g.viva, g.b, g.sitio, 280);
      return;
    }
    const f = g.ficha,
      n = ladrillo(g.c),
      celda = !cancelado && g.dentro && direccion.scenePoint(g.x, g.y - g.dedo);
    f.sigue = null;
    if (!celda) return devolver(f);
    const c = centro(celda, n),
      antes = enJuego(g.c.id).length;
    const cae = mover(
        f,
        { x: c.x, y: c.y - 5, d: diametro(n), q: view.q, alza: 0, r: 0, z: 1 },
        140,
        (t) => t * t
      ),
      llega = pedirle('spawn', {
        ...orden(g.c).fields,
        x: celda.x,
        y: celda.y,
      });
    await cae;
    suena('seat', 0.5, clamp((c.x / view.w) * 2 - 1, -1, 1), Math.max(1, n));
    const bien = await llega;
    for (
      let k = 0;
      bien !== false && k < 40 && enJuego(g.c.id).length <= antes;
      k++
    )
      await espera(30);
    if (bien === false || enJuego(g.c.id).length <= antes) return devolver(f);
    // La ficha de verdad ya está debajo: la mano se retira sin salto.
    await cuadros();
    f.e.style.transition = 'opacity .13s';
    f.e.style.opacity = '0';
    await espera(140);
    quitar(f);
    sacando = null;
    marcar();
  }
  capa.addEventListener('pointerup', (e) => soltar(e, false));
  capa.addEventListener('pointercancel', (e) => soltar(e, true));
  // Con el teclado, Intro lee la carta y Escape la deja donde estaba.
  capa.addEventListener('click', (e) => {
    const b = e.detail === 0 && e.target.closest('.carta');
    if (!b) return;
    const c = fauna.find((f) => f.id === b.dataset.carta);
    leer(c, enJuego(c.id)[0]);
    lectura?.v.dorso.querySelector('button')?.focus({ preventScroll: true });
    if (lectura) lectura.vuelve = b;
  });

  // ---- Leer: la carta se levanta, crece y se da la vuelta
  let lectura = null;
  const actorDe = (id) => direccion.estado?.actors.find((a) => a.id === id);
  const cifra = (c, k) => c.dato.stats?.[k]?.current ?? c.dato.stats?.[k]?.max;
  const dadoDe = (n) =>
    diePicture(
      n,
      {
        4: 'rust',
        6: 'ivory',
        8: 'jade',
        10: 'amber',
        12: 'lapis',
        20: 'obsidian',
      }[n] || 'steel',
      n === 6 ? 5 : n === 10 ? 0 : n,
      true
    );
  function escribir() {
    const { c, id } = lectura,
      a = id && actorDe(id),
      mandar = (op, campos) => pedirle(op, { actor: id, ...campos });
    const v = a
      ? {
          nombre: nom(a.name),
          vida: a.hp,
          vidaMax: a.maxHp,
          cd: a.cd ?? c.cd,
          ataque: a.offense ?? cifra(c, 'ofensiva'),
          iniciativa: a.initiative ?? cifra(c, 'iniciativa'),
          pasos: a.steps ?? cifra(c, 'movimiento'),
          base: a.size,
        }
      : {
          vida: c.vida,
          cd: c.cd,
          ataque: cifra(c, 'ofensiva'),
          iniciativa: cifra(c, 'iniciativa'),
          pasos: cifra(c, 'movimiento'),
          base: ladrillo(c),
        };
    const golpea = a && !a.hidden && a.hp > 0 && !direccion.estado.attack,
      hermanas = enJuego(c.id),
      secreto = $('md-hidden');
    const firma = JSON.stringify([
      v,
      golpea,
      a?.hidden,
      hermanas.map((h) => h.id),
      id,
      secreto.checked,
    ]);
    if (firma === lectura.firma) return;
    lectura.firma = firma;
    const texto = naipes.lectura(c, v, {
      dado: dadoDe,
      ...(golpea
        ? {
            golpe: empunar,
            usar: (i, b) => {
              b.disabled = true;
              mandar('ability', { index: i });
            },
          }
        : {}),
    });
    if (hermanas.length > 1 && a) {
      const f = el('div', 'naipe-copias');
      hermanas.forEach((h, i) => {
        const b = el('button', '', i + 1);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(h.id === id));
        b.setAttribute(
          'aria-label',
          nom(h.name) + ' ' + (i + 1) + ', Vida ' + h.hp
        );
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          lectura.id = h.id;
          direccion.seleccionar(h.id);
          escribir();
        });
        f.append(b);
      });
      texto.querySelector('.naipe-cabeza p').replaceWith(f);
    }
    const pie = el('div', 'naipe-pie'),
      boton = (t, clase, hace, nombre) => {
        const b = el('button', clase);
        b.type = 'button';
        b.append(clase ? el('i', '', t) : t);
        if (nombre) b.setAttribute('aria-label', nombre);
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          hace(b);
        });
        pie.append(b);
        return b;
      };
    if (a) {
      boton(a.hidden ? 'Revelar' : 'Ocultar', '', () => mandar('visibility'));
      boton(
        '−',
        'remache',
        () => mandar('health', { delta: -1 }),
        'Quitar 1 de Vida'
      ).disabled = a.hp < 1;
      const h = naipes.lienzo(52, 52);
      naipes.palo(h.getContext('2d'), 'vida', 13, 13, 20, 2);
      pie.append(h);
      boton(
        '+',
        'remache',
        () => mandar('health', { delta: 1 }),
        'Devolver 1 de Vida'
      ).disabled = a.hp >= a.maxHp;
      boton('Retirar', '', () => retirar(id));
    } else {
      const b = boton(
        secreto.checked ? 'Sale en secreto' : 'Sale a la vista',
        '',
        () => {
          secreto.checked = !secreto.checked;
          secreto.dispatchEvent(new Event('change', { bubbles: true }));
          escribir();
        }
      );
      b.setAttribute('aria-pressed', String(secreto.checked));
      b.prepend(naipes.luna(secreto.checked));
    }
    texto.append(pie);
    const dorso = lectura.v.dorso,
      viejo = dorso.querySelector('.naipe-letra'),
      alto = viejo?.querySelector('.naipe-saber').scrollTop || 0;
    viejo ? viejo.replaceWith(texto) : dorso.append(texto);
    const saber = texto.querySelector('.naipe-saber'),
      sigue = () =>
        saber.toggleAttribute(
          'data-sigue',
          saber.scrollTop + saber.clientHeight < saber.scrollHeight - 3
        );
    saber.scrollTop = alto;
    saber.addEventListener('scroll', sigue, { passive: true });
    sigue();
  }
  // El dado de un arma se coge de la carta y se lleva al rival.
  function empunar(b) {
    b.addEventListener('pointerdown', (e) => {
      if (e.button || !lectura?.id) return;
      e.stopPropagation();
      direccion.seleccionar(lectura.id);
      masterKit.empunar(e);
      const suelta = () => {
          removeEventListener('pointermove', mira, true);
          removeEventListener('pointerup', suelta, true);
          if (lectura && direccion.instrumento?.()) soltarLectura();
        },
        mira = () => {
          if (masterKit.enMano) {
            soltarLectura();
            suelta();
          }
        };
      addEventListener('pointermove', mira, true);
      addEventListener('pointerup', () => setTimeout(suelta, 0), {
        capture: true,
        once: true,
      });
    });
    b.addEventListener('click', (e) => e.stopPropagation());
  }
  function leer(c, actor, instante = performance.now()) {
    if (lectura) {
      const misma = lectura.c === c && (lectura.id || '') === (actor?.id || '');
      soltarLectura(!misma);
      if (misma) return;
    }
    if (gesto) return;
    const b = puestas.get(c.id),
      sitio = sitioDe(c),
      v = levantar(c, sitio),
      k = v.k,
      d = (v.dorso = el('div', 'carta-dorso'));
    b?.classList.add('ausente');
    d.append(enTinta(dorsoDe(c)));
    v.hoja.append(d);
    v.e.dataset.leyendo = '';
    lectura = { c, id: actor?.id || null, v, b, instante };
    escribir();
    const x =
        view.w <= 620
          ? view.w / 2
          : clamp(sitio.x + 70, (W * k) / 2 + 14, view.w - (W * k) / 2 - 14),
      y = clamp(sitio.y, (H * k) / 2 + techo(), view.height - (H * k) / 2 - 14);
    suena('lift', 0.24, 0, 0.6);
    mover(v, { x, y, s: k, q: 1, r: 0, alza: 1 }, 380);
    mover(v, { giro: 1 }, 470, balanza);
  }
  function soltarLectura(ya) {
    const l = lectura;
    if (!l) return;
    lectura = null;
    delete l.v.e.dataset.leyendo;
    const casa = sitioDe(l.c),
      b = puestas.get(l.c.id);
    if (ya) {
      l.b?.classList.remove('ausente');
      quitar(l.v);
      return;
    }
    l.vuelve?.focus({ preventScroll: true });
    if (!b)
      mover(l.v, { giro: 0 }, 260).then(() => (l.v.e.style.opacity = '0'));
    recoger(l.v, b, casa, 320);
  }
  // La ficha vuelve del tablero a su hueco.
  async function retirar(id) {
    const a = actorDe(id),
      c = lectura?.c;
    if (!a || !c) return;
    const p = centro(a, a.size),
      desde = { x: p.x, y: p.y - 4, d: diametro(a.size), q: view.q, r: 0 };
    soltarLectura();
    sacando = c.id;
    const bien = await pedirle('remove', { actor: id });
    for (let k = 0; bien !== false && k < 40 && actorDe(id); k++)
      await espera(25);
    if (bien === false || actorDe(id)) {
      sacando = null;
      marcar();
      return;
    }
    const f = ficha(c, desde, 1);
    f.alza = 0.2;
    mover(f, { alza: 1 }, 160);
    await espera(reduced.matches ? 0 : 120);
    devolver(f, 420);
  }
  aire.addEventListener('click', (e) => {
    const v = lectura?.v;
    if (!v || e.target.closest('button')) return;
    mover(v, { giro: v.giro > 0.5 ? 0 : 1 }, 430, balanza);
    suena('slide', 0.18, 0, 0.6);
  });
  // La mesa se queda con algunos pointerdown para mover la cámara: el click
  // llega siempre. El del propio gesto que abre la carta no la cierra: se
  // distingue por la hora del gesto, no por lo que tarde en atenderse.
  for (const t of ['pointerdown', 'click'])
    addEventListener(
      t,
      (e) => {
        if (
          lectura &&
          e.timeStamp - lectura.instante > 60 &&
          !e.target.closest?.('.carta-viva,.carta') &&
          !masterKit.enMano
        )
          soltarLectura();
      },
      true
    );
  addEventListener(
    'keydown',
    (e) => {
      if (lectura && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        soltarLectura();
      }
    },
    true
  );
  // Una criatura del tablero se consulta con su misma carta.
  const consultar = masterKit.inspect;
  masterKit.inspect = (id) => {
    const a = actorDe(id),
      c = a && fauna.find((f) => f.id === a.source?.id);
    if (!c) return consultar(id);
    direccion.seleccionar(id);
    leer(c, a);
  };
  let visto = null;
  setInterval(() => {
    ordenar();
    if (visto === direccion.estado) return;
    visto = direccion.estado;
    marcar();
    // La Vida y el estado se actualizan sin cerrar la carta.
    if (lectura?.id && !actorDe(lectura.id)) return soltarLectura();
    if (lectura) escribir();
  }, 160);
  addEventListener('resize', () =>
    requestAnimationFrame(() => {
      soltarLectura(true);
      ordenar(true);
    })
  );
  // La hora del farol también cae sobre las cartas.
  setInterval(() => {
    const l = farolDeMesa.lighting,
      f =
        l && (l.moon > 0.02 || l.sunset > 0.02)
          ? `brightness(${1 - 0.3 * l.moon - 0.1 * l.sunset}) saturate(${1 - 0.18 * l.moon})`
          : '';
    if (capa.style.filter !== f) capa.style.filter = aire.style.filter = f;
  }, 300);
  (async () => {
    while (!direccion.estado || !masterKit.cargar) await espera(120);
    await document.fonts.ready;
    await masterKit.cargar();
    const lista = await direccion.getCatalog(false),
      datos = Array.isArray(lista) ? lista : lista.enemies;
    fauna = (
      await Promise.all(
        datos.map(
          (d) =>
            new Promise((r) => {
              const i = new Image(),
                marco = cunosDeMesa.marco(d.art),
                c = {
                  id: d.id,
                  nombre: nom(d.name),
                  dato: d,
                  img: i,
                  marco,
                  foco: [marco[0] + marco[2] / 2, marco[1] + marco[2] * 0.5],
                  rareza: d.rarity,
                };
              c.vida = cifra(c, 'vida') ?? 1;
              c.cd = cifra(c, 'cd') ?? 0;
              i.onload = () => r(c);
              i.onerror = () => r(null);
              i.src = d.art;
            })
        )
      )
    ).filter(Boolean);
    ordenar(true);
    adelantar(fauna.slice(0, 4));
  })();
  const redondo = ({ x, y }) => ({ x: Math.round(x), y: Math.round(y) });
  return {
    ordenar,
    leer,
    consultar: (id) => masterKit.inspect(id),
    resumen: () => ({
      repartidas,
      cartas: puestas.size,
      leyendo: lectura?.c.nombre || null,
      actor: lectura?.id || null,
      girada: lectura ? lectura.v.giro > 0.5 : null,
      enMano: !!(gesto?.viva || gesto?.ficha),
      suelta: !!gesto?.ficha,
      huecos: [...puestas]
        .filter(([, e]) => e.dataset.fuera)
        .map(([id]) => fauna.find((c) => c.id === id).nombre),
      mazo: redondo(plan().mazo),
      sitios: plan().sitios.map(redondo),
    }),
  };
})();
