<p align="center"><img src="https://raw.githubusercontent.com/doruva/doruva-consent/main/docs/img/banner-tr-light.png" alt="Doruva Consent cookie banner" width="100%"></p>

<h1 align="center">Doruva Consent</h1>

<p align="center"><b>Free, dependency-free cookie consent for KVKK and GDPR, with Google Consent Mode v2.</b><br>
One small script for any website, plus a WordPress plugin. No external requests, no tracking, no Pro version.</p>

<p align="center"><a href="https://github.com/doruva/doruva-consent/releases/latest"><b>Download</b></a> · <a href="#quick-start">Quick start</a> · <a href="#integrations">Integrations</a> · <a href="#wordpress">WordPress</a> · <a href="https://github.com/doruva/doruva-consent/blob/main/docs/REQUIREMENTS.md">Requirements and sources</a> · Made by <a href="https://doruva.com">Doruva</a></p>

## Why

Most banners still load Google Analytics before anyone clicks, hide "Reject" behind a link, or need a paid plan for the basics. Doruva Consent implements the July 2025 edition of the Turkish Data Protection Authority's cookie guide (KVKK *Çerez Uygulamaları Hakkında Rehber*), the EDPB cookie banner report and Google's EU User Consent Policy, and it is free.

| | |
|---|---|
| **No consent, no load** | Scripts and embeds stay inert until their category is allowed. Google Consent Mode v2 starts with every signal denied. |
| **Fair first layer** | *Accept all*, *Reject all* and *Cookie settings* with the same colour, size and font. No pre-ticked boxes, no "by continuing you accept". |
| **Per purpose** | Functional, Analytics and Marketing start off; Necessary is informational. |
| **Google Consent Mode v2** | `ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage` default denied before any tag, updated on choice and replayed on every page. Basic and Advanced mode. |
| **Other vendors** | Microsoft UET and Clarity (Consent API v2), Meta Pixel, TikTok Pixel, WordPress WP Consent API, GTM dataLayer event. |
| **Withdraw any time** | Floating button or any `#cookie-settings` link; withdrawal deletes the category's cookies and reloads. |
| **Proof** | Consent ID, time, choices, policy revision; optional log endpoint (built into the WordPress plugin). |
| **Accessible** | Dialog roles, focus management and trap, keyboard, 44px targets, reduced motion, light and dark. |
| **Small** | About 25 KB of JavaScript (9 KB gzipped) and 7 KB of CSS (2 KB gzipped), no dependencies. |

<p align="center"><img src="https://raw.githubusercontent.com/doruva/doruva-consent/main/docs/img/modal-tr-light.png" alt="Settings dialog" width="49%"> <img src="https://raw.githubusercontent.com/doruva/doruva-consent/main/docs/img/placeholder-tr.png" alt="Blocked YouTube video with a click-to-load placeholder" width="49%"></p>

## Quick start

