// Planchas de muestra para el archivo editable de Blender. El juego pinta
// su propia versión con los datos públicos de cada actor. Sin servidor.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '../../..');
const patio = path.join(root, 'services/patio-de-ceniza');
const target = path.join(root, 'docs/design/references/velada-estudio');

async function bake() {
  const b = await chromium.launch({ args: ['--disable-gpu'] });
  try {
    fs.mkdirSync(target, {recursive:true});
    const page = await b.newPage();
    await page.goto('data:text/html,<html lang=es></html>?peanas=bestiario');
    await page.addScriptTag({path:path.join(patio,'relieve/peanas.js')});
    const family = fs.readFileSync(path.join(patio,'original/arte/barbaro/cinzel-clase.woff2'));
    const images = await page.evaluate(async data => {
      const type = new FontFace('Cinzel de clase', 'url(data:font/woff2;base64,' + data + ')', { weight:'700' });
      document.fonts.add(await type.load());
      // El pintor de la placa sólo necesita la receta. No requiere mallas
      // ni contexto WebGL para preparar el óleo y la franja de cada tamaño.
      window.esculturasVelada = { consultar: () => ({modelos:[],tintas:[]}) };
      window.visualDirty = false;
      const sample = {name:'Ogro', hp:7, maxHp:10};
      return [2,3,4].map(index => {
        cunosDeMesa.compare(true,index);
        const { plate } = cunosDeMesa.model(() => null, 'foe', false, 0, 1, true, null, sample);
        const field = plate.texture((key,make) => make());
        return [cunosDeMesa.acabado,field.toDataURL('image/png').split(',')[1]];
      });
    }, family.toString('base64'));
    for (const [style, bytes] of images) {
      const file = path.join(target, 'Esmalte-' + style + '.png');
      fs.writeFileSync(file, Buffer.from(bytes,'base64'));
      console.log(path.basename(file));
    }
  } finally {
    await b.close();
  }
}

bake().catch(error => { console.error(error); process.exitCode = 1; });
