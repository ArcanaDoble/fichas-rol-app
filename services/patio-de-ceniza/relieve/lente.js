// Un segundo objetivo mira la misma escena, sin la pieza que sostiene este
// puesto. No lee la escena original de la sala ni necesita leer píxeles de GL.
const lenteDeCartografo = (() => {
  const button = document.createElement('button');
  const visor = $('visor-mapa');
  const storeKey = 'velada.lupa.1';
  const modes = ['Auto', 'Al coger', 'Apagada'];
  const coarse = matchMedia('(pointer:coarse)');
  let mode = 0,
    last = null,
    available = true;
  try {
    mode = Math.max(0, modes.indexOf(localStorage.getItem(storeKey)));
  } catch {}
  button.id = 'lupa-local';
  button.type = 'button';
  button.setAttribute('aria-keyshortcuts', 'V');
  visor.querySelector('.visor-controles').append(button);
  function refresh() {
    button.textContent = 'Lupa · ' + modes[mode];
    button.title =
      'Lupa del cartógrafo · ' +
      modes[mode] +
      '. Cambiar a ' +
      modes[(mode + 1) % modes.length] +
      ' (V)';
    button.setAttribute('aria-label', button.title);
  }
  function change() {
    if (!camaraLibre.volumen || !available) return;
    mode = (mode + 1) % modes.length;
    refresh();
    visualDirty = true;
    announce('Lupa del cartógrafo · ' + modes[mode]);
    try {
      localStorage.setItem(storeKey, modes[mode]);
    } catch {}
  }
  refresh();
  button.addEventListener('click', change);
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        e.code !== 'KeyV' ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        !camaraLibre.volumen ||
        !available ||
        $('scene').inert ||
        e.target?.closest?.('input,textarea,select,[contenteditable=true]') ||
        document.querySelector('dialog[open]')
      )
        return;
      change();
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true
  );
  // El orden de llegada de una mano remota nunca decide a qué miramos.
  function target() {
    const id = peanasDirigidas.ocupada && peanasDirigidas.movimiento()?.actor;
    if (id) {
      const a = peanasDirigidas.destinos().find((b) => b.id === id);
      if (a) return { a, n: a.size || 1, key: id };
    }
    const scenery = cajonDePaisaje.puntero;
    if (scenery)
      return { a: scenery.cell, n: 1, key: 'escena', side: scenery.side };
    const tool = instrumentosDeCanto.puntero;
    if (tool) return { a: tool, n: 1, key: 'cordel' };
    if (muestrario.point) return { a: muestrario.point, n: 1, key: 'pincel' };
    const stroke = direccion.trazoDeZona();
    if (stroke?.stroke.last)
      return { a: stroke.stroke.last, n: 1, key: 'pincel' };
    return null;
  }
  function frame(c) {
    const aim = mode !== 2 && available && target();
    if (!aim) return null;
    const { a, n, key, side } = aim;
    if (!valid(a) || !valid({ x: a.x + n - 1, y: a.y + n - 1 })) return null;
    const p = volumen.mesa({ x: a.x + (n - 1) * 0.5, y: a.y + (n - 1) * 0.5 });
    // El acercamiento sigue el centro que recibirá la peana, no su animación.
    const u = p.x - c.x,
      v = p.y - c.y,
      d = v * c.rx - u * c.ry;
    const k = c.k / (1 - (d * c.lift - c.z * c.q) * (c.invD || 0));
    const x = c.cx + (u * c.rx + v * c.ry) * k;
    const y = c.cy + (d * c.q + c.z * c.lift) * k;
    if (mode === 0 && k * c.q >= (coarse.matches ? 49 : 33)) return null;
    const w = view.w,
      h = view.height;
    if (x < -15 || x > w + 15 || y < -15 || y > h + 15 || k <= 0) return null;
    let r = clamp(Math.min(w, h) * 0.188, 64, 107);
    // Fijar la lupa en un espacio estable, libre del atlas y del dedo.
    // Sólo cambia de sitio si el gesto acaba por alcanzarla.
    const atlas = $('regla-pliego');
    let right = w - 12,
      bottom = h - (w < 680 ? 71 : 25),
      top = camaraLibre.activa ? 103 : 55;
    if (!atlas.hidden && !$('regla-tablero').hidden) {
      if (atlas.offsetLeft > 138) right = Math.min(right, atlas.offsetLeft - 9);
      else bottom = Math.min(bottom, atlas.offsetTop - 9);
    }
    const left = 12;
    r = Math.min(r, (right - left) / 2, (bottom - top - 15) / 2);
    if (r < 51) return null;
    const L = left + r,
      R = right - r,
      T = top + r,
      B = bottom - r - 13;
    const rect = canvas.getBoundingClientRect();
    const cutouts = [];
    for (const id of [
      'folio-abrir',
      'md-spine',
      'regla-abrir',
      'ver-estuche',
      'farol-contacto',
    ]) {
      const el = $(id);
      if (!el || el.hidden) continue;
      const hit = el.getBoundingClientRect();
      if (
        hit.width &&
        hit.height &&
        getComputedStyle(el).visibility !== 'hidden'
      )
        cutouts.push({
          x: hit.left - rect.left,
          y: hit.top - rect.top,
          w: hit.width,
          h: hit.height,
        });
    }
    const midX = (L + R) * 0.5,
      midY = (T + B) * 0.5;
    const slots = [
      [L, T],
      [R, T],
      [L, B],
      [R, B],
      [midX, T],
      [midX, B],
      [L, midY],
      [R, midY],
    ];
    // Un destino visible en el mapa y una montura sin invadir los goznes
    // son más importantes que conservar la esquina anterior.
    const cost = ([cx, cy], i) => {
      const sep = Math.hypot(x - cx, y - cy);
      const keep = last?.key === key && last.slot === i && sep > r + 42;
      const block = cutouts.some(
        (b) =>
          Math.hypot(
            cx - clamp(cx, b.x, b.x + b.w),
            cy - clamp(cy, b.y - 8, b.y + b.h)
          ) <
          r + 3
      );
      return (
        (keep ? 5000 : 0) -
        (block ? 7000 : 0) -
        (sep < r + 36 ? 20000 : 0) +
        Math.min(sep, 2.1 * r + 56) -
        (i >= 4 && w > 500 ? 10 : 0) -
        (cy === B ? 5 : cy === midY ? 14 : 0) +
        (cx === R ? 1 : 0) +
        (i === 4 && w < 500 ? 15 : 0)
      );
    };
    let slot = 0;
    for (let i = 1; i < slots.length; i++)
      if (cost(slots[i], i) > cost(slots[slot], slot)) slot = i;
    const [cx, cy] = slots[slot];
    if (Math.hypot(cx - x, cy - y) < r + 27) return null;
    const label =
      String.fromCharCode(65 + a.x) +
      (a.y + 1) +
      (side >= 0 ? ' ' + ['N', 'E', 'S', 'O'][side] : '');
    const q = 0.925,
      lift = Math.sqrt(1 - q * q);
    const half = n * 0.888 + 0.295;
    const lens = {
      ...c,
      ...p,
      q,
      lift,
      cx: r,
      cy: r,
      k: r / half,
      invD: 0,
      halfW: half,
      halfH: half,
      eye: vec(-c.ry * lift, c.rx * lift, q),
    };
    return { cx, cy, r, key, label, lens, slot };
  }
  return {
    prepare(c) {
      last = frame(c);
      return last;
    },
    reset(ok) {
      last = null;
      available = ok;
      button.hidden = !ok;
    },
    summary: () =>
      last
        ? { casilla: last.label, x: last.cx, y: last.cy, radio: last.r }
        : null,
  };
})();

