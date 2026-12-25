# Changelog

## [1.1.1] - 2026-12-26

- WordPress plugin: consent records were not saved on MySQL and MariaDB in 1.0.0 and 1.1.0, and the error was not reported. Records are now saved and a failed save returns an error.
- WordPress plugin: script printed through the WordPress script API, formula-safe CSV export, complete clean-up on uninstall.
- The button in embed placeholders has the same rounded corners as the banner buttons.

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
