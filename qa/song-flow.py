"""Exercise the live Vite director in a throwaway browser profile. No ranking traffic.
Run after npm run dev.  python qa/song-flow.py http://127.0.0.1:5173/
"""
from pathlib import Path
from urllib.parse import urlparse
import json
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:5173/'
assert urlparse(URL).hostname in ('localhost','127.0.0.1')
OUT = Path(__file__).resolve().parents[1] / 'shots' / 'cancao' / 'evidence'
OUT.mkdir(parents=True,exist_ok=True)
SEALS = ['ruins','forge','abyss','garden','storm','frost']

def record(p,name):
    p.screenshot(path=OUT/(name+'.jpg'),type='jpeg',quality=93)

def check(p,expr):
    return p.evaluate("()=>{const d=window.bombRiftDev,g=d.game,s=d.story,m=d.memory;"+expr+"}")

def action(p,name):
    check(p,"d.actions["+json.dumps(name)+"]()")

def button(p,name):
    p.locator('#song-stage [data-song="'+name+'"]').first.click()

def film(p,name):
    p.wait_for_selector('#song-stage[data-chapter="'+name+'"] .reel')

def scene(p,name):
    p.wait_for_selector('#song-stage[data-page="'+name+'"]:visible')
    p.wait_for_timeout(470)

def duel(p):
    # Fast-forward the horde and entrances only. Stage outcomes, the claim,
    # the intermission UI and everything in the director run as in release.
    check(p,"""
      g.totalTime=147;g.player.invincible=50;g.elapsed=119.99;
      g.tick(1/60);d.pump();
      for(let i=0;i<480 && !d.intro.active && g.phase==='transition';i++){g.tick(1/60);d.pump();}
    """)
    p.wait_for_selector('#encounter-intro:not([hidden])')
    assert check(p,'return d.intro.active && !s.active;')
    return p.locator('#rival-line').text_content()

def prologue(p):
    p.locator('.title-pick[data-action=atlas]').click()
    action(p,'start')
    film(p,'opening')
    assert check(p,"return !g.expedition && !d.memory.state.opened && document.querySelector('#app').inert")
    p.wait_for_timeout(800)
    record(p,'opening')
    p.keyboard.press('p')
    p.keyboard.press('ArrowRight')
    assert check(p,"return s.film.hold && s.film.index===1 && +getComputedStyle(s.film.caption).opacity===1")
    p.keyboard.press('p')
    p.wait_for_function("bombRiftDev.story.film?.voice?.source!=null")
    p.wait_for_timeout(350)
    record(p,'siblings')
    p.evaluate("window.dispatchEvent(new Event('blur'))")
    assert check(p,"return s.film.hold && !s.film.voice")
    p.keyboard.press('p')
    p.keyboard.press('Escape')
    assert check(p,"return g.active && m.state.opened && !s.active && !document.querySelector('#app').inert")

