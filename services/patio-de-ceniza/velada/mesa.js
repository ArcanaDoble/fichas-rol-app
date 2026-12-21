import * as T from './three.module.min.js';
import * as art from './taller.js';
import { roll, die, pose, grades, radius, finishes } from './dados.js';
import { Sala, uid, clack, enableSound } from './sala.js';

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]
  );
const icons = {
  users:
    'M3 21v-2a6 6 0 0 1 12 0v2 M9 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8 M17 4q6 4 0 7 M17 14q5 1 5 7',
  book: 'M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15 M6 9l2 .5M16 9.5l2-.5',
  audio: 'M3 9h4l5-5v16l-5-5H3z M16 9q3 3 0 6 M19 6q6 6 0 12',
  mute: 'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m-6 0 6-6',
  full: 'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
  closer: 'M5 12h14M12 5v14',
  farther: 'M5 12h14',
  home: 'M2 8V3h5 M17 3h5v5 M22 16v5h-5 M7 21H2v-5 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  tilt: 'M2 16l5-10h10l5 10zM3 20h18 M12 9v4',
  case: 'M12 2 22 8v9l-10 5-10-5V8z M2 8l10 5 10-5M12 13v9M7 5l10 5',
  play: 'M7 3v18M8 4q4-3 8 0l5 1-4 4 4 4q-4 1-7-1t-6 0',
  pen: 'M4 20l5-1L21 7 17 3 5 15z M13 7l4 4 M3 22h18',
};
const svg = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  icons[name] +
  '"/></svg>';
const btn = (op, name, icon = '', cls = '', title = name) =>
  '<button data-do="' +
  esc(op) +
  '" class="' +
  cls +
  '" aria-label="' +
  esc(title) +
  '" title="' +
  esc(title) +
  '">' +
  (icon ? svg(icon) : '') +
  (name ? '<span>' + esc(name) + '</span>' : '') +
  '</button>';
const icon = (op, title) => btn(op, '', op, '', title);
const portrait = (a) => (a?.art ? '<img src="' + esc(a.art) + '" alt="">' : '');
const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
const room = new Sala(update, notice, remote);
const board = new T.Group(),
  pieces = new T.Group(),
  flying = new T.Group(),
  shared = new T.Group(),
  scene = new T.Scene();
scene.add(board, pieces, flying, shared);
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 110);
camera.up.set(0, 0, 1);
const ray = new T.Raycaster(),
  horizontal = new T.Plane(new T.Vector3(0, 0, 1), 0);
const { halo, cell } = art.marker(scene);
const displayHand = (on) =>
  pieces.traverse((o) => {
    if (o.userData.pick?.kind === 'action') o.visible = on;
  });
const pictures = new Map();
let renderer,
  table,
  gm,
  plan,
  pawns,
  sceneKey,
  hero,
  pool,
  pick,
  modal = '',
  mode = '',
  statusTimer,
  busy = false,
  audio = true,
  rollState;
let sample, hand, sampleStyle;
let view = 'home',
  angle = 53,
  yaw = 0,
  span = 1,
  focus = new T.Vector3(),
  target,
  drag,
  dirty = true;
const clamp = T.MathUtils.clamp;
const actor = (id) => table.actors.find((a) => a.id === id);
const me = () => actor(table.seat);
const control = (a) =>
  a && (gm || (a.id === table.seat && a.controlledBy?.includes('player')));
const compact = () => innerWidth / innerHeight < 1.17;
function notice(message, ms = 3500) {
  clearTimeout(statusTimer);
  $('status').textContent = message;
  statusTimer = setTimeout(() => ($('status').textContent = ''), ms);
}
function screenPoint(pos) {
  const v = pos.clone().project(camera);
  return [
    Math.round(((v.x + 1) * innerWidth) / 2),
    Math.round(((1 - v.y) * innerHeight) / 2),
  ];
}
function gaze() {
  const ratio = innerWidth / innerHeight;
  const z = T.MathUtils.degToRad(angle);
  const c = Math.cos(z);
  camera.position
    .set(Math.sin(yaw) * c, -Math.cos(yaw) * c, Math.sin(z))
    .multiplyScalar(44)
    .add(focus);
  camera.lookAt(focus);
  camera.left = (-span * ratio) / 2;
  camera.right = -camera.left;
  camera.top = span / 2;
  camera.bottom = -span / 2;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  dirty = true;
}
function frame(which = 'home', snap = false) {
  if (!plan) return;
  board.visible = pieces.visible = shared.visible = which !== 'hand';
  if (which !== 'hand' && sample) {
    sample.visible = false;
    sampleStyle = null;
  }
  view = which;
  const ratio = innerWidth / innerHeight,
    { cols: w, rows: h } = table;
  const a = plan.compact ? 64 : 53;
  const sin = Math.sin((a * Math.PI) / 180);
  const scale = Math.min(1, innerHeight / 800);
  const head = plan.compact ? 62 : 67 * scale,
    foot =
      innerWidth <= 650 && innerHeight > 500 ? 135 : Math.max(59, 79 * scale);
  const fit = (x, y) =>
    Math.max(x / ratio, y / Math.max(0.49, 1 - (head + foot) / innerHeight));
  let size = fit(
    plan.compact ? Math.max(w + 0.76, 6.83) : w + 6.32,
    (h + (plan.compact ? 6.28 : 3.58)) * sin
  );
  const center = new T.Vector3(0, plan.compact ? -1.81 : -0.269, 0);
  let tilt = a;
  if (which === 'case') {
    center.set(...plan.rack, 0);
    size = fit(plan.compact ? 6.65 : 3.8, plan.compact ? 2.36 : 2.86);
    tilt = 55;
  } else if (which === 'sheet') {
    center.set(0, plan.front, 0);
    size = fit(6.89, plan.compact ? 3.1 : 2.4);
    tilt = 62;
  } else if (which === 'board') {
    center.set(0, 0, 0);
    size = fit(w + 0.8, (h + 1.05) * 0.89);
    tilt = 64;
  }
  if (which === 'hand') {
    center.set(0, 0, 6.58);
    size = fit(2.76, 1.87);
    tilt = 57;
  }
  center.y -=
    (size * (foot - head)) /
    (2 * innerHeight * Math.sin((tilt * Math.PI) / 180));

  target = { center, span: size, angle: tilt, yaw: 0 };
  if (snap || prefersReduced.matches) {
    focus.copy(center);
    angle = tilt;
    span = size;
    yaw = 0;
    target = null;
    gaze();
  }
  dirty = true;
}
function ground(x, y, height = 0) {
  ray.setFromCamera(
    new T.Vector2((x * 2) / innerWidth - 1, 1 - (y * 2) / innerHeight),
    camera
  );
  horizontal.constant = -height;
  return ray.ray.intersectPlane(horizontal, new T.Vector3());
}
function zoomAt(x, y, scale) {
  if (view === 'hand') return;
  target = null;
  const before = ground(x, y);
  span = clamp(
    span / scale,
    1.58,
    Math.max(15, table.cols * 2, table.rows * 2)
  );
  gaze();
  focus.add(before.sub(ground(x, y)));
  gaze();
}
function point(x, y) {
  const pos = ground(x, y);
  let hit;
  for (const entry of ray.intersectObjects([pieces, board], true)) {
    let o = entry.object;
    while (o && !o.userData.pick) o = o.parent;
    if (o) {
      hit = o.userData.pick;
      break;
    }
  }
  const u = Math.floor(pos.x + table.cols / 2),
    v = Math.floor(table.rows / 2 - pos.y);
  return {
    hit,
    pos,
    tile:
      u >= 0 && u < table.cols && v >= 0 && v < table.rows
        ? { x: u, y: v }
        : null,
  };
}
function drawPieces() {
  plan = art.layout(table, compact());
  art.clear(pieces);
  pawns = art.actors(pieces, table, pictures, hero, pool, plan, gm);
  mark();
}
function mark() {
  const pawn = pick?.kind === 'pawn' && pawns?.get(pick.id);
  halo.visible = !!pawn;
  cell.visible = false;
  if (pawn) {
    halo.position.copy(pawn.position);
    halo.position.z = 0.044;
    halo.scale.copy(pawn.scale);
  }
  dirty = true;
}
function reset() {
  if (view === 'hand') frame('case', true);
  pick = null;
  mode = '';
  mark();
  hud();
}
async function update(data) {
  const t = data.table;
  await Promise.all(
    [...new Set(t.actors.map((a) => a.art).filter(Boolean))].map(
      async (url) => {
        if (!pictures.has(url)) pictures.set(url, await art.picture(url));
      }
    )
  );
  const key = JSON.stringify([
    t.cols,
    t.rows,
    t.scene.instance,
    t.scene.background,
  ]);
  const bg =
    key !== sceneKey && t.scene.background
      ? await art.picture(t.scene.background)
      : null;
  if (room.state !== data) return;
  shared.clear();
  remoteKey = '';
  const old = table;
  table = t;
  gm = data.role === 'master';
  if (drag) cancelDrag();
  if (pick?.kind === 'pawn' && !actor(pick.id)) pick = null;
  if (pick?.kind === 'action' && old) pick = null;
  const rules = t.roguelite;
  const focusId = gm
    ? t.attack?.to && actor(t.attack.to)?.kind === 'hero'
      ? t.attack.to
      : rules?.pending?.[0] || rules?.seat
    : t.seat;
  hero = actor(focusId) || me();
  pool =
    hero?.id === t.seat
      ? t.pool
      : rules?.playerHands?.[hero?.id] ||
        rules?.hands?.[hero?.id] ||
        rules?.dice ||
        [];
  if (key !== sceneKey) {
    sceneKey = key;
    art.clear(board);
    art.buildBoard(board, t, bg);
  }
  if (returning) {
    returning = null;
    flying.clear();
    busy = false;
  }
  if (
    !old ||
    old.active !== t.active ||
    old.round !== t.round ||
    old.attack?.from !== t.attack?.from
  ) {
    pick = null;
    mode = '';
    if (view === 'hand') frame('home', true);
  }
  $('name').textContent = t.scene.name;
  drawPieces();
  if (!t.scene.published && !gm) {
    pick = null;
    mode = '';
  }
  if (!old || old.rows !== t.rows || old.cols !== t.cols) frame('home', true);
  hud();
  if (modal && !$('paper').querySelector('input:focus,select:focus'))
    openPanel(modal, false);
  if (old && old.note !== t.note) notice(t.note);
  if (
    old &&
    old.roguelite?.phase !== rules?.phase &&
    ['botin', 'derrota', 'campamento'].includes(rules?.phase)
  )
    notice(rules.status);
  if (t.attack?.autoGuard && gm) setTimeout(() => automatic(t.attack), 500);
}
function size() {
  renderer.setPixelRatio(
    Math.min(
      2,
      devicePixelRatio,
      Math.sqrt(3300000 / (innerWidth * innerHeight))
    )
  );
  renderer.setSize(innerWidth, innerHeight, false);
  if (plan) {
    if (plan.compact !== compact()) drawPieces();
    frame(view === 'hand' ? 'hand' : 'home', true);
    hud();
  }
}
function render(delta) {
  if (target) {
    const frac = 1 - Math.exp(-delta * 11);
    focus.lerp(target.center, frac);
    span += (target.span - span) * frac;
    angle += (target.angle - angle) * frac;
    yaw += (target.yaw - yaw) * frac;
    if (
      focus.distanceTo(target.center) +
        Math.abs(span - target.span) +
        Math.abs(target.angle - angle) +
        Math.abs(yaw) <
      0.002
    ) {
      focus.copy(target.center);
      span = target.span;
      angle = target.angle;
      yaw = target.yaw;
      target = null;
    }
    gaze();
  }
  if (rollState) advance(delta);
  if (returning) returnDice(delta);
  if (dirty) {
    renderer.render(scene, camera);
    dirty = false;
  }
}
let lastTime = 0;
function loop(time) {
  const dt = Math.max(0.001, Math.min(0.28, (time - lastTime) / 1000));
  lastTime = time;
  render(dt);
  requestAnimationFrame(loop);
}

