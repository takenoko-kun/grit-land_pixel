"""Helpers for real title resumes and isolated save-format fixtures."""
from pathlib import Path
from urllib.parse import unquote, urlparse


def resume(page):
    page.click('#continue')
    page.locator('.village-row').first.click()
    page.wait_for_selector('#boot', state='hidden')
    page.evaluate('window.g=__game;g.step(0)')


def fixture_source(html):
    hook = 'updatePalette();reveal();lesson=createTutorial();setupTitle();'
    assert html.count(hook) == 1
    return html.replace(hook, Path(__file__).with_name('save-fixture.js').read_text(encoding='utf-8')+hook)


def open_fixture(page, url):
    # Keep modified snapshots off the real game's origin, including for file URLs.
    root = Path(unquote(urlparse(url).path)).parent
    def serve(route):
        path = root / urlparse(route.request.url).path.lstrip('/')
        if path == root/'index.html':
            route.fulfill(content_type='text/html; charset=utf-8',
                          body=fixture_source(path.read_text(encoding='utf-8')))
        elif path.is_file() and root in path.resolve().parents:
            route.fulfill(path=path)
        else:
            route.fulfill(status=404)
    page.route('https://fixture.invalid/**', serve)
    page.goto('https://fixture.invalid/index.html')
