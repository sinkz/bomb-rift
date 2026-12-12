"""Chrome checks for the wardrobe, field book, cut-ins and isolated practice.

Run with Vite up. Only temporary browser profiles are used. Score requests are
intercepted. Simulation shortcuts are the development build's own QA hooks.
"""
from argparse import ArgumentParser
from pathlib import Path
from playwright.sync_api import sync_playwright

SIZES = [(1366, 768), (390, 844), (740, 360), (320, 568)]


def open_game(browser, size, errors, port, english=False):
    w, h = size
    mobile = min(size) <= 540
    page = browser.new_page(viewport=dict(width=w, height=h), is_mobile=mobile,
                            has_touch=mobile, locale="en-US" if english else "pt-BR")
    page.on("pageerror", lambda err: errors.append(str(err)[:256]))
    page.on("console", lambda msg: errors.append(msg.text[:256]) if msg.type == "error" else None)
    page.route_web_socket("**", lambda _ws: None)
    page.route("**/api/**", lambda route: route.fulfill(json={"available": False}))
    page.add_init_script("""localStorage.setItem('bomb-rift-v1',JSON.stringify({scrap:45,cores:8}));""")
    page.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")
    page.evaluate("""async()=>{
        window.d=bombRiftDev;
        window.main=d.game;
        window.bank=()=>JSON.stringify([main.meta,main.expedition,main.grid,d.ranking.records]);
        window.frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        window.openFight=()=>document.querySelector('#atlas [data-action=practice]').click();
        d.globalRanking.begin=()=>{throw Error('practice started a scored run')};
        d.globalRanking.finish=()=>{throw Error('practice submitted a score')};
        await document.fonts.ready;
    }""")
    return page


def wardrobe(page):
    page.locator('.title-pick[data-action=atlas]').click()
    page.locator('#atlas [data-action=workshop]').click()
    page.locator('button[data-refuge-tab=outfits]').first.click()
    page.wait_for_function("d.wardrobe()?.render && d.wardrobe().host.clientWidth>0")
    page.wait_for_function("""[...document.querySelectorAll('[data-details] img')].filter(e=>
        e.dataset.pixelArt?.startsWith('portrait-') && e.src.startsWith('blob:')).length===4""")
    changed = page.evaluate("""async()=>{
        const entries=[...document.querySelectorAll('[data-details] img[data-pixel-art^=portrait-]')];
        await Promise.all(entries.map(i=>i.decode()));
        const read=img=>{
          const c=document.createElement('canvas'),w=c.width=img.naturalWidth,h=c.height=img.naturalHeight;
          const ctx=c.getContext('2d');
          ctx.drawImage(img,0,0);return new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer);
        };
        const base=read(entries[0]), cut=Math.floor(entries[0].naturalHeight*.83)*entries[0].naturalWidth;
        return entries.slice(1).map(i=>{
          const a=read(i);let face=0,cloth=0;
          for(let j=0;j<base.length;j++){
            if(a[j]===base[j])continue;
            if(j>=cut){cloth++;continue;}
            // Canvas PNG round-tripping un-premultiplies translucent samples.
            // Require identical alpha, identical opaque RGB, and less than
            // one display step of rounding on translucent edge pixels.
            const alpha=base[j]>>>24;
            if((a[j]>>>24)!==alpha || [0,8,16].some(shift=>
                alpha*Math.abs((a[j]>>>shift&255)-(base[j]>>>shift&255))>=255))face++;
          }
          return [face,cloth];
        });
    }""")
    assert len(changed) == 4 and all(face == 0 and cloth > 20 for face, cloth in changed), changed
    before = page.evaluate("bank()")
    page.locator("[data-dye=jade]").click()
    page.locator("[data-try-slot=core]").click()
    assert page.evaluate("d.wardrobe().model.player.equipment.core") != "pulse"
    assert page.evaluate("bank()") == before
    page.locator("[data-fit-reset]").click()
    page.locator("[data-outfit=jade]").click()
    assert page.evaluate("main.meta.outfit") == "jade"
    assert page.evaluate("main.meta.scrap") == 40
    page.evaluate("window.canvas=d.wardrobe().render.domElement")


