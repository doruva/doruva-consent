/**
 * Banner, preferences dialog and the floating "cookie settings" button.
 * Accessible: role=dialog with labels, focus moved in and trapped in the modal,
 * Escape closes the modal (never counts as consent), visible focus, 44px targets.
 * All text is set with textContent; links are built from configured URLs only.
 */

function el(tag, attrs, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null) n.append(c);
  return n;
}

function safeHref(url) {
  try {
    const u = new URL(url, location.href);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch (e) {
    return null;
  }
}

/** Replace {policy} / {privacy} tokens with links; everything else stays text. */
function richText(text, links) {
  const out = [];
  const re = /\{(policy|privacy)\}/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    out.push(text.slice(last, m.index));
    const link = links[m[1]];
    out.push(link && link.href ? el('a', { href: link.href, text: link.label }) : link ? link.label : '');
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

const GOOGLE_PRIVACY = 'https://business.safety.google/privacy/';
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

export function createUI(cfg, t, actions) {
  const root = el('div', { class: 'dc-root', 'data-theme': cfg.theme || 'auto', lang: cfg.lang });
  let banner = null;
  let modal = null;
  let overlay = null;
  let reopen = null;
  let lastFocus = null;

  const policyHref = safeHref(cfg.cookiePolicyUrl || cfg.policyUrl || '');
  const googleOn = cfg.googleNotice && cfg.google && cfg.google.enabled !== false && cfg.categories.some((c) => c.id === 'marketing' || c.id === 'analytics');
  const privacyHref = safeHref(cfg.privacyUrl || '');
  const links = {
    policy: { href: policyHref, label: t('policy') },
    privacy: { href: privacyHref, label: t('privacy') },
  };

  function mount() {
    if (!root.isConnected) document.body.appendChild(root);
  }

  function categoryLabel(id) {
    const c = cfg.categories.find((x) => x.id === id);
    return (c && c.label) || t('cat_' + id);
  }

  function buildBanner() {
    const titleId = 'dc-banner-title';
    const textId = 'dc-banner-text';
    const body = el('div', { class: 'dc-banner__body' },
      el('p', { class: 'dc-banner__title', id: titleId, text: t('bannerTitle') }),
      el('p', { class: 'dc-banner__text', id: textId }, richText(t('bannerText'), links)),
      cfg.transferNotice ? el('p', { class: 'dc-banner__note', text: t('transferNote') }) : null,
      cfg.gpc ? el('p', { class: 'dc-banner__note', text: t('gpcNote') }) : null,
      privacyHref || googleOn ? el('p', { class: 'dc-banner__note' },
        privacyHref ? el('a', { href: privacyHref, text: t('privacy') }) : null,
        privacyHref && googleOn ? ' · ' : null,
        googleOn ? el('a', { href: GOOGLE_PRIVACY, target: '_blank', rel: 'noopener', text: t('googleNotice') }) : null) : null,
    );
    // Accept and reject: same component, same size, same colour, both on the first layer.
    const buttons = el('div', { class: 'dc-actions' },
      el('button', { type: 'button', class: 'dc-btn dc-btn--equal', 'data-dc-action': 'reject', text: t('rejectAll'), onclick: () => actions.rejectAll('banner') }),
      el('button', { type: 'button', class: 'dc-btn dc-btn--equal', 'data-dc-action': 'accept', text: t('acceptAll'), onclick: () => actions.acceptAll('banner') }),
      el('button', { type: 'button', class: 'dc-btn dc-btn--equal', 'data-dc-action': 'customize', 'aria-haspopup': 'dialog', text: t('customize'), onclick: () => openModal() }),
    );
    banner = el('div', {
      class: 'dc-banner',
      role: cfg.layout === 'center' ? 'dialog' : 'region',
      'aria-modal': cfg.layout === 'center' ? 'true' : null,
      'aria-labelledby': titleId,
      'aria-describedby': textId,
      'data-layout': cfg.layout,
      'data-position': cfg.position,
    }, el('div', { class: 'dc-banner__inner' }, body, buttons));
    if (cfg.layout === 'center') {
      overlay = el('div', { class: 'dc-overlay' });
      root.append(overlay);
    }
    root.append(banner);
  }

  // Keyboard handling lives on the document, so it keeps working when focus has left
  // the dialog (a click on plain text inside it moves focus to <body>).
  function activeDialog() {
    if (modal && !modal.hidden) return modal;
    if (banner && !banner.hidden && cfg.layout === 'center') return banner;
    return null;
  }
  let keysBound = false;
  function bindKeys() {
    if (keysBound) return;
    keysBound = true;
    document.addEventListener('keydown', (e) => {
      const box = activeDialog();
      if (!box) return;
      if (e.key === 'Escape' || e.key === 'Esc') {
        // Escape closes the settings; it never counts as a choice.
        if (box === modal) { e.preventDefault(); closeModal(); }
        return;
      }
      if (e.key !== 'Tab') return;
      const f = Array.from(box.querySelectorAll(FOCUSABLE)).filter((x) => x.offsetParent !== null || x === document.activeElement);
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      const inside = box.contains(document.activeElement) && document.activeElement !== box;
      if (!inside) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }, true);
  }

  function showBanner() {
    mount();
    bindKeys();
    if (!banner) buildBanner();
    banner.hidden = false;
    if (overlay) overlay.hidden = false;
    if (reopen) reopen.hidden = true;
    if (cfg.layout === 'center') {
      const first = banner.querySelector('button');
      if (first) first.focus({ preventScroll: true });
    }
  }

  function hideBanner() {
    if (banner) banner.hidden = true;
    if (overlay && !(modal && !modal.hidden)) overlay.hidden = true;
  }

  function cookieTable(cat) {
    if (!cat.cookies || !cat.cookies.length) return null;
    return el('details', {},
      el('summary', { text: t('cookieTable') + ' (' + cat.cookies.length + ')' }),
      el('table', { class: 'dc-table' },
        el('thead', {}, el('tr', {}, ['cookieName', 'cookieProvider', 'cookiePurpose', 'cookieDuration', 'cookieParty'].map((k) => el('th', { scope: 'col', text: t(k) })))),
        el('tbody', {}, cat.cookies.map((c) => el('tr', {},
          el('td', { text: c.name || '' }),
          el('td', { text: (c.provider || '') + (c.country ? ' (' + c.country + ')' : '') }),
          el('td', { text: c.purpose || '' }), el('td', { text: c.duration || '' }),
          el('td', { text: c.party === 'first' ? t('partyFirst') : c.party === 'third' ? t('partyThird') : '' }),
        ))),
      ),
    );
  }

  function buildModal() {
    const state = actions.current();
    const rows = cfg.categories.map((cat) => {
      const id = 'dc-cat-' + cat.id;
      const label = categoryLabel(cat.id);
      const desc = cat.description || t('cat_' + cat.id + '_desc');
      let control;
      if (cat.required) {
        control = el('span', { class: 'dc-cat__fixed', text: t('alwaysOn') });
      } else {
        const input = el('input', { type: 'checkbox', id, 'data-dc-category': cat.id, role: 'switch' });
        input.checked = !!state[cat.id];
        const status = el('em', { text: input.checked ? t('on') : t('off'), 'aria-hidden': 'true' });
        input.addEventListener('change', () => { status.textContent = input.checked ? t('on') : t('off'); });
        control = el('label', { class: 'dc-switch', for: id }, input, el('span', { 'aria-hidden': 'true' }), status);
      }
      return el('section', { class: 'dc-cat', 'aria-labelledby': id + '-name' },
        el('div', { class: 'dc-cat__head' }, el('p', { class: 'dc-cat__name', id: id + '-name' },
          cat.required ? label : el('label', { for: id, text: label })), control),
        el('p', { class: 'dc-cat__desc', text: desc }),
        cookieTable(cat),
      );
    });
    const collect = () => {
      const out = {};
      for (const input of Array.from(modal.querySelectorAll('input[data-dc-category]'))) out[input.getAttribute('data-dc-category')] = input.checked;
      return out;
    };
    modal = el('div', { class: 'dc-modal', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dc-modal-title', 'aria-describedby': 'dc-modal-text' },
      el('div', { class: 'dc-modal__head' },
        el('h2', { class: 'dc-modal__title', id: 'dc-modal-title', text: t('modalTitle') }),
        el('button', { type: 'button', class: 'dc-x', 'aria-label': t('close'), text: '×', onclick: () => closeModal() }),
      ),
      el('div', { class: 'dc-modal__body' },
        el('p', { class: 'dc-modal__text', id: 'dc-modal-text' }, richText(t('modalText'), links)),
        cfg.transferNotice ? el('p', { class: 'dc-banner__note', text: t('transferNote') }) : null,
        rows,
        policyHref || privacyHref ? el('p', { class: 'dc-banner__note' },
          policyHref ? el('a', { href: policyHref, text: t('policy') }) : null,
          policyHref && privacyHref ? ' · ' : null,
          privacyHref ? el('a', { href: privacyHref, text: t('privacy') }) : null) : null,
      ),
      el('div', { class: 'dc-modal__foot' }, el('div', { class: 'dc-actions' },
        el('button', { type: 'button', class: 'dc-btn dc-btn--equal', 'data-dc-action': 'reject', text: t('rejectAll'), onclick: () => { actions.rejectAll('modal'); closeModal(true); } }),
        el('button', { type: 'button', class: 'dc-btn dc-btn--equal', 'data-dc-action': 'save', text: t('save'), onclick: () => { actions.save(collect(), 'modal'); closeModal(true); } }),
        el('button', { type: 'button', class: 'dc-btn dc-btn--equal', 'data-dc-action': 'accept', text: t('acceptAll'), onclick: () => { actions.acceptAll('modal'); closeModal(true); } }),
      )),
    );
    if (!overlay) { overlay = el('div', { class: 'dc-overlay', hidden: true }); root.append(overlay); }
    overlay.addEventListener('click', () => { if (modal && !modal.hidden) closeModal(); });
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
    overlay.setAttribute('data-over-banner', '');
    if (banner) banner.setAttribute('aria-hidden', 'true');
    const first = modal.querySelector('input[data-dc-category]') || modal.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  }

  function closeModal(decided) {
    if (!modal) return;
    modal.hidden = true;
    if (overlay) overlay.removeAttribute('data-over-banner');
    if (banner) banner.removeAttribute('aria-hidden');
    const bannerOpen = banner && !banner.hidden;
    if (overlay) overlay.hidden = !(bannerOpen && cfg.layout === 'center');
    if (decided) hideBanner();
    const back = bannerOpen && !decided ? banner.querySelector('[data-dc-action="customize"]') : lastFocus;
    if (back && back.focus) back.focus({ preventScroll: true });
  }

  function showReopen() {
    if (!cfg.reopenButton) return;
    mount();
    if (!reopen) {
      reopen = el('button', { type: 'button', class: 'dc-reopen', 'data-position': cfg.position === 'right' ? 'right' : 'left', 'aria-label': t('reopen'), title: t('reopen'), onclick: () => openModal() });
      // Simple cookie icon, inline so no request is made.
      reopen.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.3A9 9 0 1 1 11.7 3a3 3 0 0 0 3.8 3.8 3 3 0 0 0 3.7 3.7 3 3 0 0 0 1.8 1.8z"/><circle cx="8.5" cy="10.5" r="1"/><circle cx="12" cy="15" r="1"/><circle cx="16" cy="14" r="1"/><circle cx="9" cy="15.5" r=".6"/></svg>';
      root.append(reopen);
    }
    reopen.hidden = false;
  }

  return { showBanner, hideBanner, openModal, closeModal, showReopen, categoryLabel };
}
