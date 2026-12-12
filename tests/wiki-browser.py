"""Exercise the actual Wiki tab, including the Japanese search field and the game handoff."""
import argparse
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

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
    assert "研究を始める" in page.locator("article h2").inner_text()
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
    keys.press("b")
    assert evaluate("__game.getState().buildMode")== "wall"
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
    assert evaluate("__game.save() && __game.load()")
    print("PASS: alerts refresh, building state, pausing, live setting, return, save and restore")
    page.goto(url + "?release=1#wiki")
    page.wait_for_function("!!window.__game")
    assert not page.locator("#developer-tools").count()
    assert not errors, errors
    context.close()
    print("PASS: release preview has no Wiki tab and no page exceptions")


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
        finally:
            browser.close()
            server.shutdown()
