// Pruebas sin navegador. Comparten el motor exacto del archivo autónomo.
const assert = require('node:assert/strict');
const B = require('./mesa/motor.js');
const { test } = require('node:test');
const paso = (s, a) => B.jugar(s, { tipo: 'mover', a });
const tocar = (s, tipo) => B.jugar(s, { tipo });
const colocar = (s, id, donde) => B.jugar(s, { tipo: 'dado', id, donde });
const vigia = (modo = 'A', semilla = 0, aceptar = true, primero = false) => {
  let s = B.inicio({ sala: 'cuerno', modo, semilla, primero });
  if (s.fase === 'reto') s = B.jugar(s, { tipo: 'reto', aceptar });
  if (!primero) s = colocar(s, 'a6', 'defensa');
  return paso(s, 'C2');
};
const atacar = (s, ...ids) =>
  tocar(
    ids.reduce((e, id) => colocar(e, id, 'golpe'), s),
    'hacha'
  );
const defender = (s, ...ids) =>
  tocar(
    ids.reduce((e, id) => colocar(e, id, 'defensa'), s),
    'defender'
  );

test('El paso se cobra una vez y el desplazamiento solo llega a la casilla contigua', () => {
  let s = B.inicio();
  assert.throws(() => paso(s, 'B1'), /roca/);
  assert.throws(() => paso(s, 'D1'), /pasos/);
  const a = paso(s, 'B2'),
    b = paso(a, 'C2');
  assert.equal(a.pasos, 1);
  assert.deepEqual(b, paso(s, 'C2'));
  assert.equal(b.pos, 'C2');
  assert.equal(b.pasos, 0);
  assert.equal(b.fichas[0].pos, 'D2');
  assert(!B.duelo(b));
  assert.equal(b.hp, 8);
  assert.deepEqual(s, B.inicio());
  assert.throws(() => paso(b, 'D2'), /pasos/);
  assert.throws(() => tocar(a, 'barrido'), /una casilla/);
  const duelo = paso(B.inicio({ arrollar: false }), 'C2');
  assert(B.duelo(duelo));
  assert.throws(() => tocar(duelo, 'barrido'), /Duelo/);
  const d = B.inicio({ sala: 'desvio' });
  assert(B.duelo(paso(d, 'C2')));
  assert.deepEqual(B.angulos(d, false), ['C1']);
  assert.deepEqual(B.angulos(d, true), ['C1']);
});

test('El carro no se mueve encadenado ni con un solo aventurero sin Arrollar', () => {
  for (const [cadena, arrollar] of [
    [true, true],
    [false, false],
  ]) {
    const s = B.inicio({ sala: 'carro', cadena, arrollar });
    assert.throws(() => paso(s, 'C2'), cadena ? /cadena/ : /personas/);
    assert.equal(s.pos, 'A2');
  }
  assert(paso(B.inicio({ sala: 'carro' }), 'C2').fin.ok);
});

test('Las 60 geometrías de la galería contra un cálculo independiente de alcance', () => {
  const conteo = { abre: 0, otro: 0, igual: 0, nada: 0 };
  const dist = (a, b) =>
    Math.max(
      Math.abs(a.charCodeAt(0) - b.charCodeAt(0)),
      Math.abs(a[1] - b[1])
    );
  for (const g of B.galeria)
    for (const x of B.galeria)
      for (const y of B.galeria) {
        if (x >= y || g === x || g === y) continue;
        const pos = [g, x, y];
        const s = B.inicio({ formacion: pos });
        const normal = ['B2', 'C1', 'C2', 'C3'].filter(
          (a) => !pos.includes(a) && dist(a, x) === 1 && dist(a, y) === 1
        );
        const con = [...normal];
        // Solo B2 → C2 puede empujar sin salir del mapa. Los dos arqueros
        // quedan adyacentes a C2 incluso si uno de ellos es el desplazado.
        if (pos.includes('C2') && !pos.includes('D2')) con.push('C2');
        assert.deepEqual(B.angulos(s, false), normal);
        assert.deepEqual(B.angulos(s, true).sort(), con.sort());
        assert.deepEqual(
          B.angulos(B.inicio({ formacion: [g, y, x] }), true).sort(),
          con
        );
        conteo[
          normal.length
            ? con.length === normal.length
              ? 'igual'
              : 'otro'
            : con.length
              ? 'abre'
              : 'nada'
        ]++;
      }
  assert.deepEqual(conteo, { abre: 7, otro: 11, igual: 40, nada: 2 });
  const s = B.inicio();
  assert.throws(() => B.recolocar(s, 'D1', 'E1'));
  assert.deepEqual(B.recolocar(s, 'D1', 'C2').formacion, ['D1', 'C2', 'D3']);
  assert.throws(() => B.inicio({ formacion: ['C1', 'C1', 'D1'] }));
});

