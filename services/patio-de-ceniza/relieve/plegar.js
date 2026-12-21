// El mismo estuche se recoge dejando a la vista su canto. Se trasladan
// los controles originales para conservar comandos, foco y deshacer.
function cantoDeEscena(api) {
  const { panel, create, latch, undo } = api;
  const close = $('regla-cerrar');
  const home = [latch, undo, close].map((node) => ({
    node,
    parent: node.parentNode,
    next: node.nextSibling,
  }));
  const plate = create(panel, 'div', 'canto-de-escena');
  const handle = create(plate, 'button', 'escena-plegar');
  handle.setAttribute('aria-controls', 'hojas-de-carta');
  const title = create(handle, 'span', null, 'Plegar');
  const slot = create(plate, 'div', 'canto-mando');
  const action = create(slot, 'button', 'canto-accion');
  const bin = create(slot, 'div', 'canto-devolver', 'Soltar para retirar');
  let folded = false;
  function refresh() {
    if (!folded) return;
    const { name, picked, page } = api.state();
    const label = name || picked?.name || page.title;
    if (title.textContent !== label) {
      title.textContent = label;
      const hint = 'Desplegar Escena · ' + label;
      handle.title = hint;
      handle.setAttribute('aria-label', hint);
    }
    const labelAction = name
      ? 'Retirar'
      : picked
        ? 'Dejar'
        : page.id === 'plano'
          ? 'Trazar'
          : 'Muro';
    if (action.textContent !== labelAction) action.textContent = labelAction;
  }
  function fold(on, refocus = true) {
    folded = on;
    panel.toggleAttribute('data-plegado', on);
    handle.setAttribute('aria-expanded', String(!on));
    if (on) {
      slot.prepend(latch);
      plate.append(undo, close);
      refresh();
    } else {
      for (const { node, parent, next } of home)
        if (node.parentNode !== parent) parent.insertBefore(node, next);
      title.textContent = 'Plegar';
      handle.title = 'Plegar el estuche y seguir editando sobre el mapa';
      handle.setAttribute('aria-label', handle.title);
    }
    if (refocus) {
      handle.focus({ preventScroll: true });
      camaraMapa?.actualizarAtlas(true);
    }
    visualDirty = true;
  }
  fold(false, false);
  handle.addEventListener('click', () => {
    if (api.ready()) fold(!folded);
  });
  action.addEventListener('click', () => {
    if (api.ready()) api.action();
  });
  function geometry(location) {
    refresh();
    const box = location(handle);
    if (!folded) return { box };
    const side = plate.offsetWidth < plate.offsetHeight;
    return {
      box,
      side,
      slot: location(slot),
      undo: location(undo),
      bin: document.body.hasAttribute('data-escena-sujeta'),
    };
  }
  return {
    close() {
      if (folded) fold(false, false);
    },
    geometry,
    get folded() {
      return folded;
    },
    get pocket() {
      return folded ? bin : null;
    },
    focus() {
      handle.focus({ preventScroll: true });
    },
    restore() {
      if (!folded) fold(true, false);
    },
  };
}