async function boot() {
  try {
    await art.materials();
    $('boot').querySelector('p').textContent = 'Abriendo la sala…';
    canvas.addEventListener('webglcontextrestored', () => {
      dirty = true;
    });
    renderer = new T.WebGLRenderer({
      canvas: $('mesa'),
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.setClearColor(0x140b08);
    size();
    art.light(scene);
    await room.open();
    render(0);
    $('boot').hidden = true;
    window.addEventListener('resize', size);
    requestAnimationFrame(loop);
    room.gestures();
  } catch (e) {
    console.error(e);
    $('boot').innerHTML =
      '<h1>Patio de Ceniza</h1><p>' +
      esc(e.message) +
      '</p><a href="/Master.html' +
      esc(location.hash) +
      '">Abrir el Patio original</a>';
  }
}
window.render_game_to_text = () =>
  JSON.stringify({
    view,
    sample:
      view === 'hand'
        ? {
            material: sampleStyle || 'original',
            orientation: hand.quaternion.toArray(),
          }
        : null,
    angle,
    role: gm ? 'master' : 'player',
    coordinates: 'x derecha, y abajo, desde 0 en la esquina superior izquierda',
    props: table?.scene.props,
    background: !!table?.scene.background,
    actors: table?.actors.map((a) => ({
      id: a.id,
      name: a.name,
      x: a.x,
      y: a.y,
      hp: a.hp,
      hidden: a.hidden,
    })),
    round: table?.round,
    active: table?.active,
    dice: pool,
    pick,
    mode,
    phase: table?.roguelite?.phase,
    rolls: table?.rolls.slice(-24),
    attack: table?.attack,
    notice: $('status').textContent,
    busy,
    modal,
    screen: table ? screenInfo() : null,
  });
function screenInfo() {
  const coords = {};
  pieces.traverse((o) => {
    const hit = o.userData.pick;
    if (!hit) return;
    const key = [hit.kind, hit.id ?? hit.index ?? hit.sides ?? hit.key].join(
      '/'
    );
    const pos = o.getWorldPosition(new T.Vector3());
    if (hit.kind === 'pawn') pos.z += 0.16;
    coords[key] = screenPoint(pos);
  });
  return {
    pieces: coords,
    tiles: Array.from({ length: table.rows }, (_, y) =>
      Array.from({ length: table.cols }, (_, x) =>
        screenPoint(art.world(table, { x, y }))
      )
    ),
  };
}
window.advanceTime = (ms) => {
  if (renderer && table) render(ms / 1000);
};

const phase = () => table.roguelite?.phase;
const available = () =>
  hero &&
  control(hero) &&
  pool.length &&
  pool.filter((d) => !d.bankKey).every((d) => !d.value) &&
  ['iniciativa', 'mesa'].includes(phase()) &&
  !table.attack &&
  hero.hp > 0;
const playing = () => ['turnos', 'mesa'].includes(phase());
const rollingHero = () => (hero?.id === 'bran' ? 'pool' : 'puesto.tirada');
const marks = (id) => pool.filter((d) => d.use === 'aim' && d.target === id);
const defend = () => table.attack?.to === hero?.id;
const distance = (a, b) =>
  Math.max(
    0,
    b.x - a.x - Math.max(1, a.size) + 1,
    a.x - b.x - Math.max(1, b.size) + 1,
    b.y - a.y - Math.max(1, a.size) + 1,
    a.y - b.y - Math.max(1, b.size) + 1
  );
function weapon(a) {
  if (!a) return null;
  if (a.id === 'bran') {
    const gear = table.material?.gear;
    const slot = 'h' + table.material?.loadout;
    const key = ['axe', 'axe2', 'greatsword'].find((k) =>
      gear?.[k]?.slot?.startsWith(slot)
    );
    if (!key) return null;
    return key === 'greatsword'
      ? { gear: key, name: 'Mandoble', sides: [8, 8], cost: 2 }
      : { gear: key, name: 'Hacha', sides: [6], cost: 1 };
  }
  const equipment = a.source?.equipment || [];
  const item = equipment.findIndex((o) =>
    /\d*d(4|6|8|10|12|20)\b/i.test(o.damage)
  );
  if (item < 0) return null;
  const w = equipment[item];
  const sides = [...w.damage.matchAll(/(\d*)d(4|6|8|10|12|20)\b/gi)]
    .flatMap((m) => Array(Math.min(12, +m[1] || 1)).fill(+m[2]))
    .slice(0, 12);
  return { item, sides, cost: a.kind === 'enemy' ? 0 : 1, name: w.name };
}
function options() {
  const rules = table.roguelite,
    hit = table.attack,
    active = actor(table.active);
  if (view === 'hand' && pick?.kind === 'die') {
    const gem =
      sampleStyle === 'critico'
        ? 'Granate'
        : sampleStyle === 'acero'
          ? 'Acero'
          : {
              4: 'Cobre',
              6: 'Marfil',
              8: 'Jade',
              10: 'Ámbar',
              12: 'Lapislázuli',
              20: 'Obsidiana',
            }[pick.sides];
    return [
      'd' + pick.sides + ' · ' + gem,
      btn('prev', '‹', '', '', 'Dado anterior') +
        btn('next', '›', '', '', 'Dado siguiente') +
        btn('finishDie', 'Acabado') +
        btn('case', 'Estuche') +
        btn('home', 'Mesa'),
    ];
  }
  if (!gm && !table.scene.published)
    return ['El máster está preparando la mesa.', ''];
  if (busy) return [rollState ? 'Rodando…' : 'Guardando…', ''];
  if (mode)
    return [
      {
        fog: 'Toca losas para cubrirlas o descubrirlas',
        ping: 'Señala una losa al grupo',
        spawn: 'Elige una casilla libre',
        paint: 'Elige una losa · ' + brush?.label,
        step: 'Elige la casilla de destino',
        attack: 'Elige un adversario',
        relocate: 'Elige el nuevo lugar de la peana',
        move: 'Elige una losa',
      }[mode],
      btn('cancel', 'Terminar'),
    ];
  if (hit) {
    const who = actor(hit.to);
    const msg = 'Presión ' + hit.pressure + ' · Defensa ' + hit.guard;
    const gap = hit.guard - hit.pressure;

    let actions = '';
    if (hit.rogExtra?.length) {
      if (gm || table.seat === hit.from)
        actions += btn(
          'extra',
          'Lanzar ' +
            (hit.rogExtra[0].type === 'critical' ? 'crítico' : 'Furia'),
          'case',
          'primary'
        );
      return [msg, actions];
    }
    if (control(who)) {
      if (phase() === 'turnos' && gap > 0) {
        actions +=
          btn('counter', 'Contraatacar') +
          btn('step', 'Mover ' + gap) +
          btn('stay', 'Quedarse');
      } else {
        if (who?.kind === 'enemy' && !hit.enemyGuard)
          actions += btn('guard', 'Defender · d4');
        if (
          phase() === 'turnos' &&
          who?.id === 'bran' &&
          !hit.guard &&
          !rules.exposed
        )
          actions += btn('expose', 'Exponerse');
        actions += btn('resolve', 'Encajar', '', 'primary');
      }
    }
    return [
      msg +
        (control(who) && who?.kind === 'hero'
          ? ' · Toca un dado para defender'
          : ''),
      actions,
    ];
  }
  if (pick?.kind === 'die') {
    return [
      'Tirada libre · d' + pick.sides,
      btn('inhand', 'En mano') +
        btn('free', 'Lanzar', 'case', 'primary') +
        (pick.sides <= 8 ? btn('critical', 'Crítico') : '') +
        btn('cancel', 'Soltar'),
    ];
  }
  if (pick?.kind === 'loose') {
    const r = table.rolls.find((r) => r.id === pick.id);
    if (!r) return [];
    return [
      r.name + ' · ' + r.label + ' · d' + r.sides + ' = ' + r.value,
      (control(actor(r.actor)) && ['Tirada libre', 'Crítico'].includes(r.label)
        ? btn('recall', 'Recoger')
        : '') + btn('cancel', 'Cerrar'),
    ];
  }
  if (pick?.kind === 'action') {
    const d = pool[pick.index];
    if (!d) return [];
    let line =
      d.use === 'reserve'
        ? btn('ready', 'Recuperar')
        : btn('reserve', 'Reservar');
    if (d.use === 'aim') line = btn('ready', 'Retirar');
    if (phase() === 'turnos' && table.active === hero.id && d.use !== 'aim') {
      line += btn('sprint', 'Sprint +' + d.value);
      if (hero.id === 'bran') {
        line += btn('loadout', 'Cambiar equipo');
        if (
          hero.hp < hero.maxHp &&
          table.material?.gear?.potion?.slot?.startsWith('inv')
        )
          line += btn('heal', 'Poción');
      }
    }
    return [
      'd' +
        d.sides +
        ' · ' +
        d.value +
        (table.active === hero.id ? ' · Elige rival' : ''),
      line + btn('cancel', 'Volver'),
    ];
  }
  if (pick?.kind === 'pawn') {
    const a = actor(pick.id);
    if (!a) return [];
    let line = '';
    const w = weapon(active),
      aimed = marks(a.id);
    if (
      active &&
      control(active) &&
      active.kind !== a.kind &&
      w &&
      !a.hidden &&
      !a.defeated &&
      playing()
    ) {
      if (aimed.length >= w.cost)
        line += btn('attack:' + a.id, 'Atacar · ' + w.name, 'case', 'primary');
      else if (
        active.id === hero?.id &&
        pool.some((d) => d.value && d.use !== 'spent')
      )
        line += btn('choose', 'Elegir dado');
    }
    if (
      phase() === 'turnos' &&
      aimed.length &&
      active?.id === 'bran' &&
      control(active) &&
      rules.fury
    ) {
      const amount = rules.prime?.target === a.id ? rules.prime.amount : 0;
      line += btn('fury:' + a.id, 'Furia ' + amount + ' / ' + rules.fury);
    }
    if (control(a)) {
      if (!a.defeated && table.active === a.id && w && playing())
        line += btn('target', 'Atacar');
      line += btn('move', 'Mover');
    }
    line += btn('detail', 'Ver ficha') + btn('cancel', 'Cerrar');
    return [
      a.name +
        (a.hp != null ? ' · ' + a.hp + '/' + a.maxHp + ' Vida' : '') +
        (aimed.length
          ? ' · ' + aimed.reduce((n, d) => n + d.value, 0) + ' marcado'
          : ''),
      line,
    ];
  }
  if (view === 'case')
    return ['Elige un dado o arrástralo al tablero', btn('home', 'Volver')];
  if (view === 'sheet')
    return ['Ficha de ' + (hero?.name || 'juego'), btn('home', 'Volver')];
  return [];
}
function hud() {
  if (!table) return;
  document.body.dataset.view = view;
  const active = actor(table.active),
    rules = table.roguelite;
  $('round').textContent =
    (gm ? 'Máster' : me()?.name || 'Puesto') +
    (table.round ? ' · Ronda ' + table.round : '');
  $('controls').innerHTML =
    btn('seats', 'Puestos', 'users', 'words') +
    icon('book', 'Crónica') +
    icon(audio ? 'audio' : 'mute', audio ? 'Silenciar' : 'Activar sonido') +
    icon('full', 'Pantalla completa');
  $('camera').innerHTML =
    icon('closer', 'Acercar') +
    icon('home', 'Vista general') +
    icon('farther', 'Alejar') +
    icon('tilt', 'Inclinar vista') +
    icon('case', 'Examinar dados');
  let head =
    phase() === 'iniciativa'
      ? 'Iniciativa'
      : phase() === 'turnos'
        ? 'Turno de'
        : phase() === 'mesa'
          ? 'Práctica'
          : phase() === 'botin'
            ? 'Botín'
            : phase() === 'derrota'
              ? 'Derrota'
              : 'Campamento';
  if (!gm && !table.scene.published) head = 'En espera';
  const walk = rules?.walk;
  if (active?.id === hero?.id && phase() === 'turnos' && walk?.base != null)
    head += ' · ' + (walk.base + walk.bonus - walk.spent) + ' pasos';
  $('turn').innerHTML =
    portrait(active || hero) +
    '<span><small>' +
    esc(head) +
    '</small><b>' +
    esc(active?.name || hero?.name || 'Mesa') +
    '</b></span>';
  if (view === 'hand')
    $('turn').innerHTML =
      '<span><small>En mano</small><b>Arrastra para girar</b></span>';
  let buttons = hero ? btn('sheet', 'Ficha') : '';
  if (gm && phase() === 'mesa')
    buttons += btn('open', 'Abrir encuentro', 'play');
  if (available())
    buttons += btn(
      'pool',
      gm && hero.id !== 'bran' ? 'Lanzar · ' + hero.name : 'Lanzar reserva',
      'case',
      'primary'
    );
  else if (active && control(active) && playing() && !table.attack)
    buttons += btn('pass', 'Ceder turno', 'play', 'primary');
  else if (gm && ['botin', 'campamento'].includes(phase()))
    buttons += btn('master', 'Expedición', 'book', 'primary');
  else if (!table.attack) buttons += btn('journal', 'Crónica');
  $('actions').innerHTML = buttons;
  const [msg, actions = ''] = options();
  $('inspect').hidden = !msg;
  $('inspect').innerHTML = msg ? '<b>' + esc(msg) + '</b>' + actions : '';
  document
    .querySelectorAll('#actions button')
    .forEach((b) => (b.disabled = busy));
}

let spawn, catalogue, laterFocus, brush;
function closePanel() {
  $('panel').hidden = true;
  modal = '';
  if (laterFocus?.isConnected) laterFocus.focus({ preventScroll: true });
  else $('mesa').focus({ preventScroll: true });
}
function inviteLine(a) {
  const link = room.link(a.id);
  return (
    '<div class="row">' +
    portrait(a) +
    '<strong>' +
    esc(a.name) +
    '</strong>' +
    (link ? btn('invite:' + a.id, 'Copiar enlace') : '') +
    '</div>'
  );
}
const primary = (op, name) => btn(op, name, '', 'primary');
function openPanel(page, focus = true) {
  if (view === 'hand') {
    frame('home', true);
    reset();
  }
  if (!modal) laterFocus = document.activeElement;
  modal = page;
  const rules = table.roguelite || {},
    a = actor(pick?.id) || hero;
  let html = '';
  const seats = table.actors.filter((a) => a.kind === 'hero');
  if (page === 'seats') {
    html =
      '<h2>Puestos</h2><h3>Dirección · Máster</h3>' +
      (gm ? btn('master', 'Abrir atril', 'book') : '') +
      '<h3>Aventureros</h3>' +
      seats.map(inviteLine).join('');
    if (gm) {
      html +=
        '<p>Cada enlace da el control de una ficha. Comparte solo el enlace del jugador.</p>';
      if (['127.0.0.1', 'localhost'].includes(location.hostname))
        html +=
          '<p>Los enlaces de esta mesa se abren en este equipo. Para móviles de la misma red, inicia Velada con <code>--lan</code> y entra con la IP del anfitrión.</p>';
      const empty = ['puesto2', 'puesto3', 'puesto4'].find((id) => !actor(id));
      if (empty && ['mesa', 'campamento', 'botin'].includes(phase())) {
        html +=
          '<hr><h3>Nuevo aventurero</h3><form id="seat" data-seat="' +
          empty +
          '"><label>Nombre<input name="name" maxlength="36" required value="' +
          ['Lúa', 'Aren', 'Nara'][seats.length - 1] +
          '"></label>' +
          '<label>Emblema<select name="emblem">' +
          ['yerma', 'picaro', 'blason', 'bran']
            .map(
              (key, i) =>
                '<option value="' +
                key +
                '"' +
                (i === seats.length - 1 ? ' selected' : '') +
                '>' +
                ['Yerma', 'Pícaro', 'Blasón', 'Bran'][i] +
                '</option>'
            )
            .join('') +
          '</select></label>' +
          '<label>Ficha de prueba<select name="class"><option>Pícaro</option><option>Guerrero</option><option>Mago</option><option>Bárbaro</option></select></label>' +
          '<button class="primary" type="submit">Ocupar puesto ' +
          empty.at(-1) +
          '</button></form>';
      } else if (empty)
        html +=
          '<p>Abre nuevos puestos en práctica o al terminar el encuentro.</p>';
    }
  } else if (page === 'master' && gm) {
    html =
      '<h2>Atril del máster</h2><h3>' +
      esc(table.scene.name) +
      '</h3><div class="row">' +
      btn(
        'publish',
        table.scene.published ? 'Ocultar escena' : 'Mostrar al grupo'
      ) +
      btn('fog', 'Niebla') +
      btn('ping', 'Señalar') +
      btn('seats', 'Puestos') +
      '</div>' +
      '<h3>Escenario</h3><div class="row">' +
      (!table.scene.background
        ? btn('forest', 'Bosque llano')
        : btn('stone', 'Retirar fondo')) +
      (table.scene.background
        ? btn(
            'fit',
            table.scene.backgroundFit === 'cover'
              ? 'Mapa entero'
              : 'Llenar tablero'
          )
        : '') +
      btn('props:tree', 'Árbol') +
      btn('props:chest', 'Cofre') +
      btn('props:light', 'Antorcha') +
      btn('props:hazard', 'Peligro') +
      btn('props:erase', 'Retirar pieza') +
      '</div>' +
      '<h3>Encuentro</h3><p>' +
      esc(rules.status) +
      '</p><div class="row">';
    if (phase() === 'mesa') html += primary('open', 'Abrir encuentro');
    if (phase() === 'turnos' || phase() === 'iniciativa')
      html += btn('finish', 'Declarar sala superada');
    if (phase() === 'botin') html += primary('camp', 'Acampar');
    if (phase() === 'campamento' && !rules.rested)
      html += btn('rest', 'Descansar · ' + rules.restCost + ' oro');
    if (['campamento', 'botin'].includes(phase()))
      html += btn('open', 'Nuevo encuentro');
    html +=
      '</div><p>Fondo común · ' +
      rules.gold +
      ' de oro</p><h3>Peanas</h3>' +
      table.actors
        .map(
          (o) =>
            '<div class="row">' +
            portrait(o) +
            '<strong>' +
            esc(o.name) +
            (o.hidden ? ' · Oculto' : '') +
            '</strong>' +
            btn('details:' + o.id, 'Ficha') +
            '</div>'
        )
        .join('') +
      '<h3>Refuerzos</h3>';
    if (!catalogue) {
      html += '<p>Abriendo bestiario…</p>';
      room
        .request('/bestiario')
        .then((d) => {
          catalogue = d.enemies;
          if (modal === 'master') openPanel('master', false);
        })
        .catch((e) => notice(e.message));
    } else
      html +=
        '<select id="creature" aria-label="Bestiario">' +
        catalogue
          .map(
            (o, i) => '<option value="' + i + '">' + esc(o.name) + '</option>'
          )
          .join('') +
        '</select><div class="row">' +
        btn('spawn', 'Colocar') +
        btn('hidden', 'Colocar en secreto') +
        '</div>';
  } else if (page === 'detail' && a) {
    html =
      '<h2>' +
      esc(a.name) +
      '</h2><div class="row">' +
      portrait(a) +
      '<strong>' +
      (a.hp != null
        ? 'Vida ' +
          a.hp +
          ' / ' +
          a.maxHp +
          ' · CD ' +
          a.cd +
          ' · Pasos ' +
          a.steps
        : a.defeated
          ? 'Caído'
          : 'En pie') +
      '</strong></div>';
    if (a.id === 'bran' && rules.fury != null)
      html += '<p>Furia ' + rules.fury + ' / 3</p>';
    if (a.source)
      html += '<h3>Equipo</h3><p>' + esc(weapon(a)?.name || '—') + '</p>';
    if (gm)
      html +=
        '<h3>Dirección</h3><div class="row">' +
        btn('lose', '−1 Vida') +
        btn('healOne', '+1 Vida') +
        btn('relocate', 'Recolocar') +
        (a.canUndoMove ? btn('undo', 'Deshacer movimiento') : '') +
        (a.kind === 'enemy'
          ? btn('visibility', a.hidden ? 'Revelar' : 'Ocultar')
          : '') +
        (phase() === 'mesa' || rules.choices?.includes(a.id)
          ? btn('turn', 'Dar turno')
          : '') +
        '</div>' +
        btn('master', 'Atril del máster');
  } else {
    html =
      '<h2>Crónica</h2><div class="row">' +
      (gm ? btn('master', 'Atril del máster', 'book') : '') +
      btn('seats', 'Puestos', 'users') +
      '</div>';
    if (rules.order?.length) {
      html +=
        '<h3>Iniciativa</h3>' +
        rules.order
          .map(
            (block) =>
              '<p>' +
              block
                .map(
                  (o) =>
                    esc(actor(o.id)?.name) +
                    ' · ' +
                    o.score +
                    (o.acted ? ' ✓' : '')
                )
                .join(' / ') +
              '</p>'
          )
          .join('');
    }
    html +=
      '<h3>Últimas tiradas</h3>' +
      table.rolls
        .slice(-6)
        .reverse()
        .map(
          (r) =>
            '<p>' +
            esc(r.name) +
            ' · ' +
            esc(r.label) +
            ' · d' +
            r.sides +
            ' = <b>' +
            r.value +
            '</b></p>'
        )
        .join('') +
      '<h3>Registro</h3>' +
      table.log
        .slice(-6)
        .reverse()
        .map((e) => '<p>' + esc(e.text) + '</p>')
        .join('') +
      '<h3>Cómo jugar</h3><p>Arrastra una peana o tócala y elige una losa. Al abrir el encuentro, cada puesto lanza su reserva. Marca al rival con un dado de acción y elige Atacar.</p>' +
      '<p>La rueda y el pellizco acercan. Arrastra la madera para desplazarte y usa el botón derecho para girar. Pulsa 0 para volver, D para el estuche, F para pantalla completa y Esc para cancelar.</p>';
  }
  html +=
    '<hr><a href="' +
    (gm ? '/Master.html' : '/Jugador.html') +
    esc(location.hash) +
    '">Abrir esta sala en el Patio original ↗</a>';
  if (gm)
    html +=
      '<a href="/velada/ensayo/" target="_blank" rel="noopener">Nueva mesa de ensayo ↗</a>';
  $('paper').innerHTML = html;
  $('panel').hidden = false;
  if (focus) {
    $('panel').scrollTop = 0;
    $('panel').querySelector('.close').focus({ preventScroll: true });
  }
}

let returning;
function collect(sim) {
  if (prefersReduced.matches) return false;
  const slots = [];
  pieces.traverse((o) => {
    if (o.userData.pick?.kind === 'action') slots[o.userData.pick.index] = o;
  });
  if (!sim.moving.every((d, i) => slots[i])) return false;
  displayHand(false);
  returning = {
    time: 0,
    moves: sim.moving.map(({ mesh }, i) => ({
      mesh,
      from: mesh.position.clone(),
      q: mesh.quaternion.clone(),
      target: slots[i].getWorldPosition(new T.Vector3()),
      finish: slots[i].quaternion.clone(),
      size: slots[i].scale.x,
    })),
  };
  return true;
}
function returnDice(dt) {
  returning.time += dt;
  for (const [i, d] of returning.moves.entries()) {
    const k = clamp((returning.time - 0.28 - i * 0.07) / 0.36, 0, 1),
      t = k * k * (3 - 2 * k);
    d.mesh.position.lerpVectors(d.from, d.target, t);
    d.mesh.position.z += 0.79 * Math.sin(Math.PI * t);
    d.mesh.quaternion.slerpQuaternions(d.q, d.finish, t);
    d.mesh.scale.lerp(new T.Vector3().setScalar(d.size), t);
  }
  dirty = true;
  if (returning.time > 0.86) {
    returning = null;
    flying.clear();
    displayHand(true);
    busy = false;
    sound(1.7);
    hud();
  }
}
let lastShare = 0,
  remoteKey = '';
function remote(data) {
  if (!table || busy || drag) return;
  if (prefersReduced.matches) {
    if (data.ping && data.ping.id !== lastPing) ping(data.ping);
    return;
  }
  const motion = data.motions?.find((m) => ['pawn', 'dice'].includes(m.kind));
  const signature = JSON.stringify(motion || null);
  if (signature !== remoteKey) {
    shared.clear();
    remoteKey = signature;
    for (const p of motion?.poses || []) {
      const pos = art.world(table, p);
      if (motion.kind === 'pawn') {
        const original = pawns.get(motion.actor);
        if (!original) continue;
        const copy = original.clone();
        art.place(shared, copy, pos.x, pos.y, 0.39);
      } else if (grades.includes(p.sides)) {
        const d = die(
          p.sides,
          radius(p.sides),
          0,
          p.finish === 'critical' ? 'critico' : undefined
        );
        d.quaternion.fromArray(p.q);
        art.place(shared, d, pos.x, pos.y, pos.z);
      }
    }
    dirty = true;
  }
  if (data.ping && data.ping.id !== lastPing) ping(data.ping);
}
let lastPing, pingTimer;
function ping(p) {
  lastPing = p.id;
  clearTimeout(pingTimer);
  cell.position.copy(art.world(table, p));
  cell.position.z = 0.051;
  cell.visible = true;
  dirty = true;
  pingTimer = setTimeout(() => {
    if (!drag) {
      cell.visible = false;
      dirty = true;
    }
  }, 1800);
}
function sound(v, pan) {
  if (audio) clack(v, pan);
}
async function command(cmd, after) {
  if (busy) return;
  busy = true;
  hud();
  const ok = await room.send(cmd);
  busy = false;
  if (ok) {
    reset();
    after?.();
  } else hud();
  return ok;
}
function cast(cmd, sides, origin, velocity, style) {
  if (busy || !sides.length) return;
  const start = origin || { x: 0, y: -table.rows / 2 + 0.46 };
  const impulse = velocity || { x: 0, y: 4.7 };
  if ((view !== 'board' && view !== 'home') || span < 3.6) frame('home');
  const sim = roll(
    table,
    sides.map((s) => ({ sides: s, style })),
    start,
    impulse,
    sound
  );
  busy = true;
  room.paused = true;
  pick = null;
  mode = '';
  mark();
  shared.clear();
  remoteKey = '';
  for (const d of sim.moving) flying.add(d.mesh);
  if (['pool', 'puesto.tirada'].includes(cmd.op)) displayHand(false);
  rollState = { sim, cmd, rev: room.state.rev, castKey: uid() };
  hud();
}
function advance(dt) {
  const { sim, cmd, rev, castKey } = rollState;
  let result;
  try {
    result = sim.advance(prefersReduced.matches ? 25 : dt);
    if (!result && performance.now() - lastShare > 64) {
      lastShare = performance.now();
      room.share({
        kind: 'dice',
        actor: cmd.actor,
        cast: castKey,
        poses: sim.moving.map((d) => ({
          ...pose(d.body, table),
          sides: d.sides,
          finish: cmd.critical ? 'critical' : finishes[d.sides],
          size: radius(d.sides),
        })),
      });
    }
  } catch (e) {
    rollState = null;
    flying.clear();
    displayHand(true);
    busy = false;
    room.paused = false;
    hud();
    notice(e.message);
    dirty = true;
    return;
  }
  dirty = true;
  if (!result) return;
  const faces = result.map((r) => r.value),
    poses = result.map((r) => r.pose);
  rollState = null;
  for (const { body, mesh } of sim.moving) {
    mesh.position.copy(body.position);
    mesh.quaternion.copy(body.quaternion);
  }
  room.share({ kind: 'release' });
  room.send({ ...cmd, castKey, faces, poses }, rev).then((ok) => {
    const returningToFelt =
      ok &&
      ['pool', 'puesto.tirada'].includes(cmd.op) &&
      hero?.id === cmd.actor &&
      collect(sim);
    if (!returningToFelt) {
      flying.clear();
      displayHand(true);
      busy = false;
    }
    dirty = true;
    hud();
    if (ok) {
      const summary = result
        .map((r) => 'd' + r.sides + ' · ' + r.value)
        .join('     ');
      const line = table.note;
      notice(
        ['attack', 'guard', 'rog.extra'].includes(cmd.op)
          ? summary + '   —   ' + line
          : summary,
        3700
      );
      if (cmd.op === 'free' && cmd.sides)
        pick = {
          kind: 'loose',
          id: table.rolls.find((r) => r.castKey === castKey)?.id,
        };
      hud();
    }
  });
}
function launch(origin, impulse) {
  if (!available())
    return notice('Esta reserva ya se lanzó o todavía no está disponible.');
  cast(
    { op: rollingHero(), actor: hero.id },
    pool.filter((d) => !d.bankKey).map((d) => d.sides),
    origin,
    impulse
  );
}
function free(sides, critical = false, origin, impulse) {
  if (!hero || !control(hero)) return;
  cast(
    { op: 'free', actor: hero.id, sides, critical },
    [sides],
    origin,
    impulse,
    critical ? 'critico' : undefined
  );
}
function automatic(hit) {
  if (table.attack !== hit || !hit.autoGuard || busy) return;
  execute('guard');
}
function attack(id) {
  const a = actor(table.active),
    rival = actor(id),
    w = weapon(a);
  if (
    !w ||
    !control(a) ||
    !rival ||
    a.kind === rival.kind ||
    rival.hidden ||
    rival.defeated
  )
    return notice('Elige un rival visible y en pie.');
  if (a.kind === 'hero' && marks(id).length < w.cost)
    return notice(
      'Marca al rival con ' + w.cost + (w.cost === 1 ? ' dado.' : ' dados.')
    );
  if (a.kind === 'hero' && distance(a, rival) > 1)
    return notice('Acerca tu peana al rival.');
  cast(
    {
      op: 'attack',
      actor: a.id,
      target: id,
      ...(w.gear ? { gear: w.gear } : { item: w.item }),
    },
    w.sides,
    undefined,
    undefined,
    'acero'
  );
}
function assign(index, target) {
  const d = pool[index];
  if (!d?.value || d.use === 'spent')
    return notice('Ese dado no está disponible.');
  if (table.attack && (!defend() || target !== hero.id))
    return notice('La defensa corresponde al objetivo del golpe.');
  command(
    { op: 'assign', actor: hero.id, index, roll: d.rollId, target },
    () => {
      if (actor(target)?.kind === 'enemy') select({ kind: 'pawn', id: target });
      sound(2);
    }
  );
}
function react(action, tile = {}) {
  const hit = table.attack;
  command({
    op: 'rog.react',
    action,
    actor: hit.to,
    anchor: hit.rolls[0],
    amount: hit.guard - hit.pressure,
    target: hit.from,
    ...tile,
  });
}
function select(item) {
  pick = item;
  mode = '';
  mark();
  hud();
}
function equip(key, index) {
  if (hero?.id !== 'bran') return;
  const next = +table.material.gear[key].slot[1];
  if (next === table.material.loadout) {
    if (key === 'shield') return notice('Escudo · +1 CD');
    const rival = pool.find((d) => d.use === 'aim')?.target;
    if (rival) return attack(rival);
    if (pool.some((d) => d.value))
      return notice('Lleva un dado de acción al rival para marcarlo.');
    return notice('Lanza primero la reserva de Bran.');
  }
  if (phase() === 'turnos' && index == null)
    return notice('Elige un dado de acción para pagar el cambio.');
  command({ op: 'loadout', actor: 'bran', loadout: next, die: index });
}
function move(id, tile, relocate = false) {
  if (!tile || !control(actor(id))) return;
  command({ op: 'move', actor: id, ...tile, relocate }, () => sound(4));
}
function chooseMode(name) {
  if (modal) closePanel();
  mode = name;
  hud();
}
function press(hit, tile) {
  if (busy) return;
  if (mode === 'paint' && tile) {
    if (
      brush.kind === 'tree' &&
      table.actors.some((a) => a.x === tile.x && a.y === tile.y)
    )
      return notice('Elige una losa sin peana.');
    return command({ op: 'prop', kind: brush.kind, ...tile });
  }
  if (mode === 'fog' && tile) {
    const fog = table.scene.fog.some((p) => p[0] === tile.x && p[1] === tile.y);
    busy = true;
    room
      .send({
        op: 'fog',
        mode: fog ? 'show' : 'hide',
        cells: [[tile.x, tile.y]],
      })
      .finally(() => {
        busy = false;
        hud();
      });
    return;
  }
  if (mode === 'ping' && tile) {
    room.share({ kind: 'ping', ...tile });
    ping(tile);
    return;
  }
  if (mode === 'step' && tile) return react('step', tile);
  if (mode === 'spawn' && tile)
    return command({ op: 'spawn', ...spawn, ...tile });
  if (['move', 'relocate'].includes(mode) && tile)
    return move(pick.id, tile, mode === 'relocate');
  if (mode === 'attack' && hit?.kind === 'pawn') return attack(hit.id);
  if (mode) return;
  if (pick?.kind === 'die' && tile)
    return free(pick.sides, false, art.world(table, tile), { x: 1, y: 1 });
  if (pick?.kind === 'action' && hit?.kind === 'pawn') {
    const a = actor(hit.id);
    if (!table.attack && a?.kind === 'hero' && a.defeated && a.id !== hero.id)
      return command({
        op: 'rog.aid',
        actor: hero.id,
        index: pick.index,
        target: a.id,
      });
    return assign(
      pick.index,
      a.id === hero.id && !table.attack ? 'reserve' : a.id
    );
  }
  if (!hit) {
    if (tile && pick?.kind === 'pawn' && control(actor(pick.id)))
      return move(pick.id, tile);
    reset();
    return;
  }
  switch (hit.kind) {
    case 'guest':
      select({ kind: 'pawn', id: hit.id });
      return openPanel('detail');
    case 'master':
      return openPanel(gm ? 'master' : 'journal');
    case 'journal':
    case 'seats':
      return openPanel(hit.kind);
    case 'sheet':
    case 'case':
      return execute(hit.kind);
    case 'equipment':
      return equip(hit.key, pick?.index);
    case 'action':
      if (!pool[hit.index].value) return launch();
      if (pool[hit.index].use === 'spent')
        return notice('Ese dado ya está gastado.');
      if (defend()) return assign(hit.index, hero.id);
      if (pick?.kind === 'pawn' && actor(pick.id)?.kind === 'enemy')
        return assign(hit.index, pick.id);
      break;
    case 'pawn':
      if (pick?.id === hit.id) return openPanel('detail');
      break;
  }
  select(hit);
}
function inspectDie(index = 0, style) {
  const sides =
    grades[
      (grades.indexOf(pick.sides) + index + grades.length) % grades.length
    ];
  sample ??= art.showcase(scene);
  sample.visible = true;
  const previous = hand;
  if (hand) sample.remove(hand);
  hand = art.place(sample, die(sides, 0.567, sides, style), 0, 0, 0.636);
  if (view === 'hand' && index === 0) hand.quaternion.copy(previous.quaternion);
  else hand.rotateOnWorldAxis(new T.Vector3(0, 0, 1), 0.43);
  sampleStyle = style;
  pick = { kind: 'die', sides };
  frame('hand', true);
  hud();
}
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.documentElement.requestFullscreen)
    document.documentElement
      .requestFullscreen()
      .catch(() => notice('Este navegador no permite la pantalla completa.'));
  else notice('Pantalla completa no disponible.');
}
async function execute(op) {
  const [name, id] = op.split(':');
  const hit = table.attack;
  const response = hit && { actor: hit.to, anchor: hit.rolls[0] };
  if (['journal', 'seats', 'master', 'detail', 'book'].includes(name))
    return openPanel(name === 'book' ? 'journal' : name);
  if (name === 'close') return closePanel();
  if (name === 'details') {
    select({ kind: 'pawn', id });
    return openPanel('detail');
  }
  if (name === 'invite') {
    const link = room.link(id);
    try {
      await navigator.clipboard.writeText(link);
      notice('Enlace copiado.');
    } catch {
      const input = document.createElement('input');
      input.readOnly = true;
      input.value = link;
      $('paper').prepend(input);
      input.select();
    }
    return;
  }
  if (name === 'full') return fullscreen();
  if (['audio', 'mute'].includes(name)) {
    audio = !audio;
    if (audio) {
      enableSound();
      sound(3);
    }
    return hud();
  }
  if (['home', 'sheet', 'case', 'board'].includes(name)) {
    frame(view === name ? 'home' : name);
    reset();
    return;
  }
  if (name === 'closer' || name === 'farther')
    return zoomAt(
      innerWidth / 2,
      innerHeight / 2,
      name === 'closer' ? 1.26 : 1 / 1.26
    );
  if (name === 'tilt') {
    target = {
      center: focus.clone(),
      span,
      yaw,
      angle: angle > 78 ? 36 : angle < 45 ? 55 : 88,
    };
    return;
  }
  if (busy) return;
  if (name === 'inhand') return inspectDie();
  if (name === 'next' || name === 'prev')
    return inspectDie(name === 'next' ? 1 : -1);
  if (name === 'finishDie')
    return inspectDie(
      0,
      sampleStyle === 'acero' ? 'critico' : sampleStyle ? undefined : 'acero'
    );
  if (name === 'cancel') return reset();
  if (['fog', 'ping', 'relocate', 'move', 'step', 'target'].includes(name))
    return chooseMode(name === 'target' ? 'attack' : name);
  if (name === 'props') {
    brush = {
      kind: id,
      label: {
        tree: 'Árbol',
        chest: 'Cofre',
        light: 'Antorcha',
        hazard: 'Peligro',
        erase: 'Retirar pieza',
      }[id],
    };
    return chooseMode('paint');
  }
  if (['spawn', 'hidden'].includes(name)) {
    spawn = {
      source: catalogue[+$('creature').value].id,
      hidden: name === 'hidden',
    };
    return chooseMode('spawn');
  }
  if (modal) closePanel();
  if (['open', 'finish', 'camp', 'rest'].includes(name))
    return command({ op: 'rog.' + name });
  switch (name) {
    case 'pass':
      return command({ op: 'pass', actor: table.active });
    case 'forest':
      return command({ op: 'background', preset: 'bosque-llano' });
    case 'stone':
      return command({ op: 'background', data: null });
    case 'fit':
      return command({
        op: 'scene',
        backgroundFit:
          table.scene.backgroundFit === 'cover' ? 'contain' : 'cover',
      });
    case 'publish':
      return command({ op: 'scene', published: !table.scene.published });
    case 'turn':
    case 'visibility':
    case 'undo':
      return command({
        op: name === 'undo' ? 'undoMove' : name,
        actor: pick.id,
      });
    case 'lose':
    case 'healOne':
      return command({
        op: 'health',
        actor: pick.id,
        delta: name === 'lose' ? -1 : 1,
      });
    case 'pool':
      return launch();
    case 'free':
    case 'critical':
      return free(pick.sides, name === 'critical');
    case 'recall':
      return command({
        op: 'recall',
        actor: table.rolls.find((r) => r.id === pick.id).actor,
        roll: pick.id,
      });
    case 'choose':
      return notice('Toca un dado de acción de la ficha.');
    case 'reserve':
    case 'ready':
      return assign(pick.index, name);
    case 'loadout':
      return equip(table.material.loadout ? 'axe' : 'greatsword', pick.index);
    case 'sprint':
      return command({ op: 'rog.sprint', actor: hero.id, index: pick.index });
    case 'heal':
      return cast({ op: 'rog.heal', actor: hero.id, index: pick.index }, [4]);
    case 'fury': {
      const r = table.roguelite,
        amount = r.prime?.target === id ? r.prime.amount : 0;
      return command(
        {
          op: 'rog.prime',
          actor: 'bran',
          target: id,
          amount: (amount + 1) % (r.fury + 1),
        },
        () => select({ kind: 'pawn', id })
      );
    }
    case 'attack':
      return attack(id);
    case 'guard':
      return cast({ op: 'guard', ...response, sides: 4 }, [4]);
    case 'resolve':
      return command({ op: 'resolve', ...response });
    case 'expose':
      return cast({ op: 'rog.expose', ...response }, [6]);
    case 'extra': {
      const extra = hit.rogExtra[0];
      return cast(
        {
          op: 'rog.extra',
          ...response,
          actor: hit.from,
          rolled: hit.rolls.length,
        },
        [extra.sides],
        undefined,
        undefined,
        extra.type === 'critical' ? 'critico' : undefined
      );
    }
    case 'stay': {
      const a = actor(hit.to);
      return react('step', { x: a.x, y: a.y });
    }
    case 'counter':
      return react('counter');
  }
}

