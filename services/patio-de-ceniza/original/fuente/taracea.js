// Texturas e incrustaciones se construyen en coordenadas de la mesa.
const lattice = new Float32Array(256 * 256);
let grainSeed = 147124;
function grainRandom(){
  grainSeed = (Math.imul(grainSeed,1664525)+1013904223)>>>0;
  return grainSeed/4294967296;
}
for(let i=0;i<lattice.length;i++) lattice[i]=grainRandom();
function mineral(x,y){
  const ix=Math.floor(x), iy=Math.floor(y);
  const u=ease(x-ix), v=ease(y-iy);
  const a=(iy&255)*256, b=((iy+1)&255)*256;
  return mix(mix(lattice[a+(ix&255)],lattice[a+((ix+1)&255)],u),
    mix(lattice[b+(ix&255)],lattice[b+((ix+1)&255)],u),v);
}
function surface(w,h,pixel){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d'),img=g.createImageData(w,h);
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
    const col=pixel(x,y);
    img.data[k]=col[0];img.data[k+1]=col[1];img.data[k+2]=col[2];img.data[k+3]=255;
  }
  g.putImageData(img,0,0);return c;
}
let tableTexture;
const slabTextures=new Map();
function walnut(){
  tableTexture ||= surface(940,520,(x,y)=>{
    const warp=mineral(x*.0035,y*.018)*10+7*Math.sin(x*.004+y*.035);
    const band=mineral(x*.009,(y+warp)*.20);
    const fibre=mineral(x*.034,(y+warp)*1.2);
    const wave=Math.sin((y+warp)*.6+band*3);
    const grain=11*band+5*fibre+2*wave+3*grainRandom();
    return [24+grain,21+grain*.81,19+grain*.63];
  });
  return tableTexture;
}
function stone(id){
  if(slabTextures.has(id))return slabTextures.get(id);
  const sx=(id*37)%241,sy=id*23.61,angle=.28+mineral(id,53)*2.3;
  const ca=Math.cos(angle),sa=Math.sin(angle),variant=(id+Math.floor(id/6))%2;
  const texture=surface(144,144,(x,y)=>{
    const u=x*ca+y*sa,v=-x*sa+y*ca;
    const cloud=mineral(x*.025+sx,y*.025+sy);
    const warp=mineral(u*.016+sx,v*.022+sy);
    const fold=v+(warp-.5)*41+12*mineral(u*.05,sy);
    const vfield=mineral(u*.012+sx,fold*.072+sy);
    const vein=Math.exp(-Math.abs(vfield-.52)*75);
    const grit=grainRandom();
    const body=15*cloud+5*mineral(x*.14+sx,y*.14+sy)+6*grit;
    const glint=vein*(5+13*cloud)+(grit>.991?14:0);
    const shift=variant?5:-3;
    return [48+shift+body+glint,66+shift+body+glint*.86,61+shift+body*.98+glint*.71];
  });
  slabTextures.set(id,texture);return texture;
}
function polygon(g,points){
  g.beginPath();g.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1]);
  g.closePath();
}
function chamfer(g,x,y,w,h,cut){
  polygon(g,[[x+cut,y],[x+w-cut,y],[x+w,y+cut],[x+w,y+h-cut],[x+w-cut,y+h],[x+cut,y+h],[x,y+h-cut],[x,y+cut]]);
}
function floorDisc(g,x,y,r,fill){
  g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}
