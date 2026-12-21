// La malla que toca el suelo también determina la lectura del dado.
const vec=(x,y,z)=>new C.Vec3(x,y,z);
const up=vec(0,0,1);
const dieShapes=new Map();
function buildDie(sides, coordinates, faces, values){
  const radius=Math.max(...coordinates.map(p=>Math.hypot(...p)));
  const vertices=coordinates.map(p=>vec(...p).scale(1/radius));
  const normals=faces.map(f=>{
    const a=vertices[f[0]],b=vertices[f[1]],c=vertices[f[2]];
    const n=b.vsub(a).cross(c.vsub(a));n.normalize();
    if(n.dot(a)<0){f.reverse();n.negate(n);}
    return n;
  });
  dieShapes.set(sides,{vertices,faces,normals,values});
}
// El troquel se construye en el plano real de la cara. Su orientación pertenece
// al sólido y se conserva al girarlo, también en las caras que quedan detrás.
function faceCoordinates(mesh,face,tip){
  const vertices=mesh.faces[face].map(id=>mesh.vertices[id]);
  const center=faceCenter(mesh,face);
  const down=unit(center.vsub(mesh.vertices[tip]));
  const right=unit(down.cross(mesh.normals[face]));
  const plane=vertices.map(v=>({x:v.dot(right),y:v.dot(down)}));
  const xs=plane.map(p=>p.x),ys=plane.map(p=>p.y);
  const left=Math.min(...xs),top=Math.min(...ys),width=Math.max(...xs)-left,height=Math.max(...ys)-top;
  return {uv:plane.map(p=>({x:(p.x-left)/width,y:(p.y-top)/height})),aspect:width/height};
}
function faceCenter(mesh,face){
  const ids=mesh.faces[face];
  return ids.reduce((sum,id)=>sum.vadd(mesh.vertices[id]),vec(0,0,0)).scale(1/ids.length);
}
buildDie(4,[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]],[[0,1,2],[0,1,3],[0,2,3],[1,2,3]],[1,2,3,4]);
buildDie(6,[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
  [[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]],[6,1,2,5,3,4]);
buildDie(8,[[1,0,0],[0,1,0],[-1,0,0],[0,-1,0],[0,0,1],[0,0,-1]],
  [[4,0,1],[4,1,2],[4,2,3],[4,3,0],[5,0,1],[5,1,2],[5,2,3],[5,3,0]],[1,3,5,7,4,2,8,6]);
// D8 Chessex fotografiado en https://aleakybos.ch/Configurations.htm (D8).
// Los pares rodean un polo y los impares el otro. Los pies de cada cifra
// descansan en la arista del ecuador que comparte con la pirámide opuesta.
const octahedron=dieShapes.get(8);
octahedron.layouts=octahedron.faces.map((ids,face)=>faceCoordinates(octahedron,face,ids.find(id=>id>=4)));

// El mapa vertical intercambia X e Y con una reflexión. Un dado tiene mano:
// W·Q·S expresa la misma pieza en una cámara física, donde W refleja Y y
// S es una simetría del cuerpo. En el tetraedro S intercambia X e Y.
const tetraMirrorTurn=new C.Quaternion().setFromAxisAngle(up,-Math.PI/2);
function physicalDieAttitude(sides,q,portrait){
  if(!portrait)return q;
  const mirrored=new C.Quaternion(-q.x,q.y,-q.z,q.w);
  return sides===4?mirrored.mult(tetraMirrorTurn):mirrored;
}
function reading(d,portrait=typeof view!=='undefined'&&view.portrait){
  const mesh=dieShapes.get(d.sides);
  const vectors=d.sides===4?mesh.vertices:mesh.normals;
  const pose=physicalDieAttitude(d.sides,d.body.quaternion,portrait);
  let best=-Infinity,index=0;
  vectors.forEach((v,i)=>{const z=pose.vmult(v).z;if(z>best){best=z;index=i;}});
  const v=vectors[index],axis=portrait?(d.sides===4?vec(v.y,v.x,v.z):vec(v.x,-v.y,v.z)):v;
  return {value:d.sides===4?index+1:mesh.values[index],alignment:best,axis};
}
