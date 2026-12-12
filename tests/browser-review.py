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
        if page.locator("#compact-start").is_visible():
            page.locator("#compact-start").click()
        else:
            page.locator("#start").click()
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

    def render_benchmark(page, scene):
        # A/B on the same page, camera, stopped simulation, renderer and palette.
        # Alternate order; exclude 10 warmup frames, collect 36 per round.
        result = page.evaluate("""async () => {
            const g=window.__game;
            const summarize=a=>{
                const sorted=a.slice().sort((x,y)=>x-y);
                return {samples:a.length,meanMs:a.reduce((n,x)=>n+x,0)/a.length,
                    p95Ms:sorted[Math.floor((a.length-1)*.95)]};
            };
            const measure=async optimized=>{
                g.setRenderOptimization(optimized);g.step(0);
                return await new Promise(resolve=>{
                    let previous=null,warmup=10;
                    const frames=[],world=[],ui=[];
                    function frame(t){
                        const d=g.renderDiagnostics();
                        if(previous!==null){
                            if(warmup>0)warmup--;
                            else {frames.push(t-previous);world.push(d.worldMs);ui.push(d.uiMs);}
                        }
                        previous=t;
                        if(frames.length<36)requestAnimationFrame(frame);
                        else resolve({optimized,frames,world,ui,counters:d});
                    }
                    requestAnimationFrame(frame);
                });
            };
            const before=JSON.stringify(g.colonyState()),tick=g.getState().simTick;
            try {
                const rounds=[];
                for(const mode of [false,true,true,false])rounds.push(await measure(mode));
                const grouped={};
                for(const mode of [false,true]){
                    const rows=rounds.filter(r=>r.optimized===mode);
                    grouped[mode?'optimized':'reference']={frame:summarize(rows.flatMap(r=>r.frames)),
                        world:summarize(rows.flatMap(r=>r.world)),ui:summarize(rows.flatMap(r=>r.ui)),
                        counters:rows[rows.length-1].counters};
                }
                return {...grouped,unchanged:before===JSON.stringify(g.colonyState())&&tick===g.getState().simTick,
                        rounds:rounds.map(r=>({optimized:r.optimized,frame:summarize(r.frames),world:summarize(r.world)}))};
            } finally {g.setRenderOptimization(true);g.step(0);}
        }""")
        report.setdefault("render_benchmarks", {})[scene] = result
        ref, opt = result["reference"]["counters"], result["optimized"]["counters"]
        check(result["unchanged"], f"{scene}: benchmark does not advance simulation")
        check(ref["tilesDrawn"] == opt["tilesDrawn"] and ref["objectsDrawn"] == opt["objectsDrawn"],
              f"{scene}: same visible terrain and scenery count")
        check(opt["tileCandidates"] < ref["tileCandidates"] and opt["objectCandidates"] < ref["objectCandidates"],
              f"{scene}: fewer terrain and scenery candidates")
        check(opt["textureHits"] > 0 and opt["textureMisses"] == 0 and
              opt["textureEntries"] <= opt["textureLimit"], f"{scene}: warm atlas bounded and reused")

    def compare_render_pixels(page, scene, cases):
        # Actual native 1280x720 world pixels, not mocked draw calls. No UI state
        # or simulation changes between paths. Keep the same elapsed time.
        results = page.evaluate("""cases => {
            const g=window.__game,c=document.getElementById('game'),ctx=c.getContext('2d'),out=[];
            const state=g.getState(),before=JSON.stringify(g.colonyState());
            try {
                for(const [zoom,time,weather] of cases){
                    g.setZoom(zoom);g.setTime(time);g.setWeather(weather);
                    g.setRenderOptimization(false);g.step(0);
                    const a=ctx.getImageData(0,0,c.width,c.height).data;
                    g.setRenderOptimization(true);g.step(0);
                    const b=ctx.getImageData(0,0,c.width,c.height).data;
                    let changed=0,maxDelta=0;
                    for(let i=0;i<a.length;i+=4){
                        const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]),Math.abs(a[i+3]-b[i+3]));
                        if(d){changed++;maxDelta=Math.max(maxDelta,d);}
                    }
                    out.push({zoom,time,weather,changedPixels:changed,maxDelta});
                }
                return {cases:out,unchanged:before===JSON.stringify(g.colonyState())&&state.simTick===g.getState().simTick};
            } finally {
                g.setZoom(state.camera.zoom);g.setTime(state.timeMode);g.setWeather(state.weather);
                g.setRenderOptimization(true);g.step(0);
            }
        }""", cases)
        report.setdefault("render_pixel_comparisons", {})[scene] = results
        check(results["unchanged"], f"{scene}: reference pixel checks leave simulation unchanged")
        for case in results["cases"]:
            check(case["changedPixels"] == 0,
                  f'{scene}: identical world pixels at zoom {case["zoom"]} {case["time"]} {case["weather"]} (changed {case["changedPixels"]}, max {case["maxDelta"]})')

    context, page = start(1280, 720)
    try:
        check(page.locator("#interface").get_attribute("width") == "2560", "2x HUD canvas exists")
        check(page.locator("#game").get_attribute("width") == "1280", "native world canvas exists")
        screenshot(page, "01-colony-day-1280")
        render_benchmark(page, "colony")
        # Developer navigation is a separate DOM layer, not the Canvas HUD.
        check(page.locator("#developer-tools").count() == 1, "external developer header exists")
        check(page.locator("#dev-tabs [role=tab]").count() == 4, "four developer tabs")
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

        # v0.17.2: compare wardrobe rendering without mutating gameplay.
        wardrobe_state = page.evaluate("JSON.stringify(window.__game.colonyState())")
        wardrobe_tick = page.evaluate("window.__game.getState().simTick")
        wardrobe = page.locator("#wardrobe-studies")
        check(wardrobe.locator("canvas[data-wardrobe-card]").count() == 11 and
              wardrobe.locator("canvas[data-wardrobe-direction]").count() == 8 and
              wardrobe.locator("canvas[data-wardrobe-phase]").count() == 8,
              "eleven wardrobe studies and direction/phase previews")
        wardrobe.locator("[data-wardrobe-body]").select_option("mail")
        wardrobe.locator("[data-wardrobe-head]").select_option("helmet")
        wardrobe.locator("[data-wardrobe-dir]").select_option("front-right")
        wardrobe.locator("[data-wardrobe-motion]").select_option("walk")
        check(wardrobe.locator("canvas[data-wardrobe-phase]").evaluate_all(
              "(els)=>new Set(els.map(c=>c.toDataURL())).size===8"),
              "styled walk retains eight actual pixel phases")
        check(wardrobe.locator("canvas[data-wardrobe-main]").evaluate_all(
              "(els)=>els.length===2&&els[0].toDataURL()!==els[1].toDataURL()"),
              "original and layered sprites visibly differ")
        wardrobe.locator("[data-wardrobe-motion]").select_option("idle")
        wardrobe.locator("[data-wardrobe-main=styled]").scroll_into_view_if_needed()
        screenshot(page, "28-wardrobe-comparison")
        wardrobe.locator("[data-wardrobe-body]").select_option("linen")
        styled = wardrobe.locator("[data-wardrobe-main=styled]")
        cloth_only = styled.evaluate("(c)=>c.toDataURL()")
        wardrobe.locator("[data-wardrobe-armor]").select_option("plate")
        armored = styled.evaluate("(c)=>c.toDataURL()")
        wardrobe.locator("[data-wardrobe-cloak]").select_option("travel")
        stacked = styled.evaluate("(c)=>c.toDataURL()")
        check(len({cloth_only, armored, stacked}) == 3,
              "independent armor and cloak layers alter actual pixels")
        check(styled.get_attribute("data-wardrobe-drawn").endswith("|linen/helmet/plate/travel"),
              "four independent wardrobe selections compose in one frame")
        wardrobe.locator("[data-wardrobe-dir]").select_option("back-left")
        screenshot(page, "29-wardrobe-four-layers")

        wardrobe.locator("[data-action=wardrobe-reset]").click()
        check(wardrobe.locator("canvas[data-wardrobe-main]").evaluate_all(
              "(els)=>els[0].toDataURL()===els[1].toDataURL()"),
              "wardrobe reset exactly restores original pixels")
        check(wardrobe.locator("[data-wardrobe-armor]").input_value() == "none" and
              wardrobe.locator("[data-wardrobe-cloak]").input_value() == "none", "all four wardrobe layers reset")
        check(page.evaluate("JSON.stringify(window.__game.colonyState())") == wardrobe_state and
              page.evaluate("window.__game.getState().simTick") == wardrobe_tick,
              "wardrobe controls do not alter colony state or time")

        # v0.17.1: provisional animal studies; compare the actual preview canvases.
        animal_state = page.evaluate("JSON.stringify(window.__game.colonyState())")
        animal_tick = page.evaluate("window.__game.getState().simTick")
        studies = page.locator("#animal-studies")
        check(studies.locator("canvas[data-animal-study]").count() == 10, "ten animal study cards")
        check(studies.locator("canvas[data-animal-direction]").count() == 8 and
              studies.locator("canvas[data-animal-phase]").count() == 8,
              "eight animal directions and eight phase previews")
        check(studies.locator("canvas[data-animal-scale]").count() == 1, "animal scale reference is an actual human sprite")
        check(studies.locator("canvas[data-animal-study]").evaluate_all(
              "(els)=>els.every(c=>c.width===72&&c.height===64&&c.getContext('2d').getImageData(0,0,72,64).data.some((v,i)=>i%4===3&&v>0))"),
              "all ten animal canvases contain actual native pixels")
        choice = studies.locator("[data-animal-choice]")
        direction = studies.locator("[data-animal-direction-select]")
        pose = studies.locator("[data-animal-action]")
        choice.select_option("butterfly")
        check(pose.input_value() == "fly", "butterfly uses its supported flight action")
        check(pose.locator("option").evaluate_all("(els)=>els.map(e=>e.value)") == ["idle", "fly", "rest"],
              "butterfly does not offer land walking or feeding")
        direction.select_option("back-left")
        page.wait_for_function("document.querySelector('[data-animal-live]').dataset.animalDrawn.startsWith('butterfly|back-left|fly|')")
        check(studies.locator("canvas[data-animal-phase]").evaluate_all(
              "(els)=>new Set(els.map(c=>c.toDataURL())).size>=5"),
              "actual flight phase canvases differ")
        choice.select_option("deer")
        pose.select_option("move")
        direction.select_option("front-right")
        page.wait_for_function("document.querySelector('[data-animal-live]').dataset.animalDrawn.startsWith('deer|front-right|move|')")
        check(studies.locator("canvas[data-animal-phase]").evaluate_all(
              "(els)=>new Set(els.map(c=>c.toDataURL())).size===8"),
              "deer eight walk frames differ in actual browser")
        check(page.evaluate("JSON.stringify(window.__game.colonyState())") == animal_state and
              page.evaluate("window.__game.getState().simTick") == animal_tick,
              "animal design controls do not change colony or advance time")
        studies.scroll_into_view_if_needed()
        studies.locator("[data-animal-live]").scroll_into_view_if_needed()
        screenshot(page, "25-animal-motion")
        studies.locator("[data-animal-study=dog]").scroll_into_view_if_needed()
        screenshot(page, "26-animal-catalog")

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
        page.locator("#dev-tab-buildings").click()
        check(page.locator("canvas[data-building]").count() == 61, "building, farming and production graphics catalog")
        screenshot(page, "13-developer-buildings")
        items = page.locator("#item-studies")
        check(items.locator("canvas[data-item-icon]").count() == 6 and
              items.locator("canvas[data-item-stack]").count() == 6 and
              items.locator("canvas[data-item-carry]").count() == 6,
              "six real resources have icon, stack and carry comparisons")
        check(items.locator("canvas[data-item-study]").count() == 29 and
              items.locator("canvas[data-item-study-ground]").count() == 29 and
              items.locator("canvas[data-item-pose]").count() == 18, "29 provisional item graphics with loose and worn/work previews")
        check(items.locator("canvas[data-item-icon],canvas[data-item-study]").evaluate_all(
              "(els)=>els.length===35&&new Set(els.map(c=>c.toDataURL())).size===35&&els.every(c=>c.width===16&&c.height===16)"),
              "35 distinct native item images in Chromium")
        check(items.locator("canvas[data-item-carry]").evaluate_all(
              "(els)=>new Set(els.map(c=>c.toDataURL())).size===6"),
              "actual six carrying previews have distinct pixels")
        items.locator("[data-item-icon=wood]").scroll_into_view_if_needed()
        screenshot(page, "30-resource-item-comparison")
        items.locator("[data-item-study=shield]").scroll_into_view_if_needed()
        screenshot(page, "31-prototype-item-icons")
        items.locator("[data-item-study=mail-shirt]").scroll_into_view_if_needed()
        screenshot(page, "32-wardrobe-item-icons")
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
        page.locator("#dev-tab-game").click()
        check(page.locator("#game").is_visible(), "return to game without reload")
        page.keyboard.press("=")
        check(page.evaluate("window.__game.getState().camera.zoom") == 1.25, "keyboard zoom")
        page.keyboard.press("0")
        px, py = game_point(page, 800, 400)
        page.mouse.move(px, py)
        before = page.evaluate("window.__game.screenToWorld(800,400)")
        page.mouse.wheel(0, -100)
        page.wait_for_function("window.__game.getState().camera.zoom>1")
        after = page.evaluate("window.__game.screenToWorld(800,400)")
        check(abs(before["x"] - after["x"]) < .08 and abs(before["y"] - after["y"]) < .08,
              "real wheel pointer anchor")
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
        render_benchmark(page, "temple")
        compare_render_pixels(page, "temple", [[0.75,"day","晴れ"],[1,"day","晴れ"],[1.25,"day","晴れ"],[1.5,"day","晴れ"],[2,"day","晴れ"],[1,"night","晴れ"],[1,"day","雨"],[1,"day","霧"]])
        check(page.evaluate("window.__game.save()"), "real browser localStorage save")
        page.reload(wait_until="load")
        page.wait_for_function("!!window.__game")
        check(page.evaluate("window.__game.getState().discovered.includes('temple')"), "real browser save reload")
    finally:
        context.close()

    # Fresh colony pixel comparison, independent from temple camera and readback.
    context, page = start(1280, 720)
    try:
        compare_render_pixels(page, "colony", [[1,"day","晴れ"],[2,"day","晴れ"],[1,"night","晴れ"],[1,"day","雨"]])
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
        screenshot(page, "11-touch-landscape")
        page.locator("#dev-tab-characters").tap()
        screenshot(page, "15-developer-characters-mobile")
        page.locator("[data-animal-live]").scroll_into_view_if_needed()
        check(page.locator("[data-animal-live]").is_visible(), "animal preview accessible on landscape phone")
        screenshot(page, "27-animal-mobile")
        page.locator("#dev-tab-game").tap()
        page.touchscreen.tap(*game_point(page, 1180, 300))
        page.wait_for_function("window.__game.getState().camera.touchMoveMode")
        check(True, "real touchscreen tap toggles movement mode")
        page.touchscreen.tap(*game_point(page, 1180, 300))
        page.wait_for_function("!window.__game.getState().camera.touchMoveMode")
        check(True, "real touchscreen tap restores selection mode")
        check(page.locator("#compact-ui").get_attribute("data-layout") == "landscape", "landscape compact menu available")
        check(page.locator("#compact-body").is_hidden(), "landscape drawer initially folded")
        page.locator("#compact-toggle").tap()
        check(page.locator("#compact-body").is_visible(), "landscape native touch drawer opens")
        check(page.locator("#compact-residents p").count() == 3, "landscape resident details available")
        screenshot(page, "20-compact-landscape")
        page.locator("#compact-toggle").tap()
        check(page.locator("#compact-body").is_hidden(), "landscape drawer can fold again")
    finally:
        context.close()
    # Native CSS-pixel controls on portrait phones: no scaled-down Canvas text.
    for width, height in [(390, 844), (320, 568)]:
        context, page = start(width, height, mobile=True)
        try:
            page.wait_for_function("document.querySelector('#compact-ui').dataset.layout==='portrait'")
            check(page.locator("#compact-body").is_visible(), f"portrait controls visible: {width}x{height}")
            canvas = page.locator("#game").bounding_box()
            compact = page.locator("#compact-ui").bounding_box()
            check(compact["y"] >= canvas["y"] + canvas["height"] - 1 and
                  compact["x"] >= 0 and compact["x"] + compact["width"] <= width + 1 and
                  compact["y"] + compact["height"] <= height + 1,
                  f"portrait panel fits below game: {width}x{height}")
            check(page.locator("#compact-ui button:visible").evaluate_all(
                "(els)=>els.every(e=>e.getBoundingClientRect().height>=44)"),
                "native visible buttons have 44px touch targets")
            check(page.locator("#compact-residents p").count() == 3, "portrait reads all actual residents")
            check("健康" in page.locator("#compact-residents").inner_text(), "portrait health detail is text")
            check("飲水" in page.locator("#compact-stock").inner_text(), "portrait stock detail is text")
            stable = page.evaluate("JSON.stringify(window.__game.colonyState())")
            page.locator("#compact-zoom-in").tap()
            check(page.evaluate("window.__game.getState().camera.zoom") == 1.25, "native zoom action")
            page.locator("#compact-zoom-reset").tap()
            page.locator("#compact-touch-mode").tap()
            check(page.evaluate("window.__game.getState().camera.touchMoveMode"), "native touch mode action")
            page.locator("#compact-touch-mode").tap()
            page.locator("#compact-colony").tap()
            check(page.evaluate("window.__game.getState().colonyOpen"), "native colony navigation")
            page.locator("#compact-close-view").tap()
            check(not page.evaluate("window.__game.getState().colonyOpen"), "native modal close")
            check(page.evaluate("JSON.stringify(window.__game.colonyState())") == stable,
                  "native zoom, navigation and inspection do not mutate colony while stopped")
            # Native detailed management: real touch actions, not tiny canvas buttons.
            page.locator("#compact-colony").tap()
            manager = page.locator("#compact-manager")
            check(manager.is_visible(), f"native management visible: {width}x{height}")
            def action(name):
                return manager.locator(f'[data-action="{name}"]')
            stable = page.evaluate("JSON.stringify(window.__game.colonyState())")
            page.locator("#compact-tab-stock").tap()
            check(manager.get_attribute("data-view") == "stock" and
                  manager.locator('[data-card^="stock:"]').count() ==
                  page.evaluate("window.__game.inventoryState().summary.length"),
                  "native stock quantities use actual inventory")
            check(manager.locator("canvas[data-item-icon]").count() == 6, "native stock uses six shared icons")
            page.locator("#compact-tab-work").tap()
            check(manager.locator('[data-card^="work:"]').count() ==
                  page.evaluate("window.__game.workState().columns.length"),
                  "native work shows all job types")
            check(manager.locator("button:visible").evaluate_all(
                "(els)=>els.every(e=>e.getBoundingClientRect().height>=44)"),
                "native manager buttons have 44px touch targets")
            check(manager.evaluate("(el)=>el.scrollWidth<=el.clientWidth+1"),
                  "native management fits width without horizontal scrolling")
            page.locator("#compact-tab-medical").tap()
            check(manager.locator('[data-card^="body:"]').count() == 6, "native medical shows six parts")
            page.locator("#compact-tab-build").tap()
            check(action("build-mode:wall").is_visible(), "native construction tools available")
            check(action("build-mode:farm-add").is_disabled(), "unlearned farm tool stays locked")
            page.locator("#compact-tab-research").tap()
            check(manager.locator('[data-card^="research:"]').count() ==
                  page.evaluate("window.__game.developmentState().categories.length"),
                  "native research reads categories")
            check(page.evaluate("JSON.stringify(window.__game.colonyState())") == stable,
                  "native detailed browsing leaves simulation unchanged")
            page.locator("#compact-tab-work").tap()
            page.locator("#compact-manager-title").scroll_into_view_if_needed()
            screenshot(page, f"22-native-work-{width}")
            if width == 390:
                resident = page.evaluate("window.__game.workState().residents.find(p=>p.membership.canCommand)")
                rid = resident["id"]
                action("compact-work-select:" + rid).tap()
                doctor = action("work-cell:" + rid + ":doctor")
                doctor.tap()
                check(page.evaluate("id=>window.__game.workState().residents.find(p=>p.id===id).priorities.doctor", rid) ==
                      (resident["priorities"]["doctor"] + 1) % 5, "real native work priority command")
                joined = page.evaluate("window.__game.welcomeMigrant()")
                check(joined["accepted"], "native management test adds autonomous resident")
                page.evaluate("window.__game.step(0)")
                auto_id = page.evaluate("window.__game.workState().residents.find(p=>p.membership.autonomous).id")
                action("compact-work-select:" + auto_id).tap()
                check(action("work-cell:" + auto_id + ":doctor").is_disabled(),
                      "autonomous resident native settings are disabled")
                page.locator("#compact-tab-medical").tap()
                action("medical-select:" + rid).tap()
                check(page.evaluate("id=>window.__game.demoInjury(id,'rightLeg',100)", rid),
                      "existing developer injury supplies native medical fixture")
                page.evaluate("window.__game.step(0)")
                order = action("medical-order:" + rid + ":prosthetic:rightLeg")
                order.tap()
                check(page.evaluate("id=>window.__game.medicalState().people.find(p=>p.id===id).order.mode", rid) ==
                      "prosthetic", "real native prosthetic queue command")
                check(order.is_disabled(), "native duplicate procedure is disabled")
                action("medical-cancel:" + rid).tap()
                check(page.evaluate("id=>window.__game.medicalState().people.find(p=>p.id===id).order===null", rid),
                      "real native surgery cancellation")
                page.locator("#compact-manager-title").scroll_into_view_if_needed()
                screenshot(page, "23-native-medical-390")
                page.locator("#compact-tab-research").tap()
                action("research:build").tap()
                check(page.evaluate("window.__game.developmentState().researchCategory") == "build",
                      "real native research command")
                action("research-stop").tap()
                page.locator("#compact-tab-build").tap()
                action("build-mode:wall").tap()
                check(page.evaluate("window.__game.getState().buildMode") == "wall" and
                      page.locator("#compact-placement").is_visible() and manager.is_hidden(),
                      "real native build tool switches to map placement")
                page.locator("#compact-placement-back").tap()
                check(page.evaluate("window.__game.getState().buildTab") and manager.is_visible(),
                      "real placement returns to native building manager")
                page.locator("#compact-manager-title").scroll_into_view_if_needed()
                screenshot(page, "24-native-build-390")
            page.locator("#compact-manager-close").tap()
            check(manager.is_hidden(), "native manager closes")
            page.locator("#compact-resident-details summary").scroll_into_view_if_needed()
            screenshot(page, f"21-compact-portrait-{width}")
            page.locator("#compact-toggle").tap()
            check(page.locator("#compact-body").is_hidden(), "portrait drawer folds")
            page.locator("#compact-toggle").tap()
            page.locator("#dev-tab-characters").tap()
            check(page.locator("#compact-ui").is_hidden(), "compact controls hidden on development tab")
            page.locator("#dev-tab-game").tap()
            check(page.locator("#compact-ui").is_visible(), "compact controls return on game tab")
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
        page.locator("#start").click()
        screenshot(page, "16-release-preview")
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
    parser.add_argument("--url", help="Optional deployed page URL")
    args = parser.parse_args()
    out = Path(args.output).resolve()
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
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
