// Conversión local PNG → WebP. No hay peticiones de red ni retoque de los originales.
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const originales = path.resolve(__dirname, '../../../docs/design/references/velada-estudio');
const atlas = path.resolve(__dirname, '../../../services/patio-de-ceniza/relieve/estudio');
async function convert(names, source = originales, dest = atlas) {
  await fs.mkdir(dest, {recursive:true});
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const name of names) {
      if (!/^[a-z-]+$/.test(name)) throw new Error('Nombre no válido');
      const data = await fs.readFile(path.join(source, name+'.png'));
      const { pixels, width, height } = await page.evaluate(async (png) => {
        const image=new Image();
        image.src='data:image/png;base64,'+png;
        await image.decode();
        const c=document.createElement('canvas');
        c.width=image.naturalWidth;
        c.height=image.naturalHeight;
        c.getContext('2d').drawImage(image,0,0);
        const result=c.toDataURL('image/webp',.925);
        if(!result.startsWith('data:image/webp;')) throw Error('Se requiere WebP');
        return {pixels:result.split(',')[1],width:c.width,height:c.height};
      },data.toString('base64'));
      const bytes=Buffer.from(pixels,'base64');
      await fs.writeFile(path.join(dest,name+'.webp'),bytes);
      console.log(name,width,height,bytes.length);
    }
  } finally { await browser.close(); }
}
module.exports = convert;
if (require.main === module) convert(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
