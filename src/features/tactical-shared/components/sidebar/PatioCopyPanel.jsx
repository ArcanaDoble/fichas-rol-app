import React, { useState } from 'react';
import { getGridWorldRect } from '../../spatial';

const MAX_PIECES = 64;
const MAX_PAYLOAD_BYTES = 16 * 1024 * 1024;
const MAX_WALLS = 1200;
const MAX_BACKGROUND_BYTES = 12 * 1024 * 1024;

function imageChoices(item) {
    if (item.type && item.type !== 'token' && item.type !== 'image') return null;
    const image = typeof item.img === 'string' ? item.img.trim() : '';
    const candidate = typeof item.portrait === 'string' ? item.portrait.trim() : '';
    const portrait = (candidate && candidate !== image ? candidate : '')
        || (item.isCircular || item.campaignMapAppearance?.mode === 'portrait' ? candidate || image : '');
    return image || portrait ? { image, portrait } : null;
}

export function buildPatioCopy(scenario, config, selections = {}) {
    const { columns: cols, rows, cellWidth, cellHeight } = config;
    if (config.isInfinite || ![cols, rows].every(n => Number.isInteger(n) && n >= 2 && n <= 24)) {
        throw new Error('El Patio admite mapas finitos de 2 a 24 casillas por eje. Ajusta la cuadrícula o usa otro mapa.');
    }
    if (!(Number.isFinite(cellWidth) && cellWidth > 0 && cellWidth === cellHeight)) {
        throw new Error('Esta prueba requiere casillas cuadradas. No se modificará tu mapa.');
    }
    const frame = getGridWorldRect(config);
    const asGrid = (value, origin) => {
        if (typeof value !== 'number' || !Number.isFinite(value)) return null;
        const n = (value - origin) / cellWidth;
        return Math.abs(n - Math.round(n)) <= 0.0001 ? Math.round(n) : null;
    };
    const edges = new Map();
    let wallCount = 0;
    let scenery = 0;
    let excluded = 0;
    const pieces = [];
    for (const item of scenario.items ?? []) {
        if (!item) continue;
        if (item.type !== 'wall') {
            const { x, y, width, height } = item;
            const zone = item.type === 'geometry' && !item.areaEffect
                && ['', 'rect', 'rectangle', 'circle'].includes(item.shapeType || '');
            const images = imageChoices(item);
            const choice = selections[item.id];
            const mode = choice?.mode ?? (images?.portrait ? 'portrait' : 'skip');
            if (images && mode === 'skip') { excluded += 1; continue; }
            const portrait = mode === 'portrait' || mode === 'actor';
            const source = choice?.file || (portrait ? images?.portrait : images?.image);
            const token = Boolean(images && source);
            const valid = [x, y, width, height].every(Number.isFinite)
                && width > 0 && height > 0 && width <= cellWidth * 48 && height <= cellWidth * 48
                && x + width > frame.x && x < frame.x + cols * cellWidth
                && y + height > frame.y && y < frame.y + rows * cellWidth;
            if (!(zone || token) || !valid || pieces.length >= MAX_PIECES) {
                scenery += 1;
                continue;
            }
            const max = Number(item.stats?.vida?.max);
            const current = Number(item.stats?.vida?.current);
            const stat = (value, min, fallback) => Number.isFinite(Number(value)) && value != null
                ? Math.max(min, Math.min(99, Math.round(Number(value)))) : fallback;
            const maxHp = stat(max, 1, 1);
            const actorStats = {
                maxHp, hp: Math.min(maxHp, stat(current, 0, 1)),
                cd: stat(item.stats?.cd?.current, 1, 4), steps: stat(item.stats?.movimiento?.current, 0, 0),
                initiative: stat(item.stats?.iniciativa?.current, 0, 0), offense: stat(item.stats?.ofensiva?.current, 0, 0),
            };
            if (mode === 'actor') {
                const span = width / cellWidth;
                if (width !== height || ![.5, 1, 2, 3, 4].includes(span) || asGrid(x, frame.x) === null || asGrid(y, frame.y) === null
                    || x < frame.x || y < frame.y || x + width > frame.x + cols * cellWidth || y + height > frame.y + rows * cellWidth) {
                    throw new Error((item.name || 'La criatura') + ' necesita una huella cuadrada alineada de media a cuatro casillas. Puedes copiarla como ficha editable.');
                }
            }
            const color = /^#[0-9a-f]{6}$/i.test(item.backgroundColor || '') ? item.backgroundColor : '#22c55e';
            pieces.push({
                kind: zone ? 'zone' : mode === 'actor' ? 'actor' : mode === 'obstacle' ? 'obstacle' : 'token',
                x: mode === 'actor' ? asGrid(x, frame.x) : (x - frame.x) / cellWidth,
                y: mode === 'actor' ? asGrid(y, frame.y) : (y - frame.y) / cellWidth,
                w: width / cellWidth, h: height / cellWidth,
                circle: zone ? item.shapeType === 'circle' : portrait,
                rotation: !portrait && Number.isFinite(Number(item.rotation)) ? Number(item.rotation) % 360 : 0,
                name: String(item.name || '').trim().slice(0, 70),
                ...(zone ? { color, opacity: Math.max(0, Math.min(1, Number(item.opacity ?? 0.4) || 0)) } : {
                    source, contain: !portrait,
                    life: max > 0 && Number.isFinite(current) ? Math.max(0, Math.min(1, current / max)) : null,
                    ...(mode === 'actor' ? actorStats : {}),
                }),
            });
            continue;
        }
        if (++wallCount > MAX_WALLS) throw new Error('Este mapa tiene demasiados segmentos para la prueba.');
        if (item.isSecret || item.layer === 'GM' || item.hidden || item.isHidden || ![undefined, null, '', 'wall', 'normal', 'door'].includes(item.wallType)) {
            throw new Error('Este mapa tiene ventanas, muros especiales u obstáculos secretos. El Patio no puede copiarlos con fidelidad todavía.');
        }
        const x1 = asGrid(item.x1, frame.x), x2 = asGrid(item.x2, frame.x);
        const y1 = asGrid(item.y1, frame.y), y2 = asGrid(item.y2, frame.y);
        if ([x1, x2, y1, y2].some(n => n === null) || Math.min(x1, x2, y1, y2) < 0 || Math.max(x1, x2) > cols || Math.max(y1, y2) > rows || (x1 === x2) === (y1 === y2)) {
            throw new Error('Hay muros fuera de los cantos de la cuadrícula. Esta copia solo admite muros rectos alineados con las casillas.');
        }
        const axis = x1 === x2 ? 'v' : 'h';
        const kind = item.wallType === 'door' ? 'door' : 'wall';
        const open = kind === 'door' && item.isOpen === true;
        const a = axis === 'v' ? Math.min(y1, y2) : Math.min(x1, x2);
        const b = axis === 'v' ? Math.max(y1, y2) : Math.max(x1, x2);
        if (kind === 'door' && b - a !== 1) throw new Error('Esta prueba solo admite puertas de una casilla.');
        for (let n = a; n < b; n++) {
            const x = axis === 'v' ? x1 : n, y = axis === 'v' ? n : y1;
            const key = `${axis}:${x}:${y}`;
            const prior = edges.get(key);
            if (prior && (prior.kind !== kind || prior.open !== open)) throw new Error('Hay un muro y una puerta superpuestos.');
            edges.set(key, { x, y, axis, kind, open });
        }
    }
    return { name: String(scenario.name || 'Escenario NOMA').trim().slice(0, 70) || 'Escenario NOMA', cols, rows,
        vision: Boolean(config.fogOfWar), edges: Array.from(edges.values()), scenery, ...(excluded ? { excluded } : {}), ...(pieces.length ? { pieces } : {}) };
}

