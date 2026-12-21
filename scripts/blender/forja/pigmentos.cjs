// Las láminas originales quedan en el registro de diseño junto a la maqueta de Blender.
const path = require('node:path');
const convertir = require('../estudio/pigmentos.cjs');
convertir(
  ['gaveta', 'astrolabio', 'bandolera', 'forro'],
  path.resolve(__dirname, '../../../docs/design/references/velada-estudio/forja'),
  path.join(__dirname, 'pigmentos')
).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
