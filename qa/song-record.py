"""Record a real game sequence via local Vite, Playwright with Chrome and FFmpeg.
python qa/song-record.py rivals --url http://127.0.0.1:5173/
The rivals clip sequences seven in-game introductions with prior losses.
The revenge clip replays normal combat with the keyboard-equivalent QA pilot.
"""
import argparse
import base64
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlparse
import wave

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT/'shots'/'cancao'
FPS = 30
RATE = 48000
FFMPEG = ['ffmpeg','-hide_banner','-loglevel','error','-y']
NAMES = {'opening':'PROLOGO','rivals':'RIVAIS','revenge':'REVANCHE','echoes':'ECOS'}

def setup(p, args):
    p.add_init_script(path=ROOT/'qa'/'song-clock.js')
    if args.mode!='opening':
        state = dict(version=1,opened=True)
        if args.mode=='echoes':
            state=json.loads((ROOT/'scripts/song-review/echoes.json').read_text(encoding='utf-8'))
        elif args.mode=='revenge':
            state.update(seals=['ruins','forge','abyss','garden','storm','frost'],voice='lume',
                         build={'dash':2,'power':2,'range':3},crossed=True,defeats=1,
                         retries={'normal':{'streak':1,'bomb':True}})
        else:
            # Seven distinct rival records, including a death during a solo.
            state['rivals']=[dict(streak=k,losses=k,pending=k>0,solo=i==1)
                             for i,k in enumerate([1,1,0,1,0,2,0,1,0,1,0,2])]
        p.add_init_script("localStorage.setItem('bomb-rift-song-v1',JSON.stringify("+json.dumps(state)+"))")
    p.goto(args.url,wait_until='domcontentloaded')
    p.wait_for_function('!!window.bombRiftDev',polling=100)
    p.evaluate("""async()=>{
      const d=bombRiftDev;
      d.sound.init();
      await d.scene().heroReady;
      await document.fonts.ready;
      await capture.arm();
    }""")
    if args.mode=='echoes':
        p.evaluate("""async()=>{
          bombRiftDev.actions.refuge();
          const cues=[[4.43,7],[11.12,2],[16.33,1]];
          capture.steer=t=>{
            if (cues.length && t>=cues[0][0]) {
              const [,id]=cues.shift();
              const el=document.querySelector('button.camp-spirit[data-number="'+id+'"]');
              if(!el) throw new Error('Missing visitor '+id+' at '+t);
              el.click();
            }
            capture.done=t>=21;
          };
          await document.fonts.ready;
          await Promise.all([...document.querySelectorAll('#hub img')].map(img=>img.decode()));
        }""")
        return
    if args.mode=='rivals':
        p.evaluate("""async fps=>{
          const {stageFor}=await import('/src/campaign.js');
          const d=bombRiftDev, intro=d.intro;
          d.actions.atlas();d.actions.start();
          d.scene().update(0);
          const queue=[1,3,6,9,12,15,18];
          capture.steer=async()=>{
            if (intro.active && intro.time+1/fps<intro.end) return;
            if (!queue.length) {capture.done=true;return;}
            const stage=stageFor(queue.shift());
            const taunt=d.memory.rival(stage,true);
            if(!taunt)throw Error('Missing rematch');
            await intro.prepare(stage,taunt);
            if(!intro.buffer)throw Error('Voice failed to load '+taunt.id);
            intro.show(stage,false,null,taunt);
            await document.fonts.ready;
          };
        }""",FPS)
        return
    if args.mode=='opening':
        p.evaluate("""()=>{
          const d=bombRiftDev;
          d.actions.atlas();d.actions.start();
          capture.steer=()=>{
            const g=d.game;
            if(!g.active)return;
            if(g.totalTime<.15)g.plantBomb();
            else if(g.totalTime<.55)g.move(1,0);
            else if(g.totalTime<1.29)g.move(0,1);
            else if(g.totalTime<2.2)g.move(-1,0);
          };
        }""")
    else:
        p.evaluate("""async()=>{
          const {seededRandom}=await import('/src/game.js');
          const {pilot}=await import('/qa/song-pilot.js');
          const d=bombRiftDev;
          const rnd=seededRandom(72135);let check=0;
          capture.steer=()=>{
            const g=d.game;
            if(!g.zero || !g.active || g.totalTime<check)return;
            check+=(12+Math.floor(6*rnd()))/60;
            pilot(g,rnd,.15);
          };
          d.actions.song();d.story.act('gate');d.story.act('cross');
        }""")
    p.evaluate("""async()=>{
      const film=bombRiftDev.story.film;
      for(const cue of film.chapter.cues)film.load(cue);
      await Promise.all([...film.images.values()].map(i=>i.decode()));
      await document.fonts.ready;
    }""")
    p.wait_for_function('[...bombRiftDev.story.film.buffers.values()].every(Boolean)',polling=80)

