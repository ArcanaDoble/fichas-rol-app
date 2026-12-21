import * as T from './three.module.min.js';
import { bottom, die, grades, polish } from './dados.js';

const tau = Math.PI * 2;
const images = {},
  paints = new Map(),
  solids = new Map();
const brass = 0xe5ae5d,
  bronze = 0x9d6433,
  dark = 0x261614,
  ivory = '#ffebbb';
export async function materials() {
  const files = {
    wood: 'nogal-de-mesa.webp',
    velvet: 'pano-del-estuche.webp',
    heart: '/arte/vida.webp',
    jade: '/arte/dado-jade.webp',
    red: '/arte/dado-critico.webp',
    axe: 'barbaro/hacha.webp',
    shield: 'barbaro/escudo.webp',
    greatsword: 'barbaro/mandoble.webp',
    potion: 'barbaro/pocion-de-curacion.webp',
  };
  await Promise.all([
    polish(picture),
    document.fonts.load('bold 32px Cinzel'),
    ...Object.entries(files).map(async ([name, url]) => {
      images[name] = await picture(url);
    }),
  ]);
}
export function picture(url) {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(null), 12000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}
function texture(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 6;
  return map;
}
function mat(color, metalness = 0, roughness = 0.55, map = null) {
  return new T.MeshStandardMaterial({ color, metalness, roughness, map });
}
function enamel(map, brightness = 0.18) {
  const m = mat(0xffffff, 0.07, 0.53, map);
  m.emissiveMap = map;
  m.emissive.setScalar(brightness);
  return m;
}
function shared(name, build) {
  if (!paints.has(name)) {
    const m = build();
    m.userData.keep = true;
    paints.set(name, m);
  }
  return paints.get(name);
}
function solid(color) {
  if (typeof color === 'object') return color;
  return shared(color, () =>
    [brass, bronze, 0xf5c880, 0x923628].includes(color)
      ? mat(color, 0.79, 0.27)
      : mat(color)
  );
}
const wood = () =>
  shared('wood', () =>
    mat(
      0xffdfbe,
      0.04,
      0.5,
      texture(768, 256, (c, w, h) => c.drawImage(images.wood, 0, 0, w, h))
    )
  );
function geom(key, make) {
  if (!solids.has(key)) solids.set(key, make());
  return solids.get(key);
}
export function place(g, o, x = 0, y = 0, z = 0) {
  g.add(o);
  o.position.set(x, y, z);
  return o;
}
function mesh(g, geometry, color, x, y, z, cast = true) {
  const m = new T.Mesh(geometry, solid(color));
  m.castShadow = cast;
  m.receiveShadow = true;
  return place(g, m, x, y, z);
}
export function clear(group) {
  const materials = new Set();
  group.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry?.userData.own) o.geometry.dispose();
    if (o.material && !Array.isArray(o.material) && !o.material.userData.keep)
      materials.add(o.material);
  });
  for (const m of materials) {
    m.map?.dispose();
    m.dispose();
  }
  group.clear();
}

function box(g, x, y, z, w, h, d, m, cut = 0.03, b = 0.012) {
  const geometry = geom([w, h, d, cut, b].join(':'), () => {
    const shape = new T.Shape();
    const a = w / 2 - b,
      k = h / 2 - b,
      r = Math.min(a, k, cut);
    shape.moveTo(-a + r, -k);
    for (const [u, v] of [
      [a - r, -k],
      [a, -k + r],
      [a, k - r],
      [a - r, k],
      [-a + r, k],
      [-a, k - r],
      [-a, -k + r],
    ])
      shape.lineTo(u, v);
    shape.closePath();
    const geo = new T.ExtrudeGeometry(shape, {
      depth: d - b * 2,
      bevelSegments: 1,
      bevelThickness: b,
      bevelSize: b,
    });
    geo.translate(0, 0, b - d / 2);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5);
    return geo;
  });
  return mesh(g, geometry, m, x, y, z);
}
function plane(g, x, y, z, w, h, m) {
  const obj = mesh(
    g,
    geom('plane', () => new T.PlaneGeometry()),
    m,
    x,
    y,
    z,
    false
  );
  obj.scale.set(w, h, 1);
  return obj;
}
function disk(g, x, y, z, r, h, m, n = 56) {
  const geo = geom('disk' + n, () =>
    new T.CylinderGeometry(1, 1, 1, n).rotateX(Math.PI / 2)
  );
  const obj = mesh(g, geo, m, x, y, z);
  obj.scale.set(r, r, h);
  return obj;
}
function ring(g, x, y, z, r, t, m) {
  return mesh(
    g,
    geom('rim' + r + ',' + t, () => new T.TorusGeometry(r, t, 8, 64)),
    m,
    x,
    y,
    z,
    false
  );
}
function shade(g, x, y, z, w, h, round = false) {
  const m = shared(
    'ao' + round,
    () =>
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        map: texture(128, 128, (c) => {
          for (let i = 0; i < 22; i++) {
            c.fillStyle = 'rgba(6,1,0,.056)';
            if (round) {
              c.beginPath();
              c.arc(64, 64, 62 - i * 1.1, 0, tau);
              c.fill();
            } else {
              c.beginPath();
              c.roundRect(i, i, 128 - i * 2, 128 - i * 2, 14);
              c.fill();
            }
          }
        }),
      })
  );
  return plane(g, x + 0.03, y - 0.055, z, w, h, m);
}
function cover(c, img, w, h, p = 0.37) {
  if (!img) return;
  const scale = Math.max(w / img.width, h / img.height);
  c.drawImage(
    img,
    (w - img.width * scale) * 0.5,
    (h - img.height * scale) * p,
    img.width * scale,
    img.height * scale
  );
}
function line(c, points, color, width = 1, fill = false) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.lineWidth = width;
  c.strokeStyle = c.fillStyle = color;
  if (fill) c.fill();
  else c.stroke();
}
function text(c, s, x, y, px, color = ivory, max = 4096) {
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold ' + px + 'px Cinzel, Georgia, serif';
  c.shadowBlur = 6;
  c.shadowOffsetY = 3;
  c.shadowColor = 'black';
  c.fillStyle = color;
  c.fillText(s, x, y, max);
  c.restore();
}
function circle(c, x, y, r, color, t) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.strokeStyle = c.fillStyle = color;
  if (t) {
    c.lineWidth = t;
    c.stroke();
  } else c.fill();
}
function rose(c, x, y, r, ink = '#ebc779') {
  c.save();
  c.translate(x, y);
  c.scale(r / 200, r / 200);
  circle(c, 0, 0, 167, ink, 2);
  circle(c, 0, 0, 153, ink, 1);
  circle(c, 0, 0, 118, ink, 2);
  for (let i = 0; i < 96; i++) {
    line(
      c,
      [
        [0, -165],
        [0, i % 4 ? -159 : -150],
      ],
      ink,
      i % 4 ? 1 : 3
    );
    c.rotate(tau / 96);
  }
  for (let j = 0; j < 8; j++) {
    const length = j % 2 ? 124 : 201;
    line(
      c,
      [
        [0, 0],
        [24, -40],
        [0, -length],
        [-24, -40],
        [0, 0],
      ],
      ink,
      2
    );
    line(
      c,
      [
        [0, 0],
        [24, -40],
        [0, -length],
      ],
      ink,
      1,
      true
    );
    c.rotate(tau / 16);
    circle(c, 0, -133, 3, ink);
    line(
      c,
      [
        [-5, -79],
        [0, -109],
        [5, -79],
        [0, -69],
        [-5, -79],
      ],
      ink,
      1
    );
    c.rotate(tau / 16);
  }
  circle(c, 0, 0, 22, '#1b2a25');
  circle(c, 0, 0, 20, ink, 3);
  circle(c, 0, 0, 10, ink);
  c.restore();
}
function border(c, w, h, margin, ink = '#e2b868') {
  for (const d of [margin, margin + 6]) {
    c.strokeStyle = ink;
    c.lineWidth = d === margin ? 3 : 1;
    c.strokeRect(d, d, w - d * 2, h - d * 2);
  }
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      c.save();
      c.translate(a > 0 ? margin : w - margin, b > 0 ? margin : h - margin);
      c.scale(a, b);
      line(
        c,
        [
          [0, 46],
          [46, 0],
          [0, 0],
        ],
        ink,
        1,
        true
      );
      line(
        c,
        [
          [7, 67],
          [67, 7],
        ],
        ink,
        2
      );
      circle(c, 13, 13, 6, '#50331a');
      circle(c, 13, 13, 3, ink);
      c.restore();
    }
}
function felt(c, w, h, tint) {
  c.drawImage(images.velvet, 0, 0, w, h);
  c.globalCompositeOperation = 'color';
  c.fillStyle = tint;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
  const shadow = c.createLinearGradient(0, 0, 0, h);
  for (const [u, color] of [
    [0, '#000c'],
    [0.11, '#0002'],
    [0.85, '#0000'],
    [1, '#000a'],
  ])
    shadow.addColorStop(u, color);
  c.fillStyle = shadow;
  c.fillRect(0, 0, w, h);
}
function tablet(g, x, y, z, w, h, d, face, metal = bronze) {
  const root = place(g, new T.Group(), x, y, z);
  box(root, 0, 0, 0, w, h, d, wood(), 0.048, 0.018);
  box(root, 0, 0, d / 2, w - 0.035, h - 0.035, 0.027, metal, 0.03, 0.008);
  plane(root, 0, 0, d / 2 + 0.015, w - 0.089, h - 0.089, face);
  return root;
}

