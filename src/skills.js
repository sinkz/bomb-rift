import { despertaEm, tetoDe, vagaReservada, momentoDeJurar, NIVEL_JURADO } from './oath.js';

// Run-only skills. The fifth selection awakens a mastery; healing is consumable.
// Quem jurou a uma delas desperta na QUARTA -- ver src/oath.js.
export const MASTERY_LEVEL = 5;
export const SKILLS = [
  { id: 'power', name: 'Pólvora instável', icon: 'Flame', branch: 'DESTRUIÇÃO', desc: '+1 de dano em todas as explosões.', color: '#ff985c', max: MASTERY_LEVEL, mastery: 'Sol azul', awakening: 'Explosões azuis e mais +2 de dano.' },
  { id: 'range', name: 'Rastro de fogo', icon: 'Expand', branch: 'DESTRUIÇÃO', desc: '+1 bloco de alcance. A partir da quarta escolha, também +1 de dano.', color: '#ff985c', max: 5, mastery: 'Lança de cerco', awakening: 'A explosão atravessa a primeira caixa em cada direção.' },
  { id: 'capacity', name: 'Bolsos sem fundo', icon: 'Bomb', branch: 'ARSENAL', desc: '+1 bomba simultânea. Mais caos, mais possibilidades.', color: '#b5a0ff', max: 5, mastery: 'Grande final', awakening: 'A bomba que ocupa a última vaga ganha +4 de dano.' },
  { id: 'speed', name: 'Passos fantasma', icon: 'Wind', branch: 'MOBILIDADE', desc: 'Mova-se 10% mais rápido pela masmorra.', color: '#72dcc5', max: 5, mastery: 'Intangível', awakening: 'A proteção de cada esquiva passa a durar 1 segundo.' },
  { id: 'health', name: 'Coração de pedra', icon: 'Heart', branch: 'VITALIDADE', desc: '+25 de vida máxima e recupera 35 de vida.', color: '#fb7993', max: MASTERY_LEVEL, mastery: 'Fortaleza viva', awakening: 'Recupera toda a vida e ganha 20% de armadura adicional.' },
  { id: 'magnet', name: 'Chamado da fenda', icon: 'Magnet', branch: 'COLETA', desc: 'Atrai cristais a uma distância maior.', color: '#72dcc5', max: 5, mastery: 'Órbita vital', awakening: '+3 de raio de coleta. Cada cristal coletado cura 1 de vida.' },
  { id: 'fuse', name: 'Pavio curto', icon: 'Timer', branch: 'ARSENAL', desc: 'Bombas explodem 12% mais rápido.', color: '#b5a0ff', max: 5, mastery: 'Primeira faísca', awakening: 'Plantar uma bomba com todas as vagas livres concede +3 de dano a ela.' },
  { id: 'dash', name: 'Salto dimensional', icon: 'Zap', branch: 'MOBILIDADE', desc: 'Reduz em 18% a recarga da esquiva.', color: '#72dcc5', max: 5, mastery: 'Dança da fenda', awakening: 'Cada abate devolve 0,6s da recarga da esquiva.' },
  { id: 'heal', name: 'Segundo fôlego', icon: 'HeartPulse', branch: 'VITALIDADE', desc: 'Recupera 50 de vida imediatamente.', color: '#fb7993', max: Infinity },
  { id: 'vampire', name: 'Pacto carmesim', icon: 'Droplets', branch: 'VITALIDADE', desc: 'Derrotar um monstro recupera +2 de vida.', color: '#fb7993', max: 5, mastery: 'Sangue imortal', awakening: 'Abater com a vida cheia restaura um escudo. Não acumula cargas.' },
  { id: 'chain', name: 'Arco voltaico', icon: 'Zap', art: 'relic-overdrive', branch: 'TEMPESTADE', desc: 'Ao acertar uma explosão, raios saltam para até 2 inimigos próximos. +1 dano elétrico por nível.', color: '#f5d37f', max: 5, mastery: 'Tempestade viva', awakening: 'O raio salta para até 5 inimigos e causa 5 de dano por alvo.' },
  { id: 'frost', name: 'Cristal de inverno', icon: 'Snowflake', art: 'relic-frost', branch: 'CONTROLE', desc: 'Explosões desaceleram inimigos. Cada escolha prolonga o efeito.', color: '#8bdfff', max: 5, mastery: 'Zero absoluto', awakening: 'Congela inimigos por 2s; atingir um alvo congelado causa +2 de dano. Chefes resistem.' },
  { id: 'shrapnel', name: 'Rosa de estilhaços', icon: 'Expand', art: 'relic-pierce', branch: 'DESTRUIÇÃO', desc: 'Adiciona raios diagonais às bombas. Alterna melhorias de alcance diagonal e dano.', color: '#f9b68d', max: 5, mastery: 'Supernova', awakening: 'As quatro diagonais alcançam 4 blocos. Todas as bombas ganham +1 de dano.' },
  { id: 'ward', name: 'Égide de cristal', icon: 'Shield', art: 'relic-shell', branch: 'VITALIDADE', desc: 'Restaura um escudo periodicamente. Cada escolha reduz o intervalo em 2s.', color: '#b3e5d4', max: 5, mastery: 'Santuário portátil', awakening: 'Um novo escudo a cada 6s. Ao bloquear, cura 10 de vida.' },
  { id: 'alchemy', name: 'Alquimia da fenda', icon: 'Gem', art: 'relic-magnet', branch: 'COLETA', desc: '+12% de experiência por cristal. Evolua mais vezes nesta fase.', color: '#d2a2ff', max: 5, mastery: 'Pedra filosofal', awakening: 'Forjar habilidades custa 25% menos cristais.' },
  { id: 'afterglow', name: 'Rastro de cometa', icon: 'Wind', art: 'gear-wind-boots', branch: 'MOBILIDADE', desc: 'Sua esquiva causa dano instantâneo aos inimigos atravessados. +1 dano por nível.', color: '#6cf0d8', max: 5, mastery: 'Queda de estrela', awakening: 'A esquiva causa 8 de dano e explode em cruz ao chegar, sem ferir você.' },
];

