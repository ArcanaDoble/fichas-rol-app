// En la cámara del puesto una inclinación hacia el lector alarga el dibujo.
// El giro de muñeca se hace en el plano de la carta. Se corrige el cuerpo
// físico antes del paso del mundo, incluidos el punto de agarre y sus dados.
(() => {
  const advance = stepSlabCarry;
  stepSlabCarry = function llevarTablilla(g, dt) {
    const carry = g.carriedSlab;
    const straight =
      camaraLibre.volumen &&
      !carry.extraction &&
      !carry.model.key.startsWith('vida') &&
      dt > 0;
    advance(g, dt);
    if (!straight) return;
    const b = carry.model.body;
    const old = b.vectorToWorldFrame(carry.local);
    const swipe = tableSwipe(g.samples, g.samples.at(-1).t);
    const gain = reduced.matches
      ? 0
      : Math.exp(-13 * carry.coast) / Math.max(view.tile, 1);
    const yaw =
      clamp(swipe.vx * gain * 0.005, -0.047, 0.047) * (view.portrait ? -1 : 1);
    const blend = 1 - Math.exp(-dt * 24);
    carry.wrist = mix(carry.wrist || 0, yaw, blend);
    const turn = new C.Quaternion();
    turn.setFromEuler(0, 0, carry.wrist);
    turn.mult(carry.rotation, b.quaternion);
    const contact = b.vectorToWorldFrame(carry.local);
    const parallax = oriented(0, ((contact.z - old.z) * view.lift) / view.q);
    const speed = (1 - Math.exp(-42 * dt)) / dt;
    b.velocity.x += (old.x - contact.x + parallax.x) * speed;
    b.velocity.y += (old.y - contact.y + parallax.y) * speed;
    b.aabbNeedsUpdate = true;
  };
})();

// La bandeja acompaña a la criatura. Se apoya en la piedra y comparte
// el rectángulo de contacto del Patio incluso al girar hacia el otro lado.
const apoyoCriatura = (() => {
  const altura = 0.108;
  const ancho = (w) =>
    camaraLibre.volumen && view.cols <= 3
      ? Math.min(w, Math.max(108, view.tile - 9))
      : w;
  function ajustar(candidates, w, h) {
    if (!camaraLibre.volumen) return;
    const { tile: s, left, top, cols, rows, q, lift } = view;
    const x0 = left + 0.032 * s,
      x1 = left + (cols - 0.032) * s - w;
    const y0 = top + (0.032 * q - altura * lift) * s,
      y1 = top + ((rows - 0.032) * q - altura * lift) * s - h;
    if (x1 < x0 || y1 < y0) return;
    for (const [x, y] of candidates.slice()) {
      const a = clamp(x, x0, x1),
        b = clamp(y, y0, y1);
      if (a !== x || b !== y) candidates.push([a, b]);
    }
  }
  function coste(x, y, w, h) {
    if (!camaraLibre.volumen) return 0;
    const r = volumen.rect({ x, y, w, h }, altura);
    const left = Math.max(0, 0.026 - r.x),
      right = Math.max(0, r.x + r.w + 0.026 - view.cols);
    const top = Math.max(0, 0.026 - r.y),
      bottom = Math.max(0, r.y + r.h + 0.026 - view.rows);
    // El criterio de los demás peones se sigue evaluando en píxeles.
    // En tableros mínimos, tapar una peana tiene mayor coste que sobresalir.
    let penalty = 3 * view.tile * (left + right + view.q * (top + bottom));
    const active = direccion.estado.actors.find(
      (a) => a.id === direccion.estado.active
    );
    if (active && !active.hidden && !active.defeated) {
      const half = (active.size - 1) / 2;
      const origin = project(active.x + half, active.y + half);
      const u = view.tile * active.size;
      const dx =
        Math.min(x + w, origin.x + 0.41 * u) - Math.max(x, origin.x - 0.05 * u);
      const dy =
        Math.min(y + h, origin.y - 0.38 * u * view.q) -
        Math.max(y, origin.y - (0.43 * view.q + view.lift) * u);
      if (dx > 0 && dy > 0) penalty += Math.min(dx, dy) * 4;
    }
    return penalty;
  }
  return { altura, ancho, ajustar, coste };
})();

