"""Exercise the offline editions in Chrome without a Vite server or dev API."""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OFFLINE = ROOT / 'standalone'
CAST = ('morthos', 'vulkar', 'nyxara', 'briarok', 'fulgra', 'nivor')


def checkpoint(page, name):
    target = ROOT / 'shots/encore/check'
    target.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=target / (name+'.png'))


def combat(ctx, key, screenshots):
    number = 2 + 3 * CAST.index(key)
    page = ctx.new_page()
    page.set_default_timeout(12000)
    try:
        page.goto((OFFLINE/'BOMB-RIFT.html').as_uri()+'#golpe-'+str(number))
        page.wait_for_function('document.activeElement.dataset.action==="strike"')
        page.evaluate("""() => {
            if (window.bombRiftDev) throw Error('Dev API shipped');
            window.read=()=>bombRift.snapshot();
            window.frozen=()=>JSON.stringify([read().elapsed,read().totalTime,read().player,read().boss]);
        }""")
        page.keyboard.press('Enter')
        page.wait_for_function("!document.querySelector('#encounter-intro').hidden")
        start=page.evaluate('frozen()')
        # Only a real decoded buffer playing the line draws the waveform.
        page.wait_for_function("""()=>{
          const c=document.querySelector('.vs-voice');
          return c&&c.getContext('2d').getImageData(0,0,672,44).data.some(x=>x>0)
        }""")
        page.wait_for_timeout(160)
        assert start==page.evaluate('frozen()')
        if screenshots:
            checkpoint(page,key+'-voice')
        if key!='vulkar':
            page.keyboard.press('Space')
        page.wait_for_function("document.querySelector('#encounter-intro').hidden&&read().boss?.castTimer>0")
        assert page.evaluate("key=>read().practice&&bombRiftBosses().active.includes(key)",key)
        assert page.evaluate('read().round')==number
        page.wait_for_function("read().player.ward===0")
        page.keyboard.press('Shift')
        page.wait_for_function("read().boss.pursuitCooldown>0",timeout=4100)
        x,z=page.evaluate("[read().player.x,read().player.z]")
        assert page.evaluate('read().boss.castTarget')=={'x':x,'z':z}
        page.wait_for_function("read().boss.castTimer<1.15")
        page.keyboard.press('Space')
        page.keyboard.down('s')
        page.wait_for_function("z=>read().player.z>z",arg=z)
        page.keyboard.up('s')
        page.keyboard.down('d')
        page.wait_for_function("x=>read().player.x>x",arg=x)
        page.keyboard.up('d')
        page.wait_for_function("read().boss.stagger>0",timeout=3100)
        assert page.evaluate("read().player.dashCooldown===0")
        if screenshots:
            checkpoint(page,key+'-counter')
        page.wait_for_function("read().boss.hp<read().boss.maxHp",timeout=3900)
        result=page.evaluate("""()=>{
            const {player:p,boss:b,fatal}=read();
            return {hp:p.hp,max:p.maxHp,damage:b.maxHp-b.hp,fatal}
        }""")
        print(key,result,flush=True)
        assert not result['fatal'] and result['hp']==result['max']
    except Exception:
        checkpoint(page,key+'-error')
        print(key,page.evaluate("""()=>{
            const s=window.bombRift?.snapshot();
            return [s?.phase,s?.player?.x,s?.player?.z,s?.boss?.intent,s?.boss?.castTarget,s?.fatal];
        }"""),flush=True)
        raise
    finally:
        page.close()


