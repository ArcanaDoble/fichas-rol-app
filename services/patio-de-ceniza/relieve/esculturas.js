// Fuentes comunes a la partida y a la lupa. Se solicita una talla una sola vez,
// y únicamente si su pieza llega a estar visible en este puesto.
const esculturasVelada = (() => {
  const fresno = { modelo: 'fresno', capas: 4, atlas: ['corteza', 'ramas'] };
  const redoma = { modelo: 'pocion', capas: 4, atlas: ['elixir','peltre'] };
  const cinto = {
    vendaje: { titulo: 'Vendaje', id: 'bandage', modelo: 'vendaje', capas: 1, atlas: ['cinto'], nombres: ['Anterior','Lino'] },
    pergamino: { titulo: 'Pergamino', id: 'scroll', modelo: 'pergamino', capas: 1, atlas: ['cinto'], nombres: ['Anterior','Vitela'] },
  };
  const grabados = { Fuerza:'fuerza', Atletismo:'atletismo', 'Intimidación':'intimidacion', Supervivencia:'supervivencia' };
  for (const [indice, [titulo,id]] of Object.entries(grabados).entries()) {
    cinto[id] = { titulo, id, modelo: 'talentos', capas: 6, atlas: ['peltre','cinto'],
      nombres: ['Anterior','Bronce'], relieve: indice + 2 };
  }
  const porId = new Map(Object.values(cinto).map(receta => [receta.id, receta]));
  const fuentes = new Map(), listas = new Map(), muestras = new Map();
  function leerMallas(data, capas) {
    const view = new DataView(data);
    if (view.getUint32(0) !== 0x56454c31 || view.getUint16(4, true) !== capas)
      throw Error('La versión de la talla no corresponde con la pieza');
    let at = 8;
    const result = Array.from({ length: capas }, () => {
      const n = view.getUint32(at, true), m = view.getUint32(at + 4, true);
      at += 8;
      if (!n || !m || n > 65535 || m % 3 || at + 17 * n + 2 * m > data.byteLength)
        throw Error('Geometría incompleta');
      const vertices = new Float32Array(n * 9), elements = new Uint16Array(m);
      for (let i = 0; i < vertices.length; i += 9) {
        for (let j = 0; j < 6; ++j, at += 2)
          vertices[i + j] = view.getInt16(at, true) / (j < 3 ? 16384 : 32767);
        vertices[i + 6] = view.getUint16(at, true) / 65535;
        vertices[i + 7] = view.getUint16(at + 2, true) / 65535;
        vertices[i + 8] = view.getUint8(at + 4);
        at += 5;
      }
      for (let i = 0; i < m; ++i, at += 2) {
        const index = view.getUint16(at, true);
        if (index >= n) throw Error('Índice fuera de la talla');
        elements[i] = index;
      }
      return { vertices, elements };
    });
    if (at !== data.byteLength) throw Error('Sobran piezas en el molde');
    return result;
  }
  function destino(name) {
    return catalogoEsculturas[name] || '/velada/estudio/' + name;
  }
  async function malla(receta) {
    const r = await fetch(destino(receta.modelo + '.bin'));
    if (!r.ok) throw Error('Molde no disponible');
    return leerMallas(await r.arrayBuffer(),receta.capas);
  }
  async function abrirPigmento(nombre) {
    const image = new Image();
    image.src = destino(nombre + '.webp');
    await image.decode();
    return image;
  }
  function pigmento(name) {
    if (!muestras.has(name)) muestras.set(name, abrirPigmento(name));
    return muestras.get(name);
  }
  function cargar(receta) {
    if (!fuentes.has(receta.modelo)) {
      const trabajo = Promise.all([malla(receta), ...receta.atlas.map(pigmento)]).then(([modelos,...tintas]) => {
        const lote = { modelos, tintas };
        listas.set(receta.modelo, lote);
        visualDirty = true;
        return lote;
      });
      fuentes.set(receta.modelo, trabajo);
    }
    return fuentes.get(receta.modelo);
  }
  function consultar(receta) {
    if (!fuentes.has(receta.modelo))
      cargar(receta).catch(() => { /* Si el modelo no está disponible se mantiene la pieza anterior. */ });
    return listas.get(receta.modelo);
  }
  function muestrasPocion({modelos,tintas}, gota=false) {
    return (gota?[3]:[0,1,2]).map(i=>({
      key:'estudio/frasco/'+i, model:modelos[i], image:tintas[i===0||i===3?0:1],
    }));
  }
  function pocion(t, base, basis, trago=null) {
    const lote = consultar(redoma);
    if (!lote || estudioVelada?.pocionAnterior) return false;
    for (const [i,{key,model,image}] of muestrasPocion(lote).entries()){
      if(i===2&&trago?.abierta)continue;
      t.add(t.mesh(key,model),t.skin(image,()=>image),base,basis,i?{}:{dose:trago?.vacia||0});
    }
    if(trago){
      for (const p of trago.partes){
        const {key,model,image}=muestrasPocion(lote,!p.corcho)[p.corcho?2:0];
        t.add(t.mesh(key,model),t.skin(image,()=>image),p.base,p.basis,{dose:p.luz||0});
      }
    }
    return true;
  }
  function plantar(add, t, p, yaw, small) {
    const lote = consultar(fresno);
    if (!lote) return false;
    const { modelos, tintas } = lote;
    const k = small ? 2 : 0;
    for (let i = 0; i <= 1; ++i)
      add('fresno/' + (k + i), modelos[k + i], p, yaw, t.skin(tintas[i], () => tintas[i]), !!i, true);
    return true;
  }
  function muestrasCinto(receta, lote) {
    const capas = receta.relieve ? [0,1,receta.relieve] : [0];
    return capas.map(i => ({
      key: 'estudio/'+receta.modelo+'/'+i, model: lote.modelos[i], image: lote.tintas[i===1?1:0],
    }));
  }
  function disponible(id) {
    const receta = porId.get(id);
    return !!receta && listas.has(receta.modelo) && !estudioVelada?.anterior(id);
  }
  function tallar(t, id, base, basis) {
    const receta = porId.get(id);
    if (!receta || estudioVelada?.anterior(id) || !catalogoEsculturas[receta.modelo+'.bin']) return false;
    const lote = consultar(receta);
    if (!lote) return false;
    for (const {key, model, image} of muestrasCinto(receta, lote))
      t.add(t.mesh(key, model), t.skin(image, () => image), base, basis);
    return true;
  }
  // Consultar el estado de una talla sin disparar una descarga sólo por medirla.
  const cargada = receta => listas.has(receta.modelo);
  return { cargar, consultar, cargada, plantar, pocion, fresno, redoma, cinto, grabados, disponible, tallar, muestrasCinto, muestrasPocion };
})();
