// node --test scripts/test_velada_peanas.cjs
// Con VELADA_URL se añade la prueba de manos, lupa y vuelta en una mesa aislada.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '../services/patio-de-ceniza/relieve');
const read = (name) => fs.readFileSync(path.join(dir, name + '.js'), 'utf8');
const cantoEn = vm.runInNewContext(read('asiento-duelo') + '\ncantoEn');
const selected = 4;
const identity = (key, geometry) => geometry;

function studio({ search = '', invalid = false, document, Image } = {}) {
  const calls = [];
  const medallionArt = new WeakMap();
  const coins = vm.runInNewContext(
    read('esculturas') + '\n' + read('peanas') + '\ncunosDeMesa',
    {
      EventTarget,
      URLSearchParams,
      document,
      Image,
      location: { search },
      pawnMark: { selected },
      medallionArt,
      catalogoEsculturas: {},
      visualDirty: false,
      fetch: async (url) => {
        calls.push(url);
        const data = fs.readFileSync(
          path.join(dir, 'estudio', path.basename(url))
        );
        const buffer = data.buffer.slice(
          data.byteOffset,
          data.byteOffset + data.length
        );
        return {
          ok: true,
          arrayBuffer: async () => (invalid ? buffer.slice(0, 40) : buffer),
        };
      },
    }
  );
  return { coins, calls, medallionArt };
}

// Comparar la silueta de la malla VEL1 real con la función usada en la embestida.
// La tolerancia cubre el redondeo del exportador y los segmentos del aro.
function silhouette({ rim, feet, bands, serpents }, scale = 1) {
  for (let i = 0; i < 64; ++i) {
    const t = (i * Math.PI) / 32;
    const dir = { x: Math.cos(t), y: Math.sin(t) };
    const contact = cantoEn({ grande: !!feet, tamano: 1 }, dir);
    let far = 0;
    for (const part of [rim, feet, bands, serpents]) {
      if (!part) continue;
      const v = part.vertices;
      const k = part === rim ? scale : 1;
      for (let j = 0; j < v.length; j += 9)
        far = Math.max(far, k * (dir.x * v[j] + dir.y * v[j + 1]));
    }
    assert.ok(
      Math.abs(contact - far) < 0.0007,
      'Contacto en ' + i + ': ' + far + ' frente a ' + contact
    );
  }
}

function windowAndMetal({ vertices: v }) {
  let edge = 0,
    bottom = 1;
  for (let i = 0; i < v.length; i += 9) {
    const z = v[i + 2],
      light = v[i + 6],
      kind = v[i + 8];
    bottom = Math.min(bottom, z);
    assert.ok(z >= 0 && z < 0.2);
    assert.ok(light >= 0.319 && light <= 1);
    assert.ok(kind >= 211 && kind <= 222);
    if (kind !== 222) continue;
    assert.ok(Math.abs(z - 0.139) < 0.00004, 'El retrato debe quedar plano');
    edge = Math.max(edge, Math.hypot(v[i], v[i + 1]));
  }
  assert.ok(Math.abs(edge - 0.388) < 0.00006);
  assert.ok(bottom < 0.002);
}

function hasJewel(part) {
  const { vertices } = part;
  for (let i = 8; i < vertices.length; i += 9)
    if (vertices[i] === 217 || vertices[i] === 218) return true;
  return false;
}

// VEL1 duplica vértices en las aristas con dos normales o acabados distintos.
// Comprobar el metal ya cuantizado, donde una punta fina podría desaparecer.
function closedRelief({ vertices, elements }, feather) {
  const positions = new Map();
  const points = [];
  const edges = new Set();
  for (let i = 0; i < vertices.length; i += 9) {
    const cut = vertices[i + 7];
    if (feather !== undefined) {
      if (Math.abs(cut - 0.5) < 0.001) continue;
      assert.ok(feather ? cut > 0.53 : cut < 0.46);
    }
    const xyz = vertices.subarray(i, i + 3).join(',');
    if (!positions.has(xyz)) positions.set(xyz, positions.size);
    points[i / 9] = positions.get(xyz);
  }
  assert.ok(positions.size > 0, 'Falta el relieve');
  for (let i = 0; i < elements.length; i += 3) {
    const a = points[elements[i]],
      b = points[elements[i + 1]],
      c = points[elements[i + 2]];
    if (a === undefined && b === undefined && c === undefined) continue;
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      assert.ok(u !== undefined && v !== undefined && u !== v);
      const key = u * positions.size + v;
      assert.ok(!edges.has(key), 'Arista repetida o invertida');
      edges.add(key);
    }
  }
  assert.ok(edges.size > 0);
  for (const key of edges) {
    const from = Math.floor(key / positions.size),
      to = key % positions.size;
    assert.ok(edges.has(to * positions.size + from), 'Arista abierta');
  }
}

test('Plumas, colmillos y escamas conservan el relieve cerrado en ambos perfiles', async () => {
  const { coins } = studio({ search: '?peanas=aros' });
  coins.model(identity, 'hero', true, 0, false);
  await coins.load();
  await new Promise(setImmediate);
  for (const lean of [true, false]) {
    const hero = coins.model(identity, 'hero', lean, 0, false);
    const foe = coins.model(identity, 'foe', lean, 0, 0.5);
    closedRelief(hero.rim, true);
    closedRelief(foe.rim, false);
    const large = coins.model(identity, 'foe', lean, 0, 1);
    closedRelief(large.feet);
    closedRelief(large.bands);
    closedRelief(large.serpents);
  }
});

test('La peana de serie no monta gemas ni engastes en ninguna de sus caras', async () => {
  const { coins, calls } = studio({ search: '?peanas=aros' });
  const get = (side, lean, preview) =>
    coins.model(identity, side, lean, selected, 0.5, preview);
  get('hero', true, false);
  await coins.load();
  await new Promise(setImmediate);
  for (const role of ['hero', 'foe']) {
    for (const [lean, preview] of [
      [true, false],
      [false, false],
      [false, true],
    ]) {
      const bare = get(role, lean, preview);
      assert.equal(bare.jewels.length, 0);
      coins.compare();
      const other = get(role, lean, preview);
      for (const key of ['rim', 'seal', 'feet', 'clips']) {
        assert.equal(other[key], bare[key]);
        if (bare[key]) assert.equal(hasJewel(bare[key]), false);
      }
      assert.equal(other.jewels.length, preview ? 3 : 2);
      assert.ok(other.jewels.every(hasJewel));
      coins.compare();
      assert.equal(get(role, lean, preview).jewels.length, 0);
    }
  }
  assert.equal(calls.length, 2);
});