function candle(g, x, y, h, s = 1) {
  const root = place(g, new T.Group(), x, y, -0.31);
  root.scale.setScalar(s);
  shade(root, 0, 0, 0.004, 1.42, 1.42, true);
  disk(root, 0, 0, 0.054, 0.51, 0.095, bronze);
  ring(root, 0, 0, 0.105, 0.48, 0.034, brass);
  disk(root, 0, 0, 0.12, 0.389, 0.072, dark);
  disk(root, 0, 0, 0.19, 0.33, 0.13, brass);
  disk(root, 0, 0, 0.24 + h / 2, 0.27, h, 0xf8d598);
  const wax = shared(
    'wax',
    () => new T.MeshStandardMaterial({ color: 0xffdf9a, emissive: 0xd2762b })
  );
  ring(root, 0, 0, h + 0.222, 0.218, 0.048, wax);
  disk(root, 0, 0, h + 0.24, 0.185, 0.023, wax);
  const blob = geom('blob', () => new T.SphereGeometry(1, 12, 10));
  for (let i = 0; i < 9; i++) {
    const d = 0.05 + ((i * 7) % 5) * 0.032;
    mesh(
      root,
      blob,
      0xffdb9c,
      0.249 * Math.sin(i * 2.39),
      0.249 * Math.cos(i * 2.39),
      h + 0.25 - d
    ).scale.set(0.032, 0.032, d);
  }
  disk(root, 0, 0, h + 0.28, 0.02, 0.094, dark, 8);
  const flame = mesh(
    root,
    blob,
    shared('flame', () => new T.MeshBasicMaterial({ color: 0xfffbd6 })),
    0,
    0,
    h + 0.437,
    false
  );
  flame.scale.set(0.05, 0.052, 0.223);
  flame.rotation.y = 0.104;
  const glow = shared(
    'glow',
    () =>
      new T.SpriteMaterial({
        map: texture(128, 128, (c) => {
          const f = c.createRadialGradient(64, 64, 0, 64, 64, 64);
          for (const [v, col] of [
            [0, '#fff8cd'],
            [0.11, '#ffb945ae'],
            [0.38, '#ff801544'],
            [1, '#ff810000'],
          ])
            f.addColorStop(v, col);
          c.fillStyle = f;
          c.fillRect(0, 0, 128, 128);
        }),
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      })
  );
  place(root, new T.Sprite(glow), 0, 0, h + 0.46).scale.setScalar(2.1);
  place(root, new T.PointLight(0xffaa52, 4.6 * s, 5.1, 1.75), 0, 0, h + 0.58);
}
function book(g, x, y) {
  const root = place(g, new T.Group(), x, y, -0.3);
  root.rotation.z = 0.16;
  root.userData.pick = { kind: 'journal' };
  shade(root, 0, 0, 0, 2.38, 3.15);
  box(root, 0, 0, 0.045, 1.63, 2.2, 0.09, 0x3a1710);
  box(root, 0, 0, 0.17, 1.555, 2.12, 0.224, 0xca9e63);
  box(root, 0.36, -1.03, 0.22, 0.21, 0.78, 0.032, 0x951f16, 0.01, 0.004);
  box(root, 0, 0, 0.31, 1.64, 2.2, 0.088, 0x421a13);
  plane(
    root,
    0,
    0,
    0.355,
    1.59,
    2.15,
    shared('cover', () =>
      enamel(
        texture(472, 640, (c, w, h) => {
          felt(c, w, h, '#991e14');
          border(c, w, h, 17);
          border(c, w, h, 48, '#a76732');
          rose(c, w / 2, h * 0.436, 155);
          text(c, 'Crónica', w / 2, h * 0.765, 49);
        })
      )
    )
  );
  box(root, -0.798, 0, 0.178, 0.128, 2.21, 0.34, 0x531f11);
  for (const k of [-0.89, -0.71, 0.71, 0.89])
    box(root, -0.798, k, 0.192, 0.15, 0.062, 0.346, bronze, 0.01, 0.01);
}
function coins(g, x, y) {
  const coin = shared('ducat', () =>
    mat(
      0xffce68,
      0.75,
      0.32,
      texture(192, 192, (c) => {
        c.fillStyle = '#ffde89';
        c.fillRect(0, 0, 192, 192);
        rose(c, 96, 96, 96, '#895b1e');
      })
    )
  );
  for (const [dx, dy, n] of [
    [0, 0, 6],
    [0.26, -0.23, 2],
    [-0.1, -0.38, 1],
    [0.5, 0.014, 1],
  ]) {
    shade(g, x + dx, y + dy, -0.307, 0.46, 0.46, true);
    for (let i = 0; i < n; i++)
      disk(
        g,
        x + dx + Math.sin(i) * 0.011,
        y + dy,
        -0.28 + i * 0.038,
        0.17,
        0.041,
        coin,
        32
      );
    ring(g, x + dx, y + dy, -0.296 + n * 0.038, 0.157, 0.012, brass);
  }
}
export function light(scene) {
  // Ventana fría y reflejos largos del fuego sobre el metal pulido.
  const env = texture(768, 384, (c, w, h) => {
    c.fillStyle = '#594637';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#182031';
    c.fillRect(0, 0, w, 198);
    for (const [x, y, l, d, col] of [
      [48, 76, 80, 254, '#fff8c0'],
      [252, 55, 164, 50, '#fff3ca'],
      [480, 60, 54, 232, '#cee5ff'],
      [679, 121, 32, 151, '#ffb665'],
    ]) {
      c.fillStyle = col;
      c.fillRect(x, y, l, d);
    }
  });
  env.mapping = T.EquirectangularReflectionMapping;
  scene.environment = env;
  scene.environmentIntensity = 0.78;
  scene.add(new T.HemisphereLight(0xe5f1ff, 0xb6c4df, 0.58));
  const sun = place(scene, new T.DirectionalLight(0xfff0d7, 1.94), -5, 3.4, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -8,
    right: 8,
    bottom: -8,
    top: 8,
    near: 0.5,
    far: 24,
  });
  sun.shadow.bias = -0.00015;
  sun.shadow.normalBias = 0.009;
  sun.shadow.radius = 3;
  place(scene, new T.DirectionalLight(0xadcfff, 0.94), 4, -2, 3);
  const table = shared('table', () => {
    const surface = texture(1920, 1280, (c, w, h) => {
      c.drawImage(images.wood, 0, 0, w, h);
      const f = c.createRadialGradient(
        w / 2,
        h / 2,
        120,
        w / 2,
        h / 2,
        w * 0.56
      );
      f.addColorStop(0, '#501c0600');
      f.addColorStop(0.63, '#19090e54');
      f.addColorStop(1, '#07040add');
      c.fillStyle = f;
      c.fillRect(0, 0, w, h);
    });
    surface.wrapS = surface.wrapT = T.MirroredRepeatWrapping;
    surface.repeat.set(4, 4);
    surface.offset.set(-1.5, -1.5);
    const m = mat(0xcaa88b, 0, 0.68, surface);
    m.bumpMap = surface;
    m.bumpScale = 0.035;
    return m;
  });
  plane(scene, 0, 0, -0.312, 72, 48, table);
}

