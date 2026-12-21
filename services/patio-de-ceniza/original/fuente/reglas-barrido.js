// Cada crítico se puede asignar a su propia peana. La variante vinculada
// conserva la relación con el dado que lo originó durante todo el Barrido.
function sweepStrikeId(result, freeCriticals = true) {
  return freeCriticals ? result.id : result.root ?? result.id;
}

function sweepRecipient(result, results, freeCriticals = true) {
  const id = sweepStrikeId(result, freeCriticals);
  const root = result.id === id ? result : results.find(r => r.id === id && r.root == null);
  return root?.target ?? null;
}

function sweepGroups(eligible, results, freeCriticals = true) {
  const groups = new Map();
  for (const result of results) {
    const id = sweepRecipient(result, results, freeCriticals);
    if (!eligible.includes(id)) continue;
    if (!groups.has(id)) groups.set(id, {id, dice: [], pressure: 0});
    const group = groups.get(id);
    group.dice.push(result);
    group.pressure += result.value;
  }
  return [...groups.values()];
}

function sweepReady(eligible, results, freeCriticals = true) {
  return eligible.length > 0 && eligible.length <= 2 && results.length > 0
    && new Set(results.map(r => r.id)).size === results.length
    && results.every(r => Number.isInteger(r.value) && r.value > 0 && eligible.includes(sweepRecipient(r, results, freeCriticals)));
}

function pressureAgainst(pressure, guard, cd, life) {
  const net = Math.max(0, pressure - guard);
  return {net, damage: Math.min(life, Math.floor(net / cd)), surplus: Math.max(0, guard - pressure)};
}

if (typeof module === 'object' && module.exports) module.exports = {sweepStrikeId, sweepRecipient, sweepGroups, sweepReady, pressureAgainst};
