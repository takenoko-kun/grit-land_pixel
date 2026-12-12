"""Gather world resources with real inputs and advance the normal clock."""
from pathlib import Path
from save_helpers import open_fixture, resume
from playwright.sync_api import sync_playwright
import argparse


def check(page, url):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    open_fixture(page, url)
    page.evaluate('__game.setSpeed(0)')
    # Keep the 600-second grove cycle within the pre-raid window.
    page.select_option('#civil-difficulty','easy')
    page.click('#start')
    page.wait_for_selector('#boot', state='hidden')
    box = page.locator('#game').bounding_box()

    def run(code):
        return page.evaluate('()=>{const g=__game;return '+code+'}')

    def step(n):
        return run(f'(g.setSpeed(1),g.step({n}),g.setSpeed(0),g.getState().hero)')

    def click(x, y, button='left'):
        page.mouse.click(box['x'] + x*box['width']/1280,
                         box['y'] + y*box['height']/720, button=button)
        step(0)

    def tile(x, y, button='left'):
        pt = run(f'g.worldToScreen({x},{y})')
        click(pt['x'], pt['y'], button)

    def node(key):
        return run(f'g.resourceNodes().find(n=>n.id==="{key}")')

    def harvest(key, offset=0):
        n = node(key)
        assert n['amount'] and n['visible'], n
        pos = run(f"g.worldToScreen({n['x']},{n['y']})")
        click(pos['x'],pos['y']+offset,'right')
        h = step(0)
        assert h['action']=='forage' and h['target']==key, (n,h)
        for _ in range(40):
            if step(12)['action'] != 'forage':
                break
        assert node(key)['effect'] is not None
        step(420)
        assert not step(0)['action'] and node(key)['effect'] is None

    def reload():
        assert run('g.save()')
        page.reload(timeout=60000)
        resume(page)
        assert not run('g.getState().saveStatus.autoSaveSuspended')

    run('g.setWorkEnabled(false)')
    tree,rock,fruit = 'obj4809','obj4909','berry-34171'
    assert not run('g.isWalkable(133,135)') and not node(fruit)['visible']
    # Step north from the exterior start to keep both nodes clear of the HUD at 200%.
    assert run('g.goTo(129,140).accepted')
    step(30)
    for zoom in (1, 1.5, 2):
        run(f'g.setZoom({zoom})')
        for key in (tree,rock):
            n=node(key)
            assert n['x']%1==n['y']%1==.5
            pos=run(f"g.worldToScreen({n['x']},{n['y']})")
            for dx,dy in [(0,0),(0,9),(-19,0),(19,0),(0,-9)]:
                click(pos['x']+dx*zoom,pos['y']+dy*zoom)
                assert run('g.getState().selected')[0]==key,(zoom,key,dx,dy)
    print('PASS: center and four edges of resource diamonds select the same node at three zooms')
    run('g.setZoom(1)')
    harvest(tree)
    assert not node(tree)['visible'] and run('g.isWalkable(133,135)')
    assert run('g.colonyState().stock.wood') == 8
    reload()
    assert not node(tree)['visible'] and run('g.isWalkable(133,135)')
    for left in [16,8,0]:
        harvest(rock,9)
        assert node(rock)['amount']==left
        assert run('g.isWalkable(127,138)')==(left==0)
        reload()
        assert node(rock)['amount']==left
    assert run('g.colonyState().stock.stone')==24
    assert run('g.placeBuild("floor",127,138).accepted')
    reload()
    assert run('g.colonyState().plots.some(p=>p.kind==="floor"&&p.x===127.5&&p.y===138.5)')
    print('PASS: tree falls, rock shrinks twice then disappears, route and blueprint survive fresh reload')

    # The small grove and quarry are shared by residents and the hero.
    wood = run('g.getState().workSites.find(s=>s.kind==="wood")')
    tile(wood['x'],wood['y'],'right')
    assert step(0)['target']==wood['id']
    step(480)
    assert run('g.getState().workSites.find(s=>s.kind==="wood").amount')==32
    before=run('g.colonyState().stock.water')
    click(330,675)
    click(918,499)
    tile(wood['x'],wood['y'])
    tile(wood['x'],wood['y'])
    page.keyboard.press('Escape')
    assert run('g.colonyState().stock.water')==before-1
    due=run('g.colonyState().environment.planted')*60
    assert due>0
    reload()

    step(53*60-run('g.getState().simTick'))
    assert 0 < node(fruit)['growth'] < 1 and not node(fruit)['amount']
    step(360)
    assert node(fruit)['amount']==6
    before=run('g.colonyState().inventory.created.food')
    harvest(fruit)
    assert run('g.colonyState().inventory.created.food') == before+6
    assert not node(fruit)['visible']
    wait=node(fruit)['wait']
    reload()
    assert node(fruit)['wait']==wait
    step(wait*60)
    assert node(fruit)['amount']==6
    assert not node(rock)['visible'] and not node(tree)['visible']
    print('PASS: spontaneous berries, ripening, harvest, saved interval and regrowth')

    before=run('g.colonyState().stock.water')
    click(330,675)
    click(916,498)
    assert run('g.getState().buildMode')=='sapling'
    tile(133.5,135.5)
    tile(133.5,135.5)
    page.keyboard.press('Escape')
    assert node(tree)['wait']==120 and run('g.colonyState().stock.water')==before-1
    assert not run('g.isWalkable(133,135)')
    step(3600)
    assert .49<node(tree)['growth']<.51 and node(tree)['amount']==0
    reload()
    assert node(tree)['wait']==60
    step(3599)
    assert not node(tree)['amount']
    step(1)
    assert node(tree)['amount']==8 and not node(rock)['visible']
    harvest(tree)
    assert run('g.colonyState().stock.wood')==24
    assert run('g.save()')
    print('PASS: planted once, one water spent, saved at half growth and harvested only at maturity')

    step(due-run('g.getState().simTick')-1)
    assert run('g.getState().workSites.find(s=>s.kind==="wood").amount')==32
    step(1)
    assert run('g.getState().workSites.find(s=>s.kind==="wood").amount')==40
    assert run('g.colonyState().environment.planted')==0
    print('PASS: settlement tree harvest, one replant charge, 600-second grove restoration after reload')

    # Older v19 saves used next-day deadlines for both trees and stone.
    assert run('''(()=>{const key='grit-land-pixel-save-v19',s=JSON.parse(localStorage[key]);
        s.nodes=[["obj4809",s.simTick+1],["obj4909",s.simTick+1]];
        localStorage[key]=JSON.stringify(s);return g.load()})()''')
    step(60)
    assert not node(tree)['visible'] and not node(rock)['visible']
    assert run('''(()=>{const key='grit-land-pixel-save-v19',s=JSON.parse(localStorage[key]);
        s.nodes=[["obj4909",17,0]];localStorage[key]=JSON.stringify(s);
        return !g.load()&&g.isWalkable(127,138)})()''')
    assert not errors,errors
    print('PASS: legacy timers migrate to depletion and invalid amounts reject safely')


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--executable')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.executable)
        check(browser.new_page(viewport={'width':1280,'height':800}), (args.root/'index.html').resolve().as_uri())
        browser.close()
