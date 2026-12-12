"""Exercise the interactive report from disk in offline Chrome.

python qa/visual-report.py [--frames]
Requires Python Playwright and a locally installed Chrome with WebGL 2.
"""

from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "standalone/RELATORIO-VISUAL.html").as_uri()


def load(browser, errors, width=1366, height=850, fallback=False, query=""):
    mobile = width < 600
    page = browser.new_page(offline=True, locale="pt-BR", is_mobile=mobile, has_touch=mobile,
                            viewport={"width": width, "height": height}, device_scale_factor=1,
                            reduced_motion="reduce" if fallback else "no-preference")
    page.on("pageerror", lambda e: errors.append(str(e)[:400]))
    page.on("request", lambda req: errors.append(req.url[:100]) if req.url.startswith("http") else None)
    page.on("console", lambda msg: errors.append(msg.text[:400]) if msg.type == "error" else None)
    if fallback:
        page.add_init_script("window.DecompressionStream=undefined")
    page.goto(URL + query, wait_until="load", timeout=60000)
    page.evaluate("document.fonts.ready")
    page.add_style_tag(content=":root{scroll-behavior:auto!important}*{transition:none!important}")
    page.wait_for_selector("#lineup button")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert page.locator("[id]").evaluate_all("items=>items.length===new Set(items.map(i=>i.id)).size")
    assert page.evaluate("document.querySelector('nav').scrollWidth<=document.querySelector('nav').clientWidth+1")
    assert page.locator("#song").evaluate("el=>el.paused")
    if not fallback:
        page.wait_for_selector("#stage.rendered")
    return page


def decoded(page, selector):
    page.locator(selector).evaluate_all("images=>Promise.all(images.map(el=>el.decode()))")
    return page.locator(selector).evaluate_all("images=>images.map(el=>el.src)")


def close(page, esc=False):
    if esc:
        page.keyboard.press("Escape")
    else:
        page.locator("#dismiss").click()
    page.wait_for_selector("#lightbox[open]", state="detached")
    page.wait_for_function("!document.querySelector('#screen').childElementCount")


def video(page, button, stage=6, launch=False):
    page.locator(button).click()
    page.wait_for_function("""()=>{
      const v=document.querySelector('#screen video');
      return v && v.videoWidth>=800 && v.currentTime>.08 && !v.paused && v.duration>3
    }""")
    assert page.locator("#song").evaluate("el=>el.paused")
    assert page.locator("#export").get_attribute("download").endswith(".mp4")
    link = page.locator("#rehearse")
    assert link.get_attribute("href").endswith("BOMB-RIFT.html#solo-" + str(stage))
    times = []
    points = page.locator("#points button")
    assert points.count() == 4
    for point in points.all():
        point.click()
        page.wait_for_function("""() => {
          const clip=document.querySelector('#screen video');
          return clip.paused && !clip.seeking && clip.readyState>=2 && clip.currentTime>0;
        }""")
        assert point.get_attribute("aria-pressed") == "true"
        times.append(page.locator("#screen video").evaluate("v=>v.currentTime"))
    assert sorted(set(times)) == times
    if button == "#return":
        assert "38 para 30" in page.locator("#footnote").inner_text()
    page.locator("#screen video").evaluate("v=>v.play()")
    assert page.locator('#points [aria-pressed="true"]').count() == 0
    if launch:
        with page.context.expect_page() as pop:
            link.click()
        trial = pop.value
        trial.wait_for_function("window.bombRift && !bombRift.snapshot().fatal")
        assert trial.evaluate("bombRift.snapshot().selectedStage") == stage
        assert trial.evaluate("document.activeElement.dataset.action") == "solo"
        trial.keyboard.press("Enter")
        trial.locator(".vs-skip").click()
        trial.wait_for_selector("#boss-health[data-solo]")
        assert trial.evaluate("bombRift.snapshot().practice")
        trial.close()
        page.bring_to_front()
        print("Report to offline rehearsal OK", flush=True)
    close(page, esc=True)


def instruments(page, frames):
    canvas = page.locator("#stage canvas")
    fronts = set()
    buttons = page.locator("#lineup button")
    assert buttons.count() == 6
    for i in range(6):
        buttons.nth(i).click()
        page.wait_for_selector("#stage.rendered")
        page.wait_for_function("document.querySelector('#song').duration>6")
        assert page.locator("#song-file").get_attribute("download").endswith(".mp3")
        assert buttons.nth(i).get_attribute("aria-pressed") == "true"
        name = page.locator("#boss").inner_text()
        # Stationary music, no change in backlight. Only the rig turns.
        canvas.focus()
        def grab(orientation):
            shot = canvas.screenshot()
            if frames:
                (frames / f"{i}-{orientation}.png").write_bytes(shot)
            return sha256(shot).digest()
        front = grab("front")
        fronts.add(front)
        canvas.press("ArrowRight")
        canvas.press("ArrowRight")
        page.wait_for_timeout(550)
        assert grab("side") != front, name
        canvas.press("Home")
        page.wait_for_timeout(520)
        page.locator("#inspect-hands").click()
        assert page.locator('#stage.detail').is_visible()
        assert page.locator('[data-hand="0"]').get_attribute('aria-pressed') == "true"
        page.wait_for_timeout(530)
        left = grab("hand-1")
        assert left != front
        page.locator('[data-hand="1"]').click()
        page.wait_for_timeout(530)
        assert page.locator('[data-hand="1"]').get_attribute('aria-pressed') == "true"
        right = grab("hand-2")
        assert right != left
        canvas.press("ArrowLeft")
        page.wait_for_timeout(510)
        assert grab("hand-angle") != right
        canvas.press("1")
        assert page.locator('[data-hand="0"]').get_attribute('aria-pressed') == "true"
        canvas.press("2")
        assert page.locator('[data-hand="1"]').get_attribute('aria-pressed') == "true"
        canvas.press("Home")
        assert page.locator(".hand-pick").is_hidden()
        page.locator("#listen").click()
        page.wait_for_function("document.querySelector('#song').currentTime>.32")
        assert page.locator("#song").evaluate("el=>!el.paused")
        assert page.locator("#time").evaluate("el=>Number(el.value)>0")
        page.locator("#listen").click()
        page.locator("#time").press("End")
        page.locator("#time").press("ArrowLeft")
        page.wait_for_function("document.querySelector('#song').currentTime > 5.5")
        page.locator("#time").press("Home")
        page.locator("#listen").click()
        video(page, "#fight", 3*(i+1))
        print(name, "3D, MP3, seek, MP4 OK", flush=True)
    assert len(fronts) == 6
    video(page, "#return", launch=True)
    for key in ["training", "book"]:
        page.locator("#" + key).click()
        assert decoded(page, "#screen img")
        close(page)


