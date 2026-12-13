import { guideMarkup } from './field-guide.js';
import { navigateMenu } from './menu-navigation.js';
import { lifeShop } from './expedition-ui.js';
import { SCORE_VERSION } from '../shared/scoring.js';
import { masteryProgress, offerRank } from './skills.js';
import './mastery.css';
import { pixelIcon, applyPixelIcons } from './pixel-art.js';
import './pixel-art.css';
import { t, setHTML, setText, insertHTML, getLocale, setLocale, languagePicker } from './i18n.js';
import '@fontsource/oxanium/latin-500.css';
import '@fontsource/oxanium/latin-600.css';
import '@fontsource/oxanium/latin-700.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import { createIcons, Bomb, Flame, Expand, Heart, Wind, Magnet, Timer, Zap, HeartPulse, Droplets, ArrowUpRight, ArrowRight, ChevronRight, Gem, Skull, Trophy, Swords, Shield, LockKeyhole, Plus, Volume2, VolumeX, Maximize, Minimize, Settings2, Pause, Play, X, RotateCcw, BookOpen, Sparkles, CircleHelp, MoveUp, MoveDown, MoveLeft, MoveRight, Check, Target, Infinity as InfinityIcon, Crosshair, Sprout } from 'lucide';
import { Game, SKILLS, ROUND_SECONDS } from './game.js';
import { ArenaScene } from './scene.js';
import { bossSources } from './boss-sources.js';
import heroSource from './assets/cast/spark.glb?url&no-inline';
import { hordeSources } from './horde-sources.js';
import { particleSources } from './particle-sources.js';
import { finaleFor } from './finale.js';
import { criarFinaleFX } from './finale-fx.js';
import { criarHazardFX } from './hazard-fx.js';
import { criarRiftFX } from './rift-fx.js';
import { criarPlayerMark } from './player-mark.js';
import { criarHitDirection } from './hit-direction.js';
import { criarThrowFX } from './throw-fx.js';
import { criarMasteryFX } from './mastery-fx.js';
import { draftMarkup, synergyList } from './draft.js';
import { criarSigilFX } from './sigil-fx.js';
import { Sound } from './audio.js';
import { REFUGE_TRACKS } from './refuge-tracks.js';
import '@fontsource/silkscreen/latin-400.css';
import { GameHud } from './hud.js';
import { stageClock } from './battle-signals.js';
import { skillArt } from './skill-art.js';
import { Atlas } from './atlas.js';
import { relicById, CAMPAIGN_LENGTH, STAGES_PER_WORLD, stageFor } from './campaign.js';
import { normalizeMeta, rewardsReady } from './legacy.js';
import { crestFor } from './crests.js';
import { Refuge, resourceCost } from './refuge.js';
import { LocalRanking } from './ranking.js';
import { GlobalRanking } from './global-ranking.js';
import { connectCrazyGames } from './portal.js';
import { resultMarkup, mountPublication } from './ranking-view.js';
import { mountBoard } from './hall.js';
import { LaunchScreen } from './launch.js';
import './style.css';
import './game-hud.css';
import './juice.css';
import './refuge.css';
import './i18n.css';
import './pixel-interface.css';
import './expedition.css';
import './ranking-view.css';
import '@fontsource/barlow-condensed/latin-900-italic.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import '@fontsource/barlow/latin-800.css';
import './overdrive.css';
import './guardian-atlas.css';
import './constellation.css';
import './workshop.css';
import './draft.css';
import './battle.css';
import './results.css';
import './hall.css';
import { createPractice, createHordePractice, practiceMenu, recordPractice } from './practice.js';
import { EncounterIntro, isIntroduction } from './encounter-intro.js';
import './encounters.css';
import { Wardrobe } from './wardrobe.js';
import './wardrobe.css';
import { Bestiary } from './bestiary.js';
import { fieldBook } from './field-book.js';
import './bestiary.css';
import { SongMemory } from './story/memory.js';
import { SongDirector } from './story/director.js';
import { local as L } from './story/assets.js';
import { ZeroGame } from './story/zero-game.js';
import { MirrorFX } from './story/mirror-scene.js';
import { voiceEffect, voiceName } from './story/archive.js';

const ICONS = { Bomb, Flame, Expand, Heart, Wind, Magnet, Timer, Zap, HeartPulse, Droplets, ArrowUpRight, ArrowRight, ChevronRight, Gem, Skull, Trophy, Swords, Shield, LockKeyhole, Plus, Volume2, VolumeX, Maximize, Minimize, Settings2, Pause, Play, X, RotateCcw, BookOpen, Sparkles, CircleHelp, MoveUp, MoveDown, MoveLeft, MoveRight, Check, Target, Infinity: InfinityIcon, Crosshair, Sprout };
const icon = pixelIcon;
const icons = () => { createIcons({ icons: ICONS, attrs: { 'stroke-width': 1.7 } }); applyPixelIcons(); };
const $ = s => document.querySelector(s);
let meta;
try { meta = normalizeMeta(JSON.parse(localStorage.getItem('bomb-rift-v1') || '{}')); } catch { meta = normalizeMeta(); }
const campaign = new Game({ meta, campaignMode: true });
let game = campaign;
const sound = new Sound({ refugeTracks: REFUGE_TRACKS }); const keys = new Set();
let rankingStorage; try { rankingStorage = localStorage; } catch {}
const ranking = new LocalRanking(rankingStorage); let lastRunScore = null;
// Stage-only records remain stored under the old key; campaign scores have their own season.
ranking.records = ranking.records.filter(row => row.version === SCORE_VERSION && row.report?.kind === 'campaign');
const crazyGames = import.meta.env.MODE === 'crazygames';
const localOnly = crazyGames || import.meta.env.MODE === 'itch' || location.protocol==='file:';
// Static uploads run on portal-owned origins without our authenticated /api.
const globalRanking = localOnly
  ? { config: { available: false, localOnly: true }, topFive: async () => [] }
  : new GlobalRanking();
let scene, wardrobe, bestiary, fatal = false, modalType = null, returnFocus = null;
let highQuality = true, reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DISPLAY_KEY = 'bomb-rift-display';
try {
  const prefs = JSON.parse(localStorage.getItem(DISPLAY_KEY) || '{}');
  if (typeof prefs.quality === 'boolean') highQuality = prefs.quality;
  if (typeof prefs.motion === 'boolean') reducedMotion = prefs.motion;
} catch {}
function saveDisplay() {
  try { localStorage.setItem(DISPLAY_KEY, JSON.stringify({ quality:highQuality, motion:reducedMotion })); }
  catch { toast('O navegador não permitiu salvar a evolução. Ela continuará disponível nesta sessão.'); }
}

