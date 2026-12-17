# Changelog

## [1.1.0] - 2026-12-18

- New `cssUrl` option loads the stylesheet, for setups that can add only one script.
- Google Tag Manager template: [doruva/doruva-consent-gtm](https://github.com/doruva/doruva-consent-gtm).
- Published on npm: `npm install doruva-consent`.

## [1.0.0] - 2026-12-17

First release.

- Cookie banner and settings dialog with Accept all, Reject all and Cookie settings of equal weight, per-purpose switches that start off, cookie tables with provider, country and party.
- Prior blocking of scripts (`type="text/plain" data-consent`) and embeds (`data-src`) with click-to-load placeholders, including content added later.
- Google Consent Mode v2 default and update, `ads_data_redaction`, optional `url_passthrough` and regions, GTM dataLayer event.
- Microsoft UET and Clarity (Consent API v2), Meta Pixel, TikTok Pixel and WordPress WP Consent API signals.
- Withdrawal deletes the category's known cookies and reloads; re-consent after the expiry period or a new revision.
- Consent ID, optional log endpoint, Global Privacy Control note, Turkish and English texts, light and dark themes, accessible dialogs.
- WordPress plugin: automatic blocking of 13 known services with a site scan, consent records with CSV export and retention, cookie policy page generator, WP Consent API and Site Kit support, Turkish translation.