1. Download `doruva-consent.min.js` and `doruva-consent.min.css` from the [latest release](https://github.com/doruva/doruva-consent/releases/latest) and put them on **your own server**. (A CDN works too, for example `https://cdn.jsdelivr.net/npm/doruva-consent@1/dist/doruva-consent.min.js`, but it sends every visitor's IP address to a third party before consent.)
2. Add this as the **first thing in `<head>`**, before any analytics or ad tag:

```html
<script>
  window.doruvaConsentConfig = {
    cookiePolicyUrl: '/cerez-politikasi',
    privacyUrl: '/kvkk-aydinlatma-metni',
    transferNotice: true
  };
</script>
<script src="/assets/doruva-consent.min.js"></script>
<link rel="stylesheet" href="/assets/doruva-consent.min.css">
```

3. Mark everything that needs consent:

```html
<!-- Google Analytics 4: waits for "analytics" -->
<script type="text/plain" data-consent="analytics" async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"></script>
<script type="text/plain" data-consent="analytics">
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXX');
</script>

<!-- Meta Pixel: waits for "marketing" -->
<script type="text/plain" data-consent="marketing">/* Meta Pixel base code */</script>

<!-- YouTube: placeholder until "marketing" is allowed; "Show this content" loads just this video -->
<iframe data-consent="marketing" data-src="https://www.youtube-nocookie.com/embed/VIDEO_ID" width="560" height="315" title="Video"></iframe>

<!-- Footer link that reopens the settings -->
<a href="#cookie-settings">Çerez ayarları</a>
```

That is all. The banner appears in Turkish or English depending on `<html lang>`.

## How blocking works

- `type="text/plain"` keeps the browser from running a script. When its category is granted the script is recreated as a real `<script>` with all attributes, in document order. Use `data-type="module"` for ES modules.
- `data-consent="analytics marketing"` needs both categories.
- Any element with `data-src`, `data-srcset`, `data-href` or `data-poster` (iframe, img, video, link) gets the real attribute after consent. Iframes show a placeholder with **Show this content** (loads only that embed for this page view, no consent is stored) and **Cookie settings**. Add `data-consent-placeholder-show` to show one for other elements, and `data-consent-service="Vimeo"` to name the service.
- Elements added later (page builders, single-page apps) are handled automatically.

## Google Consent Mode v2

The library sends, before any Google tag:

```js
gtag('consent', 'default', {
  ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  analytics_storage: 'denied', functionality_storage: 'denied', personalization_storage: 'denied',
  security_storage: 'granted', wait_for_update: 500
});
gtag('set', 'ads_data_redaction', true);
```

and `gtag('consent', 'update', …)` after every choice and on every later page. Mapping: **analytics** → `analytics_storage`; **marketing** → `ad_storage`, `ad_user_data`, `ad_personalization`; **functional** → `functionality_storage`, `personalization_storage`.

- **Basic mode (recommended for KVKK):** keep Google tags behind `data-consent` as above. Google receives nothing before consent.
- **Google Tag Manager** is blocked until analytics consent by default in the WordPress plugin. Turn that off only if every tag in the container has consent settings.
- **Advanced mode:** load Google tags normally (without `data-consent`). They start denied and send cookieless pings that Google uses for conversion modelling. These requests reach Google's servers abroad before consent; choose this only if your legal assessment allows it.

Check it with [Tag Assistant](https://tagassistant.google.com): the first *Consent* event must show all four v2 signals as *denied* in the "On-page Default" column.

## Integrations

### Google Tag Manager

Prefer a template? Import [doruva-consent-gtm](https://github.com/doruva/doruva-consent-gtm) (`template.tpl`) under *Templates → Tag Templates → New → Import*, fire it on **Consent Initialization – All Pages**, and skip the snippet below.

Otherwise put the Doruva Consent snippet **above** the GTM snippet. The default reaches the dataLayer first, and each choice pushes:

```js
{ event: 'doruva_consent_update', doruva_consent: { necessary: true, functional: false, analytics: true, marketing: false } }
```

- Google tags (GA4, Google Ads, Floodlight) follow the consent state on their own.
- For other tags (Meta, TikTok, LinkedIn, Hotjar) set **Consent Settings → Require additional consent** (for example `ad_storage`), or trigger them on the `doruva_consent_update` event with a condition on `doruva_consent.marketing`.
- Enable *Admin → Container Settings → Consent Overview* to see which tags are covered.

### Next.js (App Router)

Copy the two files to `public/`, then in `app/layout.tsx`:

```tsx
import Script from 'next/script';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <head>
        <Script id="doruva-consent-config" strategy="beforeInteractive">
          {`window.doruvaConsentConfig = { cookiePolicyUrl: '/cerez-politikasi' };`}
        </Script>
        <Script src="/doruva-consent.min.js" strategy="beforeInteractive" />
        <link rel="stylesheet" href="/doruva-consent.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

Load analytics only after consent:

```tsx
'use client';
import { useEffect, useState } from 'react';
import Script from 'next/script';

export function Analytics() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const dc = (window as any).DoruvaConsent;
    setOk(!!dc?.has?.('analytics'));
    const on = (e: any) => setOk(!!e.detail.choices.analytics);
    document.addEventListener('doruva:consent', on);
    return () => document.removeEventListener('doruva:consent', on);
  }, []);
  return ok ? <Script src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX" strategy="afterInteractive" /> : null;
}
```

### React, Vue, Svelte (as a module)

```bash
npm install doruva-consent
```

```js
import { createConsent } from 'doruva-consent';
import 'doruva-consent/css';

