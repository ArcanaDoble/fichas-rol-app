// Ensayo local y voluntario. Su archivo nunca es el de una campaña o el de la otra maqueta.
const path = require('node:path');
const express = require('express');
const { servir, rutas } = require('./servidor.cjs');
const { fuentesBran } = require('./acabados.cjs');
const puerto = Number(process.env.PUERTO_REPARTO || 43244);
process.env.VELADA_ESTUDIO_BOTIN = '1';
process.env.NOMA_PATIO_ARCHIVE = path.resolve(
  __dirname,
  '../../../output/velada-estudio/forja/sala/ensayos.sqlite3'
);
const { createPatioMiddleware } = require('../../../services/patio-de-ceniza/server.cjs');
const app = express();
app.disable('x-powered-by');
rutas.set('/reparto', rutas.get('/index.html'));
rutas.set('/sala.mjs', path.join(__dirname, 'sala.mjs'));
app.get('/acabados.mjs', (req, res) => {
  res.type('application/javascript').set('Cache-Control', 'no-store');
  try {
    res.send(fuentesBran());
  } catch {
    // Es sólo una preparación opcional. La mesa puede compilar por su cuenta.
    res.send('export const preparar = null;');
  }
});
app.use((req, res, next) => {
  if (req.path === '/') return res.redirect('/reparto?guia=1');
  if (req.path === '/favicon.ico') return res.status(204).end();
  if (rutas.has(req.path) || req.path === '/muestrario.json') return servir(req, res);
  next();
});
app.use(createPatioMiddleware());
app.listen(puerto, '127.0.0.1', () => {
  console.log('Gaveta y Bran · http://127.0.0.1:' + puerto + '/reparto?guia=1');
});
