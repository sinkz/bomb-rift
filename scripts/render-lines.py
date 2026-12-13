"""Optional offline voice bake. See docs/CONFRONTOS.md for model and tool versions."""
import json
import os
from pathlib import Path
import subprocess
import sys

from kokoro_onnx import Kokoro
import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(os.environ.get("KOKORO_DIR", ROOT / "shots" / "speech"))
song = '--song' in sys.argv
OUTPUT = ROOT / "src" / "assets" / ("song-voices" if song else "voices")
OUTPUT.mkdir(exist_ok=True)
os.environ.setdefault("OMP_NUM_THREADS", "4")
voices = Kokoro(str(CACHE / "kokoro-v1.0.onnx"), str(CACHE / "voices-v1.0.bin"))

# PT voice / second voice / mix, EN voice, pitch, tremolo rate/depth, reverb, tempo
profiles = [
    ('pm_alex', 'pm_santa', .18, 'am_puck',    .98,  52, .17, .18,  .99),  # Bronzo
    ('pm_santa','pm_alex',  .10, 'bm_george',  .83,  38, .24, .23, 1.04),  # Mórthos
    ('pm_alex', 'pf_dora',  .22, 'am_eric',   1.06,  21, .09, .08,  .92),
    ('pm_alex', 'pm_santa', .42, 'am_fenrir',  .82,  26, .22, .12, 1.02),
    ('pf_dora', 'pm_alex',  .04, 'af_sky',    1.01,  12, .09, .22,  .94),
    ('pf_dora', 'pm_santa', .14, 'af_nicole',  .91,   7, .11, .33,  .94),
    ('pf_dora', 'pm_alex',  .10, 'bf_lily',   1.06,  29, .13, .14,  .91),
    ('pm_alex', 'pm_santa', .05, 'am_onyx',    .88,  31, .18, .20, 1.04),
    ('pm_alex', 'pf_dora',  .35, 'am_echo',   1.12,  98, .29, .12,  .89),
    ('pf_dora', 'pm_alex',  .21, 'af_kore',    .95,  74, .26, .18,  .96),
    ('pm_santa','pm_alex',  .34, 'bm_lewis',   .98,  64, .17, .19,  .97),
    ('pm_santa','pm_alex',  .23, 'am_michael', .80,  16, .20, .29, 1.06),
    ('pf_dora', 'pm_alex',  .02, 'af_heart',   .99,   5, .01, .06,  .96),  # Lume
    ('pm_alex', 'pf_dora',  .09, 'am_adam',   1.04,   6, .01, .05,  .95),  # Spark
    ('pm_alex', 'pm_santa', .22, 'am_adam',    .88,  35, .09, .23,  .99),  # Zero
]
manifest = subprocess.check_output(["node", "--input-type=module", "-e", """
import {VOICE_LINES} from './src/story/script.js';
console.log(JSON.stringify(VOICE_LINES));
""" if song else """
import {stageFor, CAMPAIGN_LENGTH} from './src/campaign.js';
import {EN} from './src/i18n-catalog.js';
import {challengerFor} from './src/champions.js';
console.log(JSON.stringify(Array.from({length:CAMPAIGN_LENGTH},(_,i)=> {
  const {line,name} = challengerFor(stageFor(i+1));
  const flee=stageFor(i+1).world.fleeLine;
  return {id:i+1,name,pt:line,en:EN[line],exit:{id:i+1,pt:flee,en:EN[flee]}};
})));
"""], cwd=ROOT)
lines = json.loads(manifest)


def high(signal_in, f, sr):
    return signal.sosfilt(signal.butter(2, f, 'highpass', fs=sr, output='sos'), signal_in)


def rms(x):
    return np.sqrt(np.mean(np.square(x)) + 1e-10)