def study(page, all_models=False):
    page.locator('[data-refuge-tab=bestiary]').first.click()
    assert page.evaluate("canvas===d.bestiary().render.domElement")
    if all_models:
        page.evaluate("""async()=>{
          const book=d.bestiary();
          const temp=book.render.render;
          try {
            for(let i=0;i<20;i++) {
              book.show(i);await book.ready;
              if(!book.puppet || (i<8?!book.creature:!book.actor?.native)) throw Error('missing rig '+i);
              book.demonstrate();
              book.render.render=()=>{};
              for(let j=0;j<62;j++){
                if(j===14 || j===29)book.render.render=temp;
                book.frame(.05,true);
                book.render.render=()=>{};
                if(!book.puppet.matrix.elements.every(Number.isFinite)) throw Error('pose '+i);
              }
              book.render.render=temp;
              if(book.demo)throw Error('stuck demo '+i);
            }
          } finally {book.render.render=temp;}
        }""")
    page.evaluate("""async()=>{
      const book=d.bestiary(),root=book.root;
      const body=root.closest('.refuge-content');
      const bottom=body.getBoundingClientRect().bottom;
      const draw=book.render.render;
      let count=0;
      try {
        book.render.render=()=>{};
        for (let i=8;i<20;i++) {
          book.show(i); await book.ready;
          for (let k=0;k<book.moves.length;k++) {
            book.technique(k);
            const map=root.querySelector('.study-grid');
            if (map.hidden || !map.querySelector('.wave-one')) throw Error('missing diagram '+i);
            const buttons=root.querySelector('.study-actions');
            if (buttons.getBoundingClientRect().bottom > bottom+1)
              throw Error('controls clipped on '+i+' / '+k);
            const desc=root.querySelector('.study-tip');
            if (desc.scrollWidth>desc.clientWidth+1) throw Error('overflow on '+i+' / '+k);
            count++;
          }
        }
        if(count!==62) throw Error('missing pages');
      } finally {book.render.render=draw}
    }""")
    page.locator('button[data-family="2"]').click()
    page.locator('[data-page-id="19"]').click()
    page.wait_for_function("d.bestiary().actor?.key==='nivor'")
    page.locator('[data-study-solo]').click()
    page.wait_for_function("d.bestiary().actor.native && d.bestiary().actor.current?.getClip().name==='Solo' && d.sound.solos.voice?.world==='frost'")
    assert page.evaluate("d.sound.inspect().bpm===128 && d.bestiary().moves[d.bestiary().pattern].solo")
    page.locator('[data-demo]').click()
    page.wait_for_function("!d.bestiary().soloMusic && !d.sound.solos.voice")
    page.locator('[data-page-id="19"]').click()
    page.wait_for_function("d.bestiary().actor?.key==='nivor'")
    page.locator('[data-pattern="1"]').click()
    assert page.evaluate("d.bestiary().pattern===1")
    page.locator('[data-pattern="-1"]').click()
    assert page.evaluate("d.bestiary().pattern===0")
    page.locator('[data-demo]').click()
    assert page.evaluate("!!d.bestiary().demo")
    page.locator('[data-study-intro]').click()
    assert page.locator('#rival-name').inner_text().upper() == "NIVOR"
    assert page.evaluate("document.querySelector('#modal-root').inert")
    page.keyboard.press("Escape")
    assert page.evaluate("!d.intro.active && !document.querySelector('#modal-root').inert")
    assert page.evaluate("d.modalType==='meta'")
    page.locator('[data-study-trial]').click()
    page.wait_for_function("d.intro.active && !d.intro.preview")
    page.locator('.vs-skip').click()
    page.wait_for_function("d.game.phase==='boss' && d.game.practice")
    assert page.evaluate("d.game.player.outfit==='jade' && d.game.round===18")
    assert page.evaluate("d.game===d.scene().game && d.game===d.hud.game")
    page.keyboard.press("Escape")
    page.locator('#modal-root [data-action=leave-practice]').click()
    assert page.evaluate("d.game===main && d.atlas.selected===18 && !d.atlas.root.hidden")
    if all_models:
        page.locator('.mission-actions [data-action=practice]').click()
        page.wait_for_function("d.intro.active && d.game.phase==='transition'")
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        page.wait_for_function("d.modalType==='pause' && d.game.phase==='paused'")
        assert not page.evaluate("d.intro.active")
        page.locator('#modal-root [data-action=leave-practice]').click()


