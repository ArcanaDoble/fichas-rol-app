import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import PatioCopyPanel, { buildPatioCopy } from '../components/sidebar/PatioCopyPanel';

const grid = { columns: 6, rows: 4, cellWidth: 100, cellHeight: 100, fogOfWar: true };
const wall = { type: 'wall', x1: 5900, y1: 5800, x2: 5900, y2: 6000 };
const door = { type: 'wall', wallType: 'door', isOpen: true, x1: 5900, y1: 6000, x2: 5900, y2: 6100 };
const map = { id: 'scenario', name: 'Umbral', items: [wall, door, { type: 'token', id: 'private' }] };
const originalFetch = global.fetch;

afterEach(() => { cleanup(); global.fetch = originalFetch; });

it('maps centered pixel coordinates to individual room edges and copies only supported data', () => {
    expect(buildPatioCopy(map, grid)).toEqual({ name: 'Umbral', cols: 6, rows: 4, vision: true, scenery: 1, edges: [
        { x: 2, y: 0, axis: 'v', kind: 'wall', open: false },
        { x: 2, y: 1, axis: 'v', kind: 'wall', open: false },
        { x: 2, y: 2, axis: 'v', kind: 'door', open: true },
    ] });
    expect(map.items).toHaveLength(3);
});

it('refuses infinite maps, secret walls and unaligned segments without changing coordinates', () => {
    expect(() => buildPatioCopy(map, { ...grid, isInfinite: true })).toThrow(/mapas finitos/i);
    expect(() => buildPatioCopy({ ...map, items: [{ ...door, isSecret: true }] }, grid)).toThrow(/secretos/i);
    expect(() => buildPatioCopy({ ...map, items: [{ ...wall, x2: 5901 }] }, grid)).toThrow(/alineados/i);
});

it('creates an independent local room and keeps the master key in the URL fragment', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'private-room', key: 'secret', imported: true }) });
    render(<PatioCopyPanel scenario={map} config={grid} />);
    fireEvent.click(screen.getByRole('button', { name: /copiar mapa/i }));
    const link = await screen.findByRole('link', { name: /abrir la copia/i });
    expect(link.getAttribute('href')).toBe('/canvas-3d?direccion#s=private-room&k=secret');
    const [url, request] = global.fetch.mock.calls[0];
    expect(url).toBe('/api/salas');
    const posted = JSON.parse(request.body);
    expect(posted.op).toBe('import-noma');
    expect(posted.map.background).toBeNull();
    expect(posted.map.edges).toHaveLength(3);
    expect(request.body).not.toContain('private');
});

it('does not present a room created by an old Patio server as an imported map', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'plain-room', key: 'old-key' }) });
    render(<PatioCopyPanel scenario={map} config={grid} />);
    fireEvent.click(screen.getByRole('button', { name: /copiar mapa/i }));
    expect(await screen.findByText(/versión anterior/i)).toBeTruthy();
    expect(screen.queryByRole('link', { name: /abrir la copia/i })).toBeNull();
});

it('extracts independent boss and zone footprints without passing character sheets', () => {
    const pieces = [
        { type: 'token', id: 'secret-id', name: 'Boss', img: '/boss.webp', x: 5850, y: 5900,
            width: 300, height: 200, rotation: 12, stats: { vida: { max: 40, current: 10 } }, equipmentLoadout: { weapon: 'blade' } },
        { type: 'geometry', name: 'Zona roja', x: 5900, y: 5800, width: 400, height: 50, backgroundColor: '#ca4444', opacity: .3 },
    ];
    const result = buildPatioCopy({ ...map, items: pieces }, grid, { 'secret-id': { mode: 'image' } });
    expect(result.pieces).toEqual([
        { kind: 'token', name: 'Boss', x: 1.5, y: 1, w: 3, h: 2, circle: false, rotation: 12, source: '/boss.webp', contain: true, life: .25 },
        { kind: 'zone', name: 'Zona roja', x: 2, y: 0, w: 4, h: .5, circle: false, rotation: 0, color: '#ca4444', opacity: .3 },
    ]);
    expect(JSON.stringify(result)).not.toMatch(/secret-id|weapon|blade/);
});

