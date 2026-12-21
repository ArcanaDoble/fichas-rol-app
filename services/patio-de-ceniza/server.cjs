const { spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const { gzip, gzipSync } = require('node:zlib');
const { readFile, readFileSync, readdirSync } = require('node:fs');
const { directedRelief } = require('./relieve/pagina.cjs');
const { minerales, laminas, estudio } = require('./relieve/texturas.json');
const tallas = new Set(estudio.map(name => 'estudio/' + name));
const http = require('node:http');
const path = require('node:path');
const readline = require('node:readline');
const {
  isLegacyCanvasEntry,
} = require('../../src/features/canvas/table3d/legacyRoute');

const directory = path.join(__dirname, 'original');
const directedPage = path.join(directory, 'Mesa dirigida.html');
const originalPort = 4182;
const pages = new Map(
  readdirSync(directory)
    .filter((filename) => filename.endsWith('.html'))
    .map((filename) => ['/' + filename, path.join(directory, filename)])
);
const soloPage = pages.get('/Mesa.html');
const velada = path.join(__dirname, 'velada');
// Los únicos materiales con caché son los del taller incluidos en la
// copia autónoma. Los mapas, las fichas y los enlaces nunca entran aquí.
const materials = new Map([
  ...minerales.map((name) => [
    'texturas/' + name + '.webp',
    path.join(__dirname, 'relieve', name + '.webp'),
  ]),
  ...laminas.map((name) => [
    'laminas/' + name,
    path.join(directory, 'arte', name),
  ]),
]);
let compressedPage, compressed;
const modules = path.resolve(__dirname, '../../node_modules');
const resources = new Map([
  ['', path.join(velada, 'index.html')],
  ...['mesa.js', 'taller.js', 'dados.js', 'sala.js', 'interfaz.css'].map(
    (name) => [name, path.join(velada, name)]
  ),
  ...['three.module.min.js', 'three.core.min.js'].map((name) => [
    name,
    path.join(modules, 'three/build', name),
  ]),
  ['cannon-es.js', path.join(modules, 'cannon-es/dist/cannon-es.js')],
  ...[
    'nogal-de-mesa.webp',
    'pano-del-estuche.webp',
    'contactos-dados.wav',
    'pirata-one.ttf',
    'barbaro/hacha.webp',
    'barbaro/escudo.webp',
    'barbaro/mandoble.webp',
    'barbaro/pocion-de-curacion.webp',
  ].map((name) => [name, path.join(directory, 'arte', name)]),
]);

// Las dos mesas usan el mismo troquel, incluida la numeración del d4 por vértice.
function serveVelada(name, req, res, next) {
  res.set('Cache-Control', 'no-store').set('Referrer-Policy', 'no-referrer');
  if (tallas.has(name) && req.query?.v)
    res.set('Cache-Control', 'private, max-age=86400');
  if (tallas.has(name) && name.endsWith('.webp'))
    return res.sendFile(path.join(__dirname, 'relieve', name));
  if (name === 'cofre-b1.bin' || name === 'cofre-tallado.bin' ||
      (tallas.has(name) && name.endsWith('.bin'))) {
    // La revisión va en la URL de la talla habitual. El comparador pide
    // siempre la última exportación y las salas se mantienen sin caché.
    if (name === 'cofre-tallado.bin' && req.query?.v)
      res.set('Cache-Control', 'private, max-age=86400');
    const file = path.join(__dirname, 'relieve', name);
    res.vary('Accept-Encoding');
    if (req.acceptsEncodings('gzip', 'identity') !== 'gzip')
      return res.sendFile(file);
    return readFile(file, (error, data) => {
      if (error)
        return error.code === 'ENOENT' ? res.sendStatus(404) : next(error);
      gzip(data, { level: 4 }, (err, packed) => {
        if (err) return next(err);
        res.set('Content-Encoding', 'gzip').send(packed);
      });
    });
  }
  if (name === 'compartir' || name === 'compartir.js' || name === 'compartir.css') {
    // Esta página reúne dos puntos de vista para quien dirige la práctica.
    // El invitado real sigue entrando exclusivamente por Jugador.html.
    if (!onHostingComputer(req)) return res.sendStatus(403);
    res.set('Content-Security-Policy', "frame-ancestors 'none'; frame-src 'self'");
    return res.sendFile(
      path.join(__dirname, 'relieve', name === 'compartir' ? 'compartir.html' : name)
    );
  }
  if (name === '' || name === 'Jugador.html') {
    const page = directedRelief(directedPage, { external: true });
    res.type('html').vary('Accept-Encoding');
    if (req.acceptsEncodings('gzip', 'identity') !== 'gzip')
      return res.send(page);
    if (compressedPage !== page) {
      compressed = gzipSync(page, { level: 4 });
      compressedPage = page;
    }
    return res.set('Content-Encoding', 'gzip').send(compressed);
  }
  if (materials.has(name)) {
    return res
      .set('Cache-Control', 'private, max-age=86400')
      .sendFile(materials.get(name));
  }
  if (name === 'ensayo') name = '';
  if (name.startsWith('ensayo/')) name = name.slice('ensayo/'.length);
  if (name === 'troqueles.js') {
    const source = ['formas.js', 'poliedros.js'].map((file) =>
      readFileSync(path.join(directory, 'fuente', file), 'utf8')
    );
    return res
      .type('js')
      .send(
        [
          "import * as C from './cannon-es.js';",
          'const unit = v => v.unit();',
          ...source,
          'export { dieShapes, reading };',
        ].join('\n')
      );
  }
  const file = resources.get(name);
  return file ? res.sendFile(file) : next();
}

function findOriginalServer() {
  const snapshot = readFileSync(directedPage);
  const digest = createHash('sha256').update(snapshot).digest('hex');
  return new Promise((resolve) => {
    const request = http.get(
      { host: '127.0.0.1', port: originalPort, path: '/Master.html' },
      (response) => {
        if (
          response.statusCode !== 200 ||
          Number(response.headers['content-length']) !== snapshot.length
        ) {
          response.destroy();
          resolve(0);
          return;
        }
        const hash = createHash('sha256');
        response.on('data', (bytes) => hash.update(bytes));
        response.on('end', () =>
          resolve(hash.digest('hex') === digest ? originalPort : 0)
        );
        response.on('error', () => resolve(0));
      }
    );
    request.setTimeout(1500, () => request.destroy());
    request.once('error', (error) =>
      resolve(error.code === 'ECONNREFUSED' ? null : 0)
    );
  });
}

function startOriginalServer(port, onExit) {
  return new Promise((resolve, reject) => {
    const python =
      process.env.NOMA_PATIO_PYTHON ||
      (process.platform === 'win32' ? 'python' : 'python3');
    const child = spawn(
      python,
      [
        '-B',
        path.join(__dirname, 'start.py'),
        '--puerto',
        String(port),
        '--bind',
        port ? '0.0.0.0' : '127.0.0.1',
      ],
      { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }
    );
    let errors = '';
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk) => {
      errors = (errors + chunk).slice(-1500);
    });
    const stop = () => child.kill();
    const timer = setTimeout(() => {
      stop();
      reject(
        new Error('El servidor original del Patio no respondió a tiempo.')
      );
    }, 10000);
    const output = readline.createInterface({ input: child.stdout });
    output.on('line', (line) => {
      const ready = line.match(/http:\/\/127\.0\.0\.1:(\d+)\/Master\.html$/);
      if (!ready) return;
      clearTimeout(timer);
      resolve(Number(ready[1]));
    });
    function finish() {
      clearTimeout(timer);
      process.removeListener('exit', stop);
      onExit();
    }
    child.once('error', (error) => {
      finish();
      reject(error);
    });
    child.once('exit', (code) => {
      finish();
      reject(
        new Error(errors.trim() || `El Patio se cerró con código ${code}.`)
      );
    });
    process.once('exit', stop);
  });
}

