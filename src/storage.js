/**
 * Consent record stored in a first-party cookie (and mirrored to localStorage
 * so a record survives when cookies are cleared but storage is not).
 *
 * Cookie value (URI-encoded JSON, kept short):
 *   { v: policyRevision, id: consentId, t: unix seconds, c: { analytics: 1, ... }, m: method }
 */

const KEY = 'doruva_consent';

export function readCookie(name) {
  const parts = document.cookie ? document.cookie.split('; ') : [];
  for (const part of parts) {
    const i = part.indexOf('=');
    if (part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1));
  }
  return null;
}

export function writeCookie(name, value, days, domain) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  let s = name + '=' + encodeURIComponent(value) + '; expires=' + expires + '; path=/; SameSite=Lax';
  if (location.protocol === 'https:') s += '; Secure';
  if (domain) s += '; domain=' + domain;
  document.cookie = s;
}

export function deleteCookie(name, domain) {
  const host = location.hostname;
  const domains = [undefined, domain, host, '.' + host];
  // Also try the registrable parent (example.com for www.example.com).
  const bits = host.split('.');
  if (bits.length > 2) domains.push('.' + bits.slice(-2).join('.'));
  for (const d of domains) {
    document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
  }
}

export function load(cookieName, revision) {
  const name = cookieName || KEY;
  let raw = readCookie(name);
  if (!raw) {
    try { raw = window.localStorage.getItem(name); } catch (e) { raw = null; }
  }
  if (!raw) return null;
  try {
    const rec = JSON.parse(raw);
    if (!rec || typeof rec !== 'object' || typeof rec.c !== 'object') return null;
    // A new policy revision asks everyone again.
    if (revision != null && rec.v !== revision) return null;
    return rec;
  } catch (e) {
    return null;
  }
}

export function save(record, cookieName, days, domain) {
  const name = cookieName || KEY;
  const raw = JSON.stringify(record);
  writeCookie(name, raw, days, domain);
  try { window.localStorage.setItem(name, raw); } catch (e) { /* private mode */ }
}

export function clear(cookieName, domain) {
  const name = cookieName || KEY;
  deleteCookie(name, domain);
  try { window.localStorage.removeItem(name); } catch (e) { /* ignore */ }
}

export function newId() {
  const a = new Uint8Array(12);
  (window.crypto || window.msCrypto).getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}
