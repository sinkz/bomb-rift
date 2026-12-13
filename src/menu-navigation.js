// Handle direction keys only on the active game surface. Native controls keep Tab,
// Enter and Space, including the reroll, purchase and refund buttons.
const directions = {
  ArrowUp: [0,-1], KeyW: [0,-1], ArrowDown: [0,1], KeyS: [0,1],
  ArrowLeft: [-1,0], KeyA: [-1,0], ArrowRight: [1,0], KeyD: [1,0],
};

function focusNext(buttons, current, delta, activate = false) {
  const list = Array.from(buttons).filter(b => !b.disabled && b.getClientRects().length);
  if (!list.length) return;
  const i = list.indexOf(current);
  const next = list[i < 0 ? 0 : (i + delta + list.length) % list.length];
  next.focus({preventScroll:true});
  next.scrollIntoView({block:'nearest',inline:'nearest'});
  if (activate && next !== current) next.click();
}

function neighbor(origin, dx, dy) {
  // The main three talents stay in the same vertical order on narrow screens.
  if (dy && !origin.classList.contains('seal')) {
    const path = [...origin.parentElement.querySelectorAll('.star:not(.seal)')];
    return path[path.indexOf(origin) + dy];
  }
  return nearest(origin,dx,dy,document.querySelectorAll('.star[data-inspect]'));
}

function nearest(origin, dx, dy, choices) {
  const center = el => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const [x,y] = center(origin);
  let best = null, score = Infinity;
  for (const candidate of choices) {
    if (candidate === origin || !candidate.getClientRects().length) continue;
    const [a,b] = center(candidate);
    const along = dx * (a-x) + dy * (b-y);
    const offset = Math.abs(dy * (a-x) - dx * (b-y));
    if (along < 8 || offset > along * 1.65) continue;
    const cost = along + offset * 1.3;
    if (cost < score) { score = cost; best = candidate; }
  }
  return best;
}

export function navigateMenu(event, modal, launch, atlas) {
  if (event.altKey || event.ctrlKey || event.metaKey) return false;
  const [dx,dy] = directions[event.code] || [0,0];
  const target = event.target;
  const activate = event.code === 'Enter' || event.code === 'Space';
  if (modal === 'upgrade' && (dx || dy)) {
    focusNext(document.querySelectorAll('.draft-card'),target,dx || dy);
  } else if (modal === 'meta' && target.matches('[data-refuge-tab]') && dx) {
    focusNext(document.querySelectorAll('[data-refuge-tab]'),target,dx,true);
  } else if (modal === 'meta' && target.matches('button[data-family]') && dx) {
    focusNext(document.querySelectorAll('button[data-family]'),target,dx,true);
  } else if (modal === 'meta' && target.matches('[data-page-id]') && dx) {
    focusNext(document.querySelectorAll('[data-page-id]:not([hidden])'),target,dx,true);
  } else if (modal === 'meta' && target.matches('[data-pattern]') && dx) {
    document.querySelector('[data-pattern="'+dx+'"]')?.click();
  } else if (modal === 'meta' && target.matches('[data-rack]') && dx) {
    document.querySelector('[data-rack][aria-pressed=false]')?.click();
  } else if (modal === 'meta' && target.matches('[data-rack]') && dy>0) {
    document.querySelector('.dye-strip:not([hidden]) [aria-pressed=true]')?.focus();
  } else if (modal === 'meta' && target.matches('[data-dye],[data-crest]') && dx) {
    focusNext(target.parentNode.querySelectorAll('button'),target,dx,true);
  } else if (modal === 'meta' && target.matches('[data-dye],[data-crest]') && dy<0) {
    document.querySelector('[data-rack][aria-pressed=true]')?.focus();
  } else if (modal === 'meta' && target.matches('[data-dye],[data-crest]') && dy>0) {
    (document.querySelector('.dye-box>div:not([hidden]) .dye-detail:not([hidden]) button:enabled') || document.querySelector('[data-try-slot]'))?.focus();
  } else if (modal === 'meta' && target.matches('[data-inspect]') && (dx || dy)) {
    const next = neighbor(target,dx,dy);
    if (next) {
      next.focus({preventScroll:true});
      next.click();
      document.querySelector('.star[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
    }
  } else if (modal === 'meta' && target.matches('[data-inspect][aria-pressed=true]') && activate) {
    document.querySelector('[data-invest]:enabled')?.focus();
  } else if (modal) return false;
  else if (!launch.root.hidden && target.closest('.leaders') && (dx || dy)) {
    const board = target.closest('.leaders');
    const choices = board.querySelectorAll('button,a');
    const next = nearest(target,dx,dy,choices);
    if (next) next.focus({preventScroll:true});
    else if (dx<0 || dy>0) {
      launch.root.querySelector('.title-pick.selected,.next-run button')?.focus({preventScroll:true});
    } else if (target.matches('.leaders-open')) target.click();
  } else if (!launch.root.hidden && launch.title) {
    const selected = launch.root.querySelector('.title-pick.selected');
    const leaders = launch.root.querySelector('.leaders');
    if (dy) focusNext(launch.root.querySelectorAll('.title-pick'),selected,dy);
    else if (dx>0 && leaders && target.matches('.title-pick')) {
      const toggle=leaders.querySelector('.leaders-open');
      (toggle.getClientRects().length ? toggle : leaders.querySelector('[data-leader]')).focus({preventScroll:true});
    } else if (activate && target.matches('.title-pick')) selected.click();
    else return false;
  } else if (!launch.root.hidden && (dx || dy)) {
    const origin = target.closest('#hub button');
    const buttons = launch.root.querySelectorAll('#hub button:enabled');
    const next = origin ? nearest(origin,dx,dy,buttons) : launch.root.querySelector('.next-run button');
    if (next) next.focus({preventScroll:true});
  } else if (!atlas.root.hidden && (dx || dy)) {
    // Horizontal moves along a route. Vertical jumps to the next world.
    const to = atlas.selected + dx + 3 * dy;
    if (to >= 1 && to <= atlas.root.querySelectorAll('[data-world]').length * 3) {
      atlas.selected = to;
      atlas.render();
      atlas.root.querySelector('.mission-actions button').focus({preventScroll:true});
      atlas.root.querySelector('[data-world][aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  } else return false;
  event.preventDefault();
  return true;
}
