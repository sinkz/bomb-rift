"""Exercise real links, drafts, touch-sized controls, pauses and return paths."""
from pathlib import Path
from argparse import ArgumentParser
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'shots/reprise'
SIZES=[(1366,768),(320,568),(740,360),(390,844),(667,375),(568,320),(820,1180),(1024,768)]
CAST=['slime','ember','beetle','wisp','spore','weaver','oracle','mimic']


def check(browser,index,kind,lang,source,offline,screens):
    w,h=SIZES[index]
    page=browser.new_page(viewport=dict(width=w,height=h),locale=lang,
                          offline=offline,is_mobile=min(w,h)<=390,has_touch=min(w,h)<=390)
    page.set_default_timeout(12500)
    errors=[]
    page.route_web_socket('**',lambda _:None)
    page.on('pageerror',lambda e:errors.append(str(e)[:260]))
    page.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' and '[vite]' not in m.text else None)
    if offline:
        page.on('request',lambda r:errors.append(r.url[:130]) if r.url.startswith('http') else None)
    def shot(name):
        if screens:
            OUT.mkdir(exist_ok=True,parents=True)
            page.screenshot(path=OUT/f'practice-{w}-{name}.jpg',quality=95)
    try:
        page.goto(source+'#frenesi-'+kind)
        page.wait_for_function("document.activeElement?.matches('.field-book.ready [data-study-trial]')")
        page.evaluate("document.fonts.ready")
        page.evaluate("window.state=()=>window.bombRift.snapshot(); true")
        before=page.evaluate('state().meta')
        assert page.locator('[data-study-trial]').inner_text().strip().lower()==('treinar frenesi' if lang.startswith('pt') else 'practice frenzy')
        page.keyboard.press('Enter')
        page.wait_for_selector('.drill-guide')
        page.wait_for_timeout(850)
        shot('cards')
        cards=page.locator('.draft-card')
        assert cards.evaluate_all("all=>all.map(e=>e.dataset.rarity)")==['rare','epic','legendary']
        assert page.evaluate("state().totalTime===0 && state().phase==='upgrade' && state().practice")
        assert page.evaluate("state().enemyIntents[0].type")==kind
        assert page.evaluate("!document.querySelector('#modal-root').querySelector('[data-action=reroll]')")
        assert not page.evaluate("""()=>{
          const r=document.querySelector('.modal-upgrade').getBoundingClientRect();
          return [...document.querySelectorAll('.draft-card,.drill-guide button')].some(b=>
            b.getBoundingClientRect().right>r.right+1 || b.getBoundingClientRect().left<r.left-1);
        }""")
        deck=cards.evaluate_all("all=>all.map(e=>e.dataset.skill)")
        if min(w,h)<=390:
            cards.last.tap()
        else:
            page.keyboard.press('3')
        page.wait_for_function("state().totalTime>2.16 && document.body.classList.contains('frenzy-active')")
        shot('battle')
        assert page.evaluate("state().skillLevels")[deck[2]]==5
        assert page.evaluate("window.bombRiftBosses().playerModel")== 'spark'
        if w>h:
            assert page.evaluate("""()=>{
              const a=document.querySelector('#event-feed').getBoundingClientRect();
              const b=document.querySelector('.hero-hud').getBoundingClientRect();
              return a.top>=b.bottom;
            }"""),(w,h)
        page.keyboard.press('Escape')
        page.wait_for_selector('.practice-view [data-action=resume]')
        now=page.evaluate("state().totalTime")
        page.wait_for_timeout(290)
        assert now==page.evaluate("state().totalTime")
        page.click('#modal-root [data-action=practice]')
        page.wait_for_selector('.drill-guide')
        assert cards.evaluate_all("all=>all.map(e=>e.dataset.skill)")==deck
        if kind=='oracle':
            cards.last.click()
            page.wait_for_selector('.drill-results',timeout=58000)
            assert page.evaluate("state().phase")== 'intermission'
            assert int(page.locator('.drill-results dd').nth(1).inner_text())>0
            shot('score')
        page.click('#modal-root [data-action=leave-practice]')
        page.wait_for_function("document.activeElement?.matches('.field-book.ready [data-study-trial]')")
        assert page.locator(f'[data-page-id="{index}"]').get_attribute('aria-pressed')=='true'
        assert page.evaluate("state().phase==='menu' && !state().practice")
        assert before==page.evaluate('state().meta')
        assert not errors,errors[:5]
        print(kind,w,h,lang,'OK',flush=True)
    except Exception:
        print(kind,w,h,lang,errors[:5],flush=True)
        shot('failure')
        raise
    finally:
        page.close()


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('--offline',action='store_true')
    parser.add_argument('--screens',action='store_true')
    parser.add_argument('--members',nargs='+',choices=CAST,default=CAST)
    args=parser.parse_args()
    source=(ROOT/'standalone/BOMB-RIFT.html').as_uri() if args.offline else 'http://127.0.0.1:5173/'
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--mute-audio','--enable-unsafe-swiftshader'])
        for member in args.members:
            index=CAST.index(member)
            check(browser,index,member,'en-US' if index%2 else 'pt-BR',source,args.offline,args.screens)
        browser.close()
