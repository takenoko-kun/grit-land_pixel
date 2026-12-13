"""Chromium stress fixture for 20 villagers, ten domestic animals and 24 wheat plots.

    python tests/browser-population.py --root dist --seconds 30 --executable /path/to/chromium
    python tests/browser-population.py --root dist --compare /tmp/previous

Requires Playwright. Run from a checkout containing browser-performance.py.
The in-memory response gives the real colony more founder positions, wheat
knowledge and provisions, like the life and farming smoke tests. No files or
player saves are edited. The measurement uses the normal rAF loop, pathfinder,
campaign, drawing and job scheduler. This is a populated fixture, not a test
of organic growth, long-term balance or the display's presentation timing.
"""
import argparse
import hashlib
import json
import runpy
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

# Share the benchmark's timing probe, camera controls and output definitions.
base = runpy.run_path(str(Path(__file__).with_name("browser-performance.py")))


def populated_html(root):
    html = (root / "index.html").read_text(encoding="utf-8")

    def insert(marker, extra):
        nonlocal html
        if html.count(marker) != 1:
            raise ValueError(f"Check fixture against this game version: {marker!r}")
        html = html.replace(marker, marker + extra)

    # point() uses the settlement's own occupancy, reachability and terrain checks.
    insert("starts:[point(132,136),point(134,138),point(134,139)",
           ",...Array.from({length:17}, (_,i)=>point(126+2*(i%5),134+2*Math.floor(i/5)))")
    insert("const development=emptyDevelopment();",
           "development.workEarned.farm=technologies.wheat_cultivation.cost;")
    insert("const reachable=validateLandmarks();", "window.testColony=colony;")
    return html


SETUP = """
() => {
  const g = window.__game, c = window.testColony;
  const must = (ok, label) => { if (!ok) throw Error('Population setup failed: '+label); };
  must(c.startCampaign('normal', 233), 'campaign');
  const seed = c.snapshot();
  for (const kind of ['food','water','grain']) {
    const amount = 60;
    seed.inventory.created[kind] += amount;
    seed.stock[kind] += amount;
    seed.inventory.stacks.push({
      id: 'stack-'+seed.inventory.nextStackId++, kind, amount,
      place: 'stock', owner: 'camp', x: null, y: null
    });
  }
  for(const x of [126.5,129.5]){
    const {inventory,logistics}=seed;
    inventory.created.wood+=12;inventory.consumed.wood+=12;
    logistics.depots.push({id:'log-'+logistics.nextLog++,kind:'pen',x,y:132.5,built:true,progress:12,
      targets:Object.fromEntries(Object.keys(seed.stock).map(k=>[k,0]))});
  }
  must(c.restore(seed), 'inventory');
  must(c.unlockTechnology('wheat_cultivation'), 'wheat');
  for (const species of ['hen','sheep','goat','dog','donkey','deer']) {
    for (const action of ['tame','tame','feed']) {
      must(c.life.command(action, {species}) === true, action+' '+species);
    }
  }
  let count = 0;
  for (let y=133; y<144 && count<24; y++) {
    for (let x=126; x<138 && count<24; x++) {
      if (g.editFarm(true,x,y).accepted) count++;
    }
  }
  must(count === 24, 'wheat plots');
  for (const p of c.pawns.slice(4,16)) must(c.setPriority(p.id,'farm'), 'farmer');
  must(c.campaignState().home === 20 && c.workState().enabled, 'active settlement');
  must(c.restore(c.snapshot()), 'seed validation');
}
"""

REPORT = """
() => {
  const c = window.testColony, campaign = c.campaignState(), life = c.life.snapshot();
  return {
    residents: campaign.home,
    livestock: Object.fromEntries(Object.entries(life.herd).map(([k,v])=>[k,v.count])),
    deer: life.herd.deer.wild,
    plots: c.farmState().counts,
    speed_at_end: window.__game.getState().simSpeed,
    elapsed_ticks: campaign.tick
  };
}
"""


def measure(browser, url, html, args, stress):
    page = browser.new_page(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.route(url, lambda req: req.fulfill(content_type="text/html; charset=utf-8", body=html))
        page.add_init_script(base["PROBE"])
        page.goto(url)
        if errors:
            raise RuntimeError(errors)
        page.evaluate(SETUP)
        page.click("#start")
        page.wait_for_selector("#boot", state="hidden")
        result = page.evaluate(base["MEASURE"],
                               dict(stress=stress, warmup=args.warmup, seconds=args.seconds))
        result.update(page.evaluate(REPORT))
        if errors:
            raise RuntimeError(errors)
        if (result["elapsed_ticks"] <= 0 or result["speed_at_end"] != result["speed"] or result["residents"] != 20
                or len(result["livestock"]) != 6 or min(result["livestock"].values()) < 2
                or sum(result["plots"].values()) != 24):
            raise RuntimeError(f"Workload changed or simulation paused: {result}")
        if args.output:
            args.output.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=args.output / ("crowd-rain.png" if stress else "crowd-day.png"))
        return result
    finally:
        page.close()


def replay(browser, url, html):
    """Hash the same fixed-tick state sequence, independent of frame scheduling."""
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.route(url, lambda req: req.fulfill(content_type="text/html; charset=utf-8", body=html))
        page.goto(url)
        # Keep the title up so the browser's rAF loop does not tick the game.
        page.evaluate(SETUP)
        hashes = []
        for epoch in range(16):
            state = page.evaluate("""restore => {
                const g = window.__game, c = window.testColony;
                g.setSpeed(6);
                g.setWeather('雨');
                const start = c.campaignState().tick;
                g.step(120);
                if (c.campaignState().tick - start !== 720) throw Error("Unexpected tick count");
                const s = c.snapshot();
                if (restore && !c.restore(s)) throw Error("Restore failed");
                return JSON.stringify({s, m:c.moodState()});
            }""", epoch % 4 == 0)
            hashes.append(hashlib.sha256(state.encode()).hexdigest())
        if errors:
            raise RuntimeError(errors)
        return hashes
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--executable")
    parser.add_argument("--compare", type=Path,
                        help="Compare two standalone builds at fixed ticks instead of measuring FPS")
    parser.add_argument("--warmup", type=float, default=2)
    parser.add_argument("--seconds", type=float, default=10)
    parser.add_argument("--output", type=Path, help="Optional directory for screenshots")
    args = parser.parse_args()
    if not (args.seconds >= 1 and args.warmup >= 0 and (args.root / "index.html").is_file()):
        parser.error("supply a game root, at least one sample second and nonnegative warmup")
    html = populated_html(args.root)
    handler = partial(base["QuietHandler"], directory=str(args.root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/"
        browser = pw.chromium.launch(executable_path=args.executable)
        try:
            if args.compare:
                before = replay(browser, url, populated_html(args.compare))
                after = replay(browser, url, html)
                for epoch, (old, new) in enumerate(zip(before, after), start=1):
                    if old != new:
                        raise RuntimeError(f"Different colony or mood state at tick {epoch*720}")
                print("PASS: 16 identical colony and mood snapshots, 11520 ticks, 4 restores")
                return
            results = {
                "chromium": browser.version, "viewport": "1280x720",
                "warmup_s": args.warmup, "sample_s": args.seconds,
                "normal": measure(browser, url, html, args, False),
                "stress": measure(browser, url, html, args, True),
            }
            print(json.dumps(results, indent=2, ensure_ascii=False))
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    main()