export const skillById = id => SKILLS.find(s => s.id === id);

// Rarity weights only the first discovery. A build that has already started
// keeps its upgrade odds and the oath, rescue and partner slots stay guaranteed.
const discovery = { chain: 1, frost: 1, ward: 1, afterglow: 1, vampire: 2, shrapnel: 2 };
const weights = [8, 6, 3];
export function offerRank(game, skill) {
  const level = game.skillLevels[skill.id] || 0;
  const target = oathEffect(game, skill.id) === 'swear' ? NIVEL_JURADO : despertaEm(game, skill.id);
  if (skill.mastery && level === target - 1) return 3;
  return discovery[skill.id] || 0;
}

function discover(game, choices) {
  const weight = s => weights[game.skillLevels[s.id] ? 0 : discovery[s.id] || 0];
  let roll = game.random() * choices.reduce((total, skill) => total + weight(skill), 0);
  for (const skill of choices) {
    roll -= weight(skill);
    if (roll < 0) return skill;
  }
  return choices.at(-1);
}

// Each card has exactly one partner. One pick can complete one pair, so the
// preview on the card always describes the entire bonus it will unlock.
export const SYNERGIES = [
  { id: 'longshot', skills: ['power', 'range'], name: 'Sol distante', color: '#ffa85b', desc: 'Bombas causam +2 de dano a 3 ou mais casas do centro.' },
  { id: 'cascade', skills: ['capacity', 'fuse'], name: 'Efeito dominó', color: '#c39aff', desc: 'Bombas detonadas por outra bomba causam +3 de dano.' },
  { id: 'comet', skills: ['dash', 'afterglow'], name: 'Cometa duplo', color: '#68ecd7', desc: 'A esquiva causa +2 de dano e recupera 1s de recarga ao acertar.' },
  { id: 'bastion', skills: ['health', 'ward'], name: 'Coração de aço', color: '#99ebbe', desc: 'Cada bloqueio de escudo recupera 15 de vida.' },
  { id: 'conduit', skills: ['magnet', 'alchemy'], name: 'Fluxo astral', color: '#d2a2ff', desc: 'Cada coleta de cristais reduz em 0,5s a recarga da esquiva e do selo.' },
  { id: 'bloodmoon', skills: ['heal', 'vampire'], name: 'Lua de sangue', color: '#ff8399', desc: 'Com metade da vida ou menos, cada abate cura mais 5 de vida.' },
  { id: 'thunder', skills: ['frost', 'chain'], name: 'Raio polar', color: '#8bdfff', desc: 'Raios causam +1 de dano e congelam a horda por 1s.' },
  { id: 'flare', skills: ['speed', 'shrapnel'], name: 'Flor do vento', color: '#f9bd79', desc: 'Ao fim da esquiva, estilhaços causam 3 de dano nas quatro diagonais vizinhas.' },
];

export function synergyFor(game, id) {
  if (game.skillLevels[id]) return null;
  return SYNERGIES.find(pair => pair.skills.includes(id) && pair.skills.some(key => game.skillLevels[key])) || null;
}

