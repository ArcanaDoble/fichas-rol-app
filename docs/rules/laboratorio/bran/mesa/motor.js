/* Ensayo independiente. Nada del estado de esta mesa sale del navegador. */
const Bran = (() => {
  const salas = {
    brecha: {
      nombre: 'La brecha',
      objetivo: 'Abate a los dos arqueros con un Barrido.',
    },
    desvio: {
      nombre: 'El desvío',
      objetivo: 'Otra formación. Alcanza a ambos arqueros en dos pasos.',
    },
    verja: {
      nombre: 'La verja',
      objetivo: 'Abate al tirador de D1 y acaba solo en C2.',
    },
    carro: {
      nombre: 'La carga',
      objetivo: 'Despeja el cruce. Empuja el carro hasta D2.',
    },
    cuerno: {
      nombre: 'El cuerno',
      objetivo: 'Silencia al vigía y sobrevive a la última flecha.',
    },
  };
  const modos = { A: 'Pego primero', B: 'Te lo devuelvo', M: 'Maestro' };
  const rocas = ['A1', 'B1', 'E1', 'A3', 'B3', 'E3'];
  const galeria = ['C1', 'C2', 'C3', 'D1', 'D2', 'D3'];
  const puestos = (sala) => ['C2', 'D1', sala === 'desvio' ? 'D2' : 'D3'];
  const caminos = ['C1', 'C2', 'D3'];
  const celdas = Array.from(
    { length: 15 },
    (_, i) => 'ABCDE'[i % 5] + (1 + Math.floor(i / 5))
  );
  const xy = (pos) => [pos.charCodeAt(0) - 65, Number(pos[1]) - 1];
  const paso = (pos, dx, dy) =>
    String.fromCharCode(pos.charCodeAt(0) + dx) + (Number(pos[1]) + dy);
  const distancia = (a, b) =>
    Math.max(Math.abs(xy(a)[0] - xy(b)[0]), Math.abs(xy(a)[1] - xy(b)[1]));
  const libre = (pos) => celdas.includes(pos) && !rocas.includes(pos);
  const suma = (xs) => xs.reduce((a, b) => a + b, 0);
  const sumar = (dados) => suma(dados.map((d) => d.v));
  const bajas = (p, cd) => Math.floor(Math.max(0, p) / cd);
  const vida = (n) => n + ' vida' + (n === 1 ? '' : 's');
  const esBarrido = (s) => ['brecha', 'desvio'].includes(s.sala);
  function pieza(s, pos) {
    return s.fichas.find((o) => o.hp > 0 && o.pos === pos);
  }
  const duelo = (s) => !!pieza(s, s.pos);
  const arqueros = (s) => s.fichas.filter((o) => o.id !== 'centro');
  const cerca = (s, o) => o?.hp > 0 && distancia(s.pos, o.pos) <= 1;
  const enRango = (s) =>
    esBarrido(s)
      ? !duelo(s) && arqueros(s).every((o) => distancia(o.pos, s.pos) === 1)
      : s.fichas.some((o) => cerca(s, o));
  const placa = (s) => s.sala === 'verja' && s.pos === 'C2' && !duelo(s);
  const comprometidos = (s) =>
    s.sala === 'verja'
      ? s.dados.filter((d) => s.fichas.some((o) => o.id === d.donde))
      : en(s, 'golpe');
  const dado = (id, caras, v, tipo = 'accion') => ({
    id,
    caras,
    v,
    tipo,
    donde: 'mano',
  });
  const en = (s, donde) => s.dados.filter((d) => d.donde === donde);
  const acciones = (s, donde) =>
    en(s, donde).filter((d) => d.tipo === 'accion');
  const configuracion = (s) => ({
    sala: s.sala,
    modo: s.modo,
    arrollar: s.arrollar,
    cadena: s.cadena,
    primero: s.primero,
    semilla: s.semilla,
    formacion: s.formacion,
  });
  function inicio({
    sala = 'brecha',
    modo = 'A',
    arrollar = true,
    cadena = false,
    primero = false,
    semilla = 0,
    formacion = null,
  } = {}) {
    const cuerno = sala === 'cuerno';
    const carro = sala === 'carro';
    const s = {
      sala,
      modo,
      arrollar,
      cadena,
      primero,
      semilla,
      fase: cuerno && !primero ? (modo === 'A' ? 'entrada' : 'reto') : 'pasos',
      pos: 'A2',
      pasos: 2,
      empujo: false,
      hp: cuerno ? 2 : 8,
      cd: cuerno || sala === 'verja' ? 7 : 6,
      fichas: [
        {
          id: 'centro',
          nombre: cuerno ? 'Vigía' : carro ? 'Carro' : 'Guardia',
          pos: 'C2',
          hp: cuerno ? 3 : 1,
        },
      ],
      dados: carro ? [] : [dado('a4', 6, 4), dado('a2', 4, 2)],
      ataques: 0,
      ganada: 0,
      reto: false,
      presion: 0,
      entrada: null,
      historial: [],
      fin: null,
    };
    if (sala === 'verja') {
      s.fichas.push({ id: 'tirador', nombre: 'Tirador', pos: 'D1', hp: 2 });
    }
    if (esBarrido(s)) {
      s.formacion = formacion ? [...formacion] : puestos(sala);
      exigir(
        s.formacion.length === 3 &&
          new Set(s.formacion).size === 3 &&
          s.formacion.every((p) => galeria.includes(p)),
        'Coloca los tres rivales en casillas distintas de C y D.'
      );
      s.fichas[0].pos = s.formacion[0];
      s.fichas.push(
        { id: 'norte', nombre: 'Arquero', pos: s.formacion[1], hp: 2 },
        { id: 'sur', nombre: 'Arquero', pos: s.formacion[2], hp: 1 }
      );
    }
    if (cuerno) {
      if (!primero) s.dados.unshift(dado('a6', 8, 6));
      if (modo === 'A')
        s.dados.push(
          dado('f1', 6, null, 'furia'),
          dado('f2', 6, null, 'furia')
        );
      if (s.fase === 'entrada') prepararEntrada(s, false);
    }
    return s;
  }

  function recolocar(antes, desde, a) {
    exigir(
      esBarrido(antes) && galeria.includes(a),
      'Elige una casilla de las columnas C o D.'
    );
    const formacion = [...antes.formacion];
    const i = formacion.indexOf(desde),
      j = formacion.indexOf(a);
    exigir(i !== -1, 'Elige un rival para moverlo.');
    if (j !== -1) formacion[j] = desde;
    formacion[i] = a;
    return inicio({ ...configuracion(antes), formacion });
  }
  function angulos(estado, arrollar) {
    const s = inicio({ ...configuracion(estado), arrollar });
    return ['B2', 'C1', 'C2', 'C3'].filter((a) =>
      enRango(jugar(s, { tipo: 'mover', a }))
    );
  }
  // El mismo mapa con la vida de los arqueros intercambiada sigue siendo
  // una sola pregunta de movimiento. Se reparten posiciones, no respuestas.
  const clave = ([guardia, ...arcos]) => [guardia, ...arcos.sort()].join('-');
  function emboscadas() {
    const grupo = [];
    for (const guardia of galeria) {
      const huecos = galeria.filter((p) => p !== guardia);
      huecos.forEach((a, i) => {
        for (const b of huecos.slice(i + 1)) {
          const formacion = [guardia, a, b];
          if (angulos(inicio({ formacion }), true).length)
            grupo.push(formacion);
        }
      });
    }
    return grupo;
  }
  function repartirEmboscada(pendientes, actual, azar = Math.random) {
    if (!pendientes.length) pendientes.push(...emboscadas());
    const opciones = pendientes.filter((f) => clave(f) !== clave(actual));
    if (!opciones.length) {
      // Puede suceder si se ha montado a mano la última posición que quedaba.
      pendientes.length = 0;
      return repartirEmboscada(pendientes, actual, azar);
    }
    const elegida = opciones[Math.floor(azar() * opciones.length)];
    pendientes.splice(pendientes.indexOf(elegida), 1);
    const [g, a, b] = elegida;
    return azar() < 0.5 ? [g, a, b] : [g, b, a];
  }

  // Una misma semilla fija cada tirada por función. Gastar Furia nunca cambia
  // el hacha, las dos flechas ni los dados del otro perfil al repetir.
  function cara(s, clave, caras, fija) {
    if (!s.semilla) return fija;
    let h = s.semilla >>> 0;
    for (const c of clave) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    h ^= h >>> 16;
    h = Math.imul(h, 0x7feb352d);
    h ^= h >>> 15;
    h = Math.imul(h, 0x846ca68b);
    h ^= h >>> 16;
    return ((h >>> 0) % caras) + 1;
  }
  function perfil(s, id, fijas, critico, tipo = 'arma') {
    const dados = [];
    for (let i = 0; i < fijas.length; i++) {
      let j = 0,
        v;
      do {
        const k = id + '-' + i + '-' + j;
        v = cara(s, k, 8, fijas[i]);
        dados.push(dado(k, 8, v, j ? 'critico' : tipo));
        j++;
      } while (critico && v === 8);
    }
    return dados;
  }
  function anotar(s, titulo, detalle) {
    s.historial.push({ titulo, detalle });
  }
  function cerrar(s, ok, titulo, detalle) {
    s.fase = 'fin';
    s.fin = { ok, titulo, detalle };
  }
  class GestoInvalido extends Error {}
  function error(mensaje) {
    throw new GestoInvalido(mensaje);
  }
  function exigir(cond, mensaje) {
    if (!cond) error(mensaje);
  }
  function mover(s, a) {
    exigir(s.fase === 'pasos', 'Termina la jugada antes de moverte.');
    exigir(
      !comprometidos(s).length,
      'Retira los dados del golpe antes de moverte.'
    );
    exigir(libre(a), 'La roca cierra ese paso.');
    const n = distancia(s.pos, a);
    exigir(
      n > 0 && n <= s.pasos,
      s.pasos
        ? 'Te quedan ' + s.pasos + (s.pasos === 1 ? ' paso.' : ' pasos.')
        : 'Has dado los dos pasos. Deshaz el último para cambiar de ruta.'
    );
    if (n === 2) {
      // A2 tiene una sola salida. Recorrerla de una vez equivale a dos pasos.
      mover(s, 'B2');
      mover(s, a);
      return;
    }
    const o = pieza(s, a),
      desde = s.pos;
    const dx = xy(a)[0] - xy(desde)[0],
      dy = xy(a)[1] - xy(desde)[1];
    let empujado = '';
    if (o) {
      const destino = paso(a, dx, dy);
      const viable = libre(destino) && !pieza(s, destino);
      if (s.sala === 'carro') {
        exigir(
          !s.cadena,
          'La cadena está tensa. Hace falta romperla o abrir el candado.'
        );
        exigir(
          s.arrollar,
          'Esta carga requiere dos personas. Prueba con Arrollar.'
        );
      }
      if (s.arrollar && !s.empujo && viable) {
        o.pos = destino;
        s.empujo = true;
        empujado = destino;
      }
    }
    s.pos = a;
    s.pasos--;
    if (empujado) {
      anotar(
        s,
        'Arrollar',
        o.nombre + ' de ' + a + ' a ' + empujado + '. Bran ocupa ' + a + '.'
      );
      if (s.sala === 'carro')
        cerrar(
          s,
          true,
          'La vía queda libre',
          'El carro pasa a D2. Puedes entrar al ramal por C1 o C3 sin ayuda.'
        );
    } else if (o)
      anotar(
        s,
        'Duelo en ' + a,
        'Compartes loseta. El arma pierde sus rasgos.'
      );
    else anotar(s, 'Paso', desde + ' → ' + a);
    if (s.sala === 'verja' && !s.pasos && !acciones(s, 'mano').length)
      terminarVerja(s);
  }
  function brecha(s) {
    exigir(esBarrido(s) && s.fase === 'pasos', 'El mandoble ya se ha lanzado.');
    exigir(
      !duelo(s),
      'En Duelo el mandoble pierde Barrido. Prueba otra entrada.'
    );
    exigir(enRango(s), 'Debes quedar a una casilla de los dos arqueros.');
    s.fase = 'reparto';
    const acero = perfil(s, 'filo', [5, 3], true);
    s.dados.push(...acero);
    anotar(
      s,
      'Barrido a ' +
        arqueros(s)
          .map((o) => o.pos)
          .join(' y '),
      'Acción 4 + 2. Mandoble ' + acero.map((d) => d.v).join(' + ') + '.'
    );
  }
  function repartos(s) {
    return arqueros(s).map((o) => {
      const dados = en(s, o.id),
        p = sumar(dados);
      return { ...o, dados, p, heridas: bajas(p, 4) };
    });
  }
  function resolverBarrido(s) {
    exigir(
      s.fase === 'reparto' && !en(s, 'mano').length,
      'Reparte todos los dados antes de dar el golpe.'
    );
    const r = repartos(s);
    exigir(
      r.every((o) => o.dados.length),
      'Cada arquero debe recibir al menos un dado.'
    );
    r.forEach((o) => {
      const victima = s.fichas.find((f) => f.id === o.id);
      victima.hp = Math.max(0, o.hp - o.heridas);
      anotar(
        s,
        'Barrido en ' + o.pos,
        o.dados.map((d) => d.v).join(' + ') +
          ' = ' +
          o.p +
          ' de Presión. Pierde ' +
          vida(o.hp - victima.hp) +
          '.'
      );
    });
    const resto = arqueros(s).filter((o) => o.hp);
    const valido = puedeRepartir(s.dados.map((d) => d.v));
    const distanciaGuardia = distancia(s.fichas[0].pos, s.pos);
    const despues =
      'El guardia queda a ' +
      distanciaGuardia +
      (distanciaGuardia === 1 ? ' casilla.' : ' casillas.');
    cerrar(
      s,
      !resto.length,
      resto.length ? 'El Barrido se queda corto' : 'Los dos arqueros caen',
      r.map((o) => o.pos + ' recibe ' + o.p + ' de Presión').join(' · ') +
        '. ' +
        (!resto.length
          ? despues
          : valido
            ? 'Deshaz y cambia el reparto.'
            : 'Con esta tirada ningún reparto basta. Prueba dados nuevos.')
    );
  }
  function puedeRepartir(valores) {
    // Solo interesa alcanzar 8 y dejar al menos 4 en el otro lado.
    let sumas = new Set([0]);
    for (const v of valores) {
      for (const p of [...sumas]) if (p < 8) sumas.add(p + v);
    }
    const total = suma(valores);
    return [...sumas].some((n) => n >= 8 && total - n >= 4);
  }
  function ganar(s, n) {
    if (s.modo !== 'M') return;
    while (n-- > 0 && s.ganada < 2) {
      s.ganada++;
      s.dados.push(dado('f' + s.ganada, 8, null, 'furia'));
    }
  }
  function prepararEntrada(s, reto) {
    s.reto = reto;
    s.fase = 'entrada';
    const tiro = cara(s, 'flecha1', 8, 5),
      extra = reto ? cara(s, 'riesgo', 6, 2) : 0;
    s.entrada = { tiro, extra };
    s.presion = 3 + tiro + extra;
    anotar(
      s,
      'Primera flecha',
      '3 + ' +
        tiro +
        (extra ? ' + ' + extra + ' rojo' : '') +
        ' = ' +
        s.presion +
        ' de Presión.'
    );
  }
  function defenderEntrada(s) {
    exigir(s.fase === 'entrada', 'Ya se resolvió la primera flecha.');
    s.dados.find((d) => d.id === 'a6').donde = 'usado';
    const perdida = bajas(s.presion - 6, s.cd);
    s.hp = Math.max(0, s.hp - perdida);
    const extra = s.entrada.extra;
    if (s.modo === 'B' && extra) s.dados.push(dado('f1', 6, extra, 'furia'));
    ganar(s, Number(!!extra) + Number(perdida > 0));
    s.fase = 'pasos';
    anotar(
      s,
      'Defensa con el 6',
      (s.presion < 6
        ? 'Anulas el disparo.'
        : s.presion + ' − 6 = ' + (s.presion - 6) + '.') +
        ' ' +
        (perdida
          ? 'Pierdes ' + vida(perdida) + '.'
          : 'Conservas tus dos vidas.') +
        (extra
          ? s.modo === 'B'
            ? ' Guardas el ' + extra + ' rojo.'
            : ' Ganas ' + s.ganada + ' de Furia.'
          : '')
    );
  }
  function colocar(s, id, donde) {
    const d = s.dados.find((d) => d.id === id);
    exigir(
      d && !['usado', 'expuesto'].includes(d.donde),
      'Ese dado ya se ha gastado.'
    );
    if (s.fase === 'entrada') {
      exigir(
        id === 'a6' && donde === 'defensa',
        'Esta prueba empieza con el 6 de defensa sobre Bran.'
      );
      return defenderEntrada(s);
    }
    const quitar = donde === 'mano';
    if (s.fase === 'reparto')
      exigir(
        quitar || ['norte', 'sur'].includes(donde),
        'Asigna ese dado a un arquero.'
      );
    else if (s.fase === 'pasos' && s.sala === 'verja') {
      const blanco = s.fichas.find((o) => o.id === donde);
      exigir(
        quitar || cerca(s, blanco),
        'El hacha solo llega a tu casilla y las contiguas.'
      );
      exigir(
        quitar ||
          comprometidos(s).every((v) => v.id === id || v.donde === donde),
        'Un hachazo, un rival. Lanza primero o recupera el dado.'
      );
    } else if (s.fase === 'pasos' && s.sala === 'cuerno') {
      exigir(quitar || donde === 'golpe', 'Acerca el dado al vigía.');
      exigir(quitar || enRango(s), 'Avanza hasta quedar al alcance del hacha.');
      exigir(
        quitar || acciones(s, 'mano').length + acciones(s, 'golpe').length,
        'Ya no queda Acción para el hacha.'
      );
    } else if (s.fase === 'defensa') {
      exigir(
        d.tipo === 'accion' && (quitar || donde === 'defensa'),
        'Solo los dados de Acción pueden defenderte.'
      );
    } else error('Este dado todavía no se puede usar.');
    d.donde = donde;
  }

  function terminarVerja(s) {
    exigir(
      s.sala === 'verja' && s.fase === 'pasos',
      'Solo puedes cerrar el turno en la verja.'
    );
    exigir(
      !comprometidos(s).length,
      'Lanza el hacha o retira los dados antes de terminar.'
    );
    const [guardia, tirador] = s.fichas;
    const ok = placa(s) && !tirador.hp;
    if (ok) {
      s.fase = 'defensa';
      s.presion = 8;
      anotar(
        s,
        'Se abre la verja',
        'La placa dispara un virote de 8 de Presión.'
      );
      if (!acciones(s, 'mano').length) resolverVirote(s);
      return;
    }
    const resultado = [
      placa(s)
        ? 'Bran mantiene la placa hundida.'
        : 'C2 debe quedar solo para Bran.',
      tirador.hp ? 'El tirador sigue en pie.' : 'El tirador ha caído.',
      guardia.hp
        ? 'El guardia sigue en ' + guardia.pos + '.'
        : 'El guardia ha caído.',
    ].join(' ');
    anotar(s, 'Fin del turno', resultado);
    cerrar(s, false, 'La salida sigue en peligro', resultado);
  }
  function resolverVirote(s) {
    const defensa = acciones(s, 'defensa');
    const resta = sumar(defensa);
    const herida = bajas(s.presion - resta, s.cd);
    const guardia = s.fichas[0];
    s.hp -= herida;
    defensa.forEach((d) => (d.donde = 'usado'));
    const detalle = [
      guardia.hp
        ? 'El guardia sigue en ' + guardia.pos + '.'
        : 'Has derribado a ambos.',
      herida
        ? 'El virote te quita una vida.'
        : 'Desvías el virote sin perder vida.',
      'Presión ' +
        s.presion +
        (resta ? ' − ' + resta + ' = ' + (s.presion - resta) : '') +
        ' frente a CD ' +
        s.cd +
        '.',
    ].join(' ');
    anotar(s, 'Virote', detalle);
    cerrar(s, true, 'La verja queda abierta', detalle);
  }
  function golpearVerja(s, pos) {
    exigir(s.fase === 'pasos', 'La escena ha terminado.');
    const dados = comprometidos(s);
    exigir(dados.length, 'Lleva primero un dado de Acción al enemigo.');
    const o = s.fichas.find((v) => v.id === dados[0].donde);
    exigir(
      cerca(s, o) && (!pos || pos === o.pos),
      'Lleva el hacha al enemigo que tiene tus dados.'
    );
    const arma = perfil(s, 'hacha' + s.ataques++, [4], false);
    const golpe = [...dados, ...arma];
    const p = sumar(golpe);
    o.hp = Math.max(0, o.hp - bajas(p, 4));
    s.ultimo = golpe.map((d) => ({ ...d }));
    dados.forEach((d) => (d.donde = 'usado'));
    const resultado = o.hp
      ? 'Le queda' + (o.hp === 1 ? ' ' : 'n ') + vida(o.hp) + '.'
      : 'Cae el ' + o.nombre.toLowerCase() + '.';
    anotar(
      s,
      'Hacha contra ' + o.nombre.toLowerCase(),
      golpe.map((d) => d.v).join(' + ') +
        ' = ' +
        p +
        ' de Presión. ' +
        resultado
    );
    if (!s.pasos && !acciones(s, 'mano').length) terminarVerja(s);
  }

  function hacha(s) {
    exigir(
      s.fase === 'pasos' && s.sala === 'cuerno' && enRango(s),
      'Acércate al vigía antes de tirar.'
    );
    const accion = acciones(s, 'golpe');
    exigir(accion.length, 'Pon al menos un dado de Acción sobre el vigía.');
    const i = s.ataques++;
    const rojos = en(s, 'golpe').filter((d) => d.tipo === 'furia');
    const critico = s.modo === 'M' && rojos.length > 0 && !duelo(s);
    const arma = perfil(s, 'hacha' + i, [i ? 3 : 4], critico);
    for (const d of rojos) {
      if (s.modo === 'A') {
        d.v = cara(s, 'rojo' + d.id, 6, 4);
        d.donde = 'expuesto';
      } else {
        if (s.modo === 'M')
          arma.push(...perfil(s, 'extra' + i + d.id, [4], critico, 'furia'));
        d.donde = 'usado';
      }
    }
    const golpe = [...accion, ...arma, ...(s.modo === 'M' ? [] : rojos)];
    const p = sumar(golpe);
    const vigia = s.fichas[0],
      perdida = Math.min(vigia.hp, bajas(p, 4));
    vigia.hp -= perdida;
    accion.forEach((d) => (d.donde = 'usado'));
    if (arma.some((d) => d.v === 8)) ganar(s, 1);
    s.ultimo = golpe.map((d) => ({ ...d }));
    anotar(
      s,
      i ? 'Segundo hachazo' : 'Primer hachazo',
      golpe.map((d) => d.v).join(' + ') +
        ' = ' +
        p +
        ' de Presión. ' +
        (vigia.hp
          ? 'Le queda' + (vigia.hp === 1 ? ' ' : 'n ') + vida(vigia.hp) + '.'
          : 'Cae el vigía.')
    );
    if (!vigia.hp || !acciones(s, 'mano').length) prepararSalida(s);
  }

  function prepararSalida(s) {
    exigir(
      s.sala === 'cuerno' && s.fase === 'pasos',
      'La última flecha aún no va a salir.'
    );
    exigir(
      !en(s, 'golpe').length,
      'Retira los dados o lanza el hacha antes de pasar.'
    );
    // El ensayo termina con el disparo. No se desafía por segunda vez.
    s.fase = 'defensa';
    s.flecha = cara(s, 'flecha2', 8, 5);
    s.presion = 3 + s.flecha + sumar(en(s, 'expuesto'));
    anotar(
      s,
      'Última flecha',
      [3, s.flecha, ...en(s, 'expuesto').map((d) => d.v)].join(' + ') +
        ' = ' +
        s.presion +
        ' de Presión.'
    );
  }
  function defender(s) {
    exigir(s.fase === 'defensa', 'Esta flecha ya ha pasado.');
    if (s.sala === 'verja') return resolverVirote(s);
    const resta = sumar(acciones(s, 'defensa'));
    const heridas = bajas(s.presion - resta, s.cd);
    s.hp = Math.max(0, s.hp - heridas);
    en(s, 'defensa').forEach((d) => (d.donde = 'usado'));
    en(s, 'expuesto').forEach((d) => {
      d.donde = 'mano';
      d.v = null;
    });
    if (heridas) ganar(s, 1);
    const sigue = s.fichas[0].hp > 0;
    const final = s.hp
      ? sigue
        ? 'Suena el cuerno'
        : 'La cantera guarda silencio'
      : 'Bran cae';
    const frase =
      (s.presion < resta
        ? 'Anulas la flecha.'
        : s.presion +
          ' − ' +
          resta +
          ' = ' +
          (s.presion - resta) +
          ' contra CD ' +
          s.cd +
          '.') +
      ' ' +
      (s.hp ? 'Bran conserva ' + vida(s.hp) + '.' : 'Bran se queda sin vida.') +
      (sigue ? ' El vigía da la alarma.' : ' El vigía cayó.');
    anotar(s, 'Defensa final', frase);
    cerrar(s, !!s.hp && !sigue, final, frase);
  }

  // Los comandos son atómicos. Si se rechaza el segundo paso de un arrastre,
  // la posición inicial permanece intacta. Deshacer restaura incluso la tirada.
  function jugar(antes, orden) {
    const s = JSON.parse(JSON.stringify(antes));
    exigir(!s.fin, 'La escena ha terminado. Puedes repetir o deshacer.');
    switch (orden.tipo) {
      case 'mover':
        mover(s, orden.a);
        break;
      case 'barrido':
        brecha(s);
        break;
      case 'dado':
        colocar(s, orden.id, orden.donde);
        break;
      case 'resolver':
        resolverBarrido(s);
        break;
      case 'reto':
        exigir(s.fase === 'reto', 'La flecha ya está en el aire.');
        prepararEntrada(s, !!orden.aceptar);
        break;
      case 'hacha':
        if (s.sala === 'verja') golpearVerja(s, orden.a);
        else hacha(s);
        break;
      case 'terminar':
        terminarVerja(s);
        break;
      case 'pasar':
        prepararSalida(s);
        break;
      case 'defender':
        defender(s);
        break;
      default:
        error('Gesto desconocido.');
    }
    return s;
  }
  return {
    GestoInvalido,
    salas,
    modos,
    rocas,
    celdas,
    galeria,
    puestos,
    caminos,
    clave,
    emboscadas,
    repartirEmboscada,
    recolocar,
    angulos,
    xy,
    distancia,
    libre,
    pieza,
    duelo,
    placa,
    comprometidos,
    enRango,
    arqueros,
    esBarrido,
    en,
    acciones,
    configuracion,
    inicio,
    repartos,
    puedeRepartir,
    sumar,
    bajas,
    jugar,
  };
})();
if (typeof module !== 'undefined') module.exports = Bran;
