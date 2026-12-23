// Las caras de una carta de criatura. Se dibujan una vez, a cualquier tamaño, y
// después sólo se mueven. La cara queda en un disco que es también su ficha.
globalThis.naipes = (() => {
  const W = 300,
    H = 450,
    vuelta = Math.PI * 2;
  const DISCO = { x: 150, y: 176, r: 106 },
    MUESCA = 17,
    LADO = 496,
    NOMBRE = 392;
  const entre = (v, a, b) => Math.max(a, Math.min(b, v));
  const lienzo = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.round(w);
    c.height = Math.round(h);
    return c;
  };
  const rgb = (c, a = 1) =>
    `rgba(${c.map((n) => Math.round(entre(n, 0, 255))).join(',')},${a})`;
  const letra = (n, peso = 700) =>
    `${peso} ${n}px "Cinzel de clase",Georgia,serif`;
  const tramo = (l, pasos) => {
    for (const [p, c] of pasos) l.addColorStop(p, c);
    return l;
  };

  // Esquinas en media caña, como las etiquetas y los vales de un juego antiguo.
  function silueta(g, d, K) {
    const r = MUESCA + d,
      t = Math.sqrt(Math.max(0, r * r - d * d)),
      a = Math.asin(d / r),
      q = Math.PI / 2;
    g.save();
    g.scale(K, K);
    g.beginPath();
    g.moveTo(t, d);
    g.lineTo(W - t, d);
    g.arc(W, 0, r, 2 * q - a, q + a, true);
    g.lineTo(W - d, H - t);
    g.arc(W, H, r, -q - a, -2 * q + a, true);
    g.lineTo(t, H - d);
    g.arc(0, H, r, -a, -q + a, true);
    g.lineTo(d, t);
    g.arc(0, 0, r, q - a, a, true);
    g.closePath();
    g.restore();
  }
  // El mismo corte para lo que no es un canvas, en tantos por ciento.
  const corte = [
    [0, 0, 0],
    [W, 0, 1],
    [W, H, 2],
    [0, H, 3],
  ]
    .flatMap(([x, y, n]) =>
      Array.from({ length: 7 }, (_, i) => {
        const a = Math.PI * (1 - n / 2) - ((i / 6) * Math.PI) / 2 - Math.PI / 2;
        return [x + MUESCA * Math.cos(a), y + MUESCA * Math.sin(a)];
      })
    )
    .map(
      ([x, y]) =>
        `${((x / W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`
    )
    .join(',');
  const laton = (g, x0, y0, x1, y1) =>
    tramo(g.createLinearGradient(x0, y0, x1, y1), [
      [0, '#8a5b2c'],
      [0.18, '#f3d592'],
      [0.36, '#b07a3c'],
      [0.55, '#e6bd72'],
      [0.74, '#8f5f2f'],
      [1, '#d7a95f'],
    ]);
  const aro = (g, K, r, ancho) => {
    g.beginPath();
    g.arc(DISCO.x * K, DISCO.y * K, r * K, 0, vuelta);
    g.lineWidth = ancho * K;
    g.stroke();
  };
  function estrella(g, x, y, r) {
    g.beginPath();
    for (const [a, b] of [
      [0, -1],
      [0.15, -0.2],
      [0.72, 0],
      [0.15, 0.2],
      [0, 1],
      [-0.15, 0.2],
      [-0.72, 0],
      [-0.15, -0.2],
    ])
      g.lineTo(x + a * r, y + b * r);
    g.closePath();
    g.fill();
  }
  function creciente(g, x, y, s, K) {
    g.save();
    g.translate(x * K, y * K);
    g.rotate(-0.42);
    g.scale(s * K, s * K);
    g.fillStyle = tramo(g.createLinearGradient(-90, -70, 80, 100), [
      [0, '#fff6dc'],
      [0.5, '#cfd6c4'],
      [1, '#eed49c'],
    ]);
    g.shadowColor = '#000a';
    g.shadowBlur = 8 * K;
    g.shadowOffsetY = 4 * K;
    g.fill(
      new Path2D(
        'M -129 -60 A 144 144 0 0 0 133 52 C 51 129 -116 66 -129 -60 Z'
      )
    );
    g.restore();
  }

  // ---- El color y el encuadre de cada criatura
  // El tono sale de su cara, no de una lista: las que lleguen después también
  // tendrán el suyo.
  function tono(img, [fx, fy]) {
    const n = 32,
      q = lienzo(n, n),
      g = q.getContext('2d', { willReadFrequently: true }),
      s = img.width * 0.42,
      suma = [0, 0, 0];
    g.drawImage(
      img,
      entre(fx * img.width - s / 2, 0, img.width - s),
      entre(fy * img.height - s / 2, 0, img.height - s),
      s,
      s,
      0,
      0,
      n,
      n
    );
    const d = g.getImageData(0, 0, n, n).data;
    let m = 0;
    for (let i = 0; i < d.length; i += 4) {
      const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
      if (l < 26 || l > 225) continue;
      for (let k = 0; k < 3; k++) suma[k] += d[i + k];
      m++;
    }
    const v = suma.map((c) => c / Math.max(1, m)),
      L = Math.max(1, v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11);
    return [1.13, 0.99, 0.72].map(
      (sepia, i) => [1.03, 0.99, 0.84][i] + (v[i] / L - sepia) * 4.2
    );
  }
  // Donde la ilustración no llega, su propio fondo se prolonga desenfocado.
  function preparar(c) {
    if (c.pintura) return c;
    const [fx, fy] = c.foco;
    c.pintura = {
      x: entre(DISCO.x - fx * LADO, W - LADO, DISCO.x - DISCO.r - 3),
      y: entre(DISCO.y - fy * LADO, -90, DISCO.y - DISCO.r - 3),
    };
    c.tono = tono(c.img, c.foco);
    let q = c.img;
    for (const n of [160, 40, 12]) {
      const p = lienzo(n, n),
        g = p.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(q, 0, 0, n, n);
      q = p;
    }
    c.bruma = q;
    return c;
  }
  function pintura(c, K, fuerza, luz) {
    const { x, y } = preparar(c).pintura,
      w = W * K,
      h = H * K,
      q = lienzo(w, h),
      g = q.getContext('2d'),
      p = lienzo(w, h),
      d = p.getContext('2d');
    g.imageSmoothingQuality = d.imageSmoothingQuality = 'high';
    // El reflejo del cuadro, muy desenfocado, sigue por los lados y por arriba.
    for (const [ex, ey] of [
      [0, 0],
      [-1, 0],
      [0, -1],
      [-1, -1],
      [1, 0],
    ]) {
      const mx = ex ? -1 : 1,
        my = ey ? -1 : 1;
      g.save();
      g.translate((x + (ex > 0 ? 2 : 0) * LADO) * K, y * K);
      g.scale(mx, my);
      g.drawImage(c.bruma, 0.5, 0.5, 11, 11, 0, 0, LADO * K, LADO * K);
      g.restore();
    }
    d.drawImage(c.img, x * K, y * K, LADO * K, LADO * K);
    d.globalCompositeOperation = 'destination-in';
    for (const [a, b, eje] of [
      [x, 64, 0],
      [x + LADO, -64, 0],
      [y, 74, 1],
      [y + LADO, -90, 1],
    ]) {
      const fin = eje ? H : W;
      if (a < -Math.abs(b) || a > fin + Math.abs(b)) continue;
      const l = eje
        ? d.createLinearGradient(0, a * K, 0, (a + b) * K)
        : d.createLinearGradient(a * K, 0, (a + b) * K, 0);
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        l.addColorStop(t, `rgba(0,0,0,${t * t * (3 - 2 * t)})`);
      }
      d.fillStyle = l;
      d.fillRect(0, 0, w, h);
    }
    g.drawImage(p, 0, 0);
    // Conserva sus luces y toma el color de la criatura.
    g.globalCompositeOperation = 'color';
    g.globalAlpha = fuerza;
    g.fillStyle = rgb(c.tono.map((v) => v * 118));
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
    if (luz < 1) {
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = rgb([luz * 255, luz * 250, luz * 240]);
      g.fillRect(0, 0, w, h);
    } else {
      g.globalCompositeOperation = 'soft-light';
      g.fillStyle = tramo(
        g.createRadialGradient(
          DISCO.x * 0.86 * K,
          DISCO.y * 0.84 * K,
          0,
          DISCO.x * K,
          DISCO.y * K,
          176 * K
        ),
        [
          [0, '#fff0cf66'],
          [0.5, '#ffe9c230'],
          [1, '#ffe9c200'],
        ]
      );
      g.fillRect(0, 0, w, h);
    }
    return q;
  }

  // ---- Piezas pequeñas
  const PALOS = {
    vida: {
      color: ['#e0604a', '#a4271f', '#5c0f10'],
      forma(g, x, y, s) {
        g.moveTo(x, y + s * 0.52);
        g.bezierCurveTo(
          x - s * 0.95,
          y - s * 0.1,
          x - s * 0.52,
          y - s * 0.72,
          x,
          y - s * 0.26
        );
        g.bezierCurveTo(
          x + s * 0.52,
          y - s * 0.72,
          x + s * 0.95,
          y - s * 0.1,
          x,
          y + s * 0.52
        );
      },
    },
    cd: {
      color: ['#5fa795', '#23655a', '#0c312e'],
      forma(g, x, y, s) {
        g.moveTo(x, y - s * 0.6);
        g.quadraticCurveTo(
          x + s * 0.28,
          y - s * 0.42,
          x + s * 0.52,
          y - s * 0.44
        );
        g.quadraticCurveTo(x + s * 0.56, y + s * 0.22, x, y + s * 0.62);
        g.quadraticCurveTo(
          x - s * 0.56,
          y + s * 0.22,
          x - s * 0.52,
          y - s * 0.44
        );
        g.quadraticCurveTo(x - s * 0.28, y - s * 0.42, x, y - s * 0.6);
      },
    },
  };
  function palo(g, id, x, y, s, K) {
    const {
      color: [a, b, c],
      forma,
    } = PALOS[id];
    g.beginPath();
    forma(g, x * K, y * K, s * K);
    g.closePath();
    g.lineJoin = 'round';
    g.strokeStyle = '#0c0502c0';
    g.lineWidth = 4.4 * K;
    g.stroke();
    g.fillStyle = tramo(
      g.createRadialGradient(
        (x - s * 0.24) * K,
        (y - s * 0.3) * K,
        0.5 * K,
        x * K,
        y * K,
        s * 0.86 * K
      ),
      [
        [0, a],
        [0.42, b],
        [1, c],
      ]
    );
    g.fill();
    g.strokeStyle = '#efcf90';
    g.lineWidth = 1.25 * K;
    g.stroke();
  }
  // Índices de baraja: la cifra y su palo. Corazón, la Vida; escudo, la CD.
  function indice(g, lado, n, id, K, herida) {
    const dos = String(n).length > 1,
      x = lado < 0 ? (dos ? 42 : 37) : W - (dos ? 42 : 37),
      y = 60;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.font = letra((dos ? 41 : 45) * K);
    g.lineJoin = 'round';
    g.strokeStyle = '#0c0502a8';
    g.lineWidth = 6 * K;
    g.strokeText(n, x * K, y * K);
    g.fillStyle = tramo(
      g.createLinearGradient(0, (y - 34) * K, 0, y * K),
      herida
        ? [
            [0, '#ffd9c4'],
            [1, '#e2886a'],
          ]
        : [
            [0, '#fff6de'],
            [1, '#e2c086'],
          ]
    );
    g.fillText(n, x * K, y * K);
    palo(g, id, x, y + 18, 17.5, K);
  }
  const RAREZA = {
    comun: ['#f3efe2', '#b9bcae', '#6d7570'],
    'poco-comun': ['#a5dbae', '#3f9463', '#123f2c'],
    rara: ['#a9d3ef', '#3f83bb', '#123455'],
    epica: ['#d8b0ea', '#8a4cad', '#351548'],
    legendaria: ['#ffe1a0', '#d8902f', '#6a3506'],
  };
  function gema(g, x, y, s, rareza, K) {
    const [a, b, c] = RAREZA[rareza] || RAREZA.comun;
    g.beginPath();
    for (const [u, v] of [
      [0, -1],
      [0.72, 0],
      [0, 1],
      [-0.72, 0],
    ])
      g.lineTo((x + u * s) * K, (y + v * s) * K);
    g.closePath();
    g.fillStyle = tramo(
      g.createLinearGradient(
        (x - s) * K,
        (y - s) * K,
        (x + s) * K,
        (y + s) * K
      ),
      [
        [0, a],
        [0.45, b],
        [1, c],
      ]
    );
    g.fill();
    g.lineJoin = 'round';
    g.strokeStyle = '#efcf90';
    g.lineWidth = 1.3 * K;
    g.stroke();
  }
  // Un trazo que se apaga a los lados y, en medio, la piedra de su rareza.
  function remate(g, y, rareza, K, largo = 88) {
    g.lineWidth = 1.2 * K;
    for (const s of [-1, 1]) {
      const a = (W / 2 + s * 14) * K,
        b = (W / 2 + s * largo) * K;
      g.strokeStyle = tramo(g.createLinearGradient(a, 0, b, 0), [
        [0, '#dcae68'],
        [1, '#dcae6800'],
      ]);
      g.beginPath();
      g.moveTo(a, y * K);
      g.lineTo(b, y * K);
      g.stroke();
    }
    gema(g, W / 2, y, 7.4, rareza, K);
  }
  function filete(g, K) {
    g.lineJoin = 'round';
    silueta(g, 8.6, K);
    g.strokeStyle = '#0c0503a0';
    g.lineWidth = 4.6 * K;
    g.stroke();
    silueta(g, 8, K);
    g.strokeStyle = laton(g, 0, 0, W * K, H * K);
    g.lineWidth = 1.9 * K;
    g.stroke();
    // El canto recoge la luz de la lámpara, arriba y a la izquierda.
    silueta(g, 0.7, K);
    g.strokeStyle = tramo(g.createLinearGradient(0, 0, W * K, H * K), [
      [0, '#ffe2a866'],
      [0.3, '#ffe2a81c'],
      [0.6, '#0000'],
      [1, '#0008'],
    ]);
    g.lineWidth = 1.5 * K;
    g.stroke();
  }
  // El hueco de la ficha: esmalte, las ondas de la mesa y una luna fina.
  function hueco(g, K, cuantas) {
    const { x, y, r } = DISCO,
      caja = [(x - r) * K, (y - r) * K, 2 * r * K, 2 * r * K];
    g.save();
    g.beginPath();
    g.arc(x * K, y * K, r * K, 0, vuelta);
    g.clip();
    g.fillStyle = tramo(
      g.createRadialGradient(
        x * K,
        (y + r * 0.25) * K,
        r * 0.1 * K,
        x * K,
        y * K,
        r * K
      ),
      [
        [0, '#2c6258'],
        [0.62, '#17413c'],
        [1, '#0a2422'],
      ]
    );
    g.fillRect(...caja);
    for (let i = 1; i < 8; i++)
      for (const [dy, c, l] of [
        [0, `rgba(214,236,214,${0.17 - i * 0.017})`, 2.2],
        [1.6, 'rgba(0,14,14,.28)', 1.6],
      ]) {
        g.beginPath();
        g.arc(x * K, (y + dy) * K, r * (0.13 * i + 0.02) * K, 0, vuelta);
        g.strokeStyle = c;
        g.lineWidth = l * K;
        g.stroke();
      }
    g.fillStyle = tramo(
      g.createRadialGradient(
        (x + 5) * K,
        (y + 9) * K,
        r * 0.8 * K,
        x * K,
        y * K,
        r * 1.04 * K
      ),
      [
        [0, '#0000'],
        [1, '#000c'],
      ]
    );
    g.fillRect(...caja);
    g.restore();
    if (cuantas > 1) {
      g.textAlign = 'center';
      g.font = letra(76 * K, 600);
      g.fillStyle = '#04100fcc';
      g.fillText('×' + cuantas, x * K, (y + 29) * K);
      g.fillStyle = '#f0d9a4';
      g.fillText('×' + cuantas, x * K, (y + 26) * K);
    } else {
      creciente(g, x, y, r * 0.0036, K);
      g.fillStyle = '#f0d79b';
      estrella(g, (x + r * 0.06) * K, (y - r * 0.16) * K, r * 0.13 * K);
    }
    g.strokeStyle = '#0d0603b0';
    aro(g, K, r + 3.4, 6.4);
    g.strokeStyle = laton(
      g,
      (x - r) * K,
      (y - r) * K,
      (x + r) * K,
      (y + r) * K
    );
    aro(g, K, r + 2.6, 3);
    g.strokeStyle = '#fff0c455';
    aro(g, K, r + 4.2, 0.8);
  }

  // ---- La carta por delante. `fuera`: cuántas fichas suyas hay en la mesa
  function frente(
    c,
    K = 2,
    { vida = c.vida, cd = c.cd, fuera = 0, herida = false } = {}
  ) {
    const q = lienzo(W * K, H * K),
      g = q.getContext('2d');
    preparar(c);
    g.save();
    silueta(g, 0, K);
    g.clip();
    g.drawImage(pintura(c, K, fuera ? 0.55 : 0.3, fuera ? 0.62 : 1), 0, 0);
    // El nombre nace del fundido del propio cuadro.
    g.fillStyle = tramo(
      g.createLinearGradient(0, 226 * K, 0, H * K),
      [
        [0, 0],
        [0.22, 0.2],
        [0.45, 0.66],
        [0.62, 0.9],
        [0.8, 0.97],
        [1, 1],
      ].map(([p, a]) => [p, `rgba(17,8,4,${a})`])
    );
    g.fillRect(0, 0, q.width, q.height);
    for (const s of [0, W]) {
      g.fillStyle = tramo(
        g.createRadialGradient(s * K, 8 * K, 0, s * K, 8 * K, 128 * K),
        [
          [0, '#0e0704d8'],
          [0.55, '#0e070480'],
          [1, '#0e070400'],
        ]
      );
      g.fillRect(0, 0, q.width, 150 * K);
    }
    g.fillStyle = tramo(
      g.createLinearGradient(0, 0, W * K, 0),
      [
        [0, 0.62],
        [0.14, 0.12],
        [0.3, 0],
        [0.7, 0],
        [0.86, 0.14],
        [1, 0.66],
      ].map(([p, a]) => [p, `rgba(14,7,4,${a})`])
    );
    g.fillRect(0, 0, q.width, q.height);
    if (fuera) hueco(g, K, fuera);
    filete(g, K);
    g.restore();
    indice(g, -1, vida, 'vida', K, herida);
    indice(g, 1, cd, 'cd', K);
    let n = 46;
    do g.font = letra(n * K);
    while (g.measureText(c.nombre).width > (W - 50) * K && --n > 20);
    g.textAlign = 'center';
    g.fillStyle = '#080301';
    g.fillText(c.nombre, (W / 2) * K, (NOMBRE + 3) * K);
    g.fillStyle = tramo(
      g.createLinearGradient(0, (NOMBRE - 34) * K, 0, NOMBRE * K),
      [
        [0, '#fff8e4'],
        [1, '#e8cb93'],
      ]
    );
    g.fillText(c.nombre, (W / 2) * K, NOMBRE * K);
    remate(g, NOMBRE + 23, c.rareza, K);
    return q;
  }
  // El canto de la ficha: latón rayado fino, como el del tablero. En un lienzo
  // del tamaño del disco para ponerlo sobre la carta o llevarlo en la mano.
  const BORDE = 9;
  function canto(K = 2, cobre = false) {
    const { x, y, r } = DISCO,
      d = 2 * (r + BORDE),
      q = lienzo(d * K, d * K),
      g = q.getContext('2d');
    g.translate((r + BORDE - x) * K, (r + BORDE - y) * K);
    g.strokeStyle = '#170c06';
    aro(g, K, r + 0.2, 13);
    // Sobre la carta, latón; en la mesa, las criaturas llevan cobre oscuro.
    g.strokeStyle = cobre
      ? tramo(
          g.createLinearGradient(
            (x - r) * K,
            (y - r) * K,
            (x + r) * K,
            (y + r) * K
          ),
          [
            [0, '#c98f74'],
            [0.4, '#8a5140'],
            [0.7, '#5c3127'],
            [1, '#97614d'],
          ]
        )
      : laton(g, (x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K);
    aro(g, K, r + 0.4, 9.6);
    g.strokeStyle = cobre ? 'rgba(28,10,8,.62)' : 'rgba(48,26,10,.42)';
    g.lineWidth = (cobre ? 1.7 : 1.25) * K;
    for (let i = 0; i < 180; i++) {
      const a = (i * vuelta) / 180,
        c = Math.cos(a),
        s = Math.sin(a);
      g.beginPath();
      g.moveTo((x + (r - 3.6) * c) * K, (y + (r - 3.6) * s) * K);
      g.lineTo((x + (r + 4.6) * c) * K, (y + (r + 4.6) * s) * K);
      g.stroke();
    }
    g.strokeStyle = '#fff2c98c';
    g.beginPath();
    g.arc(x * K, y * K, (r + 4.7) * K, Math.PI * 0.95, Math.PI * 1.62);
    g.lineWidth = 1.1 * K;
    g.stroke();
    g.strokeStyle = '#170c06cc';
    aro(g, K, r - 4.6, 1.8);
    return q;
  }
  // El reverso: la misma criatura, del revés y casi a oscuras.
  function reverso(c, K = 2) {
    const q = lienzo(W * K, H * K),
      g = q.getContext('2d');
    g.save();
    silueta(g, 0, K);
    g.clip();
    g.save();
    g.translate(q.width, 0);
    g.scale(-1, 1);
    g.drawImage(pintura(c, K, 0.62, 0.8), 0, 0);
    g.restore();
    g.fillStyle = tramo(g.createLinearGradient(0, 0, 0, H * K), [
      [0, 'rgba(16,8,4,.5)'],
      [0.14, 'rgba(16,8,4,.56)'],
      [0.36, 'rgba(16,8,4,.72)'],
      [0.7, 'rgba(16,8,4,.82)'],
      [1, 'rgba(16,8,4,.94)'],
    ]);
    g.fillRect(0, 0, q.width, q.height);
    filete(g, K);
    g.restore();
    remate(g, 119, c.rareza, K, 122);
    return q;
  }
  // La carta como objeto: su cara y, debajo, el grueso de una o varias
  // cartulinas. El margen transparente deja limpios los bordes al girarla.
  const AIRE = 6;
  function cartulina(cara, ancho, hojas = 1, paso = 4.5) {
    const u = ancho / W,
      q = lienzo((W + 2 * AIRE) * u, (H + 2 * AIRE + hojas * paso) * u),
      g = q.getContext('2d');
    g.imageSmoothingQuality = 'high';
    for (let n = hojas; n > 0; n--) {
      g.setTransform(
        u,
        0,
        0,
        u,
        (AIRE + (hojas > 1 ? ((n * 7) % 3) - 1 : 0)) * u,
        (AIRE + n * paso) * u
      );
      silueta(g, 0.4, 1);
      g.fillStyle = tramo(
        g.createLinearGradient(0, 0, W, 0),
        n % 2
          ? [
              [0, '#d9c194'],
              [0.5, '#b0915f'],
              [1, '#c9ae7e'],
            ]
          : [
              [0, '#8a6f47'],
              [0.5, '#a0854f'],
              [1, '#745a37'],
            ]
      );
      g.fill();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(cara, AIRE * u, AIRE * u, W * u, H * u);
    return q;
  }
  function mazo(nombre, K = 2) {
    const q = lienzo(W * K, H * K),
      g = q.getContext('2d'),
      x = 150,
      y = 190;
    g.save();
    silueta(g, 0, K);
    g.clip();
    g.fillStyle = tramo(
      g.createRadialGradient(x * K, y * K, 10 * K, x * K, 220 * K, 300 * K),
      [
        [0, '#2b6459'],
        [0.5, '#16403b'],
        [1, '#0a2523'],
      ]
    );
    g.fillRect(0, 0, q.width, q.height);
    g.save();
    silueta(g, 15, K);
    g.clip();
    // Ondas de estanque: nacen de la luna y mueren antes del filete.
    for (let i = 0; i < 9; i++) {
      const r = 74 + i * 19,
        a = 0.72 * Math.exp(-i * 0.36);
      g.beginPath();
      g.arc(x * K, y * K, r * K, 0, vuelta);
      g.strokeStyle = tramo(
        g.createLinearGradient(0, (y - r) * K, 0, (y + r) * K),
        [
          [0, `rgba(244,222,160,${a})`],
          [0.5, `rgba(222,196,130,${a * 0.42})`],
          [1, `rgba(222,196,130,${a * 0.75})`],
        ]
      );
      g.lineWidth = (2.1 - i * 0.14) * K;
      g.stroke();
    }
    g.restore();
    creciente(g, x, y, 0.44, K);
    g.fillStyle = '#f5dfa8';
    estrella(g, 153 * K, 170 * K, 21 * K);
    g.fillStyle = tramo(g.createLinearGradient(0, 300 * K, 0, H * K), [
      [0, '#0a232100'],
      [0.5, '#0a2321d8'],
      [1, '#081d1b'],
    ]);
    g.fillRect(0, 0, q.width, q.height);
    for (const [d, a] of [
      [8, 2.4],
      [13.5, 0.9],
    ]) {
      silueta(g, d, K);
      g.strokeStyle = laton(g, 0, 0, W * K, H * K);
      g.lineWidth = a * K;
      g.stroke();
    }
    g.restore();
    g.textAlign = 'center';
    g.font = letra(37 * K);
    g.fillStyle = '#041211';
    g.fillText(nombre, x * K, 394 * K);
    g.fillStyle = '#f3dba6';
    g.fillText(nombre, x * K, 391.5 * K);
    return q;
  }

  // Una perla llena o menguada: a la vista o en secreto.
  function luna(oculta) {
    const q = lienzo(48, 48),
      g = q.getContext('2d');
    g.beginPath();
    g.arc(24, 24, 15, 0, vuelta);
    g.fillStyle = oculta
      ? '#16100c'
      : tramo(g.createRadialGradient(18, 17, 2, 24, 24, 16), [
          [0, '#fffaf0'],
          [0.55, '#d6d5c4'],
          [1, '#8d968c'],
        ]);
    g.fill();
    g.strokeStyle = '#e2ba74';
    g.lineWidth = 2.4;
    g.stroke();
    if (oculta) {
      g.beginPath();
      g.arc(24, 24, 12.4, Math.PI * 0.62, Math.PI * 1.62);
      g.arc(29, 20.6, 11.6, Math.PI * 1.5, Math.PI * 0.74, true);
      g.closePath();
      g.fillStyle = '#d6d5c4';
      g.fill();
    }
    return q;
  }

  // ---- Lo que se lee por detrás. Texto de verdad: se desplaza y se toca
  const el = (t, clase, texto) => {
    const e = document.createElement(t);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  };
  const frase = (t) => {
    const s = String(t ?? '').trim();
    return !s || s === '-' || /^lorem ipsum/i.test(s)
      ? ''
      : s[0].toUpperCase() + s.slice(1);
  };
  const corrido = (partes) =>
    partes
      .map(frase)
      .filter(Boolean)
      .map((t, i) => (i ? t[0].toLowerCase() + t.slice(1) : t))
      .join(' · ');
  const huella = (n) =>
    n < 1
      ? 'Media casilla'
      : n === 1
        ? 'Una casilla'
        : n + ' × ' + n + ' casillas';
  // `v`: cifras vivas. `dado(caras)`: su imagen. `usar`, `golpe`: sólo en juego.
  function lectura(c, v, { dado, golpe, usar } = {}) {
    const d = el('div', 'naipe-letra'),
      cab = el('div', 'naipe-cabeza'),
      nombre = el('h3', '', v.nombre || c.nombre);
    for (const [id, n] of [
      ['vida', v.vida],
      ['cd', v.cd],
    ]) {
      const i = el('div', 'naipe-indice naipe-' + id),
        p = lienzo(44, 44);
      palo(p.getContext('2d'), id, 11, 11, 17.5, 2);
      const bajo = el('span');
      bajo.append(p);
      if (id === 'vida' && v.vidaMax && v.vidaMax !== v.vida)
        bajo.append(el('small', '', 'de ' + v.vidaMax));
      i.append(el('b', '', n), bajo);
      i.setAttribute('aria-label', (id === 'vida' ? 'Vida ' : 'CD ') + n);
      d.append(i);
    }
    const largo = (v.nombre || c.nombre).length;
    nombre.style.fontSize =
      (largo > 22 ? 17 : largo > 13 ? 20 : largo > 9 ? 24 : 29) + 'px';
    cab.append(nombre, el('p', '', huella(v.base)));
    const cifras = el('p', 'naipe-cifras');
    for (const [n, x] of [
      ['Ataque', v.ataque],
      ['Iniciativa', v.iniciativa],
      ['Pasos', v.pasos],
    ]) {
      if (x == null) continue;
      const s = el('span', '', n + ' ');
      s.append(el('b', '', x));
      cifras.append(s);
    }
    const saber = el('div', 'naipe-saber');
    const todo = [
      ...(c.dato.equipment || []).map((x) => ({ x, arma: true })),
      ...(c.dato.abilities || []).map((x, i) => ({ x, i })),
    ];
    todo.forEach(({ x, i, arma }, n) => {
      const caras = Number(/d\s*(\d+)/i.exec(x.damage || '')?.[1]) || 0,
        fila = el('section', caras ? 'con-dado' : arma ? 'sin-dado' : ''),
        cuerpo = el('div'),
        h = el('h4', '', frase(x.name));
      if (caras && dado) {
        const b = el(golpe ? 'button' : 'span', 'naipe-dado'),
          foto = el('img');
        foto.src = dado(caras);
        foto.alt = '';
        foto.draggable = false;
        b.append(foto);
        if (golpe) {
          b.type = 'button';
          b.dataset.mdWeapon = n;
          b.setAttribute(
            'aria-label',
            'Dado de ' + x.name + '. Llévalo al rival'
          );
          b.title = 'Llévalo al rival';
          golpe(b, n);
        }
        fila.append(b);
      }
      if (!arma && usar) {
        const b = el('button', 'naipe-usar', 'Usar');
        b.type = 'button';
        b.setAttribute('aria-label', 'Usar ' + x.name);
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          usar(i, b);
        });
        h.append(b);
      }
      cuerpo.append(h);
      const detalle = arma
        ? corrido([x.damage, x.defense && 'Defensa ' + x.defense, x.range])
        : corrido([x.damage]);
      if (detalle) cuerpo.append(el('p', 'naipe-dato', detalle));
      const texto = arma
        ? frase(x.traits) || frase(x.description)
        : frase(x.description) ||
          (frase(x.traits) !== frase(x.name) && frase(x.traits));
      if (texto) cuerpo.append(el('p', '', texto));
      fila.append(cuerpo);
      saber.append(fila);
    });
    if (!todo.length)
      saber.append(
        el('p', 'naipe-vacio', 'Todavía no tiene armas ni habilidades.')
      );
    d.append(cab, cifras, saber);
    return d;
  }
  return {
    W,
    H,
    DISCO,
    LADO,
    BORDE,
    AIRE,
    corte,
    cartulina,
    lienzo,
    preparar,
    pintura,
    frente,
    canto,
    reverso,
    mazo,
    luna,
    palo,
    lectura,
  };
})();