function stoneMap(c, w, h) {
  c.fillStyle = '#2c4645';
  c.fillRect(0, 0, w, h);
  for (let j = 0; j < h; j += 512)
    for (let i = 0; i < w; i += 512) {
      c.globalAlpha = 0.47;
      c.drawImage(images.jade, i, j, 512, 512);
      c.globalAlpha = 0.21;
      c.drawImage(images.velvet, i, j, 512, 512);
    }
  c.globalAlpha = 1;
  const f = c.createRadialGradient(
    0.5 * w,
    0.6 * h,
    40,
    0.5 * w,
    0.5 * h,
    w * 0.58
  );
  f.addColorStop(0, '#8ac0ab30');
  f.addColorStop(0.64, '#052d3136');
  f.addColorStop(1, '#011520ae');
  c.fillStyle = f;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 0.64;
  rose(c, 0.5 * w, 0.5 * h, Math.min(w, h) * 0.279, '#dfba72');
  for (const x of [1, -1])
    for (const y of [1, -1]) {
      c.save();
      c.translate(x === 1 ? 0 : w, y === 1 ? 0 : h);
      c.scale(x, y);
      line(
        c,
        [
          [21, 141],
          [21, 21],
          [141, 21],
        ],
        '#d6b072',
        2
      );
      line(
        c,
        [
          [32, 109],
          [32, 32],
          [109, 32],
        ],
        '#c5a16b',
        1
      );
      for (let i = 0; i < 7; i++) {
        c.save();
        c.translate(42 + i * 12, 42 + i * 12);
        line(
          c,
          [
            [0, 0],
            [0, -13],
            [5, -19],
            [5, -10],
          ],
          '#d9b677',
          1,
          true
        );
        line(
          c,
          [
            [0, 0],
            [-13, 0],
            [-19, 5],
            [-10, 5],
          ],
          '#d9b677',
          1,
          true
        );
        c.restore();
      }
      line(
        c,
        [
          [41, 41],
          [135, 135],
        ],
        '#d9b677',
        2
      );
      c.restore();
    }
  c.globalAlpha = 1;
}

