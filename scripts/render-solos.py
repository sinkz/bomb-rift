"""Render the six original guardian performances. No samples or remote calls.
Requires Node, numpy, scipy and ffmpeg. Pass biome IDs to render a subset.
"""
from pathlib import Path
import json
import subprocess
import sys

import numpy as np
from scipy import signal, ndimage

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'src/assets/solos'
SCORES, CHANGES = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import { SOLOS, CHANGES } from './src/solo-score.js'; console.log(JSON.stringify([SOLOS, CHANGES]))",
], cwd=ROOT))
SR = 44100
TAU = 2 * np.pi
sin, exp = np.sin, np.exp
# Semitone shifts and sixteenth-note kick placements, two bars repeated
# with a variation. Every new bar begins with a kick, including the coda.
PARTS = {
    'ruins': ['x.....x.x..x..x.', 'x..x..x.x.x...x.'],
    'forge': ['x.xx..x.x.xx..x.', 'x..x..x.x.x.x.xx'],
    'abyss': ['x...x...x...x...', 'x...x..xx...x.x.'],
    'garden': ['x.....x...x..x..', 'x..x...x..x..x.x'],
    'storm': ['x...x...x...x...', 'x...x...x.x.x..x'],
    'frost': ['x.xx..x.x.x...x.', 'x..xx..xx.xx..x.'],
}


def clock(seconds, rate=SR):
    return np.arange(round(seconds * rate)) / rate


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def filt(x, freq, kind='lowpass', order=2, sr=SR):
    return signal.sosfilt(signal.butter(order, freq, btype=kind, output='sos', fs=sr), x, axis=0)


def rms(x):
    return np.sqrt(np.mean(np.square(x)) + 1.e-12)


def edge(x, seconds=.01, attack=.001):
    t = np.arange(len(x)) / SR
    return x * np.minimum(t / attack, 1) * np.minimum((t[-1] - t) / seconds, 1)


