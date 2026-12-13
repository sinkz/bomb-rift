// A small, original Web Audio instrument bank. Make each sample once per context
// so a busy room can never spend a frame generating noise for every explosion.
const banks = new WeakMap();
const RATE = 24000;
const sineTable = Float32Array.from({ length: RATE }, (_, i) => Math.sin(i * Math.PI * 2 / RATE));
export const hz = midi => 440 * 2 ** ((midi - 69) / 12);

// Integer partials in Hz make one-second loops seamless. Slightly detuned pairs
// give the sustained voices movement, while the mallets lose their overtones first.
const instruments = {
  piano: [220, (s,t) => .47*s(220)+.11*s(221)+.18*s(441)+.085*s(662)
    + (.16*s(884)+.11*s(1110)+.06*s(1557))*Math.exp(-9*t)],
  pluck: [220, (s,t) => .5*s(220)+.19*s(440)+.04*s(659)
    + (.24*s(660)+.11*s(1099)+.21*s(1760))*Math.exp(-14*t)],
  drive: [110, (s,t) => .68*Math.tanh(3.7*(.46*s(110)+.13*s(111)+.22*s(220)+.13*s(328)
    +.14*s(440)+.08*s(552)+.11*s(660)+.068*s(990)+.045*s(1321)+.036*s(1650)))
    + (.14*s(1870)+.087*s(2313)+.067*s(2750))*Math.exp(-24*t)],
  pipe: [220, s => .45*s(220)+.15*s(219)+.21*s(440)+.08*s(659)+.06*s(1100)+.05*s(881)],
  strings: [220, s => .34*s(220) + .2*s(219) + .18*s(221) + .14*s(439) + .12*s(441)
    + .12*s(663) + .1*s(657) + .08*s(880) + .06*s(1096) + .05*s(1324) + .04*s(1540)],
  brass: [110, s => .28*s(110) + .22*s(220) + .15*s(329) + .14*s(330) + .19*s(441)
    + .14*s(551) + .07*s(659) + .08*s(770) + .047*s(991) + .038*s(1213)],
  bass: [55, s => .68*s(55) + .22*s(110) + .15*s(165) + .08*s(275)],
  pulse: [220, s => .56*s(220) + .18*s(440) + .23*s(660) - .13*s(1100) + .12*s(1541) + .07*s(1980) + .05*s(2420)],
  reed: [440, s => .56*s(440) + .11*s(441) + .17*s(1320) + .09*s(2200) + .07*s(880) + .1*(s(445) - s(435))],
  wood: [440, (s, t) => .72*s(440) + .08*s(882) + (.28*s(1750) + .17*s(2600)) * Math.exp(-12*t)],
  bronze: [440, (s, t) => .44*s(440) + .18*s(442) + .09*s(1166) + (.27*s(1166) + .15*s(2307)) * Math.exp(-6*t)],
  glass: [440, (s, t) => .61*s(440) + .12*s(881) + .08*s(1319) + (.18*s(1320) + .11*s(1778)) * Math.exp(-8*t)],
};

function sample(ctx, name) {
  if (!banks.has(ctx)) banks.set(ctx, new Map());
  const bank = banks.get(ctx);
  if (bank.has(name)) return bank.get(name);
  const buffer = ctx.createBuffer(1, RATE * 1.5, RATE), data = buffer.getChannelData(0);
  const instrument = instruments[name];
  let seed = 7303, i;
  const sin = frequency => sineTable[(frequency * i) % RATE];
  for (i = 0; i < data.length; i++) {
    if (instrument) data[i] = instrument[1](sin, i / RATE);
    else {
      seed = seed * 16807 % 2147483647;
      data[i] = seed / 2147483647 * 2 - 1;
    }
  }
  bank.set(name, buffer);
  return buffer;
}

