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
 *           Until consent the frame shows a placeholder with an "Allow and show" button.
 *
 * Several categories: data-consent="analytics marketing" needs all of them.
 */

const SELECTOR = '[data-consent]';

function needs(el) {
  return (el.getAttribute('data-consent') || '').split(/[\s,]+/).filter(Boolean);
}

function allowed(el, granted) {
  const list = needs(el);
  return list.length > 0 && list.every((c) => granted[c]);
}

function activateScript(old) {
  return new Promise((resolve) => {
    const s = document.createElement('script');
    for (const a of Array.from(old.attributes)) {
      if (a.name === 'type' || a.name === 'data-consent' || a.name === 'data-type') continue;
      s.setAttribute(a.name, a.value);
    }
    const type = old.getAttribute('data-type');
    if (type) s.type = type;
    if (old.src || old.getAttribute('src')) {
      // Keep execution order for dependent scripts unless the author chose async.
      if (!old.hasAttribute('async')) s.async = false;
      s.onload = s.onerror = () => resolve();
    } else {
      s.text = old.text;
    }
    old.setAttribute('data-consent-done', '1');
    old.parentNode.replaceChild(s, old);
    if (!s.src) resolve();
  });
}

function activateElement(el) {
  for (const attr of ['src', 'srcset', 'href', 'poster']) {
    const v = el.getAttribute('data-' + attr);
    if (v != null) {
      el.setAttribute(attr, v);
      el.removeAttribute('data-' + attr);
    }
  }
  el.setAttribute('data-consent-done', '1');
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

function placeholder(el, t, onAllow, categoryLabel) {
  if (el.previousElementSibling && el.previousElementSibling.hasAttribute('data-consent-placeholder')) return;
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
  title.textContent = t('placeholderTitle').replace('{service}', service);
  const text = document.createElement('p');
  text.className = 'dc-placeholder__text';
  text.textContent = t('placeholderText').replace('{service}', service).replace('{category}', cats);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dc-btn dc-btn--primary';
  btn.textContent = t('placeholderButton');
  btn.addEventListener('click', () => onAllow(needs(el)));
  box.append(title, text, btn);
  el.parentNode.insertBefore(box, el);
  el.hidden = true;
}

export function createBlocker(getGranted, t, onAllowCategories, categoryLabel) {
  let chain = Promise.resolve();

  function scan(root) {
    const granted = getGranted();
    const nodes = (root || document).querySelectorAll(SELECTOR + ':not([data-consent-done])');
    for (const el of Array.from(nodes)) {
      if (el.tagName === 'SCRIPT') {
        if (allowed(el, granted)) chain = chain.then(() => activateScript(el));
      } else if (allowed(el, granted)) {
        activateElement(el);
      } else if (el.tagName === 'IFRAME' || el.hasAttribute('data-consent-placeholder-show')) {
        placeholder(el, t, onAllowCategories, categoryLabel);
      }
    }
    return chain;
  }

  // Elements added later (page builders, SPAs) are handled as they appear.
  let observer = null;
  function watch() {
    if (observer || !window.MutationObserver) return;
    observer = new MutationObserver((records) => {
      for (const r of records) {
        for (const n of Array.from(r.addedNodes)) {
          if (n.nodeType !== 1) continue;
          if ((n.matches && n.matches(SELECTOR)) || (n.querySelector && n.querySelector(SELECTOR))) {
            scan(n.parentNode || document);
            return;
          }
        }
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  return { scan, watch };
}
