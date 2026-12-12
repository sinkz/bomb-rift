import { pixelArt } from './pixel-art.js';
import { localeTag } from './i18n.js';
import { skillById } from './skills.js';
import { despertaEm } from './oath.js';

// One shared 3 × 2 atlas. Only skill IDs use it, so the original relics and
// equipment retain their own art everywhere they appear together.
const crests = ['chain','frost','ward','afterglow','vampire','shrapnel'];
const atlas = new URL('./assets/overdrive/skill-crests.webp', import.meta.url).href;
export function skillArt(id) {
  const tile = crests.indexOf(id);
  if (tile >= 0) {
    const x = (tile % 3) * 256, y = Math.floor(tile / 3) * 256;
    return `<svg class="pixel-art skill-art" data-pixel-art="skill-${id}" viewBox="${x} ${y} 256 256" width="24" height="24" style="overflow:hidden" aria-hidden="true" focusable="false"><image href="${atlas}" width="768" height="512"/></svg>`;
  }
  return pixelArt(skillById(id)?.art || (id.includes('-') ? id : `skill-${id}`), 'skill-art') || pixelArt('skill-capacity', 'skill-art');
}

export function skillPreview(game, id) {
  const p = game.player;
  const decimal = n => n.toLocaleString(localeTag(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const stats = {
    power: [p.damage, p.damage + 1, 'DANO'], range: [p.range, p.range + 1, 'BLOCOS'], capacity: [p.capacity, p.capacity + 1, 'BOMBAS'],
    speed: [decimal(1 / p.step), decimal(1 / (p.step * .9)), 'BLOCOS / S'], health: [p.maxHp, p.maxHp + 25, 'VIDA MÁXIMA'],
    magnet: [Math.floor(p.magnet), Math.floor(p.magnet) + 1, 'RAIO DE COLETA'], fuse: [decimal(p.fuse), decimal(p.fuse * .88), 'SEGUNDOS'],
    dash: [decimal(p.dashMax), decimal(p.dashMax * .82), 'RECARGA'], heal: [p.hp, Math.min(p.maxHp, p.hp + 50), 'VIDA'], vampire: [p.vampire, p.vampire + 2, 'CURA POR ABATE'],
  };
  const level = game.skillLevels[id] || 0;
  const awakens = level + 1 === despertaEm(game, id);
  const lightning = game.synergies?.includes('thunder') ? 1 : 0;
  const comet = game.synergies?.includes('comet') ? 2 : 0;
  const chill = n => decimal(Math.max(n ? 1+n*.3 : 0, game.relics?.includes('frost') ? 2.5 : 0));
  Object.assign(stats, {
    chain: [level+lightning, (awakens ? 5 : level+1) + (game.skillLevels.frost ? 1 : 0), 'DANO ELÉTRICO'],
    frost: [chill(level), chill(level+1), 'LENTIDÃO / S'],
    shrapnel: [Math.ceil(level/2), awakens ? 4 : Math.ceil((level+1)/2), 'ALCANCE DIAGONAL'],
    ward: [level ? 20-level*2 : '—', awakens ? 6 : 20-(level+1)*2, 'RECARGA / S'],
    alchemy: [level*12+'%', (level+1)*12+'%', 'BÔNUS DE XP'],
    afterglow: [level+comet, (awakens ? 8 : level+1) + (game.skillLevels.dash ? 2 : 0), 'DANO DA ESQUIVA'],
  });
  if (!awakens && id === 'shrapnel' && [1,3].includes(level)) stats.shrapnel=[p.damage,p.damage+1,'DANO'];
  if (awakens && id === 'power') stats.power[1] += 2;
  if (awakens && id === 'magnet') stats.magnet[1] += 3;
  const [before, after, unit] = stats[id] || [level,level+1,'NÍVEL'];
  return `<span class="skill-stat-change"><span>${before}</span><span class="stat-arrow">→</span><strong>${after}</strong><small>${unit}</small></span>`;
}
