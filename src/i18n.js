/**
 * Built-in texts. Every key can be overridden with config.texts (per language)
 * or by passing a full custom language: config.texts = { de: { ... } }.
 * {policy} and {cookies} become links to config.policyUrl / config.cookiePolicyUrl.
 */
export const TEXTS = {
  tr: {
    bannerTitle: 'Çerez tercihleriniz',
    bannerText:
      'Sitemizin çalışması için zorunlu çerezleri kullanırız. Onay vermeniz hâlinde ayrıca tercihlerinizi hatırlamak (işlevsel), ziyaretleri ölçmek (analiz) ve ilgi alanınıza göre reklam göstermek (pazarlama) amacıyla birinci ve üçüncü taraf çerezler kullanırız. Onayınızı istediğiniz an “Çerez tercihleri” simgesinden geri alabilirsiniz. Ayrıntılar: {policy}.',
    transferNote:
      'Analiz ve reklam hizmeti sağlayıcılarımızın bazılarının sunucuları yurt dışındadır; bu kategorilere izin verirseniz ilgili veriler bu sağlayıcılara yurt dışında aktarılır. Ayrıntılar çerez politikasındadır.',
    acceptAll: 'Tümünü kabul et',
    rejectAll: 'Tümünü reddet',
    customize: 'Çerez ayarları',
    save: 'Seçimlerimi kaydet',
    close: 'Kapat',
    modalTitle: 'Çerez tercihleri',
    modalText:
      'Hangi çerez kategorilerine izin verdiğinizi seçin. Zorunlu çerezler sitenin çalışması için gereklidir ve kapatılamaz. Diğer kategoriler siz açmadıkça kapalı kalır.',
    alwaysOn: 'Her zaman açık',
    on: 'Açık',
    off: 'Kapalı',
    policy: 'Çerez Politikası',
    privacy: 'Aydınlatma Metni',
    reopen: 'Çerez tercihleri',
    googleNotice: 'Google bu verileri nasıl kullanır?',
    cookieTable: 'Kullanılan çerezler',
    cookieName: 'Çerez',
    cookieProvider: 'Sağlayıcı',
    cookiePurpose: 'Amaç',
    cookieDuration: 'Süre',
    cookieParty: 'Taraf',
    partyFirst: 'Birinci taraf',
    partyThird: 'Üçüncü taraf',
    placeholderTitle: '{service} içeriği',
    placeholderText: 'Bu içerik {service} tarafından sunulur; yüklendiğinde {service} çerez yerleştirebilir ve verileriniz bu sağlayıcıya aktarılır ({category}).',
    placeholderButton: 'Bu içeriği göster',
    placeholderSettings: 'Çerez ayarları',
    gpcNote: 'Tarayıcınız Global Privacy Control (GPC) sinyali gönderiyor. Pazarlama çerezleri siz açmadıkça kapalı kalır.',
    cat_necessary: 'Zorunlu',
    cat_necessary_desc: 'Sitenin güvenli ve doğru çalışması için gereklidir: oturum, güvenlik, yük dengeleme ve çerez tercihinizin kendisi.',
    cat_functional: 'İşlevsel',
    cat_functional_desc: 'Dil, bölge ve benzeri tercihlerinizi hatırlar; canlı destek ve gömülü harita gibi ek özellikleri etkinleştirir.',
    cat_analytics: 'Analiz',
    cat_analytics_desc: 'Sitenin nasıl kullanıldığını anonim veya takma adlı istatistiklerle ölçmemizi sağlar (ör. Google Analytics).',
    cat_marketing: 'Pazarlama',
    cat_marketing_desc: 'Reklamların ölçülmesi ve size ilgi alanınıza göre reklam gösterilmesi için kullanılır (ör. Google Ads, Meta).',
  },
  en: {
    bannerTitle: 'Your cookie choices',
    bannerText:
      'We use the cookies this site needs to work. If you agree, we also use first- and third-party cookies to remember your preferences (functional), measure visits (analytics) and show ads based on your interests (marketing). You can withdraw your consent at any time with the “Cookie settings” icon. Details: {policy}.',
    transferNote:
      'Some analytics and advertising services run on servers outside your country; if you accept these categories, your personal data may be transferred abroad to them.',
    acceptAll: 'Accept all',
    rejectAll: 'Reject all',
    customize: 'Cookie settings',
    save: 'Save my choices',
    close: 'Close',
    modalTitle: 'Cookie preferences',
    modalText:
      'Choose which cookie categories you allow. Necessary cookies keep the site working and cannot be switched off. Other categories stay off unless you switch them on.',
    alwaysOn: 'Always on',
    on: 'On',
    off: 'Off',
    policy: 'Cookie Policy',
    privacy: 'Privacy Notice',
    reopen: 'Cookie settings',
    googleNotice: 'How Google uses this data',
    cookieTable: 'Cookies used',
    cookieName: 'Cookie',
    cookieProvider: 'Provider',
    cookiePurpose: 'Purpose',
    cookieDuration: 'Duration',
    cookieParty: 'Party',
    partyFirst: 'First party',
    partyThird: 'Third party',
    placeholderTitle: '{service} content',
    placeholderText: 'This content is provided by {service}. Loading it lets {service} set cookies and receive your data ({category}).',
    placeholderButton: 'Show this content',
    placeholderSettings: 'Cookie settings',
    gpcNote: 'Your browser sends a Global Privacy Control (GPC) signal. Marketing cookies stay off unless you switch them on.',
    cat_necessary: 'Necessary',
    cat_necessary_desc: 'Required for the site to work securely: session, security, load balancing and your cookie choice itself.',
    cat_functional: 'Functional',
    cat_functional_desc: 'Remembers preferences such as language and region, and enables extras like live chat and embedded maps.',
    cat_analytics: 'Analytics',
    cat_analytics_desc: 'Lets us measure how the site is used with anonymous or pseudonymous statistics (e.g. Google Analytics).',
    cat_marketing: 'Marketing',
    cat_marketing_desc: 'Used to measure ads and to show ads based on your interests (e.g. Google Ads, Meta).',
  },
};

export function pickLang(requested) {
  const lang = (requested || document.documentElement.lang || navigator.language || 'en').toLowerCase().slice(0, 2);
  return lang;
}

export function translator(lang, overrides) {
  const base = TEXTS[lang] || TEXTS.en;
  const custom = (overrides && (overrides[lang] || overrides['*'])) || {};
  return (key) => (custom[key] != null ? custom[key] : base[key] != null ? base[key] : TEXTS.en[key] || key);
}
