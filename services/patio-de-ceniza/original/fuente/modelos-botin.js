// Mallas de revolución y láminas de tela. Sus unidades y ejes coinciden con los cuerpos de Cannon.
const lootMeshes={};
let lootTexels;
function makeLootMesh(kind){
  const vertices=[],triangles=[];
  function vertex(p,n,u,v){
    if(kind!=='oro'){
      const mount=a=>vec((a.x+a.z)*Math.SQRT1_2,(a.x-a.z)*Math.SQRT1_2,a.y);
      p=mount(p);n=mount(n);
    }
    n.normalize();vertices.push({p,n,u,v});return vertices.length-1;
  }
  function surface(point,sides,rows,texture){
    let previous=null;
    for(let j=0;j<=rows;j++){
      const row=[];
      for(let i=0;i<=sides;i++){
        const u=i/sides,v=j/rows,s=point(u,v);
        row.push(vertex(s.p,s.n,s.u??u,s.v??v));
        if(i&&previous){
          triangles.push([previous[i-1],previous[i],row[i],texture],[previous[i-1],row[i],row[i-1],texture]);
        }
      }
      previous=row;
    }
  }
  function revolve(profile,texture,count=32,wobble=0){
    // Las normales se comparten en el perfil para redondear hombros, cantos y labios.
    surface((u,v)=>{
      const i=Math.round(v*(profile.length-1)),[z,r]=profile[i],a=u*tau;
      const prev=profile[Math.max(0,i-1)],next=profile[Math.min(profile.length-1,i+1)];
      const dz=next[0]-prev[0],dr=next[1]-prev[1];
      const rad=r*(1+wobble*(Math.cos(3*a)*.55+Math.sin(7*a)*.45));
      return {p:vec(rad*Math.cos(a),rad*Math.sin(a),z),n:vec(dz*Math.cos(a),dz*Math.sin(a),-dr)};
    },count,profile.length-1,texture);
  }
  function disk(z,r,tex,sign,count=36,seal=false,hole=0){
    const center=seal?vec(0,.105,z):vec(0,0,z),normal=seal?vec(0,1,0):vec(0,0,sign);
    const middle=vertex(center,normal,.5,.5),ring=[],inner=[];
    for(let i=0;i<count;i++){
      const a=i*tau/count,c=Math.cos(a),s=Math.sin(a),rad=seal?r*(1+.055*Math.sin(5*a)):r;
      const p=seal?vec(rad*c,.101,z+rad*s):vec(rad*c,rad*s,z);
      ring.push(vertex(p,normal,.5+.495*c,.5+.495*s*sign));
      if(hole)inner.push(vertex(vec(hole*c,hole*s,z),normal,.5+.495*c*hole/r,.5+.495*s*hole/r*sign));
    }
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      if(hole)triangles.push([inner[i],ring[i],ring[j],tex],[inner[i],ring[j],inner[j],tex]);
      else triangles.push([middle,ring[i],ring[j],tex]);
    }
  }
  function helix(z0,z1,r,tube,turns,tex){
    surface((u,v)=>{
      const a=u*tau*turns,b=v*tau,rad=r+tube*Math.cos(b);
      return {p:vec(rad*Math.cos(a),rad*Math.sin(a),mix(z0,z1,u)+tube*Math.sin(b)),
        n:vec(Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b))};
    },Math.ceil(turns*16),6,tex);
  }
  if(kind==='oro'){
    revolve([[-.017,.133],[-.014,.143],[-.009,.148],[.009,.148],[.014,.143],[.017,.133]],2,48,.012);
    for(const sign of [-1,1]){
      disk(sign*.0171,.136,sign>0?0:1,sign,48);
      revolve([[sign*.0165,.129],[sign*.019,.132],[sign*.0165,.136]],14,48);
    }
  }else if(kind==='pocion-de-curacion'){
    revolve([[-.135,.042],[-.13,.065],[-.106,.095],[-.072,.122],[-.026,.138],[.021,.139],[.060,.126],[.089,.108],[.111,.084]],12,36);
    disk(-.135,.043,12,-1);
    revolve([[.111,.084],[.119,.078],[.134,.062],[.153,.044],[.180,.039],[.205,.040],[.209,.051],[.217,.055],[.229,.052],[.231,.043]],13,36);
    revolve([[.145,.050],[.147,.052],[.151,.051],[.153,.046]],14);
    revolve([[.227,.038],[.231,.041],[.258,.047],[.266,.045]],10,24,.025);
    disk(.266,.045,10,1,24);
    helix(.157,.177,.042,.006,2.65,11);
    surface((u,v)=>{
      const a=v*tau,r=.006*(1-.6*u);
      return {p:vec(.038+.029*Math.sin(3*u)+r*Math.cos(a),.028+.061*u+r*Math.sin(a),.174-.084*u),
        n:vec(Math.cos(a),Math.sin(a),.22)};
    },10,7,11);
  }else if(kind==='vendaje'){
    revolve([[-.136,.097],[-.129,.109],[-.11,.111],[-.06,.113],[.0,.112],[.07,.110],[.126,.110],[.136,.101]],3,32,.025);
    disk(-.136,.101,4,-1);disk(.136,.101,4,1);
    surface((u,v)=>{
      const bend=Math.sin(Math.PI*u),w=(v-.5)*(.236-.015*u);
      return {p:vec(.093+.094*u,-.070+.084*u-.038*bend,w+.026*u+.009*bend*(2*v-1)),
        n:vec(.084-.038*Math.PI*Math.cos(Math.PI*u),-.094,.005*Math.cos(u*3)),u:u*.65,v};
    },12,4,3);
  }else{
    revolve([[-.219,.061],[-.209,.070],[-.16,.067],[-.06,.061],[.04,.060],[.14,.066],[.203,.072],[.215,.064]],5,32,.045);
    disk(-.219,.062,6,-1,36,false,.017);disk(.215,.064,6,1,36,false,.019);
    revolve([[-.219,.017],[-.201,.014]],15);disk(-.201,.014,15,-1);
    revolve([[.195,.016],[.215,.019]],15);disk(.195,.016,15,1);
    surface((u,v)=>{
      const a=.75+u*2,z=mix(-.206,.200,v),bound=clamp((Math.abs(z)-.05)/.07,0,1);
      const r=.058+bound*(.010+.017*u*u+.003*Math.cos(v*8));
      return {p:vec(r*Math.cos(a),r*Math.sin(a),z+.006*Math.sin(u*3+v*5)),
        n:vec(Math.cos(a),Math.sin(a),.06*Math.cos(v*8)),u:u*.43,v};
    },12,5,5);
    revolve([[-.057,.066],[-.052,.071],[-.027,.072],[.025,.071],[.048,.070],[.053,.065]],7,32);
    // Cinta doblada que sobresale por debajo del lacre.
    surface((u,v)=>({p:vec(.035+u*.085,.053+.014*Math.sin(v*Math.PI)-.03*u,.014+(v-.5)*.038+.015*u),
      n:vec(.15,1,(v-.5)*.8)}),5,4,7);
    surface((u,v)=>{
      const a=u*tau,r=(.047+.005*Math.sin(v*Math.PI))*(1+.055*Math.sin(5*a));
      return {p:vec(r*Math.cos(a),.061+v*.040,r*Math.sin(a)),n:vec(Math.cos(a),.22,Math.sin(a))};
    },24,3,9);disk(0,.047,8,1,30,true);
  }
  return {vertices,triangles};
}

