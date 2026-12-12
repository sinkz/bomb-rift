"""Bake the selection portraits from the campaign GLBs with Vite running."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from argparse import ArgumentParser
import base64

if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('--port',type=int,default=5173)
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',args=['--mute-audio','--enable-unsafe-swiftshader'])
        p=browser.new_page()
        p.route_web_socket('**',lambda ws:None)
        p.on('pageerror',lambda e:print(e))
        p.goto('http://127.0.0.1:'+str(args.port)+'/qa/skills.html')
        p.evaluate("document.head.append(Object.assign(document.createElement('base'),{href:'/'}))")
        data=p.evaluate("async()=>(await import('/lab/cast/pins.js')).render()")
        Path(__file__).with_suffix('.webp').write_bytes(base64.b64decode(data.split(',')[1]))
        browser.close()
