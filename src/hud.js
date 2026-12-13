import { sparkPortrait as faceArt } from './cloth-dye.js';
import { formatNumber, setHTML, setText, insertHTML, t } from './i18n.js';
import { sheet } from './pixel-atlas.js';
import { SKILLS } from './game.js';
import { skillArt } from './skill-art.js';
import { GEAR, OUTFITS, RESOURCES } from './legacy.js';
import { rpgArt } from './rpg-art.js';
import { seloPorId } from './sigils.js';
import { ENEMY_NAMES, relicById } from './campaign.js';
import { CHAMPIONS } from './champions.js';
import { perfectNearby } from './frenzy.js';
import { encounterSignal, rivalBeacon } from './battle-signals.js';
import { CaptionLanes, hordeCaption } from './combat-captions.js';
import { local as L } from './story/assets.js';
import { BEAT } from './story/score.js';

const escapeText = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class GameHud {
  constructor(game, { icon, icons }) {
    this.game = game; this.icon = icon; this.icons = icons; this.floaters = []; this.labels = new Map(); this.last = ''; this.buildStamp = ''; this.lifeRatio = 1;
    const face = faceArt(game.meta.outfit);
    insertHTML(document.querySelector('.arena-card'), 'beforeend', `
      <div class="combat-shade"></div><div class="hurt-vignette"></div>
      <div class="combat-hud">
        <div class="hud-rail hud-rail-tl">
          <div class="hero-hud"><div class="hero-portrait"><span class="hero-face">${face}</span><b id="combat-level">1</b></div><div class="hero-vitals"><div class="hero-heading"><strong>FAÍSCA</strong></div><div class="life-readout">${icon('Heart')}<strong id="combat-hp">100</strong><span id="combat-maxhp">/ 100</span><span id="combat-hp-state">VITALIDADE</span></div><div class="life-gauge" role="progressbar" aria-label="Vida do personagem" aria-valuemin="0" id="combat-life-gauge"><span class="life-ghost" id="combat-life-ghost"></span><span id="combat-life"></span><div class="life-notches"></div></div><div class="combat-xp"><span id="combat-xp-fill"></span></div><div class="hero-subline"><span id="combat-xp-text">0 / 36 XP</span><span id="combat-status">EXPLORADOR DA FENDA</span></div><button class="combat-lives" data-action="build" aria-label="Vidas e compra de vida extra">${icon('HeartPulse')}<b id="combat-lives">1 VIDA</b><small id="combat-difficulty">Easy</small></button></div></div>
          <div class="combat-location"><span id="combat-round">01</span><div><small id="combat-objective">SOBREVIVA À HORDA</small><strong id="combat-biome">RUÍNAS DO CREPÚSCULO</strong></div></div>
          <div class="player-status-chips"><span id="combat-ward" hidden>✦ ESCUDO</span><span id="combat-slow" hidden>❄ LENTO · SHIFT</span></div>
        </div>
        <div class="hud-rail hud-rail-tr">
          <div class="loot-hud"><div class="loot-token crystals">${icon('Gem')}<b id="combat-crystals">0</b><span>CRISTAIS</span></div><div class="loot-token">${icon('Skull')}<b id="combat-kills">0</b><span>ABATES</span></div></div>
          <div class="material-hud"><small>MATERIAIS DA EXPEDIÇÃO</small><div class="material-strip">${['scrap', 'cores'].map(id => `<span style="--resource-color:${RESOURCES[id].color}" title="${RESOURCES[id].name}: coleta desta fase">${rpgArt(id)}<b id="combat-${id}">0</b></span>`).join('')}</div></div>
          <div class="combo-hud" id="combo-hud"><strong id="combat-combo">2×</strong><span>CAOS EM CADEIA</span><div><span id="combo-fill"></span></div></div>
        </div>
        <div class="ability-dock"><button class="action-slot bomb-action" data-action="bomb" aria-label="Colocar bomba"><span class="action-key">ESPAÇO</span><span class="action-art" style="--skill-color:#ffab6b">${skillArt('capacity')}</span><span class="action-counter" id="combat-bombs">2/2</span><strong>BOMBA</strong><div class="action-mini" id="combat-bomb-pips"></div></button><button class="action-slot dash-action" data-action="dash" aria-label="Esquivar"><span class="action-key">SHIFT</span><span class="action-art" style="--skill-color:#76ead1">${skillArt('dash')}</span><span class="cooldown-wipe" id="dash-wipe"></span><span class="cooldown-number" id="combat-dash"></span><strong>ESQUIVA</strong><small id="dash-ready-label">PRONTA</small></button><button class="action-slot sigil-action hidden" data-action="sigil" id="combat-sigil" aria-label="Usar selo"><span class="action-key">Q</span><span class="action-art" id="combat-sigil-art"></span><span class="cooldown-wipe" id="sigil-wipe"></span><span class="cooldown-number" id="combat-sigil-cd"></span><strong id="combat-sigil-name">SELO</strong><small id="sigil-ready-label">PRONTO</small></button><span class="dock-divider"></span><button class="action-slot forge-action" data-action="forge" id="combat-forge" aria-label="Forjar habilidade"><span class="action-key">E</span><span class="forge-rune">${icon('Sparkles')}</span><strong>EVOLUIR</strong><small>${icon('Gem')}<b id="combat-forge-cost">20</b></small></button></div>
        <div class="hud-rail hud-rail-bl">
          <div id="event-feed" class="event-feed" role="status" aria-live="polite"></div>
          <div class="build-hud"><button data-action="build" class="build-heading"><span>${icon('Swords')} SUA BUILD</span><kbd>B</kbd></button><div class="build-runes" id="combat-build"></div><p id="combat-build-hint">SEU PODER COMEÇA AQUI</p></div>
        </div>
        <div class="combat-tools"><div class="zoom-tools"><button class="scene-control" data-action="zoom-out" aria-label="Afastar câmera" title="Afastar câmera">−</button><span>${icon('Crosshair')}</span><button class="scene-control" data-action="zoom-in" aria-label="Aproximar câmera" title="Aproximar câmera">+</button></div><button class="combat-menu-button" data-action="settings" aria-label="Configurações do jogo">${icon('Settings2')}</button><span class="move-hint"><kbd>WASD</kbd> MOVER <kbd>ESC</kbd> PAUSAR</span></div>
      </div><div class="world-overlay" id="world-overlay"><div class="player-tag" id="player-tag"><span id="player-tag-name">VOCÊ</span><div><span id="player-tag-life"></span></div></div>
        <div id="rival-beacon" aria-hidden="true" hidden></div>
      </div>
    `);
    this.root = document.querySelector('.combat-hud');
    this.bossBar = document.querySelector('#boss-health');
    this.dashButton = this.root.querySelector('.dash-action');
    this.bombButton = this.root.querySelector('.bomb-action');
    insertHTML(this.bossBar, 'afterbegin', '<div class="boss-identity"><span id="boss-title"></span><b id="boss-phase">I · O DESPERTAR</b></div>');
    insertHTML(this.bossBar, 'beforeend', '<div class="boss-attack-readout"><span id="boss-attack-name">OBSERVE OS SINAIS NO CHÃO</span><span id="boss-quote"></span></div><div class="boss-cast-track" aria-hidden="true"><span id="boss-cast-fill"></span></div>');
    // The two act thresholds live inside the track so the player can see how far
    // the guardian is from its next escalation, not only how much life is left.
    insertHTML(this.bossBar.querySelector('.boss-track'), 'beforeend', '<i class="boss-act-mark" style="left:60%"></i><i class="boss-act-mark" style="left:30%"></i>');
    insertHTML(document.querySelector('#combat-build'), 'beforebegin', '<div class="prepared-gear" id="combat-equipment"></div><div class="relic-belt" id="combat-relics"></div>');
    // Fora do combat-hud: precisa cobrir a arena inteira nos momentos narrativos.
    insertHTML(document.querySelector('.arena-card'), 'beforeend', '<div id="cinematic" class="cinematic" role="status" aria-live="polite"></div>');
    this.el = Object.fromEntries([...document.querySelectorAll('.combat-hud [id], .world-overlay [id], #boss-health [id], #cinematic')].map(el => [el.id, el]));
  }
  /** Restart a one-shot animation class. */
  pop(el, name) { if (!el) return; el.classList.remove(name); void el.offsetWidth; el.classList.add(name); }
  update(clock) {
    const g = this.game, p = g.player, fighting = g.phase !== 'menu';
    document.body.classList.toggle('battle-cutscene', clock.mode === 'cinematic');
    document.body.classList.toggle('in-run', fighting);
    document.body.classList.toggle('boss-encounter', !!g.finale && fighting);
    this.bossBar.style.setProperty('--boss-color', g.biome.color);
    this.bossBar.classList.toggle('enraged', !!g.boss?.enraged);
    const act = g.boss?.phase || 1;
    this.bossBar.dataset.act = act;
    document.body.classList.toggle('low-health', fighting && p.hp > 0 && p.hp / p.maxHp <= .3);
    document.body.classList.toggle('boss-desperation', act >= 3 && !!g.boss && fighting);
    const state = [clock.mode, g.sigil, Math.ceil(g.sigilCooldown * 10), g.champion?.id, g.frenzy?.wave, Math.ceil(g.elapsed), g.lives, g.difficulty, g.phase, p.hp, p.maxHp, g.xp, g.level, g.crystals, g.kills, g.round, g.relics.join(','), g.bombs.length, Math.ceil(p.dashCooldown * 10), g.forgeCost, g.combo, Math.ceil(g.comboTimer * 10), g.boss?.enraged, act, g.boss?.intent, g.materials.scrap, g.materials.cores, p.ward, p.slow > 0, p.outfit, JSON.stringify(p.equipment)].join(':');
    const stamp=g.zero?state+':'+Math.floor(g.totalTime/BEAT):state;
    if (stamp === this.last) return; this.last = stamp;
    const e = this.el, ratio = Math.max(0, p.hp / p.maxHp);
    setText(e['combat-lives'], g.zero ? (g.encore?L('BIS','ENCORE'):'ZERO') : g.practice ? 'TREINO' : `${g.lives} ${g.lives === 1 ? 'VIDA' : 'VIDAS'}`);
    setText(e['combat-difficulty'],g.zero ? '124 BPM' : g.challenge.label);
    setText(e['combat-level'], g.zero?'♪':g.level); setText(e['combat-hp'], p.hp); setText(e['combat-maxhp'], `/ ${p.maxHp}`);
    setText(e['combat-hp-state'], ratio <= .3 ? 'VIDA CRÍTICA!' : 'VITALIDADE');
    // The ghost only trails a loss: healing has to read as instant, or the pale
    // bar would sit ahead of the real one and lie about how much life is there.
    e['combat-life'].style.width = `${ratio * 100}%`;
    e['combat-life-ghost'].classList.toggle('instant', ratio >= this.lifeRatio);
    e['combat-life-ghost'].style.width = `${ratio * 100}%`; this.lifeRatio = ratio;
    e['combat-life-gauge'].setAttribute('aria-valuenow', p.hp); e['combat-life-gauge'].setAttribute('aria-valuemax', p.maxHp);
    e['combat-life-gauge'].style.setProperty('--life-color', ratio <= .3 ? '#ff576c' : ratio <= .55 ? '#ffbe6a' : '#7feab5');
    if(g.zero) {
      const ward=g.voice==='lume',open=g.boss?.recovery>0;
      const beats=Math.max(0,g.nextWard-Math.floor(g.totalTime/BEAT));
      const meter=ward?1-beats/16:open?1:0;
      e['combat-xp-fill'].style.width=meter*100+'%';
      const pulse=p.ward?L('ESCUDO ATIVO','SHIELD ACTIVE'):L('ESCUDO EM ','SHIELD IN ')+beats+' ♪';
      setText(e['combat-xp-text'],ward?('LUME · '+pulse):open?L('FAÍSCA · DANO ×2','SPARK · DAMAGE ×2'):L('FAÍSCA · ESPERE O SOLO','SPARK · WAIT FOR THE SOLO'));
    } else {
      e['combat-xp-fill'].style.width = `${g.xp / g.nextXp * 100}%`; setText(e['combat-xp-text'], `${g.xp} / ${g.nextXp} XP`);
    }
    e['player-tag-life'].style.width = `${ratio * 100}%`;
    const outfit = OUTFITS.find(o => o.id === p.outfit) || OUTFITS[0];
    this.root.style.setProperty('--hero-outfit', outfit.color); this.root.style.setProperty('--hero-outfit-light', outfit.light);
    if (this.portraitOutfit !== p.outfit) { setHTML(this.root.querySelector('.hero-face'), faceArt(p.outfit)); this.portraitOutfit = p.outfit; }
    setText(e['combat-scrap'], g.materials.scrap); setText(e['combat-cores'], g.materials.cores);
    e['combat-ward'].hidden = !p.ward; e['combat-slow'].hidden = !p.slow;
    setText(e['combat-crystals'], g.crystals); setText(e['combat-kills'], g.kills);
    setText(e['combat-round'],g.zero ? 'Ø' : String(g.round).padStart(2, '0'));
    setText(e['combat-objective'], g.finale && clock.mode !== 'cinematic' ? g.champion ? 'Vença o campeão' : g.stage.kind === 'chase' ? 'Perseguição' : 'Duelo' : clock.detail);
    setText(document.querySelector('#timer-caption'), clock.title);
    document.querySelector('.round-timer').dataset.mode = clock.mode;
    document.body.classList.toggle('frenzy-active', !!g.frenzy && fighting);
    setText(e['combat-biome'], g.frenzy ? g.frenzy.wave ? `Pulso ${g.frenzy.wave} / ${g.frenzy.waves}` : 'Prepare a esquiva' : g.stage.name);
    setText(e['combat-bombs'], `${p.capacity - g.bombs.length}/${p.capacity}`);
    setHTML(e['combat-bomb-pips'], Array.from({ length: p.capacity }, (_, i) => `<span class="${i < p.capacity - g.bombs.length ? 'available' : ''}"></span>`).join(''));
    setText(e['combat-dash'], p.dashCooldown > 0 ? formatNumber(p.dashCooldown, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '');
    e['dash-wipe'].style.height = `${p.dashCooldown / p.dashMax * 100}%`;
    // Quem ainda nao comprou um selo joga com duas acoes, e o dock nao mostra
    // uma terceira vaga vazia pedindo atencao.
    const selo = this.game.sigil ? seloPorId(this.game.sigil) : null;
    e['combat-sigil'].classList.toggle('hidden', !selo);
    document.querySelector('#touch-sigil')?.classList.toggle('hidden', !selo);
    if (selo) {
      const recarga = this.game.sigilCooldown || 0;
      if (this.seloDesenhado !== selo.id) {
        this.seloDesenhado = selo.id;
        e['combat-sigil'].style.setProperty('--skill-color', selo.cor);
        setHTML(e['combat-sigil-art'], skillArt(selo.art));
        e['combat-sigil-art'].style.setProperty('--skill-color', selo.cor);
        setText(e['combat-sigil-name'], selo.nome.toUpperCase());
      }
      setText(e['combat-sigil-cd'], recarga > 0 ? formatNumber(recarga, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '');
      setText(e['sigil-ready-label'], recarga > 0 ? 'RECARREGANDO' : 'PRONTO');
      e['sigil-wipe'].style.height = `${recarga / (p.sigilRecharge || selo.recarga) * 100}%`;
    }
    setText(e['combat-forge-cost'], g.forgeCost); e['combat-forge'].disabled = !g.active || g.crystals < g.forgeCost;
    e['combat-forge'].classList.toggle('forge-ready', !e['combat-forge'].disabled);
    setText(e['combat-status'], !e['combat-forge'].disabled ? 'NOVA HABILIDADE DISPONÍVEL · E' : 'EXPLORADOR DA FENDA');
    e['combo-hud'].classList.toggle('visible', g.combo > 1 && g.comboTimer > 0);
    setText(e['combat-combo'], `${g.combo}×`); e['combo-fill'].style.width = `${g.comboTimer / 4 * 100}%`;
    const buildStamp = JSON.stringify([g.skillLevels, g.relics, p.equipment]);
    if (buildStamp !== this.buildStamp) {
      this.buildStamp = buildStamp;
      setHTML(e['combat-equipment'], Object.values(p.equipment).map(id => { const item = GEAR.find(g => g.id === id); return `<span style="--gear-color:${item.color}" title="${item.name}: ${item.desc}" aria-label="Equipado: ${item.name}">${rpgArt(item.id)}</span>`; }).join(''));
      const skills = SKILLS.filter(s => g.skillLevels[s.id]);
      setHTML(e['combat-relics'], g.relics.map(id => { const r = relicById(id); return `<button data-action="build" class="build-rune" title="${r.name}: ${r.desc}" aria-label="Relíquia ${r.name}" style="--skill-color:${r.color}">${skillArt('relic-' + r.id)}</button>`; }).join(''));
      setHTML(e['combat-build'], skills.length ? skills.map(s => `<button data-action="build" data-rune="${s.id}" class="build-rune ${this.gained === s.id ? 'rune-gained' : ''}" title="${s.name} · Nível ${g.skillLevels[s.id]} — ${s.desc}" aria-label="${s.name}, nível ${g.skillLevels[s.id]}" style="--skill-color:${s.color}">${skillArt(s.id)}<b>${g.skillLevels[s.id]}</b></button>`).join('') : '');
      setText(e['combat-build-hint'], skills.length ? `${skills.length} ${skills.length === 1 ? 'HABILIDADE' : 'HABILIDADES'} · B PARA DETALHES` : 'SEU PODER COMEÇA AQUI');
    }
  }
  // Reserve the large titles for transitions, when the clock is stopped.
  cinematic(title, subtitle = '', { color = '#ffd39b', kind = '', hold = 2600, footer = '' } = {}) {
    const el = this.el['cinematic']; if (!el) return;
    el.style.setProperty('--cinematic-color', color);
    el.className = 'cinematic' + (kind ? ' ' + kind : '');
    const words = t(title).split(/\s+/).filter(Boolean);
    const art = kind === 'arrival' ? sheet('guardian-art', this.game.stage.worldIndex) : '';
    setHTML(el, art + '<strong>' + words.map((w, i) => '<i style="--step:' + i + '">' + escapeText(w) + '</i>').join(' ') + '</strong><small></small>' + (footer ? '<em class="cinematic-eco"></em>' : ''));
    setText(el.querySelector('small'), subtitle);
    if (footer) setText(el.querySelector('.cinematic-eco'), footer);
    void el.offsetWidth; el.classList.add('visible');
    clearTimeout(this.cinematicTimer);
    this.cinematicTimer = setTimeout(() => el.classList.remove('visible'), hold + words.length * 70);
  }
  floating(text, x, z, style = 'damage', source = '', rival = false) {
    if (this.floaters.length >= 32) { this.floaters.shift().el.remove(); }
    const el = document.createElement('span'); el.className = `combat-floater ${style}`; setText(el, text);
    if (source) {
      const label=document.createElement('small');
      setText(label,source);
      el.append(label);
    }
    document.querySelector('#world-overlay').append(el);
    const priority=style.includes('wound')?4:style.includes('amplified')?3:style.includes('reward')?2:rival?1:0;
    this.floaters.push({el,x,z,age:0,priority,rival,life:style==='skill'?1.8:style==='signature'?1.5:1});
  }
  notice(title, detail = '', color = '#ffd39b', art = null, remaining = null) {
    const el = this.el['event-feed']; el.style.setProperty('--notice-color', color);
    setHTML(el, `${art ? `<span class="notice-art" style="--skill-color:${color}">${skillArt(art)}</span>` : '<span class="notice-mark">✦</span>'}<div><strong></strong><small></small></div>`);
    setText(el.querySelector('strong'), title); setText(el.querySelector('small'), detail);
    el.classList.remove('visible'); void el.offsetWidth; el.classList.add('visible');
    clearTimeout(this.noticeTimer);
    this.noticeRemaining=remaining;
    el.toggleAttribute('data-timed',!!remaining);
    if (remaining) this.updateNotice();
    else this.noticeTimer = setTimeout(() => el.classList.remove('visible'), 3500);
  }
  updateNotice() {
    if (!this.noticeRemaining) return;
    // A pause, a successful dash or a stagger ending early must affect the
    // advice and the timer beneath it on the very same frame.
    const left=this.noticeRemaining(), el=this.el['event-feed'];
    if (left>0) el.style.setProperty('--remaining',Math.min(1,left).toFixed(3));
    else {
      this.noticeRemaining=null;
      el.classList.remove('visible');
      el.removeAttribute('data-timed');
    }
  }
  handle(event) {
    const g = this.game;
    if (event.type === 'arena') {
      this.noticeRemaining=null;
      clearTimeout(this.cinematicTimer);
      this.el.cinematic.classList.remove('visible'); for (const f of this.floaters) f.el.remove(); this.floaters = []; this.gained = null; this.el['event-feed'].classList.remove('visible'); this.bossBar.classList.remove('signature', 'casting', 'casting-signature'); this.bossBar.dataset.act = 1; }
    if (event.type === 'stageCleared' || event.type === 'dead') {
      this.noticeRemaining=null;
      clearTimeout(this.noticeTimer);
      this.el['event-feed'].classList.remove('visible');
    }
    if (event.type === 'perfectDash') {
      this.floating(event.echo?'ECO DEVOLVIDO!':'PERFEITA!',event.x,event.z,'healing reward');
      this.notice('Esquiva perfeita','Escudo e esquiva restaurados',event.color,'dash');
    }
    if (event.type === 'frenzyStart') this.notice(event.name,'Escudo ativo · esquiva em dobro',event.color,'ward');
    if (event.type==='soloStart' || (event.type==='soloImpact' && event.perfect && !event.reflected && event.bar<3)) {
      const bar=event.type==='soloStart'?0:event.bar+1;
      const soloClock=()=>{
        const w=g.warnings.find(w=>w.solo?.bar===bar);
        return w ? w.timer/w.duration : 0;
      };
      if (!bar) this.notice(event.name,'Duas esquivas perfeitas interrompem o solo.',event.color,'dash',soloClock);
      else this.notice('Eco 1/2','Mais uma esquiva perfeita!','#75ffde','dash',soloClock);
    }
    if (event.type === 'frenzyEnd') this.notice('Frenesi superado', '',event.color);
    if (event.type === 'synergy') this.notice('DUPLA · '+event.name,event.desc || '',event.color);
    if (event.type==='rimCrack') this.notice('A borda vai cair','Volte para o centro','#ffbf6e',null,()=>g.fracture?.timer/event.duration);
    if (event.type==='slamLanded' && event.parry)
      this.floating('CONTRA-ATAQUE!',event.target.x,event.target.z,'healing reward','',true);
    if (event.type === 'bossStagger' && event.parry)
      this.notice(event.solo?'Solo interrompido':'Golpe interrompido','2s para atacar','#68f5de',null,()=>g.finale?.stagger/2);
    if (event.type === 'enemyHit') {
      const bonus=(event.entityType==='boss' || event.champion) && event.stagger>0;
      this.floating(`−${event.damage}`,event.x,event.z,bonus?'damage amplified':'damage',bonus?'+50%':'',
        event.entityType==='boss'||event.champion);
    }
    if (event.type === 'pickup' && ['heart', 'crystal'].includes(event.entityType)) this.floating(event.entityType === 'heart' ? '+20 ♥' : `+${event.value} ◆`, event.x, event.z, event.entityType === 'heart' ? 'healing' : 'crystal');
    if (event.type === 'pickup' && ['scrap', 'cores'].includes(event.entityType)) this.pop(this.el[`combat-${event.entityType}`].parentElement, 'loot-pop');
    if (event.type === 'blocked') this.floating('BLOQUEADO', event.x, event.z, 'healing');
    if (event.type === 'snared') this.notice('Preso por um instante', 'Use SHIFT para romper a lentidão.', '#a6deed', 'dash', ()=>g.player.slow/2);
    if (event.type==='hurt') {
      const kind=event.de?.tipo;
      const label=kind==='boss'?g.biome.boss:kind==='champion'?CHAMPIONS[g.biome.id].name:
        kind==='chao'?'Piso instável':kind==='bomba'?'Sua bomba':ENEMY_NAMES[kind];
      this.floating(`−${event.amount}`,event.x,event.z,'player-damage wound',label);
      this.pop(this.root.querySelector('.hero-hud'),'hud-hurt');
    }
    if (event.type === 'skill') { const s = SKILLS.find(s => s.id === event.id); this.gained = s.id; this.notice(s.name, `NV. ${g.skillLevels[s.id]} · ${s.desc}`, s.color, s.id); }
    if (event.type === 'pickup' && event.entityType === 'crystal') this.pop(this.el['combat-crystals'].parentElement, 'loot-pop');
    if (event.type === 'boss') {
      setText(this.el['boss-quote'],event.line?`“${event.line}”`:'');
      this.bossBar.dataset.act = 1;
      this.pop(this.bossBar, 'boss-awakens');
      if (event.bonus) this.notice(`${g.biome.boss} · RANCOR`, `+${event.bonus}% de vida para o guardião`, g.biome.color);
      else this.notice(g.biome.boss, g.biome.title, g.biome.color);
    }
    if (event.type === 'mastery') this.notice('DESPERTAR · '+event.name,event.desc,event.color,event.id);
    if (event.type === 'oath') this.notice('JURAMENTO · '+event.name,`Honre e ela desperta na quarta escolha: ${event.mastery}`,event.color,event.id);
    if (event.type === 'arenaRite') this.notice(event.name,event.hint,event.color);
    if (event.type === 'anchorBroken') this.notice('GUARDIÃO ATORDOADO','4s para atacar · +50% de dano','#aaffe0',null,()=>g.boss?.stagger/4);
    // The three acts drive the bar, not the legacy enraged flag: act II turns it
    // hot, act III is the desperation state the player must read at a glance.
    if (event.type === 'bossPhase') { this.bossBar.dataset.act = event.phase; setText(this.el['boss-phase'], event.label); this.pop(this.bossBar, 'boss-act-shift'); }
    if (event.type === 'bossSignature') {
      this.bossBar.classList.add('signature'); clearTimeout(this.signatureTimer);
      this.signatureTimer = setTimeout(() => this.bossBar.classList.remove('signature'), (event.duration || 1.2) * 1000 + 500);
      this.floating(`✸ ${event.name}`,event.x,event.z,'signature','',true);
    }
    if (event.type === 'bossDash') this.floating('⇒ INVESTIDA',event.x,event.z,'guardian','',true);
    if (event.type === 'bossDodge') this.floating('↯ DESVIOU',event.x,event.z,'guardian','',true);
    if (event.type === 'bossEnraged' && g.zero) {
      this.notice(g.act,event.phase===2?L('Seu último movimento volta do outro lado.','Your last move echoes across the arena.'):L('Dois solos ao mesmo tempo!','Two solos at once!'),'#ff8bca');
      this.floating(g.act,event.x,event.z,'player-damage','',true);
    } else if (event.type === 'bossEnraged') {
      setText(this.el['boss-quote'], 'A fenda responde à sua fúria.');
      this.notice(`${g.biome.boss} · FÚRIA`, 'Ataques mais rápidos. Observe a preparação.', '#ff8b91');
      this.floating('FÚRIA!',event.x,event.z,'player-damage','',true);
    }
    if (event.type === 'kill' && g.combo > 1) this.pop(this.el['combo-hud'], 'combo-pop');
  }
  frame(dt, scene) {
    if (this.game.phase === 'menu') return;
    this.updateNotice();
    if (this.game.active && this.el.cinematic.classList.contains('visible'))
      this.el.cinematic.classList.remove('visible');
    const p = scene.projectPlayer(); const tag = this.el['player-tag'];
    p.y-=5;
    tag.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`;
    const protegido = this.game.player.invincible > .1;
    const signal = encounterSignal(this.game);
    const badge=this.el['rival-beacon'];
    let beacon;
    if (signal && this.game.phase==='boss') {
      const b=this.game.finale, obj=scene.objects.get(b.id);
      const pos=obj?scene.projectMesh(obj,1.1-obj.position.y):scene.projectWorld(b.x,b.z,1.1);
      beacon=rivalBeacon(pos,scene.container.clientWidth,scene.container.clientHeight,scene.safeArea);
      const stage=this.game.zero?'zero':String(this.game.round);
      if (beacon && badge.dataset.stage!==stage) {
        badge.dataset.stage=stage;
        badge.style.setProperty('--world-color',this.game.biome.color);
        setHTML(badge,this.game.zero?'<i class="zero-portrait"></i>':sheet('guardian-art'+(b.champion?' champion-art':''),this.game.stage.worldIndex));
      }
    }
    if (badge.hidden===!!beacon) badge.hidden=!beacon;
    if (beacon) {
      badge.style.transform=`translate(${beacon.x}px,${beacon.y}px) translate(-50%,-50%)`;
      badge.style.setProperty('--dir',beacon.angle+'rad');
    }
    const ready = signal?.leap === 'ready';
    const onBomb = ['armed','short'].includes(signal?.leap) &&
      signal.cast.landing.x === this.game.player.x && signal.cast.landing.z === this.game.player.z;
    tag.classList.toggle('plant',ready);
    tag.classList.toggle('flee',onBomb);
    tag.classList.toggle('protegido',protegido);
    this.bombButton.classList.toggle('counter-ready',ready);
    setText(this.el['player-tag-name'],ready ? 'PLANTE!' : onBomb ? 'SAIA!' : protegido ? 'VOCÊ ✦' : 'VOCÊ');
    if (signal) {
      const { cast, action, hint, mode, title, act } = signal;
      const active = mode === 'cast' || mode === 'dodge' || mode === 'counter';
      this.bossBar.dataset.signal = mode;
      this.bossBar.toggleAttribute('data-solo',!!cast?.solo);
      this.bossBar.toggleAttribute('data-pair',!!(cast?.reply || cast?.response));
      const echoes = cast?.solo ? cast.solo.echoes + Number(!!cast.perfect) : 0;
      if (echoes) this.bossBar.dataset.echo=String(echoes);
      else this.bossBar.removeAttribute('data-echo');
      setText(this.el['boss-title'], title);
      setText(this.el['boss-phase'], act);
      setText(this.el['boss-attack-name'], action);
      setText(this.el['boss-quote'], hint);
      this.el['boss-cast-fill'].style.width = cast ? `${Math.max(0, 1 - cast.timer / cast.duration) * 100}%` : '0%';
      this.bossBar.classList.toggle('casting', active);
      this.bossBar.classList.toggle('casting-signature', !!cast?.signature);
    }
    const dashReady = this.game.player.dashCooldown <= 0;
    const perfect = this.game.active && dashReady && this.game.warnings.some(w => perfectNearby(w, this.game.player));
    const dashLabel = perfect ? 'AGORA!' : dashReady ? 'PRONTA' : 'RECARREGANDO';
    if (this.dashLabel !== dashLabel) {
      this.dashLabel = dashLabel;
      this.dashButton.classList.toggle('perfect-ready', perfect);
      setText(this.el['dash-ready-label'], dashLabel);
    }
    if (dashReady && this.dashWasCharging) this.pop(this.dashButton, 'dash-recharged');
    this.dashWasCharging = !dashReady;
    const seloPronto = this.game.sigil && (this.game.sigilCooldown || 0) <= 0;
    if (seloPronto && this.seloCarregando) this.pop(this.root.querySelector('.sigil-action'), 'dash-recharged');
    this.seloCarregando = this.game.sigil && !seloPronto;
    this.positionCaptions(scene,p,dt);
  }
  positionCaptions(scene,player,dt) {
    const {game}=this;
    const {clientWidth:w,clientHeight:h}=scene.container;
    const unit=h/Math.max(1,scene.camera.top-scene.camera.bottom);
    const lanes=new CaptionLanes(w,h,scene.safeArea.top,scene.safeArea.bottom);
    const body=unit*1.36+7;
    lanes.reserve(player.x,player.y+body,Math.max(64,unit*1.38),body+26);
    const rival=game.finale;
    let crown;
    if (rival) {
      crown=scene.projectEntity(rival);
      const feet=scene.projectWorld(rival.x,rival.z,0);
      lanes.reserve(crown.x,feet.y,unit*(rival.champion?1.83:2.45),Math.max(0,feet.y-crown.y)+3);
    }

    // One layout read per new impact, never a read after each transform.
    for (const f of this.floaters) if (f.screen!==w || !f.width) {
      f.screen=w;
      f.width=f.el.offsetWidth;
      f.height=f.el.offsetHeight;
    }
    // Keep the original list in creation order for the 32-element cap.
    const ordered=this.floaters.length>1 ? [...this.floaters].sort((a,b)=>b.priority-a.priority) : this.floaters;
    for (const f of ordered) {
      f.age+=dt;
      if (f.age>=f.life) { f.el.remove(); continue; }
      const pos=scene.projectWorld(f.x,f.z,f.rival?3.7:1.55);
      const reward=f.priority===2, wound=f.priority===4;
      if (crown && f.rival) pos.y=Math.min(pos.y,crown.y);
      const rise=scene.reducedMotion?0:Math.min(1,f.age*3.2)*(wound?25:12)+f.age*6;
      const at=lanes.hit(pos.x,pos.y-rise-(wound||reward?32:7),f.width+7,f.height+2,f.lane,wound||reward);
      if (!at) { f.el.style.opacity=0; continue; }
      f.lane=at.lane;
      f.el.style.transform=`translate(${at.x}px,${at.y}px) translate(-50%,-100%)`;
      f.el.style.opacity=Math.min(1,(f.life-f.age)*3);
    }
    this.floaters=this.floaters.filter(f=>f.age<f.life);

    const ids=new Set();
    for (const enemy of game.enemies) {
      if (enemy===rival) continue;
      const caption=hordeCaption(enemy,game.warnings);
      if (!caption) continue;
      const [title,icon,state]=caption;
      ids.add(enemy.id);
      let el=this.labels.get(enemy.id);
      if (!el) {
        el=document.createElement('div');
        el.className='enemy-tag';
        setHTML(el,'<span></span><div><i></i></div>');
        document.querySelector('#world-overlay').append(el);
        this.labels.set(enemy.id,el);
      }
      if (el.dataset.state!==state) {
        el.dataset.state=state;
        el.dataset.icon=icon;
        setText(el.firstElementChild,title);
      }
      const pos=scene.projectEntity(enemy);
      const width=title?Math.max(34,el.firstElementChild.textContent.length*6.7+9):30;
      const at=lanes.status(pos.x,pos.y-4,width,title?22:4);
      el.hidden=!at;
      if (!at) continue;
      el.classList.toggle('compact',!!at.compact);
      el.style.transform=`translate(${at.x}px,${at.y}px) translate(-50%,-100%)`;
      el.querySelector('i').style.width=Math.max(0,enemy.hp/enemy.maxHp*100)+'%';
    }
    for (const [id,el] of this.labels) if (!ids.has(id)) { el.remove(); this.labels.delete(id); }
  }
}