function ring(g,r,color,width){
  g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function compass(g,cx,cy,s){
  // Alternar puntas largas y cortas deja espacio para leer el corte de las losas.
  g.save();g.translate(cx,cy);g.scale(s,s);g.rotate(Math.PI/8);
  floorDisc(g,0,0,.765,'#384840');
  ring(g,.757,'#988964',.012);ring(g,.7,'#b1a17b',.015);
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16;
    g.save();g.rotate(a);line(g,0,-.711,0,i%4===0?-.748:-.73,'#b7a17b',.008);g.restore();
  }
  for(let i=0;i<8;i++){
    g.save();g.rotate(i*Math.PI/4);const r=i%2===0?.682:.51;
    polygon(g,[[0,-r],[-.092,-.17],[0,0]]);g.fillStyle=i%2?'#a17459':'#c2ac7a';g.fill();
    polygon(g,[[0,-r],[0,0],[.092,-.17]]);g.fillStyle=i%2?'#715344':'#7c7456';g.fill();
    // A pale outline on the lit shoulder makes the cut legible at phone scale.
    line(g,0,-r,-.092,-.17,'#dbca9c80',.006);
    g.restore();
  }
  floorDisc(g,0,0,.096,'#594a39');ring(g,.093,'#c5ae79',.014);
  floorDisc(g,0,0,.06,'#a67857');
  g.beginPath();g.arc(0,0,.764,0,Math.PI*2);g.clip();
  g.globalCompositeOperation='soft-light';g.globalAlpha=.81;
  g.drawImage(stone(17),-.77,-.77,1.54,1.54);
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  for(let i=0;i<63;i++){
    const x=mineral(i,87)*1.52-.76,y=mineral(i,229)*1.52-.76;
    const length=.013+mineral(i,43)*.066;
    line(g,x,y,x+length,y-length*.31,i%3?'#f4d4a437':'#26352c55',.003);
  }
  g.restore();
}
function ashSprig(g,x,y,s,flipX,flipY){
  g.save();g.translate(x,y);g.scale(s*flipX,s*flipY);
  // El dibujo de cada esquina parte de un tallo común con hojas lanceoladas.
  const stem=new Path2D('M .055 .055 C .13 .165 .35 .23 .61 .57 M .24 .243 Q .37 .24 .47 .29');
  g.strokeStyle='#373f35';g.lineWidth=.019;g.stroke(stem);
  g.strokeStyle='#acaa86';g.lineWidth=.007;g.stroke(stem);
  const leaves=[
    [.145,.157,-.20,.117],[.195,.207,2.66,.12],[.25,.248,-.28,.147],
    [.306,.3,2.48,.166],[.356,.341,.04,.155],[.423,.396,2.55,.157],
    [.475,.45,.17,.129],[.524,.491,2.47,.109],[.55,.507,.81,.11],
    [.333,.254,-.29,.09],[.393,.262,.31,.085]
  ];
  for(const [u,v,a,len] of leaves){
    g.save();g.translate(u,v);g.rotate(a);g.scale(len,len);
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.39,-.38,1,0);g.quadraticCurveTo(.51,.25,0,0);
    g.fillStyle='#788675';g.fill();g.strokeStyle='#3a493d';g.lineWidth=.038;g.stroke();
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.5,-.05,.93,0);
    g.strokeStyle='#c2b18a';g.lineWidth=.035;g.stroke();g.restore();
  }
  g.restore();
}
function herringbone(g,length,width){
  const count=Math.max(8,Math.round(length/(width*2)));
  const unit=length/count;
  g.fillStyle='#353932';g.fillRect(0,0,length,width);
  for(let i=0;i<count;i++){
    const x=i*unit;
    polygon(g,[[x,0],[x+unit*.51,0],[x+unit,width*.5],[x+unit*.49,width*.5]]);
    g.fillStyle=i%4===0?'#b68a62':'#c6ae86';g.fill();
    polygon(g,[[x+unit*.49,width*.5],[x+unit,width*.5],[x+unit*.51,width],[x,width]]);
    g.fillStyle=i%4===0?'#9c6c4e':'#998e72';g.fill();
    line(g,x,0,x+unit*.5,width*.5,'#30291f',Math.max(.6,width*.075));
  }
}
function drawFrame(g,W,H,s){
  const b=s*.15, edge=s*.068, cut=s*.075;
  g.save();g.shadowColor='#090b09';g.shadowBlur=Math.max(8,s*.12);g.shadowOffsetY=edge*1.3;
  chamfer(g,-b,-b,W+2*b,H+2*b+edge,cut);g.fillStyle='#33291f';g.fill();g.restore();
  chamfer(g,-b,-b,W+2*b,H+2*b,cut);g.save();g.clip();
  g.drawImage(walnut(),-b,-b,W+2*b,H+2*b);
  const rim=g.createLinearGradient(0,-b,W*.58,H);
  rim.addColorStop(0,'#a9825155');rim.addColorStop(.44,'#65442c70');rim.addColorStop(1,'#88664380');
  g.fillStyle=rim;g.fillRect(-b,-b,W+2*b,H+2*b);
  g.strokeStyle='#af956d';g.lineWidth=s*.009;chamfer(g,-b+2,-b+2,W+2*b-4,H+2*b-4,cut);g.stroke();
  const inset=b*.68, strip=b*.33;
  for(const [x,y,length,rot] of [[0,-inset,W,0],[W+inset,0,H,Math.PI/2],[W,H+inset,W,Math.PI],[-inset,H,H,-Math.PI/2]]){
    g.save();g.translate(x,y);g.rotate(rot);herringbone(g,length,strip);g.restore();
  }
  for(const [x,y] of [[-b*.54,-b*.54],[W+b*.54,-b*.54],[W+b*.54,H+b*.54],[-b*.54,H+b*.54]]){
    g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle='#3e3930';g.fillRect(-b*.29,-b*.29,b*.58,b*.58);
    g.strokeStyle='#b4a07c';g.lineWidth=1;g.strokeRect(-b*.29,-b*.29,b*.58,b*.58);floorDisc(g,0,0,b*.12,'#b7a079');g.restore();
  }
  g.restore();
  g.strokeStyle='#cfb892';g.lineWidth=Math.max(1,s*.011);g.strokeRect(-s*.026,-s*.026,W+s*.052,H+s*.052);
}
function paintWalnutField(g,w,h){
  g.drawImage(walnut(),0,0,w,h);
  const pool=g.createRadialGradient(w*.44,h*.36,0,w*.48,h*.53,Math.max(w*.65,h*.78));
  pool.addColorStop(0,'#9c795a24');pool.addColorStop(.65,'#191a1717');pool.addColorStop(1,'#0e1112c9');
  g.fillStyle=pool;g.fillRect(0,0,w,h);
}
let deskWalnut=null;
// Una sola tabla en coordenadas de la mesa, incluida la superficie que se
// descubre al alejar la cámara. La iluminación también permanece en ese plano.
function paintDirectedTable(g){
  const {w,height:h,tile}=view;
  const bounds=partidaDirigida?bancoDados.workspace():{left:0,top:0,right:w,bottom:h};
  const cx=(bounds.left+bounds.right)/2,cy=(bounds.top+bounds.bottom)/2;
  // La ficha queda dentro de la mesa. Sólo el cajón abierto puede sobresalir.
  const margin=Math.max(tile*1.65,weaponMat.offsetHeight*(view.deskScale||1));
  const minZoom=masterPrototype?.52:1;
  const coverW=Math.max(w/minZoom,bounds.right-bounds.left)+2*margin;
  const coverH=Math.max(h/minZoom,bounds.bottom-bounds.top)+2*margin;
  const scale=Math.max(coverW/deskWalnut.width,coverH/(deskWalnut.height*view.q));
  const width=deskWalnut.width*scale,height=deskWalnut.height*scale*view.q;
  const x=cx-width/2,y=cy-height/2;
  g.drawImage(deskWalnut,x,y,width,height);
  const wax=g.createRadialGradient(cx-width*.08,cy-height*.14,0,cx,cy,Math.hypot(width,height)*.53);
  wax.addColorStop(0,'#1b1d1c57');wax.addColorStop(.48,'#181b1b74');wax.addColorStop(1,'#101315b0');
  g.fillStyle=wax;g.fillRect(x,y,width,height);
}
function paintJoineryStock(g,x,y,w,h){
  // Cortes de la misma tabla, a escala del canto, con la fibra en su eje largo.
  const stock=deskWalnut,k=3.6/(view.deskScale||1);
  const sw=Math.min(stock.width*.94,Math.max(10,w*k)),sh=Math.min(stock.height*.62,Math.max(8,h*k));
  g.drawImage(stock,stock.width*.49-sw*.45,stock.height*.45-sh*.4,sw,sh,x,y,w,h);
}
// La marquetería se compone una vez. Sólo una nueva orientación o escala de detalle exige repintarla.
const tiledFloor=document.createElement('canvas');
let floorView=null,tableFieldSize='';
function paintFloor(){
  const {w,height:h,left,top,tile:s,q,cols,rows}=view;
  if(!fitTable){paintWalnutField(layer,w,h);paintTiles(layer,left,top,s);return;}
  if(!backdrop.isConnected){
    backdrop.setAttribute('aria-hidden','true');
    backdrop.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1';
    canvas.before(backdrop);
  }
  const fieldW=Math.max(1,Math.min(1280,Math.round(w*.8))),fieldH=Math.max(1,Math.round(fieldW*h/w));
  const fieldSize=[fieldW,fieldH,w,h,s,Boolean(deskWalnut)].join('/');
  if(fieldSize!==tableFieldSize){
    backdrop.width=fieldW;backdrop.height=fieldH;
    if(deskWalnut){
      layer.save();layer.scale(fieldW/w,fieldH/h);paintDirectedTable(layer);layer.restore();
    }else paintWalnutField(layer,fieldW,fieldH);
    tableFieldSize=fieldSize;
  }
  const demand=s*Math.min(devicePixelRatio||1,2);
  const detail=demand<=128?128:demand<=256?256:demand<=384?384:512;
  const tile=partidaDirigida?Math.min(detail,Math.floor(Math.sqrt(4300000/((cols+1)*(rows+1))))):detail;
  const pad=Math.ceil(tile*.50),stamp=[tile,cols,rows,view.portrait,q,partidaDirigida?cartografiaDirigida.version:0,partidaDirigida?utilesCanvas.version:0].join('/');
  if(floorView?.stamp!==stamp){
    tiledFloor.width=Math.ceil(cols*tile+2*pad);tiledFloor.height=Math.ceil(rows*tile*q+2*pad);
    paintTiles(tiledFloor.getContext('2d'),pad,pad,tile);
  }
  const k=s/tile,x=left-pad*k,y=top-pad*k;
  floorView={stamp,k,x,y};
}
function paintTiles(layer,left,top,s){
  const worldWidth=columns,worldHeight=view.portrait?view.cols:view.rows;
  const {q,cols,rows}=view,W=cols*s,H=rows*s;
  layer.save();layer.translate(left,top);layer.scale(1,q);drawFrame(layer,W,H,s);
  layer.fillStyle='#302f29';layer.fillRect(0,0,W,H);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const id=view.portrait?(worldWidth-1-r)+(worldHeight-1-c)*worldWidth:r*worldWidth+c;
    layer.drawImage(stone(partidaDirigida?id%48:id),c*s,r*s,s,s);
    const sheen=layer.createLinearGradient(c*s,r*s,(c+1)*s,(r+1)*s);
    sheen.addColorStop(0,'#eed7a414');sheen.addColorStop(1,'#151e201a');
    layer.fillStyle=sheen;layer.fillRect(c*s,r*s,s,s);
  }
  // La lámina y todo lo que lleva encima se componen a la resolución de la cámara.
  if(partidaDirigida&&cartografiaDirigida.ilustrado){layer.restore();return;}
  for(const [x,y,dx,dy] of [[0,0,1,1],[W,0,-1,1],[W,H,-1,-1],[0,H,1,-1]])
    ashSprig(layer,x,y,s,dx,dy);
  compass(layer,W/2,H/2,s);
  // Traverse the finished inlay with the same joints as the slabs underneath it.
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const x=c*s,y=r*s,chip=.018*s*(1+mineral(c+10,r+2));
    line(layer,x,y,x+s,y,'#282e2b',Math.max(1.7,s*.019));
    line(layer,x,y,x,y+s,'#28302c',Math.max(1.7,s*.019));
    line(layer,x+chip,y+s*.018,x+s-chip,y+s*.018,'#d8d4b550',Math.max(.7,s*.008));
    line(layer,x+s*.014,y+chip,x+s*.014,y+s-chip,'#ced1b43f',Math.max(.65,s*.007));
    polygon(layer,[[x,y],[x+chip*1.8,y],[x+chip*.61,y+chip*.39],[x,y+chip*1.2]]);
    layer.fillStyle='#3a3d34';layer.fill();
  }
  if(partidaDirigida)cartografiaDirigida.relieve(layer,s);
  layer.restore();
}