def shape(raw, sr, role):
    """Saturate, detune a second tap and excite a short, dark room."""
    *_, pitch, hz, amount, room, _ = profiles[role]
    clean = high(signal.resample_poly(raw, 100, round(pitch*100)), 68, sr)
    clean = np.tanh(.68 * clean / (np.max(np.abs(clean)) + 1e-5) * 2.15)
    clean += .31 * high(clean, 2200, sr)
    dur = .46
    n = int(sr*dur)
    rng = np.random.default_rng(142 + role)
    t = np.arange(n) / sr
    response = signal.sosfilt(signal.butter(1, 4800, 'low', fs=sr, output='sos'), rng.standard_normal(n))
    response *= (t > .028) * np.exp(-11*t)
    wet = signal.fftconvolve(clean, response)
    wet *= room * rms(clean) / rms(wet)
    clean = np.pad(clean, (0,n-1))
    sample = np.arange(len(clean))
    t = sample / sr
    chorus = np.interp(sample - sr*(.024+.0025*np.sin(2*np.pi*(1.7+role%3)*t)), sample, clean)
    mixed = clean*(1+amount*np.sin(hz*2*np.pi*t)) + .22*chorus + wet
    delay = int(sr*(.113+.047*(role%3)))
    mixed[delay:] += clean[:-delay] * room * .72
    mixed[-int(sr*.13):] *= np.linspace(1,0,int(sr*.13))
    mixed[:int(sr*.004)] *= np.linspace(0,1,int(sr*.004))
    active = np.max(np.abs(mixed))*.022
    start = max(0, np.argmax(np.abs(mixed)>active)-int(.045*sr))
    mixed = mixed[start:]
    # Matching dialogue loudness also for lines shorter than the LUFS gate.
    gain = .121 / rms(mixed)
    return (.85*np.tanh(mixed*gain/.85)).astype('<f4')


def render(entry, lang, exit_line=False):
    num = entry['id']
    role = entry['role'] if song else 2*((num-1)//3) + int((num-1)%3 != 0)
    suffix = "exit-" if exit_line else ""
    path = OUTPUT / (f"{lang}-{num}.mp3" if song else f"{lang}-{suffix}{num:02}.mp3")
    if song and path.exists() and '--force' not in sys.argv:
        return
    v1, v2, mix, english, pitch, *_, tempo = profiles[role]
    voice = english if lang == 'en' else voices.get_voice_style(v1)*(1-mix) + voices.get_voice_style(v2)*mix
    def say(speed):
        return voices.create(entry[lang], voice=voice, speed=speed,
                             lang='pt-br' if lang=='pt' else 'en-us', sentence_pause=.15)

    raw, sr = say(tempo)
    duration = len(raw) / sr / pitch
    if exit_line:
        if duration > 2.43:
            raw, sr = say(min(1.33, tempo*duration/2.37))
    elif song and 'seconds' in entry:
        limit = entry['seconds'] - .58
        if duration > limit:
            raw, sr = say(min(1.14, tempo*duration/limit))
    elif duration > 3.21:
        raw, sr = say(min(1.31, tempo*duration/3.1))
    out = shape(raw, sr, role)
    filters = []
    if exit_line and len(out) / sr > 2.96:
        filters = ['-filter:a', f'atempo={len(out) / sr / 2.95:.4f}']
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'f32le',
                    '-ar', str(sr), '-ac', '1', '-i', 'pipe:0', '-map_metadata', '-1',
                    *filters, '-codec:a', 'libmp3lame', '-b:a', '48k' if song else '80k', str(path)], input=out.tobytes(), check=True)
    print(f"{path.name} {len(out)/sr:.2f}s  {entry[lang]}", flush=True)


for lang in ('pt','en'):
    for entry in lines:
        if '--exit' in sys.argv:
            if entry['id'] % 3 == 2:
                render(entry['exit'], lang, True)
        elif (song and (len(sys.argv)==2 or set(sys.argv[1:]) <= {'--song','--force'})) or not sys.argv[1:] or str(entry['id']) in sys.argv[1:]:
            render(entry, lang)
