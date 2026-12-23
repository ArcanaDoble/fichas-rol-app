const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.PATIO_MESA_URL||'http://127.0.0.1:4179/Master.html';

test('La montura de Ceder turno queda fija mientras el pasador recorre la guía',async()=>{
  const browser=await chromium.launch();
  try{
    for(const viewport of [{width:1240,height:900},{width:390,height:844},{width:844,height:390}]){
      const page=await browser.newPage({viewport,deviceScaleFactor:2,reducedMotion:'reduce'});
      await page.goto(url);
      await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(render_game_to_text()).direccion.actores?.length);
      await page.evaluate(()=>document.fonts.ready.then(()=>true));
      const button=page.locator('#end-turn'),b=await button.boundingBox();
      const frame=await page.locator('#player-mat').boundingBox(),spent=await page.locator('#spent-rail').boundingBox();
      assert.ok(b.x>=frame.x&&b.x+b.width<=spent.x,'El pasador ocupa el canto izquierdo de Gastados');
      assert.ok(Math.abs(b.y-spent.y)<1&&b.y+b.height<=spent.y+spent.height,'El pasador debe apoyar en el mismo faldón');
      const engraving={x:b.x+b.width*.04,y:b.y+b.height*.57,width:b.width*.92,height:b.height*.42};
      const channel={x:b.x+b.width*.09,y:b.y+b.height*.06,width:b.width*.82,height:b.height*.47};
      const who=()=>page.evaluate(()=>JSON.parse(render_game_to_text()).direccion.activa);
      const actor=await who();
      const inscription=await page.screenshot({clip:engraving}),start=await page.screenshot({clip:channel});
      const y=b.y+b.height*.32;
      await page.mouse.move(b.x+b.width*.28,y);await page.mouse.down();
      await page.mouse.move(b.x+b.width*.49,y,{steps:5});
      assert.deepEqual(await button.boundingBox(),b);
      assert.ok(inscription.equals(await page.screenshot({clip:engraving})),'El grabado se ha desplazado durante el arrastre');
      const moving=await page.screenshot({clip:channel});
      assert.ok(!start.equals(moving),'El pasador debe acompañar el dedo');
      assert.equal(await who(),actor);
      await page.mouse.move(b.x+b.width*.75,y,{steps:8});await page.mouse.up();
      await page.waitForFunction(a=>JSON.parse(render_game_to_text()).direccion.activa!==a,actor);
      assert.ok(inscription.equals(await page.screenshot({clip:engraving})),'La inscripción ha cambiado de sitio al llegar al tope');
      const end=await page.screenshot({clip:channel});
      assert.ok(!end.equals(start)&&!end.equals(moving),'El pasador debe quedar en el otro extremo de la guía');
      await page.close();
    }
  }finally{await browser.close();}
});