document.addEventListener('click', (e) => {
  const op = e.target.closest('button')?.dataset.do;
  if (op && table) execute(op);
});
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'seat') return;
  e.preventDefault();
  const fields = new FormData(e.target),
    seat = e.target.dataset.seat;
  const classIdentity = fields.get('class');
  const [hp, initiative, sides] = {
    Pícaro: [6, 4, [6, 6, 6]],
    Guerrero: [7, 3, [8, 6, 6]],
    Mago: [5, 3, [6, 6, 4]],
    Bárbaro: [8, 2, [8, 6, 4]],
  }[classIdentity];
  const options = Array.from({ length: table.rows * table.cols }, (_, i) => ({
    x: i % table.cols,
    y: table.rows - 1 - Math.floor(i / table.cols),
  }));
  const pos = options.find(
    (p) =>
      !table.actors.some(
        (a) =>
          p.x >= a.x && p.y >= a.y && p.x < a.x + a.size && p.y < a.y + a.size
      )
  );
  if (!pos) return notice('El tablero está lleno.');
  await command(
    {
      op: 'puesto.abrir',
      seat,
      name: fields.get('name'),
      art: '/arte/' + fields.get('emblem') + '.webp',
      classIdentity,
      hp,
      initiative,
      sides,
      ...pos,
    },
    () => openPanel('seats')
  );
});

