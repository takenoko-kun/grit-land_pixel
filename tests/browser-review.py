"""Real Chromium review for Grit-Land Pixel. Run from any directory.

Setup: python -m pip install playwright
       python -m playwright install chromium
Run:   python tests/browser-review.py --output artifacts/design-review
Use --url to test a deployed Pages URL instead of the local checkout.

Screenshots are evidence, not automated aesthetic approval. The browser uses
fresh isolated contexts; it does not modify a player's existing browser save.
"""
import argparse
import json
import threading
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from save_helpers import resume
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


@contextmanager
def local_site():
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    )
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}/"
    finally:
        server.shutdown()
        server.server_close()


def review(browser, url, out):
    errors = []
    report = {"url": url, "checks": [], "screenshots": [], "browser": browser.version}

    def check(condition, name):
        if not condition:
            raise AssertionError(name)
        report["checks"].append(name)
        print("PASS:", name)

    def start(width, height, mobile=False):
        context = browser.new_context(
            viewport={"width": width, "height": height},
            device_scale_factor=1,
            has_touch=mobile,
            is_mobile=mobile,
        )
        page = context.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        response = page.goto(url, wait_until="load")
        check(response is not None and response.ok, f"HTTP success: {width}x{height}")
        page.wait_for_function("!!window.__game")
        page.locator("#start").click()
        page.wait_for_selector('#boot', state='hidden')
        page.evaluate("""() => {
            const g=window.__game;
            g.setSpeed(0);
            g.setTime('day');
            g.setWeather('晴れ');
            g.setZoom(1);
            g.step(0);
        }""")
        page.wait_for_function("getComputedStyle(document.getElementById('boot')).display==='none'")
        return context, page

    def screenshot(page, name):
        path = out / (name + ".png")
        page.screenshot(path=str(path))
        report["screenshots"].append(path.name)

    def game_point(page, x, y):
        box = page.locator("#game").bounding_box()
        return box["x"] + x * box["width"] / 1280, box["y"] + y * box["height"] / 720

    def wait_for_paint(page):
        # Canvas hit targets are rebuilt during rendering, after the input
        # handler updates the model. Let a frame paint before the next click.
        page.evaluate("""() => new Promise(done =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())))""")

    context, page = start(1280, 720)
    try:
        check(page.locator("#interface").get_attribute("width") == "2560", "2x HUD canvas exists")
        check(page.locator("#game").get_attribute("width") == "1280", "native world canvas exists")
        screenshot(page, "01-colony-day-1280")
        # Developer navigation is a separate DOM layer, not the Canvas HUD.
        check(page.locator("#developer-tools").count() == 1, "external developer header exists")
        check(page.locator("#dev-tabs [role=tab]").count() == 5, "five developer tabs including Wiki")
        header = page.locator("#dev-header").bounding_box()
        stage = page.locator("#game").bounding_box()
        check(stage["y"] >= header["height"] - 1, "game viewport stays outside developer header")
        page.locator("#dev-tab-characters").click()
        check(page.locator("#game").is_hidden(), "character tab hides game viewport")
        check(page.locator("canvas[data-sprite]").count() == 20, "ten face designs with two previews each")
        check(page.locator("canvas[data-person]").count() == 4, "four individual character profiles")
        check(page.locator("canvas[data-direction]").count() == 8, "eight directional views")
        check(page.locator("canvas[data-walk-frame]").count() == 8, "eight animation phase previews")
        check(page.locator("canvas[data-life-action]").count() == 15, "fifteen life animation cards")
        page.locator("[data-action=preview-life][data-id=sweep]").click()
        check(page.locator("[data-preview-pose]").input_value() == "sweep", "life animation selection")
        page.locator("[data-life-action=sweep]").scroll_into_view_if_needed()
        screenshot(page, "17-life-animations")
        for weapon in ("bow", "club"):
            page.locator("[data-preview-pose]").select_option(weapon)
            check(page.locator("canvas[data-walk-frame]").evaluate_all(
                "els=>new Set(els.map(e=>e.toDataURL())).size") >= 4, "distinct poses for "+weapon)
        page.locator("[data-preview-pose]").select_option("idle")
        check(page.evaluate("window.GritCharacterArt.FACE_DESIGNS.length") == 10, "all approved faces loaded into runtime")
        check(page.locator("[data-character-live]").inner_text().find("リナ") >= 0, "live resident data")
        screenshot(page, "12-developer-characters")
        page.locator("[data-action=try-look][data-id=F01]").click()
        check(page.locator("#game").is_visible(), "trial appearance returns to game")
        check(page.evaluate("window.__game.developerInfo().appearance.player") == "F01", "trial applied to player")
        page.locator("#dev-tab-characters").click()
        page.locator("[data-action=reset-all]").click()
        check(page.evaluate("Object.keys(window.__game.developerInfo().appearance).length") == 0, "restore original appearances")
        saved = page.evaluate("JSON.stringify(window.__game.colonyState())")
        page.locator("[data-sheet=community]").click()
        page.locator("[data-setting=sequence]").uncheck()
        check(page.locator("[data-emote]").count() == 8 and page.locator("[data-freight]").count() == 3,
              "all eight daily gestures, hub, warehouse and cart")
        def life_frames():
            return page.locator("canvas[data-freight]").evaluate_all("els=>els.map(e=>e.toDataURL())")
        full = life_frames()
        page.locator("[data-setting=fill]").select_option("0")
        check(all(a != b for a, b in zip(full, life_frames())), "storage and cart cargo react to quantity")
        page.locator("[data-setting=fill]").select_option("2")
        page.locator("[data-setting=orientation]").select_option("2")
        screenshot(page, "46-life")
        page.locator("[data-setting=twilight]").select_option("1")
        check(all(a != b for a, b in zip(full, life_frames())), "village night lighting")
        page.locator("[data-setting=twilight]").select_option("0")
        page.locator("[data-setting=orientation]").select_option("1")
        check(saved == page.evaluate("JSON.stringify(window.__game.colonyState())"), "village studies preserve game state")
        page.locator("[data-sheet=flights]").click()
        page.locator("[data-setting=sequence]").uncheck()
        flights = page.locator("canvas[data-flight]")
        check(flights.count() == 2, "arrow and siege stone previews")
        page.locator("[data-setting=orientation]").select_option("0")
        page.evaluate("""()=>{for(let i=0;i<32&&document.querySelector('[data-frame]').textContent!=='16 / 32';i++)
            document.querySelector('[data-action=next-frame]').click()}""")
        screenshot(page, "36-projectiles")
        images = flights.evaluate_all("els=>els.map(e=>e.toDataURL())")
        page.locator("[data-action=next-frame]").click()
        check(all(a != b for a, b in zip(images, flights.evaluate_all("els=>els.map(e=>e.toDataURL())"))),
              "both projectiles travel during manual playback")
        page.locator("[data-setting=orientation]").select_option("1")
        page.locator("[data-sheet=enemies]").click()
        enemies = page.locator("canvas[data-raider]")
        page.locator("[data-setting=sequence]").uncheck()
        for group, total in enumerate([10, 10, 8, 6]):
            page.locator(f'[data-section="{group}"]').click()
            check(enemies.count() == total, f"enemy category {group} has {total} sprites")
            page.locator("[data-entry]").last.click()
            check(page.locator("[data-name]").inner_text() == page.locator("[data-entry]").last.inner_text(),
                  "focus follows the selected sprite")
        focus = page.locator("[data-focus]")
        pose = page.locator("[data-setting=enemyPose]")
        for motion in ("walk", "idle", "attack", "hit", "death"):
            pose.select_option(motion)
            first = focus.evaluate("e=>e.toDataURL()")
            for _ in range(3):
                page.locator("[data-action=next-frame]").click()
            check(first != focus.evaluate("e=>e.toDataURL()"), "boss motion: "+motion)
        pose.select_option("attack")
        slot = page.locator("[data-setting=attackSlot]")
        check(slot.is_visible() and slot.locator("option").count() == 5, "five boss variants")
        slot.select_option("4")
        check(page.locator("[data-frame]").inner_text() == "1 / 16", "restart attack strip")
        page.locator('[data-section="0"]').click()
        check(slot.input_value() == "0" and slot.locator("option").count() == 3, "human variants")
        page.locator('[data-section="3"]').click()
        page.locator("[data-entry]").last.click()
        pose.select_option("walk")
        check(not slot.is_visible(), "hide attack choices while walking")
        screenshot(page, "34-bosses")
        page.locator('[data-section="4"]').click()
        frames = enemies.evaluate_all("els=>els.map(e=>e.toDataURL())")
        check(len(frames) == len(set(frames)) == 3, "three distinct raider appearances")
        step = page.locator("[data-action=next-frame]")
        step.click()
        check(enemies.first.evaluate("e=>e.toDataURL()") != frames[0], "advance raider walk one frame")
        page.locator("[data-setting=enemyPose]").select_option("idle")
        front = enemies.first.evaluate("e=>e.toDataURL()")
        page.locator("[data-setting=orientation]").select_option("6")
        check(step.is_disabled() and enemies.first.evaluate("e=>e.toDataURL()") != front,
              "stationary raiders turn without stepping")
        screenshot(page, "28-raiders")
        page.locator("[data-sheet=wildlife]").click()
        check(page.locator("canvas[data-fauna]").count() == 6 and
              page.locator("canvas[data-flying]").count() == 2, "six animals and two developer studies")
        page.locator("[data-setting=sequence]").uncheck()
        page.locator("[data-setting=orientation]").select_option("3")
        donkey = page.locator("canvas[data-fauna='4']")
        idle = donkey.evaluate("e => e.toDataURL()")
        page.locator("[data-setting=pose]").select_option("work")
        check(donkey.evaluate("e => e.toDataURL()") != idle, "donkey carrying pose changes pixels")
        screenshot(page, "25-wildlife")
        page.locator("[data-setting=large]").check()
        n = page.locator("[data-frame]").inner_text()
        step.click()
        check(page.locator(".wildlife-set.enlarged").count() == 1 and
              page.locator("[data-frame]").inner_text() != n, "larger animals and manual playback")
        page.locator("[data-sheet=clothes]").click()
        check(page.locator("canvas[data-outfit]").count() == 8, "eight clothing layers")
        coat = page.locator("canvas[data-outfit=winter]")
        day = coat.evaluate("e => e.toDataURL()")
        page.locator("[data-setting=night]").select_option("night")
        check(coat.evaluate("e => e.toDataURL()") != day, "wardrobe reflects lighting")
        screenshot(page, "26-wardrobe")
        page.locator("[data-sheet=goods]").click()
        check(page.locator("canvas[data-ware]").count() == 25, "twenty-five item icons")
        screenshot(page, "27-goods")
        page.locator("[data-sheet=people]").click()
        check(page.evaluate("JSON.stringify(window.__game.colonyState())") == saved,
              "inspecting the field guide leaves the colony untouched")
        page.locator("#dev-tab-buildings").click()
        check(page.locator("canvas[data-building]").count() == 61, "building, farming and production graphics catalog")
        screenshot(page, "13-developer-buildings")
        check(page.locator("canvas[data-light-preview]").count() == 10, "five real lighting comparisons")
        check(page.locator("canvas[data-season-study]").count() == 4, "four developer-only seasonal design studies")
        page.locator("canvas[data-season-study=autumn]").scroll_into_view_if_needed()
        screenshot(page, "19-light-and-season-studies")
        check(page.locator("canvas[data-interior-study]").count() == 6, "six separate interior design studies")
        page.locator("canvas[data-interior-study=room-cutaway]").scroll_into_view_if_needed()
        screenshot(page, "18-interior-design-studies")
        page.locator("#dev-tab-info").click()
        check(page.locator("[data-info-stock]").inner_text().find("木材") >= 0, "actual resource data")
        screenshot(page, "14-developer-info")
        page.locator("#dev-tab-wiki").click()
        check(page.locator(".wk-hero").is_visible(), "Wiki opens from the information tab")
        screenshot(page, "31-wiki-home")
        page.get_by_role("searchbox").fill("水が足りない")
        page.keyboard.press("Enter")
        check("飲水待ち" in page.locator(".wk-main article h2").inner_text(), "Wiki symptom search and Enter")
        screenshot(page, "32-wiki-water")
        page.locator(".wk-modes [data-mode=index]").click()
        check(page.locator(".wk-catalog button").count() >= 34, "Wiki database index")
        screenshot(page, "33-wiki-database")
        page.locator(".wk-catalog [data-db=buildings]").click()
        check(page.locator(".wk-grid tbody").count() == 6, "Wiki lists the six building definitions")
        page.locator("#dev-tab-game").click()
        check(page.locator("#game").is_visible(), "return to game without reload")
        page.keyboard.press("=")
        check(page.evaluate("window.__game.getState().camera.zoom") == 1.25, "keyboard zoom")
        page.keyboard.press("0")
        px, py = game_point(page, 800, 400)
        page.mouse.move(px, py)
        before = page.evaluate("window.__game.screenToWorld(640,360)")
        page.mouse.wheel(0, -100)
        page.wait_for_function("window.__game.getState().camera.zoom>1")
        after = page.evaluate("window.__game.screenToWorld(640,360)")
        check(abs(before["x"] - after["x"]) < .08 and abs(before["y"] - after["y"]) < .08,
              "wheel zoom stays centered on protagonist")
        page.evaluate("window.__game.setZoom(1);window.__game.input('f');window.__game.step(180);window.__game.input([])")
        player = page.evaluate("window.__game.getState().player")
        pt = page.evaluate("p=>window.__game.worldToScreen(p.x,p.y)", player)
        page.mouse.click(*game_point(page, pt["x"], pt["y"]-24))
        check(page.evaluate("window.__game.getState().selected[0]") == "player", "actual canvas actor hit test")
        page.keyboard.press("c")
        page.wait_for_function("window.__game.getState().colonyOpen")
        screenshot(page, "02-colony-management")
        page.keyboard.press("Escape")
        page.keyboard.press("m")
        page.wait_for_function("window.__game.getState().mapOpen")
        screenshot(page, "03-map")
        page.keyboard.press("Escape")
        for mode, name in [("morning", "04-dawn"), ("dusk", "05-dusk"), ("night", "06-night")]:
            page.evaluate("m=>{window.__game.setTime(m);window.__game.step(0)}", mode)
            screenshot(page, name)
        page.evaluate("window.__game.setTime('day');window.__game.setWeather('雨');window.__game.step(0)")
        screenshot(page, "07-rain-palette")
        page.evaluate("window.__game.setWeather('霧');window.__game.step(0)")
        screenshot(page, "08-mist")
        page.evaluate("""() => {
            const g=window.__game,l=g.map.landmarks.find(x=>x.id==='temple');
            g.setTime('day');g.setWeather('晴れ');g.setSpeed(6);
            if(!g.goTo(l.x,l.y+4).accepted)throw Error('temple route unavailable');
            g.step(600);g.setSpeed(0);g.setZoom(1.5);g.step(180);
        }""")
        check(page.evaluate("window.__game.getState().discovered.includes('temple')"), "temple remains discoverable")
        screenshot(page, "09-temple-150pct")
        # CPU/renderer dependent: measure, do not assert a universal threshold.
        page.evaluate("window.__game.setZoom(1);window.__game.step(0)")
        report["frame_timing"] = page.evaluate("""() => new Promise(resolve=>{
            const times=[];let prev=performance.now(),start=prev;
            function sample(t){times.push(t-prev);prev=t;
                if(t-start<1500){requestAnimationFrame(sample);return;}
                const sorted=times.slice().sort((a,b)=>a-b);
                resolve({samples:times.length,meanMs:times.reduce((a,b)=>a+b,0)/times.length,
                         p95Ms:sorted[Math.floor((sorted.length-1)*.95)]});
            }requestAnimationFrame(sample);
        })""")
        check(page.evaluate("!!window.__game.getState().saveStatus.updated"), "active village autosave")
        page.reload(wait_until="load")
        page.wait_for_function("!!window.__game")
        resume(page)
        check(page.evaluate("window.__game.getState().discovered.includes('temple')"), "real browser save reload")
        check(page.locator("#continue").text_content().startswith("続きから"), "resume label for valid saves")
    finally:
        context.close()

    for width, height in [(1920, 1080), (960, 540)]:
        context, page = start(width, height)
        try:
            box = page.locator("#game").bounding_box()
            check(box["width"] <= width + 1 and box["height"] <= height + 1, f"stage fits {width}x{height}")
            screenshot(page, f"10-colony-{width}x{height}")
        finally:
            context.close()

    context, page = start(844, 390, mobile=True)
    try:
        game_box = page.locator("#game").bounding_box()
        check(game_box["x"] >= -1 and game_box["y"] >= -1 and
              game_box["x"] + game_box["width"] <= 845 and game_box["y"] + game_box["height"] <= 391,
              "touch viewport fits including developer header")
        screenshot(page, "11-touch-landscape")
        page.locator("#dev-tab-characters").tap()
        screenshot(page, "15-developer-characters-mobile")
        page.locator("#dev-tab-game").tap()
        page.touchscreen.tap(*game_point(page, 1180, 300))
        page.wait_for_function("window.__game.getState().camera.touchMoveMode")
        check(True, "real touchscreen tap toggles movement mode")
        page.touchscreen.tap(*game_point(page, 1180, 300))
        page.wait_for_function("!window.__game.getState().camera.touchMoveMode")
        check(True, "real touchscreen tap restores selection mode")
        from save_helpers import build_pen
        build_pen(page)
        page.locator("#barn-launch").tap()
        check(page.locator("#civil-content").evaluate(
            "e => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight"),
            "animal register fits the landscape touch viewport")
        page.locator("[data-animal=hen] [data-command=tame]").tap()
        check(page.locator("[data-animal=hen] [data-command=feed]").is_enabled(),
              "touch can tame a hen")
        screenshot(page, "28-herd-touch")
    finally:
        context.close()
    # Preview URL hides the development console; standalone export is tested separately by Node.
    context = browser.new_context(viewport={"width": 1280, "height": 720})
    try:
        page = context.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode
        parts = urlsplit(url)
        query = [(k, v) for k, v in parse_qsl(parts.query) if k != "release"] + [("release", "1")]
        release_url = urlunsplit(parts._replace(query=urlencode(query)))
        page.goto(release_url, wait_until="load")
        page.wait_for_function("!!window.__game")
        check(page.locator("#developer-tools").count() == 0, "release preview has no developer navigation")
        screenshot(page, "00-title")
        page.locator("#how-to").click()
        check(page.locator("#guide").is_visible(), "control guide opens")
        screenshot(page, "20-controls")
        page.keyboard.press("Escape")
        check(page.locator("#start").is_visible(), "Escape returns to title")
        # Start from the same unobstructed resident positions on every runner.
        page.evaluate("window.__game.setSpeed(0)")
        page.locator("#start").click()
        page.wait_for_selector('#boot', state='hidden')
        page.evaluate("""() => {
            const g = window.__game;
            g.setSpeed(1);
            g.step(204);
            g.setSpeed(0);
        }""")
        wait_for_paint(page)
        screenshot(page, "16-release-preview")
        page.mouse.click(*game_point(page, 330, 675))
        page.wait_for_function("window.__game.getState().buildMode === 'catalog'")
        check(True, "command bar opens construction")
        page.keyboard.press("Escape")
        page.mouse.move(*game_point(page, 115, 580))
        page.wait_for_timeout(150)
        screenshot(page, "21-roster")
        page.mouse.move(*game_point(page, 455, 42))
        page.wait_for_timeout(150)
        screenshot(page, "22-stock")
        page.keyboard.press("i")
        page.wait_for_function("window.__game.getState().inventoryOpen")
        screenshot(page, "23-collection")
        page.keyboard.press("Escape")
        page.wait_for_function("!window.__game.getState().inventoryOpen")
        wait_for_paint(page)
        point = page.evaluate("""() => {
            const g = window.__game;
            const p = g.colonyState().pawns[0];
            return {...g.worldToScreen(p.x, p.y), id: p.id};
        }""")
        page.mouse.click(*game_point(page, point["x"], point["y"] - 14))
        check(page.evaluate("window.__game.getState().selected") == [point["id"]],
              "resident hit test selects the intended resident")
        page.keyboard.press("c")
        page.wait_for_function("window.__game.getState().colonyOpen")
        wait_for_paint(page)
        page.mouse.click(*game_point(page, 72, 310))
        page.wait_for_function("window.__game.defenseState().drafted === 1", timeout=3000)
        check(page.evaluate("window.__game.getState().colonyOpen"), "selected resident actions stay accessible beside management")
        wait_for_paint(page)
        screenshot(page, "24-resident-controls")
        page.mouse.click(*game_point(page, 178, 310))
        page.wait_for_function("window.__game.defenseState().drafted === 0", timeout=3000)
        check(page.evaluate("window.__game.getState().colonyOpen"), "return to work keeps management open")
        page.keyboard.press("Escape")
        from save_helpers import build_pen
        build_pen(page)
        page.locator("#barn-launch").click()
        check(page.locator(".barn-row canvas.plate").count() == 6 and
              page.locator("[data-flying]").count() == 0, "release preview shows six real species")
        sheep = page.locator("[data-animal=sheep]")
        sheep.locator("[data-command=tame]").click()
        sheep.locator("[data-command=feed]").click()
        check(page.evaluate("window.__game.colonyState().life.herd.sheep.fed") == 60 and
              sheep.locator("[data-command=feed]").is_disabled(), "feeding uses real herd state")
        page.evaluate("() => { const g=window.__game; g.setSpeed(1); g.step(60); g.setSpeed(0); g.step(0); }")
        check("59秒" in sheep.locator("small").inner_text(), "feeding countdown follows game time")
        screenshot(page, "29-animal-register")
        page.keyboard.press("Escape")
        check(page.locator("#civil-panel").is_hidden(), "dismiss animal register")
    finally:
        context.close()
    check(not errors, "no uncaught browser errors")
    report["page_errors"] = errors
    report["limitations"] = [
        "Screenshot quality requires human review.",
        "Touch drag and pinch are covered by mocked pointer tests, not this real-browser script.",
        "Audio quality and actual user-device FPS are not established by headless Chromium."
    ]
    (out / "review.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(report, indent=2, ensure_ascii=False))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", default=str(ROOT / "artifacts" / "design-review"))
    parser.add_argument("--executable", help="Use an installed Chromium executable")
    parser.add_argument("--url", help="Optional deployed page URL")
    args = parser.parse_args()
    out = Path(args.output).resolve()
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, executable_path=args.executable)
        try:
            if args.url:
                review(browser, args.url, out)
            else:
                with local_site() as url:
                    review(browser, url, out)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
