"""Capture repeatable in-game chapters with the actual Web Audio mix.

Run from the project root against a local Vite server. Requires Chrome, the
Python playwright package and ffmpeg. Nothing in this directory is shipped
with the game. A probe still runs all the frames and checks the event log.
"""
import argparse
import base64
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import time

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
MEDIA = HERE.parents[1] / 'shots' / 'encore' / 'media'
FPS = 30
WORLD = ('ruins', 'forge', 'abyss', 'garden', 'storm', 'frost')
TAKES = ('solo', 'strike', 'duel', 'champion')
OFFSET = {'champion': -1, 'solo': 0, 'strike': 0, 'duel': 1, 'cards': 0}
HORDE = {'slime':1, 'ember':4, 'beetle':5, 'wisp':7, 'spore':10, 'weaver':13, 'oracle':16, 'mimic':14}


def verify(kind, snap, pcm, errors):
    """Reject a missed input, a fallback model and silent or clipped audio."""
    events = snap['log']
    def has(name):
        return any(e['type'] == name for e in events)
    assert not errors, errors[:4]
    assert snap['webgl'] == 0 and (kind=='frenzy' or snap['status']=='ready')
    assert .03 < pcm['peak'] < 1, pcm['peak']
    assert abs(snap['audio'] - snap['time']) < .003
    assert snap.get('spark'), 'Missing Spark rig'
    if kind == 'frenzy':
        assert snap.get('actor') and snap['game']=='intermission',snap
        for action in ('mastery','bomb','perfectDash','enemyHit','pulseHit','rehearsalComplete'):
            assert has(action),action
        assert not has('hurt') and not has('dead'),snap
        plan=next(e for e in events if e['type']=='frenzyStart')
        assert sum(e['type']=='frenzyWave' for e in events)==plan['waves']
    if kind in TAKES:
        assert snap.get('actor'), snap
    if kind in ('solo', 'champion', 'duel'):
        assert has('voice'), snap
    if kind == 'solo':
        assert [e['bar'] for e in events if e['type']=='wave'] == [0,1,2,3]
        assert has('perfectDash') and has('rubble')
        assert any(e.get('reflected') for e in events)==(snap['world'] in ('forge','abyss','storm'))
    if kind == 'strike':
        for name in ('hurt','instrumentHit','dash','pursuit','bomb','air','counter',
                     'bossStagger','enemyHit','bossFlee','exitVoice'):
            assert has(name), 'missing '+name
        assert any(e['type']=='rubble' and e['t']>.1 and e['stone']>0 for e in events)
    if kind == 'champion':
        assert has('slam') and has('air') and has('reply') and has('perfectDash'), snap
        assert has('bossStagger') == (snap['world'] in ('ruins','abyss','storm')), snap
    if kind == 'duel':
        for name in ('arenaReshape','bossEntrance','bossEntranceBeat','bossSignature','bossImpact'):
            assert has(name), 'missing '+name
    if kind == 'cards':
        assert has('upgrade') and has('reroll') and has('mastery') and has('bomb')


def capture(browser, args, index, kind, member=None):
    stage = HORDE[member] if member else 2 + index*3 + OFFSET[kind]
    slug = 'cards' if kind=='cards' else WORLD[index]+'-'+kind
    if member:
        slug = 'rush-'+member
    target = MEDIA / (slug + '.json')
    if not args.probe and not args.force and target.exists():
        if all(target.with_suffix(ext).exists() for ext in ('.pcm','.mp4')):
            return
    # A partial encode, a failed assertion or a cancelled retake must not
    # replace the last good clip. Keep the ready flag (JSON) until validation.
    with TemporaryDirectory(dir=MEDIA,prefix=slug+'-') as scratch:
        record(browser,args,index,kind,stage,slug,Path(scratch)/target.name,member)
        if args.probe:
            probe=target.with_suffix('.probe.json')
            (Path(scratch)/target.name).replace(probe)
            return
        target.unlink(missing_ok=True)
        for ext in ('.mp4','.pcm','.json'):
            (Path(scratch)/target.name).with_suffix(ext).replace(target.with_suffix(ext))


