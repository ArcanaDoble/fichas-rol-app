// Cada contexto conserva una sola copia por malla para toda la mesa.
const cunosDeMesa = (() => {
  // Dos anversos, grapas, reversos (sólo Tallas) y sus engastes opcionales.
  // El fondo, el torno, las escamas y la cabeza cierran ambos archivos VEL1.
  const mounts = 4;
  const params = new URLSearchParams(location.search);
  const initial = params.get('peanas');
  // Los enlaces antiguos a D llevan al mismo canto oscuro, con el óleo plano.
  const dark = initial === 'patina' || initial === 'relieve';
  const night = !initial && params.get('combate') === 'velas';
  // Prueba independiente. Bran permanece en D al cambiar la tinta del rival.
  const bestiary = initial === 'bestiario';
  const trial = bestiary || night || dark || initial === 'cobre';
  // En las partidas corrientes todas las fichas llevan el canto elegido para
  // Bran. Los enlaces de comparación siguen enseñando los cuños antiguos.
  const mixed = !initial && !night;
  const coins = { modelo: 'monedas', capas: 3, atlas: [] };
  const coinsLite = { modelo: 'monedas-ligeras', capas: 3, atlas: [] };
  const beasts = { modelo: 'bestiario', capas: 5, atlas: ['sierra'] };
  const beastsLite = { modelo: 'bestiario-ligero', capas: 5, atlas: ['sierra'] };
  const full = { modelo: 'peanas', capas: 10 + mounts, atlas: [] };
  const small = { modelo: 'peanas-ligeras', capas: 6 + mounts, atlas: [] };
  let patina = initial !== 'cobre';
  const finishes = ['liso', 'sierra', 'nombre', 'vida', 'completa'];
  const requested = params.get('acabado');
  let finish = finishes.includes(requested) ? requested : 'completa';
  const next = () => finishes[(finishes.indexOf(finish) + 1) % finishes.length];
  const legacy = initial === 'anterior';
  let alternate = legacy || initial === 'gemas';
  // Mantener separada la calidad de la partida de la lupa de Tallas.
  let table = null;
  const gauge = 1.04;
  // El asiento conserva la huella de choque. Sólo el medallón y sus
  // accesorios se encajan en el interior de la montura de las criaturas grandes.
  function inset(cast, basis) {
    // El disco del bestiario usa exactamente la misma escala en X, Y y Z.
    return cast?.bands ? basis.map((v, i) => (i < 6 ? v * 0.835 : v)) : basis;
  }
  // Un cuarto del torno, un octavo de la trenza y una cabeza. Construir
  // cada corona una vez para toda la mesa, incluidas las vistas en Tallas.
  const complete = new WeakMap();
  function wreath(part, count, phase) {
    if (count === 1 && !phase) return part;
    if (!complete.has(part)) complete.set(part, new Map());
    const cache = complete.get(part);
    const key = count + '/' + phase;
    if (cache.has(key)) return cache.get(key);
    const { vertices: v, elements: e } = part;
    const points = v.length / 9;
    if (count * points > 65536) throw Error('Demasiados vértices en la orla');
    const vertices = new Float32Array(v.length * count);
    const elements = new Uint16Array(e.length * count);
    for (let side = 0; side < count; ++side) {
      const angle = phase + (side * 2 * Math.PI) / count;
      // Ceros exactos para soldar los cuadrantes del torno ya cuantizado.
      const c = Math.abs(Math.cos(angle)) < 1e-12 ? 0 : Math.cos(angle);
      const s = Math.abs(Math.sin(angle)) < 1e-12 ? 0 : Math.sin(angle);
      const start = side * v.length;
      vertices.set(v, start);
      for (let i = 0; i < v.length; i += 9) {
        // Girar posición y normal. Mantener cota, oclusión, talla y material.
        vertices[start + i] = v[i] * c - v[i + 1] * s;
        vertices[start + i + 1] = v[i] * s + v[i + 1] * c;
        vertices[start + i + 3] = v[i + 3] * c - v[i + 4] * s;
        vertices[start + i + 4] = v[i + 3] * s + v[i + 4] * c;
      }
      for (let j = 0; j < e.length; ++j)
        elements[side * e.length + j] = e[j] + side * points;
    }
    const result = { vertices, elements };
    cache.set(key, result);
    return result;
  }
  function twist(basis, angle) {
    if (!angle) return basis;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const out = basis.slice();
    for (let i = 0; i < 3; ++i) {
      out[i] = basis[i] * c + basis[3 + i] * s;
      out[3 + i] = basis[3 + i] * c - basis[i] * s;
    }
    return out;
  }
  const molds = new WeakMap();
  function mold(image) {
    if (!image) return;
    if (molds.has(image)) return molds.get(image);
    const art = medallionArt.get(image)?.split('?')[0].split('/').pop();
    const id =
      art === 'branPawn'
        ? 8
        : art === 'goblinPawn' || art === 'goblin.webp'
          ? 7
          : plates.get(art)?.id;
    molds.set(image, id);
    return id;
  }
  // El aro trenzado con serpientes y los cuños tallados quedan retirados de la
  // mesa. Todas las fichas, pequeñas o grandes, llevan el canto liso de Bran.
  function plain() {
    return trial || mixed;
  }
  // El retrato de una criatura puede llegar después de abrir la lupa de Bran.
  // Cargar el molde de cada pieza independientemente, sin duplicar la descarga.
  function recipeFor(role, image, lite = false) {
    if (bestiary && role === 'foe') return lite ? beastsLite : beasts;
    if (plain(role, image)) return lite ? coinsLite : coins;
    return lite ? small : full;
  }
  const detail = ({ role, image } = {}) => recipeFor(role, image);
  const load = (sample) => esculturasVelada.cargar(detail(sample));
  const ready = (sample) => esculturasVelada.cargada(detail(sample));
  // El perfil se comparte. Sólo se intercambia la tinta del lateral.
  let blank;
  function boss(actor) {
    if (!actor || actor.hidden || actor.defeated) return false;
    if (typeof actor.boss === 'boolean') return actor.boss;
    const source = actor.source || actor;
    return source.boss === true || [source.role, source.category, source.categoria]
      .some(value => /^(?:jefe|boss)$/i.test(String(value || '').trim()));
  }
  // Giro del casquillo sobre el labio, en radianes. Medir en el plano
  // proyectado de la mesa para que funcione también al girar el teléfono.
  // El radio es el mismo durante todo el desplazamiento del asta.
  function mastAngle(base, size, other, width, rise) {
    const radius = .414 * width;
    const dx = Math.abs(other.x - (base.x + .18*size));
    const gap = base.y - other.y - radius + (other.z + .107*width - base.z)*rise;
    const reach = (.412 + .983*rise)*size;
    const t = Math.max(0, Math.min(1,
      (radius + .2*size - dx)/(.3*size),
      (reach + .12*size - gap)/(.23*size),
      (gap + .32*size)/(.32*size)
    ));
    return 1.48*t*t*(3-2*t);
  }
  function edge(data, actor) {
    if (boss(actor) && (finish === 'sierra' || finish === 'completa')) return data.tintas[0];
    if (!blank) {
      blank = document.createElement('canvas');
      blank.width = blank.height = 1;
    }
    return blank;
  }
  // Cada placa es una malla independiente de Blender. El dibujo sigue su
  // curvatura, incluso al levantar la ficha. Sólo usa la vista del puesto.
  function ribbon(cells, actor) {
    if (!bestiary || !(cells >= 1) || !actor || actor.hidden || actor.defeated) return null;
    const named = finish === 'nombre' || finish === 'completa';
    const name = named && typeof actor.name === 'string'
      ? actor.name.trim().replace(/\s+/g,' ').toLocaleUpperCase('es').slice(0, 40) : '';
    const health = (finish === 'vida' || finish === 'completa') &&
      Number.isFinite(actor.hp) && Number.isInteger(actor.maxHp) && actor.maxHp > 0;
    if (!name && !health) return null;
    const max = health ? actor.maxHp : 0;
    const hp = health ? Math.min(max, Math.max(actor.hp, 0)) : 0;
    const count = Math.min(20, max);
    const layer = name && health ? 4 : health ? 3 : 2;
    const half = layer === 4 ? 1.14 : health ? .68 : .54;
    const key = JSON.stringify(['bisel', name, hp, max]);
    return { layer, key, half, name, hp, max, count };
  }
  // Los dos lados del canal comparten coordenadas con el gesto de Tallas.
  // Los bordes de la ranura están biselados en la malla, no en la pintura.
  function channels(plate) {
    const n = plate.count;
    if (plate.layer !== 4) return [[.008,.992,n]];
    if (n === 1) return [[.699,.992,1]];
    return [[.008,.301,Math.ceil(n/2)], [.699,.992,Math.floor(n/2)]];
  }
  function lifeAt(plate, angle) {
    const u = .5 + angle / (2 * (plate.half - .006));
    let offset = 0;
    for (const [left, right, count] of channels(plate)) {
      if (u >= left-.018 && u <= right+.018) {
        const i = Math.max(0, Math.min(count-1, Math.floor((u-left)*count/(right-left))));
        const at = k => Math.round((offset+k) * plate.max / plate.count);
        return at(i+1) === plate.hp ? at(i) : at(i+1);
      }
      offset += count;
    }
    return null;
  }
  function enamel(plate) {
    // Una sola superficie para el nombre y la canaleta, con mipmaps al
    // alejar la cámara. Las marcas más anchas agrupan de cinco en cinco.
    const art = document.createElement('canvas');
    const h = art.height = 126;
    const w = art.width = Math.round(2 * plate.half * .386 / .0575 * h);
    const g = art.getContext('2d');
    function gradient(y, length, ...colors) {
      const grad = g.createLinearGradient(0, y, 0, y + length);
      colors.forEach((v, i) => grad.addColorStop(i / (colors.length - 1), v));
      return grad;
    }
    const slate = gradient(0,h,'#1c130e','#342b20','#30261d','#291f16','#160f0c');
    const brass = gradient(0,h,'#69401d','#c89048','#ffe8a6','#b18342','#f2ca80');
    const cavity = gradient(0,h,'#100703','#321808','#a76927','#f4bf74');
    const ruby = gradient(10,h-20,'#210403','#430507','#6c0b0d','#851110','#730c09','#4f0a08','#300505');
    const empty = gradient(10,h-20,'#0c0806','#140e0b','#211714','#302019','#251813');
    g.fillStyle = slate;
    g.fillRect(0,0,w,h);
    if (plate.count) {
      let filled = plate.hp * plate.count / plate.max;
      for (const [left, right, count] of channels(plate)) {
        const x = w*left, width = (right-left)*w;
        // La ranura es continua, con un único remate a cada extremo.
        g.fillStyle = brass;
        g.fillRect(x,0,width,h);
        g.fillStyle = cavity;
        g.fillRect(x+4,4,width-8,h-8);
        g.fillStyle = empty;
        g.fillRect(x+8,11,width-16,h-22);
        const step = width/count;
        const filledWidth = Math.max(0, Math.min(width-16, filled*step-8));
        if (filledWidth > 0) {
          g.fillStyle = ruby;
          g.fillRect(x+8,11,filledWidth,h-22);
        }
        for (let i=1; i<count; i++) {
          const cx = x + i*step;
          const bar = Math.min(step*.14, i%5 === 0 ? 9 : 6);
          g.fillStyle = '#0a0403aa';
          g.fillRect(cx-bar,5,bar*2.35,h-12);
          g.fillStyle = brass;
          g.fillRect(cx-bar*.5,4,bar,h-9);
          g.fillStyle = '#ffeacfa6';
          g.fillRect(cx-bar*.5,12,bar*.24,h-24);
        }
        filled -= count;
      }
    }

    if (plate.name) {
      const budget = (plate.layer === 4 ? .285 : .755) * w;
      g.font = '700 108px "Cinzel de clase", Georgia, serif';
      const glyphs = Array.from(plate.name);
      const measure = t => g.measureText(t).width;
      const span = () => glyphs.reduce((sum,c) => sum + measure(c), 0);
      if (span() > budget * 1.45) {
        while (glyphs.length > 1 && span()+measure('…') > budget*1.41) glyphs.pop();
        glyphs.push('…');
      }
      const advance = span();
      const gap = Math.min(39,Math.max(4,(budget-advance)/Math.max(1,glyphs.length-1)));
      const block = advance + (glyphs.length-1)*gap;
      const metrics = g.measureText('H');
      g.translate(w/2, 0);
      g.scale(Math.min(1,budget/block),1);
      let x = -block/2;
      for (const c of glyphs) {
        const y = h*.5 + metrics.actualBoundingBoxAscent*.5;
        g.fillStyle = '#090706';
        g.fillText(c,x+2,y+5);
        g.fillStyle = gradient(14,86,'#fff1c5','#d7a760','#ffe2a1','#b97739');
        g.fillText(c,x,y);
        x += measure(c)+gap;
      }
    }
    return art;
  }

  function model(mesh, role, lean, marks, cells, reverse = false, image, actor) {
    if (legacy && alternate) return null;
    const recipe = recipeFor(role, image, lean && !reverse);
    if (!reverse) table = recipe;
    const data = esculturasVelada.consultar(recipe);
    if (!data) return null;
    const { modelos } = data;
    const at = (i, copies = 1, angle = 0) =>
      mesh(
        [recipe.modelo, i, copies, angle].join('/'),
        wreath(modelos[i], copies, angle)
      );
    if (recipe === beasts || recipe === beastsLite) {
      const plate = ribbon(cells, actor);
      return {
        rim: at(0),
        painting: at(1),
        canto: edge(data, actor),
        plate: plate && { mesh: at(plate.layer), texture: skin => skin(plate.key, () => enamel(plate)) },
        jewels: [],
      };
    }
    if (recipe === coins || recipe === coinsLite)
      return { rim: at(patina ? 1 : 0), painting: at(2), jewels: [] };
    const mount = recipe.capas - mounts;
    const side = role === 'hero' ? 0 : 1;
    const count = mount / 2;
    const large = cells >= 1;
    // Las cabezas evitan el asta del turno y las grapas de los costados.
    const heads = large ? Math.min(4, Math.round(cells)) : 0;
    const offset = heads % 2 ? 0 : Math.PI / 4;
    const jewels = [];
    if (alternate && !large) {
      jewels.push(at(count + side));
      if (marks & pawnMark.selected) jewels.push(at(count + 2));
      if (reverse) jewels.push(at(count + 3 + side));
    }
    return {
      rim: at(large ? mount : side),
      clips: marks & pawnMark.selected ? at(2) : null,
      feet: large ? at(mount + 1, 4) : null,
      bands: large ? at(mount + 2, 8) : null,
      serpents: large ? at(mount + 3, heads, offset) : null,
      seal: reverse ? at(3 + side) : null,
      jewels,
    };
  }
  // El encuadre por lámina centra la cara en el recorte circular incluso
  // cuando la ilustración original representa al personaje de cuerpo entero.
  const plates = new Map([
    [
      '31afd81e5875ca3a199753a1.webp',
      { id: 3, name: 'Ogro', cells: 1, frame: [0, 0.018, 0.643] },
    ],
    [
      '31c019a0e8464ab78c478f0f.webp',
      { id: 4, name: 'Cíclope', cells: 2, frame: [0.075, 0.005, 0.897] },
    ],
    [
      'c2b2f55583752604cd8dd160.webp',
      { id: 5, name: 'Trol', cells: 1, frame: [0, 0.2, 0.55] },
    ],
    [
      'feed43465c17184dcb65021a.webp',
      { id: 6, name: 'Duende', cells: 0.5, frame: [0.255, 0.035, 0.745] },
    ],
  ]);
  function portrait(img, key) {
    // Reservar el borde superior de la ilustración para el pelo de Bran.
    // Se aprovecha la resolución original también en el visor de Tallas.
    const rect = key === 'branPawn'
      ? { frame: [0, 0, 1], id: 8 }
      : plates.get(key?.split('?')[0].split('/').pop());
    if (!rect) return portraitMedallion(img, 0.36, key);
    const [x, y, crop] = rect.frame;
    const size = crop * Math.min(img.width, img.height);
    const face = document.createElement('canvas');
    const side = Math.min(640, Math.round(size));
    face.width = face.height = side;
    face
      .getContext('2d')
      .drawImage(
        img,
        x * img.width,
        y * img.height,
        size,
        size,
        0,
        0,
        side,
        side
      );
    medallionArt.set(face, key);
    molds.set(face, rect.id);
    return face;
  }
  function compare(flat = trial, index) {
    if (bestiary) finish = finishes[index] || next();
    else if (flat) patina = !patina;
    else alternate = !alternate;
    visualDirty = true;
  }
  // Sólo la lupa del encuentro de prueba. Imágenes públicas del bestiario,
  // con independencia de los adversarios que queden en la partida.
  async function gallery() {
    return Promise.all(
      Array.from(plates, async ([file, { name, cells }]) => {
        const key = '/retratos/' + file;
        try {
          const image = portrait(await readImage(key), key);
          const maxHp = name === 'Cíclope' ? 20 : name === 'Duende' ? 5 : 10;
          return { key, image, name, role: 'foe', cells, muestra: true,
            hp: Math.floor(.7*maxHp), maxHp };
        } catch {
          return null;
        }
      })
    );
  }
  return {
    size: (cells) => (cells < 1 ? 0.64 : cells * gauge),
    footprint: (body) => (body.grande ? Math.round(body.tamano / gauge) : 0.5),
    inset,
    twist,
    load,
    ready,
    plain,
    estampas: trial || mixed,
    model,
    portrait,
    compare,
    // El recorte de la ficha, en partes de la ilustración: [x, y, lado].
    marco: (key) =>
      plates.get(key?.split('?')[0].split('/').pop())?.frame || [0, 0, 1],
    prueba: trial,
    bestiario: bestiary,
    jefe: boss,
    mastAngle,
    ribbon,
    lifeAt,
    next,
    comparador: trial && !night,
    gallery,
    mold,
    get acabado() {
      if (bestiary) return finish;
      return trial || mixed ? (patina ? 'patina' : 'cobre') : null;
    },
    legacy,
    retratos: new EventTarget(),
    get anterior() {
      return legacy && alternate;
    },
    get gemas() {
      return !legacy && alternate;
    },
    get estado() {
      if (legacy && alternate) return 'anterior';
      if (!table || !esculturasVelada.cargada(table)) return 'espera';
      return table === small || table === coinsLite || table === beastsLite ? 'ligera' : 'detalle';
    },
    get revision() {
      return (
        +alternate + (bestiary ? 256 * finishes.indexOf(finish) : 2 * patina) +
        4 * esculturasVelada.cargada(small) +
        8 * esculturasVelada.cargada(full) +
        16 * esculturasVelada.cargada(coinsLite) +
        32 * esculturasVelada.cargada(coins) +
        (bestiary ? 64 * esculturasVelada.cargada(beastsLite) + 128 * esculturasVelada.cargada(beasts) : 0)
      );
    },
  };
})();