function rail(g, x, y, length, angle) {
  const root = place(g, new T.Group(), x, y, 0.011);
  root.rotation.z = angle;
  box(root, 0, 0, -0.078, length, 0.214, 0.245, wood(), 0.02, 0.022);
  const trim = shared('trim' + length, () =>
    mat(
      0xfde5b7,
      0.53,
      0.42,
      texture(Math.ceil(176 * length), 40, (c, w, h) => {
        c.fillStyle = '#422615';
        c.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 39) {
          line(
            c,
            [
              [x, 20],
              [x + 19, 6],
              [x + 38, 20],
              [x + 19, 34],
              [x, 20],
            ],
            '#d5a155',
            2
          );
          line(
            c,
            [
              [x + 9, 20],
              [x + 19, 13],
              [x + 29, 20],
              [x + 19, 27],
            ],
            '#ffdd85',
            1,
            true
          );
        }
      })
    )
  );
  plane(root, 0, 0, 0.046, length - 0.06, 0.138, trim);
  for (const k of [-1, 1])
    box(root, 0, 0.074 * k, 0.04, length, 0.024, 0.021, brass, 0.004, 0.004);
}
export function buildBoard(g, t, bg) {
  const { cols: w, rows: h } = t;
  shade(g, 0, 0, -0.306, w * 1.36 + 1, h * 1.35 + 1);
  box(g, 0, 0, -0.204, w + 0.59, h + 0.59, 0.184, wood(), 0.147, 0.035);
  box(g, 0, 0, -0.156, w + 0.555, h + 0.555, 0.038, bronze, 0.12, 0.012);
  box(g, 0, 0, -0.083, w + 0.458, h + 0.458, 0.1, 0x141619, 0.08, 0.019);
  for (const k of [-1, 1]) {
    rail(g, 0, (h / 2 + 0.11) * k, w, 0);
    rail(g, (w / 2 + 0.11) * k, 0, h, Math.PI / 2);
    for (const j of [-1, 1]) {
      const x = (w / 2 + 0.105) * k,
        y = (h / 2 + 0.105) * j;
      box(g, x, y, -0.02, 0.256, 0.256, 0.188, brass, 0.06, 0.02);
      disk(g, x, y, 0.078, 0.079, 0.03, dark, 8);
      disk(g, x, y, 0.093, 0.052, 0.044, brass, 8);
    }
  }
  const surface = texture(
    Math.min(3072, w * 256),
    Math.min(3072, h * 256),
    (c, W, H) => {
      stoneMap(c, W, H);
      if (bg) c.drawImage(bg, 0, 0, W, H);
      const u = W / w,
        v = H / h;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          c.fillStyle =
            'rgba(239,217,162,' + ((x * 13 + y * 23) % 11) * 0.006 + ')';
          c.fillRect(x * u, y * v, u, v);
          c.strokeStyle = '#0009';
          c.lineWidth = 3;
          c.strokeRect(x * u, y * v, u, v);
          c.strokeStyle = '#e2d6ad66';
          c.lineWidth = 1.6;
          c.strokeRect(x * u + 3, y * v + 3, u - 6, v - 6);
        }
    }
  );
  const tile = mat(0xffffff, 0.12, 0.58, surface);
  // Una geometría compartida por toda la cuadrícula, con juntas biseladas reales.
  const geo = box(g, 0, 0, 0, 0.992, 0.992, 0.078, tile, 0.01, 0.009);
  g.remove(geo);
  const raw = geo.geometry,
    pos = raw.attributes.position;
  const positions = [],
    uv = [],
    normals = [];
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++)
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i) + 0.5 + x,
          v = pos.getY(i) + 0.5 + y;
        positions.push(u - w / 2, v - h / 2, pos.getZ(i) - 0.039);
        uv.push(u / w, v / h);
        normals.push(
          raw.attributes.normal.getX(i),
          raw.attributes.normal.getY(i),
          raw.attributes.normal.getZ(i)
        );
      }
  const grid = new T.BufferGeometry();
  grid.userData.own = true;
  for (const [key, data, n] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['uv', uv, 2],
  ])
    grid.setAttribute(key, new T.Float32BufferAttribute(data, n));
  mesh(g, grid, tile, 0, 0, 0, false);
  book(g, -w / 2 - 1.55, -0.25);
  candle(g, -w / 2 - 1.37, 1.83, 0.88);
  candle(g, -w / 2 - 2.04, 1.49, 0.55, 0.72);
  candle(g, w / 2 + 2.19, -1.93, 0.7, 0.84);
  coins(g, -w / 2 - 1.59, -1.94);
  coins(g, w / 2 + 1.23, 1.79);
}

export function layout(t, compact) {
  const front = -t.rows / 2 - (compact ? 1.77 : 1.16);
  return {
    front,
    rack: compact ? [0, front - 2.26] : [t.cols / 2 + 1.62, -0.04],
    seat: [0, t.rows / 2 + 0.65],
    compact,
  };
}
function label(s, w = 512, h = 100) {
  return enamel(
    texture(w, h, (c, W, H) => {
      c.drawImage(images.wood, 0, 0, W, H);
      text(c, s, W / 2, H / 2, H * 0.63, ivory, W * 0.93);
    })
  );
}
function rack(g, plan) {
  const [x, y] = plan.rack,
    flat = plan.compact;
  const root = place(g, new T.Group(), x, y, -0.15);
  root.userData.pick = { kind: 'case' };
  const w = flat ? 6.14 : 2.31,
    h = flat ? 1.39 : 2.49;
  shade(root, 0, 0, -0.153, w * 1.35, h * 1.38);
  box(root, 0, 0, -0.061, w, h, 0.193, wood(), 0.103, 0.034);
  plane(
    root,
    0,
    0,
    0.037,
    w - 0.21,
    h - 0.2,
    shared('case' + flat, () =>
      enamel(
        texture(flat ? 1536 : 648, flat ? 320 : 708, (c, W, H) => {
          felt(c, W, H, '#91182d');
          border(c, W, H, 7);
          grades.forEach((s, i) => {
            const u =
              W / 2 +
              ((i % (flat ? 6 : 3)) - (flat ? 2.5 : 1)) * (flat ? 241 : 205);
            const v = H / 2 + (flat ? 0 : i < 3 ? -165 : 179);
            circle(c, u, v - 25, 83, '#1304075a');
            circle(c, u, v - 25, 85, '#d7a06570', 2);
            text(c, 'd' + s, u, v + 96, flat ? 51 : 45);
          });
        })
      )
    )
  );
  for (const sign of [-1, 1]) {
    box(
      root,
      0,
      sign * (h / 2 - 0.056),
      0.062,
      w,
      0.111,
      0.15,
      wood(),
      0.025,
      0.016
    );
    box(
      root,
      sign * (w / 2 - 0.056),
      0,
      0.062,
      0.111,
      h - 0.15,
      0.15,
      wood(),
      0.025,
      0.016
    );
    box(
      root,
      sign * (w / 2 - 0.064),
      0,
      0.14,
      0.016,
      h - 0.19,
      0.015,
      brass,
      0.003,
      0.003
    );
    box(
      root,
      0,
      sign * (h / 2 - 0.06),
      0.14,
      w - 0.1,
      0.017,
      0.015,
      brass,
      0.003,
      0.003
    );
    for (const k of [-1, 1])
      disk(
        root,
        sign * (w / 2 - 0.066),
        k * (h / 2 - 0.072),
        0.147,
        0.068,
        0.035,
        brass,
        8
      );
  }
  grades.forEach((s, i) => {
    const x =
      ((i % (flat ? 6 : 3)) - (flat ? 2.5 : 1)) * (flat ? 0.931 : 0.664);
    const y = flat ? 0.092 : i < 3 ? 0.6 : -0.517;
    const piece = die(s, flat ? 0.384 : 0.312, s);
    piece.rotateOnWorldAxis(
      new T.Vector3(0, 0, 1),
      [0.47, 0.38, -0.24, 0.27, -0.28, 0.27][i]
    );
    place(root, piece, x, y, 0.04 + bottom(piece, s));
    piece.userData.pick = { kind: 'die', sides: s };
    shade(root, x, y, 0.042, 0.625, 0.57, true);
  });
  if (!flat)
    plane(
      root,
      0,
      h / 2 - 0.05,
      0.15,
      1.02,
      0.198,
      shared('caseName', () => label('Estuche'))
    );
}

