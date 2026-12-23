// Intersección de los rayos de la cámara con discos, dados, tablillas y paños.
// El resultado vuelve al plano de interacción del Patio. Se conservan sus
// umbrales de extracción, las colisiones, el permiso de cada puesto y la red.
function crearManoOrbital({
  film,
  onPlane,
  projected,
  viewpoint,
  objects,
  openMap,
  clearCamera,
}) {
  let hand = null,
    ignoreClick = null,
    hover = '';
  const names = {
    jugador: 'Puesto de jugador',
    'dado-puesto': 'Dado del puesto',
    cajon: 'Cambiar de cajón',
    tirador: 'Equipo',
    equipo: 'Equipo',
    estuche: 'Mover estuche',
    agarre: 'Mover ficha',
    mapa: 'Cartografía',
    farol: 'Cambiar la luz (J)',
    libro: 'Libro del máster (L)',
    vida: 'Vida',
    turno: 'Pasador de turno',
    peana: 'Mover peana',
    carril: 'Ficha de la criatura',
    dadoCriatura: 'Coger dado',
    tablilla: 'Coger tablilla',
    botin: 'Coger botín',
    util: 'Mover carta',
  };
  function pointOf(e) {
    return rawBoardPoint(e.clientX, e.clientY);
  }
  function pick(p, touch = false) {
    const c = viewpoint();
    if (!c) return null;
    const floor = onPlane(p.x, p.y, 0);
    const dir = unit(onPlane(p.x, p.y, 1).vsub(floor));
    let top = null,
      overlaps;
    for (const obj of objects()) {
      let z,
        bias = 0;
      if (obj.r) {
        const { x, y, z: level, w, h } = obj.r;
        const at = onPlane(p.x, p.y, level);
        if (at.x < x || at.x > x + w || at.y < y || at.y > y + h) continue;
        z = level;
      } else if (obj.matrix) {
        const { matrix: m, point: o, dim } = obj;
        const v = vec(floor.x - o.x, floor.y - o.y, -o.z);
        let lo = -Infinity,
          hi = Infinity;
        for (let i = 0; i < 3; i++) {
          const axis = vec(m[3 * i], m[3 * i + 1], m[3 * i + 2]);
          const k = axis.dot(dir),
            offset = axis.dot(v),
            r = dim[i] / 2;
          if (Math.abs(k) < 1e-7) {
            if (Math.abs(offset) > r) {
              hi = -Infinity;
              break;
            }
          } else {
            const a = (-r - offset) / k,
              b = (r - offset) / k;
            lo = Math.max(lo, Math.min(a, b));
            hi = Math.min(hi, Math.max(a, b));
          }
        }
        if (lo > hi || !Number.isFinite(hi)) continue;
        z = hi * dir.z;
      } else {
        const o = obj.point,
          d = projected(o),
          r = obj.radius;
        if (d.k <= 0) continue;
        const sx = (p.x - d.x) / d.k,
          sy = (p.y - d.y) / d.k;
        const dy = obj.type === 'peana' ? sy / (c.q + 0.18 * c.lift) : sy;
        const u = (sx * sx + dy * dy) / (r * r);
        if (u > 1) continue;
        z = o.z + Math.sqrt(1 - u) * r * (obj.type === 'peana' ? 0.17 : dir.z);
        if (obj.type === 'peana') bias = 0.015;
      }
      if (obj.clip) {
        const point = onPlane(p.x, p.y, z),
          [left, right, back = -1000, front = 1000] = obj.clip;
        if (
          point.x < left ||
          point.x > right ||
          point.y < back ||
          point.y > front
        )
          continue;
      }
      // Si la gaveta pasa sobre un obstáculo, se toca lo que se ve en
      // ella. La cota real sigue gobernando el gesto y el orden interior.
      if (obj.clip || obj.type === 'tirador') bias += 8;
      if (obj.stack) (overlaps ??= []).push({ obj, z, bias });
      if (!top || z + bias >= top.z + top.bias) top = { obj, z, bias };
    }
    // Los volúmenes de agarre de un frasco y una carta se solapan al
    // inclinar la cámara. Distinguir las piezas por su centro visible
    // solo dentro del montón que está delante del puntero.
    if (top?.obj.stack && overlaps.length > 1) {
      const gap = ({ obj }) => {
        const q = projected(obj.point);
        return (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
      };
      let best = gap(top);
      for (const hit of overlaps) {
        if (hit.obj.stack !== top.obj.stack) continue;
        const d = gap(hit);
        if (d + 0.25 < best) {
          top = hit;
          best = d;
        }
      }
    }
    // Con la mesa completa en un teléfono el lomo puede medir menos de un
    // dedo. Ampliar el contacto sólo sobre madera libre. Las losas y cualquier
    // pieza que se vea bajo el dedo tienen prioridad.
    if (!top && touch) {
      for (const obj of objects()) {
        if (obj.type !== 'libro' && obj.type !== 'mapa' && obj.type !== 'farol')
          continue;
        const { r } = obj;
        const pos = obj.point || vec(r.x + r.w / 2, r.y + r.h / 2, r.z);
        const a = projected(pos);
        if (a.k > 0 && Math.abs(p.x - a.x) <= 22 && Math.abs(p.y - a.y) <= 22)
          return { obj, z: pos.z, bias: 0 };
      }
    }
    return top;
  }
  function pickWithQuill(p, touch = false) {
    const h = pick(p, touch);
    if (h?.obj.type === 'impacto') return h;
    const key = sendaDeCombate.tocarEnOrbita(p, touch);
    if (key) {
      const obj = objects().find(o => o.type === 'impacto' && o.key === key);
      if (obj) return {obj, z: obj.point.z};
    }
    // Ganar superficie de dedo sobre la piedra libre al alejar la cámara,
    // respetando la peana u otra pieza que quede justo bajo el contacto.
    if (touch && (!h || h.obj.type === 'tablero')) {
      let cerca, radio = 21;
      for (const o of objects()) {
        if (o.type !== 'impacto') continue;
        const q = projected(o.point), d = distance(p, q);
        if (q.k > 0 && d < radio) { cerca = o; radio = d; }
      }
      if (cerca) return {obj: cerca, z: cerca.point.z};
    }
    return h;
  }
  function worldPoint(p, hit) {
    const { obj, z } = hit;
    if (obj.r) return onPlane(p.x, p.y, z);
    if (obj.matrix) return onPlane(p.x, p.y, z);
    // En un dado el agarre cae en el centro. En una peana importa el punto
    // de contacto porque controla el balanceo y la inclinación del retrato.
    if (obj.type === 'peana') {
      const a = onPlane(p.x, p.y, obj.point.z),
        b = obj.point;
      return vec(mix(b.x, a.x, 0.75), mix(b.y, a.y, 0.75), b.z);
    }
    return vec(obj.point.x, obj.point.y, obj.point.z);
  }
  function virtual(p) {
    const b = canvas.getBoundingClientRect();
    const a = screenPoint(volumen.screen(p));
    return { x: a.x + b.left, y: a.y + b.top };
  }
  // El cuaderno captura el puntero en la propia hoja. Al abandonarla sus
  // posiciones siguen en píxeles de pantalla y aún no han pasado por send().
  function desdeCuaderno({ x, y }, z = 0) {
    if (!camaraLibre.activa || !viewpoint()) return { x, y };
    const p = rawBoardPoint(x, y);
    return virtual(onPlane(p.x, p.y, z));
  }
  function targetAt(hit, a) {
    const node = hit.obj.target;
    if (
      node === canvas ||
      !node ||
      node === drawerHandle ||
      node === $('mat-grab') ||
      hit.obj.type === 'turno'
    )
      return node || canvas;
    // Las teclas de reserva y los engastes de dado son hijos del mismo soporte.
    const child = document
      .elementsFromPoint(a.x, a.y)
      .find(
        (el) =>
          node.contains(el) &&
          el.closest(
            'button,.die-bunk,[data-gear],.life-stone,#stone-cup,#rail-dice'
          )
      );
    return child || node;
  }
  function send(e, stage, type = e.type) {
    const p = pointOf(e),
      at = stage.p;
    let client = stage.start;
    if (type !== 'pointerdown') {
      // Los destinos de una ficha se leen en la losa. Al sacarla del hueco
      // se mantiene el punto de contacto sobre el plano de origen.
      const moving = ![
        'tirador',
        'ficha',
        'estuche',
        'agarre',
        'cajon',
        'turno',
      ].includes(stage.hit.obj.type);
      const travel = distance(p, at);
      const k = moving
        ? ease(clamp((travel - 4) / Math.max(28, viewpoint().k * 0.54), 0, 1))
        : 0;
      let height = 0;
      if (moving && stage.hit.obj.type !== 'peana') {
        for (const { type, r } of objects()) {
          if (!r || !['ficha', 'estuche', 'equipo'].includes(type)) continue;
          const q = onPlane(p.x, p.y, r.z);
          if (q.x >= r.x && q.x <= r.x + r.w && q.y >= r.y && q.y <= r.y + r.h)
            height = Math.max(height, r.z);
        }
      }
      const a = onPlane(p.x, p.y, stage.z);
      const v = virtual(a);
      const u = virtual(onPlane(p.x, p.y, height));
      client = {
        x: mix(v.x + stage.dx, u.x, k),
        y: mix(v.y + stage.dy, u.y, k),
      };
    }
    const emitted = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerType: stage.pointerType,
      pointerId: stage.id,
      isPrimary: true,
      button: type === 'pointermove' ? -1 : 0,
      buttons: type === 'pointerdown' || type === 'pointermove' ? 1 : 0,
      pressure: e.pressure || 0.5,
      clientX: client.x,
      clientY: client.y,
      altKey: e.altKey,
      ctrlKey: e.ctrlKey,
      shiftKey: e.shiftKey,
      detail: 1,
    });
    let target = stage.target;
    if (type !== 'pointerdown') {
      for (const node of [
        handBar,
        canvas,
        weaponMat,
        drawerHandle,
        $('scene'),
        stage.owner,
        stage.target,
      ]) {
        if (node?.hasPointerCapture?.(stage.id)) {
          target = node;
          break;
        }
      }
    }
    // El rayo ya distingue las piezas pequeñas de una misma losa. Una
    // segunda prueba contra la carta a tamaño completo elegiría otra.
    if (type === 'pointerdown')
      emitted.piezaDelRelieve =
        stage.hit.obj.type === 'util' ? stage.hit.obj.key : null;
    if (stage.hit.obj.type === 'impacto')
      emitted.piezaGolpe = stage.hit.obj.key;
    if (stage.hit.obj.type === 'dado-puesto' || stage.hit.obj.type === 'util')
      emitted.puestoPantalla = { x: e.clientX, y: e.clientY };
    target.dispatchEvent(emitted);
    if (type === 'pointerdown') {
      stage.owner = [
        handBar,
        canvas,
        weaponMat,
        drawerHandle,
        $('scene'),
        target,
      ].find((el) => el.hasPointerCapture(stage.id));
    }
  }
  function stop(e) {
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
  }
  function start(e, h) {
    const p = pointOf(e);
    const at = worldPoint(p, h),
      a = virtual(at);
    const b = virtual(onPlane(p.x, p.y, at.z));
    const target = targetAt(h, a);
    const stage = {
      id: e.pointerId,
      pointerType: e.pointerType,
      start: a,
      p,
      hit: h,
      z: at.z,
      target,
      dx: a.x - b.x,
      dy: a.y - b.y,
      last: e,
    };
    hand = stage;
    send(e, stage);
    film.dataset.drag = 'true';
  }
  function cancel() {
    if (!hand) return;
    const prev = hand;
    hand = null;
    send(prev.last, prev, 'pointercancel');
    if (prev.owner?.hasPointerCapture(prev.id))
      prev.owner.releasePointerCapture(prev.id);
    delete film.dataset.drag;
  }
  function handle(e) {
    if (!viewpoint()) return;
    if (e.type === 'click') {
      if (ignoreClick != null && e.pointerId === ignoreClick) {
        ignoreClick = null;
        stop(e);
      }
      return;
    }
    if (hand) {
      if (hand.id !== e.pointerId) {
        if (e.type === 'pointerdown' && e.pointerType === 'touch') {
          const a = hand;
          cancel();
          clearCamera(a.id, a.p);
        }
        return;
      }
      stop(e);
      const state = hand;
      state.last = e;
      send(e, state);
      if (e.type === 'pointerup' || e.type === 'pointercancel') {
        const type = state.hit.obj.type;
        if (
          e.type === 'pointerup' &&
          (type === 'jugador' || type === 'dado-puesto') &&
          distance(pointOf(e), state.p) < 5 &&
          state.target.isConnected
        )
          state.target.click();
        ignoreClick = e.pointerId;
        hand = null;
        delete film.dataset.drag;
        film.focus({ preventScroll: true });
      }
      return;
    }
    if (e.target !== film || e.shiftKey || cajonDePaisaje.active) return;
    const mark =
      ['measure', 'ping', 'playtest-mark'].includes(direccion.instrumento()) ||
      marcasMesa.active();
    if (e.type === 'pointermove' && e.buttons === 0) {
      if (mark) {
        const q = desdeCuaderno({ x: e.clientX, y: e.clientY }, 0);
        if (direccion.herramienta())
          direccion.mover({ clientX: q.x, clientY: q.y });
        hover = null;
        film.title = '';
        return;
      }
      const o = pickWithQuill(pointOf(e))?.obj;
      dueloFisico.enfocarEnOrbita(o?.type === 'impacto' ? o.key : null);
      const title =
        o?.type === 'peana'
          ? direccion.estado?.actors?.find((a) => a.id === o.key)?.name
          : o?.type === 'cinta'
            ? cuadernoDelPatio.title(o.key)
            : o?.label ||
              names[o?.type] ||
              (o?.type?.startsWith('d') ? 'Coger ' + o.type : '');
      if (hover !== title) {
        brujulaDeMesa.follow(o?.type === 'mapa');
        hover = title;
        film.title = hover || '';
        film.dataset.pick = hover ? 'true' : 'false';
      }
      return;
    }
    if (e.type !== 'pointerdown' || !e.isPrimary || e.button !== 0) return;
    ignoreClick = null;
    let h = pickWithQuill(pointOf(e), e.pointerType === 'touch');
    if (!h) return;
    if (!$('regla-pliego').hidden) {
      stop(e);
      $('regla-cerrar').click();
      film.focus({ preventScroll: true });
      return;
    }
    if (mark) {
      const { x, y } = pointOf(e);
      const a = onPlane(x, y, 0);
      if (a.x >= 0 && a.x < view.cols && a.y >= 0 && a.y < view.rows)
        h = { obj: { type: 'tablero', r: {}, target: canvas }, z: 0 };
    }
    if (h.obj.type === 'mapa') {
      stop(e);
      openMap();
      return;
    }
    if (h.obj.type === 'farol') {
      stop(e);
      farolDeMesa.turn();
      return;
    }
    if (h.obj.type === 'libro' || h.obj.type === 'cinta') {
      stop(e);
      masterKit.open(h.obj.type === 'cinta' ? h.obj.key : undefined);
      return;
    }
    if (h.obj.type === 'tablero' && !heldDie && !direccion.herramienta?.()) {
      // La tapa sigue cerrando el carril con un toque en una losa libre.
      const pt = onPlane(pointOf(e).x, pointOf(e).y, 0);
      const screen = volumen.screen(pt),
        w = ground(screen.x, screen.y);
      if (!cartografiaDirigida.hitPiece(w) && !marcasMesa.claims(w)) {
        if (carrilCriatura.bounds()) carrilCriatura.close();
        return;
      }
    }
    stop(e);
    start(e, h);
  }
  return {
    handle,
    pick,
    cancel,
    desdeCuaderno,
    get busy() {
      return !!hand;
    },
  };
}
