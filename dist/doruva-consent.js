/*! Doruva Consent 1.1.0 | GPL-2.0-or-later | https://github.com/doruva/doruva-consent */
(() => {
  // src/storage.js
  var KEY = "doruva_consent";
  function readCookie(name) {
    const parts = document.cookie ? document.cookie.split("; ") : [];
    for (const part of parts) {
      const i = part.indexOf("=");
      if (part.slice(0, i) === name) {
        try {
          return decodeURIComponent(part.slice(i + 1));
        } catch (e) {
          return null;
        }
      }
    }
    return null;
  }
  function writeCookie(name, value, days, domain) {
    const expires = new Date(Date.now() + days * 864e5).toUTCString();
    let s = name + "=" + encodeURIComponent(value) + "; expires=" + expires + "; path=/; SameSite=Lax";
    if (location.protocol === "https:") s += "; Secure";
    if (domain) s += "; domain=" + domain;
    document.cookie = s;
  }
  function deleteCookie(name, domain) {
    const host = location.hostname;
    const domains = [void 0, domain];
    const bits = host.split(".");
    for (let i = 0; i <= bits.length - 2; i++) {
      const d = bits.slice(i).join(".");
      domains.push(d, "." + d);
    }
    for (const d of domains) {
      document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (d ? "; domain=" + d : "");
    }
  }
  function load(cookieName, revision) {
    const name = cookieName || KEY;
    let raw = readCookie(name);
    if (!raw) {
      try {
        raw = window.localStorage.getItem(name);
      } catch (e) {
        raw = null;
      }
    }
    if (!raw) return null;
    try {
      const rec = JSON.parse(raw);
      if (!rec || typeof rec !== "object" || !rec.c || typeof rec.c !== "object") return null;
      if (revision != null && rec.v !== revision) return null;
      return rec;
    } catch (e) {
      return null;
    }
  }
  function save(record, cookieName, days, domain) {
    const name = cookieName || KEY;
    const raw = JSON.stringify(record);
    writeCookie(name, raw, days, domain);
    try {
      window.localStorage.setItem(name, raw);
    } catch (e) {
    }
  }
  function clear(cookieName, domain) {
    const name = cookieName || KEY;
    deleteCookie(name, domain);
    try {
      window.localStorage.removeItem(name);
    } catch (e) {
    }
  }
  function newId() {
    const a = new Uint8Array(12);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  // src/i18n.js
  var TEXTS = {
    tr: {
      bannerTitle: "\xC7erez tercihleriniz",
      bannerText: "Sitemizin \xE7al\u0131\u015Fmas\u0131 i\xE7in zorunlu \xE7erezleri kullan\u0131r\u0131z. Onay vermeniz h\xE2linde ayr\u0131ca tercihlerinizi hat\u0131rlamak (i\u015Flevsel), ziyaretleri \xF6l\xE7mek (analiz) ve ilgi alan\u0131n\u0131za g\xF6re reklam g\xF6stermek (pazarlama) amac\u0131yla birinci ve \xFC\xE7\xFCnc\xFC taraf \xE7erezler kullan\u0131r\u0131z. Onay\u0131n\u0131z\u0131 istedi\u011Finiz an \u201C\xC7erez tercihleri\u201D simgesinden geri alabilirsiniz. Ayr\u0131nt\u0131lar: {policy}.",
      transferNote: "Analiz ve reklam hizmeti sa\u011Flay\u0131c\u0131lar\u0131m\u0131z\u0131n baz\u0131lar\u0131n\u0131n sunucular\u0131 yurt d\u0131\u015F\u0131ndad\u0131r; bu kategorilere izin verirseniz ilgili veriler bu sa\u011Flay\u0131c\u0131lara yurt d\u0131\u015F\u0131nda aktar\u0131l\u0131r. Ayr\u0131nt\u0131lar \xE7erez politikas\u0131ndad\u0131r.",
      acceptAll: "T\xFCm\xFCn\xFC kabul et",
      rejectAll: "T\xFCm\xFCn\xFC reddet",
      customize: "\xC7erez ayarlar\u0131",
      save: "Se\xE7imlerimi kaydet",
      close: "Kapat",
      modalTitle: "\xC7erez tercihleri",
      modalText: "Hangi \xE7erez kategorilerine izin verdi\u011Finizi se\xE7in. Zorunlu \xE7erezler sitenin \xE7al\u0131\u015Fmas\u0131 i\xE7in gereklidir ve kapat\u0131lamaz. Di\u011Fer kategoriler siz a\xE7mad\u0131k\xE7a kapal\u0131 kal\u0131r.",
      alwaysOn: "Her zaman a\xE7\u0131k",
      on: "A\xE7\u0131k",
      off: "Kapal\u0131",
      policy: "\xC7erez Politikas\u0131",
      privacy: "Ayd\u0131nlatma Metni",
      reopen: "\xC7erez tercihleri",
      googleNotice: "Google bu verileri nas\u0131l kullan\u0131r?",
      cookieTable: "Kullan\u0131lan \xE7erezler",
      cookieName: "\xC7erez",
      cookieProvider: "Sa\u011Flay\u0131c\u0131",
      cookiePurpose: "Ama\xE7",
      cookieDuration: "S\xFCre",
      cookieParty: "Taraf",
      partyFirst: "Birinci taraf",
      partyThird: "\xDC\xE7\xFCnc\xFC taraf",
      placeholderTitle: "{service} i\xE7eri\u011Fi",
      placeholderText: "Bu i\xE7erik {service} taraf\u0131ndan sunulur; y\xFCklendi\u011Finde {service} \xE7erez yerle\u015Ftirebilir ve verileriniz bu sa\u011Flay\u0131c\u0131ya aktar\u0131l\u0131r ({category}).",
      placeholderButton: "Bu i\xE7eri\u011Fi g\xF6ster",
      placeholderSettings: "\xC7erez ayarlar\u0131",
      gpcNote: "Taray\u0131c\u0131n\u0131z Global Privacy Control (GPC) sinyali g\xF6nderiyor. Pazarlama \xE7erezleri siz a\xE7mad\u0131k\xE7a kapal\u0131 kal\u0131r.",
      cat_necessary: "Zorunlu",
      cat_necessary_desc: "Sitenin g\xFCvenli ve do\u011Fru \xE7al\u0131\u015Fmas\u0131 i\xE7in gereklidir: oturum, g\xFCvenlik, y\xFCk dengeleme ve \xE7erez tercihinizin kendisi.",
      cat_functional: "\u0130\u015Flevsel",
      cat_functional_desc: "Dil, b\xF6lge ve benzeri tercihlerinizi hat\u0131rlar; canl\u0131 destek ve g\xF6m\xFCl\xFC harita gibi ek \xF6zellikleri etkinle\u015Ftirir.",
      cat_analytics: "Analiz",
      cat_analytics_desc: "Sitenin nas\u0131l kullan\u0131ld\u0131\u011F\u0131n\u0131 anonim veya takma adl\u0131 istatistiklerle \xF6l\xE7memizi sa\u011Flar (\xF6r. Google Analytics).",
      cat_marketing: "Pazarlama",
      cat_marketing_desc: "Reklamlar\u0131n \xF6l\xE7\xFClmesi ve size ilgi alan\u0131n\u0131za g\xF6re reklam g\xF6sterilmesi i\xE7in kullan\u0131l\u0131r (\xF6r. Google Ads, Meta)."
    },
    en: {
      bannerTitle: "Your cookie choices",
      bannerText: "We use the cookies this site needs to work. If you agree, we also use first- and third-party cookies to remember your preferences (functional), measure visits (analytics) and show ads based on your interests (marketing). You can withdraw your consent at any time with the \u201CCookie settings\u201D icon. Details: {policy}.",
      transferNote: "Some analytics and advertising services run on servers outside your country; if you accept these categories, your personal data may be transferred abroad to them.",
      acceptAll: "Accept all",
      rejectAll: "Reject all",
      customize: "Cookie settings",
      save: "Save my choices",
      close: "Close",
      modalTitle: "Cookie preferences",
      modalText: "Choose which cookie categories you allow. Necessary cookies keep the site working and cannot be switched off. Other categories stay off unless you switch them on.",
      alwaysOn: "Always on",
      on: "On",
      off: "Off",
      policy: "Cookie Policy",
      privacy: "Privacy Notice",
      reopen: "Cookie settings",
      googleNotice: "How Google uses this data",
      cookieTable: "Cookies used",
      cookieName: "Cookie",
      cookieProvider: "Provider",
      cookiePurpose: "Purpose",
      cookieDuration: "Duration",
      cookieParty: "Party",
      partyFirst: "First party",
      partyThird: "Third party",
      placeholderTitle: "{service} content",
      placeholderText: "This content is provided by {service}. Loading it lets {service} set cookies and receive your data ({category}).",
      placeholderButton: "Show this content",
      placeholderSettings: "Cookie settings",
      gpcNote: "Your browser sends a Global Privacy Control (GPC) signal. Marketing cookies stay off unless you switch them on.",
      cat_necessary: "Necessary",
      cat_necessary_desc: "Required for the site to work securely: session, security, load balancing and your cookie choice itself.",
      cat_functional: "Functional",
      cat_functional_desc: "Remembers preferences such as language and region, and enables extras like live chat and embedded maps.",
      cat_analytics: "Analytics",
      cat_analytics_desc: "Lets us measure how the site is used with anonymous or pseudonymous statistics (e.g. Google Analytics).",
      cat_marketing: "Marketing",
      cat_marketing_desc: "Used to measure ads and to show ads based on your interests (e.g. Google Ads, Meta)."
    }
  };
  function pickLang(requested) {
    const lang = (requested || document.documentElement.lang || navigator.language || "en").toLowerCase().slice(0, 2);
    return lang;
  }
  function translator(lang, overrides) {
    const base = TEXTS[lang] || TEXTS.en;
    const custom = overrides && (overrides[lang] || overrides["*"]) || {};
    return (key) => custom[key] != null ? custom[key] : base[key] != null ? base[key] : TEXTS.en[key] || key;
  }

  // src/blocker.js
  var SELECTOR = "[data-consent]";
  var DONE = "data-consent-done";
  var QUEUED = "data-consent-queued";
  function needs(el2) {
    return (el2.getAttribute("data-consent") || "").split(/[\s,]+/).filter(Boolean);
  }
  function allowed(el2, granted) {
    const list = needs(el2);
    return list.length > 0 && list.every((c) => granted[c]);
  }
  function activateScript(old) {
    return new Promise((resolve) => {
      if (!old.isConnected || old.hasAttribute(DONE)) {
        resolve();
        return;
      }
      const s = document.createElement("script");
      for (const a of Array.from(old.attributes)) {
        if (a.name === "type" || a.name === "data-consent" || a.name === "data-type" || a.name === QUEUED || a.name === "nonce") continue;
        s.setAttribute(a.name, a.value);
      }
      if (old.nonce) s.nonce = old.nonce;
      const type = old.getAttribute("data-type");
      if (type) s.type = type;
      const external = !!old.getAttribute("src");
      if (external) {
        if (!old.hasAttribute("async")) s.async = false;
        s.onload = s.onerror = () => resolve();
      } else {
        s.text = old.text;
      }
      old.setAttribute(DONE, "1");
      old.parentNode.replaceChild(s, old);
      if (!external) resolve();
    });
  }
  function hide(el2) {
    el2.hidden = true;
    el2.style.setProperty("display", "none", "important");
  }
  function activateElement(el2) {
    for (const attr of ["src", "srcset", "href", "poster"]) {
      const v = el2.getAttribute("data-" + attr);
      if (v != null) {
        el2.setAttribute(attr, v);
        el2.removeAttribute("data-" + attr);
      }
    }
    el2.setAttribute(DONE, "1");
    const ph = el2.previousElementSibling;
    if (ph && ph.hasAttribute("data-consent-placeholder")) ph.remove();
    el2.hidden = false;
    el2.style.removeProperty("display");
  }
  function serviceName(el2) {
    const named = el2.getAttribute("data-consent-service");
    if (named) return named;
    const src = el2.getAttribute("data-src") || "";
    if (/youtube(-nocookie)?\.com|youtu\.be/.test(src)) return "YouTube";
    if (/vimeo\.com/.test(src)) return "Vimeo";
    if (/google\.[a-z.]+\/maps|maps\.google/.test(src)) return "Google Maps";
    if (/spotify\.com/.test(src)) return "Spotify";
    if (/instagram\.com/.test(src)) return "Instagram";
    if (/twitter\.com|x\.com/.test(src)) return "X";
    if (/facebook\.com/.test(src)) return "Facebook";
    try {
      return new URL(src, location.href).hostname.replace(/^www\./, "");
    } catch (e) {
      return "";
    }
  }
  function placeholder(el2, t, openSettings, categoryLabel) {
    if (el2.previousElementSibling && el2.previousElementSibling.hasAttribute("data-consent-placeholder")) {
      hide(el2);
      return;
    }
    const service = serviceName(el2);
    const box = document.createElement("div");
    box.className = "dc-placeholder";
    box.setAttribute("data-consent-placeholder", "");
    const w = el2.getAttribute("width");
    const h = el2.getAttribute("height");
    if (w && /^\d+$/.test(w)) box.style.maxWidth = w + "px";
    if (w && h && /^\d+$/.test(w) && /^\d+$/.test(h)) box.style.aspectRatio = w + " / " + h;
    const lang = document.documentElement.lang || void 0;
    const cats = needs(el2).map((c) => {
      const l = categoryLabel(c);
      try {
        return l.toLocaleLowerCase(lang);
      } catch (e) {
        return l.toLowerCase();
      }
    }).join(", ");
    const title = document.createElement("p");
    title.className = "dc-placeholder__title";
    title.textContent = t("placeholderTitle").split("{service}").join(service);
    const text = document.createElement("p");
    text.className = "dc-placeholder__text";
    text.textContent = t("placeholderText").split("{service}").join(service).split("{category}").join(cats);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dc-btn dc-btn--primary";
    btn.setAttribute("data-dc-action", "load-once");
    btn.textContent = t("placeholderButton");
    btn.addEventListener("click", () => activateElement(el2));
    const more = document.createElement("button");
    more.type = "button";
    more.className = "dc-placeholder__link";
    more.setAttribute("data-dc-action", "placeholder-settings");
    more.textContent = t("placeholderSettings");
    more.addEventListener("click", () => openSettings());
    box.append(title, text, btn, more);
    el2.parentNode.insertBefore(box, el2);
    hide(el2);
  }
  function createBlocker(getGranted, t, openSettings, categoryLabel) {
    let chain = Promise.resolve();
    function scan(root) {
      const granted = getGranted();
      const base = root && root.querySelectorAll ? root : document;
      const nodes = Array.from(base.querySelectorAll(SELECTOR + ":not([" + DONE + "]):not([" + QUEUED + "])"));
      if (base !== document && base.matches && base.matches(SELECTOR + ":not([" + DONE + "]):not([" + QUEUED + "])")) nodes.unshift(base);
      for (const el2 of nodes) {
        if (el2.tagName === "SCRIPT") {
          if (allowed(el2, granted)) {
            el2.setAttribute(QUEUED, "1");
            chain = chain.then(() => activateScript(el2)).catch(() => {
            });
          }
        } else if (allowed(el2, granted)) {
          activateElement(el2);
        } else if (el2.tagName === "IFRAME" || el2.hasAttribute("data-consent-placeholder-show")) {
          placeholder(el2, t, openSettings, categoryLabel);
        }
      }
      return chain;
    }
    let observer = null;
    function watch() {
      if (observer || !window.MutationObserver) return;
      observer = new MutationObserver((records) => {
        const roots = /* @__PURE__ */ new Set();
        for (const r of records) {
          for (const n of Array.from(r.addedNodes)) {
            if (n.nodeType !== 1 || n.hasAttribute("data-consent-placeholder")) continue;
            if (n.matches && n.matches(SELECTOR) || n.querySelector && n.querySelector(SELECTOR)) roots.add(n);
          }
        }
        roots.forEach((n) => {
          if (n.isConnected) scan(n);
        });
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
    }
    return { scan, watch };
  }

  // src/ui.js
  function el(tag, attrs, ...children) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) if (c != null) n.append(c);
    return n;
  }
  function safeHref(url) {
    try {
      const u = new URL(url, location.href);
      return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
    } catch (e) {
      return null;
    }
  }
  function richText(text, links) {
    const out = [];
    const re = /\{(policy|privacy)\}/g;
    let last = 0;
    let m;
    while (m = re.exec(text)) {
      out.push(text.slice(last, m.index));
      const link = links[m[1]];
      out.push(link && link.href ? el("a", { href: link.href, text: link.label }) : link ? link.label : "");
      last = m.index + m[0].length;
    }
    out.push(text.slice(last));
    return out;
  }
  var GOOGLE_PRIVACY = "https://business.safety.google/privacy/";
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
  function createUI(cfg, t, actions) {
    const root = el("div", { class: "dc-root", "data-theme": cfg.theme || "auto", lang: cfg.lang });
    let banner = null;
    let modal = null;
    let overlay = null;
    let reopen = null;
    let lastFocus = null;
    const policyHref = safeHref(cfg.cookiePolicyUrl || cfg.policyUrl || "");
    const googleOn = cfg.googleNotice && cfg.google && cfg.google.enabled !== false && cfg.categories.some((c) => c.id === "marketing" || c.id === "analytics");
    const privacyHref = safeHref(cfg.privacyUrl || "");
    const links = {
      policy: { href: policyHref, label: t("policy") },
      privacy: { href: privacyHref, label: t("privacy") }
    };
    function mount() {
      if (!root.isConnected) document.body.appendChild(root);
    }
    function categoryLabel(id) {
      const c = cfg.categories.find((x) => x.id === id);
      return c && c.label || t("cat_" + id);
    }
    function buildBanner() {
      const titleId = "dc-banner-title";
      const textId = "dc-banner-text";
      const body = el(
        "div",
        { class: "dc-banner__body" },
        el("p", { class: "dc-banner__title", id: titleId, text: t("bannerTitle") }),
        el("p", { class: "dc-banner__text", id: textId }, richText(t("bannerText"), links)),
        cfg.transferNotice ? el("p", { class: "dc-banner__note", text: t("transferNote") }) : null,
        cfg.gpc ? el("p", { class: "dc-banner__note", text: t("gpcNote") }) : null,
        privacyHref || googleOn ? el(
          "p",
          { class: "dc-banner__note" },
          privacyHref ? el("a", { href: privacyHref, text: t("privacy") }) : null,
          privacyHref && googleOn ? " \xB7 " : null,
          googleOn ? el("a", { href: GOOGLE_PRIVACY, target: "_blank", rel: "noopener", text: t("googleNotice") }) : null
        ) : null
      );
      const buttons = el(
        "div",
        { class: "dc-actions" },
        el("button", { type: "button", class: "dc-btn dc-btn--equal", "data-dc-action": "reject", text: t("rejectAll"), onclick: () => actions.rejectAll("banner") }),
        el("button", { type: "button", class: "dc-btn dc-btn--equal", "data-dc-action": "accept", text: t("acceptAll"), onclick: () => actions.acceptAll("banner") }),
        el("button", { type: "button", class: "dc-btn dc-btn--equal", "data-dc-action": "customize", "aria-haspopup": "dialog", text: t("customize"), onclick: () => openModal() })
      );
      banner = el("div", {
        class: "dc-banner",
        role: cfg.layout === "center" ? "dialog" : "region",
        "aria-modal": cfg.layout === "center" ? "true" : null,
        "aria-labelledby": titleId,
        "aria-describedby": textId,
        "data-layout": cfg.layout,
        "data-position": cfg.position
      }, el("div", { class: "dc-banner__inner" }, body, buttons));
      if (cfg.layout === "center") {
        overlay = el("div", { class: "dc-overlay" });
        root.append(overlay);
      }
      root.append(banner);
    }
    function activeDialog() {
      if (modal && !modal.hidden) return modal;
      if (banner && !banner.hidden && cfg.layout === "center") return banner;
      return null;
    }
    let keysBound = false;
    function bindKeys() {
      if (keysBound) return;
      keysBound = true;
      document.addEventListener("keydown", (e) => {
        const box = activeDialog();
        if (!box) return;
        if (e.key === "Escape" || e.key === "Esc") {
          if (box === modal) {
            e.preventDefault();
            closeModal();
          }
          return;
        }
        if (e.key !== "Tab") return;
        const f = Array.from(box.querySelectorAll(FOCUSABLE)).filter((x) => x.offsetParent !== null || x === document.activeElement);
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        const inside = box.contains(document.activeElement) && document.activeElement !== box;
        if (!inside) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }, true);
    }
    function showBanner() {
      mount();
      bindKeys();
      if (!banner) buildBanner();
      banner.hidden = false;
      if (overlay) overlay.hidden = false;
      if (reopen) reopen.hidden = true;
      if (cfg.layout === "center") {
        const first = banner.querySelector("button");
        if (first) first.focus({ preventScroll: true });
      }
    }
    function hideBanner() {
      if (banner) banner.hidden = true;
      if (overlay && !(modal && !modal.hidden)) overlay.hidden = true;
    }
    function cookieTable(cat) {
      if (!cat.cookies || !cat.cookies.length) return null;
      return el(
        "details",
        {},
        el("summary", { text: t("cookieTable") + " (" + cat.cookies.length + ")" }),
        el(
          "table",
          { class: "dc-table" },
          el("thead", {}, el("tr", {}, ["cookieName", "cookieProvider", "cookiePurpose", "cookieDuration", "cookieParty"].map((k) => el("th", { scope: "col", text: t(k) })))),
          el("tbody", {}, cat.cookies.map((c) => el(
            "tr",
            {},
            el("td", { text: c.name || "" }),
            el("td", { text: (c.provider || "") + (c.country ? " (" + c.country + ")" : "") }),
            el("td", { text: c.purpose || "" }),
            el("td", { text: c.duration || "" }),
            el("td", { text: c.party === "first" ? t("partyFirst") : c.party === "third" ? t("partyThird") : "" })
          )))
        )
      );
    }
    function buildModal() {
      const state = actions.current();
      const rows = cfg.categories.map((cat) => {
        const id = "dc-cat-" + cat.id;
        const label = categoryLabel(cat.id);
        const desc = cat.description || t("cat_" + cat.id + "_desc");
        let control;
        if (cat.required) {
          control = el("span", { class: "dc-cat__fixed", text: t("alwaysOn") });
        } else {
          const input = el("input", { type: "checkbox", id, "data-dc-category": cat.id, role: "switch" });
          input.checked = !!state[cat.id];
          const status = el("em", { text: input.checked ? t("on") : t("off"), "aria-hidden": "true" });
          input.addEventListener("change", () => {
            status.textContent = input.checked ? t("on") : t("off");
          });
          control = el("label", { class: "dc-switch", for: id }, input, el("span", { "aria-hidden": "true" }), status);
        }
        return el(
          "section",
          { class: "dc-cat", "aria-labelledby": id + "-name" },
          el("div", { class: "dc-cat__head" }, el(
            "p",
            { class: "dc-cat__name", id: id + "-name" },
            cat.required ? label : el("label", { for: id, text: label })
          ), control),
          el("p", { class: "dc-cat__desc", text: desc }),
          cookieTable(cat)
        );
      });
      const collect = () => {
        const out = {};
        for (const input of Array.from(modal.querySelectorAll("input[data-dc-category]"))) out[input.getAttribute("data-dc-category")] = input.checked;
        return out;
      };
      modal = el(
        "div",
        { class: "dc-modal", tabindex: "-1", role: "dialog", "aria-modal": "true", "aria-labelledby": "dc-modal-title", "aria-describedby": "dc-modal-text" },
        el(
          "div",
          { class: "dc-modal__head" },
          el("h2", { class: "dc-modal__title", id: "dc-modal-title", text: t("modalTitle") }),
          el("button", { type: "button", class: "dc-x", "aria-label": t("close"), text: "\xD7", onclick: () => closeModal() })
        ),
        el(
          "div",
          { class: "dc-modal__body" },
          el("p", { class: "dc-modal__text", id: "dc-modal-text" }, richText(t("modalText"), links)),
          cfg.transferNotice ? el("p", { class: "dc-banner__note", text: t("transferNote") }) : null,
          rows,
          policyHref || privacyHref ? el(
            "p",
            { class: "dc-banner__note" },
            policyHref ? el("a", { href: policyHref, text: t("policy") }) : null,
            policyHref && privacyHref ? " \xB7 " : null,
            privacyHref ? el("a", { href: privacyHref, text: t("privacy") }) : null
          ) : null
        ),
        el("div", { class: "dc-modal__foot" }, el(
          "div",
          { class: "dc-actions" },
          el("button", { type: "button", class: "dc-btn dc-btn--equal", "data-dc-action": "reject", text: t("rejectAll"), onclick: () => {
            actions.rejectAll("modal");
            closeModal(true);
          } }),
          el("button", { type: "button", class: "dc-btn dc-btn--equal", "data-dc-action": "save", text: t("save"), onclick: () => {
            actions.save(collect(), "modal");
            closeModal(true);
          } }),
          el("button", { type: "button", class: "dc-btn dc-btn--equal", "data-dc-action": "accept", text: t("acceptAll"), onclick: () => {
            actions.acceptAll("modal");
            closeModal(true);
          } })
        ))
      );
      if (!overlay) {
        overlay = el("div", { class: "dc-overlay", hidden: true });
        root.append(overlay);
      }
      overlay.addEventListener("click", () => {
        if (modal && !modal.hidden) closeModal();
      });
      root.append(modal);
    }
    function openModal() {
      mount();
      bindKeys();
      lastFocus = document.activeElement;
      if (modal) modal.remove();
      buildModal();
      modal.hidden = false;
      overlay.hidden = false;
      overlay.setAttribute("data-over-banner", "");
      if (banner) banner.setAttribute("aria-hidden", "true");
      const first = modal.querySelector("input[data-dc-category]") || modal.querySelector("button");
      if (first) first.focus({ preventScroll: true });
    }
    function closeModal(decided) {
      if (!modal) return;
      modal.hidden = true;
      if (overlay) overlay.removeAttribute("data-over-banner");
      if (banner) banner.removeAttribute("aria-hidden");
      const bannerOpen = banner && !banner.hidden;
      if (overlay) overlay.hidden = !(bannerOpen && cfg.layout === "center");
      if (decided) hideBanner();
      const back = bannerOpen && !decided ? banner.querySelector('[data-dc-action="customize"]') : lastFocus;
      if (back && back.focus) back.focus({ preventScroll: true });
    }
    function showReopen() {
      if (!cfg.reopenButton) return;
      mount();
      if (!reopen) {
        reopen = el("button", { type: "button", class: "dc-reopen", "data-position": cfg.position === "right" ? "right" : "left", "aria-label": t("reopen"), title: t("reopen"), onclick: () => openModal() });
        reopen.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.3A9 9 0 1 1 11.7 3a3 3 0 0 0 3.8 3.8 3 3 0 0 0 3.7 3.7 3 3 0 0 0 1.8 1.8z"/><circle cx="8.5" cy="10.5" r="1"/><circle cx="12" cy="15" r="1"/><circle cx="16" cy="14" r="1"/><circle cx="9" cy="15.5" r=".6"/></svg>';
        root.append(reopen);
      }
      reopen.hidden = false;
    }
    return { showBanner, hideBanner, openModal, closeModal, showReopen, categoryLabel };
  }

  // src/vendors.js
  var G = (v) => v ? "granted" : "denied";
  function googleState(c) {
    return {
      ad_storage: G(c.marketing),
      ad_user_data: G(c.marketing),
      ad_personalization: G(c.marketing),
      analytics_storage: G(c.analytics),
      functionality_storage: G(c.functional),
      personalization_storage: G(c.functional),
      security_storage: "granted"
    };
  }
  function gtag() {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(arguments);
  }
  function sendDefaults(cfg) {
    const g = cfg.google;
    if (g && g.enabled !== false) {
      const def = Object.assign(googleState({}), { wait_for_update: g.waitForUpdate == null ? 500 : g.waitForUpdate });
      if (Array.isArray(g.regions) && g.regions.length) def.region = g.regions;
      gtag("consent", "default", def);
      if (g.adsDataRedaction !== false) gtag("set", "ads_data_redaction", true);
      if (g.urlPassthrough) gtag("set", "url_passthrough", true);
    }
    if (cfg.vendors.microsoft) {
      window.uetq = window.uetq || [];
      window.uetq.push("consent", "default", { ad_storage: "denied" });
    }
    if (cfg.vendors.meta && typeof window.fbq === "function") window.fbq("consent", "revoke");
    if (cfg.vendors.tiktok && window.ttq && typeof window.ttq.holdConsent === "function") window.ttq.holdConsent();
  }
  function sendUpdate(cfg, c, previous) {
    const g = cfg.google;
    if (g && g.enabled !== false) {
      gtag("consent", "update", googleState(c));
    }
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "doruva_consent_update",
      doruva_consent: { necessary: true, functional: !!c.functional, analytics: !!c.analytics, marketing: !!c.marketing }
    });
    if (cfg.vendors.microsoft) {
      window.uetq = window.uetq || [];
      window.uetq.push("consent", "update", { ad_storage: G(c.marketing) });
    }
    sendVendorUpdate(cfg, c, previous);
    if (typeof window.wp_set_consent === "function") {
      const map = { functional: c.functional, preferences: c.functional, statistics: c.analytics, "statistics-anonymous": c.analytics, marketing: c.marketing };
      for (const [cat, on] of Object.entries(map)) window.wp_set_consent(cat, on ? "allow" : "deny");
    }
  }
  var KNOWN_COOKIES = {
    analytics: ["_ga", /^_ga_/, "_gid", /^_gat/, "_clck", "_clsk", /^_hj/, "_pk_id", "_pk_ses", /^_pk_/, "ajs_anonymous_id", /^_ym/, "yandexuid", "ymex"],
    marketing: [/^_gcl_/, "_fbp", "_fbc", "_uetsid", "_uetvid", "_ttp", /^_tt_/, "IDE", "test_cookie", /^li_/, "lidc", "bcookie", /^_rdt_/, /^_pin_/],
    functional: []
  };
  function sendVendorUpdate(cfg, c, previous) {
    if (cfg.vendors.clarity && typeof window.clarity === "function") {
      window.clarity("consentv2", { ad_Storage: G(c.marketing), analytics_Storage: G(c.analytics) });
      if (previous && previous.analytics && !c.analytics) window.clarity("consent", false);
    }
    if (cfg.vendors.meta && typeof window.fbq === "function") window.fbq("consent", c.marketing ? "grant" : "revoke");
    if (cfg.vendors.tiktok && window.ttq) {
      if (c.marketing && typeof window.ttq.grantConsent === "function") window.ttq.grantConsent();
      if (!c.marketing && typeof window.ttq.revokeConsent === "function") window.ttq.revokeConsent();
    }
  }

  // src/index.js
  var VERSION = true ? "1.1.0" : "dev";
  var DEFAULT_CATEGORIES = ["necessary", "functional", "analytics", "marketing"];
  function normaliseCategories(list) {
    const src = Array.isArray(list) && list.length ? list : DEFAULT_CATEGORIES;
    const out = src.map((c) => typeof c === "string" ? { id: c } : Object.assign({}, c));
    for (const c of out) if (c.id === "necessary") c.required = true;
    if (!out.some((c) => c.id === "necessary")) out.unshift({ id: "necessary", required: true });
    return out;
  }
  function resolveConfig(input) {
    const c = Object.assign({
      lang: null,
      texts: null,
      theme: "auto",
      layout: "box",
      position: "left",
      revision: 1,
      expiresDays: 365,
      cookieName: "doruva_consent",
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
      onChange: null
    }, input || {});
    c.google = Object.assign({ enabled: true, mode: "basic", waitForUpdate: 500, regions: null, adsDataRedaction: true, urlPassthrough: false }, input && input.google || {});
    c.vendors = Object.assign({ microsoft: true, clarity: true, meta: true, tiktok: true }, input && input.vendors || {});
    c.categories = normaliseCategories(input && input.categories);
    c.lang = pickLang(c.lang);
    c.expiresDays = Math.max(1, Math.min(395, Number(c.expiresDays) || 365));
    if (!["box", "bar", "center"].includes(c.layout)) c.layout = "box";
    c.gpc = typeof navigator !== "undefined" && navigator.globalPrivacyControl === true;
    return c;
  }
  function onReady(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn, { once: true });
    else fn();
  }
  function toPattern(name) {
    if (typeof name !== "string" || name.indexOf("*") === -1) return name;
    return new RegExp("^" + name.split("*").map((x) => x.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + "$");
  }
  function matches(name, pattern) {
    return typeof pattern === "string" ? name === pattern : pattern.test(name);
  }
  function createConsent(input) {
    const cfg = resolveConfig(input);
    const t = translator(cfg.lang, cfg.texts);
    const optional = cfg.categories.filter((c) => !c.required).map((c) => c.id);
    const listeners = [];
    let state = null;
    let record = null;
    const empty = () => Object.fromEntries(optional.map((id) => [id, false]));
    const granted = () => Object.assign({ necessary: true }, state || empty());
    function emit(type, detail) {
      for (const l of listeners) if (l.type === type || l.type === "*") {
        try {
          l.fn(detail);
        } catch (e) {
        }
      }
      try {
        document.dispatchEvent(new CustomEvent("doruva:" + type, { detail }));
      } catch (e) {
      }
    }
    function deleteDeniedCookies(choices) {
      const names = document.cookie ? document.cookie.split("; ").map((p) => p.slice(0, p.indexOf("="))) : [];
      if (!names.length) return 0;
      let n = 0;
      for (const cat of optional) {
        if (choices[cat]) continue;
        const conf = cfg.categories.find((c) => c.id === cat) || {};
        const patterns = (KNOWN_COOKIES[cat] || []).concat((conf.cookies || []).map((x) => x.pattern ? new RegExp(x.pattern) : toPattern(x.name)).filter(Boolean));
        for (const name of names) if (patterns.some((p) => matches(name, p))) {
          deleteCookie(name, cfg.cookieDomain);
          n++;
        }
      }
      return n;
    }
    function log(rec) {
      if (!cfg.logEndpoint) return;
      const body = JSON.stringify({ id: rec.id, revision: rec.v, time: rec.t, choices: rec.c, method: rec.m, url: location.href.split("#")[0], lang: cfg.lang });
      try {
        if (navigator.sendBeacon && navigator.sendBeacon(cfg.logEndpoint, new Blob([body], { type: "application/json" }))) return;
      } catch (e) {
      }
      try {
        fetch(cfg.logEndpoint, { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true, credentials: "same-origin" });
      } catch (e) {
      }
    }
    function decide(choices, method) {
      const prev = state;
      const next = {};
      for (const id of optional) next[id] = !!(choices && choices[id]);
      state = next;
      record = { v: cfg.revision, id: record && record.id || newId(), t: Math.floor(Date.now() / 1e3), c: next, m: method || "api" };
      save(record, cfg.cookieName, cfg.expiresDays, cfg.cookieDomain);
      sendUpdate(cfg, next, prev);
      log(record);
      ui.hideBanner();
      ui.showReopen();
      blocker.scan().then(() => sendVendorUpdate(cfg, next, prev));
      const withdrawn = prev ? optional.filter((id) => prev[id] && !next[id]) : [];
      deleteDeniedCookies(next);
      const detail = { choices: granted(), method: record.m, id: record.id, revision: cfg.revision, withdrawn };
      emit("consent", detail);
      if (typeof cfg.onChange === "function") {
        try {
          cfg.onChange(detail);
        } catch (e) {
        }
      }
      if (withdrawn.length && cfg.reloadOnWithdraw) setTimeout(() => location.reload(), 150);
      return detail;
    }
    const actions = {
      current: () => granted(),
      acceptAll: (m) => decide(Object.fromEntries(optional.map((id) => [id, true])), "accept_all_" + (m || "api")),
      rejectAll: (m) => decide(empty(), "reject_all_" + (m || "api")),
      save: (choices, m) => decide(choices, "custom_" + (m || "api"))
    };
    const ui = createUI(cfg, t, actions);
    const blocker = createBlocker(granted, t, () => ui.openModal(), ui.categoryLabel);
    if (cfg.cssUrl && /^(https?:\/\/|\/)/i.test(cfg.cssUrl) && !document.querySelector("link[data-doruva-consent-css]")) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = cfg.cssUrl;
      link.setAttribute("data-doruva-consent-css", "");
      (document.head || document.documentElement).appendChild(link);
    }
    sendDefaults(cfg);
    const saved = load(cfg.cookieName, cfg.revision);
    const ageOk = saved && saved.t && Date.now() / 1e3 - saved.t < cfg.expiresDays * 86400;
    if (saved && ageOk) {
      record = saved;
      state = Object.fromEntries(optional.map((id) => [id, !!saved.c[id]]));
      sendUpdate(cfg, state, null);
    }
    onReady(() => {
      blocker.scan().then(() => {
        if (state) sendVendorUpdate(cfg, state, null);
      });
      blocker.watch();
      if (state) ui.showReopen();
      else if (cfg.autoShow) ui.showBanner();
      document.addEventListener("click", (e) => {
        const a = e.target.closest && e.target.closest('[data-consent-open], a[href="#cookie-settings"], a[href="#cerez-ayarlari"]');
        if (a) {
          e.preventDefault();
          ui.openModal();
        }
      });
    });
    const api = {
      version: VERSION,
      config: cfg,
      get: () => granted(),
      has: (cat) => !!granted()[cat],
      decided: () => !!state,
      record: () => record ? Object.assign({}, record) : null,
      acceptAll: () => actions.acceptAll("api"),
      rejectAll: () => actions.rejectAll("api"),
      set: (choices) => decide(Object.assign({}, state || empty(), choices), "custom_api"),
      show: () => ui.openModal(),
      showBanner: () => ui.showBanner(),
      reset: () => {
        const prev = state;
        clear(cfg.cookieName, cfg.cookieDomain);
        state = null;
        record = null;
        sendUpdate(cfg, empty(), prev);
        deleteDeniedCookies(empty());
        emit("reset", {});
        ui.showBanner();
      },
      on: (type, fn) => {
        listeners.push({ type, fn });
        return () => {
          const i = listeners.findIndex((l) => l.fn === fn);
          if (i >= 0) listeners.splice(i, 1);
        };
      }
    };
    return api;
  }

  // src/browser.js
  (function() {
    if (window.DoruvaConsent && window.DoruvaConsent.version) return;
    const me = document.currentScript;
    function readConfig() {
      let cfg2 = window.doruvaConsentConfig || null;
      const json = document.getElementById("doruva-consent-config");
      if (!cfg2 && json) {
        try {
          cfg2 = JSON.parse(json.textContent);
        } catch (e) {
          cfg2 = null;
        }
      }
      cfg2 = Object.assign({}, cfg2 || {});
      if (me) {
        const d = me.dataset;
        if (d.lang && !cfg2.lang) cfg2.lang = d.lang;
        if (d.policyUrl && !cfg2.cookiePolicyUrl) cfg2.cookiePolicyUrl = d.policyUrl;
        if (d.privacyUrl && !cfg2.privacyUrl) cfg2.privacyUrl = d.privacyUrl;
        if (d.layout && !cfg2.layout) cfg2.layout = d.layout;
        if (d.theme && !cfg2.theme) cfg2.theme = d.theme;
      }
      return cfg2;
    }
    const holder = { version: VERSION, init: (config) => Object.assign(window.DoruvaConsent, createConsent(config), { init: holder.init }) };
    window.DoruvaConsent = holder;
    const cfg = readConfig();
    if (!cfg.manual) holder.init(cfg);
  })();
})();
