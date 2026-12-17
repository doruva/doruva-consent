import * as store from './storage.js';
import { pickLang, translator } from './i18n.js';
import { createBlocker } from './blocker.js';
import { createUI } from './ui.js';
import { sendDefaults, sendUpdate, sendVendorUpdate, KNOWN_COOKIES } from './vendors.js';

export const VERSION = typeof __VERSION__ !== 'undefined' ? __VERSION__ : 'dev';

const DEFAULT_CATEGORIES = ['necessary', 'functional', 'analytics', 'marketing'];

function normaliseCategories(list) {
  const src = Array.isArray(list) && list.length ? list : DEFAULT_CATEGORIES;
  const out = src.map((c) => (typeof c === 'string' ? { id: c } : Object.assign({}, c)));
  for (const c of out) if (c.id === 'necessary') c.required = true;
  if (!out.some((c) => c.id === 'necessary')) out.unshift({ id: 'necessary', required: true });
  return out;
}

export function resolveConfig(input) {
  const c = Object.assign({
    lang: null,
    texts: null,
    theme: 'auto',
    layout: 'box',
    position: 'left',
    revision: 1,
    expiresDays: 365,
    cookieName: 'doruva_consent',
    cookieDomain: null,
    policyUrl: null,
    cookiePolicyUrl: null,
    privacyUrl: null,
    transferNotice: false,
    googleNotice: true,
    reopenButton: true,
    reloadOnWithdraw: true,
    logEndpoint: null,
    autoShow: true,
    cssUrl: null,
    onChange: null,
  }, input || {});
  c.google = Object.assign({ enabled: true, mode: 'basic', waitForUpdate: 500, regions: null, adsDataRedaction: true, urlPassthrough: false }, (input && input.google) || {});
  c.vendors = Object.assign({ microsoft: true, clarity: true, meta: true, tiktok: true }, (input && input.vendors) || {});
  c.categories = normaliseCategories(input && input.categories);
  c.lang = pickLang(c.lang);
  c.expiresDays = Math.max(1, Math.min(395, Number(c.expiresDays) || 365));
  if (!['box', 'bar', 'center'].includes(c.layout)) c.layout = 'box';
  c.gpc = typeof navigator !== 'undefined' && navigator.globalPrivacyControl === true;
  return c;
}

function onReady(fn) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
  else fn();
}

