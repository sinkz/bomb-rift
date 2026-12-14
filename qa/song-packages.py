"""Local smoke test of both release ZIPs and file://. No real SDK, score posts or account."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import gzip
import json
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'shots'/'cancao'
SEALS=['ruins','forge','abyss','garden','storm','frost']
INSTRUMENTS=['bell','guitar','harp','drum','disc','organ']
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def copyfile(self,*args):
        try:return super().copyfile(*args)
        except (ConnectionAbortedError,ConnectionResetError,BrokenPipeError):pass

def unpack(mode,folder):
    with ZipFile(ROOT/'dist-portals'/('bomb-rift-'+mode+'.zip')) as z:
        assert z.testzip() is None
        names=z.namelist()
        assert len(names)<=1000 and sum(x.file_size for x in z.infolist())<=50000000
        assert all('\\' not in name and not name.startswith('/') and '..' not in name.split('/') for name in names)
        rigs=[name for name in names if name.endswith('.rig')]
        assert len(rigs)==12+len(INSTRUMENTS)
        assert set(INSTRUMENTS).issubset({Path(r).stem.split('-')[0] for r in rigs})
        for name in rigs:
            model=Path(name).stem.split('-')[0]+'.glb'
            source=next(s for s in (ROOT/'lab/models'/model,ROOT/'src/assets/cast'/model,ROOT/'src/assets/recital'/model) if s.is_file())
            assert gzip.decompress(z.read(name))==source.read_bytes(),model
        z.extractall(folder/'embed/212/bomb-rift')

def smoke(b,mode,width,height,locale,sdk=None):
    errors=[];assets=[];urls=[]
    def intercept(route):
        u=route.request.url
        if 'sdk.crazygames.com' in u and mode=='crazygames':
            if sdk=='blocked':return route.abort()
            return route.fulfill(content_type='text/javascript',body="""window.signals=[];
              window.CrazyGames={SDK:{init:async()=>{},environment:'crazygames',user:{systemInfo:{locale:'en-US'}},
              game:{gameplayStart(){signals.push('start')},gameplayStop(){signals.push('stop')}}}}""")
        if '/api/' in u:
            urls.append(u)
            return route.fulfill(json={'available':False,'rows':[]})
        if u.startswith(('http://localhost:','http://127.0.0.1:','file:','data:','blob:')):return route.continue_()
        errors.append(u[:110])
        return route.abort()
    with TemporaryDirectory() as tmp:
        folder=Path(tmp)
        if mode in ['itch','crazygames']:
            unpack(mode,folder)
        server=ThreadingHTTPServer(('127.0.0.1',0),lambda *a,**kw:Handler(*a,directory=ROOT/'dist-cloudflare' if mode=='pages' else folder,**kw))
        Thread(target=server.serve_forever,daemon=True).start()
        host='http://127.0.0.1:'+str(server.server_port)
        iframe=mode in ['itch','crazygames']
        if iframe:
            path=host+'/embed/212/bomb-rift/index.html'
            (folder/'start.html').write_text('<style>*{border:none;margin:0}</style><iframe src="'+path+'" allow="fullscreen; autoplay" width="'+str(width)+'" height="'+str(height)+'" sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-forms"></iframe>')
            url='http://localhost:'+str(server.server_port)+'/start.html'
        else:url=(OUT/'BOMB-RIFT-3.html').as_uri() if mode=='offline' else host+'/'
        ctx=b.new_context(viewport={'width':width,'height':height},locale=locale,has_touch=width<600)
        ctx.route('**/*',intercept)
        p=ctx.new_page();p.set_default_timeout(26000)
        p.on('pageerror',lambda e:errors.append(str(e)[:250]))
        p.on('console',lambda m:errors.append(m.text[:250]) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        p.on('response',lambda r:errors.append(r.url[:150]) if r.status>=400 else None)
        p.on('requestfinished',lambda r:assets.append(r.url.split('/')[-1]) if r.url.startswith('http') and '/assets/' in r.url else None)
        p.add_init_script("""window.decoded=[];
          const original=BaseAudioContext.prototype.decodeAudioData;
          BaseAudioContext.prototype.decodeAudioData=function(...a){
            const result=original.apply(this,a);
            result.then(b=>window.decoded.push(b.duration),e=>window.decoded.push(0));return result;
          }""")
        lang='en' if locale.startswith('en') or sdk=='mock' else 'pt-BR'
        try:
            p.goto(url,wait_until='domcontentloaded')
            f=p.frames[-1]
            f.wait_for_selector('.title-pick')
            assert not f.evaluate('!!window.bombRiftDev')
            f.wait_for_function("document.documentElement.lang==="+json.dumps(lang))
            assert f.locator('[data-action=fullscreen]:visible').count()==(0 if mode=='crazygames' else 1)
            f.locator('.title-pick[data-action=refuge]').click()
            f.wait_for_selector('#hero-sprite[data-model=spark] canvas')
            f.locator('#hub .next-run button').first.click()
            f.wait_for_selector('#song-stage[data-chapter=opening] .reel')
            f.locator('[data-song=next]').click()
            f.wait_for_function("decoded.some(n=>n>1 && n<6)")
            assert f.evaluate("bombRift.snapshot().totalTime===0 && !bombRift.snapshot().fatal")
            if sdk=='mock': assert f.evaluate("signals.length===0")
            f.wait_for_timeout(660)
            text=f.locator('.reel-caption p').text_content()
            assert ('Two taps' if lang=='en' else 'Duas batidas') in text,text
            p.screenshot(path=OUT/(mode+str(width)+'-reel.jpg'),quality=90)
            f.locator('[data-song=skip]').click()
            f.wait_for_function("bombRift.snapshot().phase==='playing' && bombRiftBosses().status==='ready'")
            assert f.evaluate("bombRiftBosses().playerModel==='spark'")
            if sdk=='mock':f.wait_for_function('signals.length===1')
            p.keyboard.press('p')
            f.wait_for_function("bombRift.snapshot().phase==='paused'")
            if sdk=='mock':f.wait_for_function("signals[1]==='stop'")
            p.keyboard.press('p')
            f.wait_for_function("bombRift.snapshot().phase==='playing'")
            if sdk=='mock':f.wait_for_function("signals.length===3")
            p.keyboard.press('p')
            f.locator('[data-action=abandon]').first.click()
            f.wait_for_selector('.expedition-result')
            if mode!='pages':
                assert f.locator('#result-publication').count()==0
                f.locator('.result-actions [data-action=ranking]').first.click()
                f.wait_for_selector('#global-ranking-body[data-scope=local][data-status=ready]')
                assert f.locator('[data-entry]').count()==1
            assert not f.evaluate("JSON.parse(localStorage.getItem('bomb-rift-song-v1'))?.echoes?.total")
            f.evaluate("v=>localStorage.setItem('bomb-rift-song-v1',JSON.stringify(v))",
                       dict(version=1,seals=SEALS,opened=True,echoes=dict(total=5,recent=[dict(stage=3,cause='solo',outfit='jade')])))
            p.reload(wait_until='domcontentloaded')
            f=p.frames[-1]
            f.wait_for_selector('.title-pick')
            f.locator('.title-pick[data-action=refuge]').click()
            f.wait_for_selector('#hero-sprite[data-model=spark] canvas')
            f.wait_for_selector('.lume-echo')
            assert f.locator('button.camp-spirit').count()==(4 if width>900 else 3)
            # The renderer can be ready before the camp painting in a cold iframe.
            f.evaluate("""async()=>{
              const background=getComputedStyle(document.querySelector('.haven-scene')).backgroundImage;
              const scene=new Image();
              scene.src=background.slice(5,-2);
              await Promise.all([scene.decode(),document.fonts.ready,...[...document.querySelectorAll('#hub img')].map(el=>el.decode())]);
            }""")
            visitor=f.locator('button.camp-spirit[data-number="5"]')
            visitor.focus()
            visitor.press('Enter')
            f.wait_for_selector('#hero-thought[data-echo]')
            assert ('Echo 5' if lang=='en' else 'Eco 5') in f.locator('#hero-thought').text_content()
            f.wait_for_selector('button.camp-spirit[data-number="5"][data-pose=welcome]')
            f.wait_for_timeout(450)
            p.screenshot(path=OUT/(mode+str(width)+'-echoes.jpg'),quality=90)
            f.locator('[data-action=song]').first.click()
            for world,model in zip(SEALS,INSTRUMENTS):
                f.locator(f'[data-song=select][data-value={world}]').click()
                f.locator(f'[data-song=watch][data-value={world}]').click()
                f.wait_for_selector(f'.reel[data-model={model}] .reel-mechanism:not(.waiting):not(.no-webgl) canvas')
                f.locator('[data-song=skip]').click()
            if iframe:
                assert set(INSTRUMENTS).issubset({a.split('-')[0] for a in assets if a.endswith('.rig')})
            f.locator('[data-song=gate]').click();f.locator('[data-song=cross]').click()
            f.wait_for_selector('[data-chapter=crossing]')
            f.locator('[data-song=skip]').click()
            f.wait_for_function("bombRift.snapshot().boss?.variant==='zero' && bombRift.snapshot().totalTime>1.4")
            p.screenshot(path=OUT/(mode+str(width)+'-mirror.jpg'),quality=90)
            assert f.evaluate('!bombRift.snapshot().fatal')
            assert not errors,errors
            if mode!='pages':assert not urls,urls
            if iframe:assert any(x.endswith('.rig') for x in assets)
            print('OK',mode,width,sdk,lang,'decode',text,'rigs',sum(x.endswith('.rig') for x in assets),'requests to API',len(urls),flush=True)
        except Exception:
            print('Error',mode,errors[:6],urls[:4],flush=True)
            p.screenshot(path=OUT/(mode+'-failed.jpg'))
            raise
        finally:
            ctx.close();server.shutdown();server.server_close()

if __name__=='__main__':
    with sync_playwright() as sw:
        b=sw.chromium.launch(channel='chrome',args=['--mute-audio','--enable-unsafe-swiftshader'])
        for case in [('itch',1366,768,'pt-BR'),('crazygames',821,462,'pt-BR','mock'),
                     ('crazygames',390,844,'en-US','blocked'),('pages',1440,810,'pt-BR'),('offline',1280,720,'pt-BR')]:
            smoke(b,*case)
        b.close()