async function loadLootModels(){
  const im=await readImage(assets.lootAtlas),map=document.createElement('canvas');
  map.width=im.width;map.height=im.height;
  const g=map.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
  lootTexels=g.getImageData(0,0,map.width,map.height);
  const pocketAngles={
    oro:[.19,-.15,-.23],pergamino:[-1.15,.18,-.34],
    vendaje:[-.80,.38,-1.48],'pocion-de-curacion':[-.46,.18,-.97]
  };
  for(const kind of Object.keys(lootSpecs)){
    lootMeshes[kind]=makeLootMesh(kind);
    const pose=new C.Quaternion();
    pose.setFromEuler(...pocketAngles[kind]);
    const icon=renderLootModel(kind,pose,96,{},false).toDataURL();
    for(const img of bagButtons[kind].querySelectorAll('img'))img.src=icon;
  }
}

// Un búfer de profundidad por pieza conserva la oclusión al girar o mirar un extremo.
function renderLootModel(kind,rotation,px,cache,portrait=view.portrait){
  const side=Math.ceil(px),key=[side,portrait,rotation.x,rotation.y,rotation.z,rotation.w].join('/');
  if(cache.key===key)return cache.canvas;
  const mesh=lootMeshes[kind],spec=lootSpecs[kind],scale=side/(spec.width*1.13);
  if(!cache.canvas)cache.canvas=document.createElement('canvas');
  if(cache.canvas.width!==side||!cache.pixels){
    cache.canvas.width=cache.canvas.height=side;cache.g=cache.canvas.getContext('2d');
    cache.pixels=cache.g.createImageData(side,side);cache.depth=new Float32Array(side*side);
  }
  const out=cache.pixels.data,depth=cache.depth;
  out.fill(0);depth.fill(-1e8);
  const q=.83,lift=Math.sqrt(1-q*q),wp=vec(0,0,0),wn=vec(0,0,0);
  const projected=cache.projected||(cache.projected=new Float32Array(mesh.vertices.length*8));
  for(let i=0;i<mesh.vertices.length;i++){
    const {p,n,u,v}=mesh.vertices[i],j=i*8;rotation.vmult(p,wp);rotation.vmult(n,wn);
    const ax=portrait?-wp.y:wp.x,ay=portrait?-wp.x:wp.y;
    projected[j]=side*.5+ax*scale;projected[j+1]=side*.5+(ay*q-wp.z*lift)*scale;
    projected[j+2]=ay*lift+wp.z*q;
    const nx=portrait?-wn.y:wn.x,ny=portrait?-wn.x:wn.y;
    projected[j+3]=nx;projected[j+4]=ny*q-wn.z*lift;projected[j+5]=ny*lift+wn.z*q;
    projected[j+6]=u;projected[j+7]=v;
  }
  const atlas=lootTexels.data,aw=lootTexels.width,cellSize=aw/4;
  for(const [ia,ib,ic,mat] of mesh.triangles){
    const a=ia*8,b=ib*8,c=ic*8,f=projected;
    const ax=f[a],ay=f[a+1],bx=f[b],by=f[b+1],cx=f[c],cy=f[c+1];
    const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
    if(Math.abs(det)<.0001)continue;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(side-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(side-1,Math.floor(Math.max(ay,by,cy)-.5));
    const ox=(mat%4)*cellSize,oy=Math.floor(mat/4)*cellSize;
    const lookup=lootLights[mat];
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const xx=x+.5-ax,yy=y+.5-ay,s=(xx*(cy-ay)-yy*(cx-ax))/det,t=((bx-ax)*yy-(by-ay)*xx)/det,w=1-s-t;
      if(s<-.00002||t<-.00002||w<-.00002)continue;
      const j=y*side+x,z=w*f[a+2]+s*f[b+2]+t*f[c+2];if(z<=depth[j])continue;
      depth[j]=z;
      const nx=w*f[a+3]+s*f[b+3]+t*f[c+3],ny=w*f[a+4]+s*f[b+4]+t*f[c+4];
      const light=(clamp(Math.round((ny+1)*31.5),0,63)*64+clamp(Math.round((nx+1)*31.5),0,63))*2;
      const u=clamp(w*f[a+6]+s*f[b+6]+t*f[c+6],0,1),v=clamp(w*f[a+7]+s*f[b+7]+t*f[c+7],0,1);
      const tex=((oy+Math.round(v*(cellSize-1)))*aw+ox+Math.round(u*(cellSize-1)))*4;
      const diffuse=lookup[light],gloss=lookup[light+1],k=j*4;
      if(mat===12||mat===13){
        // La superficie del líquido conserva la horizontal al girar el frasco.
        const sx=(x+.5-side*.5)/scale,sy=(y+.5-side*.5)/scale;
        const level=.044,height=z*q-sy*lift,wet=height<level&&mat===12;
        const planeDepth=(level+sy*lift)/q;
        const chord=.136**2-sx*sx-sy*sy-planeDepth*planeDepth;
        const through=mat===12&&z>=planeDepth&&chord>0;
        const rim=Math.pow(Math.min(1,nx*nx+ny*ny),2.2);
        const meniscus=mat===12?Math.max(0,1-Math.abs(height-level)/.005):0;
        const transmitted=Math.max(0,.57*nx+.85*ny)*48;
        if(wet||through){
          const inner=through?Math.min(1,chord/.004):0;
          out[k]=(103+45*inner)*diffuse+gloss+transmitted+meniscus*50;
          out[k+1]=(12+10*inner)*diffuse+gloss*.75+meniscus*19;
          out[k+2]=(29+12*inner)*diffuse+gloss*.83+meniscus*23;out[k+3]=249;
        }else{
          out[k]=123*diffuse+gloss+meniscus*38;out[k+1]=154*diffuse+gloss*.97;out[k+2]=144*diffuse+gloss;
          out[k+3]=clamp(85+rim*105+gloss*.7+meniscus*58,0,255);
        }
        continue;
      }
      out[k]=atlas[tex]*diffuse+gloss;out[k+1]=atlas[tex+1]*diffuse+gloss*.94;
      out[k+2]=atlas[tex+2]*diffuse+gloss*(mat<=2||mat===14?.66:1);out[k+3]=255;
    }
  }
  cache.g.putImageData(cache.pixels,0,0);cache.key=key;return cache.canvas;
}
const lootLights=Array.from({length:16},(_,mat)=>{
  const light=new Float32Array(64*64*2),metal=mat<=2||mat===14,glass=mat===12||mat===13;
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const nx=x/31.5-1,ny=y/31.5-1,nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
    const lambert=Math.max(0,-.45*nx-.68*ny+.58*nz),h=Math.max(0,-.26*nx-.40*ny+.88*nz),i=(64*y+x)*2;
    const strip=Math.exp(-((nx+.36)**2/.009+(ny+.38)**2/.14));
    light[i]=glass?.46+.78*lambert+.29*Math.max(0,.5*nx+.55*ny):.52+.68*lambert+(metal?.19*Math.max(0,ny):0);
    light[i+1]=glass?150*strip+75*(1-nz)**3+65*h**42:metal?95*h**16+52*Math.max(0,ny)**8:12*h**10;
  }
  return light;
});
