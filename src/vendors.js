/**
 * Consent signals for tag vendors. Every call is guarded so a missing vendor is
 * never an error. Google signals are queued through dataLayer, so they work
 * whether gtag.js / GTM is already loaded, loads later, or never loads.
 */

const G = (v) => (v ? 'granted' : 'denied');

export function googleState(c) {
  return {
    ad_storage: G(c.marketing),
    ad_user_data: G(c.marketing),
    ad_personalization: G(c.marketing),
    analytics_storage: G(c.analytics),
    functionality_storage: G(c.functional),
    personalization_storage: G(c.functional),
    security_storage: 'granted',
  };
}

function gtag() {
  window.dataLayer = window.dataLayer || [];
  // gtag() must push the arguments object, not an array.
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

/** Runs as early as possible: before any Google tag, on every page. */
export function sendDefaults(cfg) {
  const g = cfg.google;
  if (g && g.enabled !== false) {
    const def = Object.assign(googleState({}), { wait_for_update: g.waitForUpdate == null ? 500 : g.waitForUpdate });
    if (Array.isArray(g.regions) && g.regions.length) def.region = g.regions;
    gtag('consent', 'default', def);
    if (g.adsDataRedaction !== false) gtag('set', 'ads_data_redaction', true);
    if (g.urlPassthrough) gtag('set', 'url_passthrough', true);
  }
  if (cfg.vendors.microsoft) {
    window.uetq = window.uetq || [];
    window.uetq.push('consent', 'default', { ad_storage: 'denied' });
  }
  if (cfg.vendors.meta && typeof window.fbq === 'function') window.fbq('consent', 'revoke');
  if (cfg.vendors.tiktok && window.ttq && typeof window.ttq.holdConsent === 'function') window.ttq.holdConsent();
}

/** Runs after every decision and, for returning visitors, right after the defaults. */
export function sendUpdate(cfg, c, previous) {
  const g = cfg.google;
  if (g && g.enabled !== false) {
    gtag('consent', 'update', googleState(c));
  }
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: 'doruva_consent_update',
    doruva_consent: { necessary: true, functional: !!c.functional, analytics: !!c.analytics, marketing: !!c.marketing },
  });
  if (cfg.vendors.microsoft) {
    window.uetq = window.uetq || [];
    window.uetq.push('consent', 'update', { ad_storage: G(c.marketing) });
  }
  sendVendorUpdate(cfg, c, previous);
  // WordPress WP Consent API (and anything listening to it, e.g. Site Kit).
  if (typeof window.wp_set_consent === 'function') {
    const map = { functional: c.functional, preferences: c.functional, statistics: c.analytics, 'statistics-anonymous': c.analytics, marketing: c.marketing };
    for (const [cat, on] of Object.entries(map)) window.wp_set_consent(cat, on ? 'allow' : 'deny');
  }
}

/** Known cookies per category, deleted when that category is withdrawn. */
export const KNOWN_COOKIES = {
  analytics: ['_ga', /^_ga_/, '_gid', /^_gat/, '_clck', '_clsk', /^_hj/, '_pk_id', '_pk_ses', /^_pk_/, 'ajs_anonymous_id', /^_ym/, 'yandexuid', 'ymex'],
  marketing: [/^_gcl_/, '_fbp', '_fbc', '_uetsid', '_uetvid', '_ttp', /^_tt_/, 'IDE', 'test_cookie', /^li_/, 'lidc', 'bcookie', /^_rdt_/, /^_pin_/],
  functional: [],
};

/**
 * Pixel-style vendors only exist once their (consent-gated) script has run, so this
 * part is sent again after the blocker has released those scripts.
 */
export function sendVendorUpdate(cfg, c, previous) {
  if (cfg.vendors.clarity && typeof window.clarity === 'function') {
    window.clarity('consentv2', { ad_Storage: G(c.marketing), analytics_Storage: G(c.analytics) });
    if (previous && previous.analytics && !c.analytics) window.clarity('consent', false);
  }
  if (cfg.vendors.meta && typeof window.fbq === 'function') window.fbq('consent', c.marketing ? 'grant' : 'revoke');
  if (cfg.vendors.tiktok && window.ttq) {
    if (c.marketing && typeof window.ttq.grantConsent === 'function') window.ttq.grantConsent();
    if (!c.marketing && typeof window.ttq.revokeConsent === 'function') window.ttq.revokeConsent();
  }
}
