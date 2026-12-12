"""Exercise construction from the real command bar, including pointer capture."""
import argparse
from pathlib import Path
from save_helpers import resume
from playwright.sync_api import sync_playwright


def check(page, url):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url, timeout=60000)
    page.evaluate('__game.setSpeed(0)')
    page.click('#start')
    page.wait_for_selector('#boot', state='hidden')
    box = page.locator('#game').bounding_box()

    def point(x, y):
        return box['x'] + x * box['width']/1280, box['y'] + y * box['height']/720

    def cell(x, y):
        pos = page.evaluate('([x,y])=>__game.worldToScreen(x+.5,y+.5)', [x, y])
        return point(pos['x'], pos['y'])

    def state():
        return page.evaluate('()=>{__game.step(0);return __game.getState()}')

    def plots():
        return [p for p in state()['colony']['plots'] if p['status'] != 'empty']

    def click(x, y):
        page.mouse.click(*point(x, y))
        return state()['buildMode']

    def drag(a, b):
        page.mouse.move(*cell(*a))
        page.mouse.down()
        page.mouse.move(*cell(*b), steps=3)
        return state()['wallPreview']

    assert click(330, 675) == 'catalog'
    page.mouse.click(*cell(127, 132))
    assert not plots()
    for i, kind in enumerate(['wall', 'door', 'floor', 'bed', 'mill', 'oven']):
        assert click(348 + 116*i, 550) == kind
    assert click(348, 550) == 'wall'
    mixed = drag((127, 136), (131, 136))
    assert len(mixed) == 5 and mixed[2]['reason'] and not plots()
    page.mouse.up()
    assert len(plots()) == sum(not t['reason'] for t in mixed) == 4
    drag((131, 136), (127, 136))
    page.mouse.up()
    assert len(plots()) == 4
    assert click(1040, 530) == 'remove'
    for t in mixed:
        if not t['reason']:
            page.mouse.click(*cell(t['x'], t['y']))
    assert not plots()
    print('PASS: six illustrated choices, neutral entry, obstruction, duplicate rejection and cancellation')

    page.evaluate('__game.setZoom(1.25)')
    assert click(348, 550) == 'wall'
    preview = drag((126, 132), (130, 134))
    assert len(preview) == 7 and not plots()
    for a, b in zip(preview, preview[1:]):
        assert abs(a['x']-b['x']) + abs(a['y']-b['y']) == 1
    page.keyboard.press('Escape')
    page.mouse.up()
    assert not plots() and not state()['buildMode']
    page.keyboard.press('b')
    state()
    assert click(348, 550) == 'wall'
    assert drag((130, 134), (126, 132)) == preview[::-1]
    page.mouse.move(*point(360, 561))
    page.mouse.up()
    assert not plots()
    page.mouse.click(*cell(131, 132))
    assert len(plots()) == 1
    assert len(drag((128, 132), (130, 132))) == 3
    assert len(plots()) == 1
    page.mouse.up()
    assert len(plots()) == 4
    assert click(812, 550) == 'mill'
    page.mouse.click(*cell(132, 135))
    assert [p['kind'] for p in plots()] == ['wall']*4+['mill']
    page.mouse.click(*cell(132, 135), button='right')
    assert not state()['buildMode'] and page.evaluate('!!__game.getState().saveStatus.updated')
    page.reload(timeout=60000)
    resume(page)
    assert len(plots()) == 5
    print('PASS: reversible connected wall, Escape, release over menu, single wall, mill, save/reload')
    page.evaluate('''()=>{const g=__game;g.setSpeed(1);
        for(let n=0;n<24&&g.colonyState().plots.some(p=>p.status==="planned");n++)g.step(600);
        g.setSpeed(0)}''')
    assert all(p['status']=='built' for p in plots()), plots()
    assert not state()['hero']['action'] and not errors, errors
    print('PASS: residents gather wood and complete four walls and a mill without hero labor')


def touch(page, url):
    page.goto(url, timeout=60000)
    page.evaluate('__game.setSpeed(0)')
    page.tap('#start')
    page.wait_for_selector('#boot', state='hidden')
    box = page.locator('#game').bounding_box()

    def point(x, y):
        return box['x'] + x * box['width']/1280, box['y'] + y * box['height']/720

    page.touchscreen.tap(*point(330, 675))
    page.evaluate('__game.step(0)')
    page.touchscreen.tap(*point(348, 550))
    page.evaluate('__game.step(0)')
    session = page.context.new_cdp_session(page)
    for event, x in [('touchStart',128),('touchMove',131),('touchEnd',None)]:
        touches = []
        if x:
            pos = page.evaluate('x=>__game.worldToScreen(x+.5,132.5)', x)
            a,b = point(pos['x'], pos['y'])
            touches.append(dict(x=a, y=b, id=1))
        session.send('Input.dispatchTouchEvent', dict(type=event, touchPoints=touches))
    page.wait_for_function('__game.colonyState().plots.filter(p=>p.status==="planned").length===4',timeout=4000)
    print('PASS: touch drag places four walls')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--executable')
    args = parser.parse_args()
    url = (args.root/'index.html').resolve().as_uri()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable)
        check(browser.new_page(viewport={'width':1280, 'height':800}), url)
        touch(browser.new_page(viewport={'width':844, 'height':390},has_touch=True),url)
        browser.close()
