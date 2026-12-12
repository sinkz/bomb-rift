"""Render guardian turntables and closeups using Vite and Chrome. No game save is loaded."""
import base64
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import sync_playwright


def main():
    cli = ArgumentParser()
    cli.add_argument("--port", type=int, default=5173)
    cli.add_argument("--out", type=Path, default=Path("shots/instruments"))
    cli.add_argument("--models", nargs="+", type=int, default=list(range(6)))
    cli.add_argument("--angles", type=float, nargs="+", default=[0, 45, 90, 135, 180, 225, 270, 315])
    cli.add_argument("--beats", type=float, nargs="+", default=[1.4])
    cli.add_argument("--pitch", type=float, default=10)
    cli.add_argument("--center", type=float, nargs=3, default=[0, 1.68, .1])
    cli.add_argument("--extent", type=float, default=3.8)
    cli.add_argument("--size", type=int, default=512)
    cli.add_argument("--soft", action="store_true")
    a = cli.parse_args()
    a.out.mkdir(exist_ok=True, parents=True)
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader", "--mute-audio"])
        p = browser.new_page()
        p.on("pageerror", lambda err: errors.append(str(err)))
        p.on("console", lambda msg: errors.append(msg.text[:600]) if msg.type == "error" else None)
        p.route("**/inspection", lambda route: route.fulfill(content_type="text/html", body="<title>Rigs</title>"))
        p.goto(f"http://127.0.0.1:{a.port}/inspection")
        p.evaluate("""async size => {
          const { makeInspector } = await import('/qa/instrument-views.js');
          window.draw = await makeInspector(size);
        }""", a.size)
        for i in a.models:
            for j, beat in enumerate(a.beats):
                for k, yaw in enumerate(a.angles):
                    image = p.evaluate("opts => draw(opts)", dict(index=i, yaw=yaw, beat=beat, pitch=a.pitch,
                                                               center=a.center, extent=a.extent, soft=a.soft))
                    (a.out / f"g{i}-{j:03d}-{k:03d}.png").write_bytes(base64.b64decode(image.split(",")[1]))
            print(i, "OK", flush=True)
        browser.close()
    assert not errors, errors


if __name__ == "__main__":
    main()