setHTML($('#app'), `
  <main>
    <div class="game-layout">
      <section class="arena-card" aria-label="Arena do jogo">
        <div id="scene"></div><div id="safe-area" aria-hidden="true"></div><div class="arena-vignette"></div>
        <div class="arena-top"><div class="arena-controls"><button class="scene-control" id="pause-button" data-action="pause" aria-label="Pausar jogo" disabled>${icon('Pause')}</button><button class="scene-control" data-action="fullscreen" aria-label="Tela cheia">${icon('Maximize')}</button></div></div>
        <div class="round-timer"><span class="micro" id="timer-caption">O CHEFE DESPERTA EM</span><div id="timer">02<span>:</span>00</div><div class="timer-track"><span id="timer-fill"></span></div></div>
        <div class="boss-health hidden" id="boss-health"><div>${icon('Skull')}<span id="boss-name"></span><b id="boss-hp"></b></div><div class="boss-track"><span id="boss-fill"></span></div></div>
        <div class="mobile-controls" id="mobile-controls"><div class="dpad"><button data-move="0,-1" aria-label="Mover para cima">${icon('MoveUp')}</button><button data-move="-1,0" aria-label="Mover para esquerda">${icon('MoveLeft')}</button><button data-move="0,1" aria-label="Mover para baixo">${icon('MoveDown')}</button><button data-move="1,0" aria-label="Mover para direita">${icon('MoveRight')}</button></div><div class="touch-actions"><button data-action="sigil" id="touch-sigil" class="hidden" aria-label="Usar selo">${icon('Sparkles')}</button><button data-action="dash" aria-label="Esquivar">${icon('Zap')}</button><button data-action="bomb" aria-label="Colocar bomba">${icon('Bomb')}</button></div></div>
      </section>
    </div>
  </main>
  <div class="modal-root hidden" id="modal-root"></div><div class="toast" id="toast" role="status"></div>
`);
const intro = new EncounterIntro(sound);
const refuge = new Refuge(meta, { icon });
const hud = new GameHud(game, { icon, icons });
const atlas = new Atlas(game, { icon, icons, bossSources });
const memory = new SongMemory(rankingStorage,meta.bestStage,()=>toast('O navegador não permitiu salvar a evolução. Ela continuará disponível nesta sessão.'));
const story = new SongDirector(memory,sound,{
  arena:()=>scene,
  releaseInput() {
    keys.clear(); touchMove=null; landing=null;
    if (stickPointer!==null) joystick.releasePointerCapture(stickPointer);
  },
  launchZero:encore=>startZero(encore),
});
const launch = new LaunchScreen(game, atlas, globalRanking, memory); launch.show();
if (!localOnly) globalRanking.init().then(()=>launch.refreshLeaders());
const reportGameplay = crazyGames ? connectCrazyGames(setLocale) : null;
document.addEventListener('menu-move', () => sound.play('uiMove'));
document.addEventListener('difficulty-change', () => { saveMeta(); updateHud(); });
document.addEventListener('guardian-taunt', () => { sound.init(); intro.show(atlas.stage, true); });
document.body.classList.toggle('reduced-motion', reducedMotion);
insertHTML(document.body, 'beforeend', '<div class="relic-notice" id="relic-notice" role="status"></div>');
icons();

