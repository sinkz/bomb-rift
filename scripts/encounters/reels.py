"""Encode and validate short bestiary films with the game's own audio."""
from pathlib import Path
import json
import sys
import subprocess
from tempfile import TemporaryDirectory

from capture import MEDIA, FPS, HORDE
from mix import command, fade

OUT = MEDIA.parent/'reels'


def reel(member):
    base = MEDIA/('rush-'+member)
    info = json.loads(base.with_suffix('.json').read_text(encoding='utf8'))
    log = info['log']
    def event(kind):
        return next(e['t'] for e in log if e['type']==kind)
    assert info['member']==member and info['actor']==member and info['spark']
    assert not any(e['type'] in ('hurt','dead') for e in log)
    track = {
        'stage':info['stage'], 'skill':info['skill'],
        'wave':round(event('frenzyWave')-.25,3),
        'dash':round(event('perfectDash')-.8,3),
        'score':round(event('rehearsalComplete')+.76,3),
        'length':info['duration'],
    }
    output = OUT/(member+'.mp4')
    with TemporaryDirectory(dir=OUT) as tmp:
        son = Path(tmp)/'sound.pcm'
        son.write_bytes(fade(base.with_suffix('.pcm').read_bytes()))
        tmpfile=Path(tmp)/output.name
        command(['-i',base.with_suffix('.mp4'),'-f','s16le','-ar','48000','-ac','2','-i',son,
                 '-map','0:v:0','-map','1:a:0','-c:v','libx264','-vf','scale=1024:576:flags=lanczos',
                 '-pix_fmt','yuv420p','-g',str(FPS),'-crf','22','-preset','slow','-threads','4',
                 '-c:a','aac','-b:a','144k','-movflags','+faststart',tmpfile])
        streams=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json',
              '-show_entries','stream=codec_type,duration,nb_frames',str(tmpfile)]))['streams']
        frames=next(s for s in streams if s['codec_type']=='video')
        sound=next(s for s in streams if s['codec_type']=='audio')
        assert int(frames['nb_frames'])==info['frames']
        assert abs(float(frames['duration'])-float(sound['duration']))<.028
        assert max(track['wave'],track['dash'],track['score'])<float(frames['duration'])
        tmpfile.replace(output)
    print(member,info['frames'],'frames',round(output.stat().st_size/1e6,2),'MB',flush=True)
    return track


if __name__=='__main__':
    OUT.mkdir(exist_ok=True,parents=True)
    cues=OUT/'cues.json'
    if '--posters' in sys.argv:
        tracks=json.loads(cues.read_text(encoding='utf8'))
    else:
        tracks={member:reel(member) for member in HORDE}
        cues.write_text(json.dumps(tracks,ensure_ascii=False,indent=2),encoding='utf8')
    for key,item in tracks.items():
        command(['-ss',item['dash']+.76,'-i',OUT/(key+'.mp4'),'-frames:v','1',
                 '-c:v','libwebp','-quality','87',OUT/(key+'.webp')])
