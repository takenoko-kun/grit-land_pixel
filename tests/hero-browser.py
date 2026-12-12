"""Verify the real game inputs and inventory without changing game source."""
import argparse
from pathlib import Path

from save_helpers import resume
from playwright.sync_api import sync_playwright


def check(page, url):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url, timeout=60000)
    page.evaluate("__game.setSpeed(0)")
    page.click("#start")
    page.wait_for_selector('#boot', state='hidden')
    page.evaluate("__game.setWorkEnabled(false)")

    def step(n=0):
        result = page.evaluate("""n => {
            const g=__game;
            g.setSpeed(1);
            const s=g.step(n);
            g.setSpeed(0);
            const pos=g.worldToScreen(s.player.x,s.player.y);
            return {...s, pos};
        }""", n)
        assert result["camera"]["following"] and result["pos"] == {"x": 640, "y": 360}
        return result

    def click(target, dy=0, button="right"):
        pt = page.evaluate("p=>__game.worldToScreen(p.x,p.y)", target)
        box = page.locator("#game").bounding_box()
        page.mouse.click(box["x"] + pt["x"] * box["width"] / 1280,
                         box["y"] + (pt["y"] + dy) * box["height"] / 720, button=button)
        return step()

    s = step()
    initial_wood = s["colony"]["stock"]["wood"]
    wood = next(t for t in s["workSites"] if t["kind"] == "wood")
    resident = s["colony"]["pawns"][0]
    assert click(resident, -18, "left")["selected"] == [resident["id"]]
    s = click(wood)
    assert s["hero"]["action"] == "gather" and not any(p["job"] for p in s["colony"]["pawns"])
    start = s["player"]
    s = step(20)
    assert abs(((s["player"]["x"]-start["x"])**2 + (s["player"]["y"]-start["y"])**2)**.5 - 5.6/3) < .01
    page.keyboard.press("x")
    assert not step()["hero"]["action"]
    page.keyboard.down("w")
    before, after = step(), step(5)
    page.keyboard.up("w")
    assert after["player"]["x"] < before["player"]["x"]
    page.keyboard.press("r")
    assert step()["player"]["running"]
    page.keyboard.press("r")
    page.evaluate("__game.setZoom(1.5)")
    assert click(wood)["hero"]["action"] == "gather"
    for _ in range(24):
        s = step(12)
        if s["hero"]["cargo"]:
            break
    assert s["hero"]["cargo"]["amount"] == 8
    assert page.evaluate("!!__game.getState().saveStatus.updated")
    assert step()["hero"]["cargo"]["amount"] == 8
    print("PASS: right-click while selected, WASD, X, run, centered zoom, real eight-unit load")
    page.reload(timeout=60000)
    resume(page)
    s = step()
    inv = s["colony"]["inventory"]
    cargo = next(t for t in inv["ground"] if t["kind"] == "wood")
    assert cargo["amount"] == 8 and sum(t["amount"] for t in inv["stacks"] if t["kind"] == "wood" and t["place"] != "world") == initial_wood + 8
    assert click(cargo)["hero"]["action"] == "haulPickup"
    s = step(300)
    assert s["colony"]["stock"]["wood"] == 8
    page.evaluate("__game.setZoom(1)")
    assert page.evaluate("__game.planBuild('bed-1')")
    bed = next(t for t in step()["colony"]["plots"] if t["id"] == "bed-1")
    assert click(bed)["hero"]["target"] == bed["id"]
    s = step(650)
    assert s["colony"]["stock"]["wood"] == 2
    assert next(t for t in s["colony"]["plots"] if t["id"] == bed["id"])["status"] == "built"
    assert not errors, errors
    print("PASS: save/reload conserves cargo, pickup, supply and construction without residents")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--executable")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable)
        check(browser.new_page(viewport={"width": 1280, "height": 800}),
              (args.root / "index.html").resolve().as_uri())
        browser.close()