function seat(
  g,
  x,
  y,
  w,
  title,
  art,
  master = false,
  occupied = true,
  id = null
) {
  const root = place(g, new T.Group(), x, y, 0.019);
  root.userData.pick = id
    ? { kind: 'guest', id }
    : { kind: master ? 'master' : 'seats' };
  root.rotation.x = 0.64;
  const h = master ? 0.842 : 0.656;
  tablet(
    root,
    0,
    0,
    0,
    w,
    h,
    0.142,
    enamel(
      texture(610, 236, (c, W, H) => {
        felt(c, W, H, master ? '#841623' : occupied ? '#115c54' : '#3e2f26');
        border(c, W, H, 9);
        if (art) {
          c.save();
          c.beginPath();
          c.arc(118, 116, 79, 0, tau);
          c.clip();
          c.translate(36, 33);
          cover(c, art, 161, 161, 0.12);
          c.restore();
          circle(c, 118, 116, 80, '#dab77a', 5);
        } else if (master) rose(c, 124, 118, 94);
        text(
          c,
          title,
          master || art ? 381 : 305,
          119,
          master ? 68 : 59,
          occupied ? ivory : '#c6a579',
          art || master ? 335 : 480
        );
      })
    )
  );
}
function portrait(g, actor, img, active) {
  const root = place(g, new T.Group(), 0, 0, 0);
  root.userData.pick = { kind: 'pawn', id: actor.id };
  const gold = actor.kind === 'hero' ? brass : 0x923628;
  const colors = { puesto2: 0x348781, puesto3: 0x50659a, puesto4: 0x8c5124 };
  shade(root, 0, 0, 0.005, 1.22, 1.19, true);
  disk(root, 0, 0, 0.047, 0.452, 0.084, dark);
  disk(root, 0, 0, 0.112, 0.44, 0.121, colors[actor.id] || gold);
  const flutes = new T.InstancedMesh(
    geom('flutes', () => new T.BoxGeometry(0.012, 0.019, 0.082)),
    solid(bronze),
    64
  );
  for (let i = 0; i < 64; i++) {
    const a = (tau * i) / 64;
    flutes.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationZ(a)
        .setPosition(0.44 * Math.cos(a), 0.44 * Math.sin(a), 0.121)
    );
  }
  root.add(flutes);
  ring(root, 0, 0, 0.071, 0.438, 0.015, gold);
  ring(root, 0, 0, 0.179, 0.418, 0.034, gold);
  disk(root, 0, 0, 0.188, 0.407, 0.04, dark);
  ring(root, 0, 0, 0.208, 0.385, 0.011, brass);
  const image = enamel(
    texture(452, 452, (c, w, h) => {
      c.fillStyle = '#192e2a';
      c.fillRect(0, 0, w, h);
      if (actor.defeated || actor.hidden)
        c.filter = 'grayscale(1) brightness(.53)';
      if (img) cover(c, img, w, h, 0.09);
      else text(c, actor.name[0], w / 2, h / 2, 135);
      c.filter = 'none';
      const f = c.createRadialGradient(192, 127, 30, 226, 226, 227);
      f.addColorStop(0, '#fffada22');
      f.addColorStop(0.83, '#00000000');
      f.addColorStop(1, '#160507ce');
      c.fillStyle = f;
      c.fillRect(0, 0, w, h);
      if (actor.hidden || actor.defeated)
        text(c, actor.hidden ? 'Oculto' : 'Caído', w / 2, h * 0.67, 62);
    }),
    0.19
  );
  const face = mesh(
    root,
    geom('portrait', () => new T.CircleGeometry(0.377, 64)),
    image,
    0,
    0,
    0.213,
    false
  );
  face.material.roughness = 0.38;
  if (active) {
    disk(root, 0, 0.365, 0.494, 0.021, 0.74, brass, 12);
    disk(root, 0, 0.365, 0.871, 0.044, 0.067, brass, 12);
    const flag = shared('flag', () => {
      const m = enamel(
        texture(320, 192, (c, w, h) => {
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(w, 0);
          c.lineTo(w - 62, h / 2);
          c.lineTo(w, h);
          c.lineTo(0, h);
          c.closePath();
          c.clip();
          c.drawImage(images.red, 0, 0, w, h);
          c.strokeStyle = '#ffcb74';
          c.lineWidth = 16;
          c.stroke();
          rose(c, 125, 94, 83);
        })
      );
      m.side = T.DoubleSide;
      m.alphaTest = 0.5;
      return m;
    });
    const fabric = geom('pennant', () => {
      const geo = new T.PlaneGeometry(0.494, 0.292, 18, 1);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++)
        p.setZ(i, 0.039 * Math.sin(p.getX(i) * 16));
      geo.computeVertexNormals();
      return geo;
    });
    mesh(root, fabric, flag, 0.253, 0.367, 0.682).rotation.x = 0.94;
  }
  return root;
}

