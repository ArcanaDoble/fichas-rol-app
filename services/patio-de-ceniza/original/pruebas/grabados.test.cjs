const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=path.resolve(__dirname,'../fuente');
const C=require(path.join(source,'vendor/cannon-es.cjs.js'));
const engine=['formas.js','talla.js','poliedros.js'].map(name=>fs.readFileSync(path.join(source,name),'utf8')).join('\n');
const api=vm.runInNewContext(engine+`
  function stamps(sides,face,marks){
    const mesh=dieShapes.get(sides),uv=faceUV(mesh,face),rows=[],original=stampNumeral;
    const center={x:.5,y:uv.reduce((sum,p)=>sum+p.y,0)/uv.length};
    try{
      stampNumeral=(_g,label,area,_em,angle,aspect)=>rows.push({label,anchor:area.anchor,edges:area.edges,angle,aspect});
      faceNumerals(null,sides,mesh,face,marks,uv,center);
    }finally{stampNumeral=original;}
    return rows;
  }
  function paintedFace(sides,face,finish,fracture){
    const marks=[],imprint={},originalNumber=stampNumeral,originalPip=pip;
    let impressions=0;
    const ctx=new Proxy({drawImage:img=>{if(img===imprint)impressions++;}},
      {get:(obj,key)=>obj[key]??(()=>{})});
    document.createElement=()=>({getContext:()=>ctx});
    surfaces[finish]={width:448,height:448};
    surfaces.garnetFracture=fracture?imprint:null;faceArt.clear();
    try{
      stampNumeral=(_g,label,area,em,angle,aspect)=>marks.push({label,area,em,angle,aspect});
      pip=(_g,x,y,r)=>marks.push({x,y,r});
      faceTexture(sides,face,finish);
      return {marks,impressions};
    }finally{stampNumeral=originalNumber;pip=originalPip;}
  }
  ({dieShapes,up,dockedAttitude,physicalDieAttitude,reading,faceUV,faceMatrix,stamps,paintedFace})
`,{C,tau:2*Math.PI,document:{},Path2D:class {moveTo(){} lineTo(){} closePath(){}},
    mix:(a,b,t)=>a+(b-a)*t,clamp:(n,lo,hi)=>Math.min(hi,Math.max(lo,n))});
const {dieShapes,up,dockedAttitude,physicalDieAttitude,reading,faceUV,faceMatrix,stamps}=api;
const allSides=[4,6,8,10,12,20],camera=.83,lift=Math.sqrt(1-camera*camera);

function projection(v,portrait){
  return {x:portrait?v.y:v.x,y:(portrait?-v.x:v.y)*camera-v.z*lift};
}
function projectedFace(sides,face,body,portrait=false){
  const pose=physicalDieAttitude(sides,body,portrait),mesh=dieShapes.get(sides);
  return faceMatrix(mesh.faces[face].map(i=>projection(pose.vmult(mesh.vertices[i]),portrait)),faceUV(mesh,face));
}
function glyph(map,{angle,aspect}){
  const c=Math.cos(angle),s=Math.sin(angle);
  return {
    right:{x:map.ex.x*c+map.ey.x*s*aspect,y:map.ex.y*c+map.ey.y*s*aspect},
    down:{x:-map.ex.x*s+map.ey.x*c*aspect,y:-map.ex.y*s+map.ey.y*c*aspect}
  };
}
// Se recorre el contorno en sentido horario, empezando en la punta sobre la cifra.
function neighbors(sides,value){
  const mesh=dieShapes.get(sides),face=mesh.values.indexOf(value),ids=mesh.faces[face],uv=faceUV(mesh,face);
  const top=uv.findIndex(p=>p.y<1e-8),n=ids.length,around=[];
  for(let i=0;i<n;i++){
    const a=ids[(top+i)%n],b=ids[(top+i+1)%n];
    const other=mesh.faces.findIndex((f,j)=>j!==face&&f.includes(a)&&f.includes(b));
    around.push(mesh.values[other]);
  }
  return around;
}

