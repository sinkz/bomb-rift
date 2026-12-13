import { formatNumber, setHTML, t } from './i18n.js';
import { escapeHTML as esc } from './ranking-view.js';
import { glyph, projectMarkup } from './hall-view.js';
import { pixelArt, pixelIcon } from './pixel-art.js';

function leader(row, i) {
  const medal = ['first', 'second', 'third'][i];
  const link = projectMarkup(row.link, 'podium', row.name);
  return `<li>
    <button translate="no" data-action="ranking" data-leader="${esc(row.playerId)}" title="${esc(t('Ver ficha')+' · '+row.name)}">
      <span class="leaders-place">${medal ? pixelArt('part-medal-'+medal) : i+1}</span>
      <span class="leaders-id"><b translate="no">${esc(row.name)}</b><small>${formatNumber(row.score)} PTS</small></span>
      ${link ? '' : glyph('right')}
    </button>
    ${link}
  </li>`;
}

export function leadersMarkup(rows) {
  if (!rows.length) return '';
  return `<button class="leaders-open" data-leaders-toggle aria-label="Ver Top 5" aria-expanded="false" aria-controls="leaders-board">
      ${pixelIcon('Trophy')} Top 5 ${glyph('right')}
    </button>
    <div id="leaders-board">
      <header>${pixelIcon('Trophy')}<strong>Top 5</strong>
        <button data-action="ranking">Ver ranking ${glyph('right')}</button>
        <button data-leaders-toggle aria-label="Recolher Top 5" title="Recolher Top 5">${glyph('down')}</button>
      </header>
      <ol>${rows.slice(0,5).map(leader).join('')}</ol>
    </div>`;
}

export function drawLeaders(host, rows) {
  let aside = host.querySelector('.leaders');
  if (!rows.length) { aside?.remove(); return; }
  if (!aside) {
    aside = document.createElement('aside');
    aside.className = 'leaders';
    aside.setAttribute('aria-label', t('Top 5 global'));
    host.append(aside);
  }
  // Don't take the focus away from the player on return from the hall.
  const html = leadersMarkup(rows);
  if (html === aside.source) return;
  const focused = aside.contains(document.activeElement) && document.activeElement;
  const player = focused && focused.closest('li')?.querySelector('[data-leader]').dataset.leader;
  const expanded = aside.querySelector('.leaders-open')?.getAttribute('aria-expanded') === 'true';
  setHTML(aside, html);
  aside.source = html;
  if (expanded) aside.querySelector('.leaders-open').setAttribute('aria-expanded','true');
  if (focused) {
    const row = [...aside.querySelectorAll('[data-leader]')].find(b => b.dataset.leader === player);
    (row || aside.querySelector(expanded ? 'header button' : '.leaders-open')).focus({preventScroll:true});
  }
}

export function handleLeaders(root) {
  const expandedButton = () => root.querySelector('.leaders-open[aria-expanded="true"]');
  function toggle(button, open) {
    const aside = button.closest('.leaders');
    aside.dataset.collapsed = String(!open);
    button.setAttribute('aria-expanded',String(open));
    (open ? aside.querySelector('[data-leader]') : button).focus({preventScroll:true});
  }
  root.addEventListener('click', e => {
    const trigger = e.target.closest('[data-leaders-toggle]');
    if (trigger) toggle(root.querySelector('.leaders-open'),trigger.classList.contains('leaders-open'));
  });
  root.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !e.target.closest('.leaders')) return;
    const expanded = expandedButton();
    if (!expanded) return;
    e.preventDefault();
    e.stopPropagation();
    toggle(expanded,false);
  });
  const closeOutside = e => {
    if (e.target.closest('.leaders')) return;
    const button = expandedButton();
    if (button) {
      button.closest('.leaders').dataset.collapsed = 'true';
      button.setAttribute('aria-expanded','false');
    }
  };
  root.addEventListener('pointerdown', closeOutside);
  root.addEventListener('focusin', closeOutside);
}
