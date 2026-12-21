// Con el estudio de Velada abierto. No cambia caras, posiciones ni Vida por API.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const host = process.env.VELADA_URL || 'http://127.0.0.1:43241';
const folder = path.resolve(__dirname, '../output/playwright/furia-ia');
const url = host + '/velada/?ficha=bran&duelo=1&detalle=1&combate=';
const args = process.argv.slice(2);
const software=process.env.VELADA_SOFTWARE==='1';
// Cada crítico añade otra tirada física antes de que se abra el reparto.
const esperaTiradas=software?180000:45000;

async function probar(browser, modo) {
  const tactil = modo==='tactil'||modo.endsWith('Tactil');
  const p = await browser.newPage({ viewport: tactil ? {width:390,height:844} : {width:1440,height:900}, hasTouch:tactil });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('response', async r => {
    if(r.status()>=400) errors.push(r.status()+' '+r.request().postDataJSON()?.op+' '+(await r.text()).slice(0,120));
  });
  const pause = n => p.waitForTimeout(n);
  const state = () => p.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const arena = async () => (await state()).bran?.cantera;
  const shot = async name => {
    await pause(225);
    await p.screenshot({path:path.join(folder,name+'.png')});
  };
  async function wait(fases, serie=-1) {
    const listo=()=>p.waitForFunction(({fases,serie})=>{
      const s = window.render_game_to_text && JSON.parse(window.render_game_to_text());
      const c = s?.bran?.cantera;
      return c && c.serie>serie && fases.includes(c.fase) && !s.piezasDirigidas.lanzando &&
        (!['riesgo','defensa'].includes(c.fase)||c.fisico.gesto?.serie===c.serie) &&
        (c.fase!=='bran'||!c.titulo.startsWith('Golpe')) && c;
    }, {fases,serie}, {timeout:esperaTiradas, polling:100});
    await (await listo()).dispose();
    await pause(285);
    // Si la IA siguió moviéndose durante el reposo, recoger el primer
    // estado jugable en un solo fotograma, sin entregar la fase de avance.
    const fotograma=await listo();
    try { return await fotograma.jsonValue(); }
    finally { await fotograma.dispose(); }
  }
  async function center(sel) {
    const b = await p.locator(sel).first().boundingBox({timeout:4500});
    assert.ok(b,sel);
    return {x:b.x+b.width/2,y:b.y+b.height/2};
  }
  let dispositivo;
  async function dedo(type,x,y) {
    dispositivo ??= await p.context().newCDPSession(p);
    await dispositivo.send('Input.dispatchTouchEvent',{
      type,touchPoints:['touchEnd','touchCancel'].includes(type)?[]:[{x,y,id:0,force:.5,radiusX:2,radiusY:2}],
    });
  }
  async function drag(from,to,durante,cancelar=false) {
    const a=typeof from==='string'?await center(from):from;
    assert.ok(a && to,'El gesto necesita dos extremos visibles');
    const dedoReal=tactil&&browser.browserType().name()==='chromium';
    if(dedoReal){
      await dedo('touchStart',a.x,a.y);
      for(let j=1;j<=12;j++){
        await dedo('touchMove',a.x+(to.x-a.x)*j/12,a.y+(to.y-a.y)*j/12);
        await pause(23);
      }
    }else{
      await p.mouse.move(a.x,a.y);
      await p.mouse.down();
      await pause(85);
      await p.mouse.move(to.x,to.y,{steps:14});
    }
    await pause(100);
    if(durante)await durante();
    if(dedoReal)await dedo(cancelar?'touchCancel':'touchEnd');
    else {
      if(cancelar)await p.keyboard.press('Escape');
      await p.mouse.up();
    }
    await pause(505);
  }
  const tap = async ({x,y})=>tactil?p.touchscreen.tap(x,y):p.mouse.click(x,y);
  async function enPerspectiva(c) {
    const tapAt = async sel => tap(await center(sel));
    const mando = name => tapAt('#camara-de-mesa [data-do="'+name+'"]');
    const tirada = async verbo => {
      await p.waitForFunction(v=>{
        const s=JSON.parse(render_game_to_text()),o=s.relieve.orbita,g=s.bran.cantera.fisico.gesto;
        return o?.foco==='tablero'&&!o.encuadrando&&g?.verbo===v&&
          o.objetos.some(q=>q.tipo==='impacto'&&q.id===g.dado);
      },verbo,{timeout:esperaTiradas});
      // Esperar a que el compositor presente el fotograma WebGL del giro.
      await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      const s=await state(),g=s.bran.cantera.fisico.gesto,o=s.relieve.orbita;
      const d=o.objetos.find(q=>q.tipo==='impacto'&&q.id===g.dado).screen;
      assert.equal(g.atacante,c.actores[1].id);
      assert.ok(g.centro.x>g.ancho/2&&g.centro.x+g.ancho/2<p.viewportSize().width);
      const caja=await p.locator('#pluma-orbital').boundingBox();
      assert.ok(caja&&Math.hypot(caja.x+90-g.centro.x,caja.y+28-g.centro.y)<2);
      return {d,g,giro:o.giro};
    };
    await tapAt('#orbitar');
    await p.locator('#camara-de-mesa').waitFor({state:'visible'});
    await mando('tablero');
    const arma=await tirada('Tirar');
    if(!tactil){
      await p.mouse.move(arma.d.x,arma.d.y);
      await p.waitForFunction(()=>JSON.parse(render_game_to_text()).bran.cantera.fisico.foco);
      assert.match(await p.locator('#mesa-en-volumen').evaluate(el=>getComputedStyle(el).cursor),/url\(/);
    }
    await shot('orbita-arma-'+modo);
    await tap(tactil?arma.g.centro:arma.d);
    await wait(['defensa'],c.serie);
    await mando('norte');
    await p.waitForFunction(()=>JSON.parse(render_game_to_text()).relieve.orbita?.giro===0);
    const golpe=await tirada('Aceptar');
    assert.notEqual(golpe.giro,arma.giro);
    await shot('orbita-golpe-'+modo);
    await tap(tactil?golpe.d:golpe.g.centro);
    let siguiente=await wait(['riesgo','herida'],golpe.g.serie);
    if(siguiente.fase==='herida'){
      await p.waitForFunction(()=>JSON.parse(render_game_to_text()).relieve.orbita.objetos.some(o=>o.pieza==='vida'));
      const vida=(await state()).relieve.orbita.objetos.find(o=>o.pieza==='vida');
      await tap(vida.screen);
      siguiente=await wait(['riesgo'],siguiente.serie);
    }
    assert.equal(siguiente.golpes.length,1);
    assert.equal(siguiente.fisico.gesto.atacante,c.actores[2].id);
    await mando('volver');
    await p.waitForFunction(()=>{
      const s=JSON.parse(render_game_to_text());
      return !s.relieve.orbita&&s.bran.cantera.fisico.gesto?.verbo==='Tirar';
    });
    assert.equal((await arena()).serie,siguiente.serie);
    assert.ok(await p.locator('#pluma-orbital').isHidden());
    await shot('vuelta-'+modo);
  }
  async function tocarPieza(tipo){
    const pieza=(await arena()).fisico.centros.find(d=>d.tipo===tipo);
    assert.ok(pieza,tipo);
    await tap(pieza.centro);
  }
  async function recoger(c){
    // Los dados se posan antes de tocarlos. Una herida puede dejar más
    // de un corazón, pero la recogida nunca cuesta una segunda acción.
    if(c.fase!=='herida')return arena();
    await p.waitForFunction(n=>{
      const {fisico}=JSON.parse(render_game_to_text()).bran.cantera;
      return fisico.centros.filter(d=>d.tipo==='vida'&&d.listo).length===n;
    },c.ultimo.perdida,{timeout:8500});
    c=await arena();
    const piezas=c.fisico.centros.filter(x=>x.tipo==='vida');
    assert.equal(piezas.length,c.ultimo.perdida);
    if(c.pendientes){
      await comprobarCuenco(c);
      assert.ok(await p.locator('[data-gesto-bran="aporte3"]').isDisabled());
      assert.match(c.pista,/fusiona/);
      await shot('sobrante-'+modo);
    }else assert.equal(c.aporte,null);
    await shot('herida-'+modo);
    if(tactil)await tocarPieza('vida');
    else await drag(piezas[0].centro,c.fisico.perdida);
    const sigue=await wait(ronda,c.serie);
    if(c.pendientes){
      assert.equal(sigue.fase,'fusion');
      assert.deepEqual(sigue.aporte,c.aporte,'Al recoger los corazones el d4 sigue en su cuenco');
      assert.ok(await p.locator('[data-gesto-bran="aporte3"]').isEnabled());
    }
    return sigue;
  }
  const rojo = i=>'[data-gesto-bran="furia'+i+'"]';
  async function comprobarCuenco(c){
    const base=await center('[data-gesto-bran="aporte3"]');
    const perdida=c.fisico.perdida;
    assert.ok(Math.hypot(base.x-c.aporte.x,base.y-c.aporte.y)<3,'El agarre sigue la cazoleta');
    assert.ok(c.aporte.x>perdida.x && Math.abs(c.aporte.y-perdida.y)<3,'El d4 descansa en la fila de Vida');
    if(c.dados[0]){
      const primero=await center(rojo(0));
      assert.ok(primero.x>c.aporte.x+24 && Math.abs(primero.y-c.aporte.y)<3,'El d4 no usurpa la reserva');
    }
  }
  const accion = async n=>(await state()).piezasDirigidas.dados.find(d=>d.caras===n&&d.en==='reserva')?.screen;
  const ronda = ['bran','riesgo','fusion','defensa','replica','herida','derrota','victoria'];
  try {
    const barrido=modo==='barrido';
    const separar=modo==='separar';
    const pares=modo.startsWith('pares');
    const orbital=modo.startsWith('orbita');
    const goblins=modo==='goblins'||modo==='tactil'||barrido||separar||pares||orbital;
    await p.goto(url+(goblins?'goblins':'ogro'));
    let c=await wait(goblins?['riesgo']:['bran']);
    await pause(1400);
    c=await arena();
    assert.deepEqual(c.dados,[0,0,0]);
    assert.deepEqual((await state()).bran.accion,[5,4,1]);
    await shot('inicio-'+modo);
    if(orbital){
      await enPerspectiva(c);
    }else if(goblins) {
      assert.equal(c.intencion.actor,c.actores[1].id);
      assert.equal(c.fisico.gesto?.atacante,c.intencion.actor);
      assert.equal(c.fisico.gesto.verbo,'Tirar');
      await comprobarCuenco(c);
      if(!barrido&&!separar){
        await drag(c.aporte,c.actores[1].centro,null,true);
        const cancelada=await arena();
        assert.equal(cancelada.fase,'riesgo','Cancelar el arrastre no presta el dado al atacante');
        assert.equal(cancelada.serie,c.serie);
        assert.equal(cancelada.exposiciones,0);
        await comprobarCuenco(cancelada);
      }
      if(tactil) {
        await p.locator('[aria-label="Cómo jugar"]').tap();
        await shot('reglas-movil');
        await p.locator('#reglas-cantera button').first().tap();
        for(const [width,height] of [[896,414],[320,640],[390,844]]){
          await p.setViewportSize({width,height});
          // La orientación refija primero las losas y después la cámara.
          await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
          await p.waitForFunction(() => {
            const c=JSON.parse(render_game_to_text()).bran.cantera;
            const r=document.querySelector('[data-gesto-bran="aporte3"]').getBoundingClientRect();
            return c.aporte.x<innerWidth&&c.aporte.y<innerHeight&&Math.hypot(c.aporte.x-r.x-r.width/2,c.aporte.y-r.y-r.height/2)<3;
          },null,{timeout:8500});
          const alGirar=await arena();
          await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
          c=await arena();
          await comprobarCuenco(c);
          for(const [i,a] of c.actores.entries()){
            const antes=alGirar.actores[i].centro;
            assert.ok(Math.hypot(a.centro.x-antes.x,a.centro.y-antes.y)<2,'Peana estable después de girar');
            assert.ok(a.centro.x>0&&a.centro.y>0&&a.centro.x<width&&a.centro.y<height);
          }
          const tela=c.fisico.estandarte;
          assert.equal(tela.actor,c.intencion.actor);
          const borde=width>height?(await p.locator('#mat-lip').boundingBox()).x:width;
          assert.ok(tela.centro.x-tela.ancho/2>0 && tela.centro.x+tela.ancho/2<borde,'El tirador no tapa el nombre en '+width);
          assert.ok(c.aporte.x>12&&c.aporte.x<width-12&&c.aporte.y<height-12);
          const fin=await p.locator('#orden-cantera span').last().boundingBox();
          const orbita=await p.locator('#orbitar').boundingBox();
          assert.ok(fin.y>=orbita.y+orbita.height-4||fin.x+fin.width<=orbita.x,'La Vida del lancero queda a la vista');
          await shot('cuenco-'+width);
        }
        await tap(c.aporte);
      } else {
        await drag(c.aporte,c.actores[1].centro);
      }
      c=await wait(['defensa'],c.serie);
      assert.equal(c.exposiciones,1);
      const anterior=c.serie;
      await p.reload();
      c=await wait(['defensa']);
      assert.equal(c.serie,anterior);
      await pause(650);
      c=await arena();
      assert.equal(c.fisico.gesto?.verbo,'Aceptar');
      assert.equal(c.fisico.gesto.atacante,c.actores[1].id);
      if(!tactil&&!barrido&&!separar&&!pares) {
        const d=c.fisico.centros.find(x=>x.tipo==='golpe').centro;
        await p.mouse.move(d.x,d.y);
        await pause(140);
        assert.ok((await arena()).fisico.foco);
        assert.match(await p.locator('#board').evaluate(el=>getComputedStyle(el).cursor),/url\(|pointer/);
        await shot('indicar-'+modo);
        const seis=await accion(6);
        await drag(seis,c.actores[0].centro);
        assert.deepEqual((await arena()).defensas,[1]);
        await shot('defensa-'+modo);
        await tocarPieza('defensa');
        await pause(680);
        assert.deepEqual((await arena()).defensas,[]);
        await drag(await accion(6),c.actores[0].centro);
        assert.equal((await state()).piezasDirigidas.mano[1].use,'spent');
        c=await arena();
      }
      if(tactil)await tap(c.fisico.gesto.centro);
      else await tocarPieza('golpe');
      c=await recoger(await wait(['defensa','herida'],c.serie));
      assert.equal(c.fase,'defensa');
      assert.ok(c.dados[0]===4);
      assert.ok(c.actores[2].x<4);
      await pause(780);
      assert.equal((await arena()).fisico.gesto?.atacante,c.actores[2].id);
      await tocarPieza('golpe');
      c=await recoger(await wait(['fusion','bran','herida'],c.serie));
      while(c.fase==='fusion') {
        await tap(await center(rojo(0)));
        c=await wait(['fusion','bran'],c.serie);
      }
      await shot('reserva-'+modo);
      const t=c.actores[2].centro;
      async function acercarADosRivales(){
        // En render por software la peana puede seguir en vuelo cuando
        // ya ha llegado la confirmación del primer paso.
        const [b,a,l]=c.actores;
        const paso=async (desde,hasta,x)=>{
          await drag(desde,hasta);
          await p.waitForFunction(({x,y})=>{
            const u=JSON.parse(render_game_to_text()).bran.cantera.actores[0];
            return u.x===x && u.y===y && Math.hypot(u.asiento.x-x,u.asiento.y-y)<.012;
          },{x,y:a.y},{timeout:12500});
        };
        await paso(b.centro,{x:l.centro.x,y:a.centro.y},l.x);
        await paso((await arena()).actores[0].centro,{x:(l.centro.x+a.centro.x)/2,y:a.centro.y},(l.x+a.x)/2);
      }
      if(pares){
        const [b,,l]=c.actores;
        assert.equal(l.base,.5);
        assert.ok(c.destinos.some(d=>d.x===l.x&&d.y===l.y&&d.duelos.includes(l.id)));
        const asentar=async postura=>p.waitForFunction(postura=>{
          const [b,,l]=JSON.parse(render_game_to_text()).bran.cantera.actores;
          const z=postura==='volver'?0:.213;
          return Math.hypot(l.asiento.x-l.x-z,l.asiento.y-l.y+z)<.012&&
            Math.hypot(b.asiento.x-(z?l.x:b.x)+z,b.asiento.y-(z?l.y:b.y)-z)<(postura==='mano'?.085:.012);
        },postura,{timeout:14500});
        await drag(b.centro,l.centro,async()=>{
          await asentar('mano');
          const previa=await arena();
          assert.equal(previa.serie,c.serie);
          assert.equal(previa.actores[0].duelos.length,0);
          assert.equal(previa.movimiento.spent,c.movimiento.spent);
          await shot('sitio-'+modo);
        },true);
        await asentar('volver');
        assert.equal((await arena()).serie,c.serie);
        await drag(b.centro,l.centro);
        c=await wait(['bran'],c.serie);
        await asentar('suelo');
        const [u,,v]=(await arena()).actores;
        assert.equal(u.x,v.x);assert.equal(u.y,v.y);
        assert.deepEqual(u.duelos,[l.id]);assert.deepEqual(v.duelos,['bran']);
        assert.equal(u.tamano,b.tamano);assert.equal(v.tamano,l.tamano);
        assert.ok(Math.hypot(u.asiento.x-v.asiento.x,u.asiento.y-v.asiento.y)>.55);
        await shot('peanas-'+modo);
        await drag(u.centro,b.centro);
        c=await wait(['bran'],c.serie);
        assert.equal(c.actores[0].duelos.length,0);
        assert.equal(c.actores[0].tamano,b.tamano);
      }else if(separar){
        const [,a,l]=c.actores.map(x=>x.centro);
        await acercarADosRivales();
        await drag(await accion(6),a);
        await drag(await accion(8),l);
        await drag(rojo(0),l);
        c=await arena();
        assert.match(c.titulo,/2 golpes/);
        assert.ok(c.titulo.includes('Lancero 5 · Furia d'+c.dados[0]));
        assert.match(c.titulo,/Arquero 4/);
        await shot('ataques-separados');
        await drag('[data-gear="axe"] button.die-bunk',a);
        c=await wait(['bran'],c.serie);
        assert.equal(c.ultimo.destino,c.actores[1].id);
        assert.deepEqual(c.ultimo.acciones,[4]);
        assert.equal(c.gastados,0);
        assert.ok(c.dados[0]);
        assert.match(c.titulo,/Lancero · 1 golpe · Acción 5/);
        await p.waitForFunction(()=>JSON.parse(render_game_to_text()).piezasDirigidas.mano.filter(d=>d.use==='aim').length===1);
        await p.locator('[data-gear="axe"] button.die-bunk').first().waitFor({state:'visible',timeout:8500});
        await pause(1950);
        await drag('[data-gear="axe"] button.die-bunk',l);
        c=await wait(['bran','victoria'],c.serie);
        assert.equal(c.ultimo.destino,c.actores[2].id);
        assert.deepEqual(c.ultimo.acciones,[5]);
        assert.equal(c.gastados,1);
      }else if(barrido) {
        const [,a,l]=c.actores.map(x=>x.centro);
        const mandoble='[data-gear="greatsword"]';
        await acercarADosRivales();
        await drag(await accion(4),await center(mandoble));
        await p.waitForFunction(()=>{
          const b=JSON.parse(window.render_game_to_text()).bran;
          return b.conjunto===1 && !b.cambio.enVuelo.length && b.cantera.actores[0].cd===6;
        },null,{timeout:10000});
        assert.equal((await arena()).actores[0].cd,6);
        await drag(await accion(6),a);
        await p.waitForFunction(id=>JSON.parse(render_game_to_text()).piezasDirigidas.mano.some(d=>d.use==='aim'&&d.target===id),c.actores[1].id,{timeout:8500});
        await drag(await accion(8),l);
        await drag(rojo(0),a);
        if(c.dados[1]) await drag(rojo(1),l);
        await drag(mandoble+' button.die-bunk',a);
        await p.waitForFunction(()=>JSON.parse(window.render_game_to_text()).direccion.folio.barrido?.phase==='reparto',null,{timeout:esperaTiradas});
        await shot('barrido-inicial');
        const reparto = (await state()).direccion.folio.barrido;
        const libres = reparto.dice.filter(d=>!d.target);
        assert.equal(libres.filter(d=>d.source==='furia').length,c.dados[1]?2:1);
        for(const [i,d] of libres.entries()) {
          const actual=(await state()).piezasDirigidas.dados.find(pieza=>pieza.id===d.id);
          assert.equal(actual.valor,d.value);
          await drag(actual.screen,i%2?a:l);
          await pause(240);
        }
        c=await wait(['bran','victoria'],c.serie);
        assert.equal(c.ultimo.barrido.length,2);
        assert.ok(c.ultimo.barrido.every(t=>t.perdida>0));
        assert.equal(c.gastados,libres.filter(d=>d.source==='furia').length);
      } else if(!tactil) {
        const bran=c.actores[0].centro;
        const lado=t.x-bran.x;
        await drag(rojo(0),{x:bran.x-lado,y:bran.y-lado*.78});
        assert.ok((await arena()).sueltas[0]);
        await drag(await accion(8),t);
        await drag(rojo(0),t);
        assert.equal((await arena()).sueltas[0],null);
        await p.waitForFunction(id=>JSON.parse(window.render_game_to_text()).bran.rojos[0]===id,c.actores[2].id,{timeout:3500});
        await shot('ataque-goblins');
        await drag('[data-gear="axe"] button.die-bunk',t);
        c=await wait(['bran'],c.serie);
        assert.equal(c.ultimo.origen,'bran');
        assert.equal(c.gastados,1);
        assert.equal(c.dados[0],0);
      }
    } else if(/^(duelo|cura)/.test(modo)){
      const duelo=modo.startsWith('duelo');
      if(duelo){
        const [b,o]=c.actores;
        assert.equal(b.base,.5);assert.equal(o.base,1);
        assert.deepEqual(b.duelos,[o.id]);assert.deepEqual(o.duelos,['bran']);
        assert.ok(!c.destinos.some(d=>d.x===o.x&&d.y===o.y));
        await drag(b.centro,o.centro,async()=>{
          assert.match((await arena()).titulo,/Base 1×1/);
          await shot('mover-'+modo);
        });
        assert.equal((await arena()).serie,c.serie);
        const losa=tactil?{x:b.centro.x,y:o.centro.y}:{x:o.centro.x,y:b.centro.y};
        await drag(b.centro,losa);
        c=await wait(['bran'],c.serie);
        const [uno,dos]=c.actores;
        assert.equal(uno.x,dos.x);assert.equal(uno.y,dos.y+1);
        assert.deepEqual(uno.duelos,[o.id]);assert.deepEqual(dos.duelos,['bran']);
        assert.equal(uno.tamano,b.tamano);assert.equal(dos.tamano,o.tamano);
        assert.equal(c.movimiento.spent,1);
        await shot('peanas-'+modo);
      }
      await tap(await center('#end-turn'));
      c=await wait(['riesgo'],c.serie);
      await pause(460);c=await arena();
      await comprobarCuenco(c);
      await drag(c.aporte,c.actores[1].centro);
      await wait(['defensa'],c.serie);
      await pause(840);c=await arena();
      const dados=c.fisico.centros.filter(d=>d.tipo==='golpe');
      assert.equal(dados.length,3);
      assert.equal(dados.filter(d=>d.rojo).length,1);
      await shot('recibir-'+modo);
      await tap(c.actores[0].centro);
      await pause(235);
      assert.equal((await arena()).fase,'defensa','Pulsar a Bran no acepta el daño');
      await tocarPieza('golpe');
      c=await wait(['herida'],c.serie);
      assert.equal(c.ultimo.vida,c.actores[0].vida);
      assert.equal(c.ultimo.entrada,c.ultimo.perdida+1);
      c=await recoger(c);
      while(c.fase==='fusion'){
        await comprobarCuenco(c);
        await shot('fusion-'+modo);
        const i=c.dados.findIndex(n=>n<12);
        const v=c.dados[i];
        await drag(rojo(i),c.aporte);
        c=await wait(['fusion','bran'],c.serie);
        assert.equal(c.dados[i],v+4);
      }
      assert.equal(c.fase,'bran');
      await pause(835);c=await arena();
      if(duelo){
        const rival=c.actores[1].centro;
        // Tres sueltas en el mismo sitio deben conservar tres dados asibles.
        // El gesto sólo sitúa el dado. No gasta Furia ni marca al ogro.
        const {centro:b,diametro}=c.actores[0];
        const losa={x:b.x-diametro*2.15,y:b.y+diametro*1.25};
        for(const [i,n] of c.dados.entries())if(n)await drag(rojo(i),losa);
        const sueltas=(await arena()).sueltas.filter(Boolean);
        assert.equal(sueltas.length,c.dados.filter(Boolean).length);
        assert.match((await arena()).pista,/Furia libre/);
        assert.equal((await state()).bran.rojos.filter(id=>id===c.actores[1].id).length,0);
        for(const [i,u] of sueltas.entries())for(const v of sueltas.slice(i+1)){
          assert.ok(Math.hypot(u.x-v.x,u.y-v.y)>.4,'Dos dados de Furia no se pisan');
        }
        await shot('sueltas-'+modo);
        if(tactil){
          await p.reload();
          c=await wait(['bran']);
          await pause(1170);
          assert.deepEqual(c.sueltas.filter(Boolean),sueltas,'Los dados sueltos conservan su losa al recargar');
        }
        await drag(rojo(0),rival,null,true);
        assert.deepEqual((await arena()).sueltas.filter(Boolean),sueltas,'La Furia vuelve a su losa al cancelar');
        await drag(rojo(0),rival);
        assert.match((await arena()).titulo,/Tu Furia → Ogro d/);
        assert.match((await arena()).pista,/Acción/);
        await shot('furia-primero-'+modo);
        for(const n of [4,6,8])await drag(await accion(n),rival);
        for(const [i,n] of c.dados.entries())if(i&&n)await drag(rojo(i),rival);
        const preparacion=await arena();
        assert.match(preparacion.titulo,/1 golpe/);
        assert.ok(!preparacion.sueltas.some(Boolean));
        assert.match(preparacion.titulo,/Furia \d*d(4|8|12)/);
        assert.equal((await state()).bran.rojos.filter(id=>id===c.actores[1].id).length,c.dados.filter(Boolean).length);
        await shot('acumulados-'+modo);
        await drag('[data-gear="axe"] button.die-bunk',rival);
        c=await wait(['bran','victoria'],preparacion.serie);
        assert.equal(c.ultimo.acciones.length,3);
        assert.equal(c.golpes.length,2);
        assert.equal(c.ultimo.base+c.ultimo.tirada.reduce((n,d)=>n+d.value,0),c.ultimo.presion);
        assert.ok(c.fisico.impactos.every(d=>d.id===c.actores[1].id));
        assert.ok(!c.fisico.centros.some(d=>d.tipo==='vida'));
        await shot('impacto-'+modo);
        await tap(await center('#orden-cantera button'));
        await shot('cuaderno-'+modo);
        assert.equal(await p.locator('#golpes-cantera li').count(),2);
        assert.match(await p.locator('#golpes-cantera li').first().innerText(),/Vida del ogro/);
        await tap(await center('#reglas-cantera header button'));
      }else{
        const frasco='[data-gesto-bran="potion0"]', d4='[data-gesto-bran="cura0"]';
        const b=c.actores[0], inicio=await center(frasco), pago=await accion(4);
        await drag(frasco,b.centro);
        await drag(pago,await center(frasco));
        assert.equal((await state()).bran.pocion.fase,'d4');
        for(let i=0;i<2;i++){
          await drag(d4,b.centro);
          await p.waitForFunction(()=>JSON.parse(render_game_to_text()).bran.pocion?.fase==='vacia',null,{timeout:16000});
          await pause(1380);
          c=await arena();
          const estado=(await state()).bran.pocion;
          assert.equal(c.actores[0].vida,b.vida+estado.vida);
          if(!i)await tap(await center(frasco));
          else {
            const dado=(await state()).piezasDirigidas.dados.find(d=>d.id===estado.resultado);
            assert.ok(dado,'El d4 repetido debe quedar sobre el mapa');
            await drag(dado.screen,c.fisico.descarte.centro);
          }
          c=await wait(['bran'],c.serie);
          assert.equal(c.descarte.id,estado.resultado);
          await pause(637);
          await shot('descarte-'+modo);
          if(!i){
            await p.reload();
            await wait(['bran']);
            await pause(1200);
            assert.equal((await arena()).descarte.id,estado.resultado);
          }
        }
        await drag(frasco,inicio);
        c=await wait(['bran'],c.serie);
        assert.equal(c.descarte,null);
        assert.equal(c.actores[0].vida,b.vida);
        assert.deepEqual(c.fisico.impactos,[],'Rectificar una cura no es recibir otro golpe');
        assert.equal(await accion(4),undefined,'El pago sigue en Gastados');
        await drag('#rail-dice button[aria-label*="d4"]',pago);
        assert.ok(await accion(4));
      }
    } else {
      let vistaDefensa=false;
      for(let i=0;i<60&&!['victoria','derrota'].includes(c.fase);i++) {
        const [b,o]=c.actores;
        console.log(modo,c.ronda,c.fase,b.vida,o.vida,c.dados.join('/'));
        if(c.fase==='bran') {
          if(modo==='combate') {
            for(const n of [8,6,4]) {
              const d=await accion(n);
              if(d) await drag(d,o.centro);
            }
            for(const [i,n] of c.dados.entries()) if(n) await drag(rojo(i),o.centro);
            const antes=await arena();
            await drag('[data-gear="axe"] button.die-bunk',o.centro);
            if(!vistaDefensa){
              await p.waitForFunction(serie=>{
                const c=JSON.parse(window.render_game_to_text()).bran.cantera;
                return c.serie>serie && (c.fisico.guarda || ['bran','victoria'].includes(c.fase));
              },antes.serie,{timeout:55000,polling:95});
              const turno=await arena();
              if(turno.fisico.guarda){
                assert.equal(turno.fisico.guarda.actor,o.id);
                assert.match(turno.titulo,/se defiende/);
                await pause(310);
                await shot('defensa-ogro');
                vistaDefensa=true;
              }
            }
            c=await wait(['bran','victoria'],antes.serie);
            assert.equal(c.ultimo.origen,'bran');
            if(c.ultimo.defensa)assert.ok(vistaDefensa,'La defensa debe anunciarse antes de tirar el d4');
            if(c.fase==='victoria') break;
          }
          await tap(await center('#end-turn'));
        } else if(c.fase==='riesgo') {
          if(modo==='derrota'&&c.ronda===2)await tocarPieza('arma');
          else await drag(c.aporte,o.centro);
        } else if(c.fase==='defensa') {
          await pause(400);
          await tocarPieza('golpe');
        } else if(c.fase==='herida'){
          c=await recoger(c);
          continue;
        } else if(c.fase==='fusion') {
          const slot=c.dados.findIndex(n=>n<12);
          assert.notEqual(slot,-1);
          await shot('fusion-'+modo);
          if(c.fusiones===0)await drag(c.aporte,await center(rojo(slot)));
          else await tap(await center(rojo(slot)));
        } else throw Error(c.fase);
        c=await wait(ronda,c.serie);
      }
      assert.ok(['victoria','derrota'].includes(c.fase));
      console.log(c.fase,c.ronda,c.exposiciones,c.fusiones,c.gastados);
      if(modo==='derrota') {
        assert.equal(c.fase,'derrota');
        assert.ok(c.fusiones>0);
      } else assert.ok(c.gastados>0);
      await shot('fin-'+modo+'-'+c.fase);
      await p.locator('#orden-cantera button').click();
      assert.equal(await p.locator('#golpes-cantera li').count(),c.golpes.length);
      await shot('golpes-'+modo);
      await p.locator('#reglas-cantera button').first().click();
      const sala = new URL(p.url()).hash;
      await p.locator('[aria-label="Repetir combate"]').click();
      await p.waitForURL(u=>u.hash!==sala && !!u.hash);
      c=await wait(['bran']);
      assert.equal(c.ronda,1);
      assert.equal(c.actores[0].vida,8);
      await p.locator('#cambiar-cantera').click();
      await p.waitForURL(u=>u.searchParams.get('combate')==='goblins');
      c=await wait(['riesgo']);
      assert.equal(c.actores.length,3);
    }
    assert.deepEqual(errors,[]);
    console.log(modo,'OK');
  } catch(e) {
    console.error(modo,errors);
    console.error((await arena().catch(()=>null))?.titulo, (await state().catch(()=>null))?.piezasDirigidas?.mano);
    await shot('fallo-'+modo).catch(()=>{});
    throw e;
  } finally { await p.close(); }
}

(async()=>{
  const browser = process.env.GECKO ? await firefox.launch() : await chromium.launch(
    software?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}:
    process.platform==='win32'?{channel:'msedge',args:['--use-angle=d3d11']}:{});
  try {
    for(const modo of args.length?args:['goblins','tactil','orbita','orbitaTactil','pares','paresTactil','separar','barrido','duelo','cura','dueloTactil','curaTactil','combate','derrota']) await probar(browser,modo);
  } finally { await browser.close(); }
})().catch(err=>{console.error(err); process.exitCode=1;});