def campaign(p):
    prologue(p)
    first=duel(p)
    check(p,"d.intro.close();g.player.invincible=0;g.player.ward=0;g.hurt(1e4,{de:{tipo:'champion'}});d.pump()")
    assert check(p,"return d.modalType==='dead' && m.state.rivals[0].streak===1")
    action(p,'start')
    retry=duel(p)
    assert first!=retry
    t=check(p,'return g.totalTime')
    p.wait_for_function("!!bombRiftDev.intro.source")
    p.wait_for_timeout(400)
    assert check(p,"return g.totalTime")==t
    record(p,'rematch')
    print('Rival:',first,retry,flush=True)
    for n in range(1,19):
        if n>1:
            action(p,'world-map')
            assert check(p,"return d.atlas.selected") == n
            action(p,'start')
            assert check(p,'return g.round') == n
            duel(p)
        check(p,'d.intro.close()')
        assert check(p,'return d.killBoss()')
        if n%3==0:
            name=SEALS[n//3-1]
            film(p,name)
            assert check(p,"return g.resultClaimed && m.state.seals.length")==n//3
            p.wait_for_timeout(650)
            record(p,name+'-instrument')
            button(p,'next')
            p.wait_for_timeout(640)
            record(p,name)
            button(p,'skip')
            if n==9:
                scene(p,'tune')
                record(p,'tune')
                button(p,'tune-spark')
                assert check(p,"return m.state.voice==='spark'")
            if n==18:
                scene(p,'gate')
                record(p,'gate')
                break
        p.wait_for_function("bombRiftDev.modalType==='intermission'")
        print('Stage',n,check(p,"return [g.result.outcome,d.memory.state.seals]"),flush=True)
    assert check(p,"return d.lastRunScore.report.stages.length===18 && m.complete")
    before=check(p,'return JSON.stringify([d.lastRunScore,g.meta,g.expedition])')
    button(p,'cross')
    film(p,'crossing')
    p.wait_for_timeout(730)
    record(p,'crossing')
    button(p,'skip')
    assert check(p,"return g.zero && g.voice==='spark'")
    p.keyboard.press('e')
    assert p.locator('#toast.visible').count()==0
    check(p,"g.player.invincible=0;g.player.ward=0;g.hurt(10000,{de:{tipo:'bomba'}});d.pump()")
    assert check(p,"return JSON.parse(localStorage.getItem('bomb-rift-song-v1')).defeats===1")
    scene(p,'lost')
    button(p,'retry')
    film(p,'rematchBomb')
    p.wait_for_timeout(710)
    record(p,'rematch-zero')
    button(p,'skip')
    assert check(p,'return g.assist===1')
    p.wait_for_function("bombRiftDev.game.totalTime>1.44")
    record(p,'mirror')
    p.wait_for_function("bombRiftDev.game.warnings.length>0")
    p.wait_for_timeout(300)
    record(p,'cast')
    p.keyboard.press('Escape')
    assert check(p,"return g.phase==='paused'")
    p.evaluate("async()=>{const i=await import('/src/i18n.js');i.setLocale('en')}")
    assert check(p,"return g.boss.name==='SPARK ZERO' && g.warnings[0].name==='Knell'")
    p.evaluate("async()=>{const i=await import('/src/i18n.js');i.setLocale('pt-BR')}")
    action(p,'resume')
    check(p,'g.damageEnemy(g.boss,1e4);d.pump()')
    assert check(p,"return JSON.parse(localStorage.getItem('bomb-rift-song-v1')).victories===1")
    film(p,'cadence')
    assert check(p,"return JSON.stringify([d.lastRunScore,g.meta,g.expedition])")==before
    button(p,'skip')
    scene(p,'cadence')
    record(p,'decision')
    button(p,'call')
    film(p,'duet')
    button(p,'skip')
    scene(p,'call')
    button(p,'tap')
    assert check(p,"return s.taps===1 && !m.restored")
    button(p,'tap')
    p.wait_for_selector('.call-model[data-taps=reply]')
    assert check(p,"return s.answered && s.taps===2")
    record(p,'call')
    film(p,'duet')
    assert check(p,"return s.film.cue.id==='duet-3' && m.restored")
    p.wait_for_timeout(550)
    record(p,'duet')
    button(p,'skip')
    scene(p,'end')
    record(p,'ending')
    button(p,'close')
    assert check(p,"return d.modalType==='intermission' && !!d.lastRunScore.report")
    action(p,'camp')
    p.wait_for_selector('#lume[data-action=coffee]')
    assert p.locator('#song-table').count()==0
    p.wait_for_timeout(1100)
    record(p,'camp')
    p.locator('#lume').click()
    film(p,'coffee')
    p.wait_for_timeout(840)
    record(p,'coffee')
    button(p,'skip')
    p.keyboard.press('n')
    scene(p,'book')
    record(p,'box')
    button(p,'gate');button(p,'cycle')
    film(p,'cycle');button(p,'skip');button(p,'close')
    p.keyboard.press('n')
    button(p,'cadence')
    film(p,'cadence');button(p,'skip');button(p,'quiet')
    film(p,'quiet');button(p,'skip');button(p,'close')
    p.reload(wait_until='domcontentloaded')
    p.wait_for_selector('.title-pick')
    assert check(p,"return m.state.endings.join(',')==='cycle,quiet,duet' && m.restored && m.state.victories===1")
    p.keyboard.press('n')
    button(p,'encore');button(p,'hard')
    film(p,'encore');button(p,'skip')
    assert check(p,"return g.zero && g.encore && !g.assist")
    p.keyboard.press('Escape')
    action(p,'leave-zero')
    scene(p,'book')
    assert check(p,"return m.state.defeats===1 && m.state.victories===1")
    button(p,'encore');button(p,'hard');button(p,'skip')
    check(p,'g.damageEnemy(g.boss,1e4);d.pump()')
    film(p,'third')
    button(p,'next');button(p,'next')
    p.wait_for_timeout(730)
    record(p,'encore')
    button(p,'skip');button(p,'endings')
    assert check(p,"return m.state.encoreWins===1 && m.state.endings.length===3")
    p.locator('[data-value=third]').first.click()
    button(p,'watch');film(p,'third');button(p,'skip')
    button(p,'close')
    action(p,'refuge')
    p.wait_for_selector('#song-table')
    p.wait_for_timeout(730)
    record(p,'camp-three')
    p.locator('#song-table').click()
    film(p,'third');button(p,'skip')
    p.keyboard.press('n')
    scene(p,'book')
    button(p,'chapters')
    button(p,'mode')
    button(p,'close')
    action(p,'start')
    assert check(p,"return m.state.arcade && !s.active && g.active")
    print('All six seals, both routes, endings, epilogue, isolated encore and Arcade OK',flush=True)

if __name__=='__main__':
    with sync_playwright() as sw:
        browser=sw.chromium.launch(channel='chrome',args=['--mute-audio','--enable-unsafe-swiftshader'])
        ctx=browser.new_context(viewport={'width':1440,'height':810},locale='pt-BR')
        ctx.route('**/api/**',lambda route: route.fulfill(status=200,json={'available':False,'rows':[]}))
        page=ctx.new_page()
        issues=[]
        page.on('pageerror',lambda err:issues.append(str(err)))
        page.on('response',lambda res:issues.append(res.url) if res.status>=400 and '/assets/' in res.url else None)
        page.set_default_timeout(25000)
        try:
            page.goto(URL,wait_until='domcontentloaded')
            campaign(page)
            assert not issues,issues
        except Exception:
            record(page,'failed')
            print('Debug',issues,check(page,'return [g.phase,g.round,d.modalType,s.page,s.active,s.film?.id,d.intro.active,d.sound.ready,d.sound.enabled]'))
            raise
        finally:
            browser.close()
