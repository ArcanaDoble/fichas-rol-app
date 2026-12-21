// Una sola pieza de paño durante el viaje entre el estuche, la reserva y
// Gastados. La simulación arranca al soltar. Sólo la sala cambia su uso.
const transitoDeDados = (() => {
  const arrivals = new Map(),
    returns = new Map();
  // Un dado sin tirada todavía no tiene identidad para la bandeja. La
  // misma cara vuelve por encima del labio, sin crear un resultado ficticio.
  const recoils = new Map();
  const rollFirst = 'Lanza el dado antes de dejarlo en Gastados.';
  // El rótulo de la ficha cuenta los dados que se ven sobre el paño.
  // Esta lista no se usa en los cálculos de combate de la sala.
  function resting(reserved) {
    const visible = new Set(reserved);
    if (heldDie?.kind === 'stock') visible.delete(heldDie.index);
    for (const [id, a] of arrivals)
      if (a.index != null && canKeep(id)) visible.delete(a.index);
    for (const [id, a] of returns)
      if (looseDice[a.i]?.directedId === id) visible.add(a.i);
    return [...visible];
  }
  function heading() {
    if (room?.bench) {
      updateActionHeading();
      invalidateClassFace();
    }
  }
  function unrolled(h) {
    if (!camaraLibre.volumen) return;
    reserveCloth.put(h.index, null, null, true);
    devolver(h);
    direccion.aviso(rollFirst);
  }
  function devolver(h) {
    if (camaraLibre.volumen && !reduced.matches && h.models?.[0] &&
        (h.kind === 'fresh' || room.reserved.has(h.index))) {
      const m = h.models[0];
      recoils.set(h.index, {
        t: performance.now(),
        from: { x: m.x, y: m.y, z: m.z, q: m.q.clone() },
        id: h.kind === 'stock' ? h.source.directedId : null,
        round: direccion.estado.round,
        scene: direccion.estado.scene.instance,
      });
      visualDirty = true;
    }
  }
  function rebounding(i) {
    const b = recoils.get(i);
    if (!b) return false;
    if (
      reduced.matches ||
      b.round !== direccion.estado?.round ||
      b.scene !== direccion.estado?.scene.instance ||
      (b.id ? !room.reserved.has(i) || b.id !== looseDice[i]?.directedId ||
        (heldDie?.kind === 'stock' && heldDie.index === i) : room.dice[i]?.value) ||
      performance.now() - b.t >= 330
    ) {
      recoils.delete(i);
      return false;
    }
    return true;
  }
  function nearPocket(i, pose) {
    if (!rebounding(i)) return pose;
    const { t, from } = recoils.get(i);
    const u = ease(clamp((performance.now() - t) / 330, 0, 1));
    const arc = Math.sin(Math.PI * u) * 0.27;
    return {
      x: mix(from.x, pose.x, u),
      y: mix(from.y, pose.y, u),
      z: mix(from.z, pose.z, u) + arc,
      q: from.q.slerp(pose.q, u, new C.Quaternion()),
    };
  }
  function step() {
    if (!recoils.size) return;
    for (const i of recoils.keys()) rebounding(i);
    visualDirty = true;
  }
  function begin(id, h, where, create, byEvent = false) {
    if (!camaraLibre.volumen || arrivals.has(id)) return;
    const d = h.source;
    const i = h.kind === 'stock' ? h.index : null;
    const detail = {
      s: d.sides,
      finish: d.finish,
      size: d.size,
      value: d.sides === 10 && !d.value ? 10 : d.value,
      trayX: where.x,
      trayY: where.y,
    };
    const item = create(i, detail, id);
    // Un dado de la reserva ya tiene una tirada estable. Se puede coger de
    // nuevo aunque el acuse llegue más tarde que la mano. Los préstamos
    // nuevos aún esperan a que la sala les asigne su identificador.
    item.button.disabled = i == null || byEvent;
    arrivals.set(id, {
      item,
      index: i,
      byEvent,
      socket: h.socketKey,
      scene: direccion.estado.scene.instance,
      round: direccion.estado.round,
    });
    if (i != null) heading();
    visualDirty = true;
  }
  function canKeep(id) {
    const a = arrivals.get(id);
    return (
      !!a &&
      a.scene === direccion.estado?.scene.instance &&
      a.round === direccion.estado?.round
    );
  }
  function canLift(id) {
    const a = arrivals.get(id);
    return (
      !!a &&
      !a.byEvent &&
      a.index != null &&
      canKeep(id) &&
      looseDice[a.index]?.directedId === id &&
      !returns.has(id)
    );
  }
  function bind(pieces, id, i) {
    // Cuando sale del estuche sólo se conoce el identificador de operación.
    // El servidor asigna el de tirada al aceptar el préstamo.
    if (!arrivals.size || pieces.has(id)) return;
    const roll =
      i == null
        ? direccion.estado?.rolls.find((r) => r.id === id)
        : direccion.estado?.pool[i];
    const event = i == null ? roll?.castKey : roll?.placement;
    const a = arrivals.get(event);
    if (!a?.byEvent || !canKeep(event) || pieces.get(event) !== a.item) return;
    const item = a.item;
    pieces.delete(event);
    item.id = id;
    item.landing = roll.trayX;
    item.landingY = roll.trayY;
    pieces.set(id, item);
  }
  function socketBusy(key) {
    if (!key) return false;
    for (const [id, a] of arrivals)
      if (a.socket === key && canKeep(id)) return true;
    return false;
  }
  function finish(id, accepted = true) {
    const a = arrivals.get(id);
    if (!a) return;
    arrivals.delete(id);
    a.ack?.(
      accepted &&
        a.round === direccion.estado?.round &&
        a.scene === direccion.estado?.scene.instance &&
        direccion.estado.pool[a.index]?.rollId === id &&
        direccion.estado.pool[a.index]?.use === 'spent'
    );
    a.item.button.disabled = false;
    // Un rechazo puede caer entre dos pasos de física. Devolver en el mismo
    // turno el cuerpo que sigue perteneciendo a la reserva, antes de quitar
    // su copia provisional de la cubeta y de imprimir la nueva Defensa.
    const i = a.index;
    if (
      i != null &&
      room.reserved.has(i) &&
      looseDice[i]?.directedId === id &&
      !reserveCloth.model(i) &&
      heldDie?.source !== looseDice[i]
    ) {
      reserveCloth.put(i);
    }
    // Si la sala rechazó la operación se desmonta la pieza provisional y
    // se vuelve al lugar que indique la última revisión de la partida.
    paintDieRail();
    if (a.index != null) heading();
    visualDirty = true;
  }
  function toReserve(h, point, gesture, send) {
    const i = h.index,
      id = h.source.directedId;
    if (!camaraLibre.volumen) return send();
    const local = { i, point };
    returns.set(id, local);
    reserveCloth.put(i, h.models[0], gesture);
    heading();
    visualDirty = true;
    // Si la mano ya ha hecho la vuelta, esperar sólo para escribir la
    // segunda orden. La pieza y la Defensa siguen el gesto desde este cuadro.
    const arrival = arrivals.get(id);
    const answer = arrival
      ? new Promise((resolve) => {
          arrival.ack = resolve;
        }).then((ok) => (ok ? send() : false))
      : send();
    return answer
      .then((ok) => {
        if (!ok && reserveCloth.model(i)?.id === id && !room.reserved.has(i))
          reserveCloth.remove(i);
        if (ok) reserveCloth.remember();
        return ok;
      })
      .finally(() => {
        if (returns.get(id) === local) returns.delete(id);
        heading();
        visualDirty = true;
      });
  }
  return {
    resting,
    begin,
    bind,
    finish,
    toReserve,
    unrolled,
    devolver,
    rebounding,
    nearPocket,
    step,
    socketBusy,
    pendiente: canKeep,
    haciaReserva: (id) => returns.get(id),
    puedeRecoger: canLift,
    // Durante la confirmación el dado ya ha salido del paño, aunque la
    // última revisión de la sala aún permita cogerlo en su hueco de origen.
    ocupado: (id) => returns.has(id) || (canKeep(id) && !canLift(id)) ||
      cambioDeBran.porCobrar(id) || replicaDeBran.retiene(id),
  };
})();
