"""End-to-end tests for Doruva Consent in headless Chrome.

    python tests/run.py

Builds nothing: run `node build.mjs` first (npm test does both).
"""
import json
import os
import sys
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from cdp import Browser, FixtureServer  # noqa: E402

PASSED = []
FAILED = []


def check(name, cond, info=''):
    (PASSED if cond else FAILED).append(name)
    print(('  ok   ' if cond else '  FAIL ') + name + ('' if cond else '  ' + str(info)))


def main():
    server = FixtureServer(8790)
    browser = Browser()
    try:
        tab = browser.new_tab()
        url = server.url('/lab.html')
        ev = tab.evaluate

        def fresh(cfg=None):
            tab.navigate(server.url('/tests/fixtures/blank.html'))
            ev("document.cookie.split('; ').forEach(c => document.cookie = c.split('=')[0] + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'); localStorage.clear(); sessionStorage.setItem('dcTestCfg', %s); true" % json.dumps(json.dumps(cfg or {})))
            tab.navigate(url)
            tab.wait_for("!!window.DoruvaConsent && document.readyState === 'complete'")
            time.sleep(0.2)

        print('== First visit')
        fresh()
        dl = ev("JSON.stringify(Array.from(dataLayer).map(x => x && x.length !== undefined ? Array.from(x) : x))")
        dl = json.loads(dl)
        first = dl[0] if dl else None
        check('consent default is the first dataLayer entry', first and first[0] == 'consent' and first[1] == 'default', first)
        if first:
            d = first[2]
            check('all Google signals denied by default (v2 incl. ad_user_data, ad_personalization)',
                  all(d.get(k) == 'denied' for k in ['ad_storage', 'ad_user_data', 'ad_personalization', 'analytics_storage', 'functionality_storage', 'personalization_storage']) and d.get('security_storage') == 'granted', d)
            check('wait_for_update set', d.get('wait_for_update') == 500, d)
        check('ads_data_redaction set', any(x[:2] == ['set', 'ads_data_redaction'] for x in dl if isinstance(x, list)), dl)
        check('no gated script ran before consent', ev("!window.__gaRan && !window.__adsRan && !window.__bothRan"))
        check('no cookie set before consent', ev("document.cookie") == '', ev("document.cookie"))
        check('banner is shown', ev("!!document.querySelector('.dc-banner') && !document.querySelector('.dc-banner').hidden"))
        styles = json.loads(ev("""JSON.stringify(Array.from(document.querySelectorAll('.dc-banner .dc-actions .dc-btn')).map(b => { const s = getComputedStyle(b); const r = b.getBoundingClientRect(); return [b.dataset.dcAction, s.backgroundColor, s.color, s.fontSize, s.fontWeight, Math.round(r.height)]; }))"""))
        check('first layer has reject, accept and settings', [s[0] for s in styles] == ['reject', 'accept', 'customize'], styles)
        check('the three buttons share colour, size and font', len({tuple(s[1:]) for s in styles}) == 1, styles)
        check('banner states purposes and third parties', ev("/üçüncü taraf/.test(document.querySelector('.dc-banner').textContent) && /reklam/.test(document.querySelector('.dc-banner').textContent)"))
        check('banner links to the cookie policy and Google data use', ev("!!document.querySelector('.dc-banner a[href$=\"/cerez-politikasi\"]') && !!document.querySelector('.dc-banner a[href^=\"https://business.safety.google\"]')"))
        check('transfer notice shown', ev("/yurt dışında/.test(document.querySelector('.dc-banner').textContent)"))
        check('embed replaced by placeholder', ev("document.getElementById('yt').hidden && !!document.querySelector('[data-consent-placeholder]') && !document.getElementById('yt').getAttribute('src')"))

        print('== Settings dialog')
        ev("document.querySelector('[data-dc-action=customize]').click()")
        check('dialog opens with role=dialog and aria-modal', ev("!!document.querySelector('.dc-modal[role=dialog][aria-modal=true]:not([hidden])')"))
        check('focus moved into the dialog', ev("document.querySelector('.dc-modal').contains(document.activeElement)"))
        check('optional switches start off', ev("Array.from(document.querySelectorAll('.dc-modal input[data-dc-category]')).every(i => !i.checked)"))
        check('necessary shown as always on, no switch', ev("!document.querySelector('.dc-modal input[data-dc-category=necessary]') && /Her zaman açık/.test(document.querySelector('.dc-modal').textContent)"))
        check('cookie table lists provider, country and party', ev("/Meta \\(ABD\\)/.test(document.querySelector('.dc-modal').textContent) && /Üçüncü taraf/.test(document.querySelector('.dc-modal').textContent)"))
        ev("document.querySelector('.dc-modal').dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}))")
        check('Escape closes the dialog without recording consent', ev("document.querySelector('.dc-modal').hidden && !DoruvaConsent.decided() && !document.cookie.includes('doruva_consent')"))

        print('== Reject')
        ev("document.querySelector('.dc-banner [data-dc-action=reject]').click()")
        time.sleep(0.3)
        rec = json.loads(ev("JSON.stringify(DoruvaConsent.record())"))
        check('reject stores a record with everything off', rec and not any(rec['c'].values()) and rec['m'] == 'reject_all_banner', rec)
        check('choice stored in a first-party cookie', ev("document.cookie.includes('doruva_consent=')"))
        last_update = json.loads(ev("JSON.stringify(Array.from(dataLayer).filter(x => x && x[0] === 'consent' && x[1] === 'update').map(x => Array.from(x)).pop())"))
        check('Google update sent as denied', last_update and last_update[2]['analytics_storage'] == 'denied' and last_update[2]['ad_storage'] == 'denied', last_update)
        check('dataLayer event doruva_consent_update pushed', ev("Array.from(dataLayer).some(x => x && x.event === 'doruva_consent_update')"))
        check('banner hidden and settings button shown', ev("document.querySelector('.dc-banner').hidden && !document.querySelector('.dc-reopen').hidden"))
        check('still no gated script ran', ev("!window.__gaRan && !window.__adsRan"))
        time.sleep(0.3)
        logs = json.loads(urllib.request.urlopen(server.url('/__logs')).read())
        check('decision posted to the log endpoint', any('reject_all_banner' in l for l in logs), logs)

        print('== Returning visitor')
        tab.navigate(url)
        tab.wait_for("!!window.DoruvaConsent && document.readyState === 'complete'")
        time.sleep(0.2)
        check('banner not shown again', ev("!document.querySelector('.dc-banner')"))
        dl = json.loads(ev("JSON.stringify(Array.from(dataLayer).map(x => x && x.length !== undefined ? Array.from(x) : x))"))
        idx_def = next((i for i, x in enumerate(dl) if isinstance(x, list) and x[:2] == ['consent', 'default']), None)
        idx_upd = next((i for i, x in enumerate(dl) if isinstance(x, list) and x[:2] == ['consent', 'update']), None)
        check('stored choice replayed right after the default', idx_def == 0 and idx_upd is not None and idx_upd <= 3, (idx_def, idx_upd))

        print('== Custom choice: analytics only')
        ev("document.querySelector('.dc-reopen').click()")
        ev("const i = document.querySelector('.dc-modal input[data-dc-category=analytics]'); i.click(); true")
        ev("document.querySelector('.dc-modal [data-dc-action=save]').click()")
        tab.wait_for("window.__gaRan === 1", timeout=5)
        check('analytics script activated once', ev("window.__gaRan === 1"))
        check('marketing and combined scripts still blocked', ev("!window.__adsRan && !window.__bothRan"))
        check('activated script saw the update before it ran', ev("Array.from(dataLayer).slice(0, window.__gaAt).some(x => x && x[0] === 'consent' && x[1] === 'update' && x[2].analytics_storage === 'granted')"))
        check('embed still blocked', ev("document.getElementById('yt').hidden"))

        print('== Withdraw analytics')
        check('analytics cookies present', ev("document.cookie.includes('_ga=') && document.cookie.includes('_ga_ABC=')"))
        ev("DoruvaConsent.set({analytics: false})")
        time.sleep(0.2)
        check('withdrawal deletes _ga and _ga_* cookies', ev("!document.cookie.includes('_ga=') && !document.cookie.includes('_ga_ABC=')"), ev("document.cookie"))
        check('consent cookie kept', ev("document.cookie.includes('doruva_consent=')"))

        print('== Placeholder: show once, no stored consent')
        check('placeholder offers a settings link', ev("!!document.querySelector('[data-consent-placeholder] [data-dc-action=placeholder-settings]')"))
        ev("document.querySelector('[data-consent-placeholder] [data-dc-action=placeholder-settings]').click()")
        check('placeholder settings link opens the dialog', ev("!document.querySelector('.dc-modal').hidden"))
        ev("document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}))")
        ev("document.querySelector('[data-consent-placeholder] [data-dc-action=load-once]').click()")
        time.sleep(0.3)
        check('iframe src activated and placeholder removed', ev("document.getElementById('yt').getAttribute('src') === 'about:blank#youtube.com/embed/x' && !document.querySelector('#yt ~ [data-consent-placeholder], [data-consent-placeholder] + #yt')"))
        check('showing one embed does not grant the category', ev("!DoruvaConsent.has('marketing') && !window.__adsRan"))

        print('== Late content')
        ev("document.getElementById('late').innerHTML = '<iframe id=late-if data-consent=analytics data-src=\"about:blank#late\"></iframe>'; true")
        time.sleep(0.3)
        check('placeholder text fills every {service}', ev("document.querySelector('[data-consent-placeholder]').textContent.indexOf('{service}') === -1"))
        check('iframe added later gets a placeholder', ev("document.getElementById('late-if').hidden && !!document.querySelector('#late [data-consent-placeholder]')"))
        ev("const a = document.createElement('div'); a.innerHTML = '<iframe id=m1 data-consent=marketing data-src=\"about:blank#m1\"></iframe>'; const b = document.createElement('section'); b.innerHTML = '<iframe id=m2 data-consent=marketing data-src=\"about:blank#m2\"></iframe>'; document.body.append(a); document.body.append(b); true")
        time.sleep(0.3)
        check('several embeds added at once all get placeholders', ev("document.querySelectorAll('[data-consent-placeholder]').length >= 3 && document.getElementById('m1').hidden && document.getElementById('m2').hidden"))
        ev("document.getElementById('late').insertAdjacentHTML('beforeend', '<script type=text/plain data-consent=analytics src=\"/tests/fixtures/ext.js\"></scr' + 'ipt>'); DoruvaConsent.set({analytics: true}); DoruvaConsent.set({functional: true}); true")
        time.sleep(0.6)
        ev("document.getElementById('late').insertAdjacentHTML('beforeend', '<script type=text/plain data-consent=analytics>window.__afterRan = 1</scr' + 'ipt>'); true")
        time.sleep(0.4)
        check('a script queued by overlapping scans runs once', ev("window.__extRan === 1"), ev("window.__extRan"))
        check('later gated scripts still run after overlapping scans', ev("window.__afterRan === 1"))
        ev("document.getElementById('late').insertAdjacentHTML('beforeend', '<script type=text/plain data-consent=marketing>window.fbq = function(){ (window.__fbq = window.__fbq || []).push(Array.from(arguments)); }</scr' + 'ipt>'); true")
        time.sleep(0.2)

        print('== Accept all, link opener, revision')
        ev("document.getElementById('open-link').click()")
        check('#cerez-ayarlari link opens the dialog', ev("!document.querySelector('.dc-modal').hidden"))
        ev("document.querySelector('.dc-modal [data-dc-action=accept]').click()")
        time.sleep(0.3)
        check('accept all runs the combined script', ev("window.__bothRan === 1"))
        check('marketing script ran', ev("window.__adsRan === 1"))
        check('consent sent to a pixel released by the same decision', ev("(window.__fbq || []).some(x => x[0] === 'consent' && x[1] === 'grant')"), ev("JSON.stringify(window.__fbq || null)"))
        upd = json.loads(ev("JSON.stringify(Array.from(dataLayer).filter(x => x && x[0] === 'consent' && x[1] === 'update').map(x => Array.from(x)).pop())"))
        check('Google update granted for all v2 signals', all(upd[2][k] == 'granted' for k in ['ad_storage', 'ad_user_data', 'ad_personalization', 'analytics_storage']), upd)
        fresh_cfg = {'revision': 2}
        ev("sessionStorage.setItem('dcTestCfg', %s); true" % json.dumps(json.dumps(fresh_cfg)))
        tab.navigate(url)
        tab.wait_for("!!window.DoruvaConsent && document.readyState === 'complete'")
        time.sleep(0.2)
        check('a new policy revision asks again', ev("!!document.querySelector('.dc-banner') && !document.querySelector('.dc-banner').hidden && !DoruvaConsent.decided()"))
        check('and nothing runs until then', ev("!window.__gaRan && !window.__adsRan"))

        print('== Focus trap and English')
        fresh({'lang': 'en', 'layout': 'center'})
        check('English texts', ev("/Accept all/.test(document.querySelector('.dc-banner').textContent)"))
        check('centre layout is a modal dialog with focus inside', ev("document.querySelector('.dc-banner').getAttribute('role') === 'dialog' && document.querySelector('.dc-banner').contains(document.activeElement)"))
        ev("document.querySelector('[data-dc-action=customize]').click()")
        ev("const f = Array.from(document.querySelectorAll('.dc-modal button, .dc-modal input, .dc-modal a, .dc-modal summary')); f[f.length - 1].focus(); document.querySelector('.dc-modal').dispatchEvent(new KeyboardEvent('keydown', {key: 'Tab', bubbles: true})); true")
        check('Tab from the last control wraps to the first', ev("document.activeElement === document.querySelector('.dc-modal button, .dc-modal input')"))
        ev("document.activeElement.blur(); document.body.dispatchEvent(new KeyboardEvent('keydown', {key: 'Tab', bubbles: true})); true")
        check('Tab with focus outside the dialog goes back into it', ev("document.querySelector('.dc-modal').contains(document.activeElement)"))
        ev("document.activeElement.blur(); document.body.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})); true")
        check('Escape works even when focus left the dialog', ev("document.querySelector('.dc-modal').hidden && !DoruvaConsent.decided()"))
        ev("document.body.dispatchEvent(new KeyboardEvent('keydown', {key: 'Tab', bubbles: true})); true")
        check('centre banner keeps focus inside', ev("document.querySelector('.dc-banner').contains(document.activeElement)"))

        print('== Stylesheet option')
        fresh({'cssUrl': '/dist/doruva-consent.min.css'})
        check('cssUrl adds the stylesheet once', ev("document.querySelectorAll('link[data-doruva-consent-css]').length === 1"))

        print('== Broken stored values')
        for raw in ['%E0%A4%A', '%7B%22v%22%3A1%2C%22c%22%3Anull%7D']:
            fresh()
            ev("document.cookie = 'doruva_consent=%s; path=/'; true" % raw)
            tab.navigate(url)
            tab.wait_for("!!window.DoruvaConsent && document.readyState === 'complete'")
            time.sleep(0.2)
            check('broken consent cookie (%s) shows the banner' % raw[:10], ev("!!document.querySelector('.dc-banner') && !DoruvaConsent.decided()"))
        tab.set_viewport(1280, 800, 1)
        tab.screenshot(os.path.join(HERE, 'output-desktop.png'))
    finally:
        browser.close()
        server.stop()
    print('\npassed: %d  failed: %d' % (len(PASSED), len(FAILED)))
    return 1 if FAILED else 0


if __name__ == '__main__':
    sys.exit(main())
