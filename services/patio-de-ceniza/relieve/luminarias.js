// Luz impresa, antorchas y lámparas comparten el radio de juego. Sólo los
// focos colocados sobre la ilustración pierden su testigo al cerrar el cajón.
function tallerDeLuminarias(flame) {
  const { tube, orb } = volumen;
  const lathe = (poly, points, material, n = 22) =>
    farolDeMesa.lathe(poly, points, material, n);
  const at = (a, r, h) => vec(r * Math.cos(a), r * Math.sin(a), h);
  function circle(poly, r, z, s, mat) {
    const steps = poly.lean ? 14 : 28;
    tube(
      poly,
      Array.from({ length: steps + 1 }, (_, i) => at((i * tau) / steps, r, z)),
      s,
      mat,
      6
    );
  }
  function socket(poly) {
    lathe(
      poly,
      [
        [0, 0.003],
        [0.133, 0.003],
        [0.14, 0.009],
        [0.14, 0.028],
        [0.131, 0.034, 65],
        [0.105, 0.035],
        [0.089, 0.062],
        [0, 0.065],
      ],
      70
    );
    circle(poly, 0.106, 0.039, 0.005, 65);
    for (let i = 0; i < 5; i++)
      orb(poly, at((i * tau) / 5, 0.122, 0.034), 0.007, 65, 0.53);
  }
  function woodTorch(poly) {
    socket(poly);
    lathe(
      poly,
      [
        [0.079, 0.062],
        [0.074, 0.095],
        [0.048, 0.104, 65],
        [0.043, 0.125],
        [0.029, 0.13],
      ],
      64
    );
    lathe(
      poly,
      [
        [0.029, 0.119],
        [0.037, 0.386],
        [0.052, 0.458],
        [0.065, 0.511],
      ],
      67,
      12
    );
    for (const z of [0.138, 0.161, 0.321, 0.345])
      circle(poly, z < 0.2 ? 0.032 : 0.038, z, 0.008, 64);
    lathe(
      poly,
      [
        [0.03, 0.333],
        [0.056, 0.344, 65],
        [0.06, 0.36],
        [0.05, 0.368],
        [0.079, 0.507],
        [0.08, 0.525],
        [0, 0.529, 68],
      ],
      64,
      12
    );
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      tube(
        poly,
        [at(a, 0.044, 0.343), at(a, 0.068, 0.418), at(a, 0.087, 0.518)],
        0.011,
        70,
        6
      );
    }
    for (const [z, r] of [
      [0.391, 0.065],
      [0.458, 0.077],
      [0.515, 0.087],
    ])
      circle(poly, r, z, 0.009, 65);
    for (let j = 0; j < 7; j++)
      orb(
        poly,
        at(2.4 * j, 0.042, 0.521 + 0.011 * (j % 3)),
        0.028,
        j % 2 ? 66 : 68
      );
  }
  // Una linterna de inspección. Las costillas de la jaula arrojan su
  // propia sombra y dejan visible el bulbo desde cualquier puesto.
  function lamp(poly) {
    socket(poly);
    lathe(
      poly,
      [
        [0.095, 0.06],
        [0.102, 0.073],
        [0.099, 0.088],
        [0.071, 0.103, 65],
        [0.071, 0.155],
        [0.054, 0.165, 65],
        [0, 0.167],
      ],
      64
    );
    for (let i = 0; i < 4; i++)
      circle(poly, 0.072, 0.113 + i * 0.011, 0.004, 70);
    lathe(
      poly,
      [
        [0.053, 0.157],
        [0.053, 0.186],
        [0.068, 0.217],
        [0.092, 0.247],
        [0.102, 0.281],
        [0.1, 0.309],
        [0.089, 0.334],
        [0.064, 0.361],
        [0.035, 0.373],
        [0, 0.38],
      ],
      73,
      26
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + 0.17;
      tube(
        poly,
        [
          at(a, 0.107, 0.064),
          at(a, 0.122, 0.128),
          at(a, 0.124, 0.324),
          at(a, 0.113, 0.368),
          at(a, 0.07, 0.407),
        ],
        i % 4 ? 0.005 : 0.009,
        70,
        7
      );
    }
    for (const z of [0.152, 0.339]) circle(poly, 0.123, z, 0.006, 64);
    lathe(
      poly,
      [
        [0.059, 0.393],
        [0.119, 0.389],
        [0.122, 0.401, 65],
        [0.078, 0.438],
        [0.058, 0.44, 65],
        [0.045, 0.464],
        [0, 0.464],
      ],
      64
    );
    circle(poly, 0.086, 0.429, 0.004, 65);
    for (let i = 0; i < 10; i++)
      orb(poly, at((i * tau) / 10, 0.093, 0.423), 0.006, 66, 0.65);
    tube(
      poly,
      Array.from({ length: 15 }, (_, j) => {
        const a = (j / 14) * Math.PI * 1.52 - 0.26 * Math.PI;
        return vec(0.056 * Math.cos(a), 0, 0.498 + 0.056 * Math.sin(a));
      }),
      0.009,
      65,
      7
    );
  }
  function focus(poly, cold) {
    lathe(
      poly,
      [
        [0, 0.0],
        [0.181, 0.0],
        [0.183, 0.025],
        [0.161, 0.041, 65],
        [0.134, 0.041],
        [0.125, 0.049, 65],
        [0.116, 0.046],
        [0, 0.045],
      ],
      64
    );
    lathe(
      poly,
      [
        [0.108, 0.039],
        [0.092, 0.067],
        [0.067, 0.095],
        [0.042, 0.105],
        [0, 0.109],
      ],
      cold ? 74 : 73
    );
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      tube(
        poly,
        [at(a, 0.13, 0.048), at(a, i % 3 ? 0.156 : 0.195, 0.048)],
        i % 3 ? 0.004 : 0.01,
        65,
        6
      );
    }
  }
  function marker(poly, cold) {
    // Lente de joyero encajada en una pequeña rosa de latón. El centro
    // representa siempre el origen real de la luz sobre la lámina.
    lathe(
      poly,
      [
        [0, 0.002],
        [0.105, 0.002],
        [0.115, 0.018],
        [0.105, 0.031, 65],
        [0.084, 0.032],
        [0.073, 0.043, 65],
        [0.066, 0.043],
        [0, 0.035],
      ],
      70
    );
    const facet = (a, b, c, metal) =>
      poly([a, b, c], unit(b.vsub(a).cross(c.vsub(a))), null, metal);
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8;
      const tip = at(a, j % 2 ? 0.128 : 0.164, 0.01);
      const peak = at(a, 0.096, 0.055);
      const u = at(a - 0.16, 0.086, 0.031),
        v = at(a + 0.16, 0.086, 0.031);
      facet(u, tip, peak, 65);
      facet(peak, tip, v, 65);
      facet(u, peak, v, 70);
    }
    orb(poly, vec(0, 0, 0.038), 0.065, cold ? 74 : 73, 0.62);
    orb(poly, vec(-0.02, -0.024, 0.072), 0.012, 65, 0.39);
  }
  function embers(poly) {
    if (poly.lean) return;
    for (let i = 0; i < 7; i++) {
      const phase = (i * 0.61803398875) % 1;
      const c = at(i * 2.39, 0.06 + phase * 0.064, 0.39);
      const r = 0.004 + phase * 0.002;
      const seed = { x: phase, y: i / 7 };
      const tri = (a, b, d) =>
        poly(
          [a, b, d],
          unit(b.vsub(a).cross(d.vsub(a))),
          [seed, seed, seed],
          75
        );
      for (let j = 0; j < 4; j++) {
        const a = c.vadd(at((j * tau) / 4, r, 0)),
          b = c.vadd(at(((j + 1) * tau) / 4, r, 0));
        tri(a, b, c.vadd(vec(0, 0, 0.014)));
        tri(b, a, c.vadd(vec(0, 0, -0.006)));
      }
    }
  }
  function hearth(poly) {
    flame(poly);
    embers(poly);
  }
  function tongues(poly) {
    const core = (path, n, uv, k) =>
      poly(
        path.map((v) =>
          vec(0.62 * v.x, 0.62 * v.y, 0.524 + (v.z - 0.232) * 0.666)
        ),
        n,
        uv,
        k
      );
    core.lean = poly.lean;
    hearth(core);
  }
  const ghost = (a) => a.style === 'focus' || a.style === 'cold';
  function position(a) {
    return volumen.mesa({ x: a.x + (a.dx || 0), y: a.y + (a.dy || 0) });
  }
  function fixture(piece, a, origin, brazier) {
    if (ghost(a))
      piece(
        'prisma/' + a.style,
        (poly) => focus(poly, a.style === 'cold'),
        origin
      );
    else if (a.style === 'torch') piece('antorcha', woodTorch, origin);
    else if (a.style === 'bulb') piece('bombilla', lamp, origin, -0.28);
    else piece('luz', brazier, origin, -0.08);
  }
  function fire(a) {
    if (a.style === 'torch') return { key: 'antorcha-llama', model: tongues };
    if (!a.style) return { key: 'soplo', model: hearth };
    return null;
  }
  return { ghost, position, fixture, marker, fire };
}