function saveMeta() { try { localStorage.setItem('bomb-rift-v1', JSON.stringify(meta)); } catch { toast('O navegador não permitiu salvar a evolução. Ela continuará disponível nesta sessão.'); } }
function toast(text) { setText($('#toast'), text); $('#toast').classList.add('visible'); clearTimeout(toast.timer); toast.timer = setTimeout(() => $('#toast').classList.remove('visible'), 3300); }
function announce(text, kind = '') { hud.notice(text, '', kind === 'danger' ? '#ff8e9c' : '#ffd39b'); }
function claimRun() {
  if (game.practice || !game.claimResult()) return;
  lastRunScore = ranking.record(game);
  if (lastRunScore && !localOnly) globalRanking.finish(lastRunScore);
  saveMeta();
  return memory.settle(game);
}
// A scored row only exists once the whole expedition is closed: a death, or stage 18 cleared.
function runEnded() { return !game.practice && !!lastRunScore?.report; }
function legacyResultCard() {
  const result = game.result?.legacy; if (!result) return '';
  const gained = Object.entries({ shards:game.result.shards, ...result.materials }).filter(([,n]) => n > 0);
  const resources = gained.length ? `<div class="recipe-cost">${resourceCost(Object.fromEntries(gained), '+')}</div>` : '';
  const crest=crestFor(game.result.newCrest);
  const notice=crest?`<small class="crest-earned" style="--accent:${crest.color}"><b>Troféu liberado</b> · <span>${crest.name}</span> · <span>Refúgio › Visual</span></small>`:'<small>Recursos e experiência ficam com você.</small>';
  return `<div class="legacy-result">${resources}<span>+${result.xp} EXP DE EXPLORADOR <b>${result.rankedUp ? 'NOVO RANQUE ' : 'RANQUE '}${result.rank}</b></span>${notice}${rewardsReady(meta) ? '<button class="cache-ready" data-action="contracts">✦ Resgatar recompensas</button>' : ''}</div>`;
}
let releaseBoard;
function closeModal() {
  releaseBoard?.(); releaseBoard = null;
  $('#modal-root').classList.add('hidden');
  setHTML($('#modal-root'), '');
  modalType = null;
  document.querySelectorAll('#app > main, #launch, #atlas').forEach(el => el.inert = el.hidden);
  returnFocus?.focus?.();
}
function modal(type, content, { wide = false, closable = true } = {}) {
  releaseBoard?.(); releaseBoard = null;
  touchMove = null;
  if (!modalType) returnFocus = document.activeElement;
  document.querySelectorAll('#app > main, #launch, #atlas').forEach(el => el.inert = true);
  // The full scorecard belongs to an expedition that is over — a death, or the
  // eighteenth guardian. Clearing a stage mid-run gets its own short celebration.
  if (runEnded() && ['dead', 'intermission'].includes(type)) { content = resultMarkup(lastRunScore, game, legacyResultCard()); wide = true; }
  keys.clear(); modalType = type;
  setHTML($('#modal-root'), `<section class="modal modal-${type} ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">${closable ? `<button class="modal-close icon-button" data-action="close-modal" aria-label="Fechar">${icon('X')}</button>` : ''}${content}</section>`);
  $('#modal-root').classList.remove('hidden'); icons();
  // Focusing without preventScroll used to scroll the panel and clip its own heading.
  const panel = $('#modal-root .modal'); if (panel) panel.scrollTop = 0;
  ($('#modal-root .primary-button:not(:disabled)') || $('#modal-root button:not(:disabled)'))?.focus({ preventScroll: true });
  if (runEnded() && ['dead', 'intermission'].includes(type)) {
    if (localOnly) $('#result-publication')?.remove();
    else mountPublication($('#result-publication'), lastRunScore, globalRanking);
  }
}
function resume() { closeModal(); if (game.phase === 'paused') game.pause(); updateHud(); }
function useGame(next) {
  intro.close();
  clearCelebration();
  closeModal();
  clearTimeout(toast.timer);
  $('#toast').classList.remove('visible');
  $('#relic-notice').classList.remove('visible');
  keys.clear(); touchMove = null; landing = null; fromPause = false;
  accumulator = 0;
  pauseAfterEntrance = false;
  game = next;
  hud.game = next;
  scene.game = next;
  lastHud = hud.last = hud.buildStamp = '';
}
function startZero(encore) {
  if (!memory.complete || fatal || game!==campaign || game.active) return;
  const mirror=new ZeroGame(campaign,memory,encore);
  useGame(mirror);
  launch.hide(); atlas.hide(); scene.preview?.clear();
  document.body.classList.add('in-mirror');
  $('#mobile-controls').classList.add('running');
  handleEvents(); updateHud(); scene.resize();
}
function exitZero(won=null) {
  if (!game.zero) return;
  useGame(campaign);
  document.body.classList.remove('in-mirror');
  $('#mobile-controls').classList.remove('running');
  scene.handle({type:'arena'});
  updateHud();
  story.returnFromZero(won);
}
function startPractice(stage = atlas.selected, solo = game.soloPractice, strike = game.strikePractice, echo = game.echoPractice) {
  if (fatal || (!game.practice && game.phase !== 'menu')) return;
  const member=game.frenzyPractice || (typeof stage==='string' ? stage : null);
  const next = member ? createHordePractice(campaign,member) :
    createPractice(campaign, game.practice ? game.round : stage, solo, strike, echo);
  if (!next) return;
  useGame(next);
  sound.init(); launch.hide(); atlas.hide(); scene.preview?.clear();
  $('#mobile-controls').classList.add('running');
  handleEvents(); updateHud(); scene.resize();
}
function leavePractice() {
  if (!game.practice) return;
  const member=game.frenzyPractice;
  const stage = game.round, solo=game.soloPractice, strike=game.strikePractice, echo=game.echoPractice;
  useGame(campaign);
  $('#mobile-controls').classList.remove('running');
  if (member) {
    atlas.show(atlas.selected);
    updateHud();
    return showHordePage(fieldBook.findIndex(e=>e.type===member),true);
  }
  atlas.show(stage); updateHud();
  const drill=echo?'echo':strike?'strike':solo?'solo':'practice';
  atlas.root.querySelector('[data-action="'+drill+'"]')?.focus({ preventScroll:true });
}
function start() {
  if (fatal || game.practice || story.active) return;
  if (!game.expedition || game.expedition.ended) return story.prologue(startCampaignStage);
  startCampaignStage();
}
function startCampaignStage() {
  const fresh = !game.expedition || game.expedition.ended;
  if (!game.start(fresh ? 1 : atlas.selected)) return;
  clearCelebration();
  if (fresh && !localOnly) globalRanking.begin(1, game.difficulty);
  clearTimeout(toast.timer); $('#toast').classList.remove('visible');
  closeModal(); sound.init(); launch.hide(); atlas.hide(); keys.clear(); scene.preview?.clear(); lastRunScore = null;
  $('#mobile-controls').classList.add('running'); $('#pause-button').disabled = false;
  updateHud(); scene.resize(); announce(`${game.stage.name.toUpperCase()} · ${game.biome.boss} ESTÁ OBSERVANDO`);
}
function returnToMap() {
  if (game.practice) return leavePractice();
  clearCelebration(); claimRun(); closeModal(); keys.clear(); touchMove = null; launch.hide();
  game.returnToMap(); atlas.show(meta.unlockedStage || 1);
  $('#mobile-controls').classList.remove('running'); $('#relic-notice').classList.remove('visible'); updateHud();
}
function showRelic(id) {
  const r = relicById(id); hud.notice(r.name, `${r.rarity} · EQUIPADA`, r.color, 'relic-' + r.id);
}
let fromPause = false;
function pauseForModal() {
  if (modalType === 'pause') fromPause = true;
  else if (!modalType) fromPause = false;
  if (game.active) game.pause();
}
function showPause() {
  if (game.zero) {
    const skills=game.imprints.map(({id,level})=>`${t(SKILLS.find(s=>s.id===id).name)} ×${level}`).join(' · ');
    return modal('pause',`<span translate="no" class="eyebrow orange">${game.stage.name} · ${L('Fora do ranking','Unranked')}</span>
      <h2 translate="no" id="modal-title">${game.biome.boss}</h2>
      <p translate="no">${L('Habilidades copiadas','Copied skills')} · ${skills}</p>
      <p translate="no"><b>${voiceName(game.voice)}</b> · ${voiceEffect(game.voice)}</p>
      <p translate="no">${L('Esquive no último instante para devolver a nota. Depois, ataque.','Dash at the last moment to return the note. Then strike.')}</p>
      <button class="primary-button full-width" data-action="resume">${L('Voltar ao duelo','Resume duel')} ${icon('Play')}</button>
      <button class="text-button" data-action="settings">Opções</button>
      <button translate="no" class="text-button" data-action="leave-zero">${L('Voltar à caixa de música','Back to the music box')}</button>`);
  }
  if (game.practice) return modal('pause', practiceMenu(game, true));
  modal('pause', `<div class="modal-emblem">${icon('Pause')}</div><span class="eyebrow orange">RESPIRE. O CAOS PODE ESPERAR.</span><h2 id="modal-title">Pavio em pausa.</h2><p>A sua expedição está exatamente onde você deixou.</p><button class="primary-button full-width" data-action="resume">Continuar expedição ${icon('Play')}</button>${lifeShop(game)}<div class="pause-links"><button class="text-button" data-action="guide">Como jogar</button><button class="text-button" data-action="settings">Opções</button></div><button class="text-button" data-action="abandon">Encerrar tentativa e ver pontuação</button>`, { closable: true });
}
function showGuide() {
  pauseForModal();
  modal('guide', guideMarkup(), { wide: true });
}
function showUpgrade() {
  modal('upgrade', draftMarkup(game), { wide:true, closable:false });
  // One musical reveal for the hand, even if several rare cards arrive.
  const ranks = game.offers.map(s => offerRank(game, s));
  const rank = Math.max(...ranks);
  sound.play('upgrade', {rank, order: ranks.indexOf(rank)});
}
function showBuild() {
  if (game.zero) {
    if (game.active) {game.pause();showPause();}
    return;
  }
  pauseForModal();
  const entries = SKILLS.filter(s => game.skillLevels[s.id]);
  modal('build', `<span class="eyebrow orange">ARSENAL DA FASE ${game.round} · NÍVEL ${game.level}</span><h2 id="modal-title">Seu tipo de caos.</h2>${lifeShop(game)}<div class="build-summary"><span>${icon('Flame')} ${game.player.damage} DANO</span><span>${icon('Expand')} ${game.player.range} ALCANCE</span><span>${icon('Bomb')} ${game.player.capacity} BOMBAS</span></div>${synergyList(game.synergies)}<div class="relic-codex">${game.relics.map(id => { const r = relicById(id); return `<div class="relic-entry" style="--skill-color:${r.color}">${skillArt('relic-' + r.id)}<div><h3>${r.name}${id === 'phoenix' && !game.player.revive ? ' · consumida' : ''}</h3><p>${r.desc}</p></div></div>`; }).join('')}</div><div class="equipped-skills">${entries.length ? entries.map(s => `<div class="equipped-skill" style="--skill-color:${s.color}">${skillArt(s.id)}<div><small>${s.branch} · NV. ${game.skillLevels[s.id]}</small><h3>${s.name}</h3><p>${s.desc}</p>${masteryProgress(game,s.id)}</div></div>`).join('') : '<p>Suba de nível ou colete cristais para forjar habilidades. Destrua o baú dourado e vença minichefes para encontrar relíquias.</p>'}</div><p class="small-note">Esta build dura só esta fase. Suas melhorias permanentes continuam na próxima.</p><button class="primary-button full-width" data-action="close-modal">Voltar ao combate ${icon('Swords')}</button>`, { wide: true });
}
function showIntermission() {
  if (game.practice) return modal('intermission', practiceMenu(game), { closable:false });
  // Mid-run this is a victory lap, not a scoreboard: the expedition is still open,
  // so it shows progress and what comes next instead of a ranking-shaped screen.
  const cleared = game.round, next = cleared + 1, nextStage = next <= CAMPAIGN_LENGTH ? stageFor(next) : null;
  const worldStep = game.stage.local, worldDone = worldStep === STAGES_PER_WORLD;
  const progress = `<div class="stage-progress" role="group" aria-label="Progresso da campanha"><div class="stage-progress-heading"><span>FASE ${String(cleared).padStart(2, '0')} DE ${CAMPAIGN_LENGTH}</span><b>${game.challenge.label.toUpperCase()}</b></div><div class="stage-progress-track"><span style="width:${cleared / CAMPAIGN_LENGTH * 100}%"></span></div><div class="stage-progress-pips">${Array.from({ length: CAMPAIGN_LENGTH }, (_, i) => `<i class="${i < cleared ? 'done' : ''}"></i>`).join('')}</div></div>`;
  const teaser = nextStage ? `<div class="next-stage" style="--world-color:${nextStage.world.color}"><span class="micro">A PRÓXIMA FENDA</span><strong>${nextStage.name}</strong><small>${nextStage.world.name} · ${nextStage.world.boss} · ${nextStage.description}</small></div>` : '';
  // Cada tipo de fase termina com a sua propria manchete: dizer que o guardiao
  // caiu numa cacada onde ele nunca apareceu seria mentira.
  const cerimonia = finaleFor(game.result?.outcome, game.biome);
  const headline = cerimonia.manchete;
  modal('intermission', `<div class="modal-emblem victory">${icon('Trophy')}</div><span class="eyebrow orange">${headline}</span><h2 id="modal-title">${cerimonia.titulo}</h2>${cerimonia.fala ? `<p class="finale-fala">&ldquo;${cerimonia.fala}&rdquo;</p>` : ''}<p>${game.stage.name}${worldDone ? ` · ${game.biome.name} concluído` : ''}</p>${progress}${legacyResultCard()}${teaser}${lifeShop(game)}<p class="victory-map-note">Skills, relíquias e cristais reiniciam na próxima fase. Vidas extras continuam nesta tentativa.</p><button class="primary-button full-width" data-action="world-map">Continuar no atlas ${icon('ArrowRight')}</button><button class="secondary-button full-width" data-action="camp">Voltar ao refúgio</button>`, { closable: false });
}
function showDead() {
  if (game.practice) return modal('dead', practiceMenu(game), { closable:false });
  modal('dead', `<div class="modal-emblem">${icon('Skull')}</div><span class="eyebrow orange">TODA LENDA COMEÇA COM ALGUMAS EXPLOSÕES.</span><h2 id="modal-title">O pavio apagou.<br><span>A faísca continua.</span></h2><p>Sua build ficou na fenda. As essências e as evoluções permanentes vieram com você.</p><div class="results-row"><div><strong>${String(game.round).padStart(2, '0')}</strong><span>RODADA</span></div><div><strong>${game.kills}</strong><span>ABATES</span></div><div><strong>+${game.earnedShards}</strong><span>ESSÊNCIAS</span></div></div><button class="primary-button full-width" data-action="start">Mais uma expedição ${icon('RotateCcw')}</button><button class="secondary-button full-width" data-action="world-map">Voltar ao atlas ${icon('ArrowRight')}</button><button class="text-button" data-action="meta">Investir em evolução permanente ${icon('Sprout')}</button>`, { closable: false });
}
function showMeta() {
  pauseForModal();
  const previous = document.querySelector('.refuge-content'), sameTab = previous?.dataset.view === refuge.tab;
  if (!sameTab) refuge.confirmReset = false;
  const statsOpen = sameTab && previous.querySelector('.carried-stats')?.open;
  const scroll = sameTab ? previous.scrollTop : 0, modalScroll = sameTab ? document.querySelector('.modal-meta')?.scrollTop || 0 : 0;
  const focused = document.activeElement, key = ['inspect','invest','gift','talent','gear','outfit','rack','contract','refugeTab','refugeSlot'].find(k => focused?.dataset?.[k]);
  const selector = key ? `[data-${key.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${focused.dataset[key]}"]` : null;
  modal('meta', refuge.html() + lifeShop(game), { wide: true });
  if (refuge.tab==='outfits') {
    wardrobe ??= new Wardrobe(scene);
    wardrobe.mount($('.dressing-room'),meta,refuge.fitting,reducedMotion,highQuality);
    refuge.fitting=null;
  }
  if (refuge.tab==='bestiary') {
    bestiary ??= new Bestiary(scene,sound);
    bestiary.mount($('.field-book'),reducedMotion,highQuality,
      stage=>intro.show(stage,true,$('#modal-root')),game.phase==='menu'?startPractice:null);
  }
  if (previous) { document.querySelector('.modal-meta').style.animation = 'none'; document.querySelector('.refuge-content').scrollTop = scroll; document.querySelector('.modal-meta').scrollTop = modalScroll; }
  const stats = document.querySelector('.carried-stats');
  if (stats && statsOpen) stats.open = true;
  if (refuge.confirmReset) {
    document.querySelector('[data-keep]')?.focus();
    return;
  }
  const nextFocus = selector && document.querySelector(`#modal-root ${selector}`);
  if (nextFocus && !nextFocus.disabled) nextFocus.focus({ preventScroll: true });
  else if (refuge.tab === 'outfits') document.querySelector('.dye-strip:not([hidden]) [aria-pressed=true]')?.focus({preventScroll:true});
  else if (refuge.tab === 'talents') document.querySelector('.star[aria-pressed="true"]')?.focus({preventScroll:true});
}
function showSettings() {
  pauseForModal();
  modal('settings', `<span class="eyebrow orange">DO SEU JEITO</span><h2 id="modal-title">Opções</h2><div class="setting-row"><div><h3>Efeitos sonoros</h3><p>Explosões, cristais e pequenas vitórias.</p></div><button class="toggle ${sound.enabled ? 'on' : ''}" data-setting="sound" role="switch" aria-checked="${sound.enabled}" aria-label="Efeitos sonoros"><span></span></button></div><div class="setting-row"><div><h3>Qualidade visual</h3><p>Sombras suaves e brilho dos cristais.</p></div><button class="toggle ${highQuality ? 'on' : ''}" data-setting="quality" role="switch" aria-checked="${highQuality}" aria-label="Qualidade visual alta"><span></span></button></div><div class="setting-row"><div><h3>Reduzir movimento</h3><p>Sem tremor de câmera e com menos partículas.</p></div><button class="toggle ${reducedMotion ? 'on' : ''}" data-setting="motion" role="switch" aria-checked="${reducedMotion}" aria-label="Reduzir movimento"><span></span></button></div><button class="primary-button full-width" data-action="close-modal">Tudo pronto ${icon('Check')}</button>`);
  insertHTML($('#modal-root .setting-row'), 'beforebegin', `<div class="setting-row language-setting"><div><h3>Idioma</h3><p>Preferência salva neste navegador.</p></div>${languagePicker('settings-language')}</div>`);
  const row = document.createElement('div'); row.className = 'music-settings';
  setHTML(row, `<div class="setting-row"><div><h3>Trilha musical</h3><p>Temas próprios para cada mundo e seus guardiões.</p></div><button class="toggle ${sound.musicEnabled ? 'on' : ''}" data-setting="music" role="switch" aria-checked="${sound.musicEnabled}" aria-label="Trilha musical"><span></span></button></div><div class="setting-row"><div><h3>Volume da música</h3><p>Deixe as explosões em primeiro plano.</p></div><label><input class="music-volume" type="range" min="0" max="100" value="${Math.round(sound.volume * 100)}" aria-label="Volume da música"><output class="setting-volume-value">${Math.round(sound.volume * 100)}%</output></label></div>`);
  $('#modal-root .setting-row').after(row);
  insertHTML(row, 'beforeend', `<div class="setting-row track-setting"><div><h3>Trilha do refúgio</h3><p>Escolha a companhia para sua próxima pausa.</p></div><select id="refuge-track" aria-label="Trilha do refúgio"><option translate="no" value="song" ${sound.songCamp?'selected':''}>${L('A Última Canção','The Last Song')}</option>${REFUGE_TRACKS.map(track => `<option value="${track.id}" ${!sound.songCamp && sound.refugeTrack === track.id ? 'selected' : ''}>${track.name}</option>`).join('')}<option value="" ${!sound.songCamp && !sound.refugeTrack ? 'selected' : ''}>O pavio pode esperar</option></select></div>`);
  const effects = Math.round(sound.effectsVolume * 100);
  insertHTML($('[data-setting="sound"]').closest('.setting-row'), 'afterend',
    `<div class="setting-row"><h3>Volume dos efeitos</h3><label><input id="effects-volume" class="music-volume" type="range" min="0" max="100" value="${effects}" aria-label="Volume dos efeitos"><output class="setting-volume-value">${effects}%</output></label></div>`);
  $('#effects-volume').addEventListener('input', e => {
    sound.effectsVolume = Number(e.target.value) / 100;
    setText(e.target.nextElementSibling, `${e.target.value}%`);
    sound.save();
  });
  $('#effects-volume').addEventListener('change', () => sound.play('uiMove'));
  row.querySelector('#refuge-track').addEventListener('change', e => { sound.selectRefugeTrack(e.target.value); sound.init(); sound.save(); });
  row.querySelector('input').addEventListener('input', e => { sound.volume = Number(e.target.value) / 100; sound.save(); setText(row.querySelector('output'), `${e.target.value}%`); });
}
let lastHud = '';
function updateHud() {
  const clock = stageClock(game);
  hud.update(clock);
  const remaining = clock.remaining ?? Math.max(0, Math.ceil(ROUND_SECONDS - game.elapsed)), finale = game.finale;
  const stamp = [clock.mode,remaining,game.phase,game.round,finale?.id,finale?.hp,finale?.maxHp].join('/');
  if (stamp === lastHud) return; lastHud = stamp;
  setHTML($('#timer'), `${String(Math.floor(remaining / 60)).padStart(2, '0')}<span>:</span>${String(remaining % 60).padStart(2, '0')}`);
  $('#timer').classList.toggle('urgent', remaining <= 20 && remaining > 0 && clock.mode !== 'frenzy');
  $('#timer-fill').style.width = `${Math.min(100,remaining / (clock.duration ?? ROUND_SECONDS) * 100)}%`;
  $('#boss-health').classList.toggle('hidden', !finale);
  if (finale) {
    setText($('#boss-name'), finale.name); setText($('#boss-hp'), `${finale.hp} / ${finale.maxHp}`);
    $('#boss-fill').style.width = `${Math.max(0,finale.hp / finale.maxHp * 100)}%`;
    $('#boss-health').dataset.kind = game.stage.kind;
  }
  $('#pause-button').disabled = !game.active && game.phase !== 'paused';
}