def rehearsal(page, english=False):
    before = page.evaluate("bank()")
    saved = page.evaluate("localStorage.getItem('bomb-rift-v1')")
    page.locator('[data-world="0"]').click()
    page.locator('[data-stage="1"]').click()
    page.locator('.mission-actions [data-action=practice]').click()
    page.wait_for_function("d.intro.active")
    assert page.evaluate("d.game.practice && d.intro.loading") == ("en-01" if english else "pt-01")
    page.wait_for_function("!!d.intro.source", timeout=5000)
    elapsed = page.evaluate("d.game.totalTime")
    page.wait_for_timeout(200)
    assert elapsed == page.evaluate("d.game.totalTime")
    page.keyboard.press("Space")
    assert page.evaluate("!d.intro.active && !d.intro.source && !d.game.bombs.length")
    page.evaluate("""()=>{
      const g=d.game, hud=d.hud, feed=document.querySelector('#event-feed');
      const check=(visible,fraction)=>{
        hud.updateNotice();
        if (feed.classList.contains('visible')!==visible) throw Error('stale combat tip');
        if (visible && Math.abs(Number(feed.style.getPropertyValue('--remaining'))-fraction)>.002)
          throw Error('notice countdown');
      };
      g.champion.stagger=2;
      hud.handle({type:'bossStagger',parry:true});
      check(true,1);
      g.champion.stagger=.5;
      check(true,.25);
      g.champion.stagger=0;
      check(false);
      g.player.slow=2;
      hud.handle({type:'snared'});
      g.player.slow=0;
      check(false);
      g.fracture={timer:.75};
      hud.handle({type:'rimCrack',duration:1.5});
      check(true,.5);
      g.fracture=null;
      check(false);
    }""")
    page.keyboard.press("Escape")
    assert page.evaluate("d.game.phase==='paused'")
    page.locator('#modal-root [data-action=practice]').click()
    page.wait_for_function("d.intro.active")
    page.keyboard.press("Enter")
    page.evaluate("""()=>{
      const g=d.game;
      Object.assign(g.player,{hp:1,ward:0,invincible:0});
      g.plantBomb();
      g.explode(g.bombs[0]);
      d.pump();
    }""")
    assert page.evaluate("d.modalType==='dead' && !d.lastRunScore")
    replay = page.locator('.drill-replay')
    assert replay.locator('strong').inner_text().lower() == ("your bomb" if english else "sua bomba")
    assert page.locator('.drill-results dd').all_text_contents()[-1] == '1'
    assert replay.locator('svg').evaluate("e=>e.clientWidth>=54 && Math.abs(e.clientWidth-e.clientHeight)<=1")
    assert page.locator('.modal-dead').evaluate("e=>e.clientHeight+1>=e.scrollHeight")
    page.locator('#modal-root [data-action=practice]').click()
    page.wait_for_function("d.intro.active")
    page.locator('.vs-skip').click()
    page.evaluate("d.killBoss()")
    page.wait_for_function("d.modalType==='intermission'")
    assert not page.locator('.expedition-result').count()
    assert page.locator('.drill-perfect').is_visible()
    assert page.locator('.drill-results dd').all_text_contents()[-1] == '0'
    page.locator('#modal-root [data-action=leave-practice]').click()
    assert page.evaluate("d.game===main && !d.game.practice")
    assert page.evaluate("bank()") == before
    assert page.evaluate("localStorage.getItem('bomb-rift-v1')") == saved


def introductions(page, english):
    expected = "en-" if english else "pt-"
    data = page.evaluate("""async()=>{
      const {stageFor}=await import('/src/campaign.js');
      const list=[];
      for(let n=1;n<=18;n++){
        const s=stageFor(n);
        d.intro.prepare(s);await d.intro.ready;
        d.intro.show(s,true);
        const vs=document.querySelector('#encounter-intro');
        const nodes=[...vs.querySelectorAll('h2,p,.vs-title,.vs-skip')];
        for(const a of vs.getAnimations({subtree:true})) if(a.effect.getTiming().iterations===1)a.finish();
        const fits=nodes.every(el=>{
          const box=el.getBoundingClientRect();
          return box.x>=-1 && box.y>=-1 && box.right<=innerWidth+1 && box.bottom<=innerHeight+1;
        });
        list.push([d.intro.loading,d.intro.buffer?.duration,fits]);
        d.intro.close();
      }
      d.sound.muted=true;
      d.intro.show(stageFor(18),true);
      d.intro.frame(.52);
      if(d.intro.source) throw Error('muted intro played');
      d.intro.close();
      d.sound.muted=false;
      return list;
    }""")
    for i, (file, duration, fits) in enumerate(data):
        assert file == f"{expected}{i+1:02d}" and duration and duration > .55 and fits, (i, data[i])


