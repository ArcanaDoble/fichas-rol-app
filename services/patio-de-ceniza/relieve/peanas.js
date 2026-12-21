// El retrato, su relieve y el metal viajan juntos. El lienzo compartido por la
// versión sin volumen nunca es la clave de una textura de WebGL.
const relievePeanas = (() => {
  const grip = new Map();
  let elapsedMs = 16;
  let settling = false;
  function step(ms) {
    elapsedMs = ms;
    if (
      settling ||
      (camaraLibre.volumen &&
        (relieveLosas.moving ||
          relieveDeZonas.moving ||
          farolDeMesa.moving ||
          compuertas.moving ||
          cajonDePaisaje.moving))
    )
      visualDirty = true;
    settling = false;
    if (camaraLibre.volumen) camaraLibre.brisa();
  }
  function pose(body, key) {
    let source = body;
    if (reduced.matches) grip.delete(key);
    else if (body.enMano || grip.has(key)) {
      // La mano suelta primero la pieza. Su inclinación se disipa mientras cae.
      const finger = body.grip || { x: 0, y: 0 };
      const gain = body.enMano ? 0.11 : 0;
      const target = oriented(
        gain * (0.7 + 3 * clamp(finger.x / view.tile, -0.42, 0.42)),
        gain * (1 + 3 * clamp(finger.y / view.tile, -0.42, 0.42))
      );
      const bias = grip.get(key) || { x: 0, y: 0 };
      const follow = 1 - Math.exp(-elapsedMs / (gain ? 45 : 72));
      bias.x = mix(bias.x, target.x, follow);
      bias.y = mix(bias.y, target.y, follow);
      if (distance(bias, target) < 0.001) Object.assign(bias, target);
      else settling = true;
      if (gain || bias.x || bias.y) grip.set(key, bias);
      else grip.delete(key);
      source = {
        ...body,
        enMano: false,
        leanX: body.leanX + bias.x,
        leanY: body.leanY + bias.y,
      };
    }
    const face = faceSpace(source);
    // La ventana de la moneda se mueve como una estampa rígida, sólo
    // mientras el usuario sostiene esta pieza. Ni ratón ni cámara en reposo.
    face.sostenida = !!(body.enMano && body.grip && !reduced.matches);
    return face;
  }
  function foco(f) {
    return [f.sostenida, f.a.z, f.b.z].join('/');
  }
  return { step, pose, foco };
})();
