const {test}=require('node:test');
const assert=require('node:assert/strict');
const {sweepStrikeId,sweepGroups,sweepReady,pressureAgainst}=require('../fuente/reglas-barrido.js');

test('cada dado entero, incluidos los de acción, Furia y Crítico, conserva su identidad al cambiar de peana',()=>{
  const targets=[0,1],results=[5,3,8,6,8,8,2].map((value,id)=>({id,value,target:id%2}));
  assert.ok(sweepReady(targets,results));
  assert.deepEqual(sweepGroups(targets,results).map(g=>g.pressure),[23,17]);
  results[2].target=1;
  const groups=sweepGroups(targets,results);
  assert.deepEqual(groups.map(g=>g.pressure),[15,25]);
  assert.deepEqual(groups[1].dice.map(r=>r.id),[1,2,3,5]);
});

test('el mismo gesto concentra en uno de los enemigos a alcance o golpea a dos',()=>{
  const dice=[{id:0,value:4,target:0},{id:1,value:4,target:null}];
  assert.equal(sweepReady([0,1],dice),false);
  dice[1].target=0;assert.ok(sweepReady([0,1],dice));
  assert.deepEqual(sweepGroups([0,1],dice).map(g=>[g.id,g.pressure]),[[0,8]]);
  dice[1].target=1;assert.ok(sweepReady([0,1],dice));
  assert.equal(sweepReady([0],dice),false);
  assert.equal(sweepReady([0,1],[...dice,dice[1]]),false);
  assert.equal(sweepReady([0,1,2],dice),false);
  dice[1].target=null;assert.equal(sweepReady([0,1],dice),false);
});

test('en la variante vinculada el crítico sigue a su propio dado de arma o Furia',()=>{
  const dice=[{id:0,value:8,target:0},{id:1,value:8,target:1},{id:2,value:8,root:0},{id:3,value:5,root:1},{id:4,value:3,root:0}];
  assert.ok(sweepReady([0,1],dice,false));
  assert.deepEqual(sweepGroups([0,1],dice,false).map(g=>g.pressure),[19,13]);
  dice[0].target=null;
  assert.equal(sweepReady([0,1],dice,false),false);
  dice[0].target=1;assert.deepEqual(sweepGroups([0,1],dice,false).map(g=>g.pressure),[32]);
  dice[4].root=99;assert.equal(sweepReady([0,1],dice,false),false);
});

test('una cadena larga completa cabe en el reparto y los máximos repetidos cuentan por separado',()=>{
  const many=Array.from({length:71},(_,id)=>({id,value:id===70?3:8,target:id%2}));
  assert.ok(sweepReady([0,1],many));
  assert.deepEqual(sweepGroups([0,1],many).map(g=>g.pressure),[283,280]);
});

test('un crítico libre conserva su origen y cuenta en una sola peana',()=>{
  const dice=[{id:0,value:8,target:0},{id:1,value:8,root:0,target:1},{id:2,value:3,root:0,target:null}];
  assert.equal(sweepStrikeId(dice[2],false),0);
  assert.equal(sweepStrikeId(dice[2]),2);
  assert.ok(sweepReady([0,1],dice,false));
  assert.equal(sweepReady([0,1],dice),false);
  dice[2].target=1;
  assert.deepEqual(sweepGroups([0,1],dice).map(g=>g.pressure),[8,11]);
  assert.deepEqual(sweepGroups([0,1],dice,false).map(g=>g.pressure),[19]);
  assert.equal(sweepReady([0],dice),false);
});

test('la defensa, la CD, el excedente y los bloques que quedan se resuelven por enemigo',()=>{
  assert.deepEqual(pressureAgainst(13,4,5,2),{net:9,damage:1,surplus:0});
  assert.deepEqual(pressureAgainst(19,0,5,5),{net:19,damage:3,surplus:0});
  assert.deepEqual(pressureAgainst(8,3,5,2),{net:5,damage:1,surplus:0});
  assert.deepEqual(pressureAgainst(2,4,5,2),{net:0,damage:0,surplus:2});
  assert.deepEqual(pressureAgainst(40,0,5,2),{net:40,damage:2,surplus:0});
});