test('Los dos cuños conservan retrato, base, selección y contorno de duelo a ambas densidades', async () => {
  const { coins, calls } = studio({ search: '?peanas=aros' });
  assert.equal(coins.size(0.5), 0.64);
  assert.equal(coins.size(1), 1.04);
  assert.equal(coins.size(2), 2.08);
  const piece = (role, lean) => coins.model(identity, role, lean, 0, 0.5);
  assert.equal(piece('hero', true), null);
  await new Promise(setImmediate);
  assert.equal(coins.estado, 'ligera');
  await coins.load();
  assert.equal(
    coins.estado,
    'ligera',
    'Acercar la lupa no cambia la calidad de la mesa'
  );
  for (const role of ['hero', 'foe']) {
    const display = coins.model(identity, role, false, selected, 0.5, true);
    assert.ok(display.clips && display.seal && !display.feet);
    const lite = piece(role, true);
    assert.ok(lite.rim.elements.length < 0.3 * display.rim.elements.length);
    for (const lean of [true, false]) {
      const pawn = piece(role, lean);
      assert.equal(pawn.clips, null);
      assert.equal(pawn.feet, null);
      assert.equal(pawn.seal, null);
      windowAndMetal(pawn.rim);
      silhouette(pawn);
    }
  }
  assert.equal(coins.estado, 'detalle');
  assert.equal(calls.length, 2, 'Una descarga por densidad');
});

test('De una a cuatro casillas, cada cabeza suma un tamaño sin cambiar el contacto circular', async () => {
  const { coins, calls } = studio({ search: '?peanas=aros' });
  coins.model(identity, 'foe', true, 0, 0.5);
  await coins.load();
  await new Promise(setImmediate);
  const basis = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  for (const lean of [true, false]) {
    const piece = (cells) =>
      coins.model(identity, 'foe', lean, selected, cells);
    const single = piece(1);
    const covers = new Set();
    assert.equal(coins.inset(piece(0.5), basis), basis);
    for (const cells of [0.5, 1, 2, 3, 4]) {
      const body = { tamano: coins.size(cells), grande: cells >= 1 };
      assert.equal(coins.footprint(body), cells);
      const cast = piece(cells);
      if (cells < 1) {
        assert.equal(cast.serpents, null);
        assert.equal(cast.bands, null);
        continue;
      }
      for (const key of ['feet', 'bands', 'rim', 'clips'])
        assert.equal(cast[key], single[key]);
      assert.equal(cast.serpents, piece(cells).serpents);
      assert.equal(
        cast.serpents.elements.length,
        single.serpents.elements.length * cells
      );
      for (const part of [cast.feet, cast.bands, cast.rim, cast.serpents]) {
        assert.equal(hasJewel(part), false);
        assert.ok(part.vertices.length / 9 <= 65536);
      }
      covers.add(cast.serpents);
      const axes = coins.inset(cast, basis);
      assert.equal(axes[0], axes[4]);
      assert.equal(
        axes[8],
        1,
        'El retrato se mantiene a la altura de su asiento'
      );
      silhouette(cast, axes[0]);
      const turn = coins.twist(basis, -0.17);
      assert.ok(Math.abs(Math.hypot(turn[0], turn[1]) - 1) < 1e-7);
      assert.deepEqual(turn.slice(6), basis.slice(6));
      assert.equal(coins.twist(basis, 0), basis);
    }
    assert.equal(covers.size, 4);
    coins.compare();
    assert.equal(piece(0.5).jewels.length, 2);
    for (const cells of [1, 2, 3, 4])
      assert.equal(piece(cells).jewels.length, 0);
    coins.compare();
  }
  assert.equal(calls.length, 2);
});

test('A y D conservan la estampa plana en los seis retratos y sólo cambian el canto', async () => {
  const { coins, calls, medallionArt } = studio({ search: '?peanas=cobre' });
  const keys = [
    '/retratos/31afd81e5875ca3a199753a1.webp?v=11',
    '/retratos/31c019a0e8464ab78c478f0f.webp',
    '/retratos/c2b2f55583752604cd8dd160.webp',
    '/retratos/feed43465c17184dcb65021a.webp',
    'goblinPawn',
    'branPawn',
  ];
  const get = (lean, image, cells = 1) =>
    coins.model(identity, 'foe', lean, selected, cells, false, image);
  assert.equal(get(true, {}), null);
  await coins.load();
  await new Promise(setImmediate);
  const images = keys.map((key, i) => {
    const img = {};
    medallionArt.set(img, key);
    assert.equal(coins.mold(img), 3 + i);
    return img;
  });
  for (const lean of [true, false]) {
    const flat = get(lean, images[0]);
    assert.equal(coins.acabado, 'cobre');
    const plate = flat.painting.vertices;
    for (let i = 0; i < plate.length; i += 9) {
      assert.equal(plate[i + 2], plate[2]);
      assert.equal(plate[i + 8], 236);
    }
    coins.compare();
    assert.equal(coins.acabado, 'patina');
    const cameo = get(lean, images[0]);
    for (const part of [flat, cameo]) {
      closedRelief(part.rim);
      assert.equal(hasJewel(part.rim), false);
      assert.equal(part.jewels.length, 0);
      assert.ok(!part.feet && !part.clips && !part.bands && !part.serpents);
      const rim = part.rim.vertices;
      let outer = 0;
      for (let j = 0; j < rim.length; j += 9)
        outer = Math.max(outer, Math.hypot(rim[j], rim[j + 1]));
      assert.ok(Math.abs(outer - 0.43) < 0.001);
    }
    assert.notEqual(cameo.rim, flat.rim);
    let radius = 0;
    for (let i = 0; i < plate.length; i += 9) {
      radius = Math.max(radius, Math.hypot(plate[i], plate[i + 1]));
      assert.ok(Math.abs(plate[i + 2] - .101) < .0001);
    }
    assert.ok(Math.abs(radius - .414) < .0001);
    for (const image of images)
      for (const size of [0.5, 1, 2, 3, 4])
        assert.equal(get(lean, image, size).painting, flat.painting);
    assert.equal(
      get(lean, {}).painting,
      flat.painting,
      'No aplicar la cara de otro a un retrato personalizado'
    );
    coins.compare();
    assert.equal(get(lean, images[0]).painting, flat.painting);
  }
  assert.equal(calls.length, 2);
  assert.ok(calls.every((s) => s.includes('monedas')));
});

