"""Generate transparent chapter covers through the live Three.js renderer."""
from capture import MEDIA, WORLD
import base64
from playwright.sync_api import sync_playwright
import sys


def main(url):
    MEDIA.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',headless=True,args=['--mute-audio','--enable-unsafe-swiftshader'])
        p=b.new_page(viewport={'width':640,'height':480})
        p.route_web_socket('**',lambda _:None)
        p.on('pageerror',lambda e: print(str(e)[:160]))
        p.goto(url)
        p.evaluate("async()=>{window.photo=await import('/scripts/encounters/portraits.js')}")
        for key in WORLD:
            uri=p.evaluate("key=>photo.shoot(key)",key)
            assert uri.startswith('data:image/webp;base64,')
            data=base64.b64decode(uri.split(',')[1])
            (MEDIA/(key+'-cover.webp')).write_bytes(data)
            print(key,len(data),flush=True)
        b.close()


if __name__=='__main__':
    main(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:5173/')
