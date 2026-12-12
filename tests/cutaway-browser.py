"""Compare a paused scene with and without completed foreground walls."""
import argparse
from pathlib import Path
from save_helpers import open_fixture
from playwright.sync_api import sync_playwright


def check(page, url):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    open_fixture(page, url)
    page.evaluate('__game.setSpeed(0)')
    page.click('#start')
    page.wait_for_selector('#boot', state='hidden')
    # Prepare an isolated save at the starting clearing. Keep the wood ledger balanced.
    result = page.evaluate("""()=>{
      const g=__game, key='grit-land-pixel-save-v19';
      const pixels=(y,h)=>document.querySelector('#game').getContext('2d').getImageData(548,y,165,h).data;
      function load(){
        if(!g.load())throw Error('invalid fixture');
        g.setSpeed(0);g.setZoom(2);g.step(0);
      }
      function finish(cells){
        const ids=cells.map(([x,y,kind])=>{
          const r=g.placeBuild(kind,x,y);
          if(!r.accepted)throw Error([x,y,r.reason]);
          return r.id;
        });
        g.save();
        const save=JSON.parse(localStorage[key]),inv=save.colony.inventory,plans=g.colonyState().plots;
        for(const p of save.colony.plots)if(ids.includes(p.id)){
          const plan=plans.find(k=>k.id===p.id);
          p.status='built';p.progress=plan.seconds;p.closed=p.kind==='door';
          inv.created.wood+=plan.cost;inv.consumed.wood+=plan.cost;
        }
        localStorage[key]=JSON.stringify(save);
        load();
        return ids;
      }
      // Stay outside the camp light so physical light blocking cannot change the comparison.
      g.setWorkEnabled(false);g.save();
      const initial=JSON.parse(localStorage[key]);
      Object.assign(initial.player,{x:128.5,y:132.5});
      localStorage[key]=JSON.stringify(initial);
      load();
      // At 200% the nearest base is at y=384. Its highest corner stays below y=345.
      const upper=()=>pixels(255,90),lower=()=>pixels(345,125);
      const bare=upper(),ground=lower();
      const front=finish([[127,134,'wall'],[128,134,'wall'],[129,134,'door'],[130,134,'wall'],[129,133,'wall']]);
      const closedBase=lower();
      const changed=upper().reduce((n,b,i)=>n+(b!==bare[i]),0);
      const blocked=front.every(id=>{const p=g.colonyState().plots.find(p=>p.id===id);return !g.isWalkable(p.x,p.y);});
      const opens=g.setDoorClosed(front[2],false)&&g.isWalkable(129.5,134.5);
      g.step(0);
      const openBase=lower();
      const openChanged=upper().reduce((n,b,i)=>n+(b!==bare[i]),0);
      const closes=g.setDoorClosed(front[2],true)&&!g.isWalkable(129.5,134.5);
      finish([[126,134,'wall'],[128,131,'wall']]);
      const zooms=[1,1.5,2].map(z=>{g.setZoom(z);g.step(0);return g.developerInfo()?.architecture.cutaways;});
      return {front,changed,openChanged,blocked,opens,closes,zooms,
        baseVisible:closedBase.some((v,i)=>v!==ground[i])&&openBase.some((v,i)=>v!==ground[i]),
        doorChanged:openBase.some((v,i)=>v!==closedBase[i])};
    }""")
    assert result['changed'] == result['openChanged'] == 0, result
    assert result['baseVisible'] and result['doorChanged'], result
    assert result['blocked'] and result['opens'] and result['closes'], result
    if result['zooms'][0] is not None:  # Release builds omit developer diagnostics.
        assert all(ids == result['front'] for ids in result['zooms']), result
        print('PASS: rear and distant walls remain visible at three zooms')
    print('PASS: upper panels absent at 200%, bases and door state visible, collision preserved')
    box = page.locator('#game').bounding_box()

    def select(dy):
        pos = page.evaluate('__game.worldToScreen(127.5,134.5)')
        page.mouse.click(box['x']+pos['x']*box['width']/1280, box['y']+(pos['y']+dy)*box['height']/720)
        return page.evaluate('__game.step(0).selected')
    wall = result['front'][0]
    for zoom in (1, 1.5, 2):
        page.evaluate('z=>{__game.setZoom(z);__game.step(0)}', zoom)
        assert wall in select(0)
        assert wall in select(-14*zoom)
        assert wall not in select(-30*zoom)
    print('PASS: the base and its tile select the wall, clicks above pass through')
    restored = page.evaluate("""()=>{
      const g=__game;g.input('d');g.setSpeed(1);g.step(50);g.input('');g.setSpeed(0);g.step(0);
      return g.developerInfo()?.architecture.cutaways;
    }""")
    assert restored is None or wall not in restored, restored
    assert wall in select(-60)
    assert not errors, errors
    print('PASS: moving out of range restores the wall')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--executable')
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable)
        check(browser.new_page(viewport={'width':1280,'height':800}), (args.root/'index.html').resolve().as_uri())
        browser.close()
