// Herrajes de Blender. La regla interior queda entera y el nogal se ensancha
// en los tres alojamientos. Todas las cotas están en unidades de loseta.
const relojeriaDeMesa = (() => {
  const { largos } = troquelMandos;
  const eje = 0.202;
  const ala = 0.215;
  // En la vista general se reserva el espacio que ocupa un herraje a escala
  // legible. Con 26 filas la brújula puede medir varias casillas de ancho.
  // Los dos acabados comparten encuadre durante la comparación.
  function encaje(
    w,
    h,
    cols,
    q,
    rail,
    pitch,
    scale,
    alto,
    disponible,
    side,
    soloJugador
  ) {
    if (!canteria?.huecos) return { scale, arriba: 0, abajo: 0 };
    const movil = h <= 535 || w <= 900;
    const pendiente = Math.sqrt(1 - q * q);
    function altura(s) {
      const t = pitch * s;
      const libre = Math.max(0.4, cols - 2 * margen(cols, rail));
      const k = Math.min(escala(t, movil), libre / largos.mapa) * t;
      const ribete = rail * t * 0.52 * q;
      const tapa = (rail - 0.058) * t;
      const arriba = soloJugador
        ? 0
        : Math.max(
            0,
            ribete +
              k * (0.465 * q + 0.114 * pendiente) -
              tapa +
              (w <= 620 ? 4 : -1)
          );
      const abajo = Math.max(
        0,
        ribete +
          k * 0.547 * q +
          t * 0.159 * pendiente -
          tapa +
          (side ? 0 : 9 - 0.55 * t)
      );
      return { scale: s, arriba, abajo };
    }
    let izda = 0,
      dcha = scale;
    for (let i = 0; i < 10; i++) {
      const s = i ? 0.5 * (izda + dcha) : scale;
      const e = altura(s);
      if (alto * s + e.arriba + e.abajo <= disponible) {
        if (!i) return e;
        izda = s;
      } else dcha = s;
    }
    return altura(izda || dcha);
  }
  const margen = (cols, rim) =>
    Math.max(0.4, Math.min(0.25 * cols, rim * 1.53 + 0.064));
  const escala = (tile, movil) => clamp(tile, movil ? 91 : 103, 167) / tile;

  function reparto() {
    const { cols, rows, tile, height, w } = view;
    const { rim } = tallerNogal;
    const movil = height <= 535 || w <= 900;
    const espacio = margen(cols, rim);
    const norte = [],
      sur = [];
    // La escala depende de la mesa antes del zoom. El instrumento puede
    // desaparecer fuera de la vista, pero jamás se desliza por el listón.
    const util = Math.max(0.42, cols - 2 * espacio);
    const normal = escala(tile, movil);
    // Antes de sacar Zonas al borde de la pantalla, probar la pareja
    // con un mínimo de 73 px de anchura para el rótulo más corto.
    const par = util / (largos.mapa + largos.medida + 0.138);
    const incluirZona = muestrario.installed && par * tile >= 66;
    const k = incluirZona
      ? Math.min(normal, par)
      : Math.min(normal, util / largos.mapa);
    const s = Math.min(normal, util / 2.507);
    function sitio(lado, nombre, medio, escala, ancho, corto = false) {
      const inferior = lado === sur;
      const distancia = rim * 0.52 + (inferior ? 0.273 : ala) * escala;
      const centro = vec(
        medio,
        inferior ? rows + distancia : -distancia,
        tallerNogal.height + 0.008 * escala
      );
      const largo = ancho * escala;
      return { nombre, centro, largo, escala, corto, distancia };
    }
    const master =
      !globalThis.velasDeMesa && direccion.esMaster && !$('regla-tablero').hidden && !miradaDeMesa.vista;
    let mapa, zona;
    if (master) {
      const largo = k * largos.mapa;
      mapa = sitio(norte, 'mapa', cols - espacio - 0.5 * largo, k, largos.mapa);
      if (incluirZona) {
        zona = sitio(
          norte,
          'medida',
          espacio + 0.5 * k * largos.medida,
          k,
          largos.medida
        );
        norte.push(zona);
      }
      norte.push(mapa);
    }
    const pareja = direccion.esMaster;
    let ancho = pareja ? 2.447 : largos.medida;
    let factor = pareja ? s : Math.min(normal, util / ancho);
    const breve = factor * tile < 77;
    if (breve) {
      ancho = pareja ? 1.0 : 0.501;
      factor = Math.min(normal, util / ancho);
    }
    const izda = (cols - ancho * factor) * 0.5;
    const medir = sitio(
      sur,
      'medida',
      izda + factor * (breve ? 0.25 : largos.medida * 0.5),
      factor,
      breve ? 0.46 : largos.medida,
      breve
    );
    sur.push(medir);
    if (pareja)
      sur.push(
        sitio(
          sur,
          'senal',
          cols - izda - factor * (breve ? 0.25 : largos.senal * 0.5),
          factor,
          breve ? 0.46 : largos.senal,
          breve
        )
      );
    return { mapa, zona, norte, sur };
  }
  // Dejar libre la madera de las dos teclas. Si el tramo central es
  // estrecho, la ayuda va entre las pestañas de Máster y Partida.
  function sitioParaNota(r) {
    const { zona, mapa } = reparto();
    if (!mapa || !camaraLibre.volumen) return false;
    const { screen, table, scale } = camaraMapa;
    const punto = ({ centro, escala }) =>
      screen(volumen.screen(centro.vadd(vec(0, 0, 0.056 * escala))));
    const placa = punto(mapa),
      borde = mapa.escala * view.tile * scale;
    const izda = zona
      ? punto(zona).x + zona.largo * 0.5 * view.tile * scale + 7
      : screen({ x: view.left, y: 0 }).x + 14;
    const dcha = placa.x - mapa.largo * 0.5 * view.tile * scale - 7;
    const cabeza = rawBoardPoint(
      0,
      document.querySelector('.mast').getBoundingClientRect().bottom
    ).y;
    const ancho = dcha - izda;
    const minimo = Math.max(168, 8 * parseFloat(getComputedStyle($('hint-title')).fontSize) * scale);
    let x, y, w;
    if (ancho >= minimo) {
      x = (izda + dcha) / 2;
      w = Math.min(r.w * scale, ancho);
      y = placa.y;
      r.altoLibre = Math.min(42, borde * view.q * .33);
    } else {
      const l = $('md-spine')?.getBoundingClientRect(),
        h = $('folio-abrir')?.getBoundingClientRect();
      const a =
        l?.width && l.top < 94 && l.left < 40
          ? rawBoardPoint(l.right + 5, 0).x
          : 9;
      const b =
        l?.width && l.top < 94 && l.left > 80
          ? rawBoardPoint(l.left - 5, 0).x
          : h?.width && h.bottom > cabeza + 6
            ? rawBoardPoint(h.left - 5, 0).x
            : view.w - 9;
      w = Math.min(356 * scale, b - a);
      x = clamp(screen({x:view.left+view.cols*view.tile*.5,y:0}).x, a+w/2, b-w/2);
      const techo = placa.y - borde * view.q * .22;
      y = (cabeza + techo) * 0.5;
      r.altoLibre=techo-cabeza;
      if (techo - cabeza < 13 || w < 110) {
        r.w = 0;
        return true;
      }
    }
    const p = table({ x: x - w * 0.5, y });
    r.x = p.x;
    r.h = parseFloat(getComputedStyle($('hint-title')).lineHeight) || r.h;
    r.y = p.y - r.h * 0.5;
    r.w = w / scale;
    return true;
  }
  function cajaMapa() {
    const d = reparto().mapa;
    if (!d) return null;
    const { centro, escala, largo } = d;
    const { tile, q } = view;
    const p = volumen.screen(
      centro.vadd(vec(-largo * 0.5, -0.21 * escala, 0.055 * escala))
    );
    return { x: p.x, y: p.y, w: largo * tile, h: 0.42 * escala * q * tile };
  }

  function texto(t, placa, enUso) {
    // Solo la tinta se estampa en el navegador. La esfera, la ventanilla y
    // la placa son sólidos. El número se obtiene de la regla mientras gira.
    const { nombre, rotulo } = placa;
    const medida = nombre === 'mapa' ? reglaDeCanto.size : '';
    const tipo = 'inscripcion/' + rotulo;
    const campos = medida
      ? [
          [-0.096, 0.446, 0.173, 0.0236, rotulo],
          [0.344, 0.325, 0.141, 0.0276, medida],
        ]
      : [[0.132, nombre === 'senal' ? 0.678 : 0.57, 0.178, 0.0236, rotulo]];
    const W = 800,
      H = 224;
    const arte = t.surface(
      tipo,
      [medida, enUso, document.fonts.status].join('/'),
      W,
      H,
      (g) => {
        g.textBaseline = 'alphabetic';
        g.textAlign = 'left';
        for (const [i, [, w, h, , txt]] of campos.entries()) {
          const ancho = i ? 311 : medida ? 489 : W;
          const max = (i ? 0.86 : 0.95) * ancho;
          g.font = '700 166px "Cinzel de clase",Georgia,serif';
          const m = g.measureText(txt);
          const sx = Math.min(
            max / (m.actualBoundingBoxRight + m.actualBoundingBoxLeft),
            ((ancho / w) * 0.154) / 166
          );
          const sy = Math.min(
            (0.76 * H) /
              (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
            ((H / h) * 0.159) / 166
          );
          g.save();
          g.translate((i ? 489 : 0) + ancho * 0.5, H * 0.5);
          g.scale(sx, sy);
          const x = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) * 0.5;
          const y =
            (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * 0.5;
          g.fillStyle = i ? '#fff5cd' : '#0d0e08';
          g.fillText(txt, x - 1, y + 7);
          g.fillStyle = i ? '#281d10' : enUso ? '#fff4c4' : '#f6e5bb';
          g.fillText(txt, x, y);
          g.restore();
        }
      },
      1
    );
    const sello = t.mesh(tipo, (poly) => {
      campos.forEach(([x, w, h, z], i) => {
        const u0 = i ? 489 / W : 0,
          u1 = i || !medida ? 1 : 489 / W;
        poly(
          [
            vec(x - w * 0.5, -h * 0.5, z),
            vec(x + w * 0.5, -h * 0.5, z),
            vec(x + w * 0.5, h * 0.5, z),
            vec(x - w * 0.5, h * 0.5, z),
          ],
          vec(0, 0, 1),
          [
            { x: u0, y: 0 },
            { x: u1, y: 0 },
            { x: u1, y: 1 },
            { x: u0, y: 1 },
          ],
          16
        );
      });
    });
    t.add(sello, arte, placa.centro, volumen.spin(0, placa.escala), {
      noShadow: true,
    });
  }
  function montar(t, d, rotulo, enUso = false) {
    const { nombre, centro, escala, largo } = d;
    const acabado = { joinery: true, brass: true, engaged: enUso };
    const piel = t.skin(deskWalnut, () => deskWalnut);
    const pieza = (id) =>
      t.mesh('fundicion/' + id, bastidorDeTaller.imported(troquelMandos[id]));
    t.add(pieza(nombre), piel, centro, volumen.spin(0, escala), acabado);
    const ejeX = centro.x - largo * 0.5 + eje * escala;
    if (nombre === 'mapa') {
      t.add(
        pieza('aguja'),
        piel,
        vec(ejeX, centro.y, centro.z),
        volumen.spin(brujulaDeMesa.angle, escala),
        acabado
      );
    }
    texto(t, { ...d, rotulo }, enUso);
    return ejeX;
  }
  function rueda(t, d, horizontal, n, hot, sujeto) {
    const { centro, escala, largo, corto } = d;
    const articulo = horizontal ? 'Ancho' : 'Alto';
    const x = corto ? centro.x : montar(t, d, articulo, hot);
    const base = vec(x, centro.y, centro.z + (sujeto ? 0.012 : 0) * escala);
    const { spin, plane, ringPath } = volumen;
    const piel = t.skin(deskWalnut, () => deskWalnut);
    const estilo = { joinery: true, brass: true, engaged: hot };
    function metal(id, angulo) {
      const modelo = t.mesh(
        'fundicion/' + id,
        bastidorDeTaller.imported(troquelMandos[id])
      );
      t.add(modelo, piel, base, spin(angulo, escala), estilo);
    }
    metal(
      'volante',
      reduced.matches ? 0 : (horizontal ? -1 : 1) * n * (Math.PI / 8)
    );
    metal('contador', horizontal ? 0 : Math.PI * 0.5);
    const tinta = t.surface(
      'cifra/' + articulo,
      [document.fonts.status, n].join('/'),
      192,
      192,
      (g) => {
        const txt = String(n);
        g.font = '800 129px "Cinzel de clase",Georgia,serif';
        g.textBaseline = 'alphabetic';
        g.textAlign = 'center';
        const m = g.measureText(txt);
        const y =
          96 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * 0.5;
        g.fillStyle = '#ffebc6';
        g.fillText(txt, 97, y + 3, 151);
        g.fillStyle = '#281e10';
        g.fillText(txt, 96, y, 151);
      },
      1
    );
    const sello = t.mesh('cifra-rueda', (poly) => {
      plane(
        poly,
        [ringPath(0, 0, 0.082, 28)],
        0.0822,
        (v) => ({ x: 0.5 + v.x / 0.164, y: 0.5 + v.y / 0.164 }),
        16
      );
    });
    t.add(sello, tinta, base, spin(0, escala), { noShadow: true });
    return {
      x: centro.x - largo * 0.5,
      y: centro.y - 0.208 * escala,
      w: largo,
      h: 0.416 * escala,
      z: base.z + 0.061 * escala,
    };
  }
  return { reparto, cajaMapa, montar, encaje, rueda, sitioParaNota };
})();
