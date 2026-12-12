"""Direct building controls using the actual map, menu, save and input handlers."""
from pathlib import Path
from save_helpers import resume
from playwright.sync_api import sync_playwright
import argparse


def check(page, url, capture=None):
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(url, timeout=60000)
    page.evaluate('__game.setSpeed(0)')
    page.click('#start')
    page.wait_for_selector('#boot', state='hidden')
    box = page.locator('#game').bounding_box()

    def run(expr):
        return page.evaluate('()=>{const g=__game;return '+expr+'}')

    def point(x, y):
        return box['x'] + x * box['width']/1280, box['y'] + y * box['height']/720

    def cell(x, y):
        pos = run(f'g.worldToScreen({x}+.5,{y}+.5)')
        return point(pos['x'], pos['y'])

    def click(x, y):
        page.mouse.click(*point(x, y))
        run('g.step(0)')

    def status(key):
        return run(f"g.buildStatus('{key}')")

    def select(x, y):
        page.mouse.click(*cell(x, y))
        return run('g.step(0).selected')

    def plot(key):
        return run(f"g.colonyState().plots.find(p=>p.id==='{key}')")

    def build(kind, x, y):
        result = run(f"g.placeBuild('{kind}',{x},{y})")
        assert result['accepted'], result
        return result['id']

    page.keyboard.press('n')
    assert not run('g.step(0).menu')
    floor = build('floor', 131, 132)
    door = build('door', 131, 132)
    wall = build('wall', 128, 132)
    assert '木材不足' in status(wall)['message']
    assert run("g.colonyState().pawns.every(p=>g.setWorkPriority(p.id,'build',0))")
    assert '建築担当なし' in status(wall)['message']
    assert run("g.setWorkPriority('settler-1','build',1)")
    assert run('g.setWorkEnabled(false)')
    assert '停止中' in status(wall)['message']
    assert run('g.setWorkEnabled(true)')
    assert select(131, 132) == [door]
    click(850,605)
    assert run('g.getState().selected') == [floor]
    click(1024,605)
    assert not plot(floor) and plot(door)
    assert select(128, 132) == [wall]
    page.mouse.move(*cell(131,132))
    run('g.step(0)')
    if capture:
        run('g.step(210)')  # Let the previous cancellation message expire while paused.
        page.locator('#game').screenshot(path=capture)
    click(1010,605)
    assert not plot(wall) and not run('g.getState().selected')
    print('PASS: job diagnostics, stacked floor selection, blueprint cancellation and nine-button bar')
    assert run('''(()=>{g.setSpeed(1);
       for(let i=0;i<36&&g.colonyState().plots.some(p=>p.status==='planned');i++)g.step(300);
       g.setSpeed(0);return !g.getState().saveStatus.lastError})()''')
    assert plot(door)['status']=='built' and not plot(door)['closed'], plot(door)
    assert select(131,132)==[door]
    assert plot(door)['closed'] and not run('g.isWalkable(131.5,132.5)')
    page.mouse.move(*cell(131,132))
    page.mouse.down()
    page.mouse.move(*point(700,420),steps=4)
    page.mouse.up()
    assert plot(door)['closed']
    assert select(131,132)==[door] and not plot(door)['closed']
    click(1010,605)
    assert plot(door)['demolish']
    page.reload()
    resume(page)
    assert plot(door)['demolish'] and select(131,132)==[door]
    click(1010,605)
    assert not plot(door)['demolish']
    page.keyboard.press('Escape')
    assert not run('g.step(0).selected') and not run('g.getState().menu')
    if page.evaluate('navigator.maxTouchPoints'):
        page.touchscreen.tap(*cell(131,132))
        assert run('g.step(0).selected') == [door] and plot(door)['closed']
        page.touchscreen.tap(*point(1010,605))
        assert plot(door)['demolish']
        page.touchscreen.tap(*point(1010,605))
        assert not plot(door)['demolish']
        print('PASS: tap to toggle a door and issue or undo a demolition order')
    assert not errors,errors
    print('PASS: direct door toggle, drag guard, demolition, undo, save/reload and dismissal')


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--executable')
    parser.add_argument('--capture')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.executable)
        check(browser.new_page(has_touch=True,viewport={'width':1280,'height':800}), (args.root/'index.html').resolve().as_uri(),args.capture)
        browser.close()
