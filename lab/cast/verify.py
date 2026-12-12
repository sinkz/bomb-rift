"""Offline checks for every character, outfit, take, audio link and jump to play."""
from pathlib import Path
from argparse import ArgumentParser
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'shots/reprise'
OUT.mkdir(exist_ok=True,parents=True)
SIZES=[(320,568),(390,844),(740,360),(820,1180),(1024,768),(1366,768),(1920,1080)]
GROUPS=[['spark'],['slime','ember','beetle','wisp','spore','weaver','oracle','mimic'],
        ['bronzo','fusel','nacar','urze','voltis','serac'],
        ['morthos','vulkar','nyxara','briarok','fulgra','nivor']]


def verify(ctx,folder,screens=False):
    page=ctx.new_page()
    page.set_viewport_size(dict(width=1366,height=768))
    page.add_init_script("""{
      window.mediaLog=[];
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        this.addEventListener('playing',()=>window.mediaLog.push([this.src.slice(0,15),this.duration]),{once:true});
        return play.call(this);
      };
    }""")
    source=(folder/'ELENCO-3D.html').as_uri()
    page.goto(source)
    page.wait_for_function("document.querySelector('#view')?.dataset.actor==='spark'")
    page.evaluate("document.fonts.ready")
    page.evaluate("""()=>{
      window.stepPaint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      window.shown=()=>document.querySelector('#view').dataset;
      window.ready=()=>document.querySelector('#status').hidden;
      window.choose=async i=>{
        document.querySelector('#list').children[i].click();
        while(!ready())await stepPaint();
        await stepPaint();
      };
    }""")
    clips=0
    for gi,roster in enumerate(GROUPS):
        page.locator('nav button').nth(gi).click()
        page.wait_for_function("k=>shown().actor===k&&ready()",arg=roster[0])
        for i,actor in enumerate(roster):
            page.evaluate('i=>choose(i)',i)
            assert page.evaluate("shown().actor")==actor
            # There is only one portable GLB per character. Compare the archive
            # and every downloaded model against the exact shipping source.
            with page.expect_download() as dl:
                page.click('#file')
            file=dl.value
            assert file.suggested_filename==actor+'.glb'
            path=ROOT/('lab/models' if gi==3 else 'src/assets/cast')/(actor+'.glb')
            assert Path(file.path()).read_bytes()==path.read_bytes(),actor
            got=page.evaluate("""async()=>{
              const ids=[];
              const range=document.querySelector('#seek');
              const gl=document.querySelector('#view').getContext('webgl2');
              for(const button of document.querySelectorAll('#moves button')) {
                button.click();
                range.value=553;
                range.dispatchEvent(new Event('input'));
                await stepPaint();
                if (shown().clip!==button.dataset.clip || !button.textContent ||
                    button.getAttribute('aria-pressed')!=='true' || document.querySelector('#play').getAttribute('aria-label')!=='Reproduzir' ||
                    gl.getError()!==gl.NO_ERROR || range.value!=='553') throw Error(shown().actor+' '+button.dataset.clip);
                ids.push(shown().clip);
              }
              return ids;
            }""")
            clips+=len(got)
            if gi==1:
                await_reel(page,actor,screens)
            if actor=='spark':
                page.evaluate("""async()=>{
                  for(let i=0;i<7;i++) {
                    await choose(i);
                    document.querySelector('#paints').children[i%5].click();
                    document.querySelector('#sets').children[i%3].click();
                    await stepPaint();
                    if(document.querySelectorAll('#closet [aria-pressed=true]').length!==2) throw Error('fitting');
                  }
                  await choose(0);
                }""")
            if gi>=2:
                entry='Solo' if gi==3 else 'Entrance'
                page.click('[data-clip="'+entry+'"]:is(button)')
                if page.locator('#listen').get_attribute('aria-pressed')!='true':page.click('#listen')
                page.wait_for_function('n=>window.mediaLog.length>=n',arg=1,timeout=8000)
                info=page.evaluate("mediaLog.at(-1)")
                assert info[0].startswith('data:audio/mpeg') and info[1]>0,info
                page.click('#listen')
                page.evaluate('mediaLog.length=0')
            if not i:
                for w,h in SIZES:
                    page.set_viewport_size(dict(width=w,height=h))
                    bad=page.evaluate("""async()=>{
                      await stepPaint();
                      const failures=[];
                      if(document.documentElement.scrollWidth>innerWidth)failures.push('page overflow');
                      for(const el of document.querySelectorAll('button,a,h1,input')){
                        if(!el.clientWidth)continue;
                        const r=el.getBoundingClientRect();
                        if(r.left<-.5||r.right>innerWidth+.5)failures.push(el.id||el.textContent);
                        if(el.scrollWidth-el.clientWidth>3)failures.push('text '+(el.textContent||el.id));
                      }
                      return failures;
                    }""")
                    assert not bad,(actor,w,h,bad)
                    if screens and w in (320,390,740,1366):
                        page.screenshot(path=OUT/f'offline-{actor}-{w}.jpg',quality=94,full_page=True)
                page.set_viewport_size(dict(width=1366,height=768))
        print(roster[-1],clips,'clips checked',flush=True)
    assert clips==164,clips
    page.goto(source+'#fusel/Echo?t=0.88')
    page.wait_for_function("shown().actor==='fusel'&&shown().clip==='Echo'")
    assert abs(float(page.locator('#seek').input_value())-550)<=1
    page.keyboard.press('Period')
    assert float(page.locator('#seek').input_value())>550
    page.click('#camera')
    page.click('#grow')
    page.click('#spin')
    assert page.locator('#spin').get_attribute('aria-pressed')=='true'
    page.click('#reset')
    assert page.locator('#spin').get_attribute('aria-pressed')=='false'
    page.goto(source+'#mimic/Disguise')
    page.wait_for_function("shown().actor==='mimic'&&shown().clip==='Disguise'")
    page.click('#start')
    page.wait_for_function("document.querySelector('.field-book.ready [data-page-id=\"7\"][aria-pressed=true]')")
    page.click('button[data-demo]')
    page.wait_for_function("document.querySelector('button[data-demo]').getAttribute('aria-disabled')==='true'")
    # A direct link from the review opens a film first. The call to action
    # must focus the game even when the browser blocks autoplay with sound.
    page.goto(source+'#weaver/Cast?arena=1')
    page.wait_for_selector('#rush[open]')
    assert page.evaluate("document.querySelector('#fight').poster.startsWith('data:image/webp;')")
    page.click('#rush-begin')
    page.wait_for_function("document.querySelector('#fight').currentTime>.16")
    page.click('#rush-game')
    page.wait_for_function("document.activeElement?.matches('.field-book.ready [data-study-trial]')")
    page.keyboard.press('Enter')
    page.wait_for_selector('.drill-guide')
    assert page.evaluate("bombRift.snapshot().enemyIntents[0].type")=='weaver'
    page.close()
    print('All poses, downloads, sound and field-book link OK',flush=True)


