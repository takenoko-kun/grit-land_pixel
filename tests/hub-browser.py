"""SYS-019. Real navigation, hub services and migration of formerly walkable halls."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
from save_helpers import open_fixture, resume


def check(page, url):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    open_fixture(page, url)
    ev = page.evaluate
    ev("window.g=__game;g.setSpeed(0)")
    page.click("#start")
    page.wait_for_selector("#boot", state="hidden")
    ev("""() => {
      g.setSpeed(0);
      const h=g.logisticsState()[0];
      if(h.size!==4||h.id!=='camp')throw Error('wrong hall size');
      const x0=Math.floor(h.x)-3,y0=Math.floor(h.y)-1;
      window.inside=p=>{
        const x=Math.floor(p.x)-x0,y=Math.floor(p.y)-y0;
        return x>=0&&x<2&&y>=0&&y<2||x===3&&y===3;
      };
      window.checkAll=()=>{
        const s=g.getState(),c=s.colony;
        for(const p of [s.player,...c.pawns,...c.defense.enemies,...c.logistics.carts,
                        ...c.stopReservations,...c.stopOccupancy]){
          if(inside(p)||!g.isWalkable(p.x,p.y))throw Error('on deck '+JSON.stringify(p));
        }
      };
      for(let x=x0;x<x0+4;x++)for(let y=y0;y<y0+4;y++){
        if(g.isWalkable(x,y)===inside({x,y})||g.isWalkable(x+.99,y+.99)===inside({x,y})||g.canPlaceBuild('wall',x,y).accepted)
          throw Error('open hall cell '+[x,y]);
      }
      checkAll();
      window.key='grit-land-pixel-save-v19';
      if(!g.save())throw Error('initial save');
      window.startSave=localStorage[key];
    }""")
    print("PASS: 5 blocked, 11 walkable, 16 reserved, founders and hero outside")
    # Cross the hall from left to right by both keyboard and pathfinding.
    ev('''()=>{
      if(!g.goTo(131,139).accepted)throw Error('closed plaza');
      g.setSpeed(1);g.step(180);g.setSpeed(0);
      const p=g.getState().player;
      if(p.x!==131.5||p.y!==139.5||!g.save()||!g.load())throw Error('plaza stop');
    }''')
    assert ev("g.goTo(129,138).accepted")
    ev("g.setSpeed(1);g.step(90);g.setSpeed(0)")
    page.keyboard.down("s")
    page.keyboard.down("d")
    ev("g.setSpeed(1);g.step(90);g.setSpeed(0);checkAll()")
    page.keyboard.up("d")
    page.keyboard.up("s")
    assert ev("g.getState().player.x>129.5 && g.getState().player.x<=130-3/16+1e-8")
    ev("""() => {
      if(!g.goTo(134,138).accepted||g.getState().player.pathLength<2)throw Error('no detour');
      g.setSpeed(1);
      for(let i=0;i<80;i++){g.step(3);checkAll();}
      g.setSpeed(0);
      if(g.getState().player.x!==134.5||g.getState().player.y!==138.5)throw Error('detour failed');
      if(!g.welcomeMigrant().accepted)throw Error('entrance blocked');
      checkAll();
      if(!g.save()||!g.load())throw Error('migrant save');
    }""")
    print("PASS: keyboard stops at edge, path bends around hall, migrant enters outside")
    ev("""() => {
      // Simulate a pre-fix v19 save, including a formerly valid straight route.
      const old=JSON.parse(startSave),c=old.colony;
      delete c.logistics.solid;
      Object.assign(old.player,{x:130.5,y:137.5});
      const initial=[[132,137],[134,138],[133,139]];
      c.pawns.forEach((p,i)=>{
        const [x,y]=initial[i];
        p.x=x+.5;p.y=y+.5;p.occupiedStop={x:p.x,y:p.y};
      });
      localStorage[key]=JSON.stringify(old);
      if(!g.load()||!g.save())throw Error('old founder migration');
      checkAll();
      const fresh=localStorage[key];
      if(JSON.stringify(JSON.parse(fresh).colony.inventory)!==JSON.stringify(c.inventory))throw Error('stock changed');
      if(!g.load()||!g.save()||localStorage[key]!==fresh)throw Error('migration not stable');
      Object.assign(old.player,{x:129.5,y:138.5,path:[{x:134,y:138}],walking:true});
      localStorage[key]=JSON.stringify(old);
      if(!g.load()||g.getState().player.pathLength||!g.save())throw Error('stale crossing');
      checkAll();
      g.setSpeed(1);
      for(let i=0;i<60;i++){g.step(60);checkAll();}
      g.setSpeed(0);
      if(!g.save()||!g.load())throw Error('work after migration');
    }""")
    print("PASS: old starts and crossing path repaired, stock intact, repeat saves stable")
    page.reload(timeout=60000)
    resume(page)
    assert ev("g.isWalkable(131,139)&&!g.isWalkable(133,140)&&!g.getState().saveStatus.autoSaveSuspended")
    assert not errors, errors
    print("PASS: title resume preserves collision and automatic saving")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--executable")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable)
        check(browser.new_page(viewport={"width": 1280, "height": 800}), (args.root/"index.html").resolve().as_uri())
        browser.close()
