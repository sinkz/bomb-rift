"""Visual and interaction smoke test. Python Playwright with Chrome installed.
python lab/qa/gallery.py [--dev] [--screens]
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
screens = '--screens' in sys.argv
dev = '--dev' in sys.argv
url = ('http://127.0.0.1:5173/GUARDIOES-LAB.html' if dev else
       (ROOT / 'standalone/MODELOS-3D.html').as_uri())
out = ROOT / 'shots/cpp26' / ('browser' if dev else 'portable')
out.mkdir(exist_ok=True, parents=True)
names = ['Mórthos', 'Vulkar', 'Nyxara', 'Briarok', 'Fulgra', 'Nivor']
errors, requests = [], []


def wait():
    page.evaluate('''() => new Promise(ok => requestAnimationFrame(() =>
                     requestAnimationFrame(() => requestAnimationFrame(() => ok(true)))) )''')


def seek(t):
    page.locator('#seek').evaluate("""(el,v) => {
        el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));
    }""", t)
    wait()


def capture(label):
    page.screenshot(path=out/(label+'.png'))


def snapshot(key):
    page.locator('#roster button').nth(key).click()
    page.wait_for_function("n=>document.querySelector('h1').textContent===n", arg=names[key])
    page.wait_for_function("()=>document.querySelectorAll('#stage[aria-busy=true]').length===0")
    wait()
    assert all(x == '' for x in page.locator('.status').all_text_contents())
    assert page.locator('#pane-a select').input_value() == 'cpp'
    assert page.locator('#pane-b select').input_value() == 'js'


def inspect_size(w, h):
    page.set_viewport_size({'width': w, 'height': h})
    wait()
    hidden = page.evaluate('''() => {
      const items=Array.from(document.querySelectorAll('button,select,#seek,#name,#epithet')).filter(e=>!e.closest('dialog'));
      const off=[];
      for(const el of items){
        const r=el.getBoundingClientRect();
        if(r.width<1||r.height<1)continue;
        if(r.left<-.9||r.top<-.9||r.right>innerWidth+.9||r.bottom>innerHeight+.9){
          off.push(el.id||el.innerText||el.className);continue;
        }
        const cover=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        if(el.matches('button,select,input')&&cover&&!el.contains(cover))off.push((el.id||el.className)+' under '+(cover.id||cover.className));
      }
      return off;
    }''')
    if hidden:
        errors.append(f'{w}x{h} clipped controls {hidden}')
    if screens:
        capture(f'size-{w}-{h}')


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True,
                                 args=['--mute-audio', '--enable-unsafe-swiftshader'])
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, accept_downloads=True)
    if not dev:
        ctx.set_offline(True)
    page = ctx.new_page()
    page.add_init_script("""window.audioChecks=[];
        const start=AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start=function(...args){
          const data=this.buffer.getChannelData(0);
          audioChecks.push({duration:this.buffer.duration,signal:data.some(n=>Math.abs(n)>.06)});
          return start.apply(this,args);
        };""")
    if dev:
        page.route_web_socket('**', lambda _: None)
    page.on('pageerror', lambda e: errors.append(str(e)[:320]))
    page.on('console', lambda m: errors.append(m.text[:380]) if m.type == 'error' else None)
    page.on('request', lambda r: requests.append(r.url[:132]) if r.url.startswith(('http:', 'https:')) else None)
    page.goto(url+'?pausa=1')
    page.wait_for_function("()=>!!document.querySelector('#time').textContent")
    assert page.locator('#play').get_attribute('aria-label') == 'Reproduzir'
    assert page.locator('#sound').get_attribute('aria-pressed') == 'false'
    for key in [2, 0, 1, 3, 4, 5]:
        snapshot(key)
        seek(.182)
        if screens:
            capture(f'pair-{key}')
        previous = page.evaluate("audioChecks.length")
        page.locator('#sound').click()
        page.wait_for_function("i=>audioChecks.length>i", arg=previous)
        audio = page.evaluate("audioChecks.at(-1)")
        assert audio['signal'] and abs(audio['duration'] - 960/[120,150,132,144,160,128][key]) < .001
        page.locator('#sound').click()
        seek(.182)
        page.locator('#hands').click()
        wait()
        assert page.locator('#hands').get_attribute('data-hand') == '1'
        if screens:
            capture(f'left-{key}')
        page.locator('#hands').click()
        wait()
        if screens:
            capture(f'right-{key}')
        page.locator('#hands').click()
        for mode in range(10):
            page.locator('#modes button').nth(mode).click()
            seek(.55 if mode != 0 else .06)
            if mode in (8,9):
                if mode==8:
                    page.keyboard.press('Shift+ArrowRight')
                    wait()
                    assert abs(float(page.locator('#seek').input_value())-.625)<.0001
                    for hand in ('1','2',None):
                        page.locator('#hands').click()
                        wait()
                        assert page.locator('#hands').get_attribute('data-hand')==hand
                previous=page.evaluate('audioChecks.length')
                seek(0)
                page.locator('#sound').click()
                page.wait_for_function('i=>audioChecks.length>i',arg=previous)
                audio=page.evaluate('audioChecks.at(-1)')
                assert audio['signal'] and abs(audio['duration']-(1.6 if mode==8 else 3.2))<.001
                page.locator('#sound').click()
                seek(.625 if mode==8 else .51)
            if screens and mode in (0, 3, 8, 9):
                capture(f'motion-{key}-{mode}')
        page.locator('#modes [data-clip=Solo]').click()
        seek(.55)
        page.locator('#pane-b select').select_option('old')
        assert page.locator('#modes [data-clip=Strike]').is_disabled()
        assert page.locator('#modes [data-clip=Escape]').is_disabled()
        page.wait_for_function("()=>!document.querySelector('#stage[aria-busy=true]')")
        wait()
        if screens:
            capture(f'old-{key}')
        page.locator('#pane-b select').select_option('js')
        wait()
        print(names[key], 'ten clips, both hands, reference, contact and farewell', flush=True)
    snapshot(2)
    page.locator('#pane-b .expand').click()
    wait()
    assert page.locator('#pane-a').is_hidden()
    for kind in ('cpp','old','js'):
        page.locator('#pane-b select').select_option(kind)
        page.wait_for_function("()=>!document.querySelector('#stage[aria-busy=true]')")
        wait()
    page.keyboard.press('Escape')
    assert page.locator('#pane-a').is_visible()
    page.locator('#pane-a select').select_option('cpp')
    page.locator('#pane-b select').select_option('js')
    seek(0)
    page.keyboard.press('Shift+ArrowRight')
    wait()
    assert abs(float(page.locator('#seek').input_value()) - 2/64) < .0001
    page.keyboard.press('Shift+ArrowLeft')
    wait()
    assert float(page.locator('#seek').input_value()) == 0
    seek(.55)
    page.keyboard.press('0')
    page.keyboard.press('g')
    assert page.locator('#turn').get_attribute('aria-pressed') == 'true'
    page.mouse.move(240, 294)
    page.mouse.down()
    page.mouse.move(305, 322, steps=4)
    page.mouse.up()
    page.mouse.wheel(0, -120)
    assert page.locator('#turn').get_attribute('aria-pressed') == 'false'
    page.locator('#quarter').click()
    page.locator('#reset').click()
    page.locator('#next').click()
    wait()
    seconds = float(page.locator('#seek').input_value())
    page.keyboard.press('ArrowLeft')
    wait()
    assert abs((seconds - float(page.locator('#seek').input_value())) * 960 / 132 - 1/60) < .0001
    page.locator('#speed').select_option('0.5')
    page.locator('#sound').click()
    page.wait_for_timeout(600)
    wait()
    assert float(page.locator('#seek').input_value()) > seconds
    assert page.locator('#sound').get_attribute('aria-pressed') == 'true'
    page.locator('#sound').click()
    page.keyboard.press('Space')
    wait()
    assert page.locator('#play').get_attribute('aria-label') == 'Reproduzir'
    page.locator('#loop').click()
    page.locator('#speed').select_option('2')
    seek(.985)
    page.locator('#play').click()
    page.wait_for_function("()=>document.querySelector('#play').getAttribute('aria-label')==='Reproduzir'")
    assert float(page.locator('#seek').input_value()) == 1
    page.locator('#loop').click()
    seek(.5)
    for i in ['a', 'b']:
        with page.expect_download() as item:
            page.locator('#pane-'+i+' .download').click()
        download = item.value
        target = out/download.suggested_filename
        download.save_as(target)
        assert target.read_bytes()[:4] == b'glTF'
        print('Downloaded', target.name, target.stat().st_size, flush=True)
    page.locator('#help').click()
    assert page.locator('#manual').is_visible()
    page.keyboard.press('Escape')
    assert page.locator('#manual').is_hidden()
    page.keyboard.press('4')
    for w,h in [(1280,720),(2560,1080),(960,540),(865,768),(768,1024),(844,390),(667,375),(390,844),
                (360,740),(320,568),(1080,2340),(1536,864)]:
        inspect_size(w,h)
    print('Checked 18 audio cues, seeking by note, orbit, zoom, isolation and 12 viewports.')
    if not dev:
        assert not requests, requests
        print('No HTTP requests in the offline gallery.')
    browser.close()
if errors:
    raise AssertionError(list(dict.fromkeys(errors))[:20])
