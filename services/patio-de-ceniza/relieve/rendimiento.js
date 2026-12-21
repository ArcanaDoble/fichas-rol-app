// Medidas locales. La cadencia sólo cuenta imágenes de la cámara entregadas
// a WebGL en una ráfaga. En reposo el Patio no necesita repintar la mesa.
const ritmoDelPatio = (() => {
  const panel = $('visor-mapa');
  const controls = panel.querySelector('.visor-controles');
  const small = perfilDeMesa() !== 'detalle';
  const display = document.createElement('div');
  display.id = 'ritmo-local';
  display.innerHTML =
    '<button type="button" aria-pressed="false"></button><output aria-live="off"></output>';
  const switcher = display.querySelector('button');
  const reading = display.querySelector('output');
  let low = perfilDeMesa() === 'ahorro';
  let last = 0,
    count = 0,
    sum = 0,
    fps = 0,
    interval = 0;
  let pressed = 0,
    restore = 0;
  const samples = [];
  if (small) controls.append(display);
  switcher.onclick = () => {
    low = !low;
    try {
      localStorage.setItem('velada.graficos.1', low ? 'ahorro' : 'fluido');
    } catch {}
    show();
    visualDirty = true;
  };
  function show() {
    if (!small) return;
    switcher.setAttribute('aria-pressed', String(low));
    switcher.textContent = low ? 'Ahorro gráfico · Sí' : 'Ahorro gráfico · No';
    const rate = fps ? Math.round(fps) + ' fps' : 'Gira la mesa';
    const time = samples.length
      ? samples.slice().sort((a, b) => a - b)[samples.length >> 1] + ' ms'
      : '…';
    reading.textContent = rate + '  ·  Sala ' + time;
    reading.title =
      'Cadencia del último movimiento y tiempo de respuesta de la sala.';
  }
  panel.addEventListener('toggle', show);
  show();
  function response(ms) {
    if (!small || document.hidden) return;
    samples.push(Math.round(ms));
    if (samples.length > 9) samples.shift();
    if (panel.open) show();
  }
  function frame() {
    if (!small) return;
    const now = performance.now(),
      elapsed = now - last;
    last = now;
    if (elapsed > 390 || elapsed <= 0) {
      sum = count = 0;
      return;
    }
    sum += elapsed;
    count++;
    if (count >= 4 && sum >= 280) {
      fps = (1000 * count) / sum;
      interval = interval
        ? interval * 0.45 + (0.55 * sum) / count
        : sum / count;
      sum = count = 0;
      if (panel.open) show();
    }
  }
  // Reducir el coste al mover y recuperar el detalle al soltar. Una sola
  // resolución por gesto evita que el navegador reasigne el búfer cada cuadro.
  let engaged = false,
    ratio = 1;
  function fit(engine, w, h) {
    if (!engine.lean)
      return Math.min(
        2,
        Math.max(1.35, devicePixelRatio || 1),
        Math.sqrt(4400000 / (w * h))
      );
    const soft = engine.software;
    const moving = small && pressed > 0;
    if (moving && !engaged) {
      const late = interval > 40;
      ratio = soft ? 0.87 : low ? 0.86 : late ? 1 : 1.24;
    }
    engaged = moving;
    const top = moving ? ratio : soft ? 1 : low ? 1.3 : 2;
    const limit = soft ? 760000 : low ? 535000 : moving ? 685000 : 1450000;
    return Math.min(
      top,
      Math.max(1, devicePixelRatio || 1),
      Math.sqrt(limit / (w * h))
    );
  }
  if (small) {
    const contacts = new Set();
    function finish(e) {
      if (e) contacts.delete(e.pointerId);
      else contacts.clear();
      if (contacts.size || !pressed) return;
      clearTimeout(restore);
      restore = setTimeout(() => {
        if (!contacts.size) {
          pressed = 0;
          if (engaged) visualDirty = true;
        }
      }, 195);
    }
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (!e.isTrusted || panel.contains(e.target)) return;
        contacts.add(e.pointerId);
        clearTimeout(restore);
        pressed = contacts.size;
      },
      true
    );
    for (const ev of ['pointerup', 'pointercancel'])
      window.addEventListener(ev, finish, true);
    window.addEventListener('blur', () => finish());
  }
  return {
    response,
    frame,
    fit,
    get ahorro() {
      return low;
    },
  };
})();
