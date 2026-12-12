"""Real map input and logistics handoffs, including interrupted deliveries."""
import argparse
from pathlib import Path
from save_helpers import resume
from playwright.sync_api import sync_playwright


def check(page, url, capture=None):
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(url, timeout=60000)
    ev = page.evaluate
    ev('__game.setSpeed(0)')
    page.select_option('#civil-difficulty', 'easy')
    page.click('#start')
    page.wait_for_selector('#boot', state='hidden')
    ev('window.g=__game;g.setSpeed(0)')
    def tick(count=0):
        ev('n=>{if(n)g.setSpeed(1);g.step(n);g.setSpeed(0)}', count)
    def until(expr, limit=60):
        for _ in range(limit):
            if ev(expr):
                return
            tick(120)
        raise AssertionError((expr,ev('[g.logisticsState(),g.colonyState().pawns.map(p=>p.job)]')))
    def click(x,y,right=False):
        b=page.locator('#game').bounding_box()
        page.mouse.click(b['x']+x*b['width']/1280,b['y']+y*b['height']/720,button='right' if right else 'left')
        tick()
    def cell(x,y,right=False):
        pt=ev(f'g.worldToScreen({x}+.5,{y}+.5)')
        click(pt['x'],pt['y'],right)
    def select(id,x,y):
        cell(x,y)
        # A settler standing on a deck receives the click. Try the other
        # visible floor tiles just as the player can.
        if ev('g.getState().selected[0]')!=id:
            building=ev('id=>g.logisticsState().find(q=>q.id===id)',id)
            for dx,dy in [(1,0),(0,1),(0,0)]:
                cell(int(building['x'])+dx,int(building['y'])+dy)
                if ev('g.getState().selected[0]')==id:
                    break
        assert ev('g.getState().selected[0]')==id, ev('g.getState().selected')
    def place(i,x,y):
        page.keyboard.press('b')
        tick()
        click(440+184*i,455)
        cell(x,y)
        return ev('g.getState().selected[0]')
    select('camp',131,139)
    assert ev("g.logisticsState()[0].size===4 && g.logisticsState()[0].used===20")
    click(984,462)
    assert not ev("g.getState().selected.length")
    click(930,145)
    assert place(0,129,134)=='log-1'
    assert place(1,126,132)=='log-2'
    tick(900)
    page.reload(timeout=60000)
    resume(page)
    until('g.logisticsState().every(q=>q.built)',180)
    page.reload(timeout=60000)
    resume(page)
    print('PASS: open hub, order cart and warehouse, reload while building and after completion')
    ev("g.setWorkEnabled(false);g.setSpeed(0);g.step(0)")
    select('log-2',127,133)
    click(935,432)
    click(1079,394)
    assert ev('g.logisticsState()[1].targets.food===-1&&g.logisticsState()[1].targets.stone===5')
    ev('g.setWorkEnabled(true)')
    until('g.logisticsState()[1].items.stone>=5')
    ev('g.setWorkEnabled(false)')
    page.keyboard.press('Escape')
    tick()
    page.reload(timeout=60000)
    resume(page)
    print('PASS: warehouse permission and target via real buttons, automatic refill')
    cart=ev('g.logisticsState()[2]')
    cell(int(cart['x']),int(cart['y']),True)
    until("g.logisticsState()[2].held")
    # A shared cart may already contain supplies collected by residents.
    load=ev('g.logisticsState()[2].items.wood')+8
    cell(133,135,True)
    until(f'g.logisticsState()[2].items.wood==={load}')
    page.keyboard.press('x')
    tick()
    assert ev('!g.logisticsState()[2].held')
    page.reload(timeout=60000)
    resume(page)
    assert ev('g.logisticsState()[2].items.wood')==load
    cart=ev('g.logisticsState()[2]')
    cell(int(cart['x']),int(cart['y']),True)
    until('g.logisticsState()[2].held')
    wood=ev('g.logisticsState()[0].items.wood')
    cell(131,139,True)
    until('!g.logisticsState()[2].held')
    assert ev('g.logisticsState()[0].items.wood')==wood+load
    print('PASS: right click hitch, harvest, detach, restore cart load, reattach and unload')
    cell(122,140)
    assert ev('g.getState().selected[0]')=='obj4966'
    click(932,521)
    assert ev('g.colonyState().logistics.orders.length>=2')
    ev('g.setWorkEnabled(true)')
    until('g.logisticsState()[2].mode==="collect" && g.logisticsState()[2].items.wood>0')
    page.reload(timeout=60000)
    resume(page)
    if capture:
        tick(220)
        page.locator('#game').screenshot(path=capture)
    until('g.colonyState().pawns.some(p=>p.job?.op==="unload")')
    page.reload(timeout=60000)
    resume(page)
    until('!g.logisticsState()[2].used && g.logisticsState()[2].mode==="park"')
    page.reload(timeout=60000)
    resume(page)
    assert not errors,errors
    print('PASS: patch designation, remote automatic loading, save in transit, unload and park')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--executable')
    parser.add_argument('--capture')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.executable)
        check(browser.new_page(viewport={'width':1280,'height':800}), (args.root/'index.html').resolve().as_uri(),args.capture)
        browser.close()