function pocket(g, actor, art, pool) {
  const face = enamel(
    texture(1344, 522, (c, w, h) => {
      felt(c, w, h, '#134d39');
      c.save();
      c.beginPath();
      c.rect(0, 0, 416, 520);
      c.clip();
      cover(c, art, 416, 496, 0.15);
      c.restore();
      const f = c.createLinearGradient(0, 145, 0, 405);
      f.addColorStop(0, '#071c1700');
      f.addColorStop(1, '#0e2019');
      c.fillStyle = f;
      c.fillRect(0, 0, 416, 522);
      text(c, actor.name, 208, 296, 78, ivory, 391);
      text(c, 'Vida  ' + actor.hp + '/' + actor.maxHp, 208, 381, 55);
      text(c, 'CD ' + actor.cd, 208, 459, 52);
      text(c, 'Dados de acción', 877, 266, 40);
      for (let i = 0; i < 3; i++) {
        const d = pool[i];
        if (!d) continue;
        const x = 590 + 287 * i;
        const tag =
          d.use === 'aim'
            ? 'Marca'
            : d.use === 'reserve'
              ? 'Def.'
              : d.use === 'spent'
                ? 'Gasto'
                : 'd' + d.sides;
        circle(c, x, 395, 102, '#081813');
        circle(
          c,
          x,
          397,
          106,
          d.use === 'aim'
            ? '#ff8b4a'
            : d.use === 'reserve'
              ? '#7fcafe'
              : '#bf9954',
          4
        );
        text(c, tag + (d.value ? ' · ' + d.value : ''), x, 471, 48, ivory, 235);
      }
      border(c, w, h, 7);
    })
  );
  tablet(g, 0, 0, 0, 6.43, 2.638, 0.263, face);
}
function sheet(g, t, actor, art, pool, plan) {
  const root = place(g, new T.Group(), 0, plan.front, -0.125);
  root.userData.pick = { kind: 'sheet' };
  shade(root, 0, 0, -0.18, 8.29, plan.compact ? 3.58 : 1.988);
  if (plan.compact) pocket(root, actor, art, pool);
  else {
    const board = enamel(
      texture(1840, 400, (c, w, h) => {
        felt(c, w, h, '#155637');
        c.save();
        c.beginPath();
        c.rect(0, 0, 435, 400);
        c.clip();
        cover(c, art, 433, 437, 0.18);
        c.restore();
        for (const [x, y, a, b] of [
          [255, 0, 430, 0],
          [0, 146, 0, 391],
        ]) {
          const gr = c.createLinearGradient(x, y, a, b);
          gr.addColorStop(0, '#12251e00');
          gr.addColorStop(1, '#12251e');
          c.fillStyle = gr;
          c.fillRect(0, 0, 435, h);
        }
        text(c, actor.name, 199, 319, 87, ivory, 365);
        text(c, actor.id === 'bran' ? 'Bárbaro' : 'Aventurero', 190, 252, 31);
        text(c, 'Vida  ' + actor.hp + ' / ' + actor.maxHp, 511, 337, 35);
        text(c, 'CD ' + actor.cd, 1000, 337, 40);
        text(c, 'Dados de acción', 1451, 37, 35);
        border(c, w, h, 7);
        for (const k of [418, 1076])
          line(
            c,
            [
              [k, 51],
              [k, 351],
            ],
            '#c1955899',
            2
          );
        pool.slice(0, 3).forEach(({ value, use, sides }, i) => {
          const x = 1215 + 234 * i;
          circle(c, x, 211, 97, '#090d0a99');
          circle(
            c,
            x,
            211,
            100,
            use === 'aim'
              ? '#ff8141'
              : use === 'reserve'
                ? '#72c6e7'
                : '#aa8b50aa',
            4
          );
          const tag =
            use === 'aim'
              ? 'Marcado'
              : use === 'reserve'
                ? 'Defensa'
                : use === 'spent'
                  ? 'Gastado'
                  : 'd' + sides;
          text(
            c,
            tag + (value ? '  ·  ' + value : ''),
            x,
            342,
            38,
            use === 'spent' ? '#be9c76' : ivory,
            215
          );
        });
      })
    );
    tablet(root, 0, 0, 0, 6.43, 1.47, 0.263, board);
    const count = Math.min(actor.maxHp, 12);
    for (let i = 0; i < count; i++) {
      const w = 0.99 / count,
        x = -1.062 + w * (i + 0.5);
      const lit = i < Math.round((actor.hp * count) / actor.maxHp);
      box(
        root,
        x,
        -0.471,
        0.167,
        w * 0.94,
        0.155,
        0.037,
        lit ? 0x9d180c : dark,
        0.016,
        0.006
      );
      if (lit)
        plane(
          root,
          x,
          -0.471,
          0.187,
          w * 0.93,
          0.149,
          shared('heart', () =>
            enamel(
              texture(112, 126, (c, w, h) =>
                c.drawImage(images.heart, 0, 0, w, h)
              )
            )
          )
        );
    }
  }
  const slots = ['axe', 'shield', 'greatsword'];
  const gear =
    actor.id === 'bran'
      ? slots.filter((key) => /^h/.test(t.material?.gear?.[key]?.slot))
      : [];
  if (!gear.length) {
    plane(
      root,
      plan.compact ? 1 : -0.57,
      plan.compact ? 0.65 : 0.14,
      0.153,
      2.01,
      0.389,
      label(actor.source?.equipment?.[0]?.name || 'Equipo')
    );
  }
  gear.forEach((key, i) => {
    const title = { axe: 'Hacha', shield: 'Escudo', greatsword: 'Mandoble' }[
      key
    ];
    const equipped = t.material.gear[key].slot.startsWith(
      'h' + t.material.loadout
    );
    const card = shared(key, () =>
      enamel(
        texture(232, 348, (c, w, h) => {
          cover(c, images[key], w, h);
          const f = c.createLinearGradient(0, 119, 0, h);
          f.addColorStop(0, '#27100600');
          f.addColorStop(0.7, '#210c04df');
          f.addColorStop(1, '#241004');
          c.fillStyle = f;
          c.fillRect(0, 0, w, h);
          text(c, title, w / 2, 253, 38, ivory, w * 0.94);
          text(
            c,
            { axe: '1d6', shield: '+1 CD', greatsword: '2d8' }[key],
            w / 2,
            305,
            34,
            '#e3bf7b'
          );
        })
      )
    );
    const o = plan.compact
      ? tablet(
          root,
          -0.392 + i * 1.35,
          0.657,
          0.218,
          1.245,
          1.084,
          0.089,
          card,
          equipped ? brass : dark
        )
      : tablet(
          root,
          -1.286 + i * 0.73,
          0.127,
          0.218,
          0.688,
          1.021,
          0.089,
          card,
          equipped ? brass : dark
        );
    o.userData.pick = { kind: 'equipment', key };
  });
  pool.slice(0, 3).forEach(({ value, sides, use }, i) => {
    const mesh = die(sides, plan.compact ? 0.374 : 0.319, value);
    const x = plan.compact ? -0.39 + i * 1.35 : 1.016 + i * 0.805,
      y = plan.compact ? -0.66 : -0.106;
    if (use === 'spent') mesh.scale.multiplyScalar(0.63);
    place(root, mesh, x, y, 0.151 + bottom(mesh, sides));
    shade(root, x, y, 0.151, 0.603, 0.61, true);
    if (use === 'aim')
      ring(root, x, y, 0.16, plan.compact ? 0.441 : 0.339, 0.017, brass);
    mesh.userData.pick = { kind: 'action', index: i };
  });
}
export function center(t, a) {
  const n = Math.max(1, Math.floor(a.size));
  return new T.Vector3(a.x + (n - t.cols) / 2, (t.rows - n) / 2 - a.y, 0);
}
export function world(t, p) {
  return new T.Vector3(
    p.x - (t.cols - 1) / 2,
    (t.rows - 1) / 2 - p.y,
    p.z || 0
  );
}
export function actors(g, t, pics, hero, pool, plan, master) {
  const pawns = new Map();
  scenery(g, t);
  for (const a of t.actors) {
    const p = portrait(g, a, pics.get(a.art), a.id === t.active);
    p.position.copy(center(t, a));
    p.scale.setScalar(a.size);
    pawns.set(a.id, p);
  }
  for (const [x, y] of t.scene.fog) {
    const p = world(t, { x, y });
    box(
      g,
      p.x,
      p.y,
      0.018,
      0.994,
      0.994,
      0.033,
      master ? 0x263346 : 0x121722,
      0.013,
      0.005
    );
    plane(
      g,
      p.x,
      p.y,
      0.038,
      0.82,
      0.82,
      shared('fog', () =>
        enamel(
          texture(128, 128, (c) => {
            c.fillStyle = '#121722';
            c.fillRect(0, 0, 128, 128);
            rose(c, 64, 64, 50, '#556675');
          })
        )
      )
    );
  }
  for (const edge of t.scene.edges) {
    if (edge.kind === 'door' && edge.open) continue;
    const v = edge.axis === 'v',
      p = world(t, edge);
    box(
      g,
      p.x - (v ? 0.5 : 0),
      p.y + (v ? 0 : 0.5),
      0.092,
      v ? 0.068 : 0.94,
      v ? 0.94 : 0.068,
      0.18,
      edge.kind === 'door' ? bronze : 0x626053,
      0.012
    );
  }
  const [x, y] = plan.seat;
  seat(
    g,
    plan.compact ? -2.39 : x,
    y,
    plan.compact ? 1.703 : 2.26,
    'Máster',
    null,
    true
  );
  const other = t.actors.filter((a) => a.kind === 'hero' && a.id !== hero?.id);
  for (let i = 0; i < 3; i++) {
    const a = other[i];
    const sx = plan.compact ? -0.704 + i * 1.58 : [-2.22, 2.22, 4.24][i];
    seat(
      g,
      sx,
      y,
      plan.compact ? 1.48 : 1.92,
      a?.name || 'Puesto ' + (i + 2),
      pics.get(a?.art),
      false,
      !!a,
      a?.id
    );
  }
  rack(g, plan);
  if (hero) sheet(g, t, hero, pics.get(hero.art), pool, plan);
  // Marcas físicas frente a la peana. El dueño puede retirarlas antes de lanzar.
  const aimed = new Map();
  pool.forEach((value, i) => {
    const pawn = pawns.get(value.target);
    if (value.use !== 'aim' || !pawn) return;
    const count = aimed.get(value.target) || 0;
    aimed.set(value.target, count + 1);
    const piece = die(value.sides, 0.215, value.value);
    const { x, y } = pawn.position;
    place(
      g,
      piece,
      x + (count - 1) * 0.34,
      y - 0.37,
      0.201 + bottom(piece, value.sides)
    );
    piece.userData.pick = { kind: 'action', index: i };
  });
  const recent = t.rolls
    .filter(
      (r) =>
        r.pose &&
        !r.mounted &&
        !r.pose.sheet &&
        !r.pose.chest &&
        !['Acción', 'Reserva personal'].includes(r.label)
    )
    .slice(-8);
  for (const r of recent) {
    const piece = die(
      r.sides,
      0.308,
      r.value,
      r.critical ? 'critico' : undefined
    );
    const p = world(t, r.pose);
    if (Math.abs(p.x) > t.cols / 2 || Math.abs(p.y) > t.rows / 2) continue;
    piece.quaternion.fromArray(r.pose.q);
    place(g, piece, p.x, p.y, Math.max(bottom(piece, r.sides), p.z));
    shade(g, p.x, p.y, 0.004, 0.604, 0.583, true);
    piece.userData.pick = { kind: 'loose', id: r.id };
  }
  return pawns;
}