test('Bran conserva el borde superior y la resolución de su óleo en los dos cantos', () => {
  const calls = [];
  const document = {
    createElement(tag) {
      assert.equal(tag, 'canvas');
      return { getContext: () => ({ drawImage: (...args) => calls.push(args) }) };
    },
  };
  const { coins, medallionArt } = studio({ search: '?peanas=patina', document });
  const image = { width: 600, height: 900 };
  const face = coins.portrait(image, 'branPawn');
  assert.equal(face.width, 600);
  assert.equal(face.height, 600);
  assert.deepEqual(calls, [[image, 0, 0, 600, 600, 0, 0, 600, 600]]);
  assert.equal(medallionArt.get(face), 'branPawn');
  coins.compare();
  assert.equal(coins.mold(face), 8);
  assert.equal(calls.length, 1);
});

test('El surco de bronce rodea la estampa de Pátina incluso en la malla ligera', async () => {
  const { coins } = studio({ search: '?peanas=patina' });
  await coins.load();
  const part = (lean) => coins.model(identity, 'hero', lean, 0, 0.5);
  part(true);
  await new Promise(setImmediate);
  for (const lean of [false, true]) {
    const { vertices } = part(lean).rim;
    const sections = new Set();
    for (let i = 0; i < vertices.length; i += 9) {
      const [x, y, z] = vertices.subarray(i, i + 3);
      if (Math.abs(y) > .0001 || x <= 0) continue;
      const material = vertices[i + 8];
      if (material === 235 && z < .07) sections.add('madera');
      if (material !== 234) continue;
      if (x > .417 && z > .108) sections.add('exterior');
      if (x > .411 && x < .416 && z < .107 && z > .103) sections.add('surco');
      if (x > .405 && x < .411 && z > .107) sections.add('interior');
    }
    assert.deepEqual(sections, new Set(['madera', 'exterior', 'surco', 'interior']));
  }
});

test('La cripta lleva Pátina sin comparador y admite los enlaces anteriores', async () => {
  const { coins } = studio({ search: '?ficha=bran&duelo=1&combate=velas' });
  assert.equal(coins.acabado, 'patina');
  assert.equal(coins.comparador, false);
  await coins.load();
  const bran = coins.model(identity, 'hero', false, selected, 0.5);
  assert.equal(bran.painting.vertices[8], 236);
  const old = studio({ search: '?peanas=relieve' }).coins;
  assert.equal(old.acabado, 'patina');
  assert.equal(old.comparador, true);
  assert.equal(studio({search: '?combate=ogro'}).coins.prueba, false);
  for (const f of ['monedas.bin', 'monedas-ligeras.bin'])
    assert.ok(fs.statSync(path.join(dir, 'estudio', f)).size < 480 * 1024);
});

test('Todas las fichas llevan el canto liso, sin aro trenzado ni serpientes', async () => {
  const { coins, calls, medallionArt } = studio({ search: '?ficha=bran&duelo=1&combate=ogro' });
  const bran = {}, other = {}, ogre = {};
  medallionArt.set(bran, 'branPawn');
  medallionArt.set(other, '/retratos/mi-heroe.webp');
  medallionArt.set(ogre, '/retratos/31afd81e5875ca3a199753a1.webp');
  const samples = [{role: 'hero', image: bran}, {role: 'foe', image: ogre}];
  await Promise.all(samples.map(coins.load));
  assert.ok(samples.every(coins.ready));
  const piece = (image, role = 'hero', cells = 0.5) =>
    coins.model(identity, role, false, selected, cells, false, image);
  const initial = piece(bran);
  assert.equal(coins.comparador, false);
  assert.equal(coins.acabado, 'patina');
  assert.equal(initial.painting.vertices[8], 236);
  for (const [image, role, cells] of [[other, 'hero', 0.5], [ogre, 'foe', 0.5], [ogre, 'foe', 1], [ogre, 'foe', 2], [ogre, 'foe', 4]]) {
    const own = piece(image, role, cells);
    assert.ok(!own.bands && !own.serpents && !own.feet && !own.clips);
    assert.equal(own.rim, initial.rim);
    assert.equal(own.painting, initial.painting);
  }
  assert.ok(coins.plain('foe', ogre));
  assert.equal(calls.length, 1);
});

test('Bestiario conserva a Bran y el contacto al alternar el grabado entre 1×1 y 4×4', async () => {
  const etchings = [];
  class Image {
    async decode() {
      etchings.push(this.src);
      assert.ok(fs.existsSync(path.join(dir, 'estudio', path.basename(this.src))));
    }
  }
  const document = { createElement: () => ({}) };
  const { coins, calls } = studio({ search: '?peanas=bestiario', document, Image });
  const piece = (role, side, lean) => coins.model(identity, role, lean, 0, side, false, null, {boss: side>=1});
  await coins.load({ role: 'hero' });
  assert.equal(coins.ready({ role: 'foe' }), false);
  await coins.load({ role: 'foe' });
  assert.equal(coins.acabado, 'completa');
  piece('foe', 4, true);
  piece('hero', .5, true);
  await new Promise(setImmediate);
  for (const lean of [false, true]) {
    const bran = piece('hero', .5, lean);
    const ogre = piece('foe', 1, lean);
    const small = piece('foe', .5, lean);
    assert.equal(bran.canto, undefined);
    assert.equal(small.canto.width, 1);
    assert.match(ogre.canto.src, /sierra[.]webp$/);
    silhouette(ogre);
    const { vertices: rim, elements: indices } = ogre.rim;
    for (let i = 0; i < indices.length; i += 3) {
      const corners = Array.from(indices.subarray(i, i + 3), k => k * 9);
      if (rim[corners[0]+8] !== 235 || rim[corners[0]+2] < .018 ||
          rim[corners[0]+2] > .085) continue;
      const angles = corners.map(k => rim[k+7] * 4);
      assert.ok(Math.max(...angles) - Math.min(...angles) < .014, 'Costura UV sin barrido');
    }
    for (const side of [.5, 1, 2, 3, 4]) {
      const coin = piece('foe', side, lean);
      assert.equal(coin.rim, ogre.rim);
      assert.equal(coin.painting, ogre.painting);
      const size = coins.size(side);
      const pose = [.8, .6, 0, -.6, .8, 0, 0, 0, 1].map(k => k * size);
      const axis = coins.inset(coin, pose);
      assert.equal(axis, pose, 'La pieza crece igual en sus tres ejes desde ½ hasta 4×4');
      const height = Math.hypot(...axis.slice(6)) * .107;
      const diameter = Math.hypot(...axis.slice(0, 3)) * .86;
      assert.ok(Math.abs(height / diameter - .107 / .86) < 1e-8);
    }
    const before = coins.revision;
    coins.compare();
    assert.notEqual(coins.revision, before);
    assert.equal(coins.acabado, 'liso');
    assert.equal(piece('hero', .5, lean).rim, bran.rim);
    assert.equal(piece('foe', 4, lean).rim, ogre.rim);
    assert.equal(piece('foe', 4, lean).canto, small.canto);
    coins.compare();
    assert.equal(coins.acabado,'sierra');
    assert.equal(piece('foe', 4, lean).canto, ogre.canto);
    coins.compare(true,4);
  }
  assert.equal(calls.length, 4);
  assert.deepEqual(etchings, ['/velada/estudio/sierra.webp']);
});

