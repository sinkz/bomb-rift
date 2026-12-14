"""Offline instrument checks. Build song:cinema and song:stage before running."""
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT=Path(__file__).resolve().parents[1]/'shots/cancao'
KEYS=['morthos','vulkar','nyxara','briarok','fulgra','nivor']

def load_race(page):
    page.goto((OUT/'TODAS-AS-CENAS.html').as_uri())
    page.locator('.story-tile').first.wait_for()
    # Hold the first instrument request until after the user opens another
    # memory. Fail the next cold request once to verify replay recovers.
    page.evaluate("""()=>{
      const read=window.fetch.bind(window);
      let n=0;
      window.fetch=async(url,...rest)=>{
        if(String(url).startsWith('data:model/gltf-binary')) {
          n++;
          if(n===1) await new Promise(resolve=>{window.release=resolve});
          if(n===3) return new Response(null,{status:503});
        }
        return read(url,...rest);
      }
    }""")
    def open_scene(world):
        page.locator(f'.story-tile[data-watch="{world}"]').evaluate('b=>b.click()')
    def ready(model):
        page.locator(f'.reel[data-model={model}] .reel-mechanism:not(.waiting):not(.no-webgl) canvas').wait_for()
    open_scene('forge')
    page.locator('.reel-mechanism.waiting').wait_for()
    page.wait_for_timeout(420)
    assert page.locator('.reel-frames i').first.evaluate("e=>parseFloat(e.style.getPropertyValue('--fill'))") == 0
    page.keyboard.press('Escape')
    open_scene('abyss')
    ready('harp')
    page.wait_for_timeout(600)
    page.keyboard.press('p')
    page.locator('.reel.on-hold').wait_for()
    page.wait_for_timeout(200)
    before=page.screenshot()
    page.evaluate('release()')
    page.wait_for_timeout(380)
    assert page.screenshot()==before,'A late guitar replaced the paused harp'
    page.keyboard.press('Escape')
    open_scene('frost')
    page.locator('.reel-mechanism.no-webgl').wait_for()
    assert page.locator('.reel-art').evaluate("el=>getComputedStyle(el).filter")=='none'
    page.keyboard.press('Escape')
    open_scene('frost')
    ready('organ')
    page.keyboard.press('Escape')
    open_scene('forge')
    ready('guitar')
    print('Late load, pause, fallback and retry OK',flush=True)

def stage(page):
    page.add_init_script("""window.loops=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if (this.loop) loops.push(Math.abs(this.buffer.duration-this.loopEnd));
        return start.apply(this,args);
      }""")
    page.goto((OUT/'INSTRUMENTOS.html').as_uri()+'#nyxara')
    page.locator('[data-ready=nyxara]').wait_for()
    page.locator('[data-op=music]').click()
    for i,index in enumerate([2,1,0,3,4,5]):
        page.keyboard.press(str(index+1))
        page.locator('[data-ready='+KEYS[index]+']').wait_for()
        page.wait_for_selector('[data-op=music][aria-pressed=true]')
        for _ in range(100):
            if page.evaluate('loops.length')>i:break
            page.wait_for_timeout(50)
        assert page.evaluate('loops.length')==i+1
        assert page.locator('canvas:visible').count()==2
    assert page.evaluate('Math.max(...loops)')<1/22050
    page.keyboard.press('p')
    page.locator('input').fill('457')
    page.wait_for_timeout(150)
    assert page.locator('input').input_value()=='457'
    if page.locator('#before').is_visible():
        page.locator('#before').click()
        page.locator('#prior').wait_for()
        assert page.locator('#prior').evaluate('i=>i.naturalWidth>0')
        page.locator('#before').click()
    for w,h in [(320,568),(390,844),(844,390),(1366,768)]:
        page.set_viewport_size({'width':w,'height':h})
        assert page.evaluate("""()=>document.documentElement.scrollHeight<=innerHeight
          && document.documentElement.scrollWidth<=innerWidth &&
          [...document.querySelectorAll('canvas')].every(c=>c.clientWidth>0 && c.clientHeight>0)""")
    print('Six synchronized solos, both stages, scrub and mobile sizes OK',flush=True)

with sync_playwright() as sw:
    browser=sw.chromium.launch(channel='chrome',args=['--mute-audio','--enable-unsafe-swiftshader'])
    for check in [load_race,stage]:
        p=browser.new_page(offline=True,locale='pt-BR',reduced_motion='no-preference')
        p.set_default_timeout(11000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)[:300]))
        p.on('request',lambda r:errors.append(r.url[:90]) if r.url.startswith(('http:','https:')) else None)
        check(p)
        assert not errors,errors
        p.close()
    browser.close()
