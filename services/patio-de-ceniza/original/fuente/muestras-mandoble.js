// Las dos posiciones se miden sobre cada
// fotografía y se comparten con el tallado, la colisión y el agarre de la mesa.
const swordFinishes={
  cuna:{name:'Cuna de ante',seats:[[.147,.745],[.325,.745]],art:[.397,.018,.588,.964],feather:[.22,.025,.07,.07],
    title:[.031,.16],centered:false,metal:false},
  pano:{name:'Carril de paño',seats:[[.818,.29],[.818,.72]],art:[.018,.015,.643,.955],feather:[.04,.09,.035,.36],
    title:[.051,.665],centered:false,metal:false},
  cantos:{name:'Cantoneras de hierro',seats:[[.115,.835],[.885,.835]],art:[.147,.012,.706,.968],feather:[.14,.14,.025,.34],
    title:[.483,.662],centered:true,metal:true}
};
const swordWorkshop=document.body.hasAttribute('data-muestrario');
const defaultSwordFinish=swordWorkshop&&!sweepVariant?'cuna':'pano';
const requestedFinish=swordWorkshop?new URLSearchParams(location.search).get('montura'):null;
const finishId=Object.hasOwn(assets.swordSamples,requestedFinish)?requestedFinish:defaultSwordFinish;
const swordSample={...swordFinishes[finishId],texture:new Image(),paintFace:paintSampleFace,paintWell:paintSampleWell};
swordSample.texture.src=assets.swordSamples[finishId];
if(sweepVariant)document.title='Barrido · Patio de Ceniza';
else if(swordWorkshop)document.title=swordSample.name+' · Mandoble de Bran';

function swordArtBounds(id,w,h){
  const image=fittedPieces[id].illustration,[u,v,du,dv]=swordSample.art;
  const scale=Math.min(w*du/image.naturalWidth,h*dv/image.naturalHeight);
  const aw=image.naturalWidth*scale,ah=image.naturalHeight*scale;
  const x=w*(u+du/2)-aw/2,y=h*(v+dv/2)-ah/2;
  return {x,y,aw,ah};
}
function paintSampleFace(g,id,w,h,foot,caption){
  const {x,y,aw,ah}=swordArtBounds(id,w,h);
  const mask=document.createElement('canvas');
  mask.width=g.canvas.width;mask.height=g.canvas.height;
  const ink=mask.getContext('2d');
  ink.scale(mask.width/w,mask.height/h);
  ink.fillRect(x,y,aw,ah);ink.globalCompositeOperation='destination-in';
  const [l,r,t,b]=swordSample.feather;
  const across=ink.createLinearGradient(x,0,x+aw,0),down=ink.createLinearGradient(0,y,0,y+ah);
  for(const [gradient,start,end] of [[across,l,r],[down,t,b]]){
    gradient.addColorStop(0,'transparent');gradient.addColorStop(start,'#000');
    gradient.addColorStop(1-end,'#000');gradient.addColorStop(1,'transparent');
    ink.fillStyle=gradient;ink.fillRect(0,0,w,h);
  }
  // La ventana y la sombra se imprimen una vez. Al mover la carta, la hoja
  // se ve a través de ese fundido sin repintar la madera, el nombre o los d8.
  g.save();g.drawImage(swordSample.texture,0,0,w,h);
  g.globalCompositeOperation='destination-out';g.drawImage(mask,0,0,w,h);
  if(swordSample.title[1]>.5){
    const shade=ink.createLinearGradient(0,h*.48,0,h*.89);
    shade.addColorStop(0,'transparent');shade.addColorStop(.52,'#261e1838');shade.addColorStop(1,'#211a15cc');
    ink.globalCompositeOperation='source-in';ink.fillStyle=shade;ink.fillRect(0,0,w,h);
    g.globalCompositeOperation='lighter';g.drawImage(mask,0,0,w,h);
  }
  g.restore();
  g.save();
  const [left,top]=swordSample.title;
  if(swordSample.centered)g.textAlign='center';
  g.shadowColor='#20150ede';g.shadowBlur=h*.016;g.shadowOffsetY=h*.006;
  letterTablet(g,id,w,h,foot,caption,w*left,h*top);g.restore();
}

function paintSampleWell(g,s){
  const depth=-s.inset/s.size;
  if(!swordSample.metal){
    // La presión cambia la dirección del pelo, con una transición suave en los extremos.
    g.save();wellPlane(g,s,depth*.45);g.scale(.92,.85);
    const nap=g.createRadialGradient(-.13,-.25,.16,0,0,1);
    nap.addColorStop(0,'rgba(28,17,10,.19)');nap.addColorStop(.59,'rgba(30,20,12,.14)');
    nap.addColorStop(.80,'rgba(35,25,15,.065)');nap.addColorStop(1,'transparent');
    g.fillStyle=nap;g.fillRect(-1,-1,2,2);g.restore();return;
  }
  const lip=pocketPoints(s,1.04),bottom=pocketPoints(s,.87,depth),r=s.radius,c=s.surfaceScreen;
  g.save();trace(g,lip);g.clip();
  const rim=g.createLinearGradient(c.x-r*.4,c.y-r*.7,c.x+r*.4,c.y+r*.8);
  rim.addColorStop(0,'#191a18');rim.addColorStop(.5,'#3b3932');rim.addColorStop(1,'#817b6b');
  g.fillStyle=rim;g.fill();
  trace(g,bottom);g.clip();wellPlane(g,s,depth);
  const w=slabSizes[s.id][0]/s.size,h=slabSizes[s.id][1]/s.size;
  g.drawImage(swordSample.texture,-s.u*w,-s.v*h,w,h);
  const shade=g.createLinearGradient(-.32,-.8,.36,.66);
  shade.addColorStop(0,'rgba(16,15,12,.66)');shade.addColorStop(.54,'rgba(20,20,18,.32)');
  shade.addColorStop(1,'rgba(30,29,24,.26)');
  g.fillStyle=shade;g.fillRect(-1.16,-1.16,2.32,2.32);g.restore();
}
