import * as T from 'three';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

const $=id=>document.getElementById(id);
const stage=$('stage'), status=$('status');
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false});}catch{ $('fallback').hidden=false;throw new Error('WebGL no disponible');}
const canvas=renderer.domElement;
canvas.tabIndex=0;
canvas.setAttribute('aria-label','Tablero tridimensional. Usa las flechas para mover la ficha seleccionada.');
stage.append(canvas);
renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.42;

const N=9,M=10, DECK=.57,WATER=.04, key=(x,y)=>y*N+x, clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const initial=Array.from({length:N*M},(_,i)=>{
 const x=i%N,y=(i/N)|0;
 if(x<=2||(y<=2&&x<=7)||(x>=6&&y>=7))return 'quay';
 return y===8&&x>=3&&x<=5?'bridge':'water';
});
const initialPawns=[{id:'bran',name:'Bran',x:1,y:7,size:1},{id:'caligula',name:'Calígula',x:6,y:0,size:2}];
const slot='noma-gran-canal-diorama-v1';
function stored(){
 try{
  const v=JSON.parse(localStorage.getItem(slot));
  if(v?.cells?.length!==N*M||v.cells.some(x=>!['quay','water','bridge'].includes(x)))return null;
  if(!initialPawns.every((p,i)=>Number.isInteger(v.pawns?.[i]?.x)&&Number.isInteger(v.pawns?.[i]?.y)
    && v.pawns[i].x>=0&&v.pawns[i].y>=0&&v.pawns[i].x<=N-p.size&&v.pawns[i].y<=M-p.size))return null;
  const ps=initialPawns.map((p,i)=>({...p,x:v.pawns[i].x,y:v.pawns[i].y}));
  return ps.every(p=>fits(p,p.x,p.y,v.cells,ps))?{cells:v.cells,pawns:ps}:null;
 }catch{return null;}
}
const loaded=stored();let cells=loaded?.cells||initial.slice(),pawns=loaded?.pawns||initialPawns.map(p=>({...p}));
function save(){try{localStorage.setItem(slot,JSON.stringify({cells,pawns:pawns.map(({x,y})=>({x,y}))}));}catch{}}
let mode='play',selected=null,grip=null,undo=[],gridOn=false,top=false,angles={theta:.35,elevation:.84,zoom:1};
const scene=new T.Scene();scene.background=new T.Color('#150e0a');
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,65);
const target=new T.Vector3((N-1)/2,.12,(M-1)/2);
const ray=new T.Raycaster(),ndc=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),-DECK),hit=new T.Vector3();
const terrain=new T.Group(),tokens=new T.Group(),preview=new T.Group();scene.add(terrain,tokens,preview);
const loader=new T.TextureLoader();
function texture(path,color=false){
 const t=loader.load('./assets/'+path,()=>{renderer.shadowMap.needsUpdate=true;});
 if(color)t.colorSpace=T.SRGBColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
function pbr(name,options){
 return new T.MeshStandardMaterial({map:texture(name+'-color.jpg',true),normalMap:texture(name+'-normal.jpg'),
   roughnessMap:texture(name+'-roughness.jpg'),...options});
}
const stone=pbr('stone',{color:'#b8ad96',roughness:.86,normalScale:new T.Vector2(.82,.82)});
const side=pbr('masonry',{color:'#9e8d70',roughness:.88,normalScale:new T.Vector2(.7,.7)});
const timber=pbr('wood',{color:'#c7a582',roughness:.81,normalScale:new T.Vector2(.6,.6)});
const mortar=new T.MeshStandardMaterial({color:'#3e382e',roughness:.93});
const darkMetal=new T.MeshStandardMaterial({color:'#4a3928',metalness:.8,roughness:.43});
const brass=new T.MeshStandardMaterial({color:'#967041',metalness:.68,roughness:.34});
const black=new T.MeshStandardMaterial({color:'#241e18',roughness:.9});
const baseMat=new T.MeshStandardMaterial({color:'#3e3529',roughness:.88});
const walnutMap=texture('nogal.webp',true);walnutMap.repeat.set(3.2,3.2);
const table=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshStandardMaterial({color:'#9c7857',map:walnutMap,roughness:.92}));
table.rotation.x=-Math.PI*.5;table.position.set(4,-.54,4.5);table.receiveShadow=true;scene.add(table);