let celebracao = null, letreiroQueda = null;
function clearCelebration() {
  clearTimeout(celebracao); clearTimeout(letreiroQueda);
  hud.el.cinematic.classList.remove('visible');
}
function handleEvents() {
  let venceuFase = false;
  for (const event of game.drainEvents()) {
    if (game.practice && !game.zero) recordPractice(game,event);
    if (['arena','map','stageCleared','dead','bossFlee','upgrade'].includes(event.type)) intro.close();
    if (event.type === 'arena' && !game.frenzyPractice && !game.zero) intro.prepare(game.stage,game.practice?null:memory.rival(game.stage));
    scene?.handle(event); hud.handle(event);
    if (event.type !== 'upgrade') sound.play(event.type, event);
    if (!game.zero && isIntroduction(event,game.stage)) {
      keys.clear(); touchMove=null; landing=null;
      if (stickPointer!==null) joystick.releasePointerCapture(stickPointer);
      intro.show(game.stage,false,null,game.practice?null:memory.rival(game.stage,true));
    }
    if (event.type === 'upgrade') showUpgrade();
    if (event.type === 'skill') { closeModal(); }
    // Marca e resolve depois do laco: assim o VFX da morte e a fala do finale
    // chegam na cena antes de o modal cobrir a arena.
    if (event.type === 'stageCleared') venceuFase = true;
    if (event.type === 'rehearsalComplete') {
      clearTimeout(celebracao);
      celebracao=setTimeout(showIntermission,550);
    }
    if (event.type === 'miniboss') announce('SENTINELA DA FENDA · RELÍQUIA GARANTIDA', 'danger');
    if (event.type === 'arenaCleared') { sound.play('arenaRite'); hud.notice('A FENDA RESPONDE', 'Você limpou o mapa. Ela mandou o que sobrou.', event.color); }
    // Os tres momentos narrativos do novo ritmo de campanha.
    if (event.type === 'bossFlee') {
      intro.flee(game.stage);
      hud.cinematic(event.name, event.line, { color: event.color, kind: 'flee', hold: 2960 });
      const pos=scene.projectWorld(event.x,event.z,1.6);
      hud.el.cinematic.classList.toggle('near-top',pos.y<scene.container.clientHeight*.34);
    }
    if (event.type === 'bossRouted') announce('ELE ESPERA NA PRÓXIMA FENDA');
    if (event.type === 'arenaReshape') hud.cinematic('A ARENA SE PARTE', game.biome.tag, { color: event.color, kind: 'duel', hold: 1100 });
    if (event.type === 'bossDefeated' && !game.zero) {
      // Atrasado de proposito: primeiro a fenda abre e o corpo afunda, e so
      // entao o nome sobe. Juntos, os dois disputam o centro da tela.
      const q = finaleFor('slain', game.biome);
      clearTimeout(letreiroQueda);
      letreiroQueda = setTimeout(
        () => hud.cinematic(q.nome, q.fala, { color: q.cor, kind: 'queda', hold: 1500, footer: q.vinganca }),
        1300);
    }
    // Cada batida tem a propria voz; sound.play(event.type) sozinho daria uma so.
    if (event.type === 'bossEntranceBeat') sound.play('entrance' + event.kind[0].toUpperCase() + event.kind.slice(1));
    // Act two already speaks through 'bossEnraged'; only the desperation turn
    // needs its own voice, or the same threshold would announce itself twice.
    if (event.type === 'bossPhase' && event.phase >= 3) {
      sound.play('bossDesperation');
      if (!game.zero) announce(`${game.biome.boss} · ${event.label}`, 'danger');
    }
    if (event.type === 'miniDefeated' && !event.champion) announce('SENTINELA DERROTADO · COLETE A RELÍQUIA');
    if (event.type === 'relic') { showRelic(event.id); sound.play('skill'); }
    if (event.type === 'extraLife') { announce('VIDA EXTRA · MAIS UMA CHANCE'); sound.play('skill'); }
    if (event.type === 'revive') { announce('ÚLTIMA FAÍSCA · VOCÊ RENASCEU'); sound.play('skill'); }
    if (event.type === 'dead') {
      claimRun();
      showDead();
    }
    if (event.type === 'nextRound') announce(`RODADA ${game.round} · ${game.biome.name.toUpperCase()}`);
    if (event.type === 'mirrorStart') {
      const ward=voiceName(game.voice);
      const help=event.assist ? ` · +${15*event.assist} HP` : '';
      hud.notice(`${game.biome.boss} · ${ward}${help}`,
        L('Esquive no último instante para devolver a nota.','Dash at the last moment to return the note.'),game.biome.color);
    }
    if (event.type === 'echoReturn') hud.notice(L('Nota devolvida','Note returned'),L('Ataque agora!','Strike now!'),'#79fff5');
    if (event.type === 'mirrorEnd') {
      // A reload during the closing burst must not lose the win or the
      // rematch. Only the visual handoff waits for the last effects.
      memory.resolveZero(event.won,game.encore,game.fatalSource,game.stats.dashes,game.player.outfit);
      if (!event.won) sound.play('dead');
      clearTimeout(celebracao);
      celebracao=setTimeout(()=>exitZero(event.won),event.won?1760:1040);
    }
  }
  if (venceuFase) {
    const seal=claimRun() || memory.unseen(game);
    const { espera } = finaleFor(game.result?.outcome, game.biome);
    clearTimeout(celebracao);
    celebracao = setTimeout(()=>story.afterStage(seal,showIntermission), espera * 1000);
  }
}

