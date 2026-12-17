/**
 * Prior blocking: nothing that needs consent runs before consent.
 *
 * Scripts:  <script type="text/plain" data-consent="analytics" src="..."></script>
 *           (inline scripts work the same way). When the category is granted the
 *           element is replaced by a real <script> with the same attributes, in
 *           document order, waiting for each external script before the next.
 *
 * Embeds:   <iframe data-consent="marketing" data-src="https://www.youtube.com/embed/..."></iframe>
 *           (any element with data-src / data-srcset / data-href works: img, video, link).
 *           Until consent the frame shows a placeholder. "Show this content" loads only
 *           that one embed (no consent is stored); "Cookie settings" opens the dialog.
 *
 * Several categories: data-consent="analytics marketing" needs all of them.
 */

const SELECTOR = '[data-consent]';
const DONE = 'data-consent-done';
const QUEUED = 'data-consent-queued';

function needs(el) {
  return (el.getAttribute('data-consent') || '').split(/[\s,]+/).filter(Boolean);
}

function allowed(el, granted) {
  const list = needs(el);
  return list.length > 0 && list.every((c) => granted[c]);
}

function activateScript(old) {
  return new Promise((resolve) => {
    if (!old.isConnected || old.hasAttribute(DONE)) { resolve(); return; }
    const s = document.createElement('script');
    for (const a of Array.from(old.attributes)) {
      if (a.name === 'type' || a.name === 'data-consent' || a.name === 'data-type' || a.name === QUEUED || a.name === 'nonce') continue;
      s.setAttribute(a.name, a.value);
    }
    // Browsers hide the nonce attribute; copy the property so a strict CSP still allows the script.
    if (old.nonce) s.nonce = old.nonce;
    const type = old.getAttribute('data-type');
    if (type) s.type = type;
    const external = !!old.getAttribute('src');
    if (external) {
      // Keep execution order for dependent scripts unless the author chose async.
      if (!old.hasAttribute('async')) s.async = false;
      s.onload = s.onerror = () => resolve();
    } else {
      s.text = old.text;
    }
    old.setAttribute(DONE, '1');
    old.parentNode.replaceChild(s, old);
    if (!external) resolve();
  });
}

function hide(el) {
  el.hidden = true;
  // Themes often force iframe { display: block }; hidden alone would not win.
  el.style.setProperty('display', 'none', 'important');
}

function activateElement(el) {
  for (const attr of ['src', 'srcset', 'href', 'poster']) {
    const v = el.getAttribute('data-' + attr);
    if (v != null) {
      el.setAttribute(attr, v);
      el.removeAttribute('data-' + attr);
    }
  }
  el.setAttribute(DONE, '1');
  const ph = el.previousElementSibling;
  if (ph && ph.hasAttribute('data-consent-placeholder')) ph.remove();
  el.hidden = false;
  el.style.removeProperty('display');
}

function serviceName(el) {
  const named = el.getAttribute('data-consent-service');
  if (named) return named;
  const src = el.getAttribute('data-src') || '';
  if (/youtube(-nocookie)?\.com|youtu\.be/.test(src)) return 'YouTube';
  if (/vimeo\.com/.test(src)) return 'Vimeo';
  if (/google\.[a-z.]+\/maps|maps\.google/.test(src)) return 'Google Maps';
  if (/spotify\.com/.test(src)) return 'Spotify';
  if (/instagram\.com/.test(src)) return 'Instagram';
  if (/twitter\.com|x\.com/.test(src)) return 'X';
  if (/facebook\.com/.test(src)) return 'Facebook';
  try { return new URL(src, location.href).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
}

function placeholder(el, t, openSettings, categoryLabel) {
  if (el.previousElementSibling && el.previousElementSibling.hasAttribute('data-consent-placeholder')) { hide(el); return; }
  const service = serviceName(el);
  const box = document.createElement('div');
  box.className = 'dc-placeholder';
  box.setAttribute('data-consent-placeholder', '');
  const w = el.getAttribute('width');
  const h = el.getAttribute('height');
  if (w && /^\d+$/.test(w)) box.style.maxWidth = w + 'px';
  if (w && h && /^\d+$/.test(w) && /^\d+$/.test(h)) box.style.aspectRatio = w + ' / ' + h;
  const lang = document.documentElement.lang || undefined;
  const cats = needs(el).map((c) => { const l = categoryLabel(c); try { return l.toLocaleLowerCase(lang); } catch (e) { return l.toLowerCase(); } }).join(', ');
  const title = document.createElement('p');
  title.className = 'dc-placeholder__title';
  title.textContent = t('placeholderTitle').split('{service}').join(service);
  const text = document.createElement('p');
  text.className = 'dc-placeholder__text';
  text.textContent = t('placeholderText').split('{service}').join(service).split('{category}').join(cats);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dc-btn dc-btn--primary';
  btn.setAttribute('data-dc-action', 'load-once');
  btn.textContent = t('placeholderButton');
  // Loads only this embed for this page view: a specific, informed choice for this content.
  btn.addEventListener('click', () => activateElement(el));
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'dc-placeholder__link';
  more.setAttribute('data-dc-action', 'placeholder-settings');
  more.textContent = t('placeholderSettings');
  more.addEventListener('click', () => openSettings());
  box.append(title, text, btn, more);
  el.parentNode.insertBefore(box, el);
  hide(el);
}

export function createBlocker(getGranted, t, openSettings, categoryLabel) {
  let chain = Promise.resolve();

  function scan(root) {
    const granted = getGranted();
    const base = root && root.querySelectorAll ? root : document;
    const nodes = Array.from(base.querySelectorAll(SELECTOR + ':not([' + DONE + ']):not([' + QUEUED + '])'));
    if (base !== document && base.matches && base.matches(SELECTOR + ':not([' + DONE + ']):not([' + QUEUED + '])')) nodes.unshift(base);
    for (const el of nodes) {
      if (el.tagName === 'SCRIPT') {
        if (allowed(el, granted)) {
          // Marked now, so a second scan before this one finishes cannot queue it again.
          el.setAttribute(QUEUED, '1');
          chain = chain.then(() => activateScript(el)).catch(() => {});
        }
      } else if (allowed(el, granted)) {
        activateElement(el);
      } else if (el.tagName === 'IFRAME' || el.hasAttribute('data-consent-placeholder-show')) {
        placeholder(el, t, openSettings, categoryLabel);
      }
    }
    return chain;
  }

  // Elements added later (page builders, SPAs) are handled as they appear.
  let observer = null;
  function watch() {
    if (observer || !window.MutationObserver) return;
    observer = new MutationObserver((records) => {
      const roots = new Set();
      for (const r of records) {
        for (const n of Array.from(r.addedNodes)) {
          if (n.nodeType !== 1 || n.hasAttribute('data-consent-placeholder')) continue;
          if ((n.matches && n.matches(SELECTOR)) || (n.querySelector && n.querySelector(SELECTOR))) roots.add(n);
        }
      }
      roots.forEach((n) => { if (n.isConnected) scan(n); });
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  return { scan, watch };
}
