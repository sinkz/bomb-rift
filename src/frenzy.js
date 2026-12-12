import { carveSafeHouse } from './boss-mechanics.js';

export const PERFECT_WINDOW = .45;

// The tiles, audio cue, action button and reward share the same timing.
export function perfectTiming(warning) {
  return !warning.perfect && warning.timer > 0 && warning.timer <= PERFECT_WINDOW &&
    warning.damage !== 0 && warning.effect !== 'snare';
}

export function perfectNearby(warning, player) {
  return player.dashCooldown <= 0 && perfectTiming(warning) &&
    warning.cells.some(c => Math.abs(c.x - player.x) + Math.abs(c.z - player.z) <= 1);
}

// The horde rehearses the geometry of its own guardian. Aim is locked when
// the mark appears, never sampled again at impact. Keep each pulse local to
// the hero: a phone should not need to show the far side of the arena.
export const FRENZIES = {
  ruins:  { name: 'Revoada dos sinos', color: '#cda6ff' },
  forge:  { name: 'Mar de lava',       color: '#ff9258' },
  abyss:  { name: 'Maré invertida',    color: '#58ede0' },
  garden: { name: 'Floração selvagem', color: '#a3eb77' },
  storm:  { name: 'Curto-circuito',    color: '#ffdc66' },
  frost:  { name: 'Nevasca prismática', color: '#92dcff' },
};

export function pulseCells(game, wave) {
  const out = [], even = wave % 2 === 0;
  for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) {
    const x = game.player.x + dx, z = game.player.z + dz;
    if (game.tile(x, z) !== 0) continue;
    const radius = Math.max(Math.abs(dx), Math.abs(dz));
    const cross = dx === 0 || dz === 0, diagonal = Math.abs(dx) === Math.abs(dz);
    let marked;
    switch (game.biome.id) {
      case 'ruins':  marked = even ? radius === 2 : cross && radius <= 4; break;
      case 'forge':  marked = dz === 0 || dz === (even ? 2 : -2); break;
      case 'abyss':  marked = even ? Math.abs(dz - dx) === 1 : diagonal; break;
      case 'garden': marked = radius === (even ? 1 : 2) || (!even && radius === 0); break;
      case 'storm':  marked = (even ? dz : dx) === 0 || (even ? dz : dx) === (wave % 4 < 2 ? 2 : -2); break;
      case 'frost':  marked = radius <= 3 && (diagonal || (!even && cross)); break;
    }
    if (marked) out.push({ x, z });
  }
  return out;
}

export function startFrenzy(game) {
  if (game.phase !== 'playing' || game.frenzyPlayed || game.finale) return false;
  const { worldIndex, local } = game.stage;
  const waves = 4 + Math.min(2, Math.floor((worldIndex + local - 1) / 3));
  const cadence = 2.6 - worldIndex * .12;
  const duration = 2 + waves * cadence;
  const { name, color } = FRENZIES[game.biome.id];
  game.frenzyPlayed = true;
  game.frenzy = { name, color, wave: 0, waves, timer: duration, duration, cadence, next: 2 };
  const p = game.player;
  p.ward = 1; p.dashCooldown = 0; game.sigilCooldown = 0;
  game.emit('frenzyStart', { name, color, x:p.x, z:p.z, duration, waves });
  return true;
}

export function tickFrenzy(game, dt) {
  const state = game.frenzy;
  if (!state) {
    if (game.elapsed >= game.frenzyAt && game.elapsed < game.frenzyAt + 2) startFrenzy(game);
    return;
  }
  const { name, color, waves } = state;
  state.timer -= dt;
  state.next -= dt;
  if (state.timer <= 0) {
    game.frenzy = null;
    game.emit('frenzyEnd', { name, color, x:game.player.x, z:game.player.z });
    return;
  }
  if (state.next > 0 || state.wave === waves) return;
  state.next += state.cadence;
  const wave = ++state.wave, duration = 1.8 - game.stage.worldIndex * .09;
  const cells = carveSafeHouse(game, pulseCells(game, wave), duration);
  if (!cells.length) return;
  game.warnings.push({ id: game.nextId++, frenzy: true, name, cells, duration, timer: duration, damage: 12 + game.stage.worldIndex });
  game.emit('frenzyWave', { name, color, cells, duration, wave, waves });
}

// Baiting the swarm into a pulse is as effective as escaping one. Never use
// applyFlame here: that would trigger the player's lightning and rune breaks.
export function strikeHorde(game, cells) {
  const power = 2 + Math.floor((game.round - 1) * .35);
  let count=0;
  for (const enemy of [...game.enemies]) {
    if (!enemy.champion && cells.some(c => c.x === enemy.x && c.z === enemy.z)) {
      game.damageEnemy(enemy, power);
      count++;
    }
  }
  return count;
}

export function rewardPerfectDash(game, path) {
  const crossed = game.warnings.filter(w => perfectTiming(w) &&
    w.cells.some(c => path.some(p => p.x === c.x && p.z === c.z)));
  if (!crossed.length) return false;
  for (const warning of crossed) warning.perfect = true;
  const p = game.player;
  p.dashCooldown = 0; p.ward = 1;
  game.emit('perfectDash', {
    x:p.x, z:p.z, fromX:path[0].x, fromZ:path[0].z, cells:path, color:'#54f6dd',
    bossId: crossed.find(w => w.bossId)?.bossId,
    echo: crossed.some(w => w.response),
  });
  return true;
}