const attack = new Set(['power', 'range', 'chain', 'afterglow', 'shrapnel', 'fuse', 'capacity']);
const rescue = new Set(['health', 'heal', 'ward']);
const availableCards = game => SKILLS.filter(s =>
  (game.skillLevels[s.id] || 0) < tetoDe(game, s) && (s.id !== 'heal' || game.player.hp < game.player.maxHp));

export function hasAlternatives(game) {
  return availableCards(game).some(s => !game.offers.some(old => old.id === s.id));
}

// Keep the oath, then offer a way to build sideways as well as up. A paid
// reroll replaces every non-sworn card, unless the pool itself is exhausted.
export function draftSkills(game, reroll = false) {
  const available = availableCards(game);
  if (!available.length) return [skillById('heal')];
  const hand = [];
  const take = skill => {
    if (!skill) return;
    hand.push(skill);
    available.splice(available.indexOf(skill), 1);
  };
  const pick = pool => pool[Math.floor(game.random() * pool.length)];
  const sworn = vagaReservada(game.oath, available);
  take(sworn);
  const fresh = () => available.filter(s => !game.offers?.some(prev => prev.id === s.id));
  const pool = () => reroll && fresh().length ? fresh() : available;
  if (!sworn) {
    const owned = pool().filter(s => s.mastery && game.skillLevels[s.id]);
    if (owned.length) take(pick(owned.flatMap(s => Array(game.skillLevels[s.id]).fill(s))));
    else {
      const starters = pool().filter(s => attack.has(s.id));
      if (starters.length) take(discover(game, starters));
    }
  }
  if (game.player.hp <= game.player.maxHp * .35 && !hand.some(s => rescue.has(s.id))) {
    const lifelines = pool().filter(s => rescue.has(s.id));
    if (lifelines.length) take(pick(lifelines));
  }
  const pairs = pool().filter(s => synergyFor(game, s.id));
  if (pairs.length) take(pick(pairs));
  while (hand.length < 3 && available.length) {
    const recent = fresh();
    const candidates = recent.length ? recent : available;
    const diverse = candidates.filter(s => !hand.some(card => card.branch === s.branch));
    // A wildcard may share a branch. Otherwise a guaranteed shield or heal
    // at low health would make the drain card impossible to discover.
    take(discover(game, hand.length === 2 ? [...diverse, ...candidates] : diverse.length ? diverse : candidates));
  }
  return hand;
}

export function oathEffect(game, id) {
  if (game.phase !== 'upgrade') return null;
  if (momentoDeJurar(game)) return skillById(id)?.mastery ? 'swear' : 'skip';
  if (!game.oath || game.oathBroken || game.masteries.includes(game.oath)) return null;
  return game.oath === id ? 'keep' : 'break';
}

export function masteryProgress(game, id) {
  const skill = skillById(id), level = game.skillLevels[id] || 0;
  const effect = oathEffect(game, id);
  const notice = effect === 'break' ? 'ROMPE O JURAMENTO' : effect === 'skip' ? 'SEM JURAMENTO' : '';
  if (!skill?.mastery) return `<small class="mastery-consumable">CURA IMEDIATA${notice ? ` · ${notice}` : ''}</small>`;
  // O alvo e de quem joga, nao do catalogo: a jurada fecha em quatro. Mostrar
  // cinco pips para ela seria prometer um degrau que nao existe mais.
  const alvo = effect === 'swear' ? NIVEL_JURADO : despertaEm(game, id);
  const jurada = effect === 'swear' || (game.oath === id && !game.oathBroken);
  const offering = game.phase === 'upgrade';
  const awakened = level >= alvo, next = offering && level === alvo - 1;
  const ordinal = alvo === 4 ? 'QUARTA' : 'QUINTA';
  const value = awakened ? 'DESPERTA' : `${Math.min(alvo, level + Number(offering))}/${alvo}`;
  const pips = Array.from({length:alvo}, (_, i) => `<i class="${i < level ? 'filled' : offering && i === level ? 'next' : ''}"></i>`).join('');
  const when = next ? 'NESTA ESCOLHA: ' : awakened ? '' : `<span class="mastery-when">NA ${ordinal} ESCOLHA: </span>`;
  return `<span class="mastery-progress ${awakened ? 'awakened' : next ? 'awakening-next' : ''}${jurada ? ' sworn' : ''}">
    <span class="mastery-pips" aria-hidden="true">${pips}</span>
    <b>${value} · ${skill.mastery}${jurada && !awakened ? ' · JURADA' : ''}</b>
    <small>${when}${skill.awakening}</small>
    ${notice ? `<b class="oath-break">${notice}</b>` : ''}
  </span>`;
}
