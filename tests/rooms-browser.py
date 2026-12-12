"""An unoccupied room stays open to view, including after migrating a saved roof."""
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
    page.mouse.move(5, 5)
    center = page.evaluate("""()=>{
      const g=__game, key='grit-land-pixel-save-v19', tiles=[];
      g.setWorkEnabled(false);
      // The new exterior start is farther from the northern room. Reveal its plot.
      if(!g.goTo(128,136).accepted)throw Error('room approach blocked');
      g.setSpeed(1);g.step(180);g.setSpeed(0);
      function plan(kind,x,y){
        const r=g.placeBuild(kind,x,y);
        if(!r.accepted)throw Error([kind,x,y,r.reason]);
      }
      for(let x=124;x<=131;x++)for(let y=129;y<=134;y++){
        if(x===124||x===131||y===129||y===134)plan(x===129&&y===134?'door':'wall',x,y);
        else {plan('floor',x,y);tiles.push(x+','+y);}
      }
      g.save();
      const save=JSON.parse(localStorage[key]),c=save.colony,plans=g.colonyState().plots;
      for(const p of c.plots)if(p.status==='planned'){
        const plan=plans.find(q=>q.id===p.id);
        p.status='built';p.progress=plan.seconds;p.closed=p.kind==='door';
        c.inventory.created.wood+=plan.cost;c.inventory.consumed.wood+=plan.cost;
      }
      c.environment.roof=tiles.sort();
      c.environment.temperatures={'125,130':17};
      localStorage[key]=JSON.stringify(save);
      if(!g.load())throw Error('legacy room rejected');
      g.save();
      const env=JSON.parse(localStorage[key]).colony.environment;
      if('roof' in env||env.temperatures['125,130']!==17||!g.load())throw Error('room migration failed');
      g.setSpeed(0);g.setZoom(1.25);g.step(0);
      return g.worldToScreen(128,132);
    }""")
    print('PASS: saved roof discarded, enclosed room and temperature restored')
    box = page.locator('#game').bounding_box()

    def sample():
        return page.evaluate("""({x,y})=>{
          __game.step(0);
          const ctx=document.querySelector('#game').getContext('2d');
          return Array.from(ctx.getImageData(x-10,y-55,90,65).data);
        }""", center)

    away = sample()
    # Hover on the left side so the normal tile highlight stays outside the pixel sample.
    page.mouse.move(box["x"]+(center["x"]-75)*box['width']/1280, box['y']+(center['y']-36)*box['height']/720)
    assert sample() == away, 'hover changed the unoccupied room'
    page.mouse.move(5, 5)
    assert sample() == away and not errors, errors
    print('PASS: no roof appears over an empty room on pointer entry or exit')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--executable')
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable)
        check(browser.new_page(viewport={'width':1280,'height':800}), (args.root/'index.html').resolve().as_uri())
        browser.close()
