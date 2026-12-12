"""Measure 60 Hz frame pacing on fresh saves with a real Chromium game loop.

    python tests/browser-performance.py --executable /usr/bin/chromium
    python tests/browser-performance.py --root /tmp/old-checkout --seconds 10

Use the same machine/browser, viewport and duration for both versions. Install
playwright and run "python -m playwright install chromium" if omitting --executable.
rAF timestamps measure browser scheduling, not actual monitor presentation.
JS callback time includes simulation and Canvas submission, excludes async GPU work.
"""
import argparse
import json
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


# Observe the actual game loop instead of stepping the simulation or reading
# the game's internal FPS average, which can clamp long pauses.
PROBE = """
const realRAF = window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = callback => {
  if (callback.name !== 'loop') return realRAF(callback);
  return realRAF(timestamp => {
    const start = performance.now();
    callback(timestamp);
    window.sampleGameFrame?.(timestamp, performance.now() - start);
  });
};
"""

MEASURE = """
({stress, warmup, seconds}) => new Promise((resolve, reject) => {
  const game = window.__game;
  game.setTime('day');
  const weather = game.setWeather(stress ? '雨' : '晴れ');
  const zoom = game.setZoom(stress ? 0.75 : 1);
  const speed = stress ? 6 : 1;
  game.setSpeed(speed);
  const intervals = [], callbacks = [];
  const p95 = values => values.sort((a, b) => a-b)[Math.ceil(values.length * .95) - 1];
  let first = null, previous = null, panKey;
  const timeout = setTimeout(() => reject(Error('Game loop did not yield enough frames')),
                             (warmup + seconds + 15) * 1000);
  window.sampleGameFrame = (timestamp, ms) => {
    first ??= timestamp;
    const t = timestamp - first;
    // Reverse direction every half second, keeping the village in the viewport.
    if (stress) {
      const key = Math.floor((t+250)/500)%2 ? 'a' : 'd';
      if (key !== panKey) {
        if (panKey) window.dispatchEvent(new KeyboardEvent('keyup', {key: panKey}));
        window.dispatchEvent(new KeyboardEvent('keydown', {key}));
        panKey = key;
      }
    }
    if (t < warmup*1000) return;
    if (previous === null) { previous = timestamp; return; }
    intervals.push(timestamp - previous);
    callbacks.push(ms);
    previous = timestamp;
    if (t < (warmup+seconds)*1000) return;
    clearTimeout(timeout);
    window.sampleGameFrame = null;
    const duration = intervals.reduce((a,b) => a+b, 0);
    resolve({
      speed, weather, zoom, pan: stress, frames: intervals.length,
      duration_ms: +duration.toFixed(1),
      fps: +(1000*intervals.length/duration).toFixed(2),
      frame_p95_ms: +p95(intervals).toFixed(2),
      js_loop_p95_ms: +p95(callbacks).toFixed(2),
      intervals_over_25ms: intervals.filter(d => d > 25).length,
      estimated_missed_60hz: intervals.reduce((n,d) => n+Math.max(0,Math.round(d*60/1000)-1),0)
    });
  };
})
"""


def measure(browser, url, args, stress):
    page = browser.new_page(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.add_init_script(PROBE)
        page.goto(url)
        page.click('#start')
        page.wait_for_selector('#boot', state='hidden')
        result = page.evaluate(MEASURE, dict(stress=stress, warmup=args.warmup, seconds=args.seconds))
        if errors:
            raise RuntimeError(errors)
        return result
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--executable")
    parser.add_argument("--warmup", type=float, default=2)
    parser.add_argument("--seconds", type=float, default=5)
    args = parser.parse_args()
    if not (args.seconds >= 1 and args.warmup >= 0 and (args.root / "index.html").is_file()):
        parser.error("supply a game root, at least one sample second and nonnegative warmup")
    handler = partial(QuietHandler, directory=str(args.root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/"
        browser = pw.chromium.launch(executable_path=args.executable)
        try:
            results = {
                "chromium": browser.version, "viewport": "1280x720",
                "warmup_s": args.warmup, "sample_s": args.seconds,
                "normal": measure(browser, url, args, False),
                "stress": measure(browser, url, args, True),
            }
            print(json.dumps(results, indent=2, ensure_ascii=False))
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    main()
