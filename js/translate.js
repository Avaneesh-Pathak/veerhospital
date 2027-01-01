/* ============================================================================
   VEER HOSPITAL® — Multilingual Translation Engine
   Instant native switcher (English / हिन्दी / ਪੰਜਾਬੀ) + 12+ local languages
   via Google Translate for full-page & dynamic database content translation.
   ============================================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'veer_lang';
  const PROMPT_DISMISSED_KEY = 'veer_lang_prompt_dismissed';

  const LANGUAGES = [
    { code: 'en', label: 'English', native: 'English' },
    { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
    { code: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
    { code: 'bn', label: 'Bengali', native: 'বাংলা' },
    { code: 'mr', label: 'Marathi', native: 'मराठी' },
    { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
    { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
    { code: 'te', label: 'Telugu', native: 'తెలుగు' },
    { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
    { code: 'ml', label: 'Malayalam', native: 'മലയാളം' },
    { code: 'ur', label: 'Urdu', native: 'اردو' },
    { code: 'ne', label: 'Nepali', native: 'नेपाली' },
    { code: 'or', label: 'Odia', native: 'ଓଡ଼ିଆ' },
    { code: 'as', label: 'Assamese', native: 'অসমীয়া' },
  ];

  // Instant built-in dictionary for key navigation & UI terms (zero latency, works offline)
  const NATIVE_DICT = {
    hi: {
      'Home': 'मुख्य पृष्ठ',
      'About': 'हमारे बारे में',
      'Facilities': 'सुविधाएँ',
      'Doctors': 'डॉक्टर',
      'Journal': 'स्वास्थ्य लेख',
      'Careers': 'करियर',
      'Contact': 'संपर्क',
      'Admin': 'एडमिन',
      'Request appointment': 'अपॉइंटमेंट बुक करें',
      'Request an Appointment': 'अपॉइंटमेंट बुक करें',
      'Request Appointment': 'अपॉइंटमेंट बुक करें',
      'Explore facilities & services': 'सुविधाएँ एवं सेवाएँ देखें',
      'Call Hospital Reception': 'अस्पताल रिसेप्शन को कॉल करें',
      'Read Our Full Story': 'हमारी पूरी कहानी पढ़ें',
      'Meet Our Specialists': 'हमारे विशेषज्ञों से मिलें',
      'View Profile': 'प्रोफ़ाइल देखें',
      'Book': 'बुक करें',
      'Apply Now': 'अभी आवेदन करें',
      'Send Inquiry': 'संदेश भेजें',
      'Language': 'भाषा',
      'Translate Website': 'वेबसाइट का अनुवाद करें',
    },
    pa: {
      'Home': 'ਮੁੱਖ ਪੰਨਾ',
      'About': 'ਸਾਡੇ ਬਾਰੇ',
      'Facilities': 'ਸਹੂਲਤਾਂ',
      'Doctors': 'ਡਾਕਟਰ',
      'Journal': 'ਸਿਹਤ ਲੇਖ',
      'Careers': 'ਕੈਰੀਅਰ',
      'Contact': 'ਸੰਪਰਕ',
      'Admin': 'ਐਡਮਿਨ',
      'Request appointment': 'ਅਪਾਇੰਟਮੈਂਟ ਲਓ',
      'Request an Appointment': 'ਅਪਾਇੰਟਮੈਂਟ ਲਓ',
      'Request Appointment': 'ਅਪਾਇੰਟਮੈਂਟ ਲਓ',
      'Explore facilities & services': 'ਸਹੂਲਤਾਂ ਅਤੇ ਸੇਵਾਵਾਂ ਦੇਖੋ',
      'Call Hospital Reception': 'ਹਸਪਤਾਲ ਰਿਸੈਪਸ਼ਨ ਨੂੰ ਕਾਲ ਕਰੋ',
      'Read Our Full Story': 'ਸਾਡੀ ਪੂਰੀ ਕਹਾਣੀ ਪੜ੍ਹੋ',
      'Meet Our Specialists': 'ਸਾਡੇ ਮਾਹਿਰਾਂ ਨੂੰ ਮਿਲੋ',
      'View Profile': 'ਪ੍ਰੋਫਾਈਲ ਦੇਖੋ',
      'Book': 'ਬੁੱਕ ਕਰੋ',
      'Apply Now': 'ਹੁਣੇ ਅਪਲਾਈ ਕਰੋ',
      'Send Inquiry': 'ਸੁਨੇਹਾ ਭੇਜੋ',
      'Language': 'ਭਾਸ਼ਾ',
      'Translate Website': 'ਵੈੱਬਸਾਈਟ ਅਨੁਵਾਦ ਕਰੋ',
    },
  };

  const GLOBE_ICON =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';

  const CLOSE_ICON =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

  let googleScriptLoading = false;
  let googleReady = false;

  function getSavedLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && LANGUAGES.some((l) => l.code === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  }

  function setGoogTransCookie(lang) {
    const val = lang === 'en' ? '' : `/en/${lang}`;
    const host = window.location.hostname;
    const expire = lang === 'en' ? '; expires=Thu, 01 Jan 1970 00:00:00 GMT' : '';
    document.cookie = `googtrans=${val}; path=/${expire}`;
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      document.cookie = `googtrans=${val}; path=/; domain=.${host}${expire}`;
    }
  }

  function applyInstantDict(lang) {
    const dict = NATIVE_DICT[lang];
    document.querySelectorAll('[data-i18n-key]').forEach((el) => {
      const orig = el.getAttribute('data-i18n-key');
      if (!orig) return;
      el.textContent = dict && dict[orig] ? dict[orig] : orig;
    });
  }

  function ensureGoogleContainer() {
    let el = document.getElementById('google_translate_element');
    if (!el) {
      el = document.createElement('div');
      el.id = 'google_translate_element';
      el.className = 'sr-only';
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    }
  }

  function triggerGoogleCombo(lang) {
    const combo = document.querySelector('.goog-te-combo');
    if (!combo) return false;
    if (combo.value !== lang) {
      combo.value = lang;
      combo.dispatchEvent(new Event('change'));
    }
    return true;
  }

  function loadGoogleTranslate(targetLang) {
    if (document.body.dataset.page === 'admin') return;
    ensureGoogleContainer();

    if (googleReady) {
      triggerGoogleCombo(targetLang);
      return;
    }

    window.googleTranslateElementInit = function () {
      try {
        // eslint-disable-next-line no-new
        new window.google.translate.TranslateElement(
          {
            pageLanguage: 'en',
            includedLanguages: LANGUAGES.map((l) => l.code).join(','),
            autoDisplay: false,
            layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE,
          },
          'google_translate_element'
        );
        googleReady = true;
        // Poll briefly for combo to mount
        let tries = 0;
        const timer = setInterval(() => {
          tries += 1;
          if (triggerGoogleCombo(getSavedLang()) || tries > 20) {
            clearInterval(timer);
          }
        }, 180);
      } catch {
        // gracefully degrade to native dictionary
      }
    };

    if (googleScriptLoading) return;
    googleScriptLoading = true;
    const s = document.createElement('script');
    s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    s.async = true;
    s.onerror = () => {
      googleScriptLoading = false;
    };
    document.head.appendChild(s);
  }

  function updateAllSelects(lang) {
    document.querySelectorAll('[data-lang-select]').forEach((sel) => {
      if (sel.value !== lang) sel.value = lang;
    });
  }

  function applyLanguage(lang, opts = { reloadIfReset: false }) {
    const safeLang = LANGUAGES.some((l) => l.code === lang) ? lang : 'en';
    try {
      localStorage.setItem(STORAGE_KEY, safeLang);
      localStorage.setItem(PROMPT_DISMISSED_KEY, '1');
    } catch {
      // ignore
    }

    document.documentElement.lang = safeLang;
    document.documentElement.dir = safeLang === 'ur' ? 'rtl' : 'ltr';
    updateAllSelects(safeLang);
    applyInstantDict(safeLang);
    setGoogTransCookie(safeLang);
    dismissBanner();

    if (safeLang === 'en') {
      if (opts.reloadIfReset && document.querySelector('.goog-te-combo')) {
        window.location.reload();
      }
      return;
    }

    if (document.body.dataset.page !== 'admin') {
      loadGoogleTranslate(safeLang);
    }
  }

  function buildSwitcherMarkup(variant) {
    const current = getSavedLang();
    const isDrawer = variant === 'drawer';
    const options = LANGUAGES.map(
      (l) =>
        `<option value="${l.code}"${l.code === current ? ' selected' : ''}>${l.native}${
          l.code !== 'en' ? ` (${l.label})` : ''
        }</option>`
    ).join('');

    const selId = isDrawer ? 'lang-select-drawer' : 'lang-select-header';
    return `
      <label class="lang-switcher ${isDrawer ? 'is-drawer' : ''} notranslate" translate="no" for="${selId}">
        ${GLOBE_ICON}
        <select id="${selId}" name="${selId}" data-lang-select aria-label="Select website language">
          ${options}
        </select>
      </label>
    `;
  }

  function bindSwitchers() {
    document.querySelectorAll('[data-lang-select]').forEach((sel) => {
      if (sel.dataset.bound === '1') return;
      sel.dataset.bound = '1';
      sel.addEventListener('change', (e) => {
        applyLanguage(e.target.value, { reloadIfReset: true });
      });
    });
  }

  function dismissBanner() {
    const banner = document.getElementById('lang-welcome-banner');
    if (banner) banner.remove();
  }

  function showFirstVisitPrompt() {
    if (document.body.dataset.page === 'admin') return;
    const saved = getSavedLang();
    if (saved !== 'en') return;
    try {
      if (localStorage.getItem(PROMPT_DISMISSED_KEY) === '1') return;
    } catch {
      return;
    }
    if (document.getElementById('lang-welcome-banner')) return;

    const banner = document.createElement('aside');
    banner.id = 'lang-welcome-banner';
    banner.className = 'lang-banner notranslate';
    banner.setAttribute('translate', 'no');
    banner.setAttribute('aria-label', 'Language preference');
    banner.innerHTML = `
      <div class="lang-banner-top">
        <span class="lang-banner-icon">${GLOBE_ICON}</span>
        <div>
          <strong>Choose Your Language · भाषा चुनें</strong>
          <p>Read Veer Hospital in Hindi, Punjabi, or your local language.</p>
        </div>
        <button type="button" class="lang-banner-close" data-lang-dismiss aria-label="Dismiss language suggestion">${CLOSE_ICON}</button>
      </div>
      <div class="lang-banner-actions">
        <button type="button" class="lang-pill" data-quick-lang="hi">हिन्दी</button>
        <button type="button" class="lang-pill" data-quick-lang="pa">ਪੰਜਾਬੀ</button>
        <button type="button" class="lang-pill" data-quick-lang="bn">বাংলা</button>
        <select id="lang-select-banner" name="lang-select-banner" data-lang-select aria-label="More languages" class="lang-banner-select">
          <option value="en">More languages…</option>
          ${LANGUAGES.filter((l) => !['en', 'hi', 'pa', 'bn'].includes(l.code))
            .map((l) => `<option value="${l.code}">${l.native} (${l.label})</option>`)
            .join('')}
        </select>
      </div>
    `;
    document.body.appendChild(banner);

    banner.querySelectorAll('[data-quick-lang]').forEach((btn) => {
      btn.addEventListener('click', () => applyLanguage(btn.getAttribute('data-quick-lang')));
    });
    banner.querySelector('[data-lang-dismiss]')?.addEventListener('click', () => {
      try {
        localStorage.setItem(PROMPT_DISMISSED_KEY, '1');
      } catch {
        // ignore
      }
      dismissBanner();
    });
    bindSwitchers();
  }

  function tagNavKeys() {
    document.querySelectorAll('.desktop-nav a, .drawer-links a, .nav-cta-desktop span').forEach((el) => {
      const txt = el.textContent.trim();
      if (NATIVE_DICT.hi[txt] && !el.hasAttribute('data-i18n-key')) {
        el.setAttribute('data-i18n-key', txt);
      }
    });
  }

  // Expose public helper for app.js to mount switchers after header renders
  window.VeerI18n = {
    buildSwitcherMarkup,
    applyLanguage,
    getSavedLang,
    initAfterHeader() {
      tagNavKeys();
      bindSwitchers();
      const lang = getSavedLang();
      if (lang !== 'en') {
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
        applyInstantDict(lang);
        if (document.body.dataset.page !== 'admin') {
          setGoogTransCookie(lang);
          loadGoogleTranslate(lang);
        }
      } else {
        // Slight delay so hero paints cleanly before showing gentle toast
        setTimeout(showFirstVisitPrompt, 900);
      }
    },
  };
})();