test('las caras contiguas aparecen en el mismo orden que en las fotografías de ambos hemisferios',()=>{
  // Alea Kybos, Configurations: Chessex d8 (511/512), d10 (575/576/577),
  // d12 (677/678), Chessex d20 (756/757). La lista empieza arriba a la derecha.
  for(const [sides,value,around] of [
    [8,8,[6,5,2]],[8,1,[7,4,3]],
    [10,9,[1,6,2,5]],[10,0,[4,7,3,8]],
    [12,12,[8,7,9,11,3]],[12,1,[10,2,4,6,5]],
    [20,20,[14,8,2]],[20,1,[19,13,7]]
  ])assert.deepEqual(neighbors(sides,value),around,'d'+sides+' cara '+value);
});
test('cada inscripción usa la base del molde físico incluso en la mitad de abajo',()=>{
  // En el d8 y el d10 toda la impresión apunta al polo de su propia pirámide.
  for(const [sides,pole] of [[8,4],[10,0]]){
    const mesh=dieShapes.get(sides);
    for(const [face,ids] of mesh.faces.entries()){
      const apex=ids[faceUV(mesh,face).findIndex(p=>p.y<1e-8)];
      assert.equal(apex,ids.find(id=>id===pole||id===pole+1));
    }
  }
  // Valor al otro lado del borde que pisan las cifras 1..n en el desarrollo
  // numerado de Panda (págs. 5 y 6), independiente de los índices de la malla.
  for(const [sides,below] of [
    [12,[4,1,12,1,1,1,12,12,12,1,12,9]],
    [20,[13,12,16,11,18,14,15,20,19,17,4,2,1,6,7,3,10,5,9,8]]
  ])below.forEach((neighbor,i)=>assert.equal(neighbors(sides,i+1)[sides===12?2:1],neighbor));
  for(const sides of allSides.slice(1)){
    const mesh=dieShapes.get(sides);
    for(const [face,normal] of mesh.normals.entries()){
      const opposed=mesh.normals.findIndex(n=>n.dot(normal)<-.999999);
      assert.equal(mesh.values[face]+mesh.values[opposed],sides===10?9:sides+1);
    }
  }
});
test('el d4 de lectura superior repite el resultado en las tres caras de cada punta',()=>{
  const mesh=dieShapes.get(4),counts=[0,0,0,0];
  for(const [face,ids] of mesh.faces.entries()){
    const uv=faceUV(mesh,face),ink=stamps(4,face,'normal'),centerY=uv.reduce((n,p)=>n+p.y,0)/3;
    assert.equal(ink.length,3);
    if(ids.includes(0)&&ids.includes(1)&&ids.includes(2)){
      const start=ids.indexOf(0);
      assert.equal(ids[(start+1)%3],1,'1, 2 y 3 en sentido horario en el dado físico');
    }
    ink.forEach((stamp,i)=>{
      assert.equal(stamp.label,String(ids[i]+1));counts[ids[i]]++;
      const dx=uv[i].x-.5,dy=(uv[i].y-centerY)/stamp.aspect;
      const x=Math.sin(stamp.angle),y=-Math.cos(stamp.angle);
      assert.ok(Math.abs(dx*y-dy*x)<1e-8 && x*dx+y*dy>0);
    });
  }
  assert.deepEqual(counts,[3,3,3,3]);
});
test('en el percentil el cero final mira al polo de cada cara',()=>{
  const mesh=dieShapes.get(10);
  for(const [face,value] of mesh.values.entries()){
    const [units]=stamps(10,face,'units'),[tens]=stamps(10,face,'tens');
    assert.equal(units.label,String(value));assert.equal(units.angle,0);
    assert.equal(tens.label,String(value*10).padStart(2,'0'));assert.equal(tens.angle,-Math.PI/2);
  }
});
test('el valor encajado queda derecho en las dos vistas, con su misma tinta',()=>{
  for(const sides of allSides){
    const mesh=dieShapes.get(sides);
    for(const value of mesh.values)for(const portrait of [false,true]){
      for(const marks of sides===10?['normal','units','tens']:['normal']){
        const body=dockedAttitude(sides,value,portrait,marks);
        assert.equal(reading({sides,body:{quaternion:body}},portrait).value,value);
        if(sides===4||sides===6)continue;
        const face=mesh.values.indexOf(value),map=projectedFace(sides,face,body,portrait);
        const [stamp]=stamps(sides,face,marks),{right,down}=glyph(map,stamp);
        assert.ok(right.x>0&&down.y>0&&Math.abs(right.y)+Math.abs(down.x)<1e-7,'d'+sides+' '+value+' '+marks);
      }
    }
  }
});
test('la fractura rodea únicamente la cifra del d8 y los dos granates comparten el grabado del molde',()=>{
  for(const sides of [4,6,8])for(const face of dieShapes.get(sides).faces.keys()){
    const ordinary=api.paintedFace(sides,face,'steel',true);
    const carved=api.paintedFace(sides,face,'critical',true),plain=api.paintedFace(sides,face,'critical',false);
    assert.deepEqual(carved.marks,ordinary.marks);
    assert.deepEqual(plain.marks,ordinary.marks);
    assert.equal(carved.impressions,sides===8?1:0);
    assert.equal(plain.impressions,0);assert.equal(ordinary.impressions,0);
  }
});
test('rodar media vuelta gira la tinta con el sólido y conserva el valor',()=>{
  const twist=new C.Quaternion().setFromAxisAngle(up,Math.PI);
  for(const sides of [8,10,12,20]){
    const mesh=dieShapes.get(sides);
    for(const [face,value] of mesh.values.entries())for(const marks of sides===10?['normal','tens']:['normal']){
      const q=dockedAttitude(sides,value,false,marks),p=twist.mult(q);
      const [stamp]=stamps(sides,face,marks),a=glyph(projectedFace(sides,face,q),stamp),b=glyph(projectedFace(sides,face,p),stamp);
      for(const axis of ['right','down'])for(const component of ['x','y'])
        assert.ok(Math.abs(a[axis][component]+b[axis][component])<1e-7);
      assert.equal(reading({sides,body:{quaternion:p}}).value,value);
    }
  }
});
test('en vertical se conserva la mano del molde, su silueta de colisión y el resultado al girar el móvil',()=>{
  for(const sides of allSides){
    const mesh=dieShapes.get(sides);
    for(const angles of [[.63,-.39,.25],[2.7,.78,.9],[-1.8,1.66,2.1]]){
      const body=new C.Quaternion().setFromEuler(...angles),physical=physicalDieAttitude(sides,body,true);
      const oldValue=reading({sides,body:{quaternion:body}}).value;
      assert.equal(reading({sides,body:{quaternion:physical}},true).value,oldValue);
      const restored=physicalDieAttitude(sides,physical,true);
      assert.ok(mesh.vertices.every(v=>restored.vmult(v).distanceTo(body.vmult(v))<1e-7));
      const contacts=Array.from(mesh.vertices,v=>body.vmult(v));
      for(const v of mesh.vertices){
        const pos=physical.vmult(v);pos.y=-pos.y;
        assert.ok(contacts.some(p=>p.distanceTo(pos)<1e-7),'el dibujo coincide con el cuerpo del d'+sides);
      }
      const eye=new C.Vec3(-lift,0,camera);
      for(const [face,normal] of mesh.normals.entries()){
        if(physical.vmult(normal).dot(eye)<.006)continue;
        const {ex,ey}=projectedFace(sides,face,body,true);
        assert.ok(ex.x*ey.y-ex.y*ey.x>0,'cara reflejada en d'+sides);
      }
    }
  }
});

