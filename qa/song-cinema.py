"""Offline acceptance tests. Run npm run song:cinema first. Requires Python Playwright and Chrome."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FILE = ROOT / 'shots/cancao/TODAS-AS-CENAS.html'
OUT = ROOT / 'shots/cinema'
OUT.mkdir(exist_ok=True)
parser = argparse.ArgumentParser()
parser.add_argument('--play', choices=['story', 'cast'], help='Watch a queue in real time, without skipping.')
parser.add_argument('--lang', choices=['pt', 'en'], default='pt')
parser.add_argument('--flat', action='store_true', help='Verify the silent, WebGL-free alternative.')
args = parser.parse_args()

# Count real, decoded recordings only. Oscillators and synthesized percussion
# must not be mistaken for working dialogue. No test API in the actual file.
observer = r"""
{
  const m=window.report={played:[], order:[], cut:[], errors:[], storage:[]};
  for (const method of ['getItem','setItem','removeItem','clear']) {
    const call=Storage.prototype[method];
    Storage.prototype[method]=function(...args) {m.storage.push([method,args[0]]);return call.apply(this,args)};
  }
  const voices=new WeakSet();
  const decode=AudioContext.prototype.decodeAudioData;
  AudioContext.prototype.decodeAudioData=async function(...args) {
    try {const audio=await decode.apply(this,args);voices.add(audio);return audio}
    catch(error){m.errors.push(error.message);throw error}
  };
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(when,offset,...rest){
    if (voices.has(this.buffer)) {
      const caption=document.querySelector('#song-stage:not([hidden]) .reel-caption p, #encounter-intro:not([hidden]) #rival-line');
      const line=caption?.textContent;
      m.played.push(line);
      const end=(when||this.context.currentTime)+this.buffer.duration-(offset||0);
      this.addEventListener('ended',()=>{if(this.context.currentTime<end-.045)m.cut.push(line)});
    }
    return start.call(this,when,offset,...rest);
  };
  const mark=()=>{
    const name=document.querySelector('#song-stage:not([hidden])')?.dataset.chapter ||
      document.querySelector('#encounter-intro:not([hidden])')?.dataset.clip;
    if (name && m.order.at(-1)!==name)m.order.push(name);
  };
  new MutationObserver(mark).observe(document,{subtree:true,attributes:true,attributeFilter:['data-chapter','data-clip','hidden']});
}
"""

def click(selector):
    page.locator(selector).first.click()

def shot(name):
    page.screenshot(path=OUT / f'{name}.jpg', quality=92)

def wait(selector):
    return page.wait_for_selector(selector, state='visible')

def watch_all():
    cast = args.play == 'cast'
    if cast:
        click('nav [data-tab="cast"]')
    else:
        click('[data-op=index]')
        click('[data-op=script]')
        text = page.locator('.transcript p').evaluate_all("els=>els.map(e=>e.lastChild.textContent)")
        assert len(text) == 54
        page.keyboard.press('Escape')
    click('.feature [data-op=all]')
    target = '#encounter-intro' if cast else '#song-stage'
    wait(target)
    page.wait_for_timeout(1200)
    shot(args.play + '-' + args.lang)
    page.wait_for_selector(target+'[hidden]', state='attached', timeout=480000)
    page.wait_for_timeout(200)
    data = page.evaluate('report')
    print('Queue', args.play, args.lang, len(data['order']), data['order'], flush=True)
    print('Voices', len(data['played']), 'cut short', data['cut'], flush=True)
    assert len(data['order']) == len(set(data['order'])) == (60 if cast else 19), data
    assert len(data['played']) == (60 if cast else 54) and all(data['played']), data
    assert not data['cut'], data
    if not cast:
        assert data['played'] == text, 'Mismatch between the spoken sequence and the script'
        wait('[data-panel=end][open]')
    return data

def controls():
    def op(name):
        click(f'[data-op="{name}"]:visible')

    def song(name):
        click(f'[data-song="{name}"]')

    def film(name):
        wait(f'#song-stage[data-chapter="{name}"]:not([hidden])')

    def fork(name):
        if not page.locator('#library[open]').count():
            op('index')
        op('forks')
        click(f'[data-fork="{name}"]')

    def resize(w,h):
        page.set_viewport_size({'width':w,'height':h})

    def end():
        wait('[data-panel=end][open]')
        op('dismiss')

    def esc():
        page.keyboard.press('Escape')

    prefix = 'flat' if args.flat else args.lang
    assert page.locator('.story-tile').count() == 19
    shot(prefix+'-cover')
    op('right')
    page.wait_for_timeout(640)
    assert page.locator('.strip').evaluate('el=>el.scrollLeft>20')
    op('left')
    op('all')
    film('opening')
    page.wait_for_timeout(480)
    song('pause')
    wait('.on-hold')
    page.keyboard.press('ArrowRight')
    wait('.reel[data-art=duet]')
    page.keyboard.press('ArrowLeft')
    wait('.reel[data-model=box]')
    song('pause')
    page.keyboard.press('m')
    page.keyboard.press('m')
    song('skip')
    film('ruins')
    op('previous')
    film('opening')
    op('exit')
    op('index')
    assert page.locator('.chapters [data-watch]').count() == 19
    op('script')
    assert page.locator('.transcript p').count() == 54
    click('.transcript [data-watch=abyss]')
    film('abyss')
    model = '.reel-mechanism.no-webgl' if args.flat else '.reel-mechanism:not(.waiting):not(.no-webgl) canvas'
    wait(model)
    esc()
    wait('#library[data-panel=script][open]')
    esc()

    # The path skips battles, including the chase and all rematches.
    op('path')
    for name in ['opening','ruins','forge','abyss']:
        film(name)
        song('skip')
    wait('.coda-tune')
    song('tune-lume')
    for name in ['garden','storm','frost']:
        film(name)
        song('skip')
    wait('.coda-gate')
    song('tune')
    song('tune-spark')
    wait('.coda-gate')
    page.wait_for_timeout(430)
    shot(prefix+'-gate')
    song('cycle')
    film('cycle')
    song('skip')
    end()
    fork('gate')
    song('cross')
    film('crossing')
    song('skip')
    film('cadence')
    song('skip')
    wait('.coda-cadence')
    song('quiet')
    film('quiet')
    song('skip')
    end()
    resize(390,844)
    fork('decision')
    page.wait_for_timeout(440)
    shot(prefix+'-decision')
    song('call')
    film('duet')
    song('skip')
    wait('.song-call')
    box = page.locator('.call-model').bounding_box()
    x,y = box['x']+box['width']/2, box['y']+box['height']/2
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+65,y,steps=5)
    page.mouse.up()
    assert not page.locator('.call-model[data-taps]').count(), 'Drag counted as a note'
    page.mouse.click(x,y)
    wait('.call-model[data-taps="1"]')
    song('tap')
    wait('.call-model[data-taps=reply]')
    shot(prefix+'-reply')
    film('duet')
    assert page.locator('.reel-frames i').count()==3
    song('skip')
    film('coffee')
    song('skip')
    wait('.coda-encore')
    song('hard')
    film('encore')
    song('skip')
    film('third')
    song('skip')
    wait('#library[data-panel=end][open]')
    page.wait_for_timeout(300)
    shot(prefix+'-end')
    end()
    print('All three endings, tune, two taps, coffee and encore OK.',flush=True)

    click('nav [data-tab=cast]')
    click('[data-actor="1"]')
    op('actor')
    click('[data-person="5"]')
    assert page.locator('[data-line]').count() == 7
    click('[data-line="exit-08"]')
    wait('[data-clip=exit-08]')
    page.wait_for_timeout(750)
    shot(prefix+'-retreat')
    op('pause')
    wait('.frozen')
    op('pause')
    op('restart')
    op('next')
    wait('#library[open]')
    click('[data-line="r5-3"]')
    wait('#encounter-intro[data-clip="r5-3"]')
    esc()
    esc()
    resize(844,390)
    op('all')
    wait('#encounter-intro[data-clip="01"]')
    op('next')
    wait('#encounter-intro[data-clip="r0-0"]')
    op('previous')
    wait('#encounter-intro[data-clip="01"]')
    op('exit')
    print('Rival selector, rematch, retreat, pause, replay and navigation OK.',flush=True)

    # Reduced motion keeps every echo touchable, including after reflow.
    page.emulate_media(reduced_motion='reduce')
    click('nav [data-tab="echoes"]')
    wait('[data-echo]')
    page.wait_for_timeout(200)
    for w,h in [(1440,810),(390,844),(844,390),(320,568)]:
        resize(w,h)
        page.wait_for_timeout(220)
        n = page.locator('[data-echo]').count()
        assert n == (4 if args.flat or w==1440 else 3), (w,n)
        for index in range(n):
            click(f'[data-echo="{index}"]')
            wait('.greeting b')
        shot(f'{prefix}-hub{w}')
    op('lore')
    assert page.locator('.lore article').count()==3
    click('.lore [data-watch=storm]')
    film('storm')
    esc()
    wait('[data-panel=lore][open]')
    esc()
    click('[data-lang="pt"]' if args.lang=='en' else '[data-lang="en"]')
    wait('[data-echo]')
    click('[data-echo="0"]')
    assert page.locator('.greeting b').inner_text().startswith('Eco ' if args.lang=='en' else 'Echo ')
    print('Interactive echo history, companion notes, mobile layouts and locale switch OK.',flush=True)
    return page.evaluate('report')

with sync_playwright() as pw:
    flags = ['--mute-audio','--enable-unsafe-swiftshader','--disable-background-timer-throttling']
    if args.flat:
        flags.append('--disable-webgl')
    browser = pw.chromium.launch(channel='chrome',args=flags)
    ctx = browser.new_context(viewport={'width':1280,'height':720}, offline=True, locale='en-US')
    page = ctx.new_page()
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda e:errors.append(str(e)[:300]))
    page.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' and not (args.flat and 'WebGL' in m.text) else None)
    page.on('request',lambda r:errors.append('External request: '+r.url[:60]) if r.url.startswith(('https:','http:')) else None)
    page.add_init_script(observer)
    if args.flat:
        page.add_init_script('window.AudioContext=undefined; window.webkitAudioContext=undefined;')
    page.goto(FILE.as_uri())
    wait('.feature')
    assert page.locator('html').get_attribute('lang') == 'pt-BR'
    if args.lang=='en':
        click('[data-lang=en]')
    result = watch_all() if args.play else controls()
    assert not errors, errors
    assert not result['errors'] and not result['storage'], result
    print('Offline OK. No network, storage access or decoding errors.',flush=True)
    browser.close()