async function getBackground(source) {
    if (!source) return null;
    const response = await fetch(source);
    if (!response.ok) throw new Error('El navegador no pudo leer el fondo del mapa.');
    const image = await response.blob();
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(image.type) || image.size > MAX_BACKGROUND_BYTES) {
        throw new Error('El fondo debe ser PNG, JPEG o WebP y pesar como máximo 12 MB.');
    }
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('No se pudo leer el fondo del mapa.'));
        reader.readAsDataURL(image);
    });
}

async function preparePatioPieces(drafts) {
    const pieces = [];
    const failed = [];
    async function prepare({ source, ...piece }) {
        if (!source) return piece;
        try {
            let blob = source;
            if (typeof source === 'string') {
                const response = await fetch(source, { signal: AbortSignal.timeout(8000) });
                if (!response.ok) throw new Error();
                blob = await response.blob();
            }
            if (blob.size > MAX_BACKGROUND_BYTES || !['', 'application/octet-stream', 'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'].includes(blob.type)) throw new Error();
            const img = await createImageBitmap(blob);
            try {
                const scale = Math.min(1, 960 / Math.max(img.width, img.height));
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(img.width * scale));
                canvas.height = Math.max(1, Math.round(img.height * scale));
                canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                const art = canvas.toDataURL('image/webp', 0.86);
                if (!art.startsWith('data:image/webp;') || art.length > 1_000_000) throw new Error();
                return { ...piece, art };
            } finally {
                img.close();
            }
        } catch {
            return null;
        }
    }

    for (let start = 0; start < drafts.length; start += 4) {
        const batch = await Promise.all(drafts.slice(start, start + 4).map(prepare));
        batch.forEach((piece, index) => {
            if (piece) pieces.push(piece);
            else failed.push(drafts[start + index].name || 'Ficha sin nombre');
        });
    }
    return { pieces, failed };
}

