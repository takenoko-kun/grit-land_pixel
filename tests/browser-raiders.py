"""Isolate eight walking or attacking sprites from changes in combat or settlement population.
Only the in-memory benchmark adds extra depth-sorted drawables. No production hooks.
"""
import argparse
import json
from pathlib import Path
import runpy
import threading
from http.server import ThreadingHTTPServer

from playwright.sync_api import sync_playwright


probe = runpy.run_path(str(Path(__file__).with_name('browser-population.py')))


def with_raiders(html):
    marker = '  const siegeArt=colony.siege.markers();'
    assert html.count(marker) == 1
    return html.replace(marker, """
  const crowd = window.raidBench ??= Array.from({length:8},(_,i)=>({
    id:'enemy-'+(i+1), hp:100, x:130+i, y:136, path:[{x:137,y:136}], lastAttack:null
  }));
  for(const e of crowd){
    e.x = 129 + Number(e.id.slice(6)) + Math.sin(elapsed);
    e.path[0].x = e.x + Math.sign(Math.cos(elapsed));
    drawables.push({kind:'raider',e,p:e,depth:e.x+e.y+.002});
  }
""" + marker)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--executable')
    parser.add_argument('--seconds', type=float, default=30)
    parser.add_argument('--root', type=Path, default=Path('dist'))
    parser.set_defaults(output=None, warmup=2)
    parser.add_argument('--attacks', action='store_true')
    parser.add_argument('--projectiles', action='store_true', help='Draw eight extra arrows per volley')
    args = parser.parse_args()
    source = with_raiders(probe['populated_html'](args.root))
    if args.attacks:
        source = source.replace('    e.x = 129 +', '''    const now=colony.visualTick();
    if(!e.lastAttack||now-e.lastAttack.tick>=120)
      e.lastAttack={tick:now,weapon:'club',dx:Math.sign(Math.cos(elapsed)),dy:0};
    e.x = 129 +''')
    if args.projectiles:
        marker = '    e.x = 129 +'
        assert source.count(marker) == 1
        source = source.replace(marker, '''    if(!e.volley||motionClock>=e.volley){
      e.volley=motionClock+18;
      queueFlight({x:e.x-4,y:e.y+2,z:16,dir:0,tx:e.x,ty:e.y,tz:0,start:motionClock,end:motionClock+13});
    }
    e.x = 129 +''')
    with ThreadingHTTPServer(('127.0.0.1', 0), probe['base']['QuietHandler']) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/'
        browser = pw.chromium.launch(executable_path=args.executable)
        print(json.dumps(probe['measure'](browser, url, source, args, True), indent=2))
        browser.close()
        server.shutdown()