def offline_check(browser, english):
    """Exercise the packaged, real-time build with neither Vite nor a server."""
    errors, requests = [], []
    page = browser.new_page(viewport=dict(width=390, height=844) if english else dict(width=1366, height=768),
                            locale="en-US" if english else "pt-BR", offline=True, has_touch=english, is_mobile=english)
    page.on("pageerror", lambda err: errors.append(str(err)[:240]))
    page.on("console", lambda msg: errors.append(msg.text[:240]) if msg.type == "error" else None)
    page.on("request", lambda r: requests.append(r.url[:128]) if r.url.startswith('http') else None)
    # Only short, decoded recordings count. This excludes both the multi-
    # minute soundtrack and the synthetic instruments built with createBuffer.
    page.add_init_script("""{
        window.played=[];
        const voices=new WeakSet();
        const ctx=BaseAudioContext.prototype;
        const decode=ctx.decodeAudioData;
        ctx.decodeAudioData=async function(...args) {
          const b=await decode.apply(this,args);
          if (b.duration>.55 && b.duration<9) voices.add(b);
          return b;
        };
        const proto=AudioBufferSourceNode.prototype;
        const start=proto.start;
        proto.start=function(...args) {
          if(voices.has(this.buffer)) played.push(this.buffer.duration);
          return start.apply(this,args);
        };
    }""")
    path = Path(__file__).resolve().parents[1] / 'standalone' / 'BOMB-RIFT.html'
    page.goto(path.as_uri(), wait_until='load')
    page.wait_for_function("window.bombRift && !bombRift.snapshot().fatal")
    assert page.evaluate("typeof bombRiftDev === 'undefined'")
    page.locator('.title-pick[data-action=atlas]').click()
    page.locator('[data-world="0"]').click()
    page.locator('[data-stage="1"]').click()
    page.locator('.boss-preview[data-taunt]').click()
    page.wait_for_function("played.length===1", timeout=6000)
    assert page.locator('#rival-name').inner_text().upper() == "BRONZO"
    assert page.evaluate("document.documentElement.lang.startsWith('en')") == english
    page.locator('.vs-skip').click()
    page.locator('[data-world="5"]').click()
    page.locator('[data-stage="18"]').click()
    page.locator('.mission-actions [data-action=solo]').click()
    page.wait_for_function("played.length===2", timeout=6000)
    assert page.locator('#rival-name').inner_text().upper() == "NIVOR"
    page.locator('.vs-skip').click()
    page.wait_for_function("bombRift.snapshot().phase==='boss' && bombRiftBosses().active.includes('nivor')")
    page.wait_for_function("played.some(duration=>Math.abs(duration-8.3)<.1) && document.querySelector('#boss-health[data-solo]')",
                           timeout=12000)
    assert page.evaluate("bombRift.snapshot().practice")
    page.keyboard.press("Escape")
    page.locator('#modal-root [data-action=leave-practice]').click()
    assert page.evaluate("!bombRift.snapshot().practice && bombRift.snapshot().selectedStage === 18")
    assert not errors and not requests, (errors, requests)
    print("Standalone", "EN" if english else "PT", "OK", page.evaluate("played"), flush=True)
    page.close()


def main():
    options = ArgumentParser()
    options.add_argument("--port", type=int, default=5173)
    options.add_argument("--quick", action="store_true")
    options.add_argument("--offline", action="store_true", help="Test the bundled standalone HTML only.")
    args = options.parse_args()
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader", "--mute-audio"])
        if args.offline:
            for english in (False, True):
                offline_check(browser, english)
            browser.close()
            return
        for i, size in enumerate(SIZES[:1] if args.quick else SIZES):
            english = i in [1, 2]
            page = open_game(browser, size, errors, args.port, english)
            wardrobe(page)
            study(page, i == 0)
            rehearsal(page, english)
            introductions(page, english)
            assert not errors, errors
            print(size, "EN" if english else "PT", "OK", flush=True)
            page.close()
        browser.close()


if __name__ == "__main__":
    main()
