import { Voices, hz } from './sound-kit.js';
import { THEMES, battleShift } from './music.js';
import { perfectNearby } from './frenzy.js';
import { SOLOS, CHANGES } from './solo-score.js';

// The same interval and resonator recur in the atlas, the arrival, each attack
// and the falling guardian. Noise cutoff gives each impact a different material.
const guardians = {
  ruins:  { voice: 'bronze', notes: [12, 7, 0],    cutoff: 1280 },
  forge:  { voice: 'pulse',  notes: [0, 0, 1],     cutoff: 2320 },
  abyss:  { voice: 'reed',   notes: [15, 12, 7, 3], cutoff: 750 },
  garden: { voice: 'wood',   notes: [0, 10, 3, 7], cutoff: 990 },
  storm:  { voice: 'pulse',  notes: [0, 12, 0, 7], cutoff: 4800 },
  frost:  { voice: 'glass',  notes: [12, 19, 24],  cutoff: 3400 },
};

const rings = new Set(['anel', 'coroa', 'mare', 'geada']);
const charges = new Set(['marcha', 'escoria', 'arco', 'avanco', 'avalanche', 'salto']);
const critical = new Set(['dashWindow','perfectDash','hurt','blocked','dead','bossSignature','bossDefeated','bossImpact','warning','frenzyWave','slamLanded','rival']);
const throttle = {
  uiMove: .07, uiAccept: .065, uiBack: .08, uiForge: .12,
  explosion: .062, enemyExplosion: .09, enemyHit: .065, kill: .07, pickup: .06, crate: .12, fuse: .27,
  webBurst: .235,
  boss: .44, bossStep: .29, bossStagger: .2, enemyCast: .18, enemyWindup: .18, enemyCharge: .14,
  chainArc: .08, anchorBroken: .12, dashWindow: .15, hazardAviso: .35, hazardAcendeu: .32,
};

