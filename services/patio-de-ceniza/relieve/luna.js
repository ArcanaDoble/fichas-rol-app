// La luna que guarda los dados. En reposo sólo asoma ella por el canto del
// tablero. Al tocarla, su bandeja gira desde debajo como sale la luna: fuera
// los dados de siempre y dentro, sobre la noche, los de una piedra. Dejar un
// dado en ella lo devuelve. De prueba con ?luna=1; ocupa el sitio de la caja.
const lunaDeDados = (globalThis.lunaDeDados = (() => {
  if (
    !new URLSearchParams(location.search).has('luna') ||
    globalThis.velasDeMesa
  )
    return { activa: false };
  document.body.dataset.luna = '';
  const G = Math.PI / 180,
    BORDE = 1.085,
    LUNA = 0.235,
    NOCHE = 0.645;
  const FUERA = (i) => ({ r: 0.79, a: (-64 + i * 25.6) * G }),
    DENTRO = (i) => ({ r: i & 1 ? 0.5 : 0.425, a: (-66 + i * 26.4) * G });
  const cuenta = (i, n) => ({ r: 1.034, a: (i - (n - 1) / 2) * 12.5 * G });
  const po = (r, a, z = 0) => vec(r * Math.cos(a), r * Math.sin(a), z);
  const { hardware, tube, orb, spin, pos, screen } = volumen,
    { lathe } = farolDeMesa;
  const azar = (s) => () =>
    (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  const FONDOS = {
    arma: ['#3a464f', '#1c252b', '#0a0e12'],
    critico: ['#5c1f22', '#30100f', '#120504'],
    hielo: ['#213d61', '#11213d', '#060c1b'],
    fuego: ['#5a2519', '#30130f', '#120706'],
    rayo: ['#3b2f63', '#1f1939', '#0b0917'],
    veneno: ['#3b4a22', '#1f2a16', '#0b1008'],
  };
  const GEMA = { arma: 'steel', critico: 'critical' };

  // ---- Estado
  const memoria = 'velada-luna';
  const s = {
    abierta: false,
    a: 0,
    vuelta: 0,
    piedra: null,
    antes: null,
    sobre: null,
    mira: false,
    brillo: 0,
  };
  const pistas = new Map();
  let cuadro = 0,
    z0 = 0.05;
  const suave = (t) => 1 - (1 - t) ** 3,
    posar = (t) => 1 - (1 - t) ** 4;
  function mover(k, a, ms, curva) {
    if (reduced.matches) ms = 1;
    pistas.set(k, { de: s[k], a, ms, curva, t0: performance.now() });
    if (!cuadro) cuadro = requestAnimationFrame(paso);
  }
  function paso() {
    cuadro = 0;
    for (const [k, p] of pistas) {
      const t = clamp((performance.now() - p.t0) / p.ms, 0, 1);
      s[k] = mix(p.de, p.a, p.curva(t));
      if (t >= 1) pistas.delete(k);
    }
    visualDirty = true;
    if (pistas.size) cuadro = requestAnimationFrame(paso);
  }
  // El primer sonido abre el audio y puede tardar: nunca antes que el gesto.
  const suena = (...a) =>
    setTimeout(() => {
      audioStart();
      woodSound(...a);
    }, 0);
  // Los dados de siempre van fuera. Dentro, acero, crítico y las piedras de
  // quien mira: cada cual ve sólo las suyas.
  const familias = () => [
    ...bancoDados.familias.filter((f) => f.id === 'arma' || f.id === 'critico'),
    ...coleccionDeDados.guardadas(),
  ];
  const familia = (id) => familias().find((f) => f.id === id);
  const actual = () =>
    familia(s.piedra) || familias().find((f) => f.piedra) || familias()[0];
  function abrir(ver = !s.abierta) {
    if (ver === s.abierta) return;
    s.abierta = ver;
    mover('a', ver ? 1 : 0, ver ? 620 : 420, ver ? posar : suave);
    try {
      sessionStorage.setItem(memoria, ver && !abajo() ? '1' : '');
    } catch {
      /* sin memoria */
    }
    boton.setAttribute('aria-expanded', String(ver));
    suena('slide', 0.36, 0.4, ver ? 0.8 : 1.1);
    document.body.toggleAttribute('data-luna-fuera', ver);
  }
  // Cambiar de piedra es girar la noche: la de ahora se pone y sale la otra.
  function elegir(id) {
    const f = familia(id);
    if (!f || (f === actual() && s.abierta) || s.pide) return false;
    if (!s.abierta) {
      s.piedra = id;
      abrir(true);
      return true;
    }
    // Un cuadro para tener listos sus dados: el giro empieza cuando ya están.
    s.pide = id;
    s.sobre = f;
    visualDirty = true;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        s.pide = null;
        s.antes = actual()?.id;
        s.piedra = id;
        s.vuelta = 1;
        mover('vuelta', 0, 520, suave);
        suena('slide', 0.24, 0.4, 1.35);
      })
    );
    return true;
  }

  // ---- El sitio. Con sitio a la derecha, en el canto del tablero. Si no cabe,
  // sale por el borde de abajo de la pantalla, al alcance del pulgar.
  const lupa = () => (camaraLibre.activa ? 1 : camaraMapa.scale);
  const libre = () =>
    view.w - (view.left + (view.cols + tallerNogal.rim) * view.tile) - 14;
  // En pantallas grandes crece con el resto de la mesa.
  const tope = () =>
    214 * clamp(Math.min(view.w / 1280, view.height / 800), 1, 3);
  const abajo = () =>
    !camaraLibre.activa && (view.portrait || view.w <= 760 || libre() < 150);
  function sitio() {
    if (abajo()) {
      const u = 1 / (view.tile * lupa()),
        o = camaraMapa.offset,
        c = pos(
          (view.w * 0.5 - o.x) / lupa(),
          (view.height + 11 - o.y) / lupa(),
          z0
        );
      return {
        c,
        R: Math.min(172, view.w * 0.452) * u,
        psi: -Math.PI / 2,
        sentido: -1,
        clip: null,
        abajo: true,
      };
    }
    const x = view.cols + tallerNogal.rim - 0.016,
      R =
        clamp(
          Math.min(
            tope(),
            libre() / BORDE,
            (view.rows * 0.5 + 0.75) * view.tile
          ),
          120,
          tope()
        ) / view.tile;
    return {
      c: vec(x - 0.002, view.rows * 0.5 + 0.02, z0),
      R,
      psi: 0,
      sentido: 1,
      clip: [x, 999],
    };
  }
  const giro = (g) => g.psi + g.sentido * (1 - s.a) * Math.PI;
  // De la mesa plana a la bandeja, y al revés.
  function polar(pt, g = sitio(), alto = 0.07) {
    const p = pos(pt.x, pt.y, z0 + alto),
      x = p.x - g.c.x,
      y = p.y - g.c.y;
    return {
      r: Math.hypot(x, y) / g.R,
      a: Math.atan2(y, x) - g.psi,
      x: p.x,
      dentro: !g.clip || p.x >= g.clip[0] - 0.04,
    };
  }
  const recto = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // Con el plano abierto o mirando con otros ojos no hay muebles en la mesa.
  const retirada = () => {
    const plano = brujulaDeMesa.encuadre();
    return (
      (!!plano && !plano.flap) || document.body.hasAttribute('data-mirada')
    );
  };
  function contiene(pt, holgura = 0) {
    if (retirada()) return false;
    if (camaraLibre.activa && !camaraLibre.volumen) return false;
    const q = polar(pt);
    return q.dentro && q.r < (s.a > 0.45 ? BORDE : LUNA * 1.12) + holgura;
  }
  const casilla = (p) =>
    view.portrait
      ? { x: columns - 0.5 - p.y, y: rows - 0.5 - p.x }
      : { x: p.x - 0.5, y: p.y - 0.5 };
  const cara = (n) => (n === 6 ? 5 : n === 10 ? 0 : n);
  const talla = (g, n, anillo) =>
    (g.R * (anillo ? 0.088 : 0.108) * dieSize(n)) / dieSize(8);
  // Los doce encajes, con la misma forma que esperaba la caja.
  function huecos(muestra) {
    if (s.a < 0.98 || s.vuelta > 0.02) return [];
    const g = sitio(),
      salen = [];
    [
      [bancoDados.familias[0], FUERA, 0],
      [actual(), DENTRO, 1],
    ].forEach(([f, donde, anillo]) =>
      f?.dice.forEach((entrada, i) => {
        const d = muestra(entrada),
          { r, a } = donde(i),
          radio = talla(g, d.sides, anillo),
          v = g.c.vadd(po(r * g.R, a + g.psi, 0.07)),
          en = screen(v),
          lado = Math.max(radio * view.tile * 1.12, 21 / lupa());
        const q = dockedAttitude(d.sides, cara(d.sides), view.portrait),
          rim = v.z;
        salen.push({
          d,
          anillo,
          radio,
          zone: {
            x: en.x - lado,
            y: en.y - lado * 1.12,
            w: lado * 2,
            h: lado * 2,
          },
          p: {
            ...casilla(v),
            z: rim + restingHeight(d, q) * (radio / d.size),
            q,
            rim,
            depth: 0,
            scale: 1,
            mouth: [],
          },
        });
      })
    );
    return salen;
  }
  function caja(entera = s.a > 0.45) {
    const g = sitio(),
      k = g.R * (entera ? BORDE : LUNA * 1.06),
      a = g.abajo
        ? screen(vec(g.c.x - k, g.c.y - k, z0))
        : screen(vec(g.c.x, g.c.y - k, z0)),
      b = g.abajo
        ? screen(vec(g.c.x + k, g.c.y, z0))
        : screen(vec(g.c.x + k, g.c.y + k, z0));
    return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
  }
  // La boca que recoge los dados es la propia luna; al lado, madera libre.
  function bocas() {
    const g = sitio(),
      k = g.R * LUNA * 0.7,
      m = screen(
        g.abajo
          ? vec(g.c.x, g.c.y - k * 0.5, z0)
          : vec(g.c.x + k * 0.5, g.c.y, z0)
      ),
      n = screen(
        g.abajo
          ? vec(g.c.x - g.R * 0.7, g.c.y - g.R * 1.3, z0)
          : vec(g.c.x + g.R * 0.45, g.c.y + g.R * 1.3, z0)
      ),
      l = k * view.tile * 0.5;
    return {
      discard: { x: m.x - l, y: m.y - l, w: 2 * l, h: 2 * l },
      rest: { x: n.x - l, y: n.y - l, w: 2 * l, h: 2 * l },
    };
  }
  function recibe({ point: p, vx, vy }) {
    if (contiene(p, 0.05)) return true;
    const v = Math.hypot(vx, vy),
      t = v < view.tile * 1.6 ? 0 : Math.min(0.14, (view.tile * 0.55) / v);
    return !!t && contiene({ x: p.x + vx * t, y: p.y + vy * t });
  }
  function guardado() {
    s.brillo = 1;
    mover('brillo', 0, 900, suave);
    suena('set', 0.22, 0.4, 1.7);
  }

  // ---- Coger, elegir piedra y girar
  const cuentaEn = (pt) => {
    if (s.a < 0.9) return null;
    const g = sitio(),
      q = polar(pt, g, 0.07 * g.R),
      l = familias(),
      alcance = Math.max(0.075, 21 / (g.R * view.tile * lupa()));
    let mejor = null,
      d = alcance;
    l.forEach((f, i) => {
      const c = cuenta(i, l.length),
        k = Math.hypot(
          q.r * Math.cos(q.a) - c.r * Math.cos(c.a),
          q.r * Math.sin(q.a) - c.r * Math.sin(c.a)
        );
      if (k < d) {
        d = k;
        mejor = f;
      }
    });
    return mejor;
  };
  const enLuna = (pt) => {
    const q = polar(pt);
    return q.dentro && q.r < LUNA * 1.12;
  };
  function recoger(e, { muestra, nuevo, coger }) {
    const client = { x: e.clientX, y: e.clientY },
      pt = tablePoint(client);
    if (!contiene(pt)) return false;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (enLuna(pt)) {
      abrir();
      return true;
    }
    if (pistas.has('a') || pistas.has('vuelta')) return true;
    const f = cuentaEn(pt);
    if (f) {
      elegir(f.id);
      return true;
    }
    let cerca = null,
      d = Infinity;
    for (const h of huecos(muestra)) {
      const x = pt.x - h.zone.x - h.zone.w / 2,
        y = pt.y - h.zone.y - h.zone.h / 2,
        k = Math.hypot(x, y);
      if (k < d && k < h.zone.w * 0.56) {
        d = k;
        cerca = h;
      }
    }
    if (!cerca || coleccionDeDados.falta(cerca.d)) return true;
    if (
      coger(nuevo(cerca.d.bankEntry), client, e.pointerId, e.timeStamp, cerca.p)
    ) {
      cerca.d.refill = elapsed;
      const m = heldDie.models[0];
      m.scale = cerca.radio / cerca.d.size;
      s.suelta = { h: heldDie, de: m.scale, t: 0 };
      if (abajo()) s.cerrar = heldDie;
    }
    return true;
  }
  // En la bandeja los dados tienen su tamaño; al salir toman el del tablero.
  function crecer(dt) {
    const c = s.suelta,
      h = heldDie;
    if (s.cerrar && h !== s.cerrar) {
      s.cerrar = null;
      if (!h?.gathering) abrir(false);
    }
    if (!c) return;
    if (h !== c.h) {
      s.suelta = null;
      return;
    }
    if (h.models[0].scale > c.de + 0.2) {
      s.suelta = null;
      return;
    }
    if (h.moved || h.gathering) c.t = Math.min(1, c.t + dt / 0.16);
    h.models[0].scale = mix(c.de, 1, suave(c.t));
    if (c.t >= 1) s.suelta = null;
    visualDirty = true;
  }

  // ---- Dibujo
  const estrella = (g, x, y, r) => {
    g.beginPath();
    for (const [a, b] of [
      [0, -1],
      [0.17, -0.2],
      [0.8, 0],
      [0.17, 0.2],
      [0, 1],
      [-0.17, 0.2],
      [-0.8, 0],
      [-0.17, -0.2],
    ])
      g.lineTo(x + a * r, y + b * r);
    g.closePath();
    g.fill();
  };
  const oro = (g, w, h) => {
    const o = g.createLinearGradient(0, 0, w, h);
    ['#a16a38', '#f0ca7c', '#ba8144', '#e8bd70', '#966235'].forEach((c, i) =>
      o.addColorStop(i / 4, c)
    );
    return o;
  };
  const hilos = (g, n, w, h, r) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.028)' : 'rgba(0,0,0,.055)';
      g.fillRect(r() * w, r() * h, 1.7, 1.7);
    }
  };
  // Medio disco: el eje queda en el centro del borde izquierdo de la lámina.
  const M = 440,
    N = 300;
  function pintarPano(g) {
    const oros = oro(g, M, 2 * M),
      f = g.createRadialGradient(0, M, M * 0.6, 0, M, M);
    f.addColorStop(0, '#0f1d17');
    f.addColorStop(0.36, '#2f4c38');
    f.addColorStop(0.7, '#22392c');
    f.addColorStop(1, '#0d1914');
    g.fillStyle = f;
    g.fillRect(0, 0, M, 2 * M);
    hilos(g, 4000, M, 2 * M, azar(31));
    g.strokeStyle = oros;
    for (const [e, w] of [
      [0.968, 2.4],
      [0.948, 0.9],
      [0.662, 0.9],
    ]) {
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, M, M * e, 0, tau);
      g.stroke();
    }
    for (let i = 0; i < 144; i++) {
      const a = (i * tau) / 144,
        l = i % 6 === 0,
        r0 = l ? 0.916 : 0.931;
      g.lineWidth = l ? 2 : 0.8;
      g.beginPath();
      g.moveTo(M * r0 * Math.cos(a), M + M * r0 * Math.sin(a));
      g.lineTo(M * 0.948 * Math.cos(a), M + M * 0.948 * Math.sin(a));
      g.stroke();
    }
  }
  function pintarNoche(g, id) {
    const M = N;
    const [a, b, d] = FONDOS[id] || FONDOS.hielo,
      r = azar(id.length * 97 + id.charCodeAt(0)),
      n = g.createRadialGradient(0, M, M * 0.18, 0, M, M);
    n.addColorStop(0, d);
    n.addColorStop(0.5, b);
    n.addColorStop(0.8, a);
    n.addColorStop(1, d);
    g.fillStyle = n;
    g.fillRect(0, 0, M, 2 * M);
    hilos(g, 1700, M, 2 * M, r);
    g.strokeStyle = g.fillStyle = oro(g, M, 2 * M);
    for (let i = 0; i < 110; i++) {
      const A = (r() - 0.5) * Math.PI,
        e = M * (0.42 + 0.54 * r());
      g.globalAlpha = 0.25 + 0.65 * r();
      estrella(g, e * Math.cos(A), M + e * Math.sin(A), 1.6 + 4.6 * r() ** 3);
    }
    // La constelación une los seis encajes.
    g.globalAlpha = 0.72;
    g.lineWidth = 1.4;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const { r: e, a: A } = DENTRO(i);
      g.lineTo(
        (M * e * Math.cos(A)) / NOCHE,
        M + (M * e * Math.sin(A)) / NOCHE
      );
    }
    g.stroke();
    g.globalAlpha = 1;
  }
  // Nácar con mares y cráteres: claro, con visos rosados y verdes.
  function pintarNacar(g, W) {
    const r = azar(97),
      R = W / 2,
      b = g.createRadialGradient(W * 0.38, W * 0.32, W * 0.05, R, R, R);
    b.addColorStop(0, '#e2d6bd');
    b.addColorStop(0.5, '#c6c0ae');
    b.addColorStop(0.84, '#999d92');
    b.addColorStop(1, '#6a7371');
    g.fillStyle = b;
    g.fillRect(0, 0, W, W);
    for (const [x, y, k, c] of [
      [0.36, 0.34, 0.2, 0.55],
      [0.55, 0.27, 0.13, 0.45],
      [0.3, 0.55, 0.15, 0.42],
      [0.62, 0.52, 0.2, 0.36],
      [0.47, 0.71, 0.12, 0.36],
      [0.72, 0.36, 0.1, 0.4],
      [0.24, 0.42, 0.09, 0.3],
    ])
      for (let i = 0; i < 7; i++) {
        const X = (x + (r() - 0.5) * k * 0.9) * W,
          Y = (y + (r() - 0.5) * k * 0.8) * W,
          q = k * W * (0.4 + 0.5 * r()),
          m = g.createRadialGradient(X, Y, q * 0.15, X, Y, q);
        m.addColorStop(0, `rgba(74,90,96,${c * 0.5})`);
        m.addColorStop(0.75, `rgba(84,100,106,${c * 0.3})`);
        m.addColorStop(1, 'rgba(120,138,144,0)');
        g.fillStyle = m;
        g.fillRect(X - q, Y - q, 2 * q, 2 * q);
      }
    g.globalCompositeOperation = 'soft-light';
    for (const [a, c] of [
      [0.6, '#ff9fae'],
      [2.1, '#7fe3c4'],
      [3.7, '#9dbcff'],
      [5.1, '#ffdf8f'],
    ]) {
      const X = R + Math.cos(a) * R * 0.55,
        Y = R + Math.sin(a) * R * 0.55,
        m = g.createRadialGradient(X, Y, 0, X, Y, R * 0.8);
      m.addColorStop(0, c);
      m.addColorStop(1, c + '00');
      g.fillStyle = m;
      g.fillRect(0, 0, W, W);
    }
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 46; i++) {
      const a = r() * tau,
        d = Math.sqrt(r()) * R * 0.92,
        q = W * (0.004 + 0.02 * r() * r()),
        x = R + d * Math.cos(a),
        y = R + d * Math.sin(a);
      g.lineWidth = q * 0.42;
      g.strokeStyle = 'rgba(255,250,232,.5)';
      g.beginPath();
      g.arc(x, y, q, 0.4, 2.9);
      g.stroke();
      g.strokeStyle = 'rgba(92,108,114,.42)';
      g.beginPath();
      g.arc(x, y, q, 3.5, 6);
      g.stroke();
    }
  }
  const QUARTO = Math.PI / 2,
    ARRIBA = vec(0, 0, 1);
  const sector = (t, id, r0, r1) =>
    t.mesh('luna-' + id, (poly) => {
      const n = poly.lean ? 2 : 4,
        m = poly.lean ? 26 : 72;
      const v = (i, j) => {
        const r = mix(r0, r1, i / n),
          a = -QUARTO + (j * Math.PI) / m;
        return {
          p: po(r, a),
          uv: {
            x: (r / r1) * Math.cos(a),
            y: 0.5 + 0.5 * (r / r1) * Math.sin(a),
          },
        };
      };
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const q = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)];
          poly(
            q.map((a) => a.p),
            ARRIBA,
            q.map((a) => a.uv),
            8
          );
        }
    });
  const cupula = (t) =>
    t.mesh('luna-cupula', (poly) => {
      const n = poly.lean ? 9 : 20,
        m = poly.lean ? 28 : 72,
        alto = 0.115,
        H = (x, y) =>
          alto * Math.sqrt(Math.max(0, 1 - Math.min(1, x * x + y * y) * 0.985));
      const v = (i, j) => {
        const r = i / n,
          a = (j * tau) / m,
          x = r * Math.cos(a),
          y = r * Math.sin(a),
          e = 0.012;
        return {
          p: vec(x, y, H(x, y)),
          n: unit(
            vec(
              (H(x - e, y) - H(x + e, y)) / (2 * e),
              (H(x, y - e) - H(x, y + e)) / (2 * e),
              1
            )
          ),
          uv: { x: 0.5 + x * 0.5, y: 0.5 + y * 0.5 },
        };
      };
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const q = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)];
          poly(
            q.map((a) => a.p),
            q.map((a) => a.n),
            q.map((a) => a.uv),
            45
          );
        }
    });
  const LLANTA = [
    [0.988, 0.045],
    [0.996, 0.06],
    [1.02, 0.064],
    [1.05, 0.062],
    [1.07, 0.052],
    [1.08, 0.034],
    [1.078, -0.03],
  ];
  function llanta(poly) {
    const n = poly.lean ? 36 : 96;
    for (let i = 1; i < LLANTA.length; i++) {
      const [r0, h0] = LLANTA[i - 1],
        [r1, h1] = LLANTA[i],
        v = unit(vec(h0 - h1, 0, r1 - r0)),
        N = (a) =>
          unit(vec(v.x * Math.cos(a), v.x * Math.sin(a), Math.abs(v.z) + 0.2)),
        U = (k, r) => ({
          x: 0.03 + 0.94 * Math.abs((((k * 2) / n) % 2) - 1),
          y: clamp((r - 0.98) * 8, 0.05, 0.95),
        });
      for (let j = 0; j < n; j++) {
        const a = -QUARTO + (j * Math.PI) / n,
          b = a + Math.PI / n;
        poly(
          [po(r0, a, h0), po(r0, b, h0), po(r1, b, h1), po(r1, a, h1)],
          [N(a), N(b), N(b), N(a)],
          [U(j, r0), U(j + 1, r0), U(j + 1, r1), U(j, r1)],
          45
        );
      }
    }
    // El listón recto: sólo se ve mientras la bandeja sale o entra.
    const L = 1.079,
      e = 0.034,
      y = 0.06,
      uv = (p) => ({
        x: 0.05 + 0.9 * ((p.y + L) / (2 * L)),
        y: 0.2 + 0.6 * clamp((p.z + 0.03) * 8, 0, 1),
      }),
      q = (pts, n) => poly(pts, n, pts.map(uv), 45);
    q([vec(-e, -L, y), vec(0, -L, y), vec(0, L, y), vec(-e, L, y)], ARRIBA);
    q(
      [vec(-e, -L, -0.03), vec(-e, -L, y), vec(-e, L, y), vec(-e, L, -0.03)],
      unit(vec(-1, 0, 0.3))
    );
    for (const s of [-1, 1])
      q(
        [
          vec(-e, s * L, -0.03),
          vec(0, s * L, -0.03),
          vec(0, s * L, y),
          vec(-e, s * L, y),
        ],
        vec(0, s, 0)
      );
  }
  const arco = (e, h, n = 128) =>
    Array.from({ length: n + 1 }, (_, i) =>
      po(e, -QUARTO + (i * Math.PI) / n, h)
    );
  const LADOS = { 4: 3, 6: 4, 8: 6, 10: 5, 12: 5, 20: 6 };
  function dado(taller, op, d, donde, radio, giroZ, k = 1) {
    let q = dockedAttitude(d.sides, cara(d.sides), view.portrait);
    if (giroZ) {
      const e = new C.Quaternion();
      e.setFromAxisAngle(ARRIBA, view.portrait ? -giroZ : giroZ);
      q = e.mult(q);
    }
    const R = radio * k;
    taller.die(
      { sides: d.sides, finish: d.finish, marks: d.marks, key: d.key },
      { q, x: 0, y: 0, z: 0 },
      R,
      {
        point: donde.vadd(vec(0, 0, restingHeight(d, q) * (R / d.size))),
        ...op,
      }
    );
  }
  function pintaNoche(t, taller, op, g, fam, w) {
    const { c, R } = g,
      noche = t.surface(
        'luna-noche-' + fam.id,
        taller.stamp,
        N,
        2 * N,
        (q) => pintarNoche(q, fam.id),
        1.5
      );
    t.add(
      sector(t, 'noche', 0, 1),
      noche,
      c.vadd(vec(0, 0, 0.0688)),
      spin(w, R * NOCHE),
      op
    );
    fam.dice.forEach((entrada, i) => {
      const { r, a } = DENTRO(i),
        d = bancoDados.muestra(entrada),
        donde = c.vadd(po(r * R, a + w, 0.07)),
        radio = talla(g, d.sides, 1);
      if (coleccionDeDados.falta(d)) {
        // De lo que falta queda su contorno, como una estrella por descubrir.
        const n = LADOS[d.sides];
        hardware(
          t,
          'luna-huella-' + n,
          donde.vadd(vec(0, 0, 0.004)),
          (poly) =>
            tube(
              poly,
              Array.from({ length: n + 1 }, (_, j) =>
                po(1, (j * tau) / n - QUARTO + (n === 4 ? Math.PI / 4 : 0))
              ),
              0.035,
              19,
              5
            ),
          {
            basis: spin(w - g.psi, radio * 0.94),
            metal: [0.72, 0.55, 0.33],
            ...op,
          }
        );
        return;
      }
      const k = nace(d);
      if (k > 0.02)
        dado(
          taller,
          op,
          d,
          donde,
          radio,
          w - g.psi,
          k * (s.sobre === d ? 1.09 : 1)
        );
    });
  }
  function pintaBandeja(t, taller, op, g, W) {
    const { c, R } = g,
      base = spin(W, R),
      f = actual();
    t.add(
      sector(t, 'pano', NOCHE - 0.012, 1),
      t.surface('luna-pano', taller.stamp, M, 2 * M, pintarPano, 1.3),
      c.vadd(vec(0, 0, 0.0695)),
      base,
      op
    );
    const capas =
      s.vuelta > 0.001
        ? [
            [familia(s.antes), W - g.sentido * (1 - s.vuelta) * Math.PI],
            [f, W + g.sentido * s.vuelta * Math.PI],
          ]
        : [[f, W]];
    for (const [fam, w] of capas) if (fam) pintaNoche(t, taller, op, g, fam, w);
    const nogal = t.surface(
      'luna-nogal',
      taller.stamp,
      640,
      60,
      (q) => {
        paintJoineryStock(q, 0, 0, 640, 60);
        q.fillStyle = '#ffc48a1c';
        q.fillRect(0, 0, 640, 60);
      },
      1
    );
    t.add(t.mesh('luna-llanta', llanta), nogal, c, base, {
      brass: true,
      ...op,
    });
    hardware(
      t,
      'luna-filetes',
      c,
      (poly) => {
        for (const [e, q, h] of [
          [0.985, 0.0062, 0.05],
          [1.008, 0.0036, 0.064],
          [1.06, 0.0036, 0.058],
        ])
          tube(poly, arco(e, h), q, 19, 8);
      },
      { basis: base, ...op }
    );
    hardware(
      t,
      'luna-junquillo',
      c.vadd(vec(0, 0, 0.071)),
      (poly) => tube(poly, arco(NOCHE - 0.002, 0), 0.0066, 19, 8),
      { basis: base, ...op }
    );
    if (g.clip) {
      // El marco del tablero le da sombra: la bandeja sale de debajo.
      const sombra = t.surface(
        'luna-sombra',
        1,
        96,
        8,
        (q) => {
          const l = q.createLinearGradient(0, 0, 96, 0);
          l.addColorStop(0, '#040302c8');
          l.addColorStop(0.35, '#0403026e');
          l.addColorStop(1, '#04030200');
          q.fillStyle = l;
          q.fillRect(0, 0, 96, 8);
        },
        1
      );
      t.add(
        t.mesh('luna-sombra', (poly) =>
          volumen.plane(
            poly,
            [volumen.box(1, 1, 0)],
            0,
            (p) => ({ x: p.x, y: p.y }),
            16
          )
        ),
        sombra,
        vec(c.x, c.y - R * 0.985, c.z + 0.0712),
        [R * 0.2, 0, 0, 0, R * 1.97, 0, 0, 0, 1],
        { noShadow: true, ...op }
      );
    }
    bancoDados.familias[0].dice.forEach((entrada, i) => {
      const { r, a } = FUERA(i),
        d = bancoDados.muestra(entrada),
        k = nace(d);
      if (k > 0.02)
        dado(
          taller,
          op,
          d,
          c.vadd(po(r * R, a + W, 0.072)),
          talla(g, d.sides, 0),
          W - g.psi,
          k * (s.sobre === d ? 1.09 : 1)
        );
    });
    const l = familias(),
      gema = t.mesh('luna-gema', (poly) => orb(poly, vec(0, 0, 0), 1, 1, 0.55));
    l.forEach((fam, i) => {
      const { r, a } = cuenta(i, l.length),
        viva = fam === f,
        encima = s.sobre === fam,
        donde = c.vadd(po(r * R, a + W, 0.06 * R)),
        k = (viva ? 0.033 : encima ? 0.031 : 0.027) * R,
        id = GEMA[fam.id] || fam.id,
        piel = surfaces[id] && t.skin(surfaces[id], () => surfaces[id]);
      hardware(
        t,
        'luna-engaste',
        donde,
        (poly) =>
          lathe(
            poly,
            [
              [1.42, -0.1],
              [1.38, 0.12],
              [1.2, 0.26],
              [1.02, 0.2, 4],
            ],
            19,
            32
          ),
        {
          basis: spin(0, k),
          metal: viva ? [1, 0.84, 0.52] : [0.82, 0.62, 0.36],
          ...op,
        }
      );
      if (piel)
        t.add(gema, piel, donde, [k, 0, 0, 0, k, 0, 0, 0, k], {
          metal: finishMetal[id].map((n) => n / 255),
          finish: id,
          stock: piel,
          signal: Math.max(
            viva ? 0.34 : encima ? 0.18 : 0,
            coleccionDeDados.brilla(fam.id)
          ),
          ...op,
        });
    });
  }
  // Guardada, la bandeja sigue lista sin dibujarse: la primera vez que sale
  // la luna responde como la décima. La piedra a la que se apunta, también.
  function preparada(t, taller, g, soloNoche) {
    const mudo = {
      ...t,
      add: (malla, piel, p, b, o = {}) => t.conservar(malla, piel, o.stock),
    };
    const mano = {
      ...taller,
      die: (d) =>
        t.conservar(
          t.dieMesh(d.sides),
          t.atlas(d.sides, d.finish, d.marks || 'normal'),
          t.skin(surfaces[d.finish], () => surfaces[d.finish])
        ),
    };
    if (soloNoche) pintaNoche(mudo, mano, {}, g, soloNoche, 0);
    else pintaBandeja(mudo, mano, {}, g, 0);
  }
  function build(t, shape, hit, taller) {
    z0 = abajo()
      ? Math.max(shape.tapa.z, shape.ficha?.z ?? 0, shape.cajon?.z ?? 0) + 0.05
      : shape.tapa.z + 0.023;
    const g = sitio(),
      { c, R } = g,
      op = g.clip ? { clip: g.clip } : {},
      W = giro(g);
    if (s.a > 0.003) pintaBandeja(t, taller, op, g, W);
    else preparada(t, taller, g);
    if (s.sobre?.dice && s.sobre !== actual()) preparada(t, taller, g, s.sobre);
    // La luna es el tirador. Gira con la bandeja y se enciende al guardar.
    const nacar = t.surface(
        'luna-nacar',
        5,
        460,
        460,
        (q) => pintarNacar(q, 460),
        1
      ),
      eje = c.vadd(vec(0, 0, 0.085)),
      k = LUNA * R * (s.mira ? 1.035 : 1);
    t.add(cupula(t), nacar, eje, spin(0.5 + W, k), {
      signal: s.brillo * 0.5 + (s.mira ? 0.06 : 0),
      ...op,
    });
    hardware(
      t,
      'luna-bisel',
      eje,
      (poly) =>
        lathe(
          poly,
          [
            [0.985, -0.1],
            [1.012, -0.09],
            [1.05, -0.02],
            [1.056, 0.004],
            [1.04, 0.026],
            [1.0, 0.036],
            [0.984, 0.02, 4],
          ],
          19,
          96
        ),
      { basis: spin(0, k * 1.008), ...op }
    );
    hit({
      type: 'luna',
      label: s.abierta ? 'Guardar los dados' : 'Sacar los dados',
      point: g.abajo ? eje : eje.vadd(vec(k * 0.45, 0, 0)),
      radius: k * 0.72,
      target: canvas,
    });
    if (s.a > 0.98)
      hit({
        type: 'estuche',
        r: volumen.rect(caja(true), z0 + 0.07),
        target: canvas,
      });
  }
  // Un dado recién cogido vuelve a nacer en su sitio.
  function nace(d) {
    const edad = d.refill == null ? 1 : elapsed - d.refill;
    if (edad >= 0.52) return 1;
    visualDirty = true;
    return edad < 0.24 ? 0 : suave((edad - 0.24) / 0.28);
  }

  // ---- El contacto de la luna: un botón invisible con su media silueta
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.id = 'luna-dados';
  boton.hidden = true;
  boton.dataset.masterUi = '';
  boton.setAttribute('aria-expanded', 'false');
  $('scene').append(boton);
  boton.addEventListener('click', () => abrir());
  for (const [t, v] of [
    ['mouseenter', true],
    ['mouseleave', false],
    ['focus', true],
    ['blur', false],
  ])
    boton.addEventListener(t, () => {
      s.mira = v && matchMedia('(hover: hover)').matches;
      visualDirty = true;
    });
  function position(proyecta) {
    const fuera =
      camaraLibre.activa ||
      !!brujulaDeMesa.encuadre() ||
      document.body.hasAttribute('data-mirada');
    if (boton.hidden !== fuera) boton.hidden = fuera;
    if (fuera) return;
    const g = sitio(),
      k = g.R * LUNA,
      a = proyecta(
        g.abajo
          ? vec(g.c.x - k, g.c.y - k, z0 + 0.09)
          : vec(g.c.x, g.c.y - k, z0 + 0.09)
      ),
      b = proyecta(
        g.abajo
          ? vec(g.c.x + k, g.c.y, z0 + 0.09)
          : vec(g.c.x + k, g.c.y + k, z0 + 0.09)
      ),
      w = Math.max(44, b.x - a.x),
      h = Math.max(44, b.y - a.y);
    Object.assign(boton.style, {
      left: (g.abajo ? (a.x + b.x - w) / 2 : a.x) + 'px',
      top: (g.abajo ? b.y - h : (a.y + b.y - h) / 2) + 'px',
      width: w + 'px',
      height: h + 'px',
    });
    boton.dataset.lado = g.abajo ? 'abajo' : 'derecha';
    const n = s.abierta ? 'Guardar los dados' : 'Sacar los dados';
    if (boton.title !== n) {
      boton.title = n;
      boton.setAttribute('aria-label', n);
    }
  }
  function start() {
    try {
      if (sessionStorage.getItem(memoria) === '1' && !abajo()) {
        s.abierta = true;
        s.a = 1;
        document.body.setAttribute('data-luna-fuera', '');
      }
    } catch {
      /* sin memoria */
    }
    // Abierta por abajo queda sobre la ficha: su contacto va antes que ella.
    addEventListener(
      'pointerdown',
      (e) => {
        if (
          !e.isPrimary ||
          e.button ||
          camaraLibre.activa ||
          flight ||
          (heldDie && !heldDie.gathering) ||
          !(e.target instanceof Element) ||
          !$('scene').contains(e.target) ||
          e.target.closest('dialog,.carta-viva,#luna-dados')
        )
          return;
        const pt = tablePoint({ x: e.clientX, y: e.clientY });
        if (!contiene(pt)) {
          if (abajo() && s.abierta && !heldDie) abrir(false);
          return;
        }
        if (heldDie) return;
        bancoDados.recoger(e);
      },
      true
    );
    addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch' || e.buttons || camaraLibre.activa)
          return;
        const pt =
            e.target === canvas &&
            s.a > 0.98 &&
            tablePoint({ x: e.clientX, y: e.clientY }),
          f = pt && contiene(pt) && cuentaEn(pt),
          d =
            pt &&
            !f &&
            contiene(pt) &&
            huecos(bancoDados.muestra).find(
              (h) =>
                Math.hypot(
                  pt.x - h.zone.x - h.zone.w / 2,
                  pt.y - h.zone.y - h.zone.h / 2
                ) <
                  h.zone.w * 0.5 && !coleccionDeDados.falta(h.d)
            )?.d,
          o = f || d || null;
        if (o !== s.sobre) {
          s.sobre = o;
          canvas.title = f
            ? f.piedra
              ? 'Dados de ' + f.name.toLowerCase()
              : f.id === 'arma'
                ? 'Dados de acero'
                : 'Dados de crítico'
            : '';
          visualDirty = true;
        }
        if (o) {
          canvas.style.cursor = f ? 'pointer' : 'grab';
          e.stopImmediatePropagation();
        }
      },
      true
    );
    const avanzar = animateGrip;
    animateGrip = function crecerDado(dt) {
      crecer(dt);
      avanzar(dt);
    };
  }
  return {
    activa: true,
    sitio,
    contiene,
    huecos,
    caja,
    hueco: () => caja(true),
    bocas,
    recibe,
    guardado,
    recoger,
    abrir,
    elegir,
    build,
    position,
    start,
    abajo,
    get abierta() {
      return s.abierta;
    },
    // Abierta por abajo, cubre lo que hubiera en ese borde.
    tapa: () => s.a > 0.02 && abajo(),
    get mueve() {
      return pistas.size > 0;
    },
    get piedra() {
      return actual();
    },
    // Hasta dónde llega la madera. No cambia al abrir: así no se talla otra vez.
    terreno: () => {
      const t = view.tile,
        r = abajo() ? null : caja(true);
      return {
        left: -t * 0.9,
        top: -t * 0.48,
        right: Math.max(view.w + t * 1.25, r ? r.x + r.w + t * 0.8 : 0),
        bottom: Math.max(view.height + t * 0.87, r ? r.y + r.h + t * 0.72 : 0),
      };
    },
    // Bandeja entera en coordenadas de la mesa, para que nada se ponga debajo.
    reserva: () => {
      const g = sitio();
      return g.abajo
        ? null
        : {
            x: g.c.x,
            y: g.c.y - g.R * BORDE,
            w: g.R * BORDE,
            h: 2 * g.R * BORDE,
            z: z0,
          };
    },
    resumen: () => {
      const pantalla = (v) => {
          const q = camaraMapa.screen(screen(v));
          return { x: Math.round(q.x), y: Math.round(q.y) };
        },
        g = sitio(),
        l = familias();
      return {
        abierta: s.abierta,
        salida: Math.round(s.a * 100) / 100,
        gira: pistas.size > 0,
        piedra: actual()?.id,
        abajo: !!g.abajo,
        luna: pantalla(
          g.c.vadd(
            g.abajo
              ? vec(0, -g.R * LUNA * 0.5, 0.09)
              : vec(g.R * LUNA * 0.5, 0, 0.09)
          )
        ),
        cuentas:
          s.a > 0.9
            ? l.map((f, i) => {
                const c = cuenta(i, l.length);
                return {
                  id: f.id,
                  ...pantalla(g.c.vadd(po(c.r * g.R, c.a + g.psi, 0.06 * g.R))),
                };
              })
            : [],
        dados: huecos(bancoDados.muestra).map((h) => ({
          id: h.d.bankEntry.key,
          falta: coleccionDeDados.falta(h.d),
          ...pantalla(
            g.c.vadd(
              po(
                (h.anillo ? DENTRO : FUERA)(
                  h.d.bankEntry ? [4, 6, 8, 10, 12, 20].indexOf(h.d.sides) : 0
                ).r * g.R,
                (h.anillo ? DENTRO : FUERA)(
                  [4, 6, 8, 10, 12, 20].indexOf(h.d.sides)
                ).a + g.psi,
                0.07 + h.radio * 0.5
              )
            )
          ),
        })),
      };
    },
  };
})());
