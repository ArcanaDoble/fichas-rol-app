import * as T from '/motor/three.module.min.js';
import { biblioteca, grupo, sombra } from './materiales.mjs';
import { catalogo } from './catalogo.mjs';
import { escena } from './mesa.mjs';
import { cargarPaisaje } from './entorno.mjs';
import { montar, $, alto } from './taller.mjs';

const opciones = new URLSearchParams(location.search);
const reparto = location.pathname === '/reparto';
const nombres = ['gaveta', 'astrolabio', 'bandolera'];
// Los enlaces antiguos siguen abriendo sus maquetas. El puesto del máster
// siempre utiliza la gaveta, sin cambiar de herramienta al pulsar 1 o 2.
const comparar =
  !reparto &&
  (opciones.get('comparar') === '1' || ['#astrolabio', '#bandolera'].includes(location.hash));
const variante = () =>
  comparar && nombres.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'gaveta';
const conMapa = reparto || (opciones.has('mesa') ? opciones.get('mesa') === '1' : !comparar);
const conGuia = opciones.get('guia') === '1';
const recogidaInicial =
  conMapa &&
  variante() !== 'bandolera' &&
  (opciones.has('recogida')
    ? opciones.get('recogida') === '1'
    : conGuia && !comparar && (reparto || opciones.get('ejemplo') !== '1'));
document.body.classList.toggle('principal', !comparar);
$('nav').hidden = !comparar;
// Tres huecos forman una vista. La segunda tanda es una prueba opcional del estudio.
const cupo = !reparto && opciones.get('capacidad') === '6' ? 6 : 3;
// La mesa y las ilustraciones son las mismas. Sólo se simplifica la
// geometría pequeña al cargar en móvil. Ambas variantes se pueden comparar.
const reducido =
  opciones.get('calidad') === 'movil' ||
  (opciones.get('calidad') !== 'alta' &&
    (Math.min(innerWidth, innerHeight) <= 600 ||
      (matchMedia('(pointer:coarse)').matches && innerWidth <= 1024)));
const breve = matchMedia('(prefers-reduced-motion: reduce)');
const recta = (a, b, t) => a + (b - a) * t;
const delta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const estado = {
  ready: false,
  bran: false,
  variante: variante(),
  filtradas: [],
  pagina: 0,
  diente: 0,
  rueda: 0,
  rumbo: 0,
  preparar: false,
  cinta: -1,
  mano: null,
  sobre: null,
  oculta: null,
  origen: null,
  tiron: 0,
  asiento: 0,
  reserva: Array(cupo).fill(null),
  paginaCofre: 0,
  aro: -1,
  abierto: false,
  apertura: 0,
  inspeccion: 0,
  alza: false,
  angulo: 0.455,
  lente: 0,
  cerca: false,
  sonido: true,
  ver: false,
  despliegue: 0,
  suelo: [null, null, null],
  destino: -1,
  girada: false,
  probado: -1,
};
window.render_game_to_text = () => JSON.stringify({ ready: false });
iniciar().catch((e) => {
  console.error(e);
  $('#espera').hidden = false;
  $('#espera span').textContent = 'No se ha podido preparar la mesa. ' + e.message;
});

