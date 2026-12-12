"""Exercise the unmodified title, crash journal, independently advancing games and legacy import."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright


def worlds(page):
    return page.evaluate("""async()=>{
      const db=await new Promise((ok,fail)=>{
        const r=indexedDB.open('grit-land-pixel-villages');
        r.onsuccess=()=>ok(r.result);r.onerror=fail;
      });
      const tx=db.transaction(['villages','worlds']);
      const a=tx.objectStore('villages').getAll(),b=tx.objectStore('worlds').getAll();
      await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=fail});
      db.close();
      return a.result.map((v,i)=>({...v,raw:b.result[i],tick:JSON.parse(b.result[i]).simTick}));
    }""")


def check(browser, url, output=None):
    context=browser.new_context(viewport={'width':1280,'height':800})
    errors=[]
    def new_page():
        p=context.new_page()
        p.set_default_timeout(15000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url,timeout=90000)
        p.wait_for_selector('#start:enabled')
        return p
    def create(p,name,difficulty):
        p.fill('#village-name',name)
        p.select_option('#civil-difficulty',difficulty)
        p.evaluate('__game.setSpeed(0)')
        p.click('#start')
        p.wait_for_selector('#boot',state='hidden')
        assert p.evaluate('__game.getState().simTick')==0
    def choose(p,name):
        p.click('#continue')
        p.locator('.village-row').filter(has_text=name).first.click()
    def title(p):
        p.reload(timeout=90000)
        p.wait_for_selector('#continue:enabled')
    def capture(p,name):
        if output:
            output.mkdir(parents=True,exist_ok=True)
            p.mouse.move(0,0)
            p.locator('#stage').screenshot(path=output/(name+'.png'))
    p=new_page()
    assert p.is_disabled('#continue') and p.inner_text('#start')=='はじめから'
    assert p.evaluate('!__game.save&&!__game.load')
    create(p,'古道の村','hard')
    p.evaluate('__game.setSpeed(1);__game.step(270);__game.setSpeed(0)')
    first=worlds(p)
    assert len(first)==1 and 0<first[0]['tick']<=270, [(r['name'],r['tick']) for r in first]
    title(p)
    create(p,'北の開拓地','normal')
    p.evaluate('__game.setSpeed(1);__game.step(45);__game.setSpeed(0)')
    title(p)
    create(p,'ねこすけの里','easy')
    title(p)
    capture(p,'title-autosave')
    p.click('#continue')
    p.wait_for_selector('.village-row')
    assert p.locator('.village-row strong').all_inner_texts()==['ねこすけの里','北の開拓地','古道の村']
    capture(p,'village-picker')
    p.locator('.village-row').last.click()
    p.wait_for_selector('#boot',state='hidden')
    assert p.evaluate('__game.getState().simTick===270&&__game.campaignState().difficulty==="hard"')
    print('PASS: independent games, list order, difficulty, periodic save, pagehide and latest-only resume')
    other=new_page()
    choose(other,'古道の村')
    other.wait_for_selector('#title-notice:visible')
    assert '別のタブ' in other.inner_text('#title-notice') and other.is_visible('#boot')
    other.locator('.village-row').filter(has_text='北の開拓地').click()
    other.wait_for_selector('#boot',state='hidden')
    assert other.evaluate('__game.getState().simTick===45')
    other.close()
    print('PASS: simultaneous readers cannot take over a playing village, another village stays available')
    if p.is_visible('#dev-tab-game'):
        p.evaluate("__game.demoInjury('settler-1','torso',100);__game.step(1)")
        assert next(x for x in worlds(p) if x['name']=='古道の村')['living']==2
        p.evaluate("__game.demoInjury('settler-2','torso',100);__game.demoInjury('settler-3','torso',100);__game.step(1)")
        assert next(x for x in worlds(p) if x['name']=='古道の村')['phase']=='defeat'
        title(p)
        choose(p,'古道の村')
        p.wait_for_selector('#civil-panel')
        assert p.evaluate('__game.campaignState().phase==="defeat"&&__game.campaignState().living===0')
        print('PASS: immediate loss and defeat persisted without waiting four seconds, reload cannot undo them')
    title(p)
    create(p,'古道の村','easy')
    assert len(worlds(p))==4
    p.evaluate("""()=>{
      window.setItem=Storage.prototype.setItem;
      Storage.prototype.setItem=()=>{throw new Error('test quota')};
      __game.setSpeed(1);__game.step(250);
    }""")
    assert p.is_visible('#save-warning') and p.evaluate('__game.getState().simSpeed===0&&!__game.setSpeed(1)')
    p.evaluate('Storage.prototype.setItem=window.setItem;__game.step(250)')
    assert not p.is_visible('#save-warning')
    before=p.evaluate('__game.getState().simTick')
    p.evaluate("""()=>{
      // Simulate closing before the asynchronous commit can even start.
      IDBDatabase.prototype.transaction=()=>{throw Error('interrupted commit')};
      __game.setSpeed(1);__game.step(10);__game.setSpeed(0);
    }""")
    title(p)
    choose(p,'古道の村')
    p.wait_for_selector('#boot',state='hidden')
    assert p.evaluate('__game.getState().simTick')==before+10
    assert len(worlds(p))==4
    print('PASS: duplicate names, quota stop, automatic retry and journal recovery without extra entries')
    title(p)
    p.evaluate("raw=>localStorage.setItem('grit-land-pixel-save-v19',raw)",first[0]['raw'])
    title(p)
    choose(p,'これまでの集落')
    p.wait_for_selector('#boot',state='hidden')
    p.wait_for_function("!localStorage.getItem('grit-land-pixel-save-v19')")
    assert p.evaluate('__game.campaignState().difficulty==="hard"') and len(worlds(p))==5
    title(p)
    p.click('#continue')
    p.wait_for_selector('.village-row')
    assert p.locator('.village-row').count()==5
    print('PASS: v19 appears once in the list and migrates only after commit')
    assert not errors,errors
    context.close()
    # A malformed legacy record must not be overwritten by creating a new one.
    context=browser.new_context(viewport={'width':375,'height':812},has_touch=True)
    p=new_page()
    p.evaluate("localStorage.setItem('grit-land-pixel-save-v19','{bad')")
    title(p)
    p.tap('#continue')
    p.wait_for_selector('.village-row:disabled')
    p.tap('#village-back')
    create(p,'','easy')
    assert p.evaluate("localStorage.getItem('grit-land-pixel-save-v19')==='{bad'&&!!__game.getState().saveStatus.name")
    title(p)
    p.tap('#continue')
    p.locator('.village-row:enabled').first.tap()
    p.wait_for_selector('#boot',state='hidden')
    assert not errors,errors
    print('PASS: mobile input, automatic naming, corrupt record isolated and retained')
    context.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--url')
    parser.add_argument('--executable')
    parser.add_argument('--output',type=Path)
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.executable)
        check(browser,args.url or (args.root/'index.html').resolve().as_uri(),args.output)
        browser.close()
