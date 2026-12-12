"""Render the release in an isolated page. No fixture hooks in the shipped HTML."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory

from save_helpers import fixture_source
from playwright.sync_api import sync_playwright


def review(page, root, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    html = (root / 'index.html').read_text(encoding='utf-8')
    hook = 'window.__game={'
    assert html.count(hook) == 1
    probe = """window.artTest={colony,raiderFrame,
      season:()=>landscapeSeason, colors:()=>palette.join(','),
      audio:()=>audioCtx?.state, center:()=>[Math.floor(player.x),Math.floor(player.y)]};"""
    with TemporaryDirectory() as folder:
        path = Path(folder) / 'scene.html'
        path.write_text(fixture_source(html).replace(hook, probe + hook), encoding='utf-8')
        page.goto(path.as_uri())
        page.evaluate('__game.setSpeed(0)')
        page.select_option('#civil-difficulty', 'hard')
        page.click('#start')
        page.wait_for_selector('#boot', state='hidden')
        page.evaluate("__game.setTime('day'); __game.setZoom(1.25); __game.step(0)")
        page.wait_for_function("artTest.audio()==='running'", timeout=4000)
        colors = set()
        for season, name in zip('春秋夏冬', ['spring', 'autumn', 'summer', 'winter']):
            if colors:
                page.evaluate("__game.manage('environment','climate',{}); __game.step(0)")
            assert page.evaluate('artTest.season()') == season, name
            colors.add(page.evaluate('artTest.colors()'))
            if output:
                page.screenshot(path=output / (name + '.png'))
        assert len(colors) == 4
        page.evaluate("__game.save(); __game.manage('environment','climate',{}); __game.step(0)")
        assert page.evaluate("artTest.season()") == '春'
        page.evaluate('__game.load(); __game.step(0)')
        assert page.evaluate("artTest.season()") == '冬'
        assert page.evaluate("""()=>{
          const frames=new Set();
          for(let v=0;v<3;v++)for(let d=0;d<8;d++)for(let i=0;i<9;i++){
            const c=artTest.raiderFrame(v,d,i);
            const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            if(!data.some((a,k)=>k%4===3&&a))return false;
            frames.add(c);
          }
          return frames.size===216;
        }""")
        # Synthetic layers only after screenshots. Compare at a frozen clock.
        assert page.evaluate("""()=>{
          const [x,y]=artTest.center(),c=artTest.colony;
          const draw=()=>{__game.step(0);return document.querySelector('#game').toDataURL()};
          const base=draw(), keys=[(x+4)+','+y,(x+5)+','+y];
          c.environment.roofTiles=()=>keys;
          if(base!==draw())throw Error("obsolete roof tiles must not cover the room");
          c.environment.markers=()=>[{x:x+.5,y:y+3.5,age:14,label:'火災'}];
          const fire=draw();
          c.environment.markers=()=>[];
          const smoke=draw();
          c.siege.markers=()=>[{x:x+1.5,y:y+.5,label:'攻城塔'}];
          return new Set([base,fire,smoke,draw()]).size;
        }""") == 4
        assert not errors, errors


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=Path('dist'))
    parser.add_argument('--executable')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    if args.output:
        args.output.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable)
        review(browser.new_page(viewport={'width': 1280, 'height': 720}), args.root, args.output)
        browser.close()
    print('PASS: seasonal palettes and restore, 216 frames, no roof layer, fire, soot, siege, Web Audio startup')
