// La orientación de la mesa y la prueba de acabados nunca se envían
// a los demás puestos. Las piedras se cortan por casilla, no por pantalla.
function crearCanteria() {
  const search = new URLSearchParams(location.search);
  const opcion = search.get('losas');
  const muestraMandos =
    typeof troquelMandos !== 'undefined' && search.get('mandos') === 'tallados';
  const muestraMarco = !muestraMandos && search.get('marco') === 'tallado';
  const muestraLosas =
    !muestraMandos &&
    !muestraMarco &&
    ['talladas', 'originales'].includes(opcion);
  const muestraCentro =
    !muestraMarco &&
    !muestraLosas &&
    !muestraMandos &&
    globalThis.centroDeMesa?.muestra;
  const comparar =
    muestraMarco || muestraLosas || muestraMandos || muestraCentro;
  const tallarMandos =
    typeof troquelMandos !== 'undefined' && !muestraMarco && !muestraLosas;
  let active = !muestraLosas || opcion !== 'originales';
  let actual = 'original';
  const button = document.createElement('button');
  button.id = 'muestra-pizarra';
  button.type = 'button';
  button.setAttribute(
    'aria-keyshortcuts',
    muestraCentro?.anterior ? 'B Shift+B' : 'B'
  );
  button.innerHTML =
    '<svg width="26" height="24" viewBox="0 0 32 28" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"><path fill="#24180e" d="M2 12v5l14 8 14-8v-5"/><path fill="#274b43" d="m2 12 14-8 14 8-14 8Z"/><path d="M16 20v5m-6-12 5-2 2 1 4-2"/></svg><b></b><span></span>';
  function setLabel(estado, action) {
    button.title = action + ' (B)';
    if (muestraCentro?.anterior)
      button.title += ' · Volver a ' + muestraCentro.anterior + ' (Mayús+B)';
    button.setAttribute('aria-label', estado + '. ' + action);
    button.querySelector('b').textContent = estado[0];
    button.querySelector('span').textContent = estado.slice(4);
  }
  function label() {
    if (muestraCentro)
      return setLabel(muestraCentro.nombre, 'Ver ' + muestraCentro.siguiente);
    button.setAttribute('aria-pressed', String(active));
    const estado = muestraMandos
      ? active
        ? 'D · Mandos'
        : 'C · Marco'
      : muestraMarco
        ? active
          ? 'C · Marco'
          : 'B · Base'
        : active
          ? 'B · Pizarra'
          : 'A · Original';
    const action = muestraMandos
      ? active
        ? 'Ver los mandos anteriores'
        : 'Ver mandos integrados'
      : muestraMarco
        ? active
          ? 'Comparar con el marco de partida'
          : 'Ver marco tallado'
        : active
          ? 'Ver losetas originales'
          : 'Ver pizarra tallada';
    setLabel(estado, action);
  }
  function change(event) {
    if (muestraCentro) muestraCentro.alternar(event.shiftKey);
    else active = !active;
    label();
    visualDirty = true;
  }
  if (comparar) label();
  if (comparar) button.addEventListener('click', change);
  if (comparar)
    window.addEventListener('keydown', (event) => {
      if (
        button.hidden ||
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.key.toLowerCase() !== 'b' ||
        event.target.closest?.('input, textarea, select, [contenteditable]') ||
        document.querySelector('dialog[open]')
      )
        return;
      event.preventDefault();
      change(event);
    });
  const { cerca, lejos, lado } = perfilTallado;
  let rose = null,
    guia = null;
  function material(t, ill, preview, total) {
    rose = null;
    guia = null;
    actual = 'original';
    // Una ilustración de campaña cubre todo el suelo de la muestra.
    if (
      muestraCentro &&
      globalThis.centroDeMesa.terreno &&
      button.hidden !== !!ill
    )
      button.hidden = !!ill;
    // Sólo A retira la piedra. Cambiar los útiles nunca cambia el suelo.
    if (
      ill ||
      (muestraLosas && !active) ||
      (preview && !(tallarMandos && active))
    ) {
      globalThis.centroDeMesa?.retirar?.();
      return null;
    }
    if (preview) globalThis.centroDeMesa?.retirar?.();
    const art = relieveDeZonas.paper('pizarra', t);
    const name = globalThis.centroDeMesa?.mineral ?? 'rosa';
    const seal = globalThis.centroDeMesa?.terreno
      ? globalThis.centroDeMesa.terreno(t)
      : piedrasDeMesa[name] && relieveDeZonas.paper(name, t);
    if (!art || !seal) {
      actual = 'cargando';
      return null;
    }
    rose = seal;
    // Repartir la propuesta dentro del marco actual. El cristal de la
    // brújula, las dos ruedas y el punto de contacto permanecen en su sitio.
    if (preview) {
      guia = reglaDeCanto.divisiones;
      total = guia.cols * guia.rows;
    }
    actual = t.economico || total > 96 ? 'lejos' : 'cerca';
    return art;
  }
  // Todos los cortes comparten la triangulación. Duplicar sólo el anillo
  // superior, donde el mismo vértice cambia de material, y reutilizar el
  // índice en las otras 675 losas. Así evitamos reindexar al girar la rueda.
  function plantilla({ p, f }) {
    const indices = [];
    for (const [k, cara] of f.entries()) {
      const inicio = k ? 0 : p.length;
      for (let j = 2; j < cara.length; j++)
        indices.push(inicio + cara[0], inicio + cara[j - 1], inicio + cara[j]);
    }
    const cortes = p.concat(f[0].map((i) => p[i]));
    const pieza = { cortes, indices, canto: p.length };
    return globalThis.centroDeMesa?.labrar?.(pieza, f[0].length) ?? pieza;
  }
  const moldes = { cerca: plantilla(cerca), lejos: plantilla(lejos) };
  // La medida provisional reparte piedras rectangulares dentro de un marco
  // fijo. Recortar la veta a escala, respetar el grosor de la junta y
  // compensar la escala del soporte en las normales una vez por molde.
  function ajustar(cortes, { x, y }) {
    const lado = Math.max(x, y);
    const bisel = (p, s) => (s <= 1 ? p : p > 0.5 ? 1 - (1 - p) / s : p / s);
    return cortes.map(([a, b, c, nx, ny, nz, u, v]) => [
      bisel(a, x),
      bisel(b, y),
      c,
      nx / x,
      ny / y,
      nz,
      0.5 + ((u - 0.5) * x) / lado,
      0.5 + ((v - 0.5) * y) / lado,
    ]);
  }
  function lote(cols, rows, portrait, recorrer) {
    const { cortes: perfil, indices, canto, variantes } = moldes[actual];
    return {
      indexed(lean, sections) {
        const cortes = guia ? ajustar(perfil, guia) : perfil;
        const n = cols * rows;
        const vertices = new Float32Array(n * cortes.length * 9);
        const elements = new Uint16Array(n * indices.length);
        let v = 0,
          e = 0;
        const corte = (bounds) => {
          if (guia) {
            bounds.x *= guia.x;
            bounds.w *= guia.x;
            bounds.y *= guia.y;
            bounds.h *= guia.y;
          }
          sections.push({ bounds, first: e });
        };
        recorrer(
          lean,
          corte,
          (i, j) => {
            // La trama se mantiene en coordenadas del mundo al rotar el móvil.
            const x = portrait ? rows - 1 - j : i;
            const y = portrait ? cols - 1 - i : j;
            const dx = (x + 2 * Math.floor(y / lado)) % lado;
            const dy = (y + Math.floor(x / lado)) % lado;
            const turn =
              (((x * 19) ^ (y * 31) ^ ((x + 4) * (y + 3) * 7)) >>> 2) & 3;
            const forma =
              (!guia && variantes?.[turn + (portrait ? 4 : 0)]) || cortes;
            const first = v / 9;
            for (let k = 0; k < cortes.length; k++) {
              const p = forma[k];
              let a = portrait ? 1 - p[7] : p[6],
                b = portrait ? 1 - p[6] : p[7];
              if (turn & 1) {
                const u = a;
                a = 1 - b;
                b = u;
              }
              if (turn & 2) {
                a = 1 - a;
                b = 1 - b;
              }
              vertices[v++] = i + p[0];
              vertices[v++] = j + p[1];
              for (let l = 2; l < 6; l++) vertices[v++] = p[l];
              vertices[v++] = (dx + a) / lado;
              vertices[v++] = (dy + b) / lado;
              vertices[v++] = k < canto ? 12 : 11;
            }
            for (let k = 0; k < indices.length; k++)
              elements[e++] = first + indices[k];
          },
          cols,
          rows
        );
        return { elements, vertices };
      },
    };
  }
  return {
    button: comparar ? button : null,
    material,
    lote,
    get guia() {
      return guia;
    },
    get huecos() {
      return tallarMandos;
    },
    get frame() {
      return muestraMandos || (!muestraLosas && active);
    },
    get controls() {
      return tallarMandos && active;
    },
    get rose() {
      return rose;
    },
    get actual() {
      return actual;
    },
    get state() {
      return {
        opcion: this.controls
          ? 'D'
          : this.frame
            ? 'C'
            : active || muestraMarco
              ? 'B'
              : 'A',
        malla: actual,
        ...(guia ? { prueba: [guia.cols, guia.rows] } : {}),
      };
    },
  };
}