function playByFire(chapter) {
  if (!memory.restored || game.phase!=='menu' || intro.active || modalType || story.active) return;
  if (chapter==='third' && !memory.state.encoreWins) return;
  story.begin(()=>{
    launch.render();
    launch.root.querySelector(`[data-action="${chapter}"]`)?.focus({preventScroll:true});
  });
  story.play(chapter,()=>story.close());
}

const actions = {
  'leave-zero':()=>exitZero(),
  start, practice:startPractice, solo:()=>startPractice(atlas.selected,true),
  echo:()=>startPractice(atlas.selected,false,false,true),
  strike:()=>startPractice(atlas.selected,false,true), 'leave-practice':leavePractice,
  'buy-life'() { if (game.buyLife()) { if (modalType === 'meta') showMeta(); else if (modalType === 'intermission') showIntermission(); else if (modalType === 'build') showBuild(); else showPause(); } },
  atlas() { launch.hide(); atlas.show(game.meta.unlockedStage); },
  title() { launch.show(true); },
  refuge() { launch.show(false); },
  coffee:()=>playByFire('coffee'),
  third:()=>playByFire('third'),
  song() {
    if (game.phase!=='menu' || game.practice || intro.active || modalType) return;
    story.openBook(()=>{
      if (launch.root.hidden) launch.show(launch.title); else launch.render();
      launch.root.querySelector('[data-action="song"]')?.focus({preventScroll:true});
    });
  },
  contracts() { refuge.tab = 'contracts'; showMeta(); },
  workshop() { refuge.tab = 'talents'; showMeta(); },
  outfits() { refuge.tab = 'outfits'; showMeta(); },
  bestiary() { refuge.tab = 'bestiary'; showMeta(); },
  shop() { refuge.tab = 'gear'; showMeta(); },
  inventory() { refuge.tab = 'inventory'; showMeta(); },
  ranking(playerId) {
    pauseForModal();
    modal('ranking', '<div id="global-ranking-body"></div>', { wide:true });
    releaseBoard = mountBoard($('#global-ranking-body'),globalRanking,ranking.records,playerId);
  },
  camp() { launch.title = false; actions.home(); },
  home() { if (game.active || game.phase === 'upgrade') return; clearCelebration(); claimRun(); closeModal(); game.returnToMap(); $('#mobile-controls').classList.remove('running'); updateHud(); launch.show(); },
  taunt() { atlas.bossPreview?.taunt(); sound.play('boss', {world:atlas.stage.world.id}); },
  music() { const wasReady = sound.ready; sound.init(); if (wasReady) sound.musicEnabled = !sound.musicEnabled; sound.save(); },
  'world-map': returnToMap,
  abandon() { game.die(); handleEvents(); },
  explore() { if (modalType === 'upgrade' || modalType === 'intermission') return; if (game.phase === 'dead') showDead(); else resume(); },
  guide: showGuide, settings: showSettings, meta: showMeta, build: showBuild,
  'zoom-in'() { scene?.adjustZoom(.12); },
  'zoom-out'() { scene?.adjustZoom(-.12); },
  pause() { if (game.active) { game.pause(); showPause(); } else if (game.phase === 'paused') resume(); },
  resume,
  'close-modal'() {
    const phase = game.phase, type = modalType;
    const action = returnFocus?.dataset?.action;
    closeModal();
    if (phase === 'dead') showDead();
    else if (phase === 'intermission') showIntermission();
    else if (phase === 'paused') {
      if (fromPause && type !== 'pause') showPause();
      else game.pause();
    } else if (phase === 'menu') {
      const screen = launch.root.hidden ? atlas : launch;
      if (type === 'meta') screen.render();
      if (type === 'ranking' && screen===launch) launch.refreshLeaders();
      if (!returnFocus?.isConnected || returnFocus === document.body) {
        const place = action && screen.root.querySelector(`[data-action="${action}"]`);
        (place || screen.root.querySelector('.title-pick.selected, .next-run button, .mission-actions button'))?.focus({ preventScroll:true });
      }
    }
    fromPause = false;
  },
  bomb() { game.plantBomb(); },
  dash() {
    // The next walking step can still be on cooldown when the player changes direction.
    const direction = heldDirection();
    if (game.active && direction && game.player.dashCooldown <= 0) game.player.facing = direction;
    if (game.dash() && direction) {
      // Holding the stick would otherwise add a fourth tile on the very next tick.
      landing = { player: game.player, direction, until: game.totalTime + Math.min(.12, game.player.step) };
    }
  },
  sigil() { game.useSigil(); },
  forge() { if (!game.zero && !game.openUpgrade(true) && game.active) toast(`Colete ${game.forgeCost} cristais para forjar uma habilidade.`); },
  reroll() { game.reroll(); },
  'next-round': returnToMap,
  async fullscreen() { try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); else await document.exitFullscreen(); } catch { toast('Tela cheia indisponível neste navegador. Abra o jogo em uma aba própria.'); } },
};
document.addEventListener('change', event => {
  if (event.target.matches('[data-language]')) setLocale(event.target.value);
});
document.addEventListener('bomb-rift:language', () => {
  const languageControlId = document.activeElement?.matches('[data-language]') ? document.activeElement.id : null;
  keys.clear(); touchMove = null;
  lastHud = ''; hud.last = ''; hud.buildStamp = '';
  if(game.zero) game.localize();
  updateHud();
  if (!launch.root.hidden) { launch.life?.clear(); launch.render(); }
  else if (!atlas.root.hidden) atlas.render();
  if (modalType === 'settings') { showSettings(); $('#settings-language')?.focus(); }
  document.querySelectorAll('[data-language]').forEach(select => { select.value = getLocale(); });
  if (languageControlId) document.getElementById(languageControlId)?.focus({ preventScroll: true });
});
// A second finger on the action pad may never produce a click while the other
// finger holds the stick. Fire on contact, then consume only that gesture's click.
const touchActions = new WeakSet();
document.addEventListener('pointerdown', event => {
  const button = event.target.closest('button[data-action]');
  if (!button || !['bomb','dash','sigil'].includes(button.dataset.action)) return;
  touchActions.delete(button);
  if (!game.active || button.disabled || !['touch','pen'].includes(event.pointerType)) return;
  event.preventDefault();
  touchActions.add(button);
  sound.init();
  actions[button.dataset.action]();
  handleEvents(); updateHud();
});
// Preserve native links (Ctrl+click, keyboard and middle button). Counting
// a visit must never wait on, or interfere with, the browser opening it.
function countProjectVisit(event) {
  if (event.type==='auxclick' && event.button!==1) return;
  const link = event.target.closest('a[data-project-link]');
  if (link && !localOnly) globalRanking.click(link.dataset.projectLink);
}
document.addEventListener('click', countProjectVisit);
document.addEventListener('auxclick', countProjectVisit);
document.addEventListener('click', event => {
  const button = event.target.closest('button'); if (!button || button.disabled) return;
  if (event.detail && touchActions.delete(button)) return;
  if (button.dataset.lockHint) { toast(button.dataset.lockHint); sound.play('uiMove'); return; }
  if (button.dataset.action !== 'music') sound.init();
  if (button.dataset.action) actions[button.dataset.action]?.(button.dataset.leader);
  if (button.dataset.skill) game.chooseSkill(button.dataset.skill);
  const refugeAction = refuge.act(button);
  if (refugeAction) { if (refugeAction.changed) { saveMeta(); if (refugeAction.message) toast(refugeAction.message); } showMeta(); }
  if (button.dataset.setting) {
    if (button.dataset.setting === 'sound') { sound.enabled = !sound.enabled; sound.save(); }
    if (button.dataset.setting === 'music') { sound.musicEnabled = !sound.musicEnabled; sound.save(); }
    if (button.dataset.setting === 'quality') { highQuality = !highQuality; scene?.setQuality(highQuality); }
    if (button.dataset.setting === 'motion') { reducedMotion = !reducedMotion; if (scene) scene.reducedMotion = reducedMotion; document.body.classList.toggle('reduced-motion', reducedMotion); }
    if (['quality','motion'].includes(button.dataset.setting)) saveDisplay();
    showSettings();
    $(`[data-setting="${button.dataset.setting}"]`)?.focus({preventScroll:true});
  }
  sound.button(button.dataset, refugeAction?.changed);
  handleEvents(); updateHud();
});
const movement = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
function heldDirection() {
  if (touchMove) return touchMove;
  let direction = null;
  for (const key of keys) direction = movement[key];
  return direction;
}
let landing = null;
function walkHeldDirection() {
  const direction = heldDirection();
  if (landing && direction && landing.player === game.player && game.totalTime < landing.until &&
      direction[0] === landing.direction[0] && direction[1] === landing.direction[1]) return;
  landing = null;
  if (direction) game.move(...direction);
}
document.addEventListener('keydown', event => {
  if (story.key(event)) return;
  if (intro.key(event)) return;
  if (['Enter', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code) && !event.target.closest('[data-action="music"]')) sound.init();
  if (event.code === 'Tab' && modalType) {
    const list = [...document.querySelectorAll('#modal-root button:not(:disabled), #modal-root select:not(:disabled), #modal-root input:not(:disabled), #modal-root textarea:not(:disabled), #modal-root a[href], #modal-root summary, #modal-root [tabindex="0"]')].filter(el=>el.tabIndex >= 0 && el.getClientRects().length); const first = list[0], last = list.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    return;
  }
  if (event.target.matches('input, select, textarea') && event.code !== 'Escape') return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code) && game.active) event.preventDefault();
  if (event.repeat) {
    if (event.code === 'Enter' && event.target.closest('button,a[href]')) event.preventDefault();
    return;
  }
  if ((modalType || game.phase === 'menu') && navigateMenu(event,modalType,launch,atlas)) {
    if (event.code.startsWith('Arrow') && (modalType === 'upgrade' || !modalType && (!atlas.root.hidden || !launch.title))) sound.play('uiMove');
    return;
  }
  if (modalType === 'upgrade') { if (event.code === 'KeyR') game.reroll(); const index = Number(event.key) - 1; if (game.offers[index]) game.chooseSkill(game.offers[index].id); handleEvents(); return; }
  if (modalType === 'intermission' || modalType === 'dead') return;
  if (event.code === 'Escape' || event.code === 'KeyP') { if (modalType) actions['close-modal'](); else if (event.code === 'Escape' && game.phase === 'menu') { if (!atlas.root.hidden) actions.home(); else if (!launch.title) actions.title(); } else actions.pause(); return; }
  if (modalType) return;
  if (game.phase === 'menu') {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const campKeys = !launch.root.hidden && !launch.title ? { KeyC:'contracts', KeyH:'bestiary' } : {};
    const shortcut = { ...campKeys, KeyN: !launch.root.hidden && 'song', KeyM: 'atlas', KeyB: 'workshop', KeyL: 'shop', KeyI: 'inventory', KeyR: 'ranking' }[event.code];
    if (shortcut) { event.preventDefault(); actions[shortcut](); return; }
    if (event.code === 'Enter' && !event.target.closest('button,a[href]')) { event.preventDefault(); if (launch.root.hidden) atlas.root.querySelector('.mission-actions button')?.click(); else actions.atlas(); return; }
    return;
  }
  if (movement[event.code]) keys.add(event.code);
  if (event.code === 'Space' && game.active) { event.preventDefault(); game.plantBomb(); }
  if (event.code.startsWith('Shift') && game.active) actions.dash();
  if (event.code === 'KeyQ' && game.active) game.useSigil();
  if (event.code === 'KeyE' && game.active) actions.forge();
  if (event.code === 'KeyB' && game.active) showBuild();
});
document.addEventListener('keyup', event => keys.delete(event.code));
let touchMove = null;

