// Sólo se conservan muestras de la escena actual y de la mano del máster.
// El navegador recorta el original localmente antes de compartir el trazo.
const muestrasDeSuelo = (() => {
  const sources = new Map();
  let scene,
    fabric = null,
    row,
    change,
    clear,
    picker,
    pending = 0,
    current;

  function trim(id, areas) {
    if (scene !== id) {
      scene = id;
      set(null);
    }
    const used = new Set(areas.map((a) => a.texture));
    // Al retirar la última losa desaparece también su referencia en el servidor.
    // Conservar un recorte local para que el máster pueda volver a estamparlo.
    if (fabric && !fabric.startsWith('data:') && !used.has(fabric)) {
      const source = sources.get(fabric)?.img;
      set(null);
      if (source && direccion.esMaster) {
        try {
          const sample = crop(source);
          sources.set(sample.data, { img: sample.img });
          set(sample.data);
        } catch {
          // La retirada sigue siendo válida aunque no quepa una copia local.
        }
      }
    }
    if (fabric) used.add(fabric);
    for (const [key, asset] of sources)
      if (!used.has(key)) {
        asset.control?.abort();
        sources.delete(key);
      }
  }

  function image(ref) {
    if (!ref) return null;
    let asset = sources.get(ref);
    if (!asset) {
      const control = new AbortController();
      asset = { control };
      sources.set(ref, asset);
      direccion
        .leerMapa(ref, control.signal)
        .then((img) => {
          if (sources.get(ref) !== asset) return;
          asset.img = img;
          if (!camaraLibre.volumen) utilesCanvas.refreshFloor();
          visualDirty = true;
        })
        .catch(() => {
          if (control.signal.aborted) return;
          asset.error = true;
          if (ref === fabric && change)
            change.textContent = 'Volver a elegir imagen';
        });
    }
    return asset.img;
  }

  function flat(g, z) {
    if (z.kind !== 'void' && !(z.kind === 'rect' && z.texture)) return false;
    const im = image(z.texture);
    g.save();
    if (z.hidden) g.globalAlpha *= 0.46;
    g.fillStyle = '#100e10';
    for (const [x, y] of z.cells) {
      if (im) g.drawImage(im, x, y, 1, 1);
      else if (z.kind === 'void') g.fillRect(x, y, 1, 1);
    }
    g.restore();
    return true;
  }

  function draw(t, tiles, stride, paso) {
    const groups = new Map();
    for (const [k, tile] of tiles) {
      if (tile.kind !== 6 || !tile.texture || tile.direction < 0) continue;
      if (!groups.has(tile.texture)) groups.set(tile.texture, []);
      groups.get(tile.texture).push(k);
    }
    // Una sola carga y un solo envío por imagen. UV en los ejes del mapa,
    // aun cuando el soporte gire al pasar de vertical a horizontal.
    for (const [ref, keys] of groups) {
      const im = image(ref);
      if (!im) continue;
      const model = t.mesh(
        'baldosas/' + +view.portrait + '/' + keys.join('.'),
        (poly) => {
          for (const k of keys) {
            const x = k % stride,
              y = Math.floor(k / stride);
            const cut = volumen.box(0.966, 0.966, 0.016, x + 0.017, y + 0.017);
            const uv = (p) =>
              view.portrait
                ? { x: 1 - p.y + y, y: 1 - p.x + x }
                : { x: p.x - x, y: p.y - y };
            volumen.plane(poly, [cut], 0.0015, uv, 8);
          }
        }
      );
      t.add(
        model,
        t.skin(im, () => im),
        vec(0, 0, 0),
        paso,
        { tiles: true, noShadow: true }
      );
    }
  }

  function cuts(zones, fields, mark) {
    const rest = new Set(mark.map((p) => p.join(',')));
    const next = zones.slice();
    for (let i = next.length - 1; i >= 0 && rest.size; i--) {
      const z = next[i];
      if (fields.id && z.id !== fields.id) continue;
      const cells = z.cells.filter((p) => !rest.delete(p.join(',')));
      if (cells.length !== z.cells.length) next[i] = { ...z, cells };
    }
    return next;
  }

  async function swatch(file) {
    if (
      !/^image\/(webp|png|jpe?g|avif)$/i.test(file.type) ||
      file.size > 32 * 1024 * 1024
    )
      throw Error('Usa un PNG, JPG, WebP o AVIF de hasta 32 MB.');
    const url = URL.createObjectURL(file);
    try {
      return crop(await readImage(url));
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function crop(im) {
    const side = Math.min(im.width, im.height);
    if (!side) throw Error('Imagen vacía.');
    const square = document.createElement('canvas');
    const g = square.getContext('2d', { alpha: false });
    for (const size of [512, 384, 256]) {
      square.width = square.height = Math.min(size, side);
      g.imageSmoothingQuality = 'high';
      g.fillStyle = '#3e5149';
      g.fillRect(0, 0, square.width, square.height);
      g.drawImage(
        im,
        (im.width - side) / 2,
        (im.height - side) / 2,
        side,
        side,
        0,
        0,
        square.width,
        square.height
      );
      const data = square.toDataURL('image/webp', 0.88);
      if (data.startsWith('data:image/webp;') && data.length <= 150 * 1024) {
        return { data, img: square };
      }
    }
    throw Error('Prueba una imagen más pequeña.');
  }

  function set(ref) {
    fabric = ref || null;
    pending++;
    if (!row) return;
    clear.hidden = !fabric;
    change.disabled = false;
    change.textContent = fabric ? 'Cambiar textura' : 'Cargar textura';
  }

  function mount(form, button, apply, notice, getId) {
    row = document.createElement('div');
    row.className = 'marks-actions tapiz';
    row.hidden = true;
    picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = 'image/png,image/jpeg,image/webp,image/avif';
    picker.setAttribute('aria-label', 'Imagen de una loseta');
    picker.hidden = true;
    change = button('Cargar textura', () => {
      current = getId();
      picker.click();
    });
    change.title = 'El centro de la imagen se repite en cada loseta';
    clear = button('Sin textura', () => {
      set(null);
      apply();
    });
    clear.hidden = true;
    row.append(change, clear, picker);
    form.append(row);
    picker.addEventListener('change', async () => {
      const file = picker.files[0];
      picker.value = '';
      if (!file || current !== getId() || row.hidden) return;
      const request = ++pending;
      change.disabled = true;
      change.textContent = 'Preparando…';
      try {
        const { img, data } = await swatch(file);
        if (request !== pending || current !== getId() || row.hidden) return;
        sources.set(data, { img });
        set(data);
        apply();
      } catch (e) {
        if (request === pending)
          notice(e.message || 'No se pudo leer la imagen.');
      } finally {
        if (request === pending) set(fabric);
      }
    });
  }
  return {
    mount,
    flat,
    draw,
    trim,
    cuts,
    set,
    reveal(yes) {
      if (!row) return;
      if (!yes && change.disabled) set(fabric);
      row.hidden = !yes;
    },
    get surface() {
      return image(fabric);
    },
    get texture() {
      return fabric;
    },
  };
})();