class Band:
    def __init__(self, world):
        self.world = world
        self.rng = np.random.default_rng(873 + list(PARTS).index(world))
        score = SCORES[world]
        self.beat = 60 / score['bpm']
        self.s = self.beat / 4
        self.root = score['key']
        self.hits = score['hits']
        self.changes, self.kicks = CHANGES[world], PARTS[world]
        self.drums = np.zeros((round(SR * (16 * self.beat + .8)), 2))
        self.bass = np.zeros_like(self.drums)
        self.amps = np.zeros_like(self.drums)
        self.leads = np.zeros_like(self.drums)
        self.space = np.zeros_like(self.drums)
        self.pump = np.ones(len(self.drums))

    def noise(self, t, low=60, high=15000):
        x = filt(self.rng.normal(size=len(t)), [low, high], 'bandpass')
        return x / rms(x)

    def play(self, bus, slot, x, gain, pan=0, send=0, lag=0):
        start = round((self.s * slot + lag) * SR)
        pan = (pan + 1) * np.pi / 4
        signal = x[:len(bus)-start, None] * gain * np.array([np.cos(pan), sin(pan)])
        bus[start:start+len(signal)] += signal
        if send:
            self.space[start:start+len(signal)] += signal * send

    def kick(self, slot, level):
        t = clock(.44)
        pitch = (47 if self.world in ['forge', 'garden'] else 50)
        curve = pitch*t + 3.1*(1-exp(-t*36)) + .68*(1-exp(-t*404))
        body = np.tanh(1.7*sin(TAU*curve) * exp(-t*6)) * exp(-t*3)
        click = (.4*self.noise(t, 2800, 8300)+sin(TAU*2600*t)) * exp(-t*420)
        self.play(self.drums, slot, edge(body+click*.61, attack=.00013), 1.05*level)
        start = round(self.s*slot*SR)
        self.pump[start:start+len(t)] *= 1-.79*level*exp(-t*14)

    def snare(self, slot, level=1):
        t = clock(.38)
        center = 172 + self.rng.uniform(-3, 3)
        head = sin(TAU*(t*center+.63*(1-exp(-t*78)))) * exp(-t*17)
        wires = self.noise(t, 1500, 11700)*exp(-t*17) + .44*self.noise(t, 460, 3400)*exp(-t*12)
        x = np.tanh(1.3*head+.55*wires)
        self.play(self.drums, slot, edge(x, attack=.00035), .83*level, send=.43, lag=.002)
        for side in (-1, 1):
            splash = self.noise(t, 1100, 8800)*exp(-t*21)
            self.play(self.drums, slot, edge(splash), .14*level, side, .35, .011+side*.004)

    def cymbal(self, slot, level, length, pan):
        t = clock(length*5)
        x = self.noise(t, 6300, 17000) + .36*self.noise(t, 3400, 13700)
        for f in [4729, 7631, 10974, 8201, 12403]:
            x += .119*sin(TAU*f*t + .8*sin(TAU*(f*.276)*t))
        self.play(self.drums, slot, edge(x*exp(-t/length), attack=.00034), level, pan, .19)

    def kit(self):
        for i in range(64):
            bar, k = divmod(i, 16)
            dance = self.world in ['abyss', 'storm']
            half = self.world == 'ruins'
            if self.kicks[bar % 2][k] == 'x':
                self.kick(i, .99 if not k%4 else .8)
            if k in ([8] if half else [4, 12]):
                self.snare(i)
            elif i in (30, 58, 60, 61, 62, 63) or (not dance and k == 15 and bar in (0, 2)):
                self.snare(i, .31+(i%4)*.11)
            if i%16 == 0:
                self.cymbal(i, .133, .351, .55*(-1)**bar)
            if not i%2:
                open_hat = k%4 == 2 and (dance or k == 14)
                self.cymbal(i, .127 if open_hat else .09, .093 if open_hat else .031, -.31)
            elif (self.world in ['garden', 'storm'] and k in [3, 7, 9, 13, 15]) or i >= 57:
                self.cymbal(i, .062, .02, .48)
        self.kick(64, 1)
        self.cymbal(64, .12, .31, .23)
        # Reverse swells end exactly on a hit.
        for slot in [16, 32, 48, 64]:
            t = clock(self.s*5)
            x = self.noise(t, 1200, 8600)*(t/t[-1])**3
            self.play(self.leads, slot-5, edge(x), .101, .15, .22)
            if slot >= 48:
                self.play(self.leads, slot-5, edge(sin(TAU*hz(self.root+12)*t*(1+1.5*t/t[-1]))*(t/t[-1])**3), .12, -.43, .35)

    def sub(self, i, note, length):
        t = clock(length+.015)
        f = hz(note-12 if note >= 34 else note)
        p = TAU*(t*f+.047*(1-exp(-t*90)))
        detuned = sin(2*p+.74*sin(3*p))+.71*sin(2.013*p+1.2)
        grit = np.tanh(2.4*(sin(p)+.53*detuned+.48*sin(4*p)))
        grit = filt(grit, 910 if self.world != 'storm' else 2330)
        amp = .53 if self.world in ('forge', 'frost') else .65
        self.play(self.bass, i, edge(.65*sin(p)+.5*grit, .035), amp)

    def guitar(self, i, note, length, mute, level, bend=0):
        # Double track: each pick, detuned string and cabinet is independent.
        # Apply the nonlinear amp at 2x, then remove the high-frequency images.
        rate = 2*SR
        for side in (-1, 1):
            t = clock(length+.036, rate)
            x = np.zeros_like(t)
            for j, delta in enumerate([0, 7, 12]):
                f = hz(note+delta+side*.061+self.rng.uniform(-.018, .018))
                u = np.maximum(0, t-.0015*j)
                vibrato = .005*sin(TAU*5.6*u)*np.minimum(u/.16, 1)
                lift = (2**(bend/12)-1)*np.minimum(1, u/.15)**1.6
                phase = TAU*f*np.cumsum(1+.017*exp(-u*48)+vibrato+lift)/rate
                string = np.zeros_like(t)
                point = self.rng.uniform(.105, .179)
                for n in range(1, 28):
                    gain = sin(n*np.pi*point)*sin(n*.359)/n**1.09
                    string += gain*sin(phase*n*(1+.000035*n*n)) * exp(-u*n*(1.15 if mute else .446))
                x += [1, .73, .5][j] * string * np.minimum(1, u/.00088)
            x += .115*filt(self.rng.normal(size=len(t)), [1100, 5600], 'bandpass', 2, rate)*exp(-t*47)
            x *= exp(-t*(19.6 if mute else 2.12))
            x = filt(x, 226, 'highpass', 1, rate)
            x = np.tanh(x*9.4+.117)
            x = np.tanh(filt(x, 6480, sr=rate)*2.68)
            x = signal.resample_poly(x, 1, 2)
            # Sealed 4x12 cabinet: low bloom, notched mids and presence.
            x = filt(filt(x, 79, 'highpass', 3), 5280 if side < 0 else 4950, order=5)
            x += .41*filt(x, [125, 244], 'bandpass') + .94*filt(x, [1420, 4250], 'bandpass')
            x -= .38*filt(x, [525, 910], 'bandpass')
            self.play(self.amps, i, edge(x, .036, .001), level*(.84 if mute else 1), side*.84, .17,
                      .002+(.009 if side == 1 else 0)+self.rng.uniform(-.002, .002))

    def bell(self, i, note, pan):
        t = clock(1.49)
        x = sum(a*sin(TAU*hz(note)*p*t)*exp(-t*(p+2.1)) for p, a in [
            (.5, .48), (1, 1), (1.193, .35), (2.006, .44), (2.99, .35),
            (3.79, .27), (5.22, .34), (7.11, .20), (9.32, .117)])
        x += .32*self.noise(t, 1850, 7140)*exp(-t*75)
        self.play(self.leads, i, edge(x), .30, pan, .82)

    def harp(self, i, note, pan):
        t = clock(.97)
        f = hz(note)
        x = sum(1/n**1.42*sin(TAU*f*n*t*(1+.00024*n**2)+.6*sin(TAU*f*t*3)*exp(-t*50))
                * exp(-t*(n+3.8)) for n in range(1, 10))
        x += .117*self.noise(t, 2900, 8100)*exp(-t*144)
        self.play(self.leads, i, edge(x), .41, pan, .77)
        self.play(self.leads, i+3, edge(x), .117, -pan, .5)

    def tom(self, i, note, pan, level):
        t = clock(.53)
        p = TAU*(hz(note)*t+1.22*(1-exp(-t*39)))
        skin = sin(p)+.47*sin(1.533*p)*exp(-t*12)+.23*sin(2.32*p)
        slap = self.noise(t, 500, 6100)*exp(-t*39)
        x = np.tanh(1.37*skin*exp(-t*11)+.64*slap)
        self.play(self.leads, i, edge(x, attack=.00027), level, pan, .38)

    def organ(self, i, note, length, pan):
        t = clock(length+.09)
        x = np.zeros_like(t)
        for ratio, gain in [(.5, .16), (1, .51), (2, .26), (3, .28), (4, .14), (6, .12), (8, .059)]:
            p = TAU*t*hz(note)*ratio
            x += gain*(sin(p)+.51*sin(p*1.004)+.3*sin(p*.993))
        x *= .91+.09*sin(TAU*4.1*t)
        self.play(self.leads, i, edge(x, .064, .016), .205, pan, .93)

    def lead(self, i, note, length, level, bend=0):
        t = clock(length+.042)
        phase = TAU*hz(note)*np.cumsum(2**((bend*np.minimum(t/.098, 1)+.16*sin(TAU*6*t))/12))/SR
        x = np.zeros_like(t)
        for n in range(1, min(16, int(11600 / hz(note)))):
            x += sin(phase*n)*exp(-t*n*.84)/n
        x = np.tanh(1.95*x+.33*sin(phase*.5))
        self.play(self.leads, i, edge(x, .032, .002), level, -.16, .53)
        self.play(self.leads, i+3, edge(x, .032, .002), level*.29, .62, .42)

    def scratch(self, i, k, note):
        t = clock(self.s*1.97)
        f = hz(note+17)
        phase = TAU*f*np.cumsum(.1+1.48*sin(t/self.s*np.pi+.5*k))/SR
        groove = sin(phase+1.2*sin(phase*2.41))+.39*sin(3*phase)
        x = filt(np.tanh(1.63*groove), [565, 8600], 'bandpass')
        self.play(self.leads, i, edge(x, .04, .002), .28, .54*(-1)**k, .21)

    def arrangement(self):
        w = self.world
        for bar, change in enumerate(self.changes):
            root = self.root + change
            pattern = self.hits[bar % 2]
            notes = [k for k, char in enumerate(pattern) if char == 'x']
            if w == 'frost':
                for j, offset in enumerate([0, 7, 15]):
                    self.organ(16*bar, root+offset+12, 15.4*self.s, (j-1)*.68)
            for j, k in enumerate(notes):
                i = 16*bar+k
                span = (notes+[16])[j+1]-k
                length = self.s*span
                accent = k in (0, 8) or span >= 3
                pan = .41*(-1)**j
                note = root
                if k >= 12 and bar%2:
                    note += [7, 5, 3, 1][k-12]
                elif k == 8 and w in ['forge', 'frost']:
                    note += 5
                self.sub(i, note, length*.94)
                if w in ['forge', 'frost', 'ruins'] or (w == 'garden' and accent):
                    amp = {'forge':.431, 'frost':.252, 'ruins':.222, 'garden':.187}[w]
                    self.guitar(i, note, length*(.99 if accent else .76), not accent, amp,
                                1 if i == 24 and w == 'forge' else 0)
                if w == 'ruins':
                    self.bell(i, root+12+[0, 7, 12, 3, 7, 0, 12][j%7], pan)
                if w == 'abyss':
                    self.harp(i, root+24+[0, 7, 12, 15, 10, 7, 3, 7, 12, 15][j], pan)
                if w == 'garden':
                    self.tom(i, root+[5, 12, 15, 5, 17, 12, 7, 19][j], pan, .55 if accent else .42)
                    if span > 2:
                        self.tom(i+2, root+19, -pan, .27)
                if w == 'storm':
                    self.lead(i, note+[12, 19, 24, 27, 19, 12, 24, 22, 19][j], length*.78, .328,
                              -4 if k%4 == 3 else 0)
                    if k in [2, 6, 7, 11, 14, 15]:
                        self.scratch(i, j, note)
                if w == 'frost':
                    self.organ(i, root+24+[0, 7, 10, 12, 14, 15, 10, 7][j], length*.86, pan)
        melodies = {
            'forge': [(6,19,2,0), (8,22,3,2), (11,19,2,0), (14,15,2,0),
                      (16,15,4,2), (20,19,2,0), (22,22,2,0), (24,24,4,0), (28,22,2,-3),
                      (32,19,3,0), (35,14,1,1), (36,15,2,0), (38,19,2,0), (40,22,4,2),
                      (44,27,2,0), (46,24,2,0), (48,26,3,1), (51,24,1,0), (52,22,2,0),
                      (54,19,2,0), (56,17,2,0), (58,15,2,0), (60,14,2,0), (62,12,2,0)],
            'abyss': [(0, 12, 7, 0), (8, 19, 6, 0), (16, 15, 10, 0), (28, 20, 3, 2),
                      (32, 22, 6, 0), (40, 19, 5, 0), (48, 17, 7, -2), (56, 14, 7, 0)],
            'garden': [(3, 19, 2, 0), (6, 22, 2, 2), (11, 19, 3, 0), (19, 17, 2, 0),
                       (23, 15, 3, 0), (27, 14, 3, -2), (35, 19, 2, 0), (38, 22, 2, 2),
                       (43, 27, 3, 0), (51, 22, 2, 0), (55, 19, 3, 0), (59, 15, 3, 0)],
        }
        for slot, shift, length, bend in melodies.get(w, []):
            self.lead(slot, self.root+shift+12, length*self.s, .166 if w=='forge' else .185, bend)
        self.sub(64, self.root, .46)
        if w in ['forge', 'ruins', 'frost']:
            self.guitar(64, self.root, .536, False, .312)
        if w == 'ruins':
            self.bell(64, self.root+12, 0)
        if w == 'frost':
            self.organ(64, self.root+12, .58, 0)
        if w == 'garden':
            self.tom(64, self.root+12, 0, .51)
        if w == 'abyss':
            self.harp(64, self.root+24, 0)
        if w == 'storm':
            self.scratch(64, 3, self.root)

    def impact(self):
        # Isolated takes in the exact tunings used for the four-bar solos.
        r = self.root
        if self.world == 'ruins':
            self.bell(0, r+12, -.51)
            self.bell(.38, r+19, .51)
            self.bell(1, r+24, 0)
        elif self.world == 'forge':
            self.guitar(0, r, self.beat * 1.47, False, .66)
            self.guitar(2, r+7, self.beat * .64, True, .25)
            self.lead(0, r+24, self.beat, .17, -2)
        elif self.world == 'abyss':
            for i, n in enumerate((12, 19, 24, 27, 31, 36)):
                self.harp(i * .46, r+n, -.62+i*.25)
        elif self.world == 'garden':
            for i, n, pan in ((0, 12, -.56), (.74, 7, .51), (2, 0, -.18), (3, 19, .41)):
                self.tom(i, r+n, pan, .56)
        elif self.world == 'storm':
            self.scratch(0, 2, r)
            self.lead(0, r+12, self.beat*.84, .36, -7)
            self.scratch(2, 3, r+7)
        elif self.world == 'frost':
            for j, n in enumerate((0, 7, 12, 15, 24)):
                self.organ(j*.11, r+n, self.beat * 1.54, -.6+j*.3)
            self.bell(0, r+24, .12)

    def mix(self,impact=False):
        if impact:
            self.impact()
        else:
            self.kit()
            self.arrangement()
        # Short stereo chamber and a quieter dotted-eighth reflection.
        wet = np.zeros_like(self.space)
        for ch in (0, 1):
            t = clock(.76)
            ir = self.noise(t, 485, 7860)*exp(-t*7)*np.minimum(t/.02, 1)
            ir = np.pad(ir/np.linalg.norm(ir), (1131+ch*251, 0))
            wet[:, ch] = signal.fftconvolve(self.space[:, ch], ir)[:len(wet)]
            echo = round(.75*self.beat*SR)
            wet[echo:, ch] += self.space[:-echo, 1-ch]*.54
        mix = self.drums + self.bass*self.pump[:, None]
        mix += (self.amps + self.leads + wet*.37) * (.66+.34*self.pump[:, None])
        mix = filt(mix, 31, 'highpass')
        if impact:
            mix = mix[:round(SR*(self.beat*2+.53))]
        mix = np.tanh(mix * (.258/rms(mix)))
        ceiling = ndimage.maximum_filter1d(abs(mix).max(axis=1), 961)
        gain = ndimage.gaussian_filter1d(np.maximum(1, ceiling/.746), 121)
        mix *= (1/gain)[:, None]
        mix *= edge(np.ones(len(mix)), .38, .0003)[:, None]
        return mix

    def export(self,impact=False):
        mix = self.mix(impact)
        folder = OUT.parent / 'strikes' if impact else OUT
        folder.mkdir(parents=True, exist_ok=True)
        path = folder / (self.world+'.mp3')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR),
                        '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '192k',
                        '-metadata', 'title='+SCORES[self.world]['name'], '-metadata', 'album=Bomb Rift',
                        str(path)], input=mix.astype('<f4').tobytes(), check=True)
        print(f'{path.name} {len(mix)/SR:.3f}s | rms {20*np.log10(rms(mix)):.1f} dB')


if __name__ == '__main__':
    for biome in [s for s in sys.argv[1:] if s!='--impacts'] or PARTS:
        Band(biome).export('--impacts' in sys.argv)
