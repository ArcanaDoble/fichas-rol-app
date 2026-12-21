const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.PATIO_MESA_URL||'http://127.0.0.1:4179/Master.html';

function movingShadow(index){
  const card=addTablePiece('axe',{x:3.2,y:1.65},.70),b=card.body;
  b.quaternion.setFromEuler(.12,-.06,view.portrait?-Math.PI/2:.09);
  const sides=room.dice[index].s,size=dieSize(sides),finish=stockFinish(index);
  const die={index,sides,size,finish,value:4,body:diceBody(sides,finish,size,.34)};
  commonWorld.addBody(die.body);looseDice[index]=die;
  const q=placedAttitude(sides,4,view.portrait);die.body.quaternion.copy(q);
  const at=ctx.getTransform().transformPoint(project(b.position.x,b.position.y,b.position.z));
  const r=Math.ceil(view.tile*.83*ctx.getTransform().a);
  const sample=()=>{
    render();
    return ctx.getImageData(Math.round(at.x)-r,Math.round(at.y)-r,2*r,2*r).data;
  };
  const diff=(a,b)=>a.reduce((n,v,i)=>n+Math.abs(v-b[i]),0);
  const frames=[];
  for(const along of [-.48,-.27,-.08,.12,.34,.53]){
    const p=b.pointToWorldFrame(vec(along,-.09,card.dim[2]/2+restingHeight(die,q)+.05));
    die.body.position.copy(p);heldDie=null;
    die.body.tableSupport={body:b,height:card.dim[2]/2};
    const touching=sample();
    die.body.tableSupport=null;
    const airborne=sample();
    const m=shapeOf(sides,finish,4,q,p,size);
    heldDie={kind:'stock',source:die,index,models:[m]};
    const held=sample();
    frames.push({along,contact:diff(touching,airborne),grip:diff(airborne,held)});
  }
  heldDie=null;
  // El dado queda en el aire, fuera del parche medido. Sólo la luz alcanza la carta.
  const target=b.pointToWorldFrame(vec(0,-.12,card.dim[2]/2));
  const offset=oriented(.40,.38),gap=.73;
  die.body.position.set(target.x-gap*offset.x,target.y-gap*offset.y,target.z+gap);
  const lightSample=()=>{
    render();
    const p=ctx.getTransform().transformPoint(project(target.x,target.y,target.z));
    return ctx.getImageData(Math.round(p.x)-2,Math.round(p.y)-2,5,5).data;
  };
  die.markerPending=true;const lit=lightSample();
  die.markerPending=false;const shaded=lightSample();
  const darkening=lit.reduce((sum,v,i)=>sum+(i%4===3?0:v-shaded[i]),0);
  return {frames,darkening};
}

test('La sombra sobre una carta inclinada conserva la misma proyección al cambiar el contacto o el agarre',async()=>{
  const browser=await chromium.launch();
  try{
    for(const viewport of [{width:1240,height:900},{width:390,height:844}])for(const index of [0,1,2]){
      const page=await browser.newPage({viewport}),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route(url,async route=>{
        const response=await route.fetch(),html=await response.text(),hook='window.render_game_to_text=summary;';
        assert.ok(html.includes(hook));
        await route.fulfill({response,body:html.replace(hook,()=>hook+'window.movingShadow='+movingShadow.toString()+';')});
      });
      await page.goto(url);
      await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(render_game_to_text()).direccion.actores?.length);
      const {frames,darkening}=await page.evaluate(i=>window.movingShadow(i),index);
      assert.ok(darkening>150,'La carta debe recibir sombra aun con el dado en el aire: '+darkening);
      for(const frame of frames){
        assert.equal(frame.contact,0,JSON.stringify({viewport,index,...frame}));
        assert.equal(frame.grip,0,JSON.stringify({viewport,index,...frame}));
      }
      assert.deepEqual(errors,[]);await page.close();
    }
  }finally{await browser.close();}
});

