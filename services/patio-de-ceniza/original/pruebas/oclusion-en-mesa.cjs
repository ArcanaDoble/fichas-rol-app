const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.PATIO_MESA_URL||'http://127.0.0.1:4179/Master.html';

// Congela las poses durante las tres pinturas. El parche central debe reproducir el sólido que ocupa el primer plano incluso si su tinta es translúcida.
function probeCard(){
  const piece=addTablePiece('axe',{x:4.1,y:2.8},.70),body=piece.body;
  const results=[];
  for(const [index,above,held] of [[2,true,false],[1,false,false],[1,false,true],[2,true,true],[0,true,false]]){
    const sides=room.dice[index].s,size=dieSize(sides),finish=stockFinish(index);
    const die={index,sides,size,finish,value:sides,body:diceBody(sides,finish,size,.34)};
    die.body.quaternion.copy(placedAttitude(sides,sides,view.portrait));
    looseDice[index]=die;
    body.quaternion.setFromEuler(.06,-.09,view.portrait?-Math.PI/2:.10);
    const along=(above?-.40:.32)*(view.portrait?-1:1);
    const height=above?piece.dim[2]/2+restingHeight(die,die.body.quaternion):-.31;
    const center=body.pointToWorldFrame(vec(-.06,along,height));
    die.body.position.copy(center);
    const model=shapeOf(die.sides,die.finish,die.value,die.body.quaternion,center,die.size);
    const sample=()=>{
      render();const at=project(center.x,center.y,center.z);
      const pt=ctx.getTransform().transformPoint(at);
      return Array.from(ctx.getImageData(Math.round(pt.x)-2,Math.round(pt.y)-2,5,5).data);
    };
    const hold=()=>{heldDie=held?{kind:'stock',source:die,index,models:[model]}:null;};
    piece.hidden=true;die.markerPending=false;hold();const onlyDie=sample();
    piece.hidden=false;die.markerPending=true;heldDie=null;const onlyCard=sample();
    die.markerPending=false;hold();const both=sample();
    const difference=reference=>both.reduce((sum,v,i)=>sum+Math.abs(v-reference[i]),0);
    const dieError=difference(onlyDie),cardError=difference(onlyCard);
    results.push({sides:die.sides,above,held,dieError,cardError});
    heldDie=null;delete looseDice[index];
  }
  return results;
}
function probePawn(){
  const directed=[];peanasDirigidas.agregar(directed);
  if(!directed.some(e=>e.pawnFace)||!directed.some(e=>e.flag))throw Error('Falta la peana o su bandera en la escena dirigida');
  const pawn={x:3,y:2,z:.54,leanX:.05,leanY:-.03,tamano:1};
  const actors=[];
  addTablePawn(actors,pawn,'hero',1,portraits.hero,'bran',0,true);
  const [flag,coin]=actors,f=flag.flag,face=coin.pawnFace,results=[];
  function sample(at,items){
    flag.cuts.length=0;
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#304038';ctx.fillRect(0,0,64,64);
    ctx.translate(32,32);ctx.scale(5,5);ctx.translate(-at.x,-at.y);
    for(const item of orderTableScene([...items]))item.draw();
    ctx.restore();
    return Array.from(ctx.getImageData(31,31,3,3).data);
  }
  function check(label,at,item,pawnInFront){
    const both=sample(at,[...actors,item]),onlyPawn=sample(at,actors),onlyObject=sample(at,[item]);
    const difference=reference=>both.reduce((sum,v,i)=>sum+Math.abs(v-reference[i]),0);
    results.push({label,front:difference(pawnInFront?onlyPawn:onlyObject),back:difference(pawnInFront?onlyObject:onlyPawn)});
  }
  function centerAt(at,z){
    const p=ground(at.x,at.y+z*view.tile*view.lift);
    return vec(p.x,p.y,z);
  }
  const piece=flatCard('axe');
  function card(at,z){
    const pos=centerAt(at,z);piece.body.position.copy(pos);
    piece.body.quaternion.setFromEuler(.02,0,view.portrait?-Math.PI/2:0);
    return {slab:piece,depth:project(pos.x,pos.y).y+z*view.tile*view.lift,draw:()=>drawTablePiece(piece)};
  }
  for(const front of [true,false]){
    const at={x:face.o.x+view.tile*.10,y:face.o.y+(front?.22:-.36)*view.tile};
    const z=pawn.z+(front?-.18:.32);
    check('hacha '+(front?'debajo':'encima'),at,card(at,z),front);
    const pos=centerAt(at,z),size=dieSize(6),q=placedAttitude(6,4,view.portrait),m=shapeOf(6,'ivory',4,q,pos,size);
    const die={diePose:m,sides:6,radius:size,depth:project(pos.x,pos.y).y+z*view.tile*view.lift,
      draw:()=>paintDieAt(ctx,m,q,at,size*view.tile)};
    check('d6 '+(front?'debajo':'encima'),at,die,front);
  }
  // Una sola carta corta el mástil en dos, con la punta delante y el pie detrás.
  const mast=v=>({x:f.x-Math.sin(f.lean)*v*f.dim*f.height,y:f.y+Math.cos(f.lean)*v*f.dim*f.height});
  const z=f.z+.42*f.dim*f.height/(view.tile*view.lift);
  const across=card(mast(-.42),z);
  check('base del mástil',mast(-.28),across,false);
  check('punta del mástil',mast(-.56),across,true);
  return results;
}
test('Dados, tablillas, peanas y mástil se ocultan según su altura en horizontal y vertical',async()=>{
  const browser=await chromium.launch();
  try{
    for(const viewport of [{width:1240,height:900},{width:390,height:844}]){
      const page=await browser.newPage({viewport,hasTouch:viewport.width===390}),errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route(url,async route=>{
        const response=await route.fetch(),html=await response.text(),hook='window.render_game_to_text=summary;';
        assert.ok(html.includes(hook));
        await route.fulfill({response,body:html.replace(hook,()=>hook+'window.probeCard='+probeCard.toString()+';window.probePawn='+probePawn.toString()+';')});
      });
      await page.goto(url);
      await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(render_game_to_text()).direccion.actores?.length);
      const samples=await page.evaluate(()=>window.probeCard());
      for(const s of samples){
        const [front,back]=s.above?[s.dieError,s.cardError]:[s.cardError,s.dieError];
        assert.ok(front<back*.15,JSON.stringify({viewport,...s}));
      }
      for(const s of await page.evaluate(()=>window.probePawn()))assert.ok(s.front<s.back*.16,JSON.stringify({viewport,...s}));
      assert.deepEqual(errors,[]);await page.close();
    }
  }finally{await browser.close();}
});
