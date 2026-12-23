// Desde cualquier directorio, con Node. No requiere instalar paquetes ni servidor.
const fs = require('node:fs');
const path = require('node:path');
const repo = path.resolve(__dirname, '../../../..');
const base = 'services/patio-de-ceniza/';
const arte = base + 'original/arte/';
const archivos = {
  nogal: arte + 'nogal-de-mesa',
  pano: arte + 'pano-del-estuche',
  vida: arte + 'barbaro/sello-de-vida',
  bran: arte + 'barbaro/bran',
  hacha: arte + 'barbaro/hacha-tabla',
  mandoble: arte + 'barbaro/mandoble-tabla',
  vigia: 'public/canvas3d/box/enemigo-duende',
  arco: 'public/canvas3d/box/arco-corto',
  pizarra: base + 'relieve/pizarra',
  roca: base + 'relieve/caliza',
  rosa: base + 'relieve/rosa',
  hueso: arte + 'dado-hueso',
  jade: arte + 'dado-jade',
  acero: arte + 'dado-acero',
  rojo: arte + 'dado-critico',
  ambar: arte + 'dado-ambar',
};
const datos = (ruta, mime) =>
  'data:' +
  mime +
  ';base64,' +
  fs.readFileSync(path.join(repo, ruta)).toString('base64');
const leer = (ruta) =>
  fs.readFileSync(path.join(__dirname, 'mesa', ruta), 'utf8');
const imagenes = Object.fromEntries(
  Object.entries(archivos).map(([k, p]) => [
    k,
    datos(p + '.webp', 'image/webp'),
  ])
);
const fuente = datos(arte + 'cinzel.woff2', 'font/woff2');
const licencia = fs.readFileSync(
  path.join(repo, arte + 'cinzel-OFL.txt'),
  'utf8'
);
const css =
  '/* ' + licencia + ' */\n' + leer('mesa.css').replace('CINZEL_WOFF2', fuente);
const js = [
  'const recursos=' + JSON.stringify(imagenes) + ';',
  ...['motor', 'arte', 'mesa'].map((f) => leer(f + '.js')),
].join('\n');
const html = leer('plantilla.html')
  .replace('<!--ESTILOS-->', () => '<style>' + css + '</style>')
  .replace('<!--JUEGO-->', () => '<script>\n' + js + '\n</script>');
const destino = path.join(repo, 'output', 'Velada-Bran.html');
fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.writeFileSync(destino, html);
console.log(destino);