// Los mismos patrones que se usan para la colisión y la imprenta del Patio
// recortan las cavidades y las paredes del mueble en la vista orbital.
function crearMobiliario(t, { context, die, hit, pedestal, withDrawer }) {
  const {
    pos,
    rect,
    mesa,
    basis,
    matrix,
    spin,
    box,
    local,
    localBox3D,
    ringPath,
    plane,
    border,
    panel,
    hardware,
    tube,
    orb,
  } = volumen;
  function paper(name, sig, r, draw, quality) {
    return t.surface(
      name,
      sig,
      r.w,
      r.h,
      (g) => {
        g.translate(-r.x, -r.y);
        context(g, () => draw(g));
      },
      quality || Math.max(2.6, 2.4 / (view.deskScale || 1))
    );
  }
  function socketHoles(holders, b) {
    const holes = [];
    for (const node of holders) {
      const size = frameRect(node);
      if (size.w < 1 || size.h < 1) continue;
      if (masterPrototype) {
        const pocket = equipmentBedPocket(node);
        holes.push({
          path: local(piecePocketMouth(pocket), b),
          depth: pocket.depth,
        });
      } else
        holes.push({
          path: localBox3D(size, b, view.deskScale * 3),
          depth: 0.024,
        });
    }
    return holes;
  }
  function pull(at, length, rotation, amount, small = false) {
    const angle = Math.round(amount * 25) / 25;
    const k = small ? 0.039 : 0.03;
    const handle = spin(rotation, length);
    hardware(
      t,
      'asa/' + angle + '/' + small,
      at,
      (poly) => {
        const curve = [];
        const tilt = 0.14 + angle * 0.96;
        for (let j = 0; j <= 28; j++) {
          const a = (j * Math.PI) / 28,
            f = Math.sin(a);
          const x = -0.433 * Math.cos(a);
          const d = (small ? 0.195 : 0.246) * Math.pow(f, 0.69);
          curve.push(vec(x, d * Math.cos(tilt), 0.047 + d * Math.sin(tilt)));
        }
        tube(poly, curve, (i) => k * (i > 8 && i < 21 ? 1.19 : 1), 19, 14);
        for (const x of [-0.433, 0.433]) {
          orb(poly, vec(x, 0, 0.013), 0.087, 4, 0.48);
          orb(poly, vec(x, 0, 0.036), 0.063);
        }
      },
      { basis: handle }
    );
  }
  // El molde, la tela y el contacto del dado usan el mismo contorno.
  // El dibujo en perspectiva del Patio clásico incluía un segundo escalón.
  const lining = {
    reserva: reserveFelt,
    gastados: { lining: [100, 56, 41], wideLining: true, shadow: '#29120d' },
    reposo: { lining: [77, 63, 45], wideLining: true, shadow: '#211913' },
    descarte: { lining: [70, 42, 37], wideLining: true, shadow: '#1b0e11' },
  };
  function receiver() {
    const h = heldDie;
    if (
      !h?.latest ||
      !h.moved ||
      h.release ||
      !masterPrototype ||
      !['fresh', 'stock', 'gear', 'result', 'bank'].includes(h.kind)
    )
      return '';
    if (spentTray.hit(h.latest, h))
      return h.kind === 'fresh' ? 'sinTirar' : 'gastados';
    if (
      (h.kind === 'fresh' || h.kind === 'stock') &&
      overManualReserve(h.latest)
    )
      return 'reserva';
    return '';
  }
  function liningIn(tub, shape, depth, name, target) {
    const minX = Math.min(...shape.map((p) => p.x)),
      minY = Math.min(...shape.map((p) => p.y));
    const path = shape.map((p) => ({ x: p.x - minX, y: p.y - minY }));
    const w = Math.max(...path.map((p) => p.x)),
      h = Math.max(...path.map((p) => p.y));
    if (w < 0.1 || h < 0.08) return { path: shape, depth };
    const spent = name === 'gastados',
      stock = name === 'reserva';
    const blocked = spent && target === 'sinTirar',
      active = target === name;
    const pose = blocked ? 2 : active ? 1 : 0;
    const signature = [name, volumen.signature(path), depth, stock && tallaBran.activa].join('/');
    const p0 = vec(tub.x + minX, tub.y + minY, tub.z);
    const s = stock || spent ? 393 : 258;
    const cloth = t.surface(
      'forro-' + name,
      signature + '/' + pose,
      w * s,
      h * s,
      (g) => {
        const fiber = lining[name];
        const width = w * s,
          height = h * s;
        paintLinedFloor(
          g,
          { x: 0, y: 0, width, height },
          dyedLining(fiber),
          fiber.shadow
        );
        const n = volumen.offset(path, -Math.min(h * 0.1, 0.044));
        g.save();
        g.scale(s, s);
        const shape = () => {
          g.beginPath();
          for (const q of n) g.lineTo(q.x, q.y);
          g.closePath();
        };
        shape();
        g.lineWidth = 0.011;
        g.strokeStyle = '#140d0b4a';
        g.stroke();
        g.setLineDash([0.018, 0.014]);
        g.lineWidth = 0.004;
        g.lineCap = 'round';
        g.strokeStyle = spent ? '#dbac766b' : '#e5c1814f';
        g.stroke();
        g.restore();
        if (spent || stock) {
          g.save();
          const r = Math.min(w * 0.23, h * (spent ? 0.28 : 0.257)) * s;
          g.translate(w * 0.5 * s, h * 0.5 * s);
          g.scale(r, r);
          const mark = stock && tallaBran.activa ? tallaBran.sello() : new Path2D(
            spent
              ? 'M-.82-.23 C-.55.53 .51.6 .8-.27 C.76.27 .49.71 .03.71 C-.51.71-.82.29-.82-.23Z M0-.84 L.063-.49 L.31-.423 L.065-.36 L0-.08 L-.065-.36 L-.31-.423 L-.065-.49Z'
              : 'M0-.88 C.26-.66.43-.63.696-.688 L.625-.38 C.643.22.46.557 0 .81 C-.46.557-.643.22-.625-.38 L-.696-.688 C-.43-.63-.26-.66 0-.88Z M0-.766 Q.32-.538.578-.584 L.54-.37 Q.568.386 0 .712 Q-.568.386-.54-.37 L-.578-.584 Q-.32-.538 0-.766Z ' +
                'M0-.58 L.062-.216 L.255-.321 L.131-.13 L.433-.062 L.125.014 L.22.176 L.062.09 L0 .485 L-.062.09 L-.22.176 L-.125.014 L-.433-.062 L-.131-.13 L-.255-.321 L-.062-.216Z'
          );
          if (stock && !tallaBran.activa)
            for (const d of [-1, 1]) {
              const laurel = new Path2D(
                'M.321.81 Q.94.37.852-.49 Q.994.425.321.81Z ' +
                  'M.837-.24 Q.708-.359.797-.587 Q.859-.488.837-.24Z M.881-.088 Q.9-.316 1.107-.387 Q1.047-.166.881-.088Z ' +
                  'M.807.169 Q.684.061.752-.15 Q.847.012.807.169Z M.853.267 Q.966.05 1.18.044 Q1.043.25.853.267Z ' +
                  'M.681.463 Q.63.32.738.19 Q.79.324.681.463Z M.664.55 Q.87.411 1.04.495 Q.813.635.664.55Z'
              );
              mark.addPath(laurel, new DOMMatrix([d, 0, 0, 1, 0, 0]));
            }
          g.translate(0, 0.018);
          g.fillStyle = '#ffddb12b';
          g.fill(mark, 'evenodd');
          g.translate(0, -0.018);
          g.fillStyle = '#0c100e64';
          g.fill(mark, 'evenodd');
          g.restore();
        }
        if (pose) {
          const shade = g.createLinearGradient(0, 0, 0, height);
          shade.addColorStop(0, blocked ? '#c73e217c' : '#f6b65565');
          shade.addColorStop(0.58, blocked ? '#9d240828' : '#ffd47434');
          shade.addColorStop(1, blocked ? '#b551376a' : '#ffe99522');
          g.fillStyle = shade;
          g.fillRect(0, 0, width, height);
        }
      },
      1
    );
    const seat = t.mesh('cubeta/' + signature, (poly) => {
      const lip = stock ? 0.006 : 0.008;
      const inset = stock ? 0.011 : 0.018;
      const floor = volumen.offset(path, -inset);
      const uv = (point) => ({ x: point.x / w, y: point.y / h });
      plane(poly, [floor], -depth, uv, 8);
      border(
        poly,
        path,
        [
          [0.008, 0.0003],
          [0.005, 0.0046, 4],
          [0.001, 0.0052, stock && tallaBran.activa ? 4 : 19],
          [-0.004, 0.003, stock && tallaBran.activa ? 4 : 19],
          [-lip, -0.006, 4],
          [-lip, -0.012, 4],
        ],
        4,
        true
      );
      // El forro dobla en la pared y remata en la costura, bajo el dado.
      border(
        poly,
        path,
        [
          [-lip, -0.012],
          [-lip, -depth + 0.014],
          [-inset + 0.004, -depth + 0.003],
          [-inset, -depth],
        ],
        12,
        true,
        (point) => ({
          x: clamp(0.17 + (0.5 * point.x + 0.23 * point.y) / w, 0, 1),
          y: 0.117 - (0.065 * point.z) / depth,
        })
      );
    });
    t.add(seat, cloth, p0, undefined, { brass: true });
    return { path: shape, depth, noFloor: true, lined: true };
  }
  function railTitle(z, target) {
    const b = frameRect($('rail-name'));
    if (!b.w || !b.h) return;
    const r = rect(b, z + 0.0017);
    const name = target === 'sinTirar' ? 'Lanza primero' : 'Gastados';
    const active = target === 'gastados';
    const w = 744,
      h = Math.max(42, Math.round((w * b.h) / b.w));
    const plate = t.surface(
      'titulo-gastados',
      [name, active, h, document.fonts.status].join('/'),
      w,
      h,
      (g) => {
        g.font =
          '600 ' + Math.round(0.88 * h) + 'px "Cinzel de clase",Georgia,serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const span = Math.min(0.73 * w, g.measureText(name).width);
        for (const sign of [-1, 1]) {
          g.save();
          g.translate(w * 0.5, h * 0.48);
          g.scale(sign, 1);
          const a = span * 0.5 + 14,
            end = 0.455 * w;
          line(g, a, 0, end - 10, 0, '#1c130a', 4);
          line(g, a, -1, end - 10, -1, active ? '#ffe9a7' : '#bd935c', 1.8);
          tallerNogal.rivet(g, end, 0, 6, true);
          g.restore();
        }
        g.fillStyle = '#150c08';
        g.fillText(name, w * 0.5 + 1, h * 0.6, 0.73 * w);
        g.fillStyle =
          target === 'sinTirar' ? '#ffbf81' : active ? '#fff5b9' : '#f0d7a4';
        g.fillText(name, w * 0.5, h * 0.55, 0.73 * w);
      },
      1
    );
    const face = t.mesh('cifra-gastados', (poly) => {
      plane(poly, [box(1, 1, 0)], 0, (p) => ({ x: p.x, y: p.y }), 16);
    });
    t.add(face, plate, vec(r.x, r.y, r.z), [r.w, 0, 0, 0, r.h, 0, 0, 0, 1], {
      noShadow: true,
    });
  }
  function chest(stamp) {
    const bank = bancoDados,
      b = bank.box(),
      z = bank.height(),
      r = rect(b, z);
    const s = view.tile,
      zone = bank.trayBox(b),
      slots = bank.chestSlots(b);
    const tray = rect(zone, z - 0.008),
      bays = bank.compartments(b),
      drawers = bank.shelfHandles(b);
    const sig = stamp + '|' + bank.drawer.id;
    const skin = paper('caja', sig, b, (g) => bank.paintHousing(g, b));
    const holes = [
      { path: localBox3D(zone, b, 0.041 * s), depth: 0.162 },
      liningIn(r, localBox3D(bays.rest, b, s * 0.056), 0.088, 'reposo'),
      liningIn(r, localBox3D(bays.discard, b, s * 0.095), 0.207, 'descarte'),
    ];
    panel(t, 'estuche', r, skin, {
      depth: 0.218,
      cut: 0.052,
      bevel: 0.013,
      holes,
    });
    hit({ type: 'estuche', r, target: canvas });
    for (const [i, { family, r: panelRect }] of drawers.entries()) {
      const open = family === bank.drawer;
      const front = rect(panelRect, z + (open ? 0.019 : 0.036));
      // El tirador, la placa y la leyenda se desplazan como una sola pieza.
      const patch = t.mesh('frente/' + i + '/' + sig, (poly) => {
        const outline = box(
          front.w - 0.02,
          front.h - 0.012,
          0.032,
          0.011,
          0.008
        );
        const uv = (p) => ({
          x: (p.x + front.x - r.x) / r.w,
          y: (p.y + front.y - r.y) / r.h,
        });
        plane(poly, [outline], 0, uv, 8);
        border(
          poly,
          outline,
          [
            [0, 0],
            [0.008, -0.012],
            [0.008, -0.044],
          ],
          10,
          false,
          uv
        );
      });
      t.add(patch, skin, vec(front.x, front.y, front.z));
      pull(
        vec(
          front.x + front.w * (open ? 0.529 : 0.5),
          front.y + front.h * 0.65,
          front.z + 0.002
        ),
        front.w * 0.43,
        0,
        open ? 0.36 : 0,
        true
      );
      hit({ type: 'cajon', key: family.id, r: front, target: canvas });
    }
    const age = clamp((bank.transition?.age || 0) / 0.38, 0, 1);
    const shift = -tray.w * ease(age < 0.5 ? 2 * age : 2 - 2 * age);
    const clip = [tray.x, tray.x + tray.w];
    const bed = paper(
      'bandeja',
      sig + slots.map(({ d }) => d.value).join('/'),
      zone,
      (g) => bank.paintInsert(g, b, slots)
    );
    panel(t, 'bandeja', { ...tray, x: tray.x + shift }, bed, {
      depth: 0.119,
      cut: 0.034,
      bevel: 0.009,
      clip,
      holes: slots.map(({ p }) => ({
        path: local(p.mouth, zone),
        depth: p.depth - 0.008,
      })),
    });
    for (const slot of slots) {
      const p = bank.samplePose(slot);
      if (!p) continue;
      const point = mesa(p);
      point.x += shift;
      die(slot.d, p, slot.d.size, { clip, point });
    }
  }
  // Tirador tallado en el mismo canto que la ficha. Las curvas del patrón
  // original dan el contorno del labio y la embocadura de la media caña.
  function fingerHold(grab, edge, z, unit) {
    const u = (0.48 * unit) / view.tile;
    const at = pos(grab.x + grab.w * 0.5, edge, z);
    const v = 1 / view.q;
    const depth = Math.min((0.11 + pedestal - 0.005) / u, 35);
    const tex = t.surface(
      'agarre-nogal',
      view.deskScale,
      152,
      70,
      (g) => {
        paintJoineryStock(g, 0, 0, 152, 70);
        const veil = g.createLinearGradient(0, 0, 0, 70);
        for (const [a, col] of [
          [0, '#deb6837d'],
          [0.11, '#aa774621'],
          [0.44, '#341d0c45'],
          [0.58, '#160d0944'],
          [0.88, '#0e0806a8'],
          [1, '#190e0788'],
        ])
          veil.addColorStop(a, col);
        g.fillStyle = veil;
        g.fillRect(0, 0, 152, 70);
      },
      3.8
    );
    const model = t.mesh('media-caña/' + [v, depth].join('/'), (poly) => {
      const trace = (start, parts) => {
        let [x, y] = start;
        const path = [{ x, y: y * v }];
        for (const [ax, ay, bx, by, cx, cy] of parts) {
          for (let j = 1; j <= 12; j++) {
            const l = j / 12,
              k = 1 - l;
            const curve = (a, b, c, d) =>
              k * k * k * a +
              3 * k * k * l * b +
              3 * k * l * l * c +
              l * l * l * d;
            path.push({ x: curve(x, ax, bx, cx), y: curve(y, ay, by, cy) * v });
          }
          x = cx;
          y = cy;
        }
        return path;
      };
      const shoulder = trace(
        [-50, 1],
        [
          [-40, -1, -39, -17, -24, -17],
          [-10, -18, 10, -18, 24, -17],
          [39, -17, 40, -1, 50, 1],
        ]
      );
      shoulder.push({ x: 50, y: 3 * v }, { x: -50, y: 3 * v });
      const mouth = trace(
        [-33, -3],
        [
          [-28, -12, -15, -12, 0, -12],
          [15, -12, 28, -12, 33, -3],
          [19, -1.7, -19, -1.7, -33, -3],
        ]
      );
      mouth.pop();
      const uv = (p) => ({
        x: (p.x + 56) / 112,
        y: clamp((20 + p.y / v - 2 * (p.z - 1.6)) / 44, 0.01, 0.98),
      });
      const wall = (p) => ({
        x: (p.x + 60) / 120,
        y: clamp(0.27 - (p.z / depth) * 0.73, 0.04, 0.94),
      });
      plane(poly, [shoulder, mouth], 1.6, uv, 9);
      border(
        poly,
        shoulder,
        [
          [0, 1.6],
          [1.35, 0.8, 13],
          [1.86, -1],
          [1.86, -depth + 1],
          [0.64, -depth],
        ],
        10,
        false,
        wall
      );
      border(
        poly,
        mouth,
        [
          [0, 1.6],
          [-0.93, 1.04, 13],
          [-1.42, 0.22],
          [-2.25, -3.3],
          [-3.9, -6.8],
        ],
        10,
        true,
        uv
      );
      plane(poly, [volumen.offset(mouth, -3.9)], -6.8, uv, 10);
      plane(poly, [shoulder], -depth, wall, 10, vec(0, 0, -1));
    });
    t.add(model, tex, at, spin(0, u));
  }
  function sheet(items, reserve, stamp) {
    const b = frameRect(weaponMat),
      z = frameSurfaceHeight(),
      unit = view.deskScale || 1;
    const apron = masterPrototype ? frameLayout.apron : 0;
    const whole = { ...b, h: b.h + apron },
      r = rect(whole, z);
    const outline = classFrameOutline(b, unit),
      profile = local(outline, b);
    if (tallaBran.activa) {
      cambioDeBran.actualizar();
      defensaDeBran.actualizar();
    }
    const revision = [
      stamp,
      frameDirt,
      tallaBran.firma(),
      tallaBran.activa && tallaBran.curacion.pendientes(),
      Math.round(turnLatchPosition() * 72),
      document.fonts.status,
    ].join('|');
    const skin = paper('ficha', revision, whole, (g) => {
      const prior = portraitWindow;
      try {
        paintClassSurface(g, b, outline);
        g.save();
        g.globalCompositeOperation = 'destination-over';
        printPortraitUnderFrame(b);
        g.restore();
        paintDrawerMouth(b, unit);
        if (!masterPrototype) paintClassPurse();
        paintTurnLatch();
        if (tallaBran.activa) tallaBran.grabado(g,b,unit,outline);
      } finally {
        portraitWindow = prior;
      }
    });
    const holders = Object.values(matZones).flatMap((m) =>
      masterPrototype
        ? equipmentBeds(m)
        : m.querySelector('[data-gear="greatsword"]')
          ? [m]
          : [...m.querySelectorAll('.empty-hand')]
    );
    const holes = socketHoles(holders, b);
    const target = receiver();
    const bed = reserveBed();
    if (bed?.mouth?.length)
      holes.push(
        liningIn(r, local(bed.mouth, b), bed.depth, 'reserva', target)
      );
    if (masterPrototype) {
      const seen = new Set();
      for (const holder of lifeSeats) {
        const a = lifePocketBox({ holder });
        const key = Math.round(a.x);
        if (seen.has(key) || a.w < 1 || a.h < 1) continue;
        seen.add(key);
        holes.push({
          path: local(lifePocketMouth({ holder }), b),
          depth: slabSizes.vida[2],
        });
      }
      for (const column of [0, 1])
        holes.push({
          path: local(lifePocketMouth({ holder: $('stone-cup'), column }), b),
          depth: lostLifeDepth,
        });
      const well = frameRect($('rail-dice'));
      if (well.w > 1 && well.h > 1) {
        holes.push(
          liningIn(
            r,
            local(spentTray.mouth(well), b),
            spentTray.depth,
            'gastados',
            target
          )
        );
        railTitle(z, target);
        const offset = pos(well.x, well.y, z);
        for (const d of spentTray.visible(well)) {
          const p = d.body.position;
          let point = vec(
            offset.x + p.x,
            offset.y + p.y,
            z - spentTray.depth + p.z
          );
          let q = d.body.quaternion;
          if (d.flight) {
            const { start, t, duration } = d.flight,
              u = ease(clamp(t / duration, 0, 1));
            const from = mesa(start);
            const arc = reduced.matches
              ? 0
              : Math.sin(Math.PI * u) *
                Math.min(0.37, distance(from, point) * 0.19);
            point = vec(
              mix(from.x, point.x, u),
              mix(from.y, point.y, u),
              mix(from.z, point.z, u) + arc
            );
            q = start.q.slerp(q, u, new C.Quaternion());
          }
          const left =
            clamp(
              ((p.x * view.tile) / well.w) * 100 - 100 / 6,
              0,
              200 / 3
            ).toFixed(1) + '%';
          if (d.button.style.left !== left) d.button.style.left = left;
          die(d, { q }, d.size, {
            point,
            direct: true,
            target: $('rail-dice'),
            passive: !!d.flight || d.button.disabled,
          });
        }
      }
    }
    if (tallaBran.activa) tallaBran.huecos(holes,b);
    panel(t, 'ficha', r, skin, {
      path: profile,
      depth: 0.11 + pedestal,
      bevel: 0.011,
      holes,
    });
    hit({ type: 'ficha', r: { ...rect(b, z) }, target: weaponMat });
    for (const { index, item, pose } of reserve || []) {
      if (cambioDeBran.porCobrar(looseDice[index]?.directedId)) continue;
      die(item, transitoDeDados.nearPocket(index, pose), item.size, {
        target: weaponMat,
      });
    }
    const grab = frameRect($('mat-grab'));
    if (grab.w > 1 && grab.h > 1) {
      const r = rect(grab, z + 0.005);
      if (masterPrototype) fingerHold(grab, b.y, z, unit);
      else {
        const tex = paper('agarre', revision, grab, () =>
          paintClassCarryStrap(frameRect($('mat-grab').querySelector('svg')))
        );
        panel(t, 'agarre', r, tex, { depth: 0, kind: 13 });
      }
      hit({ type: 'agarre', r, target: $('mat-grab') });
    }
    latch(z, unit, revision);
    if (tallaBran.activa) {
      tallaBran.montar({t, b, z, unit, hit, paper, die});
      replicaDeBran.montar(t,die);
      cambioDeBran.enVuelo(die);
    }
    withDrawer(() => equipment(z, unit, revision));
    return r;
  }
  function latch(z, unit, sig) {
    const button = $('end-turn').hidden ? $('again') : $('end-turn');
    if (button.hidden || !weaponMat.contains(button)) return;
    const b = frameRect(button);
    if (b.w < 1 || b.h < 3) return;
    const m = latchGeometry(b.w, b.h, unit);
    if (masterPrototype && m.travel >= 1) {
      const fraction = button === $('again') ? 0 : turnLatchPosition();
      const p = {
        x:
          b.x + (b.w - m.w) * 0.5 + m.inset + m.h * 0.035 + fraction * m.travel,
        y:
          b.y +
          (b.h - m.h) * 0.5 +
          m.h * (0.145 + (turnLatch.hold ? 0.023 : 0)),
        w: m.bolt,
        h: m.h * 0.31,
      };
      const tex = paper('pasador', sig, p, () => paintTurnLatch(), 4);
      panel(t, 'pasador', rect(p, z + 0.016), tex, {
        cut: 0.015,
        depth: 0.024,
        bevel: 0.004,
      });
    }
    hit({ type: 'turno', r: rect(b, z + 0.02), target: button });
  }
  function equipment(z, unit, revision) {
    const door = frameRect(drawerHandle.parentElement),
      grip = frameRect(drawerHandle),
      boxRect = frameRect(drawer);
    const axis = drawer.dataset.axis;
    const h = z - 0.04;
    if (!drawerLeaf.hidden && drawerProgress > 0.001) {
      const r = frameRect(drawerLeaf),
        leaf = rect(r, h);
      const tray = paper('equipo', revision, r, (g) => {
        paintDrawerSurface(g, r);
        if (tallaBran.activa) tallaBran.rotularEquipo(g, unit);
      });
      const holders = [...drawerLeaf.querySelectorAll('[data-slot]')];
      const holes = socketHoles(holders, r);
      panel(t, 'equipo', leaf, tray, {
        depth: 0.062 + pedestal,
        bevel: 0.006,
        holes,
      });
      hit({ type: 'equipo', r: leaf, target: drawerLeaf });
    }
    if (!door.w || !door.h) return;
    const parts = drawerFrontGeometry(door, grip, unit),
      vertical = axis !== 'up';
    const outline = [...parts.top, ...parts.bottom].map(parts.toTable);
    const rot = vertical ? (axis === 'right' ? Math.PI / 2 : -Math.PI / 2) : 0;
    const label = drawerHandle.querySelector('.drawer-name');
    const font =
      '600 ' +
      parseFloat(getComputedStyle(label).fontSize) * unit +
      'px "Cinzel de clase",Georgia,serif';
    const length = vertical ? grip.h : grip.w;
    const name = label.textContent,
      space = length * 0.035;
    const width = length * 0.31;
    const x = grip.x + grip.w / 2,
      y = grip.y + grip.h / 2;
    const pp = rect(door, h + 0.004);
    const tex = paper(
      'frente',
      revision + axis,
      door,
      (g) => {
        const mask = drawerOpaqueMask;
        try {
          paintDrawerFront(g, door, grip, unit, boxRect);
        } finally {
          drawerOpaqueMask = mask;
        }
        g.translate(x, y);
        g.rotate(rot);
        g.font = font;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillStyle = '#ffdfa1';
        g.fillText(name, -width * 0.04 + space, unit, length * 0.44);
      },
      Math.max(4, 3 / unit)
    );
    panel(t, 'frente', pp, tex, {
      depth: 0.063 + pedestal,
      path: local(outline, door),
      bevel: 0.002,
    });
    const shift = -length * 0.218,
      offset = -width * 0.082;
    const point = pos(
      x + shift * Math.cos(rot) - offset * Math.sin(rot),
      y + shift * Math.sin(rot) + offset * Math.cos(rot),
      h + 0.009
    );
    pull(
      point,
      width / view.tile / (vertical ? view.q : 1),
      rot,
      drawerStrapElevation(performance.now())
    );
    hit({ type: 'tirador', r: rect(grip, h + 0.02), target: drawerHandle });
  }

  function card(piece) {
    const id = piece.key,
      body = piece.body;
    if (!body) return;
    const life = id.startsWith('vida');
    const [w, h, d] = piece.dim;
    const m = basis(body.quaternion, 1, true),
      at = mesa(body.position);
    const enCaida = life && typeof dueloFisico !== 'undefined' && dueloFisico.corazon(id,at,m,piece.dim);
    if (life && tallaBran.activa && !enCaida) tallaBran.curacion.devolver(id, at);
    const alzar = tallaBran.activa
      ? life ? defensaDeBran.relieve(id) : cambioDeBran.relieve(id)
      : 0;
    if (alzar) at.z += alzar;
    const center =
      tablePieces.has(id) && !body.tableSupport?.body?.sheetName && at.z < d
        ? relieveLosas.contact(at)
        : at;
    if (tallaBran.activa && inventoryKeys.includes(id)) {
      if (!tablePieces.has(id) && benchGrip?.carriedSlab?.model !== piece) return;
      const target = fittedPieces[id] || canvas;
      tallaBran.enMesa(t, id, center, m, d);
      hit({type:'tablilla',key:id,point:center,matrix:m,dim:piece.dim,target});
      return;
    }
    const base = center.vadd(matrix(vec(-w / 2, -h / 2, d / 2), m));
    const r = { x: base.x, y: base.y, z: base.z, w, h };
    const texId = life ? 'vida' : id;
    const W = w * 394,
      H = h * 394 * view.q;
    const art = t.surface(
      'tablilla/' + texId,
      [
        view.q,
        masterPrototype,
        fittedPieces[id]?.inscription?.textContent,
      ].join('/'),
      W,
      H,
      (g) => {
        paintTabletSurface(
          g,
          piece,
          [
            { x: 0, y: 0 },
            { x: W, y: 0 },
            { x: W, y: H },
            { x: 0, y: H },
          ],
          true
        );
      },
      1.2
    );
    const target = fittedPieces[id] || lifeNodes[Number(id.slice(4))] || canvas;
    const holes = [];
    if (!life && fittedGear[id]?.count)
      for (let i = 0; i < gearSocketCount(id); i++) {
        const a = socketMount(piece, i);
        const path = pocketOutline(a.sides).map((v) => {
          const p = a.face.vmult(vec(v.x * a.size, v.y * a.size, 0));
          return {
            x: a.u * w + p.x,
            y: a.v * h + (view.portrait ? -p.y : p.y),
          };
        });
        holes.push({ path, depth: a.inset });
        if (!filledGearSocket(id, i)) continue;
        const q = body.quaternion.mult(a.orientation);
        const p = body.pointToWorldFrame(a.local);
        die(a, { ...p, z:p.z+alzar, q }, a.size, { target });
      }
    const sideTex = life ? t.skin(lifeSeal, () => lifeSeal) : undefined;
    const reverse = life ? lifeSeal : cachedTablet(id, W, H, false);
    const backTex = t.skin(reverse, () => reverse);
    panel(t, texId, r, art, {
      depth: d,
      cut: life ? 0.012 : tabletCorner,
      kind: 8,
      backTex,
      sideTex,
      holes,
      basis: m,
      bevel: life ? 0.004 : 0.006,
    });
    if (!enCaida) hit({
      type: life ? 'vida' : 'tablilla',
      key: id,
      point: center,
      matrix: m,
      dim: piece.dim,
      target,
    });
  }
  // El carril aparece al tocar una criatura. Las leyendas, los dados
  // engastados y el enlace a la ficha comparten el plano de contacto.
  function creature() {
    const bank = carrilCriatura,
      face = bank.bounds();
    if (!face || !bank.acabados) return;
    const { x, y, w, h, s, a, modes } = face;
    const size = (s * 0.365) / view.tile;
    const z = apoyoCriatura.altura,
      r = rect(face, z);
    const signature = [
      a.id,
      a.name,
      w,
      h,
      s,
      view.tile,
      view.q,
      document.fonts.status,
      JSON.stringify(modes),
    ].join('/');
    const art = paper('carril', signature, face, () => bank.draw(), 3.4);
    const wells = [],
      dice = [];
    const hold = bank.tomado;
    for (const [i, d] of modes.entries()) {
      const cx = x + s * 0.54,
        cy = y + 24 + (i + 0.5) * s;
      const path = ringPath(
        (cx - x) / view.tile,
        (cy - y + 1) / (view.tile * view.q),
        size,
        40
      );
      const depth = Math.min(0.058, size * 0.22);
      wells.push({ path, depth });
      if (hold?.mode === i) continue;
      const q = dockedAttitude(
        d.sides,
        d.sides === 10 ? 0 : d.sides,
        view.portrait
      );
      const m = { sides: d.sides, finish: bank.acabados[d.sides], size };
      const rise = Math.max(0.006, restingHeight(m, q) - depth);
      const point = pos(cx, cy, z + rise);
      dice.push({ m, q, point });
    }
    panel(t, 'carril', r, art, {
      depth: z,
      cut: 5 / view.tile,
      bevel: 0.007,
      holes: wells,
    });
    hit({ type: 'carril', key: a.id, r, target: canvas });
    for (const { m, q, point } of dice) {
      die(m, { q }, size, { point, passive: true });
      hit({
        type: 'dadoCriatura',
        key: a.id,
        point,
        radius: size,
        target: canvas,
      });
    }
    if (hold) {
      const m = hold.model,
        p = mesa(m);
      const extra = z - Math.min(0.058, size * 0.22);
      const point = vec(p.x, p.y + (extra * view.lift) / view.q, p.z + extra);
      die(m, m, m.size, { point, passive: true });
    }
  }
  return { sheet, card, chest, creature };
}