const canvas = $('mesa'),
  fingers = new Map();
let pinch, keyboard;
function midpoint() {
  const [a, b] = [...fingers.values()];
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
  };
}
function cancelDrag() {
  if (drag?.pawn) {
    drag.pawn.position.copy(drag.origin);
    drag.pawn.rotation.set(0, 0, 0);
    room.share({ kind: 'release' });
  }
  if (drag?.piece) flying.remove(drag.piece);
  drag = null;
  mark();
}
document.addEventListener(
  'pointerdown',
  () => {
    if (audio) enableSound();
  },
  { passive: true }
);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (!table) return;
  if (modal) {
    closePanel();
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  const x = e.clientX,
    y = e.clientY;
  fingers.set(e.pointerId, { x, y });
  keyboard = null;
  if (fingers.size > 1) {
    cancelDrag();
    pinch = midpoint();
    return;
  }
  const { hit } = point(x, y);
  const kind =
    view === 'hand'
      ? 'rotate'
      : e.button === 2
        ? 'orbit'
        : e.button === 1
          ? 'pan'
          : mode || busy
            ? 'tap'
            : hit?.kind || 'pan';
  drag = {
    kind,
    hit,
    x,
    y,
    px: x,
    py: y,
    time: performance.now(),
    angle,
    yaw,
    from: ground(x, y),
  };
  if (kind === 'pawn' && control(actor(hit.id)) && pick?.kind !== 'action') {
    drag.pawn = pawns.get(hit.id);
    drag.origin = drag.pawn.position.clone();
  }
});
function pan(x, y, px, py) {
  const before = ground(px, py);
  focus.add(before.sub(ground(x, y)));
  focus.x = clamp(focus.x, -table.cols / 2 - 3, table.cols / 2 + 3);
  focus.y = clamp(focus.y, -table.rows / 2 - 4, table.rows / 2 + 3);
  gaze();
}
canvas.addEventListener('pointermove', (e) => {
  if (!table) return;
  const x = e.clientX,
    y = e.clientY;
  if (view === 'hand' && !fingers.has(e.pointerId)) {
    canvas.style.cursor = 'grab';
    return;
  }
  if (!fingers.has(e.pointerId)) {
    canvas.style.cursor = point(x, y).hit ? 'pointer' : 'grab';
    return;
  }
  fingers.set(e.pointerId, { x, y });
  if (fingers.size >= 2) {
    if (view === 'hand') return;
    const mid = midpoint();
    pan(mid.x, mid.y, pinch.x, pinch.y);
    zoomAt(mid.x, mid.y, mid.d / pinch.d);
    pinch = mid;
    return;
  }
  const d = drag;
  if (!d) return;
  if (!d.moved && Math.hypot(x - d.x, y - d.y) < 6) return;
  d.moved = true;
  target = null;
  const { tile, pos } = point(x, y);
  const dt = Math.max(0.016, (performance.now() - d.time) / 1000);
  const velocity = pos
    .clone()
    .sub(ground(d.px, d.py))
    .multiplyScalar(0.45 / dt);
  d.velocity = velocity.clampLength(0, 7);
  d.px = x;
  d.py = y;
  d.time = performance.now();
  if (d.kind === 'rotate') {
    const diffX = x - d.x,
      diffY = y - d.y;
    hand.rotateOnWorldAxis(new T.Vector3(0, 0, 1), -diffX * 0.01);
    hand.rotateOnWorldAxis(new T.Vector3(1, 0, 0), diffY * 0.01);
    d.x = x;
    d.y = y;
    dirty = true;
    return;
  }
  if (d.kind === 'orbit') {
    angle = clamp(d.angle + (y - d.y) * 0.28, 28, 88);
    yaw = d.yaw + (x - d.x) * 0.006;
    gaze();
    return;
  }
  if (d.pawn || ['action', 'die', 'loose'].includes(d.kind)) {
    halo.visible = false;
    cell.visible = !!tile;
    if (tile) {
      cell.position.copy(art.world(table, tile));
      cell.position.z = 0.044;
    }
    if (d.pawn) {
      d.pawn.position.copy(pos);
      d.pawn.position.z = 0.39;
      if (!prefersReduced.matches)
        d.pawn.rotation.set(-d.velocity.y * 0.021, d.velocity.x * 0.02, 0);
      if (performance.now() - lastShare > 64) {
        lastShare = performance.now();
        room.share({
          kind: 'pawn',
          actor: d.hit.id,
          poses: [
            {
              x: pos.x + (table.cols - 1) / 2,
              y: (table.rows - 1) / 2 - pos.y,
              z: 0.39,
            },
          ],
        });
      }
    } else {
      const data =
        d.kind === 'action'
          ? pool[d.hit.index]
          : d.kind === 'loose'
            ? table.rolls.find((r) => r.id === d.hit.id)
            : d.hit;
      if (!d.piece)
        d.piece = art.place(flying, die(data.sides, 0.335, data.value));
      d.piece.position.copy(pos);
      d.piece.position.z = 0.45;
      if (data.pose) d.piece.quaternion.fromArray(data.pose.q);
    }
    dirty = true;
  } else if (d.kind !== 'tap') {
    focus.add(d.from.clone().sub(pos));
    gaze();
  }
});
canvas.addEventListener('pointerup', (e) => {
  if (!fingers.delete(e.pointerId)) return;
  if (fingers.size) return;
  const d = drag;
  if (!d) return;
  const { hit, tile, pos } = point(e.clientX, e.clientY);
  cancelDrag();
  if (busy || d.kind === 'rotate' || d.kind === 'orbit' || e.button === 1)
    return;
  if (!d.moved) return press(d.hit, tile);
  if (d.pawn && tile) return move(d.hit.id, tile);
  if (d.kind === 'die' && tile)
    return free(d.hit.sides, false, pos, d.velocity);
  if (d.kind === 'action') {
    const index = d.hit.index;
    if (!pool[index].value && tile) return launch(pos, d.velocity);
    if (hit?.kind === 'equipment') return equip(hit.key, index);
    if (hit?.kind === 'pawn')
      return assign(
        index,
        hit.id === hero.id && !table.attack ? 'reserve' : hit.id
      );
    if (hit?.kind === 'sheet') return assign(index, 'reserve');
  }
  if (d.kind === 'loose' && tile) {
    const r = table.rolls.find((r) => r.id === d.hit.id);
    if (r && control(actor(r.actor)))
      command({
        op: 'putdie',
        actor: r.actor,
        roll: r.id,
        pose: { ...r.pose, x: tile.x, y: tile.y },
      });
  }
});
canvas.addEventListener('pointercancel', (e) => {
  fingers.delete(e.pointerId);
  cancelDrag();
});
canvas.addEventListener(
  'wheel',
  (e) => {
    if (!table || drag) return;
    e.preventDefault();
    zoomAt(
      e.clientX,
      e.clientY,
      Math.exp(-clamp(e.deltaY, -150, 150) * 0.00165)
    );
  },
  { passive: false }
);
window.addEventListener('keydown', (e) => {
  if (!table) return;
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    if (modal) closePanel();
    else {
      cancelDrag();
      reset();
      if (view !== 'home') {
        frame('home');
        hud();
      }
    }
    return;
  }
  if (
    modal ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.target.matches('input,select')
  )
    return;
  if (['f', 'd', '0', '+', '-'].includes(k)) {
    e.preventDefault();
    return execute(
      { f: 'full', d: 'case', 0: 'home', '+': 'closer', '-': 'farther' }[k]
    );
  }
  if (view === 'hand') {
    if (k.startsWith('arrow')) {
      e.preventDefault();
      hand.rotateOnWorldAxis(
        k === 'arrowleft' || k === 'arrowright'
          ? new T.Vector3(0, 0, 1)
          : new T.Vector3(1, 0, 0),
        k === 'arrowleft' || k === 'arrowup' ? 0.3 : -0.3
      );
      dirty = true;
    }
    return;
  }
  if (k.startsWith('arrow')) {
    e.preventDefault();
    keyboard ||= { x: 0, y: 0 };
    keyboard.x = clamp(
      keyboard.x + (k === 'arrowright') - (k === 'arrowleft'),
      0,
      table.cols - 1
    );
    keyboard.y = clamp(
      keyboard.y + (k === 'arrowdown') - (k === 'arrowup'),
      0,
      table.rows - 1
    );
    cell.position.copy(art.world(table, keyboard));
    cell.position.z = 0.043;
    cell.visible = true;
    dirty = true;
    canvas.focus();
    return;
  }
  if (k === 'enter' && keyboard && e.target === canvas) {
    const a = table.actors.find(
      (a) => a.x === keyboard.x && a.y === keyboard.y
    );
    return press(a ? { kind: 'pawn', id: a.id } : null, keyboard);
  }
  if (['1', '2', '3'].includes(k) && pool[+k - 1])
    press({ kind: 'action', index: +k - 1 });
});
boot();
