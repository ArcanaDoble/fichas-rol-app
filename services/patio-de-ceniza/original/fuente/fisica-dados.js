const dieMaterial=new C.Material('dado'),floorMaterial=new C.Material('mesa'),railMaterial=new C.Material('borde');
const relativeDensity={ivory:.92,jade:1.19,steel:1.62,rust:1.52,amber:.82,lapis:1.15,obsidian:1.08,carnelian:1.13,critical:1.13};
const collisionGeometry=new Map();

// Medimos el último tramo en píxeles y tiempo real del puntero, también a 120 Hz.
const swipeWindow=70;
function recordDiePoint(samples,p,t){
  const last=samples[samples.length-1];
  if(t<last.t||(p.x===last.x&&p.y===last.y))return;
  if(t-last.t>swipeWindow)last.t=t-swipeWindow;
  samples.push({x:p.x,y:p.y,t});
  while(samples.length>2&&samples[1].t<=t-swipeWindow)samples.shift();
}
function dieSwipe(samples,releasedAt){
  const last=samples[samples.length-1],first=samples[0];
  const age=Math.max(0,releasedAt-last.t);
  if(samples.length<2||age>=100)return {vx:0,vy:0};
  const next=samples[1],start=Math.max(first.t,last.t-swipeWindow);
  const f=(start-first.t)/Math.max(1,next.t-first.t);
  const seconds=Math.max(14,last.t-start)/1000;
  const gain=clamp((100-age)/70,0,1)/seconds;
  return {vx:(last.x-mix(first.x,next.x,f))*gain,vy:(last.y-mix(first.y,next.y,f))*gain};
}
function throwVelocity(x,y,gain,limit){
  const input=Math.hypot(x,y),speed=limit*Math.tanh(gain*input/limit);
  const factor=input>0?speed/input:0;
  return {x:x*factor,y:y*factor,speed};
}