export default function PatioCopyPanel({ scenario, config }) {
    const [busy, setBusy] = useState(false);
    const [selections, setSelections] = useState({});
    const imageItems = (scenario.items ?? []).filter(item => item?.id && imageChoices(item));
    function select(id, next) {
        setSelections(current => ({ ...current, [id]: { ...current[id], ...next } }));
    }
    const [link, setLink] = useState('');
    const [message, setMessage] = useState('');
    async function copy() {
        setBusy(true);
        setLink('');
        setMessage('');
        try {
            const { scenery, excluded = 0, pieces: drafts = [], ...map } = buildPatioCopy(scenario, config, selections);
            const background = await getBackground(config.backgroundImage);
            const { pieces, failed } = await preparePatioPieces(drafts);
            const body = JSON.stringify({ op: 'import-noma', map: { ...map, background, pieces } });
            if (new Blob([body]).size > MAX_PAYLOAD_BYTES) throw new Error('La suma de las imágenes supera el límite de la copia local (16 MB).');
            const response = await fetch('/api/salas', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body,
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.id || !result.key) {
                throw new Error(result.error || 'No se pudo abrir el Patio. Comprueba que NOMA se ejecuta en modo local con Python y Pillow.');
            }
            if (result.imported !== true) throw new Error('El Patio que está abierto es de una versión anterior. Reinicia NOMA y su servidor del Patio antes de reintentar.');
            if (pieces.length && result.pieces !== pieces.length) throw new Error('Reinicia el servidor local del Patio: no confirmó la copia de las capas.');
            setLink(`/canvas-3d?direccion#${new URLSearchParams({ s: result.id, k: result.key })}`);
            setMessage([
                'Copia privada lista.',
                pieces.length ? 'Piezas importadas: ' + pieces.length + '.' : '',
                excluded ? 'Fichas excluidas por selecci\u00f3n: ' + excluded + '.' : '',
                scenery ? 'Otros elementos incompatibles: ' + scenery + '.' : '',
                failed.length ? 'No se pudieron leer: ' + failed.join(', ') + '. Puedes usar el archivo original.' : '',
            ].filter(Boolean).join(' '));
        } catch (error) {
            setMessage(error.message === 'Failed to fetch' ? 'No se pudo leer el fondo o conectar con el Patio local. No se cambió el mapa original.' : error.message);
        } finally {
            setBusy(false);
        }
    }
    return <section className="space-y-2 border-y border-[#c8aa6e]/30 py-4" aria-label="Prueba de mesa 3D">
        <p className="font-serif text-base text-[#e3c88a]">Patio de Ceniza</p>
        <p className="text-sm text-slate-300">Copia el fondo, la cuadrícula y los muros compatibles a una sala privada. Las fichas y zonas compatibles se pueden mover y editar en la copia. Con Criatura se crea una peana de la mesa. No modifica el Canvas ni traslada equipo.</p>
        {imageItems.length > 0 && <details className="rounded border border-[#c8aa6e]/30 px-3 text-slate-200">
            <summary className="flex min-h-[44px] cursor-pointer items-center text-sm text-[#e3c88a]">{'Elegir im\u00e1genes para la copia'}</summary>
            <p className="text-xs text-slate-300">{'Por defecto se usan los retratos disponibles. Para un muro u otra pieza, elige Ilustraci\u00f3n del mapa.'}</p>
            <div className="max-h-72 overflow-y-auto">
                {imageItems.map(item => {
                    const { portrait } = imageChoices(item);
                    const choice = selections[item.id];
                    const mode = choice?.mode ?? (portrait ? 'portrait' : 'skip');
                    const label = item.name || 'Ficha sin nombre';
                    return <div key={item.id} className="space-y-1 border-b border-[#c8aa6e]/20 py-2">
                        <label className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <span>{label}</span>
                            <select className="min-h-[44px] rounded bg-slate-900 px-2 text-slate-100" disabled={busy} value={mode}
                                onChange={event => select(item.id, { mode: event.target.value, file: undefined })}>
                                <option value="skip">No copiar</option>
                                <option value="portrait">Ficha con retrato</option>
                                <option value="actor">Criatura con retrato</option>
                                <option value="image">{'Ilustraci\u00f3n del mapa'}</option>
                                <option value="obstacle">Pieza de escenario</option>
                            </select>
                        </label>
                        {mode !== 'skip' && <label className="block text-xs text-slate-300">
                            {(mode === 'portrait' || mode === 'actor') && !portrait ? 'Elige el archivo del retrato' : 'Archivo alternativo (opcional)'}
                            <input key={mode} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" disabled={busy}
                                className="block min-h-[44px] w-full py-2"
                                onChange={event => select(item.id, { file: event.target.files?.[0] })} />
                        </label>}
                    </div>;
                })}
            </div>
        </details>}
        <button type="button" className="min-h-[44px] rounded border border-[#c8aa6e]/60 px-3 text-sm text-[#e3c88a] disabled:opacity-50" disabled={busy} onClick={copy}>
            {busy ? 'Preparando copia…' : 'Copiar mapa a la mesa 3D'}
        </button>
        {message && <p className="text-sm text-slate-300" role="status">{message}</p>}
        {link && <a className="inline-flex min-h-[44px] items-center text-sm text-[#e3c88a] underline" href={link} target="_blank" rel="noopener noreferrer">Abrir la copia privada</a>}
    </section>;
}
