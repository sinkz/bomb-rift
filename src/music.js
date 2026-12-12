import { Voices, hz } from './sound-kit.js';
import { SOLOS, CHANGES, barTime } from './solo-score.js';

const minor = [0, 2, 3, 5, 7, 8, 10];
const dorian = [0, 2, 3, 5, 7, 9, 10];
const phrygian = [0, 1, 3, 5, 7, 8, 10];

// Original scores. Each phrase is [chord roots, four bars of eighth notes].
// 0 is the tonic, 7 the octave, "." a rest, "-" sustain. The guardians answer
// the stage hook in a lower register, with their own rhythm and harmony.
export const THEMES = {
  refuge: {
    name: 'O pavio pode esperar', bpm: 76, roots: [48,43,45,41,48,40,41,43],
    melody: [76,null,79,null,84,79,76,null,74,null,71,74,79,null,null,null,76,null,81,84,88,null,84,81,77,null,81,84,81,77,null,null,
      79,null,84,null,88,84,79,null,76,79,83,null,79,null,76,null,77,null,81,null,84,81,77,null,74,null,71,74,79,null,null,null],
  },
  menu: {
    name: 'Uma faísca no escuro', bpm: 84, tonic: 38, scale: minor, lead: 'glass',
    verse: [[0,5,2,6], ['0.2.4-2.', '5-4.2-..', '2.4.7.6.', '3---....']],
    answer: [[3,5,0,4], ['3.5.7-..', '9-7.5.4.', '2--.0.2.', '1---....']],
  },
  ruins: {
    name: 'Ecos sob a pedra', guardian: 'O sino sem alma', bpm: 114,
    tonic: 38, scale: minor, lead: 'wood', call: 'bronze', kicks: [0,3,4], swing: .055,
    verse: [[0,5,2,6], ['0.243.2.', '5-4.2.0.', '2.4.7-64', '3-1.0-..']],
    answer: [[3,5,0,4], ['3-57.5.4', '57.9-87.', '4-2.0.24', '1--..4.6']],
    fight: [[0,0,5,4], ['7--.4.7.', '0--.2.4.', '5.5.79.7', '4--.1.4.']],
  },
  forge: {
    name: 'Coração de brasa', guardian: 'A fornalha respira', bpm: 122,
    tonic: 40, scale: phrygian, lead: 'bronze', call: 'pulse', kicks: [0,3,5,6], swing: 0,
    verse: [[0,1,5,3], ['00.4.32.', '1-13.5.3', '5.7-.5.2', '3.1.3-1.']],
    answer: [[5,3,1,0], ['7-.9.765', '3-5.753.', '11.3.541', '0----.10']],
    fight: [[0,1,0,3], ['00.4..0.', '1..13.5.', '7-74.32.', '3.3.1-10']],
  },
  abyss: {
    name: 'Maré das estrelas mortas', guardian: 'O chamado de Nyxara', bpm: 112,
    tonic: 42, scale: minor, lead: 'glass', call: 'reed', kicks: [0,4,7], swing: .075,
    verse: [[0,6,3,5], ['7--.6.4.', '3-1..3.6', '5-3.1-..', '2---.4.5']],
    answer: [[2,6,5,4], ['9--7.6.4', '6-3.1.3.', '5-.7-5.2', '4---.124']],
    fight: [[0,3,6,4], ['9-7.6.4.', '5.3--..5', '6-8.6.3.', '4---.1.4']],
  },
  garden: {
    name: 'Raízes que sussurram', guardian: 'Seiva voraz', bpm: 118,
    tonic: 36, scale: dorian, lead: 'reed', call: 'wood', kicks: [0,3,4,7], swing: .095,
    verse: [[0,3,6,0], ['4.27-.4.', '537.5-3.', '6.31.3.6', '7--.4.20']],
    answer: [[5,3,0,6], ['5.79.7.5', '3..57.5.', '4.207.4.', '3--..136']],
    fight: [[0,5,3,6], ['0.72.4.7', '5.2..5.7', '3.75.3.1', '6.6.3-..']],
  },
  storm: {
    name: 'O relógio do trovão', guardian: 'Engrenagem celeste', bpm: 128,
    tonic: 42, scale: minor, lead: 'pulse', call: 'bronze', kicks: [0,2,4,6], swing: 0,
    verse: [[0,5,3,6], ['0.247.42', '5.57.542', '3.357.53', '6.31..13']],
    answer: [[2,5,0,4], ['9.74.679', '7.52..25', '4.247.42', '1--.4.64']],
    fight: [[0,6,3,4], ['0.07.074', '6.63.631', '3.353.57', '4.41.414']],
  },
  frost: {
    name: 'A memória da aurora', guardian: 'A última coroa', bpm: 108,
    tonic: 35, scale: minor, lead: 'glass', call: 'strings', kicks: [0,4,5], swing: 0,
    verse: [[0,5,2,6], ['4--.2.47', '5---.7.9', '6-4.2.4.', '3---1-..']],
    answer: [[3,0,5,4], ['3.5-7-53', '4-2.0-..', '5-7-9-75', '4--.6.8.']],
    fight: [[0,3,5,4], ['0-4-7--6', '5---.3.1', '2-5-7-9-', '8--.4.1.']],
  },
};