def record(browser,args,index,kind,stage,slug,target,member=None):
    p = browser.new_page(viewport={'width':1280, 'height':720},
                         locale='pt-BR', device_scale_factor=1 if args.probe else args.density)
    errors=[]
    p.route_web_socket('**', lambda _:None)
    p.on('pageerror', lambda e:errors.append(str(e)[:220]))
    p.on('console', lambda m:errors.append(m.text[:230]) if m.type=='error'
         and '[vite]' not in m.text and 'WebSocket' not in m.text else None)
    p.on('response', lambda r:errors.append(str(r.status)+' '+r.url[:150]) if r.status>=400 else None)
    p.add_init_script(path=HERE/'clock.js')
    encoder=None
    start=time.perf_counter()
    print('>' ,slug,flush=True)
    try:
        p.goto(args.url, wait_until='domcontentloaded')
        p.wait_for_function('!!window.bombRiftDev', timeout=10000)
        script=HERE/('frenzy.js' if member else 'director.js')
        desc=p.evaluate(script.read_text(encoding='utf8'),dict(stage=stage,kind=kind,member=member))
        assert desc['world']==WORLD[index]
        session=p.context.new_cdp_session(p)
        if not args.probe:
            encoder=subprocess.Popen([
                'ffmpeg','-nostdin','-v','error','-y','-f','image2pipe','-framerate',str(FPS),
                '-vcodec','mjpeg','-i','pipe:0','-an','-vf',
                'scale=1280:720:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709',
                '-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
                '-vcodec','libx264','-crf',str(args.crf),'-preset','medium','-g',str(FPS*2),
                '-threads','4',str(target.with_suffix('.mp4'))],stdin=subprocess.PIPE)
        completed=False
        for frame in range(FPS*(25 if member else 19)):
            completed=p.evaluate('studio.step(2)')
            if encoder:
                params={'format':'jpeg','quality':97,'fromSurface':True,'optimizeForSpeed':False}
                data=session.send('Page.captureScreenshot',params)
                encoder.stdin.write(base64.b64decode(data['data']))
            if completed:
                break
        if encoder:
            encoder.stdin.close()
            assert encoder.wait()==0
        snap=p.evaluate('take.inspect()')
        pcm=p.evaluate('studio.audio()')
        meta=dict(**desc, actor=snap.get('actor'), spark=snap.get('spark'),
                  frames=frame+1, fps=FPS, duration=(frame+1)/FPS, peak=pcm['peak'],
                  density=snap['density'],msaa=snap['msaa'],log=snap['log'])
        assert completed, str(snap)[-580:]
        verify(kind,snap,pcm,errors)
        if not args.probe:
            sound=base64.b64decode(pcm['uri'].split(',')[1])
            size=(frame+1)*48000*4//FPS
            assert len(sound)>=size, 'Incomplete stereo recording'
            target.with_suffix('.pcm').write_bytes(sound[:size])
        target.write_text(json.dumps(meta,ensure_ascii=False,indent=2),encoding='utf8')
        print('OK',slug,frame+1,'frames',round(pcm['peak'],3),'peak',
              round(time.perf_counter()-start,1),'s',flush=True)
    except Exception:
        if encoder and encoder.poll() is None:
            encoder.kill()
            encoder.wait()
        p.screenshot(path=MEDIA/(slug+'-failure.png'))
        if errors:
            print('Browser errors',errors[:3])
        raise
    finally:
        p.close()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:5173/')
    parser.add_argument('--worlds',nargs='+',choices=WORLD,default=WORLD)
    parser.add_argument('--takes',nargs='+',choices=TAKES+('cards',),default=TAKES+('cards',))
    parser.add_argument('--horde',action='store_true',help='capture eight bestiary practices instead of guardian scenes')
    parser.add_argument('--members',nargs='+',choices=tuple(HORDE),default=tuple(HORDE))
    parser.add_argument('--crf',type=int,default=19)
    parser.add_argument('--density',type=float,default=1.5)
    parser.add_argument('--probe',action='store_true')
    parser.add_argument('--force',action='store_true')
    args=parser.parse_args()
    MEDIA.mkdir(exist_ok=True,parents=True)
    failed=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True,args=[
            '--mute-audio','--enable-unsafe-swiftshader','--force-device-scale-factor=1',
            '--disable-background-timer-throttling','--disable-renderer-backgrounding'])
        if args.horde:
            for member in args.members:
                try:
                    capture(browser,args,(HORDE[member]-1)//3,'frenzy',member)
                except Exception as e:
                    print('FAILED',member,repr(e)[:650],flush=True)
                    failed.append(member)
        for world in ([] if args.horde else args.worlds):
            for kind in args.takes:
                if kind=='cards' and world!=args.worlds[0]:
                    continue
                try:
                    capture(browser,args,WORLD.index(world),kind)
                except Exception as e:
                    print('FAILED',world,kind,repr(e)[:650],flush=True)
                    failed.append((world,kind))
        browser.close()
    if failed:
        raise SystemExit('Rejected: '+str(failed))


if __name__=='__main__':
    main()
