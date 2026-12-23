// Cada cara tiene coordenadas propias. La veta y la talla giran con la pieza.
const surfaces = {}, faceArt = new Map(), faceSize=256;
const neutralGlint=[112,112,112],garnetGlint=[144,78,61];
const finishMetal = {
  ivory: [222,201,159], jade: [107,169,137], steel: [163,179,186], rust: [194,126,85],
  amber:[222,151,68], lapis:[98,135,167], obsidian:[113,102,116], carnelian:[190,96,65],
  critical:[162,47,38]
};
async function loadDieArt(){
  const art=Object.entries(assets.dice);
  await Promise.all(art.map(async ([key,url])=>{surfaces[key]=await readImage(url);}));
}
// Se preparan el troquel y las texturas de todas las caras antes de que se pueda
// sacar un dado del encaje, incluidos los valores que no se ven al empezar.
function prepareTableDice(){
  const profiles=[[8,'jade'],[6,'ivory'],[4,'rust'],[6,'steel'],[8,'steel'],[8,'rust'],[6,'rust']];
  profiles.push([4,'critical'],[6,'critical'],[8,'critical']);
  for(const [sides,finish] of profiles){
    if(!surfaces[finish])continue;
    const mesh=dieShapes.get(sides);mesh.skin||=roundedHull(mesh,sides);
    for(let face=0;face<mesh.faces.length;face++)faceTexture(sides,face,finish);
  }
}
function unit(v){const result=v.clone();result.normalize();return result;}
function roundedHull(mesh,sides){
  const bevel=sides===6?.138:sides===4?.10:.102, core=1-bevel, patches=[],edges=new Map();
  const rim=mesh.vertices.map(()=>[]);
  function shell(id,n){return mesh.vertices[id].scale(core).vadd(n.scale(bevel));}
  function patch(ids,n,face=-1){patches.push({points:ids,n,face});}
  mesh.faces.forEach((ids,i)=>{
    const n=mesh.normals[i];patch(ids.map(id=>shell(id,n)),n,i);
    ids.forEach((a,j)=>{
      const b=ids[(j+1)%ids.length],key=[Math.min(a,b),Math.max(a,b)].join('/');
      if(!edges.has(key))edges.set(key,{a,b,normals:[]});edges.get(key).normals.push(n);
    });
  });
  for(const {a,b,normals:[left,right]} of edges.values()){
    let prev=left;
    for(let j=0;j<=4;j++){
      const t=j/4,n=unit(left.scale(1-t).vadd(right.scale(t)));
      rim[a].push(n);rim[b].push(n);
      if(j)patch([shell(a,prev),shell(b,prev),shell(b,n),shell(a,n)],unit(prev.vadd(n)));
      prev=n;
    }
  }
  rim.forEach((normals,i)=>{
    const pole=unit(mesh.vertices[i]),u=unit(pole.cross(Math.abs(pole.z)<.85?up:vec(0,1,0))),v=pole.cross(u);
    const sorted=normals.filter((n,j)=>normals.findIndex(k=>k.almostEquals(n,.0001))===j)
      .sort((a,b)=>Math.atan2(a.dot(v),a.dot(u))-Math.atan2(b.dot(v),b.dot(u)));
    sorted.forEach((n,j)=>{
      const next=sorted[(j+1)%sorted.length];
      patch([shell(i,pole),shell(i,n),shell(i,next)],unit(pole.vadd(n).vadd(next)));
    });
  });
  return patches;
}
function trace(g,points){
  g.beginPath();points.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();
}
function inkNumber(g,label,x,y,size){
  g.save();g.translate(x,y);
  g.font='bold '+size+'px Cambria, Georgia, serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  const y0=size*.055;
  g.fillStyle='#ebcf98';g.fillText(label,0,y0+2);
  g.lineWidth=Math.max(2,size*.065);g.strokeStyle='#302318';g.strokeText(label,0,y0);
  const metal=g.createLinearGradient(0,-size*.45,0,size*.47);
  metal.addColorStop(0,'#fff6dd');metal.addColorStop(.55,'#f9e0aa');metal.addColorStop(1,'#ebc482');
  g.fillStyle=metal;g.fillText(label,0,y0);
  if(label==='6'||label==='9'){
    const text=g.measureText(label),underlineX=(g.measureText(label[0]).width-text.width)/2;
    const y=y0+text.actualBoundingBoxDescent+size*.085;
    g.beginPath();g.moveTo(underlineX-size*.14,y);g.lineTo(underlineX+size*.14,y);g.lineCap='round';
    g.strokeStyle='#302318';g.lineWidth=size*.069;g.stroke();
    g.strokeStyle='#ffdf9c';g.lineWidth=size*.041;g.stroke();
  }
  g.restore();
}
const pips=[[],[[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],[[-1,-1],[-1,1],[1,-1],[1,1]],
  [[-1,-1],[-1,1],[0,0],[1,-1],[1,1]],[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]];
function pip(g,x,y,r,gilded=false){
  const lip=g.createLinearGradient(x-r,y-r,x+r,y+r);
  lip.addColorStop(0,'#9f8053');lip.addColorStop(.5,'#907348');lip.addColorStop(1,'#fff3ce');
  g.fillStyle=lip;g.beginPath();g.arc(x,y,r+2.1,0,tau);g.fill();
  const well=g.createRadialGradient(x-r*.34,y-r*.42,0,x,y,r);
  well.addColorStop(0,gilded?'#fff2cc':'#271e19');well.addColorStop(.66,gilded?'#e9c286':'#36291e');well.addColorStop(1,gilded?'#a67445':'#5b432c');
  g.fillStyle=well;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
}
const triangleUV=[{x:1,y:1},{x:0,y:1},{x:.5,y:0}];
const squareUV=[{x:1,y:1},{x:0,y:1},{x:0,y:0},{x:1,y:0}];
function faceUV(mesh,face){
  return mesh.layouts?.[face].uv||(mesh.faces[face].length===4?squareUV:triangleUV);
}
function faceTexture(sides,face,finish,marks='normal'){
  const key=[sides,face,finish,marks].join(':');
  if(faceArt.has(key))return faceArt.get(key);
  const T=faceSize,t=document.createElement('canvas');t.width=t.height=T;const g=t.getContext('2d');
  const img=surfaces[finish],critical=finish==='critical';
  if(critical){
    g.save();g.translate(T/2,T/2);g.rotate((face%4)*Math.PI/2);
    g.drawImage(img,-T/2,-T/2,T,T);g.restore();
  }else g.drawImage(img,(face*47)%128,(face*31)%112,img.width-140,img.height-130,0,0,T,T);
  const mesh=dieShapes.get(sides),val=mesh.values[face],c=T/2;
  if(critical){
    mesh.garnetCuts??=[];
    mesh.garnetCuts[face]??=garnetCrown(mesh,face);
  }
  if(marks==='presion'){
    g.fillStyle=finish==='jade'?'#243a2f66':'#68281a8c';g.fillRect(0,0,T,T);
    g.strokeStyle='#c39e69';g.lineWidth=4;g.strokeRect(11,11,T-22,T-22);
    g.strokeStyle='#33291e';g.lineWidth=2;g.strokeRect(17,17,T-34,T-34);
    for(const x of [25,T-25])for(const y of [25,T-25]){
      g.fillStyle='#e4c18c';g.beginPath();g.arc(x,y,3,0,tau);g.fill();
    }
  }else{
    const pts=faceUV(mesh,face).map(p=>({x:p.x*T,y:p.y*T}));
    const cy=pts.reduce((sum,v)=>sum+v.y,0)/pts.length;
    if(critical){
      if(sides===8&&surfaces.garnetFracture)g.drawImage(surfaces.garnetFracture,0,0);
    }
    else if(sides===6){g.strokeStyle='#ac88554f';g.lineWidth=1.7;g.strokeRect(8,8,T-16,T-16);}
    else{
      for(const [k,col,w] of [[.9,'#2f3228',3],[.87,'#e0bf7d',1.9]]){
        trace(g,pts.map(v=>({x:mix(c,v.x,k),y:mix(cy,v.y,k)})));g.strokeStyle=col;g.lineWidth=w;g.stroke();
      }
      if(sides!==4){
        for(const p of pts){const x=mix(c,p.x,.69),y=mix(cy,p.y,.69);g.fillStyle='#e9ce8c';g.beginPath();g.arc(x,y,2.6,0,tau);g.fill();}
      }
    }
    if(sides===6){for(const [x,y] of pips[val])pip(g,c+x*65,c+y*65,val===1?28:19,critical);}
    else faceNumerals(g,sides,mesh,face,marks,pts,{x:c,y:cy});
  }
  faceArt.set(key,t);return t;
}
function faceMatrix(points,uv){
  const [a,b,c]=points,[u,v,w]=uv;
  const ux=v.x-u.x,uy=v.y-u.y,vx=w.x-u.x,vy=w.y-u.y,det=ux*vy-vx*uy;
  const ex={x:((b.x-a.x)*vy-(c.x-a.x)*uy)/det,y:((b.y-a.y)*vy-(c.y-a.y)*uy)/det};
  const ey={x:((c.x-a.x)*ux-(b.x-a.x)*vx)/det,y:((c.y-a.y)*ux-(b.y-a.y)*vx)/det};
  return {ex,ey,top:{x:a.x-u.x*ex.x-u.y*ey.x,y:a.y-u.x*ex.y-u.y*ey.y}};
}
const numeralStamps=new Map();
function numeralStamp(label){
  if(numeralStamps.has(label))return numeralStamps.get(label);
  const tile=document.createElement('canvas');tile.width=label.length===1?110:192;tile.height=154;
  const ctx=tile.getContext('2d',{willReadFrequently:true});
  inkNumber(ctx,label,tile.width/2,tile.height/2,128);
  const pixels=ctx.getImageData(0,0,tile.width,tile.height).data;
  let left=tile.width,right=0,top=tile.height,bottom=0;
  for(let y=0;y<tile.height;y++)for(let x=0;x<tile.width;x++){
    if(!pixels[(y*tile.width+x)*4+3])continue;
    left=Math.min(left,x);right=Math.max(right,x+1);top=Math.min(top,y);bottom=Math.max(bottom,y+1);
  }
  const stamp={tile,cx:(left+right)/2,cy:(top+bottom)/2,hw:(right-left)/2,hh:(bottom-top)/2};
  numeralStamps.set(label,stamp);return stamp;
}
function engravingArea(polygon,anchor){
  const edges=polygon.map((a,i)=>{
    const b=polygon[(i+1)%polygon.length],nx=a.y-b.y,ny=b.x-a.x;
    const gap=Math.abs(nx*(anchor.x-a.x)+ny*(anchor.y-a.y));
    return {nx,ny,gap};
  });
  return {anchor,edges};
}
function faceAreas(poly,center,sides){
  const towards=(a,b,k)=>({x:mix(a.x,b.x,k),y:mix(a.y,b.y,k)});
  const inset=poly.map(p=>towards(center,p,.85));
  return sides===4?inset.map((p,i)=>{
    const cell=[p,towards(p,inset[(i+1)%3],.5),center,towards(p,inset[(i+2)%3],.5)];
    return engravingArea(cell,towards(center,poly[i],.43));
  }):[engravingArea(inset,center)];
}
function stampNumeral(g,label,area,em,radians,aspect){
  const c=Math.cos(radians),s=Math.sin(radians);
  const axes=[c,s*aspect,-s,c*aspect];
  const {tile,cx,cy,hw,hh}=numeralStamp(label);
  let scale=em/128;
  for(const {nx,ny,gap} of area.edges){
    const extent=hw*Math.abs(nx*axes[0]+ny*axes[1])+hh*Math.abs(nx*axes[2]+ny*axes[3]);
    if(extent>0)scale=Math.min(scale,gap/extent);
  }
  g.save();g.transform(...axes,area.anchor.x,area.anchor.y);
  g.drawImage(tile,-cx*scale,-cy*scale,tile.width*scale,tile.height*scale);g.restore();
}
function faceNumerals(g,sides,mesh,face,marks,poly,center){
  const ids=mesh.faces[face],areas=faceAreas(poly,center,sides),aspect=mesh.layouts?.[face].aspect||2/Math.sqrt(3);
  if(sides===4){
    areas.forEach((area,i)=>{
      const vertex=poly[i],angle=Math.atan2(vertex.x-center.x,(center.y-vertex.y)/aspect);
      stampNumeral(g,String(ids[i]+1),area,84,angle,aspect);
    });
    return;
  }
  const value=mesh.values[face],label=marks==='tens'?String(value*10).padStart(2,'0'):String(value);
  const em=sides===10?(label.length===2?118:140):sides===12?154:label.length===2?126:173;
  // En el dado de decenas de Chessex Germany el cero final mira al polo.
  // La pareja de cifras ocupa la diagonal larga de la cometa.
  stampNumeral(g,label,areas[0],em,marks==='tens'?-Math.PI/2:0,aspect);
}
// La talla rodea la zona de lectura. Cada faceta comparte la veta de la cara,
// pero su inclinación determina cuándo recoge luz durante la tirada.
function garnetCrown(mesh,face){
  const uv=faceUV(mesh,face),vertices=mesh.faces[face].map(id=>mesh.vertices[id]);
  const center={x:.5,y:uv.reduce((sum,p)=>sum+p.y,0)/uv.length},middle=faceCenter(mesh,face);
  const inset=uv.length===4?.80:.87,cut=.14;
  const between=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
  const edges=uv.map((a,i)=>{
    const b=uv[(i+1)%uv.length];
    return {a,b,mid:between(a,b,.5),left:between(center,between(a,b,cut),inset),
      right:between(center,between(a,b,1-cut),inset)};
  });
  const facets=[];
  function facet(a,b,c,tilt){
    const path=new Path2D();path.moveTo(a.x,a.y);path.lineTo(b.x,b.y);path.lineTo(c.x,c.y);path.closePath();
    facets.push({path,normal:unit(mesh.normals[face].vadd(tilt))});
  }
  edges.forEach((e,i)=>{
    const a=vertices[i],b=vertices[(i+1)%vertices.length];
    const outward=unit(a.vadd(b).scale(.5).vsub(middle)),along=unit(b.vsub(a)).scale(.34);
    facet(e.a,e.mid,e.left,outward.scale(.54).vsub(along));
    facet(e.mid,e.right,e.left,outward.scale(.31));
    facet(e.mid,e.b,e.right,outward.scale(.54).vadd(along));
    facet(e.a,e.left,edges[(i+edges.length-1)%edges.length].right,unit(a.vsub(middle)).scale(.48));
  });
  return facets;
}
function lightGarnet(g,mesh,face,light,half){
  const normal=mesh.normals[face],direct=normal.dot(light),gleam=Math.max(0,normal.dot(half))**13;
  for(const facet of mesh.garnetCuts[face]){
    const diffuse=facet.normal.dot(light)-direct,shine=Math.max(0,facet.normal.dot(half))**13-gleam;
    const contrast=diffuse*.57+shine*.48;
    if(Math.abs(contrast)<.018)continue;
    g.fillStyle=contrast>0?'rgba(255,116,69,'+Math.min(.48,contrast)+')':'rgba(48,2,15,'+Math.min(.65,-contrast)+')';
    g.fill(facet.path);
  }
}
function trimFaceAbove(points,z){
  const result=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    if(a.z>=z)result.push(a);
    if((a.z<z)===(b.z<z))continue;
    const point=vec(0,0,0);
    a.lerp(b,(z-a.z)/(b.z-a.z),point);
    result.push(point);
  }
  return result;
}
function drawPoly(g,sides,q,size,cx,cy,finish,projectPoint,eye,marks='normal',above=null){
  const mesh=dieShapes.get(sides);mesh.skin ||= roundedHull(mesh,sides);
  const right=Math.abs(eye.x)>.01?vec(0,1,0):vec(1,0,0);
  const keyLight=unit(up.scale(.94).vadd(right.scale(-.51)).vadd(eye.scale(.08)));
  const half=unit(eye.vadd(keyLight)),metal=finishMetal[finish];
  const inverse=finish==='critical'?q.conjugate():null;
  const stoneLight=inverse?.vmult(keyLight),stoneHalf=inverse?.vmult(half),glint=inverse?garnetGlint:neutralGlint;
  g.save();g.translate(cx,cy);g.lineJoin='round';
  for(const patch of mesh.skin){
    const n=q.vmult(patch.n);if(n.dot(eye)<.006)continue;
    const world=patch.points.map(v=>q.vmult(v));
    const visible=above==null?world:trimFaceAbove(world,above);
    if(visible.length<3)continue;
    const pts=visible.map(projectPoint),lambert=n.dot(keyLight),spec=Math.max(0,n.dot(half));
    if(patch.face<0){
      const shine=spec**15,level=.36+Math.max(0,lambert)*.62+Math.max(0,-lambert)*.12;
      g.fillStyle='rgb('+metal.map((v,i)=>Math.round(Math.min(255,v*level+shine*glint[i]))).join(',')+')';
      trace(g,pts);g.fill();g.strokeStyle=g.fillStyle;g.lineWidth=Math.min(.53,size*.018);g.stroke();
    }else{
      const map=faceMatrix(visible===world?pts:world.map(projectPoint),faceUV(mesh,patch.face));
      const tex=faceTexture(sides,patch.face,finish,marks);
      g.save();trace(g,pts);g.clip();
      g.save();g.transform(map.ex.x/tex.width,map.ex.y/tex.width,map.ey.x/tex.height,map.ey.y/tex.height,map.top.x,map.top.y);
      g.drawImage(tex,0,0);
      if(stoneLight){
        g.scale(tex.width,tex.height);
        lightGarnet(g,mesh,patch.face,stoneLight,stoneHalf);
      }
      g.restore();
      const shadow=clamp(.39-.35*lambert,.025,.51);
      g.fillStyle='rgba(16,22,19,'+shadow+')';g.fillRect(-size,-size,2*size,2*size);
      const gloss=spec**(finish==='ivory'?10:20)*(finish==='ivory'?.14:.28);
      if(gloss>.002){g.fillStyle='rgba(255,246,210,'+gloss+')';g.fillRect(-size,-size,2*size,2*size);}
      g.restore();
    }
  }
  g.restore();
}
function placedAttitude(sides,value,portrait=false,marks='normal'){
  if(sides!==6)return dockedAttitude(sides,value,portrait,marks);
  const mesh=dieShapes.get(sides),q=new C.Quaternion();
  q.setFromVectors(mesh.normals[mesh.values.indexOf(value)],up);
  const turn=new C.Quaternion();turn.setFromAxisAngle(up,-.38+(portrait?Math.PI/2:0));
  return physicalDieAttitude(sides,turn.mult(q),portrait);
}
const dockedPoses=new Map(),dockedOffsets=new Map();
function dockedAttitude(sides,value,portrait=false,marks='normal'){
  // El d10 guarda un resultado de diez y lleva un cero grabado en esa cara.
  if(sides===10&&value===10)value=0;
  const key=[sides,value,portrait,marks].join('/');
  if(dockedPoses.has(key))return dockedPoses.get(key);
  const mesh=dieShapes.get(sides),face=mesh.values.indexOf(value);
  const axis=sides===4?mesh.vertices[value-1]:mesh.normals[face];
  const level=new C.Quaternion().setFromVectors(axis,up);
  let yaw;
  if(sides===4){
    // El resultado del tetraedro está en la cúspide. Una arista de la base
    // mira al jugador y deja el número del vértice en el centro de la cara frontal.
    const base=mesh.faces.find(ids=>ids.includes(value-1)).filter(id=>id!==value-1);
    const forward=level.vmult(mesh.vertices[base[0]].vadd(mesh.vertices[base[1]]));
    yaw=Math.PI/2-Math.atan2(forward.y,forward.x);
  }else{
    // La horizontal del propio grabado determina cómo entra la pieza en su hueco.
    const coords=mesh.faces[face].map(i=>level.vmult(mesh.vertices[i]));
    const {ex,ey}=faceMatrix(coords,faceUV(mesh,face));
    yaw=marks==='tens'?-Math.atan2(-ey.y,-ey.x):-Math.atan2(ex.y,ex.x);
  }
  const twist=new C.Quaternion().setFromAxisAngle(up,yaw+(portrait?Math.PI/2:0));
  const pose=physicalDieAttitude(sides,twist.mult(level),portrait);
  dockedPoses.set(key,pose);return pose;
}
function dockedCenterOffset(sides,value,portrait=false,cameraQ=.83){
  const key=[sides,value,portrait,cameraQ].join('/');
  if(dockedOffsets.has(key))return dockedOffsets.get(key);
  const mesh=dieShapes.get(sides),pose=dockedAttitude(sides,value,portrait);
  mesh.skin ||= roundedHull(mesh,sides);
  const lift=Math.sqrt(1-cameraQ*cameraQ);
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const patch of mesh.skin)for(const point of patch.points){
    const v=pose.vmult(point),x=portrait?-v.y:v.x,y=(portrait?-v.x:v.y)*cameraQ-v.z*lift;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  const offset={x:-(left+right)/2,y:-(top+bottom)/2};
  dockedOffsets.set(key,offset);return offset;
}
const diePictures=new Map();
function diePicture(sides,finish,value,docked=false){
  const shown=sides===10?(value??0):value||(sides===6?5:sides),key=[sides,finish,shown,docked].join('/');
  if(diePictures.has(key))return diePictures.get(key);
  const tile=document.createElement('canvas');tile.width=tile.height=128;
  const g=tile.getContext('2d'),q=docked?dockedAttitude(sides,shown):placedAttitude(sides,shown);
  const eye=docked?vec(0,Math.sqrt(1-.83**2),.83):vec(0,.59,.807);
  const offset=docked?dockedCenterOffset(sides,shown):{x:0,y:2/60};
  drawPoly(g,sides,q,60,64+60*offset.x,64+60*offset.y,finish,v=>({x:v.x*60,y:(v.y*eye.z-v.z*eye.y)*60}),eye);
  const url=tile.toDataURL();diePictures.set(key,url);return url;
}
