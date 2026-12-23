// Mesa de pruebas con el mismo middleware de NOMA y archivo independiente.
const path = require('node:path');
const os = require('node:os');
const express = require('express');
const { createPatioMiddleware } = require('./server.cjs');
const port = Number(process.env.VELADA_PORT || 43218);
const bind = process.argv.includes('--lan') ? '0.0.0.0' : '127.0.0.1';
process.env.NOMA_PATIO_ARCHIVE =
  process.env.VELADA_ARCHIVE ||
  path.join(
    process.env.LOCALAPPDATA || os.homedir(),
    'NOMA',
    'Velada',
    'ensayos.sqlite3'
  );

const app = express();
app.disable('x-powered-by');
app.use(createPatioMiddleware());
app.get('/', (req, res) => res.redirect('/velada/'));
app.listen(port, bind, () => {
  console.log('Velada · http://127.0.0.1:' + port + '/velada/');
  if (bind === '0.0.0.0')
    console.log(
      'Para invitar en la red local, abre la mesa con la IP del equipo.'
    );
});