test('Cada ciclo al azar propone 58 preguntas distintas con al menos un ángulo de Barrido', () => {
  const pendientes = [];
  let actual = B.puestos('brecha');
  for (let vuelta = 0; vuelta < 2; vuelta++) {
    const visitadas = new Set();
    for (let i = 0; i < 58; i++) {
      const nueva = B.repartirEmboscada(
        pendientes,
        actual,
        () => ((37 * i + vuelta) % 58) / 58
      );
      assert.notEqual(B.clave(nueva), B.clave(actual));
      assert(B.angulos(B.inicio({ formacion: nueva }), true).length);
      visitadas.add(B.clave(nueva));
      actual = nueva;
    }
    assert.equal(visitadas.size, 58);
    assert.equal(pendientes.length, 0);
  }
});

test('El Barrido reparte dados enteros. Exige ambos blancos y deja cuatro soluciones', () => {
  const s = tocar(paso(B.inicio(), 'C2'), 'barrido');
  const valores = s.dados.map((d) => d.v);
  assert.deepEqual(valores, [4, 2, 5, 3]);
  assert.throws(() => tocar(s, 'resolver'), /Reparte/);
  let ganadores = 0;
  for (let m = 0; m < 16; m++) {
    const estado = s.dados.reduce(
      (e, d, i) => colocar(e, d.id, m & (1 << i) ? 'norte' : 'sur'),
      s
    );
    if (!m || m === 15) {
      assert.throws(() => tocar(estado, 'resolver'), /arquero/);
      continue;
    }
    const r = tocar(estado, 'resolver');
    if (r.fin.ok) ganadores++;
  }
  assert.equal(ganadores, 4);
  assert.equal(B.en(s, 'mano').length, 4);
  assert.throws(() => colocar(s, 'a4', 'golpe'));
  for (let i = 1; i <= 8; i++)
    for (let j = 1; j <= 8; j++) {
      const dados = [4, 2, i, j],
        t = 6 + i + j;
      const posible = Array.from({ length: 16 }, (_, m) =>
        dados.reduce((acc, v, k) => acc + (m & (1 << k) ? v : 0), 0)
      ).some((v) => v >= 8 && t - v >= 4);
      assert.equal(B.puedeRepartir(dados), posible);
    }
});

const verja = (arrollar, semilla = 0) =>
  B.inicio({ sala: 'verja', arrollar, semilla });
