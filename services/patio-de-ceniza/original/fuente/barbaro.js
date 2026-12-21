// Perfil de la prueba del Patio. Los dos conjuntos ya están preparados al entrar.
let heroMax=playerView?8:7;
const sets=[
  fitTable?{name:'Hacha y escudo',weapon:'Hacha de mano',art:'hacha',sides:6,profile:1,cost:1,cd:7}:
    {name:'Espada y escudo',weapon:'Espada',art:'espada',sides:8,profile:1,cost:1,cd:7},
  {name:'Mandoble',weapon:'Mandoble',art:'mandoble',sides:8,profile:2,cost:2,cd:6}
];
function activeSet(){return fitTable&&room?.bench?.gear?setData():sets[room.loadout||0];}
function heroCD(){return partidaDirigida&&direccion.estado?.actors.find(a=>a.id==='bran')?.cd|| (playerView?activeSet().cd:6);}
function canPayWeapon(){return room.selected.size>=(playerView?activeSet().cost:1);}
function recordFury(a){
  if(!playerView||a.furyResolved)return;
  const fromDamage=a.defender==='hero'&&a.blocks>0?1:0;
  const fromWeapon=a.attacker==='hero'&&a.weaponMaximum?1:0;
  const gain=Math.min(2-room.furyGained,3-room.fury,fromDamage+fromWeapon+(a.exposed?1:0));
  room.fury+=gain;room.furyGained+=gain;a.furyResolved=true;
  if(gain){room.furyNotice={gain,at:elapsed};announce('+'+gain+' de Furia');}
}
function currentSetChangeAllowed(){return ready&&!heldDie&&!flight&&mode==='idle'&&['round','turn'].includes(room.phase);}
function equipSet(index,dieIndex){
  if(!currentSetChangeAllowed()||index===room.loadout||!sets[index])return;
  if(room.phase==='turn'){
    const d=room.dice[dieIndex];
    if(!d||d.spent)return;
    d.spent=true;room.reserved.delete(dieIndex);room.selected.delete(dieIndex);
  }
  room.selected.clear();room.furyPins.clear();room.loadout=index;room.result='';clearStockSpace();
  paintHud();announce(sets[index].name+' equipado. CD '+heroCD()+'.');
}
function canStakeFury(){return ['turn','pay'].includes(room.phase)&&mode==='idle'&&canAttack();}
function placeFuryMark(index,armed){
  if(!canStakeFury()||!Number.isInteger(index)||index<0||index>=room.fury)return;
  if(armed)room.furyPins.add(index);
  else room.furyPins.delete(index);
  paintHud();announce(room.furyStake+' de Furia preparada.');
}