function toPattern(name) {
  // "_ga_*" style names from cookie tables become prefix patterns.
  if (typeof name !== 'string' || name.indexOf('*') === -1) return name;
  return new RegExp('^' + name.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$');
}

function matches(name, pattern) {
  return typeof pattern === 'string' ? name === pattern : pattern.test(name);
}

export function createConsent(input) {
  const cfg = resolveConfig(input);
  const t = translator(cfg.lang, cfg.texts);
  const optional = cfg.categories.filter((c) => !c.required).map((c) => c.id);
  const listeners = [];
  let state = null; // { functional: bool, ... } or null before a decision
  let record = null;

  const empty = () => Object.fromEntries(optional.map((id) => [id, false]));
  const granted = () => Object.assign({ necessary: true }, state || empty());

  function emit(type, detail) {
    for (const l of listeners) if (l.type === type || l.type === '*') { try { l.fn(detail); } catch (e) { /* ignore */ } }
    try { document.dispatchEvent(new CustomEvent('doruva:' + type, { detail })); } catch (e) { /* old browsers */ }
  }

  // Removes cookies of every category that is not granted (not only the ones withdrawn
  // on this page: a visitor may have accepted under an older revision or expired record).
  function deleteDeniedCookies(choices) {
    const names = document.cookie ? document.cookie.split('; ').map((p) => p.slice(0, p.indexOf('='))) : [];
    if (!names.length) return 0;
    let n = 0;
    for (const cat of optional) {
      if (choices[cat]) continue;
      const conf = cfg.categories.find((c) => c.id === cat) || {};
      const patterns = (KNOWN_COOKIES[cat] || []).concat((conf.cookies || []).map((x) => x.pattern ? new RegExp(x.pattern) : toPattern(x.name)).filter(Boolean));
      for (const name of names) if (patterns.some((p) => matches(name, p))) { store.deleteCookie(name, cfg.cookieDomain); n++; }
    }
    return n;
  }

  function log(rec) {
    if (!cfg.logEndpoint) return;
    const body = JSON.stringify({ id: rec.id, revision: rec.v, time: rec.t, choices: rec.c, method: rec.m, url: location.href.split('#')[0], lang: cfg.lang });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(cfg.logEndpoint, new Blob([body], { type: 'application/json' }))) return;
    } catch (e) { /* fall through */ }
    try { fetch(cfg.logEndpoint, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'same-origin' }); } catch (e) { /* ignore */ }
  }

  function decide(choices, method) {
    const prev = state;
    const next = {};
    for (const id of optional) next[id] = !!(choices && choices[id]);
    state = next;
    record = { v: cfg.revision, id: (record && record.id) || store.newId(), t: Math.floor(Date.now() / 1000), c: next, m: method || 'api' };
    store.save(record, cfg.cookieName, cfg.expiresDays, cfg.cookieDomain);
    sendUpdate(cfg, next, prev);
    log(record);
    ui.hideBanner();
    ui.showReopen();
    // Vendor scripts released by this scan (Clarity, Meta, TikTok) did not exist when
    // the update above was sent; send it again once they have loaded.
    blocker.scan().then(() => sendVendorUpdate(cfg, next, prev));
    const withdrawn = prev ? optional.filter((id) => prev[id] && !next[id]) : [];
    deleteDeniedCookies(next);
    const detail = { choices: granted(), method: record.m, id: record.id, revision: cfg.revision, withdrawn };
    emit('consent', detail);
    if (typeof cfg.onChange === 'function') { try { cfg.onChange(detail); } catch (e) { /* ignore */ } }
    // Tags that already ran cannot be unloaded; a reload starts the page without them.
    if (withdrawn.length && cfg.reloadOnWithdraw) setTimeout(() => location.reload(), 150);
    return detail;
  }

  const actions = {
    current: () => granted(),
    acceptAll: (m) => decide(Object.fromEntries(optional.map((id) => [id, true])), 'accept_all_' + (m || 'api')),
    rejectAll: (m) => decide(empty(), 'reject_all_' + (m || 'api')),
    save: (choices, m) => decide(choices, 'custom_' + (m || 'api')),
  };

  const ui = createUI(cfg, t, actions);
  const blocker = createBlocker(granted, t, () => ui.openModal(), ui.categoryLabel);

  // Optional stylesheet, for setups that can only load one script (Google Tag Manager template).
  if (cfg.cssUrl && /^(https?:\/\/|\/)/i.test(cfg.cssUrl) && !document.querySelector('link[data-doruva-consent-css]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = cfg.cssUrl;
    link.setAttribute('data-doruva-consent-css', '');
    (document.head || document.documentElement).appendChild(link);
  }

  // 1. Signals before any tag runs.
  sendDefaults(cfg);
  // 2. Returning visitor: replay the stored choice right after the defaults.
  const saved = store.load(cfg.cookieName, cfg.revision);
  const ageOk = saved && saved.t && (Date.now() / 1000 - saved.t) < cfg.expiresDays * 86400;
  if (saved && ageOk) {
    record = saved;
    state = Object.fromEntries(optional.map((id) => [id, !!saved.c[id]]));
    sendUpdate(cfg, state, null);
  }
  onReady(() => {
    blocker.scan().then(() => { if (state) sendVendorUpdate(cfg, state, null); });
    blocker.watch();
    if (state) ui.showReopen();
    else if (cfg.autoShow) ui.showBanner();
    // Any element can open the settings: <a href="#cookie-settings"> or [data-consent-open].
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('[data-consent-open], a[href="#cookie-settings"], a[href="#cerez-ayarlari"]');
      if (a) { e.preventDefault(); ui.openModal(); }
    });
  });

  const api = {
    version: VERSION,
    config: cfg,
    get: () => granted(),
    has: (cat) => !!granted()[cat],
    decided: () => !!state,
    record: () => (record ? Object.assign({}, record) : null),
    acceptAll: () => actions.acceptAll('api'),
    rejectAll: () => actions.rejectAll('api'),
    set: (choices) => decide(Object.assign({}, state || empty(), choices), 'custom_api'),
    show: () => ui.openModal(),
    showBanner: () => ui.showBanner(),
    reset: () => {
      const prev = state;
      store.clear(cfg.cookieName, cfg.cookieDomain);
      state = null; record = null;
      sendUpdate(cfg, empty(), prev);
      deleteDeniedCookies(empty());
      emit('reset', {});
      ui.showBanner();
    },
    on: (type, fn) => { listeners.push({ type, fn }); return () => { const i = listeners.findIndex((l) => l.fn === fn); if (i >= 0) listeners.splice(i, 1); }; },
  };
  return api;
}
