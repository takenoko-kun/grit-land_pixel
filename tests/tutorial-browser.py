"""Follow the actual in-game targets. No skill, research or resource fixtures."""
import argparse
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from save_helpers import resume
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def play(browser, url, touch, realtime):
    page = browser.new_page(viewport={"width": 375 if touch else 1280, "height": 812 if touch else 800},
                            has_touch=touch)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(8000)
    page.goto(url + "#tutorial", timeout=60000)
    page.click("#lesson-start")
    card = page.locator("#lesson-card")
    card.wait_for()
    assert page.evaluate("__game.getState().simSpeed === 0")
    visited, milestones = set(), []
    reloaded = False
    for _ in range(180):
        assert not errors, errors
        if page.is_visible("#civil-panel"):
            page.wait_for_selector("#civil-close.lesson-target")
            assert "徴兵" in page.inner_text("#lesson-strip")
            # Touch can open the journal during the two animation frames above.
            # Read its real stage before closing the panel advances the lesson.
            assert card.get_attribute("data-stage") == "journal"
            if "journal" not in visited:
                visited.add("journal")
                milestones.append("journal")
            page.click("#civil-close")
            page.wait_for_selector('#lesson-card[data-stage="save"]')
        stage, target = card.evaluate("c=>[c.dataset.stage,c.dataset.target]")
        if stage not in visited:
            visited.add(stage)
            milestones.append(stage)
        if stage == "done":
            break
        if stage == "study" and not reloaded:
            assert page.evaluate("__game.colonyState().plots.some(p=>p.kind==='mill'&&p.status==='built')")
            page.reload(timeout=60000)
            resume(page)
            assert card.get_attribute("data-stage") == "study"
            reloaded = True
            continue
        box = card.bounding_box()
        assert box and 0 <= box['x'] and box['x'] + box['width'] <= page.viewport_size['width'] + 1, box
        assert 0 <= box['y'] and box['y'] + box['height'] <= page.viewport_size['height'] + 1, box
        if not target:
            if page.is_visible("#lesson-primary"):
                page.click("#lesson-primary")
            elif realtime:
                page.wait_for_function("""() => {
                    const c=document.querySelector('#lesson-card');
                    return c.dataset.target || c.dataset.stage==='done' || !document.querySelector('#civil-panel').hidden;
                }""", timeout=60000)
            else:
                # Advance only the game's normal fixed-step clock, at its selected speed.
                page.evaluate("__game.step(120)")
            continue
        if touch:
            page.tap("#lesson-primary")
        elif target == 'civil-launch':
            page.click("#civil-launch.lesson-target")
        else:
            mark = page.locator("#lesson-marker").bounding_box()
            assert mark, (stage, target)
            x, y = mark['x'] + mark['width']/2, mark['y'] + mark['height']/2
            assert page.evaluate("([x,y])=>document.elementFromPoint(x,y).id", [x,y]) == "game", (stage, target)
            page.mouse.click(x, y, button="right" if stage in ("walk", "wood") and target == "tile" else "left")
        page.evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))")
    assert milestones == "home jobs wood bed walk map return mill study field harvest journal save done".split(), milestones
    assert page.evaluate("""() => {
      const g=__game, s=g.colonyState();
      return ['bed','mill'].every(k=>s.plots.some(p=>p.kind===k&&p.status==='built')) &&
        g.developmentState().unlocked.includes('wheat_cultivation') && g.developmentState().workEarned.medical>=7.999999 && !g.setResearch &&
        g.farmingState().tiles.length>0 && s.stock.grain>=6 && g.campaignState().waves===0 &&
        g.getState().saveStatus.updated>0;
    }""")
    page.click("#lesson-primary")
    page.wait_for_function("__game.getState().simSpeed===1")
    assert not card.is_visible()
    page.reload(timeout=60000)
    resume(page)
    assert not card.is_visible() and page.evaluate("__game.colonyState().stock.grain>=6")
    assert not errors, errors
    page.close()
    print("PASS: ten chapters, mill checkpoint, real harvest, autosave and normal continuation",
          "touch" if touch else "mouse")


def detours(browser, url):
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(6000)
    page.goto(url, timeout=60000)
    page.click("#start")
    page.wait_for_selector('#boot', state='hidden')
    page.click("#lesson-open")
    page.keyboard.press("m")
    page.wait_for_selector('[data-target="地図を閉じる"]')
    page.keyboard.press("Escape")
    page.wait_for_selector('[data-target="集落"]')
    page.evaluate("__game.setWorkEnabled(false)")
    page.keyboard.press("c")
    page.wait_for_selector('[data-target="仕事管理"]')
    page.mouse.click(*center(page.locator("#lesson-marker")))
    page.wait_for_selector('[data-target="work-toggle"]')
    page.mouse.click(*center(page.locator("#lesson-marker")))
    page.wait_for_selector('[data-target="集落を閉じる"]')
    assert page.evaluate("__game.workState().enabled")
    page.keyboard.press("Escape")
    page.click("#lesson-hide")
    page.click("#lesson-open")
    assert page.get_attribute("#lesson-card", "data-stage") == "wood"
    if page.is_visible("#dev-tab-wiki"):
        page.click("#dev-tab-wiki")
        assert not page.is_visible("#lesson-card")
        page.click(".wk-return")
        assert page.get_attribute("#lesson-card", "data-stage") == "wood"
    page.click("#lesson-chapters")
    page.locator("#lesson-list button").filter(has_text="旅人と地図").click()
    page.wait_for_selector('[data-stage="walk"]')
    page.click("#lesson-chapters")
    page.locator("#lesson-list button").last.click()
    page.wait_for_selector('[data-target="settings"]')
    page.mouse.click(*center(page.locator("#lesson-marker")))
    page.wait_for_selector('#lesson-primary:visible')
    page.evaluate("() => {window.setItem=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('Simulated quota')};__game.step(250)}")
    page.wait_for_function("document.querySelector('#lesson-status').textContent.includes('保存できていません')")
    assert page.get_attribute("#lesson-card", "data-stage") == "save"
    page.evaluate("Storage.prototype.setItem=window.setItem;__game.step(250)")
    page.wait_for_selector('#lesson-primary:visible')
    assert not errors, errors
    page.close()
    print("PASS: normal game entry, keyboard, wrong menu, disabled work, pause/resume, jump and failed save")


def center(locator):
    box = locator.bounding_box()
    return box["x"] + box["width"]/2, box["y"] + box["height"]/2


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--executable")
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--realtime", action="store_true")
    options = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(options.root))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=options.executable)
        try:
            url = f"http://127.0.0.1:{server.server_port}/"
            detours(browser, url)
            play(browser, url, False, options.realtime)
            play(browser, url, True, False)
        finally:
            browser.close()
            server.shutdown()
