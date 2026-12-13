import { difficultyName } from './expedition-ui.js';
import { CAMPAIGN_LENGTH, stageFor } from './campaign.js';
import { t, formatNumber, formatDate } from './i18n.js';
import { pixelIcon, pixelArt } from './pixel-art.js';
import { sheet } from './pixel-atlas.js';
import { escapeHTML as esc, scoreLabels, scoreRules } from './ranking-view.js';

const n = value => formatNumber(value || 0);
const two = i => String(i).padStart(2, '0');
const date = value => formatDate(value, { day:'2-digit', month:'short', year:'numeric' });
const level = run => difficultyName(run.report?.difficulty);
const clock = time => `${Math.floor(time / 60)}:${two(time % 60)}`;
const paths = {
  refresh:'M20 11a8 8 0 1 0-2 6M20 4v7h-7',
  right:'M9 5l7 7-7 7', left:'M15 5l-7 7 7 7', down:'M5 8l7 7 7-7',
  global:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18Z',
  local:'M3 4h18v13H3zM8 21h8M12 17v4',
  profile:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7',
  arrow:'M5 19 19 5M6 5h13v13',flag:'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
  list:'M3 5h1M8 5h13M3 12h1M8 12h13M3 19h1M8 19h13',
  pen:'m4 16 12-12 4 4L8 20l-5 1zM13 7l4 4',
};
export const glyph = name => `<svg class="hall-glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
export const scopes = {global:'Global', local:'Local', profile:'Meu perfil'};

export function hallFrame(scope, localOnly = false) {
  const tabs = Object.entries(localOnly ? {local:scopes.local} : scopes).map(([key, title]) => `<button data-board-scope="${key}" aria-pressed="${key === scope}">${glyph(key)}${title}</button>`);
  return `<header class="hall-head">
    ${pixelIcon('Trophy')}
    <div><span class="hall-kicker">Temporada das expedições · Beta</span><h2 id="modal-title">Salão das Faíscas</h2></div>
    <nav aria-label="Classificação">${tabs.join('')}</nav>
  </header>
  <div class="hall-main">
    <section class="hall-table" aria-label="Classificação">
      <div class="hall-tools">
        <label>${glyph('flag')}<select data-board-stage aria-label="Fase"><option value="0">Todas as fases</option>
          ${Array.from({length:CAMPAIGN_LENGTH},(_,i)=>`<option value="${i+1}">${two(i+1)} · ${stageFor(i+1).name}</option>`).join('')}</select>${glyph('down')}</label>
        <button class="hall-edit" data-edit-profile>${glyph('pen')}Editar perfil</button>
        <button data-board-refresh aria-label="Atualizar" title="Atualizar">${glyph('refresh')}</button>
      </div>
      <div class="hall-columns"><span>#</span><span class="hall-label"><span data-hall-name>Jogador</span><span data-hall-mode>Dificuldade</span></span><span>Fase</span><span>Pontos</span></div>
      <div data-board-body></div>
      <footer class="hall-pager">
        <button data-board-prev aria-label="Página anterior">${glyph('left')}<span>Anterior</span></button>
        <span data-board-page aria-live="polite"></span>
        <button data-board-next aria-label="Próxima página"><span>Próxima</span>${glyph('right')}</button>
      </footer>
    </section>
    <section class="hall-side" aria-label="Ficha da expedição">
      <button data-board-list>${glyph('left')}Voltar à lista</button>
      <div class="hall-detail"></div>
    </section>
  </div>`;
}

// The server provides twenty entries per request. Each screen fits a divisor
// of that batch, so changing orientation never changes the selected player.
export function pageSize(height) {
  return [10,5,4,2].find(count => height >= count * 44) || 1;
}

function placeMarkup(index, scope, row) {
  if (scope === 'profile') return pixelIcon(row.published ? 'Check' : 'Trophy');
  return index <= 3 ? pixelArt('part-medal-'+['first','second','third'][index-1]) : two(index);
}
export function entryMarkup(row, index, active, scope, offset) {
  const position = offset + index + 1;
  const name = scope === 'global' ? `<b translate="no">${esc(row.name)}</b>` :
    `<b>${scope === 'profile' ? (row.published ? 'Publicada' : 'Publicar ficha') : (row.victory ? 'Vitória' : 'Expedição')}</b>`;
  const link = scope === 'global' ? projectMarkup(row.link, 'shortcut', row.name) : '';
  return `<li><button class="hall-row" data-entry="${index}" aria-pressed="${active}" data-place="${position}" tabindex="${active?0:-1}">
    <span class="hall-place">${position<=3 && scope!=='profile' ? `<span class="hall-pos">${position}</span>` : ''}${placeMarkup(position,scope,row)}</span>
    <span class="hall-runner">${name}<small>${scope === 'global' ? level(row) : date(row.date)}</small></span>
    <span class="hall-round">${two(Number(row.stage))}</span>
    <strong>${n(row.score)}</strong>${link ? '' : glyph('right')}
  </button>${link}</li>`;
}

export function noticeMarkup(status, scope, stage) {
  const empty = {
    global:['O salão espera sua primeira lenda.', 'Conclua uma expedição e publique seus pontos.'],
    local:['Seu nome pertence aqui.', 'Conclua uma expedição para registrar seu primeiro resultado.'],
    profile:['Nenhuma expedição salva no servidor.', 'Você pode preparar seu perfil agora.']
  };
  let [title, text] = stage ? ['Nenhum resultado nesta fase.', 'Experimente outra fase ou veja a classificação geral.'] : empty[scope];
  if (status === 'failed') [title, text] = ['Ranking global indisponível no momento.', 'Seus recordes locais continuam disponíveis.'];
  if (status === 'loading') [title,text] = ['Buscando lendas da fenda…',''];
  const actions = status === 'loading' ? '' : status === 'failed'
    ? '<button data-board-retry>Tentar de novo</button><button data-show-local>Ver local</button>'
    : stage ? '<button data-all-stages>Todas as fases</button>'
    : scope === 'profile' ? '' : '<button data-action="close-modal">Voltar</button>';
  return `<div class="hall-notice" role="status"><div class="hall-celebration" aria-hidden="true"></div>
     <h3>${title}</h3><p>${text}</p><div>${actions}</div></div>`;
}

export function projectMarkup(link, variant = 'featured', name = '') {
  if (!link) return '';
  let url;
  try { url = new URL(link.url); } catch { return ''; }
  if (url.protocol !== 'https:' || url.username || url.password) return '';
  const host = `<b translate="no">${esc(url.hostname)}</b>`;
  const label = [t('Visitar projeto'), name, url.hostname];
  let content = variant === 'podium' ? host : '';
  if (variant === 'featured') {
    const total = link.clicks >= 100000 ? formatNumber(link.clicks,{notation:'compact',maximumFractionDigits:1}) : n(link.clicks);
    content = `<span>${t('Visitar projeto')}${host}</span><small>${total} ${t('cliques de saída')}</small>`;
    label.push(n(link.clicks)+' '+t('cliques de saída'));
  }
  const description = esc([...label,t('Abre em outra aba')].filter(Boolean).join(' · '));
  return `<a class="project-${variant}" href="${esc(url.href)}" target="_blank" translate="no" rel="noopener noreferrer nofollow ugc"
    data-project-link="${esc(link.id)}" aria-label="${description}" title="${description}">${content}${glyph('arrow')}</a>`;
}
const stat = (icon,label,value) => `<div>${pixelIcon(icon)}<span>${label}</span><b>${value}</b></div>`;
export function detailMarkup(row, scope, index) {
  const stage = stageFor(row.stage), world = stage.world, metrics = row.report?.metrics || {};
  const featured = scope === 'global' ? row.position === 1 : scope === 'local' && index === 0;
  const isPublic = scope === 'global';
  const title = isPublic ? `<span translate="no">${esc(row.name)}</span><small translate="no">#${esc(row.playerId.slice(0,4))}</small>` :
    `${row.victory ? 'Campanha concluída' : 'Expedição'} <small>${date(row.date)}</small>`;
  const player = isPublic && (row.tagline || row.link) ? `<section class="hall-spotlight">
    ${projectMarkup(row.link, 'featured', row.name)}${row.tagline ? `<p translate="no">${esc(row.tagline)}</p>` : ''}</section>` : '';
  return `<article class="hall-card" style="--world-color:${world.color}">
    <div class="hall-summary">
      <div class="hall-illustration" aria-hidden="true">${featured?'<i class="hall-celebration"></i>': sheet('guardian-art',stage.worldIndex)}</div>
      <div class="hall-id"${isPublic && [...row.name].length>13 ? ' data-long-name' : ''}>
        <span class="hall-kicker">${isPublic ? `#${Number(row.position)} · ${row.victory?'Vitória':'Expedição'}` : scope === 'profile' ? (row.published ? 'Publicada' : 'Não publicada') : 'Neste navegador'}</span>
        <h3>${title}</h3>
        <strong>${n(row.score)} <small>PTS</small></strong>
      </div>
    </div>
    <div class="hall-scroll" tabindex="0" aria-label="Detalhes">
      ${player}
      <div class="hall-destination"><span>Fase ${two(Number(row.stage))}</span> <b>${world.name}</b> · ${level(row)}</div>
      <div class="hall-feats">
        ${stat('Skull','Abates',n(row.kills ?? (metrics.normalKills || 0) + (metrics.miniKills || 0)))}
        ${stat('Bomb','Bombas',n(metrics.bombsPlaced))}
        ${stat('Timer','Tempo',clock(row.seconds))}
        ${stat('Target','Dano causado',n(metrics.damageDealt))}
        ${stat('Heart','Dano recebido',n(metrics.damageTaken))}
        ${stat('Sparkles','Maior combo',n(metrics.maxCombo))}
      </div>
      <p class="hall-small">${world.boss} · ${stage.name}${isPublic ? ' · '+date(row.date) : ''}</p>
    </div>
    <div class="hall-actions">
      ${row.breakdown ? `<button data-score-open>${glyph('list')}Ver pontuação</button>` : ''}
      ${scope==='profile' && !row.published ? '<button class="hall-highlight" data-publish-run>Publicar ficha</button>' : ''}
      ${isPublic ? `<button data-report-player="${esc(row.playerId)}">${glyph('flag')}Denunciar</button>` : ''}
    </div>
  </article>`;
}

// Keep the score sheet small enough to compare stages without losing the total.
const partNames = {
  kills:'Inimigos', minis:'Minichefes', champions:'Campeões', routed:'Fuga do guardião', boss:'Guardião',
  crates:'Caixas', crystals:'Cristais', levels:'Níveis', masteries:'Despertares', victory:'Vitória',
  combo:'Combo', speed:'Velocidade', health:'Vida restante', flawless:'Sem dano',
};
export function stageMarkup(stage) {
  const parts = Array.isArray(stage.parts) ? stage.parts.filter(part => part && Object.hasOwn(partNames,part.id)) : [];
  const strongest = parts.reduce((best,p) => !best || p.points > best.points ? p : best, null);
  return `<div class="hall-ledger">${parts.map(part=>`
    <button data-reason="${part.id}" aria-pressed="${strongest===part}" aria-description="${scoreRules[part.id]}">
      <span>${partNames[part.id]}</span><b>+${n(part.points)}</b>
    </button>`).join('')}</div>
    <div class="hall-rule" aria-live="polite">${strongest ? ruleMarkup(strongest.id) : ''}</div>
    <div class="hall-math"><span>${n(stage.subtotal)} × ${formatNumber(stage.multiplier/100)}</span>
      <strong>= ${n(stage.total)} PTS</strong></div>`;
}
export const ruleMarkup = id => `<b>${scoreLabels[id]}</b> <span>${scoreRules[id]}</span>`;

export function tailMarkup(scope, free, size, row, best) {
  if (free < 2) return '';
  const message = {
    global:['Melhor expedição por jogador', 'Cliques no seu projeto não alteram sua posição.'],
    local:['Expedições neste navegador', 'Aqui ficam os seus dez melhores resultados locais.'],
    profile:['Suas expedições', 'Escolha uma expedição para publicar no ranking global.'],
  }[scope];
  const stage = stageFor(row.stage);
  const record = scope==='global' && best
    ? `<p><b>Seu recorde local</b> <strong>${n(best.score)} PTS</strong></p>` : '';
  return `<aside class="hall-tail" style="height:${free*100/size}%">
    <div>${sheet('island-art',stage.worldIndex)}
      <span>${message[0]}</span><small>${message[1]}</small>${record}</div>
  </aside>`;
}
export const backToEntry = `<button class="hall-back" data-entry-back>${glyph('left')}Voltar à ficha</button>`;
export function ledgerMarkup(breakdown) {
  const stages = breakdown.stages || [breakdown];
  return `<div class="hall-subview">${backToEntry}<div class="hall-equation">
      <div><small>Subtotal</small><b>${n(breakdown.subtotal)}</b></div>
      <div><small>${breakdown.difficulty ? difficultyName(breakdown.difficulty) : 'Fase'}</small><b>× ${formatNumber(breakdown.multiplier/100)}</b></div>
      <div><small>Total</small><b>${n(breakdown.total)}</b></div></div>
      <label><select aria-label="Fase" data-ledger-stage>${stages.map((item,i)=>`<option value="${i}">Fase ${two(Number(item.stage) || 1)} · ${n(item.total)} PTS</option>`).join('')}</select></label>
      <div class="hall-scroll" data-ledger-body>${stages.length?stageMarkup(stages[0]):''}</div>
    </div>`;
}
