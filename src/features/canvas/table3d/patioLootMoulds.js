import { Vector3 } from 'three';

// Profiles, seams and atlas material indices from Patio de Ceniza (fuente/modelos-botin.js).
const tau = Math.PI * 2;
const vec = (x, y, z) => new Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export function makeLootMesh(kind) {
  const vertices = [],
    triangles = [];
  function vertex(p, n, u, v) {
    if (kind !== 'oro') {
      const mount = (a) =>
        vec((a.x + a.z) * Math.SQRT1_2, (a.x - a.z) * Math.SQRT1_2, a.y);
      p = mount(p);
      n = mount(n);
    }
    n.normalize();
    vertices.push({ p, n, u, v });
    return vertices.length - 1;
  }
  function surface(point, sides, rows, texture) {
    let previous = null;
    for (let j = 0; j <= rows; j++) {
      const row = [];
      for (let i = 0; i <= sides; i++) {
        const u = i / sides,
          v = j / rows,
          s = point(u, v);
        row.push(vertex(s.p, s.n, s.u ?? u, s.v ?? v));
        if (i && previous) {
          triangles.push(
            [previous[i - 1], previous[i], row[i], texture],
            [previous[i - 1], row[i], row[i - 1], texture]
          );
        }
      }
      previous = row;
    }
  }
  function revolve(profile, texture, count = 32, wobble = 0) {
    // Las normales se comparten en el perfil para redondear hombros, cantos y labios.
    surface(
      (u, v) => {
        const i = Math.round(v * (profile.length - 1)),
          [z, r] = profile[i],
          a = u * tau;
        const prev = profile[Math.max(0, i - 1)],
          next = profile[Math.min(profile.length - 1, i + 1)];
        const dz = next[0] - prev[0],
          dr = next[1] - prev[1];
        const rad =
          r * (1 + wobble * (Math.cos(3 * a) * 0.55 + Math.sin(7 * a) * 0.45));
        return {
          p: vec(rad * Math.cos(a), rad * Math.sin(a), z),
          n: vec(dz * Math.cos(a), dz * Math.sin(a), -dr),
        };
      },
      count,
      profile.length - 1,
      texture
    );
  }
  function disk(z, r, tex, sign, count = 36, seal = false, hole = 0) {
    const center = seal ? vec(0, 0.105, z) : vec(0, 0, z),
      normal = seal ? vec(0, 1, 0) : vec(0, 0, sign);
    const middle = vertex(center, normal, 0.5, 0.5),
      ring = [],
      inner = [];
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count,
        c = Math.cos(a),
        s = Math.sin(a),
        rad = seal ? r * (1 + 0.055 * Math.sin(5 * a)) : r;
      const p = seal
        ? vec(rad * c, 0.101, z + rad * s)
        : vec(rad * c, rad * s, z);
      ring.push(vertex(p, normal, 0.5 + 0.495 * c, 0.5 + 0.495 * s * sign));
      if (hole)
        inner.push(
          vertex(
            vec(hole * c, hole * s, z),
            normal,
            0.5 + (0.495 * c * hole) / r,
            0.5 + ((0.495 * s * hole) / r) * sign
          )
        );
    }
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      if (hole)
        triangles.push(
          [inner[i], ring[i], ring[j], tex],
          [inner[i], ring[j], inner[j], tex]
        );
      else triangles.push([middle, ring[i], ring[j], tex]);
    }
  }
  function helix(z0, z1, r, tube, turns, tex) {
    surface(
      (u, v) => {
        const a = u * tau * turns,
          b = v * tau,
          rad = r + tube * Math.cos(b);
        return {
          p: vec(
            rad * Math.cos(a),
            rad * Math.sin(a),
            mix(z0, z1, u) + tube * Math.sin(b)
          ),
          n: vec(
            Math.cos(a) * Math.cos(b),
            Math.sin(a) * Math.cos(b),
            Math.sin(b)
          ),
        };
      },
      Math.ceil(turns * 16),
      6,
      tex
    );
  }
  if (kind === 'oro') {
    revolve(
      [
        [-0.017, 0.133],
        [-0.014, 0.143],
        [-0.009, 0.148],
        [0.009, 0.148],
        [0.014, 0.143],
        [0.017, 0.133],
      ],
      2,
      48,
      0.012
    );
    for (const sign of [-1, 1]) {
      disk(sign * 0.0171, 0.136, sign > 0 ? 0 : 1, sign, 48);
      revolve(
        [
          [sign * 0.0165, 0.129],
          [sign * 0.019, 0.132],
          [sign * 0.0165, 0.136],
        ],
        14,
        48
      );
    }
  } else if (kind === 'pocion-de-curacion') {
    revolve(
      [
        [-0.135, 0.042],
        [-0.13, 0.065],
        [-0.106, 0.095],
        [-0.072, 0.122],
        [-0.026, 0.138],
        [0.021, 0.139],
        [0.06, 0.126],
        [0.089, 0.108],
        [0.111, 0.084],
      ],
      12,
      36
    );
    disk(-0.135, 0.043, 12, -1);
    revolve(
      [
        [0.111, 0.084],
        [0.119, 0.078],
        [0.134, 0.062],
        [0.153, 0.044],
        [0.18, 0.039],
        [0.205, 0.04],
        [0.209, 0.051],
        [0.217, 0.055],
        [0.229, 0.052],
        [0.231, 0.043],
      ],
      13,
      36
    );
    revolve(
      [
        [0.145, 0.05],
        [0.147, 0.052],
        [0.151, 0.051],
        [0.153, 0.046],
      ],
      14
    );
    revolve(
      [
        [0.227, 0.038],
        [0.231, 0.041],
        [0.258, 0.047],
        [0.266, 0.045],
      ],
      10,
      24,
      0.025
    );
    disk(0.266, 0.045, 10, 1, 24);
    helix(0.157, 0.177, 0.042, 0.006, 2.65, 11);
    surface(
      (u, v) => {
        const a = v * tau,
          r = 0.006 * (1 - 0.6 * u);
        return {
          p: vec(
            0.038 + 0.029 * Math.sin(3 * u) + r * Math.cos(a),
            0.028 + 0.061 * u + r * Math.sin(a),
            0.174 - 0.084 * u
          ),
          n: vec(Math.cos(a), Math.sin(a), 0.22),
        };
      },
      10,
      7,
      11
    );
  } else if (kind === 'vendaje') {
    revolve(
      [
        [-0.136, 0.097],
        [-0.129, 0.109],
        [-0.11, 0.111],
        [-0.06, 0.113],
        [0.0, 0.112],
        [0.07, 0.11],
        [0.126, 0.11],
        [0.136, 0.101],
      ],
      3,
      32,
      0.025
    );
    disk(-0.136, 0.101, 4, -1);
    disk(0.136, 0.101, 4, 1);
    surface(
      (u, v) => {
        const bend = Math.sin(Math.PI * u),
          w = (v - 0.5) * (0.236 - 0.015 * u);
        return {
          p: vec(
            0.093 + 0.094 * u,
            -0.07 + 0.084 * u - 0.038 * bend,
            w + 0.026 * u + 0.009 * bend * (2 * v - 1)
          ),
          n: vec(
            0.084 - 0.038 * Math.PI * Math.cos(Math.PI * u),
            -0.094,
            0.005 * Math.cos(u * 3)
          ),
          u: u * 0.65,
          v,
        };
      },
      12,
      4,
      3
    );
  } else {
    revolve(
      [
        [-0.219, 0.061],
        [-0.209, 0.07],
        [-0.16, 0.067],
        [-0.06, 0.061],
        [0.04, 0.06],
        [0.14, 0.066],
        [0.203, 0.072],
        [0.215, 0.064],
      ],
      5,
      32,
      0.045
    );
    disk(-0.219, 0.062, 6, -1, 36, false, 0.017);
    disk(0.215, 0.064, 6, 1, 36, false, 0.019);
    revolve(
      [
        [-0.219, 0.017],
        [-0.201, 0.014],
      ],
      15
    );
    disk(-0.201, 0.014, 15, -1);
    revolve(
      [
        [0.195, 0.016],
        [0.215, 0.019],
      ],
      15
    );
    disk(0.195, 0.016, 15, 1);
    surface(
      (u, v) => {
        const a = 0.75 + u * 2,
          z = mix(-0.206, 0.2, v),
          bound = clamp((Math.abs(z) - 0.05) / 0.07, 0, 1);
        const r =
          0.058 + bound * (0.01 + 0.017 * u * u + 0.003 * Math.cos(v * 8));
        return {
          p: vec(
            r * Math.cos(a),
            r * Math.sin(a),
            z + 0.006 * Math.sin(u * 3 + v * 5)
          ),
          n: vec(Math.cos(a), Math.sin(a), 0.06 * Math.cos(v * 8)),
          u: u * 0.43,
          v,
        };
      },
      12,
      5,
      5
    );
    revolve(
      [
        [-0.057, 0.066],
        [-0.052, 0.071],
        [-0.027, 0.072],
        [0.025, 0.071],
        [0.048, 0.07],
        [0.053, 0.065],
      ],
      7,
      32
    );
    // Cinta doblada que sobresale por debajo del lacre.
    surface(
      (u, v) => ({
        p: vec(
          0.035 + u * 0.085,
          0.053 + 0.014 * Math.sin(v * Math.PI) - 0.03 * u,
          0.014 + (v - 0.5) * 0.038 + 0.015 * u
        ),
        n: vec(0.15, 1, (v - 0.5) * 0.8),
      }),
      5,
      4,
      7
    );
    surface(
      (u, v) => {
        const a = u * tau,
          r =
            (0.047 + 0.005 * Math.sin(v * Math.PI)) *
            (1 + 0.055 * Math.sin(5 * a));
        return {
          p: vec(r * Math.cos(a), 0.061 + v * 0.04, r * Math.sin(a)),
          n: vec(Math.cos(a), 0.22, Math.sin(a)),
        };
      },
      24,
      3,
      9
    );
    disk(0, 0.047, 8, 1, 30, true);
  }
  return { vertices, triangles };
}
