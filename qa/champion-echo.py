"""Exercise the six hunt shortcuts in Chrome, down to the live contact frame."""
from argparse import ArgumentParser
from pathlib import Path
from playwright.sync_api import sync_playwright
from encounters import open_game

keys = ['bronzo','fusel','nacar','urze','voltis','serac']
screens = Path('shots/reprise')
screens.mkdir(exist_ok=True, parents=True)


def exercise(browser, args, size, english):
    errors=[]
    page=open_game(browser,size,errors,args.port,english)
    before=page.evaluate('bank()')
    # Freeze just the main loop and then advance that same scene and simulation
    # in fixed steps. DOM, shaders, storage, button handlers and real GLBs stay live.
    page.evaluate("""()=>{
      const run=window.requestAnimationFrame;
      window.requestAnimationFrame=cb=>cb.name==='frame'?0:run(cb);
      window.s=d.scene();
      window.stepFrame=(until)=>{
        const g=d.game,draw=s.composer.render;
        let ticks=0;
        try {
          s.composer.render=()=>{};
          while(!until(g) && ticks++<420) {
            g.tick(1/60); d.pump();
            if(d.intro.active) break;
            s.update(1/60);d.hud.frame(1/60,s);
          }
          if(ticks>=420) throw Error('missing cue on stage '+g.round);
        } finally {s.composer.render=draw;}
        if(!d.intro.active) {s.update(0);d.hud.frame(0,s);}
        const actor=s.objects.get(g.champion?.id)?.userData.actor;
        return [actor?.key,actor?.current?.getClip().name,g.warnings.find(w=>w.champion)?.timer];
      };
    }""")
    for i,key in enumerate(keys):
        n=i*3+1
        page.evaluate("n=>location.hash='eco-'+n",n)
        page.wait_for_function("document.activeElement?.dataset.action==='echo'")
        page.evaluate("""()=>{
          const b=document.activeElement,rect=b.getBoundingClientRect();
          if(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2)?.closest('button')!==b)
            throw Error('CTA off screen');
        }""")
        page.keyboard.press('Enter')
        page.evaluate('()=>{stepFrame(g=>g.champion);return s.bossesReady}')
        assert page.evaluate(f"d.game.round==={n} && d.game.echoPractice && d.intro.active")
        page.evaluate("()=>d.intro.close()")
        for cue,condition,clip in [
            ('mark','g.warnings.some(w=>w.reply && w.timer < 1.1)','Leap'),
            ('flight','g.warnings.some(w=>w.reply && w.timer < w.slam.flight*.57)','Leap'),
            ('reply','g.warnings.some(w=>w.response && w.timer < w.duration*.69)','Echo'),
            ('contact','g.champion.recovery>0 && g.champion.recovery<1.14','Echo'),
        ]:
            state=page.evaluate('()=>stepFrame(g=>'+condition+')')
            assert state[:2]==[key,clip], (n,cue,state)
            if args.screens:
                page.screenshot(path=str(screens/f'{size[0]}-{key}-{cue}.jpg'),quality=94)
        assert not errors,errors
        page.evaluate("()=>d.actions['leave-practice']()")
        assert page.evaluate('bank()')==before
        print(size,key,'OK',flush=True)
    page.close()


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('--port',type=int,default=5173)
    parser.add_argument('--screens',action='store_true')
    parser.add_argument('--phone',action='store_true')
    args=parser.parse_args()
    with sync_playwright() as pw:
        chrome=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader','--mute-audio'])
        exercise(chrome,args,(390,844) if args.phone else (1366,768),args.phone)
        chrome.close()
