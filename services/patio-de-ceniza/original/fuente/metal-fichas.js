// Peanas compartidas por la mesa de Bran y la de dirección.
const medallionArt=new WeakMap();
function portraitMedallion(img,vertical=.5,artKey){
  const face=document.createElement('canvas');face.width=face.height=384;
  const side=Math.min(img.width,img.height);
  face.getContext('2d').drawImage(img,(img.width-side)/2,(img.height-side)*vertical,side,side,0,0,384,384);
  if(artKey)medallionArt.set(face,artKey);
  return face;
}
function line(g,x1,y1,x2,y2,color,width=1){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
}
const tau=2*Math.PI,segments=64;
const circle=Array.from({length:segments+1},(_,i)=>({x:Math.cos(i*tau/segments),y:Math.sin(i*tau/segments)}));
const coinProfile=[[.005,.94],[.03,1],[.10,1],[.122,1.018],[.155,.99]];
const coinRings=coinProfile.map(()=>new Float64Array((segments+1)*2));
const coinSideColors={};
for(const [role,base] of [['hero',[166,130,75]],['foe',[139,79,62]]]){
  coinSideColors[role]=[.66,1,.80,1.4].map((material,band)=>Array.from({length:segments},(_,i)=>{
    const nx=(circle[i].x+circle[i+1].x)/2,ny=(circle[i].y+circle[i+1].y)/2;
    let lit=(.68-.31*nx-.16*ny+.24*Math.max(0,-nx)**7)*material;
    if(band===1)lit*=i%2?1.12:.75;
    return 'rgb('+base.map(v=>Math.min(255,Math.round(v*lit))).join(',')+')';
  }));
}
function transformed(f,z,g=ctx){
  g.transform(f.a.x,f.a.y,f.b.x,f.b.y,f.o.x+f.up.x*z,f.o.y+f.up.y*z);
}
function sidewall(g,bottom,top,colors){
  g.lineWidth=.65;
  for(let i=0;i<segments;i++){
    const n=i*2,x=bottom[n],y=bottom[n+1],qx=bottom[n+2],qy=bottom[n+3],rx=top[n+2],ry=top[n+3];
    if((qx-x)*(ry-y)-(qy-y)*(rx-x)<0)continue;
    g.fillStyle=g.strokeStyle=colors[i];
    g.beginPath();g.moveTo(x,y);g.lineTo(qx,qy);g.lineTo(rx,ry);g.lineTo(top[n],top[n+1]);g.closePath();g.fill();g.stroke();
  }
}
const metalFaces={};
const pawnMark={selected:2,hidden:4};
const bezelInlays=new Map();

function coinInlay(marks){
  if(bezelInlays.has(marks))return bezelInlays.get(marks);
  const tile=document.createElement('canvas');tile.width=tile.height=512;
  const g=tile.getContext('2d');g.translate(256,256);g.scale(249,249);

  if(marks&pawnMark.selected){
    // Dos grapas embutidas en el mismo carril que los surcos del metal.
    const clasp=new Path2D('M-.255 .941 Q0 1.021 .255 .941 L.191 .845 Q.122 .862 .080 .858 L0 .786 L-.080 .858 Q-.122 .862 -.191 .845 Z');
    const ridge=new Path2D('M-.201 .931 Q0 .986 .201 .931');
    for(const angle of [-Math.PI/2,Math.PI/2]){
      g.save();g.rotate(angle);
      const brass=g.createLinearGradient(-.18,.80,.16,.99);
      brass.addColorStop(0,'#a58862');brass.addColorStop(.52,'#e1c9a1');brass.addColorStop(1,'#886441');
      g.fillStyle=brass;g.fill(clasp);
      g.strokeStyle='#35241a';g.lineWidth=.028;g.stroke(clasp);
      g.strokeStyle='#f7e4ba';g.lineWidth=.016;g.stroke(ridge);
      g.restore();
    }
  }
  if(marks&pawnMark.hidden){
    const recess=new Path2D('M-.239 -.827 L-.183 -.933 Q0 -.994 .183 -.933 L.239 -.827 L.147 -.747 H-.147 Z');
    g.fillStyle='#29251f';g.fill(recess);g.strokeStyle='#b19b7b';g.lineWidth=.023;g.stroke(recess);
    g.strokeStyle='#eadcc0';g.lineWidth=.023;
    g.stroke(new Path2D('M-.144 -.849 Q0 -.965 .144 -.849 Q0 -.745 -.144 -.849 Z'));
    g.beginPath();g.arc(0,-.849,.027,0,tau);g.stroke();
    line(g,-.113,-.757,.113,-.935,'#29251f',.053);
    line(g,-.113,-.757,.113,-.935,'#eadcc0',.023);
  }

  bezelInlays.set(marks,tile);
  return tile;
}

