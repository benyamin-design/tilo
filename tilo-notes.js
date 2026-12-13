/* tilo-notes.js (v22 / schema v3)
 * دفترچه یادداشت مستقل، آفلاین و RTL برای وب‌اپ tilo
 * بدون وابستگی خارجی، سازگار با Vue 3 و بدون تداخل با کلیدهای localStorage دیگر
 */
(function () {
  'use strict';

  if (window.__TiloNotesV3) return;
  window.__TiloNotesV3 = true;

  /* ==================== ۱. ثابت‌ها و کلیدهای ذخیره‌سازی ==================== */
  var KEYS = {
    DATA: 'tilo_notebook_v2',
    V1: 'tilo_notebook_v1',
    PIN: 'tilo_notebook_pin_v2',
    BG: 'tilo_notebook_bg_v2',
    TRASH: 'tilo_notebook_trash_v2'
  };

  var TRASH_LIMIT = 40;
  var AUTOSAVE_MS = 450;
  var FAB_CHECK_MS = 2500;

  var DEFAULT_CATS = [
    { id: 'study', name: 'درس و نکته', emoji: '📘' },
    { id: 'daily', name: 'روند روز', emoji: '📅' },
    { id: 'life', name: 'زندگی و کار', emoji: '🌿' },
    { id: 'idea', name: 'ایده', emoji: '💡' }
  ];

  var COLOR_TAGS = [
    { id: 'none', name: 'بدون برچسب', hex: 'transparent' },
    { id: 'sage', name: 'سبز کاج', hex: '#2d5a47' },
    { id: 'teal', name: 'فیروزه‌ای آرام', hex: '#2a6f77' },
    { id: 'blue', name: 'آبی نفتی', hex: '#2f5d7c' },
    { id: 'amber', name: 'کهربایی', hex: '#9a6b2f' },
    { id: 'rose', name: 'رز تیره', hex: '#9b4450' },
    { id: 'violet', name: 'بنفش ملایم', hex: '#614a8a' }
  ];

  var BG_THEMES = [
    { id: 'night', name: 'مرکب شب', swatch: '#141e1a' },
    { id: 'cream', name: 'کاغذ کرم', swatch: '#f5efe2' },
    { id: 'sage', name: 'سبز ملایم', swatch: '#13241d' },
    { id: 'blue', name: 'آبی آرام', swatch: '#121d2b' },
    { id: 'violet', name: 'بنفش کم‌رنگ', swatch: '#1b1629' }
  ];

  var STOP_WORDS = {
    'و': 1, 'در': 1, 'به': 1, 'از': 1, 'که': 1, 'این': 1, 'را': 1, 'با': 1,
    'برای': 1, 'است': 1, 'های': 1, 'می': 1, 'یک': 1, 'تا': 1, 'بر': 1, 'هم': 1,
    'یا': 1, 'شد': 1, 'شود': 1, 'بود': 1, 'دارد': 1, 'باید': 1, 'فقط': 1, 'اما': 1,
    'اگر': 1, 'آن': 1, 'من': 1, 'تو': 1, 'ما': 1, 'شما': 1, 'روی': 1, 'بعد': 1,
    'قبل': 1, 'خیلی': 1, 'بیشتر': 1, 'کمتر': 1, 'همه': 1, 'چند': 1, 'نیست': 1,
    'هست': 1, 'کنم': 1, 'کردم': 1, 'بشه': 1, 'شدن': 1, 'هایش': 1, 'خود': 1
  };

  /* ==================== ۲. وضعیت برنامه ==================== */
  var state = {
    data: null,
    trash: [],
    bg: 'night',
    isOpen: false,
    unlocked: false,
    mobileView: 'list', // 'list' | 'editor'
    filterCat: 'all',
    search: '',
    focusMode: false,
    showTrash: false,
    showSummary: false,
    showAddCat: false,
    showBgMenu: false,
    saveStatus: 'saved', // 'saved' | 'saving' | 'error'
    saveTimer: null,
    toastTimer: null,
    toastText: '',
    pinError: ''
  };

  var scrollLock = {
    locked: false,
    windowY: 0,
    mainTop: 0,
    prevStyles: null
  };

  var rootEl = null;

  /* ==================== ۳. ابزارهای کمکی ==================== */
  function uid(prefix) {
    return (prefix || 'p') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toLatinDigits(str) {
    return String(str || '').replace(/[۰-۹]/g, function (c) {
      return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
    });
  }

  function getTehranISO(date) {
    var d = date || new Date();
    try {
      var fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Tehran',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(d);
      return toLatinDigits(fmt);
    } catch (_) {
      var y = d.getFullYear();
      var m = String(d.getMonth() + 1).padStart(2, '0');
      var day = String(d.getDate()).padStart(2, '0');
      return y + '-' + m + '-' + day;
    }
  }

  function getJalaliFull(date) {
    var d = date || new Date();
    try {
      return new Intl.DateTimeFormat('fa-IR', {
        timeZone: 'Asia/Tehran',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(d);
    } catch (_) {
      return getTehranISO(d);
    }
  }

  function formatShortDate(ts) {
    if (!ts) return '';
    try {
      return new Intl.DateTimeFormat('fa-IR', {
        timeZone: 'Asia/Tehran',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date(ts));
    } catch (_) {
      return '';
    }
  }

  // هش ساده و پایدار محلی (بدون وابستگی به crypto.subtle برای کارکرد در هر محیط)
  function hashPin(raw) {
    var s = 'tilo_nb_salt_v3::' + String(raw || '').trim();
    var h1 = 0x811c9dc5;
    var h2 = 5381;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193);
      h2 = ((h2 << 5) + h2) ^ ch;
    }
    return 'h3_' + (h1 >>> 0).toString(16) + '_' + (h2 >>> 0).toString(16);
  }

  function isQuotaError(err) {
    if (!err) return false;
    return (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.name === 'QUOTA_EXCEEDED_ERR' ||
      err.code === 22 ||
      err.code === 1014
    );
  }

  function safeGetItem(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSetItem(key, val) {
    try {
      window.localStorage.setItem(key, val);
      return { ok: true };
    } catch (err) {
      if (isQuotaError(err)) {
        return { ok: false, quota: true };
      }
      return { ok: false, quota: false };
    }
  }

  function safeRemoveItem(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (_) {}
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function getColorHex(colorId) {
    for (var i = 0; i < COLOR_TAGS.length; i++) {
      if (COLOR_TAGS[i].id === colorId) return COLOR_TAGS[i].hex;
    }
    return 'transparent';
  }

  function getCatById(catId) {
    var cats = (state.data && state.data.cats) || DEFAULT_CATS;
    for (var i = 0; i < cats.length; i++) {
      if (cats[i].id === catId) return cats[i];
    }
    return cats[0] || DEFAULT_CATS[0];
  }

  function isDesktop() {
    return window.innerWidth >= 860;
  }

  /* ==================== ۴. بارگذاری، مهاجرت امن و ذخیره ==================== */
  function createWelcomePage() {
    var now = Date.now();
    return {
      id: uid('p'),
      title: 'خوش آمدی به دفترچه tilo',
      body: 'اینجا فضای آرام یادداشت‌برداری روزانه و نکات درسی توست.\n\n- هر تغییری هنگام تایپ به‌صورت خودکار ذخیره می‌شود.\n- با دکمه «امروز» می‌توانی صفحه روند روزانه بسازی.\n- یادداشت‌های حذف‌شده ابتدا به سطل بازیافت می‌روند و قابل بازگردانی هستند.',
      cat: 'study',
      color: 'sage',
      pinned: true,
      createdAt: now,
      updatedAt: now
    };
  }

  function normalizePage(raw, fallbackCat) {
    var now = Date.now();
    var p = raw && typeof raw === 'object' ? raw : {};
    var bodyVal = typeof p.body === 'string'
      ? p.body
      : (typeof p.content === 'string' ? p.content : (typeof p.text === 'string' ? p.text : ''));
    return {
      id: p.id ? String(p.id) : uid('p'),
      title: typeof p.title === 'string' ? p.title : '',
      body: bodyVal,
      cat: typeof p.cat === 'string' && p.cat
        ? p.cat
        : (typeof p.category === 'string' && p.category ? p.category : (fallbackCat || 'study')),
      color: typeof p.color === 'string' && p.color ? p.color : 'none',
      pinned: Boolean(p.pinned),
      createdAt: Number(p.createdAt) || now,
      updatedAt: Number(p.updatedAt) || Number(p.createdAt) || now
    };
  }

  function normalizeData(raw) {
    var baseCats = DEFAULT_CATS.map(function (c) {
      return { id: c.id, name: c.name, emoji: c.emoji };
    });

    var cats = baseCats.slice();
    if (raw && Array.isArray(raw.cats) && raw.cats.length) {
      var seen = {};
      cats = [];
      raw.cats.forEach(function (c) {
        if (!c || !c.id || !c.name || seen[c.id]) return;
        seen[c.id] = true;
        cats.push({
          id: String(c.id),
          name: String(c.name).slice(0, 32),
          emoji: c.emoji ? String(c.emoji).slice(0, 4) : '📌'
        });
      });
      baseCats.forEach(function (defC) {
        if (!seen[defC.id]) {
          cats.push(defC);
          seen[defC.id] = true;
        }
      });
    }

    var rawPages = [];
    if (Array.isArray(raw)) {
      rawPages = raw;
    } else if (raw && Array.isArray(raw.pages)) {
      rawPages = raw.pages;
    } else if (raw && Array.isArray(raw.notes)) {
      rawPages = raw.notes;
    } else if (raw && Array.isArray(raw.items)) {
      rawPages = raw.items;
    }

    var pages = rawPages.map(function (item) {
      return normalizePage(item, cats[0].id);
    });

    if (!pages.length) {
      pages.push(createWelcomePage());
    }

    var activeId = raw && raw.activeId && pages.some(function (p) { return p.id === String(raw.activeId); })
      ? String(raw.activeId)
      : pages[0].id;

    return {
      version: 3,
      activeId: activeId,
      cats: cats,
      pages: pages
    };
  }

  function migrateFromV1IfNeeded() {
    var existingV2 = safeGetItem(KEYS.DATA);
    if (existingV2) return null;
    var rawV1 = safeGetItem(KEYS.V1);
    if (!rawV1) return null;
    try {
      var parsedV1 = JSON.parse(rawV1);
      var migrated = normalizeData(parsedV1);
      // مهاجرت امن به v2 بدون پاک کردن v1
      safeSetItem(KEYS.DATA, JSON.stringify(migrated));
      return migrated;
    } catch (_) {
      return null;
    }
  }

  function loadAll() {
    var migrated = migrateFromV1IfNeeded();
    if (migrated) {
      state.data = migrated;
    } else {
      var rawV2 = safeGetItem(KEYS.DATA);
      if (rawV2) {
        try {
          state.data = normalizeData(JSON.parse(rawV2));
        } catch (_) {
          // اگر JSON خراب بود داده را صفر نکن؛ فقط در حافظه یک ساختار امن بساز
          state.data = normalizeData(null);
        }
      } else {
        state.data = normalizeData(null);
        safeSetItem(KEYS.DATA, JSON.stringify(state.data));
      }
    }

    // سطل بازیافت
    var rawTrash = safeGetItem(KEYS.TRASH);
    if (rawTrash) {
      try {
        var parsedTrash = JSON.parse(rawTrash);
        state.trash = Array.isArray(parsedTrash) ? parsedTrash.slice(0, TRASH_LIMIT) : [];
      } catch (_) {
        state.trash = [];
      }
    } else {
      state.trash = [];
    }

    // پس‌زمینه
    var savedBg = safeGetItem(KEYS.BG);
    var validBg = BG_THEMES.some(function (b) { return b.id === savedBg; });
    state.bg = validBg ? savedBg : 'night';
  }

  function saveDataNow() {
    if (!state.data) return true;
    state.data.version = 3;
    var res = safeSetItem(KEYS.DATA, JSON.stringify(state.data));
    if (!res.ok) {
      state.saveStatus = 'error';
      updateSaveBadge();
      if (res.quota) {
        showToast('حافظه مرورگر پر شده است! چند یادداشت قدیمی یا سطل بازیافت را خالی کنید.');
      } else {
        showToast('خطا در ذخیره در حافظه مرورگر (ممکن است حالت خصوصی فعال باشد).');
      }
      return false;
    }
    state.saveStatus = 'saved';
    updateSaveBadge();
    return true;
  }

  function saveTrashNow() {
    if (state.trash.length > TRASH_LIMIT) {
      state.trash = state.trash.slice(0, TRASH_LIMIT);
    }
    var res = safeSetItem(KEYS.TRASH, JSON.stringify(state.trash));
    if (!res.ok && res.quota) {
      showToast('فضای حافظه برای سطل بازیافت پر است. سطل را خالی کنید.');
      return false;
    }
    return res.ok;
  }

  function scheduleSave() {
    state.saveStatus = 'saving';
    updateSaveBadge();
    if (state.saveTimer) clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(function () {
      state.saveTimer = null;
      saveDataNow();
    }, AUTOSAVE_MS);
  }

  function flushPendingSave() {
    if (state.saveTimer) {
      clearTimeout(state.saveTimer);
      state.saveTimer = null;
      saveDataNow();
    }
  }

  /* ==================== ۵. قفل و بازیابی دقیق اسکرول صفحه اصلی ==================== */
  function lockPageScroll() {
    if (scrollLock.locked) return;
    scrollLock.locked = true;
    scrollLock.windowY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    var mainEl = document.querySelector('main');
    scrollLock.mainTop = mainEl ? mainEl.scrollTop : 0;

    var bs = document.body.style;
    scrollLock.prevStyles = {
      position: bs.position,
      top: bs.top,
      left: bs.left,
      right: bs.right,
      width: bs.width,
      overflow: bs.overflow
    };

    bs.position = 'fixed';
    bs.top = (-scrollLock.windowY) + 'px';
    bs.left = '0';
    bs.right = '0';
    bs.width = '100%';
    bs.overflow = 'hidden';
  }

  function unlockPageScroll() {
    if (!scrollLock.locked) return;
    scrollLock.locked = false;

    var bs = document.body.style;
    var prev = scrollLock.prevStyles || {};
    bs.position = prev.position || '';
    bs.top = prev.top || '';
    bs.left = prev.left || '';
    bs.right = prev.right || '';
    bs.width = prev.width || '';
    bs.overflow = prev.overflow || '';

    var y = scrollLock.windowY;
    try {
      window.scrollTo({ top: y, left: 0, behavior: 'instant' });
    } catch (_) {
      window.scrollTo(0, y);
    }

    var mainEl = document.querySelector('main');
    if (mainEl) {
      mainEl.scrollTop = scrollLock.mainTop;
    }
  }

  /* ==================== ۶. جمع‌بندی سبک آفلاین (بدون API) ==================== */
  function buildSummary(page) {
    var text = ((page && page.body) || '').trim();
    if (!text) {
      return {
        words: 0,
        lines: 0,
        chars: 0,
        readMin: 0,
        highlights: [],
        keywords: []
      };
    }

    var rawLines = text.split(/\r?\n/);
    var nonEmptyLines = rawLines.filter(function (l) { return l.trim().length > 0; });
    var tokens = text.split(/[\s\u200c\.,،؛:؛!؟\?\(\)\[\]«»"\-–—\/\\]+/).filter(Boolean);
    var words = tokens.length;
    var readMin = Math.max(1, Math.ceil(words / 180));

    // استخراج خطوط کلیدی (بولت‌ها، شماره‌ها، نکات و سوال‌ها)
    var highlights = [];
    var keyPattern = /^(\s*[-*•✓✔📌🔹🔸▪️]\s+|\s*\d+[\.\)\-]\s+|.*(نکته|مهم|هدف|تست|سوال|سؤال|مرور|یادآوری|جمع‌بندی|کار امروز|اشکال|فرمول))/i;
    for (var i = 0; i < nonEmptyLines.length && highlights.length < 4; i++) {
      var ln = nonEmptyLines[i].trim();
      if (ln.length >= 6 && (keyPattern.test(ln) || ln.indexOf('؟') !== -1)) {
        highlights.push(ln.length > 110 ? ln.slice(0, 107) + '...' : ln);
      }
    }
    if (!highlights.length && nonEmptyLines.length) {
      highlights.push(nonEmptyLines[0].trim().slice(0, 110));
    }

    // استخراج کلمات پرتکرار معنادار
    var freq = {};
    tokens.forEach(function (w) {
      var clean = w.trim();
      if (clean.length < 3 || STOP_WORDS[clean] || /^\d+$/.test(clean)) return;
      freq[clean] = (freq[clean] || 0) + 1;
    });
    var keywords = Object.keys(freq)
      .filter(function (k) { return freq[k] >= 2; })
      .sort(function (a, b) { return freq[b] - freq[a]; })
      .slice(0, 5);

    return {
      words: words,
      lines: nonEmptyLines.length,
      chars: text.length,
      readMin: readMin,
      highlights: highlights,
      keywords: keywords
    };
  }

  /* ==================== ۷. تزریق CSS با تم Corporate + Calm ==================== */
  function injectStyles() {
    if (document.getElementById('tn2-css')) return;
    var style = document.createElement('style');
    style.id = 'tn2-css';
    style.textContent = [
      '/* tilo-notes.js v3 — Corporate + Calm */',
      '#tn2-root {',
      '  --tn-bg: #0f1714;',
      '  --tn-panel: #16211c;',
      '  --tn-inset: #111b17;',
      '  --tn-text: #eaf0ec;',
      '  --tn-muted: #93a79c;',
      '  --tn-border: #283a31;',
      '  --tn-accent: #2d5a47;',
      '  --tn-accent-hi: #8ec9ad;',
      '  --tn-accent-soft: rgba(45, 90, 71, 0.28);',
      '  --tn-danger: #f8988e;',
      '  --tn-danger-soft: rgba(248, 152, 142, 0.14);',
      '  --tn-warn: #e5c58c;',
      '  --tn-ease: cubic-bezier(0.2, 0, 0, 1);',
      '  --tn-dur-q: 165ms;',
      '  --tn-dur: 260ms;',
      '}',
      '#tn2-root[data-bg="cream"] {',
      '  --tn-bg: #f4efe3;',
      '  --tn-panel: #fbf8f0;',
      '  --tn-inset: #ebe4d5;',
      '  --tn-text: #202924;',
      '  --tn-muted: #5d6961;',
      '  --tn-border: #d7cebc;',
      '  --tn-accent: #2d5a47;',
      '  --tn-accent-hi: #234939;',
      '  --tn-accent-soft: rgba(45, 90, 71, 0.13);',
      '  --tn-danger: #a83931;',
      '  --tn-danger-soft: rgba(168, 57, 49, 0.1);',
      '  --tn-warn: #7d591d;',
      '}',
      '#tn2-root[data-bg="sage"] {',
      '  --tn-bg: #112019;',
      '  --tn-panel: #182b22;',
      '  --tn-inset: #13231b;',
      '  --tn-border: #2c4639;',
      '}',
      '#tn2-root[data-bg="blue"] {',
      '  --tn-bg: #0f1824;',
      '  --tn-panel: #162333;',
      '  --tn-inset: #111c29;',
      '  --tn-border: #283b52;',
      '  --tn-accent: #2d5a47;',
      '  --tn-accent-hi: #8dc4e0;',
      '  --tn-accent-soft: rgba(47, 93, 124, 0.28);',
      '}',
      '#tn2-root[data-bg="violet"] {',
      '  --tn-bg: #171323;',
      '  --tn-panel: #201b30;',
      '  --tn-inset: #191526;',
      '  --tn-border: #352d4d;',
      '  --tn-accent: #54437a;',
      '  --tn-accent-hi: #c4b5e8;',
      '  --tn-accent-soft: rgba(97, 74, 138, 0.28);',
      '}',

      /* FAB شناور پایین-راست بالای نوار موبایل tilo */
      'html body > #tn2-fab {',
      '  position: fixed !important;',
      '  left: 16px;',
      '  right: auto;',
      '  bottom: calc(88px + env(safe-area-inset-bottom, 0px)) !important;',
      '  z-index: 99985 !important;',
      '  width: 50px;',
      '  height: 50px;',
      '  border-radius: 15px;',
      '  border: 1px solid rgba(142, 201, 173, 0.28);',
      '  background: #2d5a47;',
      '  color: #ffffff;',
      '  display: inline-flex !important;',
      '  align-items: center;',
      '  justify-content: center;',
      '  cursor: pointer;',
      '  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);',
      '  padding: 0;',
      '  touch-action: manipulation;',
      '  transition: transform 165ms cubic-bezier(0.2, 0, 0, 1), background-color 165ms cubic-bezier(0.2, 0, 0, 1), opacity 165ms;',
      '}',
      'html body > #tn2-fab.tn2-fab-shifted { left: 72px; right: auto; }',
      'html body > #tn2-fab:hover { background: #356953; }',
      'html body > #tn2-fab:active { transform: scale(0.95); }',
      '@media (min-width: 768px) {',
      '  html body > #tn2-fab { bottom: 22px !important; }',
      '}',

      /* ریشه تمام‌صفحه دفترچه (section برای ایمنی کامل در برابر body > div:not(#app)) */
      'html body > #tn2-root {',
      '  display: none !important;',
      '  position: fixed !important;',
      '  inset: 0 !important;',
      '  z-index: 2147483000 !important;',
      '  background: var(--tn-bg);',
      '  color: var(--tn-text);',
      '  font-family: Vazirmatn, Tahoma, system-ui, -apple-system, sans-serif;',
      '  direction: rtl;',
      '  flex-direction: column;',
      '  overflow: hidden;',
      '  overscroll-behavior: contain;',
      '  box-sizing: border-box;',
      '}',
      'html body > #tn2-root.tn2-on {',
      '  display: flex !important;',
      '  animation: tn2FadeIn var(--tn-dur) var(--tn-ease) both;',
      '}',
      '#tn2-root *, #tn2-root *::before, #tn2-root *::after { box-sizing: border-box; }',
      '#tn2-root button, #tn2-root input, #tn2-root select, #tn2-root textarea { font-family: inherit; }',
      '@keyframes tn2FadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }',

      /* هدر بالا */
      '.tn2-hdr {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 10px 14px;',
      '  background: var(--tn-panel);',
      '  border-bottom: 1px solid var(--tn-border);',
      '  flex-shrink: 0;',
      '}',
      '.tn2-hdr-group { display: flex; align-items: center; gap: 6px; min-width: 0; flex-wrap: wrap; }',
      '.tn2-brand { font-size: 14.5px; font-weight: 800; color: var(--tn-text); display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; }',
      '.tn2-brand-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--tn-accent-hi); }',
      '.tn2-status { font-size: 11px; font-weight: 700; color: var(--tn-muted); padding: 2px 8px; border-radius: 999px; background: var(--tn-inset); border: 1px solid var(--tn-border); white-space: nowrap; }',
      '.tn2-status.is-saving { color: var(--tn-warn); }',
      '.tn2-status.is-error { color: var(--tn-danger); border-color: var(--tn-danger); }',

      /* دکمه‌های آرام */
      '.tn2-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 5px;',
      '  height: 36px;',
      '  padding: 0 11px;',
      '  border-radius: 10px;',
      '  border: 1px solid var(--tn-border);',
      '  background: var(--tn-inset);',
      '  color: var(--tn-text);',
      '  font-size: 12px;',
      '  font-weight: 700;',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '  touch-action: manipulation;',
      '  transition: transform var(--tn-dur-q) var(--tn-ease), background-color var(--tn-dur-q) var(--tn-ease), border-color var(--tn-dur-q) var(--tn-ease);',
      '}',
      '.tn2-btn:hover { border-color: var(--tn-accent-hi); }',
      '.tn2-btn:active { transform: scale(0.97); }',
      '.tn2-btn.is-primary { background: var(--tn-accent); border-color: var(--tn-accent); color: #ffffff; }',
      '.tn2-btn.is-active { background: var(--tn-accent-soft); border-color: var(--tn-accent-hi); color: var(--tn-accent-hi); }',
      '.tn2-btn.is-danger { background: var(--tn-danger-soft); border-color: var(--tn-danger); color: var(--tn-danger); }',
      '.tn2-btn.is-sm { height: 32px; padding: 0 9px; font-size: 11.5px; }',
      '.tn2-btn.is-icon { width: 36px; padding: 0; }',

      /* بدنه دوسطونه دسکتاپ / تک‌ستونه موبایل */
      '.tn2-shell {',
      '  flex: 1 1 0;',
      '  min-height: 0;',
      '  display: flex;',
      '  overflow: hidden;',
      '  position: relative;',
      '}',

      /* سایدبار لیست صفحات */
      '.tn2-side {',
      '  width: 100%;',
      '  height: 100%;',
      '  display: flex;',
      '  flex-direction: column;',
      '  background: var(--tn-panel);',
      '  border-left: 1px solid var(--tn-border);',
      '  min-width: 0;',
      '  flex-shrink: 0;',
      '}',
      '@media (min-width: 860px) {',
      '  .tn2-side { width: 310px; }',
      '  #tn2-root.tn2-focus .tn2-side { display: none; }',
      '  .tn2-only-mob { display: none !important; }',
      '}',
      '@media (max-width: 859px) {',
      '  #tn2-root[data-mob="editor"] .tn2-side { display: none; }',
      '  #tn2-root[data-mob="list"] .tn2-editor { display: none; }',
      '  .tn2-only-desk { display: none !important; }',
      '}',

      '.tn2-side-tools { padding: 12px; display: flex; flex-direction: column; gap: 9px; border-bottom: 1px solid var(--tn-border); flex-shrink: 0; }',
      '.tn2-search {',
      '  width: 100%;',
      '  min-height: 40px;',
      '  padding: 8px 12px;',
      '  border-radius: 10px;',
      '  border: 1px solid var(--tn-border);',
      '  background: var(--tn-inset);',
      '  color: var(--tn-text);',
      '  font-size: 13px;',
      '  outline: none;',
      '}',
      '.tn2-search:focus { border-color: var(--tn-accent-hi); }',

      '.tn2-cats { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }',
      '.tn2-cats::-webkit-scrollbar { display: none; }',
      '.tn2-cat-chip {',
      '  padding: 5px 10px;',
      '  border-radius: 999px;',
      '  border: 1px solid var(--tn-border);',
      '  background: var(--tn-inset);',
      '  color: var(--tn-muted);',
      '  font-size: 11.5px;',
      '  font-weight: 700;',
      '  white-space: nowrap;',
      '  cursor: pointer;',
      '  touch-action: manipulation;',
      '  transition: transform var(--tn-dur-q) var(--tn-ease), border-color var(--tn-dur-q);',
      '}',
      '.tn2-cat-chip:active { transform: scale(0.97); }',
      '.tn2-cat-chip.is-active { background: var(--tn-accent-soft); border-color: var(--tn-accent-hi); color: var(--tn-accent-hi); }',

      '.tn2-addcat-row { display: flex; gap: 6px; align-items: center; }',
      '.tn2-addcat-row input {',
      '  flex: 1 1 0; min-width: 0; height: 36px; padding: 6px 10px;',
      '  border-radius: 9px; border: 1px solid var(--tn-border); background: var(--tn-inset); color: var(--tn-text); font-size: 12.5px; outline: none;',
      '}',

      /* لیست اسکرول‌پذیر یادداشت‌ها */
      '.tn2-list {',
      '  flex: 1 1 0;',
      '  overflow-y: auto;',
      '  overscroll-behavior: contain;',
      '  padding: 10px 10px calc(18px + env(safe-area-inset-bottom, 0px)) 10px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 7px;',
      '}',
      '.tn2-item {',
      '  width: 100%;',
      '  text-align: right;',
      '  padding: 11px 12px;',
      '  border-radius: 12px;',
      '  border: 1px solid var(--tn-border);',
      '  background: var(--tn-inset);',
      '  color: var(--tn-text);',
      '  cursor: pointer;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 4px;',
      '  position: relative;',
      '  touch-action: manipulation;',
      '  transition: transform var(--tn-dur-q) var(--tn-ease), border-color var(--tn-dur-q) var(--tn-ease), background-color var(--tn-dur-q) var(--tn-ease);',
      '}',
      '.tn2-item:hover { border-color: var(--tn-accent-hi); }',
      '.tn2-item:active { transform: scale(0.985); }',
      '.tn2-item.is-active { background: var(--tn-accent-soft); border-color: var(--tn-accent-hi); }',
      '.tn2-item-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }',
      '.tn2-item-title { font-size: 13.5px; font-weight: 800; color: var(--tn-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.tn2-item-prev { font-size: 11.5px; color: var(--tn-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.tn2-item-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 10.5px; color: var(--tn-muted); margin-top: 2px; }',
      '.tn2-color-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; border: 1px solid rgba(255,255,255,0.22); }',
      '.tn2-empty { text-align: center; padding: 28px 14px; font-size: 12.5px; color: var(--tn-muted); border: 1px dashed var(--tn-border); border-radius: 12px; }',

      /* پنل ویرایشگر */
      '.tn2-editor {',
      '  flex: 1 1 0;',
      '  min-width: 0;',
      '  height: 100%;',
      '  display: flex;',
      '  flex-direction: column;',
      '  background: var(--tn-bg);',
      '  overflow: hidden;',
      '}',
      '.tn2-ed-bar {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  padding: 9px 14px;',
      '  background: var(--tn-panel);',
      '  border-bottom: 1px solid var(--tn-border);',
      '  flex-shrink: 0;',
      '}',
      '.tn2-ed-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }',
      '.tn2-select {',
      '  height: 32px;',
      '  padding: 0 9px;',
      '  border-radius: 9px;',
      '  border: 1px solid var(--tn-border);',
      '  background: var(--tn-inset);',
      '  color: var(--tn-text);',
      '  font-size: 11.5px;',
      '  font-weight: 700;',
      '  outline: none;',
      '}',
      '.tn2-colors { display: inline-flex; align-items: center; gap: 5px; }',
      '.tn2-color-btn {',
      '  width: 20px;',
      '  height: 20px;',
      '  border-radius: 50%;',
      '  border: 2px solid var(--tn-border);',
      '  cursor: pointer;',
      '  padding: 0;',
      '  background: transparent;',
      '  transition: transform var(--tn-dur-q) var(--tn-ease);',
      '}',
      '.tn2-color-btn:active { transform: scale(0.92); }',
      '.tn2-color-btn.is-active { border-color: var(--tn-text); transform: scale(1.12); }',

      /* نوار انتخاب پس‌زمینه */
      '.tn2-bg-bar {',
      '  display: flex; flex-wrap: wrap; align-items: center; gap: 7px;',
      '  padding: 8px 14px; background: var(--tn-inset); border-bottom: 1px solid var(--tn-border); flex-shrink: 0;',
      '}',
      '.tn2-bg-pill {',
      '  display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px;',
      '  border-radius: 999px; border: 1px solid var(--tn-border); background: var(--tn-panel);',
      '  color: var(--tn-text); font-size: 11.5px; font-weight: 700; cursor: pointer;',
      '}',
      '.tn2-bg-pill.is-active { border-color: var(--tn-accent-hi); background: var(--tn-accent-soft); }',
      '.tn2-bg-sw { width: 12px; height: 12px; border-radius: 50%; border: 1px solid var(--tn-border); }',

      /* پنل جمع‌بندی سبک */
      '.tn2-summary {',
      '  padding: 10px 14px;',
      '  background: var(--tn-panel);',
      '  border-bottom: 1px solid var(--tn-border);',
      '  font-size: 12px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 6px;',
      '  flex-shrink: 0;',
      '}',
      '.tn2-sum-stats { display: flex; flex-wrap: wrap; gap: 10px; color: var(--tn-muted); font-weight: 700; }',
      '.tn2-sum-stats strong { color: var(--tn-text); }',
      '.tn2-sum-list { margin: 0; padding: 0 16px 0 0; color: var(--tn-text); line-height: 1.65; }',
      '.tn2-sum-keys { display: flex; flex-wrap: wrap; gap: 5px; }',
      '.tn2-sum-key { font-size: 11px; padding: 2px 8px; border-radius: 7px; background: var(--tn-accent-soft); color: var(--tn-accent-hi); font-weight: 700; }',

      /* فضای نوشتن (کاغذ دفترچه) */
      '.tn2-ed-scroll {',
      '  flex: 1 1 0;',
      '  overflow-y: auto;',
      '  overscroll-behavior: contain;',
      '  padding: 16px 16px calc(30px + env(safe-area-inset-bottom, 0px)) 16px;',
      '  display: flex;',
      '  flex-direction: column;',
      '}',
      '.tn2-paper {',
      '  width: 100%;',
      '  max-width: 780px;',
      '  margin: 0 auto;',
      '  flex: 1 1 auto;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 10px;',
      '}',
      '.tn2-title-in {',
      '  width: 100%;',
      '  border: none;',
      '  border-bottom: 1px solid var(--tn-border);',
      '  background: transparent;',
      '  color: var(--tn-text);',
      '  font-size: 19px;',
      '  font-weight: 800;',
      '  padding: 6px 2px 10px 2px;',
      '  outline: none;',
      '}',
      '.tn2-title-in::placeholder { color: var(--tn-muted); opacity: 0.7; }',
      '.tn2-meta-line { font-size: 11px; color: var(--tn-muted); display: flex; flex-wrap: wrap; gap: 12px; }',
      '.tn2-body-in {',
      '  width: 100%;',
      '  flex: 1 1 auto;',
      '  min-height: 48vh;',
      '  border: none;',
      '  background: transparent;',
      '  color: var(--tn-text);',
      '  font-size: 15px;',
      '  line-height: 1.85;',
      '  padding: 6px 2px 40px 2px;',
      '  resize: none;',
      '  outline: none;',
      '}',
      '.tn2-body-in::placeholder { color: var(--tn-muted); opacity: 0.65; }',

      /* صفحه قفل رمز و پنل سطل بازیافت */
      '.tn2-overlay-panel {',
      '  position: absolute;',
      '  inset: 0;',
      '  z-index: 20;',
      '  background: var(--tn-bg);',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  padding: 18px;',
      '  overflow-y: auto;',
      '}',
      '.tn2-dialog {',
      '  width: 100%;',
      '  max-width: 440px;',
      '  background: var(--tn-panel);',
      '  border: 1px solid var(--tn-border);',
      '  border-radius: 16px;',
      '  padding: 18px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 12px;',
      '  max-height: 85vh;',
      '}',
      '.tn2-trash-list { overflow-y: auto; display: flex; flex-direction: column; gap: 8px; max-height: 52vh; }',
      '.tn2-trash-item {',
      '  padding: 10px 11px; border-radius: 11px; background: var(--tn-inset); border: 1px solid var(--tn-border);',
      '  display: flex; align-items: center; justify-content: space-between; gap: 8px;',
      '}',
      '.tn2-pin-in {',
      '  width: 100%; height: 46px; text-align: center; letter-spacing: 0.28em; font-weight: 800;',
      '  border-radius: 11px; border: 1px solid var(--tn-border); background: var(--tn-inset); color: var(--tn-text); outline: none;',
      '}',
      '.tn2-pin-in:focus { border-color: var(--tn-accent-hi); }',

      /* توست پیام */
      '.tn2-toast {',
      '  position: fixed;',
      '  top: calc(14px + env(safe-area-inset-top, 0px));',
      '  left: 50%;',
      '  transform: translateX(-50%);',
      '  z-index: 2147483050;',
      '  background: var(--tn-panel);',
      '  color: var(--tn-accent-hi);',
      '  border: 1px solid var(--tn-accent-hi);',
      '  border-radius: 999px;',
      '  padding: 7px 15px;',
      '  font-size: 12px;',
      '  font-weight: 800;',
      '  box-shadow: 0 6px 20px rgba(0,0,0,0.3);',
      '  pointer-events: none;',
      '}',

      /* جلوگیری از زوم ناخواسته iOS روی فیلدها */
      '@media (max-width: 767px) {',
      '  #tn2-root input, #tn2-root select, #tn2-root textarea { font-size: 16px !important; }',
      '  .tn2-title-in { font-size: 18px !important; }',
      '}',

      /* احترام کامل به کاهش حرکت */
      '@media (prefers-reduced-motion: reduce) {',
      '  #tn2-root, #tn2-root *, #tn2-fab {',
      '    animation: none !important;',
      '    transition-duration: 0.01ms !important;',
      '  }',
      '}',

      /* مخفی‌سازی کامل هنگام چاپ PDF گزارش مشاور tilo */
      '@media print {',
      '  #tn2-root, #tn2-fab, #tn2-menu { display: none !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* ==================== ۸. ساخت DOM، FAB و آیتم منو ==================== */
  function ensureRoot() {
    if (rootEl && document.body.contains(rootEl)) return rootEl;
    var existing = document.getElementById('tn2-root');
    if (existing) {
      rootEl = existing;
      return rootEl;
    }
    rootEl = document.createElement('section');
    rootEl.id = 'tn2-root';
    rootEl.setAttribute('dir', 'rtl');
    rootEl.setAttribute('aria-label', 'دفترچه یادداشت tilo');
    bindRootEvents(rootEl);
    document.body.appendChild(rootEl);
    return rootEl;
  }

  function ensureFabAndMenu() {
    if (!document.body) return;

    // ۱) دکمه شناور FAB
    var fab = document.getElementById('tn2-fab');
    if (!fab) {
      fab = document.createElement('button');
      fab.type = 'button';
      fab.id = 'tn2-fab';
      fab.className = 'tn2-fab';
      fab.setAttribute('aria-label', 'باز کردن دفترچه یادداشت');
      fab.title = 'دفترچه یادداشت';
      fab.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path><line x1="9" y1="8" x2="16" y2="8"></line><line x1="9" y1="12" x2="14" y2="12"></line></svg>';
      fab.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        open();
      });
      document.body.appendChild(fab);
    }

    // جلوگیری از افتادن روی دکمه تایم‌بلاک مارتل در گوشه پایین-راست
    var martellBtn = document.getElementById('tilo-martell-launcher');
    if (martellBtn) {
      fab.classList.add('tn2-fab-shifted');
    } else {
      fab.classList.remove('tn2-fab-shifted');
    }

    // ۲) آیتم در منوی کشویی tilo در صورت وجود #tilo-drawer-navs
    var drawerNavs = document.getElementById('tilo-drawer-navs');
    if (drawerNavs && !document.getElementById('tn2-menu')) {
      var item = document.createElement('button');
      item.type = 'button';
      item.id = 'tn2-menu';
      item.className = 'tilo-more-item';
      item.innerHTML = '<span style="width:20px;text-align:center;">📓</span><span>دفترچه یادداشت</span>';
      item.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        open();
      });
      drawerNavs.appendChild(item);
    }
  }

  /* ==================== ۹. حفظ اسکرول و فوکوس هنگام re-render ==================== */
  function captureUIState() {
    if (!rootEl) return null;
    var listEl = rootEl.querySelector('.tn2-list');
    var edScroll = rootEl.querySelector('.tn2-ed-scroll');
    var bodyEl = rootEl.querySelector('#tn2-body');
    var active = document.activeElement;
    var activeId = active && rootEl.contains(active) ? active.id : null;
    var selStart = null;
    var selEnd = null;
    if (activeId && active && typeof active.selectionStart === 'number') {
      selStart = active.selectionStart;
      selEnd = active.selectionEnd;
    }
    return {
      listTop: listEl ? listEl.scrollTop : 0,
      edScrollTop: edScroll ? edScroll.scrollTop : 0,
      bodyTop: bodyEl ? bodyEl.scrollTop : 0,
      activeId: activeId,
      selStart: selStart,
      selEnd: selEnd
    };
  }

  function restoreUIState(snap) {
    if (!snap || !rootEl) return;
    var listEl = rootEl.querySelector('.tn2-list');
    var edScroll = rootEl.querySelector('.tn2-ed-scroll');
    var bodyEl = rootEl.querySelector('#tn2-body');
    if (listEl) listEl.scrollTop = snap.listTop;
    if (edScroll) edScroll.scrollTop = snap.edScrollTop;
    if (bodyEl) bodyEl.scrollTop = snap.bodyTop;

    if (snap.activeId) {
      var target = rootEl.querySelector('#' + snap.activeId);
      if (target && typeof target.focus === 'function') {
        try {
          target.focus({ preventScroll: true });
        } catch (_) {
          target.focus();
        }
        if (snap.selStart !== null && typeof target.setSelectionRange === 'function') {
          try {
            target.setSelectionRange(snap.selStart, snap.selEnd);
          } catch (_) {}
        }
        if (snap.activeId === 'tn2-body' && bodyEl) {
          bodyEl.scrollTop = snap.bodyTop;
        }
      }
    }
  }

  /* ==================== ۱۰. توابع رندر (Paint) ==================== */
  function getActivePage() {
    if (!state.data || !state.data.pages.length) return null;
    for (var i = 0; i < state.data.pages.length; i++) {
      if (state.data.pages[i].id === state.data.activeId) return state.data.pages[i];
    }
    state.data.activeId = state.data.pages[0].id;
    return state.data.pages[0];
  }

  function getFilteredPages() {
    var list = (state.data && state.data.pages ? state.data.pages : []).slice();
    var q = state.search.trim().toLowerCase();

    list = list.filter(function (p) {
      if (state.filterCat !== 'all' && p.cat !== state.filterCat) return false;
      if (!q) return true;
      var hay = ((p.title || '') + ' ' + (p.body || '')).toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    list.sort(function (a, b) {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
    return list;
  }

  function getSaveBadgeInfo() {
    if (state.saveStatus === 'saving') return { text: 'در حال ذخیره...', cls: 'is-saving' };
    if (state.saveStatus === 'error') return { text: 'خطای ذخیره', cls: 'is-error' };
    return { text: 'ذخیره شد ✓', cls: '' };
  }

  function updateSaveBadge() {
    if (!rootEl) return;
    var el = rootEl.querySelector('#tn2-save-badge');
    if (!el) return;
    var info = getSaveBadgeInfo();
    el.textContent = info.text;
    el.className = 'tn2-status ' + info.cls;
  }

  // به‌روزرسانی مستقیم آیتم فعال در سایدبار هنگام تایپ (بدون بازسازی DOM)
  function patchActiveListItem(page) {
    if (!rootEl || !page) return;
    var item = rootEl.querySelector('.tn2-item[data-id="' + page.id + '"]');
    if (!item) return;
    var tEl = item.querySelector('.tn2-item-title');
    var pEl = item.querySelector('.tn2-item-prev');
    var timeEl = item.querySelector('.tn2-item-time');
    if (tEl) tEl.textContent = (page.pinned ? '📌 ' : '') + (page.title.trim() || 'صفحه بدون عنوان');
    if (pEl) pEl.textContent = (page.body || '').trim().split(/\r?\n/)[0] || 'یادداشت خالی...';
    if (timeEl) timeEl.textContent = formatShortDate(page.updatedAt);

    if (state.showSummary) {
      var sumBox = rootEl.querySelector('#tn2-summary-box');
      if (sumBox) sumBox.innerHTML = renderSummaryInner(page);
    }
  }

  function renderSummaryInner(page) {
    var s = buildSummary(page);
    var html = '<div class="tn2-sum-stats">' +
      '<span>کلمه: <strong>' + s.words + '</strong></span>' +
      '<span>خط: <strong>' + s.lines + '</strong></span>' +
      '<span>زمان خواندن: <strong>' + s.readMin + ' دقیقه</strong></span>' +
      '</div>';

    if (s.highlights.length) {
      html += '<ul class="tn2-sum-list">' + s.highlights.map(function (h) {
        return '<li>' + esc(h) + '</li>';
      }).join('') + '</ul>';
    } else {
      html += '<div style="color:var(--tn-muted);font-size:11.5px;">با نوشتن چند خط یا بولت، نکات کلیدی اینجا استخراج می‌شوند.</div>';
    }

    if (s.keywords.length) {
      html += '<div class="tn2-sum-keys">' + s.keywords.map(function (k) {
        return '<span class="tn2-sum-key">#' + esc(k) + '</span>';
      }).join('') + '</div>';
    }
    return html;
  }

  function renderLockHtml() {
    return '<div class="tn2-overlay-panel">' +
      '<div class="tn2-dialog">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<strong style="font-size:15px;">🔒 دفترچه قفل است</strong>' +
          '<button type="button" class="tn2-btn is-sm" data-act="close">بستن</button>' +
        '</div>' +
        '<p style="margin:0;font-size:12.5px;color:var(--tn-muted);">رمز ورود دفترچه را وارد کنید (ذخیره کاملاً محلی روی دستگاه شماست).</p>' +
        '<input id="tn2-pin-input" type="password" inputmode="numeric" autocomplete="off" class="tn2-pin-in" placeholder="••••">' +
        (state.pinError ? '<div style="font-size:12px;color:var(--tn-danger);font-weight:700;">' + esc(state.pinError) + '</div>' : '') +
        '<button type="button" class="tn2-btn is-primary" data-act="unlock" style="height:42px;">ورود به دفترچه</button>' +
        '<button type="button" class="tn2-btn is-sm" data-act="clear-pin" style="height:40px;">رمز را فراموش کردم — حذف رمز</button>' +
      '</div>' +
    '</div>';
  }

  function renderTrashHtml() {
    var listHtml = !state.trash.length
      ? '<div class="tn2-empty">سطل بازیافت خالی است.</div>'
      : state.trash.map(function (item) {
          return '<div class="tn2-trash-item">' +
            '<div style="min-width:0;flex:1;">' +
              '<div style="font-size:13px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(item.title || 'بدون عنوان') + '</div>' +
              '<div style="font-size:11px;color:var(--tn-muted);">حذف‌شده: ' + esc(formatShortDate(item.deletedAt)) + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:5px;flex-shrink:0;">' +
              '<button type="button" class="tn2-btn is-sm is-primary" data-act="restore" data-id="' + esc(item.id) + '">بازگردانی</button>' +
              '<button type="button" class="tn2-btn is-sm is-danger" data-act="hard-del" data-id="' + esc(item.id) + '">حذف</button>' +
            '</div>' +
          '</div>';
        }).join('');

    return '<div class="tn2-overlay-panel" data-act="close-trash-backdrop">' +
      '<div class="tn2-dialog">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<strong style="font-size:14.5px;">🗑 سطل بازیافت (' + state.trash.length + ' / ' + TRASH_LIMIT + ')</strong>' +
          '<button type="button" class="tn2-btn is-sm" data-act="toggle-trash">بستن</button>' +
        '</div>' +
        '<div class="tn2-trash-list">' + listHtml + '</div>' +
        (state.trash.length
          ? '<button type="button" class="tn2-btn is-danger" data-act="empty-trash">خالی کردن کل سطل</button>'
          : '') +
      '</div>' +
    '</div>';
  }

  function paint() {
    if (!rootEl || !state.data) return;
    var snap = captureUIState();

    rootEl.setAttribute('data-bg', state.bg);
    rootEl.setAttribute('data-mob', state.mobileView);
    if (state.focusMode) rootEl.classList.add('tn2-focus');
    else rootEl.classList.remove('tn2-focus');

    var hasPin = Boolean(safeGetItem(KEYS.PIN));
    if (hasPin && !state.unlocked) {
      rootEl.innerHTML = renderLockHtml() + (state.toastText ? '<div class="tn2-toast">' + esc(state.toastText) + '</div>' : '');
      var pinIn = rootEl.querySelector('#tn2-pin-input');
      if (pinIn) setTimeout(function () { pinIn.focus(); }, 30);
      return;
    }

    var page = getActivePage();
    var filtered = getFilteredPages();
    var badge = getSaveBadgeInfo();

    // دسته‌ها
    var catsHtml = '<button type="button" class="tn2-cat-chip' + (state.filterCat === 'all' ? ' is-active' : '') + '" data-act="cat-filter" data-id="all">همه (' + state.data.pages.length + ')</button>' +
      state.data.cats.map(function (c) {
        return '<button type="button" class="tn2-cat-chip' + (state.filterCat === c.id ? ' is-active' : '') + '" data-act="cat-filter" data-id="' + esc(c.id) + '">' + esc(c.emoji) + ' ' + esc(c.name) + '</button>';
      }).join('') +
      '<button type="button" class="tn2-cat-chip" data-act="toggle-addcat">+ دسته</button>';

    // لیست صفحات
    var listHtml = !filtered.length
      ? '<div class="tn2-empty">یادداشتی با این فیلتر پیدا نشد.</div>'
      : filtered.map(function (p) {
          var catObj = getCatById(p.cat);
          var hex = getColorHex(p.color);
          var preview = (p.body || '').trim().split(/\r?\n/)[0] || 'یادداشت خالی...';
          var isAct = page && p.id === page.id;
          return '<button type="button" class="tn2-item' + (isAct ? ' is-active' : '') + '" data-act="select-page" data-id="' + esc(p.id) + '">' +
            '<div class="tn2-item-top">' +
              '<span class="tn2-item-title">' + (p.pinned ? '📌 ' : '') + esc(p.title.trim() || 'صفحه بدون عنوان') + '</span>' +
              (hex !== 'transparent' ? '<span class="tn2-color-dot" style="background:' + hex + ';"></span>' : '') +
            '</div>' +
            '<span class="tn2-item-prev">' + esc(preview) + '</span>' +
            '<div class="tn2-item-meta">' +
              '<span>' + esc(catObj.emoji + ' ' + catObj.name) + '</span>' +
              '<span class="tn2-item-time">' + esc(formatShortDate(p.updatedAt)) + '</span>' +
            '</div>' +
          '</button>';
        }).join('');

    // گزینه‌های دسته و رنگ در ادیتور
    var catSelectHtml = state.data.cats.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (page && page.cat === c.id ? ' selected' : '') + '>' + esc(c.emoji + ' ' + c.name) + '</option>';
    }).join('');

    var colorBtnsHtml = COLOR_TAGS.map(function (col) {
      var bgStyle = col.id === 'none'
        ? 'background:linear-gradient(135deg,transparent 44%,var(--tn-muted) 48%,transparent 52%);'
        : 'background:' + col.hex + ';';
      return '<button type="button" class="tn2-color-btn' + (page && page.color === col.id ? ' is-active' : '') + '" data-act="set-color" data-id="' + esc(col.id) + '" title="' + esc(col.name) + '" style="' + bgStyle + '"></button>';
    }).join('');

    var bgBarHtml = state.showBgMenu
      ? '<div class="tn2-bg-bar">' +
          '<span style="font-size:11.5px;color:var(--tn-muted);font-weight:700;">پس‌زمینه:</span>' +
          BG_THEMES.map(function (b) {
            return '<button type="button" class="tn2-bg-pill' + (state.bg === b.id ? ' is-active' : '') + '" data-act="set-bg" data-id="' + esc(b.id) + '">' +
              '<span class="tn2-bg-sw" style="background:' + b.swatch + ';"></span>' +
              '<span>' + esc(b.name) + '</span>' +
            '</button>';
          }).join('') +
        '</div>'
      : '';

    rootEl.innerHTML =
      /* هدر اصلی */
      '<header class="tn2-hdr">' +
        '<div class="tn2-hdr-group">' +
          '<button type="button" class="tn2-btn is-sm tn2-only-mob" data-act="mob-list" style="' + (state.mobileView === 'editor' ? '' : 'display:none;') + '">← لیست</button>' +
          '<span class="tn2-brand"><span class="tn2-brand-dot"></span>دفترچه tilo</span>' +
          '<span id="tn2-save-badge" class="tn2-status ' + badge.cls + '">' + esc(badge.text) + '</span>' +
        '</div>' +
        '<div class="tn2-hdr-group">' +
          '<button type="button" class="tn2-btn is-sm is-primary" data-act="new-page">+ جدید</button>' +
          '<button type="button" class="tn2-btn is-sm" data-act="today-page">📅 امروز</button>' +
          '<button type="button" class="tn2-btn is-sm' + (state.showBgMenu ? ' is-active' : '') + '" data-act="toggle-bg" title="تغییر پس‌زمینه">🎨</button>' +
          '<button type="button" class="tn2-btn is-sm' + (state.focusMode ? ' is-active' : '') + ' tn2-only-desk" data-act="toggle-focus" title="حالت تمرکز">' + (state.focusMode ? 'خروج تمرکز' : 'تمرکز') + '</button>' +
          '<button type="button" class="tn2-btn is-sm" data-act="toggle-trash" title="سطل بازیافت">🗑 ' + (state.trash.length ? state.trash.length : '') + '</button>' +
          '<button type="button" class="tn2-btn is-sm" data-act="manage-pin" title="تنظیم رمز دفترچه">' + (hasPin ? '🔒' : '🔓') + '</button>' +
          '<button type="button" class="tn2-btn is-sm" data-act="close">بستن ✕</button>' +
        '</div>' +
      '</header>' +

      bgBarHtml +

      '<div class="tn2-shell">' +
        /* سایدبار لیست */
        '<aside class="tn2-side">' +
          '<div class="tn2-side-tools">' +
            '<input id="tn2-search" type="search" class="tn2-search" placeholder="جستجو در عنوان و متن..." value="' + esc(state.search) + '">' +
            '<div class="tn2-cats">' + catsHtml + '</div>' +
            (state.showAddCat
              ? '<div class="tn2-addcat-row">' +
                  '<input id="tn2-newcat-in" type="text" placeholder="نام دسته جدید..." maxlength="28">' +
                  '<button type="button" class="tn2-btn is-sm is-primary" data-act="save-cat">افزودن</button>' +
                  '<button type="button" class="tn2-btn is-sm" data-act="toggle-addcat">✕</button>' +
                '</div>'
              : '') +
          '</div>' +
          '<div class="tn2-list">' + listHtml + '</div>' +
        '</aside>' +

        /* پنل ویرایش */
        '<div class="tn2-editor">' +
          (page
            ? '<div class="tn2-ed-bar">' +
                '<div class="tn2-ed-row">' +
                  '<select id="tn2-cat-sel" class="tn2-select" aria-label="دسته صفحه">' + catSelectHtml + '</select>' +
                  '<div class="tn2-colors" aria-label="رنگ برچسب">' + colorBtnsHtml + '</div>' +
                '</div>' +
                '<div class="tn2-ed-row">' +
                  '<button type="button" class="tn2-btn is-sm' + (page.pinned ? ' is-active' : '') + '" data-act="toggle-pin">' + (page.pinned ? '📌 پین‌شده' : 'پین') + '</button>' +
                  '<button type="button" class="tn2-btn is-sm' + (state.showSummary ? ' is-active' : '') + '" data-act="toggle-summary">جمع‌بندی</button>' +
                  '<button type="button" class="tn2-btn is-sm" data-act="copy-page">کپی</button>' +
                  '<button type="button" class="tn2-btn is-sm is-danger" data-act="soft-del">حذف</button>' +
                '</div>' +
              '</div>' +
              (state.showSummary ? '<div id="tn2-summary-box" class="tn2-summary">' + renderSummaryInner(page) + '</div>' : '') +
              '<div class="tn2-ed-scroll">' +
                '<div class="tn2-paper">' +
                  '<input id="tn2-title" type="text" class="tn2-title-in" placeholder="عنوان صفحه..." value="' + esc(page.title) + '">' +
                  '<div class="tn2-meta-line">' +
                    '<span>ایجاد: ' + esc(formatShortDate(page.createdAt)) + '</span>' +
                    '<span>آخرین ویرایش: ' + esc(formatShortDate(page.updatedAt)) + '</span>' +
                  '</div>' +
                  '<textarea id="tn2-body" class="tn2-body-in" placeholder="اینجا بنویس... نکات درسی، خلاصه فصل، یا روند امروزت">' + esc(page.body) + '</textarea>' +
                '</div>' +
              '</div>'
            : '<div class="tn2-ed-scroll"><div class="tn2-empty">یک صفحه انتخاب کن یا «+ جدید» بزن.</div></div>') +
        '</div>' +

        (state.showTrash ? renderTrashHtml() : '') +
      '</div>' +

      (state.toastText ? '<div class="tn2-toast">' + esc(state.toastText) + '</div>' : '');

    restoreUIState(snap);
  }

  /* ==================== ۱۱. اکشن‌ها و منطق دفترچه ==================== */
  function showToast(msg) {
    state.toastText = msg;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    if (rootEl && state.isOpen) {
      var existing = rootEl.querySelector('.tn2-toast');
      if (existing) {
        existing.textContent = msg;
      } else {
        var el = document.createElement('div');
        el.className = 'tn2-toast';
        el.textContent = msg;
        rootEl.appendChild(el);
      }
    }
    state.toastTimer = setTimeout(function () {
      state.toastText = '';
      state.toastTimer = null;
      if (rootEl) {
        var t = rootEl.querySelector('.tn2-toast');
        if (t && t.parentNode) t.parentNode.removeChild(t);
      }
    }, 2400);
  }

  function open() {
    injectStyles();
    loadAll();
    ensureRoot();
    if (!state.isOpen) {
      lockPageScroll();
      state.isOpen = true;
      state.mobileView = isDesktop() ? 'editor' : 'list';
      state.showTrash = false;
      state.showBgMenu = false;
      state.pinError = '';
      if (!safeGetItem(KEYS.PIN)) state.unlocked = true;
      rootEl.classList.add('tn2-on');
      paint();
    }
  }

  function close() {
    if (!state.isOpen) return;
    flushPendingSave();
    state.isOpen = false;
    state.showTrash = false;
    state.showBgMenu = false;
    if (rootEl) rootEl.classList.remove('tn2-on');
    unlockPageScroll();
  }

  function createNewPage() {
    flushPendingSave();
    var now = Date.now();
    var catId = state.filterCat !== 'all' ? state.filterCat : (state.data.cats[0] ? state.data.cats[0].id : 'study');
    var page = {
      id: uid('p'),
      title: '',
      body: '',
      cat: catId,
      color: 'none',
      pinned: false,
      createdAt: now,
      updatedAt: now
    };
    state.data.pages.unshift(page);
    state.data.activeId = page.id;
    state.mobileView = 'editor';
    saveDataNow();
    paint();
    var titleIn = rootEl && rootEl.querySelector('#tn2-title');
    if (titleIn) {
      try { titleIn.focus({ preventScroll: true }); } catch (_) { titleIn.focus(); }
    }
  }

  function openTodayPage() {
    flushPendingSave();
    var iso = getTehranISO();
    var expectedTitle = 'روند روز ' + iso;
    var existing = null;
    for (var i = 0; i < state.data.pages.length; i++) {
      if ((state.data.pages[i].title || '').trim() === expectedTitle) {
        existing = state.data.pages[i];
        break;
      }
    }

    if (existing) {
      state.data.activeId = existing.id;
      state.filterCat = 'all';
      state.mobileView = 'editor';
      saveDataNow();
      paint();
      showToast('صفحه امروز باز شد');
      return;
    }

    var now = Date.now();
    var jalali = getJalaliFull();
    var template = [
      'تاریخ: ' + jalali,
      '',
      '🎯 هدف اصلی امروز:',
      '- ',
      '',
      '📘 درس‌ها و نکات مهم:',
      '- ',
      '',
      '⚡ حواس‌پرتی‌ها یا موانع:',
      '- ',
      '',
      '✅ جمع‌بندی شب و اولین کار فردا:',
      '- '
    ].join('\n');

    var todayPage = {
      id: uid('p'),
      title: expectedTitle,
      body: template,
      cat: 'daily',
      color: 'sage',
      pinned: false,
      createdAt: now,
      updatedAt: now
    };
    state.data.pages.unshift(todayPage);
    state.data.activeId = todayPage.id;
    state.filterCat = 'all';
    state.mobileView = 'editor';
    saveDataNow();
    paint();
    showToast('صفحه روند امروز ساخته شد ✓');
  }

  function selectPage(id) {
    flushPendingSave();
    state.data.activeId = id;
    state.mobileView = 'editor';
    saveDataNow();
    paint();
  }

  function softDeleteActivePage() {
    var page = getActivePage();
    if (!page) return;
    if (!window.confirm('این صفحه به سطل بازیافت منتقل شود؟')) return;
    flushPendingSave();

    var idx = -1;
    for (var i = 0; i < state.data.pages.length; i++) {
      if (state.data.pages[i].id === page.id) { idx = i; break; }
    }
    if (idx === -1) return;

    var removed = state.data.pages.splice(idx, 1)[0];
    removed.deletedAt = Date.now();
    state.trash.unshift(removed);
    saveTrashNow();

    if (!state.data.pages.length) {
      var fresh = {
        id: uid('p'),
        title: '',
        body: '',
        cat: 'study',
        color: 'none',
        pinned: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      state.data.pages.push(fresh);
      state.data.activeId = fresh.id;
    } else {
      state.data.activeId = state.data.pages[Math.min(idx, state.data.pages.length - 1)].id;
    }

    if (!isDesktop()) state.mobileView = 'list';
    saveDataNow();
    paint();
    showToast('به سطل بازیافت منتقل شد');
  }

  function restoreFromTrash(id) {
    var idx = -1;
    for (var i = 0; i < state.trash.length; i++) {
      if (state.trash[i].id === id) { idx = i; break; }
    }
    if (idx === -1) return;
    var item = state.trash.splice(idx, 1)[0];
    delete item.deletedAt;
    item.updatedAt = Date.now();
    state.data.pages.unshift(normalizePage(item));
    state.data.activeId = item.id;
    state.showTrash = false;
    state.mobileView = 'editor';
    saveTrashNow();
    saveDataNow();
    paint();
    showToast('یادداشت بازگردانی شد ✓');
  }

  function hardDeleteFromTrash(id) {
    if (!window.confirm('حذف دائمی انجام شود؟ این عمل قابل برگشت نیست.')) return;
    state.trash = state.trash.filter(function (t) { return t.id !== id; });
    saveTrashNow();
    paint();
    showToast('برای همیشه حذف شد');
  }

  function emptyTrash() {
    if (!window.confirm('کل سطل بازیافت برای همیشه پاک شود؟')) return;
    state.trash = [];
    saveTrashNow();
    paint();
    showToast('سطل بازیافت خالی شد');
  }

  function saveNewCategory() {
    var inp = rootEl && rootEl.querySelector('#tn2-newcat-in');
    var name = inp ? inp.value.trim() : '';
    if (!name) return showToast('نام دسته را بنویس');
    var newCat = { id: uid('c'), name: name.slice(0, 28), emoji: '🏷️' };
    state.data.cats.push(newCat);
    state.filterCat = newCat.id;
    state.showAddCat = false;
    saveDataNow();
    paint();
    showToast('دسته «' + newCat.name + '» اضافه شد');
  }

  
  function forceClearPin() {
    if (!window.confirm('رمز دفترچه حذف شود؟\n(یادداشت‌ها پاک نمی‌شوند)')) return;
    safeRemoveItem(KEYS.PIN);
    state.unlocked = true;
    state.pinError = '';
    paint();
    showToast('رمز حذف شد');
  }

  function managePin() {
    var existing = safeGetItem(KEYS.PIN);
    if (existing) {
      var cur = window.prompt('برای تغییر یا حذف رمز، رمز فعلی را وارد کنید:');
      if (cur === null) return;
      if (hashPin(cur) !== existing) {
        window.alert('رمز فعلی اشتباه است.');
        return;
      }
      if (window.confirm('آیا می‌خواهید رمز دفترچه را به‌طور کامل حذف کنید؟\n(تأیید = حذف رمز | لغو = تعیین رمز جدید)')) {
        safeRemoveItem(KEYS.PIN);
        state.unlocked = true;
        paint();
        showToast('رمز دفترچه حذف شد');
        return;
      }
    }

    var nextPin = window.prompt('رمز جدید دفترچه را وارد کنید (حداقل ۴ کاراکتر):');
    if (nextPin === null) return;
    if (nextPin.trim().length < 4) {
      window.alert('رمز باید حداقل ۴ کاراکتر باشد.');
      return;
    }
    var confirmPin = window.prompt('تکرار رمز جدید:');
    if (confirmPin === null) return;
    if (confirmPin.trim() !== nextPin.trim()) {
      window.alert('رمز و تکرار آن یکسان نیست.');
      return;
    }
    var res = safeSetItem(KEYS.PIN, hashPin(nextPin));
    if (!res.ok) {
      window.alert('ذخیره رمز ناموفق بود (حافظه مرورگر را بررسی کنید).');
      return;
    }
    state.unlocked = true;
    paint();
    showToast('رمز دفترچه فعال شد 🔒');
  }

  function tryUnlock() {
    var inp = rootEl && rootEl.querySelector('#tn2-pin-input');
    var val = inp ? inp.value : '';
    var savedHash = safeGetItem(KEYS.PIN);
    if (!savedHash || hashPin(val) === savedHash) {
      state.unlocked = true;
      state.pinError = '';
      paint();
    } else {
      state.pinError = 'رمز واردشده اشتباه است.';
      paint();
    }
  }

  /* ==================== ۱۲. مدیریت رویدادها (ایزوله از Vue) ==================== */
  function bindRootEvents(el) {
    el.addEventListener('click', function (e) {
      e.stopPropagation();
      var btn = e.target.closest('[data-act]');
      if (!btn || !el.contains(btn)) return;

      var act = btn.getAttribute('data-act');
      if (act === 'close-trash-backdrop') {
        if (e.target !== btn) return;
        e.preventDefault();
        state.showTrash = false;
        paint();
        return;
      }

      if (btn.tagName === 'BUTTON') e.preventDefault();
      var id = btn.getAttribute('data-id');
      var page = getActivePage();

      switch (act) {
        case 'close':
          close();
          break;
        case 'unlock':
          tryUnlock();
          break;
        case 'clear-pin':
          forceClearPin();
          break;
        case 'mob-list':
          flushPendingSave();
          state.mobileView = 'list';
          paint();
          break;
        case 'new-page':
          createNewPage();
          break;
        case 'today-page':
          openTodayPage();
          break;
        case 'select-page':
          if (id) selectPage(id);
          break;
        case 'cat-filter':
          state.filterCat = id || 'all';
          paint();
          break;
        case 'toggle-addcat':
          state.showAddCat = !state.showAddCat;
          paint();
          if (state.showAddCat) {
            var ci = rootEl.querySelector('#tn2-newcat-in');
            if (ci) ci.focus();
          }
          break;
        case 'save-cat':
          saveNewCategory();
          break;
        case 'toggle-bg':
          state.showBgMenu = !state.showBgMenu;
          paint();
          break;
        case 'set-bg':
          if (id) {
            state.bg = id;
            safeSetItem(KEYS.BG, id);
            state.showBgMenu = false;
            paint();
          }
          break;
        case 'toggle-focus':
          state.focusMode = !state.focusMode;
          paint();
          break;
        case 'toggle-trash':
          state.showTrash = !state.showTrash;
          paint();
          break;
        case 'manage-pin':
          managePin();
          break;
        case 'toggle-pin':
          if (page) {
            page.pinned = !page.pinned;
            page.updatedAt = Date.now();
            saveDataNow();
            paint();
          }
          break;
        case 'set-color':
          if (page && id) {
            page.color = id;
            page.updatedAt = Date.now();
            saveDataNow();
            paint();
          }
          break;
        case 'toggle-summary':
          state.showSummary = !state.showSummary;
          paint();
          break;
        case 'copy-page':
          if (page) {
            var txt = ((page.title || '').trim() ? page.title.trim() + '\n\n' : '') + (page.body || '');
            copyToClipboard(txt).then(function (ok) {
              showToast(ok ? 'عنوان و متن کپی شد ✓' : 'کپی ناموفق بود');
            });
          }
          break;
        case 'soft-del':
          softDeleteActivePage();
          break;
        case 'restore':
          if (id) restoreFromTrash(id);
          break;
        case 'hard-del':
          if (id) hardDeleteFromTrash(id);
          break;
        case 'empty-trash':
          emptyTrash();
          break;
      }
    });

    el.addEventListener('input', function (e) {
      e.stopPropagation();
      var target = e.target;
      if (!target) return;

      if (target.id === 'tn2-search') {
        state.search = target.value;
        paint();
        return;
      }

      var page = getActivePage();
      if (!page) return;

      if (target.id === 'tn2-title') {
        page.title = target.value;
        page.updatedAt = Date.now();
        patchActiveListItem(page);
        scheduleSave();
      } else if (target.id === 'tn2-body') {
        page.body = target.value;
        page.updatedAt = Date.now();
        patchActiveListItem(page);
        scheduleSave();
      }
    });

    el.addEventListener('change', function (e) {
      e.stopPropagation();
      var target = e.target;
      if (target && target.id === 'tn2-cat-sel') {
        var page = getActivePage();
        if (page) {
          page.cat = target.value;
          page.updatedAt = Date.now();
          saveDataNow();
          paint();
        }
      }
    });

    el.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape' && state.isOpen) {
        e.preventDefault();
        if (state.showTrash) {
          state.showTrash = false;
          paint();
        } else {
          close();
        }
      } else if (e.key === 'Enter' && e.target && e.target.id === 'tn2-pin-input') {
        e.preventDefault();
        tryUnlock();
      } else if (e.key === 'Enter' && e.target && e.target.id === 'tn2-newcat-in') {
        e.preventDefault();
        saveNewCategory();
      }
    });
  }

  /* ==================== ۱۳. راه‌اندازی و API عمومی ==================== */
  window.TiloNotes = {
    open: open,
    close: close
  };

  function boot() {
    injectStyles();
    loadAll();
    ensureFabAndMenu();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // چک غیرتهاجمی هر ۲.۵ ثانیه فقط برای اطمینان از وجود FAB/منو پس از تغییرات DOM در Vue
  setInterval(function () {
    if (!document.getElementById('tn2-fab') || (document.getElementById('tilo-drawer-navs') && !document.getElementById('tn2-menu'))) {
      ensureFabAndMenu();
    }
  }, FAB_CHECK_MS);

  window.addEventListener('beforeunload', flushPendingSave);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flushPendingSave();
  });
})();