export function marker(g) {
  const highlight = shared(
    'halo',
    () =>
      new T.MeshBasicMaterial({
        color: 0xffcb63,
        transparent: true,
        opacity: 0.93,
        depthWrite: false,
      })
  );
  const halo = ring(g, 0, 0, 0.019, 0.491, 0.023, highlight);
  const cell = plane(
    g,
    0,
    0,
    0.039,
    0.974,
    0.974,
    shared(
      'aim',
      () =>
        new T.MeshBasicMaterial({
          transparent: true,
          map: texture(128, 128, (c) => {
            c.fillStyle = '#ffc65b28';
            c.fillRect(0, 0, 128, 128);
            c.strokeStyle = '#ffd474';
            c.lineWidth = 5;
            c.strokeRect(0, 0, 128, 128);
          }),
        })
    )
  );
  return { halo, cell };
}

// El muestrario está en el mismo espacio de cámara, fuera de la zona de juego.
export function showcase(g) {
  const station = place(g, new T.Group(), 0, 0, 6);
  const surface = shared('sample', () =>
    enamel(
      texture(1536, 1536, (c, w, h) => {
        felt(c, w, h, '#17483b');
        c.save();
        c.translate(768, 768);
        for (const r of [536, 546, 571, 618, 641, 654])
          circle(c, 0, 0, r, '#c29c60', r === 641 ? 6 : 1.6);
        for (let i = 0; i < 120; i++) {
          line(
            c,
            [
              [0, 547],
              [0, i % 5 ? 563 : 573],
            ],
            '#dbac61',
            2
          );
          if (i % 5 === 0) {
            c.save();
            c.translate(0, 594);
            line(
              c,
              [
                [0, -13],
                [21, 0],
                [0, 13],
                [-21, 0],
                [0, -13],
              ],
              '#f6db95',
              2
            );
            circle(c, 0, 0, 5, '#e1b54d');
            c.restore();
          }
          c.rotate(tau / 120);
        }
        c.restore();
      }),
      0.085
    )
  );
  disk(station, 0, 0, -0.114, 1.3, 0.22, wood(), 96);
  ring(station, 0, 0, 0, 1.25, 0.029, brass);
  ring(station, 0, 0, 0, 1.16, 0.012, brass);
  mesh(
    station,
    geom('pad', () => new T.CircleGeometry(1.194, 128)),
    surface,
    0,
    0,
    0,
    false
  );
  shade(station, 0, 0, 0.005, 1.393, 1.32, true);
  return station;
}

