"""Browser smoke test. Run against local Vite, with a throwaway profile and no live ranking."""
from pathlib import Path
import sys
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:5173/'
assert urlparse(URL).hostname in ('localhost', '127.0.0.1')
OUT = Path(__file__).resolve().parents[1] / 'shots' / 'eco'
OUT.mkdir(parents=True, exist_ok=True)
BUTTON = 'button.camp-spirit'
HERO = '#hero-sprite[data-model="spark"] canvas'
COUNT = "bombRiftDev.memory.state.echoes.total"

def shot(p, name):
    p.screenshot(path=OUT/(name+'.jpg'), quality=94)

def check(p, code):
    return p.evaluate("()=>{const d=bombRiftDev,g=d.game,m=d.memory;"+code+"}")

def ready(p):
    p.wait_for_selector(HERO)
    p.wait_for_selector(BUTTON)
    p.wait_for_function('bombRiftDev.launch.campModel.echoes.elapsed>.75')

def point(p, selector, touch=False):
    # Moving targets must be reachable where they are actually drawn.
    center=p.locator(selector).first.evaluate("""el=>{
      const {x,y,width,height}=el.getBoundingClientRect();
      return [x+width*.5,y+height*.5];
    }""")
    if touch:
        p.touchscreen.tap(*center)
    else:
        p.mouse.click(*center)

def lifecycle(p):
    p.locator('.title-pick[data-action=refuge]').click()
    p.wait_for_selector(HERO)
    assert p.locator('.camp-spirit').count()==0
    check(p,"m.open();d.actions.start();g.player.ward=1;g.hurt(999,{pierce:true});d.pump()")
    assert check(p,"return g.active && !m.state.echoes.total")
    check(p,"d.actions.pause();d.actions.abandon()")
    assert check(p,"return g.phase==='dead' && !m.state.echoes.total")
    for i,kind in enumerate(('bomba','chao'),1):
        check(p,"d.actions.start();g.hurt(999,{pierce:true,de:{tipo:'"+kind+"'}});d.pump()")
        assert check(p,"return g.phase==='dead' && g.resultClaimed")
        p.locator('#modal-root [data-action=camp]').click()
        ready(p)
        p.wait_for_selector(BUTTON+f'[data-number="{i}"]')
        assert p.evaluate(COUNT)==i and p.locator(BUTTON).count()==i
        assert check(p,"return m.state.echoes.recent.at(-1).cause") == kind
        if i==1:
            point(p,BUTTON)
            p.wait_for_selector('#hero-thought[data-echo]')
            p.wait_for_selector(BUTTON+'[data-pose=welcome]')
            assert 'Eco 1' in p.locator('#hero-thought').text_content()
            shot(p,'first-death')
    p.reload()
    p.locator('.title-pick[data-action=refuge]').click()
    ready(p)
    assert p.evaluate(COUNT)==2 and p.locator(BUTTON).count()==2
    assert check(p,"return JSON.parse(localStorage.getItem('bomb-rift-song-v1')).echoes.total")==2
    p.locator('#hub [data-action=settings]').click()
    p.locator('#settings-language').select_option('en')
    p.locator('[data-setting=quality]').click()
    p.locator('[data-setting=motion]').click()
    p.locator('#modal-root .primary-button[data-action=close-modal]').click()
    p.wait_for_selector(BUTTON+'[aria-label^="Echo 2"]')
    p.wait_for_function('bombRiftDev.launch.campModel.echoes.soft')
    before=p.locator(BUTTON).first.get_attribute('style')
    p.locator(BUTTON).first.focus()
    p.keyboard.press('Enter')
    p.wait_for_selector('#hero-thought[data-echo]')
    assert 'Echo 2 · Stage 01' in p.locator('#hero-thought').text_content()
    p.wait_for_timeout(500)
    assert before==p.locator(BUTTON).first.get_attribute('style')
    shot(p,'english-reduced')
    p.locator('#water').click()
    p.wait_for_selector('#hero[data-pose=water]')
    p.locator('#hero-interact').click()
    p.wait_for_selector('#hero[data-pose=birds]')
    assert not p.locator('#hero-thought[data-echo]').count()
    print('OK · two real deaths, abandonment, reload, keyboard, English, low quality, reduced motion, hero',flush=True)

