/* Vista cenital de la mesa de ensayo. El dibujo está en coordenadas del
   tablero, incluidas las peanas, el agarre y la retícula de teclado. */
const Tallado = (() => {
  const w = 850,
    h = 546,
    m = 45,
    l = 152,
    pi = Math.PI;
  const assets = {};
  const caja = (p) => {
    const [x, y] = Bran.xy(p);
    return [m + x * l, m + y * l];
  };
  const centro = (p) => caja(p).map((v) => v + l / 2);
  function foto(nombre) {
    return new Promise((ok, fallo) => {
      const i = (assets[nombre] = new Image());
      i.onload = ok;
      i.onerror = () => fallo(new Error('Falta el recurso ' + nombre));
      i.src = recursos[nombre];
    });
  }
  async function cargar() {
    for (const k of [
      'nogal',
      'pano',
      'vida',
      'bran',
      'rosa',
      'mandoble',
      'hacha',
    ])
      document.documentElement.style.setProperty(
        '--' + k,
        'url("' + recursos[k] + '")'
      );
    await Promise.all([
      ...Object.keys(recursos).map(foto),
      document.fonts.load('700 18px Cinzel'),
    ]);
  }
  function volumen(c, x, y, u, v, colores) {
    const g = c.createLinearGradient(x, y, u, v);
    colores.forEach((v, i) => g.addColorStop(i / (colores.length - 1), v));
    return g;
  }
  const oro = [
    '#885229',
    '#f8db97',
    '#ad7541',
    '#fee5a7',
    '#885326',
    '#d6af60',
    '#fce6b8',
  ];
  const bronce = [
    '#864835',
    '#f2bf8c',
    '#955336',
    '#dd9365',
    '#54261c',
    '#bd704a',
    '#f7bd83',
  ];
  function pol(c, p, fill, borde, g = 1) {
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (borde) {
      c.strokeStyle = borde;
      c.lineWidth = g;
      c.stroke();
    }
  }
  function bisel(c, x, y, a, b, r, color, borde, g = 1) {
    pol(
      c,
      [
        [x + r, y],
        [x + a - r, y],
        [x + a, y + r],
        [x + a, y + b - r],
        [x + a - r, y + b],
        [x + r, y + b],
        [x, y + b - r],
        [x, y + r],
      ],
      color,
      borde,
      g
    );
  }
  function disco(c, x, y, r, color, borde, g = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * pi);
    if (color) {
      c.fillStyle = color;
      c.fill();
    }
    if (borde) {
      c.strokeStyle = borde;
      c.lineWidth = g;
      c.stroke();
    }
  }
  function linea(c, a, b, u, v, t, g = 1) {
    c.beginPath();
    c.moveTo(a, b);
    c.lineTo(u, v);
    c.strokeStyle = t;
    c.lineWidth = g;
    c.stroke();
  }
  function texto(c, t, x, y, size, color = '#f2deac') {
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 ' + size + 'px Cinzel, Georgia, serif';
    c.fillStyle = '#160d08';
    c.fillText(t, x + 0.6, y + 1.4);
    c.fillStyle = color;
    c.fillText(t, x, y);
    c.restore();
  }
  function sombra(c, a, b, blur, alfa = 0.65) {
    c.shadowColor = 'rgba(12,6,2,' + alfa + ')';
    const ratio = c.getTransform().a;
    c.shadowOffsetX = a * ratio;
    c.shadowOffsetY = b * ratio;
    c.shadowBlur = blur * ratio;
  }
  function roseton(c, x, y, r) {
    const metal = volumen(c, x - r, y - r, x + r, y + r, oro);
    disco(c, x, y, r, '#172a27', metal, 2.4);
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4;
      const v = i % 2 ? 0.54 : 0.9;
      const p = [x + Math.cos(a) * r * v, y + Math.sin(a) * r * v];
      const q = [x - Math.sin(a) * r * 0.17, y + Math.cos(a) * r * 0.17];
      pol(c, [[x, y], p, q], '#c79751');
      pol(c, [[x, y], p, [2 * x - q[0], 2 * y - q[1]]], '#f2dfb6');
    }
    disco(c, x, y, 2, metal);
  }
  function tallarMarco(c) {
    const oroViejo = volumen(c, 0, 0, w, h, oro);
    c.save();
    bisel(c, 1, 1, w - 2, h - 2, 24);
    c.clip();
    c.drawImage(assets.nogal, 0, 0, w, h);
    bisel(c, 1, 1, w - 2, h - 2, 24, '#5527043b', '#1c1007', 4);
    for (const [d, color, g] of [
      [4, oroViejo, 2],
      [9, '#301b0c', 4],
      [12, '#ba854d', 1.8],
      [16, oroViejo, 2],
      [39, oroViejo, 2],
      [42, '#0c0d0a', 4],
    ]) {
      bisel(
        c,
        d,
        d,
        w - d * 2,
        h - d * 2,
        Math.max(3, 25 - d * 0.68),
        d === 16 ? '#1e322e' : null,
        color,
        g
      );
    }
    for (const i of [1, -1]) {
      const y = i === 1 ? 28 : h - 28;
      for (let j = 0; j < 5; j++)
        texto(c, 'ABCDE'[j], m + l * (j + 0.5), y + 1, 19);
      const x = i === 1 ? 28 : w - 28;
      for (let j = 0; j < 3; j++)
        texto(c, String(j + 1), x, m + l * (j + 0.5) + 1, 19);
      for (let j = 1; j < 50; j++) {
        const d = m + (j * l) / 10;
        if (j % 10 === 5) continue;
        if (j % 10 === 0) {
          pol(
            c,
            [
              [d, y - 6],
              [d + 4, y],
              [d, y + 6],
              [d - 4, y],
            ],
            oroViejo,
            '#080906',
            1
          );
          if (j < 30)
            pol(
              c,
              [
                [x - 6, d],
                [x, d - 4],
                [x + 6, d],
                [x, d + 4],
              ],
              oroViejo,
              '#080906',
              1
            );
        } else {
          linea(c, d, y + i * 7, d, y + i * 10, '#b99b62', 0.9);
          if (j < 30) linea(c, x + i * 7, d, x + i * 10, d, '#b99b62', 0.9);
        }
      }
      for (const j of [1, -1]) {
        c.save();
        c.translate(i === 1 ? 0 : w, j === 1 ? 0 : h);
        c.scale(i, j);
        const metal = volumen(c, 5, 0, 64, 52, oro);
        c.beginPath();
        c.moveTo(6, 24);
        c.lineTo(24, 6);
        c.lineTo(105, 6);
        c.bezierCurveTo(93, 20, 60, 8, 35, 35);
        c.bezierCurveTo(8, 60, 20, 93, 6, 105);
        c.closePath();
        c.fillStyle = metal;
        c.fill();
        c.strokeStyle = '#42220d';
        c.lineWidth = 1.5;
        c.stroke();
        pol(
          c,
          [
            [11, 26],
            [26, 11],
            [62, 11],
            [40, 20],
            [20, 40],
            [11, 62],
          ],
          '#25403a',
          metal
        );
        roseton(c, 24, 24, 12);
        for (const [a, b] of [
          [11, 77],
          [77, 11],
        ]) {
          disco(c, a, b, 3.8, metal, '#543016');
          linea(c, a - 1.6, b + 1.6, a + 1.6, b - 1.6, '#482610', 1);
        }
        c.restore();
      }
    }
    c.restore();
  }

  function piedra(c, x, y, n) {
    const idx = (43 * n) % 73;
    const metal = volumen(c, x, y, x + l * 0.56, y + l, [
      '#b1aa8d',
      '#605950',
      '#362e26',
      '#191813',
    ]);
    c.save();
    sombra(c, 5, 8, 8, 0.78);
    bisel(c, x + 1, y + 1, l - 2, l - 1, 8, metal, '#10100f', 1.2);
    c.restore();
    // Bloques labrados a soga y tizón, juntas desplazadas y caras con veta diferente.
    const tam = (col, fila, a, b, seed) => {
      c.save();
      const xx = x + col,
        yy = y + fila;
      bisel(c, xx, yy, a, b, 5, '#342c26', '#191612', 2);
      bisel(c, xx, yy, a, b - 5, 4, metal);
      bisel(c, xx + 2, yy + 1, a - 4, b - 8, 3, '#554c3c');
      c.clip();
      c.globalAlpha = 0.72;
      c.drawImage(
        assets.roca,
        (37 * seed) % 863,
        (157 * seed) % 987,
        a * 2.35,
        b * 2.35,
        xx,
        yy,
        a,
        b
      );
      c.globalAlpha = 1;
      c.fillStyle = volumen(c, xx, yy, xx, yy + b, [
        '#3d372a40',
        '#342e27a0',
        '#241f1fcc',
      ]);
      c.fillRect(xx, yy, a, b);
      c.restore();
      linea(c, xx + 6, yy + 2, xx + a - 6, yy + 2, '#efe7c362', 1.4);
    };
    tam(2, 2, 148, 49, idx);
    const corte = 49 + (idx % 54);
    tam(2, 52, corte - 2, 49, idx + 1);
    tam(corte + 1, 52, 149 - corte, 49, idx + 2);
    tam(2, 102, 148, 49, idx + 3);
  }
  function losa(c, pos, n) {
    const [x, y] = caja(pos);
    if (Bran.rocas.includes(pos)) {
      piedra(c, x, y, n);
      return;
    }
    const filo = volumen(c, x, y, x + l * 0.35, y + l, [
      '#9eaca3',
      '#5a7069',
      '#273b35',
      '#0d1414',
    ]);
    bisel(c, x + 0.5, y + 0.5, l - 1, l - 1, 5, filo, '#0b100f', 2.2);
    c.save();
    bisel(c, x + 3, y + 2.5, l - 6, l - 6.5, 4, '#405852');
    c.clip();
    // El canal alfa de la piedra guarda la rugosidad de Velada.
    c.drawImage(
      assets.pizarra,
      (n % 5) * 302,
      Math.floor(n / 5) * 455,
      302,
      302,
      x,
      y,
      l,
      l
    );
    c.save();
    const [cx, cy] = centro('C2');
    disco(c, cx, cy, 134, null);
    c.clip();
    c.globalAlpha = 0.65;
    c.drawImage(assets.rosa, 0, 0, 1024, 1024, cx - 135, cy - 135, 270, 270);
    c.restore();
    const ambient = c.createRadialGradient(
      x + 68,
      y + 55,
      28,
      x + 68,
      y + 55,
      120
    );
    ambient.addColorStop(0, '#fffada0c');
    ambient.addColorStop(1, '#0c191953');
    c.fillStyle = ambient;
    c.fillRect(x, y, l, l);
    c.restore();
    linea(c, x + 7, y + 3, x + l - 7, y + 3, '#f9f4d637', 1.4);
  }
  function fondo(c) {
    tallarMarco(c);
    c.fillStyle = '#0c100e';
    c.fillRect(m - 2, m - 2, 5 * l + 4, 3 * l + 4);
    for (const bloque of [false, true])
      Bran.celdas.forEach((p, i) => {
        if (Bran.rocas.includes(p) === bloque) losa(c, p, i);
      });
    c.save();
    c.beginPath();
    c.rect(m, m, 5 * l, 3 * l);
    c.clip();
    const g = c.createRadialGradient(400, 200, 75, 425, 273, 470);
    g.addColorStop(0, '#fcf2ae06');
    g.addColorStop(0.78, '#140c0909');
    g.addColorStop(1, '#11090070');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.restore();
  }
  function moneda(c, quien, x, y, r, alto = 0) {
    c.save();
    c.translate(x, y);
    const principal = quien === 'bran',
      aro = principal ? oro : bronce;
    c.save();
    sombra(c, 7 + alto * 0.45, 11 + alto * 0.65, 7 + alto * 0.25, 0.78);
    disco(c, 0, 6, r, '#100d0b');
    c.restore();
    const metal = volumen(c, -r * 0.84, -r, r * 0.7, r * 0.92, aro);
    disco(c, 0, 9, r, '#261409', '#160d07', 2);
    disco(
      c,
      0,
      7,
      r,
      volumen(c, -r, 0, r, 0, [
        '#442717',
        aro[2],
        '#51311d',
        '#29180d',
        '#68331d',
      ])
    );
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * pi;
      linea(
        c,
        Math.cos(a) * r,
        r * Math.sin(a),
        Math.cos(a) * r,
        r * Math.sin(a) + 8,
        '#180d097e',
        1.8
      );
    }
    disco(c, 0, 0, r, metal, '#241913', 1.3);
    disco(c, 0, 0, r - 3, '#291b12', aro[1], 1);
    c.save();
    c.setLineDash([2.4, 1.3]);
    disco(c, 0, 0, r - 5, null, metal, 3);
    c.restore();
    disco(c, 0, 0, r - 8, metal, aro[2], 0.9);
    const a = r - 10;
    c.save();
    disco(c, 0, 0, a, '#293031');
    c.clip();
    const img = assets[quien];
    if (principal) c.drawImage(img, 8, 7, 560, 560, -a, -a, a * 2, a * 2);
    else c.drawImage(img, -a, -a, 2 * a, 2 * a);
    const g = c.createRadialGradient(0, -6, a * 0.54, 0, 0, a);
    g.addColorStop(0, '#00000000');
    g.addColorStop(1, '#190e0789');
    c.fillStyle = g;
    c.fillRect(-a, -a, 2 * a, 2 * a);
    c.restore();
    for (const i of [-1, 1]) {
      c.save();
      c.scale(i, 1);
      pol(
        c,
        [
          [r - 2, -9],
          [r - 8, -10],
          [r - 14, 0],
          [r - 8, 10],
          [r - 2, 9],
        ],
        metal,
        '#442d1c',
        1.2
      );
      c.restore();
    }
    if (principal && r > 40) {
      c.save();
      c.translate(-5, -r + 4);
      const mast = volumen(c, 0, 0, 4, 0, oro);
      c.beginPath();
      c.moveTo(2, -28);
      c.bezierCurveTo(22, -18, 28, -34, 44, -26);
      c.lineTo(35, -18);
      c.lineTo(44, -10);
      c.bezierCurveTo(25, -15, 21, 0, 2, -9);
      c.closePath();
      c.fillStyle = volumen(c, 0, 0, 44, -5, [
        '#3b1b10',
        '#9c492c',
        '#6c2c19',
        '#b86e42',
        '#572415',
      ]);
      c.fill();
      c.strokeStyle = '#e2b464';
      c.lineWidth = 1.2;
      c.stroke();
      c.fillStyle = mast;
      c.fillRect(0, -30, 4, 32);
      disco(c, 2, -31, 4.7, metal, '#1b1005');
      c.restore();
    }
    c.restore();
  }

  function carro(c, x, y, cadena) {
    c.save();
    c.translate(x, y);
    sombra(c, 8, 12, 12);
    bisel(c, -57, -36, 114, 80, 4, '#140c08');
    c.shadowColor = 'transparent';
    const metal = volumen(c, -52, -12, 28, 47, [
      '#2d2925',
      '#918276',
      '#584738',
      '#25231f',
    ]);
    for (const xx of [-37, 37]) {
      for (const yy of [-49, 36]) {
        bisel(c, xx - 17, yy, 34, 14, 2, metal, '#221b11', 2);
        for (let i = -14; i < 16; i += 5)
          linea(c, xx + i, yy, xx + i, yy + 12, '#201711aa', 1.6);
      }
    }
    c.drawImage(assets.nogal, 0, 0, 620, 438, -61, -39, 122, 78);
    bisel(c, -61, -39, 122, 78, 3, '#92481128', '#b07c48', 3);
    bisel(c, -52, -31, 104, 62, 3, '#171518', '#1f1109', 3);
    for (let i = 0; i < 26; i++) {
      const a = -43 + ((i * 29) % 84),
        b = -20 + ((i * 61) % 41);
      const gris = volumen(c, a - 9, b - 11, a + 6, b + 8, [
        '#b1aa94',
        '#77786c',
        '#484035',
        '#181918',
      ]);
      pol(
        c,
        [
          [a - 11, b - 3],
          [a - 7, b - 9],
          [a + 2, b - 10],
          [a + 11, b - 4],
          [a + 8, b + 7],
          [a, b + 10],
          [a - 8, b + 7],
        ],
        gris,
        '#22221f',
        1.4
      );
      pol(
        c,
        [
          [a - 10, b - 3],
          [a - 1, b - 5],
          [a + 2, b - 10],
          [a + 10, b - 4],
          [a + 1, b + 3],
        ],
        '#c4ba9e54'
      );
    }
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) disco(c, i * 54, j * 34, 3, metal, '#20130c');
      if (cadena) {
        c.save();
        c.rotate(0.54 * i);
        for (let k = -59; k < 65; k += 11) {
          c.beginPath();
          c.ellipse(k, 0, 8, k % 2 === 0 ? 2 : 5, 0, 0, pi * 2);
          c.strokeStyle = '#120f0a';
          c.lineWidth = 5;
          c.stroke();
          c.strokeStyle = '#bba988';
          c.lineWidth = 2;
          c.stroke();
        }
        c.restore();
      }
    }
    c.restore();
  }
  function placa(c, activa) {
    const [x, y] = centro('C2');
    const metal = volumen(c, -65, -63, 60, 67, activa ? oro : bronce);
    c.save();
    c.translate(x, y);
    bisel(c, -71, -71, 142, 142, 21, '#18120e', '#947047', 2);
    c.translate(0, activa ? 1 : -4);
    bisel(c, -68, -66, 136, 135, 20, metal, '#271408', 2);
    bisel(
      c,
      -63,
      -61,
      126,
      125,
      18,
      activa ? '#154335' : '#423025',
      '#190f08',
      2
    );
    c.globalAlpha = 0.36;
    c.drawImage(assets.roca, 0, 0, 250, 250, -58, -56, 116, 114);
    c.globalAlpha = 1;
    disco(c, 0, 1, 55, '#1d1915', metal, 4);
    disco(c, 0, 1, 48, activa ? '#1e4534' : '#3c3225', metal, 1);
    for (let i = 0; i < 4; i++) {
      c.rotate(pi / 2);
      disco(c, 50, 50, 6, '#160d08', metal, 1);
      disco(c, 49, 49, 4, metal);
      linea(c, 47, 51, 51, 47, '#382318', 1.8);
      pol(
        c,
        [
          [-14, -39],
          [0, -26],
          [14, -39],
          [0, -13],
        ],
        metal,
        '#110c09',
        1
      );
    }
    c.restore();
  }
  function etiqueta(c, x, y, t, ancho, tono = '#2a1e13') {
    const a = ancho / 2;
    c.save();
    sombra(c, 1, 3, 3);
    bisel(
      c,
      x - a,
      y - 13,
      ancho,
      26,
      6,
      tono,
      volumen(c, x - a, y - 15, x + a, y + 13, oro),
      1.6
    );
    c.shadowColor = 'transparent';
    texto(c, t, x, y + 1, 18, '#fff0c8');
    c.restore();
  }
  // El dibujo y las zonas de agarre utilizan los mismos centros, incluso
  // si hay una cadena de críticos o la peana está en un extremo del mapa.
  function colocados(s) {
    const piezas = [];
    function grupo(pos, ds) {
      if (!ds.length) return;
      const [x, y] = centro(pos);
      // Una sola loseta por destinatario. Al encadenar críticos se forman dos
      // o más filas al pie de la peana. Los dados siguen accesibles en la ficha.
      const columnas = Math.max(3, Math.ceil(Math.sqrt(ds.length * 3)));
      const filas = Math.ceil(ds.length / columnas);
      const r = Math.min(23, 71 / columnas, 24 / filas);
      ds.forEach((d, i) => {
        const col = i % columnas,
          fila = Math.floor(i / columnas),
          n = Math.min(ds.length - fila * columnas, columnas);
        piezas.push({
          d,
          pos,
          x: x + (col - (n - 1) / 2) * r * 2.03,
          y: y + 49 + (fila - (filas - 1) / 2) * r * 2,
          r,
          angulo: [-0.12, 0.13, -0.07][i % 3],
        });
      });
    }
    if (s.sala === 'verja' && !s.fin) {
      for (const o of s.fichas) grupo(o.pos, Bran.en(s, o.id));
      grupo(s.pos, Bran.en(s, 'defensa'));
    }
    if (s.fase === 'reparto') {
      for (const o of Bran.arqueros(s)) {
        grupo(o.pos, Bran.en(s, o.id));
      }
    }
    if (s.sala === 'cuerno' && !s.fin) {
      const golpe = Bran.en(s, 'golpe');
      const propios = [...Bran.en(s, 'expuesto'), ...Bran.en(s, 'defensa')];
      if (Bran.duelo(s)) grupo(s.pos, [...propios, ...golpe]);
      else {
        grupo(s.fichas[0].pos, golpe);
        grupo(s.pos, propios);
      }
    }
    return piezas;
  }
  function dibujaDado(c, d, r) {
    const { caras, v, tipo } = d;
    const tinte =
      tipo === 'furia' || tipo === 'critico'
        ? 'rojo'
        : tipo === 'arma'
          ? 'acero'
          : caras === 4
            ? 'ambar'
            : caras === 6
              ? 'hueso'
              : 'jade';
    const piedra = assets[tinte],
      claro = tinte === 'hueso';
    const dado6 = caras === 6,
      dado8 = caras === 8;
    const esquinas = dado8
      ? [
          [0, -1.03],
          [0.93, 0.16],
          [0, 1.04],
          [-0.93, 0.16],
        ]
      : dado6
        ? [
            [-0.74, -0.88],
            [0.74, -0.88],
            [0.87, -0.75],
            [0.87, 0.76],
            [0.73, 0.91],
            [-0.73, 0.91],
            [-0.87, 0.76],
            [-0.87, -0.75],
          ]
        : [
            [0, -1.02],
            [1.04, 0.84],
            [-1.04, 0.84],
          ];
    const unidad = 48;
    const puntos = esquinas.map(([x, y]) => [x * unidad, y * unidad]);
    c.save();
    c.scale(r / unidad, r / unidad);
    c.lineJoin = 'round';
    c.save();
    sombra(c, 4.2, 6, 6, 0.86);
    pol(c, puntos, '#241607', '#24190f', 4);
    c.restore();
    // Una sola veta para el cuerpo y el canto. Las caras se diferencian por
    // el sombreado, sin superponer cuadrados opacos bajo los números.
    pol(c, puntos, '#271a12');
    c.clip();
    c.drawImage(piedra, -52, -52, 104, 104);
    c.fillStyle = volumen(c, -12, -50, 21, 50, [
      '#fff1c962',
      '#ffecbc0c',
      '#0a070523',
      '#100a0455',
    ]);
    c.fillRect(-53, -53, 106, 106);
    const metal = volumen(c, -33, -40, 35, 38, oro);
    if (dado6) {
      const lineaV = 12;
      c.fillStyle = volumen(c, 0, lineaV, 0, 45, [
        '#1508006d',
        '#12070040',
        '#0d060388',
      ]);
      c.fillRect(-44, lineaV, 88, 40);
      linea(c, -40, lineaV, 40, lineaV, claro ? '#ffedbeaa' : '#f9d694a5', 1.8);
      linea(c, -40, lineaV + 1.6, 40, lineaV + 1.6, '#1709015b', 1.1);
      const borde = claro ? '#70492353' : '#f0c369bb';
      bisel(c, -35, -36, 70, 43, 4, null, borde, 1.2);
      for (const x of [-21, 0, 21]) {
        c.beginPath();
        c.ellipse(x, 28, 5.2, 3.8, 0, 0, pi * 2);
        c.fillStyle = claro ? '#432d1d' : '#291008';
        c.fill();
        c.strokeStyle = '#edc68885';
        c.lineWidth = 1;
        c.stroke();
      }
    } else if (dado8) {
      pol(c, [puntos[1], puntos[2], puntos[3]], '#0d070976', '#1209016b', 1.8);
      linea(c, -43, 7, 43, 7, '#f9cb75b0', 1.5);
      pol(
        c,
        [
          [0, -41],
          [34, 2],
          [-34, 2],
        ],
        null,
        metal,
        1.1
      );
      pol(
        c,
        [
          [-31, 13],
          [31, 13],
          [0, 42],
        ],
        null,
        '#f1cb85af',
        1
      );
      pol(
        c,
        [
          [0, 18],
          [6, 24],
          [0, 34],
          [-6, 24],
        ],
        metal,
        '#301e16',
        1
      );
    } else {
      pol(
        c,
        [
          [-50, 41],
          [-39, 33],
          [39, 33],
          [50, 41],
        ],
        '#13090180'
      );
      pol(
        c,
        [
          [0, -35],
          [38, 31],
          [-38, 31],
        ],
        null,
        metal,
        1.5
      );
      pol(
        c,
        [
          [0, -43],
          [43, 34],
          [-43, 34],
        ],
        null,
        '#f8e6ab9c',
        0.75
      );
    }
    pol(
      c,
      puntos,
      null,
      volumen(c, -10, -49, 5, 45, ['#fff8d5ba', '#e3c18c69', '#2c160bd2']),
      4.3
    );
    const textoDie = v === null ? 'd' + caras : String(v);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font =
      'bold ' +
      (v === null ? (dado8 ? 22 : 30) : dado8 ? 32 : dado6 ? 41 : 35) +
      'px Georgia, serif';
    c.lineWidth = 2.8;
    const y = dado6 ? -12 : dado8 ? -8 : 13;
    c.strokeStyle = claro ? '#f1ddb199' : '#1c1309';
    c.strokeText(textoDie, 0, y);
    c.fillStyle = claro ? '#2e1a0e' : '#ffedc5';
    c.fillText(textoDie, 0, y);
    c.restore();
  }
  const carasDado = new Map();
  function iconoDado(d) {
    const clave = [d.tipo, d.v, d.caras].join('-');
    if (!carasDado.has(clave)) {
      const dibujo = document.createElement('canvas');
      dibujo.width = dibujo.height = 224;
      const c = dibujo.getContext('2d');
      c.translate(108, 105);
      dibujaDado(c, d, 95);
      carasDado.set(clave, dibujo.toDataURL());
    }
    return carasDado.get(clave);
  }
  function flecha(c, origen, destino) {
    const [x, y] = centro(origen),
      [u, v] = centro(destino);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(v - y, u - x));
    const largo = Math.hypot(u - x, v - y);
    c.globalAlpha = 0.88;
    for (const i of [-1, 1])
      linea(c, largo * 0.4, -6 * i, largo * 0.4 + 7, 0, '#edd3a9', 2.4);
    c.setLineDash([3, 5]);
    linea(c, largo * 0.4 + 8, 0, largo * 0.72, 0, '#ffecb999', 2.3);
    c.restore();
  }
  function tablero(canvas) {
    const ratio = 2;
    const base = document.createElement('canvas');
    base.width = canvas.width = w * ratio;
    base.height = canvas.height = h * ratio;
    const b = base.getContext('2d');
    b.scale(ratio, ratio);
    fondo(b);
    const c = canvas.getContext('2d');
    c.scale(ratio, ratio);
    return function dibujar(
      s,
      {
        sobre,
        seleccion,
        arrastrando,
        previo,
        t = 1,
        colocando = false,
        suelta,
      } = {}
    ) {
      c.drawImage(base, 0, 0, w, h);
      const mover =
        !colocando &&
        s.fase === 'pasos' &&
        s.pasos &&
        !Bran.comprometidos(s).length;
      const apuntar = sobre && Bran.libre(sobre);
      if (apuntar) {
        const [x, y] = caja(sobre);
        c.save();
        sombra(c, 2, 7, 9);
        bisel(c, x + 2, y - 2, l - 4, l, 4, '#121b1a');
        c.restore();
        c.drawImage(
          base,
          ratio * x,
          ratio * y,
          ratio * l,
          ratio * l,
          x,
          y - 5,
          l,
          l
        );
        bisel(c, x + 2, y - 4, l - 4, l - 3, 3, '#c7ffe41b');
      }
      if (s.sala === 'verja') placa(c, Bran.placa(s));
      if (mover && s.pos === 'A2') flecha(c, 'A2', 'B2');
      if (colocando)
        for (const p of Bran.galeria) {
          if (Bran.pieza(s, p)) continue;
          const [x, y] = centro(p);
          pol(
            c,
            [
              [x - 9, y],
              [x, y - 9],
              [x + 9, y],
              [x, y + 9],
            ],
            '#e4ffdcad',
            '#183030'
          );
        }
      if (mover && seleccion === 'bran') {
        for (const p of Bran.celdas) {
          if (
            !Bran.libre(p) ||
            Bran.distancia(p, s.pos) !== 1 ||
            Bran.pieza(s, p)
          )
            continue;
          const [x, y] = centro(p);
          pol(
            c,
            [
              [x - 9, y],
              [x, y - 9],
              [x + 9, y],
              [x, y + 9],
            ],
            '#e4ffdcad',
            '#183030'
          );
        }
      }
      const listos = Bran.esBarrido(s) && Bran.enRango(s) && !s.fin;
      if (listos) Bran.arqueros(s).forEach((o) => flecha(c, s.pos, o.pos));
      function interpolar(p, q, heroe = false) {
        const [x, y] = centro(p);
        if (t === 1 || !q || p === q) return [x, y - (p === sobre ? 4 : 0), 0];
        const enMano = suelta && suelta.id === (heroe ? 'bran' : q);
        const [ox, oy] = enMano ? [suelta.x, suelta.y] : centro(q);
        // Al pulsar, el rival solo se desliza cuando Bran llega hasta él.
        // Al soltar, la peana ya está en la mano sobre la casilla de llegada.
        const impacto = !heroe && s.empujo && !previo.empujo;
        const pausa =
          impacto && !suelta
            ? Bran.distancia(previo.pos, s.pos) > 1
              ? 0.37
              : 0.16
            : 0;
        const u = Math.max(0, (t - pausa) / (1 - pausa));
        const pt = 1 - Math.pow(1 - u, 2.4);
        const elevacion = enMano
          ? 8 * (1 - u)
          : impacto
            ? 0
            : 15 * Math.sin(pi * u);
        return [ox + (x - ox) * pt, oy + (y - oy) * pt - elevacion, elevacion];
      }
      const parejas = Bran.duelo(s);
      const pies = colocados(s);
      const conDados = (p) => pies.some(({ pos }) => pos === p);
      for (const o of s.fichas) {
        if (!o.hp) continue;
        const [x, baseY, z] = interpolar(
          o.pos,
          previo?.fichas.find((p) => p.id === o.id)?.pos
        );
        const y = baseY - (colocando && seleccion === o.pos ? 12 : 0);
        c.save();
        if (arrastrando === o.pos) c.globalAlpha = 0.18;
        const junto = parejas && o.pos === s.pos;
        const esCentro = o.id === 'centro';
        const fila = conDados(o.pos);
        if (s.sala === 'carro') carro(c, x, y - 7, s.cadena);
        else
          moneda(
            c,
            esCentro ? 'vigia' : 'arco',
            x + (junto ? 36 : 0),
            y - (fila ? 31 : junto ? 21 : 12),
            junto ? 33 : fila ? 40 : 55,
            z
          );
        if (
          !junto &&
          (!esCentro || s.sala === 'cuerno' || s.sala === 'verja')
        ) {
          const dmg = Bran.sumar(
            Bran.en(s, o.id === 'centro' ? 'golpe' : o.id)
          );
          const reparto = s.fase === 'reparto';
          const titulo = reparto
            ? dmg + ' / ' + 4 * o.hp
            : o.hp + (o.hp === 1 ? ' vida' : ' vidas');
          etiqueta(
            c,
            x,
            y + (fila ? 9 : 56),
            titulo,
            104,
            reparto && dmg >= 4 * o.hp ? '#17362a' : '#4c2117'
          );
        } else if (!junto)
          etiqueta(
            c,
            x,
            y + 56,
            s.sala === 'carro' ? (s.cadena ? 'Atado' : 'Suelto') : 'Guardia',
            122
          );
        c.restore();
      }
      const [x, y, z] = interpolar(s.pos, previo?.pos, true);
      c.save();
      if (arrastrando === 'bran') c.globalAlpha = 0.22;
      const alto = seleccion === 'bran' ? 9 : 0;
      const apoyados = conDados(s.pos);
      moneda(
        c,
        'bran',
        x - (parejas ? 36 : 0),
        y - (apoyados ? (parejas ? 24 : 20) : parejas ? -1 : 1) - alto,
        parejas ? 33 : apoyados ? 45 : 56,
        alto + z
      );
      c.restore();
      if (parejas) {
        const o = Bran.pieza(s, s.pos);
        const vidas = o.nombre === 'Guardia' ? '' : ' · ' + o.hp;
        etiqueta(
          c,
          x,
          y + (apoyados ? 9 : 56),
          'Duelo' + vidas,
          vidas ? 125 : 94,
          '#461f14'
        );
      }
      const viejos = previo ? colocados(previo) : [];
      for (const p of pies) {
        if (p.d.id === arrastrando) continue;
        const desde =
          suelta?.id === p.d.id
            ? suelta
            : viejos.find((q) => q.d.id === p.d.id);
        const u = desde ? (1 - t) ** 2 : 0;
        const px = p.x + u * ((desde?.x ?? p.x) - p.x),
          py = p.y + u * ((desde?.y ?? p.y) - p.y);
        c.save();
        c.translate(px, py);
        c.rotate(p.angulo + 0.8 * u);
        dibujaDado(c, p.d, p.r + 5 * u);
        c.restore();
      }
    };
  }
  return {
    cargar,
    tablero,
    moneda,
    dibujaDado,
    iconoDado,
    colocados,
    centro,
    w,
    h,
    l,
    caja,
  };
})();