test('El banderín se aparta de la inscripción sin saltar al pasar al lado del ogro', () => {
  const { coins } = studio({ search: '?peanas=bestiario' });
  const point = {x: 2, y: 3, z: 0};
  const angle = (x, y) => coins.mastAngle(point, coins.size(.5), {x, y, z:0}, coins.size(1), .78);
  const turned = angle(2, 2);
  assert.ok(turned > 1.4 && turned < Math.PI/2);
  assert.equal(angle(3, 3), 0);
  assert.equal(angle(3, 2), 0);
  assert.equal(angle(2, 4), 0);
  assert.equal(angle(2, 1), 0);
  let prev = turned;
  for (let i=1; i<=40; i++) {
    const next = angle(2, 2-i*.01);
    assert.ok(next <= prev && prev-next < .16);
    prev = next;
  }
  assert.equal(prev, 0);
});

test('El nombre y el esmalte respetan los datos de cada puesto', async () => {
  const Image = class { async decode() {} };
  const document = { createElement: () => ({}) };
  const { coins } = studio({ search: '?peanas=bestiario', document, Image });
  await coins.load({ role: 'foe' });
  const a = { name:'Ogro', hp:7, maxHp:10 };
  const player = { name:'Ogro' };
  const stamp = (actor, size=1) => coins.model(identity,'foe',false,0,size,false,null,actor).plate;
  const keyOf = actor => stamp(actor).texture(key => key);
  const piece = stamp(a);
  assert.equal(coins.acabado,'completa');
  assert.equal(coins.ribbon(1,a).layer,4);
  const wood = (actor,size=4) => coins.model(identity,'foe',false,0,size,false,null,actor).canto;
  assert.equal(wood(a).width,1);
  assert.equal(wood({...a,source:{category:'élite'}}).width,1);
  for (const source of [{role:'Jefe'},{category:'boss'},{categoria:'JEFE'},{boss:true}]) {
    const chief = {...a,source};
    assert.match(wood(chief,1).src,/sierra[.]webp$/);
    assert.equal(wood({...chief,boss:false}).width,1);
    assert.equal(wood({...chief,hidden:true}).width,1);
    assert.equal(wood({...chief,defeated:true}).width,1);
  }
  assert.match(wood({...player,boss:true}).src,/sierra[.]webp$/);
  assert.equal(wood({...a,name:'Jefe'}).width,1);
  assert.equal(coins.ribbon(1,player).layer,2);
  assert.equal(coins.ribbon(1,{hp:7,maxHp:10}).layer,3);
  assert.equal(stamp(a,.5),null);
  for (const actor of [undefined,{}, {...a,hidden:true}, {...a,defeated:true}])
    assert.equal(stamp(actor),null);
  assert.notEqual(keyOf(a),keyOf({...a,hp:6}));
  assert.equal(keyOf(player),keyOf({...player,hp:6})); // sin máximo publicado
  assert.equal(keyOf(player),keyOf({...player,maxHp:10})); // sin vida publicada
  assert.equal(stamp({...a,hp:6},4).mesh,piece.mesh);
  const arc = coins.ribbon(1,a);
  assert.equal(coins.lifeAt(arc,0),null);
  assert.equal(coins.lifeAt(arc,.65),6); // último hueco lleno
  assert.equal(coins.lifeAt(arc,1.04),10);
  assert.equal(coins.lifeAt(arc,-1.04),1);
  assert.equal(coins.lifeAt(arc,Math.PI),null);
  for (const i of [1,2,3,4,5,10,12,17,99]) {
    const many = coins.ribbon(1,{...a,hp:i,maxHp:i});
    assert.equal(many.count,Math.min(i,20));
    assert.equal(coins.lifeAt(many, i===1 ? .7 : 1.08),i-Math.round(i/many.count));
    assert.equal(coins.lifeAt({...many,hp:0},i===1 ? .7 : 1.08),i);
  }
  for (const [index, layer] of [[0,null],[1,null],[2,2],[3,3],[4,4]]) {
    coins.compare(true,index);
    const plate = stamp(a);
    assert.equal(coins.ribbon(1,a)?.layer ?? null,layer);
    if (!layer) continue;
    const points = plate.mesh.vertices;
    const alloys = new Set();
    for (let k=0; k<points.length; k+=9) {
      const r = Math.hypot(points[k],points[k+1]);
      assert.ok(r>.346 && r<.424, 'el engaste cabe en el disco');
      assert.ok(points[k+2]>.097 && points[k+2]<.117);
      alloys.add(points[k+8]);
    }
    assert.ok(alloys.has(255) && alloys.has(234));
    if(index===3) assert.equal(stamp(player),null);
  }
  assert.equal(studio({search:'?peanas=bestiario&acabado=nombre'}).coins.acabado,'nombre');
  assert.equal(studio({search:'?peanas=bestiario&acabado=alambre'}).coins.acabado,'completa');
  assert.equal(studio({search:'?peanas=patina'}).coins.ribbon(1,a),null);
});


test('El aro anterior sigue accesible si faltan datos o se elige comparar', async () => {
  const { coins, calls } = studio({
    search: '?peanas=anterior',
    invalid: true,
  });
  const piece = () => coins.model(identity, 'hero', false, 0, 0.5);
  assert.equal(piece(), null);
  assert.equal(calls.length, 0);
  coins.compare();
  assert.equal(piece(), null);
  await assert.rejects(coins.load(), /incompleta/);
  assert.equal(piece(), null);
  assert.equal(
    calls.length,
    1,
    'No reintentar un molde roto en cada fotograma'
  );
});

