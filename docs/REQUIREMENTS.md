# Doruva Consent: requirements and how each is met

Sources (read December 2026):
- KVKK, *Çerez Uygulamaları Hakkında Rehber*, July 2025 edition (KVKK Yayınları No. 69): https://www.kvkk.gov.tr/Icerik/7353/Cerez-Uygulamalari-Hakkinda-Rehber
- KVKK Board decisions 2020/173 and 2022/229.
- KVKK, *Yurt Dışına Aktarım* (Law 6698 art. 9 as amended by Law 7499, in force 1 June 2024): https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim
- EDPB Cookie Banner Taskforce report (17 Jan 2023) and Guidelines 05/2020 on consent.
- Google: Consent Mode setup and concepts, EU User Consent Policy, EU User Consent Policy audits (support.google.com/google-ads/answer/16724512).
- Microsoft Clarity Consent API v2, Microsoft UET consent mode, Meta Pixel GDPR guide, TikTok Pixel consent mode.
- WordPress WP Consent API, Google Site Kit consent mode.

## Consent collection

| # | Requirement | Source | Implementation |
|---|---|---|---|
| 1 | Nothing that needs consent runs or is stored before consent | KVKK guide §7, 2022/229, ePrivacy 5(3) | Scripts and embeds are inert (`type="text/plain"`, `data-src`) until their category is granted. Google Consent Mode default is `denied` for every non-essential type. |
| 2 | Active, affirmative consent; visiting or scrolling is not consent | 2020/173, guide bad example 4, EDPB 05/2020 | Only a click on Accept / Save counts. Escape and closing the dialog never grant anything. |
| 3 | Accept, Reject and Settings on the first layer with equal colour, size and font | guide §7 and Annex 2, EDPB taskforce | The three first-layer buttons share one style (`dc-btn--equal`). |
| 4 | Granular per purpose, all optional categories off by default | 2020/173, guide bad example 3 | Functional, Analytics, Marketing switches start off. |
| 5 | Necessary cookies are informational, not a consent toggle | guide bad example 1 | Shown as "Always on". |
| 6 | First layer states purposes and first/third parties, links to the notice | guide bad example 4, Annex 2 | Default banner text names purposes and parties; `{policy}` link. |
| 7 | Notice separate from consent | Aydınlatma Tebliği 5(1)(f), 2020/173 | Banner links to the policy; consent is never "I have read the notice". The WordPress plugin generates a separate cookie policy page. |
| 8 | Per-cookie information: name, provider, purpose, duration, first/third party, country | guide §9, Annex 4 | Cookie table per category in the settings dialog and in the generated policy. |
| 9 | Withdrawal at any time, as easy as giving consent | guide §6, EDPB, Google policy | Floating settings button and `DoruvaConsent.show()`; withdrawal deletes the category's known cookies and reloads so loaded tags stop. |
| 10 | No consent fatigue; re-ask periodically and when purposes change | guide §6 | Choice kept for 365 days (configurable); a new `revision` asks again. |
| 11 | Keep proof of consent | guide Annex 1, GDPR 7(1), Google policy | Each decision has a random id, time, revision, choices and method. Optional log endpoint; the WordPress plugin stores it with a truncated IP and exports CSV. |
| 12 | Cross-border transfer disclosure | Law 6698 art. 9 (2024), guide §8 | Optional transfer notice on both layers; providers list country per cookie. The documentation states plainly that a banner cannot make a continuous transfer lawful: the site owner needs a KVKK standard contract with the provider (notified within 5 business days). |
| 13 | Google: ads personalisation mentioned on the first layer; link to Google's Business Data Responsibility page | Google EU User Consent Policy audits | Marketing purpose names ads based on interests; `googleNotice` adds "How Google uses data" (business.safety.google/privacy). |
| 14 | Accessibility | WCAG 2.2 | Dialog roles, labelled controls, focus moved into and trapped in the dialog, visible focus, 44px targets, reduced motion. |
| 15 | No cookie wall | guide §7.3.1, EDPB | The banner never blocks the page except the optional centred layout, which still offers Reject. |
| 16 | Global Privacy Control | GPC spec | Shown as a note; marketing stays off (it already starts off). |

## Vendor signals

| Vendor | On default | On choice |
|---|---|---|
| Google (gtag / GTM) | `gtag('consent','default',{ad_storage, ad_user_data, ad_personalization, analytics_storage, functionality_storage, personalization_storage: 'denied', security_storage: 'granted', wait_for_update: 500})`, `ads_data_redaction: true` | `gtag('consent','update',…)` mapped from categories, plus a `doruva_consent_update` dataLayer event |
| Category mapping | analytics → analytics_storage; marketing → ad_storage, ad_user_data, ad_personalization; functional → functionality_storage, personalization_storage | same as Google Site Kit |
| Microsoft UET | `uetq.push('consent','default',{ad_storage:'denied'})` | `update` with marketing |
| Microsoft Clarity | none (Clarity waits for a signal in EEA) | `clarity('consentv2',{ad_Storage, analytics_Storage})`; on withdrawal `clarity('consent', false)` |
| Meta Pixel | `fbq('consent','revoke')` if the pixel is already on the page | `grant` / `revoke` with marketing |
| TikTok Pixel | `ttq.holdConsent()` if present | `grantConsent` / `revokeConsent` |
| WP Consent API | `wp_consent_type = 'optin'` | `wp_set_consent()` for functional, preferences, statistics, statistics-anonymous, marketing |

Google mode: **basic** (default) keeps Google tags blocked until consent, so no request reaches Google before consent, which is the safest reading of KVKK for transfers abroad. **advanced** loads Google tags with the denied default so Google can model conversions from cookieless pings; site owners choose it knowingly.

## Out of scope (documented)

- IAB TCF and Google CMP certification: required only for AdSense / Ad Manager / AdMob personalised ads in the EEA, UK and Switzerland. Without it those products serve non-personalised or limited ads; Google's own free Privacy & messaging tool can be used for that case.
- Legal advice: texts are templates; the site owner remains the data controller.