export const consent = createConsent({ cookiePolicyUrl: '/cookies', lang: 'en' });
consent.on('consent', ({ choices }) => { /* load or unload features */ });
```

Create it once, as early as possible (before analytics code runs).

### Shopify

Upload the two files under *Online Store → Themes → Edit code → Assets*, then add at the top of `<head>` in `layout/theme.liquid`:

```liquid
<script>window.doruvaConsentConfig = { cookiePolicyUrl: '/policies/privacy-policy' };</script>
<script src="{{ 'doruva-consent.min.js' | asset_url }}"></script>
{{ 'doruva-consent.min.css' | asset_url | stylesheet_tag }}
```

Shopify's own Customer Privacy API controls the apps Shopify loads; use Doruva Consent for the scripts you add to the theme.

### Webflow, Wix Studio, Squarespace, Framer

Host the files (or paste their content) in *Project settings → Custom code → Head code*, at the very top, and add `type="text/plain" data-consent="…"` to the tracking code you paste in the same place.

### Laravel, Django, Rails, plain PHP

Add the snippet to the top of the `<head>` of your base layout (`resources/views/layouts/app.blade.php`, `base.html`, `application.html.erb`). Point `logEndpoint` at a route that stores the JSON body if you want server-side proof of consent (see [Consent records](#consent-records)).

## Configuration

| Option | Default | |
|---|---|---|
| `lang` | `<html lang>` | `tr` and `en` are built in; any other language through `texts`. |
| `cookiePolicyUrl`, `privacyUrl` | `null` | Links on both layers. |
| `categories` | `['necessary','functional','analytics','marketing']` | Use only what the site needs. Objects add details: `{ id: 'marketing', cookies: [{ name: '_fbp', provider: 'Meta', purpose: 'Ad measurement', duration: '3 months', party: 'third', country: 'USA' }] }` |
| `layout` / `position` | `box` / `left` | `box`, `bar`, `center`; `left`, `right`, `top`. |
| `theme` | `auto` | `auto`, `light`, `dark`. |
| `revision` | `1` | Increase to ask everyone again (new purposes or providers). |
| `expiresDays` | `365` | Ask again after this period (max 395). |
| `transferNotice` | `false` | Adds the transfer-abroad sentence (KVKK article 9). |
| `googleNotice` | `true` | Link to Google's "How Google uses data" page when Google is used. |
| `google` | `{ enabled: true, waitForUpdate: 500, regions: null, adsDataRedaction: true, urlPassthrough: false }` | Consent Mode options; `regions` limits the default to ISO 3166-2 codes. |
| `vendors` | all `true` | `microsoft`, `clarity`, `meta`, `tiktok`. |
| `reopenButton` | `true` | Floating cookie button after a choice. |
| `reloadOnWithdraw` | `true` | Reload after a category is withdrawn so loaded tags stop. |
| `logEndpoint` | `null` | URL that receives each decision as JSON. |
| `texts` | `null` | Override any text: `{ tr: { acceptAll: 'Kabul ediyorum' } }`. |
| `cookieName`, `cookieDomain` | `doruva_consent` | Share consent across subdomains with `cookieDomain: '.example.com'`. |
| `cssUrl` | `null` | Load the stylesheet from this URL (for setups that can add only one script, such as the GTM template). |
| `manual` | `false` | Do not start automatically; call `DoruvaConsent.init(config)`. |

Theme with CSS variables:

```css
:root { --dc-accent: #0e7a57; --dc-radius: 12px; --dc-font: 'Inter', sans-serif; }
```

## API

```js
DoruvaConsent.get();            // { necessary: true, functional: false, analytics: true, marketing: false }
DoruvaConsent.has('analytics'); // true / false
DoruvaConsent.decided();        // has the visitor chosen?
DoruvaConsent.show();           // open the settings dialog
DoruvaConsent.acceptAll(); DoruvaConsent.rejectAll(); DoruvaConsent.set({ marketing: true });
DoruvaConsent.reset();          // forget the choice and show the banner
DoruvaConsent.on('consent', ({ choices, method, id, withdrawn }) => {});
document.addEventListener('doruva:consent', (e) => e.detail);
```

## Consent records

With `logEndpoint` set, each decision is posted (with `navigator.sendBeacon`) as:

```json
{ "id": "6fa3df0d6785a25f2db766f0", "revision": 2, "time": 1797531461, "choices": { "functional": true, "analytics": true, "marketing": false }, "method": "custom_modal", "url": "https://example.com/page", "lang": "tr" }
```

Store it with the time and a shortened IP address, keep it for a fixed period and delete it afterwards. The WordPress plugin does this for you.

## WordPress

The [WordPress plugin](https://github.com/doruva/doruva-consent/releases/latest) (`doruva-consent-wordpress-*.zip`) wraps the library and adds:

- **Automatic blocking** of Google Analytics, Google Ads, Google Tag Manager, Meta Pixel, Microsoft Clarity and UET, Hotjar, TikTok, LinkedIn, Yandex Metrica, YouTube, Vimeo and Google Maps found in the page output, with a **site scan** that selects them.
- **Consent records** with a shortened IP, CSV export and automatic deletion. Behind Cloudflare or another proxy, return the visitor address with the `doruva_consent_client_ip` filter.
- **Delay and lazy-load plugins** (WP Rocket, LiteSpeed Cache, Flying Scripts, lazy iframes) are recognised, so delayed tags stay blocked too.
- A **cookie policy page generator** with a live cookie table and legal bases.
- **WP Consent API** and **Google Site Kit** support, Turkish translation, Plugin Check clean.

## What this tool cannot do for you

- **Legal advice.** The texts follow the KVKK guide, but you are the data controller: complete the policy and have it reviewed.
- **Transfers abroad.** Under KVKK article 9 (as amended in 2024), continuous transfers to providers such as Google or Meta need a transfer mechanism, for example a standard contract notified to the Authority. A banner discloses the transfer; it cannot make it lawful on its own.
- **AdSense, Ad Manager, AdMob in the EEA, UK and Switzerland.** Personalised ads there require a Google-certified IAB TCF consent tool. Without one these products show non-personalised or limited ads. Google's free *Privacy & messaging* tool is an option for that case.

## Development

```bash
npm install
npm run build      # dist/ and the WordPress plugin assets
npm test           # build + 60 end-to-end checks in headless Chrome (Python 3 and Chrome required)
python tools/shots.py
```

## License

GPL-2.0-or-later. Made by [Doruva](https://doruva.com).