async function iniciar() {
  const webgl = new T.WebGLRenderer({
    canvas: $('#mesa'),
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  webgl.shadowMap.enabled = true;
  webgl.shadowMap.type = T.VSMShadowMap;
  const [lib, terreno, sala] = await Promise.all([
    biblioteca(reducido, comparar),
    conMapa ? cargarPaisaje(reparto) : null,
    reparto ? import('./sala.mjs').then((m) => m.conectar()) : null,
    document.fonts.ready,
  ]);
  let raf = 0,
    ultimo = 0,
    t = 0;
  let taller;
  function despertar() {
    if (!raf && taller) raf = requestAnimationFrame(fotograma);
  }
  const cat = await catalogo(lib, despertar);
  const mesa = escena(lib, webgl, terreno);
  estado.plegada = recogidaInicial;
  estado.pliegue = Number(estado.plegada);
  estado.pulsado = 0;
  estado.giroTanda = 0;
  const equipoInicial = () => [cat.lista[0], cat.lista[3], cat.lista[5]];
  estado.cinto = equipoInicial();
  if (!reparto && opciones.get('ejemplo') === '1') {
    estado.reserva.splice(0, 3, cat.lista[0], cat.lista[4], cat.lista[2]);
    estado.abierto = estado.ver = true;
  }
  estado.filtradas = cat.lista;
  taller = montar(lib, mesa, cat, estado);
  let gesto = null,
    flotante = null,
    vuelo = null,
    recado = '',
    caduca = 0;
  let esperaCierre = 0,
    tiempoPista = 0,
    enAsa = false;
  let guia = conGuia;
  const pluma = $('#pluma');
  const botonGuia = $('#guia');
  // El mismo plumín se puede usar como cursor nativo en la mesa libre.
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="32" viewBox="0 0 40 43">' +
    $('#plumin').innerHTML +
    '</svg>';
  document.body.style.setProperty(
    '--puntero',
    'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") 2 30'
  );
  document.body.classList.toggle('plumin', !guia);
  botonGuia.setAttribute('aria-pressed', String(guia));
  function mostrarGuia() {
    guia = !guia;
    document.body.classList.toggle('plumin', !guia);
    botonGuia.setAttribute('aria-pressed', String(guia));
    caduca = 0;
    despertar();
  }
  // La pluma observa la mano. Nunca resuelve un movimiento ni captura un toque.
  const prueba = { instrumentos: new Set(), visto: false, interior: false, recibido: false };
  const visibles = () => estado.reserva.slice(estado.paginaCofre * 3, estado.paginaCofre * 3 + 3);
  const local = (i) => estado.paginaCofre * 3 + i;
  function paso() {
    const n = visibles().findIndex(Boolean);
    const colocado = estado.suelo.findIndex(Boolean);
    if (sala && !estado.mano && prueba.recibido && colocado < 0 && n < 0)
      return prueba.visto
        ? [$('#guia'), 'Bran tiene el frasco. Toca la pluma para jugar por tu cuenta.']
        : [$('#mirada'), 'Toca el ojo para usar la poción del cinturón.'];
    if (estado.plegada && !estado.reserva.some(Boolean) && colocado < 0 && !estado.mano)
      return [$('#sello'), 'Toca el yunque para desplegar la Forja.'];
    if (estado.preparar) {
      if (estado.mano)
        return [
          taller.cintas[estado.cinta < 0 ? 1 : estado.cinta].boton,
          'Deja la pieza bajo una correa.',
        ];
      if (estado.cambiada) return [$('#broche'), 'Toca el zorro para volver al cofre.'];
      if (!taller.piezas.length) return [$('#borrar'), 'Borra el filtro para elegir otras piezas.'];
      const candidata = taller.piezas.find((p) => !estado.cinto.includes(p.o));
      return [candidata?.boton || taller.piezas[0].boton, 'Elige una pieza para la bandolera.'];
    }
    if (estado.mano?.bolsillo != null) {
      if (!estado.abierto) return [null, 'Abre la tapa para sacar botín. Puedes cambiarlo de aro.'];
      const objetivo = (sala ? [0, 1, 2] : [1, 0, 2]).find((i) => !estado.suelo[i]);
      if (objetivo == null) return [taller.piezas[0]?.boton, 'Hay que liberar una loseta.'];
      return [taller.frente[objetivo].boton, 'Suelta la pieza en una loseta de delante.'];
    }
    if (estado.mano && tope() && deForja(estado.mano))
      return [null, 'La reserva está llena. Devuelve una pieza a la Forja.'];
    if (estado.mano?.casilla != null) return [$('#cofre'), 'Devuélvela al cofre.'];
    if (estado.mano) {
      if (!estado.cerca && !estado.ver)
        return [$('#cofre'), 'Acerca la pieza al cofre para ver los aros.'];
      const hueco = visibles().indexOf(null);
      if (hueco >= 0)
        return [taller.forro[hueco].boton, 'Déjala en cualquiera de los aros libres.'];
      return [$('#cofre'), 'Déjala en el cofre para pasar a la siguiente tanda.'];
    }
    if (!comparar) {
      if (colocado >= 0) {
        if (sala && !$('#peana-bran').hidden)
          return [$('#peana-bran'), 'Toca la peana de Bran para cambiar de puesto.'];
        if (sala || !prueba.visto)
          return [
            $('#mirada'),
            sala
              ? 'Toca el ojo para entrar en el puesto de Bran.'
              : 'Toca el ojo para ver qué recibe Bran.',
          ];
        if (!estado.plegada && mesa.entorno)
          return [$('#sello'), 'Toca el yunque para recoger la gaveta.'];
        return [$('#guia'), 'El resto queda en secreto. Toca la pluma para jugar por tu cuenta.'];
      }
      if (n < 0 && estado.reserva.some(Boolean))
        return [
          estado.ver ? $('#otra-fila') : $('#cierre'),
          estado.ver
            ? 'Gira el rodillo para volver a tus piezas.'
            : 'Toca la cerradura para ver los aros.',
        ];
      if (n >= 0 && estado.abierto && estado.ver && !prueba.interior)
        return [$('#cierre'), 'Toca la cerradura para ver el botín dentro.'];
      if (sala && n >= 0 && !estado.abierto)
        return [$('#cofre'), 'Abre la tapa. El botín sigue en secreto.'];
      if (n >= 0 && !estado.abierto && !estado.plegada && visibles().filter(Boolean).length === 1) {
        if (!$('#buscar').value && !estado.pagina)
          return [$('#buscar'), 'Busca «raro» para añadir otra pieza o abre la tapa.'];
        const otra = taller.piezas.find((p) => p.o !== visibles()[n]) || taller.piezas[0];
        if (otra) return [otra.boton, 'Lleva otra pieza al cofre o abre la tapa.'];
        return [$('#borrar'), 'Borra la búsqueda o abre la tapa.'];
      }
    } else if (colocado >= 0 && mesa.entorno && taller.modo !== 'bandolera') {
      if (!prueba.visto) return [$('#mirada'), 'Toca el ojo para ver qué recibe Bran.'];
      if (n < 0 && prueba.instrumentos.size > 1)
        return [$('#guia'), 'Has probado ambos. Toca la pluma para jugar por tu cuenta.'];
      if (n < 0 && prueba.instrumentos.has(taller.modo)) {
        const siguiente = taller.modo === 'astrolabio' ? 'gaveta' : 'astrolabio';
        return [
          $('nav a[href="#' + siguiente + '"]'),
          siguiente === 'gaveta'
            ? 'Prueba la gaveta con este mismo cofre.'
            : 'Prueba el astrolabio con este mismo cofre.',
        ];
      }
      if (n >= 0 && estado.abierto && estado.ver && !prueba.interior)
        return [$('#cierre'), 'Toca la cerradura para ver el botín dentro.'];
    } else if (colocado >= 0 && n === -1)
      return [null, 'Botín en ' + 'EFG'[colocado] + '3. Puedes devolverlo al cofre.'];
    if (n === -1) {
      if (taller.modo === 'bandolera' && estado.probado < 0)
        return [$('#broche'), 'Toca el zorro para preparar la bandolera.'];
      if (taller.modo === 'astrolabio' && !estado.girada && taller.piezas.length > 2)
        return [taller.piezas[1].boton, 'Gira el disco o toca una pieza de la rueda.'];
      const o =
        taller.modo === 'bandolera'
          ? taller.piezas[estado.probado]
          : taller.piezas.find((p) => p.central) || taller.piezas[0];
      if (!o) return [$('#borrar'), 'Borra el filtro para ver las piezas.'];
      if (o.central) return [o.boton, 'Lleva la pieza del centro al cofre.'];
      return [
        o.boton,
        o.o.talla === 'pocion' ? 'Coge la poción roja.' : 'Coge una pieza de la Forja.',
      ];
    }
    if (!estado.abierto) return [$('#cofre'), 'Toca la tapa para poder sacar botín.'];
    if (
      !estado.ver &&
      estado.despliegue < 0.12 &&
      (!comparar || (mesa.entorno && taller.lado >= 260))
    )
      return [taller.forro[n].boton, 'Saca la pieza del interior y déjala en la fila de delante.'];
    if (!estado.ver) return [$('#cierre'), 'Toca la cerradura para volver a ver los aros.'];
    return [taller.forro[n].boton, 'Lleva la pieza del aro a una loseta de delante.'];
  }
  function senalar(msg) {
    pluma.toggleAttribute('hidden', true);
    if (
      !guia ||
      vuelo ||
      estado.aro >= 0 ||
      estado.destino >= 0 ||
      gesto?.giro ||
      gesto?.tirador ||
      enAsa ||
      document.activeElement === $('#buscar')
    )
      return msg;
    const [el, pista] = paso();
    if (el && !el.hidden && el.getClientRects().length && !el.closest('[inert]')) {
      const b = el.getBoundingClientRect();
      const f = innerWidth < 700 ? 0.78 : 1.04;
      const dx = b.right > innerWidth - 58 ? -1 : 1;
      const x = b.x + b.width * 0.5 + dx * Math.min(36, b.width * 0.24);
      const y = b.y + b.height * 0.53;
      pluma.removeAttribute('hidden');
      pluma.style.transform =
        'translate(' + (x - 2) + 'px,' + (y - 41) + 'px) scale(' + dx * f + ',' + f + ')';
    }
    return pista;
  }
  const hist = [];
  const loc = (n) => n?.o.name;
  function texto(el, text) {
    if (el.textContent !== text) el.textContent = text;
  }
  function decir(s, ms = 2400) {
    recado = s;
    caduca = t + ms;
    clearTimeout(tiempoPista);
    tiempoPista = setTimeout(() => {
      caduca = 0;
      despertar();
    }, ms);
    despertar();
  }
  function paneles() {
    if (estado.bran) {
      pluma.setAttribute('hidden', '');
      texto($('#titular'), 'Cofre · F2');
      texto($('#reserva'), estado.abierto ? 'Abierto' : 'Cerrado');
      const losetas = estado.suelo
        .map((o, i) => o && o.name + ' en ' + 'EFG'[i] + '3')
        .filter(Boolean);
      texto(
        $('#pista'),
        losetas.length === 0
          ? 'Bran ve la tapa. El contenido sigue en secreto.'
          : losetas.length === 1
            ? losetas[0] + '.'
            : losetas.length + ' piezas a la vista en la fila de delante.'
      );
      return;
    }
    const a = estado.mano || estado.sobre;
    const o = a?.o;
    const n = estado.filtradas.length;
    const bolsa = taller.modo === 'bandolera';
    const astro = taller.modo === 'astrolabio';
    const visible = o || (astro && taller.piezas.find((p) => p.central)?.o);
    const rangoPagina = (pagina) => pagina * 6 + 1 + '–' + Math.min(n, pagina * 6 + 6) + ' de ' + n;
    const rango = rangoPagina(estado.pagina);
    let titulo =
      visible?.name || (bolsa ? 'Botín preparado' : n ? 'Gaveta de la Forja' : 'Sin coincidencias');
    let clase = visible
      ? [visible.tipo, visible.rarity].filter(Boolean).join(' · ')
      : bolsa
        ? 'Toca el zorro para cambiar piezas'
        : n
          ? rango
          : 'Prueba con otro nombre';
    if (estado.preparar && !o) titulo = 'Preparar botín';
    texto($('#pieza'), titulo);
    texto($('#familia'), clase);
    $('#antes').hidden = $('#despues').hidden = bolsa;
    const cuenta = estado.reserva.filter(Boolean).length;
    texto($('#titular'), estado.preparar ? 'Bandolera' : 'Cofre · F2');
    texto(
      $('#reserva'),
      estado.preparar ? 'Toca el zorro para volver' : 'Reserva privada · ' + cuenta + ' de ' + cupo
    );
    const pista = $('#pista');
    let msg = 'Arrastra la poción al cofre o toca la tapa para abrirlo.';
    if (astro) msg = 'Gira el disco y lleva la pieza del centro al cofre.';
    if (bolsa) msg = 'Lleva una pieza al cofre. Toca el zorro para preparar otra.';
    if (!bolsa && !astro && n && (estado.pagina > 0 || n !== cat.lista.length))
      msg = 'Lleva la pieza al cofre para guardarla en secreto.';
    if (estado.ver && !cuenta) msg = 'Lleva una pieza a cualquiera de los tres aros.';
    if (!estado.ver && cuenta)
      msg = estado.abierto
        ? 'Coge el botín del interior o toca el cierre para verlo en los aros.'
        : 'Toca la cerradura para ver la reserva del máster.';
    if (estado.ver && cuenta)
      msg = estado.abierto
        ? 'Lleva una pieza a la fila de delante.'
        : 'Abre la tapa para sacar el botín al tablero.';
    if (!estado.ver && estado.suelo.some(Boolean))
      msg = 'Puedes mover el botín o devolverlo al cofre.';
    if (!n && !bolsa) msg = 'Borra la búsqueda para volver al muestrario.';
    if (estado.plegada && !estado.suelo.some(Boolean) && !cuenta)
      msg = 'Toca el yunque del marco para desplegar la Forja.';
    if (estado.plegada && !estado.ver && cuenta)
      msg = 'Toca la tapa para repartir o el yunque para abrir la Forja.';

    if (estado.mano) {
      if (estado.mano.casilla != null) msg = 'Llévala a otra loseta, al cofre o a la Forja.';
      else if (estado.mano.bolsillo != null)
        msg = estado.abierto
          ? 'Elige una de las tres losetas de delante.'
          : 'Devuélvela a la Forja o cambia de aro.';
      else
        msg =
          estado.ver || estado.cerca
            ? 'Elige un aro libre o suelta la pieza sobre el cofre.'
            : 'Acerca la pieza al cofre.';
    }
    if (estado.cerca && estado.mano)
      msg = tope() ? 'La reserva está llena.' : 'Suelta la pieza en el cofre.';
    if (estado.aro >= 0 && estado.mano) {
      const ahi = estado.reserva[local(estado.aro)];
      msg = ahi
        ? estado.mano.bolsillo != null
          ? 'Intercambiar con ' + ahi.name + '.'
          : 'Aro ocupado por ' + ahi.name + '.'
        : 'Guardar en el aro ' + (local(estado.aro) + 1) + '.';
    }
    if (estado.destino >= 0) msg = 'Dejar en ' + 'EFG'[estado.destino] + '3.';
    if (estado.preparar)
      msg = estado.mano
        ? 'Elige la correa que quieres cambiar.'
        : 'Lleva una pieza bajo una correa. Toca el zorro para volver.';
    if (t < caduca && !estado.mano) msg = recado;
    if ((enAsa || gesto?.tirador) && !$('#tirador').hidden) {
      msg = gesto?.avance
        ? 'Suelta para ver las piezas ' + rangoPagina(paginaSiguiente(gesto.avance)) + '.'
        : 'Tira hacia abajo para avanzar. Hacia arriba para volver.';
    }
    texto(pista, t < caduca && !estado.mano ? msg : senalar(msg));
    if (t < caduca && !estado.mano) pluma.setAttribute('hidden', '');
    $('#deshacer').disabled = sala ? sala.ocupado || !sala.historial : !hist.length;
    $('#cofre').setAttribute('aria-expanded', String(estado.abierto));
    $('#cofre').setAttribute('aria-label', (estado.abierto ? 'Cerrar' : 'Abrir') + ' el cofre');
    $('#cierre').setAttribute('aria-expanded', String(estado.ver));
    $('#cierre').setAttribute(
      'aria-label',
      estado.ver && estado.abierto
        ? 'Guardar los aros y ver las piezas en el cofre'
        : (estado.ver ? 'Recoger' : 'Mostrar') + ' la reserva privada'
    );
    if (comparar)
      for (const a of document.querySelectorAll('nav a')) {
        if (a.hash === '#' + estado.variante) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      }
  }
  function ajustar() {
    texto(
      $('#estudio'),
      estado.bran
        ? 'Vista de prueba'
        : !comparar && innerWidth <= 490
          ? 'Velada'
          : 'Estudio de Velada'
    );
    taller.redimensionar(innerWidth, innerHeight);
    despertar();
  }
  function fotograma(ahora) {
    raf = 0;
    const dt = Math.max(0.1, Math.min(58, ahora - ultimo));
    ultimo = ahora;
    t += dt;
    let vivo = false;
    const parte = breve.matches ? 1 : 1 - Math.exp(-dt / 69);
    function aproximar(k, meta, f = parte) {
      const actual = estado[k];
      if (breve.matches || Math.abs(meta - actual) < 0.0006) estado[k] = meta;
      else {
        estado[k] = recta(actual, meta, f);
        vivo = true;
      }
    }
    const a = estado.abierto ? 1 : 0;
    // Al abrir primero cede la bisagra. Al acercar botín a un cofre
    // cerrado sólo se despliegan los aros privados del máster.
    const pasoLibre =
      breve.matches || !a || estado.cerca || estado.despliegue > 0 || estado.apertura >= 0.24;
    const d = !estado.preparar && pasoLibre && (estado.ver || estado.cerca) ? 1 : 0;
    if (d !== estado.despliegue) {
      estado.despliegue = breve.matches
        ? d
        : T.MathUtils.clamp(estado.despliegue + ((d ? 1 : -1) * dt) / 315, 0, 1);
      vivo = true;
    }
    if (a !== estado.apertura) {
      estado.apertura = breve.matches
        ? a
        : T.MathUtils.clamp(estado.apertura + ((a ? 1 : -1) * dt) / 470, 0, 1);
      vivo = true;
    }
    const acercar = !comparar && !estado.bran && a && !d;
    if (estado.inspeccion !== Number(acercar)) {
      estado.inspeccion =
        breve.matches || estado.bran
          ? Number(acercar)
          : T.MathUtils.clamp(estado.inspeccion + ((acercar ? 1 : -1) * dt) / 365, 0, 1);
      vivo = true;
    }
    aproximar('angulo', estado.alza ? 0.845 : 0.455);
    aproximar('lente', document.activeElement === $('#buscar') ? 1 : 0);
    if (!gesto?.giro) aproximar('rueda', estado.rumbo);
    aproximar('pliegue', Number(estado.plegada), 1 - Math.exp(-dt / 91));
    aproximar('pulsado', Number(!!estado.pulsando));
    aproximar('giroTanda', estado.paginaCofre);
    if (!gesto?.tirador) aproximar('tiron', 0);
    if (estado.asiento > 0) {
      estado.asiento = breve.matches ? 0 : Math.max(0, estado.asiento - dt / 236);
      vivo = true;
    }
    if (
      mesa.entorno?.peana?.mover(estado.actor, parte, !!estado.mano || !!vuelo || !!estado.suelo[1])
    )
      vivo = true;
    taller.distribuir(estado.angulo);
    if (
      mesa.abrir(
        estado.apertura,
        estado.bran ? 0 : estado.despliegue,
        estado.cerca ? 1 : 0,
        estado.destino,
        estado.aro,
        parte,
        estado.angulo,
        !estado.bran,
        !estado.bran &&
          (estado.mano?.casilla != null || (estado.abierto && estado.mano?.bolsillo != null))
      )
    )
      vivo = true;
    if (taller.mover(parte, estado.angulo)) vivo = true;
    if (animarVuelo(dt)) vivo = true;
    paneles();
    webgl.render(mesa.sala, mesa.camara);
    estado.ready = true;
    if (!$('#espera').hidden) $('#espera').hidden = true;
    if (vivo) despertar();
  }
  window.render_game_to_text = () =>
    JSON.stringify(
      estado.bran || sala?.mostrando
        ? {
            ready: estado.ready,
            modo: 'vista de Bran',
            cofre: estado.abierto,
            suelo: estado.suelo.map((o) => o?.name || null),
            pista: (sala?.mostrando ? $('#consejo') : $('#pista')).textContent,
          }
        : {
            ready: estado.ready,
            modo: taller.modo,
            compartida: !!sala,
            posicionBran: estado.actor,
            guardando: !!sala?.ocupado,
            mesa: !!mesa.entorno,
            forjaRecogida: estado.plegada,
            propuesta: estado.variante,
            cofre: estado.abierto,
            aros: estado.ver,
            inspeccion: estado.inspeccion,
            interior: estado.abierto && !estado.ver && estado.despliegue < 0.12,
            calidad: reducido ? 'movil' : 'alta',
            capacidad: cupo,
            tanda: estado.paginaCofre + 1,
            aro: estado.aro,
            despliegue: estado.despliegue,
            suelo: estado.suelo.map((o) => o?.name || null),
            destino: estado.destino,
            apertura: estado.apertura,
            contenido: estado.reserva.map((o) => o?.name || null),
            piezas: taller.piezas.map(loc),
            cinto: estado.cinto.map((o) => o.name),
            total: estado.filtradas.length,
            mano: loc(estado.mano),
            pagina: estado.pagina,
            indice: estado.diente,
            rueda: estado.rueda,
            cinta: estado.cinta,
            preparar: estado.preparar,
            vuelo: !!vuelo,
            deshacer: sala?.historial ?? hist.length,
            angulo: estado.angulo,
            pista: $('#pista').textContent,
            coordenadas: 'px desde la esquina superior izquierda',
            puntos: Object.fromEntries(
              [...document.querySelectorAll('.toque:not([hidden])')].map((e) => [
                e.id || Object.keys(e.dataset)[0] + Object.values(e.dataset)[0],
                e._rect?.slice(0, 2),
              ])
            ),
          }
    );
  window.advanceTime = (ms) => {
    for (let i = 0; i < ms; i += 33) {
      cancelAnimationFrame(raf);
      fotograma(ultimo + Math.min(ms - i, 33));
    }
    ultimo = performance.now();
  };
  window.addEventListener('resize', ajustar);
  window.visualViewport?.addEventListener('resize', despertar);
  window.visualViewport?.addEventListener('scroll', despertar);
  taller.armar();
  taller.llenar();
  ajustar();

  // El taller local guarda su propio historial. En el reparto manda la sala de ensayo.
  if (sala) {
    const jugador = $('#peana-bran');
    jugador.onclick = mirada;
    for (const e of ['pointerenter', 'focus', 'pointerleave', 'blur']) {
      jugador.addEventListener(e, () => {
        mesa.entorno.peana.destacar(e === 'pointerenter' || e === 'focus');
        despertar();
      });
    }
    $('#estudio').textContent = 'Ensayo de reparto';
    $('#mirada').title = 'Ir al puesto de Bran (B)';
    $('#mirada').setAttribute('aria-label', 'Ir al puesto de Bran');
    $('#reiniciar-mesa').title = 'Empezar en otra sala de ensayo';
    $('#reiniciar-mesa').setAttribute('aria-label', $('#reiniciar-mesa').title);
    sala.escuchar({
      libre: () => !gesto && !estado.mano && !vuelo,
      avisar: decir,
      guia: () => guia,
      dibujar: despertar,
      actualizar(tabla) {
        const cofre = tabla.scene.props.find((p) => p.kind === 'chest' && p.x === 5 && p.y === 1);
        const abierto = !!cofre?.open;
        const reserva = tabla.gaveta.aros.map((k) => cat.porClave.get(k) ?? null);
        const suelo = [4, 5, 6].map((x) => {
          const p = tabla.utiles.items.find((i) => !i.bearer && i.x === x && i.y === 2);
          return cat.porClave.get(p?.key) ?? null;
        });
        const bran = tabla.actors.find((p) => p.id === 'bran' && !p.hidden);
        estado.actor = bran ? { x: bran.x, y: bran.y, turno: tabla.active === 'bran' } : null;
        prueba.recibido = !!tabla.material.gear.potion.itemId;
        // La confirmación del propio gesto no interrumpe el vuelo de la miniatura.
        if (
          abierto !== estado.abierto ||
          reserva.some((o, i) => o !== estado.reserva[i]) ||
          suelo.some((o, i) => o !== estado.suelo[i])
        ) {
          interrumpir();
          if (estado.abierto !== abierto) estado.ver = abierto;
          estado.abierto = abierto;
          estado.reserva = reserva;
          estado.suelo = suelo;
          taller.llenar();
        }
        despertar();
      },
    });
  }
  const enCinto = () => taller.modo === 'bandolera';
  const deForja = (p) => p?.i != null;
  const tope = () => !estado.reserva.includes(null);
  const fila = (e) => e.target.closest?.('[data-pieza],[data-bolsillo],[data-casilla]');
  const elemento = (e) => {
    const f = fila(e);
    if (!f) return null;
    if (f.dataset.casilla != null) return taller.frente[+f.dataset.casilla].p;
    if (f.dataset.bolsillo != null) return taller.forro[+f.dataset.bolsillo].p;
    return taller.piezas.find((p) => p.i === +f.dataset.pieza);
  };
  function recordar() {
    if (sala) return;
    hist.push({
      cinto: estado.cinto.slice(),
      reserva: estado.reserva.slice(),
      paginaCofre: estado.paginaCofre,
      suelo: estado.suelo.slice(),
      abierto: estado.abierto,
      ver: estado.ver,
    });
    if (hist.length > 60) hist.shift();
  }
  let audio;
  function toque(tipo) {
    if (!estado.sonido || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const tabla = {
        giro: [291, 606],
        vidrio: [907, 1364, 2059],
        tapa: [98, 204, 256],
        cierre: [124, 343],
        cuero: [146, 190],
        cambio: [466, 932],
      };
      const tonos = tabla[tipo] || tabla.cuero;
      tonos.forEach((f, i) => {
        const inicio = audio.currentTime + i * 0.012;
        const nodo = audio.createOscillator(),
          v = audio.createGain();
        const cola = tipo === 'vidrio' ? 0.24 : tipo === 'giro' ? 0.046 : 0.126;
        nodo.frequency.setValueAtTime(f, inicio);
        nodo.frequency.exponentialRampToValueAtTime(
          f * (tipo === 'vidrio' ? 0.992 : 0.65),
          inicio + cola
        );
        v.gain.setValueAtTime(0.0001, inicio);
        v.gain.exponentialRampToValueAtTime(
          (tipo === 'vidrio' ? 0.032 : 0.063) / (1 + i),
          inicio + 0.005
        );
        v.gain.exponentialRampToValueAtTime(0.0001, inicio + cola);
        nodo.connect(v).connect(audio.destination);
        nodo.start(inicio);
        nodo.stop(inicio + cola + 0.008);
      });
    } catch {
      estado.sonido = false;
    }
  }
  function limpiarVuelo() {
    if (flotante) {
      flotante.cuerpo.removeFromParent();
      flotante.apoyo.removeFromParent();
    }
    if (vuelo?.relevo) {
      const { pieza } = vuelo.relevo;
      pieza.objeto.position.set(0, 0, 0);
      pieza.objeto.rotation.set(0, 0, pieza.ang);
      pieza.contacto.visible = true;
    }
    vuelo = flotante = estado.oculta = estado.origen = null;
    lib.vaiven.value = 0;
  }
  function soltar() {
    gesto = null;
    estado.cerca = false;
    estado.aro = estado.destino = estado.cinta = -1;
    clearTimeout(esperaCierre);
    estado.mano = null;
    estado.sobre = null;
    document.body.classList.remove('arrastra', 'gira');
    despertar();
  }
  function interrumpir() {
    if (gesto?.giro) orientar(estado.diente);
    limpiarVuelo();
    soltar();
    caduca = 0;
  }
  function mostrarLista() {
    estado.sobre = null;
    estado.mano = null;
    taller.armar();
    despertar();
  }
  function cambiar() {
    interrumpir();
    estado.variante = variante();
    estado.plegada = false;
    enAsa = false;
    estado.preparar = false;
    mostrarLista();
  }
  function paginaSiguiente(n) {
    const total = Math.ceil(estado.filtradas.length / 6);
    return (estado.pagina + n + total) % total;
  }
  function pasar(n) {
    interrumpir();
    if (enCinto()) {
      preparar();
      return;
    }
    if (estado.filtradas.length <= 6) return;
    if (taller.modo === 'gaveta' && !breve.matches) {
      estado.tiron = 0.85 * Math.sign(n);
      estado.asiento = 1;
    }
    estado.pagina = paginaSiguiente(n);
    posicionInicial();
    mostrarLista();
    toque('cuero');
  }
  function buscar() {
    interrumpir();
    estado.pagina = 0;
    estado.asiento = 0;
    estado.filtradas = cat.buscar($('#buscar').value);
    $('#borrar').hidden = !$('#buscar').value;
    posicionInicial();
    mostrarLista();
  }
  function posicionInicial() {
    estado.diente = 0;
    estado.rumbo = estado.rueda = 0;
  }
  function orientar(i) {
    const elementos = taller.muestra();
    if (!elementos[i]) return;
    estado.girada = true;
    estado.diente = i;
    estado.rumbo = estado.rueda + delta(taller.paso(i) - estado.rueda);
    mostrarLista();
    toque('giro');
  }
  function vuelta(n) {
    const total = taller.muestra().length;
    if (!total) return;
    const d = estado.diente + n;
    if ((d >= total || d < 0) && estado.filtradas.length > 6) {
      pasar(n);
      orientar(n > 0 ? 0 : taller.muestra().length - 1);
    } else orientar((d + total) % total);
  }
  function preparar() {
    interrumpir();
    estado.preparar = !estado.preparar;
    estado.cambiada = false;
    mostrarLista();
    toque('cuero');
  }
  function guardarCinto(p, i) {
    if (!p || i < 0) return;
    recordar();
    estado.probado = i;
    estado.cinto[i] = p.o;
    estado.cambiada = true;
    taller.armarBolsa();
    const meta = taller.cintas[i].p;
    terminar(p, proyectar(meta), meta, false, 'cuero');
    decir(p.o.name + ' en la bandolera.', guia ? 480 : 1400);
  }
  function cofre() {
    if (estado.mano && estado.mano.bolsillo == null) {
      depositar(estado.mano);
      return;
    }
    interrumpir();
    estado.abierto = !estado.abierto;
    estado.ver = estado.abierto;
    sala?.enviar({ accion: 'tapa', abierto: estado.abierto });
    toque(estado.abierto ? 'tapa' : 'cierre');
  }
  function cierre(abrir = false) {
    if (estado.preparar) return;
    if (estado.mano && deForja(estado.mano)) {
      depositar(estado.mano);
      return;
    }
    interrumpir();
    estado.ver = abrir || !estado.ver;
    if (estado.abierto && !estado.ver && visibles().some(Boolean)) {
      prueba.interior = true;
      decir('Puedes coger las piezas del interior.', guia && !comparar ? 700 : 1450);
    }
    toque('cuero');
  }
  function esPieza(p) {
    if (!p) return;
    if (estado.mano && !deForja(estado.mano) && deForja(p)) {
      devolver(estado.mano);
      return;
    }
    if (p.casilla != null && estado.mano && !deForja(estado.mano) && estado.mano !== p) {
      alSuelo(estado.mano, p.casilla);
      return;
    }
    if (!deForja(p) && deForja(estado.mano)) {
      depositar(estado.mano);
      return;
    }
    if (deForja(p)) {
      if (taller.modo === 'astrolabio' && !p.central) {
        orientar(p.i);
        return;
      }
    }
    limpiarVuelo();
    estado.mano = estado.mano === p ? null : p;
    estado.cerca = false;
    estado.aro = -1;
    estado.sobre = null;
    toque('cuero');
    despertar();
  }
  function rehacer(h) {
    interrumpir();
    Object.assign(estado, h);
    estado.preparar = false;
    taller.llenar();
    mostrarLista();
    toque('cuero');
  }
  function deshacer() {
    if (sala) {
      if (sala.historial && !sala.ocupado) {
        interrumpir();
        sala.enviar({ accion: 'deshacer' });
        toque('cuero');
      }
      return;
    }
    if (hist.length) rehacer(hist.pop());
  }
  function reiniciar() {
    if (sala) {
      if (!sala.ocupado) sala.otra();
      return;
    }
    hist.length = 0;
    prueba.instrumentos.clear();
    prueba.visto = prueba.interior = false;
    estado.girada = false;
    estado.plegada = !comparar && recogidaInicial;
    estado.probado = -1;
    $('#buscar').value = '';
    buscar();
    rehacer({
      cinto: equipoInicial(),
      reserva: Array(cupo).fill(null),
      paginaCofre: 0,
      aro: -1,
      suelo: [null, null, null],
      abierto: false,
      ver: false,
      alza: false,
    });
    $('#vista-mesa').setAttribute('aria-pressed', 'false');
  }
  function proyectar(p) {
    return {
      pos: p.objeto.getWorldPosition(new T.Vector3()),
      s: p.objeto.getWorldScale(new T.Vector3()).x,
      ang: p.ang,
      inclina: p.bolsillo != null ? p.padre.parent.rotation.x : 0,
    };
  }
  function separa(p) {
    if (flotante) return;
    const cuerpo = cat.pieza(p.o);
    const apoyo = sombra(1, 1);
    const { pos, s, ang } = proyectar(p);
    cuerpo.position.copy(pos);
    cuerpo.scale.setScalar(s);
    cuerpo.rotation.z = ang;
    if (p.bolsillo != null) cuerpo.rotation.x = p.padre.parent.rotation.x;
    mesa.sala.add(cuerpo, apoyo);
    estado.oculta = p;
    flotante = { cuerpo, apoyo, p };
  }
  function aMano(p, x, y) {
    const { cuerpo } = flotante;
    const s = taller.escala * T.MathUtils.clamp(p.largo, 0.195, 0.267);
    const z = taller.lado * (0.38 + 0.29 * estado.inspeccion);
    const puesto = mesa.punto(x, y, z + s * alto(p.o) * 0.45);
    puesto.z = z;
    const cambia = puesto.x - cuerpo.position.x;
    cuerpo.position.copy(puesto);
    cuerpo.scale.setScalar(s);
    cuerpo.rotation.set(0.16, T.MathUtils.clamp(cambia / 420, -0.25, 0.25), p.ang + 0.08);
    lib.vaiven.value = T.MathUtils.clamp(0.027 * cambia, -0.42, 0.42);
  }
  function terminar(p, objetivo, oculta, esEntrada = false, sonido = 'cuero') {
    separa(p);
    const { cuerpo } = flotante;
    vuelo = {
      desde: cuerpo.position.clone(),
      desdeS: cuerpo.scale.x,
      desdeAng: cuerpo.rotation.z,
      desdeX: cuerpo.rotation.x,
      desdeY: cuerpo.rotation.y,
      destino: objetivo,
      ms: 0,
      duracion: esEntrada ? Math.max(317, (1 - estado.despliegue) * 356) : 350,
      sonido,
    };
    estado.origen = p;
    estado.oculta = oculta;
    soltar();
  }
  // La segunda pieza hace un recorrido más bajo y hacia delante. Se
  // mueve su propio modelo en el espacio del asiento que la recibe.
  function cruzar(pieza, desde) {
    if (!pieza || !desde || breve.matches) return;
    vuelo.relevo = { pieza, desde: pieza.padre.worldToLocal(desde.pos) };
  }
  function animarVuelo(dt) {
    if (!flotante) return false;
    const { apoyo, cuerpo } = flotante;
    if (vuelo) {
      const f = vuelo;
      f.ms += dt;
      const t = breve.matches ? 1 : Math.min(1, f.ms / f.duracion);
      const phase = t * t * (3 - 2 * t);
      const balanceo = Math.sin(Math.PI * t);
      // Sigue el asiento mientras se abre y al cambiar la cámara, sin un último salto.
      const fin = estado.oculta ? proyectar(estado.oculta) : f.destino;
      cuerpo.position.lerpVectors(f.desde, fin.pos, phase);
      cuerpo.position.z += taller.lado * 0.176 * balanceo;
      cuerpo.scale.setScalar(recta(f.desdeS, fin.s, phase));
      cuerpo.rotation.set(
        recta(f.desdeX, fin.inclina || 0, phase) + 0.21 * balanceo,
        recta(f.desdeY, 0, phase) - 0.24 * balanceo,
        f.desdeAng + delta(fin.ang - f.desdeAng) * phase
      );
      if (f.relevo) {
        const { pieza, desde } = f.relevo;
        const altura = pieza.largo * balanceo;
        pieza.objeto.position.copy(desde).multiplyScalar(1 - phase);
        pieza.objeto.position.y -= 0.62 * altura;
        pieza.objeto.position.z += 0.51 * altura;
        pieza.objeto.rotation.z = pieza.ang - 0.24 * balanceo;
        pieza.contacto.visible = t > 0.82;
      }
      lib.vaiven.value = 0.34 * Math.sin(3 * t * Math.PI) * (1 - phase);
      if (t === 1) {
        toque(f.sonido);
        if (estado.oculta) {
          estado.oculta.objeto.visible = estado.oculta.contacto.visible = true;
        }
        limpiarVuelo();
        return true;
      }
    } else {
      lib.vaiven.value *= Math.exp(-dt / 108);
      cuerpo.rotation.y *= Math.exp(-dt / 110);
    }
    apoyo.position.copy(cuerpo.position);
    apoyo.position.x += cuerpo.position.z * 0.26;
    apoyo.position.y -= cuerpo.position.z * 0.22;
    apoyo.position.z = 0.3;
    apoyo.scale.setScalar(cuerpo.scale.x * 1.72);
    return !!vuelo || Math.abs(lib.vaiven.value) > 0.002 || Math.abs(cuerpo.rotation.y) > 0.002;
  }
  function cambiarTanda() {
    if (cupo <= 3 || estado.bran || estado.preparar || gesto) return;
    interrumpir();
    estado.ver = true;
    estado.paginaCofre = 1 - estado.paginaCofre;
    taller.llenar();
    toque('giro');
    decir('Aros ' + (local(0) + 1) + ' a ' + (local(2) + 1) + ' del cofre.', 970);
  }
  function depositar(p, indice = -1) {
    if (!p || p.bolsillo != null) return;
    if (sala && p.casilla != null && !estado.abierto) {
      terminar(p, proyectar(p), p);
      decir('Abre la tapa para devolver la pieza.');
      return;
    }
    if (indice >= 0 && estado.reserva[local(indice)]) {
      terminar(p, proyectar(p), p);
      decir('Ese aro ya tiene una pieza. Elige otro.');
      return;
    }
    const enVista = indice >= 0 ? indice : visibles().indexOf(null);
    const libre = enVista >= 0 ? local(enVista) : estado.reserva.indexOf(null);
    if (libre < 0) {
      terminar(p, proyectar(p), p);
      decir('El cofre está lleno. Devuelve una pieza a la Forja.');
      return;
    }
    recordar();
    separa(p);
    estado.paginaCofre = Math.floor(libre / 3);
    if (deForja(p)) prueba.instrumentos.add(taller.modo);
    estado.reserva[libre] = p.o;
    if (p.casilla != null) estado.suelo[p.casilla] = null;
    if (!estado.ver) toque('cuero');
    estado.ver = true;
    taller.llenar();
    const h = taller.forro[libre % 3];
    terminar(
      p,
      proyectar(h.p),
      h.p,
      true,
      /pocion|antidoto|presteza/.test(p.o.talla) ? 'vidrio' : 'cuero'
    );
    sala?.enviar({
      accion: 'mover',
      de: p.casilla == null ? null : p.casilla + 3,
      a: libre,
      pieza: p.o.key,
    });
    decir(p.o.name + ' queda en la reserva del máster.', guia && !comparar ? 780 : 1650);
  }
  // El cierre es privado y la tapa pública. Mover una pieza entre dos
  // aros, aunque se haga a dos toques, nunca gira la tapa.
  function reordenar(p, a) {
    const i = p.bolsillo;
    if (i === a) {
      if (flotante) terminar(p, proyectar(p), p);
      else interrumpir();
      return;
    }
    recordar();
    separa(p);
    const otra = taller.forro[a].p;
    const vuelve = otra && proyectar(otra);
    [estado.reserva[local(i)], estado.reserva[local(a)]] = [
      estado.reserva[local(a)],
      estado.reserva[local(i)],
    ];
    taller.llenar();
    const meta = taller.forro[a].p;
    terminar(p, proyectar(meta), meta);
    cruzar(taller.forro[i].p, vuelve);
    sala?.enviar({ accion: 'mover', de: i, a });
    decir(p.o.name + ' en el aro ' + (local(a) + 1) + '.', 1350);
  }
  function devolver(p) {
    const n = p.casilla ?? p.bolsillo;
    if (n == null) return;
    recordar();
    separa(p);
    if (p.casilla != null) estado.suelo[n] = null;
    else estado.reserva[local(n)] = null;
    const alSitio = !estado.plegada && taller.piezas.find((d) => d.o === p.o);
    const sitio = alSitio
      ? proyectar(alSitio)
      : {
          pos: (estado.plegada ? mesa.entorno.rueda : mesa.forja).localToWorld(
            new T.Vector3(0, 0, 0.14)
          ),
          s: 0.002,
          ang: 0,
        };
    taller.llenar();
    terminar(p, sitio, alSitio);
    sala?.enviar({ accion: 'mover', de: p.casilla == null ? n : n + 3, a: null });
    decir(p.o.name + ' vuelve a la Forja.', 1450);
  }

  function alSuelo(p, indice) {
    if (p.casilla == null && p.bolsillo == null) return;
    if (p.bolsillo != null && !estado.abierto) {
      terminar(p, proyectar(p), p);
      decir('Abre la tapa para sacar el botín.');
      return;
    }
    const existente = estado.suelo[indice];
    if (p.bolsillo != null && existente) {
      terminar(p, proyectar(p), p);
      decir('Esa loseta ya tiene una pieza.');
      return;
    }
    const vuelve = existente && p.casilla !== indice && proyectar(taller.frente[indice].p);
    if (p.casilla !== indice) recordar();
    separa(p);
    if (p.casilla != null) estado.suelo[p.casilla] = existente;
    else estado.reserva[local(p.bolsillo)] = null;
    estado.suelo[indice] = p.o;
    taller.llenar();
    const meta = taller.frente[indice].p;
    const final = proyectar(meta);
    final.pos.z = mesa.tarima.localToWorld(new T.Vector3(0, 0, 0.0935)).z;
    terminar(p, final, meta, false, p.o.talla === 'pocion' ? 'vidrio' : 'tapa');
    if (vuelve) cruzar(taller.frente[p.casilla].p, vuelve);
    if (p.casilla !== indice)
      sala?.enviar({
        accion: 'mover',
        de: p.casilla == null ? p.bolsillo : p.casilla + 3,
        a: indice + 3,
      });
    decir(p.o.name + ' en ' + 'EFG'[indice] + '3.', 1190);
  }
  function zona(e) {
    const x = e.clientX,
      y = e.clientY;
    const cerca = (b, w = 1, h = 1) => {
      const r = b._rect;
      return r && Math.abs(x - r[0]) < (r[2] * w) / 2 && Math.abs(y - r[1]) < (r[3] * h) / 2;
    };
    if (estado.preparar) {
      const cinta = taller.cintas.findIndex((h) => cerca(h.boton, 1.06, 1.27));
      return {
        cinta,
        cofre: false,
        f: -1,
        suelo: -1,
        dispositivo: false,
        giro: taller.giro(x, y, estado.angulo),
      };
    }
    const porta = estado.mano != null && estado.mano.bolsillo == null;
    const [cx, cy] = $('#cofre')._rect;
    // Un área de aproximación pequeña y un corredor de salida más ancho.
    // Una vez vistos, los aros permanecen entre la tapa y el destino del gesto.
    const dx = Math.abs(x - cx) / taller.lado,
      dy = (y - cy) / taller.lado;
    const altoAro = taller.forro[1].meta.y;
    const margen = (estado.cerca ? 0.47 : 0.38) * mesa.aumento();
    const cercaCofre =
      porta &&
      dx < margen &&
      dy < (estado.cerca ? 0.322 : 0.26) + estado.apertura * 0.036 &&
      y > altoAro - (estado.cerca ? 0.212 : 0.123) * taller.lado;
    let f = -1;
    if (estado.ver || cercaCofre || estado.abierto) {
      let menor = Infinity;
      for (const h of taller.forro) {
        if (h.boton.hidden && !cercaCofre) continue;
        // Durante el ascenso desde el interior ya se apunta al aro final.
        const [hx, hy, d] = porta && cercaCofre ? h.objetivo : h.boton._rect;
        const distancia = Math.hypot(x - hx, y - hy);
        if (distancia < Math.min(menor, d * 0.584)) {
          menor = distancia;
          f = h.i;
        }
      }
    }
    const c = cerca($('#cofre'), 1.09, 1.08) || cerca($('#cierre'));
    const suelo = c || f >= 0 ? -1 : taller.frente.findIndex((h) => cerca(h.boton, 1.04, 1.09));
    const giro = taller.giro(x, y, estado.angulo);
    const b = mesa.pantalla(mesa.forja, 0, 0, 0.1);
    const dispositivo =
      taller.modo === 'astrolabio'
        ? giro.r < 0.533
        : Math.abs(x - b.x) < taller.escala * 0.52 &&
          Math.abs(y - b.y) < taller.escala * 0.58 * Math.cos(estado.angulo);
    return {
      f,
      suelo,
      cofre: c || f >= 0,
      cercaCofre,
      dispositivo: estado.plegada ? cerca($('#sello'), 1.21, 1.21) : dispositivo,
      giro,
    };
  }
  function empezar(e) {
    if (
      !estado.ready ||
      sala?.mostrando ||
      sala?.ocupado ||
      estado.bran ||
      gesto ||
      e.button !== 0 ||
      !e.isPrimary ||
      e.target.closest('header,#buscador,.inscripcion,#otra-fila,#sello,#peana-bran')
    )
      return;
    clearTimeout(esperaCierre);
    if (vuelo) limpiarVuelo();
    caduca = 0;
    const p = elemento(e),
      area = zona(e);
    const broche = e.target === $('#broche');
    const tirador = e.target === $('#tirador') && !estado.mano;
    const disco =
      !estado.plegada && taller.modo === 'astrolabio' && area.giro.r > 0.19 && area.giro.r < 0.51;
    if (!p && !area.cofre && !disco && !broche && !tirador && !estado.mano && !(area.cinta >= 0))
      return;
    const id = e.pointerId;
    e.target.setPointerCapture(id);
    if (tirador) document.body.classList.add('arrastra');
    gesto = {
      id,
      p,
      x: e.clientX,
      y: e.clientY,
      ang: area.giro.theta,
      disco,
      broche,
      tirador,
      tapa: e.target === $('#cofre') || (area.cofre && area.f < 0 && e.target !== $('#cierre')),
      cierre: e.target === $('#cierre'),
      bolsillo: area.f,
      cofre: area.cofre,
      dispositivo: area.dispositivo,
    };
    if (e.pointerType === 'touch' && (gesto.tapa || gesto.cierre) && !p && !estado.mano) {
      esperaCierre = setTimeout(() => {
        if (gesto?.id === id && !gesto.arrastre) cierre();
      }, 425);
    }
    estado.sobre = p;
    despertar();
  }
  function mover(e) {
    if (estado.bran || sala?.mostrando) return;
    if (!gesto) {
      if (e.pointerType === 'touch' || vuelo) return;
      clearTimeout(esperaCierre);
      if (estado.mano && !estado.preparar) {
        const a = zona(e);
        if (estado.cerca !== a.cercaCofre || estado.aro !== a.f) {
          estado.cerca = a.cercaCofre;
          estado.aro = a.f;
          despertar();
        }
      }
      const p = elemento(e);
      if (estado.sobre !== p) {
        estado.sobre = p;
        despertar();
      }
      return;
    }
    const g = gesto;
    if (e.pointerId !== g.id) return;
    const distancia = Math.hypot(e.clientX - g.x, e.clientY - g.y);
    if (distancia > 8) clearTimeout(esperaCierre);
    if (g.tirador) {
      const dy = e.clientY - g.y;
      const umbral = Math.max(14, taller.escala * 0.057);
      const paso = Math.abs(dy) >= umbral ? Math.sign(dy) : 0;
      if (paso && paso !== g.avance) toque('giro');
      g.avance = paso;
      if (!breve.matches) estado.tiron = Math.tanh((1.17 * dy) / umbral);
      despertar();
      return;
    }
    let a = zona(e);
    if (!g.arrastre && !g.giro && distancia > (e.pointerType === 'mouse' ? 5 : 9)) {
      if (
        g.disco &&
        (!g.p || Math.abs(delta(a.giro.theta - g.ang)) * taller.escala * 0.32 > distancia * 0.75)
      ) {
        g.giro = true;
        estado.mano = estado.sobre = null;
        document.body.classList.add('gira');
      } else if (g.p) levantar();
    }
    function levantar() {
      g.giro = false;
      g.arrastre = true;
      if (flotante && flotante.p !== g.p) limpiarVuelo();
      estado.mano = g.p;
      a = zona(e);
      estado.sobre = null;
      document.body.classList.remove('gira');
      document.body.classList.add('arrastra');
      separa(g.p);
      toque('cuero');
    }
    // Desde los polos del disco, la línea hacia el cofre empieza casi
    // tangente. Al salir de la corona en esa dirección se lleva la pieza
    // original y el disco vuelve a su diente, incluso con un trazo rápido.
    if (g.giro && g.p && a.giro.r > 0.532) {
      const [x, y] = $('#cofre')._rect;
      if (Math.hypot(x - e.clientX, y - e.clientY) < Math.hypot(x - g.x, y - g.y)) levantar();
    }
    if (g.giro) {
      if (a.giro.r > 0.12) estado.rueda += delta(a.giro.theta - g.ang);
      g.ang = a.giro.theta;
    }
    if (g.arrastre) {
      const tactil = e.pointerType === 'touch';
      aMano(g.p, e.clientX, e.clientY - (tactil ? Math.min(37, taller.lado * 0.105) : 0));
      estado.cerca = !!a.cercaCofre;
      estado.aro = a.f;
      estado.cinta = a.cinta ?? -1;
      estado.destino = !deForja(g.p) && (estado.abierto || g.p.casilla != null) ? a.suelo : -1;
    }
    despertar();
  }
  function acabar(e, cancelado = false) {
    if (!gesto || e.pointerId !== gesto.id) return;
    clearTimeout(esperaCierre);
    const g = gesto,
      p = g.p,
      a = zona(e);
    gesto = null;
    document.body.classList.remove('arrastra', 'gira');
    estado.sobre = null;
    if (g.tirador) {
      if (!cancelado && (g.avance || Math.hypot(e.clientX - g.x, e.clientY - g.y) < 9))
        pasar(g.avance || 1);
    } else if (g.giro) {
      const ids = taller.muestra().map((_, i) => i);
      const dif = (i) => Math.abs(delta(estado.rueda - taller.paso(i)));
      orientar(cancelado ? estado.diente : (ids.sort((a, b) => dif(a) - dif(b))[0] ?? 0));
    } else if (g.arrastre) {
      if (!cancelado && estado.preparar && a.cinta >= 0) guardarCinto(p, a.cinta);
      else if (!cancelado && p.bolsillo == null && a.cofre) depositar(p, a.f);
      else if (!cancelado && !deForja(p) && a.dispositivo) devolver(p);
      else if (!cancelado && !deForja(p) && a.suelo >= 0) alSuelo(p, a.suelo);
      else if (!cancelado && p.bolsillo != null && a.f >= 0) reordenar(p, a.f);
      else {
        terminar(p, proyectar(p), p);
        if (!cancelado)
          decir(
            estado.preparar
              ? 'Deja la pieza bajo una correa.'
              : deForja(p)
                ? 'Llévala hasta el cofre.'
                : estado.abierto
                  ? 'Elige una loseta de delante.'
                  : 'Llévala hasta la Forja.'
          );
      }
    } else if (cancelado) soltar();
    else if (g.broche) preparar();
    else if (estado.preparar && a.cinta >= 0) guardarCinto(estado.mano, a.cinta);
    else if (a.suelo >= 0 && estado.mano && !deForja(estado.mano)) alSuelo(estado.mano, a.suelo);
    else if (g.bolsillo >= 0 && a.f === g.bolsillo && estado.mano?.bolsillo != null)
      reordenar(estado.mano, a.f);
    else if (g.cofre && a.cofre && estado.mano && estado.mano.bolsillo == null)
      depositar(estado.mano, a.f);
    else if (g.cierre) cierre();
    else if (g.dispositivo && estado.mano && !deForja(estado.mano)) devolver(estado.mano);
    else if (p) esPieza(p);
    else if (g.cofre && a.cofre) {
      if (deForja(estado.mano)) depositar(estado.mano, a.f);
      else if (g.tapa) cofre();
      else if (a.f >= 0) decir('Lleva una pieza de la Forja hasta aquí.');
    } else if (g.disco) {
      const index = Math.round((Math.PI / 2 - g.ang + estado.rueda) / (Math.PI / 3));
      orientar(((index % 6) + 6) % 6);
    } else {
      interrumpir();
    }
    despertar();
  }
  // Chromium puede omitir el click sintético que sigue a un arrastre táctil.
  // Los mandos reciben un solo gesto, incluso al encadenar soltar y deshacer.
  let control = null,
    ultimoToque = null;
  const mando =
    'header button,header a,#rotulo button,#buscador button,#otra-fila,#sello,#peana-bran';
  window.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    const boton = e.target.closest(mando);
    control = e.pointerType === 'touch' && boton ? { id: e.pointerId, boton } : null;
    ultimoToque = null;
  });
  window.addEventListener('pointerup', (e) => {
    if (!control || e.pointerId !== control.id) return;
    const { boton } = control;
    control = null;
    const r = boton.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      return;
    // Volver desde Bran desplaza todos los mandos. El click de compatibilidad
    // se dirige a veces al mando que ahora ocupa el lugar del ojo.
    ultimoToque = { x: e.clientX, y: e.clientY, instante: e.timeStamp };
    boton.click();
  });
  window.addEventListener(
    'click',
    (e) => {
      if (
        ultimoToque &&
        e.detail > 0 &&
        e.timeStamp - ultimoToque.instante < 780 &&
        Math.hypot(e.clientX - ultimoToque.x, e.clientY - ultimoToque.y) < 15
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        ultimoToque = null;
      }
    },
    true
  );
  window.addEventListener('pointercancel', () => {
    control = ultimoToque = null;
  });
  window.addEventListener('pointerdown', empezar);
  window.addEventListener('pointermove', mover);
  window.addEventListener('pointerup', (e) => acabar(e));
  window.addEventListener('pointercancel', (e) => acabar(e, true));
  window.addEventListener('lostpointercapture', (e) => {
    if (gesto?.id === e.pointerId) acabar(e, true);
  });
  window.addEventListener('blur', () => {
    if (gesto) interrumpir();
  });
  $('#zonas').addEventListener('click', (e) => {
    if (e.detail !== 0 || sala?.ocupado) return;
    const p = elemento(e);
    if (e.target.dataset.bolsillo != null && estado.mano?.bolsillo != null)
      reordenar(estado.mano, +e.target.dataset.bolsillo);
    else if (e.target.dataset.bolsillo != null && estado.mano)
      depositar(estado.mano, +e.target.dataset.bolsillo);
    else if (e.target.dataset.cinta != null) guardarCinto(estado.mano, +e.target.dataset.cinta);
    else if (e.target.dataset.casilla != null && estado.mano && !deForja(estado.mano))
      alSuelo(estado.mano, +e.target.dataset.casilla);
    else if (p) esPieza(p);
    else if (e.target === $('#cierre')) cierre();
    else if (e.target === $('#tirador')) pasar(1);
    else if (e.target === $('#broche')) preparar();
    else if (e.target === $('#cofre')) cofre();
    else if (e.target.dataset.bolsillo != null) decir('Lleva una pieza de la Forja hasta aquí.');
  });
  $('#tirador').onpointerenter = (e) => {
    if (!gesto && !estado.mano && e.pointerType === 'mouse') {
      enAsa = true;
      despertar();
    }
  };
  $('#tirador').onpointerleave = () => {
    enAsa = false;
    despertar();
  };
  $('#zonas').addEventListener('focusin', (e) => {
    estado.sobre = elemento(e);
    despertar();
  });
  $('#zonas').addEventListener('focusout', () => {
    estado.sobre = null;
    despertar();
  });
  // El ojo sólo simula la vista en la maqueta. En /reparto abre otro cliente de Velada.
  function mirada() {
    interrumpir();
    if (sala) {
      if (estado.suelo.some(Boolean) || prueba.recibido) prueba.visto = true;
      sala.verBran();
      return;
    }
    estado.bran = !estado.bran;
    const activo = estado.bran;
    if (activo && estado.suelo.some(Boolean)) prueba.visto = true;
    const etiqueta = activo ? 'Volver a la Forja' : 'Ver como Bran';
    $('#mirada').title = etiqueta + ' (B)';
    $('#mirada').setAttribute('aria-label', etiqueta);
    $('#mirada').setAttribute('aria-pressed', String(activo));
    texto($('#nombre'), activo ? 'Bran' : 'La Forja');
    document.body.classList.toggle('bran', activo);
    ajustar();
    toque('giro');
  }
  function vista() {
    estado.alza = !estado.alza;
    $('#vista-mesa').setAttribute('aria-pressed', String(estado.alza));
    despertar();
  }
  function sonido() {
    estado.sonido = !estado.sonido;
    $('#sonido').setAttribute('aria-pressed', String(estado.sonido));
    $('#sonido use').setAttribute('href', estado.sonido ? '#oir' : '#silencio');
    toque('giro');
  }
  function plegar() {
    if (!mesa.entorno || estado.bran || gesto || estado.preparar) return;
    // El atajo M sólo aparta la herramienta. Una pieza seleccionada sigue en
    // su sitio. Devolver botín exige soltarlo físicamente sobre la Forja.
    interrumpir();
    estado.plegada = !estado.plegada;
    toque(estado.plegada ? 'cierre' : 'tapa');
    despertar();
  }
  function lente() {
    if (enCinto()) preparar();
    if (estado.plegada) {
      plegar();
      // Habilitar el pergamino en el mismo evento que el atajo de búsqueda.
      taller.distribuir(estado.angulo);
    }
    $('#buscar').focus({ preventScroll: true });
    $('#buscar').select();
    despertar();
  }
  $('#buscar').addEventListener('input', buscar);
  $('#buscar').addEventListener('focus', despertar);
  $('#buscar').addEventListener('blur', despertar);
  $('#antes').onclick = () => pasar(-1);
  $('#despues').onclick = () => pasar(1);
  $('#lente').onclick = lente;
  $('#borrar').onclick = () => {
    $('#buscar').value = '';
    buscar();
    lente();
  };
  $('#sello').onclick = plegar;
  for (const accion of ['pointerdown', 'pointerup', 'pointercancel', 'pointerleave']) {
    $('#sello').addEventListener(accion, () => {
      estado.pulsando = accion === 'pointerdown';
      despertar();
    });
  }
  $('#otra-fila').onclick = cambiarTanda;
  $('#vista-mesa').onclick = vista;
  $('#mirada').onclick = mirada;
  $('#sonido').onclick = sonido;
  botonGuia.onclick = mostrarGuia;
  $('#deshacer').onclick = deshacer;
  $('#reiniciar-mesa').onclick = reiniciar;
  if (comparar) {
    window.addEventListener('hashchange', cambiar);
    $('nav').addEventListener('click', (e) => {
      if (e.target.closest('a')?.hash === '#' + estado.variante) cambiar();
    });
  }
  window.addEventListener('keydown', (e) => {
    if (sala?.mostrando) return;
    if (e.target.matches('input')) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.target.value = '';
        buscar();
        e.target.blur();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.target.blur();
        taller.piezas
          .at(taller.modo === 'astrolabio' ? -1 : 0)
          ?.boton.focus({ preventScroll: true });
      }
      return;
    }
    if (!e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'b') {
      if (!e.repeat && !gesto) mirada();
      return;
    }
    if (estado.bran) {
      if (e.key === 'Escape') mirada();
      if (e.key.toLowerCase() === 'v') vista();
      return;
    }
    if (e.key === 'Escape') {
      interrumpir();
      if (estado.preparar) preparar();
      else if ($('#buscar').value) {
        $('#buscar').value = '';
        buscar();
      }
      return;
    }
    if (gesto || sala?.ocupado) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      deshacer();
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === '/') {
      e.preventDefault();
      lente();
    }
    if (e.key.toLowerCase() === 'v') vista();
    if (e.key.toLowerCase() === 'g') mostrarGuia();
    if (e.key.toLowerCase() === 'm' && !e.repeat) plegar();
    if (e.key.toLowerCase() === 'r') cierre();
    if (e.key === 'PageDown' || e.key === 'PageUp') cambiarTanda();
    if (comparar && /^[12]$/.test(e.key)) {
      const instrumento = nombres[Number(e.key) - 1];
      if (estado.plegada && estado.variante === instrumento) plegar();
      else location.hash = instrumento;
    }
    if (!estado.plegada && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const d = e.key === 'ArrowRight' ? 1 : -1;
      if (taller.modo === 'astrolabio') vuelta(d);
      else if (!enCinto()) pasar(d);
    }
    if ((e.key === 'Backspace' || e.key === 'Delete') && estado.mano && !deForja(estado.mano)) {
      e.preventDefault();
      devolver(estado.mano);
    }
  });
  let anterior = 0;
  window.addEventListener(
    'wheel',
    (e) => {
      if (
        estado.bran ||
        sala?.mostrando ||
        gesto ||
        e.ctrlKey ||
        performance.now() - anterior < 140 ||
        !zona(e).dispositivo
      )
        return;
      anterior = performance.now();
      const d = e.deltaY > 0 ? 1 : -1;
      if (taller.modo === 'astrolabio') vuelta(d);
      else if (!enCinto()) pasar(d);
    },
    { passive: true }
  );
}
