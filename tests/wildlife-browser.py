"""Hunting and animal husbandry through real game controls."""
import argparse
from pathlib import Path
from save_helpers import resume
from playwright.sync_api import sync_playwright


def check(page, url):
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
    page.set_default_timeout(5000)
    ev("""() => {
        window.contextEvents=[];
        window.addEventListener('contextmenu', e=>{
            contextEvents.push([e.target.tagName,e.defaultPrevented]);
        });
    }""")
    def animal():
        pt=ev("""()=>{const a=g.wildAnimals().find(q=>q.species==='deer');
                      return g.worldToScreen(a.x,a.y)}""")
        click(pt['x'],pt['y']-10,True)
        menu=page.locator('.wild-menu')
        assert '野生の鹿' in menu.inner_text()
        return menu.locator('button')
    deer='g.colonyState().life.herd.deer'
    menu=animal()
    assert menu.nth(1).is_disabled()
    # On Windows the menu event can arrive after pointerdown opened the modal.
    page.mouse.click(10,10,button='right')
    menu.first.click(button='right')
    events=ev('contextEvents')
    assert len(events)==3 and all(blocked for _,blocked in events),events
    assert not ev('g.getState().hero.action')
    print('PASS: map, modal backdrop and action buttons suppress native menus')
    menu.first.click()
    assert ev('g.getState().hero.action')=='hunt'
    page.keyboard.press('x')
    tick(10)
    assert ev(deer+'.wild')==3 and not ev('g.getState().hero.action')
    page.click('#barn-launch')
    page.click('[data-command=hunt]')
    assert ev('g.getState().hero.action')=='hunt'
    for _ in range(60):
        if ev('g.getState().hero.phase')=='flee':
            break
        tick(6)
    assert ev('g.getState().hero.phase')=='flee'
    page.keyboard.press('x')
    tick(1)
    assert ev(deer+'.wild')==3 and ev('g.colonyState().life.meat')==0
    print('PASS: register starts a real hunt and cancelling after first impact gives no food')
    animal().first.click()
    def follow_hunt(species):
        trace=ev("""species=>{
            const log=[];
            g.setSpeed(1);
            for(let i=0;i<100;i++){
                g.step(6);
                const {hero,player}=g.getState();
                if(!hero.action)break;
                const a=g.wildAnimals().find(q=>q.species===species);
                log.push([hero.phase,Math.hypot(a.x-player.x,a.y-player.y),a.x,a.y]);
            }
            g.setSpeed(0);
            return log;
        }""",species)
        phases=[row[0] for i,row in enumerate(trace) if not i or trace[i-1][0]!=row[0]]
        assert phases.count('flight')==2 and phases.count('aim')==2,phases
        assert all(2.49<=d<=6.01 for phase,d,*_ in trace if phase=='flight')
        assert not ev('g.getState().hero.action')
        return trace
    trace=follow_hunt('deer')
    fleeing=[d for phase,d,*_ in trace if phase=='flee']
    assert fleeing[-1]>fleeing[0]+.2 and not any(t[0]=='charge' for t in trace)
    assert ev(deer+'.hunted')==1 and ev('g.colonyState().life.meat')==3
    assert ev("g.wildAnimals().filter(a=>a.species==='deer').length")==2
    print('PASS: hunting, interruption, target removal and pen restriction')
    page.keyboard.press('b')
    tick()
    click(335,455)
    cell(126,132)
    page.keyboard.press('Escape')
    assert ev('g.logisticsState().some(q=>q.kind==="pen")'),ev('g.logisticsState()')
    until('g.logisticsState().some(q=>q.kind==="pen"&&q.built)')
    animal().nth(1).click()
    assert ev('g.getState().hero.action')=='tame'
    tick(650)
    assert ev(deer+'.count')==1 and ev(deer+'.wild')==1
    cell(127,133)
    assert ev('g.getState().selected[0]')=='log-1'
    click(930,580)
    page.click('[data-animal=deer] [data-command=feed]')
    assert ev(deer+'.fed')==60
    page.keyboard.press('Escape')
    tick(120)
    page.reload()
    resume(page)
    assert ev(deer+'.count')==1 and ev(deer+'.wild')==1 and ev(deer+'.hunted')==1
    assert ev('g.logisticsState().some(q=>q.kind==="pen"&&q.built)')
    assert ev(deer+'.fed')>0
    tick(3600)
    assert ev(deer+'.cycles')==1
    assert not errors,errors
    print('PASS: construction, capture, feeding and autosave recovery')
    # Check retaliation and recovery after resuming.
    page.evaluate('__game.setSpeed(0)')
    dog=ev("""()=>{const a=g.wildAnimals().find(q=>q.species==='dog');
                  return g.worldToScreen(a.x,a.y)}""")
    click(dog['x'],dog['y']-9,True)
    assert '反撃' in page.locator('.wild-menu').inner_text()
    page.locator('.wild-menu button').first.click()
    trace=follow_hunt('dog')
    charges=[d for phase,d,*_ in trace if phase=='charge']
    assert charges[-1]<charges[0] and any(t[0]=='stagger' for t in trace)
    assert ev('g.colonyState().life.herd.dog.hunted')==1
    assert not errors,errors
    print('PASS: two ranged shots, deer flight, dog charge, stagger and repositioning')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--executable')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.executable)
        check(browser.new_page(viewport={'width':1280,'height':800}), (args.root/'index.html').resolve().as_uri())
        browser.close()