export function pitch(theme, degree) {
  return theme.tonic + theme.scale[degree % 7] + 12 * Math.floor(degree / 7);
}

export function battleShift(key,time) {
  const bar=Math.max(0,Math.floor((time+.001)/barTime(key)));
  const theme=THEMES[key];
  const line=(bar>>2)%4===2 ? theme.answer : theme.fight;
  const delta=pitch(theme,line[0][bar%4])-theme.tonic;
  return delta>6?delta-12:delta;
}

export class Music {
  constructor(ctx, destination) {
    this.ctx = ctx; this.key = ''; this.step = 0; this.next = 0;
    this.enabled = true; this.volume = .42;
    this.bus = ctx.createGain(); this.bus.gain.value = 0; this.bus.connect(destination);
    this.voices = new Voices(ctx, this.bus, 40, true);
  }
  setScene(key = 'menu', boss = false, enraged = false, quiet = false, stage = 1, energy = 0) {
    if (!Object.hasOwn(THEMES, key)) key = 'menu';
    if (this.key !== key) {
      this.voices.stop();
      this.lock=null;
      this.key = key; this.step = 0; this.next = this.ctx.currentTime + .045;
      this.battle = false;
    }
    this.boss = boss && !!THEMES[key].fight;
    this.enraged = enraged;
    this.stage = stage;
    this.energy = Math.max(energy, enraged ? 2 : this.boss ? 1 : 0);
    this.quiet = quiet || !this.enabled || this.volume <= 0;
    const target = this.quiet ? 0 : this.volume * (key === 'menu' || key === 'refuge' ? 1.15 : .45);
    if (this.target !== target) {
      this.target = target;
      this.bus.gain.setTargetAtTime(target, this.ctx.currentTime, this.quiet ? .012 : .12);
      if (this.quiet) this.voices.stop();
    }
  }
  // Lock only the battle passage. A stereo performance replaces the drums
  // and lead. The stage keeps its own motif in a quieter, compatible voice.
  syncBattle(boss,solo) {
    if (!boss || !(boss.musicTime>=0) || !this.boss || this.quiet) {
      this.lock=null;
      this.accompany=false;
      return;
    }
    const time=solo?.time ?? boss.musicTime;
    const start=this.ctx.currentTime-time;
    const passage=boss.passage ?? 0;
    const changed=!this.lock || this.lock.boss!==boss || this.lock.passage!==passage;
    const interrupt=this.accompany && !solo && time<barTime(this.key)*4-.055;
    const lateJoin=!this.accompany && !!solo;
    this.accompany=!!solo;
    if (!changed && !interrupt && !lateJoin && Math.abs(start-this.lock.start)<.083) return;
    this.voices.stop();
    this.lock={boss,passage,start};
    this.battle=true;
    this.bpm=SOLOS[this.key].bpm;
    this.intensity=this.energy;
    const beat=30/this.bpm;
    this.step=Math.max(0,Math.ceil((time-.035)/beat));
    this.next=Math.max(this.ctx.currentTime+.002,start+this.step*beat);
  }
  answerSolo(bar,slot,at,beat) {
    const theme=THEMES[this.key];
    const root=theme.tonic+CHANGES[this.key][bar];
    if (slot===0) {
      this.note(root+12,at,beat*7.92,.162,'strings',-.44);
      this.note(root+19,at,beat*7.67,.126,'strings',.48);
    }
    // Answer the soloist in holes left in the strumming pattern, using
    // the first four bars of the island theme on the current chord.
    const degree=Number(theme.verse[1][bar][slot]);
    if (!Number.isInteger(degree)) return;
    const gaps=SOLOS[this.key].hits[bar%2];
    const eighth=slot*2;
    if (gaps[eighth]==='x' && gaps[eighth+1]==='x') return;
    const interval=[0,7,3,12,7,15,10][degree%7];
    this.note(root+24+interval,at+(gaps[eighth]==='x'?beat*.5:0),
      beat*.94,.157,theme.lead,(slot%4<2?1:-1)*.39);
  }
  note(midi, at, duration, volume, wave, pan = 0) {
    const pad = wave === 'strings', bass = wave === 'bass', horn = wave === 'brass';
    const held = horn || wave === 'reed' || wave === 'pulse';
    this.voices.play(wave, at, hz(midi), duration, volume, {
      attack: pad ? .094 : horn ? .027 : .005, body: pad ? .68 : held ? .34 : bass ? .21 : .105,
      pan, space: !bass,
    });
  }
  drums(theme, bar, slot, at, beat) {
    const voices = this.voices;
    const drive = this.intensity >= 2, hot = this.intensity === 3;
    if (theme.kicks.includes(slot) || (this.battle && slot === 3) || (hot && slot === 7)) {
      voices.play('sine', at, 162, .075, .62, { to: 64, body: .25 });
      voices.play('sine', at + .021, 62, .234, .46, { to: 43, body: .15, attack: .026 });
      voices.play('noise', at, 4100, .042, .18, { to: 370 });
    }
    if (slot === 2 || slot === 6) {
      voices.play('triangle', at, 212, .14, .25, { to: 148 });
      voices.play('noise', at + .003, 3250, .175, .37, { to: 1460, filter: 'bandpass', pan: -.09, body: .08 });
      if (drive || this.battle) voices.play('noise', at + .019, 6270, .12, .16, { to: 1000, pan: .18, space: true });
    }
    if (slot % 2 || drive) {
      voices.play('noise', at, 7500, slot === 7 ? .16 : .071, slot % 2 ? .135 : .07, { filter: 'highpass', pan: .32 });
    }
    if ((hot || this.battle) && slot % 2) voices.play('noise', at + beat / 2, 6200, .048, .098, { filter: 'highpass', pan: -.4 });
    if (!slot && bar % 4 === 0 && (drive || this.battle)) {
      voices.play('noise', at, 5800, .79, .17, { filter: 'highpass', pan: .42, space: true });
    }
    if (drive && bar % 4 === 3 && slot >= 6) {
      for (let i = 0; i < 2; i++) voices.play('bass', at + beat * .5 * i, slot === 6 ? 165 : 123, .16, .29, { to: 83, pan: i ? .38 : -.38 });
    }
  }
  schedule(step, at, beat) {
    const theme = THEMES[this.key], bar = Math.floor(step / 8), slot = step % 8;
    if (this.accompany && step<32) return this.answerSolo(bar,slot,at,beat);
    if (this.key === 'refuge') {
      const root = theme.roots[bar % 8], third = [2,5].includes(bar % 8) ? 3 : 4;
      const answer = Math.floor(step / 64) % 2;
      if (!slot) {
        this.note(root, at, beat * 7.5, .2, 'triangle');
        for (const n of [12,12 + third,19]) this.note(root + n, at, beat * 7.6, .064, 'strings');
      }
      if (slot % 2 === 0) this.note(root + [12,19,24,12 + third][slot / 2], at, beat * 1.5, .09, 'wood');
      const midi = theme.melody[step % 64];
      if (midi !== null) this.note(midi, at, beat * Math.min(1.7, 7.9 - slot), answer ? .14 : .18, 'glass');
      if (answer && slot === 7 && bar % 2 === 1) this.note(root + 19, at, beat * .8, .07, 'sine');
      return;
    }
    // Four phrases: hook, reply, a sparse interlude and the full reprise.
    // Interweave the hero's reply with the guardian's motif in long fights.
    const phrase = Math.floor(bar / 4) % 4;
    const duel = this.battle && phrase !== 2;
    const [roots, melody] = duel ? theme.fight : (phrase === 1 || this.battle ? theme.answer : theme.verse);
    const degree = roots[bar % 4], line = melody[bar % 4];
    const root = pitch(theme, degree), menu = this.key === 'menu';
    const sparse = !this.battle && phrase === 2 && this.intensity < 3;
    const drive = this.intensity >= 2 || this.battle;
    if (slot % 2) at += beat * (theme.swing || 0);
    if (!slot) {
      for (const i of [0,2,4]) {
        let chord = pitch(theme, degree + i) + 12;
        if (chord > theme.tonic + 24) chord -= 12;
        this.note(chord, at, beat * 8.1, menu ? .098 : .14, 'strings', (i - 2) * .27);
      }
    }
    if (!menu && (!sparse || bar % 4 >= 2)) this.drums(theme, bar, slot, at, beat);
    if (!slot || slot === 4 || !menu && !sparse && (slot === 3 || drive && slot === 7)) {
      const bass = root > 47 ? root - 12 : root;
      const note = slot === 3 ? bass + 7 : slot === 7 ? bass + 12 : bass;
      this.note(note, at + .018, beat * (slot % 2 ? .86 : 1.77), menu ? .21 : .47, 'bass');
    }
    if (this.battle) {
      // The guardian enters with low horns, then the two acts add offbeat
      // string strokes and a faster answer. Keep the drum grid running.
      if (slot === 0 || slot === 4) {
        this.note(root, at, beat * (slot === 0 ? 2.75 : 1.35), .32, 'brass', -.28);
        this.note(pitch(theme, degree + 4), at + .022, beat * 1.76, .22, 'brass', .31);
      } else {
        const strike = pitch(theme, degree + (slot === 6 ? 4 : 0)) + 12;
        this.note(strike, at, beat * .77, .185, 'strings', -.31);
        if (this.intensity >= 2 && (slot === 3 || slot === 7 || this.intensity === 3)) {
          this.note(strike, at + beat * .5, beat * .45, .125, 'brass', .31);
        }
      }
    }
    if (slot % 2 && (sparse || this.intensity > 0 || phrase === 3)) {
      const arp = degree + [0,4,2,4][(slot - 1) / 2];
      const midi = pitch(theme, arp) + 12;
      this.note(midi, at, beat * 1.1, sparse ? .205 : .135, 'wood', slot < 4 ? -.45 : .45);
      if (this.intensity === 3 && slot > 3) this.note(midi + 12, at + beat / 2, beat * .52, .076, 'glass', -.32);
    }
    const n = Number(line[slot]);
    if (!Number.isInteger(n) || sparse && bar % 2 === 0) return;
    let length = 1;
    while (line[slot + length] === '-') length++;
    const midi = pitch(theme, n) + (duel ? 12 : 24);
    const voice = duel ? theme.call : theme.lead;
    this.note(midi, at, beat * (length + .26), menu ? .19 : duel ? .38 : .35, voice, -.11);
    if (!menu && (phrase === 3 || duel && drive) && slot % 2 === 0) {
      this.note(midi + (duel ? 12 : -12), at + .021, beat * length, .18, duel ? theme.lead : 'reed', .35);
    }
  }
  update() {
    if (this.ctx.state !== 'running' || !this.key) return;
    const now = this.ctx.currentTime;
    if (this.quiet) { this.next = now + .045; return; }
    // Look ahead on the audio clock. A delayed frame must not emit the entire
    // backlog as one chord, or a health threshold restart an unfinished phrase.
    if (this.next < now) this.next = now + .01;
    while (this.next < now + .18) {
      if (this.step % 8 === 0) {
        if (this.battle !== this.boss) { this.battle = this.boss; this.step = 0; }
        this.intensity = this.energy;
        const stageTempo=THEMES[this.key].bpm+(this.stage-1)*5;
        const fightTempo=SOLOS[this.key]?.bpm;
        this.bpm=fightTempo ? (this.battle ? fightTempo : Math.min(stageTempo,fightTempo-2)) : stageTempo;
      }
      const beat = 30 / this.bpm;
      this.schedule(this.step++, this.next, beat);
      this.next += beat;
    }
  }
}
