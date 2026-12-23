// Compás de escala. Solo ofrece pasos cuadrados que caben enteros en el
// dibujo. La elección y el tamaño de la fuente se quedan en este navegador.
const escalaDelPlano = (() => {
  const box = document.createElement('div');
  box.id = 'regla-escala';
  box.role = 'group';
  box.setAttribute('aria-label', 'Escalas de la ilustración');
  box.hidden = true;
  box.innerHTML = `
    <button type="button" aria-label="Menos losetas" title="Menos losetas" data-escala="-1"><span></span></button>
    <button type="button" id="regla-cuadrar">
      <svg viewBox="0 0 32 26" aria-hidden="true" fill="none" stroke="currentColor">
        <path d="M3 4H29V22H3ZM3 10H29M3 16H29M10 4V22M16 4V22M22 4V22" stroke-width=".8"/>
        <path d="M4 13V5H12M20 21H28V13" stroke-width="2.4"/>
      </svg><span></span><b aria-live="polite"></b>
    </button>
    <button type="button" aria-label="Más losetas" title="Más losetas" data-escala="1"><span></span></button>`;
  $('regla-encaje').before(box);
  const apply = $('regla-cuadrar'),
    label = apply.querySelector('span'),
    data = apply.querySelector('b');
  let art = null,
    scene = null,
    sizes = [],
    chosen = 0,
    source = null,
    run = null;
  function scale(width, height) {
    const choices = [];
    // El remuestreo de un original grande puede redondear un píxel por eje.
    const steps = [70, 256, 140, 100, 128, 64, 50, 150, 200, 72, 32];
    for (let cols = 2; cols <= ladoMaximo; cols++) {
      const px = width / cols,
        rows = Math.round(height / px);
      if (
        rows < 2 ||
        rows > ladoMaximo ||
        Math.abs(height - px * rows) > Math.max(1.05, height / width)
      )
        continue;
      const rank = steps.findIndex((s) => Math.abs(s - px) < 0.1);
      choices.push({
        cols,
        rows,
        px,
        score: rank >= 0 ? rank : 20 + Math.abs(Math.log(px / 120)),
      });
    }
    return choices;
  }
  function same(a, b) {
    return a && b && a.cols === b.cols && a.rows === b.rows;
  }
  function render() {
    const size = sizes[chosen];
    box.hidden = !size || !scene?.background || scene.background !== art;
    if (box.hidden) return;
    const active = same(scene, size);
    const trim =
      !active && scene.fog?.some(([x, y]) => x >= size.cols || y >= size.rows);
    label.textContent = active ? 'A escala' : trim ? 'Niebla fuera' : 'Encajar';
    data.textContent = size.cols + ' × ' + size.rows;
    apply.title = trim
      ? 'Descubre el borde antes de reducir el mapa'
      : (active
          ? 'Escala actual'
          : 'Ajustar columnas y filas sin recortar el dibujo') +
        ' · ' +
        Number(size.px.toFixed(2)).toLocaleString('es-ES') +
        ' px por loseta';
    apply.setAttribute('aria-disabled', String(Boolean(active || trim)));
    for (const b of box.querySelectorAll('[data-escala]')) {
      const next = sizes[chosen + Number(b.dataset.escala)];
      b.hidden = sizes.length < 2;
      b.disabled = !next;
      if (next) b.title = next.cols + ' × ' + next.rows;
    }
  }
  function update(s) {
    scene = s;
    if (!scene?.background || scene.background !== art) {
      art = scene?.background;
      sizes = [];
      chosen = 0;
      source = null;
    }
    render();
  }
  function image(s, img, original = false) {
    if (!s?.background || !img?.width || !img?.height) return;
    if (source && source.art === s.background && !original) return;
    scene = s;
    art = s.background;
    if (original) source = { art };
    sizes = scale(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height
    );
    chosen = 0;
    for (let i = 1; i < sizes.length; i++)
      if (sizes[i].score < sizes[chosen].score) chosen = i;
    render();
  }
  box.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (
      !button ||
      button.disabled ||
      box.hidden ||
      !run ||
      scene?.background !== art
    )
      return;
    if (button.dataset.escala) {
      chosen = clamp(
        chosen + Number(button.dataset.escala),
        0,
        sizes.length - 1
      );
      render();
    } else if (
      button === apply &&
      apply.getAttribute('aria-disabled') !== 'true'
    ) {
      const { cols, rows } = sizes[chosen];
      run({ cols, rows, backgroundFit: 'contain' });
    }
  });
  function busy(message) {
    const btn = $('regla-importar');
    btn.setAttribute('aria-live', 'polite');
    btn.toggleAttribute('data-en-prensa', Boolean(message));
    btn.lastChild.nodeValue = message || 'Cargar imagen…';
  }
  async function encode(canvas, maxBytes) {
    const save = (mime, q) =>
      new Promise((resolve) => canvas.toBlob(resolve, mime, q));
    // Los fondos grandes llegan a la mesa en RGB. Evita la pasada costosa
    // de WebP antes de esa conversión y conserva la resolución si cabe.
    if (canvas.width * canvas.height > 2500000) {
      for (const q of [0.96, 0.93]) {
        const jpg = await save('image/jpeg', q);
        if (jpg && jpg.size <= maxBytes) return jpg;
      }
    }
    return save('image/webp', 0.93);
  }
  return {
    busy,
    encode,
    update,
    image,
    bind(fn) {
      run = fn;
    },
  };
})();
