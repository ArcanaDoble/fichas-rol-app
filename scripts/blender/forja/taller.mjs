// Herramientas intercambiables en la misma luz y a la misma distancia del cofre.
import * as T from '/motor/three.module.min.js';
import { grupo, sombra } from './materiales.mjs';

export const $ = (s) => document.querySelector(s);
const alturas = {
  llave: 0.064,
  monedas: 0.29,
  antidoto: 0.42,
  presteza: 0.46,
  pocion: 0.7,
  vendaje: 0.63,
  pergamino: 0.45,
};
const giros = {
  pergamino: -0.28,
  antidoto: 0.19,
  presteza: -0.24,
  llave: -0.66,
  monedas: -0.44,
  vendaje: 0.18,
  pocion: 0,
};
const tallas = { llave: 1.02, pocion: 0.86, vendaje: 0.86, pergamino: 0.86 };
export const alto = (o) => alturas[o.talla] || 0.108;
function situar(dom, { x, y }, w, h) {
  const pos = (h === undefined ? [x, y, w] : [x, y, w, h]).map((v) => Math.round(v * 10) / 10);
  if (dom._rect?.every((v, i) => v === pos[i])) return;
  dom._rect = pos;
  const [left, top, width, height] = pos.map((n) => n + 'px');
  Object.assign(dom.style, { left, top, width, ...(height ? { height } : {}) });
}
function toque(data) {
  const e = document.createElement('button');
  e.className = 'toque';
  Object.assign(e.dataset, data);
  return e;
}