const golpear = (s, id, blanco) => tocar(colocar(s, id, blanco), 'hacha');
test('La verja exige pisar a solas y abatir al tirador. Se puede partir el movimiento y soltar un dado', () => {
  const inicial = verja(true);
  const a = paso(inicial, 'B2');
  assert.throws(() => colocar(a, 'a2', 'tirador'), /llega/);
  const conDado = colocar(a, 'a2', 'centro');
  assert.throws(() => paso(conDado, 'C2'), /Retira/);
  assert.throws(() => tocar(conDado, 'terminar'), /retira/);
  assert.deepEqual(colocar(conDado, 'a2', 'mano'), a);
  const b = paso(a, 'C2');
  assert(B.placa(b));
  assert(!tocar(b, 'terminar').fin.ok);
  const cuatro = colocar(b, 'a4', 'tirador');
  assert.throws(() => colocar(cuatro, 'a2', 'centro'), /rival/);
  assert.throws(() => B.jugar(cuatro, { tipo: 'hacha', a: 'D2' }), /enemigo/);
  const c = tocar(cuatro, 'hacha');
  const termina = tocar(c, 'terminar');
  assert.equal(termina.fase, 'defensa');
  assert.equal(defender(termina).hp, 7);
  const protegido = defender(termina, 'a2');
  assert(protegido.fin.ok);
  assert.equal(protegido.hp, 8);
  assert.throws(() => defender(protegido, 'a2'), /terminado/);
  assert.equal(termina.fichas[0].hp, 1);
  assert.equal(B.sumar(B.acciones(termina, 'mano')), 2);
  const dos = golpear(c, 'a2', 'centro');
  assert(dos.fin.ok);
  assert.equal(dos.hp, 7);
  assert(!dos.fichas.some((o) => o.hp));
  const juntos = tocar(colocar(cuatro, 'a2', 'tirador'), 'hacha');
  assert(juntos.fin.ok);
  assert.equal(juntos.fichas[0].hp, 1);
  const enDuelo = paso(verja(false), 'C2');
  assert(B.duelo(enDuelo));
  assert(!B.placa(enDuelo));
  assert(!tocar(golpear(enDuelo, 'a4', 'tirador'), 'terminar').fin.ok);
  const antes = golpear(paso(verja(false), 'B2'), 'a2', 'centro');
  assert.equal(antes.pasos, 1);
  assert.equal(antes.fichas[0].hp, 0);
  assert(golpear(paso(antes, 'C2'), 'a4', 'tirador').fin.ok);
  assert.throws(() => tocar(B.inicio(), 'terminar'));
});

test('La verja con d8 libres. Contraste del motor con las 64 parejas posibles, sin ponderar las semillas', () => {
  const casos = new Set();
  let base = 0,
    empujando = 0,
    ambos = 0,
    conDado = 0,
    juntos = 0;
  for (let i = 1; i < 2000 && casos.size < 64; i++) {
    const b = paso(verja(true, i), 'C2');
    const golpe = golpear(b, 'a4', 'tirador');
    const remate = golpear(
      golpe,
      'a2',
      golpe.fichas[1].hp ? 'tirador' : 'centro'
    );
    const [primer, segundo] = [golpe, remate].map((s) => s.ultimo.at(-1).v);
    const par = primer + '-' + segundo;
    if (casos.has(par)) continue;
    casos.add(par);
    const antes = golpear(paso(verja(false, i), 'B2'), 'a2', 'centro');
    const sin = golpear(paso(antes, 'C2'), 'a4', 'tirador');
    const une = tocar(
      colocar(colocar(b, 'a4', 'tirador'), 'a2', 'tirador'),
      'hacha'
    );
    assert.equal(sin.fin.ok, primer >= 2 && segundo >= 4);
    assert.equal(remate.fin.ok, primer >= 4 || segundo >= 2);
    assert.equal(une.fin.ok, primer >= 2);
    base += Number(sin.fin.ok);
    empujando += Number(remate.fin.ok);
    const fin = tocar(golpe, 'terminar');
    conDado += Number(fin.fase === 'defensa' && defender(fin, 'a2').hp === 8);
    ambos += Number(remate.fin.ok && !remate.fichas[0].hp);
    juntos += Number(une.fin.ok);
  }
  assert.equal(casos.size, 64);
  assert.deepEqual(
    { base, empujando, ambos, conDado, juntos },
    { base: 35, empujando: 61, ambos: 35, conDado: 40, juntos: 56 }
  );
});

