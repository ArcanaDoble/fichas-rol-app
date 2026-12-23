// Con la mesa local abierta y Playwright disponible: node --test pruebas/critico-en-mesa.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium,firefox}=require('playwright');
const mesa=process.env.PATIO_MESA_URL||'http://127.0.0.1:4179/Mesa.html';
const captures=process.env.PATIO_CAPTURAS;
const render=page=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
const tick=(page,ms)=>page.evaluate(delta=>window.advanceTime(delta),ms);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

for(const device of ['ratón','dedo','firefox'])for(const free of [false,true]){
  test(device+' · '+(free?'crítico libre':'crítico con su d8')+' de Mella a Bronce',async()=>{
    const touch=device==='dedo',browser=await (device==='firefox'?firefox:chromium).launch();
    try{
      const viewport=touch?{width:390,height:844}:{width:1366,height:840};
      const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
      const contact=touch?await page.context().newCDPSession(page):null,errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',entry=>{if(entry.type()==='error')errors.push(entry.text());});
      const url=new URL(mesa);
      url.searchParams.set('prueba','barrido');url.searchParams.set('ensayo','critico');
      if(!free)url.searchParams.set('criticos','vinculados');
      await page.goto(url.href);
      await page.waitForFunction(()=>typeof window.render_game_to_text==='function',null,{timeout:45000,polling:100});
      const board=page.locator('#board');
      let rect=await board.boundingBox();
      const absolute=p=>({x:p.x+rect.x,y:p.y+rect.y});
      async function press(p){
        const point=absolute(p);
        if(touch)await contact.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
        else{await page.mouse.move(point.x,point.y);await page.mouse.down();}
      }
      async function move(p){
        const point=absolute(p);
        if(touch)await contact.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point]});
        else await page.mouse.move(point.x,point.y,{steps:5});
        await tick(page,250);
      }
      async function release(cancel=false){
        if(touch)await contact.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});
        else{
          if(cancel)await page.keyboard.press('Escape');
          await page.mouse.up();
        }
        await tick(page,680);
      }
      async function tap(p){await press(p);await release();}
      async function shot(name){
        if(captures)await page.screenshot({path:path.join(captures,[device,free?'libre':'vinculado',name].join('-')+'.png')});
      }
      const dice=s=>s.barrido.resultados;
      const d8=(s,id)=>dice(s).find(d=>d.id===id);
      const gob=(s,i)=>s.barrido.goblins[i].screen;
      function faces(s){
        for(const d of dice(s))assert.equal(d.caraSuperior,d.valor,d.origen+' d'+d.caras+' en '+s.layout);
      }
      let s=await render(page);
      assert.equal(s.room.phase,'strikeDice');assert.equal(s.barrido.criticos,free?'libres':'vinculados');
      const crit=dice(s).find(d=>d.origen==='Crítico'),root=crit.raiz,other=dice(s).find(d=>d.origen==='Mandoble'&&d.id!==root).id;
      assert.equal(crit.material,'critical');assert.equal(crit.valor,3);
      assert.equal(d8(s,root).material,'steel');assert.equal(d8(s,root).valor,8);
      assert.equal(crit.objetivo,0);assert.equal(d8(s,root).objetivo,0);assert.equal(d8(s,other).objetivo,null);
      faces(s);await shot('mella');
      // Se puede aparcar el crítico en la piedra antes de elegir un enemigo.
      const stone=s.cells.find(c=>c.x===4&&c.y===0).screen;
      await press(crit.screen);await move(stone);await release();s=await render(page);
      assert.equal(d8(s,crit.id).objetivo,null);assert.equal(d8(s,root).objetivo,free?0:null);
      assert.equal(s.room.phase,'strikeDice');faces(s);
      await press(d8(s,crit.id).screen);await move(gob(s,0));await release();s=await render(page);
      assert.equal(d8(s,crit.id).objetivo,0);assert.equal(d8(s,root).objetivo,0);
      for(const cancel of [true,false]){
        s=await render(page);
        const from=d8(s,crit.id).screen,to=gob(s,1),oldRoot=d8(s,root).screen,oldOther=d8(s,other).screen;
        await press(from);await move({x:(from.x+to.x)/2,y:(from.y+to.y)/2});
        s=await render(page);
        assert.equal(s.barrido.enMano,crit.id,'se agarra precisamente el dado rojo');
        if(free)assert.match(await page.locator('#hint-title').textContent(),/Crítico · 3/);
        assert.equal(s.hand.pose.length,free?1:2);
        assert(free?gap(oldRoot,d8(s,root).screen)<2:gap(oldRoot,d8(s,root).screen)>gap(gob(s,0),gob(s,1))*.2);
        assert(gap(oldOther,d8(s,other).screen)<2,'el otro d8 del mandoble queda en su sitio');
        faces(s);if(!cancel)await shot('en-mano');
        await move(to);await release(cancel);s=await render(page);
        const target=cancel?0:1,parentTarget=free?0:target;
        assert.equal(d8(s,crit.id).objetivo,target);assert.equal(d8(s,root).objetivo,parentTarget);
        for(const [id,foe] of [[crit.id,target],[root,parentTarget]]){
          assert(gap(d8(s,id).screen,gob(s,foe))<gap(d8(s,id).screen,gob(s,1-foe)),'la pieza descansa junto a su peana');
        }
        faces(s);
      }
      await shot('bronce');
      if(touch){
        await page.setViewportSize({width:844,height:390});await tick(page,500);rect=await board.boundingBox();
        s=await render(page);faces(s);assert.equal(d8(s,root).objetivo,free?0:1);
        await tap(d8(s,crit.id).screen);await tap(gob(s,0));s=await render(page);assert.equal(d8(s,crit.id).objetivo,0);
        await tap(d8(s,crit.id).screen);await tap(gob(s,1));s=await render(page);assert.equal(d8(s,crit.id).objetivo,1);
      }
      await press(d8(s,other).screen);await move(gob(s,0));await release();
      for(let i=0;i<100;i++){
        s=await render(page);if(s.room.phase==='turn'&&s.barrido.ultimo.length===2)break;
        await tick(page,250);
      }
      assert.equal(s.room.phase,'turn');
      assert(s.reserve.some(d=>d.index===2),'la maniobra conserva el dado de defensa de Bran');
      const hits=s.barrido.ultimo.slice().sort((a,b)=>a.id-b.id);
      assert.deepEqual(hits.map(g=>g.pressure),free?[17,3]:[9,11],'cada dado cuenta una sola vez para su goblin');
      await page.locator('#reset').click();await tick(page,400);s=await render(page);
      assert.equal(s.room.phase,'strikeDice');assert.equal(d8(s,crit.id).objetivo,0);faces(s);
      assert.deepEqual(errors,[]);
    }finally{await browser.close();}
  });
}
