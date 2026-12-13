"""Exercise the actual Wiki tab, including the Japanese search field and the game handoff."""
import argparse
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from save_helpers import resume
from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_wiki(browser, url):
    context = browser.new_context(viewport={"width": 1280, "height": 800}, has_touch=True)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(7000)
    page.goto(url + "#wiki")
    page.locator(".wk-hero").wait_for()
    search = page.get_by_role("searchbox")
    keys = page.keyboard
    evaluate = page.evaluate
    assert page.locator('#dev-tab-wiki[aria-selected="true"]').is_visible()
    assert not page.locator("#stage").is_visible()
    assert not page.locator('.wk-shell [fill="undefined"]').count()
    assert not page.locator(".wk-alerts").count()
    print("PASS: direct link before play, artwork, developer controls")

    # Visit through real links, including the related articles generated at runtime.
    count = evaluate("""() => {
      const $=s=>document.querySelector('.wk-shell '+s);
      $('nav [data-page=all]').click();
      const all=window.GritWikiArticles;
      if(document.querySelectorAll('.wk-row').length!==all.length)throw Error('incomplete listing');
      for(const {id,title} of all){
        $('.wk-row[data-article="'+id+'"]').click();
        const el=$('article');
        if(el.querySelector('h2').textContent!==title || !el.querySelector('li') ||
          /NaN|undefined|null/.test(el.innerText))throw Error(id+' missing data');
        if(!el.querySelector('.wk-jump') || [...el.querySelectorAll('[data-article]')].some(
          b=>!all.some(a=>a.id===b.dataset.article)))throw Error(id+' bad links');
        const sizes={resources:4,landmarks:7,collect:24};
        if(sizes[id] && el.querySelectorAll('tbody tr').length!==sizes[id])throw Error(id+' table');
        if(id==='resources' && !el.innerText.includes('124, 136'))throw Error('missing wood coordinates');
        $('[data-back]').click();
      }
      return all.length;
    }""")
    assert count >= 84
    print(f"PASS: opened all {count} articles, links and three live tables")
    keys.press("/")
    assert search.evaluate("el=>el===document.activeElement")
    search.fill("白霧の滝")
    assert page.locator(".wk-row").first.get_attribute("data-article") == "landmarks"
    search.fill("研究　進まない")
    assert page.locator(".wk-row").first.get_attribute("data-article") == "work-research"
    search.evaluate("""el=>el.dispatchEvent(new KeyboardEvent('keydown',
                       {key:'Enter',bubbles:true,isComposing:true}))""")
    assert not page.locator(".wk-shell article").count()
    keys.press("Enter")
    assert page.locator(".wk-shell article h2 mark").count() >= 1
    page.locator("[data-pin]").click()
    page.locator("article .wk-jump").first.click()
    keys.press("Escape")
    assert "技術ツリーの使い方" in page.locator("article h2").inner_text()
    keys.press("Escape")
    assert search.input_value() == "研究　進まない"
    search.fill('<b>不存在</b>')
    assert page.locator(".wk-empty").is_visible() and not page.locator(".wk-row").count()
    page.locator("[data-clear]").click()
    assert page.locator(".wk-hero").is_visible()
    page.reload()
    page.locator('nav [data-page="saved"]').click()
    assert page.locator(".wk-row").count() == 1
    page.locator(".wk-row").click()
    assert page.locator("[data-pin]").get_attribute("aria-pressed") == "true"
    page.locator("[data-pin]").click()
    keys.press("Escape")
    assert page.locator(".wk-empty").is_visible()
    print("PASS: dynamic table search, IME guard, highlighting, navigation, no hits, bookmarks after reload")

    for width, height in [(320, 640), (375, 812), (601, 820), (844, 390), (1024, 768)]:
        page.set_viewport_size({"width": width, "height": height})
        page.locator(".wk-brand").tap()
        if width <= 810:
            page.locator(".wk-main select").select_option("work")
            page.locator(".wk-row").first.tap()
            keys.press("Escape")
            page.locator(".wk-brand").tap()
        page.locator('.wk-problems [data-article="world-water"]').tap()
        assert page.locator("article h2").inner_text().startswith("水が足りない")
        assert evaluate("""() => [...document.querySelectorAll(
            '#developer-tools,#dev-header,#dev-tabs,#dev-panel,.wk-shell,.wk-scroll,.wk-main,article'
          )].every(n=>n.scrollWidth<=n.clientWidth+1)"""), width
        assert evaluate("""() => document.querySelector('#dev-panel').scrollHeight
                 <=document.querySelector('#dev-panel').clientHeight+1"""), width
    print("PASS: touch navigation and responsive reading at 320, 375, 601, 844 and 1024 px")

    page.set_viewport_size({"width": 1280, "height": 720})
    page.locator(".wk-brand").click()
    page.locator(".wk-return").click()
    evaluate("__game.setSpeed(0)")
    page.click("#start")
    page.wait_for_selector('#boot', state='hidden')
    keys.press("b")
    assert evaluate("__game.getState().buildMode") == "catalog"
    evaluate("__game.step(0)")
    box = page.locator("#game").bounding_box()
    page.mouse.click(box["x"] + box["width"] * 348/1280, box["y"] + box["height"] * 550/720)
    assert evaluate("__game.getState().buildMode") == "wall"
    evaluate("__game.setWorkEnabled(false)")
    page.click("#dev-tab-wiki")
    page.locator('.wk-alerts [data-article="work-idle"]').click()
    assert "住民が働かない" in page.locator("article h2").inner_text()
    keys.press("Escape")
    keys.press("Escape")
    assert evaluate("__game.getState().buildMode==='wall' && __game.getState().simSpeed===0")
    keys.press("Escape")
    assert evaluate("__game.getState().buildMode===null")
    evaluate("__game.setWorkEnabled(true)")
    page.click("#dev-tab-info")
    page.locator("[data-live-run]").check()
    evaluate("__game.setSpeed(2)")
    page.wait_for_function("__game.getState().simTick>0")
    page.click("#dev-tab-wiki")
    assert not page.locator('.wk-alerts [data-article="work-idle"]').count()
    before = evaluate("__game.getState().simTick")
    assert not evaluate("__game.developerInfo().live")
    search.fill("ﾍﾞｯﾄﾞ")
    keys.press("Enter")
    page.wait_for_timeout(600)
    assert evaluate("__game.getState().simTick") == before
    assert "寝床" in page.locator("article h2").inner_text()
    page.click("#dev-tab-info")
    assert page.locator("[data-live-run]").is_checked()
    page.wait_for_function(f"__game.getState().simTick>{before}")
    page.click("#dev-tab-wiki")
    assert "寝床" in page.locator("article h2").inner_text()
    page.locator(".wk-return").click()
    assert evaluate("__game.getState().simSpeed") == 2
    page.goto(url)
    resume(page)
    assert evaluate("__game.getState().simSpeed===2")
    print("PASS: alerts refresh, building state, pausing, live setting, return, save and restore")
    page.goto(url + "?release=1#wiki")
    page.wait_for_function("!!window.__game")
    assert not page.locator("#developer-tools").count()
    assert not errors, errors
    context.close()
    print("PASS: release preview has no Wiki tab and no page exceptions")