insertHTML($('.arena-card'), 'beforeend', '<div class="touch-joystick" id="touch-joystick" role="group" aria-label="Controle de movimento"><i aria-hidden="true">✥</i><span aria-hidden="true"></span></div>');
const joystick = $('#touch-joystick'); let stickPointer = null;
function steerStick(event) {
  const rect = joystick.getBoundingClientRect(), dx = event.clientX - rect.left - rect.width / 2, dy = event.clientY - rect.top - rect.height / 2;
  const length = Math.hypot(dx, dy), max = rect.width * .27, ratio = length > max ? max / length : 1;
  joystick.querySelector('span').style.transform = `translate(calc(-50% + ${dx * ratio}px),calc(-50% + ${dy * ratio}px))`;
  touchMove = length < 12 ? null : Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
}
joystick.addEventListener('pointerdown', e => { if (!game.active || stickPointer !== null) return; e.preventDefault(); sound.init(); stickPointer = e.pointerId; joystick.setPointerCapture(e.pointerId); steerStick(e); });
joystick.addEventListener('pointermove', e => { if (e.pointerId === stickPointer) steerStick(e); });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) joystick.addEventListener(type, e => { if (e.pointerId !== stickPointer) return; stickPointer = null; touchMove = null; joystick.querySelector('span').style.transform = 'translate(-50%,-50%)'; });
document.querySelectorAll('[data-move]').forEach(button => {
  button.addEventListener('pointerdown', event => { event.preventDefault(); touchMove = button.dataset.move.split(',').map(Number); button.setPointerCapture(event.pointerId); });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(name, () => touchMove = null);
});
function updateSound() {
  const studying=modalType==='meta' && refuge.tab==='bestiary' && !intro.active;
  const camp=game.phase==='menu' && !launch.title && !launch.root.hidden && sound.songCamp;
  const score=story.arrangement || (game.zero ? game.arrangement : camp ? {mode:'camp',seals:memory.state.seals} : null);
  sound.update(game, game.phase === 'menu' ? 'refuge' : null, studying && bestiary?.soloMusic, score);
}
let pauseAfterEntrance = false;
function blurPause() {
  if (story.active) {
    story.film?.pause(true);
    updateSound();
    return;
  }
  intro.close();
  keys.clear();
  touchMove = null;
  // A transition owns the clock until control returns. A tab change during
  // the portrait should not leave a live, unattended guardian fight.
  pauseAfterEntrance = game.phase === 'transition' && game.transition?.kind !== 'flee';
  if (game.active) { game.pause(); showPause(); updateHud(); }
  updateSound();
}
window.addEventListener('blur', blurPause); document.addEventListener('visibilitychange', () => { if (document.hidden) blurPause(); });

