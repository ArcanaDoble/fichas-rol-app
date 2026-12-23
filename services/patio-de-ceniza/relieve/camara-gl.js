// La mesa y la lupa pueden proyectar las piezas desde la fuente de luz.
function prepararMapaDeSombra(gl, depth, fbo, size) {
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, depth);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  for (const [k, v] of [
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.TEXTURE_2D,
    depth,
    0
  );
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  const ready =
    gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.activeTexture(gl.TEXTURE0);
  return ready;
}

// Segunda proyección del mismo taller. En la órbita todas las piezas comparten
// el búfer de profundidad y una única sombra direccional en coordenadas de mesa.
function crearCamaraGL(taller) {
  const { gl, u, film, models, textures, identity } = taller;
  const depth = gl.createTexture(),
    fbo = gl.createFramebuffer();
  const { software, lean, profile } = taller;
  const economico = lean;
  const savings = profile === 'ahorro';
  const maxSide = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const maxDepth = Math.min(
    maxSide,
    software || savings ? 640 : economico ? 960 : 2048
  );
  const artworkLimit = software
    ? 0
    : economico
      ? savings
        ? 900000
        : 2100000
      : navigator.deviceMemory <= 4
        ? 5200000
        : 28000000;
  const rejected = new WeakSet();
  let artwork = null;
  const raw = gl.createSampler();
  for (const [k, v] of [
    [gl.TEXTURE_COMPARE_MODE, gl.NONE],
    [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
    [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.samplerParameteri(raw, k, v);
  gl.bindSampler(2, raw);
  gl.uniform1i(u.economical, economico ? 1 : 0);
  const levels = gl.createTexture();
  const fire = gl.createTexture();
  let veining, river, gravel, stillwater, resin;
  function minerals(stone, water, slate, still, bitumen) {
    const material = (art) => {
      if (!art) return null;
      const tex = taller.skin(art, () => art);
      liveMaterials.add(tex);
      return tex;
    };
    veining = material(stone);
    river = material(water);
    gravel = material(slate);
    stillwater = material(still);
    resin = material(bitumen);
  }
  let flameVersion = -1;
  gl.activeTexture(gl.TEXTURE6);
  gl.bindTexture(gl.TEXTURE_2D, fire);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    // Esta muestra también se lee antes de que haya un primer foco de luz.
    new Uint8Array(4)
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let reliefVersion = -1,
    terrainVersion = -1,
    velaVersion = -1;
  gl.activeTexture(gl.TEXTURE4);
  gl.bindTexture(gl.TEXTURE_2D, levels);
  // La noche de velas añade una quinta franja. En el resto son cuatro.
  const noche = globalThis.velasDeMesa,
    bandas = noche ? 5 : 4;
  // Inicializar las franjas a la vez. A partir de aquí se suben sólo
  // las que hayan cambiado al mover una pieza, levantar piedra o trazar.
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA8,
    relieveLosas.stride,
    bandas * relieveLosas.stride,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array(4 * bandas * relieveLosas.stride ** 2)
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const metallic = [0.88, 0.714, 0.465],
    plain = [1, 1, 1];
  if (!prepararMapaDeSombra(gl, depth, fbo, maxDepth))
    throw Error('Mapa de sombras incompleto');
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA
  );
  gl.uniform1f(u.opening, -1000);
  gl.clearColor(0.041, 0.032, 0.029, 1);

  let list = [],
    lastPose = null,
    shadowKey = '',
    stamp = 0;
  let liveMaterials = new Set(),
    liveMeshes = new Set();
  const sheets = new Map();
  function begin() {
    lastPose = lean ? list : null;
    list = [];
    liveMaterials.clear();
    liveMeshes.clear();
  }
  // La iluminación del volumen cambia de acuerdo con la cámara. El mapa
  // de profundidad, en cambio, depende de la luz y las siluetas del mueble.
  function samePose(previous, current) {
    if (!previous || previous.length !== current.length) return false;
    for (let i = 0; i < current.length; i++) {
      const a = previous[i],
        b = current[i];
      if (a.noShadow && b.noShadow) continue;
      if (
        a.noShadow !== b.noShadow ||
        a.model !== b.model ||
        a.tex !== b.tex ||
        a.tiles !== b.tiles ||
        a.sample !== b.sample ||
        (a.clip !== b.clip &&
          (a.clip?.length !== b.clip?.length ||
            a.clip?.some((v, j) => v !== b.clip[j]))) ||
        a.point.x !== b.point.x ||
        a.point.y !== b.point.y ||
        a.point.z !== b.point.z
      )
        return false;
      if (a.basis !== b.basis)
        for (let j = 0; j < 9; j++) if (a.basis[j] !== b.basis[j]) return false;
    }
    return true;
  }
  function finish() {
    for (const [name, tex] of textures)
      if (!liveMaterials.has(tex)) {
        gl.deleteTexture(tex);
        textures.delete(name);
      }
    for (const [name, model] of models)
      if (!liveMeshes.has(model)) {
        gl.deleteBuffer(model.buffer);
        if (model.index) gl.deleteBuffer(model.index);
        gl.deleteVertexArray(model.vao);
        models.delete(name);
      }
    for (const [name, entry] of sheets)
      if (!liveMaterials.has(entry.tex)) sheets.delete(name);
    if (artwork && !textures.has(artwork)) artwork = null;
    // Las estampas transparentes se depositan sobre sus propias camas.
    list.sort((a, b) => (b.alpha ?? 1) - (a.alpha ?? 1));
    if (!samePose(lastPose, list)) stamp++;
    lastPose = null;
  }
  function location(p, b, r) {
    return {
      x: p.x + r.x * b[0] + r.y * b[3] + r.z * b[6],
      y: p.y + r.x * b[1] + r.y * b[4] + r.z * b[7],
      z: p.z + r.x * b[2] + r.y * b[5] + r.z * b[8],
      w:
        Math.abs(b[0]) * r.w +
        Math.abs(b[3]) * r.h +
        Math.abs(b[6]) * r.d +
        0.004,
      h:
        Math.abs(b[1]) * r.w +
        Math.abs(b[4]) * r.h +
        Math.abs(b[7]) * r.d +
        0.004,
      d:
        Math.abs(b[2]) * r.w +
        Math.abs(b[5]) * r.h +
        Math.abs(b[8]) * r.d +
        0.004,
    };
  }
  // El campo de la cámara y el de la luz son distintos. Un dado al otro
  // lado del encuadre aún puede proyectar sombra sobre las losas visibles.
  function outside(r, c, cast) {
    if (cast) {
      const { x, y, span } = c.light;
      return (
        Math.abs(r.x + sunX * r.z - x) > span + r.w + Math.abs(sunX) * r.d ||
        Math.abs(r.y + sunY * r.z - y) > span + r.h + Math.abs(sunY) * r.d
      );
    }
    const x = r.x - c.x,
      y = r.y - c.y,
      z = r.z - c.z;
    const along = y * c.rx - x * c.ry;
    const rx = Math.abs(c.rx),
      ry = Math.abs(c.ry);
    const span = r.h * rx + r.w * ry;
    const far = c.invD
      ? Math.max(0, 1 - ((along - span) * c.lift + (z - r.d) * c.q) * c.invD)
      : 1;
    return (
      Math.abs(x * c.rx + y * c.ry) > c.halfW * far + r.w * rx + r.h * ry ||
      Math.abs(along * c.q - z * c.lift) >
        c.halfH * far + span * c.q + r.d * c.lift
    );
  }
  let sunX = 0,
    sunY = 0;
  function add(model, tex, point, basis = identity, opt = {}) {
    liveMeshes.add(model);
    liveMaterials.add(tex);
    if (opt.stock) liveMaterials.add(opt.stock);
    if (opt.cartography) liveMaterials.add(opt.cartography);
    const item = { model, tex, point, basis, ...opt };
    // Los pliegos se proyectan después y las losas cambian de altura en la GPU.
    if (model.bounds && !item.folio && !item.rotulo) {
      item.bounds = location(item.point, item.basis, model.bounds);
      if (item.tiles) item.bounds.d += 0.65;
    }
    list.push(item);
  }
  // Mantener en la GPU algo que ahora no se ve, sin dibujarlo: lo que está
  // guardado aparece al momento cuando se saca.
  function conservar(model, ...skins) {
    if (model) liveMeshes.add(model);
    for (const tex of skins) if (tex) liveMaterials.add(tex);
  }
  // Entregar el original directamente a la GPU. Si excede los límites del
  // puesto, se usa la misma composición acotada que en el lienzo clásico.
  function nativePaper(img) {
    if (
      !img ||
      img.width * img.height > artworkLimit ||
      Math.max(img.width, img.height) > maxSide ||
      rejected.has(img)
    )
      return null;
    if (artwork === img) return textures.get(img);
    if (artwork) {
      gl.deleteTexture(textures.get(artwork));
      textures.delete(artwork);
      artwork = null;
    }
    const tex = taller.skin(img, () => img);
    if (gl.getError() !== gl.NO_ERROR) {
      rejected.add(img);
      gl.deleteTexture(tex);
      textures.delete(img);
      return null;
    }
    if (aniso)
      gl.texParameterf(
        gl.TEXTURE_2D,
        aniso.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))
      );
    artwork = img;
    return tex;
  }
  // Al cambiar de ángulo se conservan las texturas. Una revisión de la ficha
  // solo invalida los paños y huecos que dependan de esa revisión.
  function surface(id, revision, w, h, paint, detail = 2.4) {
    const compact = id === 'nogal' || id === 'taracea';
    const large = id === 'suelo' || id === 'sobreimpresion';
    const area = savings ? 425000 : large ? 1250000 : compact ? 520000 : 800000;
    const side = savings ? 1000 : large ? 1680 : 1320;
    const scale = Math.min(
      lean && Math.max(w, h) > 340 && !large ? detail * 0.82 : detail,
      Math.sqrt((lean ? area : 5100000) / Math.max(1, w * h)),
      (lean ? side : 3584) / Math.max(w, h)
    );
    const a = Math.max(2, Math.round(w * scale)),
      b = Math.max(2, Math.round(h * scale));
    const key = [id, revision, a, b].join('|');
    const old = sheets.get(id);
    if (old?.key === key) return old.tex;
    const paintSheet = () => {
      const paper = document.createElement('canvas');
      paper.width = a;
      paper.height = b;
      const ink = paper.getContext('2d', { alpha: true });
      ink.setTransform(a / w, 0, 0, b / h, 0, 0);
      paint(ink);
      return paper;
    };
    const reuse = old?.w === a && old?.h === b;
    const tex = reuse ? old.tex : taller.skin(key, paintSheet);
    if (reuse) {
      // Una estampa reutilizada puede tener un recorte de alfa distinto.
      stamp++;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        paintSheet()
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      textures.delete(old.key);
      textures.set(key, tex);
    }
    if (aniso) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameterf(
        gl.TEXTURE_2D,
        aniso.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))
      );
    }
    sheets.set(id, { key, tex, w: a, h: b });
    return tex;
  }
  function sinMano(make) {
    const from = list.length;
    make();
    for (let i = from; i < list.length; i++) list[i].enLaMano = true;
  }
  // La brújula y el cajón de Equipo se pueden superponer al relieve.
  // Conservar la profundidad interna del conjunto y la sombra en la mesa.
  function sobreDecorado(make, drawer = null) {
    const from = list.length;
    make();
    for (let i = from; i < list.length; i++) {
      list[i].toolDepth = 0.74;
      if (drawer) list[i].drawerMouth = drawer;
    }
  }
  function submit(model, first, count) {
    if (model.index)
      gl.drawElements(
        gl.TRIANGLES,
        count,
        model.indexType,
        first * model.indexBytes
      );
    else gl.drawArrays(gl.TRIANGLES, first, count);
  }
  function drawSections(model, c, cast) {
    let first = -1;
    for (const part of model.sections) {
      if (outside(part.bounds, c, cast)) {
        if (first !== -1) submit(model, first, part.first - first);
        first = -1;
      } else if (first === -1) first = part.first;
    }
    if (first !== -1) submit(model, first, model.count - first);
  }
  function pass(c, cast, stand, detail = null) {
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, cast ? null : depth);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, cast ? null : depth);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cast ? fbo : detail?.frame || null);
    gl.viewport(
      0,
      0,
      cast ? maxDepth : detail?.dimension || film.width,
      cast ? maxDepth : detail?.dimension || film.height
    );
    gl.uniform1i(u.casting, cast ? 1 : 0);
    gl.uniform1i(u.apertures, 0);
    gl.uniform1f(u.oilRim, 0);
    let rim = 0;
    gl.uniform1f(u.signal, 0);
    let signal = 0;
    gl.clear(
      cast ? gl.DEPTH_BUFFER_BIT : gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT
    );
    if (cast) gl.disable(gl.BLEND);
    else gl.enable(gl.BLEND);
    let treatment = 0;
    if (u.treatment) gl.uniform1i(u.treatment, 0);
    let dose = 0;
    gl.uniform1f(u.dose, 0);
    let lastWindows = null;
    let lastTexture = null,
      lastModel = null,
      lastStock = null,
      hasPaper = false;
    for (const m of list) {
      if (
        (cast && m.noShadow) ||
        (m.folio &&
          (!stand || !!stand.tray !== !!m.tray || (m.pin && stand.loose)))
      )
        continue;
      if (detail && (m.enLaMano || m.inHand)) continue;
      if (m.bounds && outside(m.bounds, c, cast)) continue;
      const finish = m.carved ? 1 : m.joinery ? (m.engaged ? 3 : 2) : 0;
      if (u.treatment && treatment !== finish) {
        treatment = finish;
        gl.uniform1i(u.treatment, finish);
      }
      if (lastTexture !== m.tex) {
        gl.bindTexture(gl.TEXTURE_2D, m.tex);
        lastTexture = m.tex;
      }
      if (m.stock && !cast && lastStock !== m.stock) {
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, m.stock);
        gl.activeTexture(gl.TEXTURE0);
        lastStock = m.stock;
      }
      if (!cast && m.cartography) {
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D, m.cartography);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform3fv(u.paperFrame, m.paperFrame);
        hasPaper = true;
      } else if (hasPaper) {
        gl.uniform3f(u.paperFrame, 0, 0, 0);
        hasPaper = false;
      }
      if (lastModel !== m.model) {
        gl.bindVertexArray(m.model.vao);
        lastModel = m.model;
      }
      const dial = m.rotulo?.(c);
      const local = m.inset
        ? { point: volumen.matrix(m.point, stand.recess) }
        : m;
      const point = m.folio ? stand.position(local) : dial?.point || m.point;
      gl.uniform3f(u.offset, point.x - c.x, point.y - c.y, point.z - c.z);
      gl.uniformMatrix3fv(
        u.basis,
        false,
        m.folio
          ? m.tray && m.block
            ? volumen.compose(stand.basis, m.basis)
            : m.inset
              ? volumen.compose(
                  stand.basis,
                  volumen.compose(stand.recess, m.basis)
                )
              : stand.basis
          : dial?.basis || m.basis
      );
      gl.uniform1f(
        u.liftTiles,
        m.sample ? -m.sample : m.tiles ? relieveLosas.level : 0
      );
      gl.uniform4f(
        u.clipBounds,
        m.clip?.[0] ?? -1000,
        m.clip?.[1] ?? 1000,
        m.clip?.[2] ?? -1000,
        m.clip?.[3] ?? 1000
      );
      if (!cast) {
        if (dose !== (m.dose || 0)) {
          dose = m.dose || 0;
          gl.uniform1f(u.dose, dose);
        }
        if (rim !== (m.oilRim || 0)) {
          rim = m.oilRim || 0;
          gl.uniform1f(u.oilRim, rim);
        }
        if (signal !== (m.signal || 0)) {
          signal = m.signal || 0;
          gl.uniform1f(u.signal, signal);
        }
        gl.uniform3fv(u.alloy, m.metal || (m.brass ? metallic : plain));
        gl.uniform1f(u.gem, m.finish === 'critical' ? (document.documentElement.hasAttribute('data-cantera') ? 2 : 1) : 0);
        gl.uniform1f(u.ivory, m.finish === 'ivory' ? 1 : 0);
        gl.uniform1f(u.opacity, m.alpha ?? 1);
        const windows = m.windows || null;
        if (lastWindows !== windows) {
          gl.uniform1i(u.apertures, windows ? windows.length / 4 : 0);
          if (windows) gl.uniform4fv(u.peepholes, windows);
          lastWindows = windows;
        }
      }
      if (m.gaze) gl.uniform2fv(u.gaze, m.gaze);
      // El pliego está sujeto por encima de las figuras al desplegarse.
      if (m.folio && !cast) {
        gl.uniform1f(u.convergence, stand.convergence);
        gl.depthRange(0, 0.39);
      }
      if (m.inHand && !cast) gl.depthRange(0, 0.15);
      // Testigos del editor sobre las miniaturas, por debajo del pliego.
      // Siguen la perspectiva de la pieza incluso al girar la cámara.
      // Solo desde el puesto, Equipo pasa delante del escenario. La pared
      // inferior del cajón se proyecta más abajo que su cara superior.
      // Cortar en la boca del mueble protege los rótulos incluso con zoom.
      // En órbita el canto de la ficha lo oculta por profundidad real.
      const priority =
        m.toolDepth &&
        !cast &&
        (!m.drawerMouth || (!c.invD && c.rx === 1 && c.ry === 0));
      const crop = priority && m.drawerMouth?.axis === 'up';
      if (priority) gl.depthRange(0, m.toolDepth);
      if (crop) {
        const { y, z } = m.drawerMouth.lip;
        const h = detail?.dimension || film.height;
        const line = ((y - c.y) * c.q - (z - c.z) * c.lift) / c.halfH;
        const end = clamp(Math.round((h * (1 - line)) / 2), 0, h);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, end, detail?.dimension || film.width, h - end);
      }
      // Bajo una copa translúcida solo se pinta la hoja más cercana.
      // Las capas inferiores conservan la forma, sin sumar su opacidad.
      if (m.under && !cast) {
        gl.colorMask(false, false, false, false);
        submit(m.model, 0, m.model.count);
        gl.colorMask(true, true, true, true);
      }
      if (m.bruma) gl.depthMask(false);
      if (m.model.sections) drawSections(m.model, c, cast);
      else submit(m.model, 0, m.model.count);
      if (m.bruma) gl.depthMask(true);
      if (crop) gl.disable(gl.SCISSOR_TEST);
      if ((m.folio || m.inHand || m.toolDepth) && !cast) {
        gl.uniform1f(u.convergence, c.invD || 0);
        gl.depthRange(0, 1);
      }
    }
  }
  // El rasterizador de software puede tardar varios refrescos en presentar
  // la escena. Evitar que se encolen poses viejas mientras se arrastra.
  let fence = null,
    latest = null,
    retry = false;
  function resume() {
    retry = false;
    if (latest && !film.hidden) draw(latest);
  }
  let objective = null;
  lenteDeCartografo.reset(true);
  function projection(c, dx, dy) {
    gl.uniform3f(u.eye, c.eye.x, c.eye.y, c.eye.z);
    if (u.patinaActiva) gl.uniform1i(u.patinaActiva, mallaDeCofre.patina);
    gl.uniform1f(u.convergence, c.invD || 0);
    gl.uniform3f(u.across, c.rx, c.ry, 0);
    gl.uniform2f(u.extent, c.halfW, c.halfH);
    gl.uniform3f(u.origin, c.x, c.y, c.z);
    gl.uniform3f(
      u.lightFrame,
      c.light.x - c.x - dx * c.z,
      c.light.y - c.y - dy * c.z,
      c.light.span
    );
    gl.uniform3f(u.paperFrame, 0, 0, 0);
  }
  let breezeVisible = false;
  function draw(c, ambientOnly = false) {
    if (ambientOnly && !breezeVisible) return;
    if (gl.isContextLost()) return;
    if (fence) {
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
        latest = c;
        if (!retry) {
          retry = true;
          requestAnimationFrame(resume);
        }
        return;
      }
      gl.deleteSync(fence);
      fence = null;
    }
    latest = null;
    const flames = fuegoDeMesa.sheet;
    if (flames && flameVersion !== flames.version) {
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D, fire);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        flames.width,
        flames.height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        flames.data
      );
      gl.activeTexture(gl.TEXTURE0);
      flameVersion = flames.version;
    }
    gl.uniform1i(u.hasFire, flames ? 1 : 0);
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, river || fire);
    gl.activeTexture(gl.TEXTURE8);
    gl.bindTexture(gl.TEXTURE_2D, veining || fire);
    gl.activeTexture(gl.TEXTURE9);
    gl.bindTexture(gl.TEXTURE_2D, gravel || fire);
    gl.activeTexture(gl.TEXTURE10);
    gl.bindTexture(gl.TEXTURE_2D, stillwater || fire);
    gl.activeTexture(gl.TEXTURE11);
    gl.bindTexture(gl.TEXTURE_2D, resin || fire);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform3fv(u.ripple, relieveDeZonas.wave);
    gl.uniform1f(u.driftTime, relieveDeZonas.breeze(economico, software));
    gl.uniform4f(
      u.rocks,
      veining ? 1 : 0,
      (river ? 1 : 0) +
        (gravel ? 2 : 0) +
        (stillwater ? 4 : 0) +
        (resin ? 8 : 0),
      view.portrait ? 1 : 0,
      relieveDeZonas.rose
    );
    if (terrainVersion !== relieveDeZonas.version) {
      const { stride } = relieveLosas;
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, levels);
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        stride,
        stride,
        stride * 3,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        relieveDeZonas.signal
      );
      gl.activeTexture(gl.TEXTURE0);
      terrainVersion = relieveDeZonas.version;
    }
    globalThis.centroDeMesa?.enviar(gl, u);
    if (noche) {
      if (ambientOnly) noche.temblar();
      noche.enviar(gl, u);
      if (velaVersion !== noche.version) {
        const { stride } = relieveLosas;
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, levels);
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          4 * stride,
          stride,
          stride,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          noche.banda
        );
        gl.activeTexture(gl.TEXTURE0);
        velaVersion = noche.version;
      }
    }
    if (reliefVersion !== relieveLosas.version) {
      const { stride, signal, version } = relieveLosas;
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, levels);
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        stride,
        stride,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        signal
      );
      gl.activeTexture(gl.TEXTURE0);
      reliefVersion = version;
    }
    if (film.width !== c.width) film.width = c.width;
    if (film.height !== c.height) film.height = c.height;
    gl.uniform2f(u.tableSpan, view.cols, view.rows);
    const { sunset, moon } = noche?.NOCHE || farolDeMesa.lighting;
    const anchor = farolDeMesa.home;
    const dx = 0.51 + sunset * 0.93 - moon * 1.16,
      dy = 0.43 - sunset * 0.15 + moon * 0.38;
    sunX = dx;
    sunY = dy;
    gl.uniform2f(u.sunSlope, dx, dy);
    gl.uniform2f(u.hour, sunset, moon);
    if (anchor) {
      const { p, k } = anchor;
      gl.uniform4f(u.lamp, p.x, p.y, p.z + 0.609 * k, k);
    } else gl.uniform4f(u.lamp, 0, 0, 0, 0);
    const span = c.light.span;
    projection(c, dx, dy);
    const stand = camaraLibre.pliego();
    // El estuche quieto no invalida las sombras cada vez que pasa una onda.
    const hinge = stand?.position({ point: vec(0, 0, 0) });
    const key = [
      c.light.x,
      c.light.y,
      dx,
      dy,
      span,
      stamp,
      terrainVersion,
      reliefVersion,
      velaVersion,
      c.z,
      stand
        ? [
            hinge.x,
            hinge.y,
            hinge.z,
            stand.basis,
            stand.recess,
            c.x,
            c.y,
            c.q,
            c.k,
          ]
        : 0,
    ].join('/');
    if (shadowKey !== key) {
      pass(c, true, stand);
      shadowKey = key;
    }
    pass(c, false, stand);
    ritmoDelPatio.frame();
    const scope = lenteDeCartografo.prepare(c);
    breezeVisible =
      relieveDeZonas.onCamera(c, outside) ||
      (!!scope && relieveDeZonas.onCamera(scope.lens, outside));
    if (scope) {
      try {
        objective ||= crearObjetivo(
          taller,
          software ? 184 : economico ? 288 : 416
        );
        projection(scope.lens, dx, dy);
        pass(scope.lens, false, null, objective);
        objective.finish(scope, c, sunset, moon);
      } catch (error) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.useProgram(taller.program);
        gl.activeTexture(gl.TEXTURE0);
        lenteDeCartografo.reset(false);
        console.warn('Se ha desactivado la lupa', error);
      }
    }
    if (lean) {
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    }
    // Si la GPU todavía estaba ocupada, esta cámara se dibuja desde
    // resume(). Los gestos proyectados deben acompañar a esa misma pasada.
    if (!ambientOnly) c.alDibujar?.(c);
  }
  function stats() {
    return {
      modo: software ? 'software' : profile,
      solidos: list.length,
      triangulos: list.reduce((n, m) => n + m.model.count / 3, 0),
      vertices: list.reduce((n, m) => n + m.model.vertices, 0),
      texturas: textures.size,
      mallas: models.size,
      sombra: maxDepth,
      antorchas: fuegoDeMesa.count,
      ramasVisibles: list.reduce((n, m) => n + (m.recortes || 0), 0),
      ambienteVisible: breezeVisible,
      pixeles: [film.width, film.height],
      ilustracion: artwork ? [artwork.width, artwork.height] : null,
      losas: relieveLosas.summary(),
      terrenos: relieveDeZonas.summary(),
      lupa: lenteDeCartografo.summary(),
      deslizandoDados: !!bancoDados.transition,
      aperturaEquipo: drawerProgress,
    };
  }
  return {
    ...taller,
    add,
    conservar,
    sinMano,
    sobreDecorado,
    begin,
    finish,
    surface,
    nativePaper,
    minerals,
    draw,
    stats,
    software,
    economico,
  };
}
