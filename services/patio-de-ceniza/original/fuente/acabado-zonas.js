// The footprint remains an editable mark. These finishes are painted onto the
// existing cached floor, without adding meshes, collisions, or another camera.
const acabadoZonas=(()=>{
  const swatches={stairs:[1,0,3],wall:[1,1,3.4]};
  const color={stairs:'#826d55',wall:'#615d51'};
  const tiles={};
  if(assets.marksMaterial)readImage(assets.marksMaterial).then(atlas=>{
    for(const [kind,[qx,qy]] of Object.entries(swatches)){
      const sample=document.createElement('canvas'),n=384;
      sample.width=sample.height=n*2;
      const c=sample.getContext('2d'),w=atlas.width/2,h=atlas.height/2;
      // Mirror adjacent copies so their edges meet without a repeating hard seam.
      for(let j=0;j<2;j++)for(let i=0;i<2;i++){
        c.save();c.translate(i*n+n*i,j*n+n*j);c.scale(i?-1:1,j?-1:1);
        c.drawImage(atlas,qx*w+8,qy*h+8,w-16,h-16,0,0,n,n);c.restore();
      }
      tiles[kind]=sample;
    }
    utilesCanvas.refreshFloor();
  }).catch(()=>{});
  function material(g,kind,alpha=1){
    const t=tiles[kind],p=t&&g.createPattern(t,'repeat');
    if(!p)return;
    const k=2*swatches[kind][2]/t.width;
    p.setTransform(new DOMMatrix([k,0,0,k,0,0]));
    g.save();g.globalAlpha*=alpha;g.fillStyle=p;g.fill();g.restore();
  }
  const key=(x,y)=>x+','+y;
  const sides=[[0,-1,0,0,1,0],[1,0,1,0,1,1],[0,1,1,1,0,1],[-1,0,0,1,0,0]];
  function edge(g,edges,fill,width,offset=0,filter=()=>true){
    g.beginPath();
    for(const [x,y,dx,dy,a,b,c,d] of edges)if(filter(dx,dy)){
      g.moveTo(x+a-dx*offset,y+b-dy*offset);g.lineTo(x+c-dx*offset,y+d-dy*offset);
    }
    g.strokeStyle=fill;g.lineWidth=width;g.stroke();
  }
  function wall(g,cells,has){
    const parts=cells.map(([x,y])=>{
      const l=!has(x-1,y),r=!has(x+1,y),t=!has(x,y-1),b=!has(x,y+1);
      return {x:x+(l?.17:0),y:y+(t?.18:0),w:1-(l?.17:0)-(r?.17:0),h:1-(t?.18:0)-(b?.24:0),l,r,t,b};
    });
    function shape(dx,dy,grow=0){
      g.beginPath();
      for(const {x,y,w,h} of parts)g.rect(x+dx-grow,y+dy-grow,w+2*grow+.001,h+2*grow+.001);
    }
    shape(.052,.105,.055);g.fillStyle='#11141353';g.fill();
    shape(.025,.081,.055);g.fillStyle='#1417156e';g.fill();
    shape(0,.154);g.fillStyle='#342d25';g.fill();material(g,'wall',.49);
    shape(0,0);g.fillStyle=color.wall;g.fill();material(g,'wall',.92);
    for(const {x,y,w,h,l,r,t,b} of parts){
      g.lineWidth=.024;g.strokeStyle='#c1b399ad';g.beginPath();
      if(t){g.moveTo(x,y+.011);g.lineTo(x+w,y+.011);}
      if(l){g.moveTo(x+.011,y);g.lineTo(x+.011,y+h);}
      g.stroke();
      g.lineWidth=.025;g.strokeStyle='#25211bba';g.beginPath();
      if(b){g.moveTo(x,y+h);g.lineTo(x+w,y+h);}
      if(r){g.moveTo(x+w,y);g.lineTo(x+w,y+h);}
      g.stroke();
    }
  }
  function stairs(g,area,path){
    const dir=({n:0,e:1,s:2,w:3})[area.facing]||0;
    const turn=(x,y)=>dir===1?[y,-x]:dir===2?[-x,-y]:dir===3?[-y,x]:[x,y];
    const bands=new Map();
    for(const [x,y] of area.cells){
      const [a,b]=turn(x+.5,y+.5), row=Math.floor(b);
      if(!bands.has(row))bands.set(row,[]);bands.get(row).push(Math.floor(a));
    }
    const min=Math.min(...bands.keys()),max=Math.max(...bands.keys());
    g.fillStyle='#26211c';g.fill(path);
    g.clip(path);g.rotate(dir*Math.PI/2);
    for(const [row,cols] of bands){
      cols.sort((a,b)=>a-b);
      for(let i=0;i<cols.length;){
        const first=cols[i];let last=first;
        while(++i<cols.length&&cols[i]===last+1)last=cols[i];
        const x=first+.10,w=last-first+.80;
        for(let k=0;k<4;k++){
          const y=row+k/4+.016,d=(row-min+k/4)/(max-min+1);
          g.beginPath();g.rect(x,y,w,.249);
          g.fillStyle=color.stairs;g.fill();material(g,'stairs',.88);
          g.fillStyle='rgba(25,19,17,'+(.07+d*.32)+')';g.fill();
          const riser=g.createLinearGradient(0,y+.178,0,y+.245);
          riser.addColorStop(0,'#2d2822d9');riser.addColorStop(1,'#181719f1');
          g.fillStyle=riser;g.fillRect(x,y+.185,w,.066);
          g.fillStyle='#d2c5a5bb';g.fillRect(x,y+.171,w,.015);
          g.fillStyle='#0c100f6b';g.fillRect(x-.021,y,.025,.25);g.fillRect(x+w,y,.026,.25);
        }
      }
    }
  }
  function floor(g,area){
    const kind=area.kind;if(!(swatches[kind]||kind==='water'||kind==='hazard')||!area.cells.length)return false;
    const cells=area.cells,keys=new Set(cells.map(([x,y])=>key(x,y))),has=(x,y)=>keys.has(key(x,y));
    const edges=[];
    const p=new Path2D();
    for(const [x,y] of cells){
      p.rect(x,y,1,1);
      for(const s of sides)if(!has(x+s[0],y+s[1]))edges.push([x,y,...s]);
    }
    g.save();g.lineCap='square';g.lineJoin='round';
    if(kind==='wall')wall(g,cells,has);
    else if(kind==='stairs')stairs(g,area,p);
    else{
      g.clip(p);
      if(kind==='water'){
        g.fillStyle='#175d628c';g.fill(p);
        edge(g,edges,'#102b3088',.105,.039);
        edge(g,edges,'#85c4bb85',.022,.028);
      }else{
        // Same visual vocabulary as the 2D zone: transparent red, diagonal
        // hatching and one outside edge. No assumptions about the hazard.
        const xs=cells.map(c=>c[0]),ys=cells.map(c=>c[1]);
        const l=Math.min(...xs),r=Math.max(...xs)+1,t=Math.min(...ys),b=Math.max(...ys)+1;
        g.fillStyle='#ef44442a';g.fill(p);
        g.beginPath();
        for(let x=l-(b-t);x<=r+.25;x+=.29){
          g.moveTo(x,b);g.lineTo(x+b-t,t);
        }
        g.strokeStyle='#ef44444a';g.lineWidth=.11;g.stroke();
        edge(g,edges,'#491e22c2',.086,.024);
        edge(g,edges,'#ee6b61df',.035,.029);
      }
    }
    g.restore();return true;
  }
  return {floor,ready:()=>Boolean(tiles.stairs)};
})();