def gallery(page):
    for i in range(7):
        page.locator("#pairs button").nth(i).click()
        assert len(set(decoded(page, "#compare-box img"))) == 2
        assert page.locator("#difference").inner_text()
    page.locator('[data-layout="drag"]').click()
    page.locator("#wipe").press("ArrowRight")
    assert page.locator("#compare-box").evaluate("el=>el.style.getPropertyValue('--split')") == "51%"
    page.locator("#inspect").click()
    assert decoded(page, "#screen img")
    close(page)
    page.locator('[data-layout="split"]').click()
    page.locator("#expand-right").click()
    assert decoded(page, "#screen img")
    assert page.locator("#moments").is_hidden()
    close(page)
    print("7 comparisons OK", flush=True)
    voices, scenes = set(), set()
    for i in range(6):
        page.locator("#families button").nth(i).click()
        assert len(set(decoded(page, "#twins img"))) == 2
        for j in range(3):
            page.locator("#episodes button").nth(j).click()
            scenes.update(decoded(page, "#vs"))
            page.locator("#voice-button").click()
            page.wait_for_function("document.querySelector('#voice').currentTime>.04")
            voices.add(page.locator("#voice").evaluate("el=>el.src.slice(-1100)"))
            page.locator("#voice-button").click()
    assert len(voices) == len(scenes) == 18
    print("18 introductions, 18 voice clips OK", flush=True)
    page.locator("#motion").click()
    clips = page.locator("#replays article")
    assert clips.count() == 6
    for i in range(6):
        card = clips.nth(i)
        card.scroll_into_view_if_needed()
        assert card.locator("img").get_attribute("data-media").endswith("Still")
        with page.expect_download() as exporting:
            card.locator("a").click()
        download = exporting.value
        assert download.suggested_filename.endswith(".gif")
        with download.path().open("rb") as source:
            assert source.read(6) in [b"GIF89a", b"GIF87a"]
        download.delete()
        card.locator("button").click()
        assert decoded(page, "#screen img")
        close(page)
    page.locator("#motion").click()
    page.locator("#replays article").first.scroll_into_view_if_needed()
    page.wait_for_function("!document.querySelector('#replays img').dataset.media.endsWith('Still')")
    page.locator("#motion").click()
    print("6 GIFs, motion and downloads OK", flush=True)
    suits = set()
    for i in range(5):
        page.locator("#dyes button").nth(i).click()
        for j in range(3):
            page.locator("#angles button").nth(j).click()
            suits.update(decoded(page, "#suit"))
    assert len(suits) == 15
    phones = set()
    for i in range(2):
        page.locator("#sets button").nth(i).click()
        phones.update(decoded(page, "#phones img"))
    assert len(phones) == 8
    assert page.locator("#status").inner_text() == ""
    print("15 outfits/angles and 8 phone captures OK", flush=True)


def main():
    options = ArgumentParser()
    options.add_argument("--frames", action="store_true")
    frames = ROOT / "shots/report/checks" if options.parse_args().frames else None
    if frames:
        frames.mkdir(parents=True, exist_ok=True)
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True,
                                     args=["--enable-unsafe-swiftshader", "--mute-audio"])
        page = load(browser, errors)
        assert page.locator("#boss").inner_text().lower() == "vulkar"
        instruments(page, frames)
        gallery(page)
        page.close()
        for w, h in [(390, 844), (320, 568), (768, 1024)]:
            page = load(browser, errors, w, h, fallback=w == 320, query="?chefe=nyxara")
            assert page.locator("#boss").inner_text().lower() == "nyxara"
            if w == 320:
                assert page.locator(".spin").is_hidden()
                assert page.locator("#motion").get_attribute("aria-pressed") == "false"
                for b in page.locator("#lineup button").all():
                    b.tap()
                    assert decoded(page, "#pose")
                assert page.locator("#pose").is_visible()
            if w == 390:
                page.locator("#inspect-hands").tap()
                page.locator('[data-hand="1"]').tap()
                assert page.locator('[data-hand="1"]').get_attribute("aria-pressed") == "true"
                page.locator("#inspect-hands").tap()
                assert page.locator(".hand-pick").is_hidden()
                page.locator("#listen").tap()
                page.wait_for_function("document.querySelector('#song').currentTime>.08")
                video(page, "#fight", 9)
            page.close()
            print(f"{w}x{h} OK", flush=True)
        browser.close()
    assert not errors, errors
    print("Offline report OK")


if __name__ == "__main__":
    main()