function createBackend() {
  let pending;
  function start() {
    if (!pending) {
      pending = (async () => {
        const found = process.env.NOMA_PATIO_ARCHIVE
          ? 0
          : await findOriginalServer();
        return found === originalPort
          ? found
          : startOriginalServer(found ?? originalPort, () => {
              pending = null;
            });
      })().catch((error) => {
        pending = null;
        console.error('Patio de Ceniza:', error.message);
        throw error;
      });
    }
    return pending;
  }
  return start;
}

function onHostingComputer(req) {
  const remote = req.socket.remoteAddress?.replace(/^::ffff:/i, '');
  const local = req.socket.localAddress?.replace(/^::ffff:/i, '');
  return (
    remote &&
    (remote === local || remote === '::1' || remote.startsWith('127.'))
  );
}

function forward(req, res, port, destination) {
  if (res.destroyed) return;
  const headers = {};
  for (const key of [
    'accept-encoding',
    'authorization',
    'content-length',
    'content-type',
    'host',
    'origin',
  ]) {
    if (req.headers[key] !== undefined) headers[key] = req.headers[key];
  }
  const upstream = http.request(
    { host: '127.0.0.1', port, method: req.method, path: destination, headers },
    (response) => {
      res.writeHead(response.statusCode, response.headers);
      response.pipe(res);
    }
  );
  upstream.on('error', () => {
    if (res.destroyed) return;
    if (res.headersSent) res.destroy();
    else
      res
        .status(503)
        .send('El servidor original del Patio no está disponible.');
  });
  res.on('close', () => {
    if (!res.writableEnded) upstream.destroy();
  });
  req.pipe(upstream);
}