def await_reel(page,actor,screens):
    page.click('#watch')
    page.wait_for_function("""()=>{
      const f=document.querySelector('#fight');
      return document.querySelector('#rush').open && f.readyState>=2 && f.currentTime>.06;
    }""",timeout=8000)
    result=page.evaluate("""()=>{
      const f=document.querySelector('#fight');
      return [f.duration,f.videoWidth,f.videoHeight,f.src.startsWith('data:video/mp4;'),document.querySelector('#rush-game').hash];
    }""")
    assert 18<result[0]<21 and result[1:]==[1024,576,True,'#frenesi-'+actor],result
    for key in ('dash','wave','score','hand'):
        page.click('[data-at="'+key+'"]')
        page.wait_for_function("""k=>{
          const f=document.querySelector('#fight');
          const t=parseFloat(document.querySelector('[data-at="'+k+'"]').title.replace(',','.'));
          return !f.paused&&!f.seeking&&f.readyState>=2&&Math.abs(f.currentTime-t)<.9;
        }""",arg=key,timeout=5000)
    if actor=='slime':
        page.evaluate("document.querySelector('#fight').pause()")
        for w,h in SIZES+[(568,320)]:
            page.set_viewport_size(dict(width=w,height=h))
            bad=page.evaluate("""async()=>{
              await stepPaint();
              const dlg=document.querySelector('#rush');
              const failures=[];
              for(const el of [dlg,...dlg.querySelectorAll('button,h2,video,a')]) {
                const r=el.getBoundingClientRect();
                if(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5||
                   el.scrollWidth>el.clientWidth+2)failures.push(el.id||el.textContent);
              }
              return failures;
            }""")
            assert not bad,(w,h,bad)
            if screens and w in (320,390,568,740,1366):
                page.screenshot(path=OUT/f'reel-{w}.jpg',quality=94)
        page.set_viewport_size(dict(width=1366,height=768))
    page.keyboard.press('Escape')
    page.wait_for_function("!document.querySelector('#rush').open && !document.querySelector('#fight').hasAttribute('src')")
    page.evaluate('mediaLog.length=0')


def main():
    parser=ArgumentParser()
    parser.add_argument('--screens',action='store_true')
    parser.add_argument('--dir',type=Path,default=ROOT/'standalone')
    args=parser.parse_args()
    issues=[]
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--mute-audio'])
        ctx=b.new_context(offline=True,locale='pt-BR',reduced_motion='reduce')
        ctx.on('page',lambda p:p.on('pageerror',lambda e:issues.append(str(e)[:300])))
        ctx.on('console',lambda m:issues.append(m.text[:256]) if m.type=='error' else None)
        ctx.on('request',lambda r:issues.append(r.url[:120]) if r.url.startswith('http') else None)
        try:
            verify(ctx,args.dir.resolve(),args.screens)
            assert not issues,issues[:4]
        finally:
            if issues:print(issues[:4],flush=True)
            b.close()


if __name__=='__main__':main()