export class Effects {
  constructor(ctx, destination, duck) {
    this.ctx = ctx;
    this.voices = new Voices(ctx, destination, 40);
    this.duck = duck;
    this.last = new Map();
    this.cued = new WeakSet();
    this.world = 'ruins';
    this.take = 0; this.run = 0;
  }
  stop() {
    this.voices.stop();
    this.last.clear();
  }
  watch(game, world) {
    this.player = game.player;
    this.world = world;
    // Read the live marks, never queue a delayed alarm. A stagger, act break,
    // pause or perfect dodge can cancel a threat before its window opens.
    if (!game.active) return;
    const p = game.player;
    for (const bomb of game.bombs) {
      if (bomb.fuse > .64 || this.cued.has(bomb)) continue;
      this.cued.add(bomb);
      // Only hiss when this particular charge still threatens the player.
      if (game.blastCells(bomb).some(c => c.x === p.x && c.z === p.z)) this.play('fuse', bomb);
    }
    if (!game.warnings.length || p.dashCooldown > 0) return;
    for (const w of game.warnings) {
      if (this.cued.has(w) || !perfectNearby(w, p)) continue;
      this.cued.add(w);
      this.play('dashWindow');
    }
  }
  play(name, event = {}) {
    const at = this.ctx.currentTime;
    const delta = at - (this.last.get(name) ?? -Infinity);
    if (delta < (throttle[name] ?? .035)) return;
    // Several visual events can represent a single impact. Preserve headroom
    // for the player's cues and vary repeat sounds without consuming game RNG.
    if (name === 'enemyExplosion' && at - this.last.get('bossImpact') < .055) return;
    this.last.set(name, at);
    const v = this.voices;
    v.limit = critical.has(name) ? v.max : 26;
    const key = Object.hasOwn(guardians, event.world) ? event.world : this.world;
    const guardian = guardians[key] || guardians.ruins;
    const root = THEMES[key]?.tonic || 38;
    const p = this.player;
    const pan = p && Number.isFinite(event.x) && Number.isFinite(event.z)
      ? Math.max(-.62, Math.min(.62, ((event.x - p.x) * .83 - (event.z - p.z) * .55) / 8)) : 0;
    const variant = [1, .959, 1.043, .986, 1.021][this.take++ % 5];
    const sweep = (voice, from, to, duration, amount, wait = 0, attack = .004) =>
      v.play(voice, at + wait, from, duration, amount, { to, pan, attack });
    const noise = (from, to, duration, amount, wait, attack) => sweep('noise', from, to, duration, amount, wait, attack);
    const chord = (voice, midi, notes, gap, length, amount, delay = 0) => notes.forEach((n, i) =>
      v.play(voice, at + delay + i * gap, hz(midi + n), length, amount, { pan, space: true }));
    const call = (amount, gap, length, octave = 12, delay = 0) =>
      chord(guardian.voice, root + octave, guardian.notes, gap, length, amount, delay);
    const thump = (amount, length) => sweep('bass', 134 * variant, 36, length, amount);
    switch (name) {
      // Navigation and progression.
      case 'uiMove': sweep('wood', 670 * variant, 610, .065, .16); break;
      case 'pause': case 'uiBack': chord('wood', 65, [7,0], .047, .125, .27); break;
      case 'resume': case 'uiAccept': chord('wood', 65, [0,7], .044, .145, .28); break;
      case 'uiForge':
        thump(.34, .22); noise(4900, 1300, .115, .31);
        chord('bronze', 60, [0,7,12], .077, .4, .29); break;
      case 'start': case 'nextRound':
        noise(230, 3200, .48, .27, 0, .15);
        chord('glass', root + 12, [0,7,12,15], .078, .48, .38); break;
      case 'upgrade': {
        const rank = event.rank || 0, hit = .19 + (event.order || 0) * .085;
        chord('glass', root + 12, [0,7,12], .083, .38, .3);
        if (rank) {
          noise(900, 7500, hit, .16, 0, hit * .74);
          chord('glass', root + 24, [7,12,15,19].slice(0, rank + 1), .061, .44 + rank * .05, .29, hit);
        }
        if (rank >= 2) chord('bronze', root + 12, [0,12], .012, .55, .3, hit);
        if (rank === 3) chord('strings', root + 12, [0,7,15], .043, 1.12, .31, hit);
        break;
      }
      case 'skill': chord('wood', root + 24, [0,7,12], .058, .255, .35); break;
      case 'synergy': case 'oath':
        chord('glass', root + 24, [3,7,10,15], .079, .51, .34, .17); break;
      case 'mastery':
        this.duck(.42, .62);
        thump(.67, .62); noise(440, 3500, .82, .34, 0, .28);
        chord('glass', root + 12, [0,7,12,15,19,24], .084, .84, .44, .125);
        chord('strings', root + 12, [0,7,15], .015, 1.45, .32, .48); break;
      case 'dead':
        this.duck(.32, .87);
        chord('strings', root + 12, [12,7,3,0], .23, 1.31, .46); break;

      // The player. A planted charge sounds tactile, a detonation has a crack,
      // a low body and a granular tail, and successive pickups climb in pitch.
      case 'bomb':
        sweep('wood', 344 * variant, 147, .098, .48);
        noise(7400, 3100, .17, .16, .043); break;
      case 'fuse':
        v.play('noise', at, 3400, .35, .26, { to: 6700, attack: .11, pan, filter: 'bandpass' });
        sweep('wood', 870, 580, .079, .28); break;
      case 'explosion':
        noise(6100, 450, .127, .72);
        thump(.86, .36); noise(1660 * variant, 190, .65, .91, .015);
        v.play('sine', at + .057, 65, .46, .44, { to: 38, attack: .045, body: .106 });
        v.play('noise', at + .093, 3600, .33, .27, { to: 850, pan: -.31, space: true });
        v.play('noise', at + .158, 2200, .27, .19, { to: 317, pan: .42 });
        if (event.fire === 'azure') sweep('glass', 935, 278, .34, .23);
        break;
      case 'crate': noise(1850, 520, .145, .39, .048); break;
      case 'comet': case 'echo': sweep('triangle', 355, 78, .31, .32); noise(1600, 330, .24, .37); break;
      case 'dash': case 'bossDodge':
        noise(470, 3900, .19, .41, 0, .051); sweep('sine', 180 * variant, 810, .16, .25); break;
      case 'dashWindow':
        this.duck(.59, .095);
        chord('pulse', 79, [0,5], .061, .087, .3); break;
      case 'perfectDash':
        this.duck(.55, .23);
        chord('glass', 84, [0,4,7], .05, .32, .42);
        sweep('sine', 230, 1230, .27, .26); break;
      case 'hurt':
        this.duck(.36, .21); noise(3140, 240, .23, .47);
        sweep('sine',114,43,.26,.43,.028,.007);
        if (p && p.hp>0 && p.hp<=p.maxHp*.28) {
          sweep('sine',86,45,.29,.51,.31,.015);
          sweep('triangle',110,57,.18,.28,.46,.019);
        }
        sweep('pulse', 205, 61, .244, .42);
        sweep('brass', 161, 75, .31, .34, .033); break;
      case 'sigil':
        noise(620, 3100, .36, .33, 0, .098);
        chord('pulse', root + 12, [0,7,12], .055, .28, .29); break;
      case 'chainArc': sweep('pulse', 1230 * variant, 152, .14, .23); break;
      case 'blocked': chord('bronze', 74, [7,0], .044, .24, .42); break;
      case 'wardReady': chord('glass', 70, [0,5], .07, .245, .2); break;
      case 'pickup': {
        if (event.entityType === 'relic') break;
        this.run = delta < .53 ? (this.run + 1) % 6 : 0;
        const midi = root + 31 + [0,3,5,7,10,12][this.run];
        if (event.entityType === 'heart') chord('reed', 68, [0,7], .074, .32, .31);
        else if (event.entityType === 'cores' || event.entityType === 'scrap') chord('bronze', midi - 12, [0,7], .036, .18, .24);
        else chord('glass', midi, [0,7], .042, .165, .27);
        break;
      }
      case 'relicDrop': chord('glass', root + 24, [7,12,19], .094, .52, .27); break;

      // Horde and frenzy. Keep incidental movement below the player's own tells.
      case 'enemyHit':
        if (event.entityType === 'boss' || event.champion) {
          sweep(guardian.voice, 342, 159, .265, .5, .045); noise(5300, 240, .108, .47, .042);
        } else sweep('wood', 272 * variant, 88, .124, .35, .038);
        break;
      case 'kill': if (!event.champion) sweep('glass', 420 * variant, 825, .13, .255, .078); break;
      case 'enemyCast': case 'enemyWindup':
        if (event.champion) { call(.28,.074,.2,12); sweep('reed',88,184,.52,.32,0,.17); }
        else if (event.entityType === 'weaver') chord('glass',root+26,[7,15,12,19],.072,.16,.2);
        else if (event.entityType === 'spore') {
          for (let i=0;i<3;i++) sweep('wood', 220+i*55, 627+i*98, .125, .32, .083*i);
        }
        else if (event.entityType === 'wisp') sweep('glass', 604, 302, .8, .25,0,.15);
        else if (event.entityType === 'ember') { noise(240,2700,.55,.28,0,.15); sweep('triangle',128,490,.52,.17,0,.21); }
        else sweep('reed', 230 * variant, 530, .45, .26, 0, .078);
        break;
      case 'enemyCharge': noise(3600, 640, .23, .33); break;
      case 'enemyMend': chord('glass', root + 24, [7,3,7], .12, .29, .21); break;
      case 'webBurst': noise(2130, 640, .137, .28); sweep('wood', 326 * variant, 117, .11, .19); break;
      case 'mimicAwake': sweep('pulse', 170, 481, .25, .28); break;
      case 'enemyExplosion':
        noise(2100 * variant, 190, .25, .52); sweep('triangle', 198, 60, .22, .44); break;
      case 'hazardAviso': noise(490, 2210, .33, .18, 0, .1); break;
      case 'hazardAcendeu': noise(guardian.cutoff, 340, .46, .28); break;
      case 'arenaCleared': case 'frenzyStart':
        this.duck(.5, .4); thump(.7, .4);
        call(.38, .105, .42); sweep('pulse', 92, 374, .72, .29, 0, .25); break;
      case 'frenzyWave': chord(guardian.voice, root + 24, event.wave % 2 ? [0,7] : [7,0], .089, .25, .34); break;
      case 'frenzyEnd': chord('glass', root + 24, [12,7,10,12], .091, .37, .27); break;

      // Guardian entrance, tells and recovery.
      case 'rival':
        this.duck(.31,.47);
        noise(230,4900,.218,.37,0,.09);
        chord('brass',root+12,[0,7,12],.055,.26,.28);
        call(.27,.076,.45,24,.065);
        sweep('sine',124,45,.26,.53,.12); break;
      case 'rimCrack':
        for (let i=0;i<5;i++) {
          const delay=.008+i*i*.048;
          sweep('wood',390-33*i,82,.17,.38,delay);
          noise(3700,259,.14,.23,delay);
        }
        sweep('triangle',48,92,event.duration || 1.35,.24,0,.37); break;
      case 'rimFall':
        this.duck(.53,.26); noise(870,82,1.03,.44); sweep('bass',78,29,1.2,.39);
        chord('bronze',root+12,[12,7,3,0],.134,.45,.17); break;
      case 'barriersBroken':
        noise(1750,211,.29,.4);
        for (let i=0;i<Math.min(4,event.cells?.length || 1);i++)
          sweep('wood',338*variant-33*i,64,.19,.29,.05*i);
        break;
      case 'slamLanded':
        if (event.response) {
          const note=root+battleShift(key,event.musicTime || 0);
          this.duck(.43,.22);
          thump(.59,.29); noise(guardian.cutoff,173,.18,.29);
          chord(guardian.voice,note+12,[12,0,7],.014,.47,.34);
        } else if (event.parry) {
          this.duck(.26,.41);
          chord('bronze',root+19,[0,12,7,16],.056,.51,.36);
          chord('glass',root+31,[0,7,12],.074,.28,.42,.076);
        } else {
          this.duck(.46,.23);
          sweep('sine',149,38,.45,.66); call(.21,.047,.41,12,.023);
          if (event.kind==='bolt') noise(6800,770,.56,.5);
          if (event.kind==='glacier') chord('glass',root+26,[12,0,3,12,19],.039,.37,.21);
          if (event.kind==='tide') sweep('reed',290,62,.72,.3);
        }
        break;
      case 'arenaReshape': case 'bossEntrance':
        noise(250, 910, 1.25, .54, 0, .29); sweep('bass', 46, 89, 1.62, .55, 0, .5); break;
      case 'entranceRumble': sweep('triangle', 98, 34, .84, .44); break;
      case 'entranceFissure': noise(guardian.cutoff, 174, .67, .55); thump(.47, .35); break;
      case 'entranceSummon': call(.36, .085, .43, 24); break;
      case 'entranceSlam': thump(.92, .78); noise(guardian.cutoff * 2, 170, .51, .89); break;
      case 'champion': case 'miniboss': case 'boss':
        this.duck(.42, .51);
        call(.5, .139, .87); sweep('bass', hz(root + 7), hz(root), .89, .67, 0, .073); break;
      case 'bossEnraged': case 'bossDesperation':
        this.duck(.4, .49); call(.42, .085, .66);
        sweep('pulse', name === 'bossDesperation' ? 280 : 143, 53, .8, .47, 0, .065); break;
      case 'arenaRite': call(.31, .135, .48, 24); break;
      case 'soloStart':
        sweep('sine',87,356,.19,.24);
        noise(470,4900,.29,.23,0,.045);
        break;
      case 'soloImpact': {
        const note=(SOLOS[key]?.key || root)+(CHANGES[key]?.[event.bar+1] || 0);
        if (event.reflected) {
          chord('glass',note+24,[0,7,12,19],.056,.47,.42);
          sweep('pulse',337,84,.31,.36);
        } else {
          sweep('sine',155,45,.32,.46);
          noise(guardian.cutoff,240,.21,.22);
          chord(guardian.voice,note+12,event.bar<2?[0,7]:[12,7,0],.042,.2,.21);
          if (event.perfect) chord('glass',note+31,[0,5],.061,.27,.36);
        }
        break;
      }
      case 'warning':
        if (event.response) {
          // The initial hit already sounds on beat one. Answer it on
          // beats two and three, resolving to the local root on impact.
          const beat=60/SOLOS[key].bpm;
          chord(guardian.voice,root+12+battleShift(key,event.musicTime || 0),[7,12],beat,.25,.32,beat);
          break;
        }
        if (!event.move || event.signature || event.solo || event.move === 'throw') break;
        if (event.strike) {
          const eighth=30/SOLOS[key].bpm;
          chord(guardian.voice,root+12,[0,7,12],eighth,.27,.32);
          noise(185,guardian.cutoff*.82,.42,.13,0,.28);
          break;
        }
        if (charges.has(event.move)) sweep(guardian.voice, 650, 146, .42, .43);
        else chord(guardian.voice, root + 24, event.combo ? [7,7,12] : rings.has(event.move) ? [7,0] : [0,7], .09, .29, .42);
        break;
      case 'bossSignature':
        this.duck(.4, .46);
        call(.43, .09, .47, 24);
        sweep('bass', 78, 298, .67, .54, 0, .19); break;
      case 'bossThrow': sweep('reed', 240, 692, .51, .36, 0, .046); break;
      case 'instrumentHit': call(.54,.043,.56); break;
      case 'bossImpact':
        if (event.recorded) {
          thump(.51,.23);
          noise(3100,265,.19,.22);
          break;
        }
        if (event.strike) {
          this.duck(.62,.142);
          thump(.48,.25); noise(guardian.cutoff,168,.14,.31);
          break;
        }
        if (at - this.last.get('slamLanded') < .055) break;
        thump(.79, .36); noise(guardian.cutoff * variant, 140, .45, .8);
        sweep(guardian.voice, hz(root + 19), hz(root), .39, .49); break;
      case 'bossStep': sweep('bass', 108 * variant, 49, .15, .23); break;
      case 'bossDash': case 'bossTeleport': noise(570, 5170, .31, .42, 0, .12); break;
      case 'arenaShift': noise(2200, 218, .62, .34); break;
      case 'bossStagger': sweep(guardian.voice, 319, 63, .64, .55); break;
      case 'anchorBroken':
        this.duck(.47, .33); noise(7200, 1550, .4, .46);
        chord('glass', root + 24, [0,7,12,19], .052, .54, .44); break;
      case 'bossFlee':
        call(.18,.117,.51); sweep('reed',395,66,1.03,.19);
        sweep('sine',hz(root+7),hz(root+19),.56,.17,2.34,.27);
        chord(guardian.voice,root+24,[7,0],.095,.25,.22,2.61); break;
      case 'miniDefeated': if (!event.champion) chord('glass', root + 12, [7,12,19], .085, .54, .38); break;
      case 'bossDefeated': case 'bossRouted': case 'championDefeated': {
        const slain = name === 'bossDefeated';
        this.duck(.29, slain ? 1.7 : .69);
        if (slain) {
          thump(.89, .76); sweep(guardian.voice, 262, 38, 1.24, .54);
          noise(guardian.cutoff, 97, 1.02, .55);
        }
        // The second phrase meets the delayed guardian epitaph in the HUD.
        chord('glass', root + 12, [0,7,12,16,19,24], .102, .79, .42, slain ? .91 : .06);
        chord('strings', root + 12, [0,7,16], .042, 1.38, .32, slain ? 1.3 : .38);
        break;
      }
    }
  }
}
