"""Render eight native species on a shared colour pass and in the field book."""
from argparse import ArgumentParser
from pathlib import Path
from playwright.sync_api import sync_playwright
from encounters import open_game

out=Path("shots/reprise")
out.mkdir(exist_ok=True,parents=True)


def test(browser,args):
    errors=[]
    page=open_game(browser,(1366,768),errors,args.port)
    page.locator('.title-pick[data-action=atlas]').click()
    page.locator('#atlas [data-action=workshop]').click()
    page.locator('[data-refuge-tab=bestiary]').first.click()
    for i in range(8):
        key=page.evaluate("""async i=>{
          const book=d.bestiary();
          book.show(i);await book.ready;
          if(!book.creature) throw Error('procedural model '+i);
          book.frame(.06,true);
          await frame();
          return book.entry.type;
        }""",i)
        if args.screens:
            page.locator('.study-pedestal').screenshot(path=str(out/f'book-{key}.jpg'),quality=94)
    assert not errors,errors
    results=page.evaluate("""async()=>{
      window.test=await import('/qa/horde.js');
      return await test.stress(d);
    }""")
    print(results,flush=True)
    assert results['native']['calls']==8 and results['fallback']['calls']>=40,results
    if args.screens:page.screenshot(path=str(out/'stress.jpg'),quality=96)
    result=page.evaluate('test.actions(d)')
    print(result,flush=True)
    assert result==dict(slime='Strike',ember='Cast',beetle='Hurt',wisp='Idle',spore='Idle',
                        weaver='Cast',oracle='Cast',mimic='Disguise')
    if args.screens:page.screenshot(path=str(out/'horde.jpg'),quality=96)
    assert page.evaluate("test.reset(d)")
    assert not errors,errors
    page.close()


if __name__=='__main__':
    options=ArgumentParser()
    options.add_argument('--port',default=5173,type=int)
    options.add_argument('--screens',action='store_true')
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=['--mute-audio','--enable-unsafe-swiftshader'])
        test(b,options.parse_args())
        b.close()
