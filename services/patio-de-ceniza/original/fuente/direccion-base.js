const $ = id => document.getElementById(id);
const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));
const mix = (a,b,t) => a+(b-a)*t;
const ease = t => t*t*(3-2*t);
const columns=6, view={cols:6,rows:4,q:.87,portrait:false}, radius=.39;
const portraits={}, ctx=$('board').getContext('2d');
const textures={ivory:'hueso',jade:'jade',rust:'cobre',steel:'acero',amber:'ambar',lapis:'lapis',obsidian:'obsidiana',critical:'critico'};
const assets={dice:Object.fromEntries(Object.entries(textures).map(([key,name])=>[key,'/arte/dado-'+name+'.webp']))};
assets.dice.garnetFracture='/arte/fractura-granate.webp';
function readImage(src){
  return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('No se ha podido cargar la ilustración.'));img.src=src;});
}