test('El aro cede al levantar, vuelve al soltar y deja de pedir fotogramas en reposo', () => {
  const env = {
    EventTarget,
    URLSearchParams,
    location: { search: '' },
    reduced: { matches: false },
    view: { tile: 100 },
    camaraLibre: { volumen: false },
    visualDirty: false,
    oriented: (x, y) => ({ x, y }),
    clamp: (x, lo, hi) => Math.min(hi, Math.max(lo, x)),
    mix: (a, b, t) => a + (b - a) * t,
    distance: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    faceSpace: (b) => ({ a: { z: b.leanX }, b: { z: b.leanY } }),
  };
  const hand = vm.runInNewContext(read('peanas') + '\nrelievePeanas', env);
  const body = {
    grande: true,
    enMano: true,
    grip: { x: 1, y: 0 },
    leanX: 0,
    leanY: 0,
  };
  function tick() {
    env.visualDirty = false;
    hand.step(16);
    return hand.pose(body, 'ogro');
  }
  const start = tick();
  assert.ok(start.giro < 0 && start.giro > -0.17);
  assert.equal(start.sostenida, true);
  assert.ok(tick().giro < start.giro);
  assert.equal(env.visualDirty, true);
  for (let i = 0; i < 70; ++i) tick();
  const held = tick();
  assert.equal(held.giro, -0.17);
  assert.equal(env.visualDirty, false);
  body.enMano = false;
  const release = tick();
  assert.ok(release.giro > held.giro && release.giro < 0);
  assert.equal(release.sostenida, false);
  for (let i = 0; i < 70; ++i) tick();
  const rest = tick();
  assert.equal(rest.giro, 0);
  assert.equal(rest.a.z, 0);
  assert.equal(rest.b.z, 0);
  assert.equal(env.visualDirty, false);
  body.enMano = true;
  assert.ok(tick().giro < 0);
  env.reduced.matches = true;
  assert.equal(tick().giro, 0);
  assert.equal(tick().sostenida, false);
  assert.equal(env.visualDirty, false);
  env.reduced.matches = false;
  body.grande = false;
  assert.equal(tick().giro, 0);
});

