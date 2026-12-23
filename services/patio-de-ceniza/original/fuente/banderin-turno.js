// Tela, remates y asta comparten una sola textura del banderín.
const turnFlagBounds={x:-.064,y:-.714,w:.468,h:.777};
const turnFlag=(()=>{
  const tile=document.createElement('canvas'),b=turnFlagBounds,density=768;
  tile.width=Math.ceil(b.w*density);tile.height=Math.ceil(b.h*density);
  const g=tile.getContext('2d');
  g.setTransform(tile.width/b.w,0,0,tile.height/b.h,-b.x*tile.width/b.w,-b.y*tile.height/b.h);

  const brass=g.createLinearGradient(-.024,0,.027,0);
  brass.addColorStop(0,'#3c2a20');brass.addColorStop(.23,'#775434');
  brass.addColorStop(.53,'#e6c687');brass.addColorStop(.68,'#b28a55');brass.addColorStop(1,'#513720');
  g.fillStyle='#35251c';g.fillRect(-.021,-.657,.045,.687);
  g.fillStyle=brass;g.fillRect(-.017,-.651,.036,.678);
  line(g,-.003,-.647,-.003,.022,'#f4d49b9c',.006);

  const pin=g.createRadialGradient(-.009,-.675,.006,.002,-.662,.035);
  pin.addColorStop(0,'#f8df9e');pin.addColorStop(.5,'#c69e62');pin.addColorStop(1,'#543924');
  g.fillStyle='#38271e';g.beginPath();g.ellipse(.002,-.661,.035,.038,0,0,tau);g.fill();
  g.fillStyle=pin;g.beginPath();g.ellipse(.002,-.663,.030,.032,0,0,tau);g.fill();
  g.fillStyle=brass;g.fillRect(-.024,-.635,.050,.014);

  const cloth=new Path2D('M.017 -.609 C.107 -.626 .232 -.611 .358 -.559 L.297 -.496 L.346 -.413 C.229 -.449 .111 -.469 .017 -.423 Z');
  const silk=g.createLinearGradient(.010,-.609,.349,-.430);
  silk.addColorStop(0,'#4c3027');silk.addColorStop(.22,'#8b5944');silk.addColorStop(.44,'#ba815d');
  silk.addColorStop(.67,'#825544');silk.addColorStop(.85,'#71483a');silk.addColorStop(1,'#4f3127');
  g.strokeStyle='#32221b';g.lineWidth=.019;g.lineJoin='round';g.stroke(cloth);
  g.fillStyle=silk;g.fill(cloth);
  g.save();g.clip(cloth);
  const fold=g.createLinearGradient(0,-.568,0,-.511);
  fold.addColorStop(0,'#efba762b');fold.addColorStop(.56,'#e7aa6a1c');fold.addColorStop(1,'#38221b3b');
  g.fillStyle=fold;
  g.fill(new Path2D('M.014 -.567 C.137 -.600 .243 -.556 .351 -.526 L.332 -.484 C.218 -.522 .131 -.537 .014 -.503 Z'));
  for(let i=0;i<340;i++){
    const grain=Math.sin(i*36.45)*94683;
    const x=.018+.36*(grain-Math.floor(grain)),y=-.632+.235*((i*.6180339887499)%1);
    line(g,x,y,x+.013+(i%7)*.0013,y+.003,i%3?'#fff0b71c':'#42231d27',.0018);
  }
  const seams=new Path2D('M.037 -.594 C.142 -.602 .238 -.591 .331 -.553 M.038 -.443 C.150 -.478 .266 -.443 .322 -.434');
  g.strokeStyle='#5d3527';g.lineWidth=.020;g.stroke(seams);
  g.strokeStyle='#ddba81';g.lineWidth=.010;g.setLineDash([.013,.006]);g.stroke(seams);
  g.restore();

  g.fillStyle=brass;g.fillRect(.010,-.614,.023,.193);
  g.fillStyle='#3e2b21';g.beginPath();g.ellipse(.004,.021,.052,.020,0,0,tau);g.fill();
  g.fillStyle=brass;g.beginPath();g.ellipse(.004,.016,.047,.016,0,0,tau);g.fill();
  return tile;
})();

function turnFlagPlacement(face,size,projectScreen=screenPoint,zoom=tableMagnification()){
  const {o,b,up}=face,bounds=turnFlagBounds;
  const dim=view.tile*Math.max(.63,size),center=projectScreen(o);
  const side=center.x+.54*dim*zoom>view.w-8?-1:1;
  const backY=o.y-.34*b.y;
  const top=projectScreen({x:o.x,y:backY+bounds.y*dim}).y;
  // El ajuste superior desplaza la montura por el eje central de la peana.
  const shift=clamp((32-top)/(.54*dim*zoom),0,1);
  const depth=mix(-.34,.16,shift),x=o.x+b.x*depth,y=o.y+b.y*depth;
  const height=clamp((projectScreen({x,y}).y-25)/(-bounds.y*dim*zoom),.70,1);
  const lean=clamp(up.x/(view.tile*size)*.62,-.16,.16);
  return {x,y,z:o.z+b.z*depth,dim,height,side,lean};
}
function drawTurnFlag({x,y,dim,height,side,lean},cuts=[]){
  const bounds=turnFlagBounds;
  ctx.save();
  for(const cut of cuts){
    ctx.beginPath();ctx.rect(x-dim,y-dim,dim*2,dim*2);
    cut.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
    ctx.clip('evenodd');
  }
  ctx.translate(x,y);ctx.rotate(lean);ctx.scale(side,height);
  ctx.drawImage(turnFlag,bounds.x*dim,bounds.y*dim,bounds.w*dim,bounds.h*dim);
  ctx.restore();
}