// The refuge used to open in silence: audio only woke on a button click, and only then
// began downloading a three-megabyte master. Now the graph is built and decoded right
// after the first paint, and any gesture anywhere resumes it — instantly, from cache.
const WAKE_EVENTS = ['pointerdown', 'pointerup', 'keydown', 'touchend', 'wheel'];
function wakeAudio() { sound.init(); updateSound(); if (sound.ready) for (const type of WAKE_EVENTS) removeEventListener(type, wakeAudio, true); }
for (const type of WAKE_EVENTS) addEventListener(type, wakeAudio, { capture: true, passive: true });
function warmAudio() { sound.prefetch(); sound.init(); updateSound(); }
if (document.readyState === 'complete') (window.requestIdleCallback || (fn => setTimeout(fn, 400)))(warmAudio);
else addEventListener('load', () => (window.requestIdleCallback || (fn => setTimeout(fn, 400)))(warmAudio), { once: true });

try { scene = new ArenaScene($('#scene'), game, { reducedMotion, bossSources, particleSources, heroSource, hordeSources });
  launch.arena=scene;
  scene.use(new MirrorFX(memory));
  if (!highQuality) scene.setQuality(false);
  scene.use(criarFinaleFX()).use(criarHazardFX(particleSources)).use(criarRiftFX(particleSources)).use(criarPlayerMark(particleSources)).use(criarHitDirection()).use(criarThrowFX(particleSources)).use(criarMasteryFX()).use(criarSigilFX()); game.drainEvents(); updateHud(); }
catch (error) { fatal = true; console.error(error); modal('error', `<div class="modal-emblem">${icon('CircleHelp')}</div><h2 id="modal-title">A fenda não conseguiu abrir.</h2><p>Este jogo precisa de WebGL 2. Ative a aceleração de hardware e tente um navegador atualizado, como Chrome ou Edge.</p><p class="small-note">Detalhe: ${String(error.message).replace(/[<>&]/g, '')}</p>`, { closable: false }); }