it('prefers a separate portrait to the overhead figure and only includes scenery art by choice', () => {
    const footprint = { type: 'token', x: 5850, y: 5900, width: 300, height: 200 };
    const pieces = [
        { ...footprint, id: 'boss', name: 'Caligula', img: '/boss-overhead.webp', portrait: '/boss-portrait.webp', rotation: 90 },
        { ...footprint, id: 'wall-art', name: 'Muro de carne', img: '/wall-art.webp', portrait: '/wall-art.webp' },
        { ...footprint, id: 'minion', name: 'Cenital', img: '/overhead.webp' },
        { ...footprint, id: 'round', name: 'Aliado', isCircular: true, img: '/ally.webp' },
    ];
    const scenario = { ...map, items: pieces };
    expect(buildPatioCopy(scenario, grid)).toMatchObject({
        excluded: 2,
        pieces: [
            { name: 'Caligula', source: '/boss-portrait.webp', circle: true, rotation: 0 },
            { name: 'Aliado', source: '/ally.webp', circle: true },
        ],
    });
    const file = new File(['image'], 'retrato.webp', { type: 'image/webp' });
    const selected = buildPatioCopy(scenario, grid, { 'wall-art': { mode: 'image' }, boss: { mode: 'portrait', file } });
    expect(selected.excluded).toBe(1);
    expect(selected.pieces[0]).toMatchObject({ name: 'Caligula', source: file, circle: true });
    expect(selected.pieces[1]).toMatchObject({ name: 'Muro de carne', source: '/wall-art.webp', circle: false });
});

it('can copy an original file from the master picker without fetching the remote token image', async () => {
    const bitmap = global.createImageBitmap;
    const context = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: jest.fn() });
    const toData = jest.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/webp;base64,ZW5jb2RlZA==');
    global.createImageBitmap = jest.fn().mockResolvedValue({ width: 300, height: 100, close: jest.fn() });
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'new-room', key: 'secret', imported: true, pieces: 1 }) });
    try {
        const item = { type: 'token', id: 'wall-art', name: 'Muro de carne', img: '/wall-art.webp', x: 5800, y: 5900, width: 300, height: 200 };
        render(<PatioCopyPanel scenario={{ ...map, items: [item] }} config={grid} />);
        const select = screen.getByLabelText('Muro de carne');
        fireEvent.change(select, { target: { value: 'image' } });
        const file = new File(['wall'], 'muro.webp', { type: 'image/webp' });
        fireEvent.change(screen.getByLabelText(/Archivo alternativo/), { target: { files: [file] } });
        fireEvent.click(screen.getByRole('button', { name: /copiar mapa/i }));
        await screen.findByRole('link', { name: /abrir la copia/i });
        expect(global.createImageBitmap).toHaveBeenCalledWith(file);
        expect(global.fetch).toHaveBeenCalledTimes(1);
        const posted = JSON.parse(global.fetch.mock.calls[0][1].body);
        expect(posted.map.pieces).toMatchObject([{ name: 'Muro de carne', circle: false, art: 'data:image/webp;base64,ZW5jb2RlZA==' }]);
        expect(posted.map.pieces[0]).not.toHaveProperty('source');
    } finally {
        global.createImageBitmap = bitmap;
        context.mockRestore();
        toData.mockRestore();
    }
});

it('reports excluded figures separately from failed portrait reads', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'preview', key: 'secret', imported: true, pieces: 0 }) });
    const pos = { type: 'token', x: 5850, y: 5900, width: 100, height: 100 };
    render(<PatioCopyPanel scenario={{ ...map, items: [
        { ...pos, id: 'skip', name: 'Cenital', img: '/cenital.webp' },
        { ...pos, id: 'broken', name: 'Retrato ausente', portrait: '/unavailable.webp', img: '/other.webp' },
    ] }} config={grid} />);
    const bad = new File(['bad'], 'unavailable.txt', { type: 'text/plain' });
    fireEvent.change(screen.getByLabelText(/Archivo alternativo/), { target: { files: [bad] } });
    fireEvent.click(screen.getByRole('button', { name: /copiar mapa/i }));
    expect(await screen.findByRole('link', { name: /abrir la copia/i })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(/Fichas excluidas por selecci.n: 1/);
    expect(screen.getByRole('status').textContent).toContain('No se pudieron leer: Retrato ausente');
    expect(screen.getByRole('status').textContent).not.toContain('Cenital');
});
