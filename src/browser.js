/**
 * <script> entry. Configure with one of:
 *   window.doruvaConsentConfig = { ... }            (before this script)
 *   <script type="application/json" id="doruva-consent-config">{...}</script>
 *   data attributes on this script tag: data-lang, data-policy-url, data-privacy-url, data-layout, data-theme
 * Set { manual: true } to call DoruvaConsent.init(config) yourself.
 */
import { createConsent, VERSION } from './index.js';

(function () {
  if (window.DoruvaConsent && window.DoruvaConsent.version) return; // loaded twice
  const me = document.currentScript;
  function readConfig() {
    let cfg = window.doruvaConsentConfig || null;
    const json = document.getElementById('doruva-consent-config');
    if (!cfg && json) {
      try { cfg = JSON.parse(json.textContent); } catch (e) { cfg = null; }
    }
    cfg = Object.assign({}, cfg || {});
    if (me) {
      const d = me.dataset;
      if (d.lang && !cfg.lang) cfg.lang = d.lang;
      if (d.policyUrl && !cfg.cookiePolicyUrl) cfg.cookiePolicyUrl = d.policyUrl;
      if (d.privacyUrl && !cfg.privacyUrl) cfg.privacyUrl = d.privacyUrl;
      if (d.layout && !cfg.layout) cfg.layout = d.layout;
      if (d.theme && !cfg.theme) cfg.theme = d.theme;
    }
    return cfg;
  }
  const holder = { version: VERSION, init: (config) => Object.assign(window.DoruvaConsent, createConsent(config), { init: holder.init }) };
  window.DoruvaConsent = holder;
  const cfg = readConfig();
  if (!cfg.manual) holder.init(cfg);
})();
