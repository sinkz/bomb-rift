"""Real-time music/rig smoke test. Requires local Vite, Playwright and Chrome.

Run 'python qa/solo-sync.py' or 'python qa/solo-sync.py --fps 12 --stage 6'.
The optional frame cap only affects the active musical passage. All audio runs
on Web Audio's normal clock. Use a GPU-capable host for timing measurements.
"""
from argparse import ArgumentParser
from playwright.sync_api import sync_playwright

# Do not mock AudioContext or advance the game manually. Throttle only rendering
# callbacks to reproduce the behaviour of a slower device, not sound playback.
LIMIT = """(() => {
  const native=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=fn=>{
    const start=performance.now();
    function frame(now) {
      if (window.bombRiftDev?.game?.warnings.some(w=>w.solo) && now-start < FRAME_MS-3)
        return native(frame);
      return fn(now);
    }
    return native(frame);
  };
})()"""

REHEARSE = """async n => {
  const d=bombRiftDev;
  if (d.game.practice) d.actions['leave-practice']();
  d.actions.practice(n,true);
  const sources=new Set(),bars=new Set();
  const g=d.game, ctx=d.sound.ctx;
  const start=performance.now();
  let first=0, frames=0, expected=0, rig, drift=0, poseDrift=0;
  return new Promise((resolve,reject)=>{
    function frame(){
      const now=performance.now(), w=g.warnings.find(w=>w.solo);
      if (d.intro.active) d.intro.close();
      if (w) {
        if (!first) first=now;
        expected=4*w.duration;
        frames++;
        const voice=d.sound.solos.voice, timeline=(1+w.solo.bar)*w.duration-w.timer;
        if (voice) {
          sources.add(voice.source);
          drift=Math.max(drift,Math.abs(ctx.currentTime-voice.start-timeline));
        }
        const model=d.scene().objects.get(g.boss.id)?.userData.actor;
        if (model?.native && model.current?.getClip().name==='Solo') {
          bars.add(w.solo.bar);
          rig=model.key;
          poseDrift=Math.max(poseDrift,Math.abs(timeline-model.current.time));
        }
      } else if (first) {
        const duration=(now-first)/1000;
        resolve({stage:n,rig,bars:bars.size,starts:sources.size,expected,
                 seconds:+duration.toFixed(3),fps:+(frames/duration).toFixed(1),
                 peakDriftMs:Math.round(drift*1000),poseDriftMs:Math.round(poseDrift*1000)});
        return;
      }
      if (now-start>60000) return reject(Error('Stopped at '+g.phase+' on stage '+n));
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}"""


def main():
    parser = ArgumentParser()
    parser.add_argument("--port", type=int, default=5173)
    parser.add_argument("--fps", type=int, default=0)
    parser.add_argument("--stage", type=int, choices=range(3, 19, 3), nargs="+", default=list(range(3, 19, 3)))
    args = parser.parse_args()
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True,
                                     args=["--autoplay-policy=no-user-gesture-required", "--mute-audio"])
        page = browser.new_page(viewport={"width": 1024, "height": 620}, locale="pt-BR")
        page.on("pageerror", lambda err: errors.append(str(err)[:256]))
        page.on("console", lambda msg: errors.append(msg.text[:256]) if msg.type == "error" else None)
        page.route_web_socket("**", lambda _: None)
        page.route("**/api/**", lambda route: route.fulfill(json={"available": False}))
        if args.fps:
            page.add_init_script(LIMIT.replace("FRAME_MS", str(1000 / args.fps)))
        page.goto(f"http://127.0.0.1:{args.port}/", wait_until="networkidle")
        page.locator(".title-pick[data-action=atlas]").click()
        for stage in args.stage:
            data = page.evaluate(REHEARSE, stage)
            print(data, flush=True)
            frame_ms = 1000 / max(1, data["fps"])
            if (data["bars"] != 4 or data["starts"] != 1 or data["poseDriftMs"] > 1
                    or data["peakDriftMs"] > frame_ms + 55
                    or abs(data["seconds"] - data["expected"]) > .22):
                errors.append(data)
        browser.close()
    assert not errors, errors


if __name__ == "__main__":
    main()
