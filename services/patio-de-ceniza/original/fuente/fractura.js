// La partición se hace en la cara de la moneda. Cada polígono conserva sus UV al girar.
const shardThickness=.145, halfThickness=shardThickness/2;
const debrisHold=2, debrisFade=.65;
const shardGroup=16, shardMaterial=new C.Material('metal roto'), shardWorlds=new WeakSet();
const fractures=[];
let tornMetal, underside;
function prepareFractureMaterials(){
  if(underside)return;
  tornMetal=surface(144,54,(x,y)=>{
    const coarse=mineral(x*.13,y*.20),fine=grainRandom();
    const flute=mineral(x*.38+y*.07,y*.027);
    const v=57+coarse*62+flute*67+fine*39+(fine>.95?29:0);
    return [v*1.04,v*.99,v*.89];
  });
  underside=surface(300,300,(x,y)=>{
    const u=x-150,v=y-150,r=Math.hypot(u,v),patch=mineral(x*.038,y*.04);
    const pits=grainRandom(),tarnish=clamp((patch-.53)*3,0,1);
    const lum=9*mineral(x*.11,y*.1)+17*pits+5*Math.sin(r*1.7)+11*(1-x/300);
    return [105+lum-50*tarnish,70+lum-9*tarnish,51+lum+5*tarnish];
  });
  const g=underside.getContext('2d');g.translate(150,150);
  for(const r of [126,119,72,65,24]){
    ring(g,r,'#563f34',2.3);ring(g,r-1.4,'#d0a37799',1.2);
  }
  for(let i=0;i<48;i++){
    const t=i*Math.PI/24;g.save();g.rotate(t);
    line(g,0,-117,0,i%4?-111:-107,'#e0af8082',1.2);g.restore();
  }
  for(let i=0;i<8;i++){
    g.save();g.rotate(i*Math.PI/4);polygon(g,[[0,-61],[-6,-27],[0,-34],[6,-27]]);
    g.fillStyle='#c5a47b';g.fill();g.restore();
  }
}
const fractureSeeds=[
  [-.63,-.30],[-.08,-.67],[.46,-.47],[-.38,.10],[.04,-.08],
  [.68,.12],[-.50,.61],[.07,.55],[.49,.66]
];
function cutHalfPlane(poly,nx,ny,limit){
  const out=[];
  let last=poly.at(-1), old=last.x*nx+last.y*ny-limit;
  for(const p of poly){
    const d=p.x*nx+p.y*ny-limit;
    if((d<0)!==(old<0)){
      const t=old/(old-d);
      out.push({x:mix(last.x,p.x,t),y:mix(last.y,p.y,t)});
    }
    if(d<=0)out.push(p);
    last=p;old=d;
  }
  return out;
}
function rimEdge(a,b){
  return Math.hypot((a.x+b.x)/2,(a.y+b.y)/2)>radius*.984;
}
function chipEdge(a,b){
  const len=distance(a,b);
  if(rimEdge(a,b)||len<.062)return [];
  // Ambos vecinos recorren el mismo perfil de rotura, en sentidos opuestos.
  const reverse=a.x>b.x || (Math.abs(a.x-b.x)<1e-7 && a.y>b.y);
  const [v,w]=reverse?[b,a]:[a,b];
  const nx=(v.y-w.y)/len,ny=(w.x-v.x)/len;
  const sign=Math.cos(Math.round(70*(v.x+w.y)))>0?1:-1;
  const points=[.34,.63].map((t,i)=>{
    const o=sign*(i===0?.055:-.039)*len;
    return {x:mix(v.x,w.x,t)+nx*o,y:mix(v.y,w.y,t)+ny*o};
  });
  return reverse?points.reverse():points;
}
function makeShards(direction){
  const disk=circle.slice(0,-1).map(p=>({x:p.x*radius*.99,y:p.y*radius*.99}));
  const angle=Math.atan2(direction.y,direction.x)+.28;
  const ca=Math.cos(angle),sa=Math.sin(angle);
  const sites=fractureSeeds.map(([x,y])=>({x:(x*ca-y*sa)*radius,y:(x*sa+y*ca)*radius}));
  return sites.map((site,i)=>{
    let poly=disk;
    for(const other of sites){
      if(other===site)continue;
      const nx=other.x-site.x,ny=other.y-site.y;
      poly=cutHalfPlane(poly,nx,ny,(nx*(other.x+site.x)+ny*(other.y+site.y))/2);
    }
    const hull=poly;
    poly=poly.flatMap((a,k)=>[a,...chipEdge(a,poly[(k+1)%poly.length])]);
    let area2=0,mx=0,my=0;
    for(let k=0;k<poly.length;k++){
      const a=poly[k],b=poly[(k+1)%poly.length],cross=a.x*b.y-b.x*a.y;
      area2+=cross;mx+=(a.x+b.x)*cross;my+=(a.y+b.y)*cross;
    }
    const center={x:mx/(3*area2),y:my/(3*area2)};
    const len=Math.max(.06,Math.hypot(center.x,center.y)),rx=center.x/len,ry=center.y/len;
    const energy=.42+(i*7%9)*.079,spin=(i%2?1:-1);
    return {poly,hull,area:Math.abs(area2)*.5,center,x:center.x,y:center.y,z:halfThickness+.014,ax:0,ay:0,az:0,
      vx:rx*energy+direction.x*.49,vy:ry*energy+direction.y*.49,vz:2.65+(i*5%9)*.17,
      wx:spin*(1.35+(i*5%7)*.83),wy:(ry+.15)*3.6,wz:spin*(.8+(i%5)*.64),hits:0,sleep:false};
  });
}
function beginFracture(direction,origin,scale,portrait=portraits.foe,role='foe',shareContacts=false){
  const dir=oriented(direction.x,direction.y);
  const tex=document.createElement('canvas');tex.width=tex.height=512;
  const g=tex.getContext('2d');g.translate(256,256);g.scale(256/radius,256/radius);
  paintPortraitFace(g,role,false,portrait);
  const parts=makeShards(dir);
  fracture={origin:copy(origin),scale,parts,texture:tex,t:0,settled:false,restTime:0,opacity:1,
    quiet:reduced.matches,portrait:view.portrait,shareContacts};
  fractures.push(fracture);
  if(!fracture.quiet){tone('triangle',1050,270,.093,.084,.04);tone('sine',1620,720,.085,.035,.125);}
}
function basis3(s){
  if(s.basis)return s.basis;
  const ca=Math.cos(s.ax),sa=Math.sin(s.ax),cb=Math.cos(s.ay),sb=Math.sin(s.ay),cz=Math.cos(s.az),sz=Math.sin(s.az);
  return {
    a:{x:cz*cb,y:sz*cb,z:-sb},
    b:{x:cz*sb*sa-sz*ca,y:sz*sb*sa+cz*ca,z:cb*sa},
    n:{x:cz*sb*ca+sz*sa,y:sz*sb*ca-cz*sa,z:cb*ca}
  };
}
function floorSupport(s){
  const b=basis3(s);
  let lowest=0;
  for(const v of s.poly)lowest=Math.min(lowest,(v.x-s.center.x)*b.a.z+(v.y-s.center.y)*b.b.z);
  return Math.abs(b.n.z)*halfThickness-lowest+.004;
}
function disposeFracture(f){
  for(const s of f.parts)if(s.body?.world)s.body.world.removeBody(s.body);
}
function clearFractures(){
  for(const f of fractures)disposeFracture(f);
  fractures.length=0;fracture=null;
}
function startFractureBodies(f,world){
  if(!shardWorlds.has(world)){
    for(const [material,friction,restitution] of [[floorMaterial,.52,.22],[dieMaterial,.35,.31],[railMaterial,.42,.24],[woodMaterial,.49,.18]]){
      world.addContactMaterial(new C.ContactMaterial(shardMaterial,material,{friction,restitution}));
    }
    shardWorlds.add(world);
  }
  for(const [i,s] of f.parts.entries()){
    // La envolvente sigue el corte original. Los dientes pequeños son sólo del acabado.
    const face=s.hull.map(p=>{
      const x=p.x-s.center.x,y=p.y-s.center.y;
      return f.portrait?[-y,-x]:[x,y];
    });
    if(f.portrait)face.reverse();
    const n=face.length,vertices=[-halfThickness,halfThickness].flatMap(z=>face.map(([x,y])=>vec(x*f.scale,y*f.scale,z*f.scale)));
    const bottom=face.map((_,j)=>j);
    const faces=[bottom.slice().reverse(),bottom.map(j=>j+n),...bottom.map(j=>{
      const k=(j+1)%n;return [j,k,k+n,j+n];
    })];
    const intoWorld=(x,y)=>f.portrait?{x:-y,y:-x}:{x,y};
    const {x,y}=intoWorld(s.x,s.y),motion=intoWorld(s.vx,s.vy),weight=Math.sqrt(f.scale);
    const body=s.body=new C.Body({
      mass:clamp(s.area*shardThickness*12*f.scale**3,.025,.72),
      shape:new C.ConvexPolyhedron({vertices,faces}),material:shardMaterial,
      position:vec(f.origin.x+x*f.scale,f.origin.y+y*f.scale,s.z*f.scale),
      velocity:vec(motion.x*1.26*weight,motion.y*1.26*weight,s.vz*1.14*weight),
      angularVelocity:f.portrait?vec(s.wy,s.wx,-s.wz):vec(s.wx,s.wy,s.wz),
      collisionFilterGroup:shardGroup,collisionFilterMask:~shardGroup,
      linearDamping:.45,angularDamping:.76,sleepSpeedLimit:.22,sleepTimeLimit:.20
    });
    body.localFracture=f.shareContacts;
    body.addEventListener('collide',e=>{
      if(e.body.tableRole)recoilFromShard(e.body,body,e.contact);
      if(!s.hits&&e.body.material===floorMaterial&&(i===0||i===5)&&body.velocity.z<-.85){
        s.hits++;tone('triangle',i?860:610,210,.075,.034);
      }
    });
    world.addBody(body);
  }
}
function updateFractureBodies(f,world){
  if(!f.parts[0].body)startFractureBodies(f,world);
  for(const s of f.parts){
    const b=s.body,p=b.position,q=b.quaternion;
    const screen=v=>({...oriented(v.x,v.y),z:v.z});
    const a=f.portrait?vec(0,-1,0):vec(1,0,0),h=f.portrait?vec(-1,0,0):vec(0,1,0);
    const pos=oriented(p.x-f.origin.x,p.y-f.origin.y);
    s.x=pos.x/f.scale;s.y=pos.y/f.scale;s.z=p.z/f.scale;
    s.basis={a:screen(q.vmult(a)),b:screen(q.vmult(h)),n:screen(q.vmult(up))};
    s.sleep=b.sleepState===C.Body.SLEEPING;
  }
  f.settled=f.parts.every(s=>s.sleep);
  if(!f.settled&&f.restTime<debrisHold)f.restTime=0;
}
function updateFracture(dt,f){
  f.t+=dt;
  if(!f.quiet&&f.t>=.085&&fitTable&&commonWorld)updateFractureBodies(f,commonWorld);
  if(f.settled||f.restTime>=debrisHold){
    f.restTime+=dt;
    f.opacity=1-ease(clamp((f.restTime-debrisHold)/debrisFade,0,1));
    return;
  }
  f.opacity=1;
  if(f.t<.085)return;
  if(f.parts[0].body)return;
  if(f.quiet){
    for(const s of f.parts){
      s.x=s.center.x*1.27;s.y=s.center.y*1.27;s.z=halfThickness+.004;
      s.sleep=true;
    }
  }else{
    const col=(view.portrait?rows-1-f.origin.y:f.origin.x)+.5,row=(view.portrait?columns-1-f.origin.x:f.origin.y)+.5;
    for(const [index,s] of f.parts.entries()){
      if(s.sleep)continue;
      s.vz-=14*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
      const x=clamp(s.x,.22-col,view.cols-col-.22),y=clamp(s.y,.22-row,view.rows-row-.22);
      if(x!==s.x){s.x=x;s.vx*=-.43;}
      if(y!==s.y){s.y=y;s.vy*=-.43;}
      s.ax+=s.wx*dt;s.ay+=s.wy*dt;s.az+=s.wz*dt;
      const support=floorSupport(s);
      if(s.z<=support && s.vz<=0){
        s.z=support;
        if(-s.vz>.8){
          if(s.hits===0 && (index===0||index===5))tone('triangle',index?860:610,210,.075,.034);
          s.vz=-s.vz*.27;s.hits++;
        }
        else s.vz=0;
        const brake=s.vz? .73 : Math.exp(-10*dt);
        s.vx*=brake;s.vy*=brake;s.wx*=brake;s.wy*=brake;s.wz*=brake;
      }
      if(s.hits && (s.z<=support+.06 || s.hits>1)){
        const k=1-Math.exp(-14*dt);
        s.ax=mix(s.ax,Math.round(s.ax/Math.PI)*Math.PI,k);
        s.ay=mix(s.ay,Math.round(s.ay/Math.PI)*Math.PI,k);
      }
      if(f.t>1.6){
        s.ax=Math.round(s.ax/Math.PI)*Math.PI;s.ay=Math.round(s.ay/Math.PI)*Math.PI;
        s.z=halfThickness+.004;s.sleep=true;
      }
    }
  }
  f.settled=f.parts.every(s=>s.sleep);
}
function stepFractures(dt){
  for(let i=fractures.length-1;i>=0;i--){
    const f=fractures[i];
    updateFracture(dt,f);
    if(f.opacity===0){
      disposeFracture(f);fractures.splice(i,1);
      if(fracture===f)fracture=fractures.at(-1)||null;
    }
  }
}
function shardBasis(s,debris){
  const b=basis3(s),anchor=project(debris.origin.x,debris.origin.y);
  const size=view.tile*debris.scale;
  const screen=v=>({x:v.x*size,y:(v.y*view.q-v.z*view.lift)*size});
  return {center:{x:anchor.x+s.x*size,y:anchor.y+(s.y*view.q-s.z*view.lift)*size},
    a:screen(b.a),b:screen(b.b),n:screen(b.n),normal:b.n,spatial:b};
}
function shardShadow(s,debris=fracture){
  const o=project(debris.origin.x,debris.origin.y),size=view.tile*debris.scale,b=basis3(s);
  const points=s.poly.map(v=>{
    const u=v.x-s.center.x,w=v.y-s.center.y,z=s.z+b.a.z*u+b.b.z*w;
    return [o.x+size*(s.x+b.a.x*u+b.b.x*w+z*.23),
      o.y+size*view.q*(s.y+b.a.y*u+b.b.y*w+z*.23)];
  });
  ctx.save();ctx.fillStyle='rgba(9,14,12,'+clamp(.35-s.z*.38,.10,.33)+')';
  ctx.shadowBlur=size*(.022+s.z*.064);ctx.shadowColor='#1119119c';
  polygon(ctx,points);ctx.fill();ctx.restore();
}
function drawShard(s,index,debris=fracture){
  const f=shardBasis(s,debris),vectors=s.poly.map(p=>({
    x:f.center.x+f.a.x*(p.x-s.center.x)+f.b.x*(p.y-s.center.y),
    y:f.center.y+f.a.y*(p.x-s.center.x)+f.b.y*(p.y-s.center.y)
  }));
  const point=(i,t)=>[vectors[i].x+f.n.x*t,vectors[i].y+f.n.y*t];
  // Cuatro alturas distinguen los labios de cobre y el núcleo oscuro expuesto.
  const topVisible=f.a.x*f.b.y-f.a.y*f.b.x>0;
  for(let i=0;i<vectors.length;i++){
    const j=(i+1)%vectors.length,p=s.poly[i],q=s.poly[j],dx=q.x-p.x,dy=q.y-p.y;
    const norm=Math.hypot(dx,dy)||1, nx=dy/norm,ny=-dx/norm;
    const N={x:f.spatial.a.x*nx+f.spatial.b.x*ny,y:f.spatial.a.y*nx+f.spatial.b.y*ny,z:f.spatial.a.z*nx+f.spatial.b.z*ny};
    if(N.y*view.lift+N.z*view.q<=0)continue;
    const intact=rimEdge(p,q);
    const lit=clamp(.74-N.x*.25-N.y*.14+N.z*.28,.40,1.22);
    const material=intact?[166,98,72]:[106+(index%3)*4,98,86];
    const paint=(lo,hi,mul)=>{
      polygon(ctx,[point(i,lo),point(j,lo),point(j,hi),point(i,hi)]);
      ctx.fillStyle='rgb('+material.map(v=>Math.min(255,Math.round(v*lit*mul))).join(',')+')';ctx.fill();
    };
    paint(-halfThickness,halfThickness,1);
    if(!intact && norm>.035){
      const a=point(i,halfThickness),b=point(j,halfThickness),c=point(i,-halfThickness);
      ctx.save();ctx.transform(b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1],a[0],a[1]);
      ctx.globalCompositeOperation='soft-light';
      const offset=(index*19+i*13)%60;
      ctx.drawImage(tornMetal,offset,0,Math.min(84,norm*250),54,0,0,1,1);ctx.restore();
    }
    paint(-halfThickness,-halfThickness+.015,.70);
    paint(halfThickness-.018,halfThickness,intact?1.45:1.68);
  }
  const side=topVisible?halfThickness:-halfThickness;
  ctx.save();
  ctx.transform(f.a.x,f.a.y,f.b.x,f.b.y,
    f.center.x+f.n.x*side-f.a.x*s.center.x-f.b.x*s.center.y,
    f.center.y+f.n.y*side-f.a.y*s.center.x-f.b.y*s.center.y);
  polygon(ctx,s.poly.map(v=>[v.x,v.y]));ctx.clip();
  if(topVisible){
    ctx.drawImage(debris.texture,-radius,-radius,radius*2,radius*2);
    const shadow=clamp((1-f.normal.z)*.27,0,.45);
    ctx.fillStyle='rgba(16,18,20,'+shadow+')';ctx.fillRect(-radius,-radius,2*radius,2*radius);
  }else{
    ctx.drawImage(underside,-radius,-radius,radius*2,radius*2);
  }
  polygon(ctx,s.poly.map(v=>[v.x,v.y]));
  ctx.strokeStyle=debris.t<.15?'#fff0c2':'#d9b28a';ctx.lineWidth=.0065;ctx.stroke();
  ctx.restore();
}