// Estas miniaturas se asientan en la celda validada por el Patio. Solo el
// servidor determina visión, colisiones y si la pieza existe para este puesto.
function scenery(g, t) {
  for (const p of t.scene.props) {
    const { x, y } = world(t, p);
    const root = place(g, new T.Group(), x, y, 0.01);
    shade(root, 0, 0, 0.001, 0.79, 0.69, true);
    if (p.kind === 'chest') {
      box(root, 0, 0, 0.16, 0.63, 0.424, 0.301, wood(), 0.032, 0.023);
      box(root, 0, 0, 0.33, 0.648, 0.444, 0.139, wood(), 0.058, 0.031);
      for (const sign of [-1, 1])
        box(root, sign * 0.205, 0, 0.21, 0.062, 0.46, 0.404, bronze, 0.01);
      box(root, 0, -0.224, 0.25, 0.122, 0.039, 0.159, brass, 0.012, 0.007);
      root.rotation.z = -0.22;
    } else if (p.kind === 'tree') {
      disk(root, 0, 0, 0.056, 0.346, 0.109, bronze, 14);
      disk(root, 0, 0, 0.244, 0.092, 0.454, wood(), 12);
      for (let j = 0; j < 4; j++) {
        const cone = geom('pine', () =>
          new T.ConeGeometry(1, 1, 11).rotateX(Math.PI / 2)
        );
        const level = mesh(
          root,
          cone,
          [0x193529, 0x245741, 0x38684a, 0x497b56][j],
          0,
          0,
          0.46 + 0.128 * j
        );
        level.scale.setScalar(0.422 - j * 0.061);
        level.scale.z = 0.55 - j * 0.041;
        level.rotation.z = j * 0.41;
      }
    } else if (p.kind === 'light') {
      disk(root, 0, 0, 0.05, 0.216, 0.097, bronze);
      disk(root, 0, 0, 0.22, 0.053, 0.39, brass);
      disk(root, 0, 0, 0.437, 0.131, 0.178, bronze, 10);
      mesh(
        root,
        geom('fire', () => new T.SphereGeometry(1, 12, 10)),
        shared('ember', () => new T.MeshBasicMaterial({ color: 0xffdd87 })),
        0,
        0,
        0.609,
        false
      ).scale.set(0.083, 0.083, 0.162);
      place(
        root,
        new T.Sprite(paints.get('glow')),
        0,
        0,
        0.629
      ).scale.setScalar(1.53);
    }
  }
  for (const coin of t.loot?.coins || []) {
    const p = world(t, coin.pose);
    disk(g, p.x, p.y, 0.04, 0.16, 0.072, paints.get('ducat'), 32);
  }
  const cells = new Map();
  for (const zone of t.scene.terrainZones || [])
    for (const [x, y] of zone.cells)
      cells.set(x + ':' + y, { x, y, kind: zone.material });
  for (const tile of cells.values()) {
    const p = world(t, tile);
    if (tile.kind === 'rock') {
      const geo = geom('rock', () => new T.DodecahedronGeometry(0.5));
      const rock = mesh(g, geo, 0x545e64, p.x, p.y, 0.14);
      rock.scale.set(0.98, 0.95, 0.79);
      rock.rotation.z = tile.x + 2 * tile.y;
    } else if (tile.kind === 'wood')
      box(g, p.x, p.y, 0.013, 0.989, 0.984, 0.025, wood(), 0.014, 0.006);
  }
  const zones = [
    ...(t.utiles?.areas || []),
    ...t.scene.props
      .filter((p) => p.kind === 'hazard')
      .map((p) => ({ kind: 'hazard', cells: [[p.x, p.y]] })),
  ];
  for (const tile of cells.values())
    if (['soil', 'water'].includes(tile.kind))
      zones.push({ kind: tile.kind, cells: [[tile.x, tile.y]] });
  for (const area of zones) {
    const tint =
      {
        hazard: '#b6281a',
        smoke: '#858384',
        mist: '#9798a9',
        tar: '#190e0c',
        water: '#196781',
        wall: '#787974',
        stairs: '#b49a74',
        caltrops: '#847956',
        soil: '#785033',
      }[area.kind] || '#cb9950';
    const ink = shared('zone' + area.kind, () => {
      const m = enamel(
        texture(196, 196, (c, w, h) => {
          c.fillStyle = tint + (area.kind === 'hazard' ? '59' : 'b5');
          c.fillRect(0, 0, w, h);
          if (area.kind === 'hazard')
            for (let x = -w; x < w; x += 32)
              line(
                c,
                [
                  [x, 0],
                  [x + w, h],
                ],
                '#ff775aa3',
                5
              );
          if (area.kind === 'water')
            for (let j = 0; j < 13; j++) {
              c.beginPath();
              c.moveTo(0, j * 15);
              c.bezierCurveTo(84, j * 15 - 21, 101, j * 15 + 22, w, j * 15);
              c.strokeStyle = '#acdceb6b';
              c.lineWidth = 2;
              c.stroke();
            }
          c.strokeStyle = tint;
          c.lineWidth = 6;
          c.strokeRect(0, 0, w, h);
        })
      );
      m.transparent = true;
      m.depthWrite = false;
      return m;
    });
    for (const [x, y] of area.cells) {
      const p = world(t, { x, y });
      plane(g, p.x, p.y, 0.031, 0.985, 0.985, ink);
    }
  }
}