// GSSolver limita el impulso acumulado de cada tangente. Repartimos la carga
// entre los puntos de una misma cara para que un bisel no multiplique el rozamiento.
class DiceContactSolver extends C.GSSolver{
  solve(dt,world){
    const gravity=world.gravity.length(),loads=new Map();
    let gripContacts;
    const pair=e=>e.bi.id<e.bj.id?e.bi.id+'/'+e.bj.id:e.bj.id+'/'+e.bi.id;
    const pressure=this.relieveDicePressure?.(world.contacts,dt,pair);
    for(const contact of world.contacts){
      const key=pair(contact),speed=Math.max(0,contact.getImpactVelocityAlongNormal());
      if(pressure?.balanced.has(key)&&Math.abs(contact.ni.z)>.60)this.removeEquation(contact);
      if(speed<gravity*dt*2.4)contact.restitution=0;
      const support=dt*Math.abs(contact.ni.z);
      const impact=gravity>0?speed*(1+contact.restitution)/gravity:0;
      const load=loads.get(key)||{points:0,interval:0};
      load.points++;load.interval=Math.max(load.interval,support+impact);loads.set(key,load);
      const gripped=contact.bi.sheetName==='Ficha'?contact.bj:contact.bj.sheetName==='Ficha'?contact.bi:null;
      const hand=contact.bi.source?contact.bi:contact.bj.source?contact.bj:null;
      const neighbour=hand===contact.bi?contact.bj:contact.bi;
      const slab=contact.bi.tableKey?contact.bi:contact.bj.tableKey?contact.bj:null;
      const die=slab===contact.bi?contact.bj:contact.bi;
      // Tras el impacto, el apoyo fijo debe sostener todo el peso aunque la
      // base del dado quede repartida entre la funda, el paño o varias vidas.
      const restingOnSheet=slab?.sheetName&&slab.velocity.lengthSquared()<.01&&
        Math.abs(die.velocity.z-slab.velocity.z)<.22&&dieStraddlesSheetEdge(die,slab);
      if(slab?.type===C.Body.KINEMATIC&&!restingOnSheet&&die.type===C.Body.DYNAMIC&&die.material===dieMaterial){
        // La carta puede sostener el peso y frenar la caída. Al retirar el canto,
        // la velocidad del cursor no debe convertirse en un impulso sobre el dado.
        const inward=die.velocity.dot(contact.ni)*(die===contact.bi?1:-1);
        if(slab.velocity.lengthSquared()>.01)contact.restitution=0;
        const impulse=die.mass*(Math.max(0,inward)*(1+contact.restitution)+gravity*dt*1.45);
        load.handImpulse=Math.max(load.handImpulse||0,impulse);
        (gripContacts||=[]).push([contact,contact.maxForce,load]);
      }else if(hand?.type===C.Body.KINEMATIC&&neighbour.tableDie?.sheet){
        // El dado sostenido puede apartar otro sin transmitirle la velocidad completa del cursor.
        load.handImpulse=neighbour.mass*gravity*dt*1.4;
        (gripContacts||=[]).push([contact,contact.maxForce,load]);
      }else if(gripped?.type===C.Body.KINEMATIC&&gripped.tableKey&&!gripped.sheetName){
        // El cursor guía la pieza pero no le confiere masa infinita contra el marco.
        // La presión se reparte entre los puntos con los que toca el canto.
        load.handImpulse=gripped.mass*gravity*dt;
        (gripContacts||=[]).push([contact,contact.maxForce,load]);
      }
    }
    for(const friction of world.frictionEquations){
      const key=pair(friction),load=loads.get(key);
      friction.maxForce*=load.interval/load.points;
      if(pressure?.sliding.has(key))friction.maxForce*=.26;
      if(load.handImpulse)friction.maxForce=Math.min(friction.maxForce,load.handImpulse*.45/load.points);
      friction.minForce=-friction.maxForce;
    }
    if(gripContacts)for(const [c,max,load] of gripContacts)c.maxForce=Math.min(max,load.handImpulse/load.points);
    const voiceContacts=this.contactSound?.(world.contacts,world.time,dt);
    const iterations=super.solve(dt,world);
    if(gripContacts)for(const [c,max] of gripContacts)c.maxForce=max;
    voiceContacts?.();
    return iterations;
  }
}
function diceWorld(gravity,cloth){
  const world=new C.World({gravity:vec(0,0,-gravity),allowSleep:true,solver:new DiceContactSolver()});
  world.solver.iterations=22;world.solver.tolerance=.0001;
  for(const [other,friction,restitution] of [[dieMaterial,.20,.44],[floorMaterial,cloth?.28:.23,cloth?.12:.23],[railMaterial,.22,.30]]){
    world.addContactMaterial(new C.ContactMaterial(dieMaterial,other,{friction,restitution,contactEquationRelaxation:3}));
  }
  return world;
}
function collisionHull(sides){
  if(collisionGeometry.has(sides))return collisionGeometry.get(sides);
  const mesh=dieShapes.get(sides),bevel=sides===6?.138:sides===4?.10:.102;
  const vertices=[],faces=[],edges=new Map(),corners=mesh.vertices.map(()=>[]);
  function addFace(ids){
    const [a,b,c]=ids.map(i=>vertices[i]);
    if(b.vsub(a).cross(c.vsub(a)).dot(a)<0)ids.reverse();
    faces.push(ids);
  }
  // Una cara plana por bisel. Los vértices de unión siguen el tallado visible.
  mesh.faces.forEach((loop,i)=>{
    const ids=loop.map(id=>{
      const j=vertices.length;
      vertices.push(mesh.vertices[id].scale(1-bevel).vadd(mesh.normals[i].scale(bevel)));
      corners[id].push(j);return j;
    });
    addFace(ids);
    loop.forEach((id,j)=>{
      const k=(j+1)%ids.length,key=[Math.min(id,loop[k]),Math.max(id,loop[k])].join('/');
      const prior=edges.get(key);
      if(prior)addFace([prior[0],prior[1],ids[j],ids[k]]);
      else edges.set(key,[ids[j],ids[k]]);
    });
  });
  corners.forEach((ring,i)=>{
    const n=mesh.vertices[i],u=unit(n.cross(Math.abs(n.z)<.8?up:vec(0,1,0))),v=n.cross(u);
    const angle=j=>Math.atan2(vertices[j].dot(v),vertices[j].dot(u));
    addFace(ring.sort((a,b)=>angle(a)-angle(b)));
  });
  // Integramos los tetraedros con origen en el centro. Los moldes son simétricos
  // en sus ejes principales, así que basta con la diagonal de la inercia.
  let volume=0;const second=vec(0,0,0);
  for(const face of faces)for(let i=1;i<face.length-1;i++){
    const a=vertices[face[0]],b=vertices[face[i]],c=vertices[face[i+1]],dv=a.dot(b.cross(c))/6;
    volume+=dv;
    for(const k of ['x','y','z'])second[k]+=dv*(a[k]**2+b[k]**2+c[k]**2+a[k]*b[k]+b[k]*c[k]+c[k]*a[k])/10;
  }
  const inertia=vec(second.y+second.z,second.x+second.z,second.x+second.y).scale(1/volume);
  const hull={vertices,faces,volume,inertia};collisionGeometry.set(sides,hull);return hull;
}
// Cannon aplica angularFactor al final del paso. Si calcula el contacto de un
// dado colocado como si pudiera volcar, el rozamiento intenta compensar ese
// giro bloqueado y lo empuja de lado en los cantos. Sólo el giro en Z queda libre.
class DieBody extends C.Body{
  updateSolveMassProperties(){
    super.updateSolveMassProperties();
    if(!this.tableDie?.tablePlaced||this.angularFactor.x!==0||this.angularFactor.y!==0)return;
    const inertia=this.invInertiaWorldSolve;
    const yaw=inertia.elements[8];
    inertia.setZero();
    inertia.elements[8]=yaw;
  }
}
function diceBody(sides,finish,radius,unitRadius){
  const hull=collisionHull(sides),mass=hull.volume*relativeDensity[finish]*(radius/unitRadius)**3;
  const shape=new C.ConvexPolyhedron({vertices:hull.vertices.map(v=>v.scale(radius)),faces:hull.faces});
  const body=new DieBody({mass,shape,material:dieMaterial,linearDamping:.19,angularDamping:.25,
    sleepTimeLimit:.24,sleepSpeedLimit:.12*unitRadius});
  body.dieFinish=finish;body.dieRadius=radius/unitRadius;
  hull.inertia.scale(mass*radius*radius,body.inertia);
  body.invInertia.set(1/body.inertia.x,1/body.inertia.y,1/body.inertia.z);body.updateInertiaWorld(true);
  return body;
}
