// Las posiciones reglamentarias son la esquina de la huella con menores x e y.
const testedSizes=[.5,1,2,3,4],params=new URLSearchParams(location.search);
function readSize(key){if(sweepVariant)return 1;const n=Number(params.get(key));return playerView&&testedSizes.includes(n)?n:1;}
const sizes={hero:readSize(params.has('jugador')?'jugador':'yerma'),foe:readSize('goblin')};
const footprint=role=>Math.max(1,sizes[role]);
let columns=Math.max(6,footprint('hero')+footprint('foe')+2);
let rows=Math.max(4,Math.max(footprint('hero'),footprint('foe'))+1);
const standardPair=()=>footprint('hero')===1&&footprint('foe')===1;
function baseCenter(p,role){
  const half=(footprint(role)-1)/2;return {x:p.x+half,y:p.y+half};
}
function baseDistance(h=hero.home,f=foeCell){
  const hs=footprint('hero')-1,fs=footprint('foe')-1;
  return Math.max(0,h.x-f.x-fs,f.x-h.x-hs,h.y-f.y-fs,f.y-h.y-hs);
}
function insideBase(p,anchor,role){
  const s=footprint(role);
  return p.x>=anchor.x&&p.x<anchor.x+s&&p.y>=anchor.y&&p.y<anchor.y+s;
}
function legalBase(p,role='hero'){
  const s=footprint(role);
  if(!p||p.x<0||p.y<0||p.x+s>columns||p.y+s>rows)return false;
  if(sweepVariant&&role==='foe'&&sweepFoeAt(p,1-sweep.active))return false;
  if(!health||standardPair())return true;
  return (role==='hero'?baseDistance(p,foeCell):baseDistance(hero.home,p))>0;
}
function inDuel(h=hero.home,f=foeCell){
  if(!health)return false;
  const distance=baseDistance(h,f);
  return standardPair()?distance===0:Math.min(footprint('hero'),footprint('foe'))===1&&distance===1;
}
function placement(){
  if(standardPair())return [{x:2,y:2},{x:3,y:2}];
  const hs=footprint('hero'),fs=footprint('foe'),x=Math.floor((columns-hs-fs-1)/2);
  return [{x,y:Math.floor((rows-hs)/2)},{x:x+hs+1,y:Math.floor((rows-fs)/2)}];
}
const neighbors=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
let routes=null;
function moveCost(p,role='hero'){
  if(!legalBase(p,role))return Infinity;
  const origin=role==='hero'?hero.home:foeCell;
  if(standardPair())return gap(origin,p);
  const key=[role,hero.home.x,hero.home.y,foeCell.x,foeCell.y,health>0].join('/');
  if(routes?.key!==key){
    const costs=new Map([[origin.y*columns+origin.x,0]]),queue=[origin];
    for(let i=0;i<queue.length;i++){
      const a=queue[i],cost=1+costs.get(a.y*columns+a.x);
      for(const [dx,dy] of neighbors){
        const b={x:a.x+dx,y:a.y+dy},id=b.y*columns+b.x;
        if(legalBase(b,role)&&!costs.has(id)){costs.set(id,cost);queue.push(b);}
      }
    }
    routes={key,costs};
  }
  return routes.costs.get(p.y*columns+p.x)??Infinity;
}
function nearestContact(target){
  let best=null,score=Infinity;
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
    const p={x,y},cost=moveCost(p);
    if(baseDistance(p)!==1||!Number.isFinite(cost))continue;
    const rank=cost*100+distance(baseCenter(p,'hero'),target);
    if(rank<score){score=rank;best=p;}
  }
  return best;
}
function approachHero(){
  for(let n=0;n<3&&baseDistance()>1;n++){
    let next=null,best=baseDistance();
    for(const [dx,dy] of neighbors){
      const p={x:foeCell.x+dx,y:foeCell.y+dy},d=baseDistance(hero.home,p);
      if(legalBase(p,'foe')&&(d<best||d===best&&next&&distance(p,hero.home)<distance(next,hero.home))){best=d;next=p;}
    }
    if(!next)break;Object.assign(foeCell,next);
  }
}
function sizeText(role){const n=sizes[role];return n===.5?'½ × ½':n+' × '+n;}