// The score gets a short stereo hall. Gameplay uses just two early reflections
// to leave the transients that tell a player when to dash intact.
function room(ctx, output, hall) {
  const send = ctx.createGain();
  if (hall) {
    const reverb = ctx.createConvolver();
    const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * .78), ctx.sampleRate);
    let seed = 11991;
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      let filtered = 0, energy = 0;
      for (let i = Math.floor(ctx.sampleRate * .026); i < data.length; i++) {
        seed = seed * 16807 % 2147483647;
        filtered = .68 * filtered + seed / 2147483647 - .5;
        data[i] = filtered * Math.exp(-6 * i / data.length);
        energy += data[i] ** 2;
      }
      const scale = .28 / Math.sqrt(energy);
      for (let i = 0; i < data.length; i++) data[i] *= scale;
    }
    reverb.normalize = false;
    reverb.buffer = impulse;
    send.connect(reverb); reverb.connect(output);
  }
  for (const [time, pan, amount] of [[.107, -.78, .18], [.213, .78, .12]]) {
    const delay = ctx.createDelay(.25), level = ctx.createGain(), side = ctx.createStereoPanner();
    delay.delayTime.value = time; level.gain.value = amount; side.pan.value = pan;
    send.connect(delay); delay.connect(level); level.connect(side); side.connect(output);
  }
  return send;
}

export class Voices {
  constructor(ctx, output, limit, hall = false) {
    this.ctx = ctx;
    this.output = output;
    this.max = this.limit = limit;
    this.hall = hall;
    this.active = new Map();
    this.noiseOffset = 0;
  }
  stop() {
    const now = this.ctx.currentTime;
    for (const [source, { gain, at }] of this.active) {
      // Never expose the default unit gain of a note scheduled for the next
      // frame. The old scene may have buffered a downbeat that has not begun.
      if (at >= now) { source.stop(now); continue; }
      const current = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(current, now);
      gain.linearRampToValueAtTime(0, now + .02);
      source.stop(now + .025);
    }
    this.active.clear();
  }
  // 'body' is the amplitude retained three quarters into a note. A mallet
  // quickly dies away whereas a bowed note holds almost until release.
  play(name, at, frequency, duration, volume, {
    to = frequency, attack = .004, body = .025, pan = 0, space = false, filter = 'lowpass',
  } = {}) {
    if (this.active.size >= this.limit) return;
    const ctx = this.ctx, end = at + duration, gain = ctx.createGain(), path = [gain];
    let source, tail, pitch, base = 1;
    if (name === 'noise' || instruments[name]) {
      source = ctx.createBufferSource();
      source.buffer = sample(ctx, name);
      source.loop = true;
      if (name === 'noise') {
        const band = ctx.createBiquadFilter();
        band.type = filter; band.Q.value = .68; pitch = band.frequency;
        source.connect(band); path.push(band); tail = band;
      } else {
        // Loop only the sustain, never repeat the mallet's attack on high notes.
        source.loopStart = .5;
        base = instruments[name][0]; pitch = source.playbackRate;
      }
    } else {
      source = ctx.createOscillator();
      source.type = name; pitch = source.frequency;
    }
    pitch.setValueAtTime(frequency / base, at);
    if (to !== frequency) pitch.exponentialRampToValueAtTime(to / base, end);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + Math.min(attack, duration * .55));
    gain.gain.exponentialRampToValueAtTime(volume * body, at + duration * .77);
    gain.gain.linearRampToValueAtTime(0, end);
    (tail || source).connect(gain); tail = gain;
    if (pan) {
      const side = ctx.createStereoPanner();
      side.pan.value = pan; gain.connect(side); path.push(side); tail = side;
    }
    tail.connect(this.output);
    if (space) {
      this.send ||= room(ctx, this.output, this.hall);
      tail.connect(this.send);
    }
    this.active.set(source, { gain: gain.gain, at });
    source.onended = () => {
      this.active.delete(source); source.disconnect();
      for (const node of path) node.disconnect();
    };
    if (name === 'noise') source.start(at, this.noiseOffset = (this.noiseOffset + .173) % 1);
    else source.start(at);
    source.stop(end + .004);
  }
}