def report(ctx, screenshots, concert):
    page=ctx.new_page()
    page.set_default_timeout(12000)
    try:
        source=(OFFLINE/'ENCONTROS.html').as_uri()
        page.goto(source,timeout=30000)
        page.wait_for_function('document.querySelectorAll("#chapters button").length===4')
        page.evaluate('document.fonts.ready')
        for w,h in ((320,568),(360,720),(390,844),(660,360),(844,390),(768,1024),
                    (980,740),(1024,768),(1366,768),(1920,1080),(1280,720)):
            page.set_viewport_size(dict(width=w,height=h))
            problems=page.evaluate("""async ()=>{
              await new Promise(requestAnimationFrame);
              const bad=[];
              if(document.documentElement.scrollWidth>innerWidth)bad.push('scroll');
              for(const el of document.querySelectorAll('a,button')){
                if(!el.clientWidth || el.hidden)continue;
                const r=el.getBoundingClientRect();
                if(r.x<-.1||r.right>innerWidth+.1)bad.push(el.textContent.trim().slice(0,22));
                if(r.bottom>innerHeight || r.top<0)continue;
                if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(el.id||el.innerText);
              }
              return bad;
            }""")
            assert not problems,(w,h,problems)
            if screenshots:
                checkpoint(page,'report-'+str(w))
        page.click('#start')
        page.wait_for_function('film.currentTime>.23 && !film.paused')
        page.click('#cc')
        page.wait_for_function('film.textTracks[0].activeCues?.length===1')
        page.click('#toggle')
        page.wait_for_function('film.paused')
        page.click('#speed')
        assert page.evaluate('film.playbackRate')==.5
        page.click('#forward')
        page.wait_for_function('!film.seeking')
        previous=page.evaluate('film.currentTime')
        page.click('#back')
        page.wait_for_function('!film.seeking')
        assert abs(previous-page.evaluate('film.currentTime')-1/30)<.002
        roster=page.evaluate('JSON.parse(document.querySelector("#lineup").textContent).roster')
        count=0
        for i,item in enumerate(roster):
            page.locator('#roster button').nth(i).click()
            page.wait_for_function('film.readyState>0')
            assert abs(page.evaluate('film.duration')-item['duration'])<.05
            assert page.evaluate('film.playbackRate')==.5
            if 'key' in item:
                assert page.evaluate('models.href').endswith('MODELOS-3D.html?chefe='+item['key']+'&anim=Solo')
                assert page.evaluate('film.textTracks[0].cues.length')==4
            for j,c in enumerate(item['chapters']):
                page.locator('#chapters button').nth(j).click()
                page.wait_for_function('!film.seeking&&!film.paused&&film.readyState>=2')
                assert page.evaluate("location.href").endswith('/'+(['solo','golpe','duelo','minichefe'][j]
                    if 'key' in item else str(j+1)))
                assert page.evaluate('train.href').endswith('BOMB-RIFT.html'+('#'+c['link'] if 'link' in c else ''))
                actor=c.get('key',item.get('key','spark'))
                assert page.evaluate('dressing.href').split('#')[1].startswith(actor+'/')
                for k,(_,t) in enumerate(c['points']):
                    page.locator('#cues button').nth(k).click()
                    page.wait_for_function('!film.seeking&&film.readyState>=2&&!film.paused')
                    actual=page.evaluate('film.currentTime')
                    assert -.015<actual-t<.65,(item['id'],j,k,actual,t)
                    count+=1
            assert page.evaluate('film.webkitAudioDecodedByteCount>0&&!film.error&&fault.hidden')
            print(item['id'],len(item['chapters']),'chapters, sound OK',flush=True)
        page.click('#speed')
        page.click('#loop')
        page.evaluate('film.currentTime=film.duration-.06')
        page.wait_for_function('!film.paused && film.currentTime<9.6')
        assert page.evaluate("film.currentTime>8.7&&location.hash==='#cards/4'")
        page.click('#loop')
        page.click('#all')
        for item in roster:
            page.wait_for_function('id=>document.body.dataset.world===id&&film.currentTime>.07&&!film.paused',
                                   arg=item['id'],timeout=52000)
            if not concert:
                page.evaluate('film.currentTime=film.duration-.08')
        page.wait_for_function('film.ended&&document.querySelector("#all").getAttribute("aria-pressed")==="false"',
                               timeout=19000)
        page.goto(source+'#nyxara/golpe')
        page.wait_for_function('film.readyState>=2&&film.currentTime>11&&film.paused')
        print('Verified',count,'shortcuts, speed, frame steps, captions, looping, playlist and deep links',flush=True)
        assert count==131,count
        strike=next(r for r in roster if r['key']=='nyxara')['chapters'][1]
        page.evaluate('t=>film.currentTime=t',strike['leaveAt']+1)
        page.wait_for_function('!film.seeking&&models.href.includes("anim=Escape&pausa=1")')
        page.evaluate('t=>film.currentTime=t',strike['impactAt']-.015)
        page.wait_for_function('!film.seeking&&models.href.includes("anim=Strike&pausa=1")')
        seconds=float(page.evaluate("new URL(models.href).searchParams.get('tempo')"))
        assert abs(seconds-1)<.04
        with page.expect_popup() as studio:
            page.click('#models')
        lab=studio.value
        lab.wait_for_function("document.querySelector('#stage')?.getAttribute('aria-busy')==='false'")
        assert lab.locator('h1').text_content()=='Nyxara'
        assert lab.locator('#pane-a select').input_value()=='cpp'
        assert lab.locator('#pane-b select').input_value()=='js'
        lab.wait_for_function('document.querySelector("#time").textContent.length>0')
        assert lab.locator('#play').get_attribute('aria-label')=='Reproduzir'
        assert abs(float(lab.locator('#seek').input_value())*1.6-seconds)<.001
        lab.close()
        with page.expect_popup() as popup:
            page.click('#train')
        game=popup.value
        game.wait_for_function('document.activeElement?.dataset.action==="strike"')
        assert game.evaluate("bombRift.snapshot().selectedStage") == 8
        game.close()
        mini=next(r for r in roster if r['key']=='nyxara')['chapters'][3]
        page.evaluate("at=>film.currentTime=at",(mini['slam']+mini['reply'])/2)
        page.wait_for_function("!film.seeking && dressing.href.includes('#nacar/Echo?t=')")
        progress=float(page.evaluate("dressing.href.split('?t=')[1]"))
        assert abs(progress-.44)<.037,progress
        with page.expect_popup() as mini_studio:
            page.click('#dressing')
        cast=mini_studio.value
        cast.wait_for_function("document.querySelector('#view').dataset.clip==='Echo'")
        assert cast.locator('h1').inner_text().lower()=='nácar'
        assert cast.locator('#play').get_attribute('aria-label')=='Reproduzir'
        assert abs(float(cast.locator('#seek').input_value())*.0016-progress)<.002
        cast.click('#start')
        cast.wait_for_function('document.activeElement?.dataset.action==="echo"')
        assert cast.evaluate("bombRift.snapshot().selectedStage")==7
        cast.close()
        print('Playable links OK',flush=True)
    except Exception:
        checkpoint(page,'report-error')
        print(page.url,page.evaluate('({t:film.currentTime,src:film.currentSrc.slice(0,45),error:film.error?.message})'))
        raise
    finally:
        page.close()


