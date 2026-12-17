=== Doruva Consent ===
Contributors: doruva
Tags: cookie consent, kvkk, gdpr, consent mode, cookie banner
Requires at least: 6.4
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.1.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Free KVKK and GDPR cookie consent with Google Consent Mode v2. Blocks analytics, ads and embeds until visitors allow them. Keeps consent records.

== Description ==

Doruva Consent shows a clear cookie banner and makes sure nothing that needs consent runs before the visitor allows it. It follows the Turkish Personal Data Protection Authority's cookie guide (KVKK, *Çerez Uygulamaları Hakkında Rehber*, July 2025 edition), the EDPB cookie banner report and Google's EU User Consent Policy. Every feature is free; there is no Pro version.

= Consent done right =

* **Accept all, Reject all and Cookie settings on the first layer**, with the same colour, size and font. No pre-ticked boxes, no "by using this site you accept".
* **Per-purpose choices:** Functional, Analytics and Marketing start switched off. Necessary cookies are shown as always on and never asked for.
* **Prior blocking:** known services are found in the page output and kept inert until their category is allowed. Google Analytics, Google Ads, Google Tag Manager, Meta Pixel, Microsoft Clarity, Microsoft Advertising (UET), Hotjar, TikTok Pixel, LinkedIn Insight, Yandex Metrica, YouTube, Vimeo and Google Maps are built in.
* **Click-to-load embeds:** a blocked video or map shows a placeholder. "Show this content" loads only that embed, without giving consent to the whole category.
* **Works with delay plugins:** scripts delayed by WP Rocket, LiteSpeed Cache or Flying Scripts and lazy-loaded iframes are blocked as well.
* **Withdraw any time:** a small cookie button and a `[doruva_cookie_settings]` link reopen the settings. Withdrawing deletes the category's cookies and reloads the page so already loaded tags stop.
* **Asks again** after the period you choose (365 days by default) or when you start a new policy revision.

= Google Consent Mode v2 =

* The default (all denied: `ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage`) is sent in `<head>` before any Google tag, and the visitor's choice is replayed on every page.
* **Basic mode** (default) keeps Google tags waiting until consent, so nothing reaches Google before consent. **Advanced mode** loads Google tags with the denied default for conversion modelling.
* `ads_data_redaction`, optional `url_passthrough`, a `doruva_consent_update` dataLayer event for Google Tag Manager, and a link to Google's "How Google uses data" page, which Google's consent policy audits look for.
* Works with **Google Site Kit** and the **WP Consent API**: choices are passed to every plugin that reads them.
* Also sends the consent signals of Microsoft UET, Microsoft Clarity (Consent API v2), Meta Pixel and TikTok Pixel.

= Proof and transparency =

* **Consent records:** a random consent ID, time, choices, policy revision, page and a shortened IP address (last block removed). Export as CSV; deleted automatically after the retention period (730 days by default).
* **Cookie policy page generator** with a live cookie table (name, provider, purpose, duration, first or third party, country) and the legal basis of each category.
* **Transfer abroad notice** (KVKK article 9) on both layers.

= For every site, not only WordPress =

The banner is the open-source Doruva Consent library. The same library works on any website (plain HTML, Next.js, Laravel, Shopify themes and more). See the GitHub repository for the integration guides.

= Important =

Doruva Consent helps you collect and prove consent; it is not legal advice. Complete the generated policy with your company details and have it reviewed. A cookie banner cannot make a continuous transfer of data abroad lawful on its own: under KVKK article 9 (as amended in 2024) you also need a transfer mechanism such as a standard contract with the provider.

Showing personalised AdSense, Ad Manager or AdMob ads to visitors in the EEA, UK or Switzerland requires a Google-certified IAB TCF consent tool; this plugin is not one. Without it those products show non-personalised or limited ads.

== Installation ==

1. Install and activate the plugin.
2. Go to **Settings > Cookie Consent** and click **Scan the site**. Detected services are selected for blocking.
3. Click **Create a cookie policy page**, complete the bracketed parts and publish it.
4. Check the categories, colours and texts, then save.

To block a script the scan does not know, change its tag to `<script type="text/plain" data-consent="analytics">` (or `functional`, `marketing`).

== Frequently Asked Questions ==

= Does it slow my site down? =

No. The banner is one small script and stylesheet loaded from your own site, with no external requests and no jQuery.

= Does it send any data to Doruva or anyone else? =

No. Consent records are stored in your own database. The plugin makes no external requests.

= Can visitors from outside Türkiye see it in English? =

Yes. The banner follows the site language and ships with Turkish and English texts. All texts can be changed under Settings > Cookie Consent > Texts.

= I use Google Tag Manager. What should I do? =

By default the whole container waits for analytics consent, so nothing reaches Google before a choice. If every tag in your container has consent settings, you can turn "Also block Google Tag Manager" off: Doruva Consent sends the consent default before GTM loads and pushes `doruva_consent_update` with the choices. Set "Require additional consent" on non-Google tags.

= My site is behind Cloudflare. Are the consent records correct? =

The records store the shortened address that reaches WordPress. Behind a proxy, return the visitor's address with the `doruva_consent_client_ip` filter, for example from the `CF-Connecting-IP` header when the request really comes from Cloudflare.

= Which mode should I choose for Google? =

Basic is the safe choice for KVKK: Google receives nothing before consent. Advanced improves Google Ads conversion modelling but sends cookieless requests to Google before consent.

== External services ==

This plugin does not connect to any external service. It only changes how the third-party services already on your site are loaded, so they run after the visitor's consent. The optional link "How Google uses this data" points to Google's page https://business.safety.google/privacy/ and is opened only when a visitor clicks it.

== Screenshots ==

1. The banner: Accept all, Reject all and Cookie settings with equal weight.
2. Settings dialog with per-purpose switches and the cookie list.
3. A blocked YouTube video with a click-to-load placeholder.
4. Settings screen with the site scan.
5. Consent records.

== Changelog ==

= 1.1.0 =
* Consent library 1.1.0 (adds the cssUrl option used by the Google Tag Manager template).

= 1.0.0 =
* First release.