test('Furia A se suma a la flecha una sola vez. Las caras se recuperan al terminar', () => {
  const s = vigia();
  assert.throws(() => atacar(s, 'f1'), /Acción/);
  assert.throws(() => colocar(s, 'a6', 'golpe'), /gastado/);
  assert.deepEqual(colocar(colocar(s, 'a4', 'golpe'), 'a4', 'mano'), s);
  const uno = atacar(s, 'a4', 'f1');
  assert.equal(uno.fichas[0].hp, 0);
  assert.equal(uno.presion, 12);
  assert.equal(B.en(uno, 'expuesto')[0].v, 4);
  assert.throws(() => defender(uno, 'f1'), /gastado/);
  const sobrevive = defender(uno, 'a2');
  assert(sobrevive.fin.ok);
  assert.equal(sobrevive.hp, 1);
  assert.equal(B.en(sobrevive, 'expuesto').length, 0);
  const dos = atacar(s, 'a4', 'f1', 'f2');
  assert.equal(dos.presion, 16);
  assert.equal(defender(dos, 'a2').hp, 0);
  assert(!defender(dos, 'a2').fin.ok);
});

test('Dos hachazos o dos dados juntos. En B solo se usa la cara recibida', () => {
  for (const modo of ['A', 'B', 'M']) {
    const s = vigia(modo);
    assert.equal(s.hp, 2);
    const sin = atacar(s, 'a4');
    assert.equal(sin.fichas[0].hp, 1);
    assert.equal(sin.fase, 'pasos');
    const queda = defender(tocar(sin, 'pasar'), 'a2');
    assert.equal(queda.hp, 2);
    assert(!queda.fin.ok);
    const doble = defender(atacar(sin, 'a2'));
    assert.equal(doble.ataques, 2);
    assert(doble.fin.ok);
    assert.equal(doble.hp, 1);
    assert(!defender(atacar(s, 'a4', 'a2')).fin.ok);
  }
  const b = vigia('B');
  assert.equal(b.dados.find((d) => d.id === 'f1').v, 2);
  assert.equal(atacar(b, 'a4', 'f1').fichas[0].hp, 1);
  assert(defender(atacar(b, 'a4', 'a2', 'f1')).fin.ok);
  for (const m of ['B', 'M']) {
    assert(!vigia(m, 0, false).dados.some((d) => d.tipo === 'furia'));
    assert(!vigia(m, 0, true, true).dados.some((d) => d.tipo === 'furia'));
  }
  const actual = atacar(vigia('M'), 'a4', 'f1');
  assert.equal(actual.presion, 8);
  assert.equal(defender(actual, 'a2').hp, 2);
});

test('Las tiradas se pueden repetir. Cambiar la Furia no altera los demás dados', () => {
  let criticos = 0,
    heridas = 0;
  for (let i = 1; i <= 500; i++) {
    const a = vigia('A', i),
      b = vigia('B', i),
      m = vigia('M', i);
    assert.equal(a.entrada.tiro, b.entrada.tiro);
    assert.deepEqual(b.entrada, m.entrada);
    assert.equal(b.entrada.extra, b.dados.find((d) => d.tipo === 'furia').v);
    assert.equal(m.ganada, 1 + Number(m.hp === 1));
    heridas += Number(m.hp === 1);
    const x = atacar(a, 'a2', 'a4', 'f1'),
      y = atacar(m, 'a2', 'a4', 'f1');
    assert.equal(x.flecha, y.flecha);
    assert.equal(x.ultimo[2].v, y.ultimo[2].v);
    assert.equal(x.presion, 3 + x.flecha + x.ultimo[3].v);
    assert.deepEqual(atacar(vigia('A', i), 'a2', 'a4', 'f1'), x);
    assert(y.ganada <= 2);
    const extras = y.ultimo.filter((d) => d.tipo === 'critico').length;
    assert.equal(
      extras,
      y.ultimo.filter((d) => d.caras === 8 && d.v === 8).length
    );
    criticos += extras;
    const e = tocar(paso(B.inicio({ semilla: i }), 'C2'), 'barrido');
    assert.equal(e.dados.length - 4, e.dados.filter((d) => d.v === 8).length);
  }
  assert(criticos > 0 && heridas > 0);
});