let lastTime = performance.now(); let accumulator = 0;
function frame(now) {
  reportGameplay?.(!fatal && game.active && !intro.active && !story.active && !modalType && !document.hidden);
  const elapsed = Math.max(0, (now-lastTime) / 1000);
  lastTime=now;
  // A song keeps its tempo on slower displays. Allow at most 7–8 fixed
  // ticks per frame while it plays. Long stalls still freeze the fight.
  const musical = game.phase==='boss' && (game.zero || game.warnings.some(w=>w.solo));
  const dt = Math.min(musical ? .125 : .05,elapsed);
  if (!fatal) {
    if (story.active) {
      accumulator=0;
      story.frame(elapsed);
      updateSound();
      requestAnimationFrame(frame);
      return;
    }
    intro.frame(elapsed);
    // Portrait, subtitle and voice own this interval. Even the entrance
    // effects start after the spoken line, so no impact plays behind it.
    if (intro.active) accumulator=0;
    else accumulator += dt;
    while (accumulator >= 1 / 60) {
      if (game.active) walkHeldDirection();
      game.tick(1 / 60); handleEvents(); accumulator -= 1 / 60;
      if (pauseAfterEntrance && game.phase !== 'transition') blurPause();
      if (intro.active || story.active) { accumulator=0; break; }
    }
    if (game.phase !== 'menu' && !intro.active) { scene.update(dt); hud.frame(dt, scene); }
    updateHud(); updateSound();
    if (!modalType && !document.hidden) launch.frame(now, reducedMotion);
    if (modalType==='meta' && refuge.tab==='outfits') wardrobe?.frame(dt);
    if (modalType==='meta' && refuge.tab==='bestiary' && !intro.active)
      bestiary?.frame(bestiary.soloMusic?Math.min(.125,elapsed):dt);
    const menuMusic = $('#launch [data-action="music"]');
    if (menuMusic && menuMusic.getAttribute('aria-pressed') !== String(sound.musicEnabled && !sound.muted))
      menuMusic.setAttribute('aria-pressed', String(sound.musicEnabled && !sound.muted));
  }
  requestAnimationFrame(frame);
}
// A link from the visual report selects an existing atlas button. The player
// still starts the rehearsal, which unlocks audio without touching the run.
function showHordePage(member,focus) {
  refuge.tab='bestiary';
  showMeta();
  bestiary.show(member);
  if (focus) $('.field-book [data-study-trial]').focus();
}
function selectSharedPractice() {
  if (fatal || game.phase!=='menu' || modalType || intro.active || story.active) return;
  const page=/^#(bestiario|frenesi)-([a-z]+)$/.exec(location.hash);
  const member=page ? fieldBook.findIndex(e=>e.family===0 && page[2]===e.type) : -1;
  if (member>=0) {
    launch.hide();
    atlas.show(game.meta.unlockedStage);
    showHordePage(member,page[1]==='frenesi');
    return;
  }
  const [_,mode,index]=/^#(solo|golpe|treino|eco)-(\d{1,2})$/.exec(location.hash) || [];
  const stage=Number(index);
  if (!stage || stage>CAMPAIGN_LENGTH) return;
  if (mode==='solo' && stageFor(stage).miniboss || mode==='golpe' && stageFor(stage).kind!=='chase') return;
  if (mode==='eco' && !stageFor(stage).miniboss) return;
  launch.hide();
  atlas.show(stage);
  const action={golpe:'strike',solo:'solo',treino:'practice',eco:'echo'}[mode];
  atlas.root.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});
  atlas.root.querySelector('[data-world][aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
}
window.addEventListener('hashchange', selectSharedPractice);
selectSharedPractice();
requestAnimationFrame(frame);

// Read-only diagnostics for browser verification; no gameplay shortcuts are shipped.
window.bombRiftBosses = () => ({ status: scene?.bossStatus, preview: atlas.bossPreview?.inspect(),
  playerOriginal: !scene?.playerMesh.userData.pose.native,
  playerModel: scene?.playerMesh.userData.pose.native?'spark':'fallback',
  active: scene ? [...scene.objects.values()].filter(o => o.userData.actor).map(o => o.userData.actor.key) : [] });
window.bombRiftAudio = () => sound.inspect();
window.bombRift = { snapshot: () => ({ phase: game.phase, practice: !!game.practice, difficulty: game.difficulty, lives: game.lives, expeditionScore: game.expeditionScore, expeditionEnded: game.expedition?.ended, round: game.round, stage: game.stage, selectedStage: atlas.selected, intelligence: game.intelligence, relics: [...game.relics], materials: { ...game.materials }, cratesBroken: game.cratesBroken, elapsed: game.elapsed, totalTime: game.totalTime, player: { ...game.player }, kills: game.kills, crystals: game.crystals, level: game.level, bombs: game.bombs.map(b => ({ ...b })), enemyCount: game.enemies.length, enemyIntents: game.enemies.map(e => ({ id: e.id, type: e.type, intent: e.intent, x: e.x, z: e.z })), boss: game.boss ? { ...game.boss } : null, skillLevels: { ...game.skillLevels }, meta: { ...meta }, camera: scene ? { span: scene.cameraSpan, zoom: scene.zoom, targetSpan: scene.targetSpan } : null, renderer: scene ? { calls: scene.renderer.info.render.calls, triangles: scene.renderer.info.render.triangles } : null, fatal }) };

// Dev-only QA harness. Vite strips this branch from production builds.
if (import.meta.env?.DEV) {
  window.bombRiftDev = {
    story, memory,
    get game() { return game; }, scene: () => scene, wardrobe: () => wardrobe, bestiary: () => bestiary, sound, actions, intro, hud, atlas, launch, ranking, globalRanking,
    pump() { handleEvents(); updateHud(); },
    skipToBoss() { game.elapsed = ROUND_SECONDS - .05; this.pump(); },
    killBoss() {
      for (let i = 0; i < 360 && game.phase === 'transition'; i++) game.tick(1/60);
      if (!game.finale) return false;
      game.damageEnemy(game.finale, 100000);
      for (let i = 0; i < 240 && game.phase === 'transition'; i++) game.tick(1/60);
      this.pump(); return true;
    },
    get lastRunScore() { return lastRunScore; },
    get modalType() { return modalType; },
    // Auditoria de layout: abre cada tela e mede quem rola e quem corta conteudo.
    // Roda na altura de janela atual — redimensione e rode de novo para varrer.
    async audit({ quiet = false } = {}) {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const inspect = () => {
        const rolam = [], cortam = [];
        for (const el of document.querySelectorAll('body *')) {
          if (!el.getClientRects().length) continue;
          const style = getComputedStyle(el), over = el.scrollHeight - el.clientHeight;
          if (over <= 3) continue;
          const name = typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : el.id ? '#' + el.id : el.tagName;
          // A cena 3D e o overlay de mundo sao canvas de tamanho fixo, nao conteudo.
          if (/scene|world-overlay|combat-hud|arena-card/.test(name)) continue;
          if (/auto|scroll/.test(style.overflowY)) rolam.push(`${name}:${over}`);
          else if (style.overflowY === 'hidden') cortam.push(`${name}:${over}`);
        }
        return { rolam, cortam };
      };
      const linhas = [];
      const passo = async (nome, abrir, fechar) => {
        await abrir(); await sleep(600);
        const { rolam, cortam } = inspect();
        linhas.push({ tela: nome, rola: rolam.join(' ') || '—', CORTA: cortam.join(' ') || '—' });
        if (fechar) { await fechar(); await sleep(350); }
      };
      const estavaJogando = game.active;
      await passo('titulo', () => { actions.home(); actions.title(); });
      await passo('refugio', () => actions.refuge(), () => actions.title());
      await passo('atlas', () => actions.atlas(), () => actions.home());
      for (const tela of ['guide', 'settings', 'meta', 'ranking'])
        await passo(tela, () => actions[tela](), () => actions['close-modal']());
      await passo('em jogo', async () => { actions.start(); await sleep(700); game.player.invincible = 9999; game.crystals = 999; this.pump(); });
      await passo('build', () => actions.build(), () => actions['close-modal']());
      await passo('pause', () => actions.pause(), () => actions['close-modal']());
      await passo('upgrade', () => actions.forge(), async () => { game.chooseSkill(game.offers[0].id); this.pump(); });
      await passo('fase concluida', async () => { this.skipToBoss(); await sleep(700); this.killBoss(); await sleep(1000 * finaleFor(game.result?.outcome, game.biome).espera); });
      await passo('game over', async () => { actions.home(); await sleep(400); actions.start(); await sleep(600); game.die(); this.pump(); });
      if (!estavaJogando) { actions['close-modal'](); actions.home(); }
      const falhas = linhas.filter(l => l.CORTA !== '—');
      if (!quiet) {
        console.table(linhas);
        console.log(`Janela ${innerWidth}×${innerHeight} · ${falhas.length ? '⚠ CONTEUDO CORTADO — corrija' : '✔ nada cortado'}`);
      }
      return { viewport: `${innerWidth}x${innerHeight}`, linhas, cortando: falhas };
    },
  };
}