def capture(p, args, folder):
    session=p.context.new_cdp_session(p)
    command=FFMPEG+['-r',str(FPS),'-f','image2pipe','-vcodec','mjpeg','-i','-',
        '-c:v','libx264','-threads','4','-crf','16','-preset','fast','-pix_fmt','yuv420p',
        '-color_trc','bt709','-colorspace','bt709','-color_primaries','bt709',str(folder/'silent.mp4')]
    video=subprocess.Popen(command,stdin=subprocess.PIPE)
    prev=None
    try:
        for frame in range(FPS*90):
            status=p.evaluate('t=>capture.frame(t)',frame/FPS)
            if (status['done'] or status['line']=='cadence-0' or status['page']=='lost'
                    or (args.mode=='opening' and status['seconds']>2.25)):
                break
            if frame%(3*FPS)==0 or prev!=status['line']:
                print(frame,status['line'],status['phase'],flush=True)
            prev=status['line']
            data=session.send('Page.captureScreenshot',{'format':'jpeg','quality':95,
                               'optimizeForSpeed':True,'fromSurface':True})
            video.stdin.write(base64.b64decode(data['data']))
        else:
            raise RuntimeError('Unexpected duration')
    finally:
        video.stdin.close()
        if video.wait()!=0: raise RuntimeError('Video encoding failed')
    p.evaluate('()=>capture.finish()')
    n_samples=RATE*frame//FPS
    with wave.open(str(folder/'mix.wav'),'wb') as audio:
        audio.setparams((2,2,RATE,n_samples,'NONE','Uncompressed'))
        for offset in range(0,n_samples,RATE):
            samples=p.evaluate('a=>capture.pcm(a)',[offset,min(RATE,n_samples-offset)])
            audio.writeframes(base64.b64decode(samples))
    path=DEST/(NAMES[args.mode]+'.mp4')
    # The ambient refuge mix is gentler than the cutscenes and battles.
    gain='volume=9dB,' if args.mode=='echoes' else ''
    subprocess.run(FFMPEG+['-i',str(folder/'silent.mp4'),'-i',str(folder/'mix.wav'),
                   '-c:v','copy','-c:a','aac','-b:a','192k','-af',
                   gain+'afade=t=out:st=%.3f:d=0.26'%(frame/FPS-.27),
                   '-movflags','+faststart',str(path)],check=True)
    print(path,frame/FPS,'s')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode',choices=NAMES)
    parser.add_argument('--width',type=int,default=1920)
    parser.add_argument('--url',default='http://127.0.0.1:5173/')
    args=parser.parse_args()
    if args.width<640 or args.width%32:parser.error('Expected a multiple of 32, at least 640')
    if urlparse(args.url).hostname not in ('localhost','127.0.0.1'):parser.error('Local Vite only')
    DEST.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw, TemporaryDirectory() as work:
        b=pw.chromium.launch(channel='chrome',args=['--mute-audio','--enable-unsafe-swiftshader'])
        ctx=b.new_context(viewport={'width':args.width,'height':args.width*9//16},
                          locale='pt-BR',device_scale_factor=1)
        ctx.route('**/api/**',lambda r:r.fulfill(json={'available':False,'rows':[]}))
        p=ctx.new_page()
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        setup(p,args)
        capture(p,args,Path(work))
        b.close()
        if errors:raise RuntimeError(errors)

if __name__=='__main__':
    main()