def main():
    global OFFLINE
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--dir',type=Path,default=OFFLINE,help='Folder of extracted HTMLs')
    ap.add_argument('--combat',nargs='*',choices=CAST)
    ap.add_argument('--screens',action='store_true')
    ap.add_argument('--concert',action='store_true',help='Let the playlist play to completion')
    ap.add_argument('--report',action='store_true')
    args=ap.parse_args()
    OFFLINE=args.dir.resolve()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--mute-audio','--enable-unsafe-swiftshader',
            '--disable-background-timer-throttling','--disable-renderer-backgrounding'])
        ctx=browser.new_context(viewport={'width':1280,'height':720},locale='pt-BR',offline=True)
        issues=[]
        def monitor(page):
            page.on('pageerror',lambda err:issues.append(str(err)[:260]))
            page.on('console',lambda m:issues.append(m.text[:260]) if m.type=='error' else None)
            page.on('request',lambda r:issues.append(r.url[:160]) if r.url.startswith(('https:','http:')) else None)
        ctx.on('page',monitor)
        try:
            if args.report or args.combat is None:
                report(ctx,args.screens,args.concert)
            if args.combat is not None:
                for key in (args.combat or CAST):
                    combat(ctx,key,args.screens)
            assert not issues,issues[:4]
        finally:
            if issues:
                print(issues[:5])
            browser.close()


if __name__=='__main__':
    main()