if (process.env.VELADA_URL) {
  const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
  const root = process.env.VELADA_URL + '/velada/';
  const out = path.join(__dirname, '../output/playwright/velada-peanas');
  fs.mkdirSync(out, { recursive: true });

  // Leer el expositor pintado, no sólo el título. Dos fotogramas permiten que
  // termine la solicitud de dibujo del propio lienzo incluso con movimiento reducido.
  const signature = (page) =>
    page.locator('#talla-superficie canvas').evaluate(async (canvas) => {
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      );
      const data = canvas
        .getContext('2d')
        .getImageData(0, 0, canvas.width, canvas.height).data;
      let sum = 0,
        visible = 0;
      for (let i = 0; i < data.length; i += 76) {
        if (data[i + 3]) ++visible;
        // Contar el color visible, sin amplificar el redondeo en la sombra tenue.
        sum += (data[i] * 2 + data[i + 1] * 3 + data[i + 2]) * data[i + 3];
      }
      if (visible < data.length / 76 / 20) throw Error('Expositor vacío');
      return sum;
    });
  const image = (p, file) =>
    p.screenshot({ path: path.join(out, file + '.png') });
  async function visit(browser, qs, touch = false) {
    const p = await browser.newPage({
      viewport: touch
        ? { width: 390, height: 844 }
        : { width: 1280, height: 800 },
      hasTouch: touch,
      reducedMotion: 'reduce',
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(45000);
    await p.goto(root + '?talla=peanas&' + qs, {
      waitUntil: 'domcontentloaded',
    });
    await p.waitForSelector('#talla-vuelta:visible');
    await p.waitForFunction(
      () =>
        window.render_game_to_text &&
        ['detalle', 'ligera'].includes(
          JSON.parse(render_game_to_text()).relieve?.peanas
        )
    );
    await p.evaluate(() => document.fonts.ready);
    return { p, errors };
  }

  test('El grabado se compara por toque o tecla sin mover la ficha ni la partida', async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const { p, errors } = await visit(browser,
      'graficos=fluido&ficha=bran&duelo=1&combate=ogro&huella=1&peanas=bestiario', true);
    const title = p.locator('#talla-nombre');
    const compare = p.locator('#talla-cuno');
    const sizes = p.locator('.talla-eleccion button');
    const actors = () => p.evaluate(() => {
      const { revision, actores } = JSON.parse(render_game_to_text()).direccion;
      return { revision, piezas: actores.map(({ id, nombre, tamano, x, y }) => [id, nombre, tamano, x, y]) };
    });
    const before = await actors();
    assert.match(await title.innerText(), /Ogro.*1×1.*Conjunto.*10.10/i);
    const etched = await signature(p);
    const chief = p.locator('#talla-jefe');
    assert.equal(await chief.getAttribute('aria-pressed'),'false');
    await chief.tap();
    assert.equal(await chief.getAttribute('aria-pressed'),'true');
    assert.notEqual(await signature(p),etched);
    await p.keyboard.press('j');
    assert.equal(await chief.getAttribute('aria-pressed'),'false');
    for (const [width,height] of [[320,568],[568,320],[390,844]]) {
      await p.setViewportSize({width,height});
      const visible = await p.locator('#pruebas-talla').evaluate(d => {
        const {left,right,top,bottom}=d.getBoundingClientRect();
        return ['#talla-jefe','#talla-escala','.talla-cerrar','#talla-cuno','.talla-origen'].every(id => {
          const el = d.querySelector(id), r = el.getBoundingClientRect();
          return r.width>0 && r.left>=left && r.right<=right+1 && r.top>=top && r.bottom<=bottom+1 &&
            el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        });
      });
      assert.ok(visible,'Todos los mandos caben y se pueden tocar a ' + width + '×' + height);
    }
    // En vertical el sexto tramo se toca en la ficha de arriba, y la
    // de referencia de abajo debe quedar fuera de su zona táctil.
    await p.touchscreen.tap(255,300);
    assert.ok((await title.innerText()).endsWith('Ensayo 6/10'));
    await p.touchscreen.tap(195,500);
    assert.ok((await title.innerText()).endsWith('Ensayo 6/10'));
    for (let n = 0; n < 4; n++) await p.keyboard.press('PageUp');
    await compare.tap();
    assert.match(await title.innerText(), /Liso/i);
    assert.notEqual(await signature(p), etched);
    for (const name of ['Paisaje','Nombre','Vida','Conjunto']) {
      await p.keyboard.press('b');
      assert.ok((await title.innerText()).includes(name));
    }
    assert.ok(Math.abs((await signature(p)) / etched - 1) < .001);
    await sizes.first().tap();
    assert.equal(await compare.isVisible(), false);
    await chief.tap();
    assert.match(await title.innerText(), /½.*Paisaje/i);
    await chief.tap();
    assert.match(await title.innerText(), /½.*Liso/i);
    await p.keyboard.press('b');
    await sizes.last().tap();
    assert.match(await title.innerText(), /4×4.*Conjunto/i);
    await p.setViewportSize({ width: 1280, height: 800 });
    await sizes.nth(1).tap();
    // El séptimo segmento queda a la derecha del nombre, en el propio canal.
    await p.touchscreen.tap(930,435);
    assert.match(await title.innerText(), /Ensayo 7.10/i);
    assert.deepEqual(await actors(),before);
    await p.keyboard.press('PageUp');
    assert.match(await title.innerText(), /Ensayo 8.10/i);
    await p.keyboard.press('PageUp');
    await p.keyboard.press('PageUp');
    await sizes.last().tap();
    await p.locator('#talla-superficie canvas').press('ArrowUp');
    const tilted = await signature(p);
    await p.keyboard.press('b');
    assert.notEqual(await signature(p), tilted);
    await p.keyboard.press('5');
    assert.ok(Math.abs((await signature(p)) / tilted - 1) < .001);
    for (let i=0; i<3; ++i) await p.keyboard.press('PageDown');
    assert.match(await title.innerText(), /Ensayo 7.10/i);
    assert.notEqual(await signature(p), tilted);
    await p.keyboard.press('3');
    assert.match(await title.innerText(), /Nombre/i);
    await p.keyboard.press('4');
    assert.match(await title.innerText(), /Vida.*Ensayo 7.10/i);
    await p.keyboard.press('5');
    await p.locator('#talla-escala').tap();
    await sizes.filter({ hasText: 'Bran' }).tap();
    assert.match(await title.innerText(), /Bran.*Pátina/i);
    assert.equal(await compare.isVisible(), false);
    await p.keyboard.press('Escape');
    await p.locator('#muestra-moneda').tap();
    assert.equal(await p.locator('#muestra-moneda').getAttribute('data-acabado'), 'liso');
    assert.deepEqual(await actors(), before);
    assert.deepEqual(errors, []);
  });

  test('Dos ogros con el mismo óleo conservan su propio nombre, vida y grabado', async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const { p, errors } = await visit(browser, 'graficos=fluido&peanas=bestiario');
    await p.keyboard.press('Escape');
    const title = p.locator('#talla-nombre');
    const chief = p.locator('#talla-jefe');
    const ogres = p.locator('.talla-eleccion button').filter({ hasText: 'Ogro' });

    for (let i = 0; i < 2; i++) {
      await p.locator('#md-spine').click();
      await p.locator('[data-md-entry]').filter({ hasText: 'Ogro' }).click();
      if (!(await p.locator('#md-hidden').isVisible()))
        await p.locator('#md-staging summary').click();
      await p.locator('#md-size').selectOption('1');
      await p.locator('#md-hidden').uncheck();
      await p.locator('#md-boss').setChecked(i === 1);
      await p.locator('#md-take-pawn').click();
      await p.locator('#md-book').waitFor({ state: 'hidden' });
      const { x, y } = await p.evaluate(col =>
        JSON.parse(render_game_to_text()).cells.find(c => c.x === col && c.y === 2).screen, 4+i);
      await p.mouse.click(x, y);
      await p.waitForFunction(count =>
        JSON.parse(render_game_to_text()).direccion.actores
          .filter(a => a.nombre.startsWith('Ogro')).length === count, i+1);
    }
    await p.locator('#tallas').click();
    await ogres.nth(1).waitFor();
    assert.equal(await ogres.count(), 2);
    await ogres.first().click();
    await p.waitForSelector('#talla-jefe:visible');
    assert.equal(await chief.getAttribute('aria-pressed'), 'false');
    const initial = await title.innerText();
    const [, max] = initial.match(/(\d+)\/\d+$/);
    await p.keyboard.press('PageDown');
    const wounded = await title.innerText();
    assert.ok(wounded.endsWith('Ensayo ' + (Number(max)-1) + '/' + max));
    await ogres.nth(1).click();
    assert.equal(await chief.getAttribute('aria-pressed'), 'true');
    assert.ok((await title.innerText()).endsWith(max + '/' + max));
    assert.notEqual(await title.innerText(), initial);
    await ogres.first().click();
    assert.equal(await title.innerText(), wounded);
    await p.keyboard.press('Escape');
    await p.locator('#tallas').click();
    await ogres.first().click();
    assert.equal(await title.innerText(), initial);
    assert.deepEqual(errors, []);
  });

  test('Una mesa de fichas de ½ no ofrece un cambio de canto sin efecto', async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const { p, errors } = await visit(browser,
      'graficos=detalle&ficha=bran&duelo=1&combate=goblins&peanas=bestiario');
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('#muestra-moneda').count(), 0);
    await p.keyboard.press('b');
    const finish = await p.evaluate(() => JSON.parse(render_game_to_text()).relieve.acabadoPeana);
    assert.equal(finish, 'completa');
    assert.deepEqual(errors, []);
  });

  test('Tallas en la Deck, zoom, comparación sin cambio de pose y dos vueltas', async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const { p, errors } = await visit(browser, 'graficos=detalle&peanas=alas');
    assert.match(await p.locator('#talla-nombre').innerText(), /Bran.*Alas/i);
    const plate = p.locator('#talla-superficie');
    const before = await signature(p);
    await image(p, 'alas');
    await plate.hover();
    await p.mouse.wheel(0, -180);
    await p.waitForSelector('#talla-superficie[data-lupa]');
    await p.locator('#talla-superficie canvas').press('ArrowRight');
    const near = await signature(p);
    assert.notEqual(before, near);
    await p.keyboard.press('b');
    assert.match(await p.locator('#talla-cuno').innerText(), /Ver sin gemas/i);
    assert.notEqual(await signature(p), near);
    await p.keyboard.press('b');
    assert.ok(Math.abs((await signature(p)) / near - 1) < 0.001);
    await p.locator('.talla-origen').click();
    await p.keyboard.press('v');
    assert.notEqual(await signature(p), before);
    await image(p, 'sello');
    await p.keyboard.press('v');
    assert.ok(Math.abs((await signature(p)) / before - 1) < 0.001);
    await p.locator('.talla-eleccion button').nth(1).click();
    assert.match(await p.locator('#talla-nombre').innerText(), /Fauce/i);
    await image(p, 'fauce');
    await p.keyboard.press('Escape');
    await p.waitForSelector('#pruebas-talla', { state: 'hidden' });
    assert.deepEqual(errors, []);
  });

  test('La mesa táctil abre con todas las fichas en D y la comparación las cambia a la vez', async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const { p, errors } = await visit(browser, 'graficos=fluido', true);
    const title = () => p.locator('#talla-nombre').innerText();
    const compare = p.locator('#talla-cuno');
    const choices = p.locator('.talla-eleccion button');
    assert.match(await title(), /Bran.*Pátina/i);
    assert.match(await compare.innerText(), /A.*Cobre/i);
    await image(p, 'bran-d');
    const dark = await signature(p);
    await choices.nth(1).tap();
    assert.match(await title(), /Duende.*Pátina/i);
    const foe = await signature(p);
    await choices.first().tap();
    await compare.tap();
    assert.match(await title(), /Bran.*Cobre/i);
    assert.notEqual(await signature(p), dark);
    await choices.nth(1).tap();
    assert.match(await title(), /Duende.*Cobre/i);
    assert.notEqual(await signature(p), foe);
    await choices.first().tap();
    await compare.tap();
    assert.match(await title(), /Bran.*Pátina/i);
    assert.ok(Math.abs((await signature(p)) / dark - 1) < 0.001);
    await p.locator('.talla-cerrar').tap();
    assert.deepEqual(errors, []);
  });

  test('La misma pose se conserva al alternar A y D y se puede volver al combate', async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const { p, errors } = await visit(
      browser,
      'ficha=bran&duelo=1&combate=ogro&peanas=relieve'
    );
    const samples = p.locator('.talla-eleccion button');
    await p.waitForFunction(
      () => document.querySelectorAll('.talla-eleccion button').length === 5
    );
    const actors = () =>
      p.evaluate(() =>
        JSON.parse(render_game_to_text()).direccion.actores.map(
          ({ id, x, y, tamano }) => [id, x, y, tamano]
        )
      );
    const initial = await actors();
    const title = () => p.locator('#talla-nombre').innerText();
    assert.match(await title(), /Ogro.*Pátina/i);
    const face = p.locator('#talla-superficie canvas');
    await face.press('ArrowUp');
    await face.press('ArrowRight');
    const relief = await signature(p);
    await p.locator('#talla-cuno').click();
    assert.match(await title(), /Ogro.*Cobre/i);
    assert.notEqual(await signature(p), relief);
    await p.keyboard.press('b');
    assert.ok(Math.abs((await signature(p)) / relief - 1) < 0.001);
    await samples.filter({ hasText: 'Cíclope' }).click();
    await p.locator('#talla-escala').click();
    // Cortar la imagen a media altura. Los píxeles opacos pertenecen al
    // metal y al retrato, las sombras de las dos peanas son transparentes.
    for (const [i, cell] of [0.5, 1, 2, 3, 4].entries()) {
      await samples.nth(i).click();
      await signature(p);
      const spans = await face.evaluate((canvas) => {
        const row = canvas
          .getContext('2d')
          .getImageData(0, canvas.height * 0.473, canvas.width, 1).data;
        const widths = [];
        let run = 0;
        for (let x = 3; x < row.length; x += 4) {
          if (row[x] > 238) ++run;
          else if (run) {
            if (run > 4) widths.push(run);
            run = 0;
          }
        }
        return widths;
      });
      assert.equal(
        spans.length,
        2,
        'Bran y cíclope separados en ' + cell + ' casillas'
      );
      const ratio = cell === 0.5 ? 1 : 0.64 / (1.04 * cell);
      assert.ok(
        Math.abs(spans[0] / spans[1] - ratio) < 0.03,
        'Diámetros reales en ' + cell + ': ' + spans
      );
    }
    await image(p, 'ciclope-con-bran');
    await p.keyboard.press('b');
    assert.match(await title(), /Cíclope.*4×4.*Cobre/i);
    await p.keyboard.press('Escape');
    const toggle = p.locator('#muestra-moneda');
    assert.equal(await toggle.getAttribute('data-acabado'), 'cobre');
    await toggle.click();
    assert.equal(await toggle.getAttribute('data-acabado'), 'patina');
    await p.locator('#tallas').click();
    assert.match(await title(), /Cíclope.*4×4.*Pátina/i);
    assert.deepEqual(await actors(), initial);
    assert.deepEqual(errors, []);
  });

  test('El aro de la criatura gira sobre el retrato y la muestra no cambia la partida', async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const { p, errors } = await visit(
      browser,
      'ficha=bran&duelo=1&combate=ogro&huella=1&peanas=aros',
      true
    );
    await p.waitForFunction(() =>
      /Ogro/.test(document.querySelector('#talla-nombre').textContent)
    );
    await p.waitForSelector('#talla-vuelta:visible');
    const surface = p.locator('#talla-superficie canvas');
    const choices = p.locator('.talla-eleccion button');
    const positions = () =>
      p.evaluate(() =>
        JSON.parse(render_game_to_text()).direccion.actores.map(
          ({ id, tamano, x, y }) => [id, tamano, x, y]
        )
      );
    const { x, y, width, height } = await surface.boundingBox();
    const r = Math.min(width * 0.387, height * 0.43);
    const cx = x + width / 2,
      cy = y + height * 0.473;
    // Comparar por separado el retrato y la cabeza. Un brillo similar en dos
    // posiciones distintas del aro podría dar la misma suma en todo el lienzo.
    const patch = (dy) =>
      surface.evaluate((c, offset) => {
        const px = c
          .getContext('2d')
          .getImageData(
            c.width * 0.5 - 16,
            c.height * (0.473 + offset) - 16,
            32,
            32
          );
        return Array.from(px.data);
      }, dy / height);
    const initial = await positions();
    const before = await signature(p);
    const track = async (dy) => {
      const original = await patch(dy);
      return async () => {
        const current = await patch(dy);
        return (
          current.reduce((d, v, i) => d + Math.abs(v - original[i]), 0) /
          current.length
        );
      };
    };
    const portraitChange = await track(0);
    const jawChange = await track(r * 0.74);
    const checkJaw = async (turned) => {
      await signature(p);
      const delta = await jawChange();
      assert.ok(
        turned ? delta > 5 : delta < 1,
        'Cambio en la cabeza de ' + delta + ' niveles por canal'
      );
    };
    // Al leer el lienzo repetidamente, el navegador puede cambiar cómo
    // redondea el reescalado. Un giro del retrato superaría un nivel por canal.
    const sameFace = async () => {
      const delta = await portraitChange();
      assert.ok(
        delta < 1,
        'Cambio en el retrato de ' + delta + ' niveles por canal'
      );
    };
    await image(p, 'ogro');
    const hint = p.locator('.talla-pie small');
    assert.ok(await hint.isVisible());
    assert.match(await hint.innerText(), /Gira el aro/);
    await p.mouse.move(cx, cy + r * 0.74);
    assert.equal(await surface.getAttribute('data-aro'), '');
    await p.mouse.move(cx, cy);
    assert.equal(await surface.getAttribute('data-aro'), null);
    const widths = await choices.locator('canvas').evaluateAll((minis) =>
      minis.map((c) => {
        const { data } = c
          .getContext('2d')
          .getImageData(0, 0, c.width, c.height);
        let min = c.width,
          max = 0;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] < 128) continue;
          const x = (i >> 2) % c.width;
          min = Math.min(min, x);
          max = Math.max(max, x);
        }
        return max - min + 1;
      })
    );
    assert.equal(widths.length, 5);
    assert.ok(widths.every((w, i) => w > 0 && (!i || w > widths[i - 1])));
    const cdp = await p.context().newCDPSession(p);
    const finger = (type, x, y) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y }],
      });
    await finger('touchStart', cx, cy + r * 0.74);
    await finger('touchMove', cx + r * 0.38, cy + r * 0.66);
    await finger('touchMove', cx + r * 0.73, cy + r * 0.39);
    await finger('touchEnd');
    await checkJaw(true);
    await image(p, 'orla-girada');
    await sameFace();
    await p.locator('.talla-origen').tap();
    await checkJaw(false);
    await sameFace();
    await surface.press('Shift+ArrowRight');
    await checkJaw(true);
    await sameFace();
    await surface.press('Shift+ArrowLeft');
    await checkJaw(false);
    await sameFace();
    const variants = new Set([before]);
    for (const n of [2, 3, 4]) {
      await choices.nth(n).tap();
      assert.match(
        await p.locator('#talla-nombre').innerText(),
        new RegExp(n + '×' + n)
      );
      variants.add(await signature(p));
      await sameFace();
    }
    assert.equal(variants.size, 4);
    await image(p, 'cuatro');
    await p.locator('#talla-vuelta').tap();
    await signature(p);
    assert.ok((await portraitChange()) > 10);
    assert.doesNotMatch(await hint.textContent(), /Gira el aro/);
    await p.mouse.move(cx, cy + r * 0.74);
    assert.equal(await surface.getAttribute('data-aro'), null);
    await p.locator('#talla-vuelta').tap();
    await signature(p);
    assert.match(await hint.innerText(), /Gira el aro/);
    await sameFace();
    await p.setViewportSize({ width: 568, height: 320 });
    await p.waitForFunction(() => window.innerWidth === 568);
    await image(p, 'pequena');
    for (const element of [
      '.talla-cabecera',
      '.talla-bisel',
      '.talla-eleccion',
    ]) {
      const over = await p
        .locator(element)
        .evaluate((el) => el.scrollWidth - el.clientWidth);
      assert.ok(over <= 1, element + ' se sale de la pantalla');
    }
    await p.locator('#talla-escala').tap();
    assert.match(await p.locator('#talla-nombre').innerText(), /Ogro.*1×1/);
    await p.locator('.talla-cerrar').tap();
    assert.deepEqual(await positions(), initial);
    assert.deepEqual(errors, []);
  });

  test('Pantalla táctil, la lupa no sustituye la malla ligera de la partida', async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const { p, errors } = await visit(browser, 'graficos=fluido&peanas=alas', true);
    const quality = () =>
      p.evaluate(() => JSON.parse(render_game_to_text()).relieve.peanas);
    assert.equal(await quality(), 'ligera');
    const surface = p.locator('#talla-superficie canvas');
    const cd = await p.context().newCDPSession(p);
    const { x, y, width, height } = await surface.boundingBox();
    const fingers = (span) =>
      [-1, 1].map((sign, id) => ({
        id,
        x: x + width / 2 + sign * span,
        y: y + height / 2,
      }));
    await cd.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: fingers(35),
    });
    await cd.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: fingers(65),
    });
    await cd.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await p.waitForSelector('#talla-superficie[data-lupa]');
    await p.locator('.talla-origen').tap();
    const a = await signature(p);
    await p.locator('#talla-vuelta').tap();
    assert.notEqual(await signature(p), a);
    // La franja superior del paño está libre de sombra en este formato.
    // Si drawImage lee fuera del recorte, asoma una raya de la vista ampliada.
    const clean = await surface.evaluate((canvas) => {
      const top = canvas
        .getContext('2d')
        .getImageData(
          0,
          0,
          canvas.width,
          Math.floor(canvas.height * 0.18)
        ).data;
      for (let i = 3; i < top.length; i += 4) if (top[i]) return false;
      return true;
    });
    assert.ok(clean, 'La lupa no debe dejar residuos al volver a centrar');
    await image(p, 'vertical');
    await p.setViewportSize({ width: 844, height: 390 });
    await p.locator('#talla-cuno').tap();
    assert.equal(await quality(), 'ligera');
    assert.equal(
      await p.evaluate(() => JSON.parse(render_game_to_text()).relieve.gemas),
      true
    );
    const compare = await p.locator('#talla-cuno').boundingBox();
    const flip = await p.locator('#talla-vuelta').boundingBox();
    assert.ok(compare.height >= 44 && flip.height >= 44);
    assert.ok(compare.y + compare.height <= flip.y);
    await p.locator('#talla-cuno').tap();
    await p.locator('.talla-eleccion button').nth(1).tap();
    await image(p, 'horizontal');
    await p.locator('.talla-cerrar').tap();
    assert.equal(await quality(), 'ligera');
    assert.equal(
      await p.evaluate(() => JSON.parse(render_game_to_text()).relieve.gemas),
      false
    );
    assert.deepEqual(errors, []);
  });
}