def geometry(p):
    check(p,"""m.state.echoes={total:72,recent:m.state.echoes.recent};
      m.state.seals=['ruins','forge','abyss','garden','storm','frost'];
      m.state.crossed=true;m.save();d.launch.render()""")
    p.wait_for_selector('.lume-echo')
    assert not p.locator('#lume').count()
    p.evaluate("""async()=>{
      const {drawLeaders}=await import('/src/podium.js');
      window.board=()=>drawLeaders(document.querySelector('#hub'),Array.from({length:5},
        (_,i)=>({playerId:'visitor'+i,name:'Guest '+i,score:1000-i})));
      board();
    }""")
    for w,h in [(1440,810),(1051,670),(1024,768),(844,390),(821,462),(390,844),(420,700),(320,568),(768,1024)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_function('''()=>{
          const e=bombRiftDev.launch.campModel.echoes;
          return !e.needsLayout() && e.width===document.querySelector('#hub').clientWidth;
        }''')
        actors=p.evaluate("""()=>{
          const hero=document.querySelector('#hero').clientWidth;
          return [...document.querySelectorAll('button.camp-spirit')].map(el=>{
            const r=el.getBoundingClientRect(),c=el.querySelector('canvas');
            const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
            return {id:el.dataset.number,pose:el.dataset.pose,size:c.clientHeight/(4*hero),
              pixels:c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(n=>n>150),
              target:hit===el,blocked:hit?.className||hit?.id};
          });
        }""")
        assert len(actors)==(4 if w>=1000 else 3),(w,actors)
        assert len({a['id'] for a in actors})==len(actors)
        assert all(a['size']<=.44 and a['pixels'] and a['target'] for a in actors),(w,actors)
        assert p.evaluate("""()=>{
          const signs=[...document.querySelectorAll('#hub .leaders, #hub .haven-sign')].map(el=>el.getBoundingClientRect());
          return signs.every((a,i)=>signs.slice(i+1).every(b=>
            a.top>=b.bottom || b.top>=a.bottom || a.left>=b.right || b.left>=a.right));
        }"""),w
        shot(p,'board-'+str(w))
        point(p,BUTTON,True)
        p.wait_for_selector('#hero-thought[data-echo]')
    check(p,"""m.state.endings=['duet'];m.state.victories=2;m.state.encoreWins=1;
      m.save();d.launch.render();board()""")
    p.wait_for_selector('#lume')
    assert not p.locator('.lume-echo').count()
    for target,chapter in [('#song-table','third'),('#lume','coffee')]:
        p.locator(target).tap()
        p.wait_for_selector('[data-chapter="'+chapter+'"] .reel')
        p.locator('[data-song=skip]').click()
        p.wait_for_selector('#lume')
    assert p.evaluate(COUNT)==72
    print('OK · leaderboard, rotation, sizes, touch, Lume, third cup, coffee',flush=True)

def main():
    with sync_playwright() as sw:
        b=sw.chromium.launch(channel='chrome',args=['--mute-audio','--enable-unsafe-swiftshader'])
        ctx=b.new_context(viewport={'width':1440,'height':810},locale='pt-BR',has_touch=True)
        ctx.route('**/api/**',lambda r:r.fulfill(json={'available':False,'rows':[]}))
        p=ctx.new_page()
        p.set_default_timeout(13000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
        try:
            p.goto(URL,wait_until='domcontentloaded')
            lifecycle(p)
            geometry(p)
            assert not errors,errors
        except Exception:
            shot(p,'failed')
            print('Errors',errors,flush=True)
            raise
        finally:
            b.close()

if __name__=='__main__':
    main()