// El cristal y los anillos son un pequeño visor con su propia profundidad.
// La textura de la segunda cámara se queda en la gráfica. El papel de la
// coordenada se vuelve a entintar sólo al pasar a otra casilla.
function crearObjetivo(taller, dimension) {
  const { gl, mesh, skin, program: mesa } = taller;
  const { orb, tube, box, plane, ringPath, border } = volumen;
  const program = gl.createProgram();
  function attach(type, code) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(
    gl.VERTEX_SHADER,
    `#version 300 es
    precision highp float;
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec2 st;
    layout(location=3) in float kind;
    uniform vec4 windowFrame;
    out vec3 N;
    out vec3 local;
    out vec2 uv;
    flat out int part;
    void main(){
      local=point; N=normal; uv=st; part=int(kind+.5);
      vec2 p=point.xy*windowFrame.zw+windowFrame.xy;
      gl_Position=vec4(p.x,-p.y,-point.z,1.);
    }`
  );
  attach(
    gl.FRAGMENT_SHADER,
    `#version 300 es
    precision highp float;
    in vec3 N;
    in vec3 local;
    in vec2 uv;
    flat in int part;
    uniform sampler2D closeup;
    uniform sampler2D inscription;
    uniform vec2 hour;
    out vec4 pixel;
    void main(){
      float r=length(local.xy);
      if(part==1){
        // Una sombra de contacto sin teñir el contenido de la lente.
        vec2 shift=local.xy-vec2(.021,.060);
        float dr=length(shift);
        float tab=length(max(abs(shift-vec2(0.,.959))-vec2(.316,.053),0.));
        float a=max((1.-smoothstep(.97,1.14,dr))*.46,(1.-smoothstep(.049,.167,tab))*.34);
        pixel=vec4(.038,.023,.014,a);
        return;
      }
      vec3 L=normalize(vec3(-.49,-.77,1.));
      vec3 color=vec3(1.);
      if(part==2){
        vec2 h=local.xy/.868;
        // La superficie útil se mantiene ortográfica. Sólo el bisel
        // exterior recoge el estrecho reflejo del cristal pulido.
        float edge=smoothstep(.796,1.,length(h));
        vec2 p=h*(1.-edge*.008);
        vec3 image=texture(closeup,.5+vec2(.5,-.5)*p).rgb;
        float cap=max(0.,1.-length(h+vec2(.82,1.09))*.929);
        float light=dot(h,vec2(.44,.9))+.858;
        float ribbon=exp(-1890.*light*light)*smoothstep(.32,.97,abs(h.x));
        color=image*(1.056-.32*edge)+vec3(.027,.053,.063)*cap+
         vec3(.96,.982,1.)*(.055*cap+.175*ribbon+.057*edge);
        pixel=vec4(color,1.);
        return;
      }
      vec3 n=normalize(N);
      float diffuse=max(0.,dot(n,L));
      float s=max(0.,dot(normalize(L+vec3(0.,0.,1.)),n));
      vec2 q=local.xy;
      float enamel=.5+.5*dot(q,vec2(.51,-.85));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      float band=pow(.5+.5*cos(dot(q,vec2(.72,.67))*6.31+1.66),8.);
      if(part==3 || part==4 || part==7){
        vec3 brass=part==4?vec3(.368,.22,.117):part==7?vec3(1.,.876,.614):vec3(.82,.608,.326);
        float patina=.071*grain+.039*sin(dot(q,vec2(184.,233.)));
        float glint=.49*pow(s,32.)+1.16*pow(s,119.)+.29*band;
        color=brass*(.29+.795*diffuse+patina)+vec3(1.,.921,.73)*glint;
      }else if(part==5){
        color=vec3(.056,.179,.159)*(.94+.26*enamel+.083*grain)+vec3(.095*pow(s,72.)+.042*band);
      }else if(part==6){
        color=texture(inscription,uv).rgb;
      }else if(part==8){
        color=vec3(.155,.081,.049)*(.36+.66*diffuse);
      }
      color*=vec3(1.)+hour.x*vec3(.04,-.06,-.12)+hour.y*vec3(-.15,-.072,.061);
      pixel=vec4(color,1.);
    }`
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  const color = gl.createTexture(),
    buffer = gl.createRenderbuffer(),
    frame = gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, color);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, dimension, dimension);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
  gl.renderbufferStorage(
    gl.RENDERBUFFER,
    gl.DEPTH_COMPONENT24,
    dimension,
    dimension
  );
  gl.bindRenderbuffer(gl.RENDERBUFFER, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    color,
    0
  );
  gl.framebufferRenderbuffer(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.RENDERBUFFER,
    buffer
  );
  const complete =
    gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (!complete) throw Error('El cristal no admite una vista de detalle');
  const label = document.createElement('canvas');
  label.width = 264;
  label.height = 92;
  const g = label.getContext('2d', { alpha: false });
  const type = skin(null, () => label);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  let caption = '';
  function print(name) {
    const key = name + '/' + document.fonts.status;
    if (caption === key) return;
    caption = key;
    const bg = g.createLinearGradient(0, 0, 0, label.height);
    for (const [t, h] of [
      [0, '#aa804a'],
      [0.11, '#ebd09b'],
      [0.42, '#fff5cd'],
      [0.84, '#ddc092'],
      [1, '#856141'],
    ])
      bg.addColorStop(t, h);
    g.fillStyle = bg;
    g.fillRect(0, 0, label.width, label.height);
    g.font = 'bold 77px "Cinzel de clase",Georgia,serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fffbde';
    g.fillText(name, 132, 54, 231);
    g.fillStyle = '#352216';
    g.fillText(name, 132, 50, 231);
  }
  const lens = mesh(null, (poly) => {
    const radial = (r, t, z) => vec(Math.cos(t) * r, Math.sin(t) * r, z);
    plane(poly, [box(2.4, 2.52, 0, -1.2, -1.2)], -0.35, (p) => p, 1);
    plane(poly, [ringPath(0, 0, 0.869, 152)], -0.1, (p) => p, 2);
    // Perfil torneado con filetes rebajados, una vuelta de esmalte y una
    // banda de canto estriado. Las cifras se sientan en una caja de marfil.
    const profile = [
      [0.866, -0.095],
      [0.868, 0.002, 8],
      [0.875, 0.016, 7],
      [0.889, 0.016, 3],
      [0.893, 0.005, 4],
      [0.898, 0.008, 8],
      [0.952, 0.008, 5],
      [0.957, 0.021, 7],
      [0.969, 0.028, 3],
      [0.978, 0.023, 7],
      [0.983, 0.009, 3],
      [0.99, 0.001, 8],
      [1, -0.005, 3],
      [1, -0.061, 4],
    ];
    for (let i = 1; i < profile.length; i++) {
      const [x, z] = profile[i - 1],
        [y, w, m] = profile[i];
      for (let j = 0; j < 160; j++) {
        const a = (tau * j) / 160,
          b = (tau * (j + 1)) / 160;
        const n = (t) => radial(z - w, t, y - x);
        poly(
          [radial(x, a, z), radial(y, a, w), radial(y, b, w), radial(x, b, z)],
          [n(a), n(a), n(b), n(b)],
          null,
          m
        );
      }
    }
    for (let i = 0; i < 96; i++) {
      const a = (i * tau) / 96;
      const fat = i % 8 === 0;
      if (fat && i !== 24) {
        const path = [
          radial(0.828, a, 0.035),
          radial(0.925, a - 0.028, 0.035),
          radial(0.96, a, 0.035),
          radial(0.925, a + 0.028, 0.035),
        ];
        const h = radial(0.917, a, 0.069);
        for (let l = 0; l < 4; l++) {
          const v = path[l],
            w = path[(l + 1) % 4];
          poly(
            [v, w, h],
            w.vsub(v).cross(h.vsub(v)),
            null,
            l === 0 || l === 3 ? 7 : 3
          );
        }
      } else {
        const large = i % 2 === 0;
        tube(
          poly,
          [radial(large ? 0.913 : 0.928, a, 0.011), radial(0.946, a, 0.011)],
          large ? 0.005 : 0.0039,
          3,
          5
        );
      }
    }
    const tablet = box(0.846, 0.251, 0.061, -0.423, 0.831);
    border(
      poly,
      tablet,
      [
        [0, 0.079],
        [0.012, 0.077, 7],
        [0.022, 0.052, 3],
        [0.026, 0.03, 8],
      ],
      3
    );
    plane(poly, [tablet], 0.079, (p) => p, 5);
    for (const k of [-1, 1])
      orb(poly, vec(k * 0.352, 0.958, 0.081), 0.026, 7, 0.65);
    const ivory = box(0.612, 0.211, 0.039, -0.306, 0.851);
    border(
      poly,
      ivory,
      [
        [0, 0.089],
        [0.012, 0.088, 8],
        [0.019, 0.09, 7],
      ],
      3
    );
    plane(
      poly,
      [ivory],
      0.089,
      (p) => ({ x: (p.x + 0.306) / 0.612, y: (p.y - 0.851) / 0.211 }),
      6
    );
  });
  const locate = (n) => gl.getUniformLocation(program, n);
  const windowFrame = locate('windowFrame'),
    hour = locate('hour');
  gl.useProgram(program);
  gl.uniform1i(locate('closeup'), 0);
  gl.uniform1i(locate('inscription'), 1);
  gl.useProgram(mesa);
  function finish({ cx, cy, r, label }, c, sunset, moon) {
    const { w, height: h } = view;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, c.width, c.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    gl.uniform4f(
      windowFrame,
      (2 * cx) / w - 1,
      (2 * cy) / h - 1,
      (2 * r) / w,
      (2 * r) / h
    );
    gl.uniform2f(hour, sunset, moon);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, type);
    const old = caption;
    print(label);
    if (old !== caption)
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        g.canvas
      );
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, color);
    gl.bindVertexArray(lens.vao);
    gl.drawArrays(gl.TRIANGLES, 0, lens.count);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.useProgram(mesa);
  }
  return { frame, dimension, finish };
}
