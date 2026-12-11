"""Optional Chrome regression checks. Run npm run dev first, then python qa/overdrive.py."""
from argparse import ArgumentParser
from playwright.sync_api import sync_playwright

SIZES = [(1280, 720), (390, 844), (844, 390), (320, 568), (1440, 900), (667, 375), (568, 320)]


def open_game(browser, size, errors, port):
    width, height = size
    mobile = min(size) <= 550
    page = browser.new_page(viewport={"width": width, "height": height}, locale="pt-BR",
                            is_mobile=mobile, has_touch=mobile)
    page.on("pageerror", lambda err: errors.append(str(err)))
    # Always use an isolated profile and keep test scores off any shared server.
    page.route("**/api/**", lambda route: route.fulfill(json={"available": False}))
    # Reloads triggered by the Vite file watcher must not reset a simulated campaign.
    page.route_web_socket("**", lambda _socket: None)
    page.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")
    page.evaluate("""() => {
        window.dev = window.bombRiftDev;
        window.game = dev.game;
        return document.fonts.ready;
    }""")
    return page


def play(page):
    page.locator(".title-pick[data-action=atlas]").click()
    page.locator(".mission-actions [data-action=start]").click()
    page.wait_for_function("game.active")


def controls(page, mobile):
    play(page)
    page.evaluate("""() => {
        Object.assign(game.player, {x:1, z:1, facing:[0,1], moveCooldown:10, invincible:20});
        game.sigil = 'estouro';
        window.readState = () => [game.player.x, game.player.z, game.stats.dashes,
            game.bombs.length, game.player.ward, game.sigilCooldown];
        // Sample on the event itself so a later walk tick cannot hide a bad landing.
        for (const name of ['pointerdown', 'keydown'])
            document.addEventListener(name, () => { window.onPress = readState(); });
        dev.pump();
    }""")
    if not mobile:
        page.keyboard.down("KeyD")
        page.keyboard.press("Shift")
        page.keyboard.up("KeyD")
        assert page.evaluate("onPress.slice(0,3)") == [4, 1, 1]
        return

    cdp = page.context.new_cdp_session(page)

    def point(selector, identifier, shift=0):
        box = page.locator(selector).first.bounding_box()
        assert box, selector
        return {"x": box["x"] + box["width"] * (.5 + shift),
                "y": box["y"] + box["height"] / 2, "id": identifier}

    def touch(kind, *points):
        cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": list(points)})

    page.locator(".sigil-action").wait_for(state="visible")
    stick, dash = point("#touch-joystick", 1, .34), point(".dash-action", 2)
    touch("touchStart", stick)
    touch("touchStart", stick, dash)
    assert page.evaluate("onPress.slice(0,3)") == [4, 1, 1]
    touch("touchEnd", stick)
    touch("touchEnd")
    assert page.evaluate("game.stats.dashes") == 1
    page.evaluate("""() => {
        Object.assign(game.player, {x:1, z:1, facing:[1,0], dashCooldown:0, ward:0});
        game.warnings = [{id:9001,cells:[{x:1,z:1}],duration:1.8,timer:.45,damage:9,frenzy:true}];
    }""")
    touch("touchStart", dash)
    assert page.evaluate("onPress.slice(0,5)") == [4, 1, 2, 0, 1]
    page.evaluate("game.player.facing = [-1,0]")
    touch("touchEnd")
    assert page.evaluate("game.stats.dashes === 2 && game.player.dashCooldown === 0")
    touch("touchStart", point(".bomb-action", 3))
    assert page.evaluate("onPress[3]") == 1
    touch("touchEnd")
    touch("touchStart", point(".sigil-action", 4))
    assert page.evaluate("onPress[3] === 0 && onPress[5] > 0")
    touch("touchEnd")


def campaign(page):
    # Fast-forward encounters to exercise stage transitions, rewards and persistence.
    # This deliberately bypasses combat difficulty.
    play(page)
    for stage in range(1, 19):
        if stage > 1:
            page.locator(".modal-intermission [data-action=world-map]").click()
            page.locator(".mission-actions [data-action=start]").click()
        assert page.evaluate("game.round") == stage
        page.evaluate("""() => {
            game.player.invincible = 999;
            game.totalTime = 119.95;
            dev.skipToBoss();
        }""")
        page.wait_for_function("game.phase === 'boss' && !!game.finale", timeout=15000)
        if stage % 3 != 1:
            page.wait_for_function("dev.scene().bossStatus === 'ready'")
        assert page.evaluate("dev.killBoss()")
        assert page.evaluate("getComputedStyle(document.querySelector('.round-timer')).visibility") == "hidden"
        page.wait_for_function("dev.modalType === 'intermission'", timeout=10000)
        expected = ["champion", "routed", "slain"][(stage - 1) % 3]
        assert page.evaluate("game.result.outcome") == expected
        assert page.evaluate("game.expedition.stages.length") == stage
        assert page.evaluate("game.claimResult()") is False
        assert page.locator(".expedition-result").count() == int(stage == 18)
        print(f"{stage:02d} {expected}", flush=True)
    assert page.evaluate("game.expedition.ended && game.meta.difficultyClears.includes('easy')")
    page.reload(wait_until="networkidle")
    assert page.evaluate("bombRiftDev.game.meta.difficultyClears.includes('easy')")


def main():
    options = ArgumentParser()
    options.add_argument("--port", type=int, default=5173)
    options.add_argument("--layout", action="store_true")
    options.add_argument("--campaign", action="store_true")
    args = options.parse_args()
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
        for size in SIZES:
            page = open_game(browser, size, errors, args.port)
            controls(page, min(size) <= 550)
            if args.layout:
                page.reload(wait_until="networkidle")
                result = page.evaluate("bombRiftDev.audit({quiet:true})")
                assert not result["cortando"], result["cortando"]
            print(f"{size} OK", flush=True)
            page.close()
        if args.campaign:
            page = open_game(browser, SIZES[0], errors, args.port)
            campaign(page)
            page.close()
        browser.close()
    assert not errors, errors


if __name__ == "__main__":
    main()
