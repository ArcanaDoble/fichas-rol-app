import * as T from '/motor/three.module.min.js';
import { grupo, solido, leer, pintar, materia } from './materiales.mjs';

const nombres = new Map([
  ['Poción de curación', 'pocion'],
  ['Vendaje', 'vendaje'],
  ['Poción de presteza', 'presteza'],
  ['Pergamino', 'pergamino'],
  ['Llave', 'llave'],
  ['Antídoto', 'antidoto'],
  ['Moneda', 'monedas'],
]);
const clases = { objects: 'Objeto', weapons: 'Arma', armor: 'Armadura', accessories: 'Accesorio' };
export const liso = (str) => str.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

export async function catalogo(lib, invalidar) {
  const utiles = await leer('/muestrario.json', 'json');
  const prioridad = [...nombres.keys()];
  const piezas = new Map();
  const nombresRepetidos = new Set();
  const vistos = new Set();
  for (const o of utiles) {
    if (vistos.has(o.name)) nombresRepetidos.add(o.name);
    vistos.add(o.name);
  }
  for (const o of utiles) {
    o.homonimo = nombresRepetidos.has(o.name);
    o.tipo = clases[o.category];
    o.indice = liso([o.name, o.tipo, o.rarity || ''].join(' '));
    o.talla = nombres.get(o.name);
    o.orden = prioridad.includes(o.name) ? prioridad.indexOf(o.name) : 100;
  }
  utiles.sort((a, b) => a.orden - b.orden || a.name.localeCompare(b.name, 'es'));
  const porClave = new Map(utiles.map((u) => [u.key, u]));
  const borde = new T.CylinderGeometry(0.485, 0.478, 0.093, 56).rotateX(Math.PI / 2);
  const anillo = new T.TorusGeometry(0.463, 0.021, 8, 56);
  const canto = new T.TorusGeometry(0.422, 0.008, 6, 56);
  const frente = new T.CircleGeometry(0.422, 56);
  // Guante blanco y Guardabrazos comparten nombre y lámina entre categorías.
  // El pequeño engaste cambia de contorno además de color. Sólo se monta
  // en piezas ambiguas, sin tapar la ilustración que identifica las demás.
  function contraste(o) {
    const [caras, color] = {
      accessories: [16, 0x108672],
      weapons: [4, 0xa82d1f],
      armor: [6, 0x395a93],
    }[o.category] || [8, 0x885023];
    const corte = (r, t, h) => new T.CylinderGeometry(r, t, h, caras).rotateX(Math.PI / 2);
    const engaste = grupo(
      solido(corte(0.114, 0.129, 0.033), lib.bronce),
      solido(corte(0.101, 0.116, 0.024), lib.oro, 0, 0, 0.022),
      solido(corte(0.074, 0.086, 0.009), lib.bronce, 0, 0, 0.036),
      solido(corte(0.042, 0.077, 0.037), materia(color, 0.25, 0.32), 0, 0, 0.055)
    );
    engaste.position.set(0.248, -0.33, 0.122);
    return engaste;
  }
  // Sello con la ilustración original para las piezas que aún no tienen talla.
  function sello(o) {
    const sigla = o.name
      .split(' ')
      .filter((v) => v.length > 2 || !isNaN(v))
      .map((v) => v[0])
      .slice(0, 3)
      .join('');
    const textura = pintar(192, 192, (ctx) => {
      ctx.fillStyle = '#192e29';
      ctx.fillRect(0, 0, 192, 192);
      ctx.font = 'bold 53px Cinzel, Georgia, serif';
      ctx.fillStyle = '#ffdc96';
      ctx.textAlign = 'center';
      ctx.fillText(sigla, 96, 115);
    });
    if (o.art) {
      const ilustracion = new Image();
      ilustracion.onload = () => {
        textura.image.getContext('2d').drawImage(ilustracion, 0, 0, 192, 192);
        textura.needsUpdate = true;
        invalidar();
      };
      ilustracion.src = '/laminas/' + o.art;
    }
    const esmalte = materia(0xffffff, 0.69, 0.02, { map: textura });
    return grupo(
      solido(borde, lib.bronce, 0, 0, 0.048),
      solido(anillo, lib.cobre, 0, 0, 0.092),
      solido(canto, lib.oro, 0, 0, 0.1),
      solido(frente, esmalte, 0, 0, 0.098),
      ...(o.homonimo ? [contraste(o)] : [])
    );
  }
  const pieza = (o) => {
    if (!piezas.has(o.key)) piezas.set(o.key, lib.objetos[o.talla] || sello(o));
    return piezas.get(o.key).clone();
  };
  return {
    lista: utiles,
    porClave,
    pieza,
    buscar(texto) {
      const palabras = liso(texto).split(/\s+/).filter(Boolean);
      return palabras.length
        ? utiles.filter((u) => palabras.every((p) => u.indice.includes(p)))
        : utiles;
    },
  };
}
