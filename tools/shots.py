"""Screenshots for the README and the product page: python tools/shots.py"""
import json, os, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tests'))
from cdp import Browser, FixtureServer

SHOTS = [
    ('banner-tr-light', {'lang': 'tr', 'theme': 'light'}, 1280, 800, 1, None),
    ('modal-tr-light', {'lang': 'tr', 'theme': 'light'}, 1280, 900, 1, "document.querySelector('[data-dc-action=customize]').click()"),
    ('banner-en-dark', {'lang': 'en', 'theme': 'dark', 'layout': 'bar'}, 1280, 800, 1, None),
    ('mobile-tr', {'lang': 'tr', 'theme': 'light'}, 390, 844, 2, None),
    ('placeholder-tr', {'lang': 'tr', 'theme': 'light'}, 1280, 800, 1, "document.querySelector('[data-dc-action=reject]').click()"),
]
server = FixtureServer(8791); browser = Browser()
try:
    tab = browser.new_tab()
    for name, cfg, w, h, scale, action in SHOTS:
        tab.set_viewport(w, h, scale)
        tab.navigate(server.url('/tests/fixtures/blank.html'))
        tab.evaluate("document.cookie.split('; ').forEach(c => document.cookie = c.split('=')[0] + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'); localStorage.clear(); sessionStorage.setItem('dcTestCfg', %s); true" % json.dumps(json.dumps(cfg)))
        tab.navigate(server.url('/tests/fixtures/demo.html'))
        tab.wait_for("!!window.DoruvaConsent && document.readyState === 'complete'")
        if action: tab.evaluate(action)
        time.sleep(0.4)
        out = os.path.join(ROOT, 'docs', 'img', name + '.png')
        tab.screenshot(out); print(out)
finally:
    browser.close(); server.stop()
