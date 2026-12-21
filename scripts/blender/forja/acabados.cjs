// Fuente estática del mismo taller que Jugador.html. La vista previa se monta
// sin abrir un puesto, crear un segundo jugador ni leer los datos de la sala.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const relieve = join(__dirname, '../../../services/patio-de-ceniza/relieve');
const leer = (nombre) => readFileSync(join(relieve, nombre), 'utf8').replace(/\r/g, '');

function parte(texto, desde, hasta) {
  const principio = texto.indexOf(desde);
  const fin = hasta ? texto.indexOf(hasta, principio + desde.length) : texto.length;
  if (principio < 0 || fin < 0) throw new Error('Revisar el montaje previo del taller.');
  return texto.slice(principio, fin);
}

// Misma convención de montaje que relieve/pagina.cjs. Sólo entran las
// constantes GLSL de la mesa normal. Cada cambio de pigmento se recoge aquí.
function fuentesBran() {
  const taller = leer('materiales.js');
  const medidas = leer('pagina.cjs').match(/const maxSide = (\d+);/);
  if (!medidas) throw new Error('Revisar la medida del relieve.');
  return [
    'const ladoMaximo=' + medidas[1] + ';',
    'const canteria=true, enEstudioVelada=false;',
    parte(leer('arqueta.js'), 'const modeloDeTallas =', 'const mallaDeCofre ='),
    parte(leer('pigmentos.js'), 'const originalDeLupa ='),
    parte(leer('terrenos.js'), 'const shader =', 'function sculpt('),
    'const relieveDeZonas={shader};',
    parte(taller, 'function perfilDeMesa()', 'function contextoDeRelieve'),
    'export function preparar(gl,program) {',
    '  const roomView=true, portable=perfilDeMesa()!=="detalle";',
    parte(taller, 'const renderer =', 'const program = gl.createProgram()'),
    // Pedir COMPILE_STATUS aquí bloquearía el hilo que dibuja el cofre.
    parte(taller, 'function shader(kind, source)', 'if (!gl.getShaderParameter'),
    parte(taller, 'gl.attachShader(program, s);', 'if (!gl.getProgramParameter'),
    '}',
  ].join('\n');
}

module.exports = { fuentesBran };
