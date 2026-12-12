"""Build the standalone review's H.264 chapters and a higher-rate local master."""
from array import array
import argparse
import json
import os
from pathlib import Path
import subprocess
from capture import MEDIA, WORLD, TAKES, FPS

SCREEN = MEDIA.parent / 'screen'
BILLING = ('forge','ruins','abyss','garden','storm','frost','cards')
NAMES = dict(zip(WORLD,('Mórthos','Vulkar','Nyxara','Briarok','Fulgra','Nivor')))
MINIS = dict(zip(WORLD,('Bronzo','Fúsel','Nácar','Urze','Vóltis','Sérac')))
SHOT = dict(solo='Entrada e solo', strike='Golpe, salto e fuga', duel='Duelo final', champion='Minichefe')
SEGMENTS = tuple((key,kind) for key in BILLING for kind in (('cards',) if key=='cards' else TAKES))


def command(args):
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*map(str,args)],check=True)


def slug(key,kind):
    return key if key=='cards' else key+'-'+kind


def read(key,kind):
    info=json.loads((MEDIA/(slug(key,kind)+'.json')).read_text(encoding='utf8'))
    assert info['fps']==FPS and info['kind']==kind
    return info


def event(info,name,index=0):
    return [e['t'] for e in info['log'] if e['type']==name][index]


def stills(key,kind,info):
    # Static chapter thumbnails are real in-engine frames.
    def extract(time,label,scale,crop=''):
        command(['-ss',time,'-i',MEDIA/(slug(key,kind)+'.mp4'),'-frames:v','1',
                 '-vf',crop+'scale='+scale+':flags=lanczos','-c:v','libwebp','-quality','87',
                 SCREEN/(slug(key,kind)+label+'.webp')])
    if kind=='cards':
        for i,when in enumerate((1.47,2.68,5.87,11.48)):
            extract(when,'-'+str(i),'256:160','crop=960:600:160:60,' if i<3 else 'crop=640:400:320:160,')
    else:
        # Frame the visible action, leaving the edges of the HUD outside the
        # tiny selector. Only the thumbnails are cropped, never the video.
        t,crop=dict(solo=lambda:(event(info,'wave',0)+.075,'608:380:392:123'),
                    strike=lambda:(event(info,'instrumentHit')-.076,'416:260:404:192'),
                    duel=lambda:(event(info,'bossImpact')-.28,'896:560:192:80'),
                    champion=lambda:(event(info,'slam')+.49,'528:330:376:150'))[kind]()
        extract(t,'','256:160','crop='+crop+',')


def fade(data):
    # A few milliseconds of silence at the edit prevent a PCM discontinuity.
    # Preserve the balance between the in-game channels and their dynamics.
    a=array('h',data)
    for k in range(2*48*57):
        a[k]=int(a[k]*min(1,(k//2)/(48*13)))
        a[-1-k]=int(a[-1-k]*(k//2)/(48*57))
    return a.tobytes()


def build(key,segments,rate):
    master=key=='master'
    dest=MEDIA.parent/'BOMB-RIFT-ENCONTROS.mp4' if master else SCREEN/(key+'.mp4')
    concat=SCREEN/(key+'.ffconcat')
    metadata=SCREEN/(key+'.ffmetadata')
    sound=SCREEN/(key+'.pcm')
    playlist=['ffconcat version 1.0']
    chapters=[';FFMETADATA1','title=BOMB RIFT | Guardiões em cena']
    frames=0
    boundaries=[]
    with sound.open('wb') as stream:
        for world,kind in segments:
            label=slug(world,kind)
            info=read(world,kind)
            audio=(MEDIA/(label+'.pcm')).read_bytes()
            length=info['frames']
            assert len(audio)==length*48000*4//FPS
            stream.write(fade(audio))
            playlist.extend(["file '../media/"+label+".mp4'",'duration '+format(length/FPS,'.9f')])
            title='Habilidades e maestria' if kind=='cards' else NAMES[world]+' | '+SHOT[kind]
            if kind=='champion':
                title=MINIS[world]+' | Salto e eco'
            chapters.extend(['[CHAPTER]','TIMEBASE=1/'+str(FPS),'START='+str(frames),
                             'END='+str(frames+length),'title='+title])
            boundaries.append(format(frames/FPS,'.7f'))
            frames+=length
            if not master:
                stills(world,kind,info)
    concat.write_text('\n'.join(playlist)+'\n',encoding='utf8')
    metadata.write_text('\n'.join(chapters)+'\n',encoding='utf8')
    video=['-f','concat','-safe','0','-i',concat]
    inputs=['-f','s16le','-ar','48000','-ac','2','-i',sound,'-f','ffmetadata','-i',metadata]
    streams=['-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2']
    if master:
        encode=['-c:v','copy']
    else:
        # Average bitrate over the whole world. A quiet title can yield its
        # unused bits to a dense animation without exceeding single-file limits.
        settings=['-c:v','libx264','-preset','slow','-threads','6','-pix_fmt','yuv420p',
                  '-b:v',str(rate)+'k','-g','45','-force_key_frames',','.join(boundaries),
                  '-passlogfile',SCREEN/key]
        command([*video,*settings,'-pass','1','-an','-f','null',os.devnull])
        encode=[*settings,'-pass','2']
    command([*video,*inputs,*streams,*encode,'-c:a','aac','-b:a','192k' if master else '160k',
             '-movflags','+faststart',dest])
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json',
                     '-show_entries','stream=codec_type,duration,nb_frames:chapter=start_time,end_time',str(dest)]))
    picture=next(s for s in probe['streams'] if s['codec_type']=='video')
    audio=next(s for s in probe['streams'] if s['codec_type']=='audio')
    assert int(picture['nb_frames'])==frames
    assert abs(float(picture['duration'])-float(audio['duration']))<.028
    assert len(probe['chapters'])==len(boundaries)
    for recorded,expected in zip(probe['chapters'],boundaries):
        assert abs(float(recorded['start_time'])-float(expected))<.002
    print(key, frames,'frames',round(frames/FPS,2),'s',round(dest.stat().st_size/1e6,2),'MB',flush=True)


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--worlds',nargs='+',choices=(*BILLING,'master'),default=(*BILLING,'master'))
    ap.add_argument('--rate',type=int,default=2100)
    ap.add_argument('--stills',action='store_true',help='Only refresh chapter thumbnails')
    args=ap.parse_args()
    SCREEN.mkdir(exist_ok=True,parents=True)
    for key in args.worlds:
        segments=[s for s in SEGMENTS if key=='master' or s[0]==key]
        if not args.stills:
            build(key,segments,args.rate)
        elif key!='master':
            for world,kind in segments:
                stills(world,kind,read(world,kind))