const hemi=new T.HemisphereLight('#d8e2de','#745942',1.72);scene.add(hemi);
const keyLight=new T.DirectionalLight('#ffd0a0',2.45);keyLight.position.set(-5,12,4);
keyLight.target.position.set(4,0,4);keyLight.castShadow=true;
Object.assign(keyLight.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.5,far:28});
keyLight.shadow.mapSize.set(2048,2048);keyLight.shadow.normalBias=.027;keyLight.shadow.bias=-.0002;
scene.add(keyLight,keyLight.target);
const rim=new T.DirectionalLight('#d7dde0',.95);rim.position.set(9,8,-2);scene.add(rim);

const wetMap=new T.DataTexture(new Uint8Array(N*M*4),N,M,T.RGBAFormat);
wetMap.magFilter=wetMap.minFilter=T.NearestFilter;wetMap.needsUpdate=true;
const waterMat=new T.ShaderMaterial({
 uniforms:{board:{value:new T.Vector2(N,M)},grid:{value:wetMap},time:{value:0}},
 vertexShader:'varying vec3 world; void main(){ vec4 w=modelMatrix*vec4(position,1.); world=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
 fragmentShader: `
 uniform sampler2D grid; uniform vec2 board; uniform float time; varying vec3 world;
 float land(vec2 p){if(any(lessThan(p,vec2(0.)))||any(greaterThanEqual(p,board)))return 0.;return texture2D(grid,(p+.5)/board).r;}
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n2(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
    mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
 float waves(vec2 p){float bend=n2(p*1.1)*7.4;return sin(p.x*4.7+p.y*6.4+bend+time*.76)+.42*sin(p.x*7.2-p.y*10.6+bend*1.8-time*.93);}

 void main(){
  vec2 p=world.xz+.5; vec2 tile=floor(p),f=fract(p);
  float nearEdge=min(min(mix(2.,f.x,land(tile+vec2(-1,0))),mix(2.,1.-f.x,land(tile+vec2(1,0)))),
    min(mix(2.,f.y,land(tile+vec2(0,-1))),mix(2.,1.-f.y,land(tile+vec2(0,1)))));
  float a=waves(p),b=waves(p*1.14+vec2(3.32,2.1));
  float broad=n2(p*.61)*.72+n2(p*2.7)*.28;
  vec3 c=mix(vec3(.009,.021,.014),vec3(.034,.060,.036),broad*.8+.038*a);
  float shore=1.-smoothstep(.0,.37,nearEdge);
  c=mix(c,vec3(.094,.098,.052),shore*.48);
  c+=vec3(.24,.35,.30)*pow(clamp((a+.28)*.56,0.,1.),10.)*.073*n2(p*1.8);

  float lan=exp(-length((p-vec2(2.6,3.3))*vec2(.72,.36))*1.76);
  c+=vec3(.85,.38,.09)*lan*pow(clamp(.45+.44*sin(p.y*18.+p.x*4.+b*.8+time*.6),0.,1.),8.)*.19;
  c+=vec3(.34,.32,.19)*exp(-abs(nearEdge-.074)*46.)*(.04+.095*max(0.,b));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
});
const waterGeometry=new T.PlaneGeometry(N,M);
waterGeometry.rotateX(-Math.PI*.5);waterGeometry.translate((N-1)/2,WATER,(M-1)/2);
const water=new T.Mesh(waterGeometry,waterMat);scene.add(water);
const base=new T.Mesh(new T.BoxGeometry(N+.035,.24,M+.035),baseMat);
base.position.set((N-1)/2,-.145,(M-1)/2);base.receiveShadow=true;base.castShadow=true;scene.add(base);

const WET_EPS=.02;
function box(x,h,z,w,height,depth,worldUV=0){
 const g=new T.BoxGeometry(w,height,depth);g.translate(x,h,z);
 if(worldUV){
  const pp=g.attributes.position,nn=g.attributes.normal,uv=g.attributes.uv;
  for(let i=0;i<pp.count;i++){
   const X=pp.getX(i),Y=pp.getY(i),Z=pp.getZ(i),ny=nn.getY(i);
   const scale=worldUV;
   uv.setXY(i,Math.abs(nn.getX(i))>.5?Z/scale:X/scale,
      Math.abs(ny)>.5?-Z/scale:Y*.85/scale);
  }
  uv.needsUpdate=true;
 }
 return g;
}
function capstone(x,y,z,w,depth,n,vertical){
 const a=w*.5,b=depth*.5,cut=Math.min(w,depth)*(.09+n*.13);
 const shape=new T.Shape();
 const corners=[[-a+cut,-b],[a-cut*.65,-b],[a,-b+cut],[a,b-cut*.88],
  [a-cut,b],[-a+cut*.6,b],[-a,b-cut],[-a,-b+cut*.64]];
 shape.moveTo(...corners[0]);for(const pt of corners.slice(1))shape.lineTo(...pt);shape.closePath();
 const g=new T.ExtrudeGeometry(shape,{depth:.059+n*.024,bevelEnabled:true,bevelThickness:.017,bevelSize:.014,bevelSegments:2,steps:1});
 g.rotateX(-Math.PI/2);g.rotateY((n-.5)*.064);g.translate(x,y,z);
 const pos=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/2.5,pos.getZ(i)/2.5);
 return g;
}
function matMesh(geoms,material,group=terrain){
 if(!geoms.length)return;
 const joined=mergeGeometries(geoms);for(const g of geoms)g.dispose();
 const mesh=new T.Mesh(joined,material);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
}
function get(x,y,board=cells){return x<0||y<0||x>=N||y>=M?'outside':board[key(x,y)];}
function noise(x,y){const n=Math.sin(6.88*x+32.17*y)*31492.853;return n-Math.floor(n);}
function redraw(){
 for(const mesh of [...terrain.children]){terrain.remove(mesh);mesh.geometry.dispose();}
 const flat=[],wall=[],coping=[],boards=[],supports=[],bolts=[],trim=[];
 const coastal=[[0,-1],[1,0],[0,1],[-1,0]];
 for(let y=0;y<M;y++)for(let x=0;x<N;x++){
  const p=get(x,y),ix=4*key(x,y);wetMap.image.data[ix]=p==='quay'?255:0;wetMap.image.data[ix+3]=255;
  if(p==='water')continue;
  if(p==='quay'){
   flat.push(box(x,DECK-.102,y,1.008,.204,1.008,3.8));
   for(const [dx,dy] of coastal){
    if(get(x+dx,y+dy)!=='water'&&get(x+dx,y+dy)!=='outside')continue;
    const edgeX=x+dx*.475,edgeZ=y+dy*.475;
    wall.push(box(edgeX,.25,edgeZ,dx?.27:1.04,.55,dy?.27:1.04,1.75));
    trim.push(box(edgeX,.055,edgeZ,dx?.277:1.035,.13,dy?.277:1.035,1.45));
    for(let i=0;i<3;i++){
     const a=(i-1)/3, n=noise(x*7+i+dy,y*9+dx);
     coping.push(capstone(edgeX+(dy?a:0),DECK-.041+n*.019,edgeZ+(dx?a:0),
      dx?.198+n*.017:.298,dy?.198+n*.017:.298,n,dx));
    }
   }
  }else if(p==='bridge'){
   const horizontal=get(x+1,y)==='bridge'||get(x-1,y)==='bridge'||(get(x+1,y)==='quay'&&get(x-1,y)!=='quay')||get(x-1,y)==='quay';
   for(let i=0;i<5;i++){
    const a=(i-2)*.2,n=noise(x*5+i,y);
    boards.push(box(x+(horizontal?a:0),DECK-.071+n*.018,y+(horizontal?0:a),
      horizontal?.193:1.025,.128,horizontal?1.025:.193,1.48));
    if(i===1||i===3)for(const edge of [-.35,.35])bolts.push(box(x+(horizontal?a:edge),DECK+.004,y+(horizontal?edge:a),.025,.009,.025));
   }
   for(const d of [-.4,.4]){
    supports.push(box(x+(horizontal?0:d),.37,y+(horizontal?d:0),horizontal?1.02:.12,.19,horizontal?.12:1.02,1.5));
    if(get(x+(horizontal?-1:0),y+(horizontal?0:-1))!=='bridge')supports.push(box(x-(horizontal?.43:-d),.285,y+(horizontal?d:-.43),.12,.62,.12,1.4));
   }
  }
 }
 wetMap.needsUpdate=true;
 matMesh(wall,side);matMesh(trim,mortar);matMesh(flat,stone);matMesh(coping,stone);
 matMesh(supports,timber);matMesh(boards,timber);matMesh(bolts,darkMetal);
 redrawGrid();
 renderer.shadowMap.needsUpdate=true;
}
let gridMesh;
function redrawGrid(){
 if(gridMesh){scene.remove(gridMesh);gridMesh.geometry.dispose();gridMesh.material.dispose();}
 const verts=[];
 for(let y=0;y<M;y++)for(let x=0;x<N;x++){
   const mat=get(x,y); if(mat==='water'&&!gridOn&&mode!=='build')continue;
   const h=mat==='water'?WATER+WET_EPS:DECK+.028;
   const a=x-.49,b=x+.49,c=y-.49,d=y+.49;
   verts.push(a,h,c,b,h,c,b,h,c,b,h,d,b,h,d,a,h,d,a,h,d,a,h,c);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 gridMesh=new T.LineSegments(g,new T.LineBasicMaterial({color:'#f9e3b2',transparent:true,opacity:.27,depthWrite:false}));
 gridMesh.visible=gridOn||mode==='build';scene.add(gridMesh);
}
function lantern(x,z){
 const group=new T.Group();const lamp=new T.MeshStandardMaterial({color:'#ffa645',emissive:'#ff851f',emissiveIntensity:2,roughness:.32});
 const mesh=(g,mat,y,a=0,b=0)=>{
  const m=new T.Mesh(g,mat);m.position.set(a,y,b);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
 };
 mesh(new T.CylinderGeometry(.13,.16,.07,8),darkMetal,.037);
 mesh(new T.BoxGeometry(.145,.26,.145),lamp,.20);
 for(const a of [-.083,.083])for(const b of [-.083,.083])mesh(new T.BoxGeometry(.022,.31,.022),darkMetal,.195,a,b);
 mesh(new T.ConeGeometry(.15,.16,4),brass,.395).rotation.y=Math.PI/4;
 const ring=mesh(new T.TorusGeometry(.045,.012,8,16),brass,.49);ring.rotation.y=.4;
 const glow=new T.PointLight('#ff9f4f',13.5,3.4,2);glow.position.y=.23;group.add(glow);
 group.position.set(x,DECK,z);scene.add(group);return group;
}
function sluice(){
 const stand=new T.Group();
 const a=(g,mat,x,y,z)=>{const mesh=new T.Mesh(g,mat);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;stand.add(mesh);return mesh;};
 a(new T.BoxGeometry(1.34,.74,.36),side,0,.37,0);
 a(new T.BoxGeometry(.83,.43,.042),black,0,.268,.193);
 for(const x of [-.475,.475])a(new T.BoxGeometry(.115,.53,.085),stone,x,.295,.204);
 const arch=new T.TorusGeometry(.446,.069,8,22,Math.PI);
 a(arch,stone,0,.413,.225);
 for(let i=-3;i<=3;i++){
  const x=i*.106,h=.42-.38*x*x;
  a(new T.BoxGeometry(.036,h,.035),darkMetal,x,.061+h/2,.247);
 }
 a(new T.BoxGeometry(.77,.054,.062),brass,0,.321,.26);
 for(const x of [-.29,.29])a(new T.SphereGeometry(.024,8,6),brass,x,.321,.307);
 a(new T.BoxGeometry(1.42,.09,.43),stone,0,.761,0);
 stand.position.set(6.6,DECK-.016,-.33);scene.add(stand);return stand;
}
const sluiceMesh=sluice();
const torches=[{x:2,z:3.2,mesh:lantern(2.31,3.21)},{x:7,z:2.22,mesh:lantern(7.21,2.31)}];
function roundToken(p){
 const group=new T.Group(),r=p.size*.44;
 const rim=p.id==='caligula'?new T.MeshStandardMaterial({color:'#5d442d',metalness:.62,roughness:.51}):brass;
 const layers=[[r,r*.94,.117,0,black],[r*.995,r,.067,.064,rim],[r*.895,r*.945,.036,.109,rim]];
 for(const [a,b,h,y,m] of layers){const mesh=new T.Mesh(new T.CylinderGeometry(a,b,h,64),m);mesh.position.y=y;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}
 const tex=texture(p.id==='bran'?'bran.webp':'caligula.png',true);
 tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;
 const face=new T.Mesh(new T.CircleGeometry(r*.856,64),new T.MeshStandardMaterial({map:tex,color:'#e6d3ad',roughness:.7,metalness:.04}));
 face.rotation.x=-Math.PI/2;face.rotation.z=.21;face.position.y=.129;face.receiveShadow=true;group.add(face);
 const halo=new T.Mesh(new T.RingGeometry(r+.055,r+.081,64),new T.MeshBasicMaterial({color:'#e6bf77',transparent:true,opacity:.94}));
 halo.rotation.x=-Math.PI/2;halo.position.y=-.042;halo.visible=false;group.add(halo);
 tokens.add(group);return {group,halo};
}
const pieces=new Map(pawns.map(p=>[p.id,roundToken(p)]));
function applyPawns(now=false){
 for(const p of pawns){
  const {group,halo}=pieces.get(p.id);
  const a=grip?.id===p.id&&grip.next&&grip.legal?grip.next:p;
  const height=DECK+.071+(grip?.id===p.id&&grip.drag&&grip.legal?.12:0);
  group.position.set(a.x+(p.size-1)/2,height,a.y+(p.size-1)/2);
  halo.visible=p.id===selected;
 }
 sluiceMesh.visible=get(7,0)==='quay'&&get(6,0)==='quay';
 for(const t of torches)t.mesh.visible=get(t.x,Math.round(t.z))==='quay';
 if(now)renderer.shadowMap.needsUpdate=true;
}
function fits(p,x,y,board=cells,all=pawns){
 for(let dy=0;dy<p.size;dy++)for(let dx=0;dx<p.size;dx++){
  const i=x+dx,j=y+dy;
  if(!['quay','bridge'].includes(get(i,j,board)))return false;
  if(all.some(v=>v.id!==p.id&&i>=v.x&&i<v.x+v.size&&j>=v.y&&j<v.y+v.size))return false;
 }return true;
}
function reachable(p,x,y){
 if(!fits(p,x,y))return false;
 const visited=new Set([key(p.x,p.y)]),q=[[p.x,p.y]];
 for(let i=0;i<q.length;i++){
  const [a,b]=q[i];if(a===x&&b===y)return true;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const u=a+dx,v=b+dy;if(!fits(p,u,v)||visited.has(key(u,v)))continue;
   visited.add(key(u,v));q.push([u,v]);
  }
 }return false;
}
const markerMaterial=new T.MeshBasicMaterial({color:'#f3ce88',transparent:true,opacity:.30,depthWrite:false,side:T.DoubleSide});
const markers=new Map();
function showMarks(coords,color){
 for(const m of markers.values())m.visible=false;
 markerMaterial.color.set(color);
 for(const [x,y] of coords){
  const k=key(x,y);
  if(!markers.has(k)){
   const g=new T.PlaneGeometry(.96,.96);g.rotateX(-Math.PI/2);
   const m=new T.Mesh(g,markerMaterial);preview.add(m);markers.set(k,m);
  }
  const m=markers.get(k);m.position.set(x,get(x,y)==='water'?WATER+.025:DECK+.025,y);m.visible=true;
 }
}
function query(e){
 const r=canvas.getBoundingClientRect();
 ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
 ray.setFromCamera(ndc,camera);
 if(ray.ray.intersectPlane(plane,hit)===null)return null;
 const x=Math.round(hit.x),y=Math.round(hit.z);
 return {x,y,inside:get(x,y)!=='outside'};
}
function playerClick(cell){
 return pawns.find(p=>cell.x>=p.x&&cell.x<p.x+p.size&&cell.y>=p.y&&cell.y<p.y+p.size);
}
function label(t){status.textContent=t;}
function select(id){selected=id;applyPawns(true);}
function extendBrush(g,p){
 if(!p?.inside)return;
 const a=g.last||p,n=Math.max(1,Math.abs(a.x-p.x),Math.abs(a.y-p.y));
 for(let k=0;k<=n;k++){const x=Math.round(T.MathUtils.lerp(a.x,p.x,k/n)),y=Math.round(T.MathUtils.lerp(a.y,p.y,k/n));g.cells.set(key(x,y),[x,y]);}
 g.last=p;showMarks(g.cells.values(),'#e7c585');
}
function terrainEdit(coords,nextMat){
 const next=cells.slice();
 for(const [x,y] of coords)next[key(x,y)]=nextMat;
 if(!pawns.every(p=>fits(p,p.x,p.y,next))){label('Mueve la ficha antes de quitar el suelo que ocupa.');return;}
 if(next.every((m,i)=>m===cells[i]))return;
 undo.push(cells.slice());if(undo.length>24)undo.shift();
 cells=next;redraw();applyPawns(true);save();$('undo').disabled=false;
 label('Terreno guardado. Puedes deshacer el último trazo.');
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
 if(grip||(!e.isPrimary&&e.pointerType!=='mouse'))return;
 const point=query(e);
 if(e.button===2||e.button===1){
  grip={type:'camera',pointer:e.pointerId,x:e.clientX,y:e.clientY,theta:angles.theta,elevation:angles.elevation};
 }else if(e.button!==0||!point){return;}
 else if(mode==='build'&&point.inside){
  grip={type:'brush',pointer:e.pointerId,cells:new Map(),last:null};
  extendBrush(grip,point);
 }else{
  const p=playerClick(point);select(p?.id||null);if(!p){label('Sin ficha seleccionada.');return;}
  grip={type:'pawn',id:p.id,pointer:e.pointerId,offsetX:point.x-p.x,offsetY:point.y-p.y,drag:false,legal:true};
  label(p.name+' · peana '+p.size+'×'+p.size);
 }
 canvas.setPointerCapture(e.pointerId);e.preventDefault();canvas.focus({preventScroll:true});
});
canvas.addEventListener('pointermove',e=>{
 if(grip?.pointer!==e.pointerId){
  const p=query(e);canvas.style.cursor=mode==='build'?'crosshair':p&&playerClick(p)?'grab':'default';return;
 }
 if(grip.type==='camera'){
  angles.theta=grip.theta-(e.clientX-grip.x)*.008;
  angles.elevation=clamp(grip.elevation+(e.clientY-grip.y)*.006,.58,1.41);
  top=false;$('view').setAttribute('aria-pressed','false');setCamera();return;
 }
 const point=query(e);
 if(grip.type==='brush'){extendBrush(grip,point);return;}
 if(!point)return;
 const p=pawns.find(v=>v.id===grip.id);
 const x=point.x-grip.offsetX,y=point.y-grip.offsetY;
 grip.drag||=x!==p.x||y!==p.y;
 if(grip.next?.x===x&&grip.next?.y===y)return;
 grip.next={x,y};grip.legal=reachable(p,x,y);applyPawns(true);
 const squares=[];for(let j=y;j<y+p.size;j++)for(let i=x;i<x+p.size;i++)if(get(i,j)!=='outside')squares.push([i,j]);
 showMarks(squares,grip.legal?'#fedf9a':'#d3664d');
});
function finish(e,commit){
 if(grip?.pointer!==e.pointerId)return;
 const g=grip;grip=null;showMarks([],'white');
 if(commit&&g.type==='brush')terrainEdit(g.cells.values(),document.querySelector('[name=mat]:checked').value);
 else if(commit&&g.type==='pawn'&&g.drag&&g.next){
  const p=pawns.find(v=>v.id===g.id);
  if(g.legal){Object.assign(p,g.next);save();label(p.name+' · posición guardada.');}
  else label('No hay paso por ahí. Usa el muelle o la pasarela.');
 }
 applyPawns(true);
}
canvas.addEventListener('pointerup',e=>finish(e,true));
canvas.addEventListener('pointercancel',e=>finish(e,false));
canvas.addEventListener('lostpointercapture',e=>finish(e,false));
canvas.addEventListener('keydown',e=>{
 if(e.key==='Escape'){select(null);return;}
 const p=pawns.find(v=>v.id===selected), delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(mode!=='play'||!p||!delta)return;
 e.preventDefault();const x=p.x+delta[0],y=p.y+delta[1];
 if(reachable(p,x,y)){Object.assign(p,{x,y});applyPawns(true);save();label(p.name+' · posición guardada.');}
});
canvas.addEventListener('wheel',e=>{
 e.preventDefault();angles.zoom=clamp(angles.zoom*Math.exp(-e.deltaY*.0012),.65,2.6);setCamera();
},{passive:false});
function setCamera(){
 const w=stage.clientWidth,h=stage.clientHeight,aspect=w/Math.max(1,h);
 const half=(aspect>1.18?7.2:Math.max(7.4,6.65/aspect))/angles.zoom;
 const elevation=top?1.565:angles.elevation,theta=top?0:angles.theta,R=20;
 camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
 camera.position.set(target.x+R*Math.cos(elevation)*Math.sin(theta),target.y+R*Math.sin(elevation),
    target.z+R*Math.cos(elevation)*Math.cos(theta));camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
function resize(){renderer.setSize(stage.clientWidth,stage.clientHeight,false);setCamera();}
addEventListener('resize',resize);
function setMode(m){
 mode=m;select(null);redrawGrid();
 $('play').setAttribute('aria-pressed',String(m==='play'));$('build').setAttribute('aria-pressed',String(m==='build'));$('kit').hidden=m!=='build';
 label(m==='build'?'Pinta piedra, agua o pasarela. El relieve se crea en los bordes.':'Arrastra una ficha. Rueda para acercar, botón derecho para girar.');
}
$('play').addEventListener('click',()=>setMode('play'));$('build').addEventListener('click',()=>setMode('build'));
$('grid').addEventListener('click',()=>{gridOn=!gridOn;$('grid').setAttribute('aria-pressed',String(gridOn));redrawGrid();});
$('view').addEventListener('click',()=>{top=!top;$('view').setAttribute('aria-pressed',String(top));setCamera();});
$('reset-camera').addEventListener('click',()=>{angles={theta:.35,elevation:.84,zoom:1};top=false;$('view').setAttribute('aria-pressed','false');setCamera();});
$('undo').addEventListener('click',()=>{const prev=undo.at(-1);if(!prev)return;
 if(!pawns.every(p=>fits(p,p.x,p.y,prev))){label('Mueve las fichas antes de deshacer ese suelo.');return;}
 undo.pop();cells=prev;redraw();applyPawns(true);save();$('undo').disabled=!undo.length;label('Trazo deshecho.');
});
function screen(x,y,height=DECK){
 const p=new T.Vector3(x,height,y).project(camera),r=canvas.getBoundingClientRect();
 return {x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2};
}
window.render_game_to_text=()=>JSON.stringify({width:N,height:M,mode,grid:gridMesh.visible,cam:{top,...angles},selected,
 pawns:pawns.map(p=>({...p,screen:screen(p.x+(p.size-1)/2,p.y+(p.size-1)/2,DECK)})),
 cells:cells.map((m,i)=>({x:i%N,y:(i/N)|0,m,screen:screen(i%N,(i/N)|0)}))});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let clockLock=false;
window.advanceTime=(ms)=>{clockLock=true;waterMat.uniforms.time.value+=ms*.001;renderer.render(scene,camera);};
resize();redraw();applyPawns(true);
renderer.setAnimationLoop(time=>{
 if(!clockLock)waterMat.uniforms.time.value=reduced.matches?0:time*.00036;
 renderer.render(scene,camera);
});
