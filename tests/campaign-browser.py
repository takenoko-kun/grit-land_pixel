"""Playwright checks with isolated saves. Optionally serve the standalone export via --root."""
import argparse
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from save_helpers import resume
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_browser(browser, site, release):
    context = browser.new_context(viewport={"width": 1280, "height": 720})
    page = context.new_page()
    errors, external = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: external.append(req.url) if not req.url.startswith(site) else None)
    page.goto(site)
    page.wait_for_function("!!window.__game")
    run = lambda expr: page.evaluate("() => {const g=window.__game;return " + expr + ";}")
    keyboard = page.keyboard
    assert run("g.setSpeed(0)")
    page.select_option("#civil-difficulty", "hard")
    page.click("#start")
    page.wait_for_selector('#boot', state='hidden')
    page.wait_for_selector("#civil-launch")
    assert run("g.campaignState().difficulty === 'hard' && g.campaignState().tick === 0")
    keyboard.press("j")
    panel = page.locator("#civil-panel")
    assert panel.is_visible()
    for view in ("world", "life", "environment", "siege", "log", "campaign"):
        panel.locator('[data-view="'+view+'"]').click()
        assert panel.locator("#civil-lines").inner_text().strip()
        assert panel.evaluate("(p) => p.scrollHeight <= p.clientHeight && p.scrollWidth <= p.clientWidth")
    keyboard.press("c")
    assert run("g.getState().colonyOpen") and not panel.is_visible()
    keyboard.press("Escape")
    assert not panel.is_visible()
    assert run("(g.setSpeed(6),g.step(4220).simTick)")==25200
    assert run("g.getState().simSpeed===0 && g.campaignState().waves===1 && !g.getState().saveStatus.lastError")
    page.reload()
    page.wait_for_function("!!window.__game")
    assert page.locator("#civil-difficulty").is_enabled()
    resume(page)
    assert run("g.campaignState().difficulty==='hard'")
    assert run("g.campaignState().tick===25200 && g.campaignState().enemyCount===3")
    keyboard.press("Space")
    page.wait_for_function("window.__game.getState().simTick>25200")
    assert run("g.getState().simSpeed===1")
    print("PASS: six tabs, input, difficulty, sixfold pause, saved attack, normal resume")
    if release:
        assert not run("g.demoInjury('settler-1','head',100)")
        assert not run("g.demoRaid()")
    else:
        assert run("g.colonyState().pawns.every(p=>g.demoInjury(p.id,'torso',100))")
        page.wait_for_selector("#civil-panel")
        assert run("g.getState().simSpeed===0 && g.campaignState().phase==='defeat' && !g.getState().saveStatus.lastError")
        page.reload()
        resume(page)
        assert run("g.campaignState().phase==='defeat' && g.campaignState().living===0")
        panel.get_by_role("button",name="入居者を待つ").click()
        assert run("(g.step(1800),g.campaignState().living===1 && g.campaignState().phase==='peace')")
        assert run("g.setDraft('settler-4',true)&&g.campaignState().scores.length===1")
        print("PASS: defeat dialog, same-world restart and immediate resident command")
    assert not errors, errors
    assert not external, external
    print("PASS: no external requests or page exceptions")
    context.close()


if __name__=="__main__":
    args=argparse.ArgumentParser()
    args.add_argument("--executable")
    args.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[1])
    opt=args.parse_args()
    root=opt.root.resolve()
    with ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(root))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=opt.executable)
        try:
            check_browser(browser,f"http://127.0.0.1:{server.server_port}/",
                          "const DEVELOPER_TOOLS = false;" in (root/"index.html").read_text(encoding="utf-8"))
        finally:
            browser.close()
            server.shutdown()
