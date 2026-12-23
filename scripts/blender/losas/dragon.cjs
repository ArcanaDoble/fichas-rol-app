// Genera los dos pases del relieve para la misma textura de piedra que la rosa.
// El primer pase contiene oclusión, altura de la talla y latón. El segundo,
// normal tangente y superficie pulida. El shader orienta la luz al girar.
const { execFileSync: run } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
const source =
  process.argv[2] ||
  path.join(root, 'docs/design/references/velada-dragon/viento.png');
const dest =
  process.argv[3] ||
  path.join(root, 'services/patio-de-ceniza/relieve/dragon.webp');
const W = 864,
  C = W / 3,
  H = W + C;
const buf = Buffer.alloc(W * H * 2 * 3);
const size = { maxBuffer: 48 * 1024 * 1024 };
const clamp = (x) => Math.max(0, Math.min(1, x));
function smooth(a, b, v) {
  const u = clamp((v - a) / (b - a));
  return u * u * (3 - 2 * u);
}
const read = (width, height, src, bytes) =>
  run(
    'ffmpeg',
    [
      '-v',
      'error',
      '-threads',
      '2',
      '-i',
      src,
      '-vf',
      'scale=' + width + ':' + height + ':flags=lanczos',
      '-pix_fmt',
      'rgb24',
      '-f',
      'rawvideo',
      '-',
    ],
    { ...size, input: bytes }
  );
const body = read(W, W, source);
const corners = read(
  W,
  C,
  '-',
  run(
    'rsvg-convert',
    ['-w', String(W * 3), path.join(__dirname, 'dragon-esquinas.svg')],
    size
  )
);
const count = W * H;
const plane = () => new Float32Array(count);
let amount = plane(),
  gold = plane(),
  shade = plane(),
  h = plane();
// Filtro de caja separable, con prolongación de los bordes.
function soften(src, r, p = 1) {
  const u = plane(),
    out = plane(),
    d = 2 * r + 1;
  for (let n = 0; n < p; n++) {
    for (let y = 0; y < H; y++) {
      const k = y * W;
      let s = src[k] * (r + 1);
      for (let x = 1; x <= r; x++) s += src[k + x];
      for (let x = 0; x < W; x++) {
        u[k + x] = s / d;
        s += src[k + Math.min(W - 1, x + r + 1)] - src[k + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < W; x++) {
      let s = u[x] * (r + 1);
      for (let y = 1; y <= r; y++) s += u[x + y * W];
      for (let y = 0; y < H; y++) {
        out[x + y * W] = s / d;
        s +=
          u[x + Math.min(H - 1, y + r + 1) * W] - u[x + Math.max(0, y - r) * W];
      }
    }
    src = out;
  }
  return out;
}
for (let i = 0; i < W * W; i++) {
  const x = (i % W) / W,
    y = Math.floor(i / W) / W,
    k = i * 3;
  const r = body[k],
    g = body[k + 1],
    b = body[k + 2];
  const edge = smooth(0.001, 0.014, Math.min(x, 1 - x, y, 1 - y));
  // Partimos de un estudio de piedra iluminada a ras, conservando el modelado.
  // El tono del fondo no se transfiere a la pizarra de la partida.
  const floor = 32 + 23 * Math.exp(-4.3 * (x + y)) + 6 * (1 - y);
  const relief = 0.35 * r + 0.54 * g + 0.11 * b - floor;
  const alloy = edge * smooth(0, 20, r - g + 1) * smooth(9, 24, g - b);
  const raised = edge * smooth(8, 28, relief);
  const recess = edge * smooth(8, 23, -relief);
  amount[i] = Math.max(raised, alloy, recess * 0.84);
  shade[i] =
    (0.325 * smooth(16, 123, relief) - 0.317 * recess - 0.032 * raised) * edge;
  h[i] =
    (0.48 * raised +
      0.4 * smooth(20, 124, relief) +
      0.16 * alloy -
      0.11 * recess) *
    edge;
  gold[i] = alloy;
}
for (let k = 0; k < C * W; k++) {
  const i = W * W + k;
  gold[i] = corners[k * 3] / 255;
  amount[i] = clamp((corners[k * 3] + corners[k * 3 + 1]) / 210);
  h[i] = amount[i] * 0.54 + gold[i] * 0.46;
}
const large = soften(h, 6, 3),
  fine = soften(h, 1, 2),
  chisel = soften(h, 2, 2);
const rim = soften(amount, 2, 2),
  diffuse = soften(amount, 5, 3);
const contour = soften(shade, 2, 2),
  base = soften(shade, 19, 3);
const foil = soften(gold, 1);
for (let i = 0; i < count; i++) {
  const corner = i >= W * W;
  const v = amount[i];
  const groove = Math.max(0, rim[i] - v);
  const raised = Math.max(0, v - diffuse[i]);
  if (corner) {
    shade[i] =
      0.096 * v +
      0.17 * raised -
      0.65 * groove -
      0.16 * diffuse[i] +
      0.16 * (chisel[i] - large[i]);
    h[i] = 0.24 * fine[i] + 0.37 * chisel[i] + 0.32 * large[i] + 0.07 * h[i];
    amount[i] = clamp(v + 0.9 * groove);
  } else {
    shade[i] =
      0.72 * shade[i] +
      0.35 * contour[i] -
      0.11 * base[i] -
      0.29 * groove +
      0.115 * (chisel[i] - large[i]);
    h[i] = 0.17 * fine[i] + 0.43 * chisel[i] + 0.4 * large[i];
    amount[i] = clamp(v + 0.45 * groove);
  }
  gold[i] = clamp(0.77 * gold[i] + 0.4 * foil[i]);
}
const q = (v, steps = 255) =>
  Math.round((Math.round(clamp(v) * steps) * 255) / steps);
for (let i = 0; i < count; i++) {
  const x = i % W,
    y = Math.floor(i / W);
  const k = (y * W * 2 + x) * 3,
    z = k + W * 3;
  const gain = y >= W ? 4.12 : 4.85;
  const dx = (x > 0 && x < W - 1 ? h[i - 1] - h[i + 1] : 0) * gain;
  const dy = (y > 0 && y < H - 1 ? h[i - W] - h[i + W] : 0) * gain;
  const length = Math.hypot(dx, dy, 1);
  buf[k] = q(0.5 + shade[i], 100);
  buf[k + 1] = q(h[i], 50);
  buf[k + 2] = q(gold[i], 48);
  buf[z] = q(0.5 + (0.5 * dx) / length, 72);
  buf[z + 1] = q(0.5 + (0.5 * dy) / length, 72);
  buf[z + 2] = q(amount[i], 24);
}
const ppm = Buffer.concat([
  Buffer.from('P6\n' + W * 2 + ' ' + H + '\n255\n'),
  buf,
]);
run('cwebp', ['-quiet', '-lossless', '-m', '6', '-o', dest, '--', '-'], {
  ...size,
  input: ppm,
});
console.log(path.basename(dest), fs.statSync(dest).size, 'bytes');
