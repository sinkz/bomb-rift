"""Smoke test the private single-file review. Requires Chrome and Python Playwright.
Run npm run song:review first. All browser state is temporary.
"""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parents[1]/'shots'/'cancao'
URL = (OUT/'ENSAIO.html').as_uri()
# Use a real browser storage object through a separate reference to verify
# that neither production key is read, overwritten or deleted by the demo.
GUARD = """
window.originalSave=localStorage;
if(!originalSave.length){
  originalSave.setItem('bomb-rift-song-v1','story sentinel');
  originalSave.setItem('bomb-rift-v1','campaign sentinel');
}
"""
UNCHANGED = """
originalSave!==localStorage && originalSave.length===2 &&
originalSave.getItem('bomb-rift-song-v1')==='story sentinel' &&
originalSave.getItem('bomb-rift-v1')==='campaign sentinel'
"""

def capture(p, name):
    p.wait_for_timeout(500)
    p.screenshot(path=OUT/(name+'.jpg'), type='jpeg', quality=91)

def booth(p, width):
    p.locator('#check-voices').click()
    capture(p,'clips-'+str(width))
    assert p.locator('#check-cast button').count()==13
    assert 'sobrancelha' in p.locator('blockquote').text_content()
    p.locator('#check-lang').click()
    assert 'eyebrows' in p.locator('blockquote').text_content()
    p.locator('#check-cast button').last.click()
    p.locator('#check-clips button').last.click()
    assert 'blew yourself up' in p.locator('blockquote').text_content()
    capture(p,'clips-zero-'+str(width))
    p.locator('#check-exit').click()
    if width==1440:
        # Exercise every button and decode exactly the take played by it.
        total=p.evaluate("""async()=>{
          const audio = new OfflineAudioContext(1,44100,44100);
          const unique = new Set();
          let src;
          const capture=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(){src=this.src;return Promise.resolve()};
          try {
            document.querySelector('#check-voices').click();
            for(let lang=0;lang<2;lang++){
              document.querySelector('#check-lang').click();
              for(const actor of document.querySelectorAll('#check-cast button')){
                actor.click();
                for(const button of document.querySelectorAll('#check-clips button')){
                  src=null;
                  button.click();
                  if(!src?.startsWith('data:audio/mpeg;')||unique.has(src)) throw Error('Missing or duplicate take');
                  const buffer=await audio.decodeAudioData(await (await fetch(src)).arrayBuffer());
                  if(buffer.duration<0.25)throw Error('Truncated clip');
                  unique.add(src);
                }
              }
            }
          } finally {
            HTMLMediaElement.prototype.play=capture;
            document.querySelector('#check-exit').click();
          }
          return unique.size;
        }""")
        assert total==80,total
        print('Decoded',total,'unique PT + EN taunts',flush=True)

def run(b,w,h,modes):
    errors=[]
    ctx=b.new_context(viewport={'width':w,'height':h},locale='pt-BR',has_touch=w<900)
    ctx.add_init_script(GUARD)
    def block(route):
        errors.append('unexpected network '+route.request.url[:140])
        route.abort()
    ctx.route('http://**/*',block)
    ctx.route('https://**/*',block)
    p=ctx.new_page()
    p.set_default_timeout(30000)
    p.on('pageerror',lambda e:errors.append(str(e)[:300]))
    p.on('console',lambda msg:errors.append(msg.text[:300]) if msg.type=='error' else None)
    try:
        p.goto(URL,wait_until='commit')
        p.wait_for_selector('#soundcheck')
        capture(p,'review-'+str(w))
        booth(p,w)
        for i,mode in enumerate(modes):
            if i:
                p.reload(wait_until='commit')
                p.wait_for_selector('#soundcheck')
            assert p.evaluate(UNCHANGED) and p.evaluate("!localStorage.getItem('bomb-rift-song-v1')")
            p.locator('[data-play="'+mode+'"]').click()
            p.wait_for_function('!!window.bombRift')
            if mode=='home':
                p.wait_for_selector('#lume[data-action=coffee]')
                p.wait_for_selector('#song-table')
            elif mode=='echoes':
                p.wait_for_selector('button.camp-spirit[data-number="7"]')
                assert p.locator('button.camp-spirit').count()==(4 if w>900 else 3)
                p.locator('button.camp-spirit').first.focus()
                p.keyboard.press('Enter')
                p.wait_for_selector('#hero-thought[data-echo]')
                assert 'Eco 7' in p.locator('#hero-thought').text_content()
            elif mode=='memories':
                p.wait_for_selector('#song-stage[data-page=book] [aria-pressed=true][data-value=ruins]')
            else:
                chapter=dict(opening='opening',rematch='rematchBomb',duel='crossing',key='cadence')[mode]
                p.wait_for_selector('#song-stage[data-chapter="'+chapter+'"] .reel')
            capture(p,'review-'+mode+str(w))
            if mode=='duel':
                p.locator('[data-song=skip]').click()
                p.wait_for_function('bombRift.snapshot().totalTime>1.4')
                assert p.evaluate("bombRift.snapshot().boss.variant==='zero'")
                capture(p,'offduel-'+str(w))
            if mode=='home':
                button=p.locator('#song-table')
                if w<900: button.tap()
                else: button.click()
                p.wait_for_selector('[data-chapter=third] .reel')
                p.locator('[data-song=skip]').click()
                p.locator('#lume').click()
                p.wait_for_selector('[data-chapter=coffee] .reel')
            assert p.evaluate(UNCHANGED)
            assert not errors,errors
            print('OK',w,h,mode,flush=True)
        p.goto((OUT/'ECOS.html').as_uri(),wait_until='commit')
        p.wait_for_selector('button.camp-spirit[data-number="7"]')
        assert p.evaluate(UNCHANGED) and not errors,errors
    except Exception:
        capture(p,'failed-review-'+str(w))
        print('Errors',errors,flush=True)
        raise
    finally:
        ctx.close()

def screening(b):
    errors=[]
    ctx=b.new_context(locale='pt-BR')
    p=ctx.new_page()
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda req:errors.append(req.url[:150]) if req.url.startswith('http') else None)
    p.goto((OUT/'ESTREIA.html').as_uri(),wait_until='domcontentloaded')
    assert p.locator('nav a').evaluate_all('(links)=>links.map(a=>a.getAttribute("href"))')==['ENSAIO.html','BOMB-RIFT-3.html']
    for w,h in [(1440,810),(390,844),(844,390),(320,568)]:
        p.set_viewport_size({'width':w,'height':h})
        capture(p,'screening-'+str(w))
        assert p.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
    p.set_viewport_size({'width':1366,'height':768})
    for i,name in enumerate(['PROLOGO','RIVAIS','REVANCHE']):
        p.locator('.track').nth(i).click()
        assert p.locator('a[download]').get_attribute('href')==name+'.mp4'
        p.locator('.cover').click()
        p.wait_for_function('document.querySelector("video").currentTime>.4')
        info=p.locator('video').evaluate('(v)=>[v.videoWidth,v.videoHeight,v.duration]')
        assert info[:2]==[1920,1080] and info[2]>20
        p.locator('video').evaluate('v=>{v.currentTime=v.duration-.18;}')
        p.wait_for_selector('.cover:visible')
        print('Playback OK',name,info)
    assert not errors,errors
    ctx.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=['--mute-audio','--enable-unsafe-swiftshader'])
        if '--screening' in sys.argv:
            screening(b)
        else:
            run(b,1440,810,['opening','memories','rematch','key','home','duel','echoes'])
            run(b,390,844,['duel','home','echoes'])
            run(b,844,390,['home','echoes'])
        b.close()
