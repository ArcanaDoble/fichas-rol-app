// Mesa óptica independiente. La maqueta sólo lee arte. Ni API ni claves de partida.
const { createServer } = require('node:http');
const { createGzip } = require('node:zlib');
const { pipeline } = require('node:stream');
const { statSync, readFileSync, createReadStream } = require('node:fs');
const { join, dirname, resolve, extname } = require('node:path');

const puerto = Number(process.env.PUERTO_FORJA || 43243);
const raiz = resolve(__dirname, '../../..');
const velada = join(raiz, 'services/patio-de-ceniza');
const arte = join(velada, 'original/arte');
const tallas = join(velada, 'relieve');
const rutas = new Map();
function incluir(url, base, nombres) {
  for (const f of nombres) rutas.set('/' + url + f, join(base, f));
}
const utiles = JSON.parse(readFileSync(join(arte, 'utiles/forja.json'), 'utf8'))
  .filter((v) => ['objects', 'accessories', 'armor', 'weapons'].includes(v.category))
  .map(({ key, name, category, rarity, art }) => ({ key, name, category, rarity, art }));
const catalogo = JSON.stringify(utiles);
const cuadros = [...new Set(utiles.map((v) => v.art).filter((f) => /^[a-f0-9]+\.webp$/.test(f)))];
incluir('laminas/', join(arte, 'utiles'), cuadros);
incluir('motor/', dirname(require.resolve('three')), ['three.module.min.js', 'three.core.min.js']);
incluir('arte/', arte, ['cinzel.woff2', 'nogal-de-mesa.webp', 'pano-del-estuche.webp']);
incluir('arte/', tallas, [
  'cofre-tallado.bin',
  'serpentina.webp',
  'pizarra.webp',
  'rosa.webp',
  'moldura.webp',
  'guarnicion.json',
  'loseta.json',
  'rio.webp',
]);
incluir('arte/', join(tallas, 'estudio'), [
  'pocion.bin',
  'pergamino.bin',
  'vendaje.bin',
  'cinto.webp',
  'peltre.webp',
  'elixir.webp',
  'fresno.bin',
  'corteza.webp',
  'ramas.webp',
]);
incluir('arte/', join(__dirname, 'pigmentos'), [
  'forjas.bin',
  'engastes.bin',
  'engastes.json',
  'forjas.json',
  'gaveta.webp',
  'astrolabio.webp',
  'bandolera.webp',
  'forro.webp',
]);
incluir('arte/ligero/', join(__dirname, 'pigmentos', 'ligero'), [
  'forjas.bin',
  'engastes.bin',
  'pocion.bin',
  'vendaje.bin',
  'pergamino.bin',
]);
incluir('', __dirname, [
  'index.html',
  'estudio.css',
  'estudio.mjs',
  'taller.mjs',
  'materiales.mjs',
  'mesa.mjs',
  'catalogo.mjs',
  'entorno.mjs',
]);
rutas.set('/', rutas.get('/index.html'));
const mime = {
  '.bin': 'application/octet-stream',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};
function servir(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; connect-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
  );
  res.setHeader('Cache-Control', 'no-store');
  const path = req.url.split('?')[0];
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
  if (path === '/muestrario.json')
    return res.writeHead(200, { 'Content-Type': mime['.json'] }).end(catalogo);
  if (path === '/favicon.ico') return res.writeHead(204).end();
  const file = rutas.get(path);
  const st = file && statSync(file, { throwIfNoEntry: false });
  if (!st?.isFile()) return res.writeHead(404).end();
  const ext = extname(file);
  const comprimir =
    st.size > 2048 &&
    !['.webp', '.woff2'].includes(ext) &&
    /(?:^|,)\s*gzip\s*(?:$|,)/i.test(req.headers['accept-encoding'] || '');
  const tag = '"' + st.size + '-' + Math.round(st.mtimeMs) + (comprimir ? '-gz' : '') + '"';
  res.setHeader('Vary', 'Accept-Encoding');
  if (!['.html', '.mjs', '.css', '.json'].includes(ext)) {
    res.setHeader('Cache-Control', 'private, no-cache');
    res.setHeader('ETag', tag);
    if (req.headers['if-none-match'] === tag) return res.writeHead(304).end();
  }
  res.setHeader('Content-Type', mime[ext]);
  if (comprimir) res.setHeader('Content-Encoding', 'gzip');
  else res.setHeader('Content-Length', st.size);
  if (req.method === 'HEAD') return res.end();
  pipeline(createReadStream(file), ...(comprimir ? [createGzip({ level: 3 })] : []), res, (err) => {
    if (err && !res.destroyed) res.destroy(err);
  });
}

// La maqueta de un puesto conserva su lista de ficheros y no tiene API.
// El ensayo de reparto comparte sólo este servidor de arte.
module.exports = { servir, rutas };
if (require.main === module)
  createServer(servir).listen(puerto, '127.0.0.1', () =>
    console.log('Forja · http://127.0.0.1:' + puerto + '/')
  );
