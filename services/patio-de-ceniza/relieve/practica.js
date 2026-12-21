  // Una pluma señala el punto de agarre, también con el mapa girado.
  // El plumín queda fuera del objeto y nunca intercepta el puntero.
function plumaVelada() {
  const pen = document.createElement('div');
  pen.id = 'pluma-del-paso';
  pen.hidden = true;
  pen.setAttribute('aria-hidden', 'true');
  pen.style.cssText =
    'position:fixed;inset:0 auto auto 0;z-index:49;pointer-events:none;transform-origin:2px 41px;filter:drop-shadow(1px 2px 2px #170f08)';
  pen.innerHTML = tintaPluma();
  document.body.append(pen);
  return pen;
}

function tintaPluma(ancho=40, alto=43) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 40 43">
    <path d="M7 32Q8 20 17 11l1 5 2-8Q29 2 38 1l-4 12-6 2 4 1-7 8-7 1 4 2Q18 31 7 32Z" fill="#822d26" stroke="#f8d68b" stroke-width="1.2"/>
    <path d="M10 28L36 3l-5 9-7 3 3 2-6 5-7 2 3 2z" fill="#d96849"/>
    <path d="M2 41l6-12L32 7 12 30Z" fill="#fff3ba" stroke="#8f581e" stroke-width=".8"/>
    <path d="M6 31l5 4 3-4-5-4Z" fill="#e1ae55" stroke="#fff1ba"/>
  </svg>`;
}

// Sólo en la comparación local del Fresno. Las dos páginas conservan su propia
// cámara y su identidad. El padre sólo recibe los hitos vistos por cada una.
const practicaDoble = (() => {
  const frame = window.frameElement;
  if (
    !frame ||
    new URLSearchParams(location.search).get('practica') !== 'doble'
  )
    return null;

  function receive(table) {
    const box = table.scene.props.find((p) => p.kind === 'chest');
    const pieces = table.utiles?.items || [];
    frame.dispatchEvent(
      new CustomEvent('velada:paso', {
        detail: {
          enemy: table.actors.some((a) => a.kind === 'enemy'),
          door: table.scene.edges.some((e) => e.kind === 'door' && e.open),
          chest: !!box,
          open: !!box?.open,
          floor: pieces.filter((p) => !p.bearer).map((p) => [p.x, p.y]),
          collected: pieces.some((p) => p.bearer === 'bran'),
        },
      })
    );
  }

  const pen = plumaVelada();
  let target;
  function refresh() {
    const value = frame.dataset.pointer;
    if (value?.includes(',')) {
      const [x, y] = value.split(',').map(Number);
      target = { x, y };
    } else target = value;
    visualDirty = true;
  }
  refresh();
  new MutationObserver(refresh).observe(frame, {
    attributes: true,
    attributeFilter: ['data-pointer'],
  });
  function point(project) {
    const p =
      project &&
      target &&
      !masterKit.isOpen() &&
      (typeof target === 'string'
        ? compuertas
            .summary(target === 'chest')
            .find((gate) => gate.interactiva)?.screen
        : project(volumen.mesa(target)));
    pen.hidden = !p;
    if (!p) return;
    // Al entregar en E5, la esquina superior derecha pertenece a Bran.
    const left = target.x === 4 && target.y === 4;
    const edge = clamp(p.k * (typeof target === 'string' ? 0.13 : 0.19), 5, 23);
    const x = Math.round(p.x + (left ? -edge : edge) - 2);
    const y = Math.round(p.y - edge - 41);
    const k = clamp(p.k / 85, 0.68, 1);
    pen.style.transform = `translate(${x}px, ${y}px) scale(${left ? -k : k}, ${k})`;
  }
  return { receive, point };
})();