def check_database(browser, url):
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url + "#wiki-db")
    page.locator(".wk-catalog").first.wait_for()
    assert page.locator(".wk-catalog button").count() >= 34
    total = page.evaluate("""() => {
      const $=s=>document.querySelector('.wk-shell '+s);
      const state=()=>JSON.stringify(__game.getState().colony), before=state();
      const ids=new Set(GritWikiArticles.map(a=>a.id));
      let n=0;
      for(const link of document.querySelectorAll('.wk-catalog button')){
        const key=link.dataset.db;
        $('nav [data-db="'+key+'"]').click();
        const width=$('.wk-grid thead tr').cells.length;
        for(const entry of document.querySelectorAll('.wk-entry')){
          if(entry.cells.length!==width)throw Error('Columns: '+key);
          const i=entry.querySelector('button').dataset.expand;
          $('[data-expand="'+i+'"]').click();
          const ref=$('.wk-extra [data-article]');
          if(!ref || !ids.has(ref.dataset.article))throw Error('Guide: '+key+' '+i);
          if(/undefined|NaN|\\[object Object\\]/.test($('main').textContent))throw Error('Data: '+key+' '+i);
          n++;
        }
      }
      if(before!==state())throw Error('Wiki changed the colony');
      return n;
    }""")
    assert total >= 199
    print(f"PASS: all {total} database entries and guide references, no colony changes")
    page.click("nav [data-db=buildings]")
    page.click('[data-order="1"]')
    costs = list(map(int, page.locator('.wk-entry td:first-of-type').all_inner_texts()))
    assert len(costs) == 6 and costs == sorted(costs)
    local = page.locator('[data-local]')
    local.fill("カマド")
    assert page.locator(".wk-entry").count() == 1
    local.fill("製粉台")
    page.click('.wk-entry button')
    page.locator('[data-qty]').fill("3")
    assert "18" in page.locator("output b").inner_text()
    page.click('.wk-extra [data-article]')
    page.keyboard.press("Escape")
    assert local.input_value() == "製粉台" and page.locator('[data-qty]').input_value() == "3"
    search = page.get_by_role('searchbox')
    search.fill("製粉台")
    page.click(".wk-modes [data-mode=guide]")
    assert search.input_value() == "製粉台" and page.locator(".wk-row[data-article]").count()
    page.click(".wk-modes [data-mode=index]")
    search.press('Enter')
    assert "製粉台" in page.locator('[aria-expanded=true]').inner_text()
    page.click("nav [data-db=recipes]")
    page.locator('.wk-entry button').filter(has_text="乾燥パン").click()
    page.locator('[data-qty]').fill("3")
    assert "食料 ×12" in page.locator("output").inner_text()
    print("PASS: sorting, filters, scope, Enter, construction and batch calculations, back")
    page.click("nav [data-db=places]")
    page.click('.wk-pin[data-point="5"]')
    selected = page.locator('.wk-map-selection')
    assert "白霧の滝" in selected.inner_text()
    page.click('.wk-map-step [aria-label="次の地点"]')
    assert "白霧の滝" not in selected.inner_text()
    page.click('.wk-map-tabs [data-db=treasure]')
    assert page.locator(".wk-pin").count() == 24
    for width in (320, 375, 844, 1024):
        page.set_viewport_size({"width": width, "height": 760})
        for key in ("treasure", "recipes", "residents", "index"):
            page.evaluate("k=>document.querySelector('nav [data-db='+k+']').click()", key)
            overflow = page.evaluate("""() => [...document.querySelectorAll('#dev-panel,.wk-reader,.wk-modes,.wk-scroll,main')]
                .filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className)""")
            assert not overflow, (width, key, overflow)
    print("PASS: map pins, navigation and compact layouts")
    page.set_viewport_size({"width": 1280, "height": 800})
    page.goto(url + "?chart=1#wiki-chart")
    page.locator(".wk-route").wait_for()
    assert page.locator(".wk-route section [data-article]").count() == 8
    assert page.locator(".wk-route section [data-db]").count() == 8
    page.click(".wk-return")
    page.click("#start")
    page.wait_for_selector('#boot', state='hidden')
    page.evaluate("__game.setSpeed(0)")
    from save_helpers import build_pen
    build_pen(page)
    page.click("#barn-launch")
    page.click("[data-animal=sheep] [data-command=tame]")
    page.click("#dev-tab-wiki")
    page.click(".wk-modes [data-mode=index]")
    page.click("nav [data-db=animals]")
    sheep = page.locator(".wk-entry").filter(has=page.get_by_text("羊", exact=True))
    assert sheep.locator("td").nth(1).inner_text() == "1"
    assert not errors, errors
    page.close()
    print("PASS: walkthrough links and live herd on re-entry")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--executable")
    options = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(root))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=options.executable)
        try:
            check_wiki(browser, f"http://127.0.0.1:{server.server_port}/")
            check_database(browser, f"http://127.0.0.1:{server.server_port}/")
        finally:
            browser.close()
            server.shutdown()