export function montar(lib, mesa, cat, estado) {
  const { forja, tarima, pantalla } = mesa;
  const { info, copia } = lib;
  const instrumentos = {};
  for (const id of lib.comparar ? ['gaveta', 'astrolabio', 'bandolera'] : ['gaveta']) {
    const base = copia(id);
    const g = grupo(sombra(1.38, 1.3, 0.001, 0.04, -0.04), base);
    g.name = id;
    forja.add(g);
    instrumentos[id] = { g, base };
  }
  const asa = copia('tirador');
  asa.position.fromArray(info.tirador.eje);
  instrumentos.gaveta.g.add(asa);
  const lupa = copia('lupa');
  lupa.position.set(0.307, 0.389, 0.136);
  instrumentos.gaveta.g.add(lupa);
  // El pergamino comparte el soporte del índice. Sólo gira el disco inferior.
  const placa = lib.comparar ? copia('cartela') : null;
  const cristal = lib.comparar ? copia('lupa') : null;
  const largoOriginal = placa?.geometry.attributes.position;
  if (placa) {
    placa.position.set(0, 0.66, 0.035);
    cristal.scale.setScalar(0.79);
    cristal.position.set(0.292, 0.66, 0.119);
    instrumentos.astrolabio.g.add(copia('indice'), placa, cristal);
    // Deslizar los extremos de la cartela mantiene intactos el herraje
    // central, los remates, los remaches y la lupa en pantallas estrechas.
    placa.geometry = placa.geometry.clone();
  }
  let prolongacion = 0;
  function extender(mm) {
    const d = Math.round(mm * 1000) / 1000;
    if (d === prolongacion) return;
    prolongacion = d;
    const pos = placa.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = largoOriginal.getX(i);
      if (Math.abs(x) > 0.26) pos.setX(i, x + Math.sign(x) * d);
    }
    pos.needsUpdate = true;
    placa.geometry.computeBoundingSphere();
    cristal.position.x = 0.292 + d;
  }
  const bandolera = instrumentos.bandolera?.g;
  if (bandolera) bandolera.add(copia('solapa'));
  const sitiosCinto = bandolera ? info.bandolera.sites : [];
  const correas = sitiosCinto.map((p) => {
    const f = copia('pasador');
    f.position.set(p[0], -0.19, 0.061);
    bandolera.add(f);
    return f;
  });
  const cintas = sitiosCinto.map((p, i) => {
    const boton = toque({ cinta: i });
    const h = grupo();
    h.position.fromArray(p);
    h.position.y -= 0.015;
    bandolera.add(h);
    $('#bolsa').append(boton);
    return { i, boton, h };
  });
  const forro = mesa.huecos.map((h, i) => {
    const boton = toque({ bolsillo: i });
    $('#huecos').append(boton);
    return { i, boton, h };
  });
  const frente = mesa.franja.map((losa, i) => {
    const boton = toque({ casilla: i });
    const h = grupo();
    h.position.z = 0.0225;
    losa.add(h);
    $('#suelo').append(boton);
    return { i, h, boton };
  });
  let modo = 'gaveta',
    escala = 1,
    lado = 1,
    W = 0,
    H = 0,
    C = 0,
    P = 0;
  let estrecho = false,
    mesaY = 0,
    piezas = [];
  const tipo = () => (estado.preparar ? 'gaveta' : estado.variante);
  const que = (list, n) => list.slice(n * 6, (n + 1) * 6);
  const muestra = () =>
    modo === 'bandolera' ? estado.cinto : que(estado.filtradas, estado.pagina);
  function plantar(o, padre, tam, ang, boton) {
    const objeto = cat.pieza(o);
    const largo = tam * (tallas[o.talla] || 0.88);
    const contacto = sombra(largo * 1.22, largo * 1.1, 0.00085, 0.015, -0.012);
    objeto.rotation.z = ang;
    objeto.scale.setScalar(largo);
    padre.add(contacto, objeto);
    boton.setAttribute('aria-label', o.name + ' · ' + o.tipo);
    return { o, objeto, contacto, padre, largo, ang, boton, sube: 0 };
  }
  function ajustarPieza(o, seleccion) {
    const ang = o.talla === 'pocion' ? 0.5 : o.talla === 'pergamino' ? 0.16 : 0.04;
    const tam =
      {
        llave: 0.397,
        presteza: 0.406,
        antidoto: 0.4,
        pocion: 0.307,
        pergamino: 0.278,
        vendaje: 0.252,
      }[o.talla] || 0.249;
    correas[seleccion].scale.z = o.talla === 'pocion' ? 1.21 : o.talla === 'pergamino' ? 1 : 0.86;
    return { ang, tam };
  }
  function armarBolsa() {
    for (const a of cintas) {
      a.h.clear();
      a.p = null;
      if (!estado.preparar) continue;
      const o = estado.cinto[a.i];
      const { tam, ang } = ajustarPieza(o, a.i);
      a.p = plantar(o, a.h, tam, ang, a.boton);
      a.p.cinta = a.i;
      a.boton.setAttribute('aria-label', 'Bolsillo ' + (a.i + 1) + ' · ' + o.name);
    }
  }
  function armar() {
    modo = tipo();
    for (const [id, q] of Object.entries(instrumentos)) q.g.visible = modo === id;
    for (const p of piezas) p.padre.removeFromParent();
    piezas = [];
    $('#muestras').replaceChildren();
    const elementos = muestra().slice();
    const astro = modo === 'astrolabio',
      bolsa = modo === 'bandolera';
    const sitios = info[modo].sites;
    // El mismo cuerpo pasa al puesto de preparación y conserva los pasadores.
    const destino = estado.preparar ? mesa.sala : forja;
    if (bandolera && bandolera.parent !== destino) {
      destino.add(bandolera);
      bandolera.scale.setScalar(1);
      bandolera.position.set(0, 0, 0);
    }
    if (bandolera) bandolera.visible = bolsa || estado.preparar;
    mesa.tarima.visible = !estado.preparar;
    $('#cofre').hidden = $('#cierre').hidden = estado.preparar;
    $('#bolsa').hidden = !estado.preparar;
    $('#broche').hidden = !bandolera?.visible;
    $('#broche').setAttribute(
      'aria-label',
      estado.preparar ? 'Terminar de preparar' : 'Preparar la bandolera'
    );
    $('#broche').setAttribute('aria-expanded', String(estado.preparar));
    armarBolsa();
    $('#tirador').hidden = modo !== 'gaveta' || estado.filtradas.length <= 6;
    $('#buscador').hidden = bolsa;
    $('#buscador').toggleAttribute('data-astro', astro);
    $('#antes').disabled = $('#despues').disabled = !bolsa && estado.filtradas.length <= 6;
    if (astro && elementos.length) elementos[6] = elementos[estado.diente] || elementos[0];
    elementos.forEach((o, i) => {
      const padre = grupo(),
        btn = toque({ pieza: i });
      padre.position.fromArray(sitios[i]);
      const central = astro && i === 6;
      if (!bolsa) padre.position.y -= alto(o) * (astro ? (central ? 0.32 : 0.139) : 0.241) * 0.119;
      else padre.position.y -= 0.015;
      (central ? instrumentos[modo].g : instrumentos[modo].base).add(padre);
      let tam = astro ? (central ? 0.326 : 0.149) : 0.239;
      let ang = giros[o.talla] || 0;
      if (bolsa) ({ ang, tam } = ajustarPieza(o, i));
      const pieza = plantar(o, padre, tam, ang, btn);
      piezas.push({ ...pieza, i, central });
      $('#muestras').append(btn);
    });
  }
  const reconocer = (o) => (o.homonimo ? o.name + ' · ' + o.tipo : o.name);
  function llenar() {
    for (const a of forro) {
      a.h.clear();
      a.p = null;
      const o = estado.reserva[estado.paginaCofre * 3 + a.i];
      if (o) {
        a.h.position.y = -0.018 * alto(o);
        a.p = plantar(o, a.h, o.talla === 'llave' ? 0.158 : 0.176, giros[o.talla] || 0, a.boton);
        a.boton.setAttribute(
          'aria-label',
          reconocer(o) + ' · aro ' + (estado.paginaCofre * 3 + a.i + 1)
        );
        a.p.bolsillo = a.i;
      } else {
        a.h.position.y = 0;
        a.boton.setAttribute('aria-label', 'Aro libre ' + (estado.paginaCofre * 3 + a.i + 1));
      }
      a.boton.toggleAttribute('data-ocupada', !!o);
    }
    for (const a of frente) {
      a.h.clear();
      const o = estado.suelo[a.i];
      a.p = null;
      a.h.position.y = o ? -0.022 * alto(o) : 0;
      if (o) {
        a.p = plantar(o, a.h, 0.199, giros[o.talla] || 0, a.boton);
        a.p.casilla = a.i;
      }
      a.boton.setAttribute(
        'aria-label',
        (o ? reconocer(o) + ' en ' : 'Dejar en ') + 'EFG'[a.i] + '3'
      );
      a.boton.toggleAttribute('data-ocupada', !!o);
    }
  }
  function redimensionar(w, h) {
    W = w;
    H = h;
    C = $('header').offsetHeight;
    P = $('#pista').offsetHeight;
    estrecho = W / H < 0.8 || (W <= 720 && H >= W);
    mesa.ajustar(W, H, Math.min(devicePixelRatio, estrecho ? 1.8 : 1.65));
  }
  function distribuir(angulo) {
    mesa.cam(angulo);
    mesa.inspeccionar(estado.inspeccion, angulo);
    const ss = Math.sin(angulo),
      cs = Math.cos(angulo);
    const ch = H - C - P;
    const mapa = mesa.entorno;
    mapa?.detalle(W < 910 || H < 590);
    const amplia = !!mapa && !estado.preparar;
    const plegada = estado.plegada && amplia;
    const pliegue = T.MathUtils.smoothstep(estado.pliegue, 0, 1);
    const sello = $('#sello');
    sello.hidden = estado.bran || !amplia;
    if (mapa) mapa.sello.visible = !sello.hidden;
    forja.visible = !estado.bran && pliegue < 0.999;
    document.body.classList.toggle('recogida', !!plegada);
    for (const id of ['#muestras', '#buscador', '#rotulo', '#tirador']) {
      const nodo = $(id);
      if (nodo.inert !== !!plegada) nodo.inert = !!plegada;
    }
    tarima.visible = estado.bran || !estado.preparar;
    if (bandolera) bandolera.visible = !estado.bran && (modo === 'bandolera' || estado.preparar);
    const otra = $('#otra-fila');
    otra.hidden =
      estado.bran || estado.preparar || estado.reserva.length <= 3 || estado.despliegue < 0.9;
    mesa.cambio.visible = !otra.hidden;
    if (estado.bran) {
      $('#destino').hidden = false;
      const label = $('#destino').offsetHeight;
      const alto = ch - label;
      lado = amplia
        ? Math.min((W * 0.91) / mapa.ancho, alto / (cs * mapa.alto + 0.37 * ss + 0.051))
        : Math.min(W * 0.88, alto / (cs + 0.4 * ss + 0.095));
      mesa.colocar(
        tarima,
        W / 2,
        C + alto * 0.5 + lado * (ss * 0.195 + (amplia ? mapa.pie * cs : 0)),
        lado
      );
      situar(
        $('#destino'),
        {
          x: W / 2,
          y:
            C +
            alto * 0.5 +
            lado * (cs * (amplia ? mapa.alto : 1) + 0.245 * ss) * 0.5 +
            label * 0.78,
        },
        W * 0.8
      );
      return;
    }
    const letras = $('#rotulo').offsetHeight;
    const astro = modo === 'astrolabio';
    const extra = astro ? 0.25 : modo === 'bandolera' ? 0.07 : 0.047;
    const pad = Math.min(32, (H < 480 ? 0.022 : 0.039) * ch);
    const disponible = estrecho ? (ch - letras - pad * 1.5) / 2 : ch - letras - 2 * pad;
    const maxW = Math.min(
      W * (estrecho ? 0.87 : 0.408),
      disponible / ((estrecho ? 0.886 : 0.93) + 0.18 * cs)
    );
    escala = Math.min(maxW, disponible / (cs * (1 + extra) + 0.12 * ss));
    lado = Math.min(maxW, disponible / (cs + 0.38 * ss + 0.022));
    let x = estrecho ? W / 2 : W * 0.268;
    let cx = estrecho ? W / 2 : W * 0.732;
    const altoAros = 0.384 * ss + 0.1545 * cs + 0.271;
    const bajoMapa =
      ((amplia ? mapa.alto * 0.5 - mapa.pie : 0.5) + (amplia && estrecho ? 0.067 : 0)) * cs;
    const margenTotal = altoAros + bajoMapa;
    if (amplia) {
      const ancho = W * (estrecho ? 0.948 : 0.926);
      const coef = estrecho ? 1 : W / H > 1.615 ? 1.15 : 1.08;
      lado = Math.min(
        ancho / (mapa.ancho + (estrecho ? 0 : 1.04 * coef + 0.11)),
        disponible / margenTotal
      );
      // Se reserva también el espacio de los aros ensanchados en móvil.
      if (lado < 183) lado = Math.min(lado, (disponible - 12) / margenTotal);
      if (!estrecho) {
        escala = Math.min(escala, lado * coef);
        const conjunto = mapa.ancho * lado + 1.04 * escala + 0.11 * lado;
        x = (W - conjunto) / 2 + 0.52 * escala;
        cx = (W + conjunto) / 2 - mapa.ancho * 0.5 * lado;
      }
    }
    const s = escala;
    const base = C + ch / 2 - letras / 2;
    let y = estrecho ? base + disponible * 0.51 + pad * 0.56 : base;
    mesaY = estrecho ? C + pad * 0.5 + disponible * 0.5 : base;
    if (!amplia && !estado.preparar) {
      lado = Math.min(lado, disponible / margenTotal);
      mesaY += lado * ((altoAros - bajoMapa) * 0.5 - 0.148 * ss);
    }
    if (amplia) {
      // El sello permanece en el mismo larguero y el mapa vuelve al centro cuando
      // el máster recoge la herramienta. Se conservan búsqueda, selección y reserva.
      const max = Math.min((W * 0.91) / mapa.ancho, (ch - letras - pad) / (margenTotal + 0.018));
      lado = T.MathUtils.lerp(lado, max, pliegue);
      cx = T.MathUtils.lerp(cx, W * 0.5, pliegue);
      mesaY =
        T.MathUtils.lerp(mesaY, base, pliegue) + lado * ((altoAros - bajoMapa) * 0.5 - 0.148 * ss);
      if (lado < 183) mesaY += 5;
      if (estrecho) y += pliegue * (H - y + s * 0.9);
      else x -= pliegue * (x + s * 0.63);
      const n = Math.min(0.195, Math.max(0.128, 41 / lado));
      const costado = -mapa.ancho * 0.5 + 0.026;
      mapa.sello.scale.setScalar(n);
      mapa.sello.position.set(
        estrecho ? 0 : costado,
        estrecho ? mapa.pie - mapa.alto / 2 + 0.033 : mapa.pie,
        0.096
      );
      mapa.montura.rotation.z = estrecho ? Math.PI / 2 : 0;
      mapa.rueda.position.set(
        estrecho ? 0 : -0.103,
        estrecho ? -0.103 : 0,
        0.033 - estado.pulsado * 0.065
      );
      mapa.rueda.rotation.z = Math.sin(pliegue * Math.PI) * 0.38;
      sello.setAttribute('aria-expanded', String(!plegada));
      const titulo = plegada ? 'Desplegar la Forja' : 'Recoger la Forja';
      if (sello.ariaLabel !== titulo) {
        sello.setAttribute('aria-label', titulo);
        sello.title = titulo + ' (M)';
      }
    }
    const recorrido = modo === 'gaveta' ? estado.tiron * 0.046 * cs : 0;
    const baseForja = y + s * (ss * 0.087 + (astro ? 0.129 : 0) * cs + recorrido);
    mesa.colocar(forja, x, baseForja, s);
    // El teclado táctil puede recortar la ventana sin cambiar innerHeight.
    // Conservar la relación entre buscador, muestras y mesa en ese encuadre.
    const vv = window.visualViewport;
    let desplazamiento = 0;
    const teclado =
      vv &&
      vv.scale <= 1.02 &&
      vv.height < H - 90 &&
      document.activeElement === $('#buscar') &&
      !plegada;
    document.body.classList.toggle('teclado', !!teclado);
    if (teclado) {
      const linea = astro ? pantalla(placa, 0, 0, 0.053) : pantalla(forja, 0, 0.387, 0.124);
      const borde = vv.offsetTop + vv.height;
      const arriba = Math.max(C, vv.offsetTop) + Math.max(28, s * 0.091);
      const centrar = estrecho ? borde - (H - P) - 6 : 0;
      desplazamiento = Math.min(borde - linea.y - 24, Math.max(arriba - linea.y, centrar));
      mesa.colocar(forja, x, baseForja + desplazamiento, s);
    }
    mesa.colocar(tarima, cx, mesaY + lado * ss * 0.148 + desplazamiento, lado);
    if (amplia) {
      const diam = Math.max(40, lado * mapa.sello.scale.x * 1.04);
      situar(sello, pantalla(mapa.rueda, 0, 0, 0.151), diam, diam);
    }
    const separacion = cx - x;
    const ancho = estrecho
      ? Math.min(W * 0.96, Math.max(300, s * 1.5))
      : Math.max(0, Math.min(x * 1.94, W * 0.411, amplia ? separacion * 0.956 : W * 0.411));
    const bajo = estrecho
      ? H - P - letras / 2
      : Math.min(
          C + ch - pad - letras / 2,
          y + Math.max(s, lado * (amplia ? 1.27 : 1)) * 0.58 + letras * 0.82
        );
    situar($('#rotulo'), { x, y: bajo + desplazamiento }, ancho);
    $('#destino').hidden = estrecho && !plegada;
    if (!estrecho || plegada)
      situar(
        $('#destino'),
        {
          x: cx,
          y: plegada
            ? Math.min(
                H - P - letras / 2,
                base + lado * (mapa.alto * cs * 0.5 + 0.23 * ss) + letras * 0.82
              )
            : bajo,
        },
        plegada ? W * 0.86 : Math.min(W * 0.385, separacion * 0.97)
      );
    const placeholder = s < 187 ? 'Buscar' : s < (astro ? 318 : 223) ? 'Buscar…' : 'Buscar pieza…';
    if ($('#buscar').placeholder !== placeholder) $('#buscar').placeholder = placeholder;
    const amplitud = Math.min(estrecho ? W * 0.91 : Math.min(x, W - x) * 1.9, estrecho ? 225 : 213);
    const alargar = Math.max(0, Math.min((amplitud / s - 0.854) * 0.5, estrecho ? 0.315 : 0.12));
    const pergamino = $('#buscador');
    pergamino.toggleAttribute('data-breve', s * (astro ? 0.715 + alargar * 2 : 0.8) < 170);
    if (astro) {
      extender(alargar);
      const tramo = 0.715 + 2 * prolongacion;
      pergamino.style.setProperty('--asa-lente', (0.133 / tramo) * 100 + '%');
      situar(pergamino, pantalla(placa, 0, 0, 0.053), s * tramo, Math.max(30, s * 0.104 * cs));
      $('#buscador').style.fontSize = Math.max(16, 0.048 * s) + 'px';
    } else if (modo === 'gaveta') {
      pergamino.style.removeProperty('--asa-lente');
      asa.rotation.x = -0.48 * Math.abs(estado.tiron);
      const agarre = pantalla(asa, 0, -0.078, 0.017);
      const altoAsa = Math.max(37, s * 0.16 * cs);
      // El margen táctil que falta debajo del asa crece hacia fuera de la gaveta.
      agarre.y += Math.max(0, (altoAsa - s * 0.173 * cs) * 0.5);
      situar($('#tirador'), agarre, s * 0.48, altoAsa);
      situar(
        $('#buscador'),
        pantalla(forja, 0, 0.387, 0.124),
        s * 0.8,
        Math.max(30, s * 0.11 * cs)
      );
      $('#buscador').style.fontSize = Math.max(16, 0.052 * s) + 'px';
    }
    const altoCofre = lado * mesa.caja.scale.x;
    // La tapa abierta se puede pulsar sin llevarse la miniatura central.
    // Al subir, el blanco crece sólo por la bisagra. El frente permanece fijo.
    const sitio = pantalla(mesa.caja, 0, 0.027, 0.156);
    const altura = Math.max(42, altoCofre * (0.27 * cs + 0.29 * ss));
    const diametro = Math.max(38, lado * mesa.diametro * mesa.aumento());
    const metas = forro.map((a) => {
      const m = mesa.metaAro(a.i, angulo);
      return pantalla(mesa.tarima, m.x, m.y, m.z + 0.009);
    });
    const limite = metas[0].y + diametro * 0.5 + 1;
    const subida = Math.max(0, sitio.y - altura * 0.5 - limite) * estado.apertura;
    sitio.y -= subida * 0.5;
    // En primer plano la superficie de cierre sigue la tapa. Las joyas
    // del fondo quedan fuera de ese blanco, incluso en vista inclinada.
    const cerca = T.MathUtils.smoothstep(estado.inspeccion, 0, 1);
    sitio.y = T.MathUtils.lerp(sitio.y, pantalla(mesa.caja, 0, 0.187, 0.245).y, cerca);
    situar(
      $('#cofre'),
      sitio,
      altoCofre * 0.567,
      T.MathUtils.lerp(altura + subida, altoCofre * 0.147, cerca)
    );
    const cerrojo = pantalla(mesa.caja, 0, -0.146, 0.092);
    const altoCierre = Math.max(24, Math.min(44, altoCofre * 0.13, lado * 0.159));
    const diametroInterior = lado * 0.099 * (mesa.caja.scale.x / 0.714);
    if (cerca > 0.9) {
      // La cerradura reserva su espacio entre el fondo y la loseta F3.
      const fondo = pantalla(mesa.caja, 0, 0.006 / 0.714, 0.06 / 0.714);
      cerrojo.y = Math.max(
        fondo.y + (diametroInterior + altoCierre) * 0.5 + 1,
        cerrojo.y - lado * 0.024
      );
    }
    situar($('#cierre'), cerrojo, Math.max(35, altoCofre * 0.18), altoCierre);
    if (estado.preparar) {
      mesa.colocar(bandolera, cx, mesaY + lado * ss * 0.095, lado);
      for (const a of cintas)
        situar(a.boton, pantalla(a.h, 0, 0, 0.084), lado * 0.287, lado * 0.458 * cs);
    }
    const tam = estado.preparar ? lado : s;
    if (bandolera)
      situar($('#broche'), pantalla(bandolera, 0, 0.409, 0.15), tam * 0.88, tam * 0.227 * cs);
    if (!otra.hidden) {
      const radio = Math.min(lado * 0.206, Math.max(39, lado * 0.142));
      const rueda = mesa.cambio;
      rueda.position.set(0.352, -0.034, 0.095);
      rueda.rotation.z = Math.PI * estado.giroTanda;
      rueda.scale.setScalar(radio / lado);
      const zona = Math.max(36, radio);
      situar(otra, pantalla(rueda, 0, 0, 0.19), zona, zona);
      otra.style.fontSize = Math.max(11, radio * 0.29) + 'px';
      const pagina = estado.paginaCofre + 1 + '/2';
      if (otra.lastElementChild.textContent !== pagina) otra.lastElementChild.textContent = pagina;
      otra.setAttribute('aria-label', estado.paginaCofre ? 'Ver aros 1 a 3' : 'Ver aros 4 a 6');
      otra.toggleAttribute('data-atras', estado.paginaCofre > 0);
    }
    for (const a of forro) {
      const interior = estado.abierto && !estado.ver && estado.despliegue < 0.12;
      a.boton.hidden = estado.preparar || (interior ? !a.p : estado.despliegue < 0.75);
      const centro = metas[a.i];
      a.meta = centro;
      a.objetivo = [centro.x, centro.y, diametro];
      if (interior && a.p) {
        const d = diametroInterior;
        situar(a.boton, pantalla(a.h, 0, 0, 0.044), d, d);
      } else situar(a.boton, centro, diametro, diametro);
      a.boton.setAttribute('aria-pressed', String(!!a.p && a.p === estado.mano));
    }
    if (mapa?.peana) {
      const peana = $('#peana-bran');
      const pie = mapa.peana.pie;
      peana.hidden = !!estado.mano || !pie.visible;
      if (!peana.hidden) {
        const p = pantalla(pie, 0, 0, 0.037);
        const d = Math.max(42, Math.abs(pantalla(pie, 0.128, 0, 0.037).x - p.x) * 2);
        situar(peana, p, d, Math.max(42, d * Math.cos(angulo)));
      }
    }
    for (const a of frente) {
      a.boton.hidden = estado.preparar || (!a.p && (!estado.mano || estado.mano.i != null));
      const blanco = pantalla(a.h, 0, 0, 0.023);
      const alturaLosa = lado * 0.275 * cs;
      if (cerca > 0.9 && a.i === 1)
        blanco.y = Math.max(blanco.y, cerrojo.y + 0.5 * (altoCierre + alturaLosa) + 1);
      situar(a.boton, blanco, lado * 0.285, alturaLosa);
    }
    return { s, lado, estrecho };
  }
  function mover(factor, angulo) {
    lupa.rotation.z = estado.lente * 0.37;
    if (cristal) {
      instrumentos.astrolabio.base.rotation.z = estado.rueda;
      cristal.rotation.z = lupa.rotation.z;
      cristal.position.z = 0.119 + 0.032 * estado.lente;
    }
    lupa.position.z = 0.136 + estado.lente * 0.036;
    const borrar = $('#borrar');
    if (!borrar.hidden && !estado.bran && !estado.plegada && modo !== 'bandolera') {
      const lente = pantalla(modo === 'astrolabio' ? cristal : lupa);
      const [x, y, w] = $('#buscador')._rect;
      const dx = lente.x - x - w * 0.5 + borrar.offsetWidth * 0.5;
      borrar.firstElementChild.style.transform =
        'translate(' + dx.toFixed(1) + 'px,' + (lente.y - y).toFixed(1) + 'px)';
    }
    let animar = false;
    for (const p of [
      ...piezas,
      ...forro
        .concat(frente, cintas)
        .map((h) => h.p)
        .filter(Boolean),
    ]) {
      const activo = estado.mano === p || estado.sobre === p || p.cinta === estado.cinta;
      const destino = activo ? 1 : 0;
      p.sube += factor * (destino - p.sube);
      if (Math.abs(destino - p.sube) > 0.01) animar = true;
      const levantado = p.sube * p.largo * 0.165;
      const oculta = estado.oculta === p || estado.origen === p;
      p.objeto.visible = p.contacto.visible = !oculta;
      // Al dejar el tirador, la primera fila se asienta un instante antes
      // que la otra. El lugar donde se agarra cada pieza sigue al cajón.
      const asiento =
        estado.asiento && p.i != null && modo === 'gaveta'
          ? T.MathUtils.smoothstep(estado.asiento, p.i < 3 ? 0.22 : 0, 0.98)
          : 0;
      p.objeto.position.z = levantado + 0.038 * asiento;
      p.objeto.rotation.x = 0.14 * p.sube - 0.16 * asiento;
      const f = modo === 'bandolera' ? p.i : p.cinta;
      if (f != null) {
        const c = correas[f];
        const e = p.sube;
        c.rotation.x = -0.14 * e;
        c.position.y = -0.19 - 0.044 * e;
        c.position.z = 0.061 + 0.022 * e;
      }
      if (p.i == null) continue;
      const astro = modo === 'astrolabio';
      if (astro && !p.central) p.padre.rotation.z = -estado.rueda;
      const a = alto(p.o) * p.largo;
      const pos = pantalla(p.padre, 0, 0, a * 0.48);
      const w =
        escala * (astro ? (p.central ? 0.345 : 0.179) : modo === 'bandolera' ? 0.261 : 0.266);
      const h =
        escala *
        (modo === 'bandolera' ? 0.41 : astro ? (p.central ? 0.345 : 0.178) : 0.256) *
        Math.cos(angulo);
      // En la rueda, los botones periféricos se amplían sólo hasta la mitad del
      // espacio al vecino. Las zonas de agarre son mayores que las miniaturas.
      const puntero = Math.min(43, escala * (astro ? 0.212 : 0.225));
      const altoTacto = Math.min(puntero, escala * (astro ? 0.253 : 0.245) * Math.cos(angulo));
      situar(p.boton, pos, Math.max(puntero, w), Math.max(altoTacto, h));
      p.boton.setAttribute('aria-pressed', String(estado.mano === p));
    }
    return animar;
  }
  return {
    armar,
    llenar,
    redimensionar,
    distribuir,
    mover,
    muestra,
    forro,
    frente,
    cintas,
    armarBolsa,
    get modo() {
      return modo;
    },
    get piezas() {
      return piezas;
    },
    get escala() {
      return escala;
    },
    get lado() {
      return lado;
    },
    paso: (n) => {
      const pos = info.astrolabio.sites[n];
      return Math.atan2(pos[0], pos[1]);
    },
    giro(x, y, ang) {
      const centro = pantalla(forja, 0, 0, 0.1);
      const dx = x - centro.x,
        dy = (centro.y - y) / Math.cos(ang);
      return { theta: Math.atan2(dy, dx), r: Math.hypot(dx, dy) / escala };
    },
  };
}
