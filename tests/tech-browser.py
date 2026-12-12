"""Practice progression with the live simulation and real tree controls."""
from pathlib import Path
from save_helpers import resume
from playwright.sync_api import sync_playwright
import argparse


def check(page, url):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url, timeout=60000)
    page.evaluate('__game.setSpeed(0)')
    page.click('#start')
    page.wait_for_selector('#boot', state='hidden')
    box = page.locator('#game').bounding_box()

    def run(expr):
        return page.evaluate('()=>{const g=__game;return '+expr+'}')

    def click(x, y):
        page.mouse.click(box['x'] + x*box['width']/1280, box['y'] + y*box['height']/720)
        run('g.step(0)')

    def advance(n):
        run(f'(g.setSpeed(6),g.step({n}),g.setSpeed(0),g.step(0))')

    assert run('!g.setResearch&&!g.workState().columns.some(c=>c.id==="research")')
    assert run('''(()=>{
      const p=g.getState().player;
      for(let x=Math.floor(p.x)-5;x<p.x+4;x++)for(let y=Math.floor(p.y)-4;y<p.y+4;y++){
        if(g.editFarm(true,x,y,x+1,y+2,'herb').accepted)return true;
      }
      return false;
    })()''')
    assert run("g.setWorkPriority('settler-1','farm',1)")
    for _ in range(30):
        advance(120)
        if run('g.developmentState().herbs>=4'):
            break
    assert run('g.developmentState().herbs>=4 && !g.developmentState().unlocked.length'), errors
    page.keyboard.press('t')
    run('g.step(0)')
    assert run('g.getState().developmentTab')
    click(940,190)
    click(918,287)
    click(438,422)
    assert run('!g.developmentState().unlocked.length')
    click(695,285)
    assert run('!g.developmentState().unlocked.length')
    click(438,422)
    assert run('g.developmentState().spent.medical===8 && !g.developmentState().spent.farm')
    click(918,287)
    assert run("g.developmentState().technologies.find(n=>n.id==='extract').affordable")
    if getattr(check, 'capture', None):
        page.mouse.move(1,1)
        run('g.step(0)')
        page.locator('#game').screenshot(path=check.capture)
    click(438,422)
    click(438,422)
    assert run('g.developmentState().spent.medical===18 && !!g.getState().saveStatus.updated')
    page.reload(timeout=60000)
    resume(page)
    assert run("g.developmentState().unlocked.join(',')==='herbal,extract'&&g.farmingState().tiles.every(t=>t.crop==='herb')")
    assert not errors,errors
    print('PASS: herbs, earned points, prerequisite, manual spending, no double charge, reload')


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--executable')
    parser.add_argument('--capture')
    args=parser.parse_args()
    check.capture=args.capture
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.executable)
        check(browser.new_page(viewport={'width':1280,'height':800}), (args.root/'index.html').resolve().as_uri())
        browser.close()