function createPatioMiddleware() {
  const backend = createBackend();
  return (req, res, next) => {
    const url = new URL(req.url, 'http://localhost');
    let route;
    try {
      route = decodeURI(url.pathname).replace(/\/$/, '');
    } catch {
      return next();
    }
    if (route === '/canvas-3d' && isLegacyCanvasEntry(url.searchParams))
      return next();
    if (['GET', 'HEAD'].includes(req.method)) {
      if (route === '/velada' && !url.pathname.endsWith('/'))
        return res.redirect('/velada/' + url.search);
      if (route === '/velada' || route.startsWith('/velada/'))
        return serveVelada(route.slice('/velada/'.length), req, res, next);
    }
    const aliases = route.startsWith('/canvas-3d/')
      ? route.slice('/canvas-3d'.length)
      : route;
    const master = route === '/canvas-3d' && url.searchParams.has('direccion');
    const isNativeRoute =
      master ||
      ['/Master.html', '/Jugador.html', '/Guia.html'].includes(route) ||
      /^\/(api\/salas|arte|retratos|utiles\/forja)(\/|$)/.test(route);

    if (!isNativeRoute) {
      if (!['GET', 'HEAD'].includes(req.method)) return next();
      const file = [
        '/canvas-3d',
        '/canvas-3d/patio-original.html',
        '/canvas3d/patio-original.html',
      ].includes(route)
        ? soloPage
        : pages.get(aliases);
      if (!file) return next();
      const send = () => {
        if (!res.destroyed)
          res.sendFile(file, {
            cacheControl: false,
            headers: { 'Cache-Control': 'no-store' },
          });
      };
      // Mesa.html includes the original «Dirigir» link to port 4182.
      if (file === soloPage) return void backend().then(send, send);
      send();
      return;
    }

    if (
      req.method === 'POST' &&
      route === '/api/salas' &&
      !onHostingComputer(req)
    )
      return res.status(403).json({
        error:
          'Para crear una sala, abre la mesa de máster en el PC que la aloja. Para unirte, abre tu invitación.',
      });

    const destination = (master ? '/Master.html' : url.pathname) + url.search;
    void backend().then(
      (port) => forward(req, res, port, destination),
      () => {
        if (!res.destroyed)
          res
            .status(503)
            .send(
              'No se pudo abrir el Patio de Ceniza. Comprueba Python y Pillow en el servidor local de NOMA.'
            );
      }
    );
  };
}

module.exports = { createPatioMiddleware };
