import { Voices, hz } from '../sound-kit.js';
import { WORLDS } from './script.js';
import { SOLOS } from '../solo-score.js';

// Two short notes leave an empty beat for a sustained reply. The same phrase
// works at half time by the fire and in double time in the inverted arena.
export const ZERO_BPM = 124;
export const BEAT = 60 / ZERO_BPM;
export const FILM_BEAT = 60 / 72;
const harmony = [
  [50,53,57,62,64], [46,50,53,57,60], [41,48,53,57,60], [48,52,55,60,62],
  [50,53,57,62,65], [46,50,53,57,62], [43,50,53,58,62], [45,52,55,61,64],
];
// Match the recorded strike to the closest octave of this bar's root.
// This keeps the instrumental attacks recognizable even with music muted.
export function mirrorStrike(motif,time) {
  const world=WORLDS[motif];
  const root=harmony[Math.floor(time/(4*BEAT))%harmony.length][0];
  const semitones=(root-SOLOS[world].key+18)%12-6;
  return {world,semitones,gain:1.23};
}
const answer = [77,74,76,72,81,79,74,73];
const guitars = [0,2,1,3,2,3,1,2];
const attack = { body:.08,space:true };
const echo = { attack:.11,body:.62,space:true };
const dry = { body:.3 };

// Driven by a look-ahead on the audio clock. In combat, re-lock to the game
// clock after a stall or a pause. Never replay a queue of missed downbeats.
export class SongScore {
  constructor(ctx,music,fx) {
    this.ctx=ctx;
    this.out=ctx.createGain();
    this.out.gain.value=0;
    this.out.connect(music);
    this.notes=new Voices(ctx,this.out,54,true);
    this.foley=new Voices(ctx,fx,20);
    this.mode=null;
    this.clock=0;
    this.current=null;
  }
  update(spec,volume) {
    const mode=spec && spec.mode!=='hold' && volume>0 ? spec.mode : null;
    const combat=mode==='zero';
    const now=this.ctx.currentTime;
    const step=(combat ? BEAT : mode==='film' ? FILM_BEAT : 60/68)/4;
    const drift=combat && Math.abs(this.epoch+spec.time-now)>.12;
    if (this.mode!==mode || drift) {
      this.notes.stop();
      this.mode=mode;
      this.epoch=now-(combat ? spec.time : 0)+.028;
      this.clock=combat ? Math.ceil(spec.time/step) : 0;
      this.next=this.epoch+this.clock*step;
    }
    this.current=mode?spec:null;
    const target=!mode ? 0 : volume*(combat ? .92 : mode==='film' ? .82 : 1.06);
    if (this.target!==target) {
      this.target=target;
      this.out.gain.setTargetAtTime(target,now,mode ? .1 : .015);
    }
    if (!mode) return;
    if (this.next < now-.025) this.clock=Math.ceil((now-this.epoch)/step);
    this.next=this.epoch+this.clock*step;
    while (this.next<now+.145) {
      this.bar(spec,this.clock,Math.max(this.next,now+.003),step);
      this.next=this.epoch+(++this.clock)*step;
    }
  }
  bar(spec,tick,at,step) {
    const b=(tick>>4)%8, s=tick%16, chord=harmony[b], root=chord[0];
    const fight=spec.mode==='zero', film=spec.mode==='film';
    const unlocked=i => fight || spec.seals.includes(WORLDS[i]);
    const play=(name,midi,beats,gain,pan=0,opts=attack,delay=0) =>
      this.notes.play(name,at+delay,hz(midi),beats*step*4,gain,{...opts,pan});
    const noise=(freq,length,gain,pan=0,filter='lowpass') =>
      this.notes.play('noise',at,freq,length,gain,{pan,filter,space:false});
    if (!s) {
      play('piano',root-12,3.6,.195,-.08);
      if (unlocked(5)) {
        play('pipe',chord[1],3.85,.074,-.45,echo);
        play('pipe',chord[3],3.75,.056,.53,echo,.02);
      }
      if (!fight) {
        this.notes.play('noise',at,310,4.1,.042,{to:540,attack:1.2,body:.26,pan:b%2?.28:-.3});
      }
    }
    if (s===4 || s===12) play('piano',chord[s===4?2:1],1.55,s===4?.115:.083,.16);
    if (s===0 || s===2) play('piano',s===0?chord[2]+12:chord[3]+12,.62,s===0?.17:.135,s===0?-.17:.17);
    if (s===6 && (b%2===0 || unlocked(5))) play('glass',answer[b],1.95,.106,.24,echo);
    if (s===14 && b===7) play('piano',76,.78,.083,-.21);
    if (unlocked(0) && !(b%2) && s===8) play('bronze',chord[3]+12,1.85,.067,-.48);
    if (fight) {
      const chug=s===2 || s===3 || s===10 || s===11;
      if (s===0 || s===6 || s===8 || s===14 || chug && (spec.act>=2 || s<8)) {
        const pitch=root-12+(s===14 && b%2===1?7:s===6 && b%2===0?12:0);
        const sustain=chug?.21:s===8?.69:.51, amp=chug?.128:.17;
        play('drive',pitch,sustain,amp,-.57,dry);
        play('drive',pitch+7,sustain*.94,amp*.79,.62,dry,.009);
        if(!chug) play('drive',pitch+12,sustain*.93,amp*.51,.22,dry,.017);
        noise(1750,.034,chug?.054:.09,-.33,'bandpass');
      }
    } else if (unlocked(1) && !(s%2)) {
      play('pluck',chord[guitars[s/2]],.95,s%4?.076:.11,-.37,attack,.017);
    }
    if (unlocked(2) && [3,5,7,10,13].includes(s)) {
      const index=({3:1,5:2,7:3,10:4,13:2})[s];
      play('glass',chord[index]+12,.94,.063,.5,attack,.008);
    }
    if (unlocked(3) && !film) {
      if (!s || s===10 || (fight && (s===6 || (spec.act>=3 && s===14)))) {
        this.notes.play('sine',at,134,.32,fight?.41:.149,{to:43,body:.065});
        noise(660,.05,.12);
      }
      if (s===4 || s===12) {
        noise(fight?3600:1400,.21,fight?.175:.068,-.12);
        play('wood',47,.29,fight?.16:.08,.14);
      }
      if (s%4===2 || (fight && s%2===0)) noise(6700,s===14?.16:.075,fight?.065:.026,.33,'highpass');
    }
    if (unlocked(4)) {
      if (s%4===2) play('bass',root-12,.52,fight?.205:.072,0,dry);
      if (s===15 || s===11) play('pulse',chord[s===15?2:1]+12,.46,.051,.34,attack);
    }
    if (fight && spec.act>=2 && [0,3,6,8,10,14].includes(s)) {
      const pitch=chord[({0:2,3:2,6:3,8:4,10:3,14:1})[s]];
      play('drive',pitch+12,.55,.093,.06,attack);
      if (spec.act===3) play('pulse',pitch+24,.53,.046,.37);
    }
    // Keep each stolen instrument in the current chord. The first eighth
    // note leaves room for the danger cue even at a low rendering rate.
    if (fight && spec.solo) {
      const n=tick-Math.round(spec.solo.start/step);
      if (n<2 || n>8) return;
      switch (spec.solo.motif) {
        case 0:
          if (n===2 || n===6) play('bronze',chord[n===2?3:2],1.68,.19,n===2?-.42:.42);
          break;
        case 1:
          if (!(n%2)) {
            const pitch=chord[[1,3,4,2][n/2-1]];
            play('drive',pitch+12,.68,.197,-.14,{...dry,to:hz(pitch+12.16)});
            play('drive',pitch,.5,.123,.3,dry,.009);
          }
          break;
        case 2:
          play('glass',chord[[0,1,2,3,4,3,2][n-2]]+12,1.05,.153,-.45+.15*(n-2));
          break;
        case 3:
          if ([2,5,7,8].includes(n)) {
            this.notes.play('sine',at,196,.24,.27,{to:62,body:.18});
            play('wood',chord[1],.34,.182,n===5?.3:-.3);
          }
          break;
        case 4:
          if (n===2 || n===6) {
            const oct=n===2?12:0;
            play('pulse',chord[2]+oct,.79,.129,n===2?.41:-.41,{to:hz(chord[2]+12-oct),space:true,body:.25});
            noise(3800,.125,.08,.28,'highpass');
          }
          break;
        case 5:
          if (n===2 || n===6) for(const k of [0,2,3])
            play('pipe',chord[k]+(n===2?0:12),1.08,.108,(k-1)*.22,echo);
          break;
      }
    }
  }
  echo(lane) {
    const now=this.ctx.currentTime+.024;
    const pan=[-.28,.2,.42,-.5][lane];
    const key=[74,77,81,69][lane];
    this.foley.play('glass',now,hz(key),.63,.135,{pan,space:true});
    this.foley.play('pluck',now+.14,hz(key+12),.38,.07,{pan,space:true});
  }
  cue(fx) {
    const now=this.ctx.currentTime+.035;
    this.foley.stop();
    const sound=(name,freq,t,duration,amp,options=attack) => this.foley.play(name,now+t,freq,duration,amp,options);
    if (fx==='reply') {
      sound('glass',hz(77),0,2.02,.28,echo);
      sound('pipe',hz(65),.08,1.86,.135,echo);
    } else if (fx==='knock' || fx==='answer') {
      for (const t of [.08,.37]) {
        sound('wood',t<.3?320:395,t,.24,.28);
        sound('glass',hz(t<.3?69:74),t,.52,.16);
      }
      if (fx==='answer') {
        sound('glass',hz(77),1.08,2.24,.24,echo);
        sound('pipe',hz(65),1.16,1.9,.125,echo);
      }
    } else if (fx==='rift' || fx==='break' || fx==='crack' || fx==='eclipse') {
      sound('sine',128,0,1.35,.41,{to:27,body:.07});
      sound('noise',6400,0,1.48,.24,{to:153,space:true,body:.027});
      for (let i=0;i<7;i++) sound('glass',hz(77+(i*7)%15),i*.065,.6,.066,{pan:(i%3-1)*.5,space:true});
    } else if (fx==='rewind') {
      sound('pulse',164,.02,1.11,.16,{to:946,attack:.84,body:.65,space:true});
      sound('noise',380,.18,1.1,.09,{to:2300,attack:.38});
    } else if (fx==='bell') sound('bronze',hz(57),.04,3.9,.44);
    else if (fx==='fire') {
      sound('noise',550,0,3.5,.096,{attack:.19,body:.45});
      for (const t of [.13,.57,1.3,1.49,2.1,2.57]) sound('noise',2400,t,.07,.07);
    } else if (fx==='rain' || fx==='snow') {
      sound('noise',fx==='rain'?2800:550,0,3.4,.081,{attack:.42,body:.51});
      sound('glass',hz(86),.13,2.19,.119);
    } else if (fx==='bloom' || fx==='seal') {
      [62,69,74,77,81].forEach((n,i)=>sound('glass',hz(n),i*.115,.93,.12));
    }
  }
}
