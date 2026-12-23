import { visual } from './rendererSurfaces';
import './patioBag.css';

const { LOOT_SPECS, lootKind } = require('./gameLoot.js');
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const inside = ({ x, y }, rect) =>
  x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

const pocketMarkup = (_, i) => `
  <span class="patio-inventory-slot" data-slot="supply${i + 1}">
    <span class="patio-pocket-leather" aria-hidden="true"></span>
    <button type="button" class="patio-packed-item" disabled>
      <img alt="" draggable="false" hidden>
    </button>
    <small class="patio-bag-quantity" hidden></small>
  </span>
`;

// The Patio bag is the original leather rig. The room remains the source of
// truth for its contents, while opening it to catch a piece is a local gesture.
export function createPatioBag(table) {
  const dock = document.createElement('div');
  dock.className = 'patio-bag-dock';
  dock.hidden = true;
  dock.innerHTML = `
    <button type="button" class="patio-bag-toggle" aria-expanded="false">
      <span class="patio-belt-bag" aria-hidden="true"></span>
    </button>
    <section class="patio-bag-inventory" inert>
      <div class="patio-bag-rig">
        <div class="patio-bag-flap" aria-hidden="true"><span class="patio-flap-root"></span><span class="patio-flap-tip"></span></div>
        <div class="patio-bag-fold" aria-hidden="true"></div>
        <div class="patio-bag-back" aria-hidden="true"></div>
        <div class="patio-bag-contents">
          <div class="patio-bag-supplies" role="group" aria-label="Compartimentos de objetos">
            ${Array.from({ length: 3 }, pocketMarkup).join('')}
          </div>
          <button type="button" class="patio-bag-purse" data-slot="purse" disabled>
            <span class="patio-coin-pocket" aria-hidden="true">
              <span class="patio-pocket-coins"><img alt="" draggable="false" hidden><img alt="" draggable="false" hidden></span>
              <span class="patio-pocket-leather"><span class="patio-pocket-stamp"><strong>0</strong> de oro</span></span>
            </span>
          </button>
        </div>
        <div class="patio-bag-lip" aria-hidden="true"></div>
      </div>
    </section>
  `;
  for (const [name, image] of [
    ['body', 'bolsa-cuerpo'],
    ['lid', 'bolsa-tapa'],
    ['lining', 'bolsa-forro'],
  ])
    dock.style.setProperty(
      '--patio-bag-' + name,
      'url("' + visual(image + '.webp') + '")'
    );
  table.container.append(dock);
  const toggle = dock.querySelector('.patio-bag-toggle');
  const inventory = dock.querySelector('.patio-bag-inventory');
  const flap = dock.querySelector('.patio-bag-flap');
  const rig = dock.querySelector('.patio-bag-rig');
  const purse = dock.querySelector('.patio-bag-purse');
  const coinImages = [...purse.querySelectorAll('img')];
  const purseLabel = purse.querySelector('strong');
  const pockets = [...dock.querySelectorAll('.patio-inventory-slot')];
  for (const image of coinImages) image.src = visual(LOOT_SPECS.oro.art);
  let bagId,
    selected,
    actualOpen,
    open = false,
    auto = false,
    timer,
    targetSlot,
    contents = {},
    covered,
    withdrawing;

  function cover(piece) {
    if (covered === piece) return;
    if (covered) covered.node.userData.plate.visible = true;
    covered = piece;
    if (covered) covered.node.userData.plate.visible = false;
  }

  function setOpen(next, audible = true) {
    clearTimeout(timer);
    if (open === next) return;
    if (next) place();
    else if (inventory.contains(document.activeElement))
      toggle.focus({ preventScroll: true });
    open = next;
    dock.classList.toggle('patio-bag-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    inventory.inert = !open;
    if (audible && !dock.hidden)
      table.audio.lid(open, flap, table.reduceMotion);
  }

  function sync() {
    const pieces = table.game.pieces;
    const available = Object.values(pieces).filter((p) => p.kind === 'bag');
    const bag =
      table.props.seatId === 'master'
        ? pieces[selected] || available[0]
        : available.find((p) => p.seatId === table.props.seatId);
    dock.hidden = !bag || table.props.readonly;
    if (bagId !== bag?.id) {
      cover(null);
      setOpen(false, false);
      bagId = bag?.id;
      actualOpen = false;
    }
    if (dock.hidden) {
      cover(null);
      return;
    }
    toggle.title = bag.name;
    toggle.setAttribute('aria-label', bag.name);
    inventory.setAttribute(
      'aria-label',
      'Inventario de ' + bag.name.replace(/^Bolsa de /, '')
    );
    if (actualOpen !== Boolean(bag.open)) {
      actualOpen = Boolean(bag.open);
      if (!auto) setOpen(actualOpen, false);
    }
    contents = { purse: [], supply1: [], supply2: [], supply3: [] };
    for (const piece of Object.values(pieces)) {
      if (piece.parentId !== bagId || !lootKind(piece)) continue;
      if (piece.kind === 'coin') contents.purse.push(piece);
      else if (contents[piece.slot]) contents[piece.slot].push(piece);
    }
    const gold = contents.purse.reduce((sum, p) => sum + p.amount, 0);
    purse.disabled = !gold;
    purseLabel.textContent = gold;
    purse.setAttribute(
      'aria-label',
      'Fondo común, ' + gold + ' de oro en esta bolsa'
    );
    purse.classList.toggle('stacked', gold > 1);
    coinImages.forEach((el, index) => {
      el.hidden = gold <= index;
    });
    for (const pocket of pockets) {
      const stack = contents[pocket.dataset.slot];
      const latest = stack.at(-1);
      const button = pocket.querySelector('button');
      const image = button.querySelector('img');
      const quantity = pocket.querySelector('small');
      button.disabled = !latest;
      button.setAttribute(
        'aria-label',
        latest ? 'Sacar ' + latest.name : 'Compartimento vacío'
      );
      image.hidden = !latest;
      if (latest) {
        const src = visual(LOOT_SPECS[lootKind(latest)].art);
        if (image.getAttribute('src') !== src) image.src = src;
        button.dataset.kind = lootKind(latest);
      } else delete button.dataset.kind;
      quantity.hidden = stack.length <= 1;
      quantity.textContent = stack.length;
    }
  }

  function place(resized = false) {
    if (dock.hidden || (open && !resized) || table.drag) return;
    const piece = table.objects.get(bagId);
    const v = piece?.node.position;
    const p = v && table.toPixel(v.x, v.y, v.z);
    const { w, h } = table.size;
    if (p && p.y >= 178 && p.y <= h - 72 && p.x >= 44 && p.x <= w - 44) {
      cover(piece);
      dock.style.top = p.y - 22 + 'px';
      dock.style.left = p.x - 32.5 + 'px';
      dock.style.right = 'auto';
      dock.style.bottom = 'auto';
      const panel = inventory.offsetWidth || Math.min(344, w - 32);
      const offset =
        clamp(p.x + 32.5 - panel, 10, w - panel - 10) - (p.x + 32.5 - panel);
      dock.style.setProperty('--patio-bag-inset', -offset + 'px');
    } else {
      cover(null);
      for (const side of [
        'top',
        'bottom',
        'left',
        'right',
        '--patio-bag-inset',
      ])
        dock.style.removeProperty(side);
    }
  }

  function select(piece) {
    if (!piece || table.props.readonly) return false;
    if (table.props.seatId === 'master') selected = piece.id;
    sync();
    return !dock.hidden && bagId === piece.id;
  }

  function highlight(slot) {
    if (slot === targetSlot) return;
    dock
      .querySelector('[data-slot="' + targetSlot + '"]')
      ?.classList.remove('patio-drop-target');
    dock
      .querySelector('[data-slot="' + slot + '"]')
      ?.classList.add('patio-drop-target');
    targetSlot = slot;
  }

  function destination(piece, point) {
    if (dock.hidden || !contents.purse || !lootKind(piece)) return null;
    let pocket;
    if (point) {
      const bounds = table.canvas.getBoundingClientRect();
      const client = { x: bounds.left + point.x, y: bounds.top + point.y };
      if (
        !inside(client, toggle.getBoundingClientRect()) &&
        (!open || !inside(client, inventory.getBoundingClientRect()))
      )
        return null;
      pocket = pockets.find((el) => inside(client, el.getBoundingClientRect()))
        ?.dataset.slot;
    }
    if (piece.kind === 'coin') return { parentId: bagId, slot: 'purse' };
    const accepts = (id) =>
      contents[id]?.every(
        (p) => p.id === piece.id || lootKind(p) === lootKind(piece)
      );
    const slot =
      pockets.find((el) =>
        contents[el.dataset.slot].some((p) => lootKind(p) === lootKind(piece))
      )?.dataset.slot ||
      (accepts(pocket) ? pocket : null) ||
      pockets.find((el) => accepts(el.dataset.slot))?.dataset.slot;
    return slot ? { parentId: bagId, slot } : null;
  }

  function hold(piece, fromBag = false) {
    if (dock.hidden) return;
    if (!open) auto = true;
    setOpen(true);
    if (fromBag) {
      const slot = piece.kind === 'coin' ? 'purse' : piece.slot;
      withdrawing = dock.querySelector('[data-slot="' + slot + '"]');
      if (contents[slot]?.length === 1)
        withdrawing?.classList.add('patio-withdrawn');
    }
  }

  function release(close = false) {
    highlight(null);
    withdrawing?.classList.remove('patio-withdrawn');
    withdrawing = null;
    if (auto || close) setOpen(false);
    auto = false;
  }

  function deposit(piece, slot, point) {
    highlight(null);
    withdrawing?.classList.remove('patio-withdrawn');
    withdrawing = null;
    if (dock.hidden) return;
    setOpen(true);
    const kind = lootKind(piece);
    const coin = kind === 'oro';
    if (coin)
      table.audio.play(
        contents.purse.length > 1 ? 'coins' : 'coin',
        0.76,
        table.reduceMotion ? 0 : 0.12
      );
    if (!table.reduceMotion) {
      const target = dock.querySelector('[data-slot="' + slot + '"]');
      const rect = target.getBoundingClientRect(),
        bag = inventory.getBoundingClientRect();
      const canvas = table.canvas.getBoundingClientRect();
      const x = rect.left + rect.width / 2,
        y = rect.top + rect.height / 2;
      const dx = canvas.left + point.x - x,
        dy = canvas.top + point.y - y - 8;
      if (coin) {
        const chip = new Image();
        chip.src = visual(LOOT_SPECS.oro.art);
        chip.alt = '';
        chip.className = 'patio-bag-deposit';
        chip.style.left = x - bag.left + 'px';
        chip.style.top = y - bag.top + 'px';
        rig.append(chip);
        chip.animate(
          [
            { transform: `translate(${dx}px,${dy}px) scale(1.15)`, opacity: 1 },
            {
              transform: 'translate(0,-8px) scale(.85)',
              opacity: 1,
              offset: 0.64,
            },
            { transform: 'translate(0,12px) scale(.45)', opacity: 0 },
          ],
          { duration: 220, easing: 'cubic-bezier(.2,.72,.32,1)' }
        ).onfinish = () => chip.remove();
        dock.classList.remove('patio-bag-dock-hit');
        void dock.offsetWidth;
        dock.classList.add('patio-bag-dock-hit');
      } else {
        const image = target.querySelector('img');
        image.animate(
          [
            {
              transform: `translate(${clamp(dx, -180, 180)}px,${clamp(dy, -90, 34)}px) rotate(-12deg) scale(1.14)`,
            },
            {
              transform: 'translate(0,-13px) rotate(-5deg)',
              offset: 0.52,
              easing: 'ease-in',
            },
            { transform: 'translate(0,1.5px) rotate(1deg)', offset: 0.85 },
            { transform: 'none' },
          ],
          { duration: 280, easing: 'ease-out' }
        );
        target
          .querySelector('.patio-pocket-leather')
          .animate(
            [
              { translate: '0 0' },
              { translate: '0 2.5px', offset: 0.65 },
              { translate: '0 0' },
            ],
            { duration: 220, delay: 90, easing: 'ease-out' }
          );
      }
    }
    auto = false;
    timer = setTimeout(
      () => setOpen(false),
      coin ? (table.reduceMotion ? 0 : 225) : table.reduceMotion ? 190 : 450
    );
  }

  async function toggleBag(piece = table.game.pieces[bagId]) {
    if (!select(piece)) return false;
    table.audio.unlock();
    const next = !open;
    auto = false;
    setOpen(next);
    const result = await table.send({
      type: 'bag',
      pieceId: bagId,
      open: next,
    });
    if (!result) setOpen(actualOpen, false);
    return true;
  }

  function packed(button) {
    return contents[button?.closest('[data-slot]')?.dataset.slot]?.at(-1);
  }
  toggle.addEventListener('click', () => {
    if (!table.drag) void toggleBag();
  });
  inventory.addEventListener('pointerdown', (e) => {
    const piece = packed(e.target.closest('button'));
    if (piece) table.input.fromBag(piece.id, e);
  });
  inventory.addEventListener('click', (e) => {
    const piece = packed(e.target.closest('button'));
    if (piece && e.detail === 0) void table.input.withdraw(piece.id);
  });
  dock.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open && !table.drag) void toggleBag();
  });
  return {
    sync,
    place,
    toggle: toggleBag,
    hold,
    release,
    destination,
    highlight,
    deposit,
    get id() {
      return bagId;
    },
    get open() {
      return open;
    },
    covers(id) {
      return covered?.p.id === id;
    },
    destroy() {
      clearTimeout(timer);
      dock.remove();
    },
  };
}
