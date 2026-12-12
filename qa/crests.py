"""Wardrobe persistence, all trophy meshes, lock state and color isolation."""
from argparse import ArgumentParser
from pathlib import Path
from playwright.sync_api import sync_playwright
import json

out=Path("shots/reprise")
out.mkdir(exist_ok=True,parents=True)


def run(browser,size,best,args):
    w,h=size
    english=w in (390,740)
    page=browser.new_page(viewport=dict(width=w,height=h),locale="en-US" if english else "pt-BR",
                          is_mobile=w<800,has_touch=w<800)
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)[:300]))
    page.route_web_socket("**",lambda _ws:None)
    page.route("**/api/**",lambda r:r.fulfill(json={"available":False}))
    seed=json.dumps(dict(bestStage=best,scrap=45,cores=8,outfit="jade",outfits=["jade"]))
    page.add_init_script(f"if (!localStorage.getItem('bomb-rift-v1')) localStorage.setItem('bomb-rift-v1',JSON.stringify({seed}));")
    page.goto(f"http://127.0.0.1:{args.port}/",wait_until='networkidle')
    def wardrobe():
        page.locator('.title-pick[data-action=atlas]').click()
        page.locator('#atlas [data-action=workshop]').click()
        page.locator('button[data-refuge-tab=outfits]').first.click()
        page.wait_for_function("bombRiftDev.wardrobe()?.hero?.userData.pose.native")
        page.evaluate("""()=>{
          window.w=bombRiftDev.wardrobe();
          window.pose=w.hero.userData.pose;
          window.m=bombRiftDev.game.meta;
          window.save=()=>JSON.parse(localStorage.getItem('bomb-rift-v1'));
          window.selected=()=>pose.crests.map(o=>o.scale.x);
        }""")
        page.locator('[data-rack=crests]').click()
    wardrobe()
    assert page.locator('[data-crest]').count()==7
    for i,id in enumerate(('classic','ruins','forge','abyss','garden','storm','frost')):
        button=page.locator(f'[data-crest={id}]')
        button.click()
        expected=[float(index==i) for index in range(1,7)]
        assert page.evaluate("()=>{w.frame(0,true);return selected()}")==expected
        assert page.locator(f'[data-wear-crest={id}]').is_enabled()==(0<i<=best//3)
        assert page.evaluate("save().crest || 'classic'")=='classic'
        assert page.evaluate("m.crest")=='classic'
        assert page.evaluate("()=>!document.querySelector('.dye-box').querySelector('[data-crest-info]:not([hidden])').hidden")
        assert page.evaluate("""()=>{
          const el=document.querySelector('.refuge-content');
          return el.scrollWidth<=el.clientWidth+1 && [...el.querySelectorAll('[data-crest],.rack-switch button')].every(e=>e.scrollWidth<=e.clientWidth+2);
        }""")
        if args.screens and i in [2,6]:
            page.wait_for_timeout(460)
            page.screenshot(path=str(out/f'crest-{w}-{i}.jpg'),quality=93)
    if best>0:
        page.locator('[data-crest=forge]').click()
        page.locator('[data-wear-crest=forge]').click()
        assert page.evaluate("save().crest==='forge' && save().outfit==='jade' && save().scrap===45")
        page.reload(wait_until='networkidle')
        wardrobe()
        assert page.evaluate("m.crest==='forge' && w.model.player.crest==='forge' && selected()[1]===1")
        page.locator('[data-crest=classic]').click()
        page.locator('[data-wear-crest=classic]').click()
        assert page.evaluate("save().crest==='classic'")
    assert not errors,errors
    print(size,best,'OK',flush=True)
    page.close()


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('--port',type=int,default=5173)
    parser.add_argument('--screens',action='store_true')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--mute-audio'])
        for size,best in [((1366,768),9),((390,844),18),((740,360),0),((320,568),0)]:
            run(browser,size,best,args)
        browser.close()
