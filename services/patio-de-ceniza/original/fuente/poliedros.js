const meanVertex=vs=>vs.reduce((sum,v)=>sum.vadd(v),vec(0,0,0)).scale(1/vs.length);
// Desarrollo numerado de Panda Game Manufacturing, contrastado con las fotos
// de ambas mitades de Alea Kybos. Cada pareja identifica valor y vértice hacia
// el que apunta la cabeza del número, en el orden de caras de cada sólido.
// https://pandagm.com/wp-content/uploads/2022/07/PandaGM-PolyhedralDice-Templates-v4.pdf
function applyEngravings(mesh,engravings){
  mesh.values=engravings.map(([value])=>value);
  mesh.layouts=engravings.map(([,tip],face)=>faceCoordinates(mesh,face,tip));
}
function prepareMoreShapes(){
  const phi=(1+Math.sqrt(5))/2,ico=[];
  for(const a of [-1,1])for(const b of [-phi,phi])ico.push(vec(0,a,b),vec(a,b,0),vec(b,0,a));
  const triangles=[];
  for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){
    if([ico[i].distanceTo(ico[j]),ico[i].distanceTo(ico[k]),ico[j].distanceTo(ico[k])].every(d=>Math.abs(d-2)<1e-7))triangles.push([i,j,k]);
  }
  buildDie(20,ico.map(v=>v.toArray()),triangles,[]);
  const icoMesh=dieShapes.get(20);
  applyEngravings(icoMesh,[
    [20,0],[14,0],[2,0],[18,0],[4,0],[8,8],[6,3],[16,1],[12,4],[10,2],
    [9,7],[3,9],[19,9],[15,6],[17,9],[7,9],[5,10],[11,11],[13,5],[1,9]
  ]);
  const dual=icoMesh.faces.map(f=>unit(meanVertex(f.map(i=>ico[i]))));
  const pentagons=ico.map((vertex,i)=>{
    const n=unit(vertex),u=unit(n.cross(Math.abs(n.z)<.85?up:vec(0,1,0))),v=n.cross(u);
    const ids=icoMesh.faces.map((f,j)=>f.includes(i)?j:-1).filter(j=>j>=0);
    return ids.sort((a,b)=>Math.atan2(dual[a].dot(v),dual[a].dot(u))-Math.atan2(dual[b].dot(v),dual[b].dot(u)));
  });
  buildDie(12,dual.map(v=>v.toArray()),pentagons,[]);
  applyEngravings(dieShapes.get(12),[
    [12,3],[9,7],[11,9],[10,6],[6,8],[8,18],
    [3,13],[7,10],[5,5],[1,11],[4,16],[2,17]
  ]);
  const height=1.19,cos=Math.cos(Math.PI/5),offset=height*(1-cos)/(1+cos);
  const coords=[[0,0,height],[0,0,-height]],kites=[];
  for(let i=0;i<10;i++)coords.push([Math.cos(i*Math.PI/5),Math.sin(i*Math.PI/5),i%2?-offset:offset]);
  for(let i=0;i<10;i++)kites.push([i%2,2+i,2+(i+1)%10,2+(i+2)%10]);
  // Chessex: 9,1,7,3,5 en sentido antihorario alrededor del polo impar.
  buildDie(10,coords,kites,[9,2,5,8,3,0,7,4,1,6]);
  const d10=dieShapes.get(10);
  d10.layouts=d10.faces.map((ids,face)=>faceCoordinates(d10,face,ids.find(id=>id<2)));
}
function printFace(value,marks){
  return marks==='tens'?String(value*10).padStart(2,'0'):String(value);
}
prepareMoreShapes();
