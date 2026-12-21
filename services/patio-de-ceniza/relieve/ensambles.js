// Las piezas de obra ocupan una junta. El vano, el cerco y la hoja se
// tallan por separado y las dos caras se pueden inspeccionar en órbita.
function tallerDeHuecos({ block, relief, plate, hashStone }) {
  const { tube, orb } = volumen;
  function beam(poly, a, b, w, d, mat, seed = 0) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = ((b[0] - a[0]) * w) / (2 * l),
      dz = ((b[1] - a[1]) * w) / (2 * l);
    const shape = [
      [a[0] + dz, a[1] - dx],
      [b[0] + dz, b[1] - dx],
      [b[0] - dz, b[1] + dx],
      [a[0] - dz, a[1] + dx],
    ];
    relief(poly, shape, -d, d, mat, seed);
  }
  function stud(poly, x, y, z, r = 0.011) {
    orb(poly, vec(x, y, z), r, 65, 0.92);
  }
  function band(poly, l, r, z, w, d, seed = 0) {
    beam(poly, [l, z], [r, z], w, d, 70, seed);
    for (const y of [-d, d])
      for (const x of [l + 0.024, r - 0.024]) stud(poly, x, y, z, 0.009);
  }
  function jamb(poly, x, z = 0.44) {
    block(poly, x - 0.059, -0.078, 0.118, 0.156, 0.002, 0.058, 35);
    for (let i = 0; i < 4; i++) {
      const dz = (z - 0.091) / 4,
        b = 0.059 + i * dz;
      const r = 0.052 + hashStone(i + x) * 0.004;
      block(
        poly,
        x - r,
        -0.066,
        r * 2,
        0.132,
        b,
        b + dz - 0.001,
        35 + i + 7 * x,
        0.007
      );
    }
    block(
      poly,
      x - 0.063,
      -0.079,
      0.126,
      0.158,
      z - 0.032,
      z,
      jambSeed(x),
      0.008
    );
  }
  const jambSeed = (x) => 127 * x + 32;
  // Dos arquivoltas, alféizar y parteluz. Se mira a través de los huecos
  // reales, sin una lámina de cristal que tape la lectura del mapa.
  function windowBay(poly) {
    for (let i = 0; i < 4; i++)
      block(poly, 0.055 + i * 0.223, -0.057, 0.222, 0.114, 0.0, 0.077, i + 59);
    block(poly, 0.056, -0.079, 0.888, 0.158, 0.076, 0.113, 44, 0.009);
    for (const x of [0.123, 0.877]) jamb(poly, x, 0.282);
    for (const x of [0.18, 0.5, 0.82]) {
      beam(poly, [x, 0.11], [x, 0.266], 0.033, 0.039, 63, x + 3.1);
      block(poly, x - 0.03, -0.05, 0.06, 0.1, 0.11, 0.14, x + 1, 0.004);
      block(poly, x - 0.03, -0.05, 0.06, 0.1, 0.237, 0.266, x + 26, 0.004);
    }
    for (const cx of [0.34, 0.66]) {
      const arc = (a, r) => [
        cx + r * Math.cos(a),
        0.253 + 0.75 * r * Math.sin(a),
      ];
      for (let j = 0; j < 9; j++) {
        const a = (j * Math.PI) / 9 + 0.004,
          b = ((j + 1) * Math.PI) / 9 - 0.004;
        const r = j === 4 ? 0.208 : 0.19;
        relief(
          poly,
          [arc(a, 0.14), arc(a, r), arc(b, r), arc(b, 0.14)],
          -0.062,
          0.062,
          63,
          cx + j * 0.37
        );
      }
      beam(poly, [cx, 0.113], [cx, 0.353], 0.011, 0.01, 70);
      beam(poly, [cx - 0.142, 0.238], [cx + 0.142, 0.238], 0.011, 0.01, 70);
      const points = [
        [cx - 0.139, 0.244],
        [cx, 0.149],
        [cx + 0.139, 0.244],
        [cx, 0.35],
        [cx - 0.139, 0.244],
      ];
      for (let j = 1; j < points.length; j++)
        beam(poly, points[j - 1], points[j], 0.007, 0.008, 64);
    }
    for (const x of [0.096, 0.904])
      block(poly, x - 0.05, -0.055, 0.1, 0.11, 0.281, 0.34, 8 + x);
    for (const y of [-0.068, 0.068]) stud(poly, 0.5, y, 0.269, 0.02);
  }
  // Traviesas de roble. Los extremos talados tienen perfiles diferentes.
  function fence(poly) {
    for (const [i, x] of [0.045, 0.506, 0.955].entries()) {
      const z = [0.253, 0.213, 0.237][i];
      const w = i === 1 ? 0.027 : 0.036;
      relief(
        poly,
        [
          [x - w, 0],
          [x + w, 0],
          [x + w, z - 0.009],
          [x + 0.013, z + 0.008],
          [x - w, z - 0.003],
        ],
        -0.04,
        0.04,
        62,
        1.4 * x
      );
      block(
        poly,
        x - w - 0.003,
        -0.044,
        w * 2 + 0.006,
        0.088,
        0.012,
        0.036,
        17 + i,
        0.003,
        64
      );
    }
    for (let i = 0; i < 2; i++) {
      const h = 0.077 + i * 0.098;
      const a = i ? 0.015 : -0.007;
      for (const sign of [-1, 1]) {
        const v = sign * 0.04;
        relief(
          poly,
          [
            [0.031, h - 0.018],
            [0.962, h - 0.021 + a],
            [0.975, h + 0.022 + a],
            [0.026, h + 0.021],
          ],
          v - 0.011,
          v + 0.011,
          72,
          i + 0.43
        );
        for (const x of [0.063, 0.505, 0.931])
          stud(poly, x, sign * 0.053, h + a * x, 0.009);
      }
    }
    if (!poly.lean)
      for (let j = 0; j < 9; j++) {
        const x = 0.061 + 0.85 * hashStone(j),
          y = (j % 2 ? 1 : -1) * 0.063;
        const r = 0.011 + 0.009 * hashStone(j + 0.33);
        block(poly, x - r, y - r, 2 * r, 2 * r, 0.001, r, j + 29, 0.004);
      }
  }
  function wicketFrame(poly) {
    // Jambas, umbral y dos lienzos cortos. La hoja mide algo más de
    // media losa. Al abrirla queda libre el centro de paso.
    for (const right of [false, true]) {
      for (let i = 0; i < 4; i++) {
        const x = right ? 0.813 : 0.018;
        const b = i * 0.074;
        block(
          poly,
          x,
          -0.057,
          0.169,
          0.114,
          b,
          b + 0.073,
          21 + i + 8 * Number(right),
          0.007
        );
      }
      const x = right ? 0.795 : 0.205;
      jamb(poly, x, 0.409);
      block(
        poly,
        x - 0.052,
        -0.066,
        0.104,
        0.132,
        0.408,
        0.433,
        x + 49,
        0.005,
        64
      );
    }
    block(poly, 0.243, -0.07, 0.514, 0.14, 0.001, 0.019, 12, 0.003);
    for (const x of [0.263, 0.737])
      beam(poly, [x, 0.014], [x, 0.392], 0.022, 0.047, 62, 0.4 + x);
    beam(poly, [0.248, 0.402], [0.752, 0.402], 0.044, 0.055, 72, 0.69);
    band(poly, 0.254, 0.296, 0.405, 0.047, 0.057);
    band(poly, 0.704, 0.746, 0.405, 0.047, 0.057);
  }
  function wicket(poly) {
    for (let i = 0; i < 6; i++) {
      const l = 0.275 + i * 0.0755,
        r = l + 0.073;
      relief(
        poly,
        [
          [l, 0.016],
          [r, 0.016],
          [r, 0.38],
          [l, 0.38],
        ],
        -0.022,
        0.022,
        62,
        0.243 * i + 0.23
      );
    }
    for (const h of [0.082, 0.318]) {
      band(poly, 0.276, 0.648, h, 0.027, 0.027);
      for (const y of [-0.028, 0.028]) stud(poly, 0.432, y, h, 0.007);
      tube(
        poly,
        [vec(0.272, 0, h - 0.032), vec(0.272, 0, h + 0.032)],
        0.02,
        70,
        8
      );
    }
    for (const sign of [-1, 1]) {
      const y = sign * 0.026;
      relief(
        poly,
        [
          [0.618, 0.155],
          [0.676, 0.155],
          [0.676, 0.233],
          [0.618, 0.233],
        ],
        y - 0.006,
        y + 0.006,
        64,
        3
      );
      stud(poly, 0.647, y + sign * 0.012, 0.211, 0.015);
      const ring = Array.from({ length: 15 }, (_, j) =>
        vec(
          0.647 + 0.021 * Math.sin((j * tau) / 14),
          y + sign * 0.017,
          0.188 + 0.022 * Math.cos((j * tau) / 14)
        )
      );
      tube(poly, ring, 0.0053, 65, 6);
    }
  }
  function grate(poly) {
    for (let i = 0; i < 9; i++) {
      const x = 0.164 + i * 0.095;
      const h = 0.316 + 0.056 * Math.sin((i * Math.PI) / 8);
      beam(poly, [x, 0.004], [x, h], 0.023, 0.012, 70, i * 0.31);
      const top = [
        [x - 0.021, h - 0.009],
        [x, h - 0.029],
        [x + 0.021, h - 0.009],
        [x, h + 0.019],
      ];
      relief(poly, top, -0.015, 0.015, 64, 0.1 * i);
      if (!poly.lean)
        for (const y of [-0.018, 0.018]) stud(poly, x, y, 0.223, 0.008);
    }
    for (const z of [0.061, 0.223, 0.286])
      band(poly, 0.13, 0.947, z, 0.022, 0.018);
    for (const x of [0.153, 0.93])
      beam(poly, [x, 0.0], [x, 0.324], 0.039, 0.021, 64);
  }
  const models = { window: windowBay, fence, wicket, grate };
  return { models, wicketFrame };
}