// El retrato y el canto viajan juntos. El lienzo compartido por la
// versión sin volumen nunca es la clave de una textura de WebGL.
const relievePeanas = (() => {
  const grip = new Map();
  let elapsedMs = 16;
  let settling = false;
  function step(ms) {
    elapsedMs = ms;
    if (
      settling ||
      (camaraLibre.volumen &&
        (relieveLosas.moving ||
          relieveDeZonas.moving ||
          farolDeMesa.moving ||
          compuertas.moving ||
          cajonDePaisaje.moving))
    )
      visualDirty = true;
    settling = false;
    if (camaraLibre.volumen) camaraLibre.brisa();
  }
  function pose(body, key) {
    let source = body,
      turn = 0;
    if (reduced.matches) grip.delete(key);
    else if (body.enMano || grip.has(key)) {
      // La mano suelta primero la pieza. Su inclinación se disipa mientras cae.
      const finger = body.grip || { x: 0, y: 0 };
      const gain = body.enMano ? 0.11 : 0;
      const target = oriented(
        gain * (0.7 + 3 * clamp(finger.x / view.tile, -0.42, 0.42)),
        gain * (1 + 3 * clamp(finger.y / view.tile, -0.42, 0.42))
      );
      const bias = grip.get(key) || { x: 0, y: 0, turn: 0 };
      const follow = 1 - Math.exp(-elapsedMs / (gain ? 45 : 72));
      bias.x = mix(bias.x, target.x, follow);
      bias.y = mix(bias.y, target.y, follow);
      if (distance(bias, target) < 0.001) Object.assign(bias, target);
      else settling = true;
      // La corona cede ligeramente al levantarla y vuelve al dejarla.
      // El retrato, la bandera y el apoyo conservan su orientación.
      if (body.grande && !cunosDeMesa.prueba) {
        const stop = gain ? -0.17 : 0;
        bias.turn = mix(
          bias.turn,
          stop,
          1 - Math.exp(-elapsedMs / (gain ? 90 : 145))
        );
        if (Math.abs(bias.turn - stop) < 0.001) bias.turn = stop;
        else settling = true;
        turn = bias.turn;
      } else bias.turn = 0;
      if (gain || bias.x || bias.y || bias.turn) grip.set(key, bias);
      else grip.delete(key);
      source = {
        ...body,
        enMano: false,
        leanX: body.leanX + bias.x,
        leanY: body.leanY + bias.y,
      };
    }
    const face = faceSpace(source);
    // La ventana de la moneda se mueve como una estampa rígida, sólo
    // mientras el usuario sostiene esta pieza. Ni ratón ni cámara en reposo.
    face.giro = turn;
    face.sostenida = !!(body.enMano && body.grip && !reduced.matches);
    return face;
  }
  function foco(f) {
    return [cunosDeMesa.revision, f.sostenida, f.giro, f.a.z, f.b.z].join('/');
  }
  return { step, pose, foco };
})();
