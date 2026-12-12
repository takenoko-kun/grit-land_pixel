"""Exercise the management bar through real canvas clicks and keyboard events."""
import argparse
from pathlib import Path

from save_helpers import resume
from playwright.sync_api import sync_playwright


def check(page, url, release):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.set_default_timeout(8000)
    page.click("#start")
    page.wait_for_selector('#boot', state='hidden')
    page.evaluate("__game.setSpeed(0)")

    def state():
        return page.evaluate("() => { __game.step(0); return __game.getState() }")

    def click(x, y):
        box = page.locator("#game").bounding_box()
        page.mouse.click(box["x"] + box["width"] * x / 1280, box["y"] + box["height"] * y / 720)
        return state()

    def press(key):
        page.keyboard.press(key)
        return state()["menu"]

    menus = ["集落", "仕事管理", "building", "在庫管理",
             "development", "medical", "地図", "記録", "settings"]
    keys = [*"czbkthmi", "Escape"]
    assert state()["badges"]["集落"][0] == 3
    for index, menu in enumerate(menus):
        assert click(89 + index * 1240/9, 675)["menu"] == menu, menu
    assert click(1198, 675)["menu"] == ""
    for key, menu in zip(keys, menus):
        assert press(key) == menu, key
        assert press(key) == "", key
    assert press("b") == "building"
    grid = state()["showGrid"]
    assert click(1190, 344)["showGrid"] != grid
    assert press("Escape") == ""
    print("PASS: direct switching, all nine shortcuts, toggle, build grid")

    for name, selector in (("world", "#journey"), ("relations", "[data-command=shop]"),
                           ("barn", ".barn-grid"), ("log", "#civil-lines"), ("civil", "#civil-title")):
        page.click("#" + name + "-launch")
        page.wait_for_selector("#civil-panel " + selector)
        if name == "relations":
            assert "外交" in page.inner_text("#civil-title")
        if name == "log":
            assert "通知" in page.inner_text("#civil-title")
        assert click(206, 675)["menu"] == "仕事管理"
        assert not page.is_visible("#civil-panel")
        assert press("Escape") == ""
    print("PASS: world, diplomacy, animals, notifications, campaign and return to work")

    assert press("z") == "仕事管理"
    assert click(905, 183)["badges"]["仕事管理"][0] == "!"
    assert "仕事管理" not in click(905, 183)["badges"]
    assert press("n") == "仕事管理"
    assert press("b") == "building"
    click(692,550)
    assert click(745,500)["badges"]["building"][0] == 1
    page.evaluate("__game.step(0)")
    bed = next(p for p in state()['colony']['plots'] if p['kind']=='bed')
    q = page.evaluate("p=>__game.worldToScreen(p.x,p.y)", bed)
    assert bed['id'] in click(q['x'],q['y'])['selected']
    assert 'building' not in click(1010,605)['badges']
    if not release:
        assert page.evaluate("__game.demoInjury('settler-1','leftLeg',10)")
        assert state()["badges"]["medical"][0] == 1
    print("PASS: live badge updates")

    assert click(1198, 675)["settingsTab"]
    assert click(330, 466)["volume"] == 90
    assert click(610, 365)["muted"]
    with page.expect_navigation():
        box = page.locator("#game").bounding_box()
        page.mouse.click(box["x"] + 500 * box["width"]/1280, box["y"] + 285 * box["height"]/720)
    resume(page)
    saved = state()
    assert saved["volume"] == 90 and saved["muted"]
    if release:
        assert not page.locator("[data-scene], #dev-tab-info").count()
    else:
        page.click("#dev-tab-info")
        page.select_option("[data-scene=timeMode]", "morning")
        page.select_option("[data-scene=weather]", "霧")
        page.click("#dev-tab-game")
        changed = state()
        assert changed["timeMode"] == "morning" and changed["weather"] == "霧"
    assert not errors, errors
    print("PASS: return to title and resume, persisted sound settings, developer controls")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, help="Single-file release directory")
    parser.add_argument("--executable")
    args = parser.parse_args()
    root = args.root or Path(__file__).resolve().parents[1]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable)
        check(browser.new_page(viewport={"width": 1280, "height": 800}),
              (root / "index.html").resolve().as_uri(), bool(args.root))
        browser.close()