function makeBezel(enemy){
  const tex=document.createElement('canvas');tex.width=tex.height=512;
  const g=tex.getContext('2d');g.translate(256,256);g.scale(249,249);
  function disc(r,fill){g.fillStyle=fill;g.beginPath();g.arc(0,0,r,0,tau);g.fill();}
  function rim(r,color,width){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(0,0,r,0,tau);g.stroke();}
  const metal=g.createLinearGradient(-.8,-.9,.8,.9);
  const colors=enemy?['#ffdbad','#ae7c60','#633b31','#b98168','#4f3532','#dda17c']:['#ffecb6','#d4b27b','#80603b','#d0b078','#6d5438','#e5ca91'];
  [0,.16,.40,.57,.82,1].forEach((n,i)=>metal.addColorStop(n,colors[i]));
  disc(1,metal);rim(.982,enemy?'#ebc4a4':'#f5dd9d',.014);rim(.927,'#3b322a',.026);
  const rand=i=>(Math.sin(i*78.233)*43758.5453)%1;
  for(let i=0;i<100;i++){
    const a=i*tau/100,x=Math.cos(a),y=Math.sin(a);
    line(g,x*.942,y*.942,x*.963,y*.963,i%2?'#33291d99':'#ffdda1aa',.007);
  }
  for(let i=0;i<130;i++){
    const a=i*2.39996,r=.928+.066*Math.abs(rand(i));
    line(g,r*Math.cos(a),r*Math.sin(a),(r-.007)*Math.cos(a+.007),(r-.007)*Math.sin(a+.007),'#fbdfaa55',.003);
  }
  rim(.905,'#211d19',.025);rim(.881,enemy?'#c8876c':'#e3c186',.022);disc(.864,'#242321');
  return tex;
}
function paintCoinMesh(g,f,role,flash,portrait=portraits[role],marks=0){
  for(let band=0;band<coinProfile.length;band++){
    const [z,width]=coinProfile[band],r=radius*width,ring=coinRings[band];
    const x=f.o.x+f.up.x*z,y=f.o.y+f.up.y*z;
    for(let i=0;i<circle.length;i++){
      const n=circle[i];
      ring[i*2]=x+(f.a.x*n.x+f.b.x*n.y)*r;
      ring[i*2+1]=y+(f.a.y*n.x+f.b.y*n.y)*r;
    }
  }
  const colors=coinSideColors[role];
  for(let band=0;band<colors.length;band++)sidewall(g,coinRings[band],coinRings[band+1],colors[band]);
  g.save();transformed(f,coinProfile.at(-1)[0],g);paintPortraitFace(g,role,flash,portrait,marks);g.restore();
}
function paintPortraitFace(g,role,flash,portrait=portraits[role],marks=0){
  const outer=radius*.99,print=outer*512/498;
  g.drawImage(metalFaces[role],-print,-print,2*print,2*print);
  const inner=outer*.865;
  g.save();g.beginPath();g.arc(0,0,inner,0,tau);g.clip();
  if(portrait)g.drawImage(portrait,-inner,-inner,2*inner,2*inner);
  const glaze=g.createLinearGradient(-inner,-inner,inner,inner);
  glaze.addColorStop(0,'#fff1bc27');glaze.addColorStop(.48,'#fff2cd00');glaze.addColorStop(1,'#0e0d161d');
  g.fillStyle=glaze;g.fillRect(-inner,-inner,2*inner,2*inner);
  if(flash && damageAge<.145){g.fillStyle='rgba(255,188,122,'+(.48*(1-damageAge/.145))+')';g.fillRect(-inner,-inner,2*inner,2*inner);}
  g.restore();
  if(marks)g.drawImage(coinInlay(marks),-print,-print,2*print,2*print);
}
